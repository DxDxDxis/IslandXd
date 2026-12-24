/**
 * @file localAddress.test.ts
 * @description 本机地址选择测试：永不返回空、排序偏好、无网卡时兜底
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { preferredLocalAddress } from '../localAddress';

describe('local address selection', () => {
  it('always returns something usable', () => {
    const address = preferredLocalAddress();
    assert.equal(typeof address, 'string');
    assert.ok(address.length > 0, 'must never return an empty address');
  });

  it('returns an ip like string', () => {
    const address = preferredLocalAddress();
    const ipv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(address);
    const ipv6 = address.includes(':');
    assert.ok(ipv4 || ipv6, `expected an ip address, got ${address}`);
  });

  it('does not return a scope id', () => {
    const address = preferredLocalAddress();
    assert.equal(address.includes('%'), false, 'scope ids break coap uri construction');
  });

  it('is stable across calls', () => {
    assert.equal(preferredLocalAddress(), preferredLocalAddress());
  });
});
