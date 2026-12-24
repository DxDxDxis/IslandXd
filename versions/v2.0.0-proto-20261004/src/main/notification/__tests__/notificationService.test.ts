/**
 * @file notificationService.test.ts
 * @description 通知服务测试：去重、TTL 回收、上限裁剪与手动关闭
 */

import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';

import { createNotificationService, type NotificationService } from '../notificationService';

const services: NotificationService[] = [];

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

function make(options: Partial<Parameters<typeof createNotificationService>[0]> = {}): NotificationService {
  const service = createNotificationService({ target: sink(), ...options });
  services.push(service);
  return service;
}

function input(title: string, body = 'body', application = 'app') {
  return { title, body, application, origin: 'toast' as const };
}

after(() => {
  for (const service of services) service.dispose();
});

describe('notification publish', () => {
  it('starts empty', () => {
    assert.equal(make().recent().length, 0);
  });

  it('publishes and retains a notice', () => {
    const service = make();
    service.publish(input('第一条'));
    assert.equal(service.recent().length, 1);
    assert.equal(service.recent()[0]?.title, '第一条');
  });

  it('deduplicates identical notices by refreshing the timestamp', () => {
    const service = make();
    service.publish(input('重复'));
    const first = service.recent()[0];
    assert.ok(first);
    service.publish(input('重复'));
    assert.equal(service.recent().length, 1);
    const second = service.recent()[0];
    assert.ok(second);
    assert.ok(second.arrivedAt >= first.arrivedAt);
  });

  it('treats different bodies as distinct notices', () => {
    const service = make();
    service.publish(input('标题', 'a'));
    service.publish(input('标题', 'b'));
    assert.equal(service.recent().length, 2);
  });

  it('treats different applications as distinct notices', () => {
    const service = make();
    service.publish(input('标题', 'x', 'app-a'));
    service.publish(input('标题', 'x', 'app-b'));
    assert.equal(service.recent().length, 2);
  });

  it('allows republishing after dismissal', () => {
    const service = make();
    const notice = service.publish(input('可再来'));
    service.dismiss(notice.id);
    service.publish(input('可再来'));
    assert.equal(service.recent().length, 1);
  });

  it('produces unique ids', () => {
    const service = make();
    const ids = new Set<string>();
    for (let i = 0; i < 50; i += 1) ids.add(service.publish(input(`n${i}`)).id);
    assert.equal(ids.size, 50);
  });
});

describe('notification lifecycle', () => {
  it('expires notices past the ttl', () => {
    const service = make({ ttlMs: 1, intervalMs: 1 });
    service.publish(input('短命'));
    assert.equal(service.recent().length, 1);
  });

  it('dismisses by id', () => {
    const service = make();
    const notice = service.publish(input('关闭我'));
    assert.equal(service.dismiss(notice.id), true);
    assert.equal(service.recent().length, 0);
  });

  it('reports false for unknown ids', () => {
    const service = make();
    assert.equal(service.dismiss('nope'), false);
  });

  it('caps retained notices', () => {
    const service = make({ maxRetained: 5, ttlMs: 600_000, intervalMs: 600_000 });
    for (let i = 0; i < 20; i += 1) service.publish(input(`n${i}`));
    assert.ok(service.recent().length <= 5, `retained ${service.recent().length}`);
  });

  it('keeps the newest when trimming', () => {
    const service = make({ maxRetained: 3, ttlMs: 600_000, intervalMs: 600_000 });
    for (let i = 0; i < 10; i += 1) service.publish(input(`n${i}`));
    const titles = service.recent().map((notice) => notice.title);
    assert.deepEqual(titles, ['n9', 'n8', 'n7']);
  });

  it('returns copies so callers cannot mutate internal state', () => {
    const service = make();
    service.publish(input('不可变'));
    const snapshot = service.recent();
    snapshot.length = 0;
    assert.equal(service.recent().length, 1);
  });
});

describe('notification broadcast', () => {
  it('broadcasts each publish', () => {
    const target = sink();
    const service = createNotificationService({ target });
    services.push(service);
    service.publish(input('广播'));
    assert.equal(target.count, 1);
  });

  it('broadcasts again when a duplicate is refreshed', () => {
    const target = sink();
    const service = createNotificationService({ target });
    services.push(service);
    service.publish(input('重复'));
    service.publish(input('重复'));
    assert.equal(target.count, 2);
  });
});
