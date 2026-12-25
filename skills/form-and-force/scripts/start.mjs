#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Start a design job. A page, a site or a section is built from the kit: this reads the brief, asks for what is true
// and for one creative brief, checks both, and turns them into a plan and tokens. The rest follows from there: a
// benchmark (benchmark.mjs), the words and screens (copy.mjs), the kit section by section (foundation.mjs).
//
//   start           reads the brief by keyword (a second opinion), prints the twin (the page any agent makes for this), and
//                   writes .ff/request.json with the two files to fill in: .ff/direction.json (what is true) and .ff/brief.json
//                   (the one idea, the one moment, the voice, type, colour, motion, pictures)
//   brief           checks both (brief.mjs) and says what to answer again; then writes .ff/plan.json, a tokens file and the
//                   benchmark. Type, colour or motion that fails three times is dealt from tables, and the plan says so
//
// --explore finds the idea the long way first: twelve seeds, three treatments, a cold critic, sketches drawn from nothing, a score
// and a storyboard. For a job where the idea is the product, or when the user asks to see directions. It adds .ff/concepts.json
// and .ff/proposal.json:
//
//   check-proposal  checks every step (concept.mjs, propose.mjs, direction_check.mjs), says what to answer
//                   again. Once the ideas hold it asks for the taste brief of the critic's first (.ff/taste.json,
//                   taste.mjs), and only then writes .ff/plan.json and one empty sketch shell per treatment. A
//                   step that fails three times falls back to a dealt answer, and the plan says so; the subject
//                   and the taste brief are never dealt
//   choose          commits the frame that won on the board: tokens, fonts, and the history that keeps the
//                   next project away from this one. Nothing is remembered before that
//
// With --deal (and for a fix, scope S) frames are dealt at once from fixed tables: a structure, a type pair, a palette,
// a motion character, and kit parts that fit the brief's constraints.
//
// Usage:
//   node start.mjs "<the brief, in the user's words>" [--site <type>] [--register quiet|composed|expressive|radical]
//        [--scope S|M|L|XL] [--has photo,ui,data,object,video|none] [--brand <tokens.json>] [--seed <text>]
//        [--benchmark <winner|address|none>] [--explore | --deal [--frames 1-4]] [--limits <name=n,…>] [--json] [--force]
//        [--no-gate] [--history <file> | --no-history]
//   node start.mjs brief [--css <path>] [--fonts <folder>] [--json]     check the creative brief; write the plan and the tokens
//   node start.mjs check-proposal [--json]           --explore: check the answers; write the plan and the sketch shells
//   node start.mjs choose <A|B|C|n> [--css <path>] [--fonts <folder>]   --explore, --deal: commit a frame: plan.chosen, a
//        tokens file, history; --fonts downloads the typefaces into the project instead of linking them from a font service
//   node start.mjs show [--json]                     print the plan, or the request, again
//   node start.mjs sites                             the site types and what each expects
//
// --brand: { "name", "logo", "colors": { "ground", "ink", "accent" }, "type": { "display": { "family",
// "files": [{ "src", "weight", "style" }] }, "text": …, "mono": … } }. What the brand owns is binding.
//
// --limits: what the user asked to have changed for this job: moments, surfaces, image-kb, images-kb, script-kb, rounds.
// "surfaces=1,images-kb=6000". Every check reads them from .ff/request.json or plan.json (limits.mjs).
//
// Nothing here is a reason to ask the user a question: every default is
// stated in the plan so it can be reported as an assumption. Zero dependencies; Node 18+.

import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classify } from './activate.mjs';
import { cardOf, choose as chooseBenchmark, given as givenBenchmark, limitsOf, sayCard } from './benchmark.mjs';
import { FACTS, briefSha, checkBrief, checkFacts, template as briefTemplate } from './brief.mjs';
import { HERO_KINDS, SECTION_KINDS } from './design_facts.mjs';
import { FACT_KINDS, MOVES, PINNED, POINTER_FOLLOWERS, TEMPLATE as CONCEPTS_TEMPLATE, beatsOf, budgetOf, checkCritic, checkSeeds, checkSubject, checkTreatments, filled, keepFirst, partsOf, promptOf } from './concept.mjs';
import { askedSection, usualOf } from './sections.mjs';
import { filterPool, fingerprint, loadIndex, query, recordRetrieval, refsOf, registerFor, rememberChoice, scoreEntry, siteFor, stagePacket, withFrame, withTreatment } from './force.mjs';
import { projectLook } from './evidence.mjs';
import { commitChoice, historyFile as resolveHistory, loadHistory, projectId, rememberTaste, saveHistory, today } from './history.mjs';
import { SHAPES, optionError, shapeError } from './input.mjs';
import { limitsError, parseLimits, sayLimits } from './limits.mjs';
import { ACTIONS, derive, toCss } from './motion_tokens.mjs';
import { css as paletteCss, hexToOklch, makePalette, STRATEGIES } from './palette.mjs';
import { PROPOSAL_TEMPLATE, REGISTERS, STEPS, TRIES, TYPE, buildRequest, checkFingerprint, checkImagery, checkMotion, checkDealtStrategy, checkPalette, checkType, readBrand, readingSchema, recentChoices, rng } from './propose.mjs';
import { checkTaste, decisionsOf, readTaste, recentTaste, skeleton } from './taste.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => JSON.parse(fs.readFileSync(path.join(HERE, f), 'utf8'));
const SITES = read('sites.json').sites;
const INDEX = loadIndex();
const KIT = { parts: INDEX.entries.filter((e) => e.kind === 'moment' || e.kind === 'surface') };
const ROOT = process.cwd();
const FF = path.join(ROOT, '.ff');
const PLAN = path.join(FF, 'plan.json');
const LABELS = ['A', 'B', 'C', 'D', 'E'];
const REQUEST = path.join(FF, 'request.json');

const argv = process.argv.slice(2);
const flag = (n) => argv.includes('--' + n);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const die = (m, code = 2) => { console.error('start: ' + m); process.exit(code); };
const rel = (p) => path.relative(ROOT, p) || '.';

// ---- reading the brief ------------------------------------------------------
// The site type and register come from the fingerprint (force.mjs), which owns reading the brief.
export { registerFor, siteFor };
const MODE = { portfolio: 'studio', studio: 'studio', saas: 'saas-marketing', editorial: 'editorial', commerce: 'ecommerce', brand: 'brand', product: 'ecommerce', campaign: 'campaign', experimental: 'experimental', service: 'restrained', place: 'restrained', docs: 'documentation', dashboard: 'dashboard' };

// What the project can show. The brief and the repository say what exists; the
// site type says what can be made or honestly acquired (interface built in HTML,
// labelled sample data, licensed photographs of the subject's material).
const IMG = /\.(?:jpe?g|png|webp|avif)$/i;
function projectImages(dir = ROOT, depth = 0, out = []) {
  if (depth > 4 || out.length > 40) return out;
  let list = [];
  try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of list) {
    if (e.name.startsWith('.') || ['node_modules', 'dist', 'build', '.next', 'out', 'vendor', 'ff-kit'].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) projectImages(p, depth + 1, out);
    else if (IMG.test(e.name)) { try { if (fs.statSync(p).size > 30000) out.push(rel(p)); } catch { /* unreadable */ } }
  }
  return out;
}
export function hasFor(site, brief, given) {
  if (given) return { has: given === 'none' ? [] : given.split(',').map((s) => s.trim()).filter(Boolean), why: 'given with --has', own: [] };
  const own = projectImages();
  const has = new Set();
  const why = [];
  if (own.length >= 3) { has.add('photo'); why.push(`${own.length} images in the project`); }
  if (/\b(?:photos?|photograph(?:s|y)?|images?|pictures?)\b/i.test(brief) && !/\bno\s+(?:photos?|images?)\b/i.test(brief)) { has.add('photo'); why.push('the brief names photographs'); }
  if (/\b(?:screenshots?|the\s+app|ui|interface)\b/i.test(brief)) has.add('ui');
  if (/\b(?:data|metrics|stats|numbers|charts?)\b/i.test(brief)) has.add('data');
  if (/\b(?:video|film|footage|reel|showreel)\b/i.test(brief)) has.add('video');
  const media = SITES[site].media;
  if (media.includes('interface')) { has.add('ui'); why.push('the interface can be built in HTML'); }
  if (media.includes('data')) { has.add('data'); why.push('sample data can be shown, labelled'); }
  if (media.includes('photo') && !/\bno\s+(?:photos?|images?)\b/i.test(brief)) { has.add('photo'); if (!own.length) why.push('licensed photographs of the subject can be acquired (assets.mjs search) and labelled'); }
  return { has: [...has], why: why.join('; ') || 'type, drawing and generated surfaces only', own };
}

// ---- execution per frame ------------------------------------------------------
const LENS_VOICE = { truth: ['civic', 'editorial', 'technical'], inversion: ['brutal', 'severe', 'playful'], transposition: ['technical', 'industrial', 'literary'], 'scale-time': ['brutal', 'luxurious', 'severe'], viewpoint: ['literary', 'warm', 'editorial'], material: ['industrial', 'warm', 'soft'], constraint: ['severe', 'neutral', 'civic'], system: ['technical', 'industrial', 'severe'] };
const STRUCTURE_VOICE = { axis: ['editorial', 'severe'], mass: ['brutal', 'luxurious'], field: ['technical', 'civic', 'neutral'], sequence: ['editorial', 'literary'], layer: ['luxurious', 'soft', 'playful'], edge: ['brutal', 'playful', 'industrial'] };

function dealType(frame, ctx, rand, used) {
  const want = new Set([...(LENS_VOICE[frame.lens.family] || []), ...(STRUCTURE_VOICE[frame.archetype.family] || [])]);
  const scored = TYPE.pairs.map((p) => {
    const faces = [p.display, p.text, p.mono].filter(Boolean);
    if (faces.some((f) => used.has(f))) return null;
    let s = rand() * 1.5;
    if (p.sites.includes(ctx.site)) s += 3;
    if (p.registers.includes(ctx.register)) s += 3; else s -= 2;
    s += p.voice.filter((v) => want.has(v)).length * 1.2;
    if (p.common || faces.some((f) => TYPE.faces[f].common)) s -= 8;
    if (faces.some((f) => ctx.recent.faces.includes(f))) s -= 5;
    if (frame.medium.id === 'type' && /wdth|opsz/.test(TYPE.faces[p.display].axes)) s += 1.5;   // a type-led frame wants axes to play
    return { p, s };
  }).filter(Boolean).sort((a, b) => b.s - a.s);
  const p = scored[0].p;
  for (const f of [p.display, p.text, p.mono]) if (f) used.add(f);
  return typeSpec(p);
}
// A pairing with its links and stacks. A brand's own face comes with its files (--brand) and is declared from them.
export function typeSpec(p, brand = null) {
  const owned = Object.fromEntries(Object.values((brand && brand.type) || {}).map((f) => [f.family, f]));
  const faces = [...new Set([p.display, p.text, p.mono, ...(p.extra || [])].filter(Boolean))];
  const lib = faces.filter((f) => TYPE.faces[f] && !(owned[f] && (owned[f].files || owned[f].css)));
  const google = lib.filter((f) => TYPE.faces[f].src === 'google');
  const share = lib.filter((f) => TYPE.faces[f].src === 'fontshare');
  const links = [];
  if (google.length) links.push(`https://fonts.googleapis.com/css2?${google.map((f) => `family=${f.replace(/ /g, '+')}${TYPE.faces[f].axes ? ':' + TYPE.faces[f].axes : ''}`).join('&')}&display=swap`);
  if (share.length) links.push(`https://api.fontshare.com/v2/css?${share.map((f) => `f[]=${TYPE.faces[f].slug}@${TYPE.faces[f].axes}`).join('&')}&display=swap`);
  for (const f of faces) if (owned[f] && owned[f].css) links.push(owned[f].css);
  const files = faces.flatMap((f) => ((owned[f] && owned[f].files) || []).map((x) => ({ family: f, src: x.src, weight: x.weight || 'normal', style: x.style || 'normal' })));
  const cls = (f) => (TYPE.faces[f] || {}).class || (p.mono === f ? 'mono' : 'sans');
  const stack = (f) => `'${f}', ${cls(f) === 'serif' ? 'Georgia, serif' : cls(f) === 'mono' ? 'ui-monospace, monospace' : 'system-ui, sans-serif'}`;
  return { pair: p.id, display: p.display, text: p.text, mono: p.mono || null, voice: p.voice || [], use: p.use, why: p.why || null, links, files, stacks: { display: stack(p.display), text: stack(p.text), mono: p.mono ? stack(p.mono) : 'ui-monospace, monospace' } };
}
const faceRules = (files, base = '') => files.map((x) => `@font-face { font-family: '${x.family}'; src: url("${/^(?:https?:|\/|data:)/.test(x.src) ? x.src : base + x.src}")${/\.woff2$/.test(x.src) ? " format('woff2')" : ''}; font-weight: ${x.weight}; font-style: ${x.style}; font-display: swap;${x.range ? ` unicode-range: ${x.range};` : ''} }`).join('\n');

