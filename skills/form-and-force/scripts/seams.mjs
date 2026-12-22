#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The built page, held to its score (references/flow.md §9): how long each act really runs, where the scroll passes
// nothing, and every seam side by side, at 1440 and at 390. Then the one finishing hand writes down what it made one,
// and what it took out.
//
// Usage:
//   node seams.mjs <url|file> [--out <dir>] [--json]   seams.jpg, seams-phone.jpg and seams.json; starts
//                                                      .ff/integration.json with a line for each seam
//   node seams.mjs finish [--json]                     .ff/integration.json: one finish, one motion, one type; every
//                                                      seam looked at; something removed, and really gone
//
// An act that runs past its cap, or half as long again as planned, a screen and a half in which nothing changes, and
// acts out of order are named. Exit: 0 it holds · 1 it does not · 2 cannot run.
// Playwright is resolved as in audit_page.mjs. Zero other dependencies; Node 18+.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dataUri, launch, openTarget, renderHtml, esc } from './browser.mjs';
import { waitStill } from './page_probes.mjs';
import { said } from './concept.mjs';
import { latest, loadEvidence, outDir, record, sourceFiles, sourceState } from './evidence.mjs';
import { optionError } from './input.mjs';
import { VAGUE } from './jurors.mjs';
import { loadBuild, readJson, seamsOf, shapeDigest, VOCAB } from './score.mjs';

const argv = process.argv.slice(2), flag = (n) => argv.includes('--' + n), opt = (n) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null; };
class Stop extends Error { constructor(m, code = 1) { super(m); this.code = code; } }
const list = (v) => (Array.isArray(v) ? v : []), WIDTHS = [[1440, 900], [390, 844]], round = (n) => Math.round(n * 10) / 10;

// Where each act stands on the page, with the room a pin takes.
const ACTS = () => { const h = innerHeight; return { height: document.documentElement.scrollHeight, view: h, finishes: document.querySelectorAll('[data-finish]').length, wide: document.documentElement.scrollWidth > innerWidth + 1, acts: [...document.querySelectorAll('[data-act]')].map((el) => { const box = el.parentElement && el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el, r = box.getBoundingClientRect(); return { id: el.dataset.act, top: r.top + scrollY, height: r.height, failed: el.classList.contains('ff-act-failed') }; }) }; };
// Small grey copies: how much is on a screen, and how much changed since the one before.
const CHANGE = async (uris) => {
  const grey = async (u) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = 72; c.height = 45; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 72, 45); const d = g.getImageData(0, 0, 72, 45).data; return Array.from({ length: 72 * 45 }, (_, i) => 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]); };
  const all = []; for (const u of uris) all.push(await grey(u));
  return all.map((a, i) => { const m = a.reduce((x, y) => x + y, 0) / a.length, before = all[i - 1]; return { ink: Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length), change: before ? a.reduce((x, y, j) => x + Math.abs(y - before[j]), 0) / a.length : 99 }; });
};
// Runs of samples in which there is nothing, or nothing happens. steps: [{ at (in screens), ink, change }], half a screen apart.
export function holes(steps, { least = 1.5 } = {}) {
  const out = []; let from = null, kind = null;
  const end = (at) => { const to = kind === 'still' ? at - 0.5 : at; if (from !== null && to - from >= least - 1e-9) out.push({ from: round(from), to: round(to), kind }); from = null; };
  steps.forEach((s, i) => { const k = s.ink < 3 ? 'empty' : i && s.change < 0.8 ? 'still' : null; if (k !== kind || !k) { end(s.at); kind = k; if (k) from = k === 'still' ? steps[i - 1].at : s.at; } });
  if (steps.length) end(steps[steps.length - 1].at + 0.5); return out;
}
// Lengths against the score. planned: flow.acts; built: [{ id, screens }].
export function lengths(flow, built) {
  const L = VOCAB.lengths, sig = flow.signature || {}, out = [];
  for (const a of list(flow.acts)) {
    const b = built.find((x) => x.id === a.id); if (!b) { out.push(`${a.id} is not on the page (data-act="${a.id}")`); continue; }
    const cap = a.id === sig.act || a.id === (sig.returns || {}).act ? L.signature : L[a.role] || 2;
    if (b.screens > cap + 0.25 && !said(a.long, 5)) out.push(`${a.id} runs ${b.screens} screens; ${cap} at most for what it does, or "long" in the score says what fills them`);
    else if (b.screens > Math.max(1, Number(a.screens) || 1) * 1.5 + 0.25) out.push(`${a.id} runs ${b.screens} screens and was planned at ${a.screens}`);
  }
  const want = list(flow.acts).map((a) => a.id).filter((id) => built.some((b) => b.id === id)), is = built.map((b) => b.id).filter((id) => want.includes(id)); if (want.join() !== is.join()) out.push(`the acts stand in the order ${is.join(', ')}; the score says ${want.join(', ')}`);
  return out;
}
const sheet = (rows, width) => `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:18px;background:#6d6d6d;color:#fff;font:15px/1.35 system-ui,sans-serif;display:inline-block}h2{font-size:16px;margin:0 0 6px;max-width:${width > 700 ? 1600 : 900}px}.r{display:flex;gap:10px;margin:0 0 20px}img{display:block;width:${width > 700 ? 540 : 250}px}</style>${rows.map((r) => `<h2>${esc(r.title)}</h2><div class="r">${r.shots.map((f) => `<img src="${dataUri(f)}">`).join('')}</div>`).join('')}`;

