/**
 * @file capabilities.ts
 * @description 插件能力模型：能力声明、授予与校验
 * @description 采用 capability 而非宽松字符串权限，宿主按最小授权构造插件可见 API
 */

import type { SettingsSchema } from '../../shared/settings';
import { PLUGIN_CAPABILITIES, isPluginCapability, type PluginCapability } from '../../shared/capabilities';

export { PLUGIN_CAPABILITIES, isPluginCapability };
export type { PluginCapability };

export interface PluginApi {
  version: number;
  storage: {
    read(key: string): Promise<string | null>;
    write(key: string, value: string): Promise<boolean>;
  } | null;
  http: {
    fetch(url: string, init?: { method?: string; body?: string }): Promise<string>;
  } | null;
  notify: {
    publish(input: { title: string; body: string }): void;
  } | null;
  settings: {
    read(): SettingsSchema;
    subscribe(listener: (settings: SettingsSchema) => void): () => void;
  } | null;
  media: {
    command(command: 'play' | 'pause' | 'toggle' | 'next' | 'previous'): Promise<boolean>;
  } | null;
  window: {
    morph(target: 'idle' | 'compact' | 'expanded' | 'notification'): void;
  } | null;
}

export interface PluginContext {
  readonly manifest: PluginManifest;
  readonly api: PluginApi;
}

export interface PluginModule {
  activate(context: PluginContext): Promise<void> | void;
  deactivate?(): Promise<void> | void;
}

export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  entry: string;
  description?: string;
  author?: string;
  homepage?: string;
  capabilities: PluginCapability[];
  network?: { allowDomains: string[] };
  engines: { winisland: string };
  minimumHostApiVersion?: number;
}

export interface ManifestIssue {
  field: string;
  message: string;
}

export type ManifestValidation = { ok: true; manifest: PluginManifest } | { ok: false; issues: ManifestIssue[] };

const PLUGIN_ID_PATTERN = /^[a-z0-9][a-z0-9-_.]{1,63}$/;
const SEMVER_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z-.]+)?$/;
const SAFE_ENTRY_PATTERN = /^(?:[A-Za-z0-9._-]+\/)*[A-Za-z0-9._-]+\.(?:js|cjs|mjs)$/;

export function isSafeEntryPath(entry: string): boolean {
  if (entry.length === 0 || entry.length > 128) return false;
  if (entry.startsWith('/') || entry.startsWith('\\')) return false;
  if (/^[A-Za-z]:/.test(entry)) return false;
  if (entry.includes('..')) return false;
  return SAFE_ENTRY_PATTERN.test(entry);
}

export function validateManifest(input: unknown): ManifestValidation {
  const issues: ManifestIssue[] = [];
  if (typeof input !== 'object' || input === null) {
    return { ok: false, issues: [{ field: '$', message: 'manifest must be an object' }] };
  }
  const value = input as Record<string, unknown>;

  const id = value.id;
  if (typeof id !== 'string' || !PLUGIN_ID_PATTERN.test(id)) {
    issues.push({ field: 'id', message: 'must match lowercase id pattern' });
  }
  if (typeof value.name !== 'string' || value.name.trim().length === 0) {
    issues.push({ field: 'name', message: 'must be a non-empty string' });
  }
  if (typeof value.version !== 'string' || !SEMVER_PATTERN.test(value.version)) {
    issues.push({ field: 'version', message: 'must be semver' });
  }
  if (typeof value.entry !== 'string' || !isSafeEntryPath(value.entry.trim())) {
    issues.push({ field: 'entry', message: 'must be a relative js path inside the plugin directory' });
  }
  if (!Array.isArray(value.capabilities) || value.capabilities.some((cap) => !isPluginCapability(cap))) {
    issues.push({ field: 'capabilities', message: 'contains unsupported capability' });
  }
  const engines = value.engines as Record<string, unknown> | undefined;
  if (!engines || typeof engines.winisland !== 'string') {
    issues.push({ field: 'engines.winisland', message: 'must declare host version range' });
  }

  if (issues.length > 0) return { ok: false, issues };

  return {
    ok: true,
    manifest: {
      id: String(id),
      name: String(value.name),
      version: String(value.version),
      entry: String(value.entry),
      description: typeof value.description === 'string' ? value.description : undefined,
      author: typeof value.author === 'string' ? value.author : undefined,
      homepage: typeof value.homepage === 'string' ? value.homepage : undefined,
      capabilities: value.capabilities as PluginCapability[],
      network:
        value.network && typeof value.network === 'object'
          ? { allowDomains: Array.isArray((value.network as { allowDomains?: unknown }).allowDomains)
              ? ((value.network as { allowDomains: unknown[] }).allowDomains.filter((d) => typeof d === 'string') as string[])
              : [] }
          : undefined,
      engines: { winisland: String(engines?.winisland) },
      minimumHostApiVersion:
        typeof value.minimumHostApiVersion === 'number' ? value.minimumHostApiVersion : undefined,
    },
  };
}

export function isDomainAllowed(manifest: PluginManifest, url: string): boolean {
  const allowDomains = manifest.network?.allowDomains ?? [];
  if (allowDomains.length === 0) return false;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  return allowDomains.some((domain) => {
    const host = parsed.hostname.toLowerCase();
    const candidate = domain.toLowerCase();
    return host === candidate || host.endsWith(`.${candidate}`);
  });
}
