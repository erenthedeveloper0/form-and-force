#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The kit: hard parts that already work, for when one of them is better than what would be written by hand.
//
// Two kinds. A *part* (a moment or a surface: motion, WebGL, a held scene, a lit 3D stage) is a file that has been played
// at two widths, with reduced motion and after destroy; `add` copies it into the project, which owns it from then on.
// A *page to read* (a section or a first screen) shows one unusual way to put something, with its markup and styles in
// one file: open it, look at it, take what serves. Nothing here has a look: words, pictures, type and colour are yours.
//
// Usage:
//   node kit.mjs find "<what is needed>" [--n 6] [--kind moment|surface|section|composition] [--json]
//   node kit.mjs show <id>                         what it does, markup, options, needs, still and narrow behaviour
//   node kit.mjs look <part…> [--fresh]            the part moving, as a row of pictures from the kit's own page: look before you take
//   node kit.mjs add <part…> [--to <dir>]          copy the loader and these parts (default: public/ff-kit, else ff-kit)
//   node kit.mjs check <url|file|dir> [--widths 1440,390] [--json] [--out <dir>]
//                                                  play the page: every part mounts, nothing fails or stays hidden (also
//                                                  under reduced motion), surfaces draw, destroy leaves nothing behind
//   node kit.mjs list [--kind …] [--json]
//
// check exits 1 when something failed, 2 when it could not run.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { optionError } from './input.mjs';
import { find } from './library.mjs';
import { outDir } from './output.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT = path.join(HERE, '..', 'assets', 'kit');
export const CATALOG = JSON.parse(fs.readFileSync(path.join(HERE, 'catalog.json'), 'utf8'));
export const PARTS = CATALOG.entries.filter((e) => e.kind === 'moment' || e.kind === 'surface');

const argv = process.argv.slice(2);
const cmd = argv[0] && !argv[0].startsWith('-') ? argv[0] : 'help';
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const flag = (n) => argv.includes('--' + n);
const die = (m, c = 2) => { console.error('kit: ' + m); process.exit(c); };
const positional = () => argv.slice(1).filter((a, i, all) => !a.startsWith('--') && !(i > 0 && all[i - 1].startsWith('--') && !['--json', '--fresh'].includes(all[i - 1])));

export const part = (id) => PARTS.find((p) => p.id === id);
const FOLDER = { moment: 'moments', surface: 'surfaces' };
const noPart = (id) => { const e = CATALOG.entries.find((x) => x.id === id); return e ? `${id} is a ${e.kind}: a page to read and take from, not a part to install. node kit.mjs show ${id}` : `nothing here is called "${id}". node kit.mjs find "<what is needed>"`; };
// Files several parts share: copied beside them, and inlined once in the bundle.
const SHARED = [{ file: 'surfaces/gl.js', name: '__gl' }, { file: 'surfaces/ground.js', name: '__ground' }, { file: 'moments/stage.js', name: '__stage' }, { file: 'moments/shapes.js', name: '__shapes' }];   // one that uses another comes after it
const relOf = (p) => path.join(p.kind === 'surface' ? 'surfaces' : 'moments', `${p.id}.js`);
const importOf = (file) => new RegExp(`^import \\{([^}]+)\\} from '\\./${path.basename(file).replace('.', '\\.')}';$`, 'm');
const usedIn = (rel) => { const src = fs.readFileSync(path.join(KIT, rel), 'utf8'); return SHARED.filter((s) => path.dirname(s.file) === path.dirname(rel) && importOf(s.file).test(src)); };
const sharedBy = (p) => { const own = usedIn(relOf(p)); return SHARED.filter((s) => own.includes(s) || own.some((o) => usedIn(o.file).includes(s))); };
// Parts that came from another kit carry its notice with them into the project.
const licencesOf = (ps) => [...new Set(ps.filter((p) => p.origin).map((p) => `licenses/${p.origin.kit}.txt`))];
const fileOf = (p) => path.join(KIT, p.kind === 'surface' ? 'surfaces' : 'moments', `${p.id}.js`);

const line = (e) => `${e.id.padEnd(24)} ${e.kind.padEnd(12)}${e.job}`;
function list() {
  const all = CATALOG.entries.filter((e) => !opt('kind') || e.kind === opt('kind'));
  if (flag('json')) return console.log(JSON.stringify(all, null, 1));
  for (const e of all) console.log(line(e));
  console.log(`\n${all.length} entries. node kit.mjs show <id>`);
}

