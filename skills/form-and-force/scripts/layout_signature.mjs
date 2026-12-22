#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The anti-clone check: is this page one of the kit's layouts, or one of your
// earlier projects, with other words, colours and typefaces?
//
// The kit's 15 compositions and 3 experiences are references to study. In 0.5.0
// one of them was pasted into every sketch, and the sites were polished and alike.
// Two signatures answer the question, and both ignore words, fonts and colours:
//
//   rendered   where the big type, the text and the pictures stand: the first
//              screens as a coarse raster, and the blocks in reading order with the
//              columns each one spans (which other words do not change). Strong
//              evidence; needs a browser. audit_page.mjs and sketch_board.mjs
//              measure it (LAYOUT_FACTS).
//   static     the nesting of the page's elements and the grid its styles declare,
//              read from the source. Weaker evidence: it finds a pasted or lightly
//              edited layout, not one rebuilt by eye.
//
// The thresholds were set on the kit's own pages, re-dressed and against each
// other (research/INSTRUMENT_CALIBRATION.md).
//
// Usage:
//   node layout_signature.mjs <page.html | project folder> [--json]   compare the source with the kit (static)
//   node layout_signature.mjs build      render the kit's pages and write layouts.json (maintainers; needs a browser)
//   node layout_signature.mjs check      is layouts.json current with the kit's pages?
// Exit: 0 nothing is a clone, 1 a clone (the layout is named), 2 usage.
// Zero dependencies; Node 18+.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sourceFiles } from './evidence.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT = path.resolve(HERE, '..', 'assets', 'kit');
const STORE = path.join(HERE, 'layouts.json');
export const COLS = 16, ROWS = 10, SCREENS = 3;
// What counts as a clone. Set by calibration, not by taste.
export const CLONE = { rendered: 0.72, renderedWarn: 0.64, static: 0.55, staticWarn: 0.35 };

