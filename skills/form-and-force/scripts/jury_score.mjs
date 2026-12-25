#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Score a jury and decide the verdict from it. Reads the jury's record
// (.ff/jury.json: who judged, what evidence they saw, the cold read, the twin
// test, a band and points for each of ten dimensions with evidence, the
// disqualifiers and the findings) and checks it before it adds anything up:
//   - the judge is not the builder defending its own rationale;
//   - the evidence covers the page: the required widths, the whole page, its
//     states, reduced motion, the floor, the uniqueness gate and the
//     interaction check;
//   - every mark points at evidence, and its points sit inside the band named
//     in words (the words are the judgement; the number only encodes it);
//   - the marks do not contradict the measured evidence or the twin test;
//   - no vague finding ("make it more premium") is accepted.
// Beside the ten dimensions it shows what the taste review's three jurors marked (review.mjs), and from the same marks
// how the page was made: material, response, hand-offs, signature and finish. A page whose taste did not pass cannot SHIP.
// Then it computes the total, applies the thresholds and the disqualifiers, and
// derives the verdict: SHIP, REFINE, REWORK or REDIRECT. A juror may be stricter
// than the computed verdict, never more lenient.
//
// Usage:
//   node jury_score.mjs [.ff/jury.json] [--previous <earlier jury.json>] [--json]
//   node jury_score.mjs template [--scope M|L|XL|review]   a blank record to fill in
//   node jury_score.mjs rubric [--json]                    the rubric, thresholds and disqualifiers
//
// Exit: 0 SHIP · 1 REFINE, REWORK or REDIRECT · 2 the record is invalid or
// unreadable · 3 BLOCKED (no rendered evidence: the verdict is provisional).
// The thresholds were set before any calibration on real projects; see
// references/jury.md §6. Zero dependencies; Node 18+.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { latest, loadEvidence, record } from './evidence.mjs';
import { optionError } from './input.mjs';
import { limitsFor } from './limits.mjs';

