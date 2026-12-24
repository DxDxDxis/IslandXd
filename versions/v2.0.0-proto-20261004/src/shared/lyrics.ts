/**
 * @file lyrics.ts
 * @description 歌词文档、LRC 解析与逐行高亮
 */

export interface LyricLine {
  timeMs: number;
  text: string;
  translation?: string;
}

export interface LyricsDocument {
  provider: string;
  title: string;
  artist: string;
  synced: boolean;
  lines: LyricLine[];
  translationEnabled: boolean;
}

export const EMPTY_LYRICS: LyricsDocument = {
  provider: 'none',
  title: '',
  artist: '',
  synced: false,
  lines: [],
  translationEnabled: false,
};

const LRC_TIMESTAMP = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;

export function parseLrc(raw: string, provider = 'lrc'): LyricsDocument {
  const lines: LyricLine[] = [];
  const pending: Array<{ timeMs: number; order: number }> = [];

  for (const rawLine of raw.split(/\r?\n/)) {
    LRC_TIMESTAMP.lastIndex = 0;
    const stamps: number[] = [];
    let match: RegExpExecArray | null;
    let lastEnd = 0;
    while ((match = LRC_TIMESTAMP.exec(rawLine)) !== null) {
      const minutes = Number(match[1]);
      const seconds = Number(match[2]);
      const fraction = match[3] ?? '0';
      const millis = fraction.length === 3 ? Number(fraction) : Number(fraction) * 10;
      stamps.push(minutes * 60_000 + seconds * 1000 + millis);
      lastEnd = match.index + match[0].length;
    }
    if (stamps.length === 0) continue;
    const text = rawLine.slice(lastEnd).trim();
    for (const timeMs of stamps) {
      pending.push({ timeMs, order: pending.length });
    }
    if (text.length > 0) {
      for (const item of pending) lines.push({ timeMs: item.timeMs, text });
      pending.length = 0;
    }
  }

  lines.sort((a, b) => a.timeMs - b.timeMs);
  return {
    provider,
    title: '',
    artist: '',
    synced: lines.length > 0,
    lines,
    translationEnabled: false,
  };
}

export function activeLineIndex(document: LyricsDocument, positionMs: number): number {
  if (document.lines.length === 0) return -1;
  let index = -1;
  for (const line of document.lines) {
    if (line.timeMs <= positionMs) index += 1;
    else break;
  }
  return index;
}

export function mergeTranslation(document: LyricsDocument, translated: string[]): LyricsDocument {
  if (document.lines.length !== translated.length) return document;
  return {
    ...document,
    translationEnabled: true,
    lines: document.lines.map((line, i) => ({ ...line, translation: translated[i] })),
  };
}

export function lyricWindow(document: LyricsDocument, index: number, radius = 3): LyricLine[] {
  if (index < 0) return document.lines.slice(0, radius * 2 + 1);
  return document.lines.slice(Math.max(0, index - radius), index + radius + 1);
}
