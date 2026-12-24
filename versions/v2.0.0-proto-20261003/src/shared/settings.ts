/**
 * @file settings.ts
 * @description 设置模型的类型定义、默认值、校验与版本迁移
 * @description 采用单一 schema 驱动，替代每个设置项一个 JSON 文件的分散写法
 */

import { DEFAULT_ISLAND_LAYOUT, type IslandLayout, type IslandPanel } from './island-state';
import type { PluginCapability } from './capabilities';
import type { WeatherLocation } from './weather';
import type { TimerConfiguration } from './timer';
import { DEFAULT_TIMER_CONFIGURATION } from './timer';
import { DEFAULT_ADVERTISED_CAPABILITIES } from './softbus';

export const SETTINGS_SCHEMA_VERSION = 4;

export interface AppearanceSettings {
  layout: IslandLayout;
  respectSystemTheme: boolean;
  defaultPanel: IslandPanel;
}

export interface MusicSettings {
  enabled: boolean;
  showLyrics: boolean;
  lyricProvider: 'lrclib' | 'netease' | 'disabled';
  lyricApiBase: string;
}

export interface NotificationSettings {
  enabled: boolean;
  hideNativeBanner: boolean;
  dwellSeconds: number;
  maxRetained: number;
}

export interface SoftBusSettings {
  enabled: boolean;
  deviceName: string;
  advertiseCapabilities: string[];
  autoAcceptPaired: boolean;
}

export interface PluginSettings {
  enabled: boolean;
  grantedCapabilities: Record<string, PluginCapability[]>;
}

export interface WeatherSettings {
  enabled: boolean;
  location: WeatherLocation;
  autoRefreshMinutes: number;
}

export interface ClipboardSettings {
  enabled: boolean;
  maxEntries: number;
}

export interface SettingsSchema {
  version: number;
  appearance: AppearanceSettings;
  music: MusicSettings;
  notification: NotificationSettings;
  weather: WeatherSettings;
  timer: TimerConfiguration;
  clipboard: ClipboardSettings;
  plugin: PluginSettings;
  softbus: SoftBusSettings;
}

export type SettingsPath = 'appearance' | 'music' | 'notification' | 'plugin';

export type AppearancePatch = Partial<Omit<AppearanceSettings, 'layout'>> & {
  layout?: Partial<IslandLayout>;
};

export type SettingsPatch = Partial<{
  softbus: Partial<SoftBusSettings>;
  appearance: AppearancePatch;
  music: Partial<MusicSettings>;
  notification: Partial<NotificationSettings>;
  weather: Partial<Omit<WeatherSettings, 'location'>> & { location?: Partial<WeatherLocation> };
  timer: Partial<TimerConfiguration>;
  clipboard: Partial<ClipboardSettings>;
  plugin: Partial<PluginSettings>;
}>;

export const DEFAULT_SETTINGS: SettingsSchema = {
  version: SETTINGS_SCHEMA_VERSION,
  appearance: {
    layout: { ...DEFAULT_ISLAND_LAYOUT },
    respectSystemTheme: true,
    defaultPanel: 'now',
  },
  music: {
    enabled: true,
    showLyrics: true,
    lyricProvider: 'lrclib',
    lyricApiBase: 'https://lrclib.net',
  },
  notification: {
    enabled: true,
    hideNativeBanner: false,
    dwellSeconds: 4,
    maxRetained: 64,
  },
  weather: {
    enabled: true,
    location: { name: '自动定位', latitude: 39.9042, longitude: 116.4074 },
    autoRefreshMinutes: 15,
  },
  timer: { ...DEFAULT_TIMER_CONFIGURATION },
  clipboard: {
    enabled: true,
    maxEntries: 100,
  },
  plugin: {
    enabled: true,
    grantedCapabilities: {},
  },
  softbus: {
    enabled: true,
    deviceName: '',
    advertiseCapabilities: [...DEFAULT_ADVERTISED_CAPABILITIES],
    autoAcceptPaired: false,
  },
};

export type SettingsIssue = { path: string; message: string };

const HTTP_BASE_PATTERN = /^https:\/\/[a-z0-9.-]+(:\d+)?(\/[^\s]*)?$/i;

const PANEL_VALUES: readonly IslandPanel[] = ['now', 'music', 'lyrics', 'weather', 'timer', 'system', 'clipboard'];

