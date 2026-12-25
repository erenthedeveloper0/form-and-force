#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The kit: tested motion and surface mechanisms (assets/kit/), mounted by data
// attributes and art-directed by the project's own tokens, words and pictures.
//
// Why it exists: in 0.4.0 every build wrote its GSAP and its shaders from
// memory, under time pressure, and settled for a fade. A part here has been
// played in a browser at two widths, with reduced motion and after destroy; it
// has a still state, a narrow state and a clean-up. What it does not have is a
// look: the direction gives it one.
//
// Usage:
//   node kit.mjs list [--kind moment|surface] [--site <type>] [--register <r>] [--json]
//   node kit.mjs show <id> [--json]               markup, options, needs, still and narrow behaviour
//   node kit.mjs add <id…> [--to <dir>]           copy the loader and these parts into the project
//                                                  (default: public/ff-kit if public/ exists, else ff-kit)
//   node kit.mjs check <url|file|dir> [--plan .ff/plan.json] [--widths 1440,390] [--json] [--out <dir>]
//                                                  play the page: every part mounts, nothing fails, nothing
//                                                  stays hidden (also under reduced motion), surfaces draw,
//                                                  destroy leaves no triggers, canvases or listeners behind;
//                                                  with --plan, every part the plan committed to is on the page
//
// check exits 1 when a part failed, content stayed hidden, a surface drew
// nothing, a planned part is missing or destroy leaked; 2 when it could not run.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { outDir, record } from './evidence.mjs';
import { optionError } from './input.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT = path.join(HERE, '..', 'assets', 'kit');
// catalog.json is the one catalogue (F.O.R.C.E. reads it too); the parts are its moments and surfaces.
export const CATALOG = JSON.parse(fs.readFileSync(path.join(HERE, 'catalog.json'), 'utf8'));
export const PARTS = CATALOG.entries.filter((e) => e.kind === 'moment' || e.kind === 'surface');

const argv = process.argv.slice(2);
const cmd = argv[0] && !argv[0].startsWith('-') ? argv[0] : 'help';
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const flag = (n) => argv.includes('--' + n);
const die = (m, c = 2) => { console.error('kit: ' + m); process.exit(c); };
const positional = () => argv.slice(1).filter((a, i, all) => !a.startsWith('--') && !(i > 0 && all[i - 1].startsWith('--') && !['--json'].includes(all[i - 1])));

export const part = (id) => PARTS.find((p) => p.id === id);
const noPart = (id) => { const e = CATALOG.entries.find((x) => x.id === id); return e ? `${id} is a ${e.kind}: something to read and compose from, not to install. node force.mjs show ${id}${e.uses && e.uses.length ? `; the parts it mounts: node kit.mjs add ${e.uses.join(' ')}` : ''}` : `no part "${id}". node kit.mjs list`; };
// Files several parts share: copied beside them, and inlined once in the bundle.
const SHARED = [{ file: 'surfaces/gl.js', name: '__gl' }, { file: 'surfaces/ground.js', name: '__ground' }, { file: 'moments/stage.js', name: '__stage' }];   // one that uses another comes after it
const relOf = (p) => path.join(p.kind === 'surface' ? 'surfaces' : 'moments', `${p.id}.js`);
const importOf = (file) => new RegExp(`^import \\{([^}]+)\\} from '\\./${path.basename(file).replace('.', '\\.')}';$`, 'm');
const usedIn = (rel) => { const src = fs.readFileSync(path.join(KIT, rel), 'utf8'); return SHARED.filter((s) => path.dirname(s.file) === path.dirname(rel) && importOf(s.file).test(src)); };
const sharedBy = (p) => { const own = usedIn(relOf(p)); return SHARED.filter((s) => own.includes(s) || own.some((o) => usedIn(o.file).includes(s))); };
// Parts that came from another kit carry its notice with them into the project.
const licencesOf = (ps) => [...new Set(ps.filter((p) => p.origin).map((p) => `licenses/${p.origin.kit}.txt`))];
const fileOf = (p) => path.join(KIT, p.kind === 'surface' ? 'surfaces' : 'moments', `${p.id}.js`);

