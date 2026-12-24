/**
 * @file Toggle.tsx
 * @description iOS 风格开关：胶囊轨道 + 圆形旋钮
 * @description 悬停时旋钮轻微放大，切换时旋钮走弹簧曲线并挤压轨道
 * @description 轨道宽度在按下瞬间被压缩，模拟 iOS 的「呼吸」手感
 */

import type { CSSProperties } from 'react';

export interface ToggleProps {
  checked: boolean;
  label: string;
  description?: string;
  disabled?: boolean;
  onChange(next: boolean): void;
}

export function Toggle({ checked, label, description, disabled = false, onChange }: ToggleProps): JSX.Element {
  const style: CSSProperties = {
    ['--toggle-on' as string]: checked ? '1' : '0',
  };

  return (
    <label className="ios-toggle" data-checked={checked} data-disabled={disabled} style={style}>
      <input
        type="checkbox"
        className="ios-toggle-input"
        checked={checked}
        disabled={disabled}
        aria-label={label}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="ios-toggle-track" aria-hidden="true">
        <span className="ios-toggle-knob" />
      </span>
      <span className="ios-toggle-text">
        <span className="ios-toggle-label">{label}</span>
        {description && <span className="ios-toggle-desc">{description}</span>}
      </span>
    </label>
  );
}
