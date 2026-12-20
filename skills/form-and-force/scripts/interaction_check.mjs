#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Check that interactions work by doing them. An animation that looks right in
// one screenshot and does not fire after a route change is not finished; this
// tool finds out which. It reads the trigger inventory (.ff/interactions.json:
// each designed interaction, the actions that start it, the state it must
// reach, the way back and the state after that) and plays it in a real browser:
//   - once, checking the state after every step;
//   - repeated, checking that nothing accumulates (listeners, observers,
//     intervals, GSAP tweens, ScrollTriggers) from one cycle to the next;
//   - interrupted: the way in and the way back without waiting in between, then
//     the way in again, checking that the page lands in a valid state;
//   - at every width (a narrow one as a touch device, where hover does not exist)
//     and again with reduced motion.
// After each action it waits until nothing finite is animating (CSS, Web
// Animations, GSAP), up to --settle, instead of sleeping a fixed time.
//
// It also runs generic probes, with or without an inventory: errors on load;
// the same handler attached twice to one element (a second initialisation);
// animation frames requested at rest; content that never becomes visible on
// screen; and the page's own disclosure buttons, tabs and dialog triggers,
// operated and operated back, slowly and quickly.
//
// Usage:
//   node interaction_check.mjs <url|file> [--plan .ff/interactions.json] [--viewports 1440x900,390x844]
//        [--no-reduced] [--no-probes] [--repeat <n>] [--settle <ms>] [--out <dir>] [--json]
//   node interaction_check.mjs template     a blank inventory, with every action and check it understands
//
// Actions: click:<sel> (a tap at a touch width) · hover:<sel> · unhover · focus:<sel> · blur ·
//   key:<Key> · type:<sel>=<text> · scroll:<px|sel|bottom> · drag:<sel>:<dx>,<dy> · goto:<path|url> ·
//   back · forward · reload · resize:<WxH> · wait:<ms> (a last resort, at most 10000)
// Checks: visible:<sel> · hidden:<sel> · attr:<sel>[name=value] (or [name], [!name]) · focus:<sel> ·
//   focus-in:<sel> · text:<sel>~=<words> · count:<sel>=<n> · url~=<part> · in-view:<sel> ·
//   revealed (nothing on screen left invisible) · settled (nothing finite still animating)
//
// Motion driven by a hand-written requestAnimationFrame loop is invisible to the
// settle check: give those steps a wait. An interaction that has nothing to
// operate under reduced motion says so with "reduced": "<what is shown instead>"
// and is reported as not run there. Exit: 0 every check passed · 1 an
// interaction or a probe failed · 2 usage, an unreadable inventory or a missing
// browser. Playwright is resolved as in audit_page.mjs. Zero dependencies; Node 18+.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, parseViewports, sleep, slug, stamp, openTarget, toUrl } from './browser.mjs';
import { ASSERT, LIFECYCLE, LIFECYCLE_READ, SETTLED, UNREVEALED, revealPass, waitSettled } from './page_probes.mjs';
import { outDir, record } from './evidence.mjs';
import { optionError } from './input.mjs';

const argv = process.argv.slice(2);
const die = (msg) => { console.error('interaction_check: ' + msg); process.exit(2); };
const VALUED = ['--plan', '--viewports', '--repeat', '--settle', '--out'];
const opt = (name) => { const i = argv.indexOf('--' + name); return i >= 0 && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[i + 1] : null; };

const TEMPLATE = {
  version: 1,
  viewports: ['1440x900', '390x844'],
  reduced: true,
  interactions: [
    {
      id: 'menu', why: 'the navigation at narrow widths', kind: 'click',
      do: ['click:#menu-button'],
      expect: ['visible:#menu', 'attr:#menu-button[aria-expanded=true]', 'focus-in:#menu'],
      undo: ['key:Escape'],
      expectUndone: ['hidden:#menu', 'attr:#menu-button[aria-expanded=false]', 'focus:#menu-button'],
      repeat: 3, interrupt: true, viewports: ['390x844'],
    },
    {
      id: 'work-route', why: 'a project page after a client-side route change, and back', kind: 'route',
      do: ['click:a[href="/work/harbour"]'], expect: ['url~=/work/harbour', 'revealed', 'visible:main img'],
      undo: ['back'], expectUndone: ['url~=/', 'revealed'], repeat: 3,
    },
    {
      id: 'gallery-hover', why: 'the preview on hover, with a tap path on touch', kind: 'hover',
      do: ['hover:.project'], touch: ['click:.project'], expect: ['visible:.project .preview'],
      undo: ['unhover'], touchUndo: ['key:Escape'], expectUndone: ['hidden:.project .preview'],
    },
  ],
};