function search() {
  const need = positional().join(' '); if (!need) die('say what is needed: node kit.mjs find "one product, turned while it is explained"');
  const from = CATALOG.entries.map((e) => ({ id: e.id, name: e.name, role: e.kind, tags: e.tags, also: e.also || '', idea: e.job, use: e.principle, see: e.needs, e }));
  const n = Number(opt('n', 6)), all = find(need, { role: opt('kind'), n: n + 14, from, fields: [['id', 4], ['name', 4], ['idea', 4], ['use', 2], ['see', 2], ['also', 3.5], ['tags', 1.5]], spread: 0.1 }).map((x) => x.s.e), got = all.slice(0, n), more = all.slice(n);
  if (flag('json')) return console.log(JSON.stringify(got, null, 1));
  if (!got.length) return console.log('Nothing in the kit answers to that. Write it yourself: references/motion-craft.md, references/creative-coding.md.');
  for (const e of got) console.log(`${e.id}  (${e.kind}${e.cost ? `, cost ${e.cost}` : ''})\n  ${e.job}\n  why it works: ${e.principle}\n  needs: ${e.needs}${e.not ? `\n  not: ${e.not}` : ''}\n`);
  // The search knows words, the reader knows what is meant: the next ones by name alone.
  if (more.length) console.log(`Further off, by name: ${more.map((e) => `${e.id} (${e.name})`).join('; ')}\n`);
  console.log('See one move before choosing: node kit.mjs look <id>. Then show <id> for the markup. Take it, change it, put two together, take only its idea, or make your own: whichever serves this page best.');
}

