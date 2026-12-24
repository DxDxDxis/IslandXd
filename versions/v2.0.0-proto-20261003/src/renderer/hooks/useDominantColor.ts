/**
 * @file useDominantColor.ts
 * @description 从媒体封面提取主色调，用于浮层着色
 * @description 采样降采样后的像素并做饱和度加权，避免灰白像素主导
 */

import { useEffect, useRef, useState } from 'react';

export interface DominantColor {
  hex: string;
  rgb: [number, number, number];
}

const DEFAULT_COLOR: DominantColor = { hex: '#2b2b33', rgb: [43, 43, 51] };

function rgbToHex(rgb: [number, number, number]): string {
  return `#${rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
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

        let red = 0;
        let green = 0;
        let blue = 0;
        let weight = 0;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i] ?? 0;
          const g = data[i + 1] ?? 0;
          const b = data[i + 2] ?? 0;
          const a = data[i + 3] ?? 0;
          if (a < 128) continue;
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const saturation = max === 0 ? 0 : (max - min) / max;
          const score = 0.2 + saturation;
          red += r * score;
          green += g * score;
          blue += b * score;
          weight += score;
        }
        if (weight === 0) return;
        const rgb: [number, number, number] = [
          Math.round(red / weight),
          Math.round(green / weight),
          Math.round(blue / weight),
        ];
        const next: DominantColor = { hex: rgbToHex(rgb), rgb };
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
