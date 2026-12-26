#!/usr/bin/env node
/**
 * Sea Lab capture tool: deterministic screenshots and PNG frame sequences
 * from the taiwan-bathy-topo video mode (?video=1 + window.__seaLab).
 *
 * Usage:
 *   node scripts/capture.mjs --state state.json --out shot.png
 *   node scripts/capture.mjs --timeline timeline.json --fps 30 --outdir frames/
 * Options:
 *   --width 1920 --height 1080   output size (default 1920x1080)
 *   --url http://127.0.0.1:8000/ use an already-running server instead of
 *                                the built-in static server
 *   --safeBottom 90              subtitle safe area in px
 *   --scale 2                    supersample: render at 2x device pixels
 *                                (downscale frames afterwards, e.g.
 *                                ffmpeg -vf scale=1920:1080) for extra
 *                                anti-aliasing on final video renders
 *
 * State JSON: { "dataset": "region", "camera": {...}, "state": {...},
 *               "profile": {...}, "overlay": {...} }  (all fields optional;
 *               state.dataset also accepted and awaited)
 * Timeline JSON: { "dataset": "region", "duration": 6,
 *               "keyframes": [ { "t": 0, "camera": {...},
 *               "state": {...} }, ... ] }  Dataset is selected before the
 *               timeline starts (no mid-timeline switching). Frames include both endpoints:
 *               count = round(duration * fps) + 1.
 *
 * Dependencies: Node >= 18 and playwright-core, plus a Chromium build.
 *   npm install --no-save playwright-core   (in any folder on NODE_PATH)
 * Chromium is found via $CHROME_PATH, ~/.cache/ms-playwright, or common
 * system paths. No browser download is performed by this script.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, '..');

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) { args[key] = next; i++; }
      else args[key] = true;
    }
  }
  return args;
}

function loadPlaywrightCore() {
  const candidates = [];
  if (process.env.PLAYWRIGHT_CORE_PATH) candidates.push(process.env.PLAYWRIGHT_CORE_PATH);
  candidates.push('playwright-core');
  for (const dir of (process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean)) {
    candidates.push(path.join(dir, 'playwright-core'));
  }
  for (const c of candidates) {
    try { return require(c); } catch (e) { /* try next */ }
  }
  throw new Error(
    '找不到 playwright-core。請先安裝：npm install --no-save playwright-core，' +
    '並以 NODE_PATH 指向其 node_modules，或設定 PLAYWRIGHT_CORE_PATH。');
}

function findChromium() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const cache = path.join(os.homedir(), '.cache', 'ms-playwright');
  if (fs.existsSync(cache)) {
    for (const entry of fs.readdirSync(cache).sort().reverse()) {
      const guesses = [
        path.join(cache, entry, 'chrome-linux64', 'chrome'),
        path.join(cache, entry, 'chrome-headless-shell-linux64', 'headless_shell'),
        path.join(cache, entry, 'chrome-linux', 'chrome')
      ];
      for (const g of guesses) if (fs.existsSync(g)) return g;
    }
  }
  for (const p of ['/usr/bin/chromium', '/usr/bin/chromium-browser',
                   '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable']) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('找不到 Chromium。請設定 CHROME_PATH 指向 Chrome/Chromium 執行檔。');
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.md': 'text/markdown; charset=utf-8'
};

function serveStatic(root) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const file = path.join(root, rel);
      if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404); res.end('not found'); return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, url: `http://127.0.0.1:${server.address().port}/` });
    });
  });
}

async function main() {
  const args = parseArgs(process.argv);
  const width = parseInt(args.width || '1920', 10);
  const height = parseInt(args.height || '1080', 10);
  const safeBottom = parseInt(args.safeBottom || '90', 10);
  if (!args.state && !args.timeline) {
    console.error('需要 --state <json> --out <png> 或 --timeline <json> --fps <n> --outdir <dir>');
    process.exit(2);
  }

  const { chromium } = loadPlaywrightCore();
  const executablePath = findChromium();

  let server = null;
  let baseUrl = args.url;
  if (!baseUrl) {
    const served = await serveStatic(projectRoot);
    server = served.server;
    baseUrl = served.url;
  }
  const scale = Math.max(1, parseFloat(args.scale || '1'));
  const pageUrl = `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}video=1&w=${width}&h=${height}&safeBottom=${safeBottom}&ss=${scale}`;

  const browser = await chromium.launch({
    executablePath,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader',
           '--disable-dev-shm-usage', '--no-sandbox']
  });
  const consoleErrors = [];
  try {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: scale
    });
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const loc = (msg.location() && msg.location().url) || '';
      if (/fonts\.(googleapis|gstatic)\.com/.test(loc)) return; // blocked on purpose
      consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(String(err)));
    // Deterministic typography: block webfont downloads so frames do not
    // depend on network availability (falls back to system sans-serif).
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());

    const loadStart = Date.now();
    await page.goto(pageUrl, { waitUntil: 'load', timeout: 60000 });
    await page.evaluate(async () => { await window.__seaLab.ready; });
    const loadMs = Date.now() - loadStart;

    let summary;
    if (args.state) {
      const spec = JSON.parse(fs.readFileSync(args.state, 'utf8'));
      const applyStart = Date.now();
      const state = await page.evaluate(async (s) => {
        if (s.dataset) await window.__seaLab.setDataset(s.dataset);
        if (s.state) await window.__seaLab.setState(s.state);
        return window.__seaLab.batch(() => {
          if (s.camera) window.__seaLab.setCamera(s.camera);
          if (s.profile) window.__seaLab.setProfile(s.profile);
          if (s.overlay) window.__seaLab.setOverlay(s.overlay);
          return window.__seaLab.getState();
        });
      }, spec);
      const applyMs = Date.now() - applyStart;
      const out = path.resolve(args.out || 'shot.png');
      fs.mkdirSync(path.dirname(out), { recursive: true });
      await page.screenshot({ path: out, timeout: 120000 });
      summary = { mode: 'state', out, width, height, loadMs, applyMs, state };
    } else {
      const timeline = JSON.parse(fs.readFileSync(args.timeline, 'utf8'));
      const fps = parseFloat(args.fps || '30');
      const outdir = path.resolve(args.outdir || 'frames');
      fs.mkdirSync(outdir, { recursive: true });
      if (timeline.dataset) {
        await page.evaluate(async (name) => {
          await window.__seaLab.setDataset(name);
        }, timeline.dataset);
      }
      const info = await page.evaluate((tl) => window.__seaLab.setTimeline(tl), timeline);
      const duration = info.duration;
      const frameCount = Math.round(duration * fps) + 1;
      for (let i = 0; i < frameCount; i++) {
        const t = Math.min(duration, i / fps);
        await page.evaluate((tt) => { window.__seaLab.seek(tt); }, t);
        const name = `frame_${String(i).padStart(4, '0')}.png`;
        await page.screenshot({ path: path.join(outdir, name), timeout: 120000 });
      }
      summary = { mode: 'timeline', outdir, fps, duration, frameCount, width, height, loadMs };
    }

    summary.consoleErrors = consoleErrors;
    console.log(JSON.stringify(summary, null, 2));
    if (consoleErrors.length) process.exitCode = 1;
  } finally {
    await browser.close();
    if (server) server.close();
  }
}

main().catch((err) => {
  console.error(err && err.stack ? err.stack : err);
  process.exit(1);
});
