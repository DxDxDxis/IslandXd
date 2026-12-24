/**
 * @file MusicPanel.tsx
 * @description 音乐面板：大封面、进度条与完整传输控制
 */

import { Icon } from '../components/Icon';
import { playbackProgress, type MusicSession, type PlaybackCommand } from '../../shared/music';

export interface MusicPanelProps {
  session: MusicSession | null;
  onCommand(command: PlaybackCommand): void;
}

function formatClock(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '--:--';
  const total = Math.floor(ms / 1000);
  return `${Math.floor(total / 60)}:${(total % 60).toString().padStart(2, '0')}`;
}

export function MusicPanel({ session, onCommand }: MusicPanelProps): JSX.Element {
  if (!session || !session.title) {
    return (
      <div className="panel panel-empty">
        <Icon name="music-note" size={28} />
        <p>没有检测到媒体会话</p>
        <span>播放音乐后这里会显示封面与控制</span>
      </div>
    );
  }

  const progress = playbackProgress(session);

  return (
    <div className="panel panel-music">
      <div className="music-hero" style={session.artwork ? { backgroundImage: `url(${session.artwork})` } : undefined}>
        <div className="music-hero-scrim" />
      </div>

      <div className="music-info">
        <div className="music-info-title">{session.title}</div>
        <div className="music-info-sub">{session.artist || '未知艺术家'}</div>
        {session.album && <div className="music-info-album">{session.album}</div>}
      </div>

      <div className="music-timeline">
        <div className="music-timeline-fill" style={{ width: `${progress * 100}%` }} />
        <div className="music-timeline-knob" style={{ left: `${progress * 100}%` }} />
      </div>
      <div className="music-clock">
        <span>{formatClock(session.positionMs)}</span>
        <span>{formatClock(session.durationMs)}</span>
      </div>

      <div className="music-controls">
        <button type="button" disabled={!session.canPrevious} onClick={() => onCommand('previous')} aria-label="上一首">
          <Icon name="prev" size={18} />
        </button>
        <button type="button" className="primary" onClick={() => onCommand('toggle')} aria-label="播放或暂停">
          <Icon name={session.status === 'playing' ? 'pause' : 'play'} size={22} />
        </button>
        <button type="button" disabled={!session.canNext} onClick={() => onCommand('next')} aria-label="下一首">
          <Icon name="next" size={18} />
        </button>
      </div>
    </div>
  );
}
