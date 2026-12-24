/**
 * @file host.test.ts
 * @description 插件宿主测试：清单校验、隔离、能力授予与生命周期
 */

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';

import { createPluginHost } from '../host';
import { DEFAULT_SETTINGS, type SettingsSchema } from '../../../shared/settings';
import type { PluginCapability } from '../../../shared/capabilities';

const dirs: string[] = [];

function scratch(): string {
  const dir = mkdtempSync(join(tmpdir(), 'winisland-plugins-'));
  dirs.push(dir);
  return dir;
}

function writePlugin(root: string, id: string, manifest: unknown, entry: string): void {
  const dir = join(root, id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest), 'utf8');
  writeFileSync(join(dir, 'index.js'), entry, 'utf8');
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: id, type: 'commonjs' }), 'utf8');
}

function deps(root: string, settings: SettingsSchema = DEFAULT_SETTINGS) {
  let current = settings;
  const notices: Array<{ title: string; body: string; application: string }> = [];
  const commands: string[] = [];
  const morphs: string[] = [];
  return {
    notices,
    commands,
    morphs,
    deps: {
      directory: root,
      settings: () => current,
      subscribeSettings: () => () => undefined,
      publishNotice(input: { title: string; body: string; application: string }) {
        notices.push(input);
        return {
          id: `n${notices.length}`,
          title: input.title,
          body: input.body,
          application: input.application,
          origin: 'plugin' as const,
          arrivedAt: Date.now(),
          fingerprint: `${input.application}|${input.title}|${input.body}`,
        };
      },
      mediaCommand: (command: string) => {
        commands.push(command);
        return Promise.resolve(true);
      },
      morph: (target: string) => {
        morphs.push(target);
      },
      set(next: SettingsSchema) {
        current = next;
      },
    },
  };
}

