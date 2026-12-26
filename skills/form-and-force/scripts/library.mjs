#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The reference library: award-level screens, found by what they are, opened as pictures, and measured so that one can be
// rebuilt. The index ships with the skill (../library/index.json) and holds words only; pictures of other people's sites are
// taken from the live page on the machine that asks, and stay there (~/.form-and-force/library).
//
// Usage:
//   node library.mjs find "<what you are after>" [--role hero] [--n 5]    a few screens in words, best first (instant)
//   node library.mjs look <id[/screen]> [...]                             the picture to open with Read, and how it is built
//   node library.mjs look <url>                                           the same for any site the user names
//   node library.mjs moves "<what should happen>" [--n 4]                 how strong sites open, change, and answer the hand, in words
//   node library.mjs film <site | url>                                    a live site moving: its opening, then the way down, as one sheet
//   node library.mjs awwwards "<subject, and what it should be like>" [--n 8]    sites shown on Awwwards, as one sheet, with the honour each page
//                                                                         there names; only when the user wants a reference from there
//   node library.mjs compare <id/screen | picture> <page | url> [--at <css selector>]   the reference beside your build
//   node library.mjs add <picture | folder>                               take the user's own screenshots in
//   node library.mjs describe <id> --role hero --see "…" --use "…" [--tags a,b] [--kind a,b]    say what one shows, after opening it
//   node library.mjs list                                                 the sites, kinds and roles there are
//
// Add --fresh to look or film to take the pictures again.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch, SCENE_GL, openTarget, slug, sleep } from './browser.mjs';
import { NO_BANNER, walk, montage } from './capture.mjs';
import { filmScroll, filmTime, sheet as filmSheet } from './film.mjs';
import { waitSettled } from './page_probes.mjs';
import { optionError } from './input.mjs';
import { AGENT, HONOURS, search } from './awwwards.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const HOME = process.env.FF_LIBRARY || path.join(os.homedir(), '.form-and-force', 'library');
const MINE = path.join(HOME, 'mine.json');
const readJson = (f, or) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return or; } };

export function screens() {
  const index = readJson(path.join(HERE, '..', 'library', 'index.json'), { sites: [] });
  const all = index.sites.flatMap((s) => s.screens.map((x) => ({ ...x, id: `${s.id}/${x.n}`, site: s.id, name: s.name, url: s.url, kind: s.kind, mood: s.mood, idea: s.idea })));
  const mine = readJson(MINE, { screens: [] }).screens.map((x) => ({ mood: [], kind: [], tags: [], idea: '', ...x, mine: true }));
  return { index, all: [...mine, ...all] };
}

export const moves = () => readJson(path.join(HERE, '..', 'library', 'moves.json'), { moves: [] });

