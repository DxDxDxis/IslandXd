/**
 * @file timerService.ts
 * @description 计时器服务：番茄钟、倒计时与休息提醒
 * @description 以绝对结束时间为准，避免累计漂移；到点后自动广播完成通知
 */

import {
  DEFAULT_TIMER_CONFIGURATION,
  createTimerState,
  nextPhase,
  pauseTimer,
  resetTimer,
  startTimer,
  tickTimer,
  type TimerConfiguration,
  type TimerKind,
  type TimerState,
} from '../../shared/timer';
import type { IpcEventChannel, IpcEventMap } from '../../shared/ipc-contract';

export interface BroadcastTarget {
  send(channel: IpcEventChannel, payload: IpcEventMap[IpcEventChannel]): void;
}

export interface TimerService {
  state(): TimerState;
  start(kind: TimerKind, minutes: number): TimerState;
  pause(): TimerState;
  resume(): TimerState;
  reset(): TimerState;
  skip(): TimerState;
  patchConfig(patch: Partial<TimerConfiguration>): TimerConfiguration;
  config(): TimerConfiguration;
  dispose(): void;
}

export interface TimerServiceOptions {
  target: BroadcastTarget;
  configuration?: Partial<TimerConfiguration>;
  tickMs?: number;
  onFinished?(state: TimerState): void;
  now?: () => number;
}

export function createTimerService(options: TimerServiceOptions): TimerService {
  const { target } = options;
  const tickMs = options.tickMs ?? 250;
  const now = options.now ?? (() => Date.now());
  let configuration: TimerConfiguration = {
    ...DEFAULT_TIMER_CONFIGURATION,
    ...(options.configuration ?? {}),
  };

  const initialMinutes = configuration.pomodoroMinutes;
  let state: TimerState = createTimerState('pomodoro', initialMinutes * 60_000, 'focus');
  let timer: NodeJS.Timeout | null = null;
  let reminderAt = now() + configuration.breakReminderIntervalMinutes * 60_000;

  function publish(): void {
    target.send('timer:changed', state);
  }

  function ensureLoop(): void {
    if (timer) return;
    timer = setInterval(() => {
      const current = now();
      if (state.phase === 'running') {
        const next = tickTimer(state, current);
        if (next.remainingMs !== state.remainingMs || next.phase !== state.phase) {
          state = next;
          publish();
        }
        if (state.phase === 'finished') {
          options.onFinished?.(state);
          state = nextPhase(state, configuration);
          publish();
        }
      }
      if (configuration.breakReminderEnabled && current >= reminderAt) {
        reminderAt = current + configuration.breakReminderIntervalMinutes * 60_000;
        options.onFinished?.({
          ...createTimerState('break', 0, 'reminder'),
          phase: 'finished',
        });
      }
    }, tickMs);
    timer.unref?.();
  }

  ensureLoop();

  return {
    state: () => ({ ...state }),
    start(kind: TimerKind, minutes: number): TimerState {
      const total = Math.max(1, Math.round(minutes)) * 60_000;
      state = startTimer(
        {
          ...createTimerState(kind, total, kind === 'pomodoro' ? 'focus' : 'countdown'),
          completedPomodoros: state.completedPomodoros,
          cycle: state.cycle,
        },
        now(),
      );
      ensureLoop();
      publish();
      return { ...state };
    },
    pause(): TimerState {
      state = pauseTimer(state, now());
      publish();
      return { ...state };
    },
    resume(): TimerState {
      if (state.phase === 'paused' || state.phase === 'idle') {
        state = startTimer(state, now());
        publish();
      }
      return { ...state };
    },
    reset(): TimerState {
      state = resetTimer(state);
      publish();
      return { ...state };
    },
    skip(): TimerState {
      state = nextPhase(state, configuration);
      publish();
      return { ...state };
    },
    patchConfig(patch: Partial<TimerConfiguration>): TimerConfiguration {
      configuration = { ...configuration, ...patch };
      return { ...configuration };
    },
    config: () => ({ ...configuration }),
    dispose(): void {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    },
  };
}
