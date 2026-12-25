#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The words of the page, written before there is any markup and held to until it ships. An agent that writes copy while
// it writes HTML writes to fill the boxes; this makes it write from the facts, section by section, first.
// The draft is .ff/copy.json: what the thing is in one plain sentence, the one action, the limit the page admits, and for
// each section a heading, a lead, the running text and what the visitor sees there. In a build that starts from the kit it is
// the plan of the screens too: one purpose, what leads and where, how loud, what moves. The kit is asked with these rows.
//
//   check  reads the draft: does the opening tell a stranger what this is, does each heading say something only this
//          subject can say, is every figure and every claim in a fact, do the words fit the voice and the ledger.
//   page   reads the built page: is what was written there, and is anything there that nobody could have known (a count
//          of clients, a prize, a percentage), or a link that does not say where it goes.
//
// Usage (from the project folder):
//   node copy.mjs init [--treatment T1]        writes the empty draft with the sections this kind of site needs (yours to change),
//                                              or keeps yours and adds rows; --explore: for the first-ranked idea
//   node copy.mjs check [--json]               the draft
//   node copy.mjs page [<file or folder>] [--json]   the page's source against the draft (default: this project)
//   node copy.mjs show                         the draft as plain text, to read aloud
//
// A rule that does not fit has an answer: "justified": {"<rule>": "<the reason, from the subject>"}. Invented figures and
// claims have none. Exit codes: 0 holds, 1 something to answer again, 2 bad input. Zero dependencies; Node 18+.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { filled, said, stems, tiedTo, vocabulary } from './concept.mjs';
import { sourceFiles } from './evidence.mjs';
import { SHAPES, optionError, shapeError } from './input.mjs';
import { CLAIM, CONTRAST_FRAME, COPY_CLICHES, COUNT, GENERIC_HEADINGS, RESIDUE, SLOP_WORDS, TRIPLET, VAGUE_LABEL, copyOf } from './lexicon.mjs';
import { isKitFirst, tasteOf, tidyCopy } from './ledger.mjs';
import { checkScreens, screensFor } from './sections.mjs';
import { WORDS } from './taste.mjs';