// Words people use for the same thing. A few dozen are enough: the index was written with one vocabulary.
const SAME = {
  hero: ['opening', 'landing', 'above', 'intro'], navigation: ['nav', 'menu', 'header'], footer: ['ending', 'closing', 'contact'],
  gallery: ['photos', 'images', 'pictures', 'carousel', 'slider', 'slideshow', 'lookbook'], index: ['list', 'projects', 'works', 'archive', 'catalogue'], grid: ['bento', 'tiles', 'cards', 'mosaic'],
  type: ['typography', 'typographic', 'lettering', 'text', 'headline', 'letters', 'font'], product: ['device', 'object', 'gadget', 'hardware'], case: ['project', 'casestudy'],
  architecture: ['architect', 'architects', 'architectural', 'building', 'buildings', 'house'], interior: ['room', 'rooms', 'furniture'], commerce: ['shop', 'store', 'ecommerce', 'brand', 'selling'],
  saas: ['software', 'startup', 'platform', 'app', 'b2b'], ai: ['artificial', 'intelligence', 'model', 'ml', 'agent'], developer: ['engineer', 'coder', 'programmer', 'creative-developer'], portfolio: ['freelance', 'freelancer', 'personal', 'cv'],
  studio: ['agency', 'agencies'], editorial: ['magazine', 'publication', 'journal', 'article', 'longread', 'story', 'news'], museum: ['culture', 'gallery-space', 'exhibition', 'art'], luxury: ['premium', 'elegant', 'refined', 'highend'],
  food: ['drink', 'restaurant', 'cafe', 'coffee', 'tea', 'wine', 'bakery'], audio: ['speaker', 'speakers', 'sound', 'headphones', 'music', 'electronics'], person: ['personal', 'athlete', 'artist', 'musician'],
  dark: ['black', 'night', 'moody'], quiet: ['calm', 'minimal', 'restrained', 'still', 'silent', 'soft'], playful: ['fun', 'silly', 'joyful', 'witty', 'toy'], cinematic: ['film', 'movie', 'dramatic', 'atmospheric'],
  photo: ['photograph', 'photographs', 'photography', 'image', 'picture'], webgl: ['3d', 'three', 'threejs', 'shader', 'render', 'rendered'], 'full-bleed': ['fullscreen', 'full', 'bleed', 'immersive', 'edge'], asymmetric: ['asymmetry', 'offgrid', 'broken'],
  whitespace: ['empty', 'space', 'airy', 'spacious'], horizontal: ['sideways'], pointer: ['cursor', 'mouse'], loader: ['preloader', 'preload', 'loading', 'splash'], liquid: ['fluid', 'gooey', 'blob', 'melting', 'molten'], handwriting: ['handwritten', 'signature', 'calligraphy', 'script'], transition: ['change', 'seam', 'between'], data: ['chart', 'numbers', 'statistics', 'visualisation', 'visualization'], hotel: ['hospitality', 'travel', 'resort', 'guest'], illustration: ['drawn', 'drawing', 'illustrated'],
  // What a thing does while one scrolls, points or waits: the verbs of a brief.
  scene: ['section', 'sections', 'chapter', 'chapters', 'scenes'], zoom: ['enlarge', 'enlarges', 'closer', 'approach', 'nearer', 'magnify'], shrink: ['shrinks', 'smaller', 'reduces', 'minimise'], grow: ['grows', 'bigger', 'larger', 'expand', 'expands', 'widens', 'swells'],
  become: ['becomes', 'transform', 'transforms', 'turns', 'morph', 'morphs', 'converts', 'evolves'], dissolve: ['dissolves', 'melt', 'melts', 'blend', 'blends', 'crossfade', 'displacement', 'displace', 'distortion', 'ripple'], stay: ['stays', 'sticky', 'persistent', 'remains', 'keeps', 'constant', 'carry', 'carries', 'continues', 'anchor'],
  particle: ['particles', 'dust', 'shards', 'fragments', 'pieces', 'pixels'], swing: ['swings', 'sway', 'sways', 'dangle', 'oscillate'], bend: ['bends', 'warp', 'warps', 'curve', 'curves', 'distort'], cloth: ['fabric', 'textile', 'woven', 'cotton', 'linen', 'wool', 'silk'], drag: ['drags', 'dragged', 'push', 'pushes', 'throw', 'swipe', 'pull'], route: ['journey', 'path', 'trail', 'way', 'follow', 'follows'], camera: ['shot', 'dolly', 'viewpoint'],
};
const ROOT_OF = Object.fromEntries(Object.entries(SAME).flatMap(([k, v]) => v.map((w) => [w, k])));
const STOP = new Set('a an and another any are as at be best build create creative company design experience extraordinary feel great by for from has have i in into is it its like make me my need of on one or our over so some that the their this to want we website site page web with you your really very something how was were what when which who where they them people show shows can could should would will does doesn don not if until thing things look looks feels'.split(' '));
const stem = (w) => w.replace(/(ies)$/, 'y').replace(/(ing|ed|es|s)$/, (m) => (w.length - m.length > 3 ? '' : m));
export const words = (s) => [...new Set(String(s).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/\s+/).flatMap((w) => [w, ...(w.includes('-') ? w.split('-') : [])]).filter((w) => w.length > 1 && !STOP.has(w)).flatMap((w) => [w, ROOT_OF[w], ROOT_OF[stem(w)]].filter(Boolean)).map(stem))];
const FIELDS = [['kind', 5], ['role', 4], ['tags', 3], ['mood', 2.5], ['idea', 1.5], ['use', 1], ['see', 1], ['name', 4]];

