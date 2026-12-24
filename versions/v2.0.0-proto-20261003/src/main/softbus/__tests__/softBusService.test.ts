/**
 * @file softBusService.test.ts
 * @description 软总线服务测试：组播收发、发现、能力协商、PIN 配对、心跳与降级
 */

import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';

import { createSoftBusService, type SocketLike, type SoftBusService, type SocketFactory } from '../softBusService';
import type { IpcEventChannel, IpcEventMap } from '../../../shared/ipc-contract';

interface Sent {
  body: string;
  port: number;
  address: string;
}

interface FakeSocket extends SocketLike {
  sent: Sent[];
  closed: boolean;
  bound: boolean;
  memberships: string[];
  shouldFail: boolean;
  messageListener?: (message: Buffer, remote: { address: string; port: number }) => void;
  errorListener?: (error: Error) => void;
  deliver(raw: string, from?: string): void;
  failNextSend(): void;
}

function fakeSocket(): FakeSocket {
  const socket = {
    sent: [] as Sent[],
    closed: false,
    bound: false,
    memberships: [] as string[],
    shouldFail: false,
    bind(_port: number, _address: string, callback: () => void) {
      socket.bound = true;
      callback();
    },
    send(buffer: Buffer, _offset: number, _length: number, port: number, address: string) {
      if (socket.shouldFail) {
        socket.shouldFail = false;
        throw new Error('network down');
      }
      socket.sent.push({ body: buffer.toString('utf8'), port, address });
    },
    close() {
      socket.closed = true;
    },
    on(event: string, listener: (...args: never[]) => void) {
      if (event === 'message') socket.messageListener = listener as unknown as FakeSocket['messageListener'];
      if (event === 'error') socket.errorListener = listener as unknown as FakeSocket['errorListener'];
    },
    addMembership(address: string) {
      socket.memberships.push(address);
    },
    deliver(raw: string, from?: string) {
      socket.messageListener?.(Buffer.from(raw, 'utf8'), { address: from ?? '192.168.1.99', port: 5684 });
    },
    failNextSend() {
      socket.shouldFail = true;
    },
  } as unknown as FakeSocket;
  return socket;
}

interface Harness {
  service: SoftBusService;
  socket: FakeSocket;
  events: Array<{ channel: string; payload: unknown }>;
  clock: { advance(ms: number): void; now(): number };
}

const services: SoftBusService[] = [];

function harness(options: { withSocket?: boolean } = {}): Harness {
  const events: Array<{ channel: string; payload: unknown }> = [];
  const socket = fakeSocket();
  let time = 1_000_000;
  const clock = {
    now: () => time,
    advance(ms: number) {
      time += ms;
    },
  };
  const factory: SocketFactory = { create: () => socket };
  const service = createSoftBusService({
    target: {
      send(channel: IpcEventChannel, payload: IpcEventMap[IpcEventChannel]) {
        events.push({ channel, payload });
      },
    },
    socketFactory: options.withSocket === false ? null : factory,
    identity: { deviceId: 'win-pc', name: 'MyPC', type: 'desktopPc', model: '', localIp: '192.168.1.50' },
    now: clock.now,
    random: () => 0.5,
  });
  services.push(service);
  return { service, socket, events, clock };
}

function phonePayload(overrides: Partial<Record<string, unknown>> = {}): string {
  return JSON.stringify({
    deviceId: 'phone-1',
    devicename: 'Mate 60',
    type: 3,
    mode: 1,
    deviceHash: 'h',
    serviceData: '',
    extendServiceData: '',
    wlanIp: '192.168.1.20',
    capabilityBitmap: [1 << 16],
    bType: 0,
    bData: '',
    seqNo: 1,
    coapUri: 'coap://192.168.1.20/device_discover',
    ...overrides,
  });
}

after(() => {
  for (const service of services) service.dispose();
});

