/**
 * @file timer.ts
 * @description 计时器、番茄钟与休息提醒的领域模型
 */

export type TimerKind = 'countdown' | 'pomodoro' | 'break';

export type TimerPhase = 'idle' | 'running' | 'paused' | 'finished';

export interface TimerState {
  kind: TimerKind;
  phase: TimerPhase;
  label: string;
  totalMs: number;
  remainingMs: number;
  cycle: number;
  completedPomodoros: number;
  endsAt: number;
}

export interface TimerConfiguration {
  pomodoroMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  cyclesBeforeLongBreak: number;
  breakReminderEnabled: boolean;
  breakReminderIntervalMinutes: number;
}

export const DEFAULT_TIMER_CONFIGURATION: TimerConfiguration = {
  pomodoroMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  cyclesBeforeLongBreak: 4,
  breakReminderEnabled: true,
  breakReminderIntervalMinutes: 45,
};

export function createTimerState(kind: TimerKind, totalMs: number, label: string): TimerState {
  return {
    kind,
    phase: 'idle',
    label,
    totalMs,
    remainingMs: totalMs,
    cycle: 0,
    completedPomodoros: 0,
    endsAt: 0,
  };
}

export function tickTimer(state: TimerState, now: number): TimerState {
  if (state.phase !== 'running') return state;
  const remaining = Math.max(0, state.endsAt - now);
  if (remaining === 0) {
    return { ...state, phase: 'finished', remainingMs: 0 };
  }
  return { ...state, remainingMs: remaining };
}

export function startTimer(state: TimerState, now: number): TimerState {
  return {
    ...state,
    phase: 'running',
    endsAt: now + state.remainingMs,
  };
}

export function pauseTimer(state: TimerState, now: number): TimerState {
  if (state.phase !== 'running') return state;
  return { ...state, phase: 'paused', remainingMs: Math.max(0, state.endsAt - now) };
}

export function resetTimer(state: TimerState): TimerState {
  return { ...state, phase: 'idle', remainingMs: state.totalMs, endsAt: 0 };
}

export function nextPhase(state: TimerState, config: TimerConfiguration): TimerState {
  if (state.kind !== 'pomodoro') return resetTimer(state);
  const wasPomodoro = state.label !== 'break';
  if (!wasPomodoro) {
    const completed = state.completedPomodoros;
    return {
      ...state,
      phase: 'idle',
      label: 'focus',
      totalMs: config.pomodoroMinutes * 60_000,
      remainingMs: config.pomodoroMinutes * 60_000,
      endsAt: 0,
      completedPomodoros: completed,
    };
  }
  const completed = state.completedPomodoros + 1;
  const isLong = completed % config.cyclesBeforeLongBreak === 0;
  const minutes = isLong ? config.longBreakMinutes : config.shortBreakMinutes;
  return {
    ...state,
    phase: 'idle',
    label: 'break',
    totalMs: minutes * 60_000,
    remainingMs: minutes * 60_000,
    endsAt: 0,
    completedPomodoros: completed,
    cycle: state.cycle + 1,
  };
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

export function timerProgress(state: TimerState): number {
  if (state.totalMs <= 0) return 0;
  return Math.min(1, Math.max(0, 1 - state.remainingMs / state.totalMs));
}

export type StopwatchPhase = 'idle' | 'running' | 'paused';

export interface StopwatchLap {
  index: number;
  elapsedMs: number;
  deltaMs: number;
}

export interface StopwatchState {
  phase: StopwatchPhase;
  elapsedMs: number;
  startedAt: number;
  carriedMs: number;
  laps: StopwatchLap[];
}

export const MAX_STOPWATCH_LAPS = 99;

export function createStopwatchState(): StopwatchState {
  return { phase: 'idle', elapsedMs: 0, startedAt: 0, carriedMs: 0, laps: [] };
}

export function startStopwatch(state: StopwatchState, now: number): StopwatchState {
  if (state.phase === 'running') return state;
  return { ...state, phase: 'running', startedAt: now };
}

export function elapsedOf(state: StopwatchState, now: number): number {
  if (state.phase !== 'running') return state.carriedMs;
  return Math.max(0, state.carriedMs + (now - state.startedAt));
}

export function tickStopwatch(state: StopwatchState, now: number): StopwatchState {
  if (state.phase !== 'running') return state;
  return { ...state, elapsedMs: elapsedOf(state, now) };
}

export function pauseStopwatch(state: StopwatchState, now: number): StopwatchState {
  if (state.phase !== 'running') return state;
  const carried = elapsedOf(state, now);
  return { ...state, phase: 'paused', carriedMs: carried, elapsedMs: carried, startedAt: 0 };
}

export function resumeStopwatch(state: StopwatchState, now: number): StopwatchState {
  if (state.phase !== 'paused') return state;
  return { ...state, phase: 'running', startedAt: now };
}

export function lapStopwatch(state: StopwatchState, now: number): StopwatchState {
  if (state.phase !== 'running') return state;
  if (state.laps.length >= MAX_STOPWATCH_LAPS) return state;
  const elapsed = elapsedOf(state, now);
  const previous = state.laps[state.laps.length - 1]?.elapsedMs ?? 0;
  const lap: StopwatchLap = { index: state.laps.length + 1, elapsedMs: elapsed, deltaMs: elapsed - previous };
  return { ...state, elapsedMs: elapsed, laps: [...state.laps, lap] };
}

export function resetStopwatch(): StopwatchState {
  return createStopwatchState();
}

export function formatStopwatch(ms: number): string {
  const total = Math.max(0, Math.floor(ms));
  const minutes = Math.floor(total / 60_000);
  const seconds = Math.floor((total % 60_000) / 1000);
  const centiseconds = Math.floor((total % 1000) / 10);
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${centiseconds
    .toString()
    .padStart(2, '0')}`;
}
