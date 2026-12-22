#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Calibrates the anti-clone check (skills/form-and-force/scripts/layout_signature.mjs).
// Positives: every kit layout in new clothes (other words, typefaces, colours; then also edited:
// classes renamed, marks removed, a section cut, a third of the placements changed).
// Negatives: every kit layout against every other one, and pages that owe the kit nothing (--pages).
// Prints the spread of each, so the thresholds sit in the gap. Recorded in research/INSTRUMENT_CALIBRATION.md.
// Usage: node tooling/calibrate_layouts.mjs [--static] [--pages <a.html> ...] [--json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const S = path.join(ROOT, 'skills', 'form-and-force', 'scripts'), KIT = path.join(ROOT, 'skills', 'form-and-force', 'assets', 'kit');
const L = await import(path.join(S, 'layout_signature.mjs'));
const argv = process.argv.slice(2);
const pages = argv.includes('--pages') ? argv.slice(argv.indexOf('--pages') + 1).filter((a) => !a.startsWith('--')) : [];
const layouts = L.kitLayouts().map((l) => ({ ...l, file: path.join(KIT, `${l.kind}s`, `${l.id}.html`) }));
const rng = (s) => { let a = [...s].reduce((x, c) => (x * 31 + c.charCodeAt(0)) >>> 0, 7); return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 2 ** 32); };
const WORDS = 'harbour window ledger salt copper morning answer field paper tram quiet orchard signal winter carriage bread lantern stone river needle'.split(' ');

// New words of other lengths, other names for the classes, no marks; edited: a third of the placements moved and the last section cut.
export function redress(html, seed, edited = false) {
  const r = rng(seed), word = () => WORDS[Math.floor(r() * WORDS.length)];
  let out = html.replace(/<!--[\s\S]*?-->/g, '').replace(/data-ff-(composition|experience)="[^"]*"/g, 'class="page"').replace(/\[data-ff-(?:composition|experience)="?[^\]]*\]/g, '.page');
  out = out.replace(/>([^<>{}]*[a-z][^<>{}]*)</gi, (m, t) => (t.trim() ? `>${t.replace(/[A-Za-z]{2,}/g, () => word())}<` : m));
  out = out.replace(/#[0-9a-f]{6}\b/gi, () => '#' + Math.floor(r() * 0xffffff).toString(16).padStart(6, '0')).replace(/'(?:[A-Z][\w ]+)'/g, "'Georgia'");
  const names = new Map();
  for (const m of out.matchAll(/class="([^"]+)"/g)) for (const c of m[1].split(/\s+/)) if (c !== 'page' && !c.startsWith('ff-') && !names.has(c)) names.set(c, `x${names.size}`);
  out = out.replace(/class="([^"]+)"/g, (m, c) => `class="${c.split(/\s+/).map((x) => names.get(x) || x).join(' ')}"`);
  out = out.replace(/(<style[\s\S]*?<\/style>)/g, (m) => m.replace(/\.([a-zA-Z][\w-]*)/g, (x, c) => (names.has(c) ? '.' + names.get(c) : x)));
  if (edited) {
    out = out.replace(/((?:grid-(?:area|column|row|template-columns)|width|max-width|margin|padding|top|left)\s*:\s*)([^;{}]+)/g, (m, p, v) => (r() < 0.33 ? p + v.replace(/\d+(?:\.\d+)?/, (n) => String(Number(n) + 1)) : m));
    const cut = out.lastIndexOf('<section'); const end = out.indexOf('</section>', cut);
    if (cut > 0 && end > 0 && (out.match(/<section/g) || []).length > 2) out = out.slice(0, cut) + out.slice(end + 10);
  }
  return out;
}
const stats = (v) => { const s = [...v].sort((a, b) => a - b), q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))]; return { n: s.length, min: s[0], p5: q(0.05), median: q(0.5), p95: q(0.95), max: s.at(-1) }; };
const out = { static: {}, rendered: {} };

