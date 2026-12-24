/**
 * @file softbus.test.ts
 * @description 软总线领域模型测试：能力位图、设备类型、信封、配对与存活判定
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  ALL_CAPABILITIES,
  CAPABILITY_BIT_POSITIONS,
  CAPABILITY_LABELS,
  CAPABILITY_WIRE_NAMES,
  COAP_MULTICAST_ADDR,
  COAP_SRV_DEFAULT_PORT,
  DEVICE_TYPE_IDS,
  PAIRING_PIN_LENGTH,
  SOFTBUS_MAX_ENVELOPE_BYTES,
  SOFTBUS_PEER_TTL_MS,
  bitmapHas,
  canSend,
  createEnvelope,
  decodeCapabilityBitmap,
  deviceLabel,
  deviceTypeFromId,
  deviceTypeId,
  encodeCapabilityBitmap,
  generatePin,
  intersectBitmap,
  isCapabilityBit,
  isPeerFresh,
  isSessionAlive,
  parseEnvelope,
  pinsMatch,
  type CapabilityBit,
  type DeviceProfile,
  type SoftBusSession,
} from '../softbus';

function bitmap(...capabilities: CapabilityBit[]): number[] {
  return encodeCapabilityBitmap(capabilities);
}

function profile(partial: Partial<DeviceProfile> = {}): DeviceProfile {
  return {
    deviceId: 'dev-1',
    name: 'Mate 60',
    type: 'smartPhone',
    model: 'ALN-AL00',
    address: '192.168.1.20',
    port: COAP_SRV_DEFAULT_PORT,
    capabilityBitmap: bitmap('pcCollaboration', 'castPlus'),
    capabilities: ['pcCollaboration', 'castPlus'],
    deviceHash: 'h',
    mode: 0,
    protocolVersion: 1,
    lastSeenAt: 0,
    ...partial,
  };
}

function session(partial: Partial<SoftBusSession> = {}): SoftBusSession {
  return {
    deviceId: 'dev-1',
    state: 'connected',
    paired: true,
    granted: ['pcCollaboration'],
    lastHeartbeatAt: 0,
    roundTripMs: null,
    failureCount: 0,
    ...partial,
  };
}

describe('capability bitmap', () => {
  it('matches the official bit positions', () => {
    assert.equal(CAPABILITY_BIT_POSITIONS.hicall, 0);
    assert.equal(CAPABILITY_BIT_POSITIONS.castPlus, 3);
    assert.equal(CAPABILITY_BIT_POSITIONS.dvKit, 5);
    assert.equal(CAPABILITY_BIT_POSITIONS.ddmpCapability, 6);
    assert.equal(CAPABILITY_BIT_POSITIONS.osdCapability, 7);
    assert.equal(CAPABILITY_BIT_POSITIONS.share, 8);
    assert.equal(CAPABILITY_BIT_POSITIONS.pcCollaboration, 16);
    assert.equal(CAPABILITY_BIT_POSITIONS.commShare, 19);
  });

  it('uses the official wire names', () => {
    assert.equal(CAPABILITY_WIRE_NAMES.pcCollaboration, 'pcCollaboration');
    assert.equal(CAPABILITY_WIRE_NAMES.twoMeterInterconnect, '2mInterconnect');
    assert.equal(CAPABILITY_WIRE_NAMES.castPlus, 'castPlus');
  });

  it('has a chinese label for every capability', () => {
    for (const capability of ALL_CAPABILITIES) {
      assert.ok(CAPABILITY_LABELS[capability]?.length > 0, `${capability} needs a label`);
    }
  });

  it('round trips every capability', () => {
    for (const capability of ALL_CAPABILITIES) {
      assert.ok(decodeCapabilityBitmap(bitmap(capability)).includes(capability));
    }
  });

  it('decodes a bit it did not encode as absent', () => {
    assert.equal(bitmapHas(bitmap('share'), 'touch'), false);
  });

  it('rejects unknown capability names', () => {
    assert.equal(isCapabilityBit('root.exec'), false);
    assert.equal(isCapabilityBit(''), false);
    assert.equal(isCapabilityBit(42), false);
  });

  it('accepts every declared capability', () => {
    for (const capability of ALL_CAPABILITIES) assert.equal(isCapabilityBit(capability), true);
  });

  it('intersects to shared capabilities only', () => {
    const shared = decodeCapabilityBitmap(intersectBitmap(bitmap('share', 'castPlus'), bitmap('castPlus', 'touch')));
    assert.deepEqual(shared, ['castPlus']);
  });

  it('yields nothing when capabilities do not overlap', () => {
    assert.deepEqual(decodeCapabilityBitmap(intersectBitmap(bitmap('share'), bitmap('touch'))), []);
  });
});

describe('device types', () => {
  it('matches the official ids', () => {
    assert.equal(DEVICE_TYPE_IDS.smartPhone, 0x03);
    assert.equal(DEVICE_TYPE_IDS.desktopPc, 0x01);
    assert.equal(DEVICE_TYPE_IDS.laptop, 0x02);
    assert.equal(DEVICE_TYPE_IDS.smartPad, 0x04);
    assert.equal(DEVICE_TYPE_IDS.smartTv, 0x08);
  });

  it('round trips every device type', () => {
    for (const [name, id] of Object.entries(DEVICE_TYPE_IDS) as Array<[never, number]>) {
      assert.equal(deviceTypeId(name), id);
      assert.equal(deviceTypeFromId(id), name);
    }
  });

  it('maps unknown ids to unknown', () => {
    assert.equal(deviceTypeFromId(0xfe), 'unknown');
    assert.equal(deviceTypeId('unknown'), 0xff);
  });
});

describe('transport constants', () => {
  it('targets the official coap multicast group and port', () => {
    assert.equal(COAP_MULTICAST_ADDR, 'ff02::1');
    assert.equal(COAP_SRV_DEFAULT_PORT, 5684);
  });
});

describe('envelope parsing', () => {
  it('round trips a created envelope', () => {
    const envelope = createEnvelope('media.command', 'win', { command: 'next' }, 'commShare', 'dev-1');
    const parsed = parseEnvelope(JSON.stringify(envelope));
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.envelope.kind, 'media.command');
    assert.equal(parsed.envelope.to, 'dev-1');
    assert.equal(parsed.envelope.capability, 'commShare');
  });

  it('rejects non json', () => {
    const parsed = parseEnvelope('{oops');
    assert.equal(parsed.ok, false);
    if (parsed.ok) return;
    assert.equal(parsed.error.code, 'malformed');
  });

  it('rejects non objects', () => {
    assert.equal(parseEnvelope('42').ok, false);
    assert.equal(parseEnvelope('null').ok, false);
  });

  it('rejects a missing id', () => {
    assert.equal(parseEnvelope(JSON.stringify({ kind: 'hello', from: 'a' })).ok, false);
  });

  it('rejects an unknown kind', () => {
    assert.equal(parseEnvelope(JSON.stringify({ id: '1', kind: 'evil', from: 'a' })).ok, false);
  });

  it('rejects a missing sender', () => {
    assert.equal(parseEnvelope(JSON.stringify({ id: '1', kind: 'hello' })).ok, false);
  });

  it('rejects oversized payloads', () => {
    const huge = JSON.stringify({
      id: '1',
      kind: 'hello',
      from: 'a',
      payload: 'x'.repeat(SOFTBUS_MAX_ENVELOPE_BYTES + 10),
    });
    const parsed = parseEnvelope(huge);
    assert.equal(parsed.ok, false);
    if (parsed.ok) return;
    assert.equal(parsed.error.code, 'oversized');
  });

  it('normalises an unknown capability to null', () => {
    const parsed = parseEnvelope(JSON.stringify({ id: '1', kind: 'hello', from: 'a', capability: 'root.exec' }));
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.envelope.capability, null);
  });

  it('generates unique ids', () => {
    const ids = new Set<string>();
    for (let i = 0; i < 100; i += 1) ids.add(createEnvelope('hello', 'win', {}).id);
    assert.equal(ids.size, 100);
  });
});

describe('session permission', () => {
  it('allows a granted capability when paired', () => {
    assert.equal(canSend(session(), 'pcCollaboration'), true);
  });

  it('refuses a capability that was never granted', () => {
    assert.equal(canSend(session(), 'commShare'), false);
  });

  it('refuses everything when unpaired', () => {
    assert.equal(canSend(session({ paired: false }), 'pcCollaboration'), false);
  });

  it('refuses everything when blocked', () => {
    assert.equal(canSend(session({ state: 'blocked' }), 'pcCollaboration'), false);
  });
});

describe('liveness', () => {
  it('keeps a fresh peer online', () => {
    assert.equal(isPeerFresh(profile({ lastSeenAt: 1000 }), 2000), true);
  });

  it('expires a stale peer', () => {
    assert.equal(isPeerFresh(profile({ lastSeenAt: 0 }), SOFTBUS_PEER_TTL_MS + 1), false);
  });

  it('keeps a connected session alive within the ttl', () => {
    assert.equal(isSessionAlive(session({ lastHeartbeatAt: 0 }), SOFTBUS_PEER_TTL_MS), true);
  });

  it('marks a silent session as dead', () => {
    assert.equal(isSessionAlive(session({ lastHeartbeatAt: 0 }), SOFTBUS_PEER_TTL_MS + 1), false);
  });

  it('does not resurrect a session that is not connected', () => {
    assert.equal(isSessionAlive(session({ state: 'degraded', lastHeartbeatAt: 0 }), 10), false);
  });
});

describe('pairing', () => {
  it('generates a six digit pin', () => {
    const pin = generatePin();
    assert.equal(pin.length, PAIRING_PIN_LENGTH);
    assert.equal(/^\d{6}$/.test(pin), true);
  });

  it('accepts a matching pin', () => {
    assert.equal(pinsMatch('123456', '123456'), true);
  });

  it('rejects a wrong pin', () => {
    assert.equal(pinsMatch('123456', '123457'), false);
  });

  it('rejects a different length', () => {
    assert.equal(pinsMatch('123456', '12345'), false);
    assert.equal(pinsMatch('123456', ''), false);
  });
});

describe('device label', () => {
  it('combines name and model', () => {
    assert.equal(deviceLabel(profile()), 'Mate 60 ALN-AL00');
  });

  it('omits an empty model', () => {
    assert.equal(deviceLabel(profile({ model: '' })), 'Mate 60');
  });
});
