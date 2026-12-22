// SPDX-License-Identifier: MIT
// The concept engine's rules, shared by concept_check.mjs (the command) and
// start.mjs (the propose stage). The model writes the ideas; this file only
// checks them: that twelve seeds were written from twelve different questions,
// that the obvious ones were killed for a reason, that each treatment is one
// idea from one fact with every beat assigned to something that can build it,
// and that a cold critic marked them. It never suggests an idea.
//
// Data: concept.json (the moves, the hero kinds, the cliches, the critic's
// dimensions), deck.json (the lenses, used as prompts), catalog.json (the kit).
// Imported, not run. Zero dependencies; Node 18+.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HERO_KINDS, LEAD_MEDIA, SECTION_KINDS } from './design_facts.mjs';
import { CONFIG, filterPool, loadIndex } from './force.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => JSON.parse(fs.readFileSync(path.join(HERE, f), 'utf8'));
export const CONCEPT = read('concept.json');
const DECK = read('deck.json');

export const MOVES = CONCEPT.moves;
export const HEROES = Object.keys(CONCEPT.heroes);
// A seed answers one prompt: a move, or one of the deck's lenses used as a question.
export const promptOf = (id) => MOVES.find((m) => m.id === id) || DECK.lenses.find((l) => l.id === id) || null;

// Moments, surfaces and engines a frame may mount at each register; the shared stage carries others and is not counted.
export const BUDGET = { quiet: [1, 0], composed: [2, 1], expressive: [3, 1], radical: [4, 2] };
// What this job carries: its register's budget, or what start.mjs --limits set for it.
export const budgetOf = (register, limits) => { const [m, s] = BUDGET[register] || BUDGET.expressive, l = limits || {}; return [l.moments ?? m, l.surfaces ?? s]; };
export const POINTER_FOLLOWERS = new Set(['cursor', 'image-trail', 'ink-trail', 'hover-preview']);
export const PINNED = new Set(['pinned-steps', 'horizontal-track', 'zoom-through', 'observer-slides', 'aperture-pass', 'camera-path']);
export const UNCOUNTED = new Set(['shared-stage']);
const TECHS = ['css', 'svg', 'js', 'gsap', 'canvas2d', 'webgl', 'webgpu', 'three', 'video', 'audio'];
const CONTRACT = ['reduced', 'tiers', 'pause', 'cleanup', 'keyboard'];
const TRIGGERS = ['load', 'scroll', 'pointer', 'gesture', 'key', 'time'];
const STRENGTHS = ['full', 'trace', 'quiet'];

