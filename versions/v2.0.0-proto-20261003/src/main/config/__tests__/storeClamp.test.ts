/**
 * @file storeClamp.test.ts
 * @description 持久化钳制与写入失败恢复测试
 */

import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';

import { createSettingsStore, disposeSettingsStore } from '../store';

const dirs: string[] = [];

function scratch(): string {
  const dir = mkdtempSync(join(tmpdir(), 'winisland-store-'));
  dirs.push(dir);
  return dir;
}

after(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

describe('settings store resilience', () => {
  it('repairs one bad field without wiping everything', () => {
    const dir = scratch();
    const file = join(dir, 'settings.json');
    writeFileSync(
      file,
      JSON.stringify({
        version: 4,
        appearance: { defaultPanel: 'weather', layout: { zoom: 1.5 } },
        notification: { dwellSeconds: 9999 },
        weather: { location: { name: '天津', latitude: 39.0, longitude: 117.2 } },
      }),
      'utf8',
    );
    const store = createSettingsStore({ directory: dir });
    assert.equal(store.get().notification.dwellSeconds, 30);
    assert.equal(store.get().weather.location.name, '天津');
    assert.equal(store.get().appearance.defaultPanel, 'weather');
    disposeSettingsStore(store);
  });

  it('restores defaults only when the file is unreadable', () => {
    const dir = scratch();
    writeFileSync(join(dir, 'settings.json'), '{not json', 'utf8');
    const store = createSettingsStore({ directory: dir });
    assert.equal(store.get().version, 4);
    assert.ok(store.lastIssues().length > 0);
    disposeSettingsStore(store);
  });

  it('writes atomically and leaves no staged temp files behind', () => {
    const dir = scratch();
    const store = createSettingsStore({ directory: dir });
    store.patch({ music: { showLyrics: false } });
    const atomic = join(dir, '.atomic');
    if (existsSync(atomic)) {
      assert.deepEqual(readdirSync(atomic), [], 'staged temp files must be consumed by rename');
    }
    const onDisk = JSON.parse(readFileSync(join(dir, 'settings.json'), 'utf8')) as { music: { showLyrics: boolean } };
    assert.equal(onDisk.music.showLyrics, false);
    disposeSettingsStore(store);
  });

  it('creates the file on first construction', () => {
    const dir = scratch();
    const store = createSettingsStore({ directory: dir });
    assert.equal(existsSync(join(dir, 'settings.json')), true);
    disposeSettingsStore(store);
  });

  it('notifies subscribers on successful patch only', () => {
    const dir = scratch();
    const store = createSettingsStore({ directory: dir });
    let calls = 0;
    const off = store.subscribe(() => {
      calls += 1;
    });
    store.patch({ music: { showLyrics: true } });
    assert.equal(calls, 1);
    off();
    store.patch({ music: { showLyrics: false } });
    assert.equal(calls, 1);
    disposeSettingsStore(store);
  });

  it('rejects an invalid patch and keeps the previous value', () => {
    const dir = scratch();
    const store = createSettingsStore({ directory: dir });
    store.patch({ notification: { dwellSeconds: 6 } });
    const after = store.patch({ notification: { dwellSeconds: 9999 } });
    assert.equal(after.notification.dwellSeconds, 6);
    assert.ok(store.lastIssues().length > 0);
    disposeSettingsStore(store);
  });
});
