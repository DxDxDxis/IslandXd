/**
 * @file resilience.test.ts
 * @description 日志与异常兜底测试：目录隔离、轮转上限、写入永不抛出
 */

import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';

import { MAX_LOG_BYTES, MAX_LOG_FILES, createLogger, writeLogLine } from '../logWriter';
import { installResilience, logLine, resetLogger, uninstallResilience, type ElectronAppLike } from '../resilience';

const dirs: string[] = [];

function scratch(): string {
  const dir = mkdtempSync(join(tmpdir(), 'winisland-log-'));
  dirs.push(dir);
  return dir;
}

after(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

describe('log writer', () => {
  it('creates the directory and writes structured lines', () => {
    const logs = join(scratch(), 'logs');
    const logger = createLogger(logs);
    logger.info('first');
    logger.error('second');
    const text = readFileSync(join(logs, 'winisland.log'), 'utf8');
    assert.ok(text.includes('[info] first'));
    assert.ok(text.includes('[error] second'));
  });

  it('never throws when the directory cannot be created', () => {
    const impossible = join(scratch(), 'nope', 'deep');
    rmSync(impossible, { recursive: true, force: true });
    const logger = createLogger(impossible);
    assert.doesNotThrow(() => logger.warn('should survive'));
  });

  it('rotates oversized logs and caps archives', () => {
    const logs = join(scratch(), 'logs');
    mkdirSync(logs, { recursive: true });
    writeFileSync(join(logs, 'winisland.log'), 'x'.repeat(MAX_LOG_BYTES + 10), 'utf8');
    for (let i = 0; i < MAX_LOG_FILES + 3; i += 1) {
      writeFileSync(join(logs, `winisland-old-${String(i).padStart(2, '0')}.log`), 'y', 'utf8');
    }
    writeLogLine(logs, 'info', 'trigger rotation');
    const archives = readdirSync(logs).filter((name) => name.startsWith('winisland-') && name.endsWith('.log'));
    assert.ok(archives.length <= MAX_LOG_FILES, `expected at most ${MAX_LOG_FILES}, got ${archives.length}`);
    assert.equal(existsSync(join(logs, 'winisland.log')), true);
  });

  it('keeps appending to a small log without rotating', () => {
    const logs = join(scratch(), 'logs');
    writeLogLine(logs, 'info', 'a');
    writeLogLine(logs, 'info', 'b');
    const text = readFileSync(join(logs, 'winisland.log'), 'utf8');
    assert.equal((text.match(/\[info\]/g) ?? []).length, 2);
  });
});

describe('process resilience', () => {
  it('installs global handlers idempotently', () => {
    uninstallResilience();
    installResilience();
    const first = process.listenerCount('uncaughtException');
    installResilience();
    assert.equal(process.listenerCount('uncaughtException'), first);
    assert.ok(process.listenerCount('unhandledRejection') >= 1);
  });

  it('records through the active logger', () => {
    const logs = join(scratch(), 'logs');
    resetLogger(logs);
    logLine('error', 'routed');
    assert.ok(readFileSync(join(logs, 'winisland.log'), 'utf8').includes('routed'));
  });

  it('wires electron process-gone events', () => {
    const handlers = new Map<string, (...args: unknown[]) => void>();
    const app: ElectronAppLike = {
      on(event: string, listener: (...args: unknown[]) => void) {
        handlers.set(event, listener);
        return undefined as never;
      },
    } as unknown as ElectronAppLike;
    const { installRendererResilience } = require('../resilience') as typeof import('../resilience');
    installRendererResilience(app);
    assert.equal(handlers.has('child-process-gone'), true);
    assert.equal(handlers.has('render-process-gone'), true);
    assert.doesNotThrow(() => {
      handlers.get('child-process-gone')?.({}, { type: 'GPU', reason: 'crashed' });
      handlers.get('render-process-gone')?.({}, { id: 1 }, { reason: 'crashed', exitCode: 2 });
    });
  });

  after(() => uninstallResilience());
});