const list = (v) => (Array.isArray(v) ? v : []);
const wordsIn = (t) => String(t || '').match(/[\p{L}\p{N}][\p{L}\p{N}'’.,-]*/gu) || [];
const plain = (t) => String(t || '').toLowerCase().replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const short = (t, n = 70) => { const s = String(t || ''); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };
const PLAIN_SECTIONS = new Set(['form', 'faq', 'pricing', 'footer', 'cta', 'index', 'logos', 'navigation', 'contact', 'booking', 'specs', 'archive', 'docs', 'recognition']);   // where a visitor scans for the plain word

// ---- the draft ----------------------------------------------------------------------
const row = (r) => ({ id: r.id, section: r.section, job: r.job || '<its one job>', sees: '<what the visitor sees here: which picture, drawing, table or piece of the product>', heading: '<the point of this section, not its name>', lead: '<one sentence it adds; or leave it out>', body: [], action: null, facts: ['F?'], sample: false });
export const TEMPLATE = {
  version: 1, treatment: 'T1',
  is: '<what this is, for somebody who has never heard of it: the trade, and the place or the buyer. No adjective>',
  limit: '<what it is not for, does not do, or when it is closed: the one thing the page admits. Or "none: <why>">',
  action: { label: '<a verb and what the visitor gets>', then: '<what happens after they press it>' },
  sections: [], justified: {},
};
export function skeleton(ledger, treatment, old = null) {
  const have = new Map(list(old && old.sections).map((s) => [s.id, s]));
  return { ...TEMPLATE, ...(old || {}), treatment, sections: ledger.map((r) => have.get(r.id) || row(r)) };
}

// ---- figures ------------------------------------------------------------------------
const figures = (t) => (String(t || '').match(/\d[\d.,:]*\d|\d/g) || []).map((n) => n.replace(/[.,:](?=\d{3}\b)/g, '').replace(/,/g, '.'));
// Everything the project is known to have said: its facts, its brief, its brand. An unknown is not a source.
export function known(ctx) {
  const facts = list(ctx.subject && ctx.subject.facts).filter((f) => f && f.status !== 'unknown').map((f) => f.text);
  const text = [...facts, ctx.brief, JSON.stringify((ctx.subject && ctx.subject.brand) || {})].join('\n');
  return { text, figures: new Set(figures(text)) };
}
const unsupported = (line, k) => figures(line).filter((n) => !k.figures.has(n));
function claimIn(line, k) { const m = CLAIM.exec(line); return m && !plain(k.text).includes(plain(m[0])) ? m[0] : null; }

// ---- the check ------------------------------------------------------------------------
// ctx: { subject, taste, brief }. Returns [{ where, rule, level, text }].
export function checkCopy(doc, ctx) {
  const out = [], why = (doc && doc.justified) || {}, say = (level) => (where, rule, text) => { if (level === 'fail' && filled(why[rule]) && !NO_EXCUSE.has(rule)) out.push({ where, rule, level: 'warn', text: `${text} (kept: ${why[rule]})` }); else out.push({ where, rule, level, text }); };
  const fail = say('fail'), warn = say('warn');
  if (!doc || typeof doc !== 'object') { fail('copy.json', 'draft', 'there is no draft: node copy.mjs init writes an empty one'); return out; }
  const facts = new Map(list(ctx.subject && ctx.subject.facts).map((f) => [f.id, f])), own = vocabulary([...facts.values()]), name = (((ctx.subject || {}).brand || {}).name || {}).text || '', k = known(ctx);
  const taste = ctx.taste || {}, voice = taste.voice || {}, rows = new Map(list(taste.ledger).map((r) => [r.id, r]));
  const sections = list(doc.sections).filter(Boolean);

  if (taste.treatment && doc.treatment !== taste.treatment) fail('treatment', 'draft', `the draft was written for ${doc.treatment || 'nothing'} and the taste brief for ${taste.treatment}: node copy.mjs init, and answer again what no longer holds`);
  if (!said(doc.is, 5)) fail('is', 'what-it-is', 'say what this is in one plain sentence, for somebody who has never heard of it');
  if (!filled(doc.limit)) warn('limit', 'limit', 'name one thing it is not for, or does not do: a page that admits something is believed about the rest');
  const act = doc.action || {};
  if (!filled(act.label)) fail('action', 'action', 'name the one action: a verb, and what the visitor gets');
  else {
    if (VAGUE_LABEL.test(act.label.trim())) fail('action', 'action', `"${act.label}" could be on any page: say what the visitor gets`);
    if (wordsIn(act.label).length > 6) warn('action', 'action', `${wordsIn(act.label).length} words on a button`);
    if (!filled(act.then)) fail('action', 'action', 'say what happens after it (action.then): the page and the button have to agree');
  }
  if (taste.kitFirst) for (const i of checkScreens(sections, { scope: ctx.scope, register: ctx.register })) (i.level === 'fail' ? fail : warn)(i.where, i.rule, i.text);
  for (const id of rows.keys()) if (!sections.some((s) => s && s.id === id)) fail(id, 'draft', `the ledger has a section "${id}" and the draft has no words for it`);

  const heads = [];
  for (const s of sections) {
    const at = s.id || '?', silent = filled(s.silent), lines = [s.heading, s.lead, ...list(s.body), s.action].filter((x) => x !== null && x !== undefined && x !== '');
    const bad = lines.find((l) => typeof l !== 'string' || !filled(l));
    if (bad !== undefined && !silent) { fail(at, 'draft', typeof bad === 'string' ? `not written yet: "${bad.slice(0, 60)}" is still a slot` : `the words of a section are lines of text, and ${JSON.stringify(bad).slice(0, 60)} is not ("action": "Write to us")`); continue; }
    if (!filled(s.sees)) fail(at, 'sees', 'say what the visitor sees here (sees): words are written beside something');
    if (!filled(s.heading) && !silent) { fail(at, 'draft', 'no heading. A section that needs none says why ("silent": "…")'); continue; }
    const cited = list(s.facts).map((id) => facts.get(id)).filter(Boolean), said1 = `${s.heading || ''} ${s.lead || ''}`;
    if (filled(s.heading)) heads.push({ at, t: s.heading, section: s.section });

    // 1. The opening: what is this, and who is it for?
    if (at === 'open' && filled(doc.is) && !silent) {
      const all = stems([s.heading, s.lead, ...list(s.body), s.action].join(' ')), of = [...stems(doc.is)].filter((w) => !stems(name).has(w));
      if (of.length && !of.some((w) => all.has(w))) fail(at, 'what-it-is', `a stranger cannot tell what this is: nothing in the opening says "${short(doc.is)}". Put the trade, the thing or the place in the lead`);
    }
    // 2. Something only this subject can say.
    if (!s.sample && !silent) {
      if (!cited.length && !PLAIN_SECTIONS.has(s.section)) fail(at, 'fact', 'stands on no fact of direction.json ("facts": ["F…"])');
      else if (cited.length && !cited.some((f) => tiedTo([said1, ...list(s.body)].join(' '), f.text, own, name))) fail(at, 'fact', `says nothing that ${s.facts.join(', ')} says: a rival could print it unchanged`);
      if (cited.some((f) => f.status === 'unknown')) fail(at, 'fact', 'stands on a fact that is marked unknown');
    }
    // 3. No figure and no claim without a source.
    if (!s.sample) for (const l of lines) {
      const no = unsupported(l, k); if (no.length) fail(at, 'figure', `${no.join(', ')} is in no fact and not in the brief: "${short(l)}". Take it out, find its source, or mark the section "sample": true and label it on the page`);
      const c = claimIn(l, k); if (c) fail(at, 'claim', `"${c}" is a claim nobody has supported: "${short(l)}"`);
    }
    // 4. The heading makes the point.
    if (filled(s.heading)) {
      const h = s.heading.trim(), n = wordsIn(h).length;
      if (GENERIC_HEADINGS.has(h.toLowerCase().replace(/[.!?:]$/, ''))) (PLAIN_SECTIONS.has(s.section) ? warn : fail)(at, 'label', `"${h}" is the name of a drawer. Say what is in it`);
      if (n > 12) warn(at, 'long-heading', `${n} words in the heading: what does not fit in one breath goes to the lead`);
      if (CONTRAST_FRAME.test(h)) fail(at, 'contrast', `"${short(h)}" says what it is not. Say what it is`);
      if (TRIPLET.test(h)) warn(at, 'triplet', `"${short(h)}" lists three things: keep the one that is true only here`);
      if (filled(s.lead) && plain(s.lead).includes(plain(h)) && n > 2) fail(at, 'echo', 'the lead says the heading again: let it add the fact the heading leaves out');
    }
    // 5. The voice, and room.
    const text = lines.join(' ');
    if (RESIDUE.test(text)) fail(at, 'residue', `"${RESIDUE.exec(text)[0]}" was left by whoever wrote this`);
    const slop = [...new Set([...text.matchAll(SLOP_WORDS)].map((m) => m[0].toLowerCase()))], cl = COPY_CLICHES.exec(text);
    if (slop.length || cl) fail(at, 'register', `"${slop[0] || cl[0]}" stands where a fact should: say what happens instead`);
    const ban = list(voice.ban).filter((w) => filled(w) && new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(text));
    if (ban.length) fail(at, 'voice', `uses "${ban[0]}", which this site never says (${taste.kitFirst ? 'brief' : 'taste'}.json, voice.ban)`);
    if (voice.longest) { const over = lines.flatMap((l) => l.split(/(?<=[.!?…])\s+/)).map((x) => [wordsIn(x).length, x]).filter(([c]) => c > voice.longest * 1.25); if (over.length) fail(at, 'voice', `a sentence of ${over[0][0]} words where the voice allows ${voice.longest}: "${short(over[0][1])}"`); }
    const plan = rows.get(at), cap = plan ? plan.words ?? WORDS[plan.loud] : null, count = wordsIn(text).length;
    if (Number.isInteger(cap) && count > Math.max(cap * 1.25, cap + 4)) fail(at, 'room', `${count} words, ${cap} in the ledger: cut to the sentence the section is for, or give it the room (${taste.kitFirst ? '"words" in its row' : 'taste.json, with a reason'})`);
    if (s.action && VAGUE_LABEL.test(s.action.trim())) fail(at, 'action', `"${s.action}" does not say where it goes`);
  }

  // 6. The headings, read down the page as somebody skimming reads them.
  for (let i = 1; i < heads.length; i++) {
    const a = stems(heads[i - 1].t), both = [...stems(heads[i].t)].filter((w) => a.has(w) && !stems(name).has(w));
    if (both.length) warn(heads[i].at, 'echo', `says "${wordsIn(heads[i].t).find((w) => stems(w).has(both[0])) || both[0]}" again, straight after ${heads[i - 1].at}: find the second idea`);
  }
  const shape = (t) => { const n = wordsIn(t).length; return `${n <= 3 ? 'short' : n <= 7 ? 'mid' : 'long'}${/\?$/.test(t) ? '?' : /[.!]$/.test(t) ? '.' : ''}${/^\p{Lu}?\p{L}+ing\b/u.test(t) ? ' -ing' : ''}`; };
  if (heads.length >= 4 && new Set(heads.map((h) => shape(h.t))).size === 1) warn('headings', 'rhythm', `all ${heads.length} headings have one length and one form: read down the page they are a list. Break it once, where the page turns`);
  const labels = new Map(); for (const l of [act.label, ...sections.map((s) => s.action)].filter(filled)) { const key = [...stems(l)].sort().join(' '); labels.set(key, new Set([...(labels.get(key) || []), l.trim()])); }
  for (const same of labels.values()) if (same.size > 1) warn('action', 'action', `one action has ${same.size} names: ${[...same].map((x) => `"${x}"`).join(', ')}. Keep one`);
  return out;
}
const NO_EXCUSE = new Set(['draft', 'figure', 'claim', 'residue', 'what-it-is']);

// The words of one section as one passage, for the act of the score that shows it (flow.mjs) and its builder.
export const passage = (s) => [s.heading, s.lead, ...list(s.body), s.action && `[${s.action}]`].filter((x) => filled(x)).join(' / ');

// ---- the page ---------------------------------------------------------------------------
const LABELS = /<(a|button)\b[^>]*>([\s\S]{1,300}?)<\/\1\s*>/gi;
export function checkPage(files, doc, ctx) {
  const out = [], k = known(ctx), all = files.map((f) => f.text).join('\n'), page = plain(all), sections = list(doc.sections).filter(Boolean);
  const draft = new Set(figures(sections.flatMap((s) => [s.heading, s.lead, ...list(s.body)]).join(' ')));
  const lost = sections.filter((s) => filled(s.heading) && !page.includes(plain(s.heading)));
  for (const s of lost) out.push({ where: s.id, rule: 'missing', level: 'fail', text: `its heading is not on the page: "${short(s.heading)}"` });
  if (doc.action && filled(doc.action.label) && !page.includes(plain(doc.action.label))) out.push({ where: 'action', rule: 'missing', level: 'fail', text: `the one action is not on the page: "${doc.action.label}"` });
  const written = new Set(sections.map((s) => plain(s && s.heading))), late = [];
  for (const f of files) {
    const { texts, heads } = copyOf(f.text);
    for (const { t } of texts) {
      if (/\bsample\b/i.test(t)) continue;
      for (const m of t.matchAll(COUNT)) { const n = figures(m[1])[0]; if (n !== undefined && !k.figures.has(n) && !draft.has(n)) out.push({ where: f.name, rule: 'figure', level: 'fail', text: `"${m[0].trim()}" is in no fact, not in the brief and not in the draft: "${short(t)}"` }); }
      const c = claimIn(t, k); if (c) out.push({ where: f.name, rule: 'claim', level: 'fail', text: `"${c}" is a claim nobody has supported: "${short(t)}"` });
    }
    for (const h of heads) if (h.level <= 2 && h.t.length > 2 && !written.has(plain(h.t))) late.push(`"${short(h.t, 40)}"`);
    const markup = f.text.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>|<!--[\s\S]*?-->/gi, ' ');
    const vague = [...markup.matchAll(LABELS)].filter((m) => !/aria-label/i.test(m[0].slice(0, m[0].indexOf('>')))).map((m) => m[2].replace(/<[^>]+>/g, ' ').replace(/[→↗›»]|&rarr;/g, '').replace(/\s+/g, ' ').trim()).filter((t) => VAGUE_LABEL.test(t));
    if (vague.length) out.push({ where: f.name, rule: 'action', level: filled((doc.justified || {}).action) ? 'warn' : 'fail', text: `${vague.length} link(s) or button(s) do not say where they go: ${[...new Set(vague)].map((v) => `"${v}"`).join(', ')}` });
  }
  if (late.length) out.push({ where: 'headings', rule: 'late', level: 'warn', text: `written while building, and not in the draft: ${[...new Set(late)].slice(0, 4).join(', ')}. Add them to the draft and check it again` });
  return out;
}

// ---- files --------------------------------------------------------------------------------
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
export function contextFor(dir = process.cwd()) {
  const ff = path.join(dir, '.ff'), plan = read(path.join(ff, 'plan.json')), request = read(path.join(ff, 'request.json')), direction = read(path.join(ff, 'direction.json'));
  return { subject: (direction && direction.subject) || {}, taste: tasteOf(dir), scope: (plan && plan.scope) || null, register: (plan && plan.register) || null, plan, brief: (plan && plan.brief) || (request && request.brief) || '' };
}
export function pageFiles(at) {
  const st = fs.statSync(at), files = st.isDirectory() ? sourceFiles(at) : [at];
  return files.filter((f) => /\.(?:html?|jsx|tsx|vue|svelte|astro|njk|liquid|hbs|ejs|twig|php|erb|mdx?|js|ts|mjs)$/i.test(f)).map((f) => ({ name: path.relative(process.cwd(), f) || path.basename(f), text: fs.readFileSync(f, 'utf8') }));
}
function sheet(doc) {
  const act = doc.action || {}, L = [doc.is, `It admits: ${doc.limit}`, `The one action: ${act.label} (${act.then})`];
  for (const s of list(doc.sections).filter(Boolean)) L.push('', `[${s.id}${s.section ? ` · ${s.section}` : ''}${s.sample ? ' · sample, labelled' : ''}]  sees: ${s.sees}`, ...(filled(s.heading) ? [s.heading.toUpperCase()] : [`(no heading: ${s.silent})`]), ...[s.lead, ...list(s.body)].filter(filled), ...(s.action ? [`→ ${s.action}`] : []));
  return L.join('\n');
}

function main() {
  const argv = process.argv.slice(2), cmd = argv[0], flag = (n) => argv.includes(`--${n}`), opt = (n) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : null; };
  const die = (m, code = 2) => { console.error(`copy: ${m}`); return code; };
  if (!cmd || cmd === '-h' || cmd === '--help' || cmd === 'help') {
    const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
    console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    return cmd ? 0 : 2;
  }
  if (!['init', 'check', 'page', 'show'].includes(cmd)) return die(`"${cmd}" is not a command. See --help.`);
  const wrong = optionError(argv, { values: ['treatment'], flags: ['json'] });
  if (wrong) return die(wrong);
  const file = path.join(process.cwd(), '.ff', 'copy.json'), there = fs.existsSync(file), doc = read(file), bent = doc && shapeError(doc, SHAPES.copy), ctx = contextFor();
  if (there && (!doc || bent)) return die(`cannot read .ff/copy.json${bent ? ` (${bent})` : ''}: mend it, or move it away and run init`);
  tidyCopy(doc);
  if (cmd === 'init' && isKitFirst()) {
    if (!ctx.plan) return die('the creative brief comes first: node start.mjs brief', 1);
    const rows = doc ? doc.sections : screensFor(ctx.plan);
    fs.writeFileSync(file, `${JSON.stringify({ ...TEMPLATE, ...(doc || {}), treatment: 'A', sections: rows }, null, 2)}\n`);
    console.log(`.ff/copy.json ${doc ? 'kept' : `written, empty, with the ${rows.length} section(s) this ${ctx.plan.scope === 'M' ? 'job asks for' : 'kind of site needs'}: ${rows.map((r) => r.id).join(', ')}. Take out, add and reorder: the idea decides`} (references/brief.md §5, references/writing.md). Write it, then node copy.mjs check. The kit is asked with these rows`);
    return 0;
  }
  if (cmd === 'init') {
    if (!ctx.taste || !list(ctx.taste.ledger).length) return die('no taste brief here, and its ledger says which sections need words: node start.mjs check-proposal asks for it (references/taste.md §1)', 1);
    const id = opt('treatment') || ctx.taste.treatment;
    fs.writeFileSync(file, `${JSON.stringify(skeleton(ctx.taste.ledger, id, doc), null, 2)}\n`);
    console.log(`.ff/copy.json ${doc ? 'kept, with a row for every section of the ledger' : 'written, empty'}, for ${id} (references/writing.md). Write it, then node copy.mjs check. The sketches are drawn with these words`);
    return 0;
  }
  if (!doc) return die('no draft here: node copy.mjs init', 1);
  if (cmd === 'show') { console.log(sheet(doc)); return 0; }
  let issues;
  if (cmd === 'check') issues = checkCopy(doc, ctx);
  else {
    const at = argv.slice(1).find((a) => !a.startsWith('--')) || process.cwd();
    if (!fs.existsSync(at)) return die(`no file or folder ${at}`);
    const files = pageFiles(at); if (!files.length) return die(`no page source in ${at}`, 1);
    issues = checkPage(files, doc, ctx);
  }
  const fails = issues.filter((i) => i.level === 'fail'), what = cmd === 'check' ? 'THE DRAFT' : 'THE PAGE AGAINST ITS DRAFT';
  if (flag('json')) console.log(JSON.stringify({ status: fails.length ? 'FAIL' : 'PASS', treatment: doc.treatment, issues }, null, 2));
  else { console.log(fails.length ? `${what}: not yet. ${fails.length} thing(s) to answer again:` : `${what}: holds.${cmd === 'check' ? ' Read it aloud once: node copy.mjs show' : ''}`); for (const i of issues) console.log(`  ${i.level === 'fail' ? '!' : '?'} ${i.where} [${i.rule}]: ${i.text}`); }
  return fails.length ? 1 : 0;
}
if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) process.exit(main());