// Best first, and different from each other: a second screen of a site, or a third of the same build, is worth less.
export function find(query, { role = null, n = 5, from = screens().all, fields = FIELDS, spread = 0.8 } = {}) {
  const want = words(query), bags = new Map(from.map((s) => [s, fields.map(([f, w]) => [words(Array.isArray(s[f]) ? s[f].join(' ') : s[f] || ''), w])]));
  // A word that half the library answers to ("studio") says little; one that few answer to ("architecture") says what is wanted.
  const rare = want.map((q) => Math.log(1 + from.length / (1 + from.filter((s) => bags.get(s).some(([b]) => b.includes(q))).length)));
  const pool = from.filter((s) => !role || s.role === role).map((s) => {
    const hits = want.map((q, i) => rare[i] * Math.max(0, ...bags.get(s).map(([b, w]) => (b.includes(q) ? w : 0))));
    return { s, score: hits.reduce((a, b) => a + b, 0), full: rare.reduce((a, b) => a + b, 0) * fields[0][1], hit: want.filter((_, i) => hits[i]) };
  }).map((x) => ({ ...x, score: x.score + (x.s.mine ? 1 : 0) + (x.score ? x.s.plus || 0 : 0) })).filter((x) => x.score > 0 || !want.length);
  const out = [];
  while (out.length < n && pool.length) {
    const worth = (x) => x.score - out.reduce((a, o) => a + (o.s.site && o.s.site === x.s.site ? 7 : 0) + (x.s.tags || []).filter((t) => (o.s.tags || []).includes(t)).length * spread, 0);
    pool.sort((a, b) => worth(b) - worth(a) || a.s.id.localeCompare(b.s.id)); out.push(pool.shift());
  }
  return out;
}

const facts = (site) => readJson(path.join(HOME, site, 'facts.json'), null);

async function photograph(site, url) {
  const dir = path.join(HOME, site), browser = await launch('library', undefined, { args: SCENE_GL });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await ctx.newPage();
    const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 40000 }); await sleep(6500); await waitSettled(page, 3000);
    if (res && res.status() >= 400) throw new Error(`the site answered ${res.status()}`);
    fs.rmSync(dir, { recursive: true, force: true });
    const shot = await walk(page, { stops: 8, dir, banner: true });
    const out = { id: site, url, at: new Date().toISOString().slice(0, 10), width: 1440, height: 900, title: await page.title(), pageHeight: shot.height, frames: shot.frames.map((f) => ({ ...f, file: path.basename(f.file) })) };
    fs.writeFileSync(path.join(dir, 'facts.json'), JSON.stringify(out, null, 1)); return out;
  } finally { await browser.close(); }
}
async function sheet(site, f) {
  const out = path.join(HOME, site, 'sheet.jpg'); if (fs.existsSync(out)) return out;
  const browser = await launch('library'); try { return await montage(browser, f.frames.map((x) => ({ ...x, file: path.join(HOME, site, x.file) })), out, { cols: 4, width: 480 }); } finally { await browser.close(); }
}

// How a screen is built, in shares of the screen: enough to rebuild it, short enough to read.
export function construction(f) {
  const t = (f.type || []).filter((x) => x.size >= 11).slice(0, 7).map((x) => `  type   ${String(x.size).padStart(3)}px (${x.vw}vw) ${x.font} ${x.weight}, leading ${x.leading}, tracking ${x.tracking}em, at ${x.x}% ${x.y}%, ${x.w}% wide: "${x.text}"`);
  const m = (f.media || []).slice(0, 6).map((x) => `  ${x.what.padEnd(6)} ${x.w}% x ${x.h}% at ${x.x}% ${x.y}%, ratio ${x.ratio}${x.radius ? `, radius ${x.radius}` : ''}`);
  return [`  ground ${f.ground}`, ...t, ...m].join('\n');
}

async function look(target, { fresh = false } = {}) {
  const { all, index } = screens(), own = all.find((s) => s.mine && s.id === target);
  if (own) { console.log(`OPEN WITH READ: ${own.file}\n${own.see ? `  ${own.see}\n  ${own.use || ''}` : '  Not described yet. Open it, then: library.mjs describe ' + own.id + ' --role … --see "…" --use "…"'}`); return; }
  const isUrl = /^https?:\/\//.test(target), [site, n] = isUrl ? [slug(target), null] : target.split('/');
  const known = index.sites.find((s) => s.id === site), url = isUrl ? target : known?.url;
  if (!url) { console.error(`library: no "${target}". See: node library.mjs list`); process.exitCode = 1; return; }
  let f = facts(site);
  if (!f || fresh) { try { f = await photograph(site, url); } catch (e) { console.error(`library: ${url} could not be photographed: ${String(e.message).split('\n')[0]}. The description in the index still holds; another screen may answer.`); process.exitCode = 2; return; } }
  const one = n && f.frames.find((x) => x.n === +n);
  console.log(`\n${known?.name || f.title || url}  ${url}  photographed ${f.at}`);
  if (known) console.log(`  ${known.idea}`);
  if (one) {
    const said = known?.screens.find((x) => x.n === +n);
    console.log(`OPEN WITH READ: ${path.join(HOME, site, one.file)}`);
    if (said) console.log(`  written ${index.seen}: ${said.see}\n  ${said.use}`);
    console.log(construction(one));
    if (f.at !== index.seen) console.log(`  The page may have changed since it was described. Trust the picture; the whole page: ${await sheet(site, f)}`);
  } else console.log(`OPEN WITH READ: ${await sheet(site, f)}\n  ${f.frames.length} screens, numbered. One of them large, with its measures: node library.mjs look ${isUrl ? url : site}${isUrl ? '' : '/<number>'}`);
}

