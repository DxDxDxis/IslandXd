/**
 * @file stopwatchService.test.ts
 * @description 秒表服务测试：启停、分段、广播与资源回收
 */

import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';

import { createStopwatchService, type StopwatchService } from '../stopwatchService';

const services: StopwatchService[] = [];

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

function make(options: Partial<Parameters<typeof createStopwatchService>[0]> = {}): {
  service: StopwatchService;
  target: ReturnType<typeof sink>;
  clock: { advance(ms: number): void; now(): number };
} {
  const target = sink();
  let time = 1_000_000;
  const clock = {
    now: () => time,
    advance(ms: number) {
      time += ms;
    },
  };
  const service = createStopwatchService({ target, now: clock.now, ...options });
  services.push(service);
  return { service, target, clock };
}

after(() => {
  for (const service of services) service.dispose();
});

describe('stopwatch service', () => {
  it('starts idle', () => {
    const { service } = make();
    assert.equal(service.state().phase, 'idle');
    assert.equal(service.state().elapsedMs, 0);
  });

  it('starts running', () => {
    const { service } = make();
    assert.equal(service.start().phase, 'running');
  });

  it('pauses and keeps the elapsed time', () => {
    const { service, clock } = make();
    service.start();
    clock.advance(5000);
    const paused = service.pause();
    assert.equal(paused.phase, 'paused');
    assert.equal(paused.elapsedMs, 5000);
  });

  it('resumes from the paused value', () => {
    const { service, clock } = make();
    service.start();
    clock.advance(5000);
    service.pause();
    clock.advance(10_000);
    service.resume();
    clock.advance(2000);
    assert.equal(service.state().elapsedMs, 7000);
  });

  it('toggles between running and paused', () => {
    const { service, clock } = make();
    service.start();
    clock.advance(1000);
    assert.equal(service.toggle().phase, 'paused');
    assert.equal(service.toggle().phase, 'running');
  });

  it('rejects a toggle while idle', () => {
    const { service } = make();
    assert.equal(service.toggle().phase, 'idle');
  });

  it('records laps while running', () => {
    const { service, clock } = make();
    service.start();
    clock.advance(3000);
    service.lap();
    clock.advance(2000);
    service.lap();
    const laps = service.state().laps;
    assert.equal(laps.length, 2);
    assert.equal(laps[0]?.deltaMs, 3000);
    assert.equal(laps[1]?.deltaMs, 2000);
  });

  it('ignores laps while paused', () => {
    const { service, clock } = make();
    service.start();
    clock.advance(1000);
    service.pause();
    assert.equal(service.lap().laps.length, 0);
  });

  it('resets laps and elapsed', () => {
    const { service, clock } = make();
    service.start();
    clock.advance(2000);
    service.lap();
    const reset = service.reset();
    assert.equal(reset.phase, 'idle');
    assert.equal(reset.elapsedMs, 0);
    assert.equal(reset.laps.length, 0);
  });

  it('broadcasts on every action', () => {
    const { service, target } = make();
    service.start();
    service.lap();
    service.pause();
    assert.ok(target.count >= 3);
  });

  it('returns copies so callers cannot mutate state', () => {
    const { service, clock } = make();
    service.start();
    clock.advance(1000);
    service.lap();
    const snapshot = service.state();
    snapshot.laps.length = 0;
    snapshot.elapsedMs = 999;
    assert.equal(service.state().laps.length, 1);
    assert.notEqual(service.state().elapsedMs, 999);
  });

  it('ticks and publishes while running', async () => {
    const { service, target, clock } = make({ tickMs: 5 });
    service.start();
    clock.advance(100);
    await new Promise((resolve) => setTimeout(resolve, 30));
    assert.ok(target.count >= 2, 'running stopwatch must keep publishing');
    service.dispose();
  });

  it('disposes without throwing', () => {
    const { service } = make();
    service.start();
    assert.doesNotThrow(() => service.dispose());
  });

  it('stops ticking after dispose', async () => {
    const { service, target, clock } = make({ tickMs: 5 });
    service.start();
    service.dispose();
    const before = target.count;
    clock.advance(1000);
    await new Promise((resolve) => setTimeout(resolve, 40));
    assert.equal(target.count, before);
  });
});