// Version 3 of the rubric (references/jury.md §6). Version 1 had eight dimensions led by originality at 20
// points. Version 2 had nine and no mark for the idea, so a well-made page without one could ship. Records
// marked on either are refused with a pointer to this one.
const RUBRIC_VERSION = 3;
const RUBRIC = [
  { id: 'concept', name: 'Concept', weight: 14, min: 10, asks: 'One big idea that comes from this brand and could not run for a competitor; seen on the first screen, paid off in a signature moment, carried through the page, and quiet where it should be' },
  { id: 'art-direction', name: 'Art direction and visual impact', weight: 12, min: 9, asks: 'One concept held across image, type, colour, space and story, with the force to be remembered: a first screen and a peak that land' },
  { id: 'composition', name: 'Composition and layout quality', weight: 12, min: 9, asks: 'Hierarchy, balance, rhythm, grid and space; sections composed for their content and varied within one system; the whole page as considered as its first screen' },
  { id: 'motion', name: 'Motion and transitions', weight: 14, min: 10, asks: 'A motion system with a character: entrances, scroll, feedback and transitions choreographed by role, every trigger firing, interruptible, reduced motion designed, smooth' },
  { id: 'imagery', name: 'Imagery and media direction', weight: 11, min: null, asks: 'Media chosen and directed for this subject: what each image says, its crop and focal point, its relation to the type, its sequence; real, lawful, sharp and in proportion' },
  { id: 'components', name: 'Component and interaction craftsmanship', weight: 11, min: 8, asks: 'Components that work completely (every state, keyboard, touch, focus, interruption, clean-up) and are built visually for this project, not pasted from a library' },
  { id: 'specificity', name: 'Subject specificity and site coherence', weight: 8, min: 6, asks: 'The subject communicated with real content and accurate claims; decisions connect to its facts; the conventions the visitor needs are kept; it could not be another company\'s site' },
  { id: 'typography', name: 'Typography and hierarchy', weight: 6, min: null, asks: 'Suitable faces, clear roles, display and text contrast, proportion, readability, precise setting' },
  { id: 'originality', name: 'Originality and distinctiveness', weight: 4, min: null, asks: 'A composition of its own, structurally different from the category template and from earlier work, distinctive where the subject earns it' },
  { id: 'finish', name: 'Responsive, accessible and technical finish', weight: 8, min: null, asks: 'Precision at every width and state, accessible beyond the floor, fast, no rendered defects, nothing unfinished' },
];
const PASS_TOTAL = 86;
// A band is the judgement in words; the points encode it. Shares of the dimension's weight.
const BANDS = [
  { id: 'weak', below: 0.5, means: 'something is wrong, or it is absent' },
  { id: 'competent', below: 0.7, means: 'nothing wrong and nothing notable: the mark the twin would get' },
  { id: 'strong', below: 0.85, means: 'a clear decision, carried well' },
  { id: 'distinguished', below: 0.95, means: 'a decision a strong studio would be proud of, carried everywhere' },
  { id: 'exceptional', below: 1.0001, means: 'rare: if more than two dimensions are here, mark them again more slowly' },
];
// Any one of these, unresolved, prevents SHIP. `level` says where the work goes back to.
const DISQUALIFIERS = [
  ['broken-functionality', 'execution', 'Broken core functionality'],
  ['responsive-failure', 'execution', 'A major responsive failure'],
  ['unusable-navigation', 'execution', 'Navigation that cannot be used'],
  ['accessibility-defect', 'execution', 'A serious accessibility defect'],
  ['fabricated-claims', 'execution', 'Fabricated product claims'],
  ['fake-proof', 'execution', 'Fake testimonials, logos, people or statistics'],
  ['dead-interactions', 'execution', 'Advertised interactions that do nothing'],
  ['broken-animation-states', 'execution', 'Animation that leaves content hidden, stuck or broken'],
  ['layout-defects', 'execution', 'Severe layout defects'],
  ['visual-inconsistency', 'system', 'Major visual inconsistency'],
  ['unfinished-sections', 'system', 'Unfinished or empty sections'],
  ['missing-content', 'system', 'Essential product content missing'],
  ['direction-mismatch', 'system', 'A major mismatch between the chosen direction and the build'],
  ['unrelated-imagery', 'system', 'Imagery that does not belong to this brand'],
  ['generic-template', 'concept', 'Generic template output with no project-specific reason'],
  ['swappable-concept', 'concept', 'A swappable concept: it would work as well with a competitor\'s name on it'],
];
const VERDICTS = ['SHIP', 'REFINE', 'REWORK', 'REDIRECT'];
const ROUNDS = { M: 1, L: 2, XL: 3, REVIEW: 1 };
const WIDTHS = { M: [1440, 390], L: [1440, 1280, 1024, 768, 390], XL: [1440, 1280, 1024, 768, 390], REVIEW: [1440, 1024, 390] };
// The same sizes as audit_page.mjs --viewports jury, so the template names what the audit produced.
const SIZE = { 1440: '1440x900', 1280: '1280x800', 1024: '1024x768', 768: '768x1024', 390: '390x844' };
const VAGUE = /\b(more premium|premium feel|improve the (?:aesthetics?|design|look|spacing|layout)|(?:add|needs?|more) (?:some )?personality|more modern|(?:needs?|more|some|extra) polish|feels? (?:generic|off|flat|bland)|looks? (?:nice|good|great|clean|fine)|make it pop|elevate (?:it|the design)|more (?:visual )?interest)\b/i;
// Evidence points at something a reader can open: a file, a width, a screen, a strip, a measured fact.
const POINTS_AT = /\.(?:jpg|jpeg|png|webp|json|html)\b|\b\d{3,4}(?:x\d{3,4})?\b|\bscreen \d|\bstrip\b|\bflatplan\b|\bsheet\b|\bboard\b|\breport\b|\bfacts?\b|\bsignature\b|\bfocus walk\b|\bkeyboard\b|\breduced\b|\binteraction check\b/i;
// A components mark of strong or more cites what was operated, not only what was seen.
const OPERATED = /interaction|keyboard|focus|touch|\bstates?\b|escape|probe/i;
// What the interaction check failing must become, unless its plan was wrong (then fix the plan and run it again).
const INTERACTION_DQ = ['dead-interactions', 'broken-animation-states', 'broken-functionality', 'unusable-navigation', 'accessibility-defect'];

const argv = process.argv.slice(2);
const opt = (name) => { const i = argv.indexOf('--' + name); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null; };
const die = (msg) => { console.error('jury_score: ' + msg); process.exit(2); };
const bandOf = (share) => BANDS.find((b) => share < b.below).id;