async function measure() {
  const b = loadBuild(), target = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--out'); if (!b.flow) throw new Stop('no score here to hold the page to: node flow.mjs init', 2);
  if (!target) throw new Stop('which page? node seams.mjs <page.html | URL>', 2);
  const out = opt('out') ? path.resolve(opt('out')) : outDir('seams', 'page', b.dir), seams = seamsOf(b.flow), widths = {}, faults = []; fs.mkdirSync(path.join(out, 'shots'), { recursive: true });
  const site = await openTarget(target), browser = await launch('seams');
  try {
    await Promise.all(WIDTHS.map(async ([w, h]) => {
      const phone = w < 700, ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true, isMobile: true } : {}) }), page = await ctx.newPage(), broken = new Set(); page.on('pageerror', (e) => broken.add(String(e.message).split('\n')[0].slice(0, 140)));
      const went = await page.goto(site.url, { waitUntil: 'load', timeout: 30000 }).catch((e) => { throw new Stop(`cannot open ${target}: ${e.message.split('\n')[0]}`, 2); }); if (went && went.status() >= 400) throw new Stop(`${target} answers ${went.status()}`, 2);
      await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1500);
      const go = async (y, ms = 260) => { await page.evaluate((t) => scrollTo({ top: t, behavior: 'instant' }), y); await page.waitForTimeout(ms); };
      const total = await page.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < total; y += h) await go(y, 90);   // so that what is loaded late has its height
      await go(0, 200); const m = await page.evaluate(ACTS), acts = m.acts.map((a) => ({ id: a.id, screens: round(a.height / m.view), failed: a.failed })), end = m.height - m.view, steps = [];
      const pics = []; for (let y = 0, i = 0; y <= end + 1 && i < 90; y += h / 2, i++) { await go(y); steps.push(y / h); pics.push(`data:image/jpeg;base64,${(await page.screenshot({ type: 'jpeg', quality: 40 })).toString('base64')}`); }
      const blank = await browser.newPage(), seen = await blank.evaluate(CHANGE, pics); await blank.close();
      const nothing = holes(seen.map((s, i) => ({ at: steps[i], ...s }))), where = (at) => { const a = [...m.acts].reverse().find((x) => x.top / m.view <= at + 0.01); return a ? a.id : 'the top'; };
      const rows = []; for (const s of seams) { const next = m.acts.find((a) => a.id === s.to); if (!next) continue; const shots = []; for (const [i, back] of [0.95, 0.5, 0].entries()) { const f = path.join(out, 'shots', `${s.id}-${w}-${i + 1}.jpg`); await go(Math.min(end, Math.max(0, next.top - back * h)), 300); await waitStill(page); await page.screenshot({ path: f, type: 'jpeg', quality: 78 }); shots.push(f); } rows.push({ title: `${s.from} → ${s.to}, ${s.by}. ${s.how}`, shots }); }
      const board = path.join(out, phone ? 'seams-phone.jpg' : 'seams.jpg'); if (rows.length) await renderHtml(browser, sheet(rows, w), board, { quality: 80, maxSide: 9000 });
      widths[w] = { acts, screens: round(m.height / m.view), holes: nothing.map((x) => ({ ...x, act: where(x.from) })), finishes: m.finishes, wide: m.wide, board };
      for (const f of lengths(b.flow, acts)) faults.push(`at ${w}: ${f}`);
      for (const a of acts) if (a.failed) faults.push(`at ${w}: ${a.id} failed to start`);
      for (const x of nothing) faults.push(`at ${w}: from screen ${x.from} to ${x.to} (${where(x.from)}) ${x.kind === 'empty' ? 'there is nothing' : 'the scroll moves and nothing changes'}`);
      for (const e of broken) faults.push(`at ${w}: a script failed: ${e}`);
      if (m.wide) faults.push(`at ${w}: wider than the screen`); await ctx.close();
    }));
  } finally { await browser.close(); if (site.close) await site.close(); }
  const f = widths[1440].finishes; if (f !== 1) faults.push(`${f} elements carry data-finish; the grain, grade and light of the page are one layer, on one element`);
  faults.sort(); const report = path.join(out, 'seams.json'), result = { version: 1, target, at: new Date().toISOString(), widths, faults }; fs.writeFileSync(report, JSON.stringify(result, null, 2) + '\n');
  record('seams', { pass: !faults.length, faults: faults.slice(0, 12), seams: seams.length, shape: shapeDigest(b.flow), report }, b.dir);
  const note = path.join(b.dir, '.ff', 'integration.json'); if (!fs.existsSync(note)) fs.writeFileSync(note, JSON.stringify(blank(b.flow), null, 2) + '\n');
  if (flag('json')) console.log(JSON.stringify(result, null, 2));
  else { for (const [w, x] of Object.entries(widths).reverse()) console.log(`  ${w}: ${x.screens} screens · ${x.acts.map((a) => `${a.id} ${a.screens}`).join(' · ')}`); for (const x of faults) console.log(`  x ${x}`); console.log(`SEAMS: ${faults.length ? `${faults.length} thing(s) to put right` : 'every act keeps its length, and nothing is empty'}. Look at ${widths[1440].board} and ${widths[390].board}, one seam at a time, and write what you see in .ff/integration.json. Then: node seams.mjs finish`); }
  return faults.length ? 1 : 0;
}