function list() {
  let ps = PARTS;
  if (opt('kind')) ps = ps.filter((p) => p.kind === opt('kind'));
  if (opt('site')) ps = ps.filter((p) => p.fits.includes(opt('site')));
  if (opt('register')) ps = ps.filter((p) => p.registers.includes(opt('register')));
  if (flag('json')) return console.log(JSON.stringify(ps, null, 1));
  for (const p of ps) console.log(`${p.id.padEnd(16)} ${p.kind.padEnd(8)} ${p.family.padEnd(13)} ${p.cost.padEnd(4)} ${p.job}`);
  console.log(`\n${ps.length} parts. node kit.mjs show <id> for markup and behaviour.`);
}

function show() {
  const id = positional()[0];
  const p = part(id);
  if (!p) die(noPart(id));
  if (flag('json')) return console.log(JSON.stringify(p, null, 1));
  const src = fs.readFileSync(fileOf(p), 'utf8');
  const head = src.split('\n').filter((l) => l.startsWith('//') && !l.includes('SPDX')).map((l) => l.replace(/^\/\/ ?/, '')).join('\n');
  console.log(`${p.id} (${p.kind}, ${p.family}; trigger ${p.triggers.join(' or ')}; cost ${p.cost}${p.webgl ? `; ${p.webgl} WebGL context` : ''})`);
  console.log(`\n${head}\n`);
  console.log(`Needs:    ${p.needs}`);
  console.log(`Reduced:  ${p.reduced}`);
  console.log(`Narrow:   ${p.narrow}`);
  console.log(`Fits:     ${p.fits.join(', ')}; registers ${p.registers.join(', ')}`);
  if (p.avoid?.length) console.log(`Not for:  ${p.avoid.join('; ')}`);
  if (p.dpr) console.log(`Pixels:   ${p.dpr}`);
  if (p.avoidWith?.length) console.log(`Not with: ${p.avoidWith.join(', ')}`);
  if (p.origin) console.log(`From:     ${p.origin.path} in ${p.origin.kit} (${p.origin.licence}), ${p.origin.how}; keep licenses/${p.origin.kit}.txt beside it`);
  console.log(`GSAP:     ${p.gsap.length ? p.gsap.join(', ') : p.kind === 'surface' ? 'none (WebGL or canvas)' : 'core only'}`);
  console.log(`\nPlain HTML: <link rel="stylesheet" href="ff-kit/ff-kit.css"> and <script src="ff-kit/ff-kit.bundle.js" defer></script> (works opened from disk;\n  kit.mjs add writes it), or <script type="module" src="ff-kit/ff-kit.js"></script> when served. Then\n  ${p.markup}`);
  const name = p.id.replace(/-(\w)/g, (_, c) => c.toUpperCase()), libs = ['gsap', ...p.gsap];
  console.log(`React/Next: render the markup inside an element with a ref, then in a client component (kit.md §10)\n  import { configure, scope } from './ff-kit/ff-kit.js';\n  import * as ${name} from './ff-kit/${p.kind === 'surface' ? 'surfaces' : 'moments'}/${p.id}.js';\n  configure({ ${p.kind === 'surface' && !p.gsap.length ? '' : `${libs.join(', ')}, `}parts: { '${p.id}': ${name} } });${p.kind === 'surface' && !p.gsap.length ? '' : '   // gsap from your own npm import'}\n  useLayoutEffect(() => scope(ref.current), []);          // scope() returns the clean-up: leaving early leaves nothing behind`);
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
  console.log(`\nGSAP loads from jsDelivr (gsap@3.15.1) unless the page has it. To serve it yourself: npm i gsap, copy node_modules/gsap/dist into the site,\nand add <meta name="ff-gsap" content="/vendor/gsap/">; or in a bundled app import gsap and call configure({ gsap, ScrollTrigger, SplitText, Flip }).`);
  for (const p of ps) console.log(`\n${p.id}: ${p.markup}`);
}