// A site as it moves: from the first moment of loading, then down the page. Pictures of a live page, so what they show is
// what that page did today; how it was built is for the reader to work out.
async function film(target, { fresh = false } = {}) {
  const isUrl = /^https?:\/\//.test(target), site = isUrl ? slug(target) : target.split('/')[0], known = screens().index.sites.find((s) => s.id === site) || moves().moves.find((m) => m.site === site), url = isUrl ? target : known?.url;
  if (!url) { console.error(`library: no "${target}". See: node library.mjs list`); process.exitCode = 1; return; }
  const dir = path.join(HOME, 'films', site), out = path.join(dir, 'film.jpg');
  if (!fs.existsSync(out) || fresh) {
    const browser = await launch('library', undefined, { args: SCENE_GL });
    try {
      fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
      const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
      const res = await page.goto(url, { waitUntil: 'commit', timeout: 40000 }); if (res && res.status() >= 400) throw new Error(`the site answered ${res.status()}`);
      const opening = await filmTime(page, { dir, name: 'opening', frames: 16, gap: 450 });
      await page.evaluate(NO_BANNER).catch(() => null); await sleep(900);
      const down = await filmScroll(page, { dir, name: 'down', frames: 20, by: 0.55 });
      if (!opening.length && !down.length) throw new Error('nothing could be photographed');
      await filmSheet(browser, [{ label: 'opening', frames: opening }, { label: 'down', frames: down }], out, { cols: 6, width: 320 });
    } catch (e) { console.error(`library: ${url} could not be filmed: ${String(e.message).split('\n')[0]}`); process.exitCode = 2; return; } finally { await browser.close(); }
  }
  console.log(`OPEN WITH READ: ${out}\n  Rows of the opening first, then the way down the page. Look for what stays from one picture to the next, what is late, and where it rests.`);
  for (const m of moves().moves.filter((x) => x.site === site)) console.log(`  written ${moves().seen}: ${m.does}\n    take: ${m.use}`);
}

async function awwwards(said, n) {
  const { kinds, seen, got, missed, dir } = await search(said, { words, find, home: HOME, n });
  const failed = missed.length ? `\nNOT READ: ${missed.join(' · ')}` : '';
  if (!got.length) { console.log(`${seen ? `None of the ${seen} sites on the lists answers to that. Say the trade in one word and the manner in another` : 'Awwwards could not be read'}, or search the web for: site:awwwards.com/sites ${said}. Then look <address>. No reference is better than a poor one.${failed}`); if (!seen) process.exitCode = 2; return; }
  const pics = []; await Promise.all(got.filter((c) => c.thumb).map(async (c) => { const file = path.join(dir, `${c.id}${path.extname(c.thumb) || '.jpg'}`); try { if (!fs.existsSync(file)) { const r = await fetch(`https://assets.awwwards.com/awards/media/cache/thumb_880_660/${c.thumb}`, { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(20000) }); if (!r.ok) return; fs.writeFileSync(file, Buffer.from(await r.arrayBuffer())); } pics.push({ n: got.indexOf(c) + 1, name: c.name, file }); } catch { /* the words are left */ } }));
  if (pics.length) { const out = path.join(dir, `found-${slug(said).toLowerCase().slice(0, 50)}.jpg`); try { const browser = await launch('library'); try { console.log(`OPEN WITH READ: ${await montage(browser, pics.sort((a, b) => a.n - b.n), out, { cols: 4, width: 440, label: (f) => `${f.n}  ${f.name}` })}`); } finally { await browser.close(); } } catch { console.log(`Without a browser there is no sheet; the pictures are in ${dir}`); } }
  got.forEach((c, i) => console.log(`\n${i + 1}  ${c.name}   ${c.url}\n   ${c.honour ? `its page says: ${c.honour}` : 'its page there names no honour'}${c.lists.filter((l) => HONOURS[l]).map((l) => `; on the list ${HONOURS[l]}`).join('')}   (awwwards.com/sites/${c.id})\n   ${c.tags.join(', ')}${c.about ? `\n   ${c.about}` : ''}`));
  console.log(`\nFrom ${seen} sites: the newest of the year, month and day${kinds.length ? `, and the newest entries under ${kinds.join(', ')}, which anybody can send in` : ''}. The order is a guess from tags.${failed}
Open the sheet and choose by the pictures; an honour is no reason. See two or three live before you decide: node library.mjs look <address>, node library.mjs film <address>. None is right? Other words, or a web search for site:awwwards.com/sites.`);
}

