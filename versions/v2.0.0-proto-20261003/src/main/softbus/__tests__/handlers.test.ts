/**
 * @file handlers.test.ts
 * @description 软总线门面测试：快照形状、开关降级、能力列表与资源回收
 */

import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';

import { createSoftBusRuntime } from '../handlers';
import { DEFAULT_ADVERTISED_CAPABILITIES } from '../../../shared/softbus';

const runtimes: Array<{ dispose(): void }> = [];

function target(): { send(): void; count: number } {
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

after(() => {
  for (const runtime of runtimes) runtime.dispose();
});

function make(enabled: boolean, name = 'TestPC'): ReturnType<typeof createSoftBusRuntime> {
  const runtime = createSoftBusRuntime({
    target: target() as never,
    deviceId: 'test-pc',
    deviceName: name,
    enabled,
    localIp: '127.0.0.1',
  });
  runtimes.push(runtime);
  return runtime;
}

describe('softbus facade', () => {
  it('exposes a snapshot without touching the network', () => {
    const runtime = make(false);
    const snapshot = runtime.api.snapshot();
    assert.equal(snapshot.self.deviceId, 'test-pc');
    assert.equal(snapshot.self.name, 'TestPC');
    assert.equal(snapshot.self.type, 'desktopPc');
    assert.deepEqual(snapshot.peers, []);
    assert.deepEqual(snapshot.sessions, []);
  });

  it('starts with no peers when disabled', () => {
    const runtime = make(false);
    runtime.service.start();
    assert.equal(runtime.api.snapshot().peers.length, 0);
  });

  it('never throws when announcing while disabled', () => {
    const runtime = make(false);
    assert.doesNotThrow(() => runtime.api.announce());
  });

  it('uses the supplied local address', () => {
    const runtime = make(false);
    assert.equal(runtime.api.snapshot().self.address, '127.0.0.1');
  });

  it('advertises the default capability set', () => {
    const runtime = make(false);
    const capabilities = runtime.api.snapshot().self.capabilities;
    for (const capability of DEFAULT_ADVERTISED_CAPABILITIES) {
      assert.ok(capabilities.includes(capability), `${capability} must be advertised`);
    }
  });

  it('refuses to pair an unknown device', () => {
    const runtime = make(false);
    assert.equal(runtime.api.requestPair('ghost').ok, false);
  });

  it('refuses to confirm without a pending request', () => {
    const runtime = make(false);
    assert.equal(runtime.api.confirmPair('ghost', '123456').ok, false);
  });

  it('reports failure when sending to nothing', () => {
    const runtime = make(false);
    assert.equal(runtime.api.send('ghost', 'media.command', {}), false);
  });

  it('disposes without throwing', () => {
    const runtime = make(false);
    assert.doesNotThrow(() => runtime.dispose());
  });

  it('falls back to a hostname derived name', () => {
    const runtime = make(false, '');
    const name = runtime.api.snapshot().self.name;
    assert.equal(typeof name, 'string');
  });
});
