#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Get real imagery for a page, honestly. A page with no pictures is not a
// style; it is usually an agent that had none and did not look for any.
//
//   search  Licensed photographs from Openverse and Wikimedia Commons, only
//           licences that allow commercial use and changes (CC0, public domain,
//           CC BY, CC BY-SA). Writes the candidates and a numbered contact sheet
//           to look at before choosing (Read the .jpg).
//   get     Downloads the chosen ones at page sizes (webp at 800 and 1600 px wide
//           when a browser is available, never upscaled) and writes credits.json:
//           the credit line each image must carry, near it or on a credits page.
//   material  Scanned surfaces, measured light (HDRI) and models from Poly Haven and
//           ambientCG, everything CC0: for a surface that has to look made and not
//           drawn (references/flow.md §5). Same way round: search, look, get.
//   icons   Interface icons from one open family (Lucide, Tabler or Phosphor), at one weight
//           of line, as symbols in one file that the page serves itself; brand marks from
//           Simple Icons, for things the product really works with (references/colour-and-imagery.md §9).
//   art     Renders generated stills from the kit's surfaces in the page's own
//           palette: honest covers for sample entries. They are labelled as
//           generated and sample; they never stand in for someone's real work.
//
// Usage:
//   node assets.mjs search "<2-4 words: the subject's material, place or process>" [--count 12]
//                   [--source openverse|commons|all] [--orientation landscape|portrait] [--json]
//   node assets.mjs get <id> [<id> ...] --to <image folder> [--widths 800,1600]
//   node assets.mjs material search "<what it is made of>" [--kind surface|light|model] [--count 8]
//                   [--source polyhaven|ambientcg|all] [--json]
//   node assets.mjs material get <id> [<id> ...] --to <folder> [--size 1k|2k]
//   node assets.mjs icons search "<what it means>" [--set lucide|tabler|phosphor|marks] [--count 12]
//   node assets.mjs icons get <name> [<name> ...] --to <folder> [--set …] [--stroke 1.5]
//   node assets.mjs art [--surface noise-field|contour|dither] [--count 4] [--size 1600x1000]
//                   [--tokens .ff/tokens.css | --colours "#hex,#hex,#hex,#hex"] --to <image folder> [--seed n]
//   node assets.mjs credits [--to <image folder>]      print the credit lines for the page
//
// Search terms: describe what is in the picture, not the mood ("raw concrete
// stair", "letterpress type case", "loom warp threads"), and avoid people: an
// identifiable person in a sample is a person who did not agree to it.
// Data: .ff/assets/ (candidates.json, sheets). Network: api.openverse.org,
// commons.wikimedia.org, api.polyhaven.com, ambientcg.com and cdn.jsdelivr.net (and the hosts they keep
// their files on), with a generic User-Agent; nothing about the project is sent but
// the search words. Browser (optional): Playwright, as browser.mjs finds it.
// Zero dependencies; Node 18+.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, renderHtml, tryLaunch } from './browser.mjs';
import { record } from './evidence.mjs';
import { optionError } from './input.mjs';
import { NORMAL, limitsFor } from './limits.mjs';
import { bundle } from './kit.mjs';
import { licenceText, listIcons, matchIcons, readSheet, SETS, takeIcon, writeSheet } from './icons.mjs';
import { creditFor, findMaterials, KINDS, takeMaterial } from './materials.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const UA = 'form-and-force-assets/0.5 (open-source web design tool; Node.js)';
const DIR = path.resolve('.ff', 'assets');
const CANDIDATES = path.join(DIR, 'candidates.json');
const argv = process.argv.slice(2);
const flag = (n) => argv.includes('--' + n);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const positional = () => argv.slice(1).filter((a, i, all) => !a.startsWith('--') && !(i > 0 && all[i - 1].startsWith('--') && !['--json'].includes(all[i - 1])));
const die = (m, code = 2) => { console.error('assets: ' + m); process.exit(code); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MAX_IMAGE_KB = { ...NORMAL, ...limitsFor() }['image-kb'] - 10;   // the audit's limit, less a little: what this tool writes must pass there

async function get(url, { json = true, tries = 3 } = {}) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': UA, accept: json ? 'application/json' : '*/*' }, signal: AbortSignal.timeout(20000) });
      // A limit that lasts for hours is not waited for, and not asked again: the next request would only be refused as well.
      const wait = Number(r.headers?.get?.('retry-after')) || 0;
      if (r.status === 429 && wait > 60) throw Object.assign(new Error(`HTTP 429, free again in ${wait >= 5400 ? `${Math.round(wait / 3600)} hours` : `${Math.ceil(wait / 60)} minutes`}`), { wait });
      if (r.status === 429 || r.status >= 500) { last = new Error(`HTTP ${r.status}`); await sleep(800 * (i + 1)); continue; }
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      if (!json) return Buffer.from(await r.arrayBuffer());
      const d = await r.json();
      if (d && d.error) { last = new Error(d.error.info || d.error.code); await sleep(1200 * (i + 1)); continue; }   // Commons: "search is too busy"
      return d;
    } catch (e) { if (e.wait) throw e; last = e; await sleep(500 * (i + 1)); }
  }
  throw last;
}

// ---- licences ---------------------------------------------------------------
const OK_LICENCE = /^(?:cc0|pdm|public domain|cc[\s-]?by(?:[\s-]sa)?(?:[\s-]\d(?:\.\d)?)?(?:\s\w+)?|by|by-sa)$/i;
const licenceName = (code, version) => {
  const c = String(code).toLowerCase();
  if (c === 'cc0') return 'CC0 1.0';
  if (c === 'pdm') return 'Public Domain Mark';
  return `CC ${c.toUpperCase()}${version ? ' ' + version : ''}`;
};
const stripHtml = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/\s+/g, ' ').trim();

// ---- search -------------------------------------------------------------------
// Without an account Openverse gives 20 results to a page and answers 401 to a larger one, so more results are more pages.
const OV_PAGE = 20;
async function openverse(q, n, orientation) {
  const base = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&license_type=commercial,modification&mature=false&page_size=${Math.min(OV_PAGE, n * 2)}`;
  const want = orientation === 'portrait' ? '&aspect_ratio=tall' : orientation === 'landscape' ? '&aspect_ratio=wide' : '';
  let u = base + '&size=large' + want, d = await get(u);
  if ((d.results || []).length < n / 2) d = await get(u = base + want);
  const found = d.results || [];
  if (n * 2 > OV_PAGE && found.length === OV_PAGE) found.push(...((await get(u + '&page=2').catch(() => ({}))).results || []));
  return found.filter((r) => r.width >= 1200 && OK_LICENCE.test(r.license)).map((r) => ({
    id: 'ov-' + r.id.slice(0, 8), source: 'openverse', via: r.source || r.provider, title: stripHtml(r.title) || 'Untitled', creator: stripHtml(r.creator) || 'Unknown',
    licence: licenceName(r.license, r.license_version), licenceUrl: r.license_url, landing: r.foreign_landing_url, width: r.width, height: r.height,
    thumb: r.thumbnail, full: r.url, fullWidth: r.width,
  }));
}
async function commonsInfo(titles, width) {
  const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent(titles.join('|'))}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=${width}&iiextmetadatafilter=LicenseShortName|Artist|LicenseUrl|ObjectName`;
  return Object.values((await get(u)).query?.pages || {});
}
async function commons(q, n, orientation) {
  const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrsearch=${encodeURIComponent(q + ' filetype:bitmap')}&gsrnamespace=6&gsrlimit=${Math.min(40, n * 2)}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=500&iiextmetadatafilter=LicenseShortName|Artist|LicenseUrl|ObjectName`;
  const d = await get(u);
  return Object.values(d.query?.pages || {}).map((p) => {
    const ii = (p.imageinfo || [])[0];
    if (!ii || !/^image\/(?:jpeg|png|webp)$/.test(ii.mime) || ii.width < 1400) return null;
    if (orientation === 'portrait' && ii.width > ii.height) return null;
    if (orientation === 'landscape' && ii.width < ii.height) return null;
    const m = ii.extmetadata || {};
    const lic = stripHtml(m.LicenseShortName?.value);
    if (!OK_LICENCE.test(lic)) return null;
    return {
      id: 'wc-' + p.pageid, source: 'commons', via: 'Wikimedia Commons', title: stripHtml(m.ObjectName?.value) || p.title.replace(/^File:|\.\w+$/g, ''), creator: stripHtml(m.Artist?.value) || 'Unknown',
      licence: lic, licenceUrl: m.LicenseUrl?.value || null, landing: ii.descriptionurl, width: ii.width, height: ii.height, thumb: ii.thumburl, file: p.title,
    };
  }).filter(Boolean);
}

async function search() {
  const q = positional().join(' ').trim();
  if (!q) die('give search words: node assets.mjs search "raw concrete stair"');
  const n = Number(opt('count', 12));
  const src = opt('source', 'all');
  const orientation = opt('orientation');
  const found = [], notes = []; let spent = false;
  // Commons first: without an account Openverse allows ten searches a day (its own header said so on 2026-12-24), so it is asked for what is missing.
  for (const [name, fn] of [['commons', commons], ['openverse', openverse]]) {
    if (src !== 'all' && src !== name) continue;
    if (src === 'all' && name === 'openverse' && found.length >= n) continue;
    try { found.push(...(await fn(q, n, orientation))); } catch (e) { spent ||= !!e.wait; notes.push(`${name}: ${e.message}`); }
  }
  // The same file often comes back from both (Openverse indexes Commons): keep one.
  const seen = new Set();
  const unique = found.filter((c) => { const k = `${c.title.toLowerCase().slice(0, 48)}|${c.width}|${c.height}`; if (seen.has(k)) return false; seen.add(k); return true; });
  // Interleave the sources, then keep n.
  const ov = unique.filter((c) => c.source === 'openverse'), wc = unique.filter((c) => c.source === 'commons');
  const mixed = [];
  for (let i = 0; mixed.length < n && (i < ov.length || i < wc.length); i++) { if (ov[i]) mixed.push(ov[i]); if (wc[i] && mixed.length < n) mixed.push(wc[i]); }
  fs.mkdirSync(DIR, { recursive: true });
  const all = fs.existsSync(CANDIDATES) ? JSON.parse(fs.readFileSync(CANDIDATES, 'utf8')) : {};
  for (const c of mixed) all[c.id] = { ...c, query: q };
  fs.writeFileSync(CANDIDATES, JSON.stringify(all, null, 2) + '\n');
  if (flag('json')) { console.log(JSON.stringify({ query: q, candidates: mixed, notes }, null, 2)); return mixed.length ? 0 : 1; }
  // A source that refused says nothing about the words: plainer ones would be refused as well.
  const refused = notes.some((n) => /HTTP (?:401|403|429|5\d\d)|too busy/i.test(n));
  if (!mixed.length) {
    console.log(`No licensed photographs for "${q}"${notes.length ? ' (' + notes.join('; ') + ')' : ''}. ${refused
      ? `${spent ? 'Openverse has no searches left for today. ' : ''}${spent && !notes.some((x) => x.startsWith('commons')) ? 'Try plainer words, which Commons may know.' : 'A source refused the request (often too many searches at once): wait a minute and run the same search again, one at a time.'} The page does not have to wait: go on with its other sections and come back for the pictures; or use the user's own, a texture (assets.mjs material), or a drawing (draw.mjs).`
      : 'Try plainer words for what is in the picture, or draw the subject instead.'}`);
    return 1;
  }
  // A contact sheet, so the choice is made by looking.
  let sheet = null;
  const { browser, why } = await tryLaunch();
  if (browser) {
    const pull = async (u) => 'data:image/jpeg;base64,' + (await get(u, { json: false, tries: 2 })).toString('base64');
    const thumbs = await Promise.all(mixed.map(async (c) => { try { return await pull(c.thumb); } catch { try { return c.full ? await pull(c.full) : ''; } catch { return ''; } } }));
    const cells = mixed.map((c, i) => `<figure><div class="im">${thumbs[i] ? `<img src="${thumbs[i]}">` : '<i>no preview</i>'}</div><figcaption><b>${esc(c.id)}</b> ${c.width}×${c.height} · ${esc(c.licence)}<br>${esc(c.title.slice(0, 60))}</figcaption></figure>`).join('');
    sheet = path.join(DIR, `sheet-${q.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}.jpg`);
    await renderHtml(browser, `<!doctype html><style>body{margin:0;padding:16px;background:#111;color:#ddd;font:12px/1.35 system-ui;display:grid;grid-template-columns:repeat(4,340px);gap:14px;width:max-content}figure{margin:0}.im{width:340px;height:240px;background:#222;display:grid;place-items:center;overflow:hidden}.im img{width:100%;height:100%;object-fit:cover}b{color:#fff}</style>${cells}`, sheet);
    await browser.close();
  }
  console.log(`${mixed.length} licensed photographs for "${q}" (${[...new Set(mixed.map((c) => c.source))].join(' + ')}):`);
  for (const c of mixed) console.log(`  ${c.id.padEnd(12)} ${String(c.width + '×' + c.height).padEnd(11)} ${c.licence.padEnd(16)} ${c.title.slice(0, 56)} · ${c.creator.slice(0, 28)}`);
  if (notes.length) console.log('notes: ' + notes.join('; '));
  console.log(sheet ? `\nContact sheet: ${path.relative(process.cwd(), sheet)}. Look at it (Read the image) and keep only frames that fit the direction: no faces, logos or other studios' work.` : `\nNo contact sheet (${why}). Open the landing pages, or run node browser.mjs setup.`);
  console.log('Then: node assets.mjs get <id> <id> … --to <image folder>');
  return 0;
}

// ---- get ----------------------------------------------------------------------
// Resize in the browser: decode, draw at each width (never wider than the original), encode webp.
const toWebp = (page, buf, widths) => page.evaluate(async ({ b64, widths, maxBytes }) => {
    const blob = await (await fetch('data:application/octet-stream;base64,' + b64)).blob();
    const bmp = await createImageBitmap(blob);
    const res = [];
    for (const w of widths) {
      if (w > bmp.width && res.length) continue;
      const W = Math.min(w, bmp.width), H = Math.round((bmp.height * W) / bmp.width);
      const cv = new OffscreenCanvas(W, H); cv.getContext('2d').drawImage(bmp, 0, 0, W, H);
      // Fine texture (grain, gravel, foliage) encodes heavy: step the quality down until the file is under the audit's limit.
      let ob; for (const quality of [0.82, 0.72, 0.6, 0.48, 0.36]) { ob = await cv.convertToBlob({ type: 'image/webp', quality }); if (ob.size <= maxBytes) break; }
      const bytes = new Uint8Array(await ob.arrayBuffer());
      let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      res.push({ w: W, h: H, b64: btoa(s) });
    }
    return res;
  }, { b64: buf.toString('base64'), widths, maxBytes: MAX_IMAGE_KB * 1024 });
async function fetchChosen() {
  const ids = positional();
  const to = opt('to');
  if (!ids.length || !to) die('node assets.mjs get <id> [<id> …] --to <image folder>');
  if (!fs.existsSync(CANDIDATES)) die('no candidates yet: run node assets.mjs search "<words>" first', 1);
  const all = JSON.parse(fs.readFileSync(CANDIDATES, 'utf8'));
  const widths = opt('widths', '800,1600').split(',').map(Number).filter(Boolean).sort((a, b) => a - b);
  fs.mkdirSync(to, { recursive: true });
  const creditsFile = path.join(to, 'credits.json');
  const credits = fs.existsSync(creditsFile) ? JSON.parse(fs.readFileSync(creditsFile, 'utf8')) : [];
  const { browser, why } = await tryLaunch();
  const page = browser ? await browser.newPage() : null;
  const done = [];
  for (const id of ids) {
    const c = all[id];
    if (!c) { console.log(`  ${id}: not among the candidates (search again)`); continue; }
    let url = c.full;
    if (c.source === 'commons') { const [p] = await commonsInfo([c.file], Math.min(c.width, 2400)); url = p?.imageinfo?.[0]?.thumburl || p?.imageinfo?.[0]?.url; }
    let buf;
    try { buf = await get(url, { json: false }); } catch (e) { console.log(`  ${id}: download failed (${e.message})`); continue; }
    const name = `${c.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'image'}-${id}`;
    const files = [];
    if (page) {
      const out = await toWebp(page, buf, widths).catch((e) => { console.log(`  ${id}: could not resize (${e.message.split('\n')[0]}); kept the original`); return []; });
      for (const r of out) { const f = path.join(to, `${name}-${r.w}.webp`); fs.writeFileSync(f, Buffer.from(r.b64, 'base64')); files.push({ file: path.basename(f), width: r.w, height: r.h }); }
    }
    if (!files.length) { const ext = /\.png($|\?)/i.test(url) ? '.png' : '.jpg'; const f = path.join(to, name + ext); fs.writeFileSync(f, buf); files.push({ file: path.basename(f), width: c.width, height: c.height }); }
    const credit = `“${c.title}” by ${c.creator}, ${c.licence}${c.via ? `, via ${c.via}` : ''}`;
    const entry = { id, files, title: c.title, creator: c.creator, licence: c.licence, licenceUrl: c.licenceUrl, source: c.landing, credit, generated: false, query: c.query };
    const i = credits.findIndex((x) => x.id === id);
    if (i >= 0) credits[i] = entry; else credits.push(entry);
    done.push(entry);
    console.log(`  ${id}: ${files.map((f) => f.file).join(', ')}\n      credit: ${credit}`);
  }
  if (browser) await browser.close();
  fs.writeFileSync(creditsFile, JSON.stringify(credits, null, 2) + '\n');
  record('assets get', { images: done.length, to: path.relative(process.cwd(), path.resolve(to)), licences: [...new Set(done.map((d) => d.licence))] });
  console.log(`\n${done.length} saved to ${to}; credits in ${path.relative(process.cwd(), creditsFile)}.${page ? '' : ` Not resized (${why}).`}`);
  console.log('Use srcset with the sizes written, width and height attributes, and the credit line near the image or on a credits page.');
  return done.length ? 0 : 1;
}

// ---- art ----------------------------------------------------------------------
function coloursFrom() {
  const list = opt('colours');
  if (list) return list.split(',').map((s) => s.trim());
  const file = opt('tokens') || (fs.existsSync('.ff/tokens.css') ? '.ff/tokens.css' : null);
  if (!file) return ['#14181f', '#e2553a', '#e9e4da', '#2b3442'];
  const css = fs.readFileSync(file, 'utf8');
  const pick = (k) => (css.match(new RegExp(`--ff-${k}:\\s*(#[0-9a-f]{6})`, 'i')) || [])[1];
  return ['c1', 'c2', 'c3', 'c4'].map(pick).map((v, i) => v || ['#14181f', '#e2553a', '#e9e4da', '#2b3442'][i]);
}
async function art() {
  const surface = opt('surface', 'noise-field');
  if (!['noise-field', 'contour', 'dither'].includes(surface)) die('--surface is noise-field, contour or dither');
  const to = opt('to');
  if (!to) die('--to <image folder>');
  const count = Number(opt('count', 4));
  const [W, H] = opt('size', '1600x1000').split('x').map(Number);
  const seed = Number(opt('seed', Math.floor(Math.random() * 1000)));
  const [c1, c2, c3, c4] = coloursFrom();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-art-'));
  fs.writeFileSync(path.join(tmp, 'ff-kit.bundle.js'), bundle([surface]));
  fs.copyFileSync(path.join(HERE, '..', 'assets', 'kit', 'ff-kit.css'), path.join(tmp, 'ff-kit.css'));
  // dither needs a picture to dither: a gradient drawn in the page.
  const items = Array.from({ length: count }, (_, i) => surface === 'dither'
    ? `<div class="a" data-ff="dither" data-ff-opts='{"scroll":false,"pointer":false}'><img alt="" data-g="${i}"></div>`
    : `<div class="a" data-ff="${surface}" data-ff-opts='${JSON.stringify({ seed: seed + i * 17.3, pointer: false, ...(surface === 'contour' ? { lines: 10 + ((seed + i) % 9) } : { scale: 1.6 + ((seed + i * 7) % 10) / 6 }) })}'></div>`).join('');
  fs.writeFileSync(path.join(tmp, 'art.html'), `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="ff-kit.css">
<style>body{margin:0}.a{width:${W}px;height:${H}px;position:relative;--ff-c1:${c1};--ff-c2:${c2};--ff-c3:${c3};--ff-c4:${c4};background:${c1}}.a img{width:100%;height:100%;object-fit:cover;display:block}</style>
<script>window.ffKitManual = true;</script><script src="ff-kit.bundle.js"></script>${items}
<script>(async()=>{for(const img of document.querySelectorAll('img[data-g]')){const c=document.createElement('canvas');c.width=${W};c.height=${H};const x=c.getContext('2d');const i=+img.dataset.g;const g=x.createRadialGradient(${W}*(0.2+0.15*i),${H}*0.4,10,${W}/2,${H}/2,${W}*0.7);g.addColorStop(0,'#fff');g.addColorStop(0.5,'#777');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,${W},${H});img.src=c.toDataURL();await img.decode();}await ffKit.mountAll(document);})();</script>`);
  const { browser, why } = await tryLaunch();
  if (!browser) die(`art needs a browser (${why}). Run node browser.mjs setup.`, 2);
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.join(tmp, 'art.html'));
  await page.waitForFunction(() => document.documentElement.classList.contains('ff-ready'), null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  fs.mkdirSync(to, { recursive: true });
  const creditsFile = path.join(to, 'credits.json');
  const credits = fs.existsSync(creditsFile) ? JSON.parse(fs.readFileSync(creditsFile, 'utf8')) : [];
  const els = await page.$$('.a');
  const made = [];
  for (let i = 0; i < els.length; i++) {
    const f = `sample-${surface}-${seed}-${i + 1}.jpg`;
    await els[i].scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await els[i].screenshot({ path: path.join(to, f), type: 'jpeg', quality: 86 });
    made.push(f);
    credits.push({ id: f.replace(/\.jpg$/, ''), files: [{ file: f, width: W, height: H }], title: `Generated ${surface} still`, creator: 'Generated with the Form & Force kit', licence: 'No rights reserved (generated)', licenceUrl: null, source: null, credit: 'Generated image (sample)', generated: true, sample: true });
  }
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.writeFileSync(creditsFile, JSON.stringify(credits, null, 2) + '\n');
  record('assets art', { surface, images: made.length, to: path.relative(process.cwd(), path.resolve(to)) });
  console.log(`${made.length} generated stills in ${to}: ${made.join(', ')}\nColours: ${[c1, c2, c3, c4].join(' ')}. Label each use as a sample (e.g. "Sample project · generated image"); replace with the real work.`);
  return 0;
}

// ---- material -------------------------------------------------------------------
const MATERIALS = path.join(DIR, 'materials.json');
async function material() {
  const words = positional(), what = words.shift();
  if (what === 'search') {
    const q = words.join(' ').trim(), kind = opt('kind', 'surface'), source = opt('source', 'all'); if (!q) die('say what it is made of: node assets.mjs material search "wet slate"');
    if (!KINDS[kind]) die(`--kind is ${Object.keys(KINDS).join(', ')}`); if (!['all', 'polyhaven', 'ambientcg'].includes(source)) die('--source is polyhaven, ambientcg or all');
    const { found, notes } = await findMaterials(q, { kind, count: Math.max(1, Math.min(24, Number(opt('count', 8)) || 8)), source, get });
    fs.mkdirSync(DIR, { recursive: true }); const all = fs.existsSync(MATERIALS) ? JSON.parse(fs.readFileSync(MATERIALS, 'utf8')) : {}; for (const c of found) all[c.id] = { ...c, query: q }; fs.writeFileSync(MATERIALS, JSON.stringify(all, null, 2) + '\n');
    if (flag('json')) { console.log(JSON.stringify({ query: q, candidates: found, notes }, null, 2)); return found.length ? 0 : 1; }
    if (!found.length) { console.log(`Nothing for "${q}"${notes.length ? ` (${notes.join('; ')})` : ''}. ${notes.length ? 'A library did not answer: wait a minute and ask again.' : 'Name the stuff itself: slate, brushed steel, wet asphalt, raw linen.'}`); return 1; }
    let sheet = null; const { browser, why } = await tryLaunch();
    if (browser) {
      const thumbs = await Promise.all(found.map(async (c) => { try { return 'data:image/*;base64,' + (await get(c.thumb, { json: false, tries: 2 })).toString('base64'); } catch { return ''; } }));
      sheet = path.join(DIR, `materials-${kind}-${q.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}.jpg`);
      await renderHtml(browser, `<!doctype html><style>body{margin:0;padding:16px;background:#6d6d6d;color:#fff;font:12px/1.35 system-ui;display:grid;grid-template-columns:repeat(4,300px);gap:14px;width:max-content}figure{margin:0}.im{width:300px;height:220px;display:grid;place-items:center;overflow:hidden}.im img{width:100%;height:100%;object-fit:contain}</style>${found.map((c, i) => `<figure><div class="im">${thumbs[i] ? `<img src="${thumbs[i]}">` : '<i>no preview</i>'}</div><figcaption><b>${esc(c.id)}</b><br>${esc(c.title.slice(0, 50))}</figcaption></figure>`).join('')}`, sheet); await browser.close();
    }
    console.log(`${found.length} for "${q}", from Poly Haven and ambientCG, all CC0:`); for (const c of found) console.log(`  ${c.id.padEnd(38)} ${c.title.slice(0, 40)}${c.size ? ` · ${c.size}` : ''}${c.triangles ? ` · ${c.triangles} triangles` : ''} · ${c.creator}`);
    if (notes.length) console.log('notes: ' + notes.join('; ')); console.log(sheet ? `\nLook at ${path.relative(process.cwd(), sheet)} (Read the image) and choose by eye.` : `\nNo sheet (${why}). Open the landing pages: ${found[0].landing}`); console.log('Then: node assets.mjs material get <id> --to <folder>'); return 0;
  }
  if (what !== 'get') die('node assets.mjs material search "<what it is made of>", or material get <id> --to <folder>');
  const to = opt('to'), size = String(opt('size', '1k')).toLowerCase(); if (!words.length || !to) die('node assets.mjs material get <id> [<id> …] --to <folder>'); if (!['1k', '2k'].includes(size)) die('--size is 1k or 2k: a page does not carry more');
  if (!fs.existsSync(MATERIALS)) die('nothing found yet: node assets.mjs material search "<what it is made of>" first', 1);
  const all = JSON.parse(fs.readFileSync(MATERIALS, 'utf8')), creditsFile = path.join(to, 'credits.json'), kept = fs.existsSync(creditsFile) ? JSON.parse(fs.readFileSync(creditsFile, 'utf8')) : [], { browser, why } = await tryLaunch(), page = browser ? await browser.newPage() : null; let done = 0;
  for (const id of words) {
    const c = all[id]; if (!c) { console.log(`  ${id}: not among what was found (search again)`); continue; }
    let files; try { files = await takeMaterial(c, { size, get }); } catch (e) { console.log(`  ${id}: not taken: ${e.message}`); continue; }
    // Loose maps are made light enough to ship. A model keeps its files as they are, because it names them.
    if (page && c.kind === 'surface') for (const f of files) { const [w] = await toWebp(page, f.data, [size === '2k' ? 2048 : 1024]).catch(() => []); if (w) { f.data = Buffer.from(w.b64, 'base64'); f.to = f.to.replace(/\.jpg$/, '.webp'); } }
    const folder = id.split(':')[1].toLowerCase().replace(/[^a-z0-9]+/g, '-'); for (const f of files) { const at = path.join(to, folder, f.to); fs.mkdirSync(path.dirname(at), { recursive: true }); fs.writeFileSync(at, f.data); }
    const entry = { id, files: files.map((f) => ({ file: path.posix.join(folder, f.to), bytes: f.data.length })), title: c.title, creator: c.creator, licence: c.licence, licenceUrl: c.licenceUrl, source: c.landing, credit: creditFor(c), generated: false, query: c.query }, i = kept.findIndex((x) => x.id === id); if (i >= 0) kept[i] = entry; else kept.push(entry); done++;
    console.log(`  ${id}: ${files.map((f) => `${path.posix.join(folder, f.to)} ${Math.round(f.data.length / 1024)} KB`).join(', ')}`);
  }
  if (browser) await browser.close(); if (!done) return 1;
  fs.writeFileSync(creditsFile, JSON.stringify(kept, null, 2) + '\n'); record('material get', { sets: done, to: path.relative(process.cwd(), path.resolve(to)), licences: ['CC0 1.0'] });
  console.log(`\n${done} saved to ${to}, with where it is from in ${path.relative(process.cwd(), creditsFile)}. color is sRGB, everything else is data; arm is occlusion, roughness and metal in red, green and blue.${page ? '' : ` Not made smaller (${why}).`}\nWrite the id into the act's material.origin in .ff/flow.json. A page carries one large map well, and four badly.`); return 0;
}

// ---- icons ---------------------------------------------------------------------
async function icons() {
  const words = positional(), what = words.shift(), to = opt('to'), cacheFile = path.join(DIR, 'icon-lists.json');
  const file = to && (opt('set') === 'marks' ? 'marks.svg' : 'icons.svg'), at = to && path.join(to, file), sheet = readSheet(at && fs.existsSync(at) ? fs.readFileSync(at, 'utf8') : ''), set = opt('set') || sheet.set || 'lucide';
  if (!SETS[set]) die(`--set is ${Object.keys(SETS).join(', ')}`);
  if (!['search', 'get'].includes(what) || !words.length) die('node assets.mjs icons search "<what it means>", or icons get <name> [<name> …] --to <folder>');
  const kept = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, 'utf8')) : {}, cache = Object.fromEntries(Object.entries(kept).filter(([k, v]) => SETS[k] && v.pack === SETS[k].pack).map(([k, v]) => [k, v.names]));
  const names = await listIcons(set, { get, cache }).catch((e) => die(`the list of ${set} did not come: ${e.message}`, 1));
  fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(cacheFile, JSON.stringify(Object.fromEntries(Object.entries(cache).map(([k, v]) => [k, { pack: SETS[k].pack, names: v }]))));
  if (what === 'search') {
    const found = matchIcons(Object.keys(names), words.join(' '), Math.max(1, Math.min(60, Number(opt('count', 12)) || 12)));
    if (flag('json')) console.log(JSON.stringify({ set, found }, null, 2)); else console.log(found.length ? `${set} (${SETS[set].about}; ${SETS[set].licence}):\n  ${found.join('\n  ')}\nThen: node assets.mjs icons get ${found[0]} --to <folder>` : `${set} has nothing for "${words.join(' ')}". Say it as a thing: clock, anchor, receipt. Or look in another --set. A word may do it better.`);
    return found.length ? 0 : 1;
  }
  if (!to) die('icons get <name> [<name> …] --to <folder>');
  if (sheet.set && sheet.set !== set) die(`${at} holds ${sheet.set}. Two families on one page are two hands: take the same name from ${sheet.set}, or start another folder.`);
  const stroke = SETS[set].line ? Number(opt('stroke')) || sheet.stroke || SETS[set].line : null; if (stroke && !(stroke >= 0.75 && stroke <= 3)) die('--stroke is 0.75 to 3');
  if (sheet.stroke && stroke !== sheet.stroke) die(`${at} is drawn at ${sheet.stroke}: one page keeps one weight of line`);
  let done = 0, missed = 0;
  for (const n of words) { try { sheet.symbols[n] = await takeIcon(set, n, { get, cache, stroke }); done++; } catch (e) { missed++; console.log(`  ${n}: not taken: ${e.message}`); } }
  if (!done) return 1;
  const terms = `${file.slice(0, -4)}-licence.txt`; fs.mkdirSync(to, { recursive: true }); if (!fs.existsSync(path.join(to, terms))) { try { fs.writeFileSync(path.join(to, terms), await licenceText(set, { get })); } catch (e) { die(`the licence of ${set} did not come (${e.message}), and it has to stand beside the icons: try again`, 1); } }
  fs.writeFileSync(at, writeSheet({ set, stroke, symbols: sheet.symbols }));
  const creditsFile = path.join(to, 'credits.json'), all = fs.existsSync(creditsFile) ? JSON.parse(fs.readFileSync(creditsFile, 'utf8')) : [], id = `icons:${set}`, entry = { id, files: [{ file }, { file: terms }], title: `${Object.keys(sheet.symbols).length} icons`, creator: SETS[set].by, licence: SETS[set].licence, licenceUrl: SETS[set].url, source: `https://www.npmjs.com/package/${SETS[set].pack.replace(/@([^@]*)$/, '/v/$1')}`, credit: `Icons: ${SETS[set].by}, ${SETS[set].licence}`, generated: false };
  const i = all.findIndex((x) => x.id === id); if (i >= 0) all[i] = entry; else all.push(entry); fs.writeFileSync(creditsFile, JSON.stringify(all, null, 2) + '\n'); record('assets icons', { icons: done, set, to: path.relative(process.cwd(), path.resolve(to)) });
  console.log(`${at}: ${Object.keys(sheet.symbols).length} from ${set}${stroke ? `, line ${stroke}` : ''}, ${Math.round(fs.statSync(at).size / 102.4) / 10} KB. Use one:\n  <svg class="icon" aria-hidden="true" width="20" height="20"><use href="${file}#${words.find((n) => sheet.symbols[n])}"/></svg>\nIt takes the colour of the text. Beside a word it stays aria-hidden; alone in a button, the button says what it does.${set === 'marks' ? '\nA mark says that the product works with that company. It never says that they are a client.' : ''}`);
  return missed ? 1 : 0;
}

function credits() {
  const to = opt('to', '.');
  const f = path.join(to, 'credits.json');
  if (!fs.existsSync(f)) die(`no ${f}`, 1);
  for (const c of JSON.parse(fs.readFileSync(f, 'utf8'))) console.log(`${c.files.map((x) => x.file).join(', ')}\n  ${c.credit}${c.licenceUrl ? ` (${c.licenceUrl})` : ''}${c.source ? `\n  ${c.source}` : ''}`);
  return 0;
}

async function main() {
  const cmd = argv[0], wrong = optionError(argv, { values: ['count', 'source', 'orientation', 'to', 'widths', 'surface', 'size', 'tokens', 'colours', 'seed', 'kind', 'set', 'stroke'], flags: ['json'] });
  if (wrong) { console.error('assets: ' + wrong); return 2; }
  if (cmd === 'search') return search();
  if (cmd === 'get') return fetchChosen();
  if (cmd === 'material') return material();
  if (cmd === 'icons') return icons();
  if (cmd === 'art') return art();
  if (cmd === 'credits') return credits();
  const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
  console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  return ['help', '--help', '-h'].includes(cmd) ? 0 : 2;
}

if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) process.exit(await main());