{ const wrong = optionError(argv, argv[0] === 'template' ? { values: ['scope'], flags: [] } : { values: ['previous'], flags: ['json'] }); if (wrong) die(wrong); }
if (argv[0] === 'rubric') {
  if (argv.includes('--json')) console.log(JSON.stringify({ version: RUBRIC_VERSION, rubric: RUBRIC, passTotal: PASS_TOTAL, bands: BANDS, disqualifiers: DISQUALIFIERS.map(([id, level, name]) => ({ id, level, name })) }, null, 2));
  else {
    console.log(`Pass: ${PASS_TOTAL}/100 or more, every minimum met, no disqualifier unresolved.\n`);
    for (const d of RUBRIC) console.log(`  ${String(d.weight).padStart(2)}  ${d.name}${d.min ? `  (at least ${d.min})` : ''}\n      ${d.asks}`);
    console.log('\nBands (share of the weight): ' + BANDS.map((b, i) => `${b.id} ${i ? Math.round(BANDS[i - 1].below * 100) : 0}–${i === BANDS.length - 1 ? 100 : Math.round(b.below * 100) - 1}%`).join(' · '));
    console.log('\nDisqualifiers:\n' + DISQUALIFIERS.map(([id, level, name]) => `  ${id.padEnd(Math.max(...DISQUALIFIERS.map(([x]) => x.length)) + 1)} ${level.padEnd(9)} ${name}`).join('\n'));
  }
  process.exit(0);
}
// A page begun from the kit is also held to its benchmark (.ff/benchmark.json, one question for each principle) and to the kit it came from.
const readFf = (f) => { try { const d = JSON.parse(fs.readFileSync(path.join('.ff', f), 'utf8')); return d && typeof d === 'object' ? d : null; } catch { return null; } };
const KIT_FIRST = !!(readFf('plan.json') || {}).kitFirst, BAR = KIT_FIRST && (readFf('benchmark.json') || {}).source !== 'none' ? ((readFf('benchmark.json') || {}).map || []).filter((m) => m && typeof m.ask === 'string' && !/^\s*</.test(m.ask)).map((m) => m.ask) : [];
if (argv[0] === 'template') {
  const scope = (opt('scope') || 'L').toUpperCase();
  if (!ROUNDS[scope]) die('--scope takes M, L, XL or review');
  console.log(JSON.stringify({
    version: RUBRIC_VERSION, scope: scope === 'REVIEW' ? 'review' : scope, register: 'quiet | composed | expressive | radical', mode: '<mode>', round: 1, redirects: 0, newDirection: true,
    juror: { context: 'fresh | cold-self | user', sawRationaleBeforeColdRead: false },
    evidence: { browser: true, viewports: WIDTHS[scope].map((w) => SIZE[w]), fullPage: true, files: ['first.jpg', 'flatplan.jpg', 'sheet.jpg', 'report.json'],
      states: ['<each interactive state looked at: navigation open at 390, focus walk, hover on the main controls, an error state>'], motion: ['<strip.jpg for the entrance and each designed interaction>'],
      reducedMotion: true, floor: { status: 'PASS | FAIL | NOT RUN' }, uniqueness: { status: 'PASS | PARTIAL | FAIL | NOT RUN', file: '<uniqueness.mjs --json output saved to a file>' },
      interactions: { status: 'PASS | FAIL | NOT RUN', file: '<interactions.json written by interaction_check.mjs>' } },
    coldRead: { what: '', attitude: '', remember: '', blur: '', next: '', peak: '', swappable: '', phone: '', task: '' },
    conceptRead: { idea: '<the idea in one sentence, as you saw it, before reading the brief>', signature: '<the moment you would describe to a friend, and where it is>', carried: ['<where else on the page the idea is at work>'], quiet: '<where it steps back>' },
    twinTest: { outcome: 'structural | first-screen | finish | worse', differences: [''], competitorSwap: '<what breaks when a competitor\'s name is put on it>', fitsCompetitor: 'true | false' },
    ...(BAR.length || KIT_FIRST ? { bar: BAR.map((ask) => ({ ask, held: 'yes | partly | no', seen: '<where on the page, or what is missing>' })), kitTest: { taken: 'true | false: would somebody who knows the kit take this page for its demo', where: '<which screen, or why not>' } } : {}),
    images: [{ where: '<the image, and the screen it is on>', shows: '<what is in it>', belongs: 'true | false: does it have a reason to be on this brand\'s site' }],
    uniqueness: { identity: '', memorable: '', interaction: '', mistakenFor: '' },
    scores: Object.fromEntries(RUBRIC.map((d) => [d.id, { band: BANDS.map((b) => b.id).join(' | '), points: 0, evidence: ['<what is seen, and where: first.jpg at 1440, screen 4 of the flatplan, the strip, a measured fact>'] }])),
    critical: Object.fromEntries(DISQUALIFIERS.map(([id]) => [id, false])),
    findings: [{ category: RUBRIC.map((d) => d.id).join(' | '), severity: 'critical | major | minor', level: 'concept | system | execution', viewport: '390x844', where: '', seen: '', why: '', change: '' }],
    verdict: VERDICTS.join(' | '), reason: '',
  }, null, 2));
  process.exit(0);
}
if (argv.includes('--help') || argv.includes('-h')) {
  const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
  console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(0);
}
const file = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--previous') || '.ff/jury.json';
const read = (f) => {
  let doc;
  try { doc = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { die(`cannot read ${f} (${e.code || e.message}). Start from: jury_score.mjs template > ${f}`); }
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) die(`${f} is not a jury record (a JSON object). Start from: jury_score.mjs template > ${f}`);
  return doc;
};
const j = read(file);
const prev = opt('previous') ? read(opt('previous')) : null;

const errors = [], warnings = [];
const filled = (v) => typeof v === 'string' && v.trim().length > 0 && !/^<.*>$/.test(v.trim()) && !/ \| /.test(v);
const scope = String(j.scope || '').toUpperCase();
if (!ROUNDS[scope]) errors.push('scope must be M, L, XL or review (S work has no jury: the floor and a look are enough)');
// A record on the first rubric cannot be read against this one: say so alone, rather than under a dozen errors
// that only follow from it.
const older = j.scores && (j.scores.craft || j.scores.authenticity) && !j.scores.imagery ? 'the eight-dimension rubric (version 1)'
  : j.scores && !j.scores.concept && (Number(j.version) || 2) < RUBRIC_VERSION ? 'the nine-dimension rubric (version 2)' : null;
