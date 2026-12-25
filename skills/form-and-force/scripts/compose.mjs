#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// How every section stands. The first screen gets the attention and the sections under it get the template: cards, then a
// picture beside text, then cards. This decides each section from the shape of its content, describes it in ten properties
// (references/composition.md §14), draws the page as boxes before any markup, and reads the built page in the same terms.
//
// Usage (from the project folder):
//   node compose.mjs init [--pictures <n>]   .ff/layout.json: a row for every section of the ledger, with the shape its words
//                                            suggest and three layouts for it, far from each other and from their neighbours.
//                                            Rows that are answered are kept. 0 pictures: check does not ask for any
//   node compose.mjs check                   does every section show what its content is, and does the page change as it goes?
//   node compose.mjs draw [--offers]         the page as boxes with its own headings, wide and narrow: .ff/layout.html, .jpg
//   node compose.mjs read <file|url>         how the sections of a built page stand, what is wrong, and what to do instead.
//        [--select "<css>"]                  Works on any page; inside a build it is compared with .ff/layout.json
//   node compose.mjs offer "<what the section holds>" [--is <shape>] [--loud quiet|mid|loud] [--pictures <n>] [--items <n>]
//        [--not id,id] [--register <r>] [--seed <n>] [--count <n>]     three layouts for one section, without a build
//   node compose.mjs openings ["<the brief>"] [--site <kind>] [--has photo,film,art,object,ui,data,drawing,place] [--not id,id] [--all]
//                                            three ways to open the page, each with the reason that earns it, away from what your last
//                                            projects opened with. The words of the brief and the material decide; a sketch still draws it
//   node compose.mjs list | show <id>        the layouts; one of them, or an opening, drawn in text
//   Options: --json, --no-history
//
// A fault is a question: "justified": { "<rule>" or "<rule>:<section>": "<a reason from the subject>" } in .ff/layout.json
// answers it. A section whose form is fixed (a legal text, a footer) says "plain": "<why>" and is left alone.
//
// Exit codes: 0 holds, 1 something to answer, 2 bad input. Only draw's picture and read need a browser. Node 18+.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, openTarget, launch, renderHtml, sleep, tryLaunch } from './browser.mjs';
import { ALIKE, BOX, GRAMMAR, LAYOUTS, NARROW, OPENINGS, PROPS, WIDE, SECTION_FACTS, SHAPES, checkLayout, drawn, drift, faultsOf, forcesOf, grammarOf, layoutOf, offersFor, openingOf, openingsFor, shapesOf } from './composition.mjs';
import { filled } from './concept.mjs';
import { fingerprint } from './force.mjs';
import { contextFor } from './copy.mjs';
import { findBuild, outDir, record } from './evidence.mjs';
import { historyFile, loadHistory, projectId, rememberTaste } from './history.mjs';
import { SHAPES as LISTS, optionError, shapeError } from './input.mjs';
import { isKitFirst } from './ledger.mjs';

const list = (v) => (Array.isArray(v) ? v : []), read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const ASK = { seen: '<with the heading covered, what a stranger can still tell from how it stands>', how: '<how it stands here, with this content: the ratio, the line, the crop>', phone: '<the composition at 390, and what must not be lost>' };

