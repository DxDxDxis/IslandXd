/**
 * @file island-state.ts
 * @description 灵动岛形态状态机、面板模型与领域快照
 * @description 形态迁移被显式建模，避免渲染层与主进程各自维护一套隐式展开判定
 */

export type IslandMorphState = 'idle' | 'compact' | 'expanded' | 'notification';

export type IslandPanel =
  | 'music'
  | 'lyrics'
  | 'weather'
  | 'timer'
  | 'system'
  | 'clipboard'
  | 'softbus'
  | 'now';

export const ISLAND_PANELS: readonly IslandPanel[] = [
  'now',
  'music',
  'lyrics',
  'weather',
  'timer',
  'system',
  'clipboard',
  'softbus',
] as const;

export interface IslandLayout {
  width: number;
  height: number;
  radius: number;
  zoom: number;
  opacity: number;
  topAttach: boolean;
  monitorDevice: string;
  reduceMotion: boolean;
}

export interface IslandSnapshot {
  morph: IslandMorphState;
  panel: IslandPanel;
  hovered: boolean;
  passthrough: boolean;
  layout: IslandLayout;
  width: number;
  height: number;
  radius: number;
  revision: number;
}

export const ISLAND_MORPH_TRANSITIONS: Readonly<Record<IslandMorphState, readonly IslandMorphState[]>> = {
  idle: ['compact', 'notification'],
  compact: ['idle', 'expanded', 'notification'],
  expanded: ['compact', 'idle'],
  notification: ['compact', 'idle'],
} as const;

export function canMorph(from: IslandMorphState, to: IslandMorphState): boolean {
  return from === to || ISLAND_MORPH_TRANSITIONS[from].includes(to);
}

export const DEFAULT_ISLAND_LAYOUT: IslandLayout = {
  width: 340,
  height: 68,
  radius: 34,
  zoom: 1.5,
  opacity: 100,
  topAttach: true,
  monitorDevice: '',
  reduceMotion: false,
};

export interface IslandMetrics {
  width: number;
  height: number;
  radius: number;
}

const PANEL_HEIGHT_FACTOR: Readonly<Record<IslandPanel, number>> = {
  now: 2.4,
  music: 2.2,
  lyrics: 3.4,
  weather: 3,
  timer: 2.4,
  system: 2.8,
  clipboard: 3.2,
  softbus: 3.4,
};

const PANEL_WIDTH_FACTOR: Readonly<Record<IslandPanel, number>> = {
  now: 1.35,
  music: 1.35,
  lyrics: 1.5,
  weather: 1.45,
  timer: 1.15,
  system: 1.5,
  clipboard: 1.5,
  softbus: 1.55,
};

export function metricsFor(morph: IslandMorphState, layout: IslandLayout, panel: IslandPanel = 'now'): IslandMetrics {
  const scale = layout.zoom;
  if (morph === 'idle') {
    return {
      width: Math.round(120 * scale),
      height: Math.round(36 * scale),
      radius: Math.min(layout.radius, Math.round(18 * scale)),
    };
  }
  if (morph === 'compact') {
    return {
      width: Math.round(layout.width * scale * 0.72),
      height: Math.round(layout.height * scale),
      radius: layout.radius,
    };
  }
  if (morph === 'notification') {
    return {
      width: Math.round(layout.width * scale),
      height: Math.round(layout.height * scale * 1.7),
      radius: layout.radius,
    };
  }
  return {
    width: Math.round(layout.width * scale * PANEL_WIDTH_FACTOR[panel]),
    height: Math.round(layout.height * scale * PANEL_HEIGHT_FACTOR[panel]),
    radius: layout.radius,
  };
}

export function nextMorphOnActivate(current: IslandMorphState): IslandMorphState {
  if (current === 'expanded') return 'compact';
  if (current === 'compact') return 'expanded';
  return 'compact';
}

export function expandPath(current: IslandMorphState): IslandMorphState[] {
  if (current === 'expanded') return [];
  if (current === 'compact') return ['expanded'];
  return ['compact', 'expanded'];
}

export function nextPanel(current: IslandPanel, delta: number): IslandPanel {
  const index = ISLAND_PANELS.indexOf(current);
  const length = ISLAND_PANELS.length;
  const next = (((index + delta) % length) + length) % length;
  return ISLAND_PANELS[next] ?? current;
}
