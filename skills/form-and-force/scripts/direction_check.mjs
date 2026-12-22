#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Check a direction before anything is sketched. Reads the direction file
// (.ff/direction.json: the subject model, the twin and the frames of a dealt
// hand, each declared in words and as a structure) and rejects what would waste
// a sketch: a device with no fact behind it, a mood instead of a rule, a frame
// that is the twin with a new skin, two frames that are one composition, a
// medium the project does not have, a device worn as a costume over every
// section, or a structure your recent projects used.
//
// A frame that grew from a treatment (it names one in "treatment") holds no dealt
// cards: the idea, its spread and its execution are checked by concept_check.mjs,
// and here it is held to the rest: facts, position, structure, spend, restraint.
//
// Usage:
//   node direction_check.mjs [.ff/direction.json] [--scope S|M|L|XL] [--json]
//                            [--history <file> | --no-history]
//   node direction_check.mjs template      print a blank direction file to fill in
//
// It checks what can be checked in a plan. Whether a frame is any good is
// decided later, by looking at it on the board (references/direction.md §8).
// Exit: 0 PASS (every frame may be sketched), 1 FAIL (at least one frame must be
// answered again; the report says which and why), 2 usage or unreadable input.
// Zero dependencies; Node 18+. Reads only the file it is given and the history.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HERO_KINDS, LEAD_MEDIA, SECTION_KINDS, compareSignatures } from './design_facts.mjs';
import { historyFile, loadHistory, otherSignatures, projectId } from './history.mjs';
import { record } from './evidence.mjs';
import { SHAPES, optionError, shapeError } from './input.mjs';
import { FACT_KINDS as KINDS } from './concept.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DECK = JSON.parse(fs.readFileSync(path.join(HERE, 'deck.json'), 'utf8'));
const argv = process.argv.slice(2);
const opt = (name) => { const i = argv.indexOf('--' + name); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null; };
const die = (msg) => { console.error('direction_check: ' + msg); process.exit(2); };

// The kinds of fact a subject is read for (references/direction.md §2).
const FACT_KINDS = Object.keys(KINDS);
const ASPECTS = ['grid', 'type', 'colour', 'image', 'motion', 'interaction', 'navigation', 'copy'];
// Which measurable lead (design_facts.mjs) each dealt medium can produce.
const MEDIUM_LEADS = { type: ['type'], drawing: ['drawing'], generative: ['canvas', 'drawing'], interface: ['interface', 'type', 'drawing', 'image'],
  data: ['drawing', 'type', 'canvas', 'interface'], photo: ['image'], object: ['image', 'canvas', 'drawing'], footage: ['film'] };
const SCOPES = { S: { facts: 0, kinds: 0, frames: 0, expect: 0 }, M: { facts: 8, kinds: 4, frames: 2, expect: 2 }, L: { facts: 15, kinds: 6, frames: 2, expect: 3 }, XL: { facts: 15, kinds: 6, frames: 3, expect: 3 } };
const REGISTERS = ['quiet', 'composed', 'expressive', 'radical'];
// How much of the page a register usually spends its device on (direction.md §3). Past it is a
// warning, never a failure: the failure is spending it everywhere, outside Radical.
const SPEND_USUAL = { quiet: 0.25, composed: 0.5, expressive: 0.75 };
// Words that describe a feeling rather than a rule. A device made only of them is a mood (direction.md §6).
const MOOD = /\b(premium|modern|clean|sleek|bold|elegant|minimal(?:ist)?|cinematic|editorial|vibrant|playful|sophisticated|luxurious|fresh|timeless|calm|warm|immersive|dynamic|stunning|beautiful|feel|vibe|aesthetic|look|style|energy|mood)\b/gi;
const STYLE_ONLY = /^(?:[\s,.;:-]|\b(?:a|an|the|and|or|with|in|of|its|colou?r|palette|font|typeface|serif|sans|gradient|dark|light|black|white|red|blue|green|violet|purple|orange|yellow|grey|gray|accent|tone|shade|warm|cool)\b)+$/i;

