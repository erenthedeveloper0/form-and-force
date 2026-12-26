// SPDX-License-Identifier: MIT
// How the parts of a page follow each other. A page photographed screen by screen shows its sections and hides what happens
// between them, so look.mjs also films every join, from the moment the next edge comes up at the foot of the screen until it
// has gone over the top, and every scene that is held while the reader scrolls. A library: it has no command of its own.

import fs from 'node:fs';
import path from 'node:path';
import { dataUri, sleep } from './browser.mjs';
import { sheet } from './film.mjs';
import { waitSettled } from './page_probes.mjs';

// The pieces a page is made of, from the top: { label, top, h, held }. Wrappers are opened until what is inside them is as
// large as a section. The elements stay on window for CROSSING. Runs in the page.
export const BLOCKS = () => {
  const vh = innerHeight, box = (e) => { const r = e.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height, w: r.width }; };
  const flow = (e) => { const c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && !/fixed|absolute/.test(c.position) && box(e).h > 40 && box(e).w > innerWidth * 0.5; };
  const deep = (e, n) => [...e.children].flatMap((c) => [c, ...(n > 1 ? deep(c, n - 1) : [])]);
  const holds = (e) => box(e).h > vh * 1.5 && (e.classList.contains('pin-spacer') || deep(e, 3).some((c) => getComputedStyle(c).position === 'sticky' && box(c).h > vh * 0.5 || c.classList.contains('pin-spacer')));
  let list = [...document.body.children].filter(flow);
  for (let n = 0; n < 6; n++) {
    const next = list.flatMap((e) => {
      if (/^(section|article|header|footer)$/i.test(e.tagName) || e.dataset.ff || e.classList.contains('pin-spacer')) return [e];
      // A picture that sticks over several sections is not a section of its own.
      const kids = [...e.children].filter((k) => flow(k) && !(getComputedStyle(k).position === 'sticky' && !(k.innerText || '').trim())), h = box(e).h, large = kids.filter((k) => box(k).h > vh * 0.4);
      if (h < vh * 1.3 || (holds(e) && large.length < 2)) return [e];
      return large.reduce((a, k) => a + box(k).h, 0) > h * 0.7 && (large.length > 1 || kids.length === 1) ? kids : [e];
    });
    if (next.length === list.length && next.every((e, i) => e === list[i])) break; list = next;
  }
  // Where a sticking section lives, and not where it sticks just now. A stage and the empty stretch it is held over are one scene.
  const sticks = (e) => getComputedStyle(e).position === 'sticky', bare = (e) => !(e.innerText || '').trim() && !e.matches('img,video,canvas,svg,iframe') && !e.querySelector('img,video,canvas,svg,iframe') && getComputedStyle(e).backgroundImage === 'none';
  const place = (e) => { if (!sticks(e)) return box(e); const was = e.style.position; e.style.position = 'static'; const b = box(e); e.style.position = was; return b; };
  const parts = [];
  for (const e of list.filter((x) => box(x).h > vh * 0.25)) { const last = parts.at(-1), b = place(e); if (last && bare(e) && sticks(last.e)) { last.h += b.h; last.held = last.h > vh * 1.5; } else parts.push({ e, top: b.top, h: b.h, held: holds(e) }); }
  window.__ffBlocks = parts.map((p) => p.e);
  const label = (e) => { const own = e.classList.contains('pin-spacer') ? e.firstElementChild || e : e, h = own.querySelector('h1,h2,h3'); return (own.id || own.getAttribute('aria-label') || (h && h.innerText) || (typeof own.className === 'string' && own.className.split(/\s+/)[0]) || own.tagName.toLowerCase()).replace(/\s+/g, ' ').trim().slice(0, 18).trim(); };
  return parts.map((p) => ({ label: label(p.e), top: Math.round(p.top), h: Math.round(p.h), held: p.held }));
};

