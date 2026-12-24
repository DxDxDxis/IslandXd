/**
 * @file music.ts
 * @description 媒体会话领域模型，与 Windows SMTC 能力对齐
 */

export type PlaybackCommand = 'play' | 'pause' | 'toggle' | 'next' | 'previous';

export type PlaybackStatus = 'playing' | 'paused' | 'stopped' | 'unknown';

export interface LyricLine {
  time: number;
  text: string;
}

export interface MusicSession {
  title: string;
  artist: string;
  album: string;
  status: PlaybackStatus;
  positionMs: number;
  durationMs: number;
  artwork: string | null;
  source: string;
  canNext: boolean;
  canPrevious: boolean;
}

export interface LyricsDocument {
  provider: string;
  synced: boolean;
  lines: LyricLine[];
}

export const EMPTY_MUSIC_SESSION: MusicSession = {
  title: '',
  artist: '',
  album: '',
  status: 'unknown',
  positionMs: 0,
  durationMs: 0,
  artwork: null,
  source: 'none',
  canNext: false,
  canPrevious: false,
};

export function playbackProgress(session: MusicSession): number {
  if (session.durationMs <= 0) return 0;
  return Math.min(1, Math.max(0, session.positionMs / session.durationMs));
}

export function activeLyricLine(lyrics: LyricsDocument | null, positionMs: number): number {
  if (!lyrics || lyrics.lines.length === 0) return -1;
  let index = -1;
  for (const line of lyrics.lines) {
    if (line.time <= positionMs) index += 1;
    else break;
  }
  return index;
}
