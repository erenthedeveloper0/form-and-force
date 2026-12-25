#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The taste brief: what this site is for, written down before anything is drawn, so that every later choice has
// something to be judged against (references/taste.md §1). It holds the one idea, three things the site always does and
// three it never does, where it spends and where it holds back, the sector's cliché and the one that comes after it,
// type, colour, motion and material with what each turned down, a voice card, and a ledger: one row for each section,
// with its one job, its one dominant thing, its loudness and its words.
//
// The model decides. This file only refuses: a brief that a rival could sign with its own name on it, a section with
// two leading things, spending on everything, a page that never rests, a move that no fact earns, and a run that
// repeats most of a recent one. It never suggests a look.
//
// Usage:
//   node taste.mjs init [--treatment T2]     an empty brief in .ff/taste.json, with a row for each section of the
//                                            treatment; rows and answers that still hold are kept
//   node taste.mjs check [--json]            hold the brief to its rules (start.mjs check-proposal does this too)
//   node taste.mjs moves [--fact F3] [--json]   the studied moves, or those that one fact can earn
//   node taste.mjs measure [report.json] [--json]   what the last audit measured of taste, against measures.json:
//                                            every trigger is fixed, or answered in "justified" with a fact
//   node taste.mjs recent [--json]           what recent projects decided, which this one should not repeat
//   node taste.mjs show                      the brief on one page, as a builder or a juror reads it
//
// Options: --history <file> | --no-history. Exit: 0 it holds · 1 it does not · 2 nothing to read.
// Zero dependencies; Node 18+.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FACT_KINDS, filled, said, sameIdea, tiedTo, vocabulary } from './concept.mjs';
import { latest, loadEvidence } from './evidence.mjs';
import { historyFile, loadHistory, projectId } from './history.mjs';
import { SHAPES, optionError, shapeError } from './input.mjs';
import { isKitFirst, tasteOf } from './ledger.mjs';
import { hexToOklch } from './palette.mjs';
import { MEASURES, readMeasures } from './taste_facts.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const LIBRARY = JSON.parse(fs.readFileSync(path.join(HERE, 'moves.json'), 'utf8'));
const LETTERS = { Georgia: 'serif', 'ui-monospace': 'mono', 'system-ui': 'sans' };   // read from the fallback of its font stack
export const LOUDNESS = ['quiet', 'mid', 'loud'];
// Words a section may hold where the ledger gives no reason for more, and the least share of the page that rests. Both are
// defaults of this plugin (references/taste.md §10), set by hand and not measured on finished sites.
export const WORDS = { loud: 35, mid: 80, quiet: 120 };
export const REST = { quiet: 0.5, composed: 0.4, expressive: 0.3, radical: 0.2 };
export const LOUD = { quiet: 1, composed: 2, expressive: 3, radical: 3 };
export const MATERIALS = { type: 'the letters are the material', code: 'drawn by the page: canvas, SVG, CSS, a shader', model: 'a modelled or scanned object', photo: 'photographs', film: 'moving picture', scan: 'scanned surfaces and textures', interface: 'the product itself, working', data: 'the numbers, drawn' };
const DECISIONS = ['type', 'colour', 'motion', 'material'];

