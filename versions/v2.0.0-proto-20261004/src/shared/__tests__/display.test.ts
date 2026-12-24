/**
 * @file display.test.ts
 * @description 显示器选择测试：monitorDevice 必须真正生效，而不是永远回主屏
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  PRIMARY_DISPLAY_ID,
  clampToArea,
  displayLabel,
  placeInArea,
  selectDisplay,
  type DisplayInfo,
} from '../display';

function display(id: string, overrides: Partial<DisplayInfo> = {}): DisplayInfo {
  return {
    id,
    label: `display-${id}`,
    bounds: { x: 0, y: 0, width: 1920, height: 1080 },
    workArea: { x: 0, y: 0, width: 1920, height: 1040 },
    primary: false,
    ...overrides,
  };
}

const main = display('1', { primary: true, workArea: { x: 0, y: 0, width: 1920, height: 1040 } });
const second = display('2', {
  bounds: { x: 1920, y: 0, width: 1280, height: 720 },
  workArea: { x: 1920, y: 0, width: 1280, height: 680 },
});

describe('select display', () => {
  it('returns null when there is no display', () => {
    assert.equal(selectDisplay([], '1'), null);
  });

  it('falls back to primary for an empty preference', () => {
    assert.equal(selectDisplay([main, second], '')?.id, '1');
  });

  it('honours the primary sentinel', () => {
    assert.equal(selectDisplay([main, second], PRIMARY_DISPLAY_ID)?.id, '1');
  });

  it('selects the second monitor by id', () => {
    assert.equal(selectDisplay([main, second], '2')?.id, '2');
  });

  it('is the whole point: a real id must not silently fall back', () => {
    const chosen = selectDisplay([main, second], '2');
    assert.equal(chosen?.id, '2');
    assert.equal(chosen?.workArea.x, 1920, 'the second monitor starts at x=1920');
  });

  it('falls back to primary when the id is unknown', () => {
    assert.equal(selectDisplay([main, second], '99')?.id, '1');
  });

  it('falls back to primary when the monitor was unplugged', () => {
    assert.equal(selectDisplay([main], '2')?.id, '1');
  });

  it('uses the first display when none is marked primary', () => {
    const a = display('a');
    const b = display('b');
    assert.equal(selectDisplay([a, b], 'zzz')?.id, 'a');
  });

  it('trims whitespace around the preference', () => {
    assert.equal(selectDisplay([main, second], '  2  ')?.id, '2');
  });
});

describe('place in area', () => {
  it('centers horizontally on the chosen monitor', () => {
    const area = second.workArea;
    const box = placeInArea(400, 200, area, false);
    assert.equal(box.x, Math.round(1920 + (1280 - 400) / 2));
    assert.equal(box.width, 400);
  });

  it('attaches to the top when requested', () => {
    const box = placeInArea(400, 200, second.workArea, true);
    assert.equal(box.y, 4);
  });

  it('centers vertically when not attached to the top', () => {
    const box = placeInArea(400, 200, second.workArea, false);
    assert.equal(box.y, Math.round(0 + (680 - 200) / 2));
  });

  it('never leaves the work area horizontally', () => {
    const box = placeInArea(9999, 200, second.workArea, false);
    assert.ok(box.width <= second.workArea.width);
    assert.ok(box.x >= second.workArea.x);
  });

  it('clamps size to the work area', () => {
    const clamped = clampToArea(9999, 9999, { x: 0, y: 0, width: 800, height: 600 });
    assert.deepEqual(clamped, { width: 800, height: 600 });
  });

  it('keeps at least one pixel', () => {
    const clamped = clampToArea(0, 0, { x: 0, y: 0, width: 0, height: 0 });
    assert.equal(clamped.width, 1);
    assert.equal(clamped.height, 1);
  });
});

describe('display label', () => {
  it('marks the primary display', () => {
    assert.equal(displayLabel(0, 1920, 1080, true), '显示器 1 (1920×1080) · 主屏');
  });

  it('omits the marker for secondary displays', () => {
    assert.equal(displayLabel(1, 1280, 720, false), '显示器 2 (1280×720)');
  });
});
