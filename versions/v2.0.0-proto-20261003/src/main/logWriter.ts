/**
 * @file logWriter.ts
 * @description 日志写入与轮转：纯逻辑，不依赖 Electron，便于直接测试
 */

import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
} from 'node:fs';
import { join } from 'node:path';

export const MAX_LOG_FILES = 5;
export const MAX_LOG_BYTES = 2 * 1024 * 1024;
export const LOG_FILE_NAME = 'winisland.log';

export interface Logger {
  directory: string;
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
}

function pruneArchives(directory: string): void {
  let archives: string[] = [];
  try {
    archives = readdirSync(directory)
      .filter((name) => name.startsWith('winisland-') && name.endsWith('.log'))
      .sort();
  } catch {
    return;
  }
  while (archives.length > MAX_LOG_FILES) {
    const oldest = archives.shift();
    if (!oldest) break;
    try {
      rmSync(join(directory, oldest), { force: true });
    } catch {
      /* prune is best effort */
    }
  }
}

function ensureRotated(directory: string): string {
  const target = join(directory, LOG_FILE_NAME);
  if (existsSync(target)) {
    try {
      if (statSync(target).size > MAX_LOG_BYTES) {
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        renameSync(target, join(directory, `winisland-${stamp}.log`));
        pruneArchives(directory);
      }
    } catch {
      /* rotation is best effort */
    }
  }
  return target;
}

export function writeLogLine(directory: string, level: string, message: string): void {
  try {
    if (!existsSync(directory)) mkdirSync(directory, { recursive: true });
    appendFileSync(ensureRotated(directory), `${new Date().toISOString()} [${level}] ${message}\n`, 'utf8');
  } catch {
    /* logging must never throw */
  }
}

export function createLogger(directory: string): Logger {
  return {
    directory,
    info: (message) => writeLogLine(directory, 'info', message),
    warn: (message) => writeLogLine(directory, 'warn', message),
    error: (message) => writeLogLine(directory, 'error', message),
  };
}
