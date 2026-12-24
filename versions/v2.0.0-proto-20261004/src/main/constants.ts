/**
 * @file constants.ts
 * @description 全局常量：窗口尺寸、轮询节奏、目录名与产品标识
 */

import { homedir } from 'node:os';
import { join } from 'node:path';

export const PRODUCT_NAME = 'WinIsland';
export const PRODUCT_ID = 'com.winisland.desktop';

export const DATA_ROOT = process.env.WINISLAND_DATA_ROOT
  ? process.env.WINISLAND_DATA_ROOT
  : join(homedir(), 'WinIsland');

export const SETTINGS_DIRECTORY = join(DATA_ROOT, 'config');
export const PLUGIN_DIRECTORY = join(DATA_ROOT, 'plugins');
export const LOG_DIRECTORY = join(DATA_ROOT, 'logs');
export const CACHE_DIRECTORY = join(DATA_ROOT, 'cache');

export const COMPACT_WIDTH = 320;
export const COMPACT_HEIGHT = 64;
export const EXPANDED_WIDTH = 620;
export const EXPANDED_HEIGHT = 420;
export const SETTINGS_WIDTH = 900;
export const SETTINGS_HEIGHT = 640;

export const SMTC_POLL_INTERVAL_MS = 500;
export const NOTIFICATION_POLL_INTERVAL_MS = 400;
export const NOTIFICATION_DEFAULT_TTL_MS = 4000;
export const MAX_RETAINED_NOTICES = 64;

export const MORPH_ANIMATION_MS = 260;
export const HOVER_INTENT_DELAY_MS = 90;

export const WINDOW_LEVELS = {
  normal: 'normal',
  floating: 'floating',
  status: 'status',
} as const;

export type WindowLevel = (typeof WINDOW_LEVELS)[keyof typeof WINDOW_LEVELS];