if (older) {
  const why = `this record was marked on ${older}. Mark it again on the current one (version ${RUBRIC_VERSION}: jury_score.mjs rubric, or a blank record from jury_score.mjs template), from the same evidence`;
  if (argv.includes('--json')) console.log(JSON.stringify({ status: 'INVALID', rubric: RUBRIC_VERSION, verdict: null, errors: [why], warnings: [], notes: [] }, null, 2));
  else console.log(`jury_score: ${file}\n  x ${why}\nJURY: INVALID. The record cannot be scored on this rubric.`);
  process.exit(2);
}

// ---- who judged ----
const juror = j.juror || {};
if (juror.context === 'builder') errors.push('the builder cannot sit its own jury. Use a fresh context (a subagent or a second session) with assets/jury-brief.md, or the cold-self procedure in references/jury.md §3, which discards the build rationale');
else if (!['fresh', 'cold-self', 'user'].includes(juror.context)) errors.push('juror.context must be fresh, cold-self or user');
if (juror.sawRationaleBeforeColdRead) errors.push('the cold read was written after the rationale was read: it is not a cold read. Write it again from the images, before the brief');
const independentNeeded = scope === 'XL' || (scope === 'L' && j.newDirection !== false);
if (independentNeeded && juror.context === 'cold-self') warnings.push(`independence reduced: ${scope} work${scope === 'L' ? ' with a new direction' : ''} should be judged in a fresh context. Say so in the report`);

// ---- the evidence ----
const ev = j.evidence || {};
const blocked = ev.browser !== true;
if (blocked) warnings.push('no rendered evidence: every mark below was made without looking at the built page. The verdict is provisional and the visual jury is BLOCKED');
else {
  const widths = new Set((ev.viewports || []).map((v) => parseInt(v, 10)));
  const missing = (WIDTHS[scope] || []).filter((w) => !widths.has(w));
  if (missing.length) errors.push(`the evidence misses the ${missing.join(', ')} px width(s) required for ${scope} work (audit_page.mjs --viewports jury)`);
  if (ev.fullPage !== true && scope !== 'M') errors.push('the whole page was not looked at (flatplan.jpg): a beautiful first screen with generic sections below must fail, so a hero screenshot is not enough');
  if ((ev.states || []).filter(filled).length < (scope === 'M' ? 1 : 2)) errors.push('no interactive states were inspected (navigation open, focus, hover, an error or empty state)');
  if (ev.reducedMotion !== true) errors.push('the reduced-motion version was not looked at');
}
const floorStatus = (ev.floor && ev.floor.status) || 'NOT RUN';
const uniq = ev.uniqueness || {};
let uniqReport = null;
if (filled(uniq.file)) { try { uniqReport = JSON.parse(fs.readFileSync(uniq.file, 'utf8')); } catch { errors.push(`evidence.uniqueness.file ${uniq.file} cannot be read`); } }
const uniqStatus = uniqReport ? uniqReport.status : uniq.status || 'NOT RUN';
if (!['PASS', 'PARTIAL', 'FAIL'].includes(uniqStatus)) warnings.push(`the uniqueness gate did not run (${uniqStatus}): originality is marked without its measured evidence`);
const inter = ev.interactions || {};
let interReport = null;
if (filled(inter.file)) { try { interReport = JSON.parse(fs.readFileSync(inter.file, 'utf8')); } catch { errors.push(`evidence.interactions.file ${inter.file} cannot be read`); } }
const interStatus = interReport ? interReport.status : inter.status || 'NOT RUN';
if (!['PASS', 'FAIL'].includes(interStatus) && scope !== 'M') warnings.push(`the interaction check did not run (${interStatus}): components and motion are marked without proof that their triggers fire (interaction_check.mjs)`);

// What the tools recorded in this build (.ff/evidence.json) outranks what the jury file says about them:
// a juror may be stricter than the evidence, never more lenient.
{
  const log = loadEvidence();
  const RANK = { 'NOT RUN': -1, BLOCKED: 0, FAIL: 0, PARTIAL: 1, PASS: 2 };
  const recorded = {
    floor: (() => { const r = latest(log, 'audit page'); return r ? { status: r.pass ? 'PASS' : 'FAIL', why: r.pass ? '' : (r.blockers || []).slice(0, 2).join('; ') } : null; })(),
    uniqueness: (() => { const r = latest(log, 'uniqueness'); return r ? { status: r.status, why: '' } : null; })(),
    interactions: (() => { const r = latest(log, 'interaction check'); return r ? { status: r.pass ? 'PASS' : 'FAIL', why: '' } : null; })(),
  };
  const claimed = { floor: floorStatus, uniqueness: uniqStatus, interactions: interStatus };
  for (const [k, rec] of Object.entries(recorded)) {
    if (!rec || !(rec.status in RANK)) continue;
    if ((RANK[claimed[k]] ?? -1) > RANK[rec.status]) errors.push(`evidence.${k}.status says ${claimed[k]}, but the last ${k === 'floor' ? 'audit_page' : k === 'uniqueness' ? 'uniqueness' : 'interaction_check'} run recorded ${rec.status}${rec.why ? ` (${rec.why})` : ''} in .ff/evidence.json: state what the tools found`);
  }
}

