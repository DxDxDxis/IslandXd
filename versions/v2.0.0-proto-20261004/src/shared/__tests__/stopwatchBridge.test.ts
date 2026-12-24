/**
 * @file stopwatchBridge.test.ts
 * @description 秒表桥接测试：订阅通道不得与计时器串线
 */

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { IPC_CHANNELS, IPC_EVENT_CHANNELS } from '../ipc-contract';

function projectRoot(): string {
  let cursor = __dirname;
  for (let i = 0; i < 10; i += 1) {
    if (existsSync(join(cursor, 'package.json'))) return cursor;
    const parent = join(cursor, '..');
    if (parent === cursor) break;
    cursor = parent;
  }
  throw new Error('project root not found');
}

const ROOT = projectRoot();
const preload = readFileSync(join(ROOT, 'src', 'preload', 'index.ts'), 'utf8');

function subscriptionFor(handler: string): string {
  const index = preload.indexOf(`${handler}: (listener`);
  assert.ok(index > 0, `handler ${handler} not found`);
  const slice = preload.slice(index, index + 260);
  const match = /subscribe\('([^']+)'/.exec(slice);
  assert.ok(match, `no subscribe call for ${handler}`);
  return match[1] ?? '';
}

describe('stopwatch contract', () => {
  it('registers every stopwatch channel', () => {
    for (const channel of ['stopwatch:state', 'stopwatch:start', 'stopwatch:toggle', 'stopwatch:lap', 'stopwatch:reset']) {
      assert.ok(IPC_CHANNELS.includes(channel as never), `${channel} missing`);
    }
    assert.ok(IPC_EVENT_CHANNELS.includes('stopwatch:changed' as never));
  });

  it('wires the stopwatch subscription to the stopwatch event', () => {
    assert.equal(subscriptionFor('stopwatchChanged'), 'stopwatch:changed');
  });

  it('keeps the timer subscription on the timer event', () => {
    assert.equal(subscriptionFor('timerChanged'), 'timer:changed');
  });

  it('never crosses the two subscriptions', () => {
    assert.notEqual(subscriptionFor('timerChanged'), subscriptionFor('stopwatchChanged'));
  });

  it('wires every event handler to its own channel', () => {
    const pairs: Array<[string, string]> = [
      ['islandStateChanged', 'island:state-changed'],
      ['musicSessionChanged', 'music:session-changed'],
      ['lyricsChanged', 'lyrics:changed'],
      ['notificationArrived', 'notification:arrived'],
      ['settingsChanged', 'settings:changed'],
      ['weatherChanged', 'weather:changed'],
      ['timerChanged', 'timer:changed'],
      ['stopwatchChanged', 'stopwatch:changed'],
      ['clipboardChanged', 'clipboard:changed'],
      ['systemChanged', 'system:changed'],
      ['performanceChanged', 'performance:changed'],
    ];
    for (const [handler, channel] of pairs) {
      assert.equal(subscriptionFor(handler), channel, `${handler} must listen on ${channel}`);
    }
  });
});