// What a part does cannot be read from a sentence. Its page in the kit is played once and filmed: as it arrives, as the page
// is scrolled past it, and under a hand, whichever of these it answers to. Kept beside the library's own pictures.
const PAGES = () => [...fs.readdirSync(KIT).filter((f) => /^gallery.*\.html$/.test(f)).sort((a, b) => b.length - a.length).map((f) => path.join(KIT, f)), ...CATALOG.entries.filter((e) => !FOLDER[e.kind]).map((e) => path.join(HERE, '..', e.source))];
async function look() {
  const ids = [...new Set(positional().flatMap((x) => x.split(/[\s,]+/)).filter(Boolean))]; if (!ids.length) die('which part? node kit.mjs look <id>');
  ids.forEach((id) => part(id) || die(noPart(id)));
  const { HOME } = await import('./library.mjs'), home = path.join(HOME, '..', 'kit'), outOf = (id) => path.join(home, `${id}.jpg`);
  const todo = ids.filter((id) => flag('fresh') || !fs.existsSync(outOf(id)) || fs.statSync(outOf(id)).mtimeMs < fs.statSync(fileOf(part(id))).mtimeMs);   // a part that has changed is played again
  if (todo.length) {
    const { launch, SCENE_GL, serve, sleep } = await import('./browser.mjs'), { filmHand, filmScroll, filmTime, sheet } = await import('./film.mjs');
    fs.mkdirSync(home, { recursive: true }); const server = await serve(KIT), base = new URL('.', server.url).href, browser = await launch('kit', undefined, { args: SCENE_GL });
    const one = async (id) => {
      const p = part(id), file = PAGES().find((f) => fs.readFileSync(f, 'utf8').includes(`data-ff="${id}"`)), dir = path.join(home, `.${id}`), tags = new Set(p.tags), ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
      fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
      try {
        const url = new URL(path.relative(KIT, file).split(path.sep).join('/'), base).href, strips = [];
        if (tags.has('loader') && p.kind === 'moment') { await page.goto(url, { waitUntil: 'commit' }); strips.push({ label: 'as the page loads', frames: await filmTime(page, { dir, name: 'load', frames: 18, gap: 200 }) }); }
        else {
          await page.goto(url, { waitUntil: 'load' }); await page.waitForFunction(() => document.documentElement.classList.contains('ff-ready') && !document.documentElement.classList.contains('ff-opening'), null, { timeout: 15000 }).catch(() => null);
          const place = () => page.evaluate((x) => { const all = [...document.querySelectorAll(`[data-ff="${x}"]`)].filter((n) => !n.closest('[data-ff="opening"]') && n.getClientRects().length), n = all.sort((a, b) => b.getBoundingClientRect().height * b.offsetWidth - a.getBoundingClientRect().height * a.offsetWidth)[0]; if (!n) return null; const r = n.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height, left: r.left, w: r.width }; }, id);
          const at = await place(); if (!at) throw new Error('it is not on its page');
          const go = async () => { const b = await place(); await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.max(0, b.h > 760 ? b.top : b.top - (800 - b.h) / 2)); };
          await go(); if (p.kind === 'surface') await page.waitForFunction(() => !document.querySelector('[data-ff-waiting]'), null, { timeout: 2500 }).catch(() => null);
          strips.push({ label: 'arriving', frames: await filmTime(page, { dir, name: 'time', frames: 6, gap: 380 }) });
          if (tags.has('scroll') || (p.gsap || []).includes('ScrollTrigger')) { const pinned = await page.evaluate((x) => { const n = document.querySelector(`[data-ff="${x}"]`), s = n && n.closest('.pin-spacer'); return s ? s.getBoundingClientRect().height : 0; }, id); strips.push({ label: 'scrolled past', frames: await filmScroll(page, { dir, name: 'scroll', frames: 12, from: Math.max(0, at.top - (pinned ? 0 : 640)), to: at.top + (pinned ? pinned - 800 : Math.max(200, at.h - 160)) }) }); }
          if (['hover', 'pointer', 'drag'].some((t) => tags.has(t))) { await go(); await sleep(700); const r = await place(), y0 = await page.evaluate(() => scrollY), top = Math.max(0, r.top - y0), box = { x: r.left, y: top, width: r.w, height: Math.min(r.top - y0 + r.h, 800) - top }; strips.push({ label: tags.has('drag') ? 'pulled by a hand' : 'under a hand', frames: await filmHand(page, box, { dir, name: 'hand', frames: 6, drag: tags.has('drag') }) }); }
          const turns = await page.evaluate((x) => { const n = document.querySelector(`[data-ff="${x}"]`), f = n && n.ffPart && n.ffPart.turn; if (f) f(() => new Promise((r) => setTimeout(r, 60))); return !!f; }, id);
          if (turns) strips.push({ label: 'between two pages', frames: await filmTime(page, { dir, name: 'turn', frames: 12, gap: 110 }) });
          else if (tags.has('click')) { await go(); await sleep(400); const key = await page.evaluate((x) => { const n = [...document.querySelectorAll(`[data-ff="${x}"]`)].find((k) => k.getClientRects().length), all = n ? [...n.querySelectorAll('button, a[href], summary, [role="button"]')].filter((k) => { const r = k.getBoundingClientRect(); return r.width > 4 && r.bottom > 0 && r.top < innerHeight && !k.classList.contains('ff-pause'); }) : [], b = all[Math.min(1, all.length - 1)]; if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, id); if (key) { await page.mouse.click(key.x, key.y); strips.push({ label: 'pressed', frames: await filmTime(page, { dir, name: 'press', frames: 6, gap: 240 }) }); } }
        }
        await sheet(browser, strips, outOf(id), { cols: 6, width: 320, title: `${id}: ${p.name}` });
      } catch (e) { console.error(`kit: ${id} could not be filmed: ${String(e.message).split('\n')[0]}`); process.exitCode = 1; } finally { await ctx.close(); fs.rmSync(dir, { recursive: true, force: true }); }
    };
    try { while (todo.length) await Promise.all(todo.splice(0, 3).map(one)); } finally { await browser.close(); await server.close(); }
  }
  for (const id of ids) if (fs.existsSync(outOf(id))) console.log(`OPEN WITH READ: ${outOf(id)}\n  ${id}: ${part(id).principle}`);
  console.log("The words, pictures, type and colours are the kit's example. Judge the movement: would it do this page's work better than what you would make?");
}

