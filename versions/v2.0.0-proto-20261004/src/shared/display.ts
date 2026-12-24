/**
 * @file display.ts
 * @description 显示器选择与落位：把 monitorDevice 从声明字段变成真正生效的配置
 */

export interface DisplayArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DisplayInfo {
  id: string;
  label: string;
  bounds: DisplayArea;
  workArea: DisplayArea;
  primary: boolean;
}

export const PRIMARY_DISPLAY_ID = 'primary';

export function selectDisplay(displays: readonly DisplayInfo[], preferredId: string): DisplayInfo | null {
  if (displays.length === 0) return null;
  const trimmed = preferredId.trim();
  if (trimmed.length === 0 || trimmed === PRIMARY_DISPLAY_ID) {
    return displays.find((display) => display.primary) ?? displays[0] ?? null;
  }
  const matched = displays.find((display) => display.id === trimmed);
  if (matched) return matched;
  return displays.find((display) => display.primary) ?? displays[0] ?? null;
}

export function clampToArea(width: number, height: number, area: DisplayArea): { width: number; height: number } {
  return {
    width: Math.max(1, Math.min(Math.round(width), Math.max(1, area.width))),
    height: Math.max(1, Math.min(Math.round(height), Math.max(1, area.height))),
  };
}

export function placeInArea(
  width: number,
  height: number,
  area: DisplayArea,
  topAttach: boolean,
): { x: number; y: number; width: number; height: number } {
  const size = clampToArea(width, height, area);
  const x = Math.round(area.x + (area.width - size.width) / 2);
  const y = topAttach
    ? Math.round(area.y + 4)
    : Math.round(area.y + (area.height - size.height) / 2);
  return { x, y, width: size.width, height: size.height };
}

export function displayLabel(index: number, width: number, height: number, primary: boolean): string {
  const suffix = primary ? ' · 主屏' : '';
  return `显示器 ${index + 1} (${width}×${height})${suffix}`;
}
