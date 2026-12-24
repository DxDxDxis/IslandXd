/**
 * @file discoveryCodec.ts
 * @description CoAP 发现报文编解码，字段名与取值对齐 nstackx json_payload.c
 * @description 只读解析必须容忍缺失字段，因为真机报文按模式裁剪字段
 */

import {
  CAPABILITY_BIT_POSITIONS,
  COAP_DEVICE_DISCOVER_URI,
  COAP_SRV_DEFAULT_PORT,
  DEVICE_TYPE_DEFAULT,
  UNKNOWN_DEVICE_TYPE_ID,
  decodeCapabilityBitmap,
  deviceTypeFromId,
  isCapabilityBit,
  type CapabilityBit,
  type DeviceProfile,
  type DeviceType,
} from '../../shared/softbus';

export const JSON_COAP_URI = 'coapUri';
export const JSON_CAPABILITY_BITMAP = 'capabilityBitmap';
export const JSON_DEVICE_ID = 'deviceId';
export const JSON_DEVICE_NAME = 'devicename';
export const JSON_DEVICE_WLAN_IP = 'wlanIp';
export const JSON_DEVICE_TYPE = 'type';
export const JSON_DEVICE_TYPE_EXTERN = 'typeEx';
export const JSON_REQUEST_MODE = 'mode';
export const JSON_DEVICE_HASH = 'deviceHash';
export const JSON_SERVICE_DATA = 'serviceData';
export const JSON_BUSINESS_TYPE = 'bType';
export const JSON_BUSINESS_DATA = 'bData';
export const JSON_EXTEND_SERVICE_DATA = 'extendServiceData';
export const JSON_SEQUENCE_NUMBER = 'seqNo';

export interface DiscoverInfo {
  deviceId: string;
  deviceName: string;
  deviceType: DeviceType;
  deviceHash: string;
  capabilityBitmap: number[];
  localIp: string;
  mode: number;
  businessType: number;
  businessData: string;
  serviceData: string;
  extendServiceData: string;
  sequenceNumber: number;
  isBroadcast: boolean;
  ipv6: boolean;
}

export function buildCoapUri(ip: string, ipv6: boolean): string {
  const host = ipv6 && ip.includes(':') && !ip.startsWith('[') ? `[${ip}]` : ip;
  return `coap://${host}/${COAP_DEVICE_DISCOVER_URI}`;
}

export function prepareServiceDiscover(info: DiscoverInfo): string {
  const payload: Record<string, unknown> = {
    [JSON_DEVICE_ID]: info.deviceId,
    [JSON_DEVICE_NAME]: info.deviceName,
    [JSON_REQUEST_MODE]: info.mode,
    [JSON_DEVICE_HASH]: info.deviceHash,
    [JSON_SERVICE_DATA]: info.serviceData,
    [JSON_EXTEND_SERVICE_DATA]: info.extendServiceData,
    [JSON_DEVICE_WLAN_IP]: info.localIp,
    [JSON_CAPABILITY_BITMAP]: info.capabilityBitmap,
    [JSON_BUSINESS_TYPE]: info.businessType,
    [JSON_BUSINESS_DATA]: info.businessData,
  };

  const typeId = info.deviceType === 'unknown' ? UNKNOWN_DEVICE_TYPE_ID : typeIdOf(info.deviceType);
  if (typeId <= 0xff) {
    payload[JSON_DEVICE_TYPE] = typeId;
  } else {
    payload[JSON_DEVICE_TYPE] = DEVICE_TYPE_DEFAULT;
    payload[JSON_DEVICE_TYPE_EXTERN] = typeId;
  }

  if (info.isBroadcast) {
    payload[JSON_COAP_URI] = buildCoapUri(info.localIp, info.ipv6);
  }
  payload[JSON_SEQUENCE_NUMBER] = info.sequenceNumber;

  return JSON.stringify(payload);
}