if (argv[0] === 'template') { console.log(JSON.stringify(TEMPLATE, null, 2)); process.exit(0); }
if (argv.includes('--help') || argv.includes('-h') || !argv.length) {
  const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
  console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(argv.length ? 0 : 2);
}
{ const wrong = optionError(argv, { values: VALUED.map((v) => v.slice(2)), flags: ['no-reduced', 'no-probes', 'json'] }); if (wrong) die(wrong); }
const target = argv.find((a, i) => !a.startsWith('--') && !VALUED.includes(argv[i - 1]));
if (!target) die('pass a URL or an HTML file. See --help.');
if (!/^[a-z]+:\/\//i.test(target) && !fs.existsSync(target)) die(`no such file: ${target}`);

// ---- the inventory --------------------------------------------------------
const ACTIONS = /^(click|hover|focus|key|type|scroll|drag|goto|resize|wait):(.+)$|^(unhover|blur|back|forward|reload)$/;
function parseAction(text, where) {
  const m = ACTIONS.exec(String(text || '').trim());
  if (!m) die(`${where}: "${text}" is not an action (click:, hover:, unhover, focus:, blur, key:, type:, scroll:, drag:, goto:, back, forward, reload, resize:, wait:)`);
  if (m[3]) return { kind: m[3], arg: null, text };
  const a = { kind: m[1], arg: m[2], text };
  if (a.kind === 'type' && !a.arg.includes('=')) die(`${where}: type takes <selector>=<text>`);
  if (a.kind === 'drag' && !/^(.+):(-?\d+),(-?\d+)$/.test(a.arg)) die(`${where}: drag takes <selector>:<dx>,<dy>`);
  if (a.kind === 'resize') { try { parseViewports(a.arg); } catch (e) { die(`${where}: ${e.message}`); } }
  if (a.kind === 'wait' && !(Number(a.arg) >= 0 && Number(a.arg) <= 10000)) die(`${where}: wait takes 0 to 10000 ms; prefer a check that waits for the state`);
  return a;
}
function parseCheck(text, where) {
  const t = String(text || '').trim();
  let m;
  if (t === 'revealed' || t === 'settled') return { kind: t, text: t };
  if ((m = /^(visible|hidden|focus|focus-in|in-view):(.+)$/.exec(t))) return { kind: m[1], sel: m[2], text: t };
  if ((m = /^attr:(.+)\[(!?)([^\]=]+)(?:=([^\]]*))?\]$/.exec(t))) return { kind: 'attr', sel: m[1], absent: m[2] === '!', name: m[3], value: m[4] === undefined ? null : m[4], text: t };
  if ((m = /^text:(.+?)~=(.+)$/.exec(t))) return { kind: 'text', sel: m[1], text: t, value: m[2], textValue: m[2] };
  if ((m = /^count:(.+)=(\d+)$/.exec(t))) return { kind: 'count', sel: m[1], n: Number(m[2]), text: t };
  if ((m = /^url~=(.+)$/.exec(t))) return { kind: 'url', text: t, textValue: m[1] };
  die(`${where}: "${text}" is not a check (visible:, hidden:, attr:<sel>[name=value], focus:, focus-in:, text:<sel>~=, count:<sel>=n, url~=, in-view:, revealed, settled)`);
  return null;
}
let plan = { interactions: [] };
const planFile = opt('plan') || (fs.existsSync('.ff/interactions.json') ? '.ff/interactions.json' : null);   // a build's own inventory is played by default: without it, only the probes run
if (planFile) {
  try { plan = JSON.parse(fs.readFileSync(planFile, 'utf8')); } catch (e) { die(`cannot read ${planFile} (${e.code || e.message}). Start from: interaction_check.mjs template > ${planFile}`); }
  if (!plan || typeof plan !== 'object' || Array.isArray(plan) || !Array.isArray(plan.interactions)) die(`${planFile} is not an inventory: it needs an "interactions" list. Start from: interaction_check.mjs template`);
}
const ids = new Set();
const inventory = plan.interactions.map((x, i) => {
  const where = `interaction ${x && x.id ? `"${x.id}"` : i + 1}`;
  if (!x || typeof x !== 'object') die(`${where} is not an object`);
  if (!x.id || ids.has(x.id)) die(`${where} needs an id of its own`);
  ids.add(x.id);
  const list = (k, fn) => (x[k] === undefined ? null : Array.isArray(x[k]) ? x[k].map((v) => fn(v, `${where} ${k}`)) : die(`${where}: ${k} is a list`));
  const it = { id: x.id, why: x.why || '', kind: x.kind || '', before: list('before', parseAction) || [], do: list('do', parseAction), expect: list('expect', parseCheck) || [],
    undo: list('undo', parseAction), expectUndone: list('expectUndone', parseCheck) || [], touch: list('touch', parseAction), touchUndo: list('touchUndo', parseAction),
    repeat: x.repeat === undefined ? null : Number(x.repeat), interrupt: x.interrupt, viewports: x.viewports || null, reduced: x.reduced === undefined ? null : x.reduced };
  if (!it.do || !it.do.length) die(`${where} has nothing to do ("do": the actions that trigger it)`);
  if (!it.expect.length) die(`${where} checks nothing ("expect": the state it must reach)`);
  if (it.reduced !== null && !(typeof it.reduced === 'string' && it.reduced.trim().split(/\s+/).length >= 5)) die(`${where}: reduced is a sentence saying what the page shows instead when there is nothing to operate under reduced motion (leave it out to run the interaction there too)`);
  if (it.repeat !== null && !(Number.isInteger(it.repeat) && it.repeat >= 1 && it.repeat <= 10)) die(`${where}: repeat takes 1 to 10`);
  return it;
});