// ---- the reads ----
const cold = j.coldRead || {};
const coldMissing = ['what', 'attitude', 'remember', 'blur', 'next'].filter((k) => !filled(cold[k]));
if (coldMissing.length) errors.push(`the cold read is incomplete (${coldMissing.join(', ')}): it is written from first.jpg before anything else`);
if (scope !== 'M' && ['peak', 'swappable', 'phone', 'task'].some((k) => !filled(cold[k]))) errors.push('the flatplan read is incomplete (peak, swappable, phone, task)');
const twin = j.twinTest || {};
if (!['structural', 'first-screen', 'finish', 'worse'].includes(twin.outcome)) errors.push('twinTest.outcome must be structural, first-screen, finish or worse');
if (twin.outcome === 'structural' && !(twin.differences || []).some(filled)) errors.push('a structural twin test lists the differences it saw');
if (typeof twin.fitsCompetitor !== 'boolean') errors.push('twinTest.fitsCompetitor must be true or false: put a competitor\'s name and logo on the page. Does it still work?');
const read1 = j.conceptRead || {};
if (scope !== 'M' && ['idea', 'signature', 'quiet'].some((k) => !filled(read1[k]))) errors.push('the concept read is incomplete (conceptRead: idea, signature, quiet): say the idea as you saw it, before you read what it was meant to be');
const u = j.uniqueness || {};
for (const k of ['identity', 'memorable', 'interaction', 'mistakenFor']) if (!filled(u[k])) errors.push(`uniqueness.${k} is not answered (the jury's half of the ten questions: references/jury.md §5)`);

// ---- the marks ----
const scores = j.scores || {};
let total = 0; const marks = [];
let exceptional = 0;
for (const d of RUBRIC) {
  const s = scores[d.id];
  if (!s) { errors.push(`no mark for ${d.id}`); continue; }
  const pts = Number(s.points);
  if (!(pts >= 0 && pts <= d.weight) || Math.round(pts * 2) !== pts * 2) { errors.push(`${d.id}: points must be 0 to ${d.weight}, in steps of 0.5`); continue; }
  const band = bandOf(pts / d.weight);
  if (s.band !== band) errors.push(`${d.id}: ${pts}/${d.weight} is ${band}, not ${s.band}. Say the band first; the points must sit inside it`);
  if (band === 'exceptional') exceptional++;
  const evid = (Array.isArray(s.evidence) ? s.evidence : []).filter(filled);
  if (!evid.length) errors.push(`${d.id}: a mark without evidence is not a mark`);
  if (['distinguished', 'exceptional'].includes(band) && evid.length < 2) errors.push(`${d.id}: ${band} needs two pieces of evidence`);
  for (const e of evid) {
    if (VAGUE.test(e)) errors.push(`${d.id}: "${e.slice(0, 60)}" is a feeling, not evidence`);
    else if (!POINTS_AT.test(e)) errors.push(`${d.id}: "${e.slice(0, 60)}" does not point at anything in the evidence pack (a file, a width, a screen, a strip or a measured fact)`);
  }
  if (d.id === 'motion' && ['strong', 'distinguished', 'exceptional'].includes(band) && !evid.some((e) => /strip|reduced/i.test(e))) errors.push('motion: a strong mark or better cites a motion strip or the reduced-motion frame');
  if (d.id === 'components' && ['strong', 'distinguished', 'exceptional'].includes(band) && !evid.some((e) => OPERATED.test(e))) errors.push('components: a strong mark or better cites what was operated (the interaction check, the keyboard, touch, focus, a state), not only what was seen');
  total += pts; marks.push({ id: d.id, points: pts, weight: d.weight, band, min: d.min, belowMin: d.min !== null && pts < d.min });
}
if (exceptional > 2) errors.push(`${exceptional} dimensions are exceptional. Mark them again more slowly`);

// ---- disqualifiers and findings ----
const crit = j.critical || {};
const open = [];
for (const [id, level, name] of DISQUALIFIERS) {
  if (!(id in crit)) { errors.push(`critical.${id} is not answered: answer every disqualifier (false, or where and what)`); continue; }
  const c = crit[id];
  if (c && typeof c === 'object' && c.resolved !== true) {
    if (!filled(c.where) || !filled(c.seen)) errors.push(`critical.${id}: say where it is and what is seen`);
    open.push({ id, level, name, where: c.where });
  } else if (c === true) errors.push(`critical.${id}: say where it is and what is seen, as an object`);
}
const findings = Array.isArray(j.findings) ? j.findings.filter((f) => f && (filled(f.where) || filled(f.seen))) : [];
for (const [i, f] of findings.entries()) {
  const at = `finding ${i + 1}`;
  for (const k of ['where', 'seen', 'why', 'change']) if (!filled(f[k])) errors.push(`${at}: no ${k} (a finding names where, what is seen, why it weakens this work, and the change)`);
  if (!['concept', 'system', 'execution'].includes(f.level)) errors.push(`${at}: level must be concept, system or execution`);
  if (!['critical', 'major', 'minor'].includes(f.severity)) errors.push(`${at}: severity must be critical, major or minor`);
  for (const k of ['seen', 'why', 'change']) if (VAGUE.test(f[k] || '')) errors.push(`${at}: "${String(f[k]).slice(0, 60)}" names no place, cause or change`);
}

