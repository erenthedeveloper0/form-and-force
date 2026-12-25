#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The quality bar. Before a page is planned, one website that really won an Awwwards annual award is chosen as its
// benchmark: how good this has to be, and what can be learned from it. It is never the client's direction, never a source of
// parts (the kit is), and never something to look like.
//
// The winners are in benchmarks.json, read from the official lists: which award exactly, by whom, what the address showed on
// the day it was checked, and principles written by looking at it. A Site of the Year is never confused with a Site of the
// Month, a Site of the Day or an honourable mention; those can support a benchmark, and are called what they are.
//
// Usage (from the project folder):
//   node benchmark.mjs select ["<brief>"] [--not id,id] [--site <type>] [--register <r>]
//                              the winner closest to this job, with the reason, and the next two; writes .ff/benchmark.json
//   node benchmark.mjs use <slug or address>    the user named one: a Site of the Year is checked as one; anything else is kept
//                              as the user's reference and never called a winner
//   node benchmark.mjs none --because "<the user's words>"    no benchmark, only when the user asked for none
//   node benchmark.mjs look    opens the site in a browser, six stops and a phone: one sheet to look at (kept in .ff, never published)
//   node benchmark.mjs verify  asks the official lists again whether it is a Site of the Year (needs the network)
//   node benchmark.mjs check   the card and the mapping: three to five principles, each turned into something of the client's own
//   node benchmark.mjs ask     the principles as questions, for whoever judges the built page
//   node benchmark.mjs list [--all]             the winners this list knows
//   Options: --json, --no-history
//
// Exit codes: 0 holds, 1 something to answer, 2 bad input. Only look needs a browser. Zero dependencies; Node 18+.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { filled, said, stems } from './concept.mjs';
import { findBuild, outDir, record } from './evidence.mjs';
import { fingerprint } from './force.mjs';
import { historyFile, loadHistory, projectId, saveHistory } from './history.mjs';
import { SHAPES, optionError, shapeError } from './input.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), list = (v) => (Array.isArray(v) ? v : []);
export const REGISTRY = JSON.parse(fs.readFileSync(path.join(HERE, 'benchmarks.json'), 'utf8'));
export const WINNERS = REGISTRY.winners;
const MAIN = 'Site of the Year', ANSWERS = new Set(['live', 'changed']);
const BLANK = { here: '<the same principle, made of this client\'s own facts and material>', where: '<the id of the section it is built in>', refine: '<what is ours in it: how nobody would think of the benchmark when seeing it>' };
// words that say what kind of site it is, and nothing about its subject
const KIND = new Set('studio portfolio shop company product agency busines service local small world launch design range several one'.split(' '));
const VERB = /\b(?:please|create|make|build|design|need|want|with|that|this|from|about|your|have|page|site|website|web|for|and|the|our|new|can|you)\b/gi;
const terms = (t) => new Set((String(t || '').toLowerCase().replace(VERB, ' ').match(/[\p{L}]{3,}/gu) || []).map((w) => w.replace(/s$/, '').replace(/(?<=photograph)\w+$/, '')));
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const host = (u) => String(u || '').replace(/^[a-z]+:\/\//i, '').replace(/^www\./, '').replace(/[/?#].*$/, '').toLowerCase();
const says = (w) => w.award.map((a) => (a.startsWith('listed') ? `${a} (${w.year}; the official list does not say in which category)` : `${a} ${w.year}`)).join(' and ');

// ---- choosing -----------------------------------------------------------------------------
// ctx: { site, register, text, recent: [slugs of other projects, latest last], not: [slugs] }. A benchmark is chosen for what it
// can teach this job, never because it is the newest. One that nobody could look at is not offered: there is nothing to learn
// from a name. Returns [{ winner, points, why: [] }], best first.
export function rank(ctx) {
  const mine = terms(ctx.text), recent = list(ctx.recent).slice(-4), near = { docs: ['editorial', 'saas'], dashboard: ['saas', 'product'], service: ['place', 'studio'], place: ['service', 'editorial'], studio: ['portfolio'], portfolio: ['studio'] }[ctx.site] || [];
  return WINNERS.filter((w) => list(w.principles).length && ANSWERS.has(w.state) && !list(ctx.not).includes(w.slug)).map((w) => {
    const why = [], at = w.fits.indexOf(ctx.site), beside = near.map((n) => w.fits.indexOf(n)).filter((i) => i >= 0);
    let p = at >= 0 ? 6 - at : beside.length ? 2.5 - Math.min(...beside) * 0.5 : 0;
    if (at >= 0) why.push(at === 0 ? `made for the same kind of site (${ctx.site})` : `its lessons hold for a ${ctx.site} site`); else if (beside.length) why.push(`the nearest kind of site that has won (${near.find((n) => w.fits.includes(n))})`);
    if (w.registers.includes(ctx.register)) { p += w.registers[0] === ctx.register ? 2 : 1.5; why.push(`as ${ctx.register} as this has to be`); } else p -= 1;
    const shared = [...terms(w.serves)].filter((s) => mine.has(s)); if (shared.length) { p += Math.min(5, shared.reduce((a, s) => a + (KIND.has(s) ? 0.5 : 3.5), 0)); why.push(`its lessons serve this brief (${shared.slice(0, 3).join(', ')})`); }
    // the award for the whole year is the bar; a winner of one category has to be clearly closer to the job
    if (w.award.includes(MAIN)) { p += 2; why.push('the main award of its year'); }
    if (w.state === 'changed') p -= 0.75;
    const ago = recent.lastIndexOf(w.slug); if (ago >= 0) { p -= 3 - (recent.length - 1 - ago) * 0.6; }
    return { winner: w, points: Number(p.toFixed(2)), why };
  }).sort((a, b) => b.points - a.points || a.winner.slug.localeCompare(b.winner.slug));
}
// How far the best one is from the job: said in the card, because the closest winner is not always close.
export function limitsOf(w, ctx) {
  const out = []; if (ctx.site && !w.fits.includes(ctx.site)) out.push(`no winner that can still be looked at was made for a ${ctx.site} site: take the principles, not the pacing`);
  if (ctx.register && !w.registers.includes(ctx.register)) out.push(`it is louder or quieter than this job (${w.registers.join(', ')} against ${ctx.register})`);
  const same = w.award.includes(MAIN) || w.award.some((a) => a.startsWith('listed')) ? null : WINNERS.find((x) => x.year === w.year && x.award.includes(MAIN));
  if (same) out.push(`it won its year in one category (${w.award.join(', ')}); the main award of ${w.year} went to ${same.name}`);
  if (w.state === 'changed') out.push('what stands at its address may be later than the version that won');
  return out;
}

// ---- the card ---------------------------------------------------------------------------------
export function cardOf(w, { source = 'auto', why = [], limits = [] } = {}) {
  return { version: 1, source, card: { slug: w.slug, name: w.name, award: says(w), year: w.year, by: w.by, official: w.official, site: w.site, state: `${REGISTRY.states[w.state] || w.state} (checked ${REGISTRY.checked})`, listedIn: REGISTRY.sources.archive, why, limits, strengths: w.strengths, leave: list(w.leave), ...(w.note ? { note: w.note } : {}) },
    supporting: [], map: list(w.principles).map((p) => ({ says: p.says, seen: p.seen, ask: p.ask, ...BLANK })) };
}
const TO_WRITE = () => [1, 2, 3].map(() => ({ says: '<a principle that would hold for another subject: composition, pacing, hierarchy, type, colour, motion, storytelling>', seen: '<where you saw it on the site: node benchmark.mjs look>', ask: '<the question that shows whether our page does it>', ...BLANK }));
// What the user named. In the official lists it is a Site of the Year; outside them it is the user's reference, and no more is said.
export function given(what) {
  const key = String(what || '').trim(), slug = (/awwwards\.com\/sites\/([\w-]+)/i.exec(key) || [])[1] || key.toLowerCase().replace(/^https?:\/\/(?:www\.)?/, ''), at = host(key);
  const w = WINNERS.find((x) => x.slug === slug || x.name.toLowerCase() === key.toLowerCase() || (at.includes('.') && !at.includes('awwwards.') && host(x.site) === at));
  if (w) return { ...cardOf(w, { source: 'user', why: ['named by the user'], limits: limitsOf(w, {}) }), ...(list(w.principles).length ? {} : { map: TO_WRITE() }) };
  const a = REGISTRY.archive.sites.find(([s, t]) => s === slug || t.toLowerCase() === key.toLowerCase());
  if (a) return { version: 1, source: 'user', card: { slug: a[0], name: a[1], award: `listed among the Sites of the Year (entered Awwwards in ${a[2]}; the official list does not say in which category)`, year: a[2], by: 'unknown: read it on the award page', official: `https://www.awwwards.com/sites/${a[0]}`, site: 'unknown: read it on the award page', state: 'not looked at', listedIn: REGISTRY.sources.archive, why: ['named by the user'], limits: [], strengths: [], leave: ['<what belongs to them: the layout, the mark, the pictures, the words, the colour>'] }, supporting: [], map: TO_WRITE() };
  if (!/^https?:\/\/|^[\w-]+(?:\.[\w-]+)+/i.test(key)) return null;
  return { version: 1, source: 'user-reference', card: { slug: null, name: at, award: null, year: null, by: 'unknown', official: null, site: /^https?:/i.test(key) ? key : `https://${key}`, state: 'not looked at', listedIn: null, why: ['named by the user'], limits: [`not in the official list of Sites of the Year as it was read on ${REGISTRY.checked}: it is the user's reference, and is never called a Site of the Year (node benchmark.mjs verify asks the list again)`], strengths: [], leave: ['<what belongs to them: the layout, the mark, the pictures, the words, the colour>'] }, supporting: [], map: TO_WRITE() };
}

// ---- the check --------------------------------------------------------------------------------
// sections: the ids of the page's sections once they are planned, or null before. Returns [{ where, level, text }].
export function checkBenchmark(doc, { sections = null, facts = [] } = {}) {
  const out = [], fail = (where, text) => out.push({ where, level: 'fail', text }), warn = (where, text) => out.push({ where, level: 'warn', text });
  if (!doc) { fail('benchmark', 'no benchmark is chosen: node benchmark.mjs select'); return out; }
  if (doc.source === 'none') { if (!said(doc.because, 2)) fail('benchmark', 'a page without a benchmark says that the user asked for that (because)'); return out; }
  const c = doc.card || {}, known = WINNERS.find((w) => w.slug === c.slug), listed = REGISTRY.archive.sites.some(([s]) => s === c.slug);
  if (!filled(c.name) || !filled(c.site)) fail('card', 'the card names no site');
  // The status of an award is copied from the official list, never written by hand.
  if (c.award && !known && !listed && !c.verified) fail('card', `"${c.name}" is called ${c.award}, and the official lists do not have it. Take the claim out, or node benchmark.mjs verify`);
  if (known && c.award !== says(known)) fail('card', `the award of ${known.name} is "${says(known)}"; the card says "${c.award || 'nothing'}"`);
  for (const s of list(doc.supporting)) if (/site of the year|\bSOTY\b/i.test(`${s && s.award}`) && !WINNERS.some((w) => w.slug === s.slug) && !REGISTRY.archive.sites.some(([x]) => x === s.slug)) fail('supporting', `${s.name || s.site} is not a Site of the Year: say what it is (Site of the Day, Site of the Month, honourable mention)`);
  const map = list(doc.map).filter(Boolean), used = map.filter((m) => filled(m.here));
  if (used.length < 3) fail('map', `${used.length} of its principles are turned into something of the client's own; three to five are`);
  if (used.length > 5) warn('map', `${used.length} principles: a page that follows them all follows a site. Keep the five that matter`);
  const its = new Set(list(known && known.leave).map((x) => x.toLowerCase()));
  for (const [i, m] of used.entries()) {
    const at = `principle ${i + 1}`;
    if (!filled(m.says) || !filled(m.seen)) fail(at, 'say what the principle is, and where on the site it was seen');
    if (!said(m.here, 6)) fail(at, 'here: a sentence about what this page does, with this client\'s material');
    else { const a = stems(m.here), b = stems(m.says); if (b.size && [...b].filter((s) => a.has(s)).length / b.size > 0.8) fail(at, 'here repeats the principle. Say what it becomes for this client'); }
    if (!said(m.refine, 4)) fail(at, 'refine: what in it is ours, so that nobody thinks of the benchmark');
    if ([...its].some((x) => x.length > 8 && `${m.here} ${m.refine}`.toLowerCase().includes(x))) fail(at, 'takes something that belongs to the benchmark (card.leave): the principle, never the thing');
    if (sections && !sections.includes(m.where)) fail(at, `where is the id of a section of this page (${sections.join(', ')})`);
  }
  if (facts.length && used.length && !used.some((m) => facts.some((f) => [...stems(f)].filter((s) => stems(m.here).has(s)).length >= 2))) warn('map', 'none of the principles is tied to a fact of the subject: they would fit any client');
  return out;
}

// ---- reading and writing ---------------------------------------------------------------------------
export function loadBenchmark(dir) { const d = read(path.join(dir, '.ff', 'benchmark.json')); return d && !shapeError(d, SHAPES.benchmark) ? d : null; }
export function contextFor(dir, brief = '') {
  const ff = path.join(dir, '.ff'), plan = read(path.join(ff, 'plan.json')), req = read(path.join(ff, 'request.json')), b = read(path.join(ff, 'brief.json')) || {}, words = brief || (plan && plan.brief) || (req && req.brief) || '', r = (b.reading && filled(b.reading.site) && b.reading) || plan || (req && req.reading) || {};
  const fp = words ? fingerprint(words, {}) : null;
  return { site: r.site || (fp && fp.site.value) || null, register: r.register || (fp && fp.register.value) || 'expressive', text: [words, b.is, b.for, (b.idea || {}).line].filter(filled).join('. ') };
}
export function choose(dir, { brief = '', not = [], history = null, site = null, register = null } = {}) {
  const ctx = contextFor(dir, brief); if (site) ctx.site = site; if (register) ctx.register = register;
  const h = loadHistory(history), me = projectId(dir);
  return { ctx, ranked: rank({ ...ctx, not, recent: list(h.benchmarks).filter((x) => x.project !== me).map((x) => x.slug) }) };
}
function remember(file, dir, slug) { if (!file || !slug) return; const h = loadHistory(file), me = projectId(dir); h.benchmarks = [...list(h.benchmarks).filter((x) => x.project !== me), { project: me, slug }].slice(-20); saveHistory(file, h); }
export function sayCard(doc) {
  if (doc.source === 'none') return `No benchmark, as the user asked: "${doc.because}"`;
  const c = doc.card, L = [`BENCHMARK · ${c.name}${c.by && !/^unknown/.test(c.by) ? `, by ${c.by}` : ''}`, `  Award     ${c.award || 'none that is known: a reference the user named'}${c.verified ? ` (asked again on ${c.verified})` : ''}`];
  if (c.official) L.push(`  Official  ${c.official}`); L.push(`  Site      ${c.site}   ${c.state}`);
  if (c.why.length) L.push(`  Why       ${c.why.join('; ')}`); if (list(c.limits).length) L.push(`  Limits    ${c.limits.join('; ')}`); if (c.note) L.push(`  Note      ${c.note}`);
  L.push('  Learn'); for (const m of list(doc.map)) L.push(`    · ${m.says}${filled(m.seen) ? `\n        there: ${m.seen}` : ''}${filled(m.here) ? `\n        here:  ${m.here}${filled(m.where) ? ` (${m.where})` : ''}` : ''}`);
  if (list(c.leave).some(filled)) L.push(`  Leave     ${c.leave.join('; ')}, and everything else that is theirs: layout, mark, pictures, words, code`);
  return L.join('\n');
}

// ---- looking, and asking the official lists -----------------------------------------------------------
async function look(dir, card) {
  const { launch, glArgs, renderHtml, dataUri, esc, sleep } = await import('./browser.mjs'), out = outDir('benchmark', card.slug || host(card.site), dir), files = [];
  // Nothing is measured here, so the machine's own graphics may draw it: a heavy WebGL site takes 12 s a picture in software and 0.05 s this way.
  const browser = await launch('benchmark', undefined, { args: glArgs('gpu') }), stop = Date.now() + 60000;
  try {
    const views = [{ width: 1440, height: 900 }, { width: 390, height: 844, phone: true }];
    await Promise.all(views.map(async (v) => {
      const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height }, isMobile: !!v.phone, hasTouch: !!v.phone }), page = await ctx.newPage();
      const shot = async (n) => { const f = path.join(out, `${n}.jpg`); await page.screenshot({ path: f, type: 'jpeg', quality: 64, timeout: 20000 }); files.push(f); };
      try { await page.goto(card.site, { waitUntil: 'domcontentloaded', timeout: 30000 }); await sleep(7000); await shot(v.phone ? 'phone-0' : 'wide-0');
        for (let i = 1; i <= (v.phone ? 2 : 5) && Date.now() < stop; i++) { await page.mouse.move(v.width / 2, v.height / 2); for (let k = 0; k < 4; k++) { await page.mouse.wheel(0, v.height / 2); await sleep(150); } await sleep(900); await shot(`${v.phone ? 'phone' : 'wide'}-${i}`); }
      } catch { /* what was caught is on the sheet; nothing caught is said below */ } await ctx.close();
    }));
    if (!files.length) return null;
    files.sort(); const sheet = path.join(out, 'look.jpg');
    await renderHtml(browser, `<body style="margin:0;padding:16px;background:#6b6b6b;width:1560px"><p style="font:600 16px system-ui;color:#fff;margin:0 0 12px">${esc(card.name)}: to learn from, not to copy</p><div style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start">${files.sort((a, b) => Number(/phone/.test(a)) - Number(/phone/.test(b)) || a.localeCompare(b)).map((f) => `<img src="${dataUri(f)}" style="width:${/phone/.test(f) ? 200 : 500}px">`).join('')}</div></body>`, sheet, { quality: 74 });
    return sheet;
  } finally { await browser.close(); }
}
async function verify(card) {
  const get = async (u) => { const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; form-and-force)' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`${new URL(u).host} answered ${r.status}`); return r.text(); };
  const slug = card.slug || (/awwwards\.com\/sites\/([\w-]+)/.exec(card.official || '') || [])[1] || null, pages = [];
  for (const p of ['', '?page=2', '?page=3']) { try { pages.push(await get(REGISTRY.sources.archive + p)); } catch (e) { if (!p) throw e; break; } }
  const all = pages.join('\n'), slugs = new Set([...all.matchAll(/&quot;slug&quot;:&quot;([\w-]+)&quot;|"\/sites\/([\w-]+)"/g)].map((m) => m[1] || m[2]));
  if (slugs.size < 10) throw new Error('the official list could not be read as a list');
  return slug ? slugs.has(slug) : null;
}