// ---- words ---------------------------------------------------------------------
export const filled = (v) => typeof v === 'string' && v.trim().length > 0 && !/^<[\s\S]*>$/.test(v.trim());
const words = (t) => String(t || '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
const said = (v, n) => filled(v) && words(v).length >= n;
const key = (t) => words(t).join(' ');
// Content words by their first five letters, so "throws" meets "thrown" and Turkish suffixes do not hide a root.
const COMMON = new Set(['about', 'after', 'again', 'every', 'their', 'there', 'these', 'thing', 'which', 'while', 'where', 'would', 'could', 'other', 'visit', 'scree', 'page', 'site', 'websi', 'from', 'that', 'this', 'with', 'into', 'they', 'them', 'have', 'when', 'what', 'your', 'will', 'been', 'each', 'than', 'then', 'only', 'more', 'most', 'over', 'same', 'some']);
const stems = (t) => new Set(words(t).filter((w) => w.length >= 4 || /\d/.test(w)).map((w) => w.slice(0, 5)).filter((w) => !COMMON.has(w)));
const meets = (a, b) => { const B = stems(b); return [...stems(a)].some((w) => B.has(w)); };

const clicheIn = (text) => CONCEPT.cliches.filter((c) => new RegExp(c.rx, 'i').test(text));
export const beatsOf = (t) => [
  ...(Array.isArray(t.opening) ? t.opening : []).map((b, i) => ({ id: `O${i + 1}`, text: b && b.beat })),
  { id: 'SIG', text: t.signature && t.signature.moment },
  ...(Array.isArray(t.journey) ? t.journey : []).map((j, i) => ({ id: `J${i + 1}`, text: j && j.carries })),
];
const rulesFor = (constraints) => CONFIG.constraints.filter((k) => (constraints || []).includes(k.id));

// ---- the checks ------------------------------------------------------------------
// ctx: { subject, register, scope, constraints, prompts (dealt ids), recentMoves, brandName }
// Every function returns a list of { where, level: 'fail' | 'warn', text }.
export function checkSubject(subject) {
  const out = [];
  const fail = (text) => out.push({ where: 'brand material', level: 'fail', text });
  const m = subject && subject.brand;
  if (!m || typeof m !== 'object') { fail('direction.json has no subject.brand: write the name and what it means, the mark, the product, the people, the place, the process, the promise and the audience\'s world (references/concept.md §2)'); return out; }
  const name = m.name && typeof m.name === 'object' ? m.name : {};
  if (!filled(name.text)) fail('no brand name (subject.brand.name.text); write the sample name you are using when the brief gave none');
  if (!said(name.literal, 2) || !said(name.figurative, 2)) fail('say what the name literally means and what it suggests (name.literal, name.figurative): it is the cheapest material a brand has');
  const rows = ['mark', 'product', 'people', 'place', 'process', 'promise', 'audienceWorld'];
  const missing = rows.filter((r) => !filled(m[r]));
  if (missing.length) fail(`not read: ${missing.join(', ')}. Write "unknown: <what you would ask>" where the project does not say.`);
  if (rows.filter((r) => filled(m[r]) && !/^unknown/i.test(m[r].trim())).length < 3) fail('fewer than three of mark, product, people, place, process, promise and audienceWorld are known: an idea has nothing to stand on yet. Look again, or assume and mark it as an assumption in the facts.');
  return out;
}

// The first answers. Asked the same brief, one model has the same favourites every time, whichever question it is dealt, and
// asked for "obvious ideas" it lists bad pages and keeps the favourites (ten runs of one brief: research/CONCEPT_RESEARCH.md).
// So it answers the eight questions where favourites turn up, first thing that comes to mind, and those answers are spent.
export { meets, said, stems };
export const FACT_KINDS = { mechanism: 'how it works', measures: 'its real numbers', artefacts: 'the things people here handle', vernacular: 'the words of the trade', material: 'what it is made of, and how that behaves', ritual: 'what people do around it', shape: 'how its content hangs together', equity: 'what it already owns: name, mark, place, history', tension: 'two true things that pull against each other', unsaid: 'what the category avoids showing' };
const ORDINARY = new Set([...stems('page website site screen visitor studio brand whole every first last scroll scrolls scrolling section opens opening')]);
const numbered = (t) => String(t || '').toLowerCase().replace(/\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/g, (w) => ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'].indexOf(w) + 2).replace(/per ?cent\b|%/g, ' pct0 ');
// The subject's own vocabulary says nothing about an idea: words that are in three or more of its facts.
export const vocabulary = (facts) => { const n = {}; for (const f of facts || []) for (const s of stems(numbered(f.text))) n[s] = (n[s] || 0) + 1; return new Set(Object.keys(n).filter((s) => n[s] >= 3)); };
// The same idea in other words: three or more telling words in common, a quarter of the shorter one. On 30 recorded treatments this
// joins 55% of the pairs that are one idea and none of 287 that are not (tooling/variety.mjs).
export function sameIdea(a, b, own = new Set()) {
  const of = (t) => [...stems(numbered(t))].filter((s) => !own.has(s) && !ORDINARY.has(s)), A = of(a), B = new Set(of(b)), shared = A.filter((s) => B.has(s)).length;
  return shared >= 3 && shared / Math.min(A.length, B.size) >= 0.25;
}
// What ties a sentence to a fact: a telling word or a number they share. The brand's name ties nothing, and neither does one word
// of the trade, because a rival uses the same trade; two of them together do.
export function tiedTo(line, fact, own = new Set(), name = '') {
  const plain = words(name).length ? words(line).filter((w) => !words(name).includes(w)).join(' ') : String(line || ''), of = (t) => [...stems(numbered(t))].filter((s) => !ORDINARY.has(s) && !/^\d$/.test(s));
  const B = of(fact), shared = of(/%/.test(line) ? `${plain} %` : plain).filter((s) => B.some((b) => b === s || (Math.min(b.length, s.length) >= 4 && (b.startsWith(s) || s.startsWith(b)))));   // glow and glowing
  return shared.some((s) => !own.has(s)) || shared.length >= 2;
}
const FURNITURE = /\b(?:hero|full-bleed) (?:image|photo\w*|video|film)|\b(?:palette|serif|sans|masonry|grid of|parallax|newsletter|call to action|testimonials?|feature cards?|(?:photo|product) grid)\b/i;
export const firstAnswers = (doc) => (Array.isArray(doc && doc.first) ? doc.first : []).filter((o) => o && filled(o.idea));
// First answers are spent from the moment they first pass: they are kept in the request, and changing the file afterwards adds
// to them. Told that its favourite was its own first answer, a model rewrote the answer and kept the favourite.
export function keepFirst(doc, ctx, request) {
  if (!request || (request.spent || []).length || !(ctx.look || []).length || checkFirst(doc, ctx).length) return false;
  const text = new Map(((ctx.subject && ctx.subject.facts) || []).map((f) => [f.id, f.text]));
  request.spent = firstAnswers(doc).map((o) => ({ from: o.from, idea: o.idea, fact: o.fact, factText: text.get(o.fact) || null }));
  return true;
}
// Every answer that is spent: the ones that were kept, and whatever the file says now.
const spentIdeas = (doc, ctx) => {
  const kept = ctx.spent || [], now = firstAnswers(doc).filter((o) => !kept.some((k) => k.from === o.from && k.idea === o.idea));
  return [...kept, ...now];
};
export function checkFirst(doc, ctx) {
  const out = [], fail = (text) => out.push({ where: 'first', level: 'fail', text });
  if (!(ctx.look || []).length) return out;
  const list = firstAnswers(doc), R = CONCEPT.spread, open = R.first.filter((id) => !list.some((o) => o.from === id && said(o.idea, 6)));
  if (open.length) fail(`no first answer to ${open.join(', ')}. Before any seed, answer these questions with the first idea that comes to mind, as one sentence, each with the fact it stands on. They are spent: no treatment may be one of them`);
  for (const o of list) if (FURNITURE.test(o.idea)) fail(`the first answer to ${o.from} is page furniture ("${String(o.idea).slice(0, 60)}"), not an idea. Write what you would be glad to build: what the visitor sees happen, and to what`);
  const known = new Set(((ctx.subject && ctx.subject.facts) || []).map((f) => f.id)), used = new Set(list.map((o) => o.fact).filter((f) => known.has(f)));
  if (!open.length && used.size < R.firstFacts) fail(`the first answers stand on ${used.size} fact(s) of direction.json; name the fact behind each ("fact": "F3"), ${R.firstFacts} or more in all`);
  return out;
}

export function checkSeeds(doc, ctx) {
  const out = [];
  const fail = (where, text) => out.push({ where, level: 'fail', text });
  const warn = (where, text) => out.push({ where, level: 'warn', text });
  out.push(...checkFirst(doc, ctx));
  const own = vocabulary(ctx.subject && ctx.subject.facts), first = (ctx.look || []).length ? spentIdeas(doc, ctx) : [];
  const changed = (ctx.spent || []).filter((k) => !firstAnswers(doc).some((o) => o.from === k.from && o.idea === k.idea)).map((k) => k.from);
  if (changed.length) warn('first', `the first answer to ${changed.join(', ')} was changed after it was checked. The one written first is still spent`);
  const seeds = Array.isArray(doc && doc.seeds) ? doc.seeds : [];
  const R = CONCEPT.spread;
  if (seeds.length < R.seeds) fail('seeds', `${seeds.length} seed(s); write ${R.seeds} or more, one line each, before liking any of them`);
  const ids = new Set(), prompts = new Map(), whys = new Map();
  for (const s of seeds) {
    const at = `seed ${s.id || '?'}`;
    if (!s.id || ids.has(s.id)) fail(at, 'every seed needs its own id (S1, S2, …)'); ids.add(s.id);
    if (!promptOf(s.from)) fail(at, `"from" must name the move or lens it answers, not "${s.from}" (node concept_check.mjs moves)`);
    else if (prompts.has(s.from)) fail(at, `answers "${s.from}", which ${prompts.get(s.from)} already answered: twelve seeds come from twelve questions`);
    else prompts.set(s.from, s.id);
    if (!HEROES.includes(s.hero)) fail(at, `hero is one of ${HEROES.join(', ')}`);
    if (!said(s.idea, 8)) fail(at, 'the idea is one full sentence: what the visitor sees happen, and to what');
    if (typeof s.uses3d !== 'boolean') fail(at, 'say whether it needs 3D or WebGL (uses3d: true or false)');
    const t = s.tests || {};
    const parts = [['swap', 'rival'], ['twin', null], ['agents', null]];
    for (const [k, need] of parts) {
      const x = t[k] || {};
      if (typeof x.survives !== 'boolean' || !said(x.why, 5)) fail(at, `the ${CONCEPT.tests[k].name} has no honest answer: tests.${k} needs survives (true or false) and why. ${CONCEPT.tests[k].ask}`);
      else {
        const k2 = key(x.why);
        if (whys.has(k2)) fail(at, `gives the same ${k} answer as ${whys.get(k2)}: each idea is tested on its own`); else whys.set(k2, `${s.id}`);
      }
      if (need && !filled(x[need])) fail(at, 'the swap test names a real competitor, or the kind of business next door (tests.swap.rival)');
    }
    const failed = parts.map(([k]) => k).filter((k) => t[k] && t[k].survives === false);
    if (!['keep', 'kill', 'push'].includes(s.verdict)) fail(at, 'verdict is keep, kill or push');
    else if (s.verdict === 'keep' && failed.length) fail(at, `is kept although it fails the ${failed.map((k) => CONCEPT.tests[k].name).join(' and the ')}: kill it, or push it further and write the new version`);
    else if (s.verdict === 'push' && !said(s.pushed, 8)) fail(at, 'was pushed further but "pushed" does not say what it became');
    const again = s.verdict === 'keep' && first.find((o) => sameIdea(s.idea, o.idea, own));
    if (again) fail(at, `is your first answer to ${again.from} in other words ("${String(again.idea).slice(0, 70)}"). It is spent: kill it, or push it until it is another idea`);
    const worn = clicheIn(`${s.idea || ''} ${s.verdict === 'push' ? '' : s.pushed || ''}`);
    if (worn.length && s.verdict !== 'kill' && !(s.cliche && worn.some((c) => c.id === s.cliche.id) && said(s.cliche.earned, 8))) {
      fail(at, `uses an exhausted move (${worn.map((c) => c.name).join(', ')}). ${worn[0].earnedIf} If that is true here, say so in cliche: { id: "${worn[0].id}", earned: "…" }; otherwise kill it.`);
    }
  }
  const n = (f) => seeds.filter(f).length;
  if (seeds.length) {
    for (const [what, have, need] of [
      ['make the brand itself the experience (hero "brand")', n((s) => s.hero === 'brand'), R.brand],
      ['make the product the hero (hero "product")', n((s) => s.hero === 'product'), R.product],
      ['stand on one image or a world (hero "image" or "world")', n((s) => ['image', 'world'].includes(s.hero)), R.imageOrWorld],
      ['need no 3D or WebGL (uses3d: false)', n((s) => s.uses3d === false), R.no3d],
      ['are an entrance that becomes the hero (entrance: true)', n((s) => s.entrance === true), R.entrance],
    ]) if (have < need) fail('spread', `${have} seed(s) ${what}; at least ${need}`);
    if (!n((s) => s.verdict === 'kill' || s.verdict === 'push')) fail('kills', 'no seed was killed or pushed: a first round of twelve always holds obvious ones, so the tests were not applied');
    const dealt = (ctx.prompts || []).filter((p) => p.must).map((p) => p.id);
    const open = dealt.filter((id) => !prompts.has(id));
    if (open.length) fail('prompts', `no seed answers ${open.join(', ')}. The dealt prompts are answered before your own: they are what keeps this run from repeating the last one.`);
  }
  const alive = seeds.filter((s) => s.verdict === 'keep' || s.verdict === 'push');
  if (seeds.length >= R.seeds && alive.length < CONCEPT.treatments) warn('kills', `${alive.length} seed(s) survive and ${CONCEPT.treatments} treatments are needed: write more seeds, do not revive a killed one`);
  return out;
}

export function checkTreatments(doc, ctx) {
  const out = [];
  const add = (where, level, text) => out.push({ where, level, text });
  const seeds = new Map((Array.isArray(doc && doc.seeds) ? doc.seeds : []).map((s) => [s.id, s]));
  const list = Array.isArray(doc && doc.treatments) ? doc.treatments : [];
  const facts = new Map(((ctx.subject && ctx.subject.facts) || []).map((f) => [f.id, f]));
  const index = loadIndex();
  const rules = rulesFor(ctx.constraints);
  const own = vocabulary(ctx.subject && ctx.subject.facts), first = (ctx.look || []).length ? spentIdeas(doc, ctx) : [];
  if (list.length !== CONCEPT.treatments) add('treatments', 'fail', `${list.length} treatment(s); escalate exactly ${CONCEPT.treatments}, the strongest survivors`);
  const ids = new Set(), moves = new Map();
  for (const t of list) {
    const at = `treatment ${t.id || '?'}`;
    const fail = (text) => add(at, 'fail', text), warn = (text) => add(at, 'warn', text);
    if (!t.id || ids.has(t.id)) fail('needs its own id (T1, T2, T3)'); ids.add(t.id);
    const seed = seeds.get(t.seed);
    if (!seed) fail(`"seed" names ${t.seed || 'nothing'}, which is not a seed`);
    else {
      if (seed.verdict === 'kill') fail(`grows from ${seed.id}, which was killed`);
      if (seed.tests && seed.tests.swap && seed.tests.swap.survives === false && seed.verdict !== 'push') fail(`is a swappable concept: ${seed.id} still works with ${seed.tests.swap.rival || 'a competitor'}'s name on it`);
      if (moves.has(seed.from)) fail(`comes from the same move as ${moves.get(seed.from)} (${seed.from}): three treatments are three different thoughts`); else moves.set(seed.from, t.id);
      if ((ctx.recentMoves || []).includes(`${seed.from}:${t.hero && t.hero.kind}`)) fail(`repeats the move and hero of one of your recent projects (${seed.from}, ${t.hero.kind}). Escalate another survivor, or take the idea to a different hero.`);
    }
    // One idea, from one fact, as a rule.
    if (!said(t.idea, 8)) fail('no big idea in one sentence');
    const fact = facts.get(t.fact);
    if (!fact) fail(`"fact" must be the id of a fact in direction.json (got ${t.fact || 'nothing'}): the idea comes from something true`);
    else {
      if (fact.status === 'unknown') fail(`rests on ${t.fact}, which is marked unknown`);
      if (!meets(`${t.idea} ${t.rule} ${t.title}`, `${fact.text} ${ctx.brandName || ''}`)) fail(`is not visibly built on its fact: nothing in the idea or the rule mentions "${String(fact.text).slice(0, 80)}". Either cite the fact it really came from, or the idea is loose enough for any brand.`);
    }
    const text = `${t.title}. ${t.idea}`, same = first.find((o) => sameIdea(text, o.idea, own)), onFact = first.find((o) => (o.factText ? fact && o.factText === fact.text : o.fact && o.fact === t.fact)), made = (ctx.recentIdeas || []).find((x) => sameIdea(text, x, own));
    if (same) fail(`is your first answer to ${same.from} in other words ("${String(same.idea).slice(0, 80)}"). It is spent: escalate another survivor`);
    else if (onFact) fail(`stands on ${t.fact}, the fact behind your first answer to ${onFact.from} ("${String(onFact.idea).slice(0, 80)}"). That fact is spent: build on one nobody reaches for first, and write more facts if you have none`);
    if (made) fail(`is the idea of one of your recent projects ("${String(made).slice(0, 80)}"): a second client does not get the first one's idea`);
    if (!said(t.rule, 6)) fail('no rule: what would someone see in any screenshot of this site, because of the fact?');
    if (!filled(t.position)) fail('no position: one sentence a competitor would not say');
    if (!t.hero || !HEROES.includes(t.hero.kind)) fail(`hero.kind is one of ${HEROES.join(', ')}`);
    else if (!said(t.hero.why, 5)) fail('hero.why: why is this the right hero for the idea, rather than the usual one?');
    // The opening, beat by beat.
    const opening = Array.isArray(t.opening) ? t.opening : [];
    const quiet = ctx.register === 'quiet';
    if (opening.length < (quiet ? 2 : 3)) fail(`the opening has ${opening.length} beat(s); write it beat by beat from first paint to the first scroll (${quiet ? 'two' : 'three'} or more)`);
    for (const [i, b] of opening.entries()) if (!b || !said(b.beat, 4) || !/\d/.test(String(b.at ?? ''))) fail(`opening beat ${i + 1} needs "at" with a rough time in seconds and "beat" with what is seen`);
    // The signature moment, in every way a visitor can meet it.
    const s = t.signature || {};
    if (!said(s.moment, 8)) fail('no signature moment: what would a visitor describe to a friend?');
    if (!TRIGGERS.includes(s.trigger)) fail(`signature.trigger is one of ${TRIGGERS.join(', ')}`);
    for (const [k, what] of [['mobile', 'on a phone'], ['reduced', 'with reduced motion'], ['keyboard', 'from the keyboard']]) {
      if (!said(s[k], 4)) fail(`signature.${k}: what is the moment ${what}? It is designed, not switched off.`);
      else if (/^(?:none|same|n\/?a|no\s+(?:animation|motion)|disabled|static|fallback)\b[^.]{0,20}$/i.test(s[k].trim())) fail(`signature.${k} says "${s[k].trim()}", which is not a designed version of the moment`);
    }
    // The journey: carried past the first screen, and quiet somewhere.
    const j = Array.isArray(t.journey) ? t.journey : [];
    if (j.length < 3) fail(`the idea stops after ${j.length} later section(s); carry it through three or more`);
    for (const [i, x] of j.entries()) {
      if (!SECTION_KINDS[x && x.section] || x.section === 'hero') fail(`journey ${i + 1}: section is one of ${Object.keys(SECTION_KINDS).filter((k) => k !== 'hero').join(', ')}`);
      if (!said(x && x.carries, 5)) fail(`journey ${i + 1}: say what the idea does to this section`);
      if (!STRENGTHS.includes(x && x.strength)) fail(`journey ${i + 1}: strength is ${STRENGTHS.join(', ')}`);
    }
    if (j.length >= 3 && !j.some((x) => x && x.strength === 'quiet')) fail('never goes quiet: name at least one section where the idea steps back and the content is plain');
    if (j.length >= 3 && !j.some((x) => x && x.strength === 'full')) fail('is spent in the opening: at least one later section holds it at full strength');
    if (!Array.isArray(t.copy) || !t.copy.some((c) => filled(c && c.line))) fail('no copy: write the line the idea needs, in the brand\'s voice');
    else for (const c of t.copy) if (filled(c.line) && typeof c.sample !== 'boolean') fail(`the line "${c.line.slice(0, 40)}" is not marked sample: true or false`);
    // Declared structure, so treatments can be compared before they are drawn (direction_check.mjs).
    const o = t.opens || {};
    if (!HERO_KINDS[o.hero] || o.hero === 'unknown') fail(`opens.hero is one of ${Object.keys(HERO_KINDS).filter((k) => k !== 'unknown').join(', ')}`);
    if (!LEAD_MEDIA.includes(o.lead)) fail(`opens.lead is one of ${LEAD_MEDIA.join(', ')}`);
    for (const [k, what] of [['thumbnail', 'what makes it recognisable at 200 px among ten competitors'], ['firstOrder', 'the obvious version you climbed past']]) if (!said(t[k], 4)) fail(`${k}: ${what}`);
    if (!(Array.isArray(t.forbids) && t.forbids.some(filled))) fail('forbids nothing: an idea that rules nothing out decides nothing');
    if (!(Array.isArray(t.keeps) && t.keeps.some(filled))) fail('keeps: name what stays conventional so the visitor can do what they came for');
    if (!(Array.isArray(t.reads) && t.reads.filter(filled).length >= 3)) fail('reads: name the first, second and third thing read on the first screen');
    // What it costs.
    const c = t.cost || {};
    if (!Number.isFinite(c.kb) || !Number.isInteger(c.tier) || c.tier < 0 || c.tier > 3) fail('cost needs kb (what it adds to the first load, as a number) and tier (0 to 3: the weakest device tier that gets the full version)');
    if (!said(c.fallback, 4)) fail('cost.fallback: what a weaker device, or no WebGL, shows instead');
    out.push(...checkExecution(t, { ...ctx, index, rules, at }));
  }
  const kinds = new Set(list.map((t) => t.hero && t.hero.kind).filter(Boolean));
  if (list.length >= 2 && kinds.size < 2) add('treatments', 'fail', `all have the same hero (${[...kinds].join('')}): at least two different kinds of hero, or the choice is between finishes`);
  if (list.length === CONCEPT.treatments && list.every((t) => usesGpu(t, index))) add('treatments', 'fail', 'all three need WebGL: one of them has to stand without it, and be as strong');
  const look = ctx.look || [], looked = list.filter((t) => facts.get(t.fact) && look.includes(facts.get(t.fact).kind)).length;
  if (look.length && list.length === CONCEPT.treatments && looked < CONCEPT.spread.fromLook) add('treatments', 'fail', `${looked} of the three stand on a fact of the kinds this run looks at (${look.join(', ')}); at least ${CONCEPT.spread.fromLook}. These change from run to run, so that the same facts do not lead to the same site`);
  const must = new Set((ctx.prompts || []).filter((p) => p.must).map((p) => p.id));
  const fromDealt = list.filter((t) => seeds.get(t.seed) && must.has(seeds.get(t.seed).from)).length;
  if (must.size && list.length === CONCEPT.treatments && fromDealt < CONCEPT.spread.fromDealt) add('treatments', 'fail', `${fromDealt} of the three grow from a dealt prompt; at least ${CONCEPT.spread.fromDealt}. Your own favourite may be the third.`);
  return out;
}

const partOf = (index, id) => index.byId[id] || null;
export const partsOf = (t) => [...new Set((Array.isArray(t.execution) ? t.execution : []).flatMap((x) => (Array.isArray(x && x.parts) ? x.parts : [])))];
export function usesGpu(t, index = loadIndex()) {
  return (Array.isArray(t.execution) ? t.execution : []).some((x) => (x.tech || []).some((k) => ['webgl', 'webgpu', 'three'].includes(k)) || (x.parts || []).some((id) => (partOf(index, id)?.tech || []).includes('webgl')));
}

// Every beat is built by something, and nothing is there without a beat.
function checkExecution(t, { index, rules, at, register, constraints, look, limits }) {
  const out = [];
  const fail = (text) => out.push({ where: at, level: 'fail', text }), warn = (text) => out.push({ where: at, level: 'warn', text });
  const map = Array.isArray(t.execution) ? t.execution : [];
  const beats = beatsOf(t).map((b) => b.id);
  const covered = new Set();
  for (const [i, x] of map.entries()) {
    const n = `execution ${i + 1}`;
    if (!x || typeof x !== 'object') { fail(`${n}: not an object`); continue; }
    const which = [].concat(x.beats || []);
    const stray = which.filter((b) => !beats.includes(b));
    if (!which.length || stray.length) fail(`${n}: "beats" names ${stray.join(', ') || 'nothing'}; this treatment's beats are ${beats.join(', ')}`);
    which.forEach((b) => covered.add(b));
    if (!['kit', 'composed', 'bespoke'].includes(x.with)) { fail(`${n}: "with" is kit (a part used directly), composed (kit engines with other layers) or bespoke (code written for this)`); continue; }
    const parts = Array.isArray(x.parts) ? x.parts : [];
    if (x.with === 'kit' && parts.length !== 1) fail(`${n}: "kit" is one part used directly; more than one is "composed"`);
    if (x.with === 'composed' && !parts.length) fail(`${n}: "composed" names the kit parts it composes`);
    if (x.with === 'bespoke' && x.moves && (look || []).length) {      // writing it yourself is a decision, not a way round reading the kit
      const near = x.nearest || {};
      if (!partOf(index, near.part) || !said(near.lacks, 5)) fail(`${n}: bespoke motion names the kit part that comes nearest and what it lacks for this beat: nearest: { part: "<id>", lacks: "…" } (node kit.mjs list)`);
    }
    if (x.with === 'bespoke' && parts.length) fail(`${n}: bespoke code names no kit part; if it wraps one, it is "composed"`);
    if (!said(x.job, 5)) fail(`${n}: ${parts.length ? `${parts.join(', ')} has no job` : 'no job'}: say what it does for this beat. A part with no job is decoration.`);
    for (const id of parts) {
      const e = partOf(index, id);
      if (!e) { fail(`${n}: there is no kit part "${id}" (node kit.mjs list)`); continue; }
      if (e.kind === 'composition' || e.kind === 'experience') { fail(`${n}: "${id}" is a ${e.kind}: a reference to study, never markup to paste. Say what you build instead.`); continue; }
      const cut = filterPool([e], { constraints: constraints || [] }).excluded[0];
      if (cut) fail(`${n}: "${id}" breaks the brief (${cut.why})`);
      if (!e.registers.includes(register)) warn(`${n}: "${id}" was made for ${e.registers.join(', ')} work, and this is ${register}`);
    }
    if (x.with !== 'kit') {
      const tech = Array.isArray(x.tech) ? x.tech : [];
      if (!tech.length || tech.some((k) => !TECHS.includes(k))) fail(`${n}: list the tech it is written in (${TECHS.join(', ')})`);
      if (typeof x.moves !== 'boolean') fail(`${n}: say whether it moves (moves: true or false)`);
      if (x.moves || tech.some((k) => ['canvas2d', 'webgl', 'webgpu', 'three', 'video', 'audio'].includes(k))) {
        const open = CONTRACT.filter((k) => !filled(x.contract && x.contract[k]));
        if (open.length) fail(`${n}: bespoke motion keeps the kit's contract; not answered: ${open.join(', ')} (references/concept.md §7)`);
      }
      for (const r of rules) {
        const f = r.forbid || {};
        const techs = f.tech || [];
        const hit = tech.filter((k) => techs.includes(k) || (k === 'webgpu' || k === 'three' ? techs.includes('webgl') : false));
        if (hit.length) fail(`${n}: ${hit.join(', ')} breaks the brief (${r.say})`);
        else if (r.id === 'no-motion' && x.moves) fail(`${n}: it moves, which breaks the brief (${r.say})`);
        else if (r.id === 'no-js' && tech.some((k) => !['css', 'svg', 'video'].includes(k))) fail(`${n}: ${tech.join(', ')} breaks the brief (${r.say})`);
      }
    }
  }
  const open = beats.filter((b) => !covered.has(b));
  if (open.length) fail(`no execution for ${open.join(', ')}: every beat is assigned to a kit part, a composed engine or bespoke code`);
  // The register's budget, pairs that fight, and one thing following the pointer.
  const ids = partsOf(t), entries = ids.map((id) => partOf(index, id)).filter((e) => e && ['moment', 'surface'].includes(e.kind) && !UNCOUNTED.has(e.id));
  const [nM, nS] = budgetOf(register, limits), whose = (k) => (limits && limits[k] !== undefined ? 'this job' : `${register} work`);
  const m = entries.filter((e) => e.kind === 'moment'), s = entries.filter((e) => e.kind === 'surface');
  if (m.length > nM) fail(`mounts ${m.length} moments (${m.map((e) => e.id).join(', ')}); ${whose('moments')} carries ${nM}. Keep the ones the idea cannot lose.`);
  if (s.length > nS) fail(`mounts ${s.length} surface(s) (${s.map((e) => e.id).join(', ')}); ${whose('surfaces')} carries ${nS}`);
  for (const a of entries) for (const b of entries) if (a.id < b.id && ((a.avoidWith || []).includes(b.id) || (b.avoidWith || []).includes(a.id))) fail(`${a.id} and ${b.id} do not work on one page`);
  const follow = entries.filter((e) => POINTER_FOLLOWERS.has(e.id));
  if (follow.length > 1) fail(`${follow.map((e) => e.id).join(' and ')} both follow the pointer; one thing does, at most`);
  return out;
}

// ---- the critic --------------------------------------------------------------------
// One cold reading of the three treatments: marks of 1 to 5 on six questions, weighted to 100.
export const JUDGES = ['fresh-context', 'user', 'self-cold'];
export function checkCritic(critic, treatments, { scope = 'L', register = 'expressive', look = [], facts = [] } = {}) {
  const out = [];
  const fail = (text) => out.push({ where: 'critic', level: 'fail', text }), warn = (text) => out.push({ where: 'critic', level: 'warn', text });
  if (!critic || typeof critic !== 'object') { fail('no critic\'s record (.ff/critic.json): node concept_check.mjs critic-brief prints what one fresh context reads and how it answers'); return { issues: out, ranking: [] }; }
  const judge = critic.judge || {};
  if (!JUDGES.includes(judge.who)) fail(`judge.who is ${JUDGES.join(', ')}`);
  else if (judge.who === 'self-cold') (scope === 'XL' ? fail : warn)(scope === 'XL' ? 'XL work needs a critic who did not write the treatments: a fresh context or the user' : 'the author marked its own treatments: the ranking is weak evidence, so let the board decide');
  if ((judge.saw || []).some((x) => /seed|kill|rationale/i.test(x))) fail('the critic read the seeds or the rationale; it reads the brief, the subject model and the treatments only');
  const dims = CONCEPT.critic.dimensions;
  const ranking = [], own = vocabulary(facts), expected = (Array.isArray(critic.expected) ? critic.expected : []).filter((x) => said(x, 6));
  if (look.length && expected.length < 5) fail(`expected holds ${expected.length} idea(s): before reading the treatments the critic writes down the six it would pitch itself`);
  for (const t of treatments) {
    const marks = (critic.scores || {})[t.id];
    if (!marks) { fail(`no marks for ${t.id}`); continue; }
    let total = 0, ok = true; const low = [];
    for (const d of dims) {
      const m = marks[d.id] || {};
      if (!Number.isInteger(m.mark) || m.mark < 1 || m.mark > 5) { fail(`${t.id} ${d.id}: a whole mark from 1 to 5`); ok = false; continue; }
      if (!said(m.why, 5)) { fail(`${t.id} ${d.id}: the mark has no reason`); ok = false; }
      total += (d.weight * m.mark) / 5;
      const min = register === 'quiet' && d.id === 'surprise' ? 2 : d.min;
      if (m.mark < min) low.push(`${d.id} ${m.mark}/5 (needs ${min})`);
    }
    const foreseen = expected.find((x) => sameIdea(`${t.title}. ${t.idea}`, x, own));
    if (look.length && foreseen && marks.surprise && marks.surprise.mark > 2) fail(`${t.id} surprise: ${marks.surprise.mark}/5, but the critic expected it ("${foreseen.slice(0, 70)}"): 2 at most`);
    total = Math.round(total);
    if (ok) ranking.push({ id: t.id, total, passes: total >= CONCEPT.critic.bar && !low.length, low, specificity: marks.specificity.mark, surprise: marks.surprise.mark });
  }
  if (ranking.length > 1 && new Set(treatments.map((t) => dims.map((d) => (critic.scores[t.id] || {})[d.id]?.mark).join())).size === 1) fail('every treatment has the same marks: the critic did not compare them');
  ranking.sort((a, b) => Number(b.passes) - Number(a.passes) || b.total - a.total || b.specificity - a.specificity || b.surprise - a.surprise || a.id.localeCompare(b.id));
  return { issues: out, ranking };
}

// What the critic reads: the brief, the subject and the three treatments. Never the seeds, the kills or who preferred what.
// Two pages. A critic who can already see the treatments cannot say what it would have expected (seen in a run on 2026-12-21: both were in one file, and the critic said so).
export function criticBrief({ brief, subject, treatments, register }) {
  let L = ['# Critic\'s brief, first page', '', 'You are going to judge three ideas for one website. You did not write them. Read this page, do what it asks, and only then open the second one. Do not open the project\'s other files.', '',
    `**The brief:** ${brief}`, `**Register:** ${register}`, '', '## The subject', ''];
  const b = (subject && subject.brand) || {};
  if (b.name) L.push(`- name: ${b.name.text || ''} (literally: ${b.name.literal || '?'}; suggests: ${b.name.figurative || '?'})`);
  for (const k of ['mark', 'product', 'people', 'place', 'process', 'promise', 'audienceWorld']) if (filled(b[k])) L.push(`- ${k}: ${b[k]}`);
  for (const f of (subject && subject.facts) || []) L.push(`- ${f.id} (${f.status}): ${f.text}`);
  L.push('', '## Do this now', '', 'Write down the six ideas you would pitch for this brief and this subject, one sentence each: what the visitor sees happen, and to what. Save them as `expected` in `.ff/critic.json`:', '', '```json', JSON.stringify({ expected: ['', '', '', '', '', ''] }), '```', '', 'Then open `.ff/critic-treatments.md`. You do not change the six afterwards.', '');
  const first = L.join('\n');
  L = ['# Critic\'s brief, second page', '', 'Your six ideas are saved in `.ff/critic.json`. If they are not, stop and go back to the first page. A treatment you expected is not a surprise: it gets 1 or 2 for it.'];
  for (const t of treatments) {
    L.push('', `## ${t.id}: ${t.title || ''}`, '', t.idea || '', '', `From ${t.fact}. In any screenshot: ${t.rule}`, `Hero: ${t.hero && t.hero.kind}. ${(t.hero && t.hero.why) || ''}`, '', 'Opening:');
    for (const x of t.opening || []) L.push(`- ${x.at}: ${x.beat}`);
    const s = t.signature || {};
    L.push('', `Signature moment (${s.trigger}): ${s.moment}`, `- phone: ${s.mobile}`, `- reduced motion: ${s.reduced}`, `- keyboard: ${s.keyboard}`, '', 'Journey:');
    for (const x of t.journey || []) L.push(`- ${x.section} (${x.strength}): ${x.carries}`);
    L.push('', `Copy: ${(t.copy || []).map((c) => `"${c.line}"${c.sample ? ' (sample)' : ''}`).join(' · ')}`, `Built with: ${(t.execution || []).map((x) => `${[].concat(x.beats || []).join('+')} ${x.with}${x.parts && x.parts.length ? ` (${x.parts.join(', ')})` : ''}`).join('; ')}`, `Cost: ${t.cost ? `${t.cost.kb} KB, full version from tier ${t.cost.tier}; otherwise ${t.cost.fallback}` : '?'}`);
  }
  L.push('', '## Mark each treatment, 1 to 5', '', '1 is a page any agent makes, 3 is a good studio\'s competent day, 5 is the site people send each other. Give marks that separate the three. If you would not stop for any of them, say so in the marks.', '');
  for (const d of CONCEPT.critic.dimensions) L.push(`- **${d.id}**: ${d.ask}`);
  L.push('', 'Complete `.ff/critic.json` exactly in this form, with your six ideas as they are, with a reason of one sentence for each mark:', '', '```json', JSON.stringify({ judge: { who: 'fresh-context', saw: ['brief', 'subject', 'treatments'] }, expected: ['', '', '', '', '', ''], scores: Object.fromEntries(treatments.slice(0, 1).map((t) => [t.id, Object.fromEntries(CONCEPT.critic.dimensions.map((d) => [d.id, { mark: 0, why: '' }]))])), note: 'the one thing that would make the best of them better' }, null, 1), '```', '');
  return { first, second: L.join('\n') };
}

// ---- the file to fill in ------------------------------------------------------------
export const TEMPLATE = {
  version: 1,
  round: 1,
  first: CONCEPT.spread.first.map((from) => ({ from, idea: '<the first idea that comes to mind: what the visitor sees happen, and to what>', fact: 'F1' })),
  seeds: [{ id: 'S1', from: '<move or lens id>', hero: HEROES.join('|'), entrance: false, uses3d: false, idea: '<one sentence: what the visitor sees happen, and to what>',
    tests: { swap: { rival: '<a named competitor>', survives: true, why: '<what breaks when their name is on it>' }, twin: { survives: true, why: '<how it differs from the twin>' }, agents: { survives: true, why: '<why three other agents would not reach it from the brief>' } },
    cliche: null, verdict: 'keep|kill|push', pushed: null }],
  treatments: [{ id: 'T1', seed: 'S1', title: '<two to five words>', idea: '<the big idea in one sentence>', fact: 'F1', rule: '<what anyone would see in any screenshot, because of that fact>', position: '<what a competitor would not say>',
    hero: { kind: HEROES.join('|'), why: '<why this is the hero>' },
    opening: [{ at: '0.0-0.6 s', beat: '<what is seen>' }, { at: '0.6-1.8 s', beat: '' }, { at: '1.8-2.6 s', beat: '' }],
    signature: { moment: '<what a visitor describes to a friend>', trigger: TRIGGERS.join('|'), mobile: '', reduced: '', keyboard: '' },
    journey: [{ section: Object.keys(SECTION_KINDS).filter((k) => k !== 'hero').join('|'), carries: '<what the idea does to it>', strength: STRENGTHS.join('|') }],
    copy: [{ line: '', sample: true }],
    opens: { hero: Object.keys(HERO_KINDS).filter((k) => k !== 'unknown').join('|'), lead: LEAD_MEDIA.join('|'), alignment: 'centred|single-axis|multi-axis' },
    reads: ['<first>', '<second>', '<third>'], thumbnail: '', firstOrder: '<the obvious version you climbed past>', forbids: [''], keeps: [''],
    execution: [{ beats: ['O1'], with: 'kit|composed|bespoke', parts: [], opts: {}, job: '<what it does for this beat>', tech: ['css'], moves: true, nearest: { part: '<bespoke motion: the kit part that comes nearest>', lacks: '<what it cannot do for this beat>' }, contract: Object.fromEntries(CONTRACT.map((k) => [k, ''])) }],
    cost: { kb: 0, tier: 1, fallback: '' } }],
};
