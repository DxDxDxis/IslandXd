/**
 * @file softbus.ts
 * @description 分布式软总线领域模型，字段与行为对齐 OpenHarmony communication_dsoftbus
 * @description 发现层为 CoAP over IPv6 组播，设备信息以 JSON 明文交换，能力以位图协商
 */

export const SOFTBUS_PROTOCOL_VERSION = 1;

export const COAP_MULTICAST_ADDR = 'ff02::1';
export const COAP_SRV_DEFAULT_PORT = 5684;
export const COAP_DEVICE_DISCOVER_URI = 'device_discover';
export const COAP_SERVICE_DISCOVER_URI = 'service_discover';
export const COAP_SERVICE_MSG_URI = 'service_msg';
export const COAP_SERVICE_NOTIFICATION_URI = 'short_notification_message';
export const NSTACKX_MAX_URI_BUFFER_LENGTH = 72;

export const DEVICE_TYPE_DEFAULT = 0xff;

export const SOFTBUS_HEARTBEAT_MS = 5000;
export const SOFTBUS_PEER_TTL_MS = 12_000;
export const SOFTBUS_MAX_ENVELOPE_BYTES = 64 * 1024;
export const CAPABILITY_BITMAP_NUM = 1;
export const CAPABILITY_MAX_BITNUM = 32;

export type DeviceType =
  | 'smartSpeaker'
  | 'desktopPc'
  | 'laptop'
  | 'smartPhone'
  | 'smartPad'
  | 'smartWatch'
  | 'smartCar'
  | 'childrenWatch'
  | 'smartTv'
  | 'unknown';

export const DEVICE_TYPE_IDS: Record<Exclude<DeviceType, 'unknown'>, number> = {
  smartSpeaker: 0x00,
  desktopPc: 0x01,
  laptop: 0x02,
  smartPhone: 0x03,
  smartPad: 0x04,
  smartWatch: 0x05,
  smartCar: 0x06,
  childrenWatch: 0x07,
  smartTv: 0x08,
};

export const DEVICE_TYPE_LABELS: Record<Exclude<DeviceType, 'unknown'>, string> = {
  smartSpeaker: '智能音箱',
  desktopPc: '台式机',
  laptop: '笔记本',
  smartPhone: '手机',
  smartPad: '平板',
  smartWatch: '智能手表',
  smartCar: '智慧屏车机',
  childrenWatch: '儿童手表',
  smartTv: '智慧屏',
};

export const UNKNOWN_DEVICE_TYPE_ID = 0xff;

export function deviceTypeId(type: DeviceType): number {
  return type === 'unknown' ? UNKNOWN_DEVICE_TYPE_ID : DEVICE_TYPE_IDS[type];
}

export function deviceTypeFromId(id: number): DeviceType {
  for (const [name, value] of Object.entries(DEVICE_TYPE_IDS) as Array<[Exclude<DeviceType, 'unknown'>, number]>) {
    if (value === id) return name;
  }
  return 'unknown';
}

export type CapabilityBit =
  | 'hicall'
  | 'profile'
  | 'homevisionPic'
  | 'castPlus'
  | 'aaCapability'
  | 'dvKit'
  | 'ddmpCapability'
  | 'osdCapability'
  | 'share'
  | 'approach'
  | 'virtualLink'
  | 'touch'
  | 'oop'
  | 'oh_approach'
  | 'sd'
  | 'raiseHand'
  | 'pcCollaboration'
  | 'nfc_share'
  | 'twoMeterInterconnect'
  | 'commShare';

export const CAPABILITY_BIT_POSITIONS: Record<CapabilityBit, number> = {
  hicall: 0,
  profile: 1,
  homevisionPic: 2,
  castPlus: 3,
  aaCapability: 4,
  dvKit: 5,
  ddmpCapability: 6,
  osdCapability: 7,
  share: 8,
  approach: 9,
  virtualLink: 10,
  touch: 11,
  oop: 12,
  oh_approach: 13,
  sd: 14,
  raiseHand: 15,
  pcCollaboration: 16,
  nfc_share: 17,
  twoMeterInterconnect: 18,
  commShare: 19,
};

