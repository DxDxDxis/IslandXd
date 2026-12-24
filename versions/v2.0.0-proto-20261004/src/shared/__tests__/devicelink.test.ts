/**
 * @file devicelink.test.ts
 * @description 跨厂商互联测试：核心是「任何品牌都不被降级为二等公民」
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ALL_VENDORS,
  LOCALSEND,
  DSOFTBUS,
  allProbePorts,
  detectVendor,
  profileFor,
  endpointToDevice,
  mergeCapabilities,
  describeChannel,
} from '../devicelink';

describe('vendor detection', () => {
  it('recognises OPPO / realme / OnePlus as one family', () => {
    assert.equal(detectVendor('OPPO Find X8'), 'oplus');
    assert.equal(detectVendor('realme GT7'), 'oplus');
    assert.equal(detectVendor('OnePlus 13'), 'oplus');
  });

  it('recognises Xiaomi and Redmi', () => {
    assert.equal(detectVendor('Xiaomi 15'), 'xiaomi');
    assert.equal(detectVendor('Redmi K80'), 'xiaomi');
  });

  it('recognises vivo and iQOO', () => {
    assert.equal(detectVendor('vivo X200'), 'vivo');
    assert.equal(detectVendor('iQOO 13'), 'vivo');
  });

  it('recognises HarmonyOS devices', () => {
    assert.equal(detectVendor('HUAWEI Mate 70'), 'harmony');
  });

  it('falls back to generic for unknown names', () => {
    assert.equal(detectVendor('Some Random Device'), 'generic');
  });
});

describe('equal footing across brands', () => {
  it('every vendor has a real channel, none is left as a dead end', () => {
    for (const vendor of ALL_VENDORS) {
      const profile = profileFor(vendor);
      assert.ok(profile.channel.kind.length > 0, `${vendor} must declare a channel`);
      assert.ok(
        profile.channel.capabilities.length > 0,
        `${vendor} must have at least one capability, not be a dead end`,
      );
    }
  });

  it('every vendor tells the user exactly where to enable it', () => {
    for (const vendor of ALL_VENDORS) {
      const { channel } = profileFor(vendor);
      assert.ok(channel.setupPath.length > 8, `${vendor} must give a concrete setup path`);
    }
  });

  it('every vendor has at least one probe port', () => {
    for (const vendor of ALL_VENDORS) {
      assert.ok(profileFor(vendor).channel.probePorts.length > 0, `${vendor} needs probe ports`);
    }
  });

  it('Apple is reachable through LocalSend rather than being unusable', () => {
    const apple = profileFor('apple');
    assert.equal(apple.channel.kind, 'localsend');
    assert.ok(apple.channel.capabilities.includes('fileTransfer'));
  });
});

describe('protocol constants have a documented source', () => {
  it('LocalSend uses the values from the official repository', () => {
    assert.equal(LOCALSEND.multicastV4, '224.0.0.167');
    assert.equal(LOCALSEND.port, 53317);
    assert.equal(LOCALSEND.routes.register, '/api/localsend/v2/register');
  });

  it('dsoftbus uses the values from the OpenHarmony source', () => {
    assert.equal(DSOFTBUS.multicastV6, 'ff02::1');
    assert.equal(DSOFTBUS.port, 5684);
    assert.equal(DSOFTBUS.resource, 'device_discover');
  });
});

describe('probe ports', () => {
  it('merges every brand into one scan, with no duplicates', () => {
    const ports = allProbePorts();
    assert.equal(new Set(ports).size, ports.length, 'ports must be deduplicated');
    assert.ok(ports.includes(53317), 'LocalSend port must be scanned');
    assert.ok(ports.includes(5684), 'dsoftbus port must be scanned');
    assert.ok(ports.includes(2121), 'Xiaomi FTP port must be scanned');
  });
});

describe('endpointToDevice', () => {
  it('infers Xiaomi from the FTP port', () => {
    const device = endpointToDevice('192.168.1.5', 2121);
    assert.equal(device.vendor, 'xiaomi');
    assert.equal(device.channel, 'ftp');
  });

  it('prefers an explicit hint over port inference', () => {
    const device = endpointToDevice('192.168.1.6', 8888, 'OnePlus 13');
    assert.equal(device.vendor, 'oplus');
  });

  it('always reports a human readable channel name', () => {
    const device = endpointToDevice('192.168.1.7', 2121);
    assert.equal(describeChannel(device.channel), '远程管理 (FTP)');
  });
});

describe('mergeCapabilities', () => {
  it('collapses the same capability from different brands into one', () => {
    const a = endpointToDevice('192.168.1.8', 2121);
    const b = endpointToDevice('192.168.1.9', 8888, 'OPPO Find X8');
    const merged = mergeCapabilities([a, b]);
    assert.equal(merged.filter((c) => c === 'fileTransfer').length, 1);
  });
});
