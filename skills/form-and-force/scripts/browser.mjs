#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Shared browser plumbing for the rendered tools (audit_page,
// motion_strip, interaction_check, contact_sheet, library, look, assets), and a
// command line that makes sure one exists.
//
// Why this matters: in 0.4.0 Playwright was looked for only in the current
// project. A new project has none, so every rendered tool exited, and the agent
// took the "without a browser" path and judged its page from the code
// (research/EXECUTION_STUDY.md). Now the driver is found in, in order: the
// project, FF_PLAYWRIGHT_DIR, and this skill's own cache
// (~/.cache/form-and-force/playwright, or $XDG_CACHE_HOME). The browser is
// Playwright's Chromium when it is downloaded, else the Chrome, Edge, Chromium
// or Brave already on the machine (in the usual places or on PATH), unless
// FF_CHROMIUM_PATH names one.
//
// Usage:
//   node browser.mjs doctor     what is found, and what to run if nothing is
//   node browser.mjs setup      install playwright-core into the cache (never
//                               globally, never into the project) and, only when
//                               no browser here starts, download Chromium; done
//                               means a browser was started
//
// setup needs npm and the network once; it changes nothing else. Both exit 2
// when no browser starts.

import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { optionError } from './input.mjs';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const slug = (u) => u.replace(/^[a-z]+:\/\//i, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 60);
export const stamp = () => new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

export const CACHE = path.join(process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache'), 'form-and-force', 'playwright');
const DRIVER = 'playwright-core@1.66.1';   // exact: the version the rendered tools are tested with

// Where Playwright may come from, most specific first.
export function playwrightBases() {
  const bases = [process.cwd()];
  if (process.env.FF_PLAYWRIGHT_DIR) bases.push(path.resolve(process.env.FF_PLAYWRIGHT_DIR));
  bases.push(CACHE);
  return bases;
}

export function findPlaywright() {
  for (const base of playwrightBases()) {
    const req = createRequire(path.join(base, 'noop.js'));
    for (const name of ['playwright', '@playwright/test', 'playwright-core']) {
      try { return { pw: req(name), from: base, name }; } catch { /* try next */ }
    }
  }
  return null;
}

// Where a Chromium browser is usually installed, then any on PATH: the ones that exist, in the order to try them.
// Everything it reads is an argument, so every platform's list can be tested on one. Arc and Vivaldi are Chromium
// too, but nobody has tried them headless with Playwright's flags, so they are not listed.
export function browserPaths({ platform = process.platform, env = process.env, home = os.homedir(), exists = fs.existsSync } = {}) {
  const win = platform === 'win32', p = win ? path.win32 : path.posix;
  const found = [];
  if (platform === 'darwin') {
    for (const name of ['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser', 'Google Chrome Beta', 'Google Chrome Canary']) {
      for (const dir of ['/Applications', p.join(home, 'Applications')]) found.push(p.join(dir, `${name}.app`, 'Contents', 'MacOS', name));
    }
  } else if (win) {
    for (const app of ['Google\\Chrome\\Application\\chrome.exe', 'Microsoft\\Edge\\Application\\msedge.exe', 'BraveSoftware\\Brave-Browser\\Application\\brave.exe', 'Chromium\\Application\\chrome.exe']) {
      for (const dir of [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA]) if (dir) found.push(p.join(dir, app));
    }
  } else {
    found.push('/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/opt/google/chrome/chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium',
      '/usr/bin/microsoft-edge', '/usr/bin/microsoft-edge-stable', '/usr/bin/brave-browser', '/usr/bin/brave', '/usr/bin/google-chrome-beta');
  }
  const names = win ? ['chrome.exe', 'msedge.exe', 'brave.exe', 'chromium.exe']
    : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'microsoft-edge-stable', 'brave-browser', 'brave', 'google-chrome-beta'];
  for (const dir of (env.PATH || '').split(p.delimiter)) if (p.isAbsolute(dir)) found.push(...names.map((n) => p.join(dir, n)));
  if (platform === 'linux') {   // last: a flatpak runs in a sandbox of its own, which may refuse Playwright's pipe
    for (const dir of ['/var/lib/flatpak/exports/bin', p.join(home, '.local/share/flatpak/exports/bin')]) {
      found.push(...['com.google.Chrome', 'org.chromium.Chromium', 'com.brave.Browser'].map((n) => p.join(dir, n)));
    }
  }
  return [...new Set(found)].filter((f) => exists(f));
}

// A browser already on this machine, for when Playwright's own was never downloaded.
export const systemBrowsers = () => browserPaths();

const HELP = (tool) => [
  `${tool}: Playwright not found (no browser driver in the project, FF_PLAYWRIGHT_DIR or the skill's cache).`,
  'Run this once (it installs playwright-core into ~/.cache/form-and-force: not globally, and not into the project):',
  `  node "${path.join(path.dirname(fileURLToPath(import.meta.url)), 'browser.mjs')}" setup`,
  'or install Playwright in the project (npm i -D playwright && npx playwright install chromium),',
  'or point FF_PLAYWRIGHT_DIR at a folder that has it.',
].join('\n');

export function loadPlaywright(tool) {
  const found = findPlaywright();
  if (found) return found.pw;
  console.error(HELP(tool));
  process.exit(2);
}

// WebGL in headless Chromium runs on SwiftShader, which draws the same on every machine and slowly; these flags keep it on
// instead of blocklisted. FF_GL=gpu draws on this computer's own graphics chip instead: a film of a heavy scene takes a
// fraction of the time.
const ANGLE = { darwin: 'metal', win32: 'd3d11', linux: 'gl-egl' };
export const glArgs = (gl = process.env.FF_GL, platform = process.platform) => (gl === 'gpu' && ANGLE[platform]
  ? [`--use-angle=${ANGLE[platform]}`, '--enable-gpu', '--ignore-gpu-blocklist']
  : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']);
export const GL_ARGS = glArgs();
// For the tools that photograph and play real scenes: this computer's own graphics chip, except on Linux, where a server
// often has none.
export const SCENE_GL = glArgs(process.platform === 'linux' ? undefined : 'gpu');

export async function launch(tool, executablePath = process.env.FF_CHROMIUM_PATH || null, { args = GL_ARGS } = {}) {
  const pw = loadPlaywright(tool);
  const tries = executablePath ? [executablePath] : [null, ...systemBrowsers()];
  let last = null;
  for (const exe of tries) {
    try {
      return await pw.chromium.launch({ headless: true, args, ...(exe ? { executablePath: exe } : {}) });
    } catch (e) { last = e; }
  }
  console.error(`${tool}: could not launch a browser. Run \`node browser.mjs setup\`, or set FF_CHROMIUM_PATH to Chrome or Chromium.\n` + String(last?.message || last).split('\n')[0]);
  process.exit(2);
}

// A browser when one can be had, else null and the reason: for tools whose browser work is optional.
export async function tryLaunch(executablePath = process.env.FF_CHROMIUM_PATH || null, { args = GL_ARGS } = {}) {
  const found = findPlaywright();
  if (!found) return { browser: null, why: 'no Playwright (node browser.mjs setup)' };
  let last = null;
  for (const exe of executablePath ? [executablePath] : [null, ...systemBrowsers()]) {
    try { return { browser: await found.pw.chromium.launch({ headless: true, args, ...(exe ? { executablePath: exe } : {}) }), why: null }; } catch (e) { last = e; }
  }
  return { browser: null, why: String(last?.message || last).split('\n')[0] };
}

// Serve a local folder over http on 127.0.0.1 (ES modules, fetch and WebGL textures refuse file://).
// target: a file or a folder (its index.html). Returns { url, root, close }. Nothing outside root is served.
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.mp4': 'video/mp4', '.webm': 'video/webm', '.txt': 'text/plain', '.ico': 'image/x-icon' };
export async function serve(target, { root = null } = {}) {
  const http = await import('node:http');
  const abs = path.resolve(target);
  const isDir = fs.existsSync(abs) && fs.statSync(abs).isDirectory();
  const base = path.resolve(root || (isDir ? abs : path.dirname(abs)));
  const entry = isDir ? 'index.html' : path.relative(base, abs).split(path.sep).join('/');
  const server = http.createServer((req, res) => {
    let rel;
    try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end(); }
    let file = path.join(base, rel);
    if (file !== base && !file.startsWith(base.endsWith(path.sep) ? base : base + path.sep)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (rel === '/favicon.ico' && !fs.existsSync(file)) { res.writeHead(204); return res.end(); }   // the browser's own request, not the page's
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const origin = `http://127.0.0.1:${server.address().port}`;
  return { url: `${origin}/${entry}`, origin, root: base, close: () => new Promise((r) => server.close(r)) };
}

// The folder to serve a page from: high enough that its own ../ references resolve, and no higher.
export function siteRoot(target) {
  if (!fs.statSync(target).isFile()) return null;
  const html = fs.readFileSync(target, 'utf8');
  const depth = Math.max(0, ...[...html.matchAll(/(?:src|href)=["']((?:\.\.\/)+)|import\(\s*['"]((?:\.\.\/)+)/g)].map((m) => (m[1] || m[2]).length / 3));
  let dir = path.dirname(path.resolve(target));
  for (let i = 0; i < depth; i++) dir = path.dirname(dir);
  return depth ? dir : null;
}

// What a rendered tool opens. A local file or folder is served over loopback http for as long as the tool runs,
// as a visitor would get it: module scripts load, WebGL may read its pictures, and files have a size to measure.
// `shown` names the target in reports (the port means nothing to a reader); a URL is opened as given.
export async function openTarget(target, origin = null) {
  const shown = toUrl(target, origin);
  let file = null;
  if (shown.startsWith('file:')) { try { file = fileURLToPath(shown); } catch { /* not a local path */ } }
  if (!file || !fs.existsSync(file)) return { url: shown, shown, root: null, close: async () => {} };
  const s = await serve(file, { root: siteRoot(file) });
  return { url: s.url, shown, root: s.root, close: s.close };
}

// A bare path is a local file; anything with a scheme is used as given.
export function toUrl(target, origin = null) {
  if (/^[a-z]+:\/\//i.test(target)) return target;
  if (origin && target.startsWith('/') && !fs.existsSync(target)) return new URL(target, origin).href;
  return pathToFileURL(path.resolve(target)).href;
}

export function parseViewports(list) {
  return list.split(',').map((s) => {
    const [width, height] = s.toLowerCase().split('x').map(Number);
    if (!(width > 0 && height > 0)) throw new Error(`bad viewport "${s}" (use WIDTHxHEIGHT)`);
    return { width, height };
  });
}

export const dataUri = (file) => `data:${/png$/i.test(file) ? 'image/png' : /webp$/i.test(file) ? 'image/webp' : 'image/jpeg'};base64,${fs.readFileSync(file).toString('base64')}`;

// Render an HTML string to one JPEG sized to its content (used for boards and sheets).
export async function renderHtml(browser, html, outFile, { quality = 72, maxSide = 6000 } = {}) {
  const page = await browser.newPage({ viewport: { width: 3200, height: 800 }, deviceScaleFactor: 1 });   // wide, so rows shrink-wrap instead of wrapping early
  await page.setContent(html, { waitUntil: 'load' });
  const box = await page.evaluate(() => {
    const r = document.body.getBoundingClientRect();
    return { w: Math.ceil(r.width), h: Math.ceil(r.height) };
  });
  await page.setViewportSize({ width: Math.max(320, Math.min(box.w, maxSide)), height: Math.max(200, Math.min(box.h, maxSide)) });
  await page.screenshot({ path: outFile, type: 'jpeg', quality, fullPage: true });
  await page.close();
  return outFile;
}

export const SHEET_CSS = `
  body{margin:0;background:#1b1b1b;color:#ddd;font:12px/1.35 ui-monospace,Menlo,Consolas,monospace;padding:12px;display:inline-block}
  h1{font-size:13px;margin:0 0 10px;font-weight:600}
  h2{font-size:12px;margin:14px 0 6px;font-weight:600;color:#aaa}
  .row{display:flex;gap:10px;align-items:flex-start;margin-bottom:10px}
  .lab{writing-mode:vertical-rl;transform:rotate(180deg);color:#999;padding:4px}
  figure{margin:0} img{display:block;outline:1px solid #333}
  figcaption{color:#8a8a8a;margin-top:3px;max-width:100%}
  .squint img{filter:blur(5px) grayscale(1) contrast(1.15)}`;

// ---- command line --------------------------------------------------------
async function doctor() {
  const found = findPlaywright();
  const sys = systemBrowsers();
  console.log(`driver   ${found ? `${found.name} from ${found.from}` : 'none (run: node browser.mjs setup)'}`);
  console.log(`browsers ${sys.length ? sys.join('\n         ') : 'none on this machine'}${process.env.FF_CHROMIUM_PATH ? `\nFF_CHROMIUM_PATH ${process.env.FF_CHROMIUM_PATH}` : ''}`);
  if (!found) process.exit(2);
  try {
    const b = await launch('browser');
    console.log(`launch   ok, ${b.version()}`);
    await b.close();
  } catch { process.exit(2); }
}

async function setup() {
  let found = findPlaywright();
  if (!found) {
    fs.mkdirSync(CACHE, { recursive: true });
    if (!fs.existsSync(path.join(CACHE, 'package.json'))) fs.writeFileSync(path.join(CACHE, 'package.json'), JSON.stringify({ name: 'ff-browser-cache', private: true }, null, 1));
    console.log(`installing ${DRIVER} into ${CACHE}`);
    const r = spawnSync('npm', ['install', '--no-audit', '--no-fund', '--silent', '--save-exact', DRIVER], { cwd: CACHE, stdio: 'inherit', shell: process.platform === 'win32' });
    if (r.status !== 0) { console.error('setup: npm install failed; install Playwright in the project instead (npm i -D playwright)'); process.exit(2); }
    found = findPlaywright();
    if (!found) { console.error(`setup: npm reported success, but Playwright cannot be loaded from ${CACHE}. Delete that folder and run setup again.`); process.exit(2); }
  } else console.log(`driver already present: ${found.name} from ${found.from}`);
  // A path on a list proves nothing: setup is done when a browser has started.
  let { browser, why } = await tryLaunch();
  if (!browser && !process.env.FF_CHROMIUM_PATH) {
    console.log('no browser here starts: downloading Chromium for Playwright');
    const cli = path.join(path.dirname(createRequire(path.join(found.from, 'noop.js')).resolve(`${found.name}/package.json`)), 'cli.js');
    const r = spawnSync(process.execPath, [cli, 'install', 'chromium'], { stdio: 'inherit' });
    if (r.status === 0) ({ browser, why } = await tryLaunch());
    else why = 'the Chromium download failed';
  }
  if (!browser) {
    console.error(`setup: the driver is there, but no browser starts: ${why}\n`
      + (process.env.FF_CHROMIUM_PATH ? `FF_CHROMIUM_PATH is ${process.env.FF_CHROMIUM_PATH}: point it at Chrome or Chromium, or unset it.` : 'Install Chrome or Chromium, or set FF_CHROMIUM_PATH to one, then run setup again.'));
    process.exit(2);
  }
  console.log(`setup done: a browser started (${browser.version()}). Check again with: node browser.mjs doctor`);
  await browser.close();
}

// Compared as real paths: a script reached through a symlink (a linked plugin folder, macOS /var) is still the one run.
const isMain = !!process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) {
  const cmd = process.argv[2], wrong = optionError(process.argv.slice(2));
  if (wrong) { console.error('browser: ' + wrong); process.exit(2); }
  if (cmd === 'setup') await setup();
  else if (cmd === 'doctor') await doctor();
  else {
    const head = fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(2);
    console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(cmd && cmd !== '--help' && cmd !== '-h' ? 2 : 0);
  }
}
