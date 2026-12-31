#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Look at the page you are building: every screen at three widths and every join between its sections, as pictures to open with
// Read; then what is broken, what is nearly right, and what a jury would ask about. Fast enough for every round of work (10 to 40 s).
//
// Usage:
//   node look.mjs <file | folder | url> [--out <folder>] [--only desktop,phone,scroll] [--stops 12] [--at <css selector>]
//   node look.mjs <file | folder | url> --use "drag 80%,45% 20%,45%; key ArrowRight x2; click .next; type #name \"Ada\"" [--only phone] [--at …]
//
// --use is the page with somebody at it: the steps are taken with a mouse at 1440 px and with a thumb at 390, every one of them is
// photographed, and a step the page does not answer is a fault. Steps: drag <from> <to> [<to> …] [in <ms>], click <what>, hover
// <what>, type <where> "words", key <Key> [x3], wheel <px>, scroll <px | 50% | what>, wait <ms>. A place is 80%,45% of the screen,
// a selector, or in quotes the words on it. It writes use.jpg and use-phone.jpg; how a movement runs, in slow motion, is motion_strip.mjs.
//
// Writes desktop.jpg, tablet.jpg, phone.jpg and scroll.jpg into --out (default .ff/look). In scroll.jpg each row is one join, or one
// scene that is held, in five moments of the way down; --only scroll-phone films them on a phone. --at photographs one section only.
// Prints FAULTS (broken for somebody: fix them), DETAILS (nearly right, measured: make it exact, or make it clearly different)
// and ASKS (patterns worth a reason: decide). An ask is never an order. BUILT says how each screen is made with its subject
// taken away, which is how a visitor who has seen many sites sees it.
// The pictures are the point; the list is not a verdict. Exit code 0 even when there are faults, 2 when nothing was seen.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, SCENE_GL, openTarget, sleep } from './browser.mjs';
import { FLAT, walk, montage, stamps, unreadable } from './capture.mjs';
import { waitSettled, CLIPPED_TEXT, IMAGE_FACTS } from './page_probes.mjs';
import { DETAILS } from './details.mjs';
import { filmJoins } from './joins.mjs';
import { readSkeleton, sameAgain, WAY_ROUND } from './skeleton.mjs';
import { readSteps, tellUse, use } from './use.mjs';
import { optionError } from './input.mjs';

const JOINS = { scroll: 'desktop', 'scroll-phone': 'phone' };
const SIZES = { desktop: { width: 1440, height: 900 }, tablet: { width: 834, height: 1112 }, phone: { width: 390, height: 844 } };

