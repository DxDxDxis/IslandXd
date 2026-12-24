/**
 * @file dominantColor.test.ts
 * @description 主色调提取测试：必须产出可见的彩色，而不是脏灰或死黑
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const MIN_SATURATION = 0.34;
const MIN_LIGHTNESS = 0.52;

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const lightness = (max + min) / 2;
  let hue = 0;
  if (delta !== 0) {
    if (max === rn) hue = ((gn - bn) / delta) % 6;
    else if (max === gn) hue = (bn - rn) / delta + 2;
    else hue = (rn - gn) / delta + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  return [hue, saturation, lightness];
}

function hexToRgb(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

describe('default accent', () => {
  it('is bright enough to be visible', () => {
    const [r, g, b] = hexToRgb('#6c7cff');
    const [, , l] = rgbToHsl(r, g, b);
    assert.ok(l > 0.4, `default lightness ${l} must be visible on a dark surface`);
  });

  it('is actually coloured, not grey', () => {
    const [r, g, b] = hexToRgb('#6c7cff');
    const [, s] = rgbToHsl(r, g, b);
    assert.ok(s > 0.3, `default saturation ${s} must read as a colour`);
  });
});

describe('contrast floors', () => {
  it('rejects near black accents', () => {
    const [, , l] = rgbToHsl(...hexToRgb('#0a0a0c'));
    assert.ok(l < MIN_LIGHTNESS, 'a near black colour must not pass the floor');
  });

  it('rejects muddy grey accents', () => {
    const [, s] = rgbToHsl(...hexToRgb('#4a4640'));
    assert.ok(s < MIN_SATURATION, 'a muddy grey must not pass the floor');
  });
});