async function compare(ref, target, at) {
  let left = fs.existsSync(ref) && /\.(jpe?g|png|webp)$/i.test(ref) ? ref : null;
  if (!left) { const { all } = screens(), own = all.find((s) => s.mine && s.id === ref); const [site, n = '1'] = ref.split('/'); const fr = facts(site)?.frames.find((x) => x.n === +n); left = own?.file || (fr && path.join(HOME, site, fr.file)); }
  if (!left) { console.error(`library: open the reference first: node library.mjs look ${ref}`); process.exitCode = 1; return; }
  const open = await openTarget(target), browser = await launch('library', undefined, { args: SCENE_GL });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }); await page.goto(open.url, { waitUntil: 'load', timeout: 45000 }); await sleep(2000);
    if (at) await page.locator(at).first().evaluate((e) => e.scrollIntoView({ block: 'start', behavior: 'instant' })); await sleep(900); await waitSettled(page, 3000);
    fs.mkdirSync('.ff', { recursive: true }); const mine = path.join('.ff', 'compare-build.jpg'), out = path.join('.ff', 'compare.jpg'); await page.screenshot({ path: mine, type: 'jpeg', quality: 84 });
    await montage(browser, [{ n: 'reference', file: left }, { n: 'your build', file: mine }], out, { cols: 2, width: 960 });
    console.log(`OPEN WITH READ: ${out}\nCompare in this order: where the weight is, the edges things share, the size of the largest type against the smallest, the crop, the empty part. Then the details.`);
  } finally { await browser.close(); await open.close(); }
}

function add(from) {
  const isPic = (f) => /\.(jpe?g|png|webp)$/i.test(f), files = fs.statSync(from).isDirectory() ? fs.readdirSync(from).filter(isPic).map((f) => path.join(from, f)) : [from].filter(isPic);
  if (!files.length) { console.error(`library: no pictures in ${from}`); process.exitCode = 1; return; }
  const db = readJson(MINE, { screens: [] }), dir = path.join(HOME, 'mine'); fs.mkdirSync(dir, { recursive: true });
  for (const f of files) { const id = `mine-${slug(path.basename(f, path.extname(f))).toLowerCase()}`, to = path.join(dir, id + path.extname(f).toLowerCase()); fs.copyFileSync(f, to); if (!db.screens.some((s) => s.id === id)) db.screens.push({ id, name: path.basename(f), file: to }); console.log(id); }
  fs.writeFileSync(MINE, JSON.stringify(db, null, 1));
  console.log(`${files.length} taken in. Open each with Read once and say what it shows, or it cannot be found by its content:\n  node library.mjs describe <id> --role hero --see "what stands there" --use "what makes it work" --tags full-bleed,photo --kind architecture`);
}

function describe(id, val) {
  const db = readJson(MINE, { screens: [] }), s = db.screens.find((x) => x.id === id); if (!s) { console.error(`library: no picture of yours is called ${id}`); process.exitCode = 1; return; }
  for (const k of ['role', 'see', 'use']) if (val(k)) s[k] = val(k); for (const k of ['tags', 'kind', 'mood']) if (val(k)) s[k] = val(k).split(',').map((x) => x.trim()); fs.writeFileSync(MINE, JSON.stringify(db, null, 1)); console.log(`${id} can be found now.`);
}

