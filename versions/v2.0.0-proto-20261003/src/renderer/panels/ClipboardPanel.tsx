/**
 * @file ClipboardPanel.tsx
 * @description 剪贴板历史面板：类型分组、置顶与一键回写
 */

import { Icon, type IconName } from '../components/Icon';
import type { ClipboardEntry } from '../../shared/clipboard';

export interface ClipboardPanelProps {
  entries: ClipboardEntry[];
  onWrite(content: string): void;
  onPin(id: string): void;
  onRemove(id: string): void;
  onClear(): void;
}

const KIND_ICON: Record<ClipboardEntry['kind'], IconName> = {
  text: 'doc',
  url: 'wifi',
  image: 'camera',
  file: 'folder',
};

export function ClipboardPanel({ entries, onWrite, onPin, onRemove, onClear }: ClipboardPanelProps): JSX.Element {
  if (entries.length === 0) {
    return (
      <div className="panel panel-empty">
        <Icon name="clipboard" size={26} />
        <p>剪贴板为空</p>
        <span>复制任何内容后会自动出现在这里</span>
      </div>
    );
  }

  return (
    <div className="panel panel-clipboard">
      <div className="clipboard-head">
        <span>{entries.length} 条记录</span>
        <button type="button" className="ghost-button" onClick={onClear}>
          清空未置顶
        </button>
      </div>
      <ul className="clipboard-list">
        {entries.slice(0, 12).map((entry) => (
          <li key={entry.id} data-pinned={entry.pinned}>
            <button type="button" className="clipboard-item" onClick={() => onWrite(entry.content)}>
              <Icon name={KIND_ICON[entry.kind]} size={14} />
              <span className="clipboard-preview">{entry.preview}</span>
            </button>
            <button
              type="button"
              className="icon-button"
              onClick={() => onPin(entry.id)}
              aria-label={entry.pinned ? '取消置顶' : '置顶'}
            >
              <Icon name={entry.pinned ? 'star-fill' : 'star'} size={13} />
            </button>
            <button type="button" className="icon-button" onClick={() => onRemove(entry.id)} aria-label="删除">
              <Icon name="xmark" size={13} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