// ---- the job ------------------------------------------------------------------------------------
function jobOf(dir, argv) {
  const ctx = contextFor(dir), ff = path.join(dir, '.ff'), plan = read(path.join(ff, 'plan.json')) || {}, copy = read(path.join(ff, 'copy.json')) || {}, file = historyFile(argv), me = projectId(dir);
  return { dir, ff, plan, ledger: list((ctx.taste || {}).ledger), said: new Map(list(copy.sections).filter(Boolean).map((s) => [s.id, s])), register: plan.register || 'expressive', seed: plan.seed ?? 1, history: file, me,
    site: plan.site || (read(path.join(ff, 'request.json')) || {}).site || null, past: pastOf(file, me), recent: pastOf(file, me).slice(-6).flatMap((p) => p.sections) };
}
// what other projects took: kept by check when a layout holds
function pastOf(file, me) { return loadHistory(file).committed.filter((c) => c.project !== me && c.taste && (list(c.taste.sections).length || c.taste.opening)).slice(-12).map((c) => ({ at: c.at, site: c.taste.site || null, opening: c.taste.opening || null, sections: list(c.taste.sections) })); }
const contentOf = (r, s = {}) => ({ section: s.section || r.section, heading: s.heading, lead: s.lead, body: s.body, sees: s.sees, job: r.job, dominant: r.dominant });
const wordsIn = (s) => [s.heading, s.lead, ...list(s.body), s.action].filter(filled).join(' ').split(/\s+/).filter(Boolean).length;
export function skeleton(job, old = null, { pictures = null } = {}) {
  pictures ??= old && Number.isInteger(old.pictures) ? old.pictures : null;   // said once, and kept for check
  const have = new Map(list(old && old.sections).filter(Boolean).map((r) => [r.id, r])), out = [], used = list(old && old.sections).map((r) => r && r.take).filter(layoutOf);
  for (const [i, r] of job.ledger.entries()) {
    const s = job.said.get(r.id) || {}, n = wordsIn(s), was = have.get(r.id);
    if (was && filled(was.take)) { out.push({ ...was, loud: r.loud, words: n || was.words }); continue; }
    if (r.id === 'open' || (i === 0 && (s.section || r.section) === 'opening')) { out.push({ id: r.id, section: s.section || r.section || 'opening', loud: r.loud, take: 'sketch', like: '<the opening it comes from, of node compose.mjs openings, or own>', grammar: Object.fromEntries(PROPS.map((p) => [p, `<${Object.keys(GRAMMAR.properties[p].values).join('|')}>`])) }); continue; }
    const shapes = shapesOf(contentOf(r, s)), offers = offersFor({ shapes: [...new Set(shapes.map((x) => x.shape))].slice(0, 3), register: job.register, loud: r.loud, words: n, items: list(s.body).length || null, pictures, beside: out.slice(-1).map((o) => (filled(o.take) && !/^</.test(o.take) ? grammarOf(o) : null)), used: [...used, ...out.flatMap((o) => list(o.offered))], recent: job.recent, seed: `${job.seed}:${r.id}` });
    out.push({ id: r.id, section: s.section || r.section || null, loud: r.loud, words: n || r.words, is: shapes[0].shape, because: shapes[0].why, offered: offers.map((o) => o.id), take: `<${offers.map((o) => o.id).join(' | ')} | own>`, ...ASK });
  }
  return { version: 1, ...(pictures == null ? {} : { pictures }), sections: out, justified: (old && old.justified) || {} };
}
// A reason from the subject answers a fault; what is simply missing has no excuse.
const MISSING = new Set(['row', 'take', 'grammar', 'boxes', 'seen', 'how', 'phone']);
export function answered(issues, why = {}) {
  return issues.map((i) => { const r = why[`${i.rule}:${i.where[i.where.length - 1]}`] || why[`${i.rule}:${i.where[0]}`] || why[i.rule]; return i.level === 'fail' && filled(r) && !MISSING.has(i.rule) ? { ...i, level: 'warn', text: `${i.text} (kept: ${r})` } : i; });
}

