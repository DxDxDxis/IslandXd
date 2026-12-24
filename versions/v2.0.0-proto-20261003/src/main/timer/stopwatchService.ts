/**
 * @file stopwatchService.ts
 * @description 秒表服务：正计时与分段，以绝对起点计时避免累计漂移
 */

import {
  createStopwatchState,
  lapStopwatch,
  pauseStopwatch,
  resetStopwatch,
  resumeStopwatch,
  startStopwatch,
  tickStopwatch,
  type StopwatchState,
} from '../../shared/timer';
import type { IpcEventChannel, IpcEventMap } from '../../shared/ipc-contract';

export interface BroadcastTarget {
  send(channel: IpcEventChannel, payload: IpcEventMap[IpcEventChannel]): void;
}

export interface StopwatchService {
  state(): StopwatchState;
  start(): StopwatchState;
  pause(): StopwatchState;
  resume(): StopwatchState;
  toggle(): StopwatchState;
  lap(): StopwatchState;
  reset(): StopwatchState;
  dispose(): void;
}

export interface StopwatchServiceOptions {
  target: BroadcastTarget;
  tickMs?: number;
  now?: () => number;
}

export function createStopwatchService(options: StopwatchServiceOptions): StopwatchService {
  const { target } = options;
  const tickMs = options.tickMs ?? 100;
  const now = options.now ?? (() => Date.now());

  let state: StopwatchState = createStopwatchState();
  let timer: NodeJS.Timeout | null = null;

  function publish(): void {
    target.send('stopwatch:changed', state);
  }

  function ensureTicking(): void {
    if (state.phase !== 'running') {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      return;
    }
    if (timer) return;
    timer = setInterval(() => {
      try {
        state = tickStopwatch(state, now());
        publish();
      } catch {
        /* a failed tick must not kill the loop */
      }
    }, tickMs);
    timer.unref?.();
  }

  function apply(next: StopwatchState): StopwatchState {
    state = next;
    ensureTicking();
    publish();
    return state;
  }

  return {
    state: () => {
      const live = tickStopwatch(state, now());
      return { ...live, laps: live.laps.map((lap) => ({ ...lap })) };
    },
    start: () => apply(startStopwatch(state, now())),
    pause: () => apply(pauseStopwatch(state, now())),
    resume: () => apply(resumeStopwatch(state, now())),
    toggle: () =>
      apply(state.phase === 'running' ? pauseStopwatch(state, now()) : resumeStopwatch(state, now())),
    lap: () => apply(lapStopwatch(state, now())),
    reset: () => apply(resetStopwatch()),
    dispose(): void {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    },
  };
}