async function main() {
  const argv = process.argv.slice(2), cmd = argv[0], flag = (n) => argv.includes(`--${n}`), opt = (n) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null; };
  const die = (m, code = 2) => { console.error(`benchmark: ${m}`); return code; }, VALUES = ['not', 'because', 'site', 'register', 'history'];
  if (!cmd || cmd === 'help' || flag('help') || argv.includes('-h')) {
    const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
    console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); return cmd ? 0 : 2;
  }
  if (!['select', 'use', 'none', 'look', 'verify', 'check', 'ask', 'list', 'show'].includes(cmd)) return die(`"${cmd}" is not a command. See --help.`);
  const wrong = optionError(argv, { values: VALUES, flags: ['json', 'all', 'no-history'] }); if (wrong) return die(wrong);
  const arg = argv.slice(1).filter((a, i, all) => !a.startsWith('--') && !(i && all[i - 1].startsWith('--') && VALUES.includes(all[i - 1].slice(2)))).join(' ');
  if (cmd === 'list') {
    const rows = WINNERS.filter((w) => flag('all') || (list(w.principles).length && ANSWERS.has(w.state)));
    if (flag('json')) console.log(JSON.stringify(flag('all') ? REGISTRY : rows, null, 2));
    else { for (const w of rows) console.log(`${w.slug.padEnd(30)} ${says(w).slice(0, 62).padEnd(64)} ${w.state.padEnd(12)} ${w.fits.join(', ')}`); if (flag('all')) for (const [s, t, y] of REGISTRY.archive.sites) console.log(`${s.padEnd(38)} listed among the Sites of the Year (entered ${y}); not looked at: ${t}`); console.log(`\nRead from ${REGISTRY.sources.archive} on ${REGISTRY.checked}.`); }
    return 0;
  }
  const dir = findBuild(process.cwd()) || process.cwd(), ff = path.join(dir, '.ff'), file = path.join(ff, 'benchmark.json'), here = fs.existsSync(ff), hist = historyFile(argv);
  const keep = (doc) => { if (here) fs.writeFileSync(file, `${JSON.stringify(doc, null, 2)}\n`); }, there = fs.existsSync(file), old = loadBenchmark(dir);
  if (there && !old && !['select', 'use', 'none'].includes(cmd)) return die('cannot read .ff/benchmark.json: mend it, or run select again');
  if (cmd === 'select') {
    if (!arg && !here) return die('give the brief in quotes, or run it inside a build');
    const { ctx, ranked } = choose(dir, { brief: arg, not: (opt('not') || '').split(',').map((x) => x.trim()).filter(Boolean), history: hist, site: opt('site'), register: opt('register') }), best = ranked[0];
    if (!best) return die('no winner is left to choose from', 1);
    const doc = cardOf(best.winner, { why: best.why, limits: limitsOf(best.winner, ctx) }); keep(doc); if (here) remember(hist, dir, best.winner.slug);
    const next = ranked.slice(1, 3).map((r) => ({ slug: r.winner.slug, name: r.winner.name, award: says(r.winner), why: r.why }));
    if (flag('json')) console.log(JSON.stringify({ ...doc, next }, null, 2));
    else console.log(`${sayCard(doc)}\n\n  Also close: ${next.map((n) => `${n.name} (${n.slug}: ${n.why.slice(0, 2).join(', ')})`).join('; ')}\n${here ? '\nLook at it once (node benchmark.mjs look). Then answer "here", "where" and "refine" for three to five principles in .ff/benchmark.json: what each becomes for this client. Another one: node benchmark.mjs use <slug>.' : ''}`);
    return 0;
  }
  if (cmd === 'use') {
    const doc = given(arg); if (!doc) return die(`"${arg}" is neither a winner this list knows nor an address (node benchmark.mjs list --all)`);
    keep(doc); if (here) remember(hist, dir, doc.card.slug); if (flag('json')) console.log(JSON.stringify(doc, null, 2)); else console.log(sayCard(doc)); return 0;
  }
  if (cmd === 'none') {
    const why = opt('because'); if (!said(why, 2)) return die('--because takes the user\'s own words: a page has a benchmark unless the user wants none');
    keep({ version: 1, source: 'none', because: why, map: [] }); console.log(`No benchmark: "${why}". Say so in the report.`); return 0;
  }
  if (!old) return die('no benchmark here: node benchmark.mjs select', 1);
  if (cmd === 'show') { console.log(flag('json') ? JSON.stringify(old, null, 2) : sayCard(old)); return 0; }
  if (cmd === 'ask') { const q = list(old.map).filter((m) => filled(m.here)); console.log(old.source === 'none' ? 'No benchmark to ask about.' : `The bar is ${old.card.name}${old.card.award ? ` (${old.card.award})` : ''}. The page is not compared with it for likeness: looking like it is a fault.\n${q.map((m, i) => `  ${i + 1}. ${m.ask}\n     Meant here: ${m.here}${filled(m.where) ? ` (${m.where})` : ''}`).join('\n')}`); return 0; }
  if (cmd === 'verify') {
    if (old.source === 'none') return die('there is no benchmark to verify', 1);
    let ok; try { ok = await verify(old.card); } catch (e) { return die(`the official list could not be read (${e.message}): the card keeps what was read on ${REGISTRY.checked}`, 1); }
    if (ok) { old.card.verified = new Date().toISOString().slice(0, 10); if (!old.card.award) old.card.award = 'listed among the Sites of the Year'; keep(old); console.log(`${old.card.name} is in the official list of Sites of the Year (${REGISTRY.sources.archive}).`); return 0; }
    console.log(`${old.card.name} is NOT in the official list of Sites of the Year. It can be a reference; it is never called a Site of the Year.`); return 1;
  }
  if (cmd === 'look') {
    if (old.source === 'none') return die('there is no benchmark to look at', 1);
    if (!/^https?:/.test(old.card.site)) return die('the card has no address yet: read it on the award page and write it into card.site', 1);
    let sheet = null; try { sheet = await look(dir, old.card); } catch (e) { return die(`it could not be opened (${String(e.message).split('\n')[0]}). Work from the principles that are written down, and say in the report that nobody looked`, 1); }
    record('benchmark look', { site: old.card.site, pass: !!sheet, ...(sheet ? { report: sheet } : {}) }, dir);
    if (!sheet) return die('it answered, and nothing could be photographed. Work from the principles that are written down, and say in the report that nobody looked', 1);
    old.card.lookedAt = new Date().toISOString().slice(0, 10); keep(old); console.log(`Look at ${path.relative(process.cwd(), sheet)}. It stays on this machine: no picture of it goes into the project.`); return 0;
  }
  const copy = read(path.join(ff, 'copy.json')), kit = read(path.join(ff, 'kit.json')), facts = list(((read(path.join(ff, 'direction.json')) || {}).subject || {}).facts).map((f) => f && f.text).filter(filled);
  const issues = checkBenchmark(old, { sections: kit && copy ? list(copy.sections).map((s) => s && s.id) : null, facts }), fails = issues.filter((i) => i.level === 'fail');
  if (flag('json')) console.log(JSON.stringify({ status: fails.length ? 'FAIL' : 'PASS', issues }, null, 2));
  else { console.log(fails.length ? `THE BENCHMARK: not yet. ${fails.length} thing(s) to answer:` : 'THE BENCHMARK: holds.'); for (const i of issues) console.log(`  ${i.level === 'fail' ? '!' : '?'} ${i.where}: ${i.text}`); }
  return fails.length ? 1 : 0;
}
if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) process.exit(await main());