const TEMPLATE = {
  version: 1,
  project: '<name>',
  scope: 'L',
  mode: '<id from route.mjs modes>',
  register: 'quiet | composed | expressive | radical',
  subject: {
    audience: '<who comes, and what they already know>',
    primaryAction: '<the one thing the visitor should be able to do>',
    differentiator: 'F1',
    facts: [{ id: 'F1', kind: FACT_KINDS.join('|'), text: '<a concrete fact: "each batch rests eleven days">', source: '<where it came from>', status: 'fact | assumption | unknown' }],
    truth: [{ proof: '<customer quotes, sourced numbers, screenshots, photographs>', exists: false, slot: '<the labelled slot used instead>' }],
    material: ['photo', 'ui', 'data', 'object', 'video'],
    expectations: [{ what: '<what visitors of this kind of site expect: "a findable list of the work">', keep: true, why: '<why the page keeps it, or the subject\'s reason to bend it>' }],
  },
  twin: {
    lines: ['Structure:', 'Type:', 'Palette:', 'Imagery:', 'Motion:'],
    signature: { hero: Object.keys(HERO_KINDS).filter((k) => k !== 'unknown').join('|'), lead: LEAD_MEDIA.join('|'), alignment: 'centred|single-axis|multi-axis', sequence: ['hero', 'card-row', 'quote', 'cta'] },
  },
  frames: [{
    label: 'A', lens: '<lens id from the hand>', structure: '<structure id>', medium: '<medium id>', narrative: '<narrative id>',
    position: '<what we hold true that a rival would not say>',
    device: '<fact>, therefore <a rule you could see in a screenshot>',
    facts: ['F1'], firstOrder: '<the obvious skin you rejected>',
    thumbnail: '<what makes it recognisable at 200 px among ten competitors: not a colour or a font>',
    focal: '<what the eye lands on first>', hierarchy: ['<first>', '<second>', '<third>'],
    interaction: '<the visitor\'s verb and its object>', scroll: '<what scrolling does>',
    signature: { hero: '<kind>', heroMedia: 'left|right|above|below|behind|none', lead: '<lead>', alignment: '<alignment>', sequence: Object.keys(SECTION_KINDS).slice(0, 5) },
    extends: Object.fromEntries(ASPECTS.map((a) => [a, '<how the device shapes it, or leave empty>'])),
    forbids: ['<a tempting thing this device rules out>'],
    spend: ['<section kinds from signature.sequence where the device is at full strength>'],
    restraint: ['<what this frame keeps conventional on purpose>'],
    sketch: '.ff/frames/a.html',
  }],
  chosen: null,
  board: '.ff/board/board.json',
  justified: { '<slop_scan or template id>': '<why this project needs it, 20 characters or more>' },
};