export const blank = (flow) => ({ finish: { what: '<the one layer over the whole page: grain, grade, light>', where: '[data-finish]' }, motion: { what: '<the curves and durations the page has left, and what each is for>' }, type: { what: '<the sizes and faces the page has left, and what each is for>' }, seams: seamsOf(flow).map((s) => ({ seam: s.id, holds: null, seen: '<what the three pictures show, wide and narrow>', changed: '<what you changed, or nothing>' })), removed: [{ what: '<what this pass took out>', gone: '<its selector, or a piece of its text>', because: '<what is better without it>' }] });
const has = (text, w) => (/^[.#[][\w-]/.test(w) ? new RegExp(`(?<![\\w-])${w.replace(/^[.#[]/, '').replace(/\]$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`).test(text) : text.replace(/\s+/g, ' ').includes(w.replace(/\s+/g, ' ')));
export function checkIntegration(doc, flow, text, joined = null) {
  const out = [], ok = (v, n) => said(v, n) && !VAGUE.test(v);
  for (const k of ['finish', 'motion', 'type']) if (!ok((doc[k] || {}).what, 6)) out.push(`${k}.what: what is one now across the whole page`);
  for (const s of seamsOf(flow)) { const x = list(doc.seams).find((y) => y && y.seam === s.id); if (!x || !ok(x.seen, 5)) out.push(`${s.id}: what the pictures of this seam show`); else if (x.holds !== true) out.push(`${s.id}: does not hold yet`); }
  const gone = list(doc.removed).filter((x) => x && said(x.what, 2)); if (!gone.length) out.push('removed: the pass takes something out');
  for (const x of gone) { if (!said(x.gone, 1)) out.push(`removed "${x.what}": gone names it, so that the check can look`); else if (has(text, x.gone.trim())) out.push(`removed "${x.what}": ${x.gone} is still in the source`); else if (joined && !has(joined, x.gone.trim())) out.push(`removed "${x.what}": ${x.gone} was never on the page that was joined (.ff/assembled/)`); if (!said(x.because, 4)) out.push(`removed "${x.what}": because`); }
  return out;
}
const joinedText = (dir) => { const at = path.join(dir, '.ff', 'assembled'); if (!fs.existsSync(at)) return null; const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [fs.readFileSync(path.join(d, e.name), 'utf8')])); return walk(at).join('\n'); };
function finish() {
  const b = loadBuild(); if (!b.flow) throw new Stop('no score here: node flow.mjs init', 2);
  const doc = readJson(path.join(b.dir, '.ff', 'integration.json')); if (!doc) throw new Stop('.ff/integration.json is not there yet: node seams.mjs <url> starts it', 2);
  const seen = latest(loadEvidence(b.dir), 'seams'), now = sourceState(b.dir).digest, out = checkIntegration(doc, b.flow, sourceFiles(b.dir).map((f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } }).join('\n'), joinedText(b.dir));
  if (!seen) out.unshift('the built page was never laid out: node seams.mjs <url>'); else if (seen.source !== now) out.unshift('the page changed since its seams were laid out: node seams.mjs <url>'); else if (!seen.pass) out.unshift(`still open from the last look: ${list(seen.faults).slice(0, 3).join('; ')}`);
  record('integration', { pass: !out.length, removed: list(doc.removed).length, shape: shapeDigest(b.flow) }, b.dir);
  if (flag('json')) console.log(JSON.stringify({ status: out.length ? 'FAIL' : 'PASS', open: out }, null, 2)); else { for (const x of out) console.log(`  x ${x}`); console.log(`ONE HAND: ${out.length ? 'not yet' : 'one finish, one motion, one type, every seam looked at, and something taken out. Next: the floor, then the taste review'}`); }
  return out.length ? 1 : 0;
}

async function main() {
  const cmd = argv[0];
  if (!cmd || ['-h', '--help', 'help'].includes(cmd) || flag('help')) { const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2); console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); return cmd ? 0 : 2; }
  const wrong = optionError(argv, { values: ['out'], flags: ['json'] }); if (wrong) throw new Stop(wrong, 2);
  return cmd === 'finish' ? finish() : measure();
}
if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) {
  try { process.exitCode = await main(); } catch (e) { if (!(e instanceof Stop)) throw e; console.error('seams: ' + e.message); process.exitCode = e.code; }
}