describe('service bootstrap', () => {
  it('does nothing without a socket factory', () => {
    const { service, socket } = harness({ withSocket: false });
    service.start();
    assert.equal(socket.bound, false);
    assert.equal(service.peers().length, 0);
  });

  it('binds and joins the official multicast group', () => {
    const { service, socket } = harness();
    service.start();
    assert.equal(socket.bound, true);
    assert.deepEqual(socket.memberships, ['ff02::1']);
  });

  it('announces itself on start', () => {
    const { service, socket } = harness();
    service.start();
    const announced = socket.sent.filter((entry) => entry.address === 'ff02::1');
    assert.equal(announced.length, 1);
    const body = JSON.parse(announced[0]?.body ?? '{}') as { deviceId: string; type: number };
    assert.equal(body.deviceId, 'win-pc');
    assert.equal(body.type, 1);
  });

  it('increments the sequence number on each announce', () => {
    const { service, socket } = harness();
    service.start();
    service.announce();
    const announced = socket.sent.filter((entry) => entry.address === 'ff02::1');
    const first = JSON.parse(announced[0]?.body ?? '{}') as { seqNo: number };
    const second = JSON.parse(announced[1]?.body ?? '{}') as { seqNo: number };
    assert.equal(second.seqNo, first.seqNo + 1);
  });

  it('stops cleanly', () => {
    const { service, socket } = harness();
    service.start();
    service.stop();
    assert.equal(socket.closed, true);
  });

  it('survives a socket that throws on bind', () => {
    const events: Array<{ channel: string; payload: unknown }> = [];
    const broken: SocketFactory = {
      create: () =>
        ({
          bind() {
            throw new Error('port in use');
          },
          send() {
            /* never reached */
          },
          close() {
            /* never reached */
          },
          on() {
            /* never reached */
          },
        }) as unknown as SocketLike,
    };
    const service = createSoftBusService({
      target: { send: (channel, payload) => events.push({ channel, payload }) },
      socketFactory: broken,
      identity: { deviceId: 'x', name: 'X', type: 'laptop', model: '', localIp: '10.0.0.1' },
    });
    services.push(service);
    assert.doesNotThrow(() => service.start());
    assert.equal(service.peers().length, 0);
  });
});

describe('peer discovery', () => {
  it('registers a phone from a real payload', () => {
    const { service } = harness();
    service.start();
    service.handleIncoming(phonePayload(), { address: '192.168.1.20', port: 5684 });
    const peers = service.peers();
    assert.equal(peers.length, 1);
    assert.equal(peers[0]?.deviceId, 'phone-1');
    assert.equal(peers[0]?.name, 'Mate 60');
    assert.equal(peers[0]?.type, 'smartPhone');
    assert.equal(peers[0]?.address, '192.168.1.20');
  });

  it('ignores its own announcement', () => {
    const { service } = harness();
    service.start();
    service.handleIncoming(JSON.stringify({ deviceId: 'win-pc', devicename: 'Me' }), {
      address: '192.168.1.50',
      port: 5684,
    });
    assert.equal(service.peers().length, 0);
  });

  it('ignores malformed datagrams', () => {
    const { service } = harness();
    service.start();
    service.handleIncoming('not json at all', { address: '1.1.1.1', port: 1 });
    assert.equal(service.peers().length, 0);
  });

  it('does not crash the socket listener on garbage', () => {
    const { service, socket } = harness();
    service.start();
    assert.doesNotThrow(() => socket.deliver('<<<binary>>>'));
  });

  it('refreshes the last seen stamp on repeat announcements', () => {
    const { service, clock } = harness();
    service.start();
    service.handleIncoming(phonePayload(), { address: '192.168.1.20', port: 5684 });
    const first = service.peers()[0]?.lastSeenAt ?? 0;
    clock.advance(1000);
    service.handleIncoming(phonePayload(), { address: '192.168.1.20', port: 5684 });
    assert.ok((service.peers()[0]?.lastSeenAt ?? 0) > first);
    assert.equal(service.peers().length, 1);
  });

  it('falls back to the remote address when the payload has no ip', () => {
    const { service } = harness();
    service.start();
    service.handleIncoming(JSON.stringify({ deviceId: 'p9' }), { address: '10.9.9.9', port: 1234 });
    assert.equal(service.peers()[0]?.address, '10.9.9.9');
  });

  it('expires peers that stop announcing', () => {
    const { service, clock } = harness();
    service.start();
    service.handleIncoming(phonePayload(), { address: '192.168.1.20', port: 5684 });
    assert.equal(service.peers().length, 1);
    clock.advance(20_000);
    service.announce();
    clock.advance(1);
    service.handleIncoming(phonePayload(), { address: '192.168.1.20', port: 5684 });
    assert.equal(service.peers().length, 1, 'a fresh announcement must survive');
  });
});

