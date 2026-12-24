/**
 * @file PanelTabs.tsx
 * @description 面板切换条：当前面板高亮，支持直接跳转
 */

import { Icon, PANEL_ICON, type IconName } from './Icon';
import { ISLAND_PANELS, type IslandPanel } from '../../shared/island-state';

const PANEL_LABEL: Record<IslandPanel, string> = {
  now: '总览',
  music: '音乐',
  lyrics: '歌词',
  weather: '天气',
  timer: '计时',
  system: '系统',
  clipboard: '剪贴板',
  softbus: '互联',
};

export interface PanelTabsProps {
  active: IslandPanel;
  onSelect(panel: IslandPanel): void;
}

export function PanelTabs({ active, onSelect }: PanelTabsProps): JSX.Element {
  return (
    <nav className="panel-tabs" role="tablist">
      {ISLAND_PANELS.map((panel) => (
        <button
          key={panel}
          type="button"
          role="tab"
          aria-selected={panel === active}
          data-active={panel === active}
          onClick={() => onSelect(panel)}
          title={PANEL_LABEL[panel]}
        >
          <Icon name={PANEL_ICON[panel] as IconName} size={14} />
          <span>{PANEL_LABEL[panel]}</span>
        </button>
      ))}
    </nav>
  );
}
