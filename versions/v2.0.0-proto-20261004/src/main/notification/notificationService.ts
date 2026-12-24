/**
 * @file notificationService.ts
 * @description 通知聚合服务：去重、TTL 回收、上限裁剪与广播
 */

import type { IpcEventChannel, IpcEventMap } from '../../shared/ipc-contract';
import {
  isNoticeExpired,
  noticeFingerprint,
  type IslandNotice,
  type NoticeOrigin,
} from '../../shared/notification';
import { NOTIFICATION_DEFAULT_TTL_MS, NOTIFICATION_POLL_INTERVAL_MS } from '../constants';

export interface NotificationService {
  recent(): IslandNotice[];
  publish(input: PublishNoticeInput): IslandNotice;
  dismiss(id: string): boolean;
  dispose(): void;
}

export interface PublishNoticeInput {
  title: string;
  body: string;
  application: string;
  origin: NoticeOrigin;
}

interface BroadcastTarget {
  send(channel: IpcEventChannel, payload: IpcEventMap[IpcEventChannel]): void;
}

export interface NotificationServiceOptions {
  target: BroadcastTarget;
  ttlMs?: number;
  maxRetained?: number;
  intervalMs?: number;
}

export function registerNotificationBridge(service: NotificationService): () => void {
  const { ipcMain } = require('electron') as typeof import('electron');
  ipcMain.handle('notification:internal:publish', (_event, input: PublishNoticeInput) => service.publish(input));
  return () => ipcMain.removeHandler('notification:internal:publish');
}

export function createNotificationService(options: NotificationServiceOptions): NotificationService {
  const { target } = options;
  const ttlMs = options.ttlMs ?? NOTIFICATION_DEFAULT_TTL_MS;
  const maxRetained = options.maxRetained ?? 64;
  const intervalMs = options.intervalMs ?? NOTIFICATION_POLL_INTERVAL_MS;

  const notices: IslandNotice[] = [];
  const seen = new Set<string>();

  function sweep(): void {
    const now = Date.now();
    for (let i = notices.length - 1; i >= 0; i -= 1) {
      const candidate = notices[i];
      if (!candidate) continue;
      if (isNoticeExpired(candidate, now, ttlMs)) {
        seen.delete(candidate.fingerprint);
        notices.splice(i, 1);
      }
    }
    while (notices.length > maxRetained) {
      const dropped = notices.pop();
      if (dropped) seen.delete(dropped.fingerprint);
    }
  }

  const timer = setInterval(sweep, intervalMs);
  timer.unref?.();

  const service: NotificationService = {
    recent(): IslandNotice[] {
      return notices.map((notice) => ({ ...notice }));
    },
    publish(input: PublishNoticeInput): IslandNotice {
      const fingerprint = noticeFingerprint(input.application, input.title, input.body);
      const now = Date.now();
      const existing = notices.find((notice) => notice.fingerprint === fingerprint);
      if (existing) {
        existing.arrivedAt = now;
        const index = notices.indexOf(existing);
        if (index > 0) {
          notices.splice(index, 1);
          notices.unshift(existing);
        }
        target.send('notification:arrived', existing);
        return existing;
      }
      const notice: IslandNotice = {
        id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        title: input.title,
        body: input.body,
        application: input.application,
        origin: input.origin,
        arrivedAt: now,
        fingerprint,
      };
      seen.add(fingerprint);
      notices.unshift(notice);
      sweep();
      target.send('notification:arrived', notice);
      return notice;
    },
    dismiss(id: string): boolean {
      const index = notices.findIndex((notice) => notice.id === id);
      const candidate = notices[index];
      if (index < 0 || !candidate) return false;
      seen.delete(candidate.fingerprint);
      notices.splice(index, 1);
      return true;
    },
    dispose(): void {
      clearInterval(timer);
      notices.length = 0;
      seen.clear();
    },
  };

  return service;
}
