/**
 * @file localAddress.ts
 * @description 本机地址选择：优先可上网的局域网地址，其次回环，绝不返回 undefined
 */

import { networkInterfaces } from 'node:os';

export function preferredLocalAddress(): string {
  const families = networkInterfaces();
  const candidates: Array<{ address: string; score: number }> = [];

  for (const entries of Object.values(families)) {
    for (const entry of entries ?? []) {
      if (!entry || entry.internal) continue;
      const family: string = String(entry.family);
      if (family === 'IPv4' || family === '4') {
        candidates.push({ address: entry.address, score: 2 });
      } else {
        const address = entry.address.split('%')[0] ?? entry.address;
        if (address.startsWith('fe80')) candidates.push({ address, score: 1 });
        else candidates.push({ address, score: 3 });
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.address ?? '127.0.0.1';
}

export function isLoopbackOnly(): boolean {
  const families = networkInterfaces();
  for (const entries of Object.values(families)) {
    for (const entry of entries ?? []) {
      if (entry && !entry.internal) return false;
    }
  }
  return true;
}
