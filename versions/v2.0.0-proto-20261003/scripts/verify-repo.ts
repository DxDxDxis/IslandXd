/**
 * @file verify-repo.ts
 * @description 仓库自校验：目录结构、源码行数、许可署名、构建产物外泄与死链
 * @description 作为 CI 与本地发布前的守门脚本，失败即非零退出
 */

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

function findRoot(start: string): string {
  let current = start;
  for (let depth = 0; depth < 6; depth += 1) {
    const candidate = join(current, 'package.json');
    if (existsSync(candidate)) {
      try {
        const parsed = JSON.parse(readFileSync(candidate, 'utf8')) as { name?: string };
        if (parsed.name === 'winisland') return current;
      } catch {
        break;
      }
    }
    const parent = resolve(current, '..');
    if (parent === current) break;
    current = parent;
  }
  throw new Error('unable to locate project root');
}

const ROOT = findRoot(__dirname);

interface Check {
  name: string;
  ok: boolean;
  detail?: string;
}

const checks: Check[] = [];

function record(name: string, ok: boolean, detail?: string): void {
  checks.push({ name, ok, detail });
}

function walk(dir: string): string[] {
  const out: string[] = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const requiredFiles = [
  'LICENSE',
  'README.md',
  'ATTRIBUTION.md',
  'CHANGELOG.md',
  'CONTRIBUTING.md',
  'docs/ARCHITECTURE.md',
  'docs/VERIFICATION.md',
  'THIRD_PARTY_NOTICES.md',
  '.gitignore',
  'package.json',
  'tsconfig.json',
  'electron.vite.config.ts',
  'electron-builder.json',
  'src/main/index.ts',
  'src/preload/index.ts',
  'src/shared/ipc-contract.ts',
  'src/shared/settings.ts',
  'src/renderer/island.tsx',
  'src/renderer/settings.tsx',
  'src/renderer/assets/icons-source/hm-symbol.svg',
  'src/renderer/panels/NowPanel.tsx',
  'src/renderer/panels/MusicPanel.tsx',
  'src/renderer/panels/LyricsPanel.tsx',
  'src/renderer/panels/WeatherPanel.tsx',
  'src/renderer/panels/TimerPanel.tsx',
  'src/renderer/panels/SystemPanel.tsx',
  'src/renderer/panels/ClipboardPanel.tsx',
  'src/main/weather/weatherService.ts',
  'src/main/timer/timerService.ts',
  'src/main/clipboard/clipboardService.ts',
  'src/main/systemcontrol/systemControlService.ts',
  'src/main/music/lyricsService.ts',
  'sdk/README.md',
  '.github/workflows/ci.yml',
];

for (const file of requiredFiles) {
  record(`required file ${file}`, existsSync(join(ROOT, file)));
}

const sourceFiles = walk(join(ROOT, 'src')).filter((file) => /\.(ts|tsx)$/.test(file));
record('source files present', sourceFiles.length > 20, `${sourceFiles.length} files`);

const testFiles = sourceFiles.filter((file) => file.includes('__tests__'));
record('tests present', testFiles.length >= 3, `${testFiles.length} test files`);

const license = readFileSync(join(ROOT, 'LICENSE'), 'utf8');
record('license keeps upstream attribution', license.includes('lb-li'));

const attribution = readFileSync(join(ROOT, 'ATTRIBUTION.md'), 'utf8');
record('attribution declares harmonyos symbol source', attribution.includes('developer.huawei.com'));

const sprite = readFileSync(join(ROOT, 'src/renderer/assets/icons-source/hm-symbol.svg'), 'utf8');
const symbolCount = (sprite.match(/<symbol /g) ?? []).length;
record('icon sprite has symbols', symbolCount > 40, `${symbolCount} symbols`);
record('license is bsd-3-clause', license.includes('BSD 3-Clause License'));

const forbiddenPatterns: Array<{ label: string; pattern: RegExp }> = [
  { label: 'nodeIntegration enabled', pattern: /nodeIntegration:\s*true/ },
  { label: 'contextIsolation disabled', pattern: /contextIsolation:\s*false/ },
  { label: 'sandbox disabled', pattern: /sandbox:\s*false/ },
  { label: 'remote module', pattern: /enableRemoteModule/ },
  { label: 'hardcoded credential', pattern: /(password|passwd|secret)\s*[:=]\s*["'][^"']{4,}["']/i },
];

const preload = readFileSync(join(ROOT, 'src/preload/index.ts'), 'utf8');
record('preload does not re-export ipcRenderer', !preload.includes('ipcRenderer,'), undefined);

for (const { label, pattern } of forbiddenPatterns) {
  const offenders = sourceFiles.filter((file) => pattern.test(readFileSync(file, 'utf8')));
  record(`no ${label}`, offenders.length === 0, offenders.map((f) => relative(ROOT, f)).join(', '));
}

const binaryExtensions = /\.(exe|dll|node|pdb|zip|7z|asar|pak)$/i;
const binaries = walk(join(ROOT, 'src')).filter((file) => binaryExtensions.test(file));
record('no binaries under src', binaries.length === 0, binaries.join(', '));

const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
const links = [...readme.matchAll(/\]\(([^)#][^)]*)\)/g)].map((match) => match[1]).filter((l) => !/^https?:/.test(l));
const broken = links.filter((link) => !existsSync(join(ROOT, link.split('#')[0])));
record('readme links resolve', broken.length === 0, broken.join(', '));

const longLines: string[] = [];
for (const file of sourceFiles) {
  const lines = readFileSync(file, 'utf8').split('\n');
  const worst = lines.reduce((max, line) => Math.max(max, line.length), 0);
  if (worst > 160) longLines.push(`${relative(ROOT, file)}:${worst}`);
}
record('no extreme line lengths', longLines.length === 0, longLines.join(', '));

for (const file of sourceFiles) {
  const stat = statSync(file);
  if (stat.size > 200_000) record(`file size sane ${relative(ROOT, file)}`, false);
}

const failed = checks.filter((check) => !check.ok);
for (const check of checks) {
  const mark = check.ok ? 'PASS' : 'FAIL';
  console.log(`${mark}  ${check.name}${check.detail ? ` (${check.detail})` : ''}`);
}
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`);
process.exit(failed.length === 0 ? 0 : 1);
