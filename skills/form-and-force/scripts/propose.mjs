// SPDX-License-Identifier: MIT
// The propose stage, shared by start.mjs and the tests: what the model is asked
// (.ff/request.json) and how its answer (.ff/proposal.json) is checked, step by
// step. The model reads the brief in whatever language it was written, names the
// register, pairs the typefaces, takes the palette from the subject, chooses how
// things move and says what every picture is. A script cannot do those well. It
// can check them: the face exists and is licensed, the pair passes contrast, the
// character is real, nothing repeats your last projects, no picture is there
// without a reason. A step that fails three times falls back to the dealt answer
// of 0.5.0, and the plan says so.
//
// Imported, not run. Zero dependencies; Node 18+.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { budgetOf, CONCEPT, FACT_KINDS, HEROES, JUDGES, MOVES, filled } from './concept.mjs';
import { CONFIG, SITES, validateAgainst } from './force.mjs';
import { ACTIONS } from './motion_tokens.mjs';
import { STRATEGIES, defaultBand, hexToOklch, isCream, makePalette } from './palette.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => JSON.parse(fs.readFileSync(path.join(HERE, f), 'utf8'));
export const TYPE = read('type.json');
const DECK = read('deck.json');
export const REGISTERS = ['quiet', 'composed', 'expressive', 'radical'];
export const STEPS = ['fingerprint', 'concept', 'type', 'palette', 'motion', 'imagery'];
export const TRIES = 3;
export const CHARACTERS = Object.keys(ACTIONS).flatMap((a) => [`${a}-bound`, `${a}-free`]);
// How many of your last chosen projects each decision stays away from.
export const WINDOW = { faces: 6, hues: 4, strategies: 1, characters: 3, moves: 4, ideas: 12, parts: 2 };
const SOURCES = ['project', 'licensed', 'generated', 'drawn', 'scene', 'video'];

export function rng(seed) {
  let h = crypto.createHash('sha256').update(String(seed)).digest(), i = 0;
  return () => { if (i + 4 > h.length) { h = crypto.createHash('sha256').update(h).digest(); i = 0; } const v = h.readUInt32BE(i); i += 4; return v / 2 ** 32; };
}
const shuffle = (list, rand) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const said = (v, n) => filled(v) && (String(v).match(/[\p{L}\p{N}]+/gu) || []).length >= n;
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };

// ---- what recent projects chose (history.mjs; written by choose, never by start) ----------
export function recentChoices(history, project = null) {
  const list = (history.committed || []).filter((c) => c.project !== project);
  const last = (n) => list.slice(-n);
  const hexes = (c) => (String(c.palette || '').match(/#[0-9a-f]{6}\b/gi) || []).map(hexToOklch).filter((o) => o && o.C > 0.05).map((o) => Math.round(o.h));
  return {
    faces: [...new Set(last(WINDOW.faces).flatMap((c) => [].concat(c.type || [])).map((f) => String(f).trim()).filter(Boolean))],
    hues: last(WINDOW.hues).flatMap((c) => (Number.isFinite(c.hue) ? [c.hue] : hexes(c))),
    strategies: [...new Set(last(WINDOW.strategies).map((c) => c.strategy || String(c.palette || '').split(' ')[0]).filter((s) => STRATEGIES[s]))],
    characters: [...new Set(last(WINDOW.characters).map((c) => c.character).filter(Boolean))],
    moves: [...new Set(last(WINDOW.moves).filter((c) => c.concept).map((c) => `${c.concept.from}:${c.concept.hero}`))],
    ideas: last(WINDOW.ideas).filter((c) => c.concept && c.device).map((c) => c.device),
    parts: [...new Set(last(WINDOW.parts).flatMap((c) => c.signatureParts || []))],
  };
}

// ---- the request ------------------------------------------------------------------------
// Prompts are dealt, so ten runs of one brief start from ten different questions. Faces are listed in a
// shuffled order with part of the library resting, for the same reason.
export function dealPrompts(seed, recent) {
  const rand = rng(`${seed}:prompts`);
  const used = new Set((recent.moves || []).map((m) => m.split(':')[0]));
  const order = (list) => { const s = shuffle(list, rand); return [...s.filter((x) => !used.has(x.id)), ...s.filter((x) => used.has(x.id))]; };
  const moves = order(MOVES), lenses = [];
  for (const l of order(DECK.lenses)) if (!lenses.some((x) => x.family === l.family)) lenses.push(l);
  const ask = (l) => l.ask.replace('{variant}', l.variants ? l.variants[Math.floor(rand() * l.variants.length)] : '');
  const as = (x, kind, must) => ({ id: x.id, kind, name: x.name, ask: kind === 'lens' ? ask(x) : x.ask, trap: x.trap, must });
  const { dealtMoves, dealtLenses } = CONCEPT.spread;
  return [...moves.slice(0, dealtMoves).map((m) => as(m, 'move', true)), ...lenses.slice(0, dealtLenses).map((l) => as(l, 'lens', true)), ...moves.slice(dealtMoves).map((m) => as(m, 'move', false))];
}
export function dealFaces(seed, recent) {
  const rand = rng(`${seed}:faces`);
  const open = Object.entries(TYPE.faces).filter(([n, f]) => !f.common && !recent.faces.includes(n)).map(([n]) => n);
  const order = shuffle(open, rand);
  const rest = [];
  for (const cls of ['serif', 'sans', 'display', 'mono']) { const l = order.filter((n) => TYPE.faces[n].class === cls); rest.push(...l.slice(0, Math.floor(l.length * 0.4))); }
  const listed = order.filter((n) => !rest.includes(n));
  const group = (cls) => listed.filter((n) => TYPE.faces[n].class === cls).map((n) => `${n} (${TYPE.faces[n].voice.join(', ')})`);
  return { serif: group('serif'), sans: group('sans'), display: group('display'), mono: group('mono'), resting: rest, common: Object.keys(TYPE.faces).filter((n) => TYPE.faces[n].common) };
}

// The shape of each answer, for the model to fill in and for anything that reads the files. What an answer must
// *mean* (spread, constraints, clichés, budgets) is checked by the functions below and in concept.mjs, which give a reason.
const str = (minLength = 1) => ({ type: 'string', minLength }), list = (items, minItems = 1) => ({ type: 'array', minItems, items }), any = { type: 'object' };
const shape = (properties, optional = []) => ({ type: 'object', required: Object.keys(properties).filter((k) => !optional.includes(k)), properties });
const MARK = shape({ mark: { type: 'number' }, why: str() });
export const ANSWERS = {
  seed: shape({ id: str(), from: str(), hero: { enum: HEROES }, idea: str(12), tests: shape({ swap: any, twin: any, agents: any }), verdict: { enum: ['keep', 'kill', 'push'] } }),
  first: list(shape({ from: { enum: CONCEPT.spread.first }, idea: str(12), fact: str() }), CONCEPT.spread.first.length),
  treatment: shape({ id: str(), seed: str(), title: str(), idea: str(12), fact: str(), rule: str(12), position: str(), hero: shape({ kind: { enum: HEROES }, why: str() }), opening: list(shape({ at: str(), beat: str() })),
    signature: shape({ moment: str(), trigger: str(), mobile: str(), reduced: str(), keyboard: str() }), journey: list(shape({ section: str(), carries: str(), strength: str() })), copy: list(shape({ line: str() })),
    opens: shape({ hero: str(), lead: str(), alignment: str() }), execution: list(shape({ beats: list(str()), with: { enum: ['kit', 'composed', 'bespoke'] }, job: str() })), cost: any }),
  critic: shape({ judge: shape({ who: { enum: JUDGES }, saw: list(str()) }), scores: any }),
  mark: MARK,
  type: shape({ options: list(shape({ display: str(), text: str(), why: str() }), 2), pick: { type: 'number' } }),
  palette: shape({ from: { enum: ['subject', 'brand'] }, strategy: { enum: Object.keys(STRATEGIES) }, hue: { type: 'number' }, materials: list(str()), why: str() }),
  motion: shape({ character: { enum: CHARACTERS }, why: str(), scores: list(shape({ beats: list(str()), cues: list(shape({ mover: str(), at: { type: 'number' }, for: { type: 'number' }, does: str() })) })) }),
  imagery: list(shape({ what: str(), source: { enum: SOURCES }, where: str(), why: str() }), 0),
};

// A run's own limits on the two choices that have few answers. Left open, ten runs of one brief all took the same three
// strategies and the same heavy movement; so two actions rest in each run, and all but four strategies. Resting alone
// still lets a favourite back in whenever it is awake, so one of the four is dealt: one treatment spends its colour that way.
// What the last projects used rests first, or the dealt one could be the one that is refused.
export const OPEN_STRATEGIES = 4;
export function dealResting(seed, recent = {}) {
  const order = shuffle(Object.keys(STRATEGIES), rng(`${seed}:strategies`)), used = new Set(recent.strategies || []);
  const turn = [...order.filter((id) => used.has(id)), ...order.filter((id) => !used.has(id))], resting = {}, dealt = {};
  for (const r of REGISTERS) {
    const fit = turn.filter((id) => STRATEGIES[id].registers.includes(r)), n = Math.max(0, fit.length - OPEN_STRATEGIES);
    resting[r] = fit.slice(0, n); dealt[r] = fit[n];
  }
  return { strategies: resting, dealt, actions: shuffle(Object.keys(ACTIONS), rng(`${seed}:actions`)).slice(0, 2) };
}
// One of the treatments takes the dealt strategy, or one of them says why no idea here can. An owner's colours are not dealt around.
export function checkDealtStrategy(frames, ctx) {
  const want = ((ctx.resting || {}).dealt || {})[ctx.register], pals = (frames || []).map((f) => (f && f.palette) || {});
  if (!want || Object.keys((ctx.brand && ctx.brand.colors) || {}).length || pals.some((p) => p.strategy === want || p.from === 'brand' || said(p.whyNotDealt, 8))) return [];
  return [{ step: 'palette', where: 'the three treatments', level: 'fail', text: `none of them spends its colour as ${want}, the strategy dealt to this run: ${STRATEGIES[want].say} Give it to the idea it suits best, or say in that palette's whyNotDealt why none of these ideas can` }];
}

export function buildRequest({ brief, seed, reading, site, webgl, has, own, sample, recent, brand, given, limits = {} }) {
  const [moments, surfaces] = budgetOf(reading.register, limits);
  return {
    version: 1, created: new Date().toISOString(), brief, seed, given, brand: brand || null,
    reading: { ...reading, webgl, note: 'What keywords say about the brief, in English only. A second opinion: read the brief yourself and answer in proposal.json.' },
    twin: { lines: SITES[site].twin.lines, signature: SITES[site].twin.signature },
    playbook: { expect: SITES[site].expect, proof: SITES[site].proof, sections: SITES[site].sections },
    material: { has, own, sample },
    limits,
    budget: { moments, surfaces, by: Object.fromEntries(REGISTERS.map((r) => { const [m, s] = budgetOf(r, limits); return [r, { moments: m, surfaces: s }]; })) },
    prompts: dealPrompts(seed, recent),
    look: shuffle(Object.keys(FACT_KINDS), rng(`${seed}:facts`)).slice(0, CONCEPT.spread.lookAt),
    recent,
    faces: dealFaces(seed, recent),
    strategies: Object.fromEntries(Object.entries(STRATEGIES).map(([id, s]) => [id, { registers: s.registers, say: s.say }])),
    resting: dealResting(seed, recent),
    characters: Object.fromEntries(Object.entries(ACTIONS).map(([id, a]) => [id, `${a.feel}; -bound is contained and never overshoots, -free settles with follow-through`])),
    answers: { '.ff/direction.json': 'subject', '.ff/concepts.json': 'first, seeds, treatments', '.ff/critic.json': 'the critic\'s marks', '.ff/proposal.json': 'fingerprint, then type, palette, motion and imagery for each treatment' },
    schemas: { ...CONFIG.schemas.propose, ...ANSWERS },
    tries: {},
  };
}

export const PROPOSAL_TEMPLATE = {
  version: 1,
  fingerprint: { site: `<${Object.keys(SITES).join('|')}>`, register: `<${REGISTERS.join('|')}>`, scope: '<L|XL>', audience: '<who comes>', language: '<language of the site, as a code: en, tr, es>', constraints: [], why: { site: '<what in the brief says so>', register: '<what in the brief says so>' } },
  frames: [{ treatment: 'T1',
    type: { options: [{ display: '', text: '', mono: null, why: '<why this pair belongs to this idea>', use: '<how it is set: sizes, weights, spacing>' }, { display: '', text: '', mono: null, why: '', use: '' }], pick: 0 },
    palette: { from: 'subject|brand', strategy: '', hue: 0, materials: ['<the real thing this colour comes from>'], ground: null, accent: null, why: '' },
    motion: { character: '<action>-<bound|free>', why: '', scores: [{ beats: ['O1', 'O2'], cues: [{ mover: '', at: 0, for: 0.6, does: '' }] }] },
    imagery: [{ what: '', source: SOURCES.join('|'), where: '<file, search words, or what draws it>', why: '<why this image for this brand>', licence: null, label: null, sizes: '' }] }],
};

// Ideas are explored for a page or a site. A job that starts from the kit is also one section.
export const readingSchema = (kitFirst) => { const s = CONFIG.schemas.propose.fingerprint; return kitFirst ? { ...s, properties: { ...s.properties, scope: { ...s.properties.scope, enum: ['M', 'L', 'XL'] } } } : s; };

// ---- checking the answer -------------------------------------------------------------------
// Each returns { issues, value }: the value is what the plan uses when there is nothing to fail.
export function checkFingerprint(fp, request) {
  const issues = [], fail = (text) => issues.push({ step: 'fingerprint', where: 'fingerprint', level: 'fail', text }), warn = (text) => issues.push({ step: 'fingerprint', where: 'fingerprint', level: 'warn', text });
  const r = request.reading, given = request.given || {};
  const kit = !!request.kitFirst, doc = kit ? 'the brief' : 'the proposal';
  if (!fp || typeof fp !== 'object') { fail(kit ? 'brief.json has no reading' : 'proposal.json has no fingerprint'); return { issues, value: null }; }
  for (const e of validateAgainst(fp, readingSchema(kit), kit ? 'reading' : 'fingerprint')) fail(e);
  const value = { site: fp.site, register: fp.register, scope: fp.scope, audience: fp.audience, language: fp.language, constraints: [...new Set(fp.constraints || [])], notes: [] };
  for (const k of ['site', 'register', 'scope']) if (given[k] && fp[k] !== given[k]) fail(`${k} was given on the command line as "${given[k]}" and ${doc} says "${fp[k]}"`);
  for (const k of ['site', 'register']) if (fp[k] !== r[k] && !given[k]) {
    if (!said(fp.why && fp.why[k], 4)) fail(`the keyword reading says ${k} "${r[k]}" and you say "${fp[k]}": that is yours to decide, with the words in the brief that decide it (why.${k})`);
    else value.notes.push(`${k}: ${fp[k]}, where the keywords read ${r[k]} (${fp.why[k]})`);
  }
  // A constraint the keywords found is the user's word; it goes only with a reason.
  const dropped = (r.constraints || []).filter((c) => !value.constraints.includes(c));
  for (const c of dropped) {
    if (said(fp.dropped && fp.dropped[c], 4)) value.notes.push(`constraint ${c} read by the keywords was dropped: ${fp.dropped[c]}`);
    else { fail(`the brief rules something out that ${kit ? '"reading" in brief.json' : 'the proposal'} leaves in: "${c}" (${(CONFIG.constraints.find((k) => k.id === c) || {}).say}). Add it to constraints, or say in dropped.${c} why the keywords misread it.`); }
  }
  if (issues.length === 0 && REGISTERS.indexOf(fp.register) - REGISTERS.indexOf(r.register) >= 2) warn(`register ${fp.register} is two steps above the keyword reading (${r.register})`);
  return { issues, value };
}

export function checkType(type, ctx) {
  const issues = [], fail = (text) => issues.push({ step: 'type', where: ctx.at, level: 'fail', text }), warn = (text) => issues.push({ step: 'type', where: ctx.at, level: 'warn', text });
  const brand = (ctx.brand && ctx.brand.type) || {};
  const owned = new Set(Object.values(brand).map((f) => f && f.family).filter(Boolean));
  const options = Array.isArray(type && type.options) ? type.options : [];
  const least = owned.size >= 2 ? 1 : 2;
  if (options.length < least || options.length > 3) fail(`${options.length} pairing(s); propose two or three, so there is a choice to make`);
  const pick = type && type.pick;
  if (!Number.isInteger(pick) || !options[pick]) fail('pick is the number of the option you chose (0, 1 or 2)');
  const seen = new Set();
  options.forEach((o, i) => {
    const n = `option ${i}`;
    const faces = [['display', o.display], ['text', o.text], ...(o.mono ? [['mono', o.mono]] : [])];
    const id = faces.map(([, f]) => f).join('+');
    if (seen.has(id)) fail(`${n} repeats another option`); seen.add(id);
    for (const [role, f] of faces) {
      if (brand[role] && brand[role].family !== f) fail(`${n}: the brand owns its ${role} face (${brand[role].family}); it is binding`);
      if (owned.has(f)) continue;
      const face = TYPE.faces[f];
      if (!face) { fail(`${n}: "${f}" is not in the type library (the faces are listed in .ff/request.json)`); continue; }
      if (role === 'mono' && face.class !== 'mono') fail(`${n}: ${f} is not a monospaced face`);
      if (role === 'text' && face.class === 'display') fail(`${n}: ${f} is a display face and will not carry running text`);
      if (ctx.recent.faces.includes(f)) fail(`${n}: ${f} was used by one of your last ${WINDOW.faces} projects`);
      else if (face.common && !said(o.whyCommon, 6)) fail(`${n}: ${f} is a face most generated pages use. If this idea needs it, say why in whyCommon; otherwise look further.`);
      else if (ctx.faces.resting.includes(f) && !said(o.whyResting, 6)) fail(`${n}: ${f} is resting in this run, so that runs do not all land on the same pair. Choose from the list in the request, or say in whyResting what only this face does.`);
    }
    if (!said(o.why, 6)) fail(`${n}: say why this pair belongs to the idea, not that it is elegant or modern`);
    if (!said(o.use, 5)) fail(`${n}: say how it is set (sizes, weights, spacing)`);
  });
  const o = options[pick] || options[0];
  if (o) for (const other of ctx.taken.display) if (other === o.display && !owned.has(other)) fail(`${o.display} already leads another treatment: three treatments, three voices`);
  if (o) ctx.taken.display.push(o.display);
  void warn;
  return { issues, value: o ? { id: `${o.display}+${o.text}`, display: o.display, text: o.text, mono: o.mono || null, use: o.use, why: o.why, voice: (TYPE.faces[o.display] || {}).voice || [] } : null };
}

export function checkPalette(pal, ctx) {
  const issues = [], fail = (text) => issues.push({ step: 'palette', where: ctx.at, level: 'fail', text });
  const brand = (ctx.brand && ctx.brand.colors) || {};
  const p = pal || {};
  const st = STRATEGIES[p.strategy];
  if (!st) { fail(`strategy is one of ${Object.keys(STRATEGIES).join(', ')}`); return { issues, value: null }; }
  if (!st.registers.includes(ctx.register)) fail(`${p.strategy} is for ${st.registers.join(', ')} work, and this is ${ctx.register}`);
  for (const k of ['ground', 'accent', 'ink']) {
    if (p[k] && !hexToOklch(p[k])) fail(`${k} "${p[k]}" is not a hex colour`);
    if (brand[k] && p[k] && p[k].toLowerCase() !== brand[k].toLowerCase()) fail(`the brand owns its ${k} (${brand[k]}); it is binding`);
  }
  const fromBrand = p.from === 'brand';
  if (!['subject', 'brand'].includes(p.from)) fail('from is subject or brand: where do these colours come from?');
  const ground = p.ground || brand.ground || null, accent = p.accent || brand.accent || null, ink = p.ink || brand.ink || null;
  if (!Number.isFinite(p.hue) && !ground && !accent) fail('give a hue (0 to 359), or a ground or accent as hex');
  if (!(Array.isArray(p.materials) && p.materials.some(filled))) fail('name the real thing the colour comes from (materials): the slip, the hull paint, the packaging, the north light');
  if (!said(p.why, 6)) fail('say why this colour belongs to the idea');
  if (issues.length) return { issues, value: null };
  // A default colour goes through with its reason, as a colour of the subject's, not as a habit.
  const value = makePalette({ strategy: p.strategy, hue: Number.isFinite(p.hue) ? ((p.hue % 360) + 360) % 360 : undefined, ground, accent, ink, seed: ctx.seed, keep: true });
  const lead = [['ground', value.oklch.ground], ['accent', value.oklch.accent]];
  for (const [k, c] of lead) {
    const band = defaultBand(Math.round(c.h), c.C);
    if (band && !fromBrand && !said(p.whyDefault, 6)) fail(`the ${k} (${value.tokens[k]}) is ${band.why}. If the subject really is this colour, say so in whyDefault.`);
  }
  if (isCream(value.oklch.ground) && !fromBrand && !said(p.whyDefault, 6)) fail(`the ground (${value.tokens.ground}) is cream, the ground of most generated portfolios. If the subject really is this colour, say so in whyDefault.`);
  const signal = value.oklch.accent.C > 0.05 ? value.oklch.accent.h : value.hue;
  if (!fromBrand && ctx.recent.hues.some((h) => hueGap(h, signal) < 25)) fail(`hue ${Math.round(signal)} is within 25° of one of your last ${WINDOW.hues} projects (${ctx.recent.hues.join(', ')})`);
  if (!fromBrand && ctx.recent.strategies.includes(p.strategy)) fail(`${p.strategy} is how your last project spent its colour`);
  if (!fromBrand && ((ctx.resting || {}).strategies || {})[ctx.register]?.includes(p.strategy) && !said(p.whyResting, 6)) fail(`${p.strategy} is set aside in this run (resting), so it is not open to you. Spend colour another way, or say in whyResting why this idea cannot`);
  if (ctx.taken.strategies.includes(p.strategy)) fail(`${p.strategy} already belongs to another treatment: colour is spent three different ways`);
  ctx.taken.strategies.push(p.strategy);
  if (value.fails.length) fail(`contrast fails for ${value.fails.join(', ')} and could not be corrected with these colours`);
  return { issues, value: { ...value, materials: p.materials, why: p.why, from: p.from } };
}

export function checkMotion(mo, ctx) {
  const issues = [], fail = (text) => issues.push({ step: 'motion', where: ctx.at, level: 'fail', text }), warn = (text) => issues.push({ step: 'motion', where: ctx.at, level: 'warn', text });
  const m = mo || {};
  if (!CHARACTERS.includes(m.character)) { fail(`character is one of ${Object.keys(ACTIONS).join(', ')}, each -bound or -free (got "${m.character || ''}")`); return { issues, value: null }; }
  const [action, flow] = m.character.split('-');
  if (ctx.register === 'quiet' && flow === 'free') fail('quiet work does not overshoot: choose a -bound character');
  if (!said(m.why, 6)) fail('say why the idea moves like this');
  if (ctx.recent.characters.includes(m.character)) fail(`${m.character} moved one of your last ${WINDOW.characters} projects`);
  if (((ctx.resting || {}).actions || []).includes(action) && !said(m.whyResting, 6)) fail(`${action} is set aside in this run (resting), so it is not open to you. Move the idea another way, or say in whyResting why it cannot`);
  if (ctx.taken.characters.includes(m.character)) fail(`${m.character} already moves another treatment`);
  ctx.taken.characters.push(m.character);
  const beats = ctx.beats.map((b) => b.id);
  const scores = Array.isArray(m.scores) ? m.scores : [];
  const still = (ctx.constraints || []).some((c) => ['no-motion'].includes(c)) || !ctx.moves;
  if (!scores.length && !still) fail('no motion score: every sequence of two or more movers is cast and timed before it is coded, the opening first');
  for (const [i, s] of scores.entries()) {
    const n = `score ${i + 1}`;
    const stray = [].concat(s.beats || []).filter((b) => !beats.includes(b));
    if (!(s.beats || []).length || stray.length) fail(`${n}: beats names ${stray.join(', ') || 'nothing'}; they are ${beats.join(', ')}`);
    const cues = Array.isArray(s.cues) ? s.cues : [];
    if (cues.length < 2) { fail(`${n}: a score has two or more cues; one mover needs none`); continue; }
    for (const c of cues) if (!filled(c.mover) || !filled(c.does) || !Number.isFinite(c.at) || !Number.isFinite(c.for) || c.at < 0 || c.for <= 0) { fail(`${n}: each cue is { mover, at, for, does }, in seconds (or in shares of the scroll, 0 to 1)`); break; }
    if (cues.length >= 3 && new Set(cues.map((c) => c.at)).size === 1) fail(`${n}: everything starts at ${cues[0].at}. A score has a lead and answers to it.`);
    const end = Math.max(...cues.map((c) => (c.at || 0) + (c.for || 0)));
    if ([].concat(s.beats || []).some((b) => /^O/.test(b)) && end > 5) warn(`${n}: the opening runs ${end.toFixed(1)} s. Past about four seconds, let a key, a click or a scroll finish it.`);
  }
  if (!still && scores.length && !scores.some((s) => [].concat(s.beats || []).some((b) => /^O/.test(b)))) fail('the opening has no score');
  return { issues, value: { character: m.character, action, flow, why: m.why, scores } };
}

const KIT_PHOTO = /(?:^|\/)(?:kit\/)?(?:photos|placeholders)\/|\bnasa\b|placeholder/i;
export function checkImagery(list, ctx) {
  const issues = [], fail = (text) => issues.push({ step: 'imagery', where: ctx.at, level: 'fail', text }), warn = (text) => issues.push({ step: 'imagery', where: ctx.at, level: 'warn', text });
  const items = Array.isArray(list) ? list : null;
  if (!items) { fail('imagery is a list; an idea that needs no picture has an empty one'); return { issues, value: null }; }
  items.forEach((x, i) => {
    const n = `image ${i + 1}`;
    if (!said(x.what, 3)) fail(`${n}: what is in it?`);
    if (!SOURCES.includes(x.source)) { fail(`${n}: source is one of ${SOURCES.join(', ')}`); return; }
    if (!said(x.why, 6)) fail(`${n}: why this image for this brand? "It looks good" is not an answer.`);
    if (!filled(x.where)) fail(`${n}: where does it come from (a file, the search words, what draws it)?`);
    if (KIT_PHOTO.test(`${x.where || ''} ${x.what || ''}`)) fail(`${n}: the kit's placeholders are for the kit's own pages. Nothing from them goes into a site.`);
    if (x.source === 'project' && ctx.own && !ctx.own.length) fail(`${n}: the project has no images of its own; it is licensed, generated or drawn`);
    if (x.source === 'project' && filled(x.where) && ctx.own && ctx.own.length && !ctx.exists(x.where)) fail(`${n}: ${x.where} is not in the project`);
    if (x.source === 'licensed' && !filled(x.licence)) fail(`${n}: name the licence you will accept (public domain, CC0, CC BY with credit)`);
    if (x.source === 'generated' && !/generated|sample/i.test(String(x.label || ''))) fail(`${n}: a generated picture says so on the page (label: "Generated image" or "Sample")`);
    if (['licensed', 'generated', 'project', 'video'].includes(x.source) && !filled(x.sizes)) fail(`${n}: sizes: the widths each device gets, and what a weak one gets`);
    if ((ctx.constraints || []).includes('no-images') && ['licensed', 'generated', 'project', 'video'].includes(x.source)) fail(`${n}: the brief asks for no pictures`);
  });
  const t = ctx.treatment;
  const raster = items.filter((x) => ['project', 'licensed', 'generated', 'video'].includes(x.source));
  if (t && t.hero && t.hero.kind === 'image' && !items.length) fail('the hero is an image and the plan has none');
  if (ctx.showsWork && !items.length && !(ctx.constraints || []).includes('no-images')) warn('this kind of site shows work or a subject, and the plan has no picture at all: type has to carry it alone');
  return { issues, value: { items, pictures: raster.length, lead: !!(t && t.hero && t.hero.kind === 'image') } };
}

// ---- the brand's own tokens (--brand) -----------------------------------------------------------
// { name, logo, colors: { ground, ink, accent }, type: { display|text|mono: { family, files: [{ src, weight, style }] | css } } }
export function readBrand(file) {
  let b;
  try { b = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { throw new Error(`--brand: cannot read ${file} (${e.code || e.message})`); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) throw new Error('--brand: a JSON object with name, logo, colors and type');
  const val = (x) => (x && typeof x === 'object' && '$value' in x ? x.$value : x);   // design-token files wrap each value
  const colors = {}, type = {};
  for (const [k, v] of Object.entries(b.colors || b.color || {})) {
    const role = { background: 'ground', bg: 'ground', foreground: 'ink', text: 'ink', primary: 'accent' }[k] || k;
    if (!['ground', 'ink', 'accent'].includes(role)) continue;
    if (!hexToOklch(String(val(v)))) throw new Error(`--brand: colors.${k} "${val(v)}" is not a hex colour`);
    colors[role] = String(val(v));
  }
  for (const [k, v] of Object.entries(b.type || b.typography || {})) {
    if (!['display', 'text', 'mono'].includes(k)) continue;
    const f = typeof val(v) === 'string' ? { family: val(v) } : { ...val(v) };
    if (!filled(f.family)) throw new Error(`--brand: type.${k} needs a family`);
    if (!TYPE.faces[f.family] && !f.css && !(f.files || []).length) throw new Error(`--brand: "${f.family}" is not in the type library; give its files ([{ src, weight, style }]) or a css link`);
    for (const x of f.files || []) if (!filled(x.src)) throw new Error(`--brand: a file of "${f.family}" has no src`);
    type[k] = f;
  }
  if (!Object.keys(colors).length && !Object.keys(type).length && !b.logo && !b.name) throw new Error('--brand: nothing to use: give name, logo, colors (ground, ink, accent) or type (display, text, mono)');
  return { name: val(b.name) || null, logo: val(b.logo) || null, colors, type };
}
