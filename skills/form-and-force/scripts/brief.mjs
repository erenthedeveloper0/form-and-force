// SPDX-License-Identifier: MIT
// The creative brief of a build that starts from the kit: .ff/brief.json. It is the client's direction in one file, before a
// benchmark, a word or a part is chosen: what this is and for whom, the one idea and the fact under it, the one moment, what the
// site always does and never does, whose voice it has, and how it looks (type, colour, motion, pictures). start.mjs brief checks
// it and turns it into the plan and the tokens; gate.mjs holds the page to it.
//
// It asks for what later steps use, and for nothing else: each answer here is read by the words, the kit, the page or the jury.

import { createHash } from 'node:crypto';
import { FACT_KINDS, filled, said, tiedTo, vocabulary } from './concept.mjs';
import { checkFingerprint, checkImagery, checkMotion, checkPalette, checkType } from './propose.mjs';
import { HOLLOW } from './taste.mjs';

const list = (v) => (Array.isArray(v) ? v : []);
// How much has to be known before anything is decided. A section stands on less than a site.
export const FACTS = { S: [0, 0], M: [3, 2], L: [8, 4], XL: [10, 5] };
export const TRIGGERS = ['load', 'scroll', 'pointer', 'gesture', 'key', 'time'];

// What the brief decides, as one short mark. A reason written later under "justified", where the checks of the built page ask for
// it, decides nothing about the design and does not open the brief again.
export const briefSha = (doc) => { const { justified, ...decided } = doc || {}; return createHash('sha1').update(JSON.stringify(decided)).digest('hex').slice(0, 12); };

const two = (f) => [1, 2].map(f);
export function template(req) {
  const part = req.reading.scope === 'M', T = {
    version: 1,
    reading: { site: req.reading.site, register: req.reading.register, scope: req.reading.scope, audience: '<who comes, and what they already know>', language: '<language of the site, as a code: en, tr, es>', constraints: req.reading.constraints, why: {} },
    is: '<what this is, for somebody who has never heard of it: the trade, and the place or the buyer. No adjective>',
    for: '<who comes, in what state of mind, and what they have to leave with>',
    feel: '<how a visitor describes the site a day later, in their own words>',
    not: '<the impression it must never give>',
    idea: { line: '<the one idea every section serves: something the visitor sees or does>', fact: 'F?', instead: '<what every site of this trade shows, and this one does not>', turnedDown: ['<another idea that was good, and why it is not this one>'] },
    signature: { moment: '<the one moment it is remembered for, as it happens on the screen>', on: TRIGGERS.join('|'), phone: '<the same moment on a phone>', reduced: '<what is there with reduced motion>' },
    always: two(() => ({ do: '<something this site does on every screen, that somebody could check>', fact: 'F?' })),
    never: two(() => ({ do: '<something tempting that this site gives up>', fact: 'F?' })),
    voice: { sounds: '<who is speaking, to whom, and how>', person: '<we | you | it | I>', say: '<a line in its voice>', neverSay: '<the same thing as this site would never say it>', ban: ['<words it never uses>'], longest: 18 },
    type: { options: two(() => ({ display: '', text: '', mono: null, why: '<why this pair belongs to this idea>', use: '<how it is set: sizes, weights, spacing>' })), pick: 0 },
    palette: { from: 'subject|brand', strategy: '', hue: 0, materials: ['<the real thing this colour comes from>'], ground: null, accent: null, why: '' },
    motion: { character: '<action>-<bound|free>', why: '<why the idea moves like this>' },
    imagery: [{ what: '', source: 'project|licensed|generated|drawn|scene|video', where: '<file, search words, or what draws it>', why: '<why this image for this brand>', leads: false, label: null }],
    justified: {},
  };
  // One section joins a page that exists: its look is the project's, and the brief says only what the section adds.
  if (part) { T.look = '<project: the section takes the typefaces and colours that are here | own: there are none, so choose them below>'; T.tokens = { ground: '<with look: project. The project\'s own names, as CSS: var(--bg)>', ink: '', accent: '', 'font-display': '', 'font-text': '' }; for (const k of ['feel', 'not', 'always', 'never']) delete T[k]; T.idea.turnedDown = []; }
  return T;
}

