/**
 * @file useDominantColor.ts
 * @description 从媒体封面提取主色调，用于浮层着色
 * @description 先用色相直方图挑出主导色区，再对亮度与饱和度做下限保护
 * @description 直接取全局平均会得到脏灰色，因此这里按色相分桶取众数
 */

import { useEffect, useRef, useState } from 'react';

export interface DominantColor {
  hex: string;
  rgb: [number, number, number];
}

const DEFAULT_COLOR: DominantColor = { hex: '#6c7cff', rgb: [108, 124, 255] };

const HUE_BUCKETS = 12;
const MIN_SATURATION = 0.34;
const MIN_LIGHTNESS = 0.52;
const MAX_LIGHTNESS = 0.74;

function rgbToHex(rgb: [number, number, number]): string {
  return `#${rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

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

function hslToRgb(hue: number, saturation: number, lightness: number): [number, number, number] {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const hp = (((hue % 360) + 360) % 360) / 60;
  const x = chroma * (1 - Math.abs((hp % 2) - 1));
  const m = lightness - chroma / 2;

  let rgb: [number, number, number];
  if (hp < 1) rgb = [chroma, x, 0];
  else if (hp < 2) rgb = [x, chroma, 0];
  else if (hp < 3) rgb = [0, chroma, x];
  else if (hp < 4) rgb = [0, x, chroma];
  else if (hp < 5) rgb = [x, 0, chroma];
  else rgb = [chroma, 0, x];

  return [
    Math.round(Math.min(255, Math.max(0, (rgb[0] + m) * 255))),
    Math.round(Math.min(255, Math.max(0, (rgb[1] + m) * 255))),
    Math.round(Math.min(255, Math.max(0, (rgb[2] + m) * 255))),
  ];
}

interface Bucket {
  weight: number;
  hueSum: number;
  saturationSum: number;
  lightnessSum: number;
  count: number;
}

function pickDominant(data: Uint8ClampedArray): DominantColor | null {
  const buckets = new Array<Bucket>(HUE_BUCKETS);
  for (let i = 0; i < HUE_BUCKETS; i += 1) {
    buckets[i] = { weight: 0, hueSum: 0, saturationSum: 0, lightnessSum: 0, count: 0 };
  }

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;
    const a = data[i + 3] ?? 0;
    if (a < 128) continue;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max < 24) continue;

    const saturation = max === 0 ? 0 : (max - min) / max;
    const [hue, hslSaturation, lightness] = rgbToHsl(r, g, b);
    if (lightness < 0.08 || lightness > 0.96) continue;

    const weight = 0.15 + saturation * 1.6;
    if (weight <= 0) continue;

    const index = Math.min(HUE_BUCKETS - 1, Math.floor((hue / 360) * HUE_BUCKETS));
    const bucket = buckets[index];
    if (!bucket) continue;
    bucket.weight += weight;
    bucket.hueSum += hue;
    bucket.saturationSum += hslSaturation;
    bucket.lightnessSum += lightness;
    bucket.count += 1;
  }

  let best: Bucket | null = null;
  for (const bucket of buckets) {
    if (bucket.count === 0) continue;
    if (!best || bucket.weight > best.weight) best = bucket;
  }
  if (!best || best.count === 0) return null;

  const hue = best.hueSum / best.count;
  const saturation = Math.min(0.85, Math.max(MIN_SATURATION, best.saturationSum / best.count));
  const lightness = Math.min(MAX_LIGHTNESS, Math.max(MIN_LIGHTNESS, best.lightnessSum / best.count));
  const rgb = hslToRgb(hue, saturation, lightness);
  return { hex: rgbToHex(rgb), rgb };
}

export function useDominantColor(source: string | null): DominantColor {
  const [color, setColor] = useState<DominantColor>(DEFAULT_COLOR);
  const cache = useRef(new Map<string, DominantColor>());

  useEffect(() => {
    if (!source) {
      setColor(DEFAULT_COLOR);
      return;
    }
    const cached = cache.current.get(source);
    if (cached) {
      setColor(cached);
      return;
    }

    let cancelled = false;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (cancelled) return;
      try {
        const size = 24;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) return;
        context.drawImage(image, 0, 0, size, size);
        const { data } = context.getImageData(0, 0, size, size);
        const next = pickDominant(data) ?? DEFAULT_COLOR;
        cache.current.set(source, next);
        setColor(next);
      } catch {
        setColor(DEFAULT_COLOR);
      }
    };
    image.onerror = () => {
      if (!cancelled) setColor(DEFAULT_COLOR);
    };
    image.src = source;

    return () => {
      cancelled = true;
    };
  }, [source]);

  return color;
}
