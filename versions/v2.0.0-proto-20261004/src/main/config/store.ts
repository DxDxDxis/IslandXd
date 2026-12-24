/**
 * @file store.ts
 * @description 设置持久化：单一文件、原子写入、崩溃安全的临时目录交换
 */

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { IpcEventMap } from '../../shared/ipc-contract';
import {
  DEFAULT_SETTINGS,
  SETTINGS_SCHEMA_VERSION,
  applyPatch,
  clampSettings,
  migrateSettings,
  validateSettings,
  type SettingsIssue,
  type SettingsPatch,
  type SettingsSchema,
} from '../../shared/settings';

type SettingsListener = (settings: SettingsSchema) => void;

export interface SettingsStore {
  readonly path: string;
  get(): SettingsSchema;
  patch(patch: SettingsPatch): SettingsSchema;
  reset(): SettingsSchema;
  subscribe(listener: SettingsListener): () => void;
  lastIssues(): SettingsIssue[];
}

export interface SettingsStoreOptions {
  directory: string;
  fileName?: string;
}

export function createSettingsStore(options: SettingsStoreOptions): SettingsStore {
  const fileName = options.fileName ?? 'settings.json';
  const targetPath = join(options.directory, fileName);
  const tmpDirectory = join(options.directory, '.atomic');
  mkdirSync(options.directory, { recursive: true });

  let issues: SettingsIssue[] = [];
  let current: SettingsSchema = DEFAULT_SETTINGS;
  const listeners = new Set<SettingsListener>();

  function load(): SettingsSchema {
    if (!existsSync(targetPath)) return { ...DEFAULT_SETTINGS };
    try {
      const raw = readFileSync(targetPath, 'utf8');
      const parsed = JSON.parse(raw) as unknown;
      if (typeof parsed !== 'object' || parsed === null) throw new Error('malformed settings payload');
      const migrated = migrateSettings(parsed as Record<string, unknown>);
      const found = validateSettings(migrated);
      if (found.length === 0) return migrated;
      issues = found;
      return clampSettings(migrated as SettingsSchema);
    } catch {
      issues = [{ path: '$', message: 'settings unreadable, defaults restored' }];
      return { ...DEFAULT_SETTINGS };
    }
  }

  function persist(next: SettingsSchema): SettingsSchema {
    const found = validateSettings(next);
    if (found.length > 0) {
      issues = found;
      return current;
    }
    issues = [];
    mkdirSync(tmpDirectory, { recursive: true });
    const staged = join(tmpDirectory, `${fileName}.${randomUUID()}.tmp`);
    try {
      writeFileSync(staged, JSON.stringify({ ...next, version: SETTINGS_SCHEMA_VERSION }, null, 2), 'utf8');
      renameSync(staged, targetPath);
    } catch (error) {
      try {
        rmSync(staged, { force: true });
      } catch {
        /* staged file already gone */
      }
      issues = [{ path: '$', message: `settings write failed: ${String(error)}` }];
      return current;
    }
    current = next;
    for (const listener of listeners) listener(current);
    return current;
  }

  current = load();
  if (!existsSync(targetPath)) persist(current);

  return {
    path: targetPath,
    get: () => current,
    patch: (patch) => persist(applyPatch(current, patch)),
    reset: () => persist({ ...DEFAULT_SETTINGS }),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    lastIssues: () => issues.slice(),
  };
}

export function disposeSettingsStore(store: SettingsStore): void {
  const tmpDirectory = join(store.path, '..', '.atomic');
  if (existsSync(tmpDirectory)) rmSync(tmpDirectory, { recursive: true, force: true });
}

export type SettingsChangedEvent = IpcEventMap['settings:changed'];