// What a picture needs before it can be found. How large it is served is decided when it stands somewhere (assets.mjs, audit_page.mjs).
const pictures = (l) => list(l).filter((x) => x && (filled(x.what) || filled(x.why))).map((x) => ({ ...x, label: filled(x.label) ? x.label : null, licence: filled(x.licence) ? x.licence : x.source === 'licensed' ? 'public domain, CC0, or CC BY with credit' : null, sizes: filled(x.sizes) ? x.sizes : 'as wide as its frame' }));

// ctx: { req (the request), subject, brand, recent, faces, resting, own, exists, showsWork(site) }.
// Returns { issues: [{ step, where, level, text }], value }: the value is what the plan is made of when nothing fails.
export function checkBrief(doc, ctx) {
  const issues = [], say = (level) => (where, text) => issues.push({ step: 'brief', where, level, text }), fail = say('fail'), warn = say('warn'), d = doc || {}, req = ctx.req, value = {};
  const facts = list(ctx.subject && ctx.subject.facts).filter((f) => f && filled(f.text)), byId = new Map(facts.map((f) => [f.id, f])), own = vocabulary(facts), name = (((ctx.subject || {}).brand || {}).name || {}).text || '';
  const first = checkFingerprint({ ...(d.reading || {}), why: d.reading && d.reading.why }, req); issues.push(...first.issues.map((i) => ({ ...i, step: 'reading', where: 'reading' })));
  const r = first.value || req.reading, scope = ['M', 'L', 'XL'].includes(r.scope) ? r.scope : req.reading.scope, part = scope === 'M';
  value.reading = { ...r, scope };

  // What it is, and for whom.
  if (!said(d.is, 5)) fail('is', 'say what this is in one plain sentence, for somebody who has never heard of it'); else if (HOLLOW.test(d.is)) fail('is', `"${HOLLOW.exec(d.is)[0]}" is praise: name the thing, the place or the buyer`);
  if (!said(d.for, 5)) fail('for', 'say who comes, in what state, and what they have to leave with');
  if (!part) { if (!said(d.feel, 3)) fail('feel', 'say how a visitor would describe it a day later'); if (!said(d.not, 3)) fail('not', 'name the impression it must never give'); }
  // The idea.
  const idea = d.idea || {}, cite = (where, id, line) => { const f = byId.get(id); if (!f) { fail(where, `stands on ${filled(id) ? `"${id}", which is no fact of direction.json` : 'no fact'}`); return; } if (f.status === 'unknown') fail(where, `stands on ${id}, which is marked unknown`); if (line && !tiedTo(line, f.text, own, name)) fail(where, `says nothing that ${id} says ("${f.text.slice(0, 60)}"): a rival could print it unchanged`); };
  if (!said(idea.line, 6)) fail('idea', 'one sentence: what the visitor sees or does, that only this subject could have');
  else { if (HOLLOW.test(idea.line)) fail('idea', `"${HOLLOW.exec(idea.line)[0]}" is praise, not an idea: say what the visitor sees`); cite('idea', idea.fact, idea.line); }
  if (!said(idea.instead, 4)) fail('idea', 'instead: what does every site of this trade show, that this one does not?');
  if (!part && !list(idea.turnedDown).some((x) => said(x, 5))) fail('idea', 'turnedDown: name at least one other idea that was good, and why it is not this one. A first idea nobody compared is a habit');
  const sig = d.signature || {};
  if (!said(sig.moment, 6)) fail('signature', 'the one moment, as it happens on the screen'); if (!TRIGGERS.includes(sig.on)) fail('signature', `on is one of ${TRIGGERS.join(', ')}`);
  for (const k of ['phone', 'reduced']) if (!said(sig[k], 3)) fail('signature', `${k}: ${k === 'phone' ? 'the same moment on a phone' : 'what is there with reduced motion'}`);
  if (!part) for (const k of ['always', 'never']) {
    const rows = list(d[k]).filter((x) => x && filled(x.do)); if (rows.length < 2) fail(k, `two things or more, each something somebody could check on a screenshot (${rows.length} so far)`);
    for (const x of rows) { if (HOLLOW.test(x.do)) fail(k, `"${x.do.slice(0, 60)}" is a compliment ("${HOLLOW.exec(x.do)[0]}"): nobody can check whether the page does it`); if (filled(x.fact) && !byId.has(x.fact)) fail(k, `"${x.fact}" is no fact of direction.json`); }
  }
  const v = d.voice || {}; if (!said(v.sounds, 4) || !filled(v.person)) fail('voice', 'who is speaking, to whom, and how; and as we, you, it or I'); if (!said(v.say, 3) || !said(v.neverSay, 3)) fail('voice', 'one line in its voice (say), and the same thing as it would never say it (neverSay)'); if (!Number.isInteger(v.longest) || v.longest < 8 || v.longest > 40) fail('voice', 'longest: the number of words of its longest sentence, 8 to 40');
  for (const [k, why] of Object.entries(d.justified || {})) if (!said(typeof why === 'string' ? why : why && why.because, 5)) fail('justified', `${k} needs a reason from the subject`);

  // How it looks. A section takes the look of the page it joins.
  const joins = part && d.look === 'project';
  if (part && !['project', 'own'].includes(d.look)) fail('look', 'project, when the section takes the typefaces and colours that are here; own, when there are none');
  if (joins) { const t = d.tokens || {}, no = ['ground', 'ink', 'accent', 'font-display', 'font-text'].filter((k) => !filled(t[k])); if (no.length) fail('tokens', `the kit's pieces are drawn with tokens: point ${no.join(', ')} at what the project has ("ground": "var(--bg)")`); }
  if (joins && !ctx.hasLook) fail('look', 'there is no stylesheet in this project to take a look from: "own", and choose it');
  if (!joins) {
    const c = { register: r.register, constraints: r.constraints || [], brand: ctx.brand, recent: ctx.recent, faces: ctx.faces, resting: ctx.resting, own: ctx.own, exists: ctx.exists, taken: { display: [], strategies: [], characters: [] }, seed: `${req.seed}:0`, beats: [], moves: false, at: 'look' };
    const lead = list(d.imagery).some((x) => x && x.leads), look = { type: checkType(d.type, c), palette: checkPalette(d.palette, c), motion: checkMotion(d.motion, c) };
    for (const [k, x] of Object.entries(look)) { issues.push(...x.issues.map((i) => ({ ...i, step: k, where: k }))); value[k] = x.value; }
    const im = checkImagery(pictures(d.imagery), { ...c, treatment: { hero: { kind: lead ? 'image' : 'none' } }, showsWork: ctx.showsWork(r.site) && !part }); issues.push(...im.issues.map((i) => ({ ...i, step: 'imagery', where: 'imagery' }))); value.imagery = im.value;
  } else { const im = checkImagery(pictures(d.imagery), { own: ctx.own, exists: ctx.exists, constraints: r.constraints || [], at: 'imagery' }); issues.push(...im.issues.map((i) => ({ ...i, where: 'imagery' }))); value.imagery = im.value; }
  value.joins = joins;
  if (!part && !value.imagery?.pictures && ctx.showsWork(r.site)) warn('imagery', 'no picture is planned for a site that shows work or a subject. Type can carry it; it has to mean to');
  return { issues, value };
}