const MEDIUM_STRATEGY = { photo: ['paper-and-signal', 'ink-on-stone', 'deep-ground'], generative: ['deep-ground', 'colour-field', 'duotone'], type: ['colour-field', 'tinted-paper', 'paper-and-signal'], drawing: ['tinted-paper', 'paper-and-signal', 'ink-on-stone'], interface: ['paper-and-signal', 'deep-ground', 'ink-on-stone'], data: ['paper-and-signal', 'ink-on-stone', 'deep-ground'], object: ['ink-on-stone', 'colour-field', 'deep-ground'], footage: ['deep-ground', 'ink-on-stone', 'duotone'] };
function dealPalette(frame, ctx, rand, usedStrategies, usedHues, seed) {
  const allowed = Object.entries(STRATEGIES).filter(([, s]) => s.registers.includes(ctx.register)).map(([id]) => id);
  const pref = (MEDIUM_STRATEGY[frame.medium.id] || []).filter((id) => allowed.includes(id) && !usedStrategies.has(id));
  const rest = allowed.filter((id) => !usedStrategies.has(id) && !pref.includes(id));
  const pool = pref.length ? pref : rest.length ? rest : allowed;
  const strategy = pool[Math.floor(rand() * Math.min(pool.length, 2))];
  usedStrategies.add(strategy);
  const p = makePalette({ strategy, seed, avoid: [...ctx.recent.hues, ...usedHues] });
  usedHues.push(p.hue);
  return p;
}

// The motion character: how things move (motion_tokens.mjs), from the register and the narrative.
const NARRATIVE_ACTION = { order: ['glide', 'bound'], argument: ['punch', 'bound'], immersion: ['float', 'free'], index: ['dab', 'bound'], object: ['press', 'bound'], contrast: ['slash', 'bound'] };
function dealMotion(frame, ctx) {
  let [action, flow] = NARRATIVE_ACTION[frame.narrative.family] || ['glide', 'bound'];
  if (ctx.register === 'quiet') [action, flow] = ['glide', 'bound'];
  if (ctx.register === 'composed' && ['slash', 'punch'].includes(action)) action = 'dab';
  return motionSpec(action, flow);
}
function motionSpec(action, flow) {
  const factors = { ...ACTIONS[action], flow: flow === 'free' ? 0.8 : 0.15 };
  const label = `${action} (${ACTIONS[action].feel}), ${flow} flow`;
  return { action, flow, character: `${action}-${flow}`, feel: ACTIONS[action].feel, command: `node motion_tokens.mjs --action ${action} --flow ${flow}`, css: toCss(derive(factors), label) };
}

// References and kit parts for a dealt frame, from F.O.R.C.E.: the frame's cards join the brief's fingerprint and
// the engine returns up to three complementary references. They are studied, not pasted: a layout among them says
// what to look at. The parts the page mounts are the packet's parts plus the best-fitting others within the
// register's budget, all of them inside the brief's constraints.
function forceFrame(frame, ctx, fp, used) {
  const ffp = withFrame(fp, { label: frame.label, structure: frame.structure.id, narrative: frame.narrative.id, medium: frame.medium.id, lensFamily: frame.lens.family });
  const r = query(ffp, { avoid: [...used.refs], history: ctx.history, cacheDir: path.join(FF, 'force-cache') });
  for (const x of r.selected) used.refs.add(x.id);
  return { ffp, result: r };
}
// The same for an idea that was found: until 0.5.2 only dealt frames were given references, so the default path had none.
function forceTreatment(frame, fp, used, history) {
  const r = query(withTreatment(fp, { label: frame.label, treatment: frame.treatment }), { avoid: [...used], history, cacheDir: path.join(FF, 'force-cache') });
  for (const x of r.selected) used.add(x.id);
  return r;
}
function dealKit(frame, ctx, ffp, picked, used) {
  const fits = (p) => p.fits.includes(ctx.site) && p.registers.includes(ctx.register);
  // An image surface needs images to work on: only where the project has them or the frame leads with them.
  const imageLed = ['photo', 'object', 'footage'].includes(frame.medium.id);
  // A surface needs a reason: the brief asked for WebGL, code leads the frame, or it works on a picture that does. Without one, none is dealt.
  const wantsSurface = ctx.webgl || frame.medium.id === 'generative';
  const onPicture = (p) => p.family === 'image' && imageLed && ctx.has.includes('photo');
  const pool = filterPool(KIT.parts, ffp).pool.filter((p) => fits(p) && (p.kind !== 'surface' || (p.family === 'image' ? onPicture(p) : wantsSurface)));
  const ranked = pool.map((p) => {
    const sc = scoreEntry(p, ffp);
    let s = (p.kind === 'surface' ? sc.roles.visual || sc.R : sc.roles.motion || sc.R);
    if (picked.includes(p.id)) s += 100;                                   // the packet's own parts go first
    if (p.kind === 'surface' && used.surfaces.has(p.id)) s -= 25;           // each frame its own surface where the register allows one
    return { p, s };
  }).sort((a, b) => b.s - a.s || a.p.id.localeCompare(b.p.id));
  const [nMoments, nSurfaces] = budgetOf(ctx.register, ctx.limits);
  const moments = [], surfaces = [];
  let pinned = 0;
  for (const { p } of ranked) {
    const list = p.kind === 'surface' ? surfaces : moments;
    const cap = p.kind === 'surface' ? nSurfaces + (ctx.webgl && !surfaces.length ? 1 : 0) : nMoments;
    if (list.length >= cap) continue;
    if (PINNED.has(p.id) && pinned >= (ctx.register === 'composed' ? 1 : 2)) continue;
    const chosen = [...moments, ...surfaces];
    if (chosen.some((c) => (c.avoidWith || []).includes(p.id) || (p.avoidWith || []).includes(c.id))) continue;
    if (POINTER_FOLLOWERS.has(p.id) && chosen.some((c) => POINTER_FOLLOWERS.has(c.id))) continue;   // one thing follows the pointer, at most
    if (!moments.length && p.kind === 'moment' && used.leads.has(p.id) && ranked.some((r) => r.p.kind === 'moment' && !used.leads.has(r.p.id) && r.p.id !== p.id)) continue;   // each frame leads with a different moment
    list.push(p);
    if (PINNED.has(p.id)) pinned += 1;
  }
  if (moments[0]) used.leads.add(moments[0].id);
  for (const p of surfaces) used.surfaces.add(p.id);
  const job = (p) => ({ id: p.id, job: p.job, cost: p.cost, webgl: !!p.webgl });
  return { moments: moments.map(job), surfaces: surfaces.map(job), add: kitAdd([...moments, ...surfaces].map((p) => p.id)) };
}

const kitAdd = (ids) => (ids.length ? `node kit.mjs add ${ids.join(' ')}` : null);

const MEDIUM_IMAGERY = {
  type: 'Type leads: set the display face at the scale the structure asks for. The work or the subject it introduces is still shown in pictures.',
  drawing: 'Drawn in SVG for this subject: plans, diagrams, figures or a mark. Draw it; do not use icons or clip art.',
  generative: 'Made in code: the frame\'s surface, in the palette tokens, with its still fallback.',
  interface: 'The interface built in HTML and CSS at real size, with real states. No screenshot mockups, no fake browser chrome.',
  data: 'Charts and tables in SVG or HTML from real data, or from sample data labelled "sample" in the page.',
  photo: 'Photographs: the project\'s own if it has them; otherwise licensed photographs of the subject\'s material (assets.mjs search), credited, and labelled "sample" where they stand in for the owner\'s work.',
  object: 'The object, photographed (the project\'s own) or drawn as a study in SVG.',
  footage: 'Film: the project\'s own footage; otherwise a generated surface in its place, labelled.',
};
// How many pictures the built page owes its visitor: the gate holds the page to this number (gate.mjs, imagery).
// A frame led by a picture owes a page of them; a site that shows work or a subject owes some whatever leads it;
// a brief that rules pictures out, a quiet service page or an interface owes none.
const SHOWS_WORK = new Set(['portfolio', 'studio', 'commerce', 'brand', 'product', 'place', 'editorial', 'campaign']);
export function picturesOwed(medium, { site, register, scope, has }) {
  const lead = ['photo', 'object', 'footage'].includes(medium);
  if (scope === 'S' || (!lead && !has.includes('photo'))) return { pictures: 0, lead: false };
  if (scope === 'M') return { pictures: lead ? 1 : 0, lead };
  if (lead) return { pictures: SHOWS_WORK.has(site) && register !== 'quiet' ? 5 : 2, lead };
  return { pictures: SHOWS_WORK.has(site) ? (register === 'quiet' ? 1 : 3) : 0, lead };
}
function dealImagery(frame, ctx) {
  const words = [frame.lens.name, frame.archetype.name].join(' ').toLowerCase();
  const plan = { medium: frame.medium.id, how: MEDIUM_IMAGERY[frame.medium.id], owed: picturesOwed(frame.medium.id, ctx), steps: [] };
  if (frame.medium.id === 'photo' || ctx.has.includes('photo')) {
    if (ctx.own.length) plan.steps.push(`Use the project's own images first (${ctx.own.slice(0, 3).join(', ')}${ctx.own.length > 3 ? ', …' : ''}).`);
    else plan.steps.push(`node assets.mjs search "<the subject's material, place or process in 2-4 words>" --count 12   (licensed; look at the contact sheet before choosing)`, 'node assets.mjs get <ids> --to <public image folder>   (writes credits.json; show the credit near each image or on a credits page)');
  }
  if (ctx.sample) plan.steps.push(`node assets.mjs art --surface ${ctx.webgl || frame.medium.id === 'generative' ? 'noise-field' : 'contour'} --count 4 --to <image folder>   (generated covers for sample entries, labelled "sample")`);
  plan.never = ctx.sample ? 'No invented clients, projects, quotes, numbers or history. Sample entries say they are samples.' : 'Nothing presented as the owner\'s that is not theirs.';
  void words;
  return plan;
}