export const CAPABILITY_WIRE_NAMES: Record<CapabilityBit, string> = {
  hicall: 'hicall',
  profile: 'profile',
  homevisionPic: 'homevisionPic',
  castPlus: 'castPlus',
  aaCapability: 'aaCapability',
  dvKit: 'dvKit',
  ddmpCapability: 'ddmpCapability',
  osdCapability: 'osdCapability',
  share: 'share',
  approach: 'approach',
  virtualLink: 'virtualLink',
  touch: 'touch',
  oop: 'oop',
  oh_approach: 'oh_approach',
  sd: 'sd',
  raiseHand: 'raiseHand',
  pcCollaboration: 'pcCollaboration',
  nfc_share: 'nfc_share',
  twoMeterInterconnect: '2mInterconnect',
  commShare: 'commShare',
};

export const CAPABILITY_LABELS: Record<CapabilityBit, string> = {
  hicall: '畅连通话',
  profile: '视频反接',
  homevisionPic: '图库共享',
  castPlus: '无线投屏',
  aaCapability: '分布式输入法',
  dvKit: '设备虚拟化',
  ddmpCapability: '分布式中间件',
  osdCapability: 'OSD 能力',
  share: '共享',
  approach: '靠近发现',
  virtualLink: '虚拟链路',
  touch: '触控',
  oop: 'OOP 能力',
  oh_approach: '鸿蒙靠近',
  sd: 'SD 能力',
  raiseHand: '举手识别',
  pcCollaboration: 'PC 协同',
  nfc_share: 'NFC 分享',
  twoMeterInterconnect: '两米互联',
  commShare: '通信共享',
};

export const ALL_CAPABILITIES = Object.keys(CAPABILITY_BIT_POSITIONS) as CapabilityBit[];

export const DEFAULT_ADVERTISED_CAPABILITIES: readonly CapabilityBit[] = [
  'pcCollaboration',
  'castPlus',
  'commShare',
  'share',
  'ddmpCapability',
];

export function encodeCapabilityBitmap(capabilities: readonly CapabilityBit[]): number[] {
  let word = 0;
  for (const capability of capabilities) {
    const position = CAPABILITY_BIT_POSITIONS[capability];
    if (position === undefined || position >= CAPABILITY_MAX_BITNUM) continue;
    word |= 1 << position;
  }
  return [word >>> 0];
}

export function decodeCapabilityBitmap(bitmap: readonly number[]): CapabilityBit[] {
  const word = bitmap[0] ?? 0;
  const found: CapabilityBit[] = [];
  for (const capability of ALL_CAPABILITIES) {
    const position = CAPABILITY_BIT_POSITIONS[capability];
    if (position === undefined) continue;
    if ((word & (1 << position)) !== 0) found.push(capability);
  }
  return found;
}

export function bitmapHas(bitmap: readonly number[], capability: CapabilityBit): boolean {
  const position = CAPABILITY_BIT_POSITIONS[capability];
  if (position === undefined) return false;
  return ((bitmap[0] ?? 0) & (1 << position)) !== 0;
}

export function intersectBitmap(a: readonly number[], b: readonly number[]): number[] {
  return [(a[0] ?? 0) & (b[0] ?? 0)];
}

export function isCapabilityBit(value: unknown): value is CapabilityBit {
  return typeof value === 'string' && value in CAPABILITY_BIT_POSITIONS;
}

export interface DeviceProfile {
  deviceId: string;
  name: string;
  type: DeviceType;
  model: string;
  address: string;
  port: number;
  capabilityBitmap: number[];
  capabilities: CapabilityBit[];
  deviceHash: string;
  mode: number;
  protocolVersion: number;
  lastSeenAt: number;
}

export type SessionState = 'discovered' | 'pairing' | 'connected' | 'degraded' | 'blocked';

export interface SoftBusSession {
  deviceId: string;
  state: SessionState;
  paired: boolean;
  granted: CapabilityBit[];
  lastHeartbeatAt: number;
  roundTripMs: number | null;
  failureCount: number;
}

export type EnvelopeKind =
  | 'hello'
  | 'welcome'
  | 'heartbeat'
  | 'media.session'
  | 'media.command'
  | 'notification.publish'
  | 'clipboard.sync'
  | 'timer.sync'
  | 'device.info'
  | 'error';

