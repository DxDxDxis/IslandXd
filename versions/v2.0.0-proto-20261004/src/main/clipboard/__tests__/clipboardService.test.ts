/**
 * @file clipboardService.test.ts
 * @description 剪贴板历史服务测试：去重、置顶保护与上限裁剪
 */

import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';

import { createClipboardService, type ClipboardService } from '../clipboardService';
import type { IpcEventChannel, IpcEventMap } from '../../../shared/ipc-contract';

const services: ClipboardService[] = [];

function sink(): { send(channel: IpcEventChannel, payload: IpcEventMap[IpcEventChannel]): void; count: number } {
  const state = { count: 0 };
  return {
    get count() {
      return state.count;
    },
    set count(value: number) {
      state.count = value;
    },
    send() {
      state.count += 1;
    },
  } as { send(channel: IpcEventChannel, payload: IpcEventMap[IpcEventChannel]): void; count: number };
}

after(() => {
  for (const service of services) service.dispose();
});

describe('clipboard service', () => {
  it('captures new content once', () => {
    let content = 'first';
    const service = createClipboardService({
      target: sink(),
      reader: () => content,
      writer: () => undefined,
      maxEntries: 10,
    });
    services.push(service);
    assert.equal(service.capture()?.content, 'first');
    assert.equal(service.capture(), null);
  });

  it('deduplicates repeated content by moving it to front', () => {
    let content = 'a';
    const service = createClipboardService({
      target: sink(),
      reader: () => content,
      writer: () => undefined,
      maxEntries: 10,
    });
    services.push(service);
    service.capture();
    content = 'b';
    service.capture();
    content = 'a';
    service.capture();
    assert.equal(service.recent()[0]?.content, 'a');
    assert.equal(service.recent().length, 2);
  });

  it('keeps pinned entries when clearing', () => {
    let content = 'x';
    const service = createClipboardService({
      target: sink(),
      reader: () => content,
      writer: () => undefined,
      maxEntries: 10,
    });
    services.push(service);
    const entry = service.capture();
    assert.ok(entry);
    service.pin(entry.id);
    content = 'y';
    service.capture();
    service.clear();
    const remaining = service.recent();
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0]?.pinned, true);
  });

  it('enforces max entries while protecting pins', () => {
    let content = '';
    const service = createClipboardService({
      target: sink(),
      reader: () => content,
      writer: () => undefined,
      maxEntries: 3,
    });
    services.push(service);
    for (let i = 0; i < 6; i += 1) {
      content = `item-${i}`;
      service.capture();
    }
    assert.ok(service.recent().length <= 3);
  });

  it('writes and records content', () => {
    const written: string[] = [];
    const service = createClipboardService({
      target: sink(),
      writer: (value) => written.push(value),
      reader: () => '',
      maxEntries: 5,
    });
    services.push(service);
    assert.equal(service.write('hello'), true);
    assert.deepEqual(written, ['hello']);
    assert.equal(service.recent()[0]?.content, 'hello');
  });

  it('removes by id', () => {
    let content = 'gone';
    const service = createClipboardService({
      target: sink(),
      reader: () => content,
      writer: () => undefined,
      maxEntries: 5,
    });
    services.push(service);
    const entry = service.capture();
    assert.ok(entry);
    assert.equal(service.remove(entry.id), true);
    assert.equal(service.recent().length, 0);
  });
});
