/**
 * @file NowPanel.tsx
 * @description 总览面板：时间、媒体、天气与通知摘要同屏
 */

import { useEffect, useState } from 'react';
import { Icon, type IconName } from '../components/Icon';
import type { MusicSession } from '../../shared/music';
import type { WeatherReport } from '../../shared/weather';
import type { IslandNotice } from '../../shared/notification';
import type { TimerState } from '../../shared/timer';
import { formatDuration } from '../../shared/timer';
import { playbackProgress } from '../../shared/music';
import { WEATHER_ICON_BY_CONDITION, formatTemperature } from '../../shared/weather';
import { lunarLabel } from '../../shared/lunar';

export interface NowPanelProps {
  music: MusicSession | null;
  weather: WeatherReport | null;
  notices: IslandNotice[];
  timer: TimerState | null;
  onCommand(command: 'toggle' | 'next' | 'previous'): void;
}

function weekdayFestival(now: Date): string {
  const month = now.getMonth() + 1;
  const day = now.getDate();
  if (month === 1 && day === 1) return ' · 元旦';
  if (month === 10 && day >= 1 && day <= 7) return ' · 国庆';
  if (month === 12 && day === 25) return ' · 圣诞节';
  return '';
}

function useClock(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export function NowPanel({ music, weather, notices, timer, onCommand }: NowPanelProps): JSX.Element {
  const clock = useClock();
  const weekday = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][clock.getDay()] ?? '';
  const time = `${clock.getHours().toString().padStart(2, '0')}:${clock.getMinutes().toString().padStart(2, '0')}`;
  const date = `${clock.getMonth() + 1}月${clock.getDate()}日 ${weekday}`;
  const lunar = lunarLabel(clock);

  return (
    <div className="panel panel-now">
      <header className="now-head">
        <div>
          <div className="now-time">{time}</div>
          <div className="now-date">{date}</div>
          {lunar && <div className="now-lunar">{lunar}{weekdayFestival(clock)}</div>}
        </div>
        <div className="now-meta">
          {weather && (
            <span className="now-chip">
              <Icon name={WEATHER_ICON_BY_CONDITION[weather.current.condition] as IconName} size={13} />
              {formatTemperature(weather.current.temperature)}
            </span>
          )}
          {timer && timer.phase !== 'idle' && (
            <span className="now-chip">
              <Icon name="timer" size={13} />
              {formatDuration(timer.remainingMs)}
            </span>
          )}
        </div>
      </header>

      {music && music.title ? (
        <div className="now-music">
          <div className="now-music-art" style={music.artwork ? { backgroundImage: `url(${music.artwork})` } : undefined} />
          <div className="now-music-body">
            <div className="now-music-title">{music.title}</div>
            <div className="now-music-artist">{music.artist}</div>
            <div className="now-progress">
              <div style={{ width: `${playbackProgress(music) * 100}%` }} />
            </div>
          </div>
          <button type="button" className="icon-button" onClick={() => onCommand('toggle')} aria-label="播放或暂停">
            <Icon name={music.status === 'playing' ? 'pause' : 'play'} size={15} />
          </button>
        </div>
      ) : (
        <div className="now-empty">当前没有媒体会话</div>
      )}

      {notices.length > 0 && (
        <ul className="now-notices">
          {notices.slice(0, 2).map((notice) => (
            <li key={notice.id}>
              <Icon name="bell" size={12} />
              <span className="now-notice-app">{notice.application}</span>
              <span className="now-notice-title">{notice.title}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
