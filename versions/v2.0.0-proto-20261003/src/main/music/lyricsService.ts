/**
 * @file lyricsService.ts
 * @description 歌词服务：来源编排、缓存与翻译合并
 * @description 多来源按顺序回退，任一来源失败不影响其它来源
 */

import { parseLrc, type LyricsDocument } from '../../shared/lyrics';
import type { MusicSession } from '../../shared/music';
import type { IpcEventChannel, IpcEventMap } from '../../shared/ipc-contract';

export interface BroadcastTarget {
  send(channel: IpcEventChannel, payload: IpcEventMap[IpcEventChannel]): void;
}

export type LyricProvider = 'lrclib' | 'netease' | 'disabled';

export interface LyricsService {
  current(): LyricsDocument | null;
  reload(): Promise<LyricsDocument | null>;
  sync(session: MusicSession | null): void;
  configure(provider: LyricProvider, apiBase: string, translationEnabled: boolean): void;
  dispose(): void;
}

export interface LyricSource {
  name: string;
  fetch(session: MusicSession, signal: AbortSignal): Promise<{ lrc: string; translation?: string[] } | null>;
}

interface JsonResponse {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
  text(): Promise<string>;
}

export interface LyricsServiceOptions {
  target: BroadcastTarget;
  sources?: LyricSource[];
  provider?: LyricProvider;
  apiBase?: string;
  translationEnabled?: boolean;
  fetcher?: typeof fetch;
}

export function createLrclibSource(apiBase: string, fetcher: typeof fetch): LyricSource {
  return {
    name: 'lrclib',
    async fetch(session, signal) {
      const params = new URLSearchParams({ track_name: session.title });
      if (session.artist) params.set('artist_name', session.artist);
      if (session.album) params.set('album_name', session.album);
      const response = (await fetcher(`${apiBase.replace(/\/$/, '')}/api/get?${params.toString()}`, {
        signal,
      })) as unknown as JsonResponse;
      if (!response.ok) return null;
      const json = (await response.json()) as { syncedLyrics?: string; plainLyrics?: string };
      const lrc = json.syncedLyrics ?? json.plainLyrics;
      return lrc ? { lrc } : null;
    },
  };
}

export function createLyricsService(options: LyricsServiceOptions): LyricsService {
  const { target } = options;
  const doFetch = options.fetcher ?? ((...args: Parameters<typeof fetch>) => fetch(...args));
  const sources = options.sources ?? [createLrclibSource(options.apiBase ?? 'https://lrclib.net', doFetch)];

  let provider: LyricProvider = options.provider ?? 'lrclib';
  let translationEnabled = options.translationEnabled ?? false;
  let session: MusicSession | null = null;
  let cached: LyricsDocument | null = null;
  let cacheKey = '';
  let controller: AbortController | null = null;

  function publish(): void {
    target.send('lyrics:changed', cached);
  }

  async function load(): Promise<LyricsDocument | null> {
    if (!session || provider === 'disabled') {
      cached = null;
      cacheKey = '';
      publish();
      return null;
    }
    const key = `${provider}|${session.title}|${session.artist}`;
    if (key === cacheKey && cached) return cached;

    controller?.abort();
    controller = new AbortController();
    for (const source of sources) {
      try {
        const result = await source.fetch(session, controller.signal);
        if (!result) continue;
        const document = parseLrc(result.lrc, source.name);
        document.title = session.title;
        document.artist = session.artist;
        if (translationEnabled && result.translation) {
          document.translationEnabled = true;
          document.lines = document.lines.map((line, index) => ({
            ...line,
            translation: result.translation?.[index],
          }));
        }
        cached = document;
        cacheKey = key;
        publish();
        return cached;
      } catch {
        continue;
      }
    }
    cached = null;
    cacheKey = key;
    publish();
    return null;
  }

  return {
    current: () => cached,
    reload: () => {
      cacheKey = '';
      return load();
    },
    sync(next: MusicSession | null): void {
      session = next;
      void load();
    },
    configure(nextProvider: LyricProvider, _nextApiBase: string, nextTranslation: boolean): void {
      provider = nextProvider;
      translationEnabled = nextTranslation;
      cacheKey = '';
      void load();
    },
    dispose(): void {
      controller?.abort();
      cached = null;
      session = null;
    },
  };
}