export function validateSettings(input: unknown): SettingsIssue[] {
  const issues: SettingsIssue[] = [];
  if (typeof input !== 'object' || input === null) {
    return [{ path: '$', message: 'settings root must be an object' }];
  }
  const value = input as Record<string, unknown>;

  const music = value.music as Record<string, unknown> | undefined;
  if (music) {
    if (typeof music.lyricApiBase === 'string' && !HTTP_BASE_PATTERN.test(music.lyricApiBase)) {
      issues.push({ path: 'music.lyricApiBase', message: 'must be an https base url without credentials' });
    }
    if (music.lyricProvider !== undefined && !['lrclib', 'netease', 'disabled'].includes(String(music.lyricProvider))) {
      issues.push({ path: 'music.lyricProvider', message: 'unsupported provider' });
    }
  }

  const notification = value.notification as Record<string, unknown> | undefined;
  if (notification) {
    const dwell = notification.dwellSeconds;
    if (typeof dwell === 'number' && (dwell < 1 || dwell > 30)) {
      issues.push({ path: 'notification.dwellSeconds', message: 'must be between 1 and 30' });
    }
  }

  const weather = value.weather as Record<string, unknown> | undefined;
  if (weather) {
    const refresh = weather.autoRefreshMinutes;
    if (typeof refresh === 'number' && (refresh < 5 || refresh > 240)) {
      issues.push({ path: 'weather.autoRefreshMinutes', message: 'must be between 5 and 240' });
    }
    const location = weather.location as Record<string, unknown> | undefined;
    if (location) {
      const lat = location.latitude;
      const lon = location.longitude;
      if (typeof lat === 'number' && (lat < -90 || lat > 90)) {
        issues.push({ path: 'weather.location.latitude', message: 'must be between -90 and 90' });
      }
      if (typeof lon === 'number' && (lon < -180 || lon > 180)) {
        issues.push({ path: 'weather.location.longitude', message: 'must be between -180 and 180' });
      }
    }
  }

  const clipboard = value.clipboard as Record<string, unknown> | undefined;
  if (clipboard) {
    const max = clipboard.maxEntries;
    if (typeof max === 'number' && (max < 10 || max > 1000)) {
      issues.push({ path: 'clipboard.maxEntries', message: 'must be between 10 and 1000' });
    }
  }

  const appearance = value.appearance as Record<string, unknown> | undefined;
  if (appearance) {
    const panel = appearance.defaultPanel;
    if (panel !== undefined && !PANEL_VALUES.includes(panel as IslandPanel)) {
      issues.push({ path: 'appearance.defaultPanel', message: 'unsupported panel' });
    }
  }
  const layout = appearance?.layout as Record<string, unknown> | undefined;
  if (layout) {
    const opacity = layout.opacity;
    if (typeof opacity === 'number' && (opacity < 10 || opacity > 100)) {
      issues.push({ path: 'appearance.layout.opacity', message: 'must be between 10 and 100' });
    }
  }

  return issues;
}

type Migration = (input: Record<string, unknown>) => Record<string, unknown>;

const MIGRATIONS: Record<number, Migration> = {
  1: (input) => {
    const legacy = input.islandOpacity;
    const layout = { ...(input.layout as Record<string, unknown> | undefined) };
    if (typeof legacy === 'number') layout.opacity = legacy;
    return { ...input, version: 2, layout, appearance: { layout } };
  },
  2: (input) => {
    const appearance = (input.appearance ?? {}) as Record<string, unknown>;
    return {
      ...input,
      version: 3,
      weather: input.weather,
      timer: input.timer,
      clipboard: input.clipboard,
      appearance: {
        ...appearance,
        layout: { ...DEFAULT_ISLAND_LAYOUT, ...(appearance.layout as Record<string, unknown> | undefined) },
        respectSystemTheme: appearance.respectSystemTheme ?? true,
      },
    };
  },
  3: (input) => ({
    ...input,
    version: 4,
    appearance: {
      ...((input.appearance ?? {}) as Record<string, unknown>),
      defaultPanel: ((input.appearance ?? {}) as Record<string, unknown>).defaultPanel ?? 'now',
    },
  }),
};

export function migrateSettings(input: Record<string, unknown>): SettingsSchema {
  let current = input;
  let version = typeof current.version === 'number' ? current.version : 1;
  while (version < SETTINGS_SCHEMA_VERSION) {
    const migration = MIGRATIONS[version];
    if (!migration) break;
    current = migration(current);
    version = typeof current.version === 'number' ? current.version : version + 1;
  }
  return normalizeSettings(current);
}

