/**
 * @file discoveryCodec.test.ts
 * @description 发现报文编解码测试：字段名对齐 nstackx、真机报文可解析、异常报文不崩
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  addressFromCoapUri,
  buildCoapUri,
  parseServiceDiscover,
  prepareServiceDiscover,
  toDeviceProfile,
  type DiscoverInfo,
} from '../discoveryCodec';
import {
  COAP_SRV_DEFAULT_PORT,
  DEFAULT_ADVERTISED_CAPABILITIES,
  bitmapHas,
  decodeCapabilityBitmap,
  encodeCapabilityBitmap,
  intersectBitmap,
} from '../../../shared/softbus';

function info(partial: Partial<DiscoverInfo> = {}): DiscoverInfo {
  return {
    deviceId: 'winisland-abc123',
    deviceName: 'MyWindowsPC',
    deviceType: 'desktopPc',
    deviceHash: 'hash-0001',
    capabilityBitmap: encodeCapabilityBitmap(DEFAULT_ADVERTISED_CAPABILITIES),
    localIp: '192.168.1.50',
    mode: 0,
    businessType: 0,
    businessData: '',
    serviceData: '',
    extendServiceData: '',
    sequenceNumber: 7,
    isBroadcast: true,
    ipv6: false,
    ...partial,
  };
}

describe('encode', () => {
  it('uses the exact wire field names', () => {
    const parsed = JSON.parse(prepareServiceDiscover(info())) as Record<string, unknown>;
    for (const field of [
      'deviceId',
      'devicename',
      'wlanIp',
      'deviceHash',
      'capabilityBitmap',
      'mode',
      'bType',
      'bData',
      'serviceData',
      'extendServiceData',
      'seqNo',
      'coapUri',
      'type',
    ]) {
      assert.ok(field in parsed, `${field} must be present`);
    }
  });

  it('writes capabilityBitmap as an array of numbers', () => {
    const parsed = JSON.parse(prepareServiceDiscover(info())) as { capabilityBitmap: unknown };
    assert.ok(Array.isArray(parsed.capabilityBitmap));
    for (const word of parsed.capabilityBitmap) assert.equal(typeof word, 'number');
  });

  it('writes the desktop pc device type id', () => {
    const parsed = JSON.parse(prepareServiceDiscover(info({ deviceType: 'desktopPc' }))) as { type: number };
    assert.equal(parsed.type, 0x01);
  });

  it('writes the laptop device type id', () => {
    const parsed = JSON.parse(prepareServiceDiscover(info({ deviceType: 'laptop' }))) as { type: number };
    assert.equal(parsed.type, 0x02);
  });

  it('keeps an unknown device type within one byte', () => {
    const parsed = JSON.parse(prepareServiceDiscover(info({ deviceType: 'unknown' }))) as { type: number };
    assert.equal(parsed.type, 0xff);
  });

  it('emits an ipv6 coap uri in brackets', () => {
    const parsed = JSON.parse(prepareServiceDiscover(info({ localIp: 'fe80::1', ipv6: true }))) as { coapUri: string };
    assert.equal(parsed.coapUri, 'coap://[fe80::1]/device_discover');
  });

  it('emits an ipv4 coap uri without brackets', () => {
    const parsed = JSON.parse(prepareServiceDiscover(info())) as { coapUri: string };
    assert.equal(parsed.coapUri, 'coap://192.168.1.50/device_discover');
  });

  it('omits coapUri when not broadcasting', () => {
    const parsed = JSON.parse(prepareServiceDiscover(info({ isBroadcast: false }))) as { coapUri?: string };
    assert.equal('coapUri' in parsed, false);
  });

  it('produces output it can read back', () => {
    assert.equal(parseServiceDiscover(prepareServiceDiscover(info())).ok, true);
  });
});

describe('decode real device payloads', () => {
  it('parses a harmonyos phone payload', () => {
    const phone = JSON.stringify({
      deviceId: 'harmony-phone-01',
      devicename: 'Mate 60 Pro',
      type: 3,
      mode: 1,
      deviceHash: 'abcdef',
      serviceData: '',
      extendServiceData: '',
      wlanIp: '192.168.1.20',
      capabilityBitmap: [1 << 16],
      bType: 0,
      bData: '',
      seqNo: 42,
      coapUri: 'coap://192.168.1.20/device_discover',
    });
    const result = parseServiceDiscover(phone);
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.device.deviceId, 'harmony-phone-01');
    assert.equal(result.device.deviceName, 'Mate 60 Pro');
    assert.equal(result.device.deviceType, 'smartPhone');
    assert.equal(result.device.wlanIp, '192.168.1.20');
    assert.equal(result.device.capabilities.includes('pcCollaboration'), true);
    assert.equal(result.device.sequenceNumber, 42);
  });

  it('recognises every official device type id', () => {
    const ids: Array<[number, string]> = [
      [0, 'smartSpeaker'],
      [1, 'desktopPc'],
      [2, 'laptop'],
      [3, 'smartPhone'],
      [4, 'smartPad'],
      [5, 'smartWatch'],
      [6, 'smartCar'],
      [7, 'childrenWatch'],
      [8, 'smartTv'],
    ];
    for (const [id, expected] of ids) {
      const result = parseServiceDiscover(JSON.stringify({ deviceId: 'd', type: id }));
      assert.equal(result.ok, true);
      if (!result.ok) continue;
      assert.equal(result.device.deviceType, expected, `id ${id} should map to ${expected}`);
    }
  });

  it('falls back to unknown for an unmapped type id', () => {
    const result = parseServiceDiscover(JSON.stringify({ deviceId: 'd', type: 99 }));
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.device.deviceType, 'unknown');
  });

  it('accepts capabilityBitmap entries sent as numeric strings', () => {
    const result = parseServiceDiscover(JSON.stringify({ deviceId: 'd', capabilityBitmap: ['65536'] }));
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.device.capabilities.includes('pcCollaboration'), true);
  });

  it('tolerates a payload with only a deviceId', () => {
    const result = parseServiceDiscover(JSON.stringify({ deviceId: 'd' }));
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.deepEqual(result.device.capabilities, []);
    assert.equal(result.device.coapUri, null);
  });

  it('reads a tablet as a tablet', () => {
    const result = parseServiceDiscover(JSON.stringify({ deviceId: 't', devicename: 'MatePad', type: 4 }));
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.device.deviceType, 'smartPad');
    assert.equal(result.device.deviceName, 'MatePad');
  });
});

describe('decode rejects bad input', () => {
  it('rejects non json', () => {
    assert.equal(parseServiceDiscover('{oops').ok, false);
  });

  it('rejects non objects', () => {
    assert.equal(parseServiceDiscover('42').ok, false);
    assert.equal(parseServiceDiscover('null').ok, false);
    assert.equal(parseServiceDiscover('"text"').ok, false);
  });

  it('rejects a payload without a deviceId', () => {
    assert.equal(parseServiceDiscover(JSON.stringify({ devicename: 'x' })).ok, false);
  });

  it('rejects an empty deviceId', () => {
    assert.equal(parseServiceDiscover(JSON.stringify({ deviceId: '' })).ok, false);
  });

  it('rejects an empty string', () => {
    assert.equal(parseServiceDiscover('').ok, false);
  });
});

describe('coap uri helper', () => {
  it('adds brackets for ipv6', () => {
    assert.equal(buildCoapUri('fe80::1', true), 'coap://[fe80::1]/device_discover');
  });

  it('leaves ipv4 alone', () => {
    assert.equal(buildCoapUri('10.0.0.5', false), 'coap://10.0.0.5/device_discover');
  });

  it('extracts host and port from an ipv6 uri', () => {
    assert.deepEqual(addressFromCoapUri('coap://[fe80::1]:5683/device_discover', 'x'), {
      address: 'fe80::1',
      port: 5683,
    });
  });

  it('defaults to the coap port when omitted', () => {
    const endpoint = addressFromCoapUri('coap://192.168.1.9/device_discover', 'x');
    assert.equal(endpoint.address, '192.168.1.9');
    assert.equal(endpoint.port, COAP_SRV_DEFAULT_PORT);
  });

  it('falls back when the uri is missing or malformed', () => {
    assert.deepEqual(addressFromCoapUri(null, '192.168.1.9'), {
      address: '192.168.1.9',
      port: COAP_SRV_DEFAULT_PORT,
    });
    assert.deepEqual(addressFromCoapUri('garbage', '192.168.1.9'), {
      address: '192.168.1.9',
      port: COAP_SRV_DEFAULT_PORT,
    });
  });
});

describe('profile assembly', () => {
  it('builds a profile with the endpoint from the uri', () => {
    const parsed = parseServiceDiscover(
      JSON.stringify({
        deviceId: 'p1',
        devicename: 'MatePad',
        type: 4,
        wlanIp: '192.168.1.33',
        capabilityBitmap: [8],
        coapUri: 'coap://192.168.1.33/device_discover',
      }),
    );
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const built = toDeviceProfile(parsed.device, 1000);
    assert.equal(built.name, 'MatePad');
    assert.equal(built.address, '192.168.1.33');
    assert.equal(built.port, COAP_SRV_DEFAULT_PORT);
    assert.equal(built.lastSeenAt, 1000);
  });

  it('uses the deviceId as a name when the name is empty', () => {
    const parsed = parseServiceDiscover(JSON.stringify({ deviceId: 'bare-id' }));
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(toDeviceProfile(parsed.device, 0).name, 'bare-id');
  });

  it('falls back to wlanIp when there is no uri', () => {
    const parsed = parseServiceDiscover(JSON.stringify({ deviceId: 'x', wlanIp: '10.0.0.7' }));
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(toDeviceProfile(parsed.device, 0).address, '10.0.0.7');
  });
});

describe('capability bitmap algebra', () => {
  it('round trips the advertised set', () => {
    const encoded = encodeCapabilityBitmap(DEFAULT_ADVERTISED_CAPABILITIES);
    const decoded = decodeCapabilityBitmap(encoded);
    for (const capability of DEFAULT_ADVERTISED_CAPABILITIES) {
      assert.ok(decoded.includes(capability), `${capability} must survive the round trip`);
    }
  });

  it('sets the pc collaboration bit', () => {
    assert.equal(bitmapHas(encodeCapabilityBitmap(['pcCollaboration']), 'pcCollaboration'), true);
  });

  it('does not set bits that were not requested', () => {
    const encoded = encodeCapabilityBitmap(['castPlus']);
    assert.equal(bitmapHas(encoded, 'castPlus'), true);
    assert.equal(bitmapHas(encoded, 'pcCollaboration'), false);
  });

  it('intersects to the shared bits only', () => {
    const shared = intersectBitmap(
      encodeCapabilityBitmap(['pcCollaboration', 'castPlus']),
      encodeCapabilityBitmap(['castPlus', 'commShare']),
    );
    assert.equal(bitmapHas(shared, 'castPlus'), true);
    assert.equal(bitmapHas(shared, 'pcCollaboration'), false);
    assert.equal(bitmapHas(shared, 'commShare'), false);
  });

  it('produces an empty intersection when nothing matches', () => {
    const shared = intersectBitmap(encodeCapabilityBitmap(['share']), encodeCapabilityBitmap(['touch']));
    assert.deepEqual(decodeCapabilityBitmap(shared), []);
  });

  it('ignores unknown capability names', () => {
    assert.deepEqual(encodeCapabilityBitmap(['nope' as never]), [0]);
  });
});
