/**
 * @file CompactBar.tsx
 * @description 悬浮态内容条：在紧凑高度内呈现时间与媒体摘要
 */

import { Icon, type IconName } from './Icon';
import { WEATHER_ICON_BY_CONDITION, formatTemperature, type WeatherReport } from '../../shared/weather';
import type { MusicSession } from '../../shared/music';
import type { IslandNotice } from '../../shared/notification';
import type { TimerState } from '../../shared/timer';
import { formatDuration } from '../../shared/timer';
import { playbackProgress } from '../../shared/music';

export interface CompactBarProps {
  music: MusicSession | null;
  weather: WeatherReport | null;
  notices: IslandNotice[];
  timer: TimerState | null;
  clock: string;
}

export function CompactBar({ music, weather, notices, timer, clock }: CompactBarProps): JSX.Element {
  const notice = notices[0];

  return (
    <div className="compact-bar">
      <span className="compact-clock">{clock}</span>

      {weather && (
        <span className="compact-chip">
          <Icon name={WEATHER_ICON_BY_CONDITION[weather.current.condition] as IconName} size={12} />
          {formatTemperature(weather.current.temperature)}
        </span>
      )}

      {timer && timer.phase !== 'idle' && (
        <span className="compact-chip">
          <Icon name="timer" size={12} />
          {formatDuration(timer.remainingMs)}
        </span>
      )}

      {notice && (
        <span className="compact-notice">
          <Icon name="bell" size={12} />
          <span className="compact-notice-text">{notice.title}</span>
        </span>
      )}

      {music && music.title ? (
        <span className="compact-music">
          <Icon name={music.status === 'playing' ? 'play' : 'pause'} size={11} />
          <span className="compact-music-text">{music.title}</span>
          <span className="compact-progress">
            <span style={{ width: `${playbackProgress(music) * 100}%` }} />
          </span>
        </span>
      ) : null}
    </div>
  );
}
