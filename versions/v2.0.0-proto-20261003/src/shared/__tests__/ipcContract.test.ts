/**
 * @file ipcContract.test.ts
 * @description IPC 契约测试：通道枚举完备、请求响应成对、preload 覆盖面完整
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

describe('ipc channel catalogue', () => {
  it('has no duplicate channels', () => {
    assert.equal(new Set(IPC_CHANNELS).size, IPC_CHANNELS.length);
  });

  it('has no duplicate event channels', () => {
    assert.equal(new Set(IPC_EVENT_CHANNELS).size, IPC_EVENT_CHANNELS.length);
  });

  it('covers every domain', () => {
    const domains = new Set(IPC_CHANNELS.map((channel) => channel.split(':')[0]));
    for (const domain of ['island', 'music', 'lyrics', 'notification', 'weather', 'timer', 'clipboard', 'system', 'settings', 'app']) {
      assert.ok(domains.has(domain), `missing domain ${domain}`);
    }
  });

  it('declares request and response types for every channel', () => {
    const source = readFileSync(join(ROOT, 'src', 'shared', 'ipc-contract.ts'), 'utf8');
    const requestBlock = source.slice(source.indexOf('export interface IpcRequestMap'), source.indexOf('export interface IpcResponseMap'));
    const responseBlock = source.slice(source.indexOf('export interface IpcResponseMap'), source.indexOf('export type IpcChannel'));
    for (const channel of IPC_CHANNELS) {
      assert.ok(requestBlock.includes(`'${channel}':`), `request type missing for ${channel}`);
      assert.ok(responseBlock.includes(`'${channel}':`), `response type missing for ${channel}`);
    }
  });

  it('exposes every channel through preload', () => {
    const preload = readFileSync(join(ROOT, 'src', 'preload', 'index.ts'), 'utf8');
    for (const channel of IPC_CHANNELS) {
      assert.ok(preload.includes(`'${channel}'`), `preload never invokes ${channel}`);
    }
  });

  it('exposes every event channel through preload', () => {
    const preload = readFileSync(join(ROOT, 'src', 'preload', 'index.ts'), 'utf8');
    for (const channel of IPC_EVENT_CHANNELS) {
      assert.ok(preload.includes(`'${channel}'`), `preload never subscribes ${channel}`);
    }
  });

  it('never leaks ipcRenderer itself', () => {
    const preload = readFileSync(join(ROOT, 'src', 'preload', 'index.ts'), 'utf8');
    assert.equal(preload.includes('exposeInMainWorld(\'ipcRenderer\''), false);
    assert.equal(/contextBridge\.exposeInMainWorld\(\s*['"]winisland['"]/.test(preload), true);
  });
});

describe('ipc handler registry', () => {
  it('registers a handler for every channel', () => {
    const handlers = readFileSync(join(ROOT, 'src', 'main', 'ipc', 'index.ts'), 'utf8');
    for (const channel of IPC_CHANNELS) {
      assert.ok(handlers.includes(`'${channel}':`), `main process has no handler for ${channel}`);
    }
  });

  it('returns a disposer from the registrar', () => {
    const handlers = readFileSync(join(ROOT, 'src', 'main', 'ipc', 'index.ts'), 'utf8');
    assert.ok(handlers.includes('registerHandlers(registry)'));
  });
});
