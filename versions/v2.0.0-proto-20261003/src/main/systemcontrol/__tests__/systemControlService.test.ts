/**
 * @file systemControlService.test.ts
 * @description 系统控制服务测试：helper 降级、钳制、采样与广播
 */

import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';

import {
  createSystemControlService,
  type NativeSystemBridge,
  type SystemControlService,
} from '../systemControlService';

const services: SystemControlService[] = [];

function sink(): { send(): void; count: number } {
  const state = { count: 0 };
  return {
    get count() {
      return state.count;
    },
    send() {
      state.count += 1;
    },
  } as { send(): void; count: number };
}

function make(options: Partial<Parameters<typeof createSystemControlService>[0]> = {}): SystemControlService {
  const service = createSystemControlService({ target: sink(), bridge: null, ...options });
  services.push(service);
  return service;
}

after(() => {
  for (const service of services) service.dispose();
});

describe('system control defaults', () => {
  it('falls back to defaults when no bridge exists', () => {
    const service = make();
    const state = service.state();
    assert.equal(state.volume.level, 50);
    assert.equal(state.volume.muted, false);
    assert.equal(state.brightness.level, 70);
    assert.equal(state.power.level, 100);
  });

  it('reads initial values from a bridge', () => {
    const bridge: NativeSystemBridge = {
      getVolume: () => 33,
      getMuted: () => true,
      getBrightness: () => 88,
    };
    const service = make({ bridge });
    const state = service.state();
    assert.equal(state.volume.level, 33);
    assert.equal(state.volume.muted, true);
    assert.equal(state.brightness.level, 88);
  });

  it('clamps out of range bridge values', () => {
    const service = make({ bridge: { getVolume: () => 500, getBrightness: () => -20 } });
    assert.equal(service.state().volume.level, 100);
    assert.equal(service.state().brightness.level, 0);
  });
});

describe('volume and brightness control', () => {
  it('sets volume and unmutes', () => {
    const service = make();
    assert.equal(service.setVolume(0), true);
    service.setVolume(42);
    assert.equal(service.state().volume.level, 42);
    assert.equal(service.state().volume.muted, false);
  });

  it('clamps volume into range', () => {
    const service = make();
    service.setVolume(999);
    assert.equal(service.state().volume.level, 100);
    service.setVolume(-5);
    assert.equal(service.state().volume.level, 0);
  });

  it('toggles mute both ways', () => {
    const service = make();
    service.toggleMute();
    assert.equal(service.state().volume.muted, true);
    service.toggleMute();
    assert.equal(service.state().volume.muted, false);
  });

  it('forwards to the bridge when present', () => {
    const seen: number[] = [];
    const service = make({ bridge: { setVolume: (level) => seen.push(level) } });
    service.setVolume(70);
    assert.deepEqual(seen, [70]);
  });

  it('reports failure when the bridge throws', () => {
    const service = make({
      bridge: {
        setVolume: () => {
          throw new Error('device busy');
        },
      },
    });
    assert.equal(service.setVolume(50), false);
  });

  it('sets brightness with clamping', () => {
    const service = make();
    service.setBrightness(120);
    assert.equal(service.state().brightness.level, 100);
    service.setBrightness(35);
    assert.equal(service.state().brightness.level, 35);
  });
});

describe('state refresh', () => {
  it('merges network, bluetooth and power from the bridge', () => {
    const bridge: NativeSystemBridge = {
      getNetwork: () => ({ connected: true, ssid: 'HomeNet', kind: 'wifi' }),
      getBluetooth: () => ({ enabled: true, connectedDevice: 'Buds' }),
      getPower: () => ({ onBattery: true, level: 42, charging: false, remainingMinutes: 90 }),
    };
    const service = make({ bridge });
    service.start();
    const state = service.state();
    assert.equal(state.network.ssid, 'HomeNet');
    assert.equal(state.bluetooth.connectedDevice, 'Buds');
    assert.equal(state.power.level, 42);
  });

  it('survives a throwing bridge getter', () => {
    const service = make({
      bridge: {
        getNetwork: () => {
          throw new Error('wlan api down');
        },
      },
    });
    assert.doesNotThrow(() => service.start());
  });

  it('broadcasts on start', () => {
    const target = sink();
    const service = createSystemControlService({ target, bridge: null });
    services.push(service);
    service.start();
    assert.ok(target.count >= 1);
  });
});

describe('performance sampling', () => {
  it('reports plausible cpu and memory figures', () => {
    const service = make();
    const snapshot = service.performance();
    assert.ok(snapshot.cpuPercent >= 0 && snapshot.cpuPercent <= 100);
    assert.ok(snapshot.memoryPercent >= 0 && snapshot.memoryPercent <= 100);
    assert.ok(snapshot.memoryTotalMb > 0);
    assert.ok(snapshot.memoryUsedMb <= snapshot.memoryTotalMb);
    assert.ok(snapshot.sampledAt > 0);
  });

  it('returns a fresh timestamp on each sample', () => {
    const service = make();
    const first = service.performance().sampledAt;
    const second = service.performance().sampledAt;
    assert.ok(second >= first);
  });
});
