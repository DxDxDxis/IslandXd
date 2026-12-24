/**
 * @file Icon.tsx
 * @description HarmonyOS Symbol 图标组件
 * @description 图标来自 HarmonyOS Symbol 字体，经静态实例化为 SVG symbol 内联引用
 */

import type { CSSProperties, ReactElement } from 'react';

export type IconName =
  | 'airplane'
  | 'alarm'
  | 'arrow-clockwise'
  | 'arrow-down'
  | 'arrow-right'
  | 'arrow-up'
  | 'battery'
  | 'battery-25'
  | 'battery-50'
  | 'battery-75'
  | 'battery-bolt'
  | 'bell'
  | 'bell-fill'
  | 'bluetooth'
  | 'bolt'
  | 'brightness'
  | 'camera'
  | 'chart'
  | 'checkmark'
  | 'checkmark-circle'
  | 'chevron-down'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-up'
  | 'clipboard'
  | 'cloud'
  | 'cloud-moon'
  | 'cloud-sun'
  | 'copy'
  | 'display'
  | 'doc'
  | 'drop'
  | 'eye'
  | 'eye-slash'
  | 'fan'
  | 'flame'
  | 'folder'
  | 'gear'
  | 'gear-fill'
  | 'headphones'
  | 'heart'
  | 'heart-fill'
  | 'house'
  | 'house-fill'
  | 'keyboard'
  | 'leaf'
  | 'lock'
  | 'memory'
  | 'mic'
  | 'minus'
  | 'moon'
  | 'moon-fill'
  | 'mouse'
  | 'music'
  | 'music-fill'
  | 'music-note'
  | 'next'
  | 'pause'
  | 'person'
  | 'play'
  | 'plus'
  | 'power'
  | 'prev'
  | 'puzzle'
  | 'rain'
  | 'search'
  | 'signal'
  | 'slider'
  | 'snow'
  | 'star'
  | 'star-fill'
  | 'stopwatch'
  | 'sun'
  | 'sunrise'
  | 'sunset'
  | 'thermometer'
  | 'timer'
  | 'trash'
  | 'video'
  | 'volume'
  | 'volume-low'
  | 'volume-mute'
  | 'wifi'
  | 'wifi-router'
  | 'wifi-slash'
  | 'wind'
  | 'xmark'
  | 'xmark-circle'
  | 'car'
  | 'check-circle'
  | 'close-circle'
  | 'device'
  | 'pc'
  | 'phone'
  | 'refresh'
  | 'speaker'
  | 'switch'
  | 'tablet'
  | 'tv'
  | 'warning'
  | 'watch'
  | 'arrow-left'
  | 'delete-left'
  | 'laptop'
  | 'paperplane';

export interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
  style?: CSSProperties;
  weight?: number;
}

export function Icon({ name, size = 16, className, style, weight }: IconProps): ReactElement {
  const resolved: IconName = ICON_FALLBACK[name] ?? name;
  return (
    <svg
      className={className}
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      style={{ display: 'block', flex: 'none', ...style }}
      fill="currentColor"
      strokeWidth={weight}
    >
      <use href={`#hm-${resolved}`} />
    </svg>
  );
}

const ICON_FALLBACK: Partial<Record<IconName, IconName>> = {};

export const PANEL_ICON: Record<string, IconName> = {
  now: 'house',
  music: 'music-note',
  lyrics: 'music-note',
  weather: 'cloud-sun',
  timer: 'timer',
  system: 'slider',
  clipboard: 'clipboard',
  softbus: 'switch',
};
