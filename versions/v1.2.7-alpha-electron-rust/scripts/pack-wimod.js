const fs = require('node:fs');
const path = require('node:path');
const AdmZip = require('adm-zip');
const source = process.argv[2];
const output = process.argv[3] || (source ? `${source}.wimod` : 'ExampleMod.wimod');
if (!source || !fs.existsSync(source)) { console.error('用法: node scripts/pack-wimod.js <模组目录> [输出.wimod]'); process.exit(2); }
const zip = new AdmZip();
function add(dir, prefix='') { for (const name of fs.readdirSync(dir)) { const full = path.join(dir,name); const rel = prefix ? `${prefix}/${name}` : name; if (fs.statSync(full).isDirectory()) add(full, rel); else zip.addLocalFile(full, path.posix.dirname(rel) === '.' ? '' : path.posix.dirname(rel), path.posix.basename(rel)); } }
add(path.resolve(source));
if (!output.toLowerCase().endsWith('.wimod')) throw new Error('输出文件必须使用 .wimod 扩展名');
zip.writeZip(path.resolve(output));
console.log(`已打包 ${path.resolve(output)}`);
