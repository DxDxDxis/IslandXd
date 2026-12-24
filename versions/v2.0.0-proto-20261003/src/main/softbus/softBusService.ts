/**
 * @file softBusService.ts
 * @description 分布式软总线服务：组播发现、能力协商、PIN 配对、会话心跳与消息投递
 * @description socket 以接口注入，便于在本机完整验证协议行为而不依赖真实网卡
 */

import {
  COAP_MULTICAST_ADDR,
  COAP_SRV_DEFAULT_PORT,
  DEFAULT_ADVERTISED_CAPABILITIES,
  SOFTBUS_HEARTBEAT_MS,
  SOFTBUS_PEER_TTL_MS,
  bitmapHas,
  createEnvelope,
  decodeCapabilityBitmap,
  encodeCapabilityBitmap,
  generatePin,
  intersectBitmap,
  isSessionAlive,
  parseEnvelope,
  pinsMatch,
  type CapabilityBit,
  type DeviceProfile,
  type Envelope,
  type SoftBusSession,
} from '../../shared/softbus';
import { parseServiceDiscover, prepareServiceDiscover, toDeviceProfile, type DiscoverInfo } from './discoveryCodec';
import type { IpcEventChannel, IpcEventMap } from '../../shared/ipc-contract';

export interface BroadcastTarget {
  send(channel: IpcEventChannel, payload: IpcEventMap[IpcEventChannel]): void;
}

export interface SocketLike {
  bind(port: number, address: string, callback: () => void): void;
  send(
    buffer: Buffer,
    offset: number,
    length: number,
    port: number,
    address: string,
    callback?: (error: Error | null) => void,
  ): void;
  close(callback?: () => void): void;
  on(event: 'message', listener: (message: Buffer, remote: { address: string; port: number }) => void): void;
  on(event: 'error', listener: (error: Error) => void): void;
  setMulticastTTL?(ttl: number): void;
  addMembership?(address: string): void;
  setMulticastLoopback?(on: boolean): void;
}

export interface SocketFactory {
  create(): SocketLike;
}

export interface SoftBusIdentity {
  deviceId: string;
  name: string;
  type: 'desktopPc' | 'laptop';
  model: string;
  localIp: string;
  port?: number;
  capabilities?: readonly CapabilityBit[];
}

export interface SoftBusServiceOptions {
  target: BroadcastTarget;
  socketFactory: SocketFactory | null;
  identity: SoftBusIdentity;
  now?: () => number;
  heartbeatMs?: number;
  peerTtlMs?: number;
  random?: () => number;
}

export interface SoftBusService {
  start(): void;
  stop(): void;
  identity(): DeviceProfile;
  peers(): DeviceProfile[];
  sessions(): SoftBusSession[];
  announce(): void;
  requestPair(deviceId: string): { ok: true; pin: string } | { ok: false; detail: string };
  confirmPair(deviceId: string, pin: string): { ok: true } | { ok: false; detail: string };
  unpair(deviceId: string): boolean;
  send(deviceId: string, kind: Envelope['kind'], payload: unknown, capability?: CapabilityBit): boolean;
  handleIncoming(raw: string, remote: { address: string; port: number }): void;
  dispose(): void;
}

const SELF_IGNORE = true;

