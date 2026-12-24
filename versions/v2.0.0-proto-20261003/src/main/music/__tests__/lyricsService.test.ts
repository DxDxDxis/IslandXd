/**
 * @file lyricsService.test.ts
 * @description 歌词服务测试：多来源回退、缓存、翻译合并与失败降级
 */

import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';

import { createLyricsService, type LyricSource, type LyricsService } from '../lyricsService';
import type { MusicSession } from '../../../shared/music';

const services: LyricsService[] = [];

function sink(): { send(): void; count: number } {
  const state = { count: 0 };
  return {
    get count() {
      return state.count;
    },
    send() {
      state.count += 1;
    },
  } as { send(): void; count: number };
}

const session: MusicSession = {
  title: '晴天',
  artist: '周杰伦',
  album: '叶惠美',
  status: 'playing',
  positionMs: 0,
  durationMs: 240_000,
  artwork: null,
  source: 'test',
  canNext: true,
  canPrevious: true,
};

function lrcSource(name: string, lrc: string | null, delayMs = 0): LyricSource {
  return {
    name,
    async fetch() {
      if (delayMs > 0) await new Promise((resolve) => setTimeout(resolve, delayMs));
      if (lrc === null) return null;
      return { lrc };
    },
  };
}

function failingSource(name: string): LyricSource {
  return {
    name,
    async fetch(): Promise<never> {
      throw new Error(`${name} exploded`);
    },
  };
}

after(() => {
  for (const service of services) service.dispose();
});

const SAMPLE_LRC = '[00:01.00]故事的小黄花\n[00:05.00]从出生那年就飘着\n[00:09.00]童年的荡秋千';

describe('lyrics service', () => {
  it('returns null before any session is synced', () => {
    const service = createLyricsService({ target: sink(), sources: [lrcSource('a', SAMPLE_LRC)] });
    services.push(service);
    assert.equal(service.current(), null);
  });

  it('loads lyrics after a session arrives', async () => {
    const service = createLyricsService({ target: sink(), sources: [lrcSource('a', SAMPLE_LRC)] });
    services.push(service);
    service.sync(session);
    await new Promise((resolve) => setTimeout(resolve, 10));
    const doc = service.current();
    assert.ok(doc);
    assert.equal(doc.lines.length, 3);
    assert.equal(doc.title, '晴天');
    assert.equal(doc.artist, '周杰伦');
    assert.equal(doc.synced, true);
  });

  it('falls through to the next source when the first yields nothing', async () => {
    const service = createLyricsService({
      target: sink(),
      sources: [lrcSource('a', null), lrcSource('b', SAMPLE_LRC)],
    });
    services.push(service);
    service.sync(session);
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.equal(service.current()?.provider, 'b');
  });

  it('survives a throwing source', async () => {
    const service = createLyricsService({
      target: sink(),
      sources: [failingSource('bad'), lrcSource('good', SAMPLE_LRC)],
    });
    services.push(service);
    service.sync(session);
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.equal(service.current()?.provider, 'good');
  });

  it('clears lyrics when no source can provide any', async () => {
    const service = createLyricsService({
      target: sink(),
      sources: [lrcSource('a', null), failingSource('b')],
    });
    services.push(service);
    service.sync(session);
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.equal(service.current(), null);
  });

  it('does nothing when the provider is disabled', async () => {
    const service = createLyricsService({
      target: sink(),
      sources: [lrcSource('a', SAMPLE_LRC)],
      provider: 'disabled',
    });
    services.push(service);
    service.sync(session);
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.equal(service.current(), null);
  });

  it('clears lyrics when the session becomes null', async () => {
    const service = createLyricsService({ target: sink(), sources: [lrcSource('a', SAMPLE_LRC)] });
    services.push(service);
    service.sync(session);
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.ok(service.current());
    service.sync(null);
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.equal(service.current(), null);
  });

  it('reuses the cache for the same session', async () => {
    let calls = 0;
    const counting: LyricSource = {
      name: 'count',
      async fetch() {
        calls += 1;
        return { lrc: SAMPLE_LRC };
      },
    };
    const service = createLyricsService({ target: sink(), sources: [counting] });
    services.push(service);
    service.sync(session);
    await new Promise((resolve) => setTimeout(resolve, 10));
    service.sync({ ...session });
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.equal(calls, 1);
  });

  it('refetches after an explicit reload', async () => {
    let calls = 0;
    const counting: LyricSource = {
      name: 'count',
      async fetch() {
        calls += 1;
        return { lrc: SAMPLE_LRC };
      },
    };
    const service = createLyricsService({ target: sink(), sources: [counting] });
    services.push(service);
    service.sync(session);
    await new Promise((resolve) => setTimeout(resolve, 10));
    await service.reload();
    assert.ok(calls >= 2);
  });

  it('merges translations when enabled', async () => {
    const withTranslation: LyricSource = {
      name: 'trans',
      async fetch() {
        return { lrc: SAMPLE_LRC, translation: ['一', '二', '三'] };
      },
    };
    const service = createLyricsService({
      target: sink(),
      sources: [withTranslation],
      translationEnabled: true,
    });
    services.push(service);
    service.sync(session);
    await new Promise((resolve) => setTimeout(resolve, 10));
    const doc = service.current();
    assert.ok(doc);
    assert.equal(doc.lines[0]?.translation, '一');
  });

  it('broadcasts to the renderer', async () => {
    const target = sink();
    const service = createLyricsService({ target, sources: [lrcSource('a', SAMPLE_LRC)] });
    services.push(service);
    service.sync(session);
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.ok(target.count >= 1);
  });

  it('disposes without throwing', () => {
    const service = createLyricsService({ target: sink(), sources: [lrcSource('a', SAMPLE_LRC)] });
    assert.doesNotThrow(() => service.dispose());
  });
});