export interface Envelope<T = unknown> {
  id: string;
  kind: EnvelopeKind;
  from: string;
  to: string | null;
  capability: CapabilityBit | null;
  sentAt: number;
  payload: T;
}

export interface TransportError {
  code: 'unreachable' | 'rejected' | 'oversized' | 'malformed' | 'unsupported';
  detail: string;
}

export function createEnvelope<T>(
  kind: EnvelopeKind,
  from: string,
  payload: T,
  capability: CapabilityBit | null = null,
  to: string | null = null,
): Envelope<T> {
  return {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
    kind,
    from,
    to,
    capability,
    sentAt: Date.now(),
    payload,
  };
}

export function isEnvelopeKind(value: unknown): value is EnvelopeKind {
  return (
    value === 'hello' ||
    value === 'welcome' ||
    value === 'heartbeat' ||
    value === 'media.session' ||
    value === 'media.command' ||
    value === 'notification.publish' ||
    value === 'clipboard.sync' ||
    value === 'timer.sync' ||
    value === 'device.info' ||
    value === 'error'
  );
}

export function parseEnvelope(raw: string): { ok: true; envelope: Envelope } | { ok: false; error: TransportError } {
  if (raw.length > SOFTBUS_MAX_ENVELOPE_BYTES) {
    return { ok: false, error: { code: 'oversized', detail: 'envelope exceeds limit' } };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: { code: 'malformed', detail: 'not valid json' } };
  }
  if (typeof parsed !== 'object' || parsed === null) {
    return { ok: false, error: { code: 'malformed', detail: 'not an object' } };
  }
  const value = parsed as Record<string, unknown>;
  if (typeof value.id !== 'string' || value.id.length === 0) {
    return { ok: false, error: { code: 'malformed', detail: 'missing id' } };
  }
  if (!isEnvelopeKind(value.kind)) {
    return { ok: false, error: { code: 'malformed', detail: 'unknown kind' } };
  }
  if (typeof value.from !== 'string' || value.from.length === 0) {
    return { ok: false, error: { code: 'malformed', detail: 'missing from' } };
  }
  return {
    ok: true,
    envelope: {
      id: value.id,
      kind: value.kind,
      from: value.from,
      to: typeof value.to === 'string' ? value.to : null,
      capability: isCapabilityBit(value.capability) ? value.capability : null,
      sentAt: typeof value.sentAt === 'number' ? value.sentAt : Date.now(),
      payload: value.payload,
    },
  };
}

export function isPeerFresh(peer: DeviceProfile, now: number, ttlMs = SOFTBUS_PEER_TTL_MS): boolean {
  return now - peer.lastSeenAt <= ttlMs;
}

export function isSessionAlive(session: SoftBusSession, now: number, ttlMs = SOFTBUS_PEER_TTL_MS): boolean {
  return session.state === 'connected' && now - session.lastHeartbeatAt <= ttlMs;
}

export function canSend(session: SoftBusSession, capability: CapabilityBit): boolean {
  if (!session.paired) return false;
  if (session.state === 'blocked') return false;
  return session.granted.includes(capability);
}

export function deviceLabel(profile: DeviceProfile): string {
  const model = profile.model.length > 0 ? ` ${profile.model}` : '';
  return `${profile.name}${model}`;
}

export const PAIRING_PIN_LENGTH = 6;

export function generatePin(random: () => number = Math.random): string {
  let pin = '';
  for (let i = 0; i < PAIRING_PIN_LENGTH; i += 1) {
    pin += Math.floor(random() * 10).toString();
  }
  return pin;
}

export function appendPinDigit(pin: string, digit: string): string {
  if (!/^[0-9]$/.test(digit)) return pin;
  if (pin.length >= PAIRING_PIN_LENGTH) return pin;
  return pin + digit;
}

export function backspacePin(pin: string): string {
  return pin.slice(0, Math.max(0, pin.length - 1));
}

export function isPinComplete(pin: string): boolean {
  return pin.length === PAIRING_PIN_LENGTH;
}

export function pinsMatch(expected: string, provided: string): boolean {
  if (expected.length !== provided.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= expected.charCodeAt(i) ^ provided.charCodeAt(i);
  }
  return diff === 0;
}