export function createSoftBusService(options: SoftBusServiceOptions): SoftBusService {
  const { target } = options;
  const now = options.now ?? (() => Date.now());
  const heartbeatMs = options.heartbeatMs ?? SOFTBUS_HEARTBEAT_MS;
  const peerTtlMs = options.peerTtlMs ?? SOFTBUS_PEER_TTL_MS;
  const random = options.random ?? Math.random;
  const advertised = options.identity.capabilities ?? DEFAULT_ADVERTISED_CAPABILITIES;
  const advertisedBitmap = encodeCapabilityBitmap(advertised);
  const port = options.identity.port ?? COAP_SRV_DEFAULT_PORT;

  let sequenceNumber = 0;
  let socket: SocketLike | null = null;
  let heartbeat: NodeJS.Timeout | null = null;
  const peers = new Map<string, DeviceProfile>();
  const sessions = new Map<string, SoftBusSession>();
  const pendingPins = new Map<string, string>();

  const self: DeviceProfile = {
    deviceId: options.identity.deviceId,
    name: options.identity.name,
    type: options.identity.type,
    model: options.identity.model,
    address: options.identity.localIp,
    port,
    capabilityBitmap: advertisedBitmap,
    capabilities: [...advertised],
    deviceHash: '',
    mode: 0,
    protocolVersion: 1,
    lastSeenAt: now(),
  };

  function publish(): void {
    target.send('softbus:changed', {
      self: { ...self },
      peers: Array.from(peers.values()).map((peer) => ({ ...peer })),
      sessions: Array.from(sessions.values()).map((session) => ({ ...session })),
    });
  }

  function discoverInfo(): DiscoverInfo {
    sequenceNumber += 1;
    return {
      deviceId: self.deviceId,
      deviceName: self.name,
      deviceType: self.type,
      deviceHash: self.deviceHash,
      capabilityBitmap: advertisedBitmap,
      localIp: self.address,
      mode: 0,
      businessType: 0,
      businessData: '',
      serviceData: '',
      extendServiceData: '',
      sequenceNumber,
      isBroadcast: true,
      ipv6: self.address.includes(':'),
    };
  }

  function announce(): void {
    if (!socket) return;
    const payload = Buffer.from(prepareServiceDiscover(discoverInfo()), 'utf8');
    try {
      socket.send(payload, 0, payload.length, port, COAP_MULTICAST_ADDR, () => undefined);
    } catch {
      /* announce is best effort */
    }
  }

  function upsertPeer(profile: DeviceProfile): void {
    const existing = peers.get(profile.deviceId);
    peers.set(profile.deviceId, {
      ...(existing ?? {}),
      ...profile,
      model: profile.model.length > 0 ? profile.model : (existing?.model ?? ''),
    });
  }

  function sharedCapabilities(peer: DeviceProfile): CapabilityBit[] {
    return decodeCapabilityBitmap(intersectBitmap(advertisedBitmap, peer.capabilityBitmap));
  }

  function ensureSession(deviceId: string): SoftBusSession {
    const existing = sessions.get(deviceId);
    if (existing) return existing;
    const created: SoftBusSession = {
      deviceId,
      state: 'discovered',
      paired: false,
      granted: [],
      lastHeartbeatAt: 0,
      roundTripMs: null,
      failureCount: 0,
    };
    sessions.set(deviceId, created);
    return created;
  }

  function sweep(): void {
    const stamp = now();
    for (const [deviceId, peer] of Array.from(peers.entries())) {
      if (stamp - peer.lastSeenAt > peerTtlMs) {
        peers.delete(deviceId);
        const session = sessions.get(deviceId);
        if (session && session.state !== 'blocked') session.state = 'discovered';
      }
    }
    for (const session of sessions.values()) {
      if (session.state === 'connected' && !isSessionAlive(session, stamp, peerTtlMs)) {
        session.state = 'degraded';
      }
    }
  }

  function deliver(deviceId: string, kind: Envelope['kind'], payload: unknown, capability: CapabilityBit | null): boolean {
    const session = sessions.get(deviceId);
    const peer = peers.get(deviceId);
    if (!peer) return false;
    if (!session) return false;
    if (capability && !bitmapHas(peer.capabilityBitmap, capability)) return false;
    if (!session.paired) return false;
    if (session.state === 'blocked') return false;
    const envelope = createEnvelope(kind, self.deviceId, payload, capability, deviceId);
    const body = Buffer.from(JSON.stringify(envelope), 'utf8');
    if (body.length > 64 * 1024) return false;
    if (!socket) return false;
    try {
      socket.send(body, 0, body.length, peer.port, peer.address, () => undefined);
      return true;
    } catch {
      session.failureCount += 1;
      return false;
    }
  }

  function handleDatagram(raw: string, remote: { address: string; port: number }): void {
    const stamp = now();
    const discovery = parseServiceDiscover(raw);
    if (discovery.ok) {
      const parsed = discovery.device;
      if (SELF_IGNORE && parsed.deviceId === self.deviceId) return;
      const profile = toDeviceProfile(parsed, stamp);
      if (profile.address.length === 0) profile.address = remote.address;
      if (profile.port === 0) profile.port = remote.port;
      profile.model = '';
      upsertPeer(profile);
      ensureSession(profile.deviceId);
      publish();
      return;
    }

    const envelope = parseEnvelope(raw);
    if (!envelope.ok) return;
    const incoming = envelope.envelope;
    if (SELF_IGNORE && incoming.from === self.deviceId) return;
    const session = sessions.get(incoming.from) ?? ensureSession(incoming.from);
    const peer = peers.get(incoming.from);
    if (peer) peer.lastSeenAt = stamp;

    if (incoming.kind === 'hello' || incoming.kind === 'heartbeat') {
      session.lastHeartbeatAt = stamp;
      session.roundTripMs = Math.max(0, stamp - incoming.sentAt);
      session.failureCount = 0;
      if (session.paired && session.state !== 'blocked') session.state = 'connected';
      publish();
      return;
    }

    if (incoming.kind === 'welcome') {
      session.lastHeartbeatAt = stamp;
      publish();
      return;
    }

    target.send('softbus:message', incoming);
    publish();
  }

  function start(): void {
    if (!options.socketFactory) return;
    if (socket) return;
    try {
      const created = options.socketFactory.create();
      created.on('message', (message, remote) => {
        try {
          handleDatagram(message.toString('utf8'), remote);
        } catch {
          /* a malformed datagram must never kill discovery */
        }
      });
      created.on('error', () => {
        /* socket errors are non fatal for a floating overlay */
      });
      socket = created;
      created.bind(port, '::', () => {
        try {
          created.addMembership?.(COAP_MULTICAST_ADDR);
          created.setMulticastLoopback?.(true);
          created.setMulticastTTL?.(1);
        } catch {
          /* membership is best effort */
        }
        announce();
      });
    } catch {
      socket = null;
      return;
    }
    if (heartbeat) clearInterval(heartbeat);
    heartbeat = setInterval(() => {
      try {
        sweep();
        announce();
        for (const session of sessions.values()) {
          if (session.paired && session.state !== 'blocked') deliver(session.deviceId, 'heartbeat', {}, null);
        }
        publish();
      } catch {
        /* the heartbeat loop must survive any single failure */
      }
    }, heartbeatMs);
    heartbeat.unref?.();
    publish();
  }

  function stop(): void {
    if (heartbeat) {
      clearInterval(heartbeat);
      heartbeat = null;
    }
    if (socket) {
      try {
        socket.close();
      } catch {
        /* close is best effort */
      }
      socket = null;
    }
  }

  return {
    start,
    stop,
    identity: () => ({ ...self }),
    peers: () => Array.from(peers.values()).map((peer) => ({ ...peer })),
    sessions: () => Array.from(sessions.values()).map((session) => ({ ...session })),
    announce,
    requestPair(deviceId: string): { ok: true; pin: string } | { ok: false; detail: string } {
      const peer = peers.get(deviceId);
      if (!peer) return { ok: false, detail: 'device not discovered' };
      const session = ensureSession(deviceId);
      if (session.state === 'blocked') return { ok: false, detail: 'device is blocked' };
      const shared = sharedCapabilities(peer);
      if (shared.length === 0) return { ok: false, detail: 'no shared capability' };
      const pin = generatePin(random);
      pendingPins.set(deviceId, pin);
      session.state = 'pairing';
      publish();
      return { ok: true, pin };
    },
    confirmPair(deviceId: string, pin: string): { ok: true } | { ok: false; detail: string } {
      const expected = pendingPins.get(deviceId);
      if (!expected) return { ok: false, detail: 'no pending pairing' };
      if (!pinsMatch(expected, pin)) {
        const session = sessions.get(deviceId);
        if (session) {
          session.failureCount += 1;
          session.state = 'discovered';
        }
        publish();
        return { ok: false, detail: 'pin mismatch' };
      }
      pendingPins.delete(deviceId);
      const peer = peers.get(deviceId);
      const session = sessions.get(deviceId) ?? ensureSession(deviceId);
      session.paired = true;
      session.granted = peer ? sharedCapabilities(peer) : [];
      session.state = 'connected';
      session.lastHeartbeatAt = now();
      publish();
      return { ok: true };
    },
    unpair(deviceId: string): boolean {
      const session = sessions.get(deviceId);
      if (!session) return false;
      session.paired = false;
      session.granted = [];
      session.state = 'discovered';
      pendingPins.delete(deviceId);
      publish();
      return true;
    },
    send(deviceId: string, kind: Envelope['kind'], payload: unknown, capability?: CapabilityBit): boolean {
      return deliver(deviceId, kind, payload, capability ?? null);
    },
    handleIncoming: handleDatagram,
    dispose(): void {
      stop();
      peers.clear();
      sessions.clear();
      pendingPins.clear();
    },
  };
}
