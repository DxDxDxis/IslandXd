/**
 * @file clipboard.ts
 * @description 剪贴板历史条目与 URL 识别
 */

export type ClipboardKind = 'text' | 'url' | 'image' | 'file';

export interface ClipboardEntry {
  id: string;
  kind: ClipboardKind;
  content: string;
  preview: string;
  createdAt: number;
  pinned: boolean;
  source: string;
}

export const CLIPBOARD_URL_PATTERN = /^https?:\/\/[^\s]+$/i;

export function classifyClipboard(content: string): ClipboardKind {
  const trimmed = content.trim();
  if (CLIPBOARD_URL_PATTERN.test(trimmed)) return 'url';
  if (/^(file:\/\/|[a-z]:\\[^\s]+|\/[^\s]+)$/i.test(trimmed)) return 'file';
  if (/^data:image\//i.test(trimmed)) return 'image';
  return 'text';
}

export function clipboardPreview(content: string, limit = 120): string {
  const collapsed = content.replace(/\s+/g, ' ').trim();
  return collapsed.length > limit ? `${collapsed.slice(0, limit)}…` : collapsed;
}

export function makeClipboardEntry(content: string, source = 'system'): ClipboardEntry {
  const kind = classifyClipboard(content);
  return {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    kind,
    content,
    preview: clipboardPreview(content),
    createdAt: Date.now(),
    pinned: false,
    source,
  };
}
