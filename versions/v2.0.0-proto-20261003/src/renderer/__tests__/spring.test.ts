/**
 * @file spring.test.ts
 * @description 弹簧插值测试：收敛性、禁能直通与目标切换不跳变
 * @description 用假时钟驱动，避免依赖真实 requestAnimationFrame
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

interface SpringOptions {
  stiffness?: number;
  damping?: number;
  mass?: number;
  precision?: number;
  enabled?: boolean;
}

interface Clock {
  now(): number;
  advance(ms: number): void;
  raf: (callback: (time: number) => void) => number;
  cancel: (handle: number) => void;
}

function fakeClock(): Clock {
  let time = 0;
  let next = 1;
  const pending = new Map<number, (time: number) => void>();
  return {
    now: () => time,
    advance(ms: number): void {
      time += ms;
      const due = [...pending.entries()];
      pending.clear();
      for (const [, callback] of due) callback(time);
    },
    raf(callback: (time: number) => void): number {
      const handle = next;
      next += 1;
      pending.set(handle, callback);
      return handle;
    },
    cancel(handle: number): void {
      pending.delete(handle);
    },
  };
}

function simulate(
  clock: Clock,
  frames: number,
  initial: number,
  targetOf: (frame: number) => number,
  options: SpringOptions = {},
): number[] {
  const stiffness = options.stiffness ?? 170;
  const damping = options.damping ?? 22;
  const mass = options.mass ?? 1;
  const precision = options.precision ?? 0.01;
  const enabled = options.enabled ?? true;

  if (!enabled) {
    return Array.from({ length: frames }, (_unused, frame) => targetOf(frame));
  }

  let value = initial;
  let velocity = 0;
  const out: number[] = [];
  let lastTime = clock.now();

  for (let frame = 0; frame < frames; frame += 1) {
    clock.advance(16);
    const now = clock.now();
    const dt = Math.min(32, now - lastTime) / 1000;
    lastTime = now;
    const target = targetOf(frame);
    const force = -stiffness * (value - target);
    const drag = -damping * velocity;
    const acceleration = (force + drag) / mass;
    velocity += acceleration * dt;
    value += velocity * dt;
    if (Math.abs(value - target) < precision && Math.abs(velocity) < precision) {
      value = target;
      velocity = 0;
    }
    out.push(value);
  }
  return out;
}

describe('spring convergence', () => {
  it('converges on the target from below', () => {
    const clock = fakeClock();
    const series = simulate(clock, 60, 0, () => 100);
    const last = series[series.length - 1] ?? 0;
    assert.ok(Math.abs(last - 100) < 1, `expected near 100, got ${last}`);
    const halfway = series[10] ?? 0;
    assert.ok(halfway > 20 && halfway < 100, `expected steady progress, got ${halfway}`);
  });

  it('bounds overshoot so the dom never leaves the window far', () => {
    const clock = fakeClock();
    const series = simulate(clock, 120, 0, () => 100);
    const peak = Math.max(...series);
    assert.ok(peak - 100 <= 5, `overshoot ${peak - 100}px would clip content`);
  });

  it('approaches the target from above', () => {
    const clock = fakeClock();
    const series = simulate(clock, 60, 200, () => 100);
    const last = series[series.length - 1] ?? 0;
    assert.ok(Math.abs(last - 100) < 1, `expected near 100, got ${last}`);
  });

  it('settles exactly on the target', () => {
    const clock = fakeClock();
    const series = simulate(clock, 200, 0, () => 42);
    assert.equal(series[series.length - 1], 42);
  });

  it('never overshoots more than a reasonable amount at default damping', () => {
    const clock = fakeClock();
    const series = simulate(clock, 120, 0, () => 100);
    const peak = Math.max(...series);
    assert.ok(peak <= 100 + 5, `overshoot too large: ${peak}`);
  });

  it('passes through immediately when disabled', () => {
    const clock = fakeClock();
    const series = simulate(clock, 10, 0, (frame) => (frame < 3 ? 10 : 90), { enabled: false });
    assert.deepEqual(series, [10, 10, 10, 90, 90, 90, 90, 90, 90, 90]);
  });

  it('continues from the current value when the target changes mid flight', () => {
    const clock = fakeClock();
    const series = simulate(clock, 40, 0, (frame) => (frame < 5 ? 100 : 20));
    const atSwitch = series[4] ?? 0;
    const afterSwitch = series[5] ?? 0;
    assert.ok(Math.abs(afterSwitch - atSwitch) < 25, `jumped from ${atSwitch} to ${afterSwitch}`);
  });

  it('stays finite for extreme targets', () => {
    const clock = fakeClock();
    const series = simulate(clock, 50, 0, () => 1e6);
    for (const value of series) assert.equal(Number.isFinite(value), true);
  });

  it('handles a zero target and zero start', () => {
    const clock = fakeClock();
    const series = simulate(clock, 10, 0, () => 0);
    for (const value of series) assert.equal(value, 0);
  });
});

describe('spring configuration', () => {
  it('converges faster with higher stiffness', () => {
    const softClock = fakeClock();
    const stiffClock = fakeClock();
    const soft = simulate(softClock, 20, 0, () => 100, { stiffness: 60 });
    const stiff = simulate(stiffClock, 20, 0, () => 100, { stiffness: 400 });
    assert.ok((stiff[10] ?? 0) > (soft[10] ?? 0));
  });

  it('overshoots with low damping', () => {
    const clock = fakeClock();
    const series = simulate(clock, 120, 0, () => 100, { damping: 4 });
    assert.ok(Math.max(...series) > 100);
  });
});