// What belongs to both sides of the join above block i, while its edge is on the screen. Runs in the page.
export const CROSSING = (i) => {
  const [a, b] = [window.__ffBlocks[i - 1], window.__ffBlocks[i]], ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), y = rb.top, W = innerWidth, H = innerHeight, by = [];
  // What is left of an element after everything above it has cut it.
  const left = (e) => {
    const r = e.getBoundingClientRect(), v = { top: r.top, bottom: r.bottom, width: r.width }, own = getComputedStyle(e).clipPath.match(/^inset\(([^)]*?)(?: round .*)?\)$/);
    if (own) { const q = own[1].trim().split(/\s+/), px = (n, of) => (/%$/.test(n) ? (parseFloat(n) / 100) * of : parseFloat(n) || 0), at = (i) => q[i] ?? q[i - 2] ?? q[0]; v.top += px(at(0), r.height); v.bottom -= px(at(2), r.height); v.width -= px(at(1), r.width) + px(at(3), r.width); }
    for (let n = e.parentElement; n && n !== document.body && getComputedStyle(e).position !== 'fixed'; n = n.parentElement) { const c = getComputedStyle(n); if (c.overflowY !== 'visible' || c.clipPath !== 'none') { const q = n.getBoundingClientRect(); v.top = Math.max(v.top, q.top); v.bottom = Math.min(v.bottom, q.bottom); } }
    v.height = Math.max(0, v.bottom - v.top); return v;
  };
  for (const e of document.body.querySelectorAll('img,video,canvas,svg:not(svg svg),h1,h2,h3,figure,div,p')) {
    const r = left(e); if (r.top > y - 12 || r.bottom < y + 12 || r.width * Math.min(r.height, H) < W * H * 0.02 || e.contains(a) || e.contains(b) || e.contains(document.querySelector('main'))) continue;
    const c = getComputedStyle(e), thing = /^(img|video|canvas|svg|h1|h2|h3)$/i.test(e.tagName);
    if (c.visibility === 'hidden' || +c.opacity < 0.1 || (!thing && !/url\(/.test(c.backgroundImage))) continue;
    if (a.contains(e) && r.bottom <= ra.bottom + 2 && ra.bottom > y + 24) continue;   // inside the block that is being covered
    by.push(e.tagName.toLowerCase() + (e.id ? `#${e.id}` : typeof e.className === 'string' && e.className.trim() ? `.${e.className.trim().split(/\s+/)[0]}` : ''));
  }
  return { y: Math.round(y), over: ra.bottom - y > 24, by: [...new Set(by)].slice(0, 2) };
};

const SHIFTS = () => { window.__ffShift = { sum: 0, by: {} }; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (e.hadRecentInput || !window.__ffShift.on) continue; window.__ffShift.sum += e.value; for (const s of e.sources || []) { const n = s.node && s.node.nodeType === 1 ? s.node : s.node?.parentElement; if (n) { const k = n.tagName.toLowerCase() + (n.id ? `#${n.id}` : typeof n.className === 'string' && n.className ? `.${n.className.trim().split(/\s+/)[0]}` : ''); window.__ffShift.by[k] = (window.__ffShift.by[k] || 0) + e.value; } } } }).observe({ type: 'layout-shift', buffered: true }); } catch { /* not this browser */ } };

// How much of the width shows an edge at the join, and how far a held scene stands still: both read from the pictures.
const READ_FRAMES = async ({ edges, holds }) => {
  const read = async (src, w) => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = w || im.width; c.height = w ? Math.round((im.height / im.width) * w) : im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height); return { x, w: c.width, h: c.height }; };
  const out = { cut: [], still: [] };
  for (const e of edges) {
    if (!e) { out.cut.push(null); continue; }
    const p = await read(e.src), up = Math.max(0, e.y - 7), down = Math.min(p.h - 1, e.y + 6), a = p.x.getImageData(0, up, p.w, 1).data, b = p.x.getImageData(0, down, p.w, 1).data; let n = 0, far = 0;
    for (let i = 0; i < p.w * 4; i += 32) { n++; if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 36) far++; }
    out.cut.push(far / n);
  }
  for (const row of holds) {
    let last = null; const same = [];
    for (const src of row) { const p = await read(src, 96), d = p.x.getImageData(0, 0, p.w, p.h).data; if (last) { let far = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - last[i]) + Math.abs(d[i + 1] - last[i + 1]) + Math.abs(d[i + 2] - last[i + 2]) > 30) far++; same.push(far / (d.length / 4) < 0.004); } last = d; }
    out.still.push(same);
  }
  return out;
};

