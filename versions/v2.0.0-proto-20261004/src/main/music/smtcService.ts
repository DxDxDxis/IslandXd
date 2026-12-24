/**
 * @file smtcService.ts
 * @description Windows 系统媒体传输控制会话服务
 * @description 通过可选原生插件读取 SMTC；插件缺失时降级为无媒体状态，不阻塞启动
 */

import type { IpcEventChannel, IpcEventMap } from '../../shared/ipc-contract';
import { EMPTY_MUSIC_SESSION, type MusicSession, type PlaybackCommand } from '../../shared/music';
import { SMTC_POLL_INTERVAL_MS } from '../constants';

export interface SmtcBridge {
  read(): Promise<MusicSession | null>;
  send(command: PlaybackCommand): Promise<boolean>;
}

export interface SmtcService {
  session(): MusicSession | null;
  command(command: PlaybackCommand): Promise<boolean>;
  onSessionChanged(listener: (session: MusicSession | null) => void): () => void;
  start(): void;
  dispose(): void;
}

export interface BroadcastTarget {
  send(channel: IpcEventChannel, payload: IpcEventMap[IpcEventChannel]): void;
}

export interface SmtcServiceOptions {
  target: BroadcastTarget;
  bridge: SmtcBridge | null;
  intervalMs?: number;
}

function sameSession(a: MusicSession | null, b: MusicSession | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.title === b.title &&
    a.artist === b.artist &&
    a.album === b.album &&
    a.status === b.status &&
    Math.abs(a.positionMs - b.positionMs) < 900
  );
}

export function registerSmtcBridge(execute: (command: PlaybackCommand) => Promise<boolean>): () => void {
  const { ipcMain } = require('electron') as typeof import('electron');
  ipcMain.handle('music:bridge:command', (_event, command: PlaybackCommand) => execute(command));
  return () => ipcMain.removeHandler('music:bridge:command');
}

export function createSmtcService(options: SmtcServiceOptions): SmtcService {
  const { target, bridge } = options;
  const intervalMs = options.intervalMs ?? SMTC_POLL_INTERVAL_MS;

  let current: MusicSession | null = null;
  let timer: NodeJS.Timeout | null = null;
  let polling = false;
  const listeners = new Set<(session: MusicSession | null) => void>();

  function publish(next: MusicSession | null): void {
    if (sameSession(current, next)) {
      current = next;
      return;
    }
    current = next;
    target.send('music:session-changed', current);
    for (const listener of listeners) listener(current);
  }

  async function tick(): Promise<void> {
    if (polling || !bridge) return;
    polling = true;
    try {
      const next = await bridge.read();
      publish(next && next.title.length > 0 ? next : null);
    } catch {
      publish(null);
    } finally {
      polling = false;
    }
  }

  const executeCommand = async (command: PlaybackCommand): Promise<boolean> => {
    if (!bridge) return false;
    try {
      return await bridge.send(command);
    } catch {
      return false;
    }
  };

  return {
    session: () => (current ? { ...current } : null),
    command: executeCommand,
    onSessionChanged(listener: (session: MusicSession | null) => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    start(): void {
      if (timer || !bridge) return;
      void tick();
      timer = setInterval(() => void tick(), intervalMs);
    },
    dispose(): void {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      listeners.clear();
      current = null;
    },
  };
}

export function createNullSmtcBridge(): SmtcBridge {
  return {
    read: async () => null,
    send: async () => false,
  };
}

export { EMPTY_MUSIC_SESSION };
