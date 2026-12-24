/**
 * @file clipboardService.ts
 * @description 剪贴板历史服务：去重、置顶、上限裁剪与广播
 */

import { makeClipboardEntry, type ClipboardEntry } from '../../shared/clipboard';
import type { IpcEventChannel, IpcEventMap } from '../../shared/ipc-contract';

export interface BroadcastTarget {
  send(channel: IpcEventChannel, payload: IpcEventMap[IpcEventChannel]): void;
}

export interface ClipboardService {
  recent(): ClipboardEntry[];
  capture(): ClipboardEntry | null;
  write(content: string): boolean;
  pin(id: string): boolean;
  remove(id: string): boolean;
  clear(): boolean;
  start(): void;
  dispose(): void;
}

export interface ClipboardServiceOptions {
  target: BroadcastTarget;
  maxEntries?: number;
  intervalMs?: number;
  reader: () => string;
  writer: (content: string) => void;
}

export function createClipboardService(options: ClipboardServiceOptions): ClipboardService {
  const { target } = options;
  const maxEntries = options.maxEntries ?? 100;
  const intervalMs = options.intervalMs ?? 700;
  const read = options.reader;
  const write = options.writer;

  const entries: ClipboardEntry[] = [];
  let lastContent = '';
  let timer: NodeJS.Timeout | null = null;

  function publish(): void {
    target.send('clipboard:changed', entries.map((entry) => ({ ...entry })));
  }

  function trim(): void {
    const pinned = entries.filter((entry) => entry.pinned);
    const loose = entries.filter((entry) => !entry.pinned);
    const overflow = pinned.length + loose.length - maxEntries;
    if (overflow <= 0) return;
    const drop = new Set(loose.slice(0, overflow).map((entry) => entry.id));
    for (let i = entries.length - 1; i >= 0; i -= 1) {
      const candidate = entries[i];
      if (candidate && drop.has(candidate.id)) entries.splice(i, 1);
    }
  }

  function capture(): ClipboardEntry | null {
    let content = '';
    try {
      content = read();
    } catch {
      return null;
    }
    if (!content || content === lastContent) return null;
    lastContent = content;
    const index = entries.findIndex((entry) => entry.content === content);
    if (index >= 0) {
      const duplicate = entries[index];
      if (!duplicate) return null;
      duplicate.createdAt = Date.now();
      entries.splice(index, 1);
      entries.unshift(duplicate);
      publish();
      return duplicate;
    }
    const entry = makeClipboardEntry(content);
    entries.unshift(entry);
    trim();
    publish();
    return entry;
  }

  return {
    recent: () => entries.map((entry) => ({ ...entry })),
    capture,
    write(content: string): boolean {
      try {
        write(content);
        lastContent = content;
        const entry = makeClipboardEntry(content, 'app');
        entries.unshift(entry);
        trim();
        publish();
        return true;
      } catch {
        return false;
      }
    },
    pin(id: string): boolean {
      const found = entries.find((entry) => entry.id === id);
      if (!found) return false;
      found.pinned = !found.pinned;
      publish();
      return true;
    },
    remove(id: string): boolean {
      const index = entries.findIndex((entry) => entry.id === id);
      if (index < 0) return false;
      entries.splice(index, 1);
      publish();
      return true;
    },
    clear(): boolean {
      const pinned = entries.filter((entry) => entry.pinned);
      entries.length = 0;
      entries.push(...pinned);
      publish();
      return true;
    },
    start(): void {
      if (timer) return;
      timer = setInterval(() => capture(), intervalMs);
      timer.unref?.();
    },
    dispose(): void {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      entries.length = 0;
    },
  };
}
