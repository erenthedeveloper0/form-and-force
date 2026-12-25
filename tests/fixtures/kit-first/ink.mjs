// Every layout of the kit as the first page has it (foundation.mjs, dress), on a light and on a dark set of tokens: which texts
// have nearly the colour of their ground? Prints JSON: { layouts, measured, faint: [{ id, on, texts }] }. Texts over a picture,
// a gradient or a canvas are left out: their ground is not one colour.
//   node ink.mjs <scripts folder> [ids, by comma]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const scripts = path.resolve(process.argv[2]), only = (process.argv[3] || '').split(',').filter(Boolean), load = (f) => import(pathToFileURL(path.join(scripts, f)));
const { dress, pieceOf } = await load('foundation.mjs'), { loadIndex } = await load('force.mjs'), { launch } = await load('browser.mjs');
const TOKENS = {
  light: '--ff-ground:#f3efe6;--ff-surface:#fbf9f4;--ff-ink:#1b1a17;--ff-muted:#5c584f;--ff-line:#c9c3b5;--ff-accent:#a8351a;--ff-accent-text:#a8351a;--ff-on-accent:#fff;--ff-c1:#f3efe6;--ff-c2:#a8351a;--ff-c3:#1b1a17;--ff-c4:#d9c9a3',
  dark: '--ff-ground:#14171a;--ff-surface:#1f2327;--ff-ink:#f1ede4;--ff-muted:#a9a69e;--ff-line:#3a3f45;--ff-accent:#e8b23a;--ff-accent-text:#e8b23a;--ff-on-accent:#14171a;--ff-c1:#14171a;--ff-c2:#e8b23a;--ff-c3:#f1ede4;--ff-c4:#2f4a4a',
};
const index = loadIndex(), base = fs.readFileSync(path.join(scripts, '../assets/kit/ff-kit.css'), 'utf8');
const ids = index.entries.filter((e) => ['section', 'composition'].includes(e.kind) && pieceOf(e.id) && (!only.length || only.includes(e.id))).map((e) => e.id), jobs = ids.flatMap((id) => Object.keys(TOKENS).map((on) => ({ id, on })));
const measure = () => {
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), rgb = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = (c) => { const f = (v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  let seen = 0; const faint = new Set();
  for (const el of document.querySelectorAll('[data-act], [data-act] *')) {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim().length > 1)) continue;
    const s = getComputedStyle(el), r = el.getBoundingClientRect(); if (s.visibility === 'hidden' || s.display === 'none' || r.width < 4 || r.height < 4) continue;
    let ground = null, many = false;
    for (let q = el; q; q = q.parentElement) { const t = getComputedStyle(q); if (t.backgroundImage !== 'none') { many = true; break; } const c = rgb(t.backgroundColor); if (c[3] > 0.6) { ground = c; break; } }
    if (many || document.elementsFromPoint(r.left + r.width / 2, Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1)).some((x) => /^(?:img|canvas|video|svg|picture)$/i.test(x.tagName))) continue;
    const c = rgb(s.color); if (c[3] < 0.2) continue;
    seen += 1; const [a, b] = [lum(c), lum(ground || rgb(getComputedStyle(document.body).backgroundColor))].sort((x, y) => y - x), ratio = (a + 0.05) / (b + 0.05);
    if (ratio < 3) faint.add(`${ratio.toFixed(1)} "${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)}"`);
  }
  return { seen, faint: [...faint].slice(0, 5) };
};
const browser = await launch('the kit on two grounds'), out = []; let measured = 0;
const worker = async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  for (let j = jobs.shift(); j; j = jobs.shift()) {
    const d = dress(j.id, { id: 'x', section: (index.byId[j.id].sections || [])[0] || 'statement', heading: 'A heading of ours', lead: '' }, { taken: new Set() });
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>${base}</style><style>:root{${TOKENS[j.on]};--font-display:Georgia;--font-text:Arial;--font-mono:Courier} body{margin:0;background:var(--ff-ground);color:var(--ff-ink)} ${d.css}</style><${d.tag} data-act="x" ${d.attrs || ''}>${d.inner}</${d.tag}>`);
    await page.waitForTimeout(60);
    const r = await page.evaluate(measure); measured += r.seen; if (r.faint.length) out.push({ id: j.id, on: j.on, texts: r.faint });
  }
  await page.close();
};
await Promise.all([1, 2, 3, 4].map(worker)); await browser.close();
console.log(JSON.stringify({ layouts: ids.length, measured, faint: out.sort((a, b) => (a.id + a.on < b.id + b.on ? -1 : 1)) }));