// ---- static ----
const own = [], edited = [], cross = [], wrong = [], kin = [];
for (const l of layouts) {
  const html = fs.readFileSync(l.file, 'utf8');
  for (const [list, e] of [[own, false], [edited, true]]) { const n = L.nearestStatic(L.staticSignature(redress(html, l.id, e))); if (n[0].id !== l.id) wrong.push(l.id); list.push(n.find((x) => x.id === l.id).score); }
  for (const x of L.nearestStatic(L.staticSignature(html))) if (x.id !== l.id) { cross.push(x.score); if (x.score > 0.3) kin.push(`${l.id} ~ ${x.id} ${x.score}`); }
}
out.static = { redressed: stats(own), edited: stats(edited), otherLayouts: stats(cross), alike: kin, misnamed: wrong, threshold: L.CLONE.static };
if (pages.length) out.static.unrelated = stats(pages.map((p) => L.nearestStatic(L.staticSignature(fs.readFileSync(p, 'utf8')))[0].score));

// ---- rendered, four pages at a time ----
if (!argv.includes('--static')) {
  const { launch, serve, sleep } = await import(path.join(S, 'browser.mjs'));
  const tmp = fs.mkdtempSync(path.join((await import('node:os')).tmpdir(), 'ff-cal-'));
  fs.cpSync(KIT, path.join(tmp, 'kit'), { recursive: true });
  const jobs = [];
  for (const l of layouts) for (const e of [false, true]) { const f = path.join(tmp, 'kit', `${l.kind}s`, `${l.id}-${e ? 'e' : 'r'}.html`); fs.writeFileSync(f, redress(fs.readFileSync(l.file, 'utf8'), l.id + 'r', e)); jobs.push({ l, e, url: path.relative(tmp, f) }); }
  const site = await serve(tmp), browser = await launch('calibrate');
  const shoot = async (url) => { const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }); const p = await c.newPage(); try { await p.goto(url, { waitUntil: 'load', timeout: 30000 }); await sleep(500); return L.rasterOf(await p.evaluate(L.LAYOUT_FACTS)); } catch { return null; } finally { await c.close(); } };
  const { pathToFileURL } = await import('node:url');
  const todo = [...jobs.map((j) => async () => { j.raster = await shoot(`${site.origin}/${j.url}`); }), ...pages.map((p) => async () => { jobs.push({ page: p, raster: await shoot(pathToFileURL(path.resolve(p)).href) }); })];
  await Promise.all(Array.from({ length: 4 }, async () => { while (todo.length) await todo.shift()(); }));
  await browser.close(); await site.close(); fs.rmSync(tmp, { recursive: true, force: true });
  const near = (j) => L.nearestRendered(j.raster).find((x) => x.id === j.l.id);
  const pos = jobs.filter((j) => j.l && j.raster);
  const neg = []; for (const a of layouts) for (const x of L.nearestRendered(a.raster)) if (x.id !== a.id) neg.push({ ...x, of: a.id });
  out.rendered = { redressed: stats(pos.filter((j) => !j.e).map((j) => near(j).score)), edited: stats(pos.filter((j) => j.e).map((j) => near(j).score)), otherLayouts: stats(neg.map((x) => x.score)), threshold: L.CLONE.rendered,
    low: pos.filter((j) => near(j).score < L.CLONE.rendered).map((j) => `${j.l.id}${j.e ? ' edited' : ''} ${near(j).score} (${near(j).fold}/${near(j).order})`), misnamed: pos.filter((j) => L.nearestRendered(j.raster)[0].id !== j.l.id).map((j) => j.l.id),
    highNegatives: neg.sort((a, b) => b.score - a.score).slice(0, 12).map((x) => `${x.of} ~ ${x.id} ${x.score} (${x.fold}/${x.order})`) };
  const un = jobs.filter((j) => j.page && j.raster).map((j) => ({ page: path.basename(path.dirname(j.page)) + '/' + path.basename(j.page), ...L.nearestRendered(j.raster)[0] }));
  if (un.length) out.rendered.unrelated = { ...stats(un.map((x) => x.score)), closest: un.sort((a, b) => b.score - a.score).slice(0, 4).map((x) => `${x.page} ~ ${x.id} ${x.score}`) };
}
console.log(JSON.stringify(out, null, argv.includes('--json') ? 0 : 1));