// ---- the bar, and the kit it began as ----
const bar = Array.isArray(j.bar) ? j.bar.filter((b) => b && filled(b.ask)) : [], held = (b) => String(b.held || '').toLowerCase(), under = bar.filter((b) => held(b) === 'no');
if (KIT_FIRST && scope !== 'M' && scope !== 'review') {
  if (bar.length < BAR.length) errors.push(`the page has a benchmark, and ${BAR.length - bar.length} of its ${BAR.length} questions are not answered (bar: benchmark.mjs ask prints them)`);
  for (const b of bar) if (!['yes', 'partly', 'no'].includes(held(b)) || !filled(b.seen)) errors.push(`bar "${String(b.ask).slice(0, 50)}": held is yes, partly or no, and seen says where on the page`);
  const kt = j.kitTest || {};
  if (typeof kt.taken !== 'boolean' || !filled(kt.where)) errors.push('kitTest: would somebody who knows the kit take this page for its demo? taken: true or false, and where');
  else if (kt.taken && !open.some((o) => o.id === 'generic-template')) errors.push('the page could be taken for the kit\'s demo (kitTest.taken): record critical.generic-template, with the screen');
}

// ---- the marks against the evidence ----
const mark = (id) => (marks.find((m) => m.id === id) || {}).points;
const minOf = (id) => RUBRIC.find((d) => d.id === id).min;
const weightOf = (id) => RUBRIC.find((d) => d.id === id).weight;
// Originality has no minimum of its own (it is 5 points): strong or above is what the evidence can contradict.
const strongAt = (id) => mark(id) >= weightOf(id) * 0.7;
if (['finish', 'worse'].includes(twin.outcome) && strongAt('originality')) errors.push(`the twin test found differences of ${twin.outcome === 'worse' ? 'no benefit' : 'finish only'}, and originality is marked strong or above. Both cannot be true`);
// The idea: what the swap, the twin and the reads say has to agree with its mark.
if (twin.fitsCompetitor === true && !open.some((o) => o.id === 'swappable-concept')) errors.push('the page still works with a competitor\'s name on it (twinTest.fitsCompetitor): record critical.swappable-concept, with what could be anybody\'s');
if ((twin.fitsCompetitor === true || ['finish', 'worse'].includes(twin.outcome)) && strongAt('concept')) errors.push('concept is marked strong or above while the page would fit a competitor, or differs from the twin in finish only. Both cannot be true');
if (scope !== 'M' && strongAt('concept') && !(Array.isArray(read1.carried) ? read1.carried : []).some(filled)) errors.push('concept is marked strong or above and conceptRead.carried names no place past the first screen: an idea that stops there is an opening');
const strangers = (Array.isArray(j.images) ? j.images : []).filter((x) => x && x.belongs === false);
if (strangers.length && !open.some((o) => o.id === 'unrelated-imagery')) errors.push(`${strangers.length} image(s) do not belong to this brand (${strangers.map((x) => x.where || x.shows).slice(0, 2).join('; ')}): record critical.unrelated-imagery, with where they are`);
if (strangers.length && strongAt('imagery')) errors.push('imagery is marked strong or above while an image does not belong. Both cannot be true');
if (interStatus === 'FAIL' && !open.some((o) => INTERACTION_DQ.includes(o.id))) {
  const failedRuns = interReport ? [...(interReport.interactions || []), ...(interReport.probes || [])].filter((r) => r.status === 'FAIL').map((r) => r.id) : [];
  errors.push(`the interaction check failed${failedRuns.length ? ` (${[...new Set(failedRuns)].slice(0, 4).join(', ')})` : ''}: record critical.dead-interactions or critical.broken-animation-states with where it is, or, if the check's plan was wrong, fix the plan and run it again`);
}
if (interStatus === 'FAIL' && strongAt('components')) errors.push('components is marked strong or above while the interaction check failed. Both cannot be true');
if (uniqReport) {
  const failed = new Set((uniqReport.checks || []).filter((c) => c.status === 'FAIL').map((c) => c.id));
  if (failed.has('template') && !open.some((o) => o.id === 'generic-template')) errors.push('the uniqueness gate measured the page as a category template; record critical.generic-template, or justify the structure in the direction file and run the gate again');
  if (failed.has('clone') && !open.some((o) => o.id === 'generic-template')) errors.push('the uniqueness gate measured the page as one of the kit\'s own layouts or an earlier project; record critical.generic-template with its name, or draw the page\'s own structure and run the gate again');
  if (failed.has('direction') && !open.some((o) => o.id === 'direction-mismatch')) errors.push('the uniqueness gate measured a mismatch between the chosen frame and the build; record critical.direction-mismatch, or record why the change was a decision');
  if (failed.has('template') && strongAt('originality')) errors.push('originality is marked strong or above while the page measures as a category template');
  if (failed.has('motion') && !findings.some((f) => /motion|reveal|fade|choreograph|moment/i.test(`${f.seen || ''} ${f.where || ''} ${f.change || ''} ${f.why || ''} ${f.category || ''}`))) errors.push('the uniqueness gate measured one fade-up as the page\'s whole entrance vocabulary; record a finding about the motion (which sections get their own moment, and how), or justify it in the direction');
  if (failed.has('reach') && !findings.some((f) => f.level !== 'execution' && f.severity !== 'minor')) errors.push('the uniqueness gate measured the sections after the opening as stock kinds; record a system finding about how far the device reaches, or show in one why the order is the content\'s');
}