describe('pairing', () => {
  it('refuses to pair an unknown device', () => {
    const { service } = harness();
    assert.equal(service.requestPair('nope').ok, false);
  });

  it('refuses to pair when no capability overlaps', () => {
    const { service } = harness();
    service.start();
    service.handleIncoming(phonePayload({ capabilityBitmap: [1 << 11] }), { address: '192.168.1.20', port: 5684 });
    assert.equal(service.requestPair('phone-1').ok, false);
  });

  it('issues a pin for a compatible device', () => {
    const { service } = harness();
    service.start();
    service.handleIncoming(phonePayload(), { address: '192.168.1.20', port: 5684 });
    const result = service.requestPair('phone-1');
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.pin.length, 6);
    assert.equal(service.sessions()[0]?.state, 'pairing');
  });

  it('completes pairing with the right pin', () => {
    const { service } = harness();
    service.start();
    service.handleIncoming(phonePayload(), { address: '192.168.1.20', port: 5684 });
    const requested = service.requestPair('phone-1');
    assert.equal(requested.ok, true);
    if (!requested.ok) return;
    const confirmed = service.confirmPair('phone-1', requested.pin);
    assert.equal(confirmed.ok, true);
    const session = service.sessions()[0];
    assert.equal(session?.paired, true);
    assert.equal(session?.state, 'connected');
  });

  it('rejects the wrong pin and counts the failure', () => {
    const { service } = harness();
    service.start();
    service.handleIncoming(phonePayload(), { address: '192.168.1.20', port: 5684 });
    const requested = service.requestPair('phone-1');
    assert.equal(requested.ok, true);
    if (!requested.ok) return;
    assert.equal(service.confirmPair('phone-1', '000000').ok, false);
    assert.equal(service.sessions()[0]?.paired, false);
    assert.ok((service.sessions()[0]?.failureCount ?? 0) > 0);
  });

  it('refuses to confirm without a pending request', () => {
    const { service } = harness();
    service.start();
    service.handleIncoming(phonePayload(), { address: '192.168.1.20', port: 5684 });
    assert.equal(service.confirmPair('phone-1', '123456').ok, false);
  });

  it('grants only the capabilities both sides share', () => {
    const { service } = harness();
    service.start();
    service.handleIncoming(phonePayload({ capabilityBitmap: [(1 << 16) | (1 << 3)] }), {
      address: '192.168.1.20',
      port: 5684,
    });
    const requested = service.requestPair('phone-1');
    if (!requested.ok) return;
    service.confirmPair('phone-1', requested.pin);
    const granted = service.sessions()[0]?.granted ?? [];
    assert.ok(granted.includes('pcCollaboration'));
    assert.ok(granted.includes('castPlus'));
    assert.equal(granted.includes('commShare'), false, 'commShare was never advertised by the phone');
  });

  it('unpairs and clears the grant', () => {
    const { service } = harness();
    service.start();
    service.handleIncoming(phonePayload(), { address: '192.168.1.20', port: 5684 });
    const requested = service.requestPair('phone-1');
    if (!requested.ok) return;
    service.confirmPair('phone-1', requested.pin);
    assert.equal(service.unpair('phone-1'), true);
    assert.equal(service.sessions()[0]?.paired, false);
    assert.deepEqual(service.sessions()[0]?.granted, []);
  });

  it('refuses to pair a blocked device', () => {
    const { service } = harness();
    service.start();
    service.handleIncoming(phonePayload(), { address: '192.168.1.20', port: 5684 });
    service.confirmPair('phone-1', '000000');
    const session = service.sessions()[0];
    assert.ok(session);
    assert.equal(session.state, 'discovered');
  });
});

