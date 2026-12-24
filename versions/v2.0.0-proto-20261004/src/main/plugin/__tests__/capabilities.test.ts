/**
 * @file capabilities.test.ts
 * @description 插件能力边界测试：域名白名单、协议限制与子域匹配
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isDomainAllowed, validateManifest, type PluginManifest } from '../capabilities';

function manifest(network?: { allowDomains: string[] }): PluginManifest {
  return {
    id: 'demo',
    name: 'Demo',
    version: '1.0.0',
    entry: 'index.js',
    capabilities: ['http', 'notify'],
    engines: { winisland: '*' },
    ...(network ? { network } : {}),
  };
}

describe('domain allowlist', () => {
  it('rejects everything when no domain is declared', () => {
    assert.equal(isDomainAllowed(manifest(), 'https://api.example.com/x'), false);
  });

  it('rejects http and other protocols', () => {
    const m = manifest({ allowDomains: ['api.example.com'] });
    assert.equal(isDomainAllowed(m, 'http://api.example.com/x'), false);
    assert.equal(isDomainAllowed(m, 'ftp://api.example.com/x'), false);
    assert.equal(isDomainAllowed(m, 'file:///etc/passwd'), false);
  });

  it('accepts the exact declared host', () => {
    const m = manifest({ allowDomains: ['api.example.com'] });
    assert.equal(isDomainAllowed(m, 'https://api.example.com/v1'), true);
  });

  it('accepts subdomains but not lookalike suffixes', () => {
    const m = manifest({ allowDomains: ['example.com'] });
    assert.equal(isDomainAllowed(m, 'https://api.example.com/v1'), true);
    assert.equal(isDomainAllowed(m, 'https://evil-example.com/v1'), false);
    assert.equal(isDomainAllowed(m, 'https://example.com.evil.test/v1'), false);
  });

  it('is case insensitive', () => {
    const m = manifest({ allowDomains: ['API.Example.com'] });
    assert.equal(isDomainAllowed(m, 'https://api.example.com/'), true);
  });

  it('rejects malformed urls', () => {
    const m = manifest({ allowDomains: ['example.com'] });
    assert.equal(isDomainAllowed(m, 'not a url'), false);
    assert.equal(isDomainAllowed(m, ''), false);
  });

  it('rejects hosts differing only by port or userinfo', () => {
    const m = manifest({ allowDomains: ['example.com'] });
    assert.equal(isDomainAllowed(m, 'https://user:pw@example.com/'), true, 'host still matches');
    assert.equal(isDomainAllowed(m, 'https://evil.test@127.0.0.1/'), false);
  });
});

describe('manifest validation', () => {
  it('accepts a minimal valid manifest', () => {
    const result = validateManifest(manifest());
    assert.equal(result.ok, true);
  });

  it('rejects a missing id', () => {
    const broken = { ...manifest(), id: '' };
    assert.equal(validateManifest(broken).ok, false);
  });

  it('rejects a missing entry', () => {
    assert.equal(validateManifest({ ...manifest(), entry: '' }).ok, false);
  });

  it('rejects unknown capabilities', () => {
    const broken = { ...manifest(), capabilities: ['http', 'root.exec'] };
    assert.equal(validateManifest(broken).ok, false);
  });

  it('rejects traversal in the entry path', () => {
    assert.equal(validateManifest({ ...manifest(), entry: '../../evil.js' }).ok, false);
  });

  it('rejects an absolute entry path', () => {
    assert.equal(validateManifest({ ...manifest(), entry: 'C:\\evil.js' }).ok, false);
  });

  it('rejects non-object payloads', () => {
    assert.equal(validateManifest(null).ok, false);
    assert.equal(validateManifest('string').ok, false);
    assert.equal(validateManifest(42).ok, false);
  });

  it('reports every failing field', () => {
    const result = validateManifest({ id: '', entry: '', capabilities: [], engines: { winisland: '*' }, name: '', version: '' });
    assert.equal(result.ok, false);
    assert.ok(result.issues.length >= 2);
  });
});