// ---- writing ------------------------------------------------------------------
const LEAD_FOR = { type: 'type', drawing: 'drawing', generative: 'canvas', interface: 'interface', data: 'drawing', photo: 'image', object: 'image', footage: 'film' };
// The page any agent makes for this; for a part of a page, the part.
const twinOf = (site, scope, brief) => (scope === 'M' ? { ...SITES[site].twin, lines: [usualOf(askedSection(fingerprint(brief, { site, scope })) || 'statement')] } : SITES[site].twin);
function directionSkeleton(ctx, frames) {
  const twin = ctx.twin || SITES[ctx.site].twin;
  return {
    version: 1,
    project: path.basename(ROOT),
    scope: ctx.scope,
    mode: MODE[ctx.site],
    register: ctx.register,
    subject: {
      audience: '<who comes, and what they already know>',
      primaryAction: '<the one thing the visitor should be able to do>',
      differentiator: 'F1',
      brand: { name: { text: '<the name>', literal: '<what the words mean, taken literally>', figurative: '<what it suggests, sounds like, is next to>' }, mark: '<the logo or wordmark, or unknown: …>', product: '<what it physically or functionally is>', people: '<who makes it, who it is for>', place: '<where it happens>', process: '<how it is made or works, step by step>', promise: '<what it says it will do>', audienceWorld: '<what its audience already handles, sees and says>' },
      facts: [],
      truth: [{ proof: SITES[ctx.site].proof, exists: !ctx.sample, slot: ctx.sample ? 'labelled sample entries' : '<where the real proof goes>' }],
      material: ctx.has,
      expectations: SITES[ctx.site].expect.map((what) => ({ what, keep: true, why: '<why the page keeps it, or the subject\'s reason to bend it>' })),
    },
    twin: { lines: twin.lines, signature: twin.signature },
    frames: frames.map((f) => (f.treatment ? treatmentFrame(f, ctx) : dealtFrame(f))),
  };
}
// A dealt frame: the cards are filled in, the thinking is not.
function dealtFrame(f) {
  return {
    label: f.label, lens: f.lens.id, structure: f.structure.id, medium: f.medium.id, narrative: f.narrative.id,
    position: '<what we hold true that a rival would not say>', device: '<fact>, therefore <a rule you could see in a screenshot>', facts: [],
    firstOrder: '<the obvious skin you rejected>', thumbnail: '<what makes it recognisable at 200 px>', focal: '<what the eye lands on first>', hierarchy: ['<first>', '<second>', '<third>'],
    interaction: '<the visitor\'s verb and its object>',
    // direction_check.mjs reads all of these: how far the device reaches, what it rules out, where it is spent, what stays plain.
    extends: Object.fromEntries(['grid', 'type', 'colour', 'image', 'motion', 'interaction', 'navigation', 'copy'].map((a) => [a, '<how the device shapes it; at least four, else leave this>'])),
    forbids: ['<a tempting thing this device rules out>'], spend: ['<section kinds from signature.sequence where the device is at full strength>'], restraint: ['<what this frame keeps conventional on purpose>'],
    signature: { hero: `<one of: ${Object.keys(HERO_KINDS).filter((k) => k !== 'unknown').join(', ')}>`, lead: LEAD_FOR[f.medium.id], sequence: ['hero', `<then the sections in order, each one of: ${Object.keys(SECTION_KINDS).filter((k) => k !== 'hero').join(', ')}>`] },
    references: f.refs ? f.refs.selected.map((x) => x.id) : [],
    execution: { type: f.type.pair, palette: f.palette.strategy, motion: f.motion.action, kit: kitIds(f) },
  };
}
// A treatment as the direction file states it: the fact and the rule are the device, the journey is the sequence.
function treatmentFrame(f, ctx) {
  const t = f.treatment, fact = (ctx.subject.facts || []).find((x) => x.id === t.fact);
  return {
    label: f.label, treatment: t.id, move: f.concept.from, hero: t.hero.kind, position: t.position,
    device: `${String(fact ? fact.text : t.fact).replace(/[.\s]+$/, '')}, therefore ${t.rule}`, facts: [t.fact], idea: t.idea,
    firstOrder: t.firstOrder, thumbnail: t.thumbnail, focal: t.reads[0], hierarchy: t.reads, interaction: `${t.signature.trigger}: ${t.signature.moment}`,
    forbids: t.forbids, spend: ['hero', ...new Set(t.journey.filter((j) => j.strength === 'full').map((j) => j.section))], restraint: t.keeps,
    signature: { hero: t.opens.hero, lead: t.opens.lead, ...(t.opens.alignment && !t.opens.alignment.includes('|') ? { alignment: t.opens.alignment } : {}), sequence: ['hero', ...t.journey.map((j) => j.section)] },
    execution: { type: f.type && f.type.pair, palette: f.palette && f.palette.strategy, motion: f.motion && f.motion.character, kit: kitIds(f) },
  };
}
// The one direction of a build that starts from the kit, as the jury and the later checks read it.
function briefFrame(f, ctx) {
  const b = readJson(path.join(FF, 'brief.json')) || {}, i = b.idea || {}, fact = (ctx.subject.facts || []).find((x) => x.id === i.fact);
  return { label: 'A', kitFirst: true, idea: i.line, device: `${String(fact ? fact.text : i.fact).replace(/[.\s]+$/, '')}, therefore ${i.line}`, facts: [i.fact].filter(Boolean), firstOrder: i.instead, interaction: `${(b.signature || {}).on}: ${(b.signature || {}).moment}`, forbids: (b.never || []).map((x) => x.do).filter(filled), always: (b.always || []).map((x) => x.do).filter(filled), execution: { type: f.type.pair, palette: f.palette.strategy, motion: f.motion.character } };
}
const kitIds = (f) => [...f.kit.moments, ...f.kit.surfaces].map((k) => k.id);

// A sketch shell: the frame's typefaces, tokens and motion, the parts its idea called for, and the idea itself as a
// comment. The page is empty. Whoever draws it writes it, from the treatment and from nothing else.
const comment = (t) => String(t ?? '').replace(/--+>?/g, '—').replace(/<!/g, '<\u200b!');
function ideaLines(f) {
  const t = f.treatment, L = [];
  if (t) {
    L.push(`${t.id}: ${t.title || ''}`, `Idea: ${t.idea}`, `In every screenshot: ${t.rule}`, `Hero: ${t.hero.kind}. ${t.hero.why}`, `Read first: ${t.reads.join(' / ')}`, '', 'Opening:');
    t.opening.forEach((b, i) => L.push(`  O${i + 1}  ${b.at}  ${b.beat}`));
    L.push(`Signature (${t.signature.trigger}): ${t.signature.moment}`, `  phone: ${t.signature.mobile}`, `  reduced motion: ${t.signature.reduced}`, 'Journey:');
    t.journey.forEach((j, i) => L.push(`  J${i + 1}  ${j.section} (${j.strength}): ${j.carries}`));
    L.push(`Words: ${t.copy.map((c) => `"${c.line}"${c.sample ? ' (sample)' : ''}`).join('  ')}`, `Forbidden: ${t.forbids.join('; ')}`, `Kept plain: ${t.keeps.join('; ')}`, '', 'Built with:');
    for (const x of t.execution) L.push(`  ${[].concat(x.beats).join(', ')}: ${x.with}${x.parts && x.parts.length ? ` ${x.parts.join(' + ')}` : ''}. ${x.job}`);
  } else {
    L.push(`Lens: ${f.lens.name}. ${f.lens.ask}`, `Structure: ${f.structure.name}. ${f.structure.principle}`, `Narrative: ${f.narrative.name}. ${f.narrative.principle}`, `Medium: ${f.medium.name}. ${f.imagery.how}`,
      `To study, never to copy (node force.mjs packet --frame ${f.label}): ${f.refs && f.refs.selected.length ? f.refs.selected.map((x) => `${x.id} (${x.role})`).join(', ') : 'nothing fitted'}`, `Kit parts: ${kitIds(f).join(', ') || 'none'}`);
  }
  return L;
}
export function sketchHtml(f, { site, register, language = 'en' }, kitHref) {
  const t = f.type, ids = kitIds(f);
  return `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sketch ${f.label}: ${comment(f.treatment ? f.treatment.title || f.treatment.id : `${f.lens.name} · ${f.structure.name}`)}</title>
${t.links.map((l) => `<link rel="stylesheet" href="${l}">`).join('\n')}${ids.length ? `\n<link rel="stylesheet" href="${kitHref}/ff-kit.css">` : ''}
<style>
${t.files.length ? faceRules(t.files, '../../') + '\n' : ''}/* Frame ${f.label}. Palette: ${f.palette.strategy} (hue ${Math.round(f.palette.hue)}). ${f.palette.say} */
:root {
${paletteCss(f.palette)}
  --font-display: ${t.stacks.display};
  --font-text: ${t.stacks.text};
  --font-mono: ${t.stacks.mono};
}
${f.motion.css}
html { background: var(--ff-ground); color: var(--ff-ink); font-family: var(--font-text); }
body { margin: 0; }
/* Type: ${comment(t.use)} */
</style>
</head>
<body>
<!--
  Sketch ${f.label} · ${site} · ${register}
${ideaLines(f).map((l) => `  ${comment(l)}`.trimEnd()).join('\n')}

  Write this page from nothing: three key frames, each a full screen, at real size, with the brand's words.
    <section data-keyframe="opening">    the last frame of the opening sequence
    <section data-keyframe="signature">  the signature moment at its height
    <section data-keyframe="journey">    the start of what follows
  Compose the phone's version of each in the same file. Rough is right; proportion and the idea are not optional.
  The kit's layouts are not a starting point: a sketch that measures as one of them is refused.
  Then: node sketch_board.mjs .ff/sketches/frame-*.html
-->
${ids.length ? `<script src="${kitHref}/ff-kit.bundle.js" defer></script>\n` : ''}</body>
</html>
`;
}