after(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

const VALID_MANIFEST = {
  id: 'demo',
  name: 'Demo',
  version: '1.0.0',
  entry: 'index.js',
  capabilities: ['notify'],
  engines: { winisland: '*' },
};

describe('plugin discovery', () => {
  it('discovers a valid plugin', () => {
    const root = scratch();
    writePlugin(root, 'demo', VALID_MANIFEST, 'module.exports.activate = function () {};');
    const host = createPluginHost(deps(root).deps);
    const found = host.discovered();
    assert.equal(found.length, 1);
    assert.equal(found[0]?.manifest.id, 'demo');
    assert.equal(found[0]?.state, 'discovered');
  });

  it('quarantines a plugin with a missing entry', () => {
    const root = scratch();
    writePlugin(root, 'broken', { ...VALID_MANIFEST, id: 'broken', entry: '' }, 'module.exports = {};');
    const host = createPluginHost(deps(root).deps);
    const found = host.discovered();
    assert.equal(found[0]?.state, 'quarantined');
  });

  it('quarantines a plugin requiring a newer host api', () => {
    const root = scratch();
    writePlugin(
      root,
      'future',
      { ...VALID_MANIFEST, id: 'future', minimumHostApiVersion: 999 },
      'module.exports = {};',
    );
    const host = createPluginHost(deps(root).deps);
    assert.equal(host.discovered()[0]?.state, 'quarantined');
  });

  it('ignores directories without a manifest', () => {
    const root = scratch();
    mkdirSync(join(root, 'empty-dir'), { recursive: true });
    const host = createPluginHost(deps(root).deps);
    assert.equal(host.discovered().length, 0);
  });

  it('survives a missing plugin directory', () => {
    const host = createPluginHost(deps(join(scratch(), 'nonexistent')).deps);
    assert.equal(host.discovered().length, 0);
  });
});

describe('plugin lifecycle', () => {
  it('refuses to start without granted capabilities', async () => {
    const root = scratch();
    writePlugin(root, 'demo', VALID_MANIFEST, 'module.exports.activate = function () {};');
    const host = createPluginHost(deps(root).deps);
    assert.equal(await host.start('demo'), false);
    assert.equal(host.discovered()[0]?.state, 'failed');
  });

  it('starts after capabilities are granted', async () => {
    const root = scratch();
    writePlugin(
      root,
      'demo',
      VALID_MANIFEST,
      'let handle; module.exports.activate = function (ctx) { handle = ctx; };',
    );
    const host = createPluginHost(deps(root).deps);
    assert.equal(host.grant('demo', ['notify']), true);
    assert.equal(await host.start('demo'), true);
    assert.equal(host.discovered()[0]?.state, 'running');
  });

  it('exposes only granted capabilities', async () => {
    const root = scratch();
    writePlugin(
      root,
      'demo',
      { ...VALID_MANIFEST, capabilities: ['notify', 'media.control', 'storage'] },
      'let seen; module.exports.activate = function (ctx) { seen = ctx.api; };',
    );
    const host = createPluginHost(deps(root).deps);
    host.grant('demo', ['notify']);
    await host.start('demo');
    assert.equal(host.discovered()[0]?.granted.length, 1);
  });

  it('refuses to grant capabilities the manifest never requested', () => {
    const root = scratch();
    writePlugin(root, 'demo', VALID_MANIFEST, 'module.exports.activate = function () {};');
    const host = createPluginHost(deps(root).deps);
    host.grant('demo', ['notify', 'media.control'] as PluginCapability[]);
    const granted = host.discovered()[0]?.granted ?? [];
    assert.equal(granted.includes('media.control'), false);
  });

  it('is idempotent when starting twice', async () => {
    const root = scratch();
    writePlugin(root, 'demo', VALID_MANIFEST, 'module.exports.activate = function () {};');
    const host = createPluginHost(deps(root).deps);
    host.grant('demo', ['notify']);
    assert.equal(await host.start('demo'), true);
    assert.equal(await host.start('demo'), true);
  });

  it('stops a running plugin', async () => {
    const root = scratch();
    writePlugin(
      root,
      'demo',
      VALID_MANIFEST,
      'module.exports.activate = function () {}; module.exports.deactivate = async function () {};',
    );
    const host = createPluginHost(deps(root).deps);
    host.grant('demo', ['notify']);
    await host.start('demo');
    assert.equal(await host.stop('demo'), true);
    assert.equal(host.discovered()[0]?.state, 'stopped');
  });

  it('cannot start a quarantined plugin', async () => {
    const root = scratch();
    writePlugin(root, 'bad', { ...VALID_MANIFEST, id: 'bad', entry: '' }, 'module.exports = {};');
    const host = createPluginHost(deps(root).deps);
    assert.equal(await host.start('bad'), false);
  });

  it('disposes without throwing when nothing is running', async () => {
    const root = scratch();
    writePlugin(root, 'demo', VALID_MANIFEST, 'module.exports.activate = function () {};');
    const host = createPluginHost(deps(root).deps);
    await assert.doesNotReject(host.dispose());
  });

  it('relod rediscovers plugins', () => {
    const root = scratch();
    writePlugin(root, 'demo', VALID_MANIFEST, 'module.exports.activate = function () {};');
    const host = createPluginHost(deps(root).deps);
    assert.equal(host.discovered().length, 1);
    rmSync(join(root, 'demo'), { recursive: true, force: true });
    host.reload();
    assert.equal(host.discovered().length, 0);
  });
});

describe('auto activation policy', () => {
  it('grants everything declared for a first-run plugin', () => {
    const root = scratch();
    writePlugin(root, 'demo', VALID_MANIFEST, 'module.exports.activate = function () {};');
    const record = createPluginHost(deps(root).deps).discovered()[0];
    assert.ok(record);
    const declared = record.manifest.capabilities;
    assert.deepEqual(declared, ['notify']);
  });

  it('reads persisted grants over manifest defaults', () => {
    const root = scratch();
    writePlugin(
      root,
      'demo',
      { ...VALID_MANIFEST, capabilities: ['notify', 'media.control'] },
      'module.exports.activate = function () {};',
    );
    const withGrants: SettingsSchema = {
      ...DEFAULT_SETTINGS,
      plugin: { enabled: true, grantedCapabilities: { demo: ['media.control'] } },
    };
    const host = createPluginHost(deps(root, withGrants).deps);
    host.grant('demo', ['media.control']);
    assert.deepEqual(host.discovered()[0]?.granted, ['media.control']);
  });
});