export const TEMPLATE = {
  version: 1, treatment: 'T1',
  idea: { line: '<the one idea every section serves, in one sentence>', fact: 'F?' },
  always: [1, 2, 3].map(() => ({ do: '<something this site does on every screen>', fact: 'F?' })),
  never: [1, 2, 3].map(() => ({ do: '<something good that this site gives up, and would be tempted by>', fact: 'F?' })),
  spend: [{ on: '<ledger id>', what: '<what gets the time, the size or the weight>', because: '<why here and nowhere else>' }],
  hold: [{ on: '<ledger id>', what: '<what stays plain>', because: '<what that protects>' }, { on: '<ledger id>', what: '<…>', because: '<…>' }],
  cliche: { sector: '<the trade>', looks: ['<what every site of this trade shows>', '<…>', '<…>'], instead: '<what this site shows in its place>', next: '<what a designer who avoids that cliché makes instead: the second cliché>', notThat: '<how this site is not that either>' },
  decisions: Object.fromEntries(DECISIONS.map((d) => [d, { choice: '<…>', because: '<…>', fact: 'F?', rejected: '<the good alternative that was turned down, and why>', ...(d === 'material' ? { kind: Object.keys(MATERIALS).join('|') } : {}) }])),
  voice: { sounds: '<who is speaking, to whom, and how>', person: '<we | you | it | I>', pairs: [1, 2, 3].map(() => ({ never: '<a line this site would never print>', say: '<the same thing in its own voice>' })), words: ['<words of the trade it uses>'], ban: ['<words it never uses>'], longest: 16 },
  ledger: [], borrows: [], rival: { name: '<the competitor closest to this brand>', cannot: '<the line of this brief it could not sign, and why>' }, justified: {},
};
// One row for each section of the treatment. The ids go on the page: data-act="J1".
export const rowsOf = (t) => [{ id: 'open', section: 'hero' }, ...((t && t.journey) || []).map((j, i) => ({ id: `J${i + 1}`, section: j.section }))].map((r) => ({ ...r, job: '<its one job>', dominant: '<the one thing that leads it>', loud: LOUDNESS.join('|'), words: null, cut: '<what was left out of it>' }));

