/**
 * @file LyricsPanel.tsx
 * @description 歌词面板：逐行高亮、平移视窗与翻译行
 */

import { activeLineIndex, lyricWindow, type LyricsDocument } from '../../shared/lyrics';
import { Icon } from '../components/Icon';

export interface LyricsPanelProps {
  document: LyricsDocument | null;
  positionMs: number;
  onReload(): void;
}

export function LyricsPanel({ document, positionMs, onReload }: LyricsPanelProps): JSX.Element {
  if (!document || document.lines.length === 0) {
    return (
      <div className="panel panel-empty">
        <Icon name="music-note" size={26} />
        <p>暂无歌词</p>
        <button type="button" className="ghost-button" onClick={onReload}>
          重新匹配
        </button>
      </div>
    );
  }

  const active = activeLineIndex(document, positionMs);
  const window_ = lyricWindow(document, active, 3);

  return (
    <div className="panel panel-lyrics">
      <div className="lyrics-head">
        <span className="lyrics-provider">{document.provider}</span>
        <button type="button" className="icon-button" onClick={onReload} aria-label="重新匹配歌词">
          <Icon name="arrow-clockwise" size={14} />
        </button>
      </div>
      <div className="lyrics-scroll">
        {window_.map((line, index) => {
          const isActive = document.lines[active]?.timeMs === line.timeMs && active >= 0;
          return (
            <div key={`${line.timeMs}-${index}`} className="lyrics-line" data-active={isActive}>
              <span>{line.text}</span>
              {line.translation && <span className="lyrics-translation">{line.translation}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
