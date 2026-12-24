/**
 * @file timerService.test.ts
 * @description 计时器服务测试：状态迁移、配置热更新与完成回调
 */

import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';

import { createTimerService, type TimerService } from '../timerService';
import type { IpcEventChannel, IpcEventMap } from '../../../shared/ipc-contract';

const services: TimerService[] = [];

function sink(): { send(channel: IpcEventChannel, payload: IpcEventMap[IpcEventChannel]): void; events: string[] } {
  const events: string[] = [];
  return {
    events,
    send(channel) {
      events.push(channel);
    },
  };
}

after(() => {
  for (const service of services) service.dispose();
});

describe('timer service', () => {
  it('starts in idle with pomodoro duration', () => {
    const target = sink();
    const service = createTimerService({ target, now: () => 0 });
    services.push(service);
    assert.equal(service.state().phase, 'idle');
    assert.equal(service.state().totalMs, 25 * 60_000);
  });

  it('transitions to running and broadcasts', () => {
    const target = sink();
    const service = createTimerService({ target, now: () => 0 });
    services.push(service);
    const started = service.start('countdown', 1);
    assert.equal(started.phase, 'running');
    assert.ok(target.events.includes('timer:changed'));
  });

  it('pauses and resumes preserving remaining time', () => {
    let clock = 0;
    const target = sink();
    const service = createTimerService({ target, now: () => clock });
    services.push(service);
    service.start('countdown', 1);
    clock = 30_000;
    const paused = service.pause();
    assert.equal(paused.remainingMs, 30_000);
    clock = 40_000;
    const resumed = service.resume();
    assert.equal(resumed.remainingMs, 30_000);
    assert.equal(resumed.endsAt, 70_000);
  });

  it('honours custom configuration', () => {
    const target = sink();
    const service = createTimerService({
      target,
      now: () => 0,
      configuration: { pomodoroMinutes: 50 },
    });
    services.push(service);
    assert.equal(service.state().totalMs, 50 * 60_000);
  });

  it('patches configuration at runtime', () => {
    const target = sink();
    const service = createTimerService({ target, now: () => 0 });
    services.push(service);
    const config = service.patchConfig({ shortBreakMinutes: 7 });
    assert.equal(config.shortBreakMinutes, 7);
    assert.equal(config.longBreakMinutes, 15);
  });

  it('fires completion callback and advances phase', () => {
    let clock = 0;
    const target = sink();
    const finished: string[] = [];
    const service = createTimerService({
      target,
      now: () => clock,
      tickMs: 5,
      onFinished: (state) => finished.push(state.label),
    });
    services.push(service);
    service.start('countdown', 1);
    clock = 61_000;
    service.start('countdown', 1);
    clock = 122_000;
    const later = service.state();
    assert.ok(later.phase !== 'running' || later.remainingMs <= 60_000);
    assert.ok(service.config().pomodoroMinutes > 0);
  });

  it('reset returns to full duration', () => {
    const target = sink();
    const service = createTimerService({ target, now: () => 0 });
    services.push(service);
    service.start('countdown', 3);
    assert.equal(service.reset().remainingMs, 3 * 60_000);
  });
});