// ---- drawing -----------------------------------------------------------------------------------------
const CSS = `body{margin:0;padding:36px 40px 44px;background:#f4f4f2;color:#1b1b1a;font:14px/1.4 system-ui,sans-serif;display:inline-block}h1{font:600 20px/1.2 system-ui,sans-serif;margin:0 0 6px}p.top{margin:0 0 26px;color:#5b5b57;max-width:90ch}
.row{display:flex;gap:40px;flex-wrap:nowrap;margin:0 0 34px}.cell{width:548px}.cell h2{font:600 14px/1.3 system-ui,sans-serif;margin:0 0 8px}.cell h2 span{font-weight:400;color:#5b5b57}.pair{display:flex;gap:14px;align-items:flex-start}.cell p{margin:8px 0 0;font-size:12.5px;color:#3d3d3a;max-width:76ch}
.s{position:relative;background:#fff;overflow:hidden;flex:none}.w{width:432px;height:270px}.n{width:101px;height:202px}.s i{position:absolute;font-style:normal;overflow:hidden;box-sizing:border-box}
.P{background:linear-gradient(to top right,transparent calc(50% - .5px),#8e8e88 50%,transparent calc(50% + .5px)),linear-gradient(to top left,transparent calc(50% - .5px),#8e8e88 50%,transparent calc(50% + .5px)),#c9c9c3;outline:1px solid #fff}.G{background:repeating-linear-gradient(90deg,#1b1b1a 0 1px,transparent 1px 9px),#ecebe6;border:1px solid #1b1b1a}
.T{background:repeating-linear-gradient(#a6a6a0 0 2px,transparent 2px 6px)}.N{background:repeating-linear-gradient(#1b1b1a 0 1px,transparent 1px 17px)}.C{border:1.5px solid #1b1b1a;border-radius:2px;background:#fff}.L{background:#1b1b1a}.q{border:1px dashed #8e8e88;box-sizing:border-box;padding:14px;color:#5b5b57;background:none}.F,.D{color:#000;font-weight:600;letter-spacing:-.03em;white-space:nowrap;line-height:.95;text-overflow:clip}`;
function screen(boxes, [W, H], cls, words, px) {
  if (!boxes) return '';
  const lines = boxes.filter((b) => b.kind === 'D'), room = lines.reduce((s, b) => s + b.w, 0) || 1, all = (words || 'Words').split(/\s+/); let at = 0;
  const cell = (b, i) => {
    let text = ''; if (b.kind === 'D') { const last = lines.indexOf(b) === lines.length - 1, take = last ? all.length - at : Math.max(1, Math.round((b.w / room) * all.length)); text = all.slice(at, at + take).join(' ') || '…'; at += take; }
    if (b.kind === 'F') text = (/\d[\d.,]*/.exec(words || '') || ['00'])[0];
    const h = b.h * px, size = Math.min(h * 0.98, text ? (b.w * px) / Math.max(1, text.length * 0.54) : h);
    return `<i class="${b.kind}" style="left:${b.x * px}px;top:${b.y * px}px;width:${b.w * px}px;height:${Math.max(1, h)}px;z-index:${'DFTC'.includes(b.kind) ? 50 : i}${text ? `;font-size:${size.toFixed(1)}px` : ''}">${esc(text)}</i>`;
  };
  return `<div class="s ${cls}">${boxes.map(cell).join('')}</div>`;
}
const pair = (row, words) => { const d = drawn(row); return `<div class="pair">${screen(d.wide, [16, 10], 'w', words, 27)}${screen(d.narrow, [8, 16], 'n', words, 12.625)}</div>`; };
export function sheetOf(doc, job, { offers = false } = {}) {
  const title = (r) => { const s = job.said.get(r.id) || {}; return filled(s.heading) ? s.heading : r.id; };
  const cells = list(doc.sections).filter((r) => r && !filled(r.plain)).map((r) => {
    if (offers) return `<div class="row">${list(r.offered).map(layoutOf).filter(Boolean).map((l) => `<div class="cell"><h2>${esc(r.id)} · ${esc(l.id)} <span>${esc(l.name)}</span></h2>${pair({ take: l.id }, title(r))}<p>${esc(l.how)}</p></div>`).join('')}</div>`;
    const l = layoutOf(r.take), d = drawn(r); return `<div class="cell"><h2>${esc(r.id)} · ${esc(l ? l.id : r.take && !/^</.test(r.take) ? r.take : 'not chosen')} <span>${esc(r.is || '')} · ${esc(r.loud || '')}</span></h2>${d.wide ? pair(r, title(r)) : `<div class="pair"><div class="s w q">${r.take === 'sketch' ? 'the chosen sketch' : 'not drawn yet'}</div><div class="s n q"></div></div>`}<p>${esc(filled(r.how) ? r.how : r.take === 'sketch' ? 'The chosen sketch.' : '')}</p></div>`;
  });
  const rows = offers ? cells.join('') : cells.reduce((o, c, i) => { (o[Math.floor(i / 3)] ??= []).push(c); return o; }, []).map((r) => `<div class="row">${r.join('')}</div>`).join('');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Layout</title><style>${CSS}</style><body><h1>${offers ? 'Three ways to lay out each section' : 'The page, section by section'}</h1><p class="top">${offers ? 'Look before you read. Choose the one that still says what the content is when its heading is covered.' : 'Read it left to right as somebody scrolling. Two that look alike are one idea used twice.'} Crossed: a picture. Ruled: rows. Striped: text. Barred: a drawing.</p>${rows}</body></html>`;
}

// ---- reading a built page ---------------------------------------------------------------------------------
const CENTRED = (r) => r.g.line === 'centre' && r.g.lead === 'words' && r.words <= 70, BESIDE = (r) => r.g.lead === 'picture' && r.g.words === 'beside' && r.g.depth === 'flat' && r.g.edge === 'inside' && r.g.scale !== 'huge';
export async function readPage(target, { select = null, width = 1440, height = 900 } = {}) {
  const browser = await launch('compose'), site = await openTarget(target);
  try {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await page.goto(site.url, { waitUntil: 'load' });
    await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); });
    await sleep(400);
    return (await page.evaluate(SECTION_FACTS, select)).map((r) => ({ ...r, stock: r.cards ? 'cards' : BESIDE(r) ? 'picture beside text' : CENTRED(r) ? 'centred words' : null, measured: true, plain: ['footer', 'header', 'nav'].includes(r.tag) ? 'the frame of the site' : r.screens < 0.2 ? 'a sliver' : null }));
  } finally { await browser.close(); await site.close(); }
}
function advise(rows, issues, { register, seed, pictures }) {
  const bad = [...new Set(issues.filter((i) => ['cards', 'neutral', 'twins', 'one-lead', 'centred', 'told', 'stock-order'].includes(i.rule)).map((i) => i.where[i.where.length - 1]))], used = [];
  return bad.slice(0, 5).map((id) => {
    const at = rows.findIndex((r) => r.id === id), r = rows[at], shapes = shapesOf({ heading: r.heading, lead: r.text, body: r.cards ? Array(r.cards).fill('an item') : [], section: r.section });
    const offers = offersFor({ shapes: [...new Set(shapes.map((s) => s.shape))].slice(0, 3), register, words: r.words, items: r.items || null, pictures, beside: [rows[at - 1], rows[at + 1]].filter(Boolean).map((x) => x.g), used, seed: `${seed}:${id}` });
    used.push(...offers.map((o) => o.id)); return { id, heading: r.heading, is: shapes[0].shape, because: shapes[0].why, offers: offers.map((o) => ({ id: o.id, name: o.name, how: o.how, trap: o.trap, kit: o.kit || null })) };
  });
}

// ---- command line -------------------------------------------------------------------------------------------
const say = (issues) => issues.forEach((i) => console.log(`  ${i.level === 'fail' ? '!' : '?'} ${i.where.join(' + ')} [${i.rule}]: ${i.text}`));
// Nothing is offered only to make up the number.
const few = (offers, n = 3) => (offers.length >= n ? '' : `\n${offers.length ? `Only ${offers.length} of the layouts can hold` : 'None of the layouts can hold'} this: the others need pictures there are none of, or another number of items. Draw your own, or look again at what the section is.`);
const tell = (l, kit = l.kit) => `  ${l.id}: ${l.name}\n      ${l.how}\n      Not: ${l.trap}${l.phone ? `\n      At 390: ${l.phone}` : ''}${kit ? `\n      To study: node force.mjs show ${kit}` : ''}`;
function sketchText(boxes, [W, H]) { const g = Array.from({ length: H }, () => Array(W * 2).fill('·')); for (const b of boxes) for (let y = Math.floor(b.y); y < Math.max(Math.floor(b.y) + 1, Math.round(b.y + b.h)) && y < H; y++) for (let x = Math.floor(b.x * 2); x < Math.max(Math.floor(b.x * 2) + 1, Math.round((b.x + b.w) * 2)) && x < W * 2; x++) g[y][x] = b.kind; return g.map((r) => `      ${r.join('')}`).join('\n'); }

const HAS = ['photo', 'film', 'art', 'object', 'ui', 'data', 'drawing', 'place', 'words'];
const told = (o) => `  ${o.id}: ${o.name}\n      When: ${o.when}\n      ${o.how}\n      Not: ${o.trap}\n      At 390: ${o.phone}${o.kit ? `\n      To study: node force.mjs show ${o.kit}` : `\n      Drawn: node compose.mjs show ${o.id}`}`;

async function main() {
  const argv = process.argv.slice(2), cmd = argv[0], flag = (n) => argv.includes(`--${n}`), opt = (n) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : null; };
  const die = (m, code = 2) => { console.error(`compose: ${m}`); return code; };
  if (!cmd || cmd === 'help' || argv.includes('--help') || argv.includes('-h')) {
    const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
    console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); return cmd ? 0 : 2;
  }
  if (!['init', 'check', 'draw', 'read', 'offer', 'openings', 'list', 'show'].includes(cmd)) return die(`"${cmd}" is not a command. See --help.`);
  const wrong = optionError(argv, { values: ['pictures', 'items', 'words', 'is', 'loud', 'not', 'register', 'seed', 'count', 'select', 'history', 'site', 'has'], flags: ['json', 'offers', 'no-history', 'all'] }); if (wrong) return die(wrong);
  const num = (n) => (opt(n) == null ? null : Number(opt(n))); for (const n of ['pictures', 'items', 'words', 'count']) if (opt(n) != null && !(Number.isInteger(num(n)) && num(n) >= 0)) return die(`--${n} takes a whole number`);
  const VALUES = ['pictures', 'items', 'words', 'is', 'loud', 'not', 'register', 'seed', 'count', 'select', 'history', 'site', 'has'], arg = argv.slice(1).find((a, i, all) => !a.startsWith('--') && !(i && VALUES.includes(all[i - 1].replace(/^--/, '')) && all[i - 1].startsWith('--')));
  if (opt('register') && !['quiet', 'composed', 'expressive', 'radical'].includes(opt('register'))) return die('--register is quiet, composed, expressive or radical');

  if (cmd === 'list') { if (flag('json')) console.log(JSON.stringify(LAYOUTS, null, 2)); else for (const s of SHAPES) console.log(`${s}: ${GRAMMAR.shapes[s].says}\n${LAYOUTS.filter((l) => l.shapes[0] === s).map((l) => `  ${l.id.padEnd(28)} ${l.name}`).join('\n') || '  (forms of other shapes serve it)'}`); return 0; }
  if (cmd === 'show' && openingOf(arg)) { const o = openingOf(arg), d = drawn({ take: o.id }); console.log(flag('json') ? JSON.stringify(o, null, 2) : `${told(o)}\n\n${sketchText(d.wide, WIDE)}\n\n${sketchText(d.narrow, NARROW)}\n\n      ${PROPS.map((p) => `${p} ${o.grammar[p]}`).join(' · ')}`); return 0; }
  if (cmd === 'openings') {
    const kinds = [...new Set(OPENINGS.flatMap((o) => o.sites))], has = opt('has') == null ? null : opt('has').split(',').map((x) => x.trim()).filter(Boolean), odd = list(has).find((h) => !HAS.includes(h));
    if (odd) return die(`--has takes ${HAS.join(', ')} ("${odd}" is none of them)`); if (opt('site') && !kinds.includes(opt('site'))) return die(`--site takes one of ${kinds.join(', ')}`);
    if (flag('all')) { console.log(flag('json') ? JSON.stringify(OPENINGS, null, 2) : OPENINGS.map((o) => `  ${o.id.padEnd(26)} ${o.name}${o.stock ? '  [how most open: needs a reason]' : ''}`).join('\n')); return 0; }
    const at = findBuild(process.cwd()), job = at ? jobOf(at, argv) : { site: null, past: pastOf(historyFile(argv), projectId(process.cwd())), register: null, seed: 1 }, read_ = arg && !opt('site') ? fingerprint(arg, {}) : null, site = opt('site') || (read_ && (read_.site || {}).value) || job.site;
    const offers = openingsFor({ site, has, register: opt('register') || job.register, used: job.past.map((p) => p.opening).filter(Boolean), not: (opt('not') || '').split(',').filter(Boolean), seed: opt('seed') || `${job.seed}:${arg || ''}` }, num('count') || 3);
    if (flag('json')) console.log(JSON.stringify({ site, has, offers }, null, 2)); else console.log(`${site ? `For a ${site} site` : 'For any site'}${has ? `, with ${has.join(', ') || 'nothing to show but words'}` : ', whatever there is to show (--has narrows it)'}. Take the one whose reason is true here; if none is, that is the finding, and the page opens in its own way.\n\n${offers.map(told).join('\n\n')}`);
    return 0;
  }
  if (cmd === 'show') { const l = layoutOf(arg); if (!l) return die(`no layout "${arg || ''}": node compose.mjs list`); if (flag('json')) console.log(JSON.stringify(l, null, 2)); else console.log(`${tell(l)}\n\n${sketchText(drawn({ take: l.id }).wide, [16, 10])}\n\n${sketchText(drawn({ take: l.id }).narrow, [8, 16])}\n\n      ${PROPS.map((p) => `${p} ${l.grammar[p]}`).join(' · ')}\n      Holds: ${l.shapes.join(', ')}${l.room ? `; about ${l.room} words` : ''}`); return 0; }
  if (cmd === 'offer') {
    if (!arg) return die('say what the section holds: node compose.mjs offer "nine weeks from the first call to the keys"');
    if (opt('is') && !SHAPES.includes(opt('is'))) return die(`--is takes one of ${SHAPES.join(', ')}`);
    const shapes = opt('is') ? [{ shape: opt('is'), why: 'as you said' }] : shapesOf({ sees: arg, dominant: arg, body: num('items') ? Array(num('items')).fill('an item') : [] });
    const offers = offersFor({ shapes: [...new Set(shapes.map((s) => s.shape))].slice(0, 3), register: opt('register') || 'expressive', loud: opt('loud'), items: num('items'), words: num('words'), pictures: num('pictures'), not: (opt('not') || '').split(',').filter(Boolean), seed: opt('seed') || arg }, num('count') || 3);
    if (flag('json')) console.log(JSON.stringify({ is: shapes[0].shape, because: shapes[0].why, offers }, null, 2)); else console.log(`The content is ${shapes[0].shape} (${GRAMMAR.shapes[shapes[0].shape].says}): ${shapes[0].why}\n\n${offers.map((l) => tell(l)).join('\n\n')}${few(offers, num('count') || 3)}`);
    return offers.length ? 0 : 1;
  }

  const dir = findBuild(process.cwd()) || process.cwd(), job = jobOf(dir, argv), file = path.join(job.ff, 'layout.json'), there = fs.existsSync(file), doc = read(file), bent = doc && shapeError(doc, LISTS.layout);
  if (there && (!doc || bent)) return die(`cannot read .ff/layout.json${bent ? ` (${bent})` : ''}: mend it, or move it away and run init`);

  if (cmd === 'read') {
    if (!arg) return die('which page? node compose.mjs read <file|url>');
    let rows; try { rows = await readPage(arg, { select: opt('select') }); } catch (e) { return die(`could not read ${arg}: ${String(e.message || e).split('\n')[0]}`); }
    if (!rows.length) return die('no sections found: name them with --select "<css>"', 1);
    const pictures = rows.reduce((s, r) => s + r.pictures, 0), register = opt('register') || job.register, kitFirst = isKitFirst(dir), copy = kitFirst ? read(path.join(job.ff, 'copy.json')) : null, plan = new Map(list((copy || doc || {}).sections).filter(Boolean).map((r) => [r.id, kitFirst ? { id: r.id, loud: r.loud } : r])), why = kitFirst ? ((read(path.join(job.ff, 'brief.json')) || {}).justified || {}) : (doc && doc.justified) || {};
    // an act of the score is a row of the ledger under another name
    const acts = new Map(list((read(path.join(job.ff, 'flow.json')) || {}).acts).filter((a) => a && a.row).map((a) => [a.id, a.row])); for (const r of rows) if (!plan.has(r.id) && acts.has(r.id)) r.id = acts.get(r.id);
    for (const r of rows) { const p = plan.get(r.id); if (p) { r.loud = p.loud; r.series = p.series; if (filled(p.plain)) r.plain = p.plain; } }
    const issues = answered(faultsOf(rows, { register, media: pictures > 0 }), why);
    for (const r of rows) { const p = plan.get(r.id); if (!p || filled(p.plain)) continue; const off = drift(grammarOf(p), r.g); if (off.length >= 3) issues.push({ level: 'warn', rule: 'drift', where: [r.id], text: `planned ${off.map((k) => `${k} ${grammarOf(p)[k]}`).join(', ')}; built ${off.map((k) => r.g[k]).join(', ')}. Build what was drawn, or change the row and say why` }); }
    const fails = issues.filter((i) => i.level === 'fail'), advice = advise(rows, issues, { register, seed: job.seed, pictures });
    const out = outDir('compose', new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19), dir), report = path.join(out, 'sections.json'); fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(report, `${JSON.stringify({ target: arg, rows: rows.map(({ text, ...r }) => r), issues, advice }, null, 1)}\n`); record('compose', { page: arg, pass: !fails.length, fails: fails.length, sections: rows.length, report: path.relative(dir, report) }, dir);
    if (flag('json')) { console.log(JSON.stringify({ status: fails.length ? 'FAIL' : 'PASS', rows: rows.map(({ text, ...r }) => r), issues, advice, report }, null, 2)); return fails.length ? 1 : 0; }
    console.log(`${rows.length} sections of ${arg}\n`);
    for (const r of rows) console.log(`  ${String(r.id).slice(0, 14).padEnd(15)}${String(r.screens).padStart(5)} screens  ${['lead', 'weight', 'scale', 'line', 'edge', 'depth', 'density'].map((p) => r.g[p]).join(', ')}${r.stock ? `  [${r.stock}]` : ''}  ${r.heading.slice(0, 44)}`);
    console.log(fails.length ? `\n${fails.length} thing(s) to change:` : '\nThe sections hold as a sequence.'); say(issues);
    for (const a of advice) console.log(`\nInstead, for ${a.id}${a.heading ? ` ("${a.heading.slice(0, 50)}")` : ''}: the content is ${a.is} (${a.because})\n${a.offers.map((o) => tell(o)).join('\n')}${few(a.offers)}`);
    console.log(`\nReport: ${path.relative(process.cwd(), report) || report}`);
    return fails.length ? 1 : 0;
  }
  if (['init', 'check', 'draw'].includes(cmd) && isKitFirst(dir)) return die('in this build each section stands on a piece of the kit: node foundation.mjs plan, look, check. read, offer, openings, list and show work here', 1);
  if (cmd === 'init') {
    if (!job.ledger.length) return die('no taste brief here, and its ledger says which sections there are (references/taste.md §1). For one section on its own: node compose.mjs offer "<what it holds>"', 1);
    const next = skeleton(job, doc, { pictures: num('pictures') }); fs.writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`);
    for (const r of next.sections) if (list(r.offered).length && !layoutOf(r.take) && r.take !== 'own') console.log(`${r.id} (${r.loud}) is ${r.is}: ${r.because}\n${r.offered.map((id) => `  ${id.padEnd(28)} ${layoutOf(id).name}`).join('\n')}${few(r.offered)}`);
    console.log(`\n.ff/layout.json ${doc ? 'kept, with a row for every section' : 'written'}. Look before you choose: node compose.mjs draw --offers. The three are a start: "own" is as good, with its ten properties and its boxes. Then node compose.mjs check`);
    return 0;
  }
  if (!doc) return die('no layout here: node compose.mjs init', 1);
  if (cmd === 'draw') {
    const html = sheetOf(doc, job, { offers: flag('offers') }), at = path.join(job.ff, flag('offers') ? 'layout-offers.html' : 'layout.html'); fs.writeFileSync(at, html);
    const { browser, why } = await tryLaunch(); if (!browser) { console.log(`${path.relative(process.cwd(), at)} written; no picture of it: ${why}`); return 0; }
    try { await renderHtml(browser, html, at.replace(/\.html$/, '.jpg'), { quality: 82 }); } finally { await browser.close(); }
    console.log(`Look at ${path.relative(process.cwd(), at.replace(/\.html$/, '.jpg'))}`); return 0;
  }
  const issues = answered(checkLayout(doc, { ledger: job.ledger, register: job.register, media: doc.pictures !== 0, site: job.site, past: job.past }), doc.justified || {}), fails = issues.filter((i) => i.level === 'fail');
  if (!fails.length) rememberTaste(job.history, job.me, { sections: list(doc.sections).map((r) => r.take).filter(layoutOf), ...(job.site ? { site: job.site } : {}), ...((id) => (openingOf(id) ? { opening: id } : {}))((list(doc.sections).find((r) => r && r.take === 'sketch') || {}).like) });
  if (flag('json')) console.log(JSON.stringify({ status: fails.length ? 'FAIL' : 'PASS', sections: list(doc.sections).filter((r) => r && !filled(r.plain)).length, issues }, null, 2));
  else { console.log(fails.length ? `THE LAYOUT: not yet. ${fails.length} thing(s) to answer again:` : 'THE LAYOUT: holds. Look at it once as a page: node compose.mjs draw'); say(issues); }
  return fails.length ? 1 : 0;
}
if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) process.exit(await main());