export function clampSettings(input: SettingsSchema): SettingsSchema {
  const layout = input.appearance.layout;
  const location = input.weather.location;
  const clamp = (value: number, low: number, high: number, fallback: number): number =>
    Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : fallback;

  return {
    ...input,
    version: SETTINGS_SCHEMA_VERSION,
    appearance: {
      ...input.appearance,
      defaultPanel: PANEL_VALUES.includes(input.appearance.defaultPanel)
        ? input.appearance.defaultPanel
        : DEFAULT_SETTINGS.appearance.defaultPanel,
      layout: {
        ...layout,
        width: clamp(layout.width, 120, 1200, DEFAULT_ISLAND_LAYOUT.width),
        height: clamp(layout.height, 32, 400, DEFAULT_ISLAND_LAYOUT.height),
        radius: clamp(layout.radius, 0, 200, DEFAULT_ISLAND_LAYOUT.radius),
        zoom: clamp(layout.zoom, 0.5, 4, DEFAULT_ISLAND_LAYOUT.zoom),
        opacity: clamp(layout.opacity, 10, 100, DEFAULT_ISLAND_LAYOUT.opacity),
      },
    },
    notification: {
      ...input.notification,
      dwellSeconds: clamp(input.notification.dwellSeconds, 1, 30, DEFAULT_SETTINGS.notification.dwellSeconds),
      maxRetained: clamp(input.notification.maxRetained, 8, 256, DEFAULT_SETTINGS.notification.maxRetained),
    },
    weather: {
      ...input.weather,
      autoRefreshMinutes: clamp(input.weather.autoRefreshMinutes, 5, 240, DEFAULT_SETTINGS.weather.autoRefreshMinutes),
      location: {
        ...location,
        latitude: clamp(location.latitude, -90, 90, DEFAULT_SETTINGS.weather.location.latitude),
        longitude: clamp(location.longitude, -180, 180, DEFAULT_SETTINGS.weather.location.longitude),
      },
    },
    timer: {
      ...input.timer,
      pomodoroMinutes: clamp(input.timer.pomodoroMinutes, 1, 180, DEFAULT_TIMER_CONFIGURATION.pomodoroMinutes),
      shortBreakMinutes: clamp(input.timer.shortBreakMinutes, 1, 60, DEFAULT_TIMER_CONFIGURATION.shortBreakMinutes),
      longBreakMinutes: clamp(input.timer.longBreakMinutes, 1, 120, DEFAULT_TIMER_CONFIGURATION.longBreakMinutes),
      cyclesBeforeLongBreak: clamp(
        input.timer.cyclesBeforeLongBreak,
        2,
        12,
        DEFAULT_TIMER_CONFIGURATION.cyclesBeforeLongBreak,
      ),
      breakReminderIntervalMinutes: clamp(
        input.timer.breakReminderIntervalMinutes,
        5,
        240,
        DEFAULT_TIMER_CONFIGURATION.breakReminderIntervalMinutes,
      ),
    },
    clipboard: {
      ...input.clipboard,
      maxEntries: clamp(input.clipboard.maxEntries, 10, 1000, DEFAULT_SETTINGS.clipboard.maxEntries),
    },
  };
}

export function normalizeSettings(input: Record<string, unknown>): SettingsSchema {
  const appearance = (input.appearance ?? {}) as Partial<AppearanceSettings>;
  const music = (input.music ?? {}) as Partial<MusicSettings>;
  const notification = (input.notification ?? {}) as Partial<NotificationSettings>;
  const weather = (input.weather ?? {}) as Partial<WeatherSettings>;
  const timer = (input.timer ?? {}) as Partial<TimerConfiguration>;
  const clipboard = (input.clipboard ?? {}) as Partial<ClipboardSettings>;
  const plugin = (input.plugin ?? {}) as Partial<PluginSettings>;

  return {
    version: SETTINGS_SCHEMA_VERSION,
    appearance: {
      layout: { ...DEFAULT_ISLAND_LAYOUT, ...(appearance.layout ?? {}) },
      respectSystemTheme: appearance.respectSystemTheme ?? DEFAULT_SETTINGS.appearance.respectSystemTheme,
      defaultPanel: appearance.defaultPanel ?? DEFAULT_SETTINGS.appearance.defaultPanel,
    },
    music: { ...DEFAULT_SETTINGS.music, ...music },
    notification: { ...DEFAULT_SETTINGS.notification, ...notification },
    weather: {
      ...DEFAULT_SETTINGS.weather,
      ...weather,
      location: { ...DEFAULT_SETTINGS.weather.location, ...(weather.location ?? {}) },
    },
    timer: { ...DEFAULT_SETTINGS.timer, ...timer },
    clipboard: { ...DEFAULT_SETTINGS.clipboard, ...clipboard },
    plugin: {
      ...DEFAULT_SETTINGS.plugin,
      ...plugin,
      grantedCapabilities: { ...(plugin.grantedCapabilities ?? {}) },
    },
    softbus: { ...DEFAULT_SETTINGS.softbus, ...(input.softbus ?? {}) },
  };
}

export function applyPatch(base: SettingsSchema, patch: SettingsPatch): SettingsSchema {
  return normalizeSettings({
    version: base.version,
    appearance: {
      ...base.appearance,
      ...(patch.appearance ?? {}),
      layout: { ...base.appearance.layout, ...(patch.appearance?.layout ?? {}) },
    },
    music: { ...base.music, ...(patch.music ?? {}) },
    notification: { ...base.notification, ...(patch.notification ?? {}) },
    weather: {
      ...base.weather,
      ...(patch.weather ?? {}),
      location: { ...base.weather.location, ...(patch.weather?.location ?? {}) },
    },
    timer: { ...base.timer, ...(patch.timer ?? {}) },
    clipboard: { ...base.clipboard, ...(patch.clipboard ?? {}) },
    plugin: { ...base.plugin, ...(patch.plugin ?? {}) },
    softbus: { ...base.softbus, ...(patch.softbus ?? {}) },
  });
}
