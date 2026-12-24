/**
 * @file host.ts
 * @description 插件宿主：清单加载、能力授予、生命周期编排与故障隔离
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  isDomainAllowed,
  validateManifest,
  type PluginApi,
  type PluginCapability,
  type PluginManifest,
  type PluginModule,
} from './capabilities';
import type { IslandNotice } from '../../shared/notification';
import type { SettingsSchema } from '../../shared/settings';
import { PLUGIN_DIRECTORY } from '../constants';

export const HOST_API_VERSION = 1;

export type PluginState = 'discovered' | 'granted' | 'running' | 'failed' | 'stopped' | 'quarantined';

export interface PluginRecord {
  manifest: PluginManifest;
  state: PluginState;
  error?: string;
  loads: number;
  granted: PluginCapability[];
}

export interface PluginHost {
  discovered(): PluginRecord[];
  grant(pluginId: string, capabilities: PluginCapability[]): boolean;
  start(pluginId: string): Promise<boolean>;
  stop(pluginId: string): Promise<boolean>;
  reload(): void;
  dispose(): Promise<void>;
}

export interface PluginHostDeps {
  directory?: string;
  settings(): SettingsSchema;
  subscribeSettings(listener: (settings: SettingsSchema) => void): () => void;
  publishNotice(input: { title: string; body: string; application: string }): IslandNotice;
  mediaCommand(command: 'play' | 'pause' | 'toggle' | 'next' | 'previous'): Promise<boolean>;
  morph(target: 'idle' | 'compact' | 'expanded' | 'notification'): void;
  hostApiVersion?: number;
}

function readManifestFile(directory: string): unknown | null {
  const path = join(directory, 'manifest.json');
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as unknown;
  } catch {
    return null;
  }
}

const dynamicImport = new Function('specifier', 'return import(specifier)') as (
  specifier: string,
) => Promise<unknown>;

export async function loadPluginModule(entryPath: string): Promise<PluginModule> {
  const moduleUrl = pathToFileURL(entryPath).href;
  const imported = (await dynamicImport(moduleUrl)) as { default?: PluginModule } & PluginModule;
  const resolved: PluginModule | undefined = imported.default ?? imported;
  if (typeof resolved?.activate !== 'function') throw new Error('plugin entry must export activate()');
  return resolved;
}

export function createPluginHost(deps: PluginHostDeps): PluginHost {
  const root = deps.directory ?? PLUGIN_DIRECTORY;
  const hostApiVersion = deps.hostApiVersion ?? HOST_API_VERSION;
  const records = new Map<string, PluginRecord>();
  const instances = new Map<string, PluginModule>();
  const unsubscribes = new Map<string, Array<() => void>>();

  function buildApi(manifest: PluginManifest, granted: PluginCapability[]): PluginApi {
    const has = (capability: PluginCapability): boolean => granted.includes(capability);
    const storageDirectory = join(root, manifest.id, 'storage');
    return {
      version: hostApiVersion,
      storage: has('storage')
        ? {
            async read(key: string): Promise<string | null> {
              const path = join(storageDirectory, `${key.replace(/[^a-z0-9._-]/gi, '_')}.txt`);
              return existsSync(path) ? readFileSync(path, 'utf8') : null;
            },
            async write(key: string, value: string): Promise<boolean> {
              const path = join(storageDirectory, `${key.replace(/[^a-z0-9._-]/gi, '_')}.txt`);
              mkdirSync(storageDirectory, { recursive: true });
              writeFileSync(path, value, 'utf8');
              return true;
            },
          }
        : null,
      http: has('http')
        ? {
            async fetch(url: string, init?: { method?: string; body?: string }): Promise<string> {
              if (!isDomainAllowed(manifest, url)) {
                throw new Error(`domain not allowed for plugin ${manifest.id}`);
              }
              const response = (await fetch(url, {
                method: init?.method ?? 'GET',
                body: init?.body,
                signal: AbortSignal.timeout(8000),
              })) as unknown as { ok: boolean; status: number; text(): Promise<string> };
              if (!response.ok) throw new Error(`http ${response.status}`);
              return response.text();
            },
          }
        : null,
      notify: has('notify')
        ? {
            publish(input: { title: string; body: string }): void {
              deps.publishNotice({ ...input, application: manifest.name });
            },
          }
        : null,
      settings: has('settings.read')
        ? {
            read: () => deps.settings(),
            subscribe: has('settings.subscribe') ? deps.subscribeSettings : () => () => undefined,
          }
        : null,
      media: has('media.control') ? { command: deps.mediaCommand } : null,
      window: has('window.morph') ? { morph: deps.morph } : null,
    };
  }

  function discover(): void {
    if (!existsSync(root)) return;
    for (const entry of readdirSync(root, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const directory = join(root, entry.name);
      const raw = readManifestFile(directory);
      if (!raw) continue;
      const validation = validateManifest(raw);
      if (!validation.ok) {
        records.set(entry.name, {
          manifest: { id: entry.name, name: entry.name, version: '0.0.0', entry: '', capabilities: [], engines: { winisland: '*' } },
          state: 'quarantined',
          error: validation.issues.map((issue) => `${issue.field}: ${issue.message}`).join('; '),
          loads: 0,
          granted: [],
        });
        continue;
      }
      const manifest = validation.manifest;
      if ((manifest.minimumHostApiVersion ?? 1) > hostApiVersion) {
        records.set(manifest.id, {
          manifest,
          state: 'quarantined',
          error: `requires host api ${manifest.minimumHostApiVersion}, host provides ${hostApiVersion}`,
          loads: 0,
          granted: [],
        });
        continue;
      }
      records.set(manifest.id, { manifest, state: 'discovered', loads: 0, granted: [] });
    }
  }

  async function start(pluginId: string): Promise<boolean> {
    const record = records.get(pluginId);
    if (!record || record.state === 'quarantined') return false;
    if (record.state === 'running') return true;
    const stored = deps.settings().plugin.grantedCapabilities[pluginId];
    const granted = stored ?? record.granted;
    if (granted.length === 0) {
      record.state = 'failed';
      record.error = 'no capability granted';
      return false;
    }
    try {
      const entryPath = join(root, pluginId, record.manifest.entry);
      const module = await loadPluginModule(entryPath);
      const cleanups: Array<() => void> = [];
      await module.activate({ manifest: record.manifest, api: buildApi(record.manifest, granted) });
      instances.set(pluginId, module);
      unsubscribes.set(pluginId, cleanups);
      record.state = 'running';
      record.granted = granted;
      record.loads += 1;
      record.error = undefined;
      return true;
    } catch (error) {
      record.state = 'failed';
      record.error = error instanceof Error ? error.message : String(error);
      return false;
    }
  }

  async function stop(pluginId: string): Promise<boolean> {
    const module = instances.get(pluginId);
    const record = records.get(pluginId);
    if (!module || !record) return false;
    try {
      await module.deactivate?.();
    } catch {
      record.error = 'deactivate threw';
    } finally {
      for (const cleanup of unsubscribes.get(pluginId) ?? []) cleanup();
      unsubscribes.delete(pluginId);
      instances.delete(pluginId);
      record.state = 'stopped';
    }
    return true;
  }

  discover();

  return {
    discovered: () => Array.from(records.values()).map((record) => ({ ...record })),
    grant(pluginId: string, capabilities: PluginCapability[]): boolean {
      const record = records.get(pluginId);
      if (!record || record.state === 'quarantined') return false;
      const requested = record.manifest.capabilities.filter((capability) => capabilities.includes(capability));
      record.granted = requested;
      if (record.state === 'discovered' || record.state === 'failed') record.state = 'granted';
      return true;
    },
    start,
    stop,
    reload(): void {
      records.clear();
      discover();
    },
    async dispose(): Promise<void> {
      for (const pluginId of Array.from(instances.keys())) await stop(pluginId);
      records.clear();
    },
  };
}
