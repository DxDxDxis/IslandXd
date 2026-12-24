/**
 * @file icons.test.ts
 * @description 图标资产测试：组件引用的每个名字都必须在 sprite 中存在
 */

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

function projectRoot(): string {
  let cursor = __dirname;
  for (let i = 0; i < 10; i += 1) {
    if (existsSync(join(cursor, 'package.json'))) return cursor;
    const parent = join(cursor, '..');
    if (parent === cursor) break;
    cursor = parent;
  }
  throw new Error('project root not found');
}

const ROOT = projectRoot();

function spriteSymbols(): Set<string> {
  const sprite = readFileSync(join(ROOT, 'src', 'renderer', 'assets', 'icons-source', 'hm-symbol.svg'), 'utf8');
  const found = new Set<string>();
  for (const match of sprite.matchAll(/<symbol id="hm-([^"]+)"/g)) {
    const name = match[1];
    if (name) found.add(name);
  }
  return found;
}

function declaredIconNames(): Set<string> {
  const source = readFileSync(join(ROOT, 'src', 'renderer', 'components', 'Icon.tsx'), 'utf8');
  const block = source.slice(source.indexOf('export type IconName'), source.indexOf('export interface IconProps'));
  const found = new Set<string>();
  for (const match of block.matchAll(/^\s*\| '([^']+)'$/gm)) {
    const name = match[1];
    if (name) found.add(name);
  }
  return found;
}

function usedIconNames(): Set<string> {
  const found = new Set<string>();
  const files = [
    'components/CompactBar.tsx',
    'components/PanelTabs.tsx',
    'panels/NowPanel.tsx',
    'panels/MusicPanel.tsx',
    'panels/LyricsPanel.tsx',
    'panels/WeatherPanel.tsx',
    'panels/TimerPanel.tsx',
    'panels/SystemPanel.tsx',
    'panels/ClipboardPanel.tsx',
    'settings.tsx',
    'components/Icon.tsx',
  ];
  for (const file of files) {
    const path = join(ROOT, 'src', 'renderer', file);
    if (!existsSync(path)) continue;
    const source = readFileSync(path, 'utf8');
    for (const match of source.matchAll(/name=\{?'?([a-z0-9-]+)'?\}?/g)) {
      const candidate = match[1];
      if (!candidate) continue;
      found.add(candidate);
    }
    for (const match of source.matchAll(/PANEL_ICON\[[^\]]+\]\s*=\s*'([a-z0-9-]+)'/g)) {
      const candidate = match[1];
      if (candidate) found.add(candidate);
    }
  }
  return found;
}

describe('icon sprite', () => {
  it('contains a usable number of symbols', () => {
    assert.ok(spriteSymbols().size > 40, `only ${spriteSymbols().size} symbols`);
  });

  it('has every declared icon name', () => {
    const symbols = spriteSymbols();
    const missing = [...declaredIconNames()].filter((name) => !symbols.has(name));
    assert.deepEqual(missing, [], `declared but absent from sprite: ${missing.join(', ')}`);
  });

  it('has every name actually used in components', () => {
    const symbols = spriteSymbols();
    const declared = declaredIconNames();
    const used = [...usedIconNames()].filter((name) => declared.has(name));
    const missing = used.filter((name) => !symbols.has(name));
    assert.deepEqual(missing, [], `used but absent from sprite: ${missing.join(', ')}`);
  });

  it('ships the manifest alongside the sprite', () => {
    const manifest = join(ROOT, 'src', 'renderer', 'assets', 'icons-source', 'manifest.json');
    assert.equal(existsSync(manifest), true);
    const parsed = JSON.parse(readFileSync(manifest, 'utf8')) as Record<string, string>;
    assert.ok(Object.keys(parsed).length > 40);
  });
});

describe('icon attribution', () => {
  it('declares the harmonyos symbol source', () => {
    const path = join(ROOT, 'ATTRIBUTION.md');
    assert.equal(existsSync(path), true);
    const text = readFileSync(path, 'utf8');
    assert.ok(text.includes('developer.huawei.com'));
    assert.ok(text.includes('HarmonyOS Symbol'));
  });

  it('is referenced from the third party notices', () => {
    const text = readFileSync(join(ROOT, 'THIRD_PARTY_NOTICES.md'), 'utf8');
    assert.ok(text.includes('ATTRIBUTION.md'));
  });
});