// Read once the page has been walked, so that whatever comes in on scroll has come in. Runs in the page.
export const READ = ({ phone }) => {
  const de = document.documentElement, W = de.clientWidth, faults = [], asks = [];
  const name = (e) => e.tagName.toLowerCase() + (e.id ? `#${e.id}` : typeof e.className === 'string' && e.className.trim() ? `.${e.className.trim().split(/\s+/)[0]}` : '');
  const some = (list, n = 3) => [...new Set(list)].slice(0, n).join(', ');
  const shown = (e) => { for (let n = e; n && n !== de; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05 || n.getAttribute('aria-hidden') === 'true') return false; } const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const all = [...document.body.querySelectorAll('*')], text = [];
  for (const e of all) {
    const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
    if (own.length > 1 && !/^(script|style|noscript|option)$/i.test(e.tagName) && shown(e)) { const c = getComputedStyle(e); text.push({ e, own, c, size: parseFloat(c.fontSize), r: e.getBoundingClientRect() }); }
  }
  // ---- faults
  if (de.scrollWidth > W + 1 && !/hidden|clip/.test(getComputedStyle(de).overflowX + getComputedStyle(document.body).overflowX)) faults.push(`the page scrolls sideways by ${de.scrollWidth - W} px: ${some(all.filter((e) => e.getBoundingClientRect().right > W + 2 && shown(e)).map(name))}`);
  const broken = [...document.images].filter((i) => i.complete && !i.naturalWidth && i.getAttribute('src')); if (broken.length) faults.push(`${broken.length} picture(s) did not load: ${some(broken.map((i) => i.getAttribute('src').slice(0, 60)))}`);
  const noAlt = [...document.images].filter((i) => !i.hasAttribute('alt') && shown(i)); if (noAlt.length) faults.push(`${noAlt.length} picture(s) without alt: ${some(noAlt.map(name))}`);
  const rgb = (s) => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(s); return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null; };
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const px = (s) => rgb(s) || (() => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = s; pen.fillRect(0, 0, 1, 1); const d = pen.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; })();
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  // Words over a drawing, a picture or a film have no plain ground: the photographs show those, a sum cannot.
  const media = [...document.querySelectorAll('canvas,img,video,svg')].map((e) => ({ e, r: e.getBoundingClientRect(), still: (() => { for (let n = e; n && n !== de; n = n.parentElement) if (/fixed|sticky/.test(getComputedStyle(n).position)) return true; return false; })() })).filter(({ r }) => r.width * r.height > 20000);
  const over = (e, holder) => { const t = e.getBoundingClientRect(); return media.some(({ e: m, r, still }) => !m.contains(e) && holder.contains(m) && r.left < t.right && r.right > t.left && (still || (r.top < t.bottom && r.bottom > t.top))); };
  const ground = (e) => { for (let n = e; n; n = n.parentElement) { const c = getComputedStyle(n); if (c.backgroundImage !== 'none' || c.mixBlendMode !== 'normal') return null; const p = px(c.backgroundColor); if (p[3] > 0.95) return over(e, n) ? null : p; if (p[3] > 0.02 || c.position === 'fixed' || c.position === 'absolute') return null; } return over(e, de) ? null : [255, 255, 255, 1]; };
  const faint = [];
  for (const t of text) { const bg = ground(t.e), fg = px(t.c.color); if (!bg || fg[3] < 0.2) continue; const mix = fg.slice(0, 3).map((v, i) => v * fg[3] + bg[i] * (1 - fg[3])); const [a, b] = [lum(mix), lum(bg.slice(0, 3))].sort((x, y) => y - x), k = (a + 0.05) / (b + 0.05); if (k < (t.size >= 24 || (t.size >= 18.6 && +t.c.fontWeight >= 700) ? 3 : 4.5) - 0.05) faint.push(`"${t.own.slice(0, 24)}" ${k.toFixed(1)}:1`); }
  if (faint.length) faults.push(`${faint.length} text(s) too faint on a plain ground: ${some(faint)}`);
  const small = text.filter((t) => t.size < 11.5); if (small.length) faults.push(`${small.length} text(s) under 12 px: ${some(small.map((t) => `"${t.own.slice(0, 24)}" ${Math.round(t.size)}px`))}`);
  if (phone) { const tiny = [...document.querySelectorAll('a,button,input,select,[role=button]')].filter((e) => { if (!shown(e) || (e.tagName === 'A' && getComputedStyle(e).display === 'inline')) return false; const r = e.getBoundingClientRect(); return r.height < 24 || r.width < 24; }); if (tiny.length) faults.push(`${tiny.length} target(s) under 24 px for a thumb: ${some(tiny.map(name))}`); }
  if (!document.querySelector('h1')) faults.push('no h1'); if (!de.lang) faults.push('no lang on <html>');
  const dead = [...document.querySelectorAll('a')].filter((a) => shown(a) && (!a.getAttribute('href') || a.getAttribute('href') === '#')); if (dead.length) faults.push(`${dead.length} link(s) that go nowhere: ${some(dead.map((a) => `"${a.innerText.trim().slice(0, 24)}"`))}`);
  const nameless = [...document.querySelectorAll('a,button')].filter((b) => shown(b) && !(b.innerText || '').trim() && !b.getAttribute('aria-label') && !b.getAttribute('aria-labelledby') && !b.title && !b.querySelector('img[alt]:not([alt=""]),svg title,[aria-label]:not([aria-label=""])')); if (nameless.length) faults.push(`${nameless.length} control(s) without a name: ${some(nameless.map(name))}`);
  // ---- asks: habits of generated pages. Each can be right; each should have been decided.
  const label = text.filter((t) => t.size <= 14.5 && t.own.length < 42 && (t.c.textTransform === 'uppercase' || (/[A-Z]{3}/.test(t.own) && t.own === t.own.toUpperCase())));
  if (label.length > 5) asks.push(`${label.length} small capital labels (${some(label.map((t) => `"${t.own.slice(0, 22)}"`), 4)}). Which would a reader miss?`);
  const mono = text.filter((t) => t.size <= 15 && /mono|courier|menlo|consolas/i.test(t.c.fontFamily.split(',')[0])); if (mono.length > 5) asks.push(`${mono.length} small texts in a monospace. Is the subject code, or is it a costume?`);
  const num = text.filter((t) => /^\(?(0\d|[IVX]{1,4}|N[o°º]\.? ?\d+)\)?([.:/—–-]|\s|$)/.test(t.own) && t.own.length < 40); if (num.length > 3) asks.push(`${num.length} numbered labels (${some(num.map((t) => `"${t.own.slice(0, 18)}"`))}). Does the order mean anything?`);
  const heads = text.filter((t) => /^H[1-3]$/.test(t.e.tagName) || t.e.closest('h1,h2')); const italic = [...document.querySelectorAll('h1 em,h1 i,h2 em,h2 i,h1 span,h2 span')].filter((e) => { const c = getComputedStyle(e), p = getComputedStyle(e.closest('h1,h2')); return shown(e) && c.fontStyle === 'italic' && p.fontStyle !== 'italic'; }); if (italic.length) asks.push(`${italic.length} headline(s) with one word in italics. It is the most common flourish there is.`);
  const groups = all.filter((e) => { if (!shown(e) || !/grid|flex/.test(getComputedStyle(e).display) || e.closest('nav,header,footer,form')) return false; const k = [...e.children].filter(shown); if (k.length < 3 || k.length > 6) return false; const rs = k.map((x) => x.getBoundingClientRect()); return rs.every((r) => Math.abs(r.top - rs[0].top) < 4 && Math.abs(r.width - rs[0].width) < 6 && r.width > W * 0.14 && r.height > 120) && k.every((x) => x.querySelector('h2,h3,h4,strong') && x.querySelector('p')); });
  if (groups.length) asks.push(`${groups.length} row(s) of equal boxes with a heading and a paragraph: ${some(groups.map(name))}. Is each box equally important?`);
  const glass = all.filter((e) => shown(e) && /blur/.test(getComputedStyle(e).backdropFilter || '')); if (glass.length > 1) asks.push(`${glass.length} frosted panels.`);
  const round = all.filter((e) => shown(e) && parseFloat(getComputedStyle(e).borderRadius) >= 8 && e.getBoundingClientRect().width > 240 && e.children.length); if (round.length > 6) asks.push(`${round.length} rounded boxes hold the content. What happens without the boxes?`);
  const read = text.filter((t) => t.own.split(' ').length >= 10).map((t) => t.size).sort((x, y) => x - y), mid = read[read.length >> 1]; if (W >= 1200 && read.length > 2 && mid < 17) asks.push(`most paragraphs are ${Math.round(mid)} px on a wide screen. Can they be read from an armchair?`);
  if (/✦|✧|✺|❋|⟡/.test(document.body.innerText)) asks.push('star ornaments between words.');
  const centred = [...document.querySelectorAll('section,main>div')].filter((s) => { const h = s.querySelector('h1,h2'); return h && shown(h) && getComputedStyle(h).textAlign === 'center'; }); if (centred.length > 3) asks.push(`${centred.length} sections with a centred heading.`);
  const sizes = [...new Set(text.map((t) => Math.round(t.size)))].sort((a, b) => a - b), fonts = [...new Set(text.map((t) => t.c.fontFamily.split(',')[0].replace(/["']/g, '')))]; if (sizes.length > 9) asks.push(`${sizes.length} sizes of type (${sizes.join(', ')}). Few sizes, far apart, read as decided.`);
  return { faults, asks, fonts, sizes, words: document.body.innerText.trim().split(/\s+/).length, largest: heads.length ? Math.round(Math.max(...heads.map((t) => t.size))) : 0 };
};

// A screen with neither a picture nor any type of size is a hole, or a pause somebody meant.
const bare = (f, W) => !f.media.some((m) => m.w * m.h > 900) && !f.type.some((t) => t.size > W * 0.035);

async function one(browser, url, kind, out, { stops, at }) {
  const size = SIZES[kind], ctx = await browser.newContext({ viewport: size, deviceScaleFactor: 1, hasTouch: kind !== 'desktop', isMobile: kind === 'phone' });
  const page = await ctx.newPage(), errors = []; await page.addInitScript(FLAT);
  page.on('pageerror', (e) => errors.push(`script error: ${e.message.split('\n')[0]}`));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url().slice(0, 90)}`); });
  page.on('requestfailed', (r) => { if (!/ERR_ABORTED/.test(r.failure()?.errorText || '')) errors.push(`${r.failure()?.errorText} ${r.url().slice(0, 90)}`); });
  await page.goto(url, { waitUntil: 'load', timeout: 45000 });
  await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))])); await sleep(1800); await waitSettled(page, 4000);
  const opened = await page.evaluate(() => !!document.querySelector('[data-ff="opening"]')).catch(() => false);
  const dir = path.join(out, kind); fs.rmSync(dir, { recursive: true, force: true });
  let shot, way = 0;
  if (at) {
    const el = page.locator(at).first(); await el.scrollIntoViewIfNeeded({ timeout: 5000 }); await sleep(1200); await waitSettled(page, 2000);
    fs.mkdirSync(dir, { recursive: true }); const file = path.join(dir, '01.jpg'); await page.screenshot({ path: file, type: 'jpeg', quality: 84 }); shot = { height: size.height, frames: [{ n: 1, file, type: [], media: [{ w: 100, h: 100 }] }] };
  } else { way = kind === 'desktop' ? await page.evaluate(WAY_ROUND).catch(() => 0) : 0; shot = await walk(page, { stops, dir, every: 0.92, wait: 550, ink: true }); }
  const facts = await page.evaluate(READ, { phone: kind === 'phone' });
  if (kind === 'desktop' && !at) { const s = readSkeleton(shot.frames, way); facts.built = s.list; facts.asks.unshift(...sameAgain(await stamps(browser, shot.frames).catch(() => []), shot.frames), ...s.asks); }
  const cut = await page.evaluate(CLIPPED_TEXT).catch(() => null), cutList = Array.isArray(cut) ? cut : cut?.samples || []; if (cutList.length) facts.faults.push(`letters cut off: ${cutList.slice(0, 3).map((c) => (typeof c === 'string' ? c : c.text || JSON.stringify(c))).join('; ').slice(0, 200)}`);
  facts.details = await page.evaluate(DETAILS, at).catch(() => []);
  const pics = await page.evaluate(IMAGE_FACTS).catch(() => ({ soft: [], distorted: [] })); if (pics.distorted.length) facts.faults.push(`pictures out of proportion: ${pics.distorted.slice(0, 2).join('; ')}`); if (pics.soft.length) facts.details.push(`pictures shown larger than their files, so they are soft: ${pics.soft.slice(0, 2).join('; ')}`);
  const over = new Map(); for (const f of shot.frames) for (const c of f.covered || []) over.set(c, [...(over.get(c) || []), f.n]); for (const [c, n] of over) if (n.length > 1) facts.details.push(`${c} stays on the screen and lies over words on screens ${n.slice(0, 5).join(', ')}`);
  const grown = shot.frames.filter((f) => f.grown); if (grown.length && !facts.faults.some((f) => /scrolls sideways/.test(f))) facts.faults.push(`the page becomes ${grown[0].grown.w} px wide on the way down (screen ${grown.map((f) => f.n).slice(0, 4).join(', ')}), and the phone zooms out to fit it${grown[0].grown.by ? `: ${grown[0].grown.by}` : ''}`);
  const faint = await unreadable(browser, shot.frames).catch(() => []), plain = facts.faults.find((f) => /too faint/.test(f)) || '', lost = [...new Map(faint.filter((l) => !plain.includes(l.t.slice(0, 24))).map((l) => [l.t, l])).values()].sort((a, b) => a.k - b.k);
  if (lost.length) facts.faults.push(`${lost.length} text(s) cannot be read where they stand: ${lost.slice(0, 3).map((l) => `"${l.t.slice(0, 24)}" ${l.k}:1 (screen ${l.n})`).join(', ')}`);
  await ctx.close();
  const cols = { desktop: 3, tablet: 5, phone: 7 }[kind], width = { desktop: at ? 1200 : 620, tablet: 380, phone: 270 }[kind];
  await montage(browser, shot.frames, path.join(out, `${kind}.jpg`), { cols, width });
  return { kind, size, opened, ...shot, ...facts, faults: [...new Set(errors)].slice(0, 6).concat(facts.faults) };
}

// With reduced motion everything has to be there without waiting for a scroll or an animation.
async function still(browser, url) {
  const ctx = await browser.newContext({ viewport: SIZES.desktop, reducedMotion: 'reduce' }), page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'load', timeout: 45000 }); await sleep(1500);
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < Math.min(h, 30000); y += 800) { await page.evaluate((v) => scrollTo(0, v), y); await sleep(60); } await sleep(500);
  const r = await page.evaluate(() => {
    const gone = [...document.querySelectorAll('h1,h2,h3,p,li,img:not([alt=""]),a,button')].filter((e) => { if (e.closest('[aria-hidden=true],dialog,[hidden],[popover],template,details:not([open]),nav') || !(e.innerText || e.src)) return false; let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden') return false; o *= +c.opacity; } return o < 0.1; });
    const run = document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().endTime === Infinity).length;
    return { gone: gone.length, first: gone.slice(0, 3).map((e) => (e.innerText || e.alt || e.tagName).trim().slice(0, 30)), run };
  });
  await ctx.close(); const out = [];
  if (r.gone) out.push(`with reduced motion ${r.gone} thing(s) never appear: ${r.first.map((t) => `"${t}"`).join(', ')}`); if (r.run) out.push(`with reduced motion ${r.run} endless animation(s) still run`);
  return out;
}

export async function look(target, { out = path.join('.ff', 'look'), only = [...Object.keys(SIZES), 'scroll'], stops = 14, at = null } = {}) {
  const open = await openTarget(target), browser = await launch('look', undefined, { args: SCENE_GL });
  try {
    fs.mkdirSync(out, { recursive: true });
    const joined = at ? [] : only.filter((k) => JOINS[k]);
    const [views, reduced, films] = await Promise.all([Promise.all(only.filter((k) => SIZES[k]).map((k) => one(browser, open.url, k, out, { stops, at }))), at ? [] : still(browser, open.url),
      Promise.all(joined.map((k) => filmJoins(browser, open.url, out, { size: SIZES[JOINS[k]], phone: JOINS[k] === 'phone', name: k }).catch((e) => ({ files: [], joins: [], asks: [], faults: [], missed: `${k}: the joins could not be filmed (${String(e.message).split('\n')[0]})` }))))]);
    return { views, reduced, films };
  } finally { await browser.close(); await open.close(); }
}

// The page with a visitor at it: the same steps by mouse and by thumb.
export async function lookInUse(target, steps, { out = path.join('.ff', 'look'), only = ['desktop', 'phone'], at = null } = {}) {
  const open = await openTarget(target), browser = await launch('look', undefined, { args: SCENE_GL });
  try { fs.mkdirSync(out, { recursive: true }); return await Promise.all(only.map((kind) => use(browser, open.url, steps, out, { kind, size: SIZES[kind], at }))); } finally { await browser.close(); await open.close(); }
}

async function main() {
  const argv = process.argv.slice(2);
  if (!argv.length || argv.some((a) => a === '--help' || a === '-h')) { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(2).filter((l, i, all) => all.slice(0, i + 1).every((x) => x.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(argv.length ? 0 : 1); }
  const bad = optionError(argv, { values: ['out', 'only', 'stops', 'at', 'use'] }); if (bad) { console.error('look: ' + bad); process.exit(2); }
  const val = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
  const target = argv.find((a, i) => !a.startsWith('--') && !String(argv[i - 1] || '').startsWith('--')), out = val('--out', path.join('.ff', 'look'));
  const only = val('--only', 'desktop,tablet,phone,scroll').split(',').filter((k) => SIZES[k] || (JOINS[k] && !val('--at')));
  if (!target || !only.length) { console.error('Usage: node look.mjs <file | folder | url> [--only desktop,tablet,phone,scroll,scroll-phone]'); process.exit(1); }
  if (val('--use') !== undefined) {
    const { steps, error } = readSteps(val('--use')); if (error) { console.error(`look: --use ${error}`); process.exit(2); }
    let runs; try { runs = await lookInUse(target, steps, { out, only: argv.includes('--only') ? only.filter((k) => SIZES[k]) : ['desktop', 'phone'], at: val('--at', null) }); } catch (e) { console.error(`look: could not use ${target}: ${String(e.message).split('\n')[0]}`); process.exit(2); }
    const bad = new Map(); for (const u of runs) for (const f of u.faults) bad.set(f, [...(bad.get(f) || []), u.kind]);
    return console.log(`OPEN THESE WITH READ, then judge:\n${runs.map((u) => `  ${u.file}`).join('\n')}\n\n${tellUse(runs)}\n${bad.size ? `\nFAULTS\n${[...bad].map(([f, k]) => `  ${k.length < runs.length ? `[${k.join(', ')}] ` : ''}${f}`).join('\n')}` : '\nEvery step was answered.'}\n\nASKS\n  Read the row as a visitor: what came of it, step by step? Another sentence, another picture, another joke; or the same event again? And how much of the screen took part in it?`);
  }
  let r; try { r = await look(target, { out, only, stops: +val('--stops', 14), at: val('--at', null) }); } catch (e) { console.error(`look: could not see ${target}: ${String(e.message).split('\n')[0]}`); process.exit(2); }
  const seen = only.filter((k) => SIZES[k]), films = r.films.flatMap((f) => f.files), pair = (a, b) => [...a].map(([f, k]) => `  ${k.length && k.length < seen.length ? `[${k.join(', ')}] ` : ''}${f}`).join('\n') + b;
  console.log(`OPEN THESE WITH READ, then judge:\n${[...seen.map((k) => path.join(out, `${k}.jpg`)), ...films].map((f) => `  ${f}`).join('\n')}${val('--at') ? '' : '\nFirst as a row of stamps: at which screen would somebody stop, and what is the largest thing on each?'}`);
  if (!val('--at')) console.log(`\nNobody has touched the page in these${r.views[0]?.frames.length === 1 ? ', and it does not scroll: whatever else it has is NOT in them' : ''}. Its signature in use, by mouse and by thumb:\n  node look.mjs ${target} --use "drag 80%,50% 20%,50%; key ArrowRight; click <selector>"`);
  const wide = r.views[0], asks = [], faults = new Map(), details = new Map(), add = (to, f, k) => to.set(f, [...(to.get(f) || []), k]);
  if (wide) {
    if (!val('--at')) console.log(`\n${wide.frames.length} screen${wide.frames.length > 1 ? 's' : ''} at ${wide.size.width}; ${wide.words} words; type: ${wide.fonts.join(', ')}; largest headline ${wide.largest} px`);
    if (wide.built?.length) { const runs = []; wide.built.forEach((t, i) => { const last = runs.at(-1); if (last && last.t === t) last.to = i + 1; else runs.push({ t, from: i + 1, to: i + 1 }); }); console.log(`\nBUILT, without its subject\n${runs.map((r) => `  ${r.from === r.to ? r.from : `${r.from}-${r.to}`}  ${r.t}`).join('\n')}`); }
    if (wide.opened && !val('--at')) console.log(`The page has an opening, which these pictures leave out. See it: node motion_strip.mjs ${target} --trigger load --span 4000 --rate 1 --frames 12`);
    const empty = wide.frames.filter((f) => bare(f, wide.size.width)).map((f) => f.n); asks.push(...new Set(wide.asks)); if (empty.length > 1) asks.unshift(`screens ${empty.join(', ')} have neither a picture nor any large type. Pauses, or holes?`);
  }
  for (const f of r.films) { if (f.missed) console.log(`\n${f.missed}`); if (f.joins.length) console.log(`\nJOINS\n${f.joins.map((j) => `  ${j.from} → ${j.to}: ${j.kind}`).join('\n')}`); asks.unshift(...f.asks); for (const x of f.faults) faults.set(x, []); }
  for (const v of r.views) { for (const f of v.faults) add(faults, f, v.kind); for (const d of v.details) add(details, d, v.kind); } for (const f of r.reduced) faults.set(f, []);
  if (wide || faults.size) console.log(faults.size ? `\nFAULTS\n${pair(faults, '')}` : '\nNo faults found by these checks.');
  if (details.size) console.log(`\nDETAILS\n${pair(details, '')}`);
  if (asks.length && !val('--at')) console.log(`\nASKS\n${asks.map((a) => `  ${a}`).join('\n')}`);
}
if (process.argv[1] && fs.existsSync(process.argv[1]) && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) await main();