// ---- rendered: runs in the page --------------------------------------------------
/* eslint-disable no-undef */
export const LAYOUT_FACTS = () => {
  const W = innerWidth, H = innerHeight, sy = scrollY, boxes = [], sizes = [];
  const visible = (el) => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden' || Number(c.opacity) < 0.05) return false; } return true; };
  const put = (k, r) => { const x = Math.max(0, r.left), y = r.top + sy, x2 = Math.min(W, r.right); if (x2 - x > 2 && r.height > 2 && y < H * 3 && y + r.height > 0) boxes.push([k, +(x / W).toFixed(4), +(y / H).toFixed(4), +((x2 - x) / W).toFixed(4), +(r.height / H).toFixed(4)]); };
  const texts = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(), i = 0; n && i < 4000; n = walk.nextNode(), i++) {
    const t = n.textContent.trim(), el = n.parentElement;
    if (!t || !el || el.closest('script,style,noscript,template,svg') || !visible(el)) continue;
    const size = parseFloat(getComputedStyle(el).fontSize);
    const range = document.createRange(); range.selectNodeContents(n);
    const rects = [...range.getClientRects()].slice(0, 60);
    if (rects.length) { texts.push([size, rects]); for (let k = 0; k < Math.min(400, t.length); k += 10) sizes.push(size); }
  }
  sizes.sort((a, b) => a - b);
  const body = sizes[Math.floor(sizes.length / 2)] || 16;
  for (const [size, rects] of texts) for (const r of rects) put(size >= Math.max(34, body * 2) ? 'd' : 't', r);
  for (const el of document.body.querySelectorAll('img,video,canvas,svg,iframe')) { const r = el.getBoundingClientRect(); if (r.width >= 64 && r.height >= 48 && visible(el) && !el.closest('picture svg')) put('m', r); }
  for (const el of [...document.body.querySelectorAll('*')].slice(0, 4000)) { const r = el.getBoundingClientRect(); if (r.width * r.height > W * H * 0.04 && /url\(/.test(getComputedStyle(el).backgroundImage) && visible(el)) put('m', r); }
  // The blocks themselves: each element that holds text or a picture, by its own box, so a longer sentence changes nothing.
  const seen = new Map();
  for (const n of [...document.body.querySelectorAll('*')].slice(0, 5000)) {
    if (n.closest('script,style,noscript,template') || (n.closest('svg') && n.tagName.toLowerCase() !== 'svg')) continue;
    const media = /^(img|video|canvas|svg|iframe)$/i.test(n.tagName);
    if (!media && ![...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue;
    let b = n; while (!media && b.parentElement && /^inline/.test(getComputedStyle(b).display) && b.parentElement !== document.body) b = b.parentElement;
    const r = b.getBoundingClientRect(), size = parseFloat(getComputedStyle(n).fontSize);
    if (r.width < (media ? 64 : 8) || r.height < (media ? 48 : 6) || r.top + sy >= H * 2 || r.bottom + sy <= 0 || !visible(b)) continue;
    const k = media ? 'm' : size >= Math.max(34, body * 2) ? 'd' : 't', old = seen.get(b);
    if (!old || (old[0] === 't' && k === 'd')) seen.set(b, [k, +(Math.max(0, r.left) / W).toFixed(3), +((r.top + sy) / H).toFixed(3), +(Math.min(W, r.right) / W).toFixed(3)]);
  }
  const blocks = [...seen.values()].filter((b) => b[3] > b[1]).sort((a, b) => Math.round(a[2] * 20) - Math.round(b[2] * 20) || a[1] - b[1]).slice(0, 80);
  return { viewport: `${W}x${H}`, boxes: boxes.slice(0, 900), blocks };
};
/* eslint-enable no-undef */

// Coverage of each cell by big type, text and pictures, for the first screens. One digit a cell, so it can be stored and read.
export function rasterOf(facts) {
  if (!facts || !Array.isArray(facts.boxes)) return null;
  const n = COLS * ROWS * SCREENS, grid = { d: new Float64Array(n), t: new Float64Array(n), m: new Float64Array(n) };
  for (const [k, x, y, w, h] of facts.boxes) {
    const g = grid[k]; if (!g) continue;
    const x1 = x * COLS, x2 = (x + w) * COLS, y1 = y * ROWS, y2 = (y + h) * ROWS;
    for (let r = Math.max(0, Math.floor(y1)); r < Math.min(ROWS * SCREENS, Math.ceil(y2)); r++) for (let c = Math.max(0, Math.floor(x1)); c < Math.min(COLS, Math.ceil(x2)); c++) {
      g[r * COLS + c] += Math.max(0, Math.min(c + 1, x2) - Math.max(c, x1)) * Math.max(0, Math.min(r + 1, y2) - Math.max(r, y1));
    }
  }
  return { ...Object.fromEntries(Object.entries(grid).map(([k, g]) => [k, [...g].map((v) => Math.min(9, Math.round(Math.min(1, v) * 9))).join('')])), b: (facts.blocks || []).map(([k, x, , x2]) => `${k}${Math.round(x * 48)}-${Math.round(x2 * 48)}`).join(' ') };
}
// Two reading orders aligned: a block meets a block of its own kind that spans nearly the same columns.
const blocksOf = (s) => String(s || '').split(' ').filter(Boolean).map((t) => { const m = /^([dtm])(\d+)-(\d+)$/.exec(t); return m && { k: m[1], a: Number(m[2]), z: Number(m[3]), w: m[1] === 't' ? 1 : 2.5 }; }).filter(Boolean);
function orderSimilarity(x, y) {
  const A = blocksOf(x), B = blocksOf(y);
  if (A.length < 3 || B.length < 3) return null;
  const meet = (p, q) => (p.k === q.k ? Math.max(0, 1 - (Math.abs(p.a - q.a) + Math.abs(p.z - q.z)) / 10) * Math.min(p.w, q.w) : 0);
  const d = Array.from({ length: A.length + 1 }, () => new Float64Array(B.length + 1));
  for (let i = 1; i <= A.length; i++) for (let j = 1; j <= B.length; j++) d[i][j] = Math.max(d[i - 1][j], d[i][j - 1], d[i - 1][j - 1] + meet(A[i - 1], B[j - 1]));
  const all = (l) => l.reduce((n, b) => n + b.w, 0);
  return (2 * d[A.length][B.length]) / (all(A) + all(B));
}

const soften = (s, from) => {   // a 3 by 3 average inside one screen, so a block that moved by a cell still meets itself
  const v = [...s.slice(from, from + COLS * ROWS)].map(Number), out = new Array(v.length);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { let a = 0, k = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const y = r + i, x = c + j; if (y >= 0 && y < ROWS && x >= 0 && x < COLS) { const w = i || j ? 1 : 2; a += v[y * COLS + x] * w; k += w; } } out[r * COLS + c] = a / k; }
  return out;
};
const overlap = (a, b) => { let lo = 0, hi = 0; for (let i = 0; i < a.length; i++) { lo += Math.min(a[i], b[i]); hi += Math.max(a[i], b[i]); } return hi ? lo / hi : null; };
const FILLED = 0.2;
const mass = (a) => a.reduce((x, y) => x + y, 0);
// How much two screens place the same kinds of thing in the same places, 0 to 1. Each kind counts by how much of the screens it takes.
function screenSimilarity(a, b, screen) {
  let sum = 0, weight = 0;
  for (const k of ['d', 't', 'm']) {
    const x = soften(a[k], screen * COLS * ROWS), y = soften(b[k], screen * COLS * ROWS), s = overlap(x, y);
    if (s === null) continue;
    // A picture that fills both screens stands nowhere in particular: the words on it say whether the layout is the same.
    const fills = k === 'm' && Math.min(mass(x), mass(y)) >= 0.9 * 9 * COLS * ROWS;
    const w = Math.sqrt(Math.max(mass(x), mass(y))) * (k === 't' ? 0.7 : 1) * (fills ? FILLED : 1);
    sum += s * w; weight += w;
  }
  return weight ? sum / weight : null;
}
export function rasterSimilarity(a, b) {
  if (!a || !b || !a.d || !b.d) return null;
  const fold = screenSimilarity(a, b, 0) ?? 0;
  const later = [1, 2].map((s) => screenSimilarity(a, b, s)).filter((x) => x !== null);
  const rest = later.length ? later.reduce((x, y) => x + y, 0) / later.length : null;
  const r2 = (v) => (v === null ? null : Number(v.toFixed(2)));
  const order = orderSimilarity(a.b, b.b);
  // The order of blocks survives other words, the raster survives other markup: the stronger one leads, and the other has to agree a little.
  const score = order === null ? fold : Math.max(fold, order) * 0.75 + Math.min(fold, order) * 0.25;
  return { score: r2(score), fold: r2(fold), order: r2(order), rest: r2(rest) };
}

let LAYOUTS = null;
export function kitLayouts() {
  if (!LAYOUTS) { try { LAYOUTS = JSON.parse(fs.readFileSync(STORE, 'utf8')); } catch { LAYOUTS = { version: 1, layouts: [] }; } }
  return LAYOUTS.layouts;
}
// The closest layouts to a rendered page: the kit's, then whatever else is passed ({ id, kind, raster }).
export function nearestRendered(raster, others = []) {
  if (!raster) return [];
  return [...kitLayouts(), ...others].map((l) => ({ id: l.id, kind: l.kind, at: l.at || null, ...rasterSimilarity(raster, l.raster) })).filter((x) => Number.isFinite(x.score)).sort((a, b) => b.score - a.score);
}

// ---- static: from the source ----------------------------------------------------------
const INLINE = new Set(['a', 'abbr', 'b', 'br', 'code', 'em', 'i', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'mark', 'wbr', 'source', 'link', 'meta']);
const PLACES = new Set(['grid-template-columns', 'grid-template-rows', 'grid-template-areas', 'grid-template', 'grid-area', 'grid-column', 'grid-row', 'grid-column-start', 'grid-column-end', 'grid-auto-flow', 'columns', 'column-count', 'aspect-ratio', 'inset', 'top', 'left', 'right', 'bottom', 'width', 'height', 'min-height', 'max-width', 'margin', 'padding', 'transform', 'writing-mode', 'justify-self', 'align-self', 'position']);
const strip = (html) => String(html).replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ');
function shingles(html) {
  const body = strip(html).replace(/<style\b[\s\S]*?<\/style>/gi, ' ').replace(/<svg\b[\s\S]*?<\/svg>/gi, '<svg></svg>').replace(/^[\s\S]*?<body[^>]*>/i, '');
  const seq = [];
  for (const m of body.matchAll(/<(\/?)([a-zA-Z][\w-]*)(?:"[^"]*"|'[^']*'|[^"'>])*>/g)) { const t = m[2].toLowerCase(); if (!INLINE.has(t) && !['body', 'html', 'main'].includes(t)) seq.push((m[1] ? '/' : '') + t); }
  const out = new Map();
  for (let i = 0; i + 6 <= seq.length; i++) { const k = seq.slice(i, i + 6).join(' '); out.set(k, (out.get(k) || 0) + 1); }
  return out;
}
function placements(css) {
  const out = new Set();
  for (const m of String(css).replace(/\/\*[\s\S]*?\*\//g, ' ').matchAll(/(?:^|[;{\s])([a-z-]+)\s*:\s*([^;{}]+)(?=[;}]|$)/g)) {
    if (!PLACES.has(m[1])) continue;
    const v = m[2].trim().replace(/\s*!important/, '').replace(/\s+/g, ' ').replace(/\s*\/\s*/g, '/').toLowerCase();
    if (/\d|"|'/.test(v) && !/^(?:0|0px|100%|100svh|100vh|auto|1|none|1\/-1)$/.test(v)) out.add(`${m[1]}:${v}`);
  }
  return out;
}
export function staticSignature(text) {
  const html = String(text);
  const css = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].filter((m) => !/<style[^>]*data-ff-demo/.test(m[0])).map((m) => m[1]).join('\n') + '\n' + [...html.matchAll(/style="([^"]*)"/g)].map((m) => `{${m[1]}}`).join('\n')
    + (/<[a-z]/i.test(html) ? '' : html);
  const residue = [...new Set([...html.matchAll(/data-ff-(?:composition|section|experience)=\\?["']([\w-]+)/g)].map((m) => m[1]))];
  return { shingles: shingles(html), places: placements(css), residue };
}
let KIT_STATIC = null;
function kitStatic() {
  if (KIT_STATIC) return KIT_STATIC;
  const list = [];
  for (const [folder, kind] of [['compositions', 'composition'], ['experiences', 'experience']]) {
    let names = []; try { names = fs.readdirSync(path.join(KIT, folder)); } catch { /* a copy of the scripts without the kit */ }
    for (const n of names.filter((x) => x.endsWith('.html')).sort()) list.push({ id: n.replace(/\.html$/, ''), kind, file: path.join(KIT, folder, n), ...staticSignature(fs.readFileSync(path.join(KIT, folder, n), 'utf8')) });
  }
  // A placement most layouts share says nothing about which one this is.
  const seen = new Map(); for (const l of list) for (const p of l.places) seen.set(p, (seen.get(p) || 0) + 1);
  for (const l of list) l.places = new Set([...l.places].filter((p) => seen.get(p) <= 2));
  // The sections, too, by their source alone: they are pasted into a page and not worn by it, so where a page stands says nothing.
  // They are held against each other, so that the measure of the layouts stays as it was calibrated.
  const parts = []; let names = []; try { names = fs.readdirSync(path.join(KIT, 'sections')); } catch { /* as above */ }
  for (const n of names.filter((x) => x.endsWith('.html')).sort()) parts.push({ id: n.replace(/\.html$/, ''), kind: 'section', file: path.join(KIT, 'sections', n), ...staticSignature(fs.readFileSync(path.join(KIT, 'sections', n), 'utf8')) });
  const met = new Map(); for (const l of parts) for (const x of l.places) met.set(x, (met.get(x) || 0) + 1);
  for (const l of parts) l.places = new Set([...l.places].filter((x) => met.get(x) <= 1 && !seen.has(x)));
  return (KIT_STATIC = [...list, ...parts]);
}
const share = (A, B) => { let n = 0; for (const k of A.keys()) if (B.has(k)) n++; return A.size ? n / A.size : 0; };   // how much of A is in B
export function nearestStatic(sig, others = []) {
  return [...kitStatic(), ...others].map((l) => {
    const nesting = share(l.shingles, sig.shingles), grid = share(l.places, sig.places);
    return { id: l.id, kind: l.kind, nesting: Number(nesting.toFixed(2)), grid: Number(grid.toFixed(2)), score: Number((0.4 * nesting + 0.6 * grid).toFixed(2)), residue: sig.residue.includes(l.id) };
  }).sort((a, b) => Number(b.residue) - Number(a.residue) || b.score - a.score);
}
// A page or a project folder: every page in it, each with the styles beside it.
export function staticClone(target) {
  const st = fs.statSync(target);
  const files = st.isDirectory() ? sourceFiles(target) : [target];
  const text = files.map((f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } });
  const css = files.map((f, i) => (/\.(?:css|scss|sass|less)$/i.test(f) ? `<style>${text[i]}</style>` : '')).join('\n');
  const sig = staticSignature(text.filter((_, i) => !/\.(?:css|scss|sass|less)$/i.test(files[i])).join('\n') + css);
  const best = nearestStatic(sig)[0] || null;
  if (!best) return { status: 'NOT RUN', best: null };
  const status = best.residue || best.score >= CLONE.static ? 'CLONE' : best.score >= CLONE.staticWarn ? 'CLOSE' : 'CLEAR';
  return { status, best, text: status === 'CLEAR' ? `the source shares ${Math.round(best.score * 100)}% of its closest kit layout (${best.id}); a pasted one shares ${Math.round(CLONE.static * 100)}% or more`
    : `the page is the kit's ${best.kind} "${best.id}"${best.residue ? ' (its data attribute is still in the source)' : ''}: ${Math.round(best.nesting * 100)}% of its nesting and ${Math.round(best.grid * 100)}% of its grid are here. The kit is there to study, not markup to paste: draw this page's own structure from its idea.` };
}
export function renderedClone(raster, others = []) {
  const near = nearestRendered(raster, others), best = near[0] || null;
  if (!best) return { status: 'NOT RUN', best: null, text: 'no layout facts' };
  const status = best.score >= CLONE.rendered ? 'CLONE' : best.score >= CLONE.renderedWarn ? 'CLOSE' : 'CLEAR';
  const name = best.kind === 'project' ? `the project of ${best.at}` : `the kit's ${best.kind} "${best.id}"`;
  return { status, best, text: status === 'CLEAR' ? `closest layout: ${name}, similarity ${best.score}` : `the page stands where ${name} stands (similarity ${best.score}: ${Math.round(best.fold * 100)}% of the first screen in the same places${best.order !== null ? `, ${Math.round(best.order * 100)}% of the blocks in the same order and columns` : ''}). ${best.kind === 'project' ? 'Your last project is taken.' : 'The kit is there to study, not layouts to wear.'} Draw this page's own structure from its idea.` };
}

// ---- the store ---------------------------------------------------------------------------
const hashOf = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 12);
export const storeStale = () => { const have = new Map(kitLayouts().map((l) => [l.id, l.source])); return kitStatic().filter((l) => l.kind !== 'section' && have.get(l.id) !== hashOf(l.file)).map((l) => l.id); };
async function build() {
  const { launch, serve, sleep } = await import('./browser.mjs');
  const browser = await launch('layout_signature');
  const site = await serve(KIT);
  const layouts = [];
  for (const l of kitStatic().filter((x) => x.kind !== 'section')) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(`${site.origin}/${path.relative(KIT, l.file).split(path.sep).join('/')}`, { waitUntil: 'load', timeout: 45000 });
    await page.evaluate(() => document.fonts.ready); await sleep(700);
    layouts.push({ id: l.id, kind: l.kind, source: hashOf(l.file), raster: rasterOf(await page.evaluate(LAYOUT_FACTS)) });
    await ctx.close();
  }
  await browser.close(); await site.close();
  fs.writeFileSync(STORE, `{\n "version": 1,\n "about": "Where big type (d), text (t) and pictures (m) stand on the first ${SCREENS} screens of each kit layout at 1440 by 900, ${COLS} by ${ROWS} cells a screen, 0 to 9. Written by layout_signature.mjs build.",\n "layouts": [\n${layouts.map((l) => '  ' + JSON.stringify(l)).join(',\n')}\n ]\n}\n`);
  console.log(`layouts.json: ${layouts.length} layouts`);
}

async function main(argv) {
  const cmd = argv[0];
  if (!cmd || cmd === '-h' || cmd === '--help') {
    const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
    console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    return cmd ? 0 : 2;
  }
  if (cmd === 'build') { await build(); return 0; }
  if (cmd === 'check') { const s = storeStale(); console.log(s.length ? `layouts.json is out of date for: ${s.join(', ')}. Run: node layout_signature.mjs build` : `layouts.json is current (${kitLayouts().length} layouts)`); return s.length ? 1 : 0; }
  if (!fs.existsSync(cmd)) { console.error(`layout_signature: no such file or folder: ${cmd}`); return 2; }
  const r = staticClone(cmd);
  if (argv.includes('--json')) console.log(JSON.stringify(r, null, 2)); else console.log(`LAYOUT (from the source, weaker evidence): ${r.status}. ${r.text || ''}`);
  return r.status === 'CLONE' ? 1 : 0;
}
if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) process.exit(await main(process.argv.slice(2)));