function typeIdOf(type: DeviceType): number {
  const ids: Record<Exclude<DeviceType, 'unknown'>, number> = {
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
  return type === 'unknown' ? UNKNOWN_DEVICE_TYPE_ID : ids[type];
}

function readString(source: Record<string, unknown>, key: string): string {
  const value = source[key];
  return typeof value === 'string' ? value : '';
}

function readNumber(source: Record<string, unknown>, key: string, fallback: number): number {
  const value = source[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function readBitmap(source: Record<string, unknown>): number[] {
  const value = source[JSON_CAPABILITY_BITMAP];
  if (!Array.isArray(value)) return [];
  const words: number[] = [];
  for (const entry of value) {
    if (typeof entry === 'number' && Number.isFinite(entry)) words.push(entry >>> 0);
    else if (typeof entry === 'string' && /^\d+$/.test(entry)) words.push(Number(entry) >>> 0);
  }
  return words;
}

export interface ParsedDevice {
  deviceId: string;
  deviceName: string;
  deviceType: DeviceType;
  deviceHash: string;
  wlanIp: string;
  capabilityBitmap: number[];
  capabilities: CapabilityBit[];
  mode: number;
  serviceData: string;
  sequenceNumber: number;
  coapUri: string | null;
}

export function parseServiceDiscover(raw: string): { ok: true; device: ParsedDevice } | { ok: false; detail: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, detail: 'not valid json' };
  }
  if (typeof parsed !== 'object' || parsed === null) return { ok: false, detail: 'not an object' };
  const source = parsed as Record<string, unknown>;

  const deviceId = readString(source, JSON_DEVICE_ID);
  if (deviceId.length === 0) return { ok: false, detail: 'missing deviceId' };

  const typeValue = readNumber(source, JSON_DEVICE_TYPE, UNKNOWN_DEVICE_TYPE_ID);
  const externValue = readNumber(source, JSON_DEVICE_TYPE_EXTERN, -1);
  const resolvedType = typeValue === DEVICE_TYPE_DEFAULT && externValue > 0 ? externValue : typeValue;

  const bitmap = readBitmap(source);
  const coapUriRaw = readString(source, JSON_COAP_URI);

  return {
    ok: true,
    device: {
      deviceId,
      deviceName: readString(source, JSON_DEVICE_NAME),
      deviceType: deviceTypeFromId(resolvedType),
      deviceHash: readString(source, JSON_DEVICE_HASH),
      wlanIp: readString(source, JSON_DEVICE_WLAN_IP),
      capabilityBitmap: bitmap,
      capabilities: decodeCapabilityBitmap(bitmap),
      mode: readNumber(source, JSON_REQUEST_MODE, 0),
      serviceData: readString(source, JSON_SERVICE_DATA),
      sequenceNumber: readNumber(source, JSON_SEQUENCE_NUMBER, 0),
      coapUri: coapUriRaw.length > 0 ? coapUriRaw : null,
    },
  };
}

export function addressFromCoapUri(uri: string | null, fallbackIp: string): { address: string; port: number } {
  if (!uri) return { address: fallbackIp, port: COAP_SRV_DEFAULT_PORT };
  const match = /^coap:\/\/\[?([^\]/]+)\]?(?::(\d+))?/i.exec(uri);
  if (!match) return { address: fallbackIp, port: COAP_SRV_DEFAULT_PORT };
  const host = match[1];
  const port = match[2];
  if (!host) return { address: fallbackIp, port: COAP_SRV_DEFAULT_PORT };
  return { address: host, port: port ? Number(port) : COAP_SRV_DEFAULT_PORT };
}

export function toDeviceProfile(parsed: ParsedDevice, now: number): DeviceProfile {
  const endpoint = addressFromCoapUri(parsed.coapUri, parsed.wlanIp);
  return {
    deviceId: parsed.deviceId,
    name: parsed.deviceName.length > 0 ? parsed.deviceName : parsed.deviceId,
    type: parsed.deviceType,
    model: '',
    address: endpoint.address,
    port: endpoint.port,
    capabilityBitmap: parsed.capabilityBitmap,
    capabilities: parsed.capabilities,
    deviceHash: parsed.deviceHash,
    mode: parsed.mode,
    protocolVersion: 1,
    lastSeenAt: now,
  };
}

export function capabilitiesToWireNames(capabilities: readonly CapabilityBit[]): string[] {
  const names: string[] = [];
  for (const capability of capabilities) {
    if (CAPABILITY_BIT_POSITIONS[capability] === undefined) continue;
    names.push(capability);
  }
  return names;
}

export function isKnownCapabilityName(name: string): boolean {
  return isCapabilityBit(name);
}