const settleMax = opt('settle') === null ? 2500 : Number(opt('settle'));
if (!(settleMax >= 100 && settleMax <= 15000)) die('--settle takes 100 to 15000 ms');
const repeatDefault = opt('repeat') === null ? 3 : Number(opt('repeat'));
if (!(Number.isInteger(repeatDefault) && repeatDefault >= 1 && repeatDefault <= 10)) die('--repeat takes 1 to 10');
let viewports;
try { viewports = parseViewports(opt('viewports') || (Array.isArray(plan.viewports) && plan.viewports.length ? plan.viewports.join(',') : '1440x900,390x844')); } catch (e) { die(e.message); }
viewports.sort((a, b) => b.width - a.width);
const withReduced = !argv.includes('--no-reduced') && plan.reduced !== false;
const probes = !argv.includes('--no-probes');
const opened = await openTarget(target);
const url = opened.shown;
const origin = /^https?:/i.test(url) ? new URL(url).origin : null;
// A step's goto: a path on the site's origin; for a page opened from disk, a file beside it or under the folder it is served from.
const gotoUrl = (arg) => {
  if (/^[a-z]+:\/\//i.test(arg)) return arg;
  if (origin) return new URL(arg, origin).href;
  const abs = path.resolve(arg);
  if (opened.root && fs.existsSync(abs) && !path.relative(opened.root, abs).startsWith('..')) return new URL('/' + path.relative(opened.root, abs).split(path.sep).join('/'), opened.url).href;
  return opened.root ? new URL(arg, opened.url).href : toUrl(arg);
};
const dir = opt('out') || outDir('interactions', `${slug(url)}-${stamp()}`);
fs.mkdirSync(dir, { recursive: true });

// ---- driving the page ------------------------------------------------------
const label = (vp) => `${vp.width}x${vp.height}`;
const touchWidth = (vp) => vp.width < 900;
const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))).catch(() => {});
async function settle(page) { await sleep(40); const ok = await waitSettled(page, settleMax); await frames(page); return ok; }

async function act(page, a, vp) {
  const t = { timeout: 4000 };
  switch (a.kind) {
    case 'click': return touchWidth(vp) ? page.tap(a.arg, t) : page.click(a.arg, t);
    case 'hover': return page.hover(a.arg, t);
    case 'unhover': return page.mouse.move(2, vp.height - 2);
    case 'focus': return page.locator(a.arg).first().focus(t);
    case 'blur': return page.evaluate(() => document.activeElement && document.activeElement.blur());
    case 'key': return page.keyboard.press(a.arg);
    case 'type': { const i = a.arg.indexOf('='); return page.fill(a.arg.slice(0, i), a.arg.slice(i + 1), t); }
    case 'scroll':
      if (/^\d+$/.test(a.arg)) return page.evaluate((y) => window.scrollTo(0, y), Number(a.arg));
      if (a.arg === 'bottom') return page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      return page.locator(a.arg).first().scrollIntoViewIfNeeded(t);
    case 'drag': {
      const [, s, dx, dy] = /^(.+):(-?\d+),(-?\d+)$/.exec(a.arg);
      const box = await page.locator(s).first().boundingBox();
      if (!box) throw new Error(`nothing to drag at ${s}`);
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      await page.mouse.move(x, y); await page.mouse.down();
      for (let k = 1; k <= 8; k++) await page.mouse.move(x + (Number(dx) * k) / 8, y + (Number(dy) * k) / 8);
      return page.mouse.up();
    }
    case 'goto': return page.goto(gotoUrl(a.arg), { waitUntil: 'load', timeout: 30000 });
    case 'back': return page.goBack({ waitUntil: 'load', timeout: 15000 });
    case 'forward': return page.goForward({ waitUntil: 'load', timeout: 15000 });
    case 'reload': return page.reload({ waitUntil: 'load', timeout: 30000 });
    case 'resize': return page.setViewportSize(parseViewports(a.arg)[0]);
    case 'wait': return sleep(Number(a.arg));
    default: return null;
  }
}