// ---- the verdict ----
const PRODUCTION = ['material', 'response', 'handoffs', 'signature', 'finish'];
const readPlan = () => { try { const p = JSON.parse(fs.readFileSync(path.join('.ff', 'plan.json'), 'utf8')); return p && typeof p === 'object' ? p : null; } catch { return null; } };
const below = marks.filter((m) => m.belowMin).map((m) => m.id);
// Nothing may be weak, in any register: a weak mark on a dimension without a minimum still blocks SHIP.
const weak = marks.filter((m) => m.band === 'weak' && m.min === null).map((m) => m.id);
// Weak originality is a concept failure, as a twin test of finish only is.
const unoriginal = weak.includes('originality');
const serious = (level) => findings.some((f) => f.level === level && f.severity !== 'minor');
const openAt = (level) => open.some((o) => o.level === level);
let computed, because;
const mismatchOnly = openAt('system') && open.some((o) => o.id === 'direction-mismatch') && !serious('concept') && !openAt('concept') && !['finish', 'worse'].includes(twin.outcome);
const belowText = (id) => `${id.replace('-', ' ')} ${mark(id)}/${weightOf(id)} below ${minOf(id)}`;
// Under its minimum, each of these sends the work back to the system it was derived from.
const SYSTEM_MINS = ['art-direction', 'composition', 'motion'];
// Under its minimum, each of these sends it back to the idea.
const IDEA_MINS = ['concept', 'specificity'];
if ((serious('concept') || openAt('concept') || ['finish', 'worse'].includes(twin.outcome) || unoriginal || IDEA_MINS.some((id) => below.includes(id))) && !mismatchOnly) {
  computed = 'REDIRECT';
  because = [serious('concept') && 'a concept-level finding', ...open.filter((o) => o.level === 'concept').map((o) => o.name.toLowerCase()), ['finish', 'worse'].includes(twin.outcome) && `the twin test found ${twin.outcome === 'worse' ? 'the twin would serve better' : 'differences of finish only'}`,
    unoriginal && `originality ${mark('originality')}/${weightOf('originality')} is weak`, ...IDEA_MINS.filter((id) => below.includes(id)).map(belowText)].filter(Boolean).join('; ');
} else if (serious('system') || openAt('system') || twin.outcome === 'first-screen' || SYSTEM_MINS.some((id) => below.includes(id)) || mismatchOnly) {
  computed = 'REWORK';
  because = [serious('system') && 'a system-level finding', ...open.filter((o) => o.level === 'system').map((o) => o.name.toLowerCase()), twin.outcome === 'first-screen' && 'the device shapes the first screen only',
    ...SYSTEM_MINS.filter((id) => below.includes(id)).map(belowText),
    unoriginal && `originality ${mark('originality')}/${weightOf('originality')} is weak, from the mismatch`].filter(Boolean).join('; ');
} else if (total < PASS_TOTAL || openAt('execution') || serious('execution') || below.length || weak.length || floorStatus !== 'PASS' || (bar.length && under.length * 2 >= bar.length)) {
  computed = 'REFINE';
  because = [total < PASS_TOTAL && `${total}/100 is below ${PASS_TOTAL}`, ...below.map(belowText), weak.length && `${weak.join(', ')} marked weak`, ...open.filter((o) => o.level === 'execution').map((o) => o.name.toLowerCase()), serious('execution') && 'execution findings remain', floorStatus !== 'PASS' && `the floor is ${floorStatus}`, bar.length && under.length * 2 >= bar.length && `${under.length} of ${bar.length} principles of its benchmark are not on the page`].filter(Boolean).join('; ');
} else { computed = 'SHIP'; because = `${total}/100, every minimum met, nothing disqualifying open`; }

// Taste and production, from the three jurors of the best round. They add nothing to the hundred; they can hold a SHIP back.
const plan = readPlan(), review = latest(loadEvidence(), 'taste review');
let taste = null;
if (review) {
  let round = null; try { round = JSON.parse(fs.readFileSync(path.join('.ff', 'review', `round-${review.best}`, 'result.json'), 'utf8')); } catch { /* the marks are in the evidence too */ }
  const all = Object.assign({}, ...((round && round.jurors) || []).map((x) => Object.fromEntries(Object.entries(x.marks).map(([k, m]) => [k, m.mark])))), made = PRODUCTION.filter((k) => all[k]).map((k) => [k, all[k]]);
  taste = { verdict: review.bestVerdict === 'PASS' ? 'PASS' : review.verdict, round: review.best, marks: review.bestMarks || review.marks, production: made.length === PRODUCTION.length ? { total: made.reduce((n, [, m]) => n + m, 0), of: PRODUCTION.length * 5, marks: Object.fromEntries(made) } : null };
}
const heldBy = plan && plan.taste && (!taste || taste.verdict !== 'PASS') ? (taste ? `the taste review ${taste.verdict === 'STOP' ? 'stopped without a pass' : 'has not passed'} (${Object.entries(taste.marks).map(([k, n]) => `${k} ${n}/25`).join(', ')})` : 'no taste review has judged this page') : null;

