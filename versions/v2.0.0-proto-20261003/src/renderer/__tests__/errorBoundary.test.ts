/**
 * @file errorBoundary.test.ts
 * @description 错误边界测试：状态转换、兜底判定与面板包裹完整性
 */

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { shouldRenderFallback, toErrorState } from '../components/ErrorBoundary';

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

describe('error boundary state', () => {
  it('extracts message from Error', () => {
    assert.deepEqual(toErrorState(new Error('boom')), { message: 'boom' });
  });

  it('falls back to a placeholder for empty messages', () => {
    assert.equal(toErrorState(new Error('')).message, '未知错误');
  });

  it('handles non-Error throws', () => {
    assert.equal(toErrorState('string failure').message, 'string failure');
    assert.equal(toErrorState(null).message, '未知错误');
    assert.equal(toErrorState(undefined).message, '未知错误');
    assert.equal(toErrorState(42).message, '未知错误');
  });

  it('renders fallback only when a message is present', () => {
    assert.equal(shouldRenderFallback({ message: null }), false);
    assert.equal(shouldRenderFallback({ message: 'boom' }), true);
  });
});

describe('error boundary coverage', () => {
  const source = readFileSync(join(ROOT, 'src', 'renderer', 'island.tsx'), 'utf8');

  it('wraps every panel render branch', () => {
    const branchCount = (source.match(/\{panel === '/g) ?? []).length;
    assert.equal(branchCount, 8, 'expected eight panel branches');
    const boundaries = (source.match(/<ErrorBoundary/g) ?? []).length;
    assert.ok(boundaries >= 3, `expected boundaries for expanded, idle and compact, got ${boundaries}`);
    const openIndex = source.indexOf('<ErrorBoundary label={PANEL_LABEL[panel]');
    const closeIndex = source.indexOf('</ErrorBoundary>', openIndex);
    assert.ok(openIndex > 0 && closeIndex > openIndex);
    const block = source.slice(openIndex, closeIndex);
    for (const panel of ['now', 'music', 'lyrics', 'weather', 'timer', 'system', 'clipboard', 'softbus']) {
      assert.ok(block.includes(`{panel === '${panel}'`), `${panel} branch must be inside the boundary`);
    }
  });

  it('wraps the non-expanded content too', () => {
    assert.ok(source.includes('<ErrorBoundary label="灵动岛">'));
  });
});
