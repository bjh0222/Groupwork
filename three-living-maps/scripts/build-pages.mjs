// 生成 Cloudflare Pages 可部署目录：前端静态资源 + 打包后的 Pages Worker。
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const ROOT = path.resolve(import.meta.dirname, '..');
const WEB_DIST = path.join(ROOT, 'web', 'dist');
const PAGES_DIST = path.join(ROOT, 'pages-dist');

if (!fs.existsSync(path.join(WEB_DIST, 'index.html'))) {
  throw new Error('web/dist/index.html 不存在，请先运行 Vite 构建。');
}

fs.rmSync(PAGES_DIST, { recursive: true, force: true });
fs.cpSync(WEB_DIST, PAGES_DIST, { recursive: true });

await build({
  entryPoints: [path.join(ROOT, 'worker', 'src', 'worker.mjs')],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  outfile: path.join(PAGES_DIST, '_worker.js'),
  logLevel: 'info'
});

console.log('[build:pages] pages-dist 已生成');