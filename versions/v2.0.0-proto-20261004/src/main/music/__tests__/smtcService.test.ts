/**
 * @file smtcService.test.ts
 * @description 媒体会话服务测试：降级、去重、指令转发与订阅
 */

import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';

import { createSmtcService, type SmtcBridge, type SmtcService } from '../smtcService';
import type { MusicSession, PlaybackCommand } from '../../../shared/music';

const services: SmtcService[] = [];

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

function session(partial: Partial<MusicSession> = {}): MusicSession {
  return {
    title: '晴天',
    artist: '周杰伦',
    album: '叶惠美',
    status: 'playing',
    positionMs: 1000,
    durationMs: 240_000,
    artwork: null,
    source: 'smtc',
    canNext: true,
    canPrevious: true,
    ...partial,
  };
}

function make(options: Partial<Parameters<typeof createSmtcService>[0]> = {}): SmtcService {
  const service = createSmtcService({ target: sink(), bridge: null, ...options });
  services.push(service);
  return service;
}

after(() => {
  for (const service of services) service.dispose();
});

describe('smtc without a bridge', () => {
  it('reports no session', () => {
    assert.equal(make().session(), null);
  });

  it('starts without throwing', () => {
    const service = make();
    assert.doesNotThrow(() => service.start());
  });

  it('rejects playback commands', async () => {
    const service = make();
    assert.equal(await service.command('toggle'), false);
    assert.equal(await service.command('next'), false);
  });
});

describe('smtc with a bridge', () => {
  it('reads and exposes a session', async () => {
    const bridge: SmtcBridge = { read: async () => session(), send: async () => true };
    const service = make({ bridge, intervalMs: 5 });
    service.start();
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(service.session()?.title, '晴天');
  });

  it('drops sessions with an empty title', async () => {
    const bridge: SmtcBridge = { read: async () => session({ title: '' }), send: async () => true };
    const service = make({ bridge, intervalMs: 5 });
    service.start();
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(service.session(), null);
  });

  it('degrades to null when the bridge throws', async () => {
    let broken = false;
    const bridge: SmtcBridge = {
      read: async () => {
        if (broken) throw new Error('smtc gone');
        return session();
      },
      send: async () => true,
    };
    const service = make({ bridge, intervalMs: 5 });
    service.start();
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.ok(service.session());
    broken = true;
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(service.session(), null);
  });

  it('does not rebroadcast unchanged sessions', async () => {
    const target = sink();
    const bridge: SmtcBridge = { read: async () => session(), send: async () => true };
    const service = createSmtcService({ target, bridge, intervalMs: 5 });
    services.push(service);
    service.start();
    await new Promise((resolve) => setTimeout(resolve, 40));
    assert.equal(target.count, 1);
  });

  it('forwards commands to the bridge', async () => {
    const seen: PlaybackCommand[] = [];
    const bridge: SmtcBridge = {
      read: async () => session(),
      send: async (command) => {
        seen.push(command);
        return true;
      },
    };
    const service = make({ bridge });
    assert.equal(await service.command('next'), true);
    assert.equal(await service.command('previous'), true);
    assert.deepEqual(seen, ['next', 'previous']);
  });

  it('reports false when the bridge command throws', async () => {
    const bridge: SmtcBridge = {
      read: async () => session(),
      send: async () => {
        throw new Error('no media');
      },
    };
    const service = make({ bridge });
    assert.equal(await service.command('toggle'), false);
  });
});

describe('session subscription', () => {
  it('notifies listeners on change', async () => {
    const bridge: SmtcBridge = { read: async () => session(), send: async () => true };
    const service = make({ bridge, intervalMs: 5 });
    const seen: Array<string | null> = [];
    const off = service.onSessionChanged((next) => seen.push(next?.title ?? null));
    service.start();
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(seen.length, 1);
    assert.equal(seen[0], '晴天');
    off();
  });

  it('stops notifying after unsubscribe', async () => {
    const bridge: SmtcBridge = { read: async () => session(), send: async () => true };
    const service = make({ bridge, intervalMs: 5 });
    let calls = 0;
    const off = service.onSessionChanged(() => {
      calls += 1;
    });
    off();
    service.start();
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(calls, 0);
  });

  it('returns a copy that cannot mutate internal state', async () => {
    const bridge: SmtcBridge = { read: async () => session(), send: async () => true };
    const service = make({ bridge, intervalMs: 5 });
    service.start();
    await new Promise((resolve) => setTimeout(resolve, 20));
    const snapshot = service.session();
    assert.ok(snapshot);
    snapshot.title = 'tampered';
    assert.equal(service.session()?.title, '晴天');
  });
});
