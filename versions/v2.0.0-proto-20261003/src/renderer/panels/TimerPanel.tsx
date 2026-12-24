/**
 * @file TimerPanel.tsx
 * @description 计时器面板：番茄钟环形进度与快捷时长
 */

import { Icon } from '../components/Icon';
import { formatDuration, timerProgress, type TimerState, type TimerKind } from '../../shared/timer';

export interface TimerPanelProps {
  state: TimerState | null;
  onStart(kind: TimerKind, minutes: number): void;
  onPause(): void;
  onResume(): void;
  onReset(): void;
  onSkip(): void;
}

const PRESETS: Array<{ label: string; kind: TimerKind; minutes: number }> = [
  { label: '专注 25', kind: 'pomodoro', minutes: 25 },
  { label: '短休 5', kind: 'break', minutes: 5 },
  { label: '倒计时 10', kind: 'countdown', minutes: 10 },
];

export function TimerPanel({ state, onStart, onPause, onResume, onReset, onSkip }: TimerPanelProps): JSX.Element {
  if (!state) {
    return (
      <div className="panel panel-empty">
        <Icon name="timer" size={26} />
        <p>计时器未就绪</p>
      </div>
    );
  }

  const progress = timerProgress(state);
  const running = state.phase === 'running';
  const circumference = 2 * Math.PI * 46;

  return (
    <div className="panel panel-timer">
      <div className="timer-dial">
        <svg viewBox="0 0 100 100" width="104" height="104">
          <circle className="timer-track" cx="50" cy="50" r="46" />
          <circle
            className="timer-fill"
            cx="50"
            cy="50"
            r="46"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
          />
        </svg>
        <div className="timer-readout">
          <div className="timer-remaining">{formatDuration(state.remainingMs)}</div>
          <div className="timer-label">{state.label === 'break' ? '休息' : '专注'}</div>
        </div>
      </div>

      <div className="timer-actions">
        {running ? (
          <button type="button" className="primary" onClick={onPause}>
            暂停
          </button>
        ) : (
          <button type="button" className="primary" onClick={onResume}>
            {state.phase === 'paused' ? '继续' : '开始'}
          </button>
        )}
        <button type="button" onClick={onReset}>
          重置
        </button>
        <button type="button" onClick={onSkip}>
          切换
        </button>
      </div>

      <div className="timer-presets">
        {PRESETS.map((preset) => (
          <button key={preset.label} type="button" onClick={() => onStart(preset.kind, preset.minutes)}>
            {preset.label}
          </button>
        ))}
      </div>

      <div className="timer-cycle">已完成 {state.completedPomodoros} 个专注</div>
    </div>
  );
}
