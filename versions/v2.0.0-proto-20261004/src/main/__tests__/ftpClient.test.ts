/**
 * @file ftpClient.test.ts
 * @description FTP 客户端测试：解析逻辑与探测函数，全部不依赖真实网络
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseList, parseListLine } from '../link/ftpClient';

describe('parseListLine', () => {
  it('parses a directory entry', () => {
    const entry = parseListLine('drwxr-xr-x 1 owner group 4096 Jan 01 12:00 DCIM');
    assert.ok(entry);
    assert.equal(entry.name, 'DCIM');
    assert.equal(entry.type, 'dir');
    assert.equal(entry.size, 4096);
  });

  it('parses a file entry', () => {
    const entry = parseListLine('-rw-rw---- 1 owner group 1234567 Mar 15 09:30 photo.jpg');
    assert.ok(entry);
    assert.equal(entry.name, 'photo.jpg');
    assert.equal(entry.type, 'file');
    assert.equal(entry.size, 1234567);
  });

  it('handles filenames containing spaces', () => {
    const entry = parseListLine('-rw-rw---- 1 owner group 2048 Mar 15 09:30 my photo 2024.jpg');
    assert.ok(entry);
    assert.equal(entry.name, 'my photo 2024.jpg');
  });

  it('rejects dot entries', () => {
    assert.equal(parseListLine('drwxr-xr-x 1 owner group 4096 Jan 01 12:00 .'), null);
    assert.equal(parseListLine('drwxr-xr-x 1 owner group 4096 Jan 01 12:00 ..'), null);
  });

  it('returns null on empty line', () => {
    assert.equal(parseListLine('   '), null);
  });

  it('returns null on malformed line', () => {
    assert.equal(parseListLine('total 42'), null);
  });
});

describe('parseList', () => {
  it('parses a mixed listing', () => {
    const raw = [
      'drwxr-xr-x 1 owner group 4096 Jan 01 12:00 DCIM',
      '-rw-rw---- 1 owner group 500 Mar 15 09:30 a.txt',
      'drwxr-xr-x 1 owner group 4096 Jan 01 12:00 .',
      '',
      '-rw-rw---- 1 owner group 900 Mar 15 09:31 b.txt',
    ].join('\r\n');
    const entries = parseList(raw);
    assert.equal(entries.length, 3);
    assert.deepEqual(
      entries.map((e) => e.name),
      ['DCIM', 'a.txt', 'b.txt'],
    );
  });

  it('returns empty array for empty input', () => {
    assert.deepEqual(parseList(''), []);
  });
});