function show() {
  const id = positional()[0], e = CATALOG.entries.find((x) => x.id === id);
  if (!e) die(noPart(id));
  if (flag('json')) return console.log(JSON.stringify(e, null, 1));
  const said = () => { console.log(`Needs:    ${e.needs}`); if (e.not) console.log(`Not:      ${e.not}`); console.log(`Reduced:  ${e.reduced}\nNarrow:   ${e.narrow}`); };
  if (!FOLDER[e.kind]) {
    const file = path.resolve(HERE, '..', e.source);
    console.log(`${e.id} (${e.kind}): ${e.name}\n\n${e.job}\n${e.principle}\n`); said();
    console.log(`\nRead it:  ${file}\nSee it:   node look.mjs "${file}" --out .ff/kit-${e.id}`);
    if (e.uses?.length) console.log(`Parts:    node kit.mjs add ${e.uses.join(' ')}`);
    return console.log('Take how it is put together. Its words, colours, faces and drawings belong to an example.');
  }
  const p = e, src = fs.readFileSync(fileOf(p), 'utf8');
  const lines = src.split('\n'), first = lines.findIndex((l) => l.startsWith('//') && !l.includes('SPDX'));
  const head = lines.slice(first, lines.findIndex((l, i) => i > first && !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n');
  console.log(`${head}\n`); said();
  if (p.dpr) console.log(`Pixels:   ${p.dpr}`);
  if (p.avoidWith?.length) console.log(`Not with: ${p.avoidWith.join(', ')}`);
  if (p.origin) console.log(`From:     ${p.origin.path} in ${p.origin.kit} (${p.origin.licence}), ${p.origin.how}; keep licenses/${p.origin.kit}.txt beside it`);
  console.log(`Loads:    ${p.id === 'studio' ? 'Three.js' : p.gsap?.length ? `GSAP with ${p.gsap.join(', ')}` : p.kind === 'surface' ? 'nothing (WebGL or canvas)' : 'GSAP'}`);
  console.log(`See it:   node kit.mjs look ${p.id}\n\nnode kit.mjs add ${p.id}, then in plain HTML\n  <link rel="stylesheet" href="ff-kit/ff-kit.css">  <script src="ff-kit/ff-kit.bundle.js" defer></script>\n  ${p.markup}`);
  const name = p.id.replace(/-(\w)/g, (_, c) => c.toUpperCase()), libs = p.id === 'studio' ? ['THREE', 'GLTFLoader'] : p.kind === 'surface' && !p.gsap?.length ? [] : ['gsap', ...(p.gsap || [])];
  console.log(`In React, Vue or Svelte, in a client component:\n  import { configure, scope } from './ff-kit/ff-kit.js';\n  import * as ${name} from './ff-kit/${FOLDER[p.kind]}/${p.id}.js';\n  configure({ ${libs.length ? `${libs.join(', ')}, ` : ''}parts: { '${p.id}': ${name} } });${libs.length ? '   // from your own packages' : ''}\n  useLayoutEffect(() => scope(ref.current), []);          // scope() returns the clean-up`);
}

// One classic script with the loader and the named parts inline, for pages
// opened from disk (Chrome refuses module scripts on file://) and for sites
// with no build step. The kit's files are written in one plain form (named
// exports, one default mount, imports only from the SHARED files), which is what lets a
// few textual rewrites stand in for a bundler; check() proves the result runs.
export function bundle(ids) {
  const ps = ids.map((id) => part(id) || die(noPart(id)));
  const strip = (src) => src.replace(/^export default (async )?function mount/m, '$1function mount').replace(/^export (async function|function|const|let) /gm, '$1 ');
  const src = (rel) => fs.readFileSync(path.join(KIT, rel), 'utf8');
  const out = ['/* Form & Force kit, bundled by kit.mjs for: ' + ids.join(', ') + '. SPDX-License-Identifier: MIT */', '(function () {', "'use strict';", 'const __ffSrc = (document.currentScript && document.currentScript.src) || location.href;', 'const __ffParts = (globalThis.__ffParts = globalThis.__ffParts || {});'];
  for (const f of licencesOf(ps)) out.push(`/* Some of these parts are adapted from another kit:\n${src(f).trim()}\n*/`);
  for (const sh of SHARED.filter((x) => ps.some((p) => sharedBy(p).includes(x)))) {
    const names = [...src(sh.file).matchAll(/^export (?:async function|function|const|let) ([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
    let code = src(sh.file);
    for (const x of usedIn(sh.file)) code = code.replace(importOf(x.file), `const {$1} = ${x.name};`);
    out.push(`const ${sh.name} = (function () {\n${strip(code)}\nreturn { ${names.join(', ')} };\n})();`);
  }
  for (const p of ps) {
    let code = src(path.join(p.kind === 'surface' ? 'surfaces' : 'moments', `${p.id}.js`));
    for (const sh of usedIn(relOf(p))) code = code.replace(importOf(sh.file), `const {$1} = ${sh.name};`);
    if (/^import /m.test(code)) die(`${p.id}: an import kit.mjs cannot bundle`);
    out.push(`__ffParts[${JSON.stringify(p.id)}] = (function () {\n${strip(code)}\nreturn { meta, default: mount };\n})();`);
  }
  const loader = strip(src('ff-kit.js')).replace('const HERE = import.meta.url;', 'const HERE = __ffSrc;');
  if (/import\.meta|^import /m.test(loader)) die('ff-kit.js: a module-only line kit.mjs cannot bundle');
  // A module waits to be called; this script is the page's own, so it starts by itself.
  out.push(loader, 'window.ffKit = kit;', 'if (!window.ffKitManual) autoStart();', '})();', '');
  return out.join('\n');
}

function add() {
  const ids = [...new Set(positional().flatMap((x) => x.split(/[\s,]+/)).filter(Boolean))];   // zsh hands a list in one variable over as one word
  if (!ids.length) die('name the parts to add: node kit.mjs add lines-mask clip-reveal');
  const ps = ids.map((id) => part(id) || die(noPart(id)));
  const to = path.resolve(opt('to') || (fs.existsSync('public') ? 'public/ff-kit' : 'ff-kit'));
  fs.mkdirSync(path.join(to, 'moments'), { recursive: true });
  fs.mkdirSync(path.join(to, 'surfaces'), { recursive: true });
  const copied = [];
  const copy = (rel) => { fs.copyFileSync(path.join(KIT, rel), path.join(to, rel)); copied.push(rel); };
  copy('ff-kit.js'); copy('ff-kit.css');
  for (const p of ps) {
    copy(path.join(p.kind === 'surface' ? 'surfaces' : 'moments', `${p.id}.js`));
    for (const sh of sharedBy(p)) copy(sh.file);
  }
  const notices = licencesOf(ps);
  if (notices.length) fs.mkdirSync(path.join(to, 'licenses'), { recursive: true });
  notices.forEach(copy);
  // The bundle holds every part in the folder, not only the ones named this time.
  const present = PARTS.filter((p) => fs.existsSync(path.join(to, p.kind === 'surface' ? 'surfaces' : 'moments', `${p.id}.js`))).map((p) => p.id);
  fs.writeFileSync(path.join(to, 'ff-kit.bundle.js'), bundle(present));
  copied.push('ff-kit.bundle.js');
  const rel = path.relative(process.cwd(), to) || '.';
  console.log(`copied ${[...new Set(copied)].length} files to ${rel}/ (the project now owns them; edit freely). Bundle: ${present.join(', ')}`);
  const web = rel.startsWith('public') ? '/' + rel.replace(/^public\/?/, '').split(path.sep).join('/') : rel.split(path.sep).join('/');
  console.log(`\nStatic HTML (also works opened from disk), in the head:\n  <link rel="stylesheet" href="${web}/ff-kit.css">\n  <script src="${web}/ff-kit.bundle.js" defer></script>`);
  console.log(`As ES modules: <script type="module" src="${web}/ff-kit.js"></script>. In an app: import { configure, scope } from '.../ff-kit.js' (node kit.mjs show <id> prints the component).`);
  console.log(`\nGSAP (3.15.1) and Three.js (0.188.0) load from jsDelivr, only for parts that use them, unless the page has them. To serve it yourself: npm i gsap, copy node_modules/gsap/dist into the site,\nand add <meta name="ff-gsap" content="/vendor/gsap/">; or in a bundled app import gsap and call configure({ gsap, ScrollTrigger, SplitText, Flip }).`);
  for (const p of ps) console.log(`\n${p.id}: ${p.markup}`);
}

// ---- check -------------------------------------------------------------------
const PARTS_IN_PAGE = () => [...document.querySelectorAll('[data-ff]')].filter((el) => !(el.parentElement && el.parentElement.closest('[data-ff="opening"]'))).map(   // what an opening held has gone with it
  (el) => ({
  id: el.dataset.ff, mounted: el.dataset.ffMounted === '1', still: el.dataset.ffStill || '', failed: el.dataset.ffFailed || '',
  waiting: el.dataset.ffWaiting === '1', live: el.classList.contains('is-live'), tag: el.tagName.toLowerCase() + (el.id ? '#' + el.id : ''),
}));
// Whether each canvas the kit made has drawn something: a WebGL surface is asked to render and read in the same task.
const CANVAS_DRAWN = () => {
  const out = [];
  const probe = document.createElement('canvas'); probe.width = 24; probe.height = 24;
  const ctx = probe.getContext('2d', { willReadFrequently: true });
  for (const c of document.querySelectorAll('canvas.ff-canvas')) {
    const host = c.closest('.ff-ink-layer') ? document.querySelector('[data-ff="ink-trail"]') : c.parentElement && c.parentElement.closest('[data-ff]');   // the ink lies over the page, not in its host
    let back = null;   // a surface that is transparent at rest shows its working state for the reading (probe), then goes back
    try { const p = host && host.ffPart; back = p && p.probe ? p.probe() : null; p && p.surface && p.surface.render(); } catch { /* reported below as blank */ }
    ctx.clearRect(0, 0, 24, 24);
    try { ctx.drawImage(c, 0, 0, 24, 24); } catch { out.push({ part: host?.dataset.ff, drawn: false, why: 'unreadable' }); continue; } finally { try { back && back(); } catch { /* it stays where it was shown */ } }
    const d = ctx.getImageData(0, 0, 24, 24).data;
    let min = 765, max = 0, alpha = 0;
    for (let i = 0; i < d.length; i += 4) { const v = d[i] + d[i + 1] + d[i + 2]; min = Math.min(min, v); max = Math.max(max, v); alpha = Math.max(alpha, d[i + 3]); }
    out.push({ part: host?.dataset.ff || '?', drawn: alpha > 0 && (max - min > 6 || max > 0), range: max - min, alpha });
  }
  return out;
};
const AFTER_DESTROY = () => {
  window.ffKit && window.ffKit.destroyAll();
  const st = window.ScrollTrigger;
  return {
    scrollTriggers: st && st.getAll ? st.getAll().length : 0,
    pinSpacers: document.querySelectorAll('.pin-spacer').length,
    leftovers: document.querySelectorAll('.ff-canvas, .ff-ink-layer, .ff-hp-float, .ff-trail-layer, .ff-pause').length,
    repeating: window.gsap ? window.gsap.globalTimeline.getChildren(true, true, false).filter((t) => t.repeat() === -1).length : 0,
    mountedLeft: document.querySelectorAll('[data-ff][data-ff-mounted]').length,
  };
};

async function check() {
  const target = positional()[0];
  if (!target) die('give a URL, an HTML file or a folder to check');
  const { launch, SCENE_GL, serve, siteRoot, sleep, stamp } = await import('./browser.mjs');
  const { CLIPPED_TEXT, LIFECYCLE, LIFECYCLE_READ, revealPass, waitSettled } = await import('./page_probes.mjs');
  let server = null, url = target;
  if (!/^https?:\/\//.test(target)) {
    if (!fs.existsSync(target)) die(`${target} does not exist`);
    server = await serve(target, { root: opt('root') || siteRoot(target) });
    url = server.url;
  }
  const widths = (opt('widths') || '1440,390').split(',').map(Number).filter(Boolean);
  const browser = await launch('kit', undefined, { args: SCENE_GL });
  const report = { url: target, checked: new Date().toISOString(), runs: [], failures: [], warnings: [] };
  const fail = (m) => report.failures.push(m), warn = (m) => report.warnings.push(m);
  const runs = [...widths.map((w) => ({ w, reduced: false })), { w: widths[0], reduced: true }];
  for (const r of runs) {
    const mobile = r.w < 700;
    const ctx = await browser.newContext({ viewport: { width: r.w, height: mobile ? 844 : 900 }, hasTouch: mobile, isMobile: mobile, reducedMotion: r.reduced ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage();
    await page.addInitScript(LIFECYCLE);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
    const label = `${r.w}${r.reduced ? ' reduced' : ''}`;
    try { await page.goto(url, { waitUntil: 'load', timeout: 45000 }); } catch (e) { fail(`${label}: page did not load: ${e.message.split('\n')[0]}`); await ctx.close(); continue; }
    await page.waitForFunction(() => document.documentElement.classList.contains('ff-ready'), null, { timeout: 15000 }).catch(() => null);
    await sleep(600);
    const ready = await page.evaluate(() => document.documentElement.classList.contains('ff-ready'));
    const hidden = await revealPass(page, mobile ? 844 : 900);
    // Read after the pass: a part that waits for its picture mounts when the reader comes near it.
    await page.waitForFunction(() => !document.querySelector('[data-ff-waiting]'), null, { timeout: 4000 }).catch(() => null);
    const parts = await page.evaluate(PARTS_IN_PAGE);
    if (parts.length && !ready) fail(`${label}: the kit never finished mounting (no html.ff-ready): is ff-kit.js loaded as a module?`);
    for (const p of parts) {
      if (p.waiting) warn(`${label}: ${p.id} on ${p.tag} never came near the screen, so it was not played`);
      else if (p.failed) fail(`${label}: ${p.id} on ${p.tag} failed: ${p.failed}`);
      else if (!p.mounted && ready) fail(`${label}: ${p.id} on ${p.tag} did not mount`);
      if (r.reduced && p.mounted && !p.still) fail(`${label}: ${p.id} ran under reduced motion instead of showing its settled state`);
    }
    if (hidden.count) fail(`${label}: ${hidden.count} piece(s) of content stayed hidden on screen: ${hidden.samples.slice(0, 4).join('; ')}`);
    await waitSettled(page, 1500);
    for (const c of await page.evaluate(CLIPPED_TEXT)) fail(`${label}: letters cut off in ${c.el} (${c.cut}px ${c.way}, by ${c.by}): "${c.text}"`);
    const canvases = await page.evaluate(CANVAS_DRAWN);
    for (const c of canvases) if (!c.drawn) fail(`${label}: the ${c.part} surface drew nothing`);
    const life = await page.evaluate(LIFECYCLE_READ, { idleMs: 0 });
    const after = await page.evaluate(AFTER_DESTROY);
    if (after.scrollTriggers) fail(`${label}: ${after.scrollTriggers} ScrollTrigger(s) left after destroyAll()`);
    if (after.pinSpacers) fail(`${label}: ${after.pinSpacers} pin spacer(s) left after destroyAll()`);
    if (after.leftovers) fail(`${label}: ${after.leftovers} kit element(s) (canvas, float, trail, button) left after destroyAll()`);
    if (after.repeating) fail(`${label}: ${after.repeating} endless tween(s) still running after destroyAll()`);
    for (const e of errors.slice(0, 5)) (/ff-kit|SplitText|ScrollTrigger|gsap|WebGL|shader/i.test(e) ? fail : warn)(`${label}: ${e}`);
    report.runs.push({ label, parts, canvases, hidden: hidden.count, life, afterDestroy: after, errors: errors.slice(0, 10) });
    if (opt('out') && r === runs[0]) { fs.mkdirSync(opt('out'), { recursive: true }); }
    await ctx.close();
  }
  await browser.close();
  if (server) await server.close();
  const out = opt('out') || outDir('kit-check', stamp());
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'kit-check.json'), JSON.stringify(report, null, 1));
  if (flag('json')) console.log(JSON.stringify(report, null, 1));
  else {
    const first = report.runs[0];
    if (first) {
      console.log(`parts on the page: ${first.parts.length ? first.parts.map((p) => p.id + (p.still ? `(${p.still})` : '')).join(', ') : 'none'}`);
      if (first.canvases.length) console.log(`surfaces drawn: ${first.canvases.map((c) => `${c.part} ${c.drawn ? 'yes' : 'NO'}`).join(', ')}`);
    }
    for (const w of report.warnings) console.log(`WARN ${w}`);
    for (const f of report.failures) console.log(`FAIL ${f}`);
    console.log(report.failures.length ? `KIT CHECK: FAIL ${report.failures.length}` : `KIT CHECK: PASS (${runs.map((r) => `${r.w}${r.reduced ? ' reduced' : ''}`).join(', ')})`);
    console.log(`report: ${path.join(out, 'kit-check.json')}`);
  }
  process.exit(report.failures.length ? 1 : 0);
}

// Compared as real paths: a script reached through a symlink (a linked plugin folder, macOS /var) is still the one run.
const isMain = !!process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) {
  const wrong = optionError(argv, { values: ['kind', 'n', 'to', 'widths', 'out', 'root'], flags: ['json', 'fresh'] });
  if (wrong) die(wrong);
  if (cmd === 'find') search();
  else if (cmd === 'list') list();
  else if (cmd === 'show') show();
  else if (cmd === 'look') await look();
  else if (cmd === 'add') add();
  else if (cmd === 'check') await check();
  else {
    const head = fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(2);
    console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(cmd === 'help' || flag('help') ? 0 : 2);
  }
}