export const HOLLOW = /\b(?:premium|elegant|elegance|modern|clean|sleek|sophisticated|timeless|bold|minimal(?:ist)?|stunning|beautiful|refined|polished|immersive|seamless|world-class|high-end|luxurious|innovative|engaging|delightful|memorable|striking)\b/i;
const SITE = /https?:\/\/|\bwww\.|\b[\w-]+\.(?:com|net|org|io|co|studio|design|inc|dev|art|agency)\b/i;
const two = (t) => /\s(?:and|plus|&|\+)\s/i.test(String(t || '').replace(/\([^)]*\)/g, ''));
const list = (v) => (Array.isArray(v) ? v : []);
const short = (t, n = 64) => { const s = String(t || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

// ---- what a run decided, in a form that two runs can be compared by -----------------------------
const ground = (hex) => { const c = hexToOklch(hex); return c ? `${c.L < 0.35 ? 'dark' : c.L > 0.8 ? 'light' : 'middle'}${c.C > 0.05 ? ' coloured' : ''}` : null; };
const HUES = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'violet', 'pink'];
const hueName = (h) => (Number.isFinite(h) ? HUES[Math.floor((((h - 5) % 360 + 360) % 360) / 45)] : null);
export function decisionsOf({ taste, frame, flow }) {
  const f = frame || {}, tk = (f.palette && f.palette.tokens) || {}, accent = tk.accent ? hexToOklch(tk.accent) : null, rows = list(taste && taste.ledger);
  const all = {
    face: f.type && f.type.display, letters: f.type && f.type.stacks ? (LETTERS[(/(Georgia|ui-monospace|system-ui)/.exec(f.type.stacks.display) || [])[1]] || null) : null,
    ground: tk.ground ? ground(tk.ground) : null, hue: hueName(accent && accent.C > 0.05 ? accent.h : f.palette && f.palette.hue), colour: f.palette && f.palette.strategy, motion: f.motion && f.motion.character,
    material: taste && taste.decisions && taste.decisions.material && taste.decisions.material.kind, pacing: rows.length ? rows.map((r) => String(r.loud || '?')[0]).join('') : null,
    moves: list(taste && taste.borrows).map((b) => b.move).sort().join('+') || null, arc: flow && flow.arc && flow.arc.id, verb: flow && flow.verb && flow.verb.id, technique: flow && flow.signature && flow.signature.technique,
  };
  return Object.fromEntries(Object.entries(all).filter(([, v]) => v !== null && v !== undefined && v !== ''));
}
const SAID = { face: 'display face', letters: 'kind of letter', ground: 'ground', hue: 'accent hue', colour: 'colour strategy', motion: 'motion character', material: 'material', pacing: 'pacing', moves: 'borrowed moves', arc: 'arc', verb: 'signature verb', technique: 'signature technique' };
// The recent project this run repeats most, when that is more than half of what can be compared.
export function repeats(now, recent) {
  let worst = null;
  for (const c of recent) {
    const keys = Object.keys(now).filter((k) => c.taste && c.taste[k] !== undefined), same = keys.filter((k) => c.taste[k] === now[k]);
    if (keys.length >= 5 && same.length / keys.length > 0.5 && (!worst || same.length / keys.length > worst.share)) worst = { at: c.at, share: same.length / keys.length, of: keys.length, same: same.map((k) => `${SAID[k]} (${now[k]})`) };
  }
  return worst;
}
export const recentTaste = (history, project) => history.committed.filter((c) => c.project !== project && c.taste).slice(-6);

// ---- the check -----------------------------------------------------------------------------------
// ctx: { subject, treatment, register, frame, flow, recent, treatments }. Returns [{ where, level, text }].
export function checkTaste(doc, ctx) {
  const out = [], fail = (where, text) => out.push({ where, level: 'fail', text }), warn = (where, text) => out.push({ where, level: 'warn', text });
  if (!doc || typeof doc !== 'object') { fail('taste.json', 'there is no taste brief: node taste.mjs init writes an empty one'); return out; }
  const facts = new Map(list(ctx.subject && ctx.subject.facts).map((f) => [f.id, f])), own = vocabulary([...facts.values()]), brand = (ctx.subject && ctx.subject.brand && ctx.subject.brand.name && ctx.subject.brand.name.text) || '';
  const register = REST[ctx.register] ? ctx.register : 'expressive';
  // Does a line stand on its fact with the brand's name crossed out? null when it does, else what is wrong.
  const loose = (line, id) => { const f = facts.get(id); return !f ? `names no fact of direction.json ("fact": "${id || '?'}")` : f.status === 'unknown' ? `stands on ${id}, which is unknown` : tiedTo(line, f.text, own, brand) ? null : `says nothing that ${id} says ("${short(f.text)}")`; };

  if (ctx.treatment && doc.treatment !== ctx.treatment.id) fail('treatment', `the brief was written for ${doc.treatment || 'nothing'} and the site is built from ${ctx.treatment.id}: node taste.mjs init --treatment ${ctx.treatment.id}, and answer again what no longer holds`);
  // 1. The idea.
  const idea = doc.idea || {};
  if (!said(idea.line, 8)) fail('idea', 'write the one idea every section serves, in one full sentence (idea.line)');
  else { const no = loose(idea.line, idea.fact); if (no) fail('idea', `a rival could sign this: with the name crossed out it ${no}`); if (HOLLOW.test(idea.line)) fail('idea', `"${HOLLOW.exec(idea.line)[0]}" is praise, not an idea: say what the visitor sees`); }
  // 2. Always and never.
  for (const [key, what] of [['always', 'does'], ['never', 'never does']]) {
    const rows = list(doc[key]).filter((r) => r && said(r.do, 4));
    if (rows.length < 3) { fail(key, `${rows.length} of the three things this site ${what}: each is one plain sentence that a builder can obey`); continue; }
    const off = rows.map((r) => [r, loose(r.do, r.fact)]).filter(([, no]) => no);
    if (rows.length - off.length < 2) fail(key, `a rival could sign ${off.length} of ${rows.length}: "${short(off[0][0].do)}" ${off[0][1]}. Two of three have to stand on their facts`);
    for (const r of rows) if (HOLLOW.test(r.do)) fail(key, `"${short(r.do)}" is a compliment ("${HOLLOW.exec(r.do)[0]}"): nobody can check whether the page does it`);
    if (rows.some((r, i) => rows.some((q, j) => j > i && sameIdea(r.do, q.do, own)))) fail(key, 'two of the three say the same thing');
  }
  // 3. The cliché, and the one after it.
  const c = doc.cliche || {};
  if (list(c.looks).filter((l) => said(l, 3)).length < 3) fail('cliche', 'name three things every site of this trade shows (cliche.looks): what is not named is drawn by habit');
  if (!said(c.instead, 6) || !said(c.next, 5) || !said(c.notThat, 6)) fail('cliche', 'say what this site shows instead (instead), what a designer who avoids the cliché makes next (next), and how this is not that either (notThat). A banned look is replaced by its neighbour unless the neighbour is named');
  else {
    if (sameIdea(c.instead, c.next, own)) fail('cliche', 'what this site shows instead is the second cliché, in the same words');
    if (![...facts.values()].some((f) => f.status !== 'unknown' && tiedTo(c.instead, f.text, own, brand))) fail('cliche', 'what this site shows instead stands on no fact: a rival could show it too');
  }
  // 4. Type, colour, motion, material.
  const d = doc.decisions || {}, untied = [];
  for (const k of DECISIONS) {
    const x = d[k] || {};
    if (!said(x.choice, 2) || !said(x.because, 5)) { fail(`decisions.${k}`, 'needs its choice, and a reason that comes from the subject'); continue; }
    if (!said(x.rejected, 4)) fail(`decisions.${k}`, 'names nothing it turned down. A decision has a good alternative that lost; without one it is a default');
    if (HOLLOW.test(x.because)) fail(`decisions.${k}`, `the reason is praise ("${HOLLOW.exec(x.because)[0]}")`);
    const no = loose(`${x.choice} ${x.because}`, x.fact); if (no) untied.push([k, no]);
  }
  if (untied.length > 1) fail('decisions', `${untied.map(([k]) => k).join(', ')} have no reason of their own: ${untied[0][0]} ${untied[0][1]}. Three of the four stand on a fact`);
  if (d.material && filled(d.material.choice) && !MATERIALS[d.material.kind]) fail('decisions.material', `kind is one of ${Object.keys(MATERIALS).join(', ')}: what the visitor sees is made of`);
  const face = ctx.frame && ctx.frame.type && ctx.frame.type.display;
  if (face && d.type && filled(d.type.choice) && !d.type.choice.toLowerCase().includes(face.toLowerCase())) warn('decisions.type', `does not name ${face}, the display face of the proposal`);
  // 5. The voice.
  const v = doc.voice || {}, pairs = list(v.pairs).filter((p) => p && said(p.never, 2) && said(p.say, 2));
  if (!said(v.sounds, 5) || !filled(v.person)) fail('voice', 'say who is speaking and to whom (sounds), and in which person');
  if (pairs.length < 3) fail('voice', `${pairs.length} of three pairs: a line this site would never print, and the same thing as it says it`);
  else if (pairs.filter((p) => [...facts.values()].some((f) => tiedTo(p.say, f.text, own, brand))).length < 2) fail('voice', 'the lines it says could be said by anyone: two of them carry something from the facts');
  if (list(v.words).filter(filled).length < 3 || list(v.ban).filter(filled).length < 3) fail('voice', 'three words of the trade that it uses (words), and three that it never uses (ban)');
  if (!Number.isInteger(v.longest) || v.longest < 5 || v.longest > 30) fail('voice', 'longest is the most words a sentence may have, 5 to 30');
  // 6. The ledger.
  const rows = list(doc.ledger), ids = new Set(), need = ctx.treatment ? rowsOf(ctx.treatment).map((r) => r.id) : [];
  const open = need.filter((id) => !rows.some((r) => r.id === id));
  if (rows.length < 3) fail('ledger', `${rows.length} row(s): one for each section, three or more`);
  else if (open.length && !ctx.flow) fail('ledger', `no row for ${open.join(', ')} of the treatment`);
  for (const r of rows) {
    const at = `ledger ${r.id || '?'}`;
    if (!filled(r.id) || ids.has(r.id)) fail(at, 'every row has its own id'); ids.add(r.id);
    if (!said(r.job, 3)) fail(at, 'its one job, as a sentence'); else if (/;|\.\s+\S/.test(r.job)) fail(at, `has more than one job ("${short(r.job)}"): split the section, or drop one`);
    if (!said(r.dominant, 1)) fail(at, 'the one thing that leads it'); else if (two(r.dominant)) fail(at, `"${short(r.dominant)}" is more than one thing. One leads; the rest is smaller, later, or gone (details go in brackets)`);
    if (!said(r.cut, 2)) fail(at, 'what was left out of it (cut). A section from which nothing was left out has not been designed yet');
    if (!LOUDNESS.includes(r.loud)) { fail(at, `loud is one of ${LOUDNESS.join(', ')}`); continue; }
    if (!Number.isInteger(r.words) || r.words < 0) fail(at, 'how many words it may hold (words)');
    else if (r.words > WORDS[r.loud] && !said(r.why, 5)) fail(at, `plans ${r.words} words; a ${r.loud} section holds ${WORDS[r.loud]} unless "why" says what needs them (a default, not a law)`);
  }
  const good = rows.filter((r) => LOUDNESS.includes(r.loud));
  if (good.length >= 3 && good.length === rows.length) {
    const loud = good.filter((r) => r.loud === 'loud').map((r) => r.id), rest = good.filter((r) => r.loud === 'quiet').length / good.length, least = REST[register];
    if (!loud.length) fail('ledger', 'nothing on this page is loud: a page has at least one place it is remembered for');
    if (loud.length > LOUD[register]) fail('ledger', `${loud.length} loud sections (${loud.join(', ')}); a ${register} page carries ${LOUD[register]}. What is loud everywhere is loud nowhere`);
    if (rest < Math.min(least, Math.floor(good.length * least + 0.5) / good.length) - 1e-9) fail('ledger', `${Math.round(rest * 100)}% of the sections are quiet; a ${register} page rests in ${Math.round(least * 100)}% of them, so that the loud ones can be heard`);
    for (let i = 2; i < good.length; i++) if (good.slice(i - 2, i + 1).every((r) => r.loud === good[i].loud)) { fail('ledger', `${good.slice(i - 2, i + 1).map((r) => r.id).join(', ')} are ${good[i].loud} three times in a row: change the level, or make them one section`); break; }
    // Spending follows the ledger, and both ways.
    const spend = list(doc.spend).filter((s) => s && filled(s.on)), hold = list(doc.hold).filter((s) => s && filled(s.on));
    const unpaid = loud.filter((id) => !spend.some((s) => s.on === id)), stray = spend.filter((s) => !loud.includes(s.on)).map((s) => s.on), both = hold.filter((s) => spend.some((p) => p.on === s.on)).map((s) => s.on);
    if (!spend.length || spend.length > 3) fail('spend', `${spend.length} places to spend; one to three. A budget that is spread is not a budget`);
    if (unpaid.length) fail('spend', `${unpaid.join(', ')} ${unpaid.length > 1 ? 'are' : 'is'} loud and nothing is spent there: spend, or make it quieter`);
    if (stray.length) fail('spend', `${stray.join(', ')} ${stray.length > 1 ? 'are' : 'is'} not a loud section of the ledger`);
    if (hold.length < 2) fail('hold', 'name two sections or more that stay plain, and what that protects');
    if (both.length) fail('hold', `${both.join(', ')} cannot be both spent on and held back`);
    const lost = hold.filter((s) => !ids.has(s.on)).map((s) => s.on); if (lost.length) fail('hold', `${lost.join(', ')} is not in the ledger`);
    for (const [k, l] of [['spend', spend], ['hold', hold]]) for (const s of l) if (!said(s.what, 3) || !said(s.because, 5)) fail(k, `${s.on}: what, and because`);
  }
  // 7. Borrowed moves: a relationship that a fact earns, never a layout and never a site.
  const borrows = list(doc.borrows);
  if (borrows.length > 3) fail('borrows', `${borrows.length} borrowed moves; three at most, or the page is a collection`);
  for (const b of borrows) {
    const m = LIBRARY.moves.find((x) => x.id === b.move), at = `borrows ${b.move || '?'}`, f = facts.get(b.fact);
    if (!m) { fail(at, 'is not in the library (node taste.mjs moves)'); continue; }
    if (!f) fail(at, 'names no fact that earns it'); else if (!m.earnedBy.includes(f.kind)) fail(at, `${b.fact} is about "${f.kind}"; this move is earned by ${m.earnedBy.join(', ')}`);
    if (!said(b.relationship, 6) || (f && !tiedTo(b.relationship, f.text, own, brand))) fail(at, 'say the relationship again in this subject\'s own terms (relationship)');
    if (!said(b.changed, 5)) fail(at, 'say what is different here from every site that does this (changed)');
    if (SITE.test(`${b.relationship} ${b.changed}`)) fail(at, 'names a site. Borrow the relationship and close the page it came from');
  }
  // 8. The rival, and the answers to triggers.
  const r = doc.rival || {};
  if (!filled(r.name) || !said(r.cannot, 6)) fail('rival', 'name the closest competitor, and the line of this brief that it could not sign');
  else if (brand && r.name.trim().toLowerCase() === brand.toLowerCase()) fail('rival', 'is the brand itself');
  const known = new Set([...MEASURES.measures.map((m) => m.id), 'repeats']);
  for (const [id, j] of Object.entries(doc.justified || {})) {
    if (!known.has(id)) fail('justified', `there is no measure "${id}"`);
    else if (!j || !said(j.because, 6)) fail('justified', `${id} needs because, a reason from the subject, and the fact it stands on`);
    else { const no = loose(j.because, j.fact); if (no) fail('justified', `the reason for ${id} ${no}`); }
  }
  // 9. A run that repeats most of a recent one says so on purpose, or decides again.
  const again = ctx.frame ? repeats(decisionsOf({ taste: doc, frame: ctx.frame, flow: ctx.flow }), ctx.recent || []) : null;
  if (again && !(doc.justified || {}).repeats) fail('repeats', `this run decides ${again.same.length} of ${again.of} things as the project of ${again.at} did: ${again.same.join(', ')}. Change most of them, or say in justified.repeats what in this subject asks for the same again`);
  return out;
}

// ---- reading the build ---------------------------------------------------------------------------
const FF = (dir) => path.join(dir, '.ff');
export function readTaste(dir = process.cwd()) {
  const get = (f) => { try { const d = JSON.parse(fs.readFileSync(path.join(FF(dir), f), 'utf8')); return d && typeof d === 'object' && !Array.isArray(d) && !shapeError(d, SHAPES[path.basename(f, '.json')] || []) ? d : null; } catch { return null; } };
  return { taste: isKitFirst(dir) ? tasteOf(dir) : get('taste.json'), plan: get('plan.json'), request: get('request.json'), direction: get('direction.json'), concepts: get('concepts.json'), proposal: get('proposal.json'), flow: get('flow.json') };
}
export function contextOf(b, { history, project } = {}) {
  const id = (b.plan && b.plan.chosen && b.plan.chosen.treatment) || (b.taste && b.taste.treatment);
  const treatments = list(b.concepts && b.concepts.treatments), treatment = treatments.find((t) => t.id === id) || null;
  const p = list(b.proposal && b.proposal.frames).find((f) => f.treatment === id), o = p && p.type && list(p.type.options)[p.type.pick || 0];
  const frame = list(b.plan && b.plan.frames).find((f) => f.brief || (f.treatment && f.treatment.id === id)) || (p ? { type: { display: o && o.display }, palette: { strategy: p.palette && p.palette.strategy, hue: p.palette && p.palette.hue }, motion: { character: p.motion && p.motion.character } } : null);
  return { subject: (b.direction && b.direction.subject) || {}, treatment, treatments, frame, flow: b.flow, register: (b.plan && b.plan.register) || (b.proposal && b.proposal.fingerprint && b.proposal.fingerprint.register) || (b.request && b.request.reading.register), recent: history ? recentTaste(history, project) : [] };
}
// An empty brief for one treatment. What was already answered is kept, except the rows of sections that are gone.
export function skeleton(treatment, old = null) {
  const doc = { ...structuredClone(TEMPLATE), ...(old || {}), treatment: treatment ? treatment.id : null };
  const had = new Map(list(old && old.ledger).map((r) => [`${r.id}:${r.section}`, r]));
  doc.ledger = rowsOf(treatment).map((r) => had.get(`${r.id}:${r.section}`) || r);
  return doc;
}
// The triggers of the last audit that nobody has answered, one entry for each measure with the widths it was seen at.
export function openTriggers(report, b) {
  // On a scored page an act stands for a row of the ledger, or for a part of one; a part has its own words or the row's.
  const rows = list(b.taste && b.taste.ledger), planned = new Map(rows.filter((r) => Number.isInteger(r.words)).map((r) => [r.id, r.words]));
  const ledger = new Map([...planned, ...list(b.flow && b.flow.acts).filter((x) => x && (Number.isInteger(x.words) || planned.has(x.row))).map((x) => [x.id, Number.isInteger(x.words) ? x.words : planned.get(x.row)])]), ctx = contextOf(b), seen = new Map();
  for (const v of list(report && report.viewports)) {
    const width = parseInt(v.taste ? v.taste.viewport : v.viewport, 10);
    for (const m of readMeasures(v.taste, v.design, { narrow: width < 700, ledger, strategy: ctx.frame && ctx.frame.palette && ctx.frame.palette.strategy, register: ctx.register })) { const e = seen.get(m.id) || { ...m, widths: [] }; if (!e.widths.includes(width)) e.widths.push(width); seen.set(m.id, e); }
  }
  const why = (b.taste && b.taste.justified) || {};
  return [...seen.values()].map((m) => ({ ...m, answered: why[m.id] ? why[m.id].because : null }));
}

const stop = (s) => String(s || '').trim().replace(/[.;,]+$/, '') + '.';
export function sheet(t, { subject = {} } = {}) {
  const fact = (id) => { const f = list(subject.facts).find((x) => x.id === id); return f ? ` [${id}: ${f.text}]` : ''; };
  const L = [`THE IDEA  ${t.idea.line}${fact(t.idea.fact)}`, '', 'Always', ...t.always.map((x) => `  · ${x.do}`), 'Never', ...t.never.map((x) => `  · ${x.do}`), '',
    'Spend', ...t.spend.map((s) => `  ${s.on}: ${stop(s.what)} ${stop(s.because)}`), 'Hold back', ...t.hold.map((s) => `  ${s.on}: ${stop(s.what)} ${stop(s.because)}`), '',
    `Not the cliché: ${t.cliche.looks.join('; ')}`, `  instead ${t.cliche.instead}`, `  and not ${t.cliche.next}: ${t.cliche.notThat}`, '',
    ...DECISIONS.map((k) => `${k.padEnd(9)} ${stop(t.decisions[k].choice)} ${stop(t.decisions[k].because)} Turned down: ${stop(t.decisions[k].rejected)}`), '',
    `Voice: ${t.voice.sounds} (${t.voice.person}; at most ${t.voice.longest} words a sentence)`, ...t.voice.pairs.map((p) => `  not "${p.never}"  but "${p.say}"`), `  its words: ${t.voice.words.join(', ')} · never: ${t.voice.ban.join(', ')}`, '',
    'Section    loud   words  leads · job', ...t.ledger.map((r) => `  ${r.id.padEnd(8)} ${String(r.loud).padEnd(6)} ${String(r.words).padEnd(6)} ${r.dominant} · ${r.job} · left out: ${r.cut}`)];
  if (list(t.borrows).length) L.push('', 'Borrowed relationships', ...t.borrows.map((b) => `  ${b.move}: ${stop(b.relationship)} Different here: ${stop(b.changed)}`));
  return L.join('\n');
}

// ---- the command -----------------------------------------------------------------------------------
function main() {
  const argv = process.argv.slice(2), flag = (n) => argv.includes('--' + n), opt = (n) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : null; };
  const die = (m, code = 2) => { console.error('taste: ' + m); return code; };
  const cmd = argv[0], file = path.join(FF(process.cwd()), 'taste.json');
  if (!cmd || ['-h', '--help', 'help'].includes(cmd)) {
    const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
    console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    return cmd ? 0 : 2;
  }
  const wrong = optionError(argv, { values: ['treatment', 'fact', 'history'], flags: ['json', 'no-history'] });
  if (wrong) return die(wrong);
  const b = readTaste(), history = loadHistory(historyFile(argv)), ctx = contextOf(b, { history, project: projectId() });
  if (cmd === 'moves') {
    const id = opt('fact'), f = id && list(ctx.subject.facts).find((x) => x.id === id);
    if (id && !f) return die(`no fact ${id} in .ff/direction.json`);
    const moves = LIBRARY.moves.filter((m) => !f || m.earnedBy.includes(f.kind));
    if (flag('json')) console.log(JSON.stringify(moves, null, 2));
    else {
      if (f) console.log(`${id} is about ${f.kind} (${FACT_KINDS[f.kind] || '?'}): ${f.text}\n`);
      for (const m of moves) console.log(`${m.id}  (${m.part}; earned by ${m.earnedBy.join(', ')})\n  ${m.relation}\n  costs ${m.cost}\n  trap: ${m.trap}\n`);
      console.log('Borrow a relationship, never a layout: write it again in the subject\'s own terms, and say what is different here.');
    }
    return 0;
  }
  if (cmd === 'recent') {
    const rows = recentTaste(history, projectId());
    if (flag('json')) console.log(JSON.stringify(rows.map((c) => ({ at: c.at, taste: c.taste })), null, 2));
    else console.log(rows.length ? rows.map((c) => `${c.at}  ${Object.entries(c.taste).map(([k, v]) => `${SAID[k] || k} ${v}`).join(' · ')}`).join('\n') : 'No recent project has a taste brief on this machine.');
    return 0;
  }
  if (['init', 'check', 'show'].includes(cmd) && b.plan && b.plan.kitFirst) return die('this build has a creative brief instead (.ff/brief.json), and node start.mjs brief checks it. measure, moves and recent work here', 1);
  if (cmd === 'init') {
    const id = opt('treatment') || (b.plan && b.plan.chosen && b.plan.chosen.treatment) || (b.taste && b.taste.treatment) || 'T1', t = ctx.treatments.find((x) => x.id === id);
    if (!t) return die(b.plan && b.plan.source === 'dealt' ? 'this plan was dealt (start.mjs --deal), so there is no treatment to write a taste brief for. The gate does not ask for one, and says so. For taste and flow, begin again without --deal' : `no treatment ${id} in .ff/concepts.json`);
    if (fs.existsSync(file) && !b.taste) return die('.ff/taste.json is there and cannot be read: mend it, or move it away, first', 1);
    fs.writeFileSync(file, JSON.stringify(skeleton(t, b.taste), null, 2) + '\n');
    console.log(`.ff/taste.json ${b.taste ? `now stands for ${id}; answer again what no longer holds` : `written, empty, for ${id}`} (references/taste.md §1). Then node taste.mjs check`);
    return 0;
  }
  if (cmd === 'measure') {
    const given = argv.slice(1).find((a, i, l) => !a.startsWith('--') && l[i - 1] !== '--history'), run = latest(loadEvidence(), 'audit page'), at = given || (run && run.report);
    if (!at) return die('no audit to read: node audit_page.mjs <page or URL> first');
    let report; try { report = JSON.parse(fs.readFileSync(at, 'utf8')); } catch (e) { return die(`cannot read ${at} (${e.code || e.message})`); }
    const all = openTriggers(report, b), open = all.filter((m) => !m.answered);
    if (flag('json')) console.log(JSON.stringify({ status: open.length ? 'OPEN' : 'PASS', open: open.map((m) => m.id), triggers: all }, null, 2));
    else {
      console.log(open.length ? `TASTE, MEASURED: ${open.length} trigger(s) to fix, or to answer in .ff/${b.taste && b.taste.kitFirst ? 'brief' : 'taste'}.json, "justified"` : `TASTE, MEASURED: nothing open${all.length ? ` (${all.length} answered)` : ''}`);
      for (const m of all) console.log(`  ${m.answered ? 'ok' : '? '} ${m.id} at ${m.widths.join(', ')}: ${m.text}${m.samples.length ? `\n     ${m.samples.join('\n     ')}` : ''}${m.answered ? `\n     answered: ${m.answered}` : `\n     → ${m.fix}${m.basis === 'default' ? ' (the number is a default)' : ''}`}`);
    }
    return open.length ? 1 : 0;
  }
  if (cmd !== 'check' && cmd !== 'show') return die(`"${cmd}" is not a command. See --help.`);
  if (!b.taste) return die(fs.existsSync(file) ? '.ff/taste.json cannot be read, or is not shaped as init writes it' : 'no taste brief here: node taste.mjs init', fs.existsSync(file) ? 2 : 1);
  const issues = checkTaste(b.taste, ctx), fails = issues.filter((i) => i.level === 'fail');
  if (cmd === 'show') { if (fails.length) return die(`the brief does not hold yet (${fails.length}): node taste.mjs check`, 1); console.log(sheet(b.taste, ctx)); return 0; }
  if (flag('json')) console.log(JSON.stringify({ status: fails.length ? 'FAIL' : 'PASS', treatment: b.taste.treatment, issues }, null, 2));
  else { console.log(fails.length ? `TASTE BRIEF: not yet. ${fails.length} thing(s) to answer again:` : `TASTE BRIEF: holds (${b.taste.treatment}). Every builder and juror gets it: node taste.mjs show`); for (const i of issues) console.log(`  ${i.level === 'fail' ? '!' : '?'} ${i.where}: ${i.text}`); }
  return fails.length ? 1 : 0;
}
if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) process.exit(main());