async function check(page, checks) {
  const out = [];
  const plain = checks.filter((c) => !['revealed', 'settled'].includes(c.kind)).map((c) => ({ ...c, text: c.textValue ?? c.text }));
  const results = plain.length ? await page.evaluate(ASSERT, plain).catch((e) => plain.map(() => ({ ok: false, said: String(e.message || e).split('\n')[0] }))) : [];
  let k = 0;
  for (const c of checks) {
    if (c.kind === 'settled') { const ok = await page.evaluate(SETTLED).catch(() => false); out.push({ check: c.text, ok, said: ok ? 'nothing animating' : `still animating after ${settleMax} ms` }); continue; }
    if (c.kind === 'revealed') {
      await page.evaluate(() => { window.__ffReveal = null; });
      await page.evaluate(UNREVEALED, { action: 'scan' });
      const hidden = await page.evaluate(UNREVEALED, { action: 'report', limit: 4 });
      out.push({ check: c.text, ok: !hidden.length, said: hidden.length ? `on screen and invisible: ${hidden.map((h) => h.desc).join('; ')}` : 'everything on screen is visible' });
      continue;
    }
    out.push({ check: c.text, ...results[k++] });
  }
  return out;
}

async function newPage(browser, vp, reduced, errors) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: touchWidth(vp), hasTouch: touchWidth(vp), reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(LIFECYCLE);
  try {
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(String(e.message || e).split('\n')[0].slice(0, 160)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 160)}`); });
    await page.goto(opened.url, { waitUntil: 'load', timeout: 45000 });
    await settle(page);
    return { ctx, page };
  } catch (e) { await ctx.close().catch(() => {}); throw e; }
}
const life = (page) => page.evaluate(LIFECYCLE_READ, {}).catch(() => null);
const grew = (a, b) => {
  if (!a || !b || a.doc !== b.doc) return [];
  return ['listeners', 'observers', 'intervals', 'gsapTweens', 'scrollTriggers'].filter((k) => typeof a[k] === 'number' && typeof b[k] === 'number' && b[k] > a[k]).map((k) => `${k} ${a[k]} → ${b[k]}`);
};

// One interaction, at one width, in one motion mode.
async function runInteraction(browser, it, vp, reduced) {
  const errors = [];
  const res = { id: it.id, viewport: label(vp), motion: reduced ? 'reduced' : 'full', status: 'PASS', failures: [], notes: [] };
  const touch = touchWidth(vp);
  const doSteps = touch && it.touch ? it.touch : it.do;
  const undoSteps = touch && it.touchUndo ? it.touchUndo : it.undo;
  if (touch && doSteps.some((a) => a.kind === 'hover')) {
    res.status = 'NOT RUN';
    res.notes.push('hover does not exist at a touch width: give this interaction a "touch" path (a tap), or show its content without hover');
    return res;
  }
  let ctx, page;
  const fail = async (text) => {
    res.failures.push(text);
    if (res.failures.length === 1 && page) {
      const f = path.join(dir, `fail-${slug(it.id)}-${res.viewport}-${res.motion}.jpg`);
      if (await page.screenshot({ path: f, type: 'jpeg', quality: 70 }).then(() => true, () => false)) res.shot = f;
    }
  };
  const run = async (steps, phase, wait = true) => {
    for (const a of steps) {
      try { await act(page, a, vp); } catch (e) { await fail(`${phase}: "${a.text}" could not be done (${String(e.message || e).split('\n')[0].slice(0, 120)})`); return false; }
      if (wait && !(await settle(page))) res.notes.push(`${phase}: still animating ${settleMax} ms after "${a.text}"`);
    }
    return true;
  };
  // A state is reached when it holds; a change that starts a frame late is given until --settle to arrive.
  // After the first cycle that fails a check, later cycles still run (a leak is a defect of its own) but their
  // check failures are not repeated: they follow from the first.
  let quiet = false;
  const verify = async (checks, phase) => {
    let results = await check(page, checks);
    const deadline = Date.now() + settleMax;
    while (results.some((r) => !r.ok) && Date.now() < deadline) { await sleep(100); await settle(page); results = await check(page, checks); }
    if (!quiet) for (const r of results) if (!r.ok) await fail(`${phase}: expected ${r.check}, but ${r.said}`);
  };
  try {
    ({ ctx, page } = await newPage(browser, vp, reduced, errors));
    if (!(await run(it.before, 'before'))) throw new Error('setup');
    const cycles = it.repeat ?? (undoSteps ? repeatDefault : 1);
    let first = null;
    for (let c = 1; c <= cycles; c++) {
      if (!(await run(doSteps, `cycle ${c}, the way in`))) break;
      await verify(it.expect, `cycle ${c}, after the way in`);
      if (undoSteps) {
        if (!(await run(undoSteps, `cycle ${c}, the way back`))) break;
        await verify(it.expectUndone, `cycle ${c}, after the way back`);
      }
      if (c === 1) first = await life(page);
      else if (c === cycles) {
        const g = grew(first, await life(page));
        quiet = false;
        if (g.length) await fail(`after ${cycles} cycles, what the page keeps grew: ${g.join(', ')}. Something is added on every cycle and never removed`);
      }
      if (res.failures.length) quiet = true;
    }
    res.cycles = cycles;
    // Interrupted: the way in and straight back without waiting, then the way in again.
    quiet = false;
    const interrupt = it.interrupt !== false && undoSteps && !res.failures.length;
    if (interrupt) {
      if (await run(doSteps, 'interrupted, the way in', false) && await run(undoSteps, 'interrupted, straight back', false)) {
        await settle(page);
        await verify(it.expectUndone, 'interrupted (in, then straight back)');
        if (!res.failures.length && await run(doSteps, 'interrupted, in again', false)) {
          await settle(page);
          await verify(it.expect, 'interrupted (in again)');
        }
      }
      res.interrupted = true;
    }
  } catch (e) {
    if (String(e.message) !== 'setup') await fail(`the page could not be opened (${String(e.message || e).split('\n')[0].slice(0, 120)})`);
  }
  for (const e of [...new Set(errors)].slice(0, 3)) await fail(`error during the interaction: ${e}`);
  if (ctx) await ctx.close();
  if (res.failures.length) res.status = 'FAIL';
  return res;
}

// ---- generic probes ---------------------------------------------------------
// The page's own disclosure buttons, tab lists and dialog triggers.
const FIND_CONTROLS = () => {
  const pathOf = (el) => {
    if (el.id && document.querySelectorAll('#' + CSS.escape(el.id)).length === 1) return '#' + CSS.escape(el.id);
    const parts = [];
    for (let e = el; e && e.nodeType === 1 && e !== document.documentElement; e = e.parentElement) {
      if (e.id && document.querySelectorAll('#' + CSS.escape(e.id)).length === 1) { parts.unshift('#' + CSS.escape(e.id)); break; }
      const same = e.parentElement ? [...e.parentElement.children].filter((c) => c.tagName === e.tagName) : [e];
      parts.unshift(e.tagName.toLowerCase() + (same.length > 1 ? `:nth-of-type(${same.indexOf(e) + 1})` : ''));
    }
    return parts.join(' > ');
  };
  const shown = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05 && !el.closest('[hidden],[inert],[aria-hidden=true]'); };
  const name = (el) => (el.getAttribute('aria-label') || el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30);
  const disclosures = [...document.querySelectorAll('button[aria-expanded],[role=button][aria-expanded],summary[aria-expanded]')]
    .filter((el) => shown(el) && el.getAttribute('aria-haspopup') !== 'dialog').slice(0, 6)
    .map((el) => ({ sel: pathOf(el), name: name(el), controls: el.getAttribute('aria-controls') ? '#' + CSS.escape(el.getAttribute('aria-controls').split(/\s+/)[0]) : null, start: el.getAttribute('aria-expanded') }));
  const tablists = [...document.querySelectorAll('[role=tablist]')].filter(shown).slice(0, 3).map((tl) => {
    const tabs = [...tl.querySelectorAll('[role=tab]')].filter(shown);
    return { sel: pathOf(tl), tabs: tabs.map((t) => ({ sel: pathOf(t), selected: t.getAttribute('aria-selected') === 'true', panel: t.getAttribute('aria-controls') ? '#' + CSS.escape(t.getAttribute('aria-controls')) : null })) };
  }).filter((t) => t.tabs.length >= 2);
  const dialogs = [...document.querySelectorAll('[aria-haspopup=dialog],button[aria-controls],[role=button][aria-controls]')].filter((el) => {
    if (!shown(el)) return false;
    if (el.getAttribute('aria-haspopup') === 'dialog') return true;
    const t = document.getElementById(el.getAttribute('aria-controls'));
    return !!(t && (t.tagName === 'DIALOG' || t.getAttribute('role') === 'dialog'));
  }).slice(0, 3).map((el) => ({ sel: pathOf(el), name: name(el), controls: el.getAttribute('aria-controls') ? '#' + CSS.escape(el.getAttribute('aria-controls')) : null }));
  return { disclosures, tablists, dialogs };
};

async function runProbes(browser, vp, reduced) {
  const out = [];
  const errors = [];
  const add = (id, status, text) => out.push({ id, viewport: label(vp), motion: reduced ? 'reduced' : 'full', status, text });
  let ctx, page;
  try { ({ ctx, page } = await newPage(browser, vp, reduced, errors)); } catch (e) { add('load', 'FAIL', `the page could not be opened (${String(e.message || e).split('\n')[0]})`); return out; }
  const touch = touchWidth(vp);
  const tap = (sel) => (touch ? page.tap(sel, { timeout: 3000 }) : page.click(sel, { timeout: 3000 }));
  const at = await life(page);
  if (at && at.duplicates.length) add('handlers', 'FAIL', `the same code is attached more than once to one element for one event: ${at.duplicates.slice(0, 4).join(', ')}. Usually a second initialisation: make the setup idempotent, or clean up before running it again`);
  const atRest = () => page.evaluate(LIFECYCLE_READ, { idleMs: 1000 }).catch(() => null);
  let rest = await atRest();
  // An opening drawn by a hand-written loop is invisible to the settle check: look again once it has had time to end.
  if (rest && rest.rafPerSecond > 20) { await sleep(4000); rest = await atRest(); }
  if (rest && rest.rafPerSecond > 20) add('idle', 'NOTE', `${rest.rafPerSecond} animation frames a second are requested with nothing happening. A loop that runs at rest costs battery: is something moving that should, or should it stop when idle or off screen?`);
  if (!reduced) {
    const rev = await revealPass(page, vp.height).catch(() => null);
    if (rev && rev.count) add('reveal', 'FAIL', `${rev.count} element(s) stay invisible when scrolled into view and given time: ${rev.samples.slice(0, 3).join('; ')}`);
  } else {
    const rev = await revealPass(page, vp.height).catch(() => null);
    if (rev && rev.count) add('reveal', 'FAIL', `under reduced motion, ${rev.count} element(s) stay invisible: ${rev.samples.slice(0, 3).join('; ')}. The reduced version must show everything the full one does`);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await settle(page);
  const found = await page.evaluate(FIND_CONTROLS).catch(() => ({ disclosures: [], tablists: [], dialogs: [] }));
  const state = async (d) => page.evaluate(({ sel, controls }) => {
    const el = document.querySelector(sel);
    const t = controls ? document.querySelector(controls) : null;
    const visible = (x) => { if (!x || x.hidden || x.closest('[hidden]')) return false; for (let e = x; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || Number(cs.opacity) < 0.05 || (e === x && cs.visibility === 'hidden')) return false; } const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    return { expanded: el ? el.getAttribute('aria-expanded') : null, target: t ? visible(t) : null };
  }, d).catch(() => ({ expanded: null, target: null }));
  for (const d of found.disclosures) {
    const id = `disclosure ${d.sel}${d.name ? ` "${d.name}"` : ''}`;
    try {
      await tap(d.sel); await settle(page);
      const open = await state(d);
      if (open.expanded === d.start) { add(id, 'FAIL', `aria-expanded stayed "${d.start}" after it was operated: the control does nothing, or does not say what it did`); continue; }
      const disagree = d.controls && open.target !== null && open.target !== (open.expanded === 'true');
      if (disagree) add(id, 'FAIL', `aria-expanded is "${open.expanded}" but ${d.controls} is ${open.target ? 'visible' : 'hidden'}: the state and what is shown disagree`);
      try { await tap(d.sel); } catch { await page.keyboard.press('Escape'); }
      await settle(page);
      const back = await state(d);
      if (back.expanded !== d.start) { add(id, 'FAIL', `operated twice, it did not return: aria-expanded is "${back.expanded}", was "${d.start}"`); continue; }
      // Quickly: twice without waiting must land where it started.
      await tap(d.sel); await tap(d.sel).catch(() => page.keyboard.press('Escape')); await settle(page);
      const quick = await state(d);
      if (quick.expanded !== d.start || (d.controls && quick.target !== null && quick.target !== (quick.expanded === 'true'))) add(id, 'FAIL', `operated twice quickly, it ended with aria-expanded "${quick.expanded}"${d.controls ? ` and ${d.controls} ${quick.target ? 'visible' : 'hidden'}` : ''}: an interrupted change left an invalid state`);
      else if (!disagree) add(id, 'PASS', 'opens, closes, and survives being operated twice quickly');
    } catch (e) { add(id, 'NOTE', `could not be operated (${String(e.message || e).split('\n')[0].slice(0, 100)})`); }
    await page.keyboard.press('Escape').catch(() => {}); await settle(page);
  }
  for (const tl of found.tablists) {
    const id = `tabs ${tl.sel}`;
    const other = tl.tabs.find((t) => !t.selected) || tl.tabs[1];
    try {
      await tap(other.sel); await settle(page);
      const s = await page.evaluate(({ tabs, pick }) => tabs.map((t) => {
        const el = document.querySelector(t.sel); const p = t.panel ? document.querySelector(t.panel) : null;
        const vis = p ? !(p.hidden || getComputedStyle(p).display === 'none') : null;
        return { sel: t.sel, selected: el && el.getAttribute('aria-selected') === 'true', panel: vis, pick: t.sel === pick };
      }), { tabs: tl.tabs, pick: other.sel });
      const picked = s.find((x) => x.pick);
      if (!picked.selected) add(id, 'FAIL', `${other.sel} was operated and is not aria-selected`);
      else if (s.filter((x) => x.selected).length !== 1) add(id, 'FAIL', `${s.filter((x) => x.selected).length} tabs say they are selected at once`);
      else if (s.some((x) => x.panel !== null && x.panel !== x.selected)) add(id, 'FAIL', 'a panel is shown for a tab that is not selected, or hidden for the one that is');
      else {
        await page.focus(other.sel).catch(() => {});
        await page.keyboard.press('ArrowRight'); await settle(page);
        const moved = await page.evaluate((sel) => document.activeElement && !document.activeElement.matches(sel) && document.activeElement.getAttribute('role') === 'tab', other.sel).catch(() => false);
        add(id, moved ? 'PASS' : 'FAIL', moved ? 'selects the tab and its panel, and the arrow keys move between tabs' : 'the right arrow did not move focus to the next tab (ARIA tabs are one tab stop, moved through with the arrow keys)');
      }
    } catch (e) { add(id, 'NOTE', `could not be operated (${String(e.message || e).split('\n')[0].slice(0, 100)})`); }
  }
  for (const d of found.dialogs) {
    const id = `dialog from ${d.sel}${d.name ? ` "${d.name}"` : ''}`;
    try {
      await tap(d.sel); await settle(page);
      const open = await page.evaluate((controls) => {
        const dlg = (controls && document.querySelector(controls)) || [...document.querySelectorAll('dialog[open],[role=dialog]')].find((x) => getComputedStyle(x).display !== 'none' && !x.hidden);
        return { open: !!dlg && getComputedStyle(dlg).display !== 'none' && !dlg.hidden && (dlg.tagName !== 'DIALOG' || dlg.open), focusInside: !!dlg && dlg.contains(document.activeElement) };
      }, d.controls);
      if (!open.open) { add(id, 'FAIL', 'nothing opened'); continue; }
      if (!open.focusInside) add(id, 'FAIL', 'the dialog opened but focus stayed outside it');
      await page.keyboard.press('Escape'); await settle(page);
      const after = await page.evaluate(({ controls, sel }) => {
        const dlg = controls && document.querySelector(controls);
        const shown = dlg ? getComputedStyle(dlg).display !== 'none' && !dlg.hidden && (dlg.tagName !== 'DIALOG' || dlg.open) : !![...document.querySelectorAll('dialog[open]')].length;
        return { shown, focusBack: !!document.activeElement && document.activeElement.matches(sel) };
      }, d);
      if (after.shown) add(id, 'FAIL', 'Escape did not close it');
      else if (!after.focusBack) add(id, 'FAIL', 'it closed, but focus did not return to the control that opened it');
      else if (open.focusInside) add(id, 'PASS', 'opens with focus inside, closes on Escape, returns focus');
    } catch (e) { add(id, 'NOTE', `could not be operated (${String(e.message || e).split('\n')[0].slice(0, 100)})`); }
  }
  if (!found.disclosures.length && !found.tablists.length && !found.dialogs.length) add('controls', 'NOTE', 'no disclosure buttons, tab lists or dialog triggers found to operate; custom controls need an inventory');
  for (const e of [...new Set(errors)].slice(0, 3)) add('errors', 'FAIL', e);
  await ctx.close();
  return out;
}

// ---- run --------------------------------------------------------------------
const appliesAt = (it, vp) => !it.viewports || it.viewports.includes(label(vp));
const browser = await launch('interaction_check');
const report = { url, at: new Date().toISOString(), plan: planFile || null, viewports: viewports.map(label), reduced: withReduced, settleMs: settleMax, dir, probes: [], interactions: [] };
try {
  for (const vp of viewports) {
    if (probes) report.probes.push(...await runProbes(browser, vp, false));
    for (const it of inventory) if (appliesAt(it, vp)) report.interactions.push(await runInteraction(browser, it, vp, false));
  }
  if (withReduced) {
    if (probes) report.probes.push(...(await runProbes(browser, viewports[0], true)).filter((p) => p.id === 'reveal' || p.status === 'FAIL'));
    // Each interaction once more with reduced motion, at the widest width it is meant for.
    for (const it of inventory) { const vp = viewports.find((v) => appliesAt(it, v)); if (vp) report.interactions.push(it.reduced ? { id: it.id, viewport: label(vp), motion: 'reduced', status: 'NOT RUN', failures: [], notes: [`the inventory says there is nothing to operate under reduced motion: ${it.reduced.trim()}`] } : await runInteraction(browser, it, vp, true)); }
  }
} finally { await browser.close(); await opened.close(); }
// An interaction planned only for widths that were not checked has not passed: it was not run.
for (const it of inventory) if (!viewports.some((v) => appliesAt(it, v))) {
  report.interactions.push({ id: it.id, viewport: it.viewports.join(', '), motion: 'full', status: 'NOT RUN', failures: [], notes: [`planned for ${it.viewports.join(', ')}, and none of those widths was checked (${viewports.map(label).join(', ')}). Add one to --viewports`] });
}
const failed = report.interactions.filter((r) => r.status === 'FAIL').length + report.probes.filter((p) => p.status === 'FAIL').length;
report.status = failed ? 'FAIL' : 'PASS';
report.summary = { interactions: report.interactions.length, passed: report.interactions.filter((r) => r.status === 'PASS').length, failed: report.interactions.filter((r) => r.status === 'FAIL').length,
  notRun: report.interactions.filter((r) => r.status === 'NOT RUN').length, probeFailures: report.probes.filter((p) => p.status === 'FAIL').length };
fs.writeFileSync(path.join(dir, 'interactions.json'), JSON.stringify(report, null, 2));

if (argv.includes('--json')) console.log(JSON.stringify(report, null, 2));
else {
  console.log(`interaction_check: ${url}`);
  console.log(`  widths ${report.viewports.join(', ')}${withReduced ? ' · each interaction again with reduced motion' : ''} · settle up to ${settleMax} ms · ${inventory.length} interaction(s) in the inventory`);
  for (const r of report.interactions) {
    console.log(`  ${r.status.padEnd(7)} ${r.id} · ${r.viewport} · ${r.motion}${r.cycles ? ` · ${r.cycles} cycle(s)${r.interrupted ? ', interrupted' : ''}` : ''}`);
    for (const f of r.failures) console.log(`      x ${f}`);
    for (const n of r.notes) console.log(`      ? ${n}`);
    if (r.shot) console.log(`      seen: ${r.shot}`);
  }
  // The same finding at several widths is one finding: print it once, with where it was seen.
  const grouped = new Map();
  for (const p of report.probes.filter((x) => x.status !== 'PASS')) {
    const k = `${p.status}|${p.id}|${p.text}`;
    if (!grouped.has(k)) grouped.set(k, { ...p, where: [] });
    grouped.get(k).where.push(`${p.viewport}${p.motion === 'reduced' ? ' reduced' : ''}`);
  }
  for (const p of grouped.values()) console.log(`  ${p.status.padEnd(7)} ${p.id} · ${p.where.join(', ')}: ${p.text}`);
  const passedProbes = report.probes.filter((x) => x.status === 'PASS').length;
  if (passedProbes) console.log(`  PASS    ${passedProbes} control probe(s) operated as they say`);
  console.log(`  report: ${path.join(dir, 'interactions.json')}`);
  console.log(`INTERACTIONS: ${report.status} · ${report.summary.passed} of ${report.summary.interactions} passed${report.summary.notRun ? `, ${report.summary.notRun} not run` : ''} · ${report.summary.probeFailures} probe failure(s)`);
  if (!inventory.length) console.log('No inventory was given: only the generic probes ran. Designed interactions need one (interaction_check.mjs template).');
}
record('interaction check', { target, pass: !failed, summary: report.summary });
process.exit(failed ? 1 : 0);