// ---- check -------------------------------------------------------------------
const PARTS_IN_PAGE = () => [...document.querySelectorAll('[data-ff]')].map((el) => ({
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
    leftovers: document.querySelectorAll('.ff-canvas, .ff-ink-layer, .ff-hp-float, .ff-trail-layer, .ff-marquee-pause').length,
    repeating: window.gsap ? window.gsap.globalTimeline.getChildren(true, true, false).filter((t) => t.repeat() === -1).length : 0,
    mountedLeft: document.querySelectorAll('[data-ff][data-ff-mounted]').length,
  };
};

async function check() {
  const target = positional()[0];
  if (!target) die('give a URL, an HTML file or a folder to check');
  const { launch, serve, siteRoot, sleep, stamp } = await import('./browser.mjs');
  const { CLIPPED_TEXT, LIFECYCLE, LIFECYCLE_READ, revealPass, waitSettled } = await import('./page_probes.mjs');
  let server = null, url = target;
  if (!/^https?:\/\//.test(target)) {
    if (!fs.existsSync(target)) die(`${target} does not exist`);
    server = await serve(target, { root: opt('root') || siteRoot(target) });
    url = server.url;
  }
  let plan = null;
  const planFile = opt('plan') || (flag('no-plan') ? null : fs.existsSync('.ff/plan.json') ? '.ff/plan.json' : null);   // a started build is checked against its plan by default
  if (planFile) { try { plan = JSON.parse(fs.readFileSync(planFile, 'utf8')); } catch (e) { die(`cannot read --plan: ${e.message}`); } }
  const widths = (opt('widths') || '1440,390').split(',').map(Number).filter(Boolean);
  const browser = await launch('kit');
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
  if (plan) {
    // A page that begins with the kit owes the parts of the pieces its sections stand on now, not those of the first choice.
    const choices = path.join(path.dirname(path.resolve(planFile)), 'kit.json'), now = plan.kitFirst && fs.existsSync(choices) ? (await import('./foundation.mjs')).wantedParts(JSON.parse(fs.readFileSync(choices, 'utf8'))) : null;
    const want = now || [...new Set([...(plan.chosen?.moments || []), ...(plan.chosen?.surfaces || []), ...(plan.kit || [])].map((x) => (typeof x === 'string' ? x : x.id)).filter(Boolean))];
    const have = new Set(report.runs[0]?.parts.map((p) => p.id) || []);
    for (const id of want) if (!have.has(id)) fail(`plan: ${id} was committed to in ${now ? choices.split(path.sep).slice(-2).join('/') : planFile} but is not on the page${now ? ' (or turn it down there, under "not", with the reason)' : ''}`);
    report.plan = { want, missing: want.filter((id) => !have.has(id)) };
  }
  await browser.close();
  if (server) await server.close();
  const out = opt('out') || outDir('kit-check', stamp());
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'kit-check.json'), JSON.stringify(report, null, 1));
  record('kit check', { target, pass: !report.failures.length, failures: report.failures.length, plan: !!plan, missing: report.plan ? report.plan.missing : null, report: path.join(out, 'kit-check.json') });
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
  const wrong = optionError(argv, { values: ['kind', 'site', 'register', 'to', 'plan', 'widths', 'out', 'root'], flags: ['json', 'no-plan'] });
  if (wrong) die(wrong);
  if (cmd === 'list') list();
  else if (cmd === 'show') show();
  else if (cmd === 'add') add();
  else if (cmd === 'check') await check();
  else {
    const head = fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(2);
    console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(cmd === 'help' || flag('help') ? 0 : 2);
  }
}