const SWITCHES = ['--json', '--force', '--no-gate', '--no-history', '--deal', '--explore'];
const historyArgs = () => (flag('no-history') ? ['--no-history'] : opt('history') ? ['--history', opt('history')] : []);
const writeJson = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(d, null, 2) + '\n'); };
const readJson = (f, must = true) => {
  let d;
  try { d = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { if (!must && e.code === 'ENOENT') return null; die(`cannot read ${rel(f)} (${e.code || e.message})`); }
  if (!d || typeof d !== 'object' || Array.isArray(d)) die(`${rel(f)} is not a JSON object`);
  const bent = shapeError(d, SHAPES[path.basename(f, '.json')] || []);
  if (bent) die(`${rel(f)}: ${bent}`);
  return d;
};
// Any build started here is held by the gate, whatever the keywords made of the brief: starting it was the decision.
function arm(scope, kind) {
  if (flag('no-gate') || scope === 'S') return;
  writeJson(path.join(FF, 'gate.json'), { armed: true, since: new Date().toISOString(), scope, kind: kind === 'none' ? 'site' : kind, blocks: 0 });
}

function startJob() {
  const brief = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--') && !SWITCHES.includes(argv[i - 1]))).join(' ').trim();
  if (!brief) die('give the brief in quotes: node start.mjs "Make me a portfolio website."');
  if (!/\p{L}{2}/u.test(brief)) die(`there are no words in the brief ("${brief.slice(0, 40)}"): say what to make, and for whom`);
  if ((fs.existsSync(PLAN) || fs.existsSync(REQUEST)) && !flag('force')) {
    const old = readJson(fs.existsSync(PLAN) ? PLAN : REQUEST);
    die(old.frames ? `a plan already exists (${rel(PLAN)}, ${old.site}, ${old.frames.length} frames${old.chosen ? `, frame ${old.chosen.label} chosen` : ''}). Use \`node start.mjs show\`, or --force to start again.`
      : `a job is already open here (${rel(REQUEST)}: "${String(old.brief).slice(0, 80)}"). Fill in its files and run \`node start.mjs ${old.kitFirst ? 'brief' : 'check-proposal'}\`, or --force to start again.`, 1);
  }
  const s = siteFor(brief);
  const site = opt('site') || s.site;
  if (!SITES[site]) die(`unknown site type "${site}". Run \`node start.mjs sites\`.`);
  const register = opt('register') || registerFor(site, brief, s.webgl);
  if (!REGISTERS.includes(register)) die(`unknown register "${register}"`);
  const c = classify(brief);
  const scope = opt('scope') || (c.scope && c.scope !== 'review' ? c.scope : (!c.kind || c.kind === 'none') && /\b(?:one|an?|new|this|the|another)\s+(?:[\w-]+\s+){0,2}section\b/i.test(brief) ? 'M' : 'L');
  if (!['S', 'M', 'L', 'XL'].includes(scope)) die('--scope takes S, M, L or XL');
  const frames = opt('frames');
  if (frames !== null && !(Number.isInteger(Number(frames)) && Number(frames) >= 1 && Number(frames) <= 4)) die(`--frames takes 1 to 4 (got "${frames}")`);
  const set = opt('limits') === null ? { limits: {} } : parseLimits(opt('limits'));
  if (set.error) die(set.error);
  let brand = null;
  if (opt('brand')) { try { brand = readBrand(opt('brand')); } catch (e) { die(e.message); } }
  const h = hasFor(site, brief, opt('has'));
  const history = flag('no-history') ? {} : loadHistory(resolveHistory(argv));
  const job = { brief, site, guessed: s.guessed && !opt('site'), register, scope, kind: c.kind, webgl: s.webgl, has: h.has, hasWhy: h.why, own: h.own, sample: !h.own.length,
    seed: opt('seed') || crypto.randomBytes(6).toString('hex'), brand, limits: set.limits, history, recent: recentChoices(history, projectId()), frames: frames === null ? null : Number(frames) };
  // What was judged in the last job says nothing about this one. It is kept beside the new log, not in it.
  if (flag('force')) { const log = path.join(FF, 'evidence.json'); if (fs.existsSync(log)) { let k = 1; while (fs.existsSync(path.join(FF, `evidence-before-${k}.json`))) k++; fs.renameSync(log, path.join(FF, `evidence-before-${k}.json`)); } }
  if (flag('force')) for (const f of ['plan.json', 'request.json', 'brief.json', 'benchmark.json', 'kit.json', 'kit-use.json', 'kit-look', 'kit-look.jpg', 'concepts.json', 'critic.json', 'critic-brief.md', 'critic-treatments.md', 'proposal.json', 'taste.json', 'copy.json', 'layout.json', 'layout.html', 'layout.jpg', 'layout-offers.html', 'layout-offers.jpg', 'sketches', 'flow.json', 'scores', 'signature', 'spike', 'storyboard', 'handoff', 'acts', 'assembled', 'assembled.json', 'integration.json', 'review']) fs.rmSync(path.join(FF, f), { recursive: true, force: true });
  if (flag('deal') && flag('explore')) die('--explore finds the idea, --deal deals it: one of the two');
  // The kit is where a page begins. Frames are dealt for a fix, and where somebody asks for frames; an idea is explored where somebody asks for that.
  if (scope === 'S' || flag('deal') || frames !== null) return deal(job);
  if (flag('explore')) return scope === 'M' ? deal(job) : request(job);
  return begin(job);
}

// ---- from the kit: what is true, and one creative brief --------------------------------------------
const LOOKS = /\.(?:css|scss|sass|less)$/i;
const hasLook = (dir = ROOT, depth = 0) => { let l = []; try { l = fs.readdirSync(dir, { withFileTypes: true }); } catch { return false; } return l.some((e) => !e.name.startsWith('.') && !['node_modules', 'dist', 'build', 'out', 'vendor', 'ff-kit'].includes(e.name) && (e.isDirectory() ? depth < 4 && hasLook(path.join(dir, e.name), depth + 1) : LOOKS.test(e.name))); };
function begin(job) {
  const fp = fingerprint(job.brief, { site: job.site, register: job.register, scope: job.scope, has: job.has });
  const given = Object.fromEntries(['site', 'register', 'scope'].filter((k) => opt(k)).map((k) => [k, opt(k)]));
  const { prompts, look, schemas, answers, ...req } = buildRequest({ brief: job.brief, seed: job.seed, given, site: job.site, webgl: job.webgl, has: job.has, own: job.own, sample: job.sample, recent: job.recent, brand: job.brand, limits: job.limits,
    reading: { site: job.site, siteGuessed: job.guessed, register: job.register, scope: job.scope, kind: job.kind, constraints: fp.constraints, hasWhy: job.hasWhy } });
  Object.assign(req, { kitFirst: true, benchmark: opt('benchmark'), answers: { '.ff/direction.json': 'subject: the name and the facts', '.ff/brief.json': 'the creative brief' }, schemas: schemas && schemas.fingerprint ? { fingerprint: readingSchema(true) } : {} });
  if (job.scope === 'M') req.twin = { ...req.twin, lines: twinOf(job.site, job.scope, job.brief).lines };
  if (req.benchmark && req.benchmark !== 'none' && !givenBenchmark(req.benchmark)) die(`--benchmark "${req.benchmark}" is neither a winner the list knows nor an address (node benchmark.mjs list --all)`);
  writeJson(REQUEST, req);
  const dirFile = path.join(FF, 'direction.json'), twin = twinOf(job.site, job.scope, job.brief), skeleton = directionSkeleton({ ...job, subject: {}, twin }, []);
  if (!fs.existsSync(dirFile) || flag('force')) writeJson(dirFile, { ...skeleton, kitFirst: true, subject: { audience: skeleton.subject.audience, primaryAction: skeleton.subject.primaryAction, brand: { name: { text: job.brand && job.brand.name ? job.brand.name : '<the name; a sample name if the brief gives none, and it says so on the page>' } }, facts: [{ id: 'F1', kind: Object.keys(FACT_KINDS).join('|'), text: '<something concrete that is true of this subject or its trade: a number, a rule, a tool, a word people use>', source: '<where you have it from: the brief, a file, the trade>', status: 'fact|assumption|unknown' }], material: job.has } });
  if (!fs.existsSync(path.join(FF, 'brief.json')) || flag('force')) writeJson(path.join(FF, 'brief.json'), briefTemplate(req));
  arm(job.scope, job.kind);
  if (flag('json')) console.log(JSON.stringify(req, null, 2)); else printBegin(req);
  return 0;
}
function sayReading(req) {
  const r = req.reading, L = [];
  L.push(`FORM & FORCE · ${req.brief.length > 120 ? req.brief.slice(0, 117) + '…' : req.brief}`);
  L.push(`Keywords read: ${SITES[r.site].name}${r.siteGuessed ? ' (a guess)' : ''} · ${r.register} · ${r.scope}${r.constraints.length ? ` · ruled out: ${r.constraints.join(', ')}` : ''}. A second opinion, in English only: you decide, in ${req.kitFirst ? 'brief.json ("reading")' : 'proposal.json'}.`);
  L.push(`Material: ${req.material.has.join(', ') || 'none'} (${r.hasWhy})${req.material.sample ? ' · nothing real supplied: sample content, labelled' : ''}`);
  if (sayLimits(req.limits)) L.push(`Limits set for this job: ${sayLimits(req.limits)}`);
  if (req.brand) L.push(`Brand, binding: ${[req.brand.name, Object.entries(req.brand.colors).map(([k, v]) => `${k} ${v}`).join(', '), Object.entries(req.brand.type).map(([k, v]) => `${k} ${v.family}`).join(', '), req.brand.logo].filter(Boolean).join(' · ')}`);
  L.push(`\nThe twin to beat (what any agent makes for this):\n  ${req.twin.lines.join('\n  ')}`);
  return L;
}
const sayResting = (req) => `Set aside in this run, so leave them alone (they rest, so that runs differ): the movement of ${req.resting.actions.join(' and ')}${(req.resting.strategies[req.reading.register] || []).length ? `; colour spent as ${req.resting.strategies[req.reading.register].join(' or ')}` : ''}; and the faces listed in request.json.`;
function printBegin(req) {
  const L = sayReading(req), part = req.reading.scope === 'M', [need, kinds] = FACTS[req.reading.scope];
  L.push(`\n${sayResting(req)}`);
  if (req.recent.faces.length || req.recent.hues.length) L.push(`Taken by your recent projects: ${[req.recent.faces.length ? `faces ${req.recent.faces.join(', ')}` : '', req.recent.hues.length ? `hues ${req.recent.hues.join(', ')}` : '', req.recent.characters.length ? `motion ${req.recent.characters.join(', ')}` : ''].filter(Boolean).join(' · ')}`);
  L.push(`Colour is spent in one of these ways: ${Object.entries(req.strategies).filter(([id, s]) => s.registers.includes(req.reading.register) && !(req.resting.strategies[req.reading.register] || []).includes(id)).map(([id, s]) => `${id} (${s.say})`).join('; ')}.`);
  L.push('\nNext (references/brief.md):');
  L.push(`  1. .ff/direction.json   the name, and ${need} facts from ${kinds} kinds of source: ${Object.keys(FACT_KINDS).join(', ')}`);
  L.push(`  2. .ff/brief.json       ${part ? 'what this section is for, its one idea, its voice; and whether it takes the look of the page it joins' : 'what this is, the one idea and the one moment, what it always and never does, the voice; type (two pairs, one picked), colour, motion, pictures'}`);
  L.push('  3. node start.mjs brief --css <styles folder>/ff-tokens.css   says what to answer again; then writes the plan, the tokens' + (part ? '' : ' and the benchmark'));
  L.push(`Then ${part ? 'its words' : 'the benchmark, the words and screens'}, the kit asked for every section, and a first page assembled from it. node next.mjs prints each step as it comes.`);
  console.log(L.join('\n'));
}

async function brief() {
  if (!fs.existsSync(REQUEST)) die('no request here: run node start.mjs "<brief>" first', 1);
  const req = readJson(REQUEST), badLimit = limitsError(req.limits || {});
  if (!req.kitFirst) die('this job explores its idea first: node start.mjs check-proposal', 1);
  if (badLimit) die(`${rel(REQUEST)}: ${badLimit}`);
  const direction = readJson(path.join(FF, 'direction.json')), doc = readJson(path.join(FF, 'brief.json')), subject = direction.subject || {}, before = readJson(PLAN, false);
  if (!(subject.facts || []).length) die('not ready to check: .ff/direction.json has no facts', 1);
  if (!filled(doc.is) && !filled((doc.idea || {}).line)) die('not ready to check: .ff/brief.json is not written yet', 1);
  const { issues, value } = checkBrief(doc, { req, subject, brand: req.brand, recent: req.recent, faces: req.faces, resting: req.resting || {}, own: req.material.own, exists: (p) => fs.existsSync(path.resolve(ROOT, p)), showsWork: (s) => SHOWS_WORK.has(s), hasLook: hasLook() });
  // A section never writes over the look of the page it joins.
  const to = opt('css') && (/\.css$/i.test(opt('css')) ? opt('css') : path.join(opt('css'), 'ff-tokens.css'));
  if (value.joins && to && fs.existsSync(to) && !fs.readFileSync(to, 'utf8').includes(JOINED)) die(`${to} is there already and belongs to the page this section joins: give --css another name`, 1);
  const all = [...checkFacts(subject, value.reading.scope), ...issues], failed = (step) => all.filter((i) => i.level === 'fail' && i.step === step), gone = new Set(), fallbacks = [];
  // How it looks can be dealt after three tries. What is true and what the idea is cannot.
  for (const step of value.joins ? [] : ['type', 'palette', 'motion']) if (failed(step).length) { req.tries[step] = (req.tries[step] || 0) + 1; if (req.tries[step] >= TRIES) { gone.add(step); fallbacks.push({ step, tries: req.tries[step], why: failed(step).slice(0, 3).map((i) => `${i.where}: ${i.text}`) }); } }
  writeJson(REQUEST, req);
  const left = all.filter((i) => i.level === 'fail' && !gone.has(i.step)), warnings = all.filter((i) => i.level === 'warn'), say = (i) => `${i.level === 'fail' ? '!' : '?'} ${i.where}: ${i.text}`;
  if (left.length) {
    if (flag('json')) console.log(JSON.stringify({ status: 'FAIL', issues: left, warnings, tries: req.tries }, null, 2));
    else console.log([`THE BRIEF: not yet. ${left.length} thing(s) to answer again:`, ...[...left, ...warnings].map((i) => `  ${say(i)}`), ...(Object.keys(req.tries).length ? [`Type, colour and motion are dealt after ${TRIES} tries: ${Object.entries(req.tries).map(([k, n]) => `${k} ${n}/${TRIES}`).join(', ')}.`] : [])].join('\n'));
    return 1;
  }
  const r = value.reading, history = flag('no-history') ? {} : loadHistory(resolveHistory(argv)), rand = rng(`${req.seed}:fallback`), dealt = { lens: { family: null }, archetype: {}, narrative: { family: null }, medium: { id: value.imagery && value.imagery.lead ? 'photo' : 'type' } };
  const job = { brief: req.brief, site: r.site, guessed: false, register: r.register, scope: r.scope, kind: req.reading.kind, webgl: req.reading.webgl && !(r.constraints || []).includes('no-webgl'), has: req.material.has, hasWhy: req.reading.hasWhy, own: req.material.own, sample: req.material.sample, seed: req.seed, brand: req.brand, limits: req.limits || {}, history, recent: req.recent, constraints: r.constraints || [], notes: r.notes || [], audience: r.audience || null, language: r.language || 'en', fallbacks, subject };
  const f = { label: 'A', brief: true, idea: doc.idea.line, signature: doc.signature };
  f.type = value.joins ? joinedType(doc) : gone.has('type') ? dealType(dealt, job, rand, new Set()) : typeSpec(value.type, req.brand);
  f.palette = value.joins ? { strategy: 'the project\'s', hue: 0, say: 'The colours of the page it joins.', tokens: doc.tokens, joined: true } : gone.has('palette') ? dealPalette(dealt, job, rand, new Set(), [], `${req.seed}:0`) : value.palette;
  f.motion = value.joins || gone.has('motion') ? dealMotion(dealt, job) : { ...motionSpec(value.motion.action, value.motion.flow), why: value.motion.why };
  const im = value.imagery || { items: [], pictures: 0, lead: false }; f.imagery = { items: im.items, owed: { pictures: im.pictures, lead: im.lead }, how: im.items.length ? im.items.map((x) => `${x.what} (${x.source}${x.label ? `, labelled "${x.label}"` : ''})`).join('; ') : 'No pictures: the idea stands without them.' };
  f.kit = { moments: [], surfaces: [], add: null }; f.refs = null;
  const quiet = console.log, json = flag('json'); if (json) console.log = () => {};
  writePlan(job, [f], { warnings: [], copy: true, kitFirst: true, quiet: true });
  const plan = readJson(PLAN); plan.briefSha = briefSha(doc);
  if (before && before.kitFirst && before.chosen) plan.was = before.chosen;   // the page is already begun: what it is made of stays
  await commit(plan, plan.frames[0]);
  let bench = null;
  if (r.scope !== 'M') bench = pickBenchmark(req, history);
  if (json) { console.log = quiet; console.log(JSON.stringify(readJson(PLAN), null, 2)); return 0; }
  for (const w of warnings) console.log(`  ${say(w)}`);
  for (const x of fallbacks) console.log(`FELL BACK: ${x.step} was dealt from the tables after ${x.tries} tries (${x.why[0]}). Say so in the report.`);
  if (bench) console.log(`\n${bench}`);
  console.log(`\nNext: node next.mjs   (${r.scope === 'M' ? 'the words of the section, then the kit' : 'the benchmark, then the words and screens, then the kit for each of them'})`);
  return 0;
}
// A section that joins a page: the kit's names for things, pointed at what the project already has.
function joinedType(doc) { const t = doc.tokens || {}, v = (k, d) => t[k] || d; return { pair: 'project', display: 'the project\'s display face', text: 'the project\'s text face', mono: null, voice: [], use: JOINED, why: null, links: [], files: [], stacks: { display: v('font-display', 'inherit'), text: v('font-text', 'inherit'), mono: v('font-mono', 'ui-monospace, monospace') } }; }
// What the project's own styles already name. A section that joins the page uses those names as they are: written again here they
// would point at themselves, or change the rest of the page.
const JOINED = 'As the page it joins sets it.';
const without = (css, names) => css.replace(/[ \t]*(--[\w-]+):[^;{}]*;/g, (m, n) => (names.has(n) ? '' : m)).replace(/\n(?:[ \t]*\n)+/g, '\n');
// The user's own choice stands; otherwise the closest winner. An answered benchmark is never written over.
function pickBenchmark(req, history) {
  const file = path.join(FF, 'benchmark.json'), old = readJson(file, false); if (old) return null;
  if (req.benchmark === 'none') { writeJson(file, { version: 1, source: 'none', because: 'the user asked for no benchmark (--benchmark none)', map: [] }); return 'No benchmark, as the user asked.'; }
  let doc = req.benchmark ? givenBenchmark(req.benchmark) : null;
  if (!doc) { const { ctx, ranked } = chooseBenchmark(ROOT, { history: resolveHistory(argv) }), best = ranked[0]; if (!best) return null; doc = cardOf(best.winner, { why: best.why, limits: limitsOf(best.winner, ctx) }); }
  writeJson(file, doc); if (doc.card.slug && !flag('no-history')) { const h = loadHistory(resolveHistory(argv)), me = projectId(); h.benchmarks = [...(h.benchmarks || []).filter((x) => x.project !== me), { project: me, slug: doc.card.slug }].slice(-20); saveHistory(resolveHistory(argv), h); }
  void history; return sayCard(doc);
}

// ---- L and XL: ask for the idea ---------------------------------------------------
function request(job) {
  const fp = fingerprint(job.brief, { site: job.site, register: job.register, scope: job.scope, has: job.has });
  const given = Object.fromEntries(['site', 'register', 'scope'].filter((k) => opt(k)).map((k) => [k, opt(k)]));
  const req = buildRequest({ brief: job.brief, seed: job.seed, given, site: job.site, webgl: job.webgl, has: job.has, own: job.own, sample: job.sample, recent: job.recent, brand: job.brand, limits: job.limits,
    reading: { site: job.site, siteGuessed: job.guessed, register: job.register, scope: job.scope, kind: job.kind, constraints: fp.constraints, hasWhy: job.hasWhy } });
  writeJson(REQUEST, req);
  const dirFile = path.join(FF, 'direction.json');
  if (!fs.existsSync(dirFile) || flag('force')) writeJson(dirFile, directionSkeleton({ ...job, subject: {} }, []));
  for (const [f, t] of [['concepts.json', CONCEPTS_TEMPLATE], ['proposal.json', PROPOSAL_TEMPLATE]]) writeJson(path.join(FF, f), t);
  arm(job.scope, job.kind);
  if (flag('json')) console.log(JSON.stringify(req, null, 2)); else printRequest(req);
  return 0;
}
function printRequest(req) {
  const r = req.reading, L = sayReading(req);
  L.push('\nQuestions this run has to answer, one seed each (dealt; the rest of the twelve are yours):');
  for (const p of req.prompts.filter((x) => x.must)) L.push(`  ${p.id.padEnd(20)} ${p.ask}`);
  L.push(`\nFacts this run looks at first (two of the three treatments stand on one of these kinds):\n  ${req.look.map((k) => `${k}: ${FACT_KINDS[k]}`).join('\n  ')}`);
  L.push(`\n${sayResting(req)}`);
  if (req.resting.dealt) L.push(`Dealt colour: one of the three treatments spends its colour as ${req.resting.dealt[r.register]}. ${req.strategies[req.resting.dealt[r.register]].say}`);
  if (req.recent.faces.length || req.recent.moves.length) L.push(`\nTaken by your recent projects: ${[req.recent.moves.length ? `ideas ${req.recent.moves.join(', ')}` : '', req.recent.faces.length ? `faces ${req.recent.faces.join(', ')}` : '', req.recent.hues.length ? `hues ${req.recent.hues.join(', ')}` : '', req.recent.characters.length ? `motion ${req.recent.characters.join(', ')}` : ''].filter(Boolean).join(' · ')}`);
  L.push('\nNext (references/concept.md):');
  L.push('  1. .ff/direction.json  read the subject: fifteen facts, and the brand material');
  L.push('  2. .ff/concepts.json   your first answer to each of eight fixed questions (first): those ideas and their facts are spent. Then twelve seeds, each tested and kept, pushed or killed. Then node concept_check.mjs --stage seeds');
  L.push('  3. .ff/concepts.json   the three strongest as treatments, beat by beat. Then node concept_check.mjs --stage treatments');
  L.push('  4. .ff/critic.json     node concept_check.mjs critic-brief, for one fresh context that marks them cold');
  L.push('  5. .ff/proposal.json   your reading of the brief, and type, palette, motion and imagery for each treatment (faces and rules in .ff/request.json)');
  L.push('  6. node start.mjs check-proposal   (says what to answer again; once the ideas hold, asks for the taste brief)');
  L.push('  7. .ff/taste.json      what this site always does, never does, spends on and holds back (references/taste.md §1). Then check-proposal again: it writes the plan and three empty sketches');
  L.push('Lost, or back after a break: node next.mjs prints the one step that comes next.');
  L.push('Do not open the kit before step 3: a part that is looked at first becomes the idea.');
  console.log(L.join('\n'));
}

// ---- checking the answers -------------------------------------------------------------
function checkProposal() {
  if (!fs.existsSync(REQUEST)) die('no request here: run node start.mjs "<brief>" first', 1);
  const req = readJson(REQUEST), badLimit = limitsError(req.limits || {});
  if (badLimit) die(`${rel(REQUEST)}: ${badLimit}`);
  const old = readJson(PLAN, false);
  if (old && old.chosen && !flag('force')) die(`frame ${old.chosen.label} is already chosen from this proposal; --force checks it again and drops the choice`, 1);
  const direction = readJson(path.join(FF, 'direction.json'));
  const concepts = readJson(path.join(FF, 'concepts.json')), proposal = readJson(path.join(FF, 'proposal.json')), critic = readJson(path.join(FF, 'critic.json'), false);
  // An untouched template is not a failed answer.
  const blank = [!((direction.subject || {}).facts || []).length && '.ff/direction.json has no facts', !filled((concepts.seeds || [])[0]?.idea) && '.ff/concepts.json has no seeds', !filled((concepts.treatments || [])[0]?.idea) && '.ff/concepts.json has no treatments',
    !filled((proposal.fingerprint || {}).site) && '.ff/proposal.json has no fingerprint', !filled(((((proposal.frames || [])[0] || {}).type || {}).options || [])[0]?.display) && '.ff/proposal.json has no type, palette, motion or imagery yet'].filter(Boolean);
  if (blank.length) die(`not ready to check: ${blank.join('; ')}`, 1);

  const subject = direction.subject || {}, results = {}, values = {};
  const open = checkSubject(subject).map((i) => ({ step: 'subject', ...i }));   // what is true cannot be dealt: this never falls back
  const first = checkFingerprint(proposal.fingerprint, req);
  results.fingerprint = first.issues;
  const fp = first.value || {}, r = req.reading;
  const reg = REGISTERS.includes(fp.register) ? fp.register : r.register, site = SITES[fp.site] ? fp.site : r.site, scope = ['L', 'XL'].includes(fp.scope) ? fp.scope : r.scope;
  const constraints = [...new Set([...(fp.constraints || []), ...(first.issues.some((i) => i.level === 'fail') ? r.constraints : [])])];
  const ctx = { site, register: reg, scope, subject, constraints, limits: req.limits || {}, has: req.material.has, own: req.material.own, sample: req.material.sample, webgl: r.webgl && !constraints.includes('no-webgl'), brand: req.brand,
    recent: req.recent, faces: req.faces, prompts: req.prompts, look: req.look || [], resting: req.resting || {}, spent: req.spent || [], recentMoves: req.recent.moves, recentIdeas: req.recent.ideas || [], brandName: subject.brand && subject.brand.name && subject.brand.name.text };
  if (keepFirst(concepts, ctx, req)) ctx.spent = req.spent;   // written with the tries, below
  const cctx = { ...ctx };
  const treatments = Array.isArray(concepts.treatments) ? concepts.treatments : [];
  const cr = checkCritic(critic, treatments, { scope, register: reg, look: req.look || [], facts: subject.facts });
  const bar = cr.ranking.length && !cr.ranking.some((x) => x.passes) && (concepts.round || 1) < 2 ? [{ where: 'critic', level: 'fail', text: 'no treatment reaches the bar: write new seeds once ("round": 2) and escalate three new treatments (node concept_check.mjs says which marks were low)' }] : [];
  results.concept = [...checkSeeds(concepts, cctx), ...checkTreatments(concepts, cctx), ...cr.issues, ...bar].map((i) => ({ step: 'concept', ...i }));

  // Type, palette, motion and imagery, one treatment at a time.
  const taken = { display: [], strategies: [], characters: [] };
  const picked = {};
  for (const step of ['type', 'palette', 'motion', 'imagery']) results[step] = [];
  const exists = (p) => fs.existsSync(path.resolve(ROOT, p));
  for (const [i, t] of treatments.entries()) {
    const p = (proposal.frames || []).find((x) => x.treatment === t.id);
    if (!p) { results.type.push({ step: 'type', where: `treatment ${t.id}`, level: 'fail', text: 'proposal.json has no frame for it' }); continue; }
    const at = `treatment ${t.id}`, moves = (t.execution || []).some((x) => x.with !== 'bespoke' || x.moves);
    const c = { ...ctx, at, taken, seed: `${req.seed}:${i}`, beats: beatsOf(t), moves, exists, treatment: t, showsWork: SHOWS_WORK.has(site) };
    picked[t.id] = { type: checkType(p.type, c), palette: checkPalette(p.palette, c), motion: checkMotion(p.motion, c), imagery: checkImagery(p.imagery, c) };
    for (const step of ['type', 'palette', 'motion', 'imagery']) results[step].push(...picked[t.id][step].issues);
  }
  results.palette.push(...checkDealtStrategy((proposal.frames || []).filter((f) => treatments.some((t) => t.id === f.treatment)), ctx));

  // The treatments as a direction file, held to the direction check (distinct structures, devices that are rules, nothing that is the twin).
  const order = treatments.map((t, i) => ({ t, label: LABELS[i] }));
  const seedOf = (t) => (concepts.seeds || []).find((s) => s.id === t.seed) || {};
  const sound = !results.concept.some((i) => i.level === 'fail');
  const aboutSubject = (i) => /^(?:subject|register|fact |expectation|twin)/.test(i.where);
  if (!sound) {
    // The subject is read on its own too: thin facts must not hide behind an idea that fails for another reason.
    const tmp = path.join(FF, 'subject-only.json');
    writeJson(tmp, { ...direction, scope, mode: MODE[site], register: reg, chosen: null, frames: [] });
    const d = spawnSync(process.execPath, [path.join(HERE, 'direction_check.mjs'), tmp, '--scope', scope, '--json', '--no-history'], { encoding: 'utf8', cwd: ROOT });
    fs.rmSync(tmp, { force: true });
    try { for (const i of JSON.parse(d.stdout).issues) if (i.level === 'fail' && /^subject/.test(i.where)) open.push({ step: 'subject', ...i }); } catch { /* the whole check below says so */ }
  }
  if (sound && !open.length) {
    const doc = { ...direction, scope, mode: MODE[site], register: reg, chosen: null, twin: { lines: SITES[site].twin.lines, signature: SITES[site].twin.signature, ...(site === r.site ? direction.twin : {}) },
      frames: order.map(({ t, label }) => treatmentFrame({ label, treatment: t, concept: { from: seedOf(t).from }, kit: kitOf(t), type: null, palette: null, motion: null }, ctx)) };
    writeJson(path.join(FF, 'direction.json'), doc);
    const d = spawnSync(process.execPath, [path.join(HERE, 'direction_check.mjs'), path.join(FF, 'direction.json'), '--scope', scope, '--json', ...historyArgs()], { encoding: 'utf8', cwd: ROOT });
    let out = null; try { out = JSON.parse(d.stdout); } catch { die(`direction_check.mjs failed: ${(d.stderr || d.stdout).trim().split('\n')[0]}`); }
    for (const i of out.issues) (aboutSubject(i) ? open : results.concept).push({ step: aboutSubject(i) ? 'subject' : 'concept', ...i });
  }

  // Three tries a step, then the dealt answer.
  const fallbacks = [];
  const failed = (step) => results[step].filter((i) => i.level === 'fail');
  const openSubject = open.filter((i) => i.level === 'fail');
  for (const step of STEPS) if (failed(step).length) {
    if (step === 'concept' && openSubject.length) continue;   // an idea cannot hold on a subject that has not been read
    if (step === 'concept' && !(critic && critic.scores) && failed(step).every((i) => i.where === 'critic')) continue;   // the critic is still reading: nothing was tried
    req.tries[step] = (req.tries[step] || 0) + 1;
    if (req.tries[step] >= TRIES) fallbacks.push({ step, tries: req.tries[step], why: failed(step).slice(0, 3).map((i) => `${i.where}: ${i.text}`) });
  }
  writeJson(REQUEST, req);
  const gone = new Set(fallbacks.map((f) => f.step));
  const left = [...openSubject, ...STEPS.filter((s) => !gone.has(s)).flatMap(failed)];
  const warnings = [...open, ...STEPS.flatMap((s) => results[s])].filter((i) => i.level === 'warn');
  const say = (i) => `${i.level === 'fail' ? '!' : '?'} ${i.step.padEnd(11)} ${i.where}: ${i.text}`;
  if (left.length) {
    if (flag('json')) console.log(JSON.stringify({ status: 'FAIL', issues: left, warnings, tries: req.tries, ranking: cr.ranking }, null, 2));
    else {
      console.log(`PROPOSAL: not yet. ${left.length} thing(s) to answer again:`);
      for (const i of [...left, ...warnings]) console.log('  ' + say(i));
      console.log(`Tries: ${STEPS.filter((s) => req.tries[s]).map((s) => `${s} ${req.tries[s]}/${TRIES}`).join(', ') || 'none used'}. A step that fails ${TRIES} times is dealt instead, and the plan says so.${openSubject.length ? ' The subject is never dealt: it is read again.' : ''}`);
    }
    return 1;
  }
  values.fingerprint = gone.has('fingerprint') ? { site: r.site, register: r.register, scope: r.scope, constraints: r.constraints, notes: [] } : fp;
  const job = { brief: req.brief, site: values.fingerprint.site, guessed: false, register: values.fingerprint.register, scope: values.fingerprint.scope, kind: r.kind, webgl: ctx.webgl, has: ctx.has, hasWhy: r.hasWhy, own: ctx.own, sample: ctx.sample,
    seed: req.seed, brand: req.brand, limits: req.limits || {}, history: flag('no-history') ? {} : loadHistory(resolveHistory(argv)), recent: req.recent, constraints: values.fingerprint.constraints, notes: values.fingerprint.notes, audience: fp.audience || null, language: fp.language || 'en', fallbacks, subject };
  if (gone.has('concept')) return deal(job);   // the ideas themselves did not hold: three dealt frames, as in 0.5.0

  const rand = rng(`${req.seed}:fallback`), used = { faces: new Set(), strategies: new Set(), hues: [] }, studied = new Set();
  const wants = { ...fingerprint(job.brief, { site: job.site, register: job.register, scope: job.scope, has: job.has }), constraints: job.constraints || [] };
  const dealt = (t) => ({ lens: { family: (promptOf(seedOf(t).from) || {}).family }, archetype: {}, narrative: { family: null }, medium: { id: { image: 'photo', product: 'object', world: 'generative' }[t.hero.kind] || 'type' } });
  const frames = order.map(({ t, label }, i) => {
    const p = picked[t.id], d = dealt(t), dctx = { ...job, has: ctx.has };
    const f = { label, treatment: t, concept: { id: t.id, from: seedOf(t).from, hero: t.hero.kind, idea: t.idea } };
    f.type = gone.has('type') ? dealType(d, dctx, rand, used.faces) : typeSpec(p.type.value, req.brand);
    f.palette = gone.has('palette') ? dealPalette(d, dctx, rand, used.strategies, used.hues, `${req.seed}:${i}`) : p.palette.value;
    f.motion = gone.has('motion') ? dealMotion(d, dctx) : { ...motionSpec(p.motion.value.action, p.motion.value.flow), why: p.motion.value.why, scores: p.motion.value.scores };
    const im = gone.has('imagery') ? null : p.imagery.value;
    f.imagery = im ? { items: im.items, owed: { pictures: im.pictures, lead: im.lead }, how: im.items.length ? im.items.map((x) => `${x.what} (${x.source}${x.label ? `, labelled "${x.label}"` : ''})`).join('; ') : 'No pictures: the idea stands without them.' }
      : { items: [], how: 'Imagery was not planned: every picture still needs a reason to belong to this brand.', owed: picturesOwed(d.medium.id, dctx) };
    f.kit = kitOf(t);
    f.rank = cr.ranking.findIndex((x) => x.id === t.id) + 1;
    f._result = forceTreatment(f, wants, studied, job.history);
    f.refs = refsOf(f._result);
    return f;
  });
  // Taste before the first line of a sketch: the brief of the strongest treatment, held to its rules. It is never dealt.
  const lead = (cr.ranking[0] && treatments.find((t) => t.id === cr.ranking[0].id)) || treatments[0], tasteFile = path.join(FF, 'taste.json'), given = readJson(tasteFile, false);
  if (!given) writeJson(tasteFile, skeleton(lead));
  const about = given && treatments.find((t) => t.id === given.treatment) ? treatments.find((t) => t.id === given.treatment) : lead;
  const taste = given && filled((given.idea || {}).line) ? checkTaste(given, { subject, treatment: about, register: job.register, frame: frames.find((f) => f.treatment.id === about.id), recent: recentTaste(loadHistory(resolveHistory(argv)), projectId()) }).map((i) => ({ step: 'taste', ...i }))
    : [{ step: 'taste', where: 'taste.json', level: 'fail', text: `the ideas hold. Before anything is drawn, write the taste brief for ${lead.id} (${lead.title || 'the critic\'s first'}) in .ff/taste.json: the one idea, always and never, where it spends and holds back, the voice, and the ledger (references/taste.md §1)` }];
  const unsaid = taste.filter((i) => i.level === 'fail');
  if (unsaid.length) {
    if (flag('json')) console.log(JSON.stringify({ status: 'FAIL', issues: unsaid, warnings, tries: req.tries, ranking: cr.ranking }, null, 2));
    else { console.log(given ? `TASTE BRIEF: not yet. ${unsaid.length} thing(s) to answer again:` : 'PROPOSAL: the ideas hold. One thing before the sketches:'); for (const i of [...unsaid, ...taste.filter((x) => x.level === 'warn')]) console.log('  ' + say(i)); }
    return 1;
  }
  return writePlan(job, frames, { ranking: cr.ranking, round: concepts.round || 1, belowBar: !!cr.ranking.length && !cr.ranking[0].passes, warnings: [...warnings, ...taste], taste: true, flow: true, copy: true, layout: true });
}
// The parts a treatment's execution map calls for, with the job each was given.
function kitOf(t) {
  const list = partsOf(t).map((id) => INDEX.byId[id]).filter(Boolean);
  const job = (p) => ({ id: p.id, job: (t.execution.find((x) => (x.parts || []).includes(p.id)) || {}).job || p.job, cost: p.cost, webgl: !!p.webgl, opts: (t.execution.find((x) => (x.parts || []).includes(p.id)) || {}).opts || {} });
  return { moments: list.filter((p) => p.kind !== 'surface').map(job), surfaces: list.filter((p) => p.kind === 'surface').map(job), add: kitAdd(list.filter((p) => p.kind === 'moment' || p.kind === 'surface').map((p) => p.id)) };
}

// ---- S, M and --deal: frames from the tables ---------------------------------------------
function deal(job) {
  const { site, register, scope, seed } = job;
  const nFrames = job.frames || (scope === 'S' ? 1 : scope === 'M' ? 2 : 3);
  const fp = fingerprint(job.brief, { site, register, scope, has: job.has });
  if (job.constraints) fp.constraints = job.constraints;
  const noCode = ['no-webgl', 'no-canvas', 'no-js', 'no-motion'].some((c) => fp.constraints.includes(c));
  const dealArgs = [path.join(HERE, 'deal.mjs'), 'hand', '--register', register, '--frames', String(nFrames), '--has', job.has.length ? job.has.join(',') : 'none', '--seed', seed, '--json', '--no-record',
    ...(noCode ? ['--without', 'generative'] : []), ...historyArgs()];
  const r = spawnSync(process.execPath, dealArgs, { encoding: 'utf8' });
  if (r.status !== 0) die(`deal.mjs failed: ${(r.stderr || r.stdout).trim()}`);
  const hand = JSON.parse(r.stdout);
  const ctx = { ...job, webgl: job.webgl && !noCode };
  const rand = rng(seed);
  const usedFaces = new Set(), usedStrategies = new Set(), usedHues = [];
  const used = { refs: new Set(), leads: new Set(), surfaces: new Set() };
  const frames = hand.frames.map((fr, i) => {
    const f = { label: LABELS[i], lens: fr.lens, structure: fr.archetype, archetype: fr.archetype, medium: fr.medium, narrative: fr.narrative };
    f.type = job.brand && job.brand.type.display && job.brand.type.text ? typeSpec({ id: 'brand', display: job.brand.type.display.family, text: job.brand.type.text.family, mono: (job.brand.type.mono || {}).family, use: 'The brand\'s own typefaces.' }, job.brand) : dealType(f, ctx, rand, usedFaces);
    f.palette = dealPalette(f, ctx, rand, usedStrategies, usedHues, `${seed}:${i}`);
    f.motion = dealMotion(f, ctx);
    const ref = forceFrame(f, ctx, fp, used);
    f.refs = refsOf(ref.result);
    f.kit = dealKit(f, ctx, ref.ffp, ref.result.selected.filter((x) => x.kind === 'moment' || x.kind === 'surface').map((x) => x.id), used);
    f.imagery = dealImagery(f, ctx);
    f._result = ref.result;
    delete f.archetype;
    return f;
  });
  return writePlan({ ...job, webgl: ctx.webgl, fp }, frames, { hand });
}

function writePlan(job, frames, { hand = null, ranking = null, round = null, belowBar = false, warnings = [], taste = false, flow = false, copy = false, layout = false, kitFirst = false, quiet = false } = {}) {
  const { site, scope } = job;
  const fp = job.fp || { ...fingerprint(job.brief, { site, register: job.register, scope, has: job.has }), constraints: job.constraints || [] };
  const excluded = filterPool(KIT.parts, fp).excluded;
  const needs = ['motion', 'type', 'imagery', ...(frames.some((f) => f.kit.surfaces.length) || job.webgl ? ['webgl'] : []), ...(frames.some((f) => f.kit.moments.some((m) => PINNED.has(m.id))) ? ['scroll'] : [])];
  const route = spawnSync(process.execPath, [path.join(HERE, 'route.mjs'), '--scope', scope, '--mode', MODE[site], '--needs', needs.join(','), '--json'], { encoding: 'utf8' });
  let reading = [];
  try { reading = JSON.parse(route.stdout).stages.flatMap((st) => st.read.map((x) => ({ stage: st.id, ref: x.ref, sections: x.sections || null }))); } catch { /* route is advisory here */ }
  const fallbacks = job.fallbacks || [];
  const plan = {
    version: 2, created: new Date().toISOString(), brief: job.brief, source: hand ? 'dealt' : kitFirst ? 'kit-first' : 'proposed', ...(kitFirst ? { kitFirst: true } : {}), site, siteName: SITES[site].name, siteGuessed: !!job.guessed, register: job.register, scope, mode: MODE[site],
    kind: job.kind, webgl: job.webgl, has: job.has, hasWhy: job.hasWhy, ownImages: job.own, sample: job.sample, seed: job.seed, ...(hand ? { dealt: { seed: hand.seed, hand: hand.raw || null } } : {}),
    audience: job.audience || null, language: job.language || 'en', brand: job.brand || null, notes: job.notes || [], fallbacks, constraints: fp.constraints, limits: job.limits || {}, excluded,
    playbook: { expect: SITES[site].expect, proof: SITES[site].proof, imagery: SITES[site].imagery, sections: SITES[site].sections, twin: twinOf(site, scope, job.brief).lines },
    fingerprint: fp, ...(ranking ? { ranking, round, belowBar } : {}), taste, flow, copy, layout, frames, chosen: null, reading,
  };
  fs.mkdirSync(FF, { recursive: true });
  for (const f of frames) if (f._result) { recordRetrieval(f._result, { frame: f.label, args: ['--no-history'] }); delete f._result; }
  writeJson(PLAN, plan);
  const dirFile = path.join(FF, 'direction.json');
  const old = readJson(dirFile, false);
  const ctx = { ...job, subject: (old && old.subject) || {} };
  if (!old || (hand && flag('force') && !job.subject)) writeJson(dirFile, directionSkeleton(ctx, frames));
  else writeJson(dirFile, { ...old, scope, mode: MODE[site], register: job.register, chosen: null, frames: frames.map((f) => (f.brief ? briefFrame(f, ctx) : f.treatment ? treatmentFrame(f, ctx) : dealtFrame(f))) });
  const sketches = [];
  if ((scope === 'L' || scope === 'XL') && !kitFirst) {
    const dir = path.join(FF, 'sketches');
    fs.mkdirSync(dir, { recursive: true });
    // The sketches get their own copy of the parts their ideas call for, bundled as one classic script, so they
    // render from disk (Chrome refuses module scripts on file://) and never point into the plugin.
    const all = [...new Set(frames.flatMap(kitIds))].filter((id) => ['moment', 'surface'].includes(INDEX.byId[id]?.kind));
    if (all.length) {
      const k = spawnSync(process.execPath, [path.join(HERE, 'kit.mjs'), 'add', ...all, '--to', path.join(FF, 'kit')], { encoding: 'utf8', cwd: ROOT });
      if (k.status !== 0) die(`kit.mjs add failed: ${(k.stderr || k.stdout).trim().split('\n')[0]}`);
    }
    for (const f of frames) {
      const p = path.join(dir, `frame-${f.label}.html`);
      const drawn = fs.existsSync(p) && /<section[^>]*data-keyframe=/.test(fs.readFileSync(p, 'utf8').replace(/<!--[\s\S]*?-->/g, ''));
      if (!drawn || flag('force')) fs.writeFileSync(p, sketchHtml(f, plan, '../kit'));   // a drawn sketch is never overwritten by a second check
      sketches.push(rel(p));
    }
  }
  if (!fs.existsSync(path.join(FF, 'gate.json')) || hand) arm(scope, job.kind);
  if (quiet) return 0;
  if (flag('json')) { console.log(JSON.stringify(plan, null, 2)); return 0; }
  for (const w of warnings) console.log(`  ? ${w.step} ${w.where}: ${w.text}`);
  printPlan(plan, sketches);
  return 0;
}

function printPlan(plan, sketches = []) {
  const L = [];
  L.push(`FORM & FORCE · ${plan.siteName}${plan.siteGuessed ? ' (guessed: say --site to change it)' : ''} · register ${plan.register} · scope ${plan.scope}${plan.kitFirst ? ' · from the kit' : ''}${plan.constraints && plan.constraints.length ? ` · ruled out: ${plan.constraints.join(', ')}` : ''}`);
  if (sayLimits(plan.limits)) L.push(`Limits set for this job: ${sayLimits(plan.limits)}`);
  L.push(`Material: ${plan.has.join(', ') || 'none'} (${plan.hasWhy})${plan.sample ? ' · nothing real supplied: sample content, labelled' : ''}`);
  for (const n of plan.notes || []) L.push(`Decided: ${n}`);
  for (const f of plan.fallbacks || []) L.push(`FELL BACK: ${f.step} was dealt from the tables after ${f.tries} tries (${f.why[0]}). Say so in the report.`);
  if (plan.belowBar) L.push(`BELOW THE BAR: no treatment passed the critic, in round ${plan.round}. Going on with the best; say so in the report.`);
  L.push(`The twin to beat (what any agent makes for this):\n  ${plan.playbook.twin.join('\n  ')}`);
  for (const f of plan.frames) {
    const t = f.treatment;
    if (t) {
      const mark = (plan.ranking || []).find((r) => r.id === t.id);
      L.push(`\n${f.label} · ${t.title || t.id} · hero: ${t.hero.kind}${mark ? ` · critic ${mark.total}/100${mark.passes ? '' : ' (below the bar)'}` : ''}`);
      L.push(`   idea      ${t.idea}`, `   rule      ${t.rule}`, `   signature ${t.signature.trigger}: ${t.signature.moment}`);
    } else if (f.brief) {
      L.push(`\nThe idea      ${f.idea}`, `   signature ${f.signature.on}: ${f.signature.moment}`);
    } else {
      L.push(`\n${f.label} · ${f.lens.name} × ${f.structure.name} × ${f.narrative.name} · lead medium ${f.medium.name}`);
      L.push(`   ask       ${f.lens.ask}`, `   structure ${f.structure.principle}`);
    }
    L.push(`   type      ${f.type.display}${f.type.text !== f.type.display ? ' / ' + f.type.text : ''}${f.type.mono && f.type.mono !== f.type.text ? ' / ' + f.type.mono : ''}: ${f.type.use}`);
    L.push(`   palette   ${f.palette.joined ? 'the project\'s own: ' : `${f.palette.strategy}, hue ${Math.round(f.palette.hue)}: `}ground ${f.palette.tokens.ground} · ink ${f.palette.tokens.ink} · accent ${f.palette.tokens.accent}${f.palette.contrast ? ` (ink/ground ${f.palette.contrast['ink/ground']}:1)` : ''}`);
    L.push(`   motion    ${f.motion.character}: ${f.motion.feel}`);
    L.push(`   kit       ${plan.kitFirst ? (plan.chosen && plan.chosen.layouts ? plan.chosen.layouts.map((x) => `${x.section} ${x.id}`).join(', ') : 'asked section by section: node foundation.mjs plan') : kitIds(f).join(', ') || 'none: nothing in it has a job here'}`);
    if (f.refs) L.push(`   study     ${f.refs.selected.map((x) => `${x.id} (${x.role} ${x.fit})`).join(' · ') || 'nothing fitted well enough'}`);
    L.push(`   imagery   ${f.imagery.how}${!t && f.imagery.owed?.pictures ? ` At least ${f.imagery.owed.pictures} pictures on the page${f.imagery.owed.lead ? ', one of them leading a screen' : ''}.` : ''}`);
  }
  if (plan.kitFirst) L.push('\nnode next.mjs prints the next step.');
  else if (plan.chosen) L.push(`\nChosen: frame ${plan.chosen.label}.`);
  else {
    const big = plan.scope === 'L' || plan.scope === 'XL', steps = [];
    if (plan.source === 'dealt') steps.push(`Fill in .ff/direction.json: the subject's facts (references/direction.md §2), and for each frame its position and device. Then node direction_check.mjs .ff/direction.json --scope ${plan.scope}`);
    if (plan.copy) steps.push('Write the words first: node copy.mjs init, then .ff/copy.json (references/writing.md), then node copy.mjs check. The sketches are drawn with them');
    if (plan.copy) steps.push('node force.mjs packet --frame <A|B|C> --stage sketch   (what to learn from the references, without their files)');
    if (big) steps.push(`Draw each sketch from nothing in ${sketches.join(', ') || '.ff/sketches/'}: the opening, the signature moment, the start of the journey. Then node sketch_board.mjs .ff/sketches/frame-*.html and choose by looking.${plan.scope === 'XL' ? ' Show the user the board.' : ''}`);
    steps.push(`node start.mjs choose <${plan.frames.map((f) => f.label).join('|')}> --css <your styles folder>/ff-tokens.css   (add --fonts <folder> to keep the typefaces in the project)`);
    steps.push(plan.flow ? 'Then the flow, before any section is built: the score, the signature alone, the storyboard (references/flow.md). node next.mjs prints each step as it comes, with what to read and run'
      : 'Add the chosen frame\'s parts (its line above), then build: the sketch is what the page is held to. Every picture as its plan says.');
    steps.push('Finish: node gate.mjs   (it runs the checks that remain, and says what is missing)');
    L.push('\nNext:', ...steps.map((s, i) => `  ${i + 1}. ${s}`));
    L.push('Plan: .ff/plan.json. Do not ask the user for what the plan already assumes; state the assumptions in the report.');
  }
  console.log(L.join('\n'));
}

// ---- committing a frame ---------------------------------------------------------------------
// The typefaces as files in the project: the stylesheets the links name, with each woff2 they point at saved beside them.
async function selfHost(links, folder) {
  const ua = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';   // the font services answer an unknown client with old formats
  fs.mkdirSync(folder, { recursive: true });
  const files = [];
  for (const link of links) {
    const res = await fetch(link, { headers: { 'user-agent': ua } });
    if (!res.ok) throw new Error(`${new URL(link).host} answered ${res.status}`);
    const css = await res.text();
    for (const m of css.matchAll(/(?:\/\*\s*([\w-]+)\s*\*\/\s*)?@font-face\s*\{([^}]+)\}/g)) {
      const get = (k) => ((new RegExp(`${k}\\s*:\\s*([^;]+)`).exec(m[2]) || [])[1] || '').trim();
      if (m[1] && !/^latin/.test(m[1])) continue;   // latin and latin-ext: the languages this site is set in are added by hand
      const url = /url\(\s*['"]?([^'")]+\.woff2[^'")]*)['"]?\s*\)/.exec(m[2]);
      if (!url) continue;
      const family = get('font-family').replace(/['"]/g, ''), weight = get('font-weight') || 'normal', style = get('font-style') || 'normal';
      const name = `${family}-${weight}-${style}${m[1] ? `-${m[1]}` : ''}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '') + '.woff2';
      const bin = await fetch(new URL(url[1], link), { headers: { 'user-agent': ua } });
      if (!bin.ok) throw new Error(`${name}: ${bin.status}`);
      fs.writeFileSync(path.join(folder, name), Buffer.from(await bin.arrayBuffer()));
      files.push({ family, src: name, weight, style, range: get('unicode-range') || null });
    }
  }
  if (!files.length) throw new Error('the font service named no woff2 files');
  return files;
}

async function choose() {
  if (!fs.existsSync(PLAN)) die(fs.existsSync(REQUEST) ? 'no plan yet: node start.mjs check-proposal writes it' : 'no plan yet: run node start.mjs "<brief>" first', 1);
  const plan = readJson(PLAN);
  const key = String(argv[1] || '').toUpperCase();
  const f = plan.frames.find((x) => x.label === key) || plan.frames[Number(key) - 1];
  if (!f) die(`no frame "${argv[1]}": choose one of ${plan.frames.map((x) => x.label).join(', ')}`);
  return commit(plan, f);
}
async function commit(plan, f) {
  f.type.files ||= []; f.motion.character ||= f.motion.action;   // a plan written by 0.5.0 has neither
  const t = f.treatment || null, signatureParts = t ? [...new Set(t.execution.filter((x) => [].concat(x.beats).includes('SIG')).flatMap((x) => x.parts || []))] : kitIds(f).slice(0, 1);
  plan.chosen = { label: f.label, at: new Date().toISOString(), ...(t ? { treatment: t.id, idea: t.idea } : {}), moments: f.kit.moments.map((k) => k.id), surfaces: f.kit.surfaces.map((k) => k.id), kit: kitIds(f), type: f.type, palette: f.palette.tokens, motion: f.motion.action, character: f.motion.character,
    pictures: f.imagery.owed || null, refs: f.refs ? f.refs.selected.map((x) => x.id) : [], ...(f.brief ? { idea: f.idea } : {}), ...(plan.was ? { css: plan.was.css, cssSha: plan.was.cssSha, fonts: plan.was.fonts, ...(plan.was.layouts ? { moments: plan.was.moments, surfaces: plan.was.surfaces, kit: plan.was.kit, layouts: plan.was.layouts } : {}) } : {}) };
  delete plan.was;
  const called = t ? t.title || t.id : f.brief ? f.idea : `${f.lens.name} × ${f.structure.name}`;
  // A folder is as good as a file name: the tokens go into it.
  const cssAt = opt('css') || plan.chosen.css || null, cssFile = cssAt && !/\.css$/i.test(cssAt) ? path.join(cssAt, 'ff-tokens.css') : cssAt;
  let hosted = null, note = null;
  const fontsAt = opt('fonts') || (plan.chosen.fonts ? path.resolve(ROOT, plan.chosen.fonts) : null);   // checked again, the typefaces stay in the project
  if (fontsAt) {
    const folder = path.resolve(fontsAt);
    try { hosted = await selfHost(f.type.links, folder); plan.chosen.fonts = rel(folder); } catch (e) { note = `fonts not downloaded (${e.message}): the tokens file links them instead`; }
  }
  // Fonts are linked from the page's head, not imported by the stylesheet: an @import is found late and delays the first text.
  const theirs = f.palette.joined ? projectLook(ROOT, { but: JOINED }).props : new Map();
  const tokensFor = (file) => {
    const base = hosted ? path.relative(path.dirname(path.resolve(file)), path.resolve(fontsAt)).split(path.sep).join('/') : '';
    const own = f.type.files.map((x) => ({ ...x, src: /^(?:https?:|\/|data:)/.test(x.src) ? x.src : path.relative(path.dirname(path.resolve(file)), path.resolve(ROOT, x.src)).split(path.sep).join('/') }));
    return `/* Form & Force tokens: ${f.brief ? comment(called) : `frame ${f.label} (${comment(called)})`}. Generated by start.mjs ${f.brief ? 'brief' : 'choose'}.
   ${hosted ? `Typefaces: ${plan.chosen.fonts}, under their own free licences (Google Fonts: OFL or Apache; Fontshare: ITF FFL).` : f.type.links.length ? `Typefaces: put these in the page's head:\n${f.type.links.map((l) => `     <link rel="stylesheet" href="${l}">`).join('\n')}` : 'Typefaces: the brand\'s own, below.'}
   Type: ${comment(f.type.use)} */
${[faceRules(own), hosted ? faceRules(hosted, base ? base + '/' : './') : ''].filter(Boolean).join('\n')}
${without(`:root {
${f.palette.joined ? joinedCss(f.palette.tokens) : paletteCss(f.palette)}
  --font-display: ${f.type.stacks.display};
  --font-text: ${f.type.stacks.text};
  --font-mono: ${f.type.stacks.mono};${f.palette.joined ? '' : `
  color-scheme: ${hexToOklch(f.palette.tokens.ground).L < 0.5 ? 'dark' : 'light'};`}
}
${f.motion.css}`, theirs)}
`;
  };
  // The brief can be checked again with the page half built. What somebody changed by hand in the tokens file is theirs: it is
  // written over only with --force, and what the brief says now is always in .ff/tokens.css.
  let kept = null;
  if (cssFile) {
    const at = path.resolve(cssFile), css = tokensFor(cssFile), mark = (t) => crypto.createHash('sha1').update(t).digest('hex').slice(0, 12), there = plan.chosen.cssSha && fs.existsSync(at) ? mark(fs.readFileSync(at, 'utf8')) : null;
    if (there && there !== plan.chosen.cssSha && !flag('force')) kept = mark(css) === plan.chosen.cssSha ? 'same' : 'moved';
    else { fs.mkdirSync(path.dirname(at), { recursive: true }); fs.writeFileSync(at, css); plan.chosen.cssSha = mark(css); }
    plan.chosen.css = rel(at);
  }
  fs.writeFileSync(path.join(FF, 'tokens.css'), tokensFor(path.join(FF, 'tokens.css')));
  writeJson(PLAN, plan);

  // The direction file names the chosen frame too; its declared structure is recorded once it has one.
  const dirFile = path.join(FF, 'direction.json'), doc = readJson(dirFile, false);
  const df = doc && (doc.frames || []).find((x) => x.label === f.label);
  if (doc) { doc.chosen = f.label; writeJson(dirFile, doc); }
  // Remembered now and not before: what was chosen is what the next project stays away from.
  const signature = df && df.signature && !String(df.signature.hero || '<').startsWith('<') ? df.signature : null;
  if (f.palette.joined) return sayCommitted();   // the look is the project's: nothing of it is remembered as ours
  const device = df && filled(df.device) ? df.device : t ? `${t.title}. ${t.idea}` : `${f.lens.name} × ${f.structure.name} (${plan.site})`;
  const hue = hexToOklch(f.palette.tokens.accent);
  const saved = commitChoice(resolveHistory(argv), {
    at: today(), project: projectId(), register: plan.register, device, ...(t ? { concept: { from: f.concept.from, hero: f.concept.hero } } : f.brief ? {} : { lens: f.lens.id, archetype: f.structure.id, narrative: f.narrative.id }),
    type: [f.type.display, f.type.text], palette: `${f.palette.strategy} ${f.palette.tokens.ground} ${f.palette.tokens.accent}`, strategy: f.palette.strategy, hue: Math.round(hue && hue.C > 0.05 ? hue.h : f.palette.hue),
    motion: f.motion.action, character: f.motion.character, signatureParts, ...(signature ? { signature } : {}),
  }, plan.dealt && plan.dealt.hand ? { ...plan.dealt.hand, draft: undefined } : null);
  return sayCommitted(saved);
  function sayCommitted(saved = null) {
  console.log(`${f.brief ? `THE BRIEF: holds. ${called}\nLook` : `Chosen: frame ${f.label}${t ? ` (${t.title || t.id})` : ''}`} · ${f.type.display} / ${f.type.text} · ${f.palette.strategy} · ${f.motion.character}`);
  console.log(`Tokens: ${cssFile && !kept ? rel(path.resolve(cssFile)) + ' and ' : ''}.ff/tokens.css (load it before your own styles; use var(--ff-ground) etc., never new hex values)`);
  if (kept) console.log(`${rel(path.resolve(cssFile))} was changed by hand and stays as it is. ${kept === 'same' ? 'Type, colour and motion are what they were.' : 'The brief says something else about type, colour or motion now: take what you want from .ff/tokens.css, or --force writes the file again.'}`);
  if (hosted) console.log(`Typefaces: ${hosted.length} files in ${plan.chosen.fonts}`);
  else if (f.type.links.length) console.log(`Typefaces, in the page's head:\n${f.type.links.map((l) => `  <link rel="stylesheet" href="${l}">`).join('\n')}`);
  if (note) console.log(`(${note})`);
  if (f.brief) return 0;
  console.log(`Kit: ${f.kit.add ? `${f.kit.add} --to <public folder>` : 'none for this frame'}`);
  if (t) console.log(`The page is held to this frame's sketch and its idea: ${t.idea}`);
  if (f.refs) {
    const remembered = rememberChoice(plan.chosen.refs, historyArgs());
    console.log(`\n${t ? stagePacket(f, 'motion') : f.refs.packet}`);
    if (remembered) console.log(`(${remembered})`);
  }
  if (saved) console.log(`(${saved})`);
  if (plan.taste) {
    const { taste } = readTaste(ROOT);
    if (taste && t && taste.treatment === t.id) rememberTaste(resolveHistory(argv), projectId(), decisionsOf({ taste, frame: f }));
    else if (plan.copy) console.log(`The taste brief and the words were written for ${taste ? taste.treatment : 'nothing'}: node taste.mjs init --treatment ${t ? t.id : 'T1'}, answer again what no longer holds, node taste.mjs check, then node copy.mjs init and check`);
    else console.log(`The taste brief was written for ${taste ? taste.treatment : 'nothing'}: node taste.mjs init --treatment ${t ? t.id : 'T1'}, answer again what no longer holds, then node taste.mjs check`);
  }
  if (plan.flow) console.log('Next, before any section is built: node flow.mjs init (references/flow.md). Three shapes for the page, one chosen cold; then the signature, alone.');
  return 0;
  }
}
// What the kit calls its colours, said in the project's own.
function joinedCss(t) {
  const mix = (a, b, n) => `color-mix(in oklab, ${a} ${n}%, ${b})`, all = { ground: t.ground, surface: t.surface || mix(t.ground, t.ink, 95), ink: t.ink, muted: t.muted || mix(t.ink, t.ground, 68), line: t.line || mix(t.ink, t.ground, 26), accent: t.accent, 'accent-text': t['accent-text'] || t.accent, 'on-accent': t['on-accent'] || t.ground };
  return [...Object.entries(all).map(([k, v]) => `  --ff-${k}: ${v};`), '  --ff-c1: var(--ff-ground);', '  --ff-c2: var(--ff-accent);', '  --ff-c3: var(--ff-ink);', '  --ff-c4: var(--ff-surface);'].join('\n');
}

function sites() {
  for (const [id, s] of Object.entries(SITES)) console.log(`${id.padEnd(13)} ${s.register.padEnd(11)} ${s.name}: ${s.expect[0]}`);
  return 0;
}

function main() {
  const cmd = argv[0], wrong = optionError(argv, { values: ['benchmark', 'brand', 'css', 'fonts', 'frames', 'has', 'history', 'limits', 'register', 'scope', 'seed', 'site'], flags: ['deal', 'explore', 'force', 'json', 'no-gate', 'no-history'] });
  if (wrong) die(wrong);
  if (!cmd || ['-h', '--help', 'help'].includes(cmd)) {
    const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
    console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    return cmd ? 0 : 2;
  }
  if (cmd === 'choose') return choose();
  if (cmd === 'brief') return brief();
  if (cmd === 'check-proposal') return checkProposal();
  if (cmd === 'sites') return sites();
  if (cmd === 'show') {
    if (!fs.existsSync(PLAN) && !fs.existsSync(REQUEST)) die('no plan yet', 1);
    if (!fs.existsSync(PLAN)) { const req = readJson(REQUEST); if (flag('json')) console.log(JSON.stringify(req, null, 2)); else if (req.kitFirst) printBegin(req); else printRequest(req); return 0; }
    const plan = readJson(PLAN);
    if (flag('json')) console.log(JSON.stringify(plan, null, 2)); else printPlan(plan);
    return 0;
  }
  // A mistyped command ("chose A") must not open a job with itself as the brief.
  const said = argv.slice(0, (argv.findIndex((a) => a.startsWith('--')) + 1 || argv.length + 1) - 1);
  if (/^[a-z-]+$/.test(cmd) && said.join(' ').split(/\s+/).length < 3) die(`"${cmd}" is not a command (brief, choose, check-proposal, show, sites, help), and one word is not a brief. Give the brief in quotes: node start.mjs "Make me a portfolio website."`);
  return startJob();
}

if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) process.exit(await main());