if (argv[0] === 'template') { console.log(JSON.stringify(TEMPLATE, null, 2)); process.exit(0); }
if (argv.includes('--help') || argv.includes('-h')) {
  const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
  console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(0);
}
{ const wrong = optionError(argv, { values: ['scope', 'history'], flags: ['json', 'no-history'] }); if (wrong) die(wrong); }
const file = argv.find((a, i) => !a.startsWith('--') && !['--scope', '--history'].includes(argv[i - 1])) || '.ff/direction.json';
let doc;
try { doc = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { die(`cannot read ${file} (${e.code || e.message}). Start from: direction_check.mjs template > ${file}`); }
if (!doc || typeof doc !== 'object' || Array.isArray(doc)) die(`${file} is not a direction file (a JSON object). Start from: direction_check.mjs template > ${file}`);

{ const bent = shapeError(doc, SHAPES.direction); if (bent) die(`${file}: ${bent}`); }
const scope = (opt('scope') || doc.scope || 'L').toUpperCase();
if (!SCOPES[scope]) die('--scope takes S, M, L or XL');
const need = SCOPES[scope];
const register = String(doc.register || '').trim().toLowerCase();
const issues = [];   // { where, level: 'fail' | 'warn', text }
const fail = (where, text) => issues.push({ where, level: 'fail', text });
const warn = (where, text) => issues.push({ where, level: 'warn', text });
const words = (t) => (String(t || '').match(/[\p{L}\p{N}]+/gu) || []);
const filled = (v) => typeof v === 'string' && v.trim().length > 0 && !/^<.*>$/.test(v.trim());

// ---- the subject ----
const subject = doc.subject || {};
const facts = Array.isArray(subject.facts) ? subject.facts : [];
const byId = new Map(facts.map((f) => [f.id, f]));
if (scope !== 'S') {
  if (byId.size !== facts.length) fail('subject', 'two facts share an id');
  const real = facts.filter((f) => f.status === 'fact');
  // A one-line brief leaves much to assume. Assumptions count, marked as such, as long as half of what the idea stands on is true.
  const usable = facts.filter((f) => f.status === 'fact' || f.status === 'assumption'), least = Math.ceil(need.facts / 2);
  if (usable.length < need.facts) fail('subject', `${usable.length} facts and assumptions; ${scope} work needs ${need.facts} or more. Read the subject again (references/direction.md §2): weak frames usually mean thin facts.`);
  else if (real.length < least) fail('subject', `only ${real.length} of ${usable.length} have status "fact"; at least ${least} must be true and checkable. The trade itself has facts (how the work is done, its units, its rules) even when the brief gives none.`);
  const kinds = new Set(real.map((f) => f.kind).filter((k) => FACT_KINDS.includes(k)));
  if (kinds.size < need.kinds) fail('subject', `facts come from ${kinds.size} kind(s) of source (${[...kinds].join(', ') || 'none'}); ${scope} work needs ${need.kinds}. Untouched: ${FACT_KINDS.filter((k) => !kinds.has(k)).join(', ')}.`);
  for (const f of facts) {
    if (!['fact', 'assumption', 'unknown'].includes(f.status)) fail(`fact ${f.id}`, 'status must be fact, assumption or unknown, so a guess is never mistaken for a fact');
    if (f.status === 'fact' && words(f.text).length < 4) warn(`fact ${f.id}`, `"${f.text}" is too short to be concrete. "They value quality" is not a fact; "each batch rests eleven days" is.`);
    if (f.status === 'fact' && !filled(f.source)) warn(`fact ${f.id}`, 'no source: say where it came from (the brief, the site, the product, the client)');
  }
  if (!Array.isArray(subject.truth) || !subject.truth.length) fail('subject', 'no truth inventory: list which proof exists and which becomes a labelled slot');
  if (!filled(subject.primaryAction)) warn('subject', 'no primary action: what must the visitor be able to do?');
  if (subject.differentiator && !byId.has(subject.differentiator)) fail('subject', `the differentiator points at ${subject.differentiator}, which is not a fact id`);
  if (!REGISTERS.includes(register)) fail('register', `"${doc.register ?? ''}" is not quiet, composed, expressive or radical: the register decides how far the device may go (references/direction.md §3)`);
  // What the visitor expects from this kind of site, kept or bent with a reason (direction.md §3).
  const named = (Array.isArray(subject.expectations) ? subject.expectations : []).filter((e) => e && filled(e.what));
  if (named.length < need.expect) fail('subject', `${named.length} visitor expectation(s) written; ${scope} work names ${need.expect} or more, each kept or bent with a reason (references/direction.md §3). Start from the mode's "Keep convention" line.`);
  for (const e of named) {
    if (typeof e.keep !== 'boolean') fail(`expectation "${e.what}"`, 'say whether the page keeps it (keep: true) or bends it (keep: false)');
    else if (!filled(e.why)) fail(`expectation "${e.what}"`, `no reason: say why the page ${e.keep ? 'keeps' : 'bends'} it`);
  }
  if (named.length && !named.some((e) => e.keep === true)) {
    if (register === 'radical') warn('subject', 'every expectation is bent: a Radical page still keeps an escape hatch, a plain route to the same content');
    else fail('subject', 'every expectation is bent: the visitor has nothing to stand on. Keep what their task depends on.');
  }
}
const material = Array.isArray(subject.material) ? subject.material : [];

// ---- signatures as declared ----
function checkSignature(where, sig, strict) {
  if (!sig || typeof sig !== 'object') { fail(where, 'no declared structure (signature): name the opening, the lead medium and the sections, so frames can be compared before they are drawn'); return false; }
  let ok = true;
  if (!HERO_KINDS[sig.hero] || sig.hero === 'unknown') { fail(where, `signature.hero "${sig.hero}" is not one of: ${Object.keys(HERO_KINDS).filter((k) => k !== 'unknown').join(', ')}`); ok = false; }
  if (!LEAD_MEDIA.includes(sig.lead)) { fail(where, `signature.lead "${sig.lead}" is not one of: ${LEAD_MEDIA.join(', ')}`); ok = false; }
  const seq = Array.isArray(sig.sequence) ? sig.sequence : [];
  const bad = seq.filter((k) => !SECTION_KINDS[k]);
  if (bad.length) { fail(where, `unknown section kinds: ${bad.join(', ')} (use: ${Object.keys(SECTION_KINDS).join(', ')})`); ok = false; }
  if (strict && seq.length < 4) { fail(where, `the section sequence has ${seq.length} entries; declare at least four so the page beyond the first screen is planned`); ok = false; }
  return ok;
}

const twin = doc.twin || {};
const twinOk = scope === 'S' || checkSignature('twin', twin.signature, false);
const lineFilled = (l) => filled(l) && filled(String(l).replace(/^\s*(?:structure|type|palette|imagery|motion)\s*:\s*/i, ''));
if (scope !== 'S' && (!Array.isArray(twin.lines) || twin.lines.filter(lineFilled).length < 5)) fail('twin', 'write the twin in five lines (structure, type, palette, imagery, motion) before the hand is dealt: it is the benchmark (references/direction.md §4)');

// ---- frames ----
const frames = Array.isArray(doc.frames) ? doc.frames : [];
if (scope !== 'S' && frames.length < need.frames) fail('hand', `${frames.length} frame(s); ${scope} work sketches ${need.frames} or more`);
const lensOf = (id) => DECK.lenses.find((x) => x.id === id);
const structOf = (id) => DECK.archetypes.find((x) => x.id === id);
const narrOf = (id) => (DECK.narratives || []).find((x) => x.id === id);
const mediumOf = (id) => DECK.media.find((x) => x.id === id);
const report = [];
for (const f of frames) {
  const where = `frame ${f.label || '?'}`;
  const before = issues.filter((i) => i.level === 'fail').length;
  const lens = lensOf(f.lens), st = structOf(f.structure || f.archetype), med = mediumOf(f.medium), nar = narrOf(f.narrative);
  const idea = filled(f.treatment);
  if (idea && !filled(f.move)) fail(where, 'no "move": which question did this idea answer (concepts.json, the seed\'s "from")?');
  if (!idea && !lens) fail(where, `lens "${f.lens}" is not in the deck`);
  if (!idea && !st) fail(where, `structure "${f.structure || f.archetype}" is not in the deck`);
  if (!idea && !med) fail(where, `medium "${f.medium}" is not in the deck`);
  if (f.narrative && !nar) fail(where, `narrative "${f.narrative}" is not in the deck`);
  if (!idea && !f.narrative && (scope === 'L' || scope === 'XL')) fail(where, 'no narrative: how does the page unfold after the first screen? Deal one (deal.mjs hand) or swap it with a reason');
  if (med) {
    const missing = med.needs.filter((x) => !material.includes(x));
    if (missing.length) fail(where, `the medium "${med.id}" needs ${missing.join(', ')}, which the project does not have (subject.material). A direction that depends on assets nobody has is not a direction.`);
  }
  // Position and device: a rule, from a fact.
  if (!filled(f.position)) fail(where, 'no position: one sentence a competitor would not say, that excludes something');
  const device = String(f.device || '');
  if (!/\btherefore\b/i.test(device)) fail(where, 'the device is not written as "<fact>, therefore <rule>" (references/direction.md §6)');
  const content = words(device).filter((w) => w.length > 3);
  const moods = device.match(MOOD) || [];
  if (content.length && moods.length / content.length >= 0.3) fail(where, `the device leans on mood words (${[...new Set(moods.map((m) => m.toLowerCase()))].join(', ')}). A mood is not a device: name a relation between a fact and a form.`);
  const cited = (Array.isArray(f.facts) ? f.facts : []).map((id) => byId.get(id));
  if (!cited.length) fail(where, 'the device cites no fact. No fact, no answer.');
  else if (cited.some((c) => !c)) fail(where, `cites a fact id that does not exist (${f.facts.filter((id) => !byId.has(id)).join(', ')})`);
  else if (!cited.some((c) => c.status === 'fact')) {
    if (idea && cited.some((c) => c.status === 'assumption')) warn(where, 'the idea rests on an assumption: say so to the user, in one line, with what would change if it is wrong');
    else fail(where, 'every fact it cites is an assumption or unknown: the device rests on a guess');
  }
  if (!filled(f.firstOrder)) fail(where, 'no first-order answer recorded: write the obvious skin you rejected, then show the frame climbed past it');
  // The four tests of direction.md §7, as far as a plan can show them.
  if (!filled(f.thumbnail)) fail(where, 'thumbnail test: what would make this frame recognisable at 200 px among ten competitors?');
  else if (STYLE_ONLY.test(f.thumbnail)) fail(where, `thumbnail test: "${f.thumbnail}" is a colour or a typeface. That is not a structure.`);
  const ext = Object.entries(f.extends || {}).filter(([k, v]) => ASPECTS.includes(k) && filled(v)).map(([k]) => k);
  if (!idea && ext.length < 4) fail(where, `extension test: the device shapes ${ext.length} of grid, type, colour, image, motion, interaction, navigation and copy (${ext.join(', ') || 'none'}); it needs four, or it is a hero treatment`);
  const forbids = (Array.isArray(f.forbids) ? f.forbids : []).filter(filled);
  if (!forbids.length) fail(where, 'exclusion test: the device forbids nothing');
  if (!filled(f.focal)) fail(where, 'no focal point: what does the eye land on first?');
  if ((Array.isArray(f.hierarchy) ? f.hierarchy.filter(filled) : []).length < (scope === 'M' ? 2 : 3)) fail(where, 'name the first, second and third things read');
  if (!filled(f.interaction)) warn(where, 'no interaction named: what does the visitor do here, and to what?');
  const sigOk = checkSignature(where, f.signature, scope === 'L' || scope === 'XL');
  // Where the device is spent, and what stays conventional (direction.md §3).
  let spent = null;
  if (scope !== 'S') {
    if (!(Array.isArray(f.restraint) ? f.restraint : []).some(filled)) {
      if (register === 'radical') warn(where, 'keeps nothing conventional: fine for Radical, with an escape hatch (a plain route to the same content)');
      else fail(where, 'no restraint: name what this frame keeps conventional on purpose (the navigation, the primary action, contact, the reading text), so the device has a ground to stand on');
    }
    const seq = sigOk ? f.signature.sequence : [];
    const spend = (Array.isArray(f.spend) ? f.spend : []).filter(filled);
    if (!spend.length) { if (scope === 'L' || scope === 'XL') fail(where, 'no spend: name the sections, by kind from the declared sequence, where the device is at full strength'); }
    else if (sigOk) {
      const stray = spend.filter((k) => !seq.includes(k));
      if (stray.length) fail(where, `spend names ${stray.join(', ')}, which the declared sequence (${seq.join(', ')}) does not contain`);
      const n = seq.filter((k) => spend.includes(k)).length;
      spent = `${n}/${seq.length}`;
      if (n === seq.length && seq.length > 1 && register !== 'radical') fail(where, `the device is at full strength in every section (${spent}): a lens has become a costume. Spend it where the subject's own material is and let the rest carry it as a trace (references/direction.md §3).`);
      else if (SPEND_USUAL[register] && n / seq.length > SPEND_USUAL[register]) warn(where, `the device is at full strength in ${spent} sections, more than a ${register} page usually spends. Keep it only if each of them earns it.`);
    }
  }
  if (sigOk && med && !MEDIUM_LEADS[med.id].includes(f.signature.lead)) fail(where, `the declared lead "${f.signature.lead}" cannot come from the dealt medium "${med.id}" (it produces ${MEDIUM_LEADS[med.id].join(' or ')})`);
  if (sigOk && twinOk && twin.signature) {
    const c = compareSignatures(f.signature, twin.signature);
    if (c && c.similarity >= 0.7) fail(where, `this frame is the twin with a new skin (similarity ${c.similarity}): it shares ${c.shared.join('; ')}. Change what the page is organised as, not how it is finished.`);
  }
  report.push({ label: f.label, ok: issues.filter((i) => i.level === 'fail').length === before, ...(idea ? { treatment: f.treatment, move: f.move } : {}), lens: f.lens, structure: f.structure || f.archetype, narrative: f.narrative || null, spent });
}

// Frames in one hand must differ: by family (as dealt) and as declared structures.
const famDup = (get, what) => {
  const seen = new Map();
  for (const f of frames) { const fam = get(f); if (!fam) continue; if (seen.has(fam)) fail(`frames ${seen.get(fam)} and ${f.label}`, `share the ${what} family "${fam}": the dealer never does that, so a card was changed by hand`); else seen.set(fam, f.label); }
};
famDup((f) => lensOf(f.lens)?.family, 'lens');
famDup((f) => structOf(f.structure || f.archetype)?.family, 'structure');
famDup((f) => narrOf(f.narrative)?.family, 'narrative');
const asked = new Map();
for (const f of frames) if (filled(f.treatment) && filled(f.move)) { if (asked.has(f.move)) fail(`frames ${asked.get(f.move)} and ${f.label}`, `answer the same question (${f.move}): three treatments are three different thoughts`); else asked.set(f.move, f.label); }
const pairs = [];
for (let i = 0; i < frames.length; i++) for (let j = i + 1; j < frames.length; j++) {
  const a = frames[i], b = frames[j];
  const c = compareSignatures(a.signature, b.signature);
  if (!c || c.similarity === null) continue;
  pairs.push({ pair: `${a.label}/${b.label}`, similarity: c.similarity, shared: c.shared });
  if (c.similarity >= 0.75) fail(`frames ${a.label} and ${b.label}`, `are one structural argument (similarity ${c.similarity}): ${c.shared.join('; ')}. Three directions are not three colour schemes; answer one of them again.`);
  else if (c.similarity >= 0.6) warn(`frames ${a.label} and ${b.label}`, `are close (similarity ${c.similarity}): ${c.shared.join('; ')}`);
}

// History: structures recent projects were planned or built with.
const hfile = historyFile(argv);
const others = otherSignatures(loadHistory(hfile), projectId());
const echoes = [];
for (const f of frames) for (const o of others) {
  const c = compareSignatures(f.signature, o.signature);
  if (c && c.similarity >= 0.8) { echoes.push({ frame: f.label, at: o.at, kind: o.kind, similarity: c.similarity }); warn(`frame ${f.label}`, `repeats the structure your ${o.at} project was ${o.kind} with (similarity ${c.similarity}: ${c.shared.slice(0, 3).join('; ')}). Choose it again only on purpose.`); }
}

// The choice, once made, stands on a board.
if (doc.chosen) {
  if (!frames.some((f) => f.label === doc.chosen)) fail('chosen', `"${doc.chosen}" is not a frame label`);
  const boardPath = doc.board ? [path.resolve(doc.board), path.resolve(path.dirname(file), doc.board)].find((p) => fs.existsSync(p)) : null;
  if (!boardPath) warn('chosen', 'a frame is chosen and no board was found: a direction is chosen by looking at rendered sketches (sketch_board.mjs), not from this file');
  else {
    try {
      const board = JSON.parse(fs.readFileSync(boardPath, 'utf8'));
      for (const p of board.pairs || []) if (p.tooClose) fail('board', `the board measured ${p.pair} as the same composition with different content: one of them did not obey its cards. Resketch it before choosing.`);
    } catch { warn('board', `${boardPath} is not a board.json written by sketch_board.mjs`); }
  }
}
for (const [id, why] of Object.entries(doc.justified || {})) if (!filled(why) || why.trim().length < 20) fail(`justified ${id}`, 'a justification needs a reason specific to this project (20 characters or more; references/floor.md §10)');

const fails = issues.filter((i) => i.level === 'fail');
const ready = report.filter((r) => r.ok).map((r) => r.label);
const status = fails.length ? 'FAIL' : 'PASS';
const next = !fails.length ? `every frame may be sketched${doc.chosen ? '' : '; then board them and choose by looking'}`
  : !ready.length && frames.length ? 'no frame survives: answer the lenses again from the facts, or deal a new hand. Do not sketch the least bad one.'
    : `sketch ${ready.join(', ') || 'nothing yet'}; answer the failing frames again before sketching them`;
const out = { status, file, scope, frames: report, pairs, history: { file: hfile, echoes }, issues, next };
if (argv.includes('--json')) console.log(JSON.stringify(out, null, 2));
else {
  console.log(`direction_check: ${file} · scope ${scope} · ${facts.filter((f) => f.status === 'fact').length} facts · ${frames.length} frame(s)`);
  for (const r of report) console.log(`  ${r.ok ? 'ok  ' : 'FAIL'} frame ${r.label}  ${[r.treatment, r.move, r.lens, r.structure, r.narrative].filter(Boolean).join(' · ')}${r.spent ? `  · device spent in ${r.spent} sections` : ''}`);
  for (const p of pairs) console.log(`  ${p.pair}: structural similarity ${p.similarity}`);
  for (const i of issues) console.log(`  ${i.level === 'fail' ? '!' : '?'} ${i.where}: ${i.text}`);
  console.log(`DIRECTION: ${status}. ${next}`);
}
record('direction check', { file, scope, pass: !fails.length, fails: fails.length });
process.exit(fails.length ? 1 : 0);