async function main() {
  const argv = process.argv.slice(2), cmd = argv[0], val = (k, d = null) => (argv.includes(`--${k}`) ? argv[argv.indexOf(`--${k}`) + 1] : d);
  const values = ['role', 'n', 'at', 'see', 'use', 'tags', 'kind', 'mood'];
  if (!cmd || argv.some((a) => a === '--help' || a === '-h')) { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(2).filter((l, i, all) => all.slice(0, i + 1).every((x) => x.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(cmd ? 0 : 1); }
  const bad = optionError(argv, { values, flags: ['fresh', 'json'] }); if (bad) { console.error('library: ' + bad); process.exit(2); }
  const args = argv.slice(1).filter((a, i, l) => !a.startsWith('--') && !(l[i - 1]?.startsWith('--') && values.includes(l[i - 1].slice(2))));
  if (cmd === 'find') {
    const { all } = screens(), roles = [...new Set(all.map((s) => s.role))], role = val('role'); if (role && !roles.includes(role)) { console.error(`library: no role "${role}". There are: ${roles.filter(Boolean).join(', ')}`); process.exit(1); }
    const got = find(args.join(' '), { role, n: +val('n', 5) }); if (argv.includes('--json')) { console.log(JSON.stringify(got.map((x) => x.s))); return; }
    if (!got.length) { console.log('Nothing in the library answers to that. Describe what the screen does (a list of works, one object, a place), or go without a reference.'); return; }
    for (const { s } of got) console.log(`${s.id}  ${s.role || ''}  ${s.name}${s.mine ? '  (yours)' : facts(s.site) ? '  (on this machine)' : ''}\n  ${s.see || '(not described yet)'}\n  ${s.use || ''}`); console.log('\nWords are not enough: node library.mjs look <id> <id>, then open the pictures with Read.');
  } else if (cmd === 'look') { if (!args.length) { console.error('library: which one? node library.mjs look <id>'); process.exit(1); } for (const a of args) await look(a, { fresh: argv.includes('--fresh') });
  } else if (cmd === 'film') { if (!args.length) { console.error('library: which one? node library.mjs film <site | url>'); process.exit(1); } for (const a of args) await film(a, { fresh: argv.includes('--fresh') });
  } else if (cmd === 'awwwards') { if (!args.length) { console.error('library: what is it for? node library.mjs awwwards "architecture, quiet, one long scroll"'); process.exit(2); } await awwwards(args.join(' '), Math.min(12, Math.max(1, +val('n', 8) || 8)));
  } else if (cmd === 'moves') {
    const { moves: all, seen } = moves(), got = find(args.join(' '), { n: +val('n', 4), from: all.map((m) => ({ ...m, role: m.moment })), fields: [['moment', 4], ['tags', 3.5], ['does', 2], ['use', 1.5], ['name', 4]], spread: 0.4 }).map((x) => x.s);
    if (argv.includes('--json')) { console.log(JSON.stringify(got)); return; }
    if (!got.length) { console.log(`Nothing seen answers to that. The moments there are: ${[...new Set(all.map((m) => m.moment))].join(', ')}.`); return; }
    for (const m of got) console.log(`${m.name}, ${m.moment}  (node library.mjs film ${m.site})\n  seen:    ${m.does}\n  take:    ${m.use}\n  perhaps: ${m.build}${m.kit?.length ? `\n  the kit has: ${m.kit.join(', ')}` : ''}\n`);
    console.log(`Watched ${seen}. Take the reason, not the movement: what would do the same work for this subject?`);
  } else if (cmd === 'compare') { if (args.length < 2) { console.error('library: compare <reference> <page>'); process.exit(1); } await compare(args[0], args[1], val('at'));
  } else if (cmd === 'add') { if (!args[0] || !fs.existsSync(args[0])) { console.error('library: add <picture | folder>'); process.exit(1); } add(args[0]);
  } else if (cmd === 'describe') describe(args[0], val);
  else if (cmd === 'list') { const { index, all } = screens(); const count = (k) => { const c = {}; for (const s of all) for (const v of [s[k]].flat().filter(Boolean)) c[v] = (c[v] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([v, n]) => `${v} ${n}`).join(', '); }; console.log(`${index.sites.length} sites, ${all.length} screens\nroles  ${count('role')}\nkinds  ${count('kind')}\nmoods  ${count('mood')}\n${index.sites.map((s) => `${s.id.padEnd(22)} ${s.idea}`).join('\n')}`);
  } else { console.error(`library: no command "${cmd}". See --help.`); process.exit(1); }
}
if (process.argv[1] && fs.existsSync(process.argv[1]) && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) await main();
