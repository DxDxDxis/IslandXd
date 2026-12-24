/**
 * @file run-tests.cjs
 * @description 测试启动器：显式展开测试文件列表再交给 node --test
 * @description 避免部分 Node 版本把目录当模块 require 而报 MODULE_NOT_FOUND
 */

const { spawnSync } = require('node:child_process');
const { existsSync, readdirSync, statSync } = require('node:fs');
const { join, relative, resolve } = require('node:path');

const ROOT = resolve(__dirname, '..');
const DIRS = ['out/test'];

function collect(dir, found) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      collect(full, found);
      continue;
    }
    if (entry.endsWith('.test.js')) found.push(full);
  }
}

const files = [];
for (const dir of DIRS) collect(join(ROOT, dir), files);
files.sort();

if (files.length === 0) {
  console.error('[run-tests] no compiled tests found, run the build step first');
  process.exit(1);
}

const relativeFiles = files.map((file) => relative(ROOT, file).split('\\').join('/'));
console.log(`[run-tests] ${relativeFiles.length} test files`);

const child = spawnSync(process.execPath, ['--test', ...relativeFiles], {
  cwd: ROOT,
  stdio: 'inherit',
});

process.exit(child.status === null ? 1 : child.status);