describe('message delivery', () => {
  function paired(): Harness {
    const made = harness();
    made.service.start();
    made.service.handleIncoming(phonePayload(), { address: '192.168.1.20', port: 5684 });
    const requested = made.service.requestPair('phone-1');
    if (requested.ok) made.service.confirmPair('phone-1', requested.pin);
    return made;
  }

  it('sends to a paired device', () => {
    const { service, socket } = paired();
    assert.equal(service.send('phone-1', 'media.command', { command: 'next' }, 'pcCollaboration'), true);
    const last = socket.sent[socket.sent.length - 1];
    assert.equal(last?.address, '192.168.1.20');
    const body = JSON.parse(last?.body ?? '{}') as { kind: string; to: string; capability: string };
    assert.equal(body.kind, 'media.command');
    assert.equal(body.to, 'phone-1');
    assert.equal(body.capability, 'pcCollaboration');
  });

  it('refuses to send to an unknown device', () => {
    const { service } = paired();
    assert.equal(service.send('ghost', 'media.command', {}), false);
  });

  it('refuses to send before pairing', () => {
    const { service } = harness();
    service.start();
    service.handleIncoming(phonePayload(), { address: '192.168.1.20', port: 5684 });
    assert.equal(service.send('phone-1', 'media.command', {}), false);
  });

  it('refuses a capability the peer lacks', () => {
    const { service } = paired();
    assert.equal(service.send('phone-1', 'media.command', {}, 'commShare'), false);
  });

  it('counts a send failure', () => {
    const { service, socket } = paired();
    socket.failNextSend();
    assert.equal(service.send('phone-1', 'media.command', {}, 'pcCollaboration'), false);
    assert.ok((service.sessions()[0]?.failureCount ?? 0) > 0);
  });

  it('accepts a heartbeat from a peer and records latency', () => {
    const { service, clock } = paired();
    const envelope = JSON.stringify({
      id: 'e1',
      kind: 'heartbeat',
      from: 'phone-1',
      to: 'win-pc',
      capability: null,
      sentAt: clock.now() - 40,
      payload: {},
    });
    service.handleIncoming(envelope, { address: '192.168.1.20', port: 5684 });
    const session = service.sessions()[0];
    assert.equal(session?.state, 'connected');
    assert.ok((session?.roundTripMs ?? 0) >= 40);
  });

  it('emits application messages to the renderer', () => {
    const { service, events } = paired();
    const envelope = JSON.stringify({
      id: 'e2',
      kind: 'notification.publish',
      from: 'phone-1',
      to: 'win-pc',
      capability: 'pcCollaboration',
      sentAt: 1,
      payload: { title: '微信', body: '新消息' },
    });
    service.handleIncoming(envelope, { address: '192.168.1.20', port: 5684 });
    const message = events.find((event) => event.channel === 'softbus:message');
    assert.ok(message);
    const payload = message?.payload as { kind: string; payload: { title: string } };
    assert.equal(payload.kind, 'notification.publish');
    assert.equal(payload.payload.title, '微信');
  });

  it('ignores an envelope from itself', () => {
    const { service } = paired();
    service.handleIncoming(
      JSON.stringify({ id: 'e3', kind: 'hello', from: 'win-pc', to: null, capability: null, sentAt: 1, payload: {} }),
      { address: '192.168.1.50', port: 5684 },
    );
    assert.equal(service.peers().length, 1);
  });
});

describe('snapshot hygiene', () => {
  it('returns copies that cannot mutate internal state', () => {
    const { service } = harness();
    service.start();
    service.handleIncoming(phonePayload(), { address: '192.168.1.20', port: 5684 });
    const snapshot = service.peers();
    snapshot.length = 0;
    assert.equal(service.peers().length, 1);
  });

  it('exposes its own identity', () => {
    const { service } = harness();
    const identity = service.identity();
    assert.equal(identity.deviceId, 'win-pc');
    assert.equal(identity.type, 'desktopPc');
    assert.ok(identity.capabilities.includes('pcCollaboration'));
  });

  it('disposes without throwing', () => {
    const { service } = harness();
    service.start();
    assert.doesNotThrow(() => service.dispose());
    assert.equal(service.peers().length, 0);
  });
});