export async function filmJoins(browser, url, out, { size, phone = false, name = 'scroll' } = {}) {
  const ctx = await browser.newContext({ viewport: size, hasTouch: phone, isMobile: phone }), page = await ctx.newPage(), vh = size.height, dir = path.join(out, name), asks = [], faults = [];
  try {
    await page.addInitScript(SHIFTS); await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))])); await sleep(1500); await waitSettled(page, 3500);
    await page.mouse.move(size.width / 2, vh * 0.6);
    const at = () => page.evaluate(() => scrollY);
    // Down like a wheel, so that a smooth-scroll library, a pin and a scrub all take part, and near enough to the place.
    const go = async (y) => { for (let t = 0; t < 3; t++) { let left = y - (await at()); if (Math.abs(left) < 10) return; while (Math.abs(left) > 1) { const d = Math.sign(left) * Math.min(Math.abs(left), vh * 0.3); await page.mouse.wheel(0, d); left -= d; await sleep(22); } for (let k = 0, was = -1; k < 14; k++) { const now = await at(); if (Math.abs(now - was) < 1) break; was = now; await sleep(55); } } };
    await go(await page.evaluate(() => document.documentElement.scrollHeight)); await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await sleep(500);   // once through: what is lazy has its size now
    const blocks = await page.evaluate(BLOCKS); if (blocks.length < 2) return { files: [], blocks, joins: [], asks, faults, missed: 'The page is one piece: no joins between sections were found to film.' };
    await page.evaluate(() => { if (window.__ffShift) window.__ffShift.on = true; });
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), strips = [], joins = [], holds = [];
    const frame = async (y, label) => { await go(Math.max(0, Math.min(end, y))); await sleep(130); const file = path.join(dir, `${String(strips.length + 1).padStart(2, '0')}-${label}.jpg`); await page.screenshot({ path: file, type: 'jpeg', quality: 72, scale: 'css', timeout: 15000 }); return file; };
    for (const [i, b] of blocks.entries()) {
      if (i && joins.length < 11) {
        const frames = [], join = { from: blocks[i - 1].label, to: b.label, edge: null }; let k = 0;
        for (const p of [0.92, 0.7, 0.45, 0.2, -0.04]) {
          const y = b.top - vh * p, file = await frame(y, String.fromCharCode(97 + k)); frames.push({ n: ['', '', 'half way', '', 'it has gone'][k++], file });
          if (p === 0.45) { const c = await page.evaluate(CROSSING, i); Object.assign(join, c); if (c.y > 20 && c.y < vh - 20) join.edge = { src: dataUri(file), y: c.y }; }
          if (y > end) break;
        }
        joins.push(join); strips.push({ label: `${join.from} → ${join.to}`, frames });
      }
      if (b.held && holds.length < 5) {
        const frames = [], far = b.h - vh, n = far > vh * 5 ? 10 : 5; for (let k = 0; k < n; k++) frames.push({ n: `${Math.round((k / (n - 1)) * 100)}%`, file: await frame(b.top + (far * k) / (n - 1), String.fromCharCode(97 + k)) });
        holds.push({ label: b.label, step: far / (n - 1) / vh, frames: frames.map((f) => dataUri(f.file)) }); for (let k = 0; k < n; k += 5) strips.push({ label: `held: ${b.label}${k ? ', and on' : ''}`, frames: frames.slice(k, k + 5) });
      }
    }
    const reader = await ctx.newPage(), seen = await reader.evaluate(READ_FRAMES, { edges: joins.map((j) => j.edge), holds: holds.map((h) => h.frames) }); await reader.close();
    joins.forEach((j, i) => { const share = seen.cut[i]; j.kind = j.over ? 'one lies over the other' : j.by?.length ? `${j.by.join(' and ')} belongs to both` : share === null || share < 0.3 ? 'runs on, no edge' : 'a cut'; delete j.edge; });
    const cuts = joins.filter((j) => j.kind === 'a cut');
    if (cuts.length > 2 && cuts.length > joins.length * 0.6) asks.push(`${cuts.length} of ${joins.length} joins are plain cuts: one straight edge goes by and another block begins (${cuts.slice(0, 4).map((j) => `${j.from} → ${j.to}`).join(', ')}). A cut is right where the subject changes. Where the story goes on, what goes on with it?`);
    holds.forEach((h, i) => { let run = 0, most = 0; for (const s of seen.still[i]) { run = s ? run + h.step : 0; most = Math.max(most, run); } if (most > 0.95) asks.push(`the held scene "${h.label}" stands still for ${most.toFixed(1)} screens of scrolling. Time to read, or a page that seems stuck?`); });
    const moved = await page.evaluate(() => window.__ffShift && { sum: window.__ffShift.sum, by: Object.entries(window.__ffShift.by).sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]) });
    if (moved && moved.sum > 0.1) faults.push(`the layout jumps while one scrolls (shift ${moved.sum.toFixed(2)}): ${moved.by.join(', ')}`);
    const files = []; for (let i = 0; i < strips.length; i += 7) { const file = path.join(out, `${name}${strips.length > 7 ? `-${files.length + 1}` : ''}.jpg`); await sheet(browser, strips.slice(i, i + 7), file, { cols: 5, width: phone ? 190 : 330 }); files.push(file); }
    return { files, blocks, joins, asks, faults };
  } finally { await ctx.close(); }
}