// What is true here. Enough to stand on, from more than one kind of source, and honest about what is assumed.
export function checkFacts(subject, scope) {
  const out = [], fail = (text) => out.push({ step: 'subject', where: 'subject', level: 'fail', text }), [need, kinds] = FACTS[scope] || FACTS.L, s = subject || {}, facts = list(s.facts).filter((f) => f && filled(f.text));
  if (!filled(((s.brand || {}).name || {}).text)) fail('no name (subject.brand.name.text): the brand\'s, or the sample name you are using because the brief gave none');
  const usable = facts.filter((f) => f.status !== 'unknown'), from = new Set(facts.map((f) => f.kind));
  if (usable.length < need) fail(`${usable.length} of ${need} facts: concrete things about this subject and its trade, each { id, kind, text, source, status: fact | assumption | unknown } (references/direction.md §2)`);
  else if (from.size < kinds) fail(`the facts come from ${from.size} kind(s) of source (${[...from].join(', ')}); ${kinds} are needed. Untouched: ${Object.keys(FACT_KINDS).filter((k) => !from.has(k)).join(', ')}`);
  if (new Set(facts.map((f) => f.id)).size !== facts.length) fail('two facts share an id');
  for (const f of facts) { if (!FACT_KINDS[f.kind]) fail(`${f.id || '?'}: kind is one of ${Object.keys(FACT_KINDS).join(', ')}`); if (!['fact', 'assumption', 'unknown'].includes(f.status)) fail(`${f.id || '?'}: status is fact, assumption or unknown`); if (!filled(f.source)) fail(`${f.id || '?'}: where does it come from (source)?`); }
  if (usable.length >= need && !usable.some((f) => f.status === 'fact')) fail('everything is assumed. The trade itself has facts (how the work is done, its units, its rules) even when the brief gives none');
  return out;
}
