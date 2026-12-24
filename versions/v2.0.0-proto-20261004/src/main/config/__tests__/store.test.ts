/**
 * @file store.test.ts
 * @description 设置持久化测试：默认值、原子写入、非法补丁拒绝与订阅语义
 */

import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createSettingsStore } from '../store';
import { SETTINGS_SCHEMA_VERSION } from '../../../shared/settings';

const directories: string[] = [];

function makeDirectory(): string {
  const directory = mkdtempSync(join(tmpdir(), 'winisland-store-'));
  directories.push(directory);
  return directory;
}

after(() => {
  for (const directory of directories) rmSync(directory, { recursive: true, force: true });
});

describe('settings store', () => {
  it('writes defaults on first construction', () => {
    const store = createSettingsStore({ directory: makeDirectory() });
    assert.equal(store.get().version, SETTINGS_SCHEMA_VERSION);
    assert.equal(existsSync(store.path), true);
  });

  it('persists patched values as parseable json', () => {
    const directory = makeDirectory();
    const store = createSettingsStore({ directory });
    store.patch({ music: { showLyrics: false } });
    const raw = JSON.parse(readFileSync(store.path, 'utf8')) as { music: { showLyrics: boolean } };
    assert.equal(raw.music.showLyrics, false);
  });

  it('reloads persisted values across instances', () => {
    const directory = makeDirectory();
    createSettingsStore({ directory }).patch({ notification: { dwellSeconds: 9 } });
    const reopened = createSettingsStore({ directory });
    assert.equal(reopened.get().notification.dwellSeconds, 9);
  });

  it('rejects invalid patch and keeps the previous value', () => {
    const store = createSettingsStore({ directory: makeDirectory() });
    const before = store.get().music.lyricProvider;
    store.patch({ music: { lyricProvider: 'unknown' as never } });
    assert.equal(store.get().music.lyricProvider, before);
    assert.ok(store.lastIssues().length > 0);
  });

  it('recovers from corrupted settings file', () => {
    const directory = makeDirectory();
    const store = createSettingsStore({ directory });
    store.patch({ notification: { dwellSeconds: 7 } });
    writeFileSync(store.path, '{not json', 'utf8');
    const reopened = createSettingsStore({ directory });
    assert.ok(reopened.lastIssues().length > 0);
    assert.equal(reopened.get().notification.dwellSeconds, 4);
  });

  it('notifies subscribers until disposed', () => {
    const store = createSettingsStore({ directory: makeDirectory() });
    const seen: number[] = [];
    const dispose = store.subscribe((next) => seen.push(next.notification.dwellSeconds));
    store.patch({ notification: { dwellSeconds: 9 } });
    dispose();
    store.patch({ notification: { dwellSeconds: 12 } });
    assert.deepEqual(seen, [9]);
  });

  it('resets to defaults', () => {
    const store = createSettingsStore({ directory: makeDirectory() });
    store.patch({ music: { enabled: false } });
    const reset = store.reset();
    assert.equal(reset.music.enabled, true);
  });

});
