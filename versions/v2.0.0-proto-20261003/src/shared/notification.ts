/**
 * @file notification.ts
 * @description 通知领域模型与去重策略
 */

export type NoticeOrigin = 'toast' | 'plugin' | 'synthetic';

export interface IslandNotice {
  id: string;
  title: string;
  body: string;
  application: string;
  origin: NoticeOrigin;
  arrivedAt: number;
  fingerprint: string;
}

export function noticeFingerprint(application: string, title: string, body: string): string {
  return `${application}::${title}::${body}`;
}

export function isNoticeExpired(notice: IslandNotice, now: number, ttlMs: number): boolean {
  return now - notice.arrivedAt > ttlMs;
}
