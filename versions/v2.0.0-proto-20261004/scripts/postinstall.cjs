/**
 * @file postinstall.cjs
 * @description 依赖装完后自动补齐 Electron 运行时，失败时给出可执行的下一步
 */

const { existsSync, mkdirSync, writeFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { join, resolve } = require('node:path');

const ROOT = resolve(__dirname, '..');
const marker = join(ROOT, 'node_modules', 'electron', 'dist', 'electron');

const MIRRORS = [
  'https://npmmirror.com/mirrors/electron/',
  'https://mirrors.huaweicloud.com/electron/',
  'https://mirrors.tuna.tsinghua.edu.cn/electron/',
];

function log(message) {
  console.log(`[winisland] ${message}`);
}

function hasBinary() {
  return existsSync(marker) || existsSync(`${marker}.exe`);
}

function tryInstall(mirror) {
  try {
    execFileSync(process.execPath, [join(ROOT, 'node_modules', 'electron', 'install.js')], {
      cwd: ROOT,
      stdio: 'ignore',
      env: { ...process.env, ELECTRON_MIRROR: mirror },
      timeout: 600000,
    });
    return hasBinary();
  } catch {
    return false;
  }
}

function main() {
  if (hasBinary()) {
    log('Electron 运行时已就绪');
    return;
  }

  log('正在下载 Electron 运行时（约 115 MB，首次需要几分钟）');
  for (const mirror of MIRRORS) {
    log(`尝试镜像 ${mirror}`);
    if (tryInstall(mirror)) {
      log('Electron 运行时下载完成');
      return;
    }
  }

  const hint = [
    '[winisland] Electron 运行时未能自动下载完成。',
    '',
    '请手动执行以下任意一条命令（任选一个能连通的镜像）：',
    ...MIRRORS.map((m) => `  ELECTRON_MIRROR=${m} npm rebuild electron`),
    '',
    '若网络限制了外部下载，可先手动下载 electron-v33.4.11-win32-x64.zip，',
    '解压后把内容放到 node_modules/electron/dist/ 目录下，再运行 npm start。',
  ].join('\n');

  console.warn(hint);
  mkdirSync(join(ROOT, 'node_modules'), { recursive: true });
  writeFileSync(join(ROOT, 'ELECTRON-下载失败-请看我.txt'), `${hint}\n`);
}

main();
