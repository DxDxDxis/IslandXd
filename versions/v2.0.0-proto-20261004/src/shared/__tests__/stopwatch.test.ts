/**
 * @file stopwatch.test.ts
 * @description 秒表测试：正计时、暂停恢复、分段与格式化
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  MAX_STOPWATCH_LAPS,
  createStopwatchState,
  elapsedOf,
  formatStopwatch,
  lapStopwatch,
  pauseStopwatch,
  resetStopwatch,
  resumeStopwatch,
  startStopwatch,
  tickStopwatch,
} from '../timer';

describe('stopwatch basics', () => {
  it('starts idle at zero', () => {
    const state = createStopwatchState();
    assert.equal(state.phase, 'idle');
    assert.equal(state.elapsedMs, 0);
    assert.equal(elapsedOf(state, 0), 0);
  });

  it('counts up while running', () => {
    const started = startStopwatch(createStopwatchState(), 1000);
    assert.equal(started.phase, 'running');
    assert.equal(elapsedOf(started, 3500), 2500);
  });

  it('does not restart when started twice', () => {
    const first = startStopwatch(createStopwatchState(), 1000);
    const second = startStopwatch(first, 9000);
    assert.equal(second.startedAt, 1000);
    assert.equal(elapsedOf(second, 9500), 8500);
  });

  it('freezes elapsed at the pause moment', () => {
    const started = startStopwatch(createStopwatchState(), 1000);
    const paused = pauseStopwatch(started, 6000);
    assert.equal(paused.phase, 'paused');
    assert.equal(paused.elapsedMs, 5000);
    assert.equal(elapsedOf(paused, 999_999), 5000, 'paused time must not advance');
  });

  it('continues from where it paused', () => {
    const started = startStopwatch(createStopwatchState(), 1000);
    const paused = pauseStopwatch(started, 6000);
    const resumed = resumeStopwatch(paused, 20_000);
    assert.equal(resumed.phase, 'running');
    assert.equal(elapsedOf(resumed, 23_000), 8000);
  });

  it('ignores pause and resume in the wrong phase', () => {
    const idle = createStopwatchState();
    assert.equal(pauseStopwatch(idle, 5000).phase, 'idle');
    assert.equal(resumeStopwatch(idle, 5000).phase, 'idle');
  });

  it('resets everything', () => {
    const started = startStopwatch(createStopwatchState(), 1000);
    const lapped = lapStopwatch(started, 4000);
    const reset = resetStopwatch();
    void lapped;
    assert.equal(reset.phase, 'idle');
    assert.equal(reset.elapsedMs, 0);
    assert.equal(reset.laps.length, 0);
  });

  it('records elapsed on tick', () => {
    const started = startStopwatch(createStopwatchState(), 1000);
    const ticked = tickStopwatch(started, 4000);
    assert.equal(ticked.elapsedMs, 3000);
  });

  it('does not tick while paused', () => {
    const started = startStopwatch(createStopwatchState(), 1000);
    const paused = pauseStopwatch(started, 6000);
    assert.equal(tickStopwatch(paused, 9000).elapsedMs, 5000);
  });

  it('never reports negative elapsed for a backwards clock', () => {
    const started = startStopwatch(createStopwatchState(), 10_000);
    assert.equal(elapsedOf(started, 4000), 0);
  });
});

describe('stopwatch laps', () => {
  it('records lap index, total and delta', () => {
    let state = startStopwatch(createStopwatchState(), 0);
    state = lapStopwatch(state, 3000);
    state = lapStopwatch(state, 7000);
    assert.equal(state.laps.length, 2);
    assert.equal(state.laps[0]?.index, 1);
    assert.equal(state.laps[0]?.elapsedMs, 3000);
    assert.equal(state.laps[0]?.deltaMs, 3000);
    assert.equal(state.laps[1]?.index, 2);
    assert.equal(state.laps[1]?.elapsedMs, 7000);
    assert.equal(state.laps[1]?.deltaMs, 4000);
  });

  it('refuses laps while paused or idle', () => {
    const idle = createStopwatchState();
    assert.equal(lapStopwatch(idle, 1000).laps.length, 0);
    const paused = pauseStopwatch(startStopwatch(idle, 0), 1000);
    assert.equal(lapStopwatch(paused, 5000).laps.length, 0);
  });

  it('caps the number of laps', () => {
    let state = startStopwatch(createStopwatchState(), 0);
    for (let i = 1; i <= MAX_STOPWATCH_LAPS + 10; i += 1) state = lapStopwatch(state, i * 1000);
    assert.equal(state.laps.length, MAX_STOPWATCH_LAPS);
  });

  it('keeps laps after pausing', () => {
    let state = startStopwatch(createStopwatchState(), 0);
    state = lapStopwatch(state, 2000);
    state = pauseStopwatch(state, 3000);
    assert.equal(state.laps.length, 1);
  });

  it('drops laps on reset', () => {
    let state = startStopwatch(createStopwatchState(), 0);
    state = lapStopwatch(state, 2000);
    assert.equal(resetStopwatch().laps.length, 0);
  });
});

describe('stopwatch formatting', () => {
  it('formats zero', () => {
    assert.equal(formatStopwatch(0), '00:00.00');
  });

  it('formats seconds and centiseconds', () => {
    assert.equal(formatStopwatch(1234), '00:01.23');
  });

  it('formats beyond a minute', () => {
    assert.equal(formatStopwatch(65_430), '01:05.43');
  });

  it('formats beyond an hour', () => {
    assert.equal(formatStopwatch(3_600_000), '60:00.00');
  });

  it('clamps negative input', () => {
    assert.equal(formatStopwatch(-500), '00:00.00');
  });
});