const stated = String(j.verdict || '').toUpperCase();
if (!VERDICTS.includes(stated)) errors.push('verdict must be SHIP, REFINE, REWORK or REDIRECT');
else if (VERDICTS.indexOf(stated) < VERDICTS.indexOf(computed)) errors.push(`the stated verdict ${stated} is more lenient than the marks allow (${computed}: ${because})`);
else if (stated !== computed && !filled(j.reason)) errors.push(`the stated verdict ${stated} is stricter than the marks (${computed}); give the reason in one sentence`);
const byMarks = VERDICTS.includes(stated) && VERDICTS.indexOf(stated) >= VERDICTS.indexOf(computed) ? stated : computed;
const verdict = byMarks === 'SHIP' && heldBy ? 'REFINE' : byMarks;
if (verdict !== byMarks) because = `${because}, but ${heldBy}`;

// ---- rounds ----
const round = Number(j.round) || 1, limit = limitsFor().rounds ?? (ROUNDS[scope] || 1);
const notes = [];
if (round > limit) errors.push(`round ${round} is past the limit of ${limit} for ${scope} work: stop, and report the verdict and what is open`);
else if (round === limit && verdict !== 'SHIP') notes.push(`this was the last round (${round} of ${limit}): stop and report what is open, with what closing it would take`);
if (verdict === 'REDIRECT' && Number(j.redirects) >= 1) notes.push('a second redirect: the facts or the register are wrong. Stop and tell the user (references/jury.md §10)');
const persisting = [];
if (prev) {
  const key = (f) => `${f.category}|${String(f.where || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}`;
  const before = new Set((prev.findings || []).map(key));
  for (const f of findings) if (before.has(key(f))) persisting.push(f.where);
  if (persisting.length) notes.push(`${persisting.length} finding(s) survived a round of changes (${persisting.slice(0, 3).join('; ')}). Find the cause; do not try the same fix again with more effort`);
  for (const d of RUBRIC) { const a = prev.scores && prev.scores[d.id] && Number(prev.scores[d.id].points), b = mark(d.id); if (a !== undefined && b !== undefined && b < a) notes.push(`${d.id} fell from ${a} to ${b}`); }
}

const status = errors.length ? 'INVALID' : blocked ? 'BLOCKED' : verdict;
const out = { status, rubric: RUBRIC_VERSION, verdict: errors.length ? null : verdict, computed, because, total, passTotal: PASS_TOTAL, marks, belowMinimum: below, weak, open, findings: findings.length,
  floor: floorStatus, uniqueness: uniqStatus, interactions: interStatus, taste, juror: juror.context || null, round, limit, persisting, errors, warnings, notes };
if (argv.includes('--json')) console.log(JSON.stringify(out, null, 2));
else {
  console.log(`jury_score: ${file} · ${scope} · round ${round} of ${limit} · judged by ${juror.context || '?'}`);
  for (const m of marks) console.log(`  ${String(m.points).padStart(4)}/${String(m.weight).padEnd(2)} ${m.band.padEnd(13)} ${m.id}${m.belowMin ? `   below the minimum of ${m.min}` : ''}`);
  console.log(`  ${String(total).padStart(4)}/100 (pass at ${PASS_TOTAL}) · floor ${floorStatus} · uniqueness ${uniqStatus} · interactions ${interStatus} · ${open.length} disqualifier(s) open · ${findings.length} finding(s)`);
  if (taste) console.log(`  Taste ${Object.values(taste.marks).reduce((a, b) => a + b, 0)}/75 (${Object.entries(taste.marks).map(([k, n]) => `${k} ${n}`).join(' · ')}), ${taste.verdict === 'PASS' ? 'passed' : taste.verdict === 'STOP' ? 'stopped without a pass' : 'not passed'} in round ${taste.round}${taste.production ? ` · production ${taste.production.total}/${taste.production.of} (${Object.entries(taste.production.marks).map(([k, n]) => `${k} ${n}`).join(' · ')})` : ''}`);
  for (const o of open) console.log(`  ! ${o.name}: ${o.where}`);
  for (const e of errors) console.log(`  x ${e}`);
  for (const w of warnings) console.log(`  ? ${w}`);
  for (const n of notes) console.log(`  > ${n}`);
  if (errors.length) console.log(`JURY: INVALID. The record cannot be scored until the ${errors.length} problem(s) above are fixed.`);
  else console.log(`JURY: ${blocked ? `BLOCKED (no rendered evidence). Provisional verdict: ${verdict}` : verdict} · ${total}/100 · ${because}`);
}
record('jury score', { juror: juror.context, file, verdict: errors.length ? null : verdict, computed, total, round, limit, invalid: errors.length, blocked: !!blocked });
process.exit(errors.length ? 2 : blocked ? 3 : verdict === 'SHIP' ? 0 : 1);
