#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Score a jury and decide the verdict from it. Reads the jury's record
// (.ff/jury.json: who judged, what evidence they saw, the cold read, the twin
// test, a band and points for each of eight dimensions with evidence, the
// disqualifiers and the findings) and checks it before it adds anything up:
//   - the judge is not the builder defending its own rationale;
//   - the evidence covers the page: the required widths, the whole page, its
//     states, reduced motion, the floor and the uniqueness gate;
//   - every mark points at evidence, and its points sit inside the band named
//     in words (the words are the judgement; the number only encodes it);
//   - the marks do not contradict the measured evidence or the twin test;
//   - no vague finding ("make it more premium") is accepted.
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
import { fileURLToPath } from 'node:url';

const RUBRIC = [
  { id: 'originality', name: 'Originality and structural uniqueness', weight: 20, min: 16, asks: 'A composition of its own, non-obvious decisions, structural difference from the category and from earlier work, a memorable identity' },
  { id: 'specificity', name: 'Subject specificity and identity', weight: 15, min: 12, asks: 'The product is communicated; the composition reflects the subject; decisions connect to its facts; it could not be another company\'s site' },
  { id: 'art-direction', name: 'Art direction and visual coherence', weight: 15, min: 11, asks: 'One concept held across image, type, colour, space and story' },
  { id: 'composition', name: 'Composition and layout sophistication', weight: 15, min: 11, asks: 'Hierarchy, balance, rhythm, grid, negative space, a first screen with impact, and the whole page as consistent as its first screen' },
  { id: 'typography', name: 'Typography and information hierarchy', weight: 10, min: null, asks: 'Suitable faces, clear roles, display and text contrast, proportion, readability, precise setting' },
  { id: 'authenticity', name: 'Content authenticity and product presentation', weight: 10, min: null, asks: 'Real content and product, accurate claims, demonstrations that work, specific imagery and examples' },
  { id: 'motion', name: 'Motion and interaction quality', weight: 10, min: null, asks: 'Timing, easing, intent, coherence, interruption, reduced motion, performance' },
  { id: 'craft', name: 'Craft, responsiveness and finish', weight: 5, min: null, asks: 'Precision, every width, every state, small details, completion' },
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
  ['layout-defects', 'execution', 'Severe layout defects'],
  ['visual-inconsistency', 'system', 'Major visual inconsistency'],
  ['unfinished-sections', 'system', 'Unfinished or empty sections'],
  ['missing-content', 'system', 'Essential product content missing'],
  ['direction-mismatch', 'system', 'A major mismatch between the chosen direction and the build'],
  ['generic-template', 'concept', 'Generic template output with no project-specific reason'],
];
const VERDICTS = ['SHIP', 'REFINE', 'REWORK', 'REDIRECT'];
const ROUNDS = { M: 1, L: 2, XL: 3, REVIEW: 1 };
const WIDTHS = { M: [1440, 390], L: [1440, 1280, 1024, 768, 390], XL: [1440, 1280, 1024, 768, 390], REVIEW: [1440, 1024, 390] };
// The same sizes as audit_page.mjs --viewports jury, so the template names what the audit produced.
const SIZE = { 1440: '1440x900', 1280: '1280x800', 1024: '1024x768', 768: '768x1024', 390: '390x844' };
const VAGUE = /\b(more premium|premium feel|improve the (?:aesthetics?|design|look|spacing|layout)|(?:add|needs?|more) (?:some )?personality|more modern|(?:needs?|more|some|extra) polish|feels? (?:generic|off|flat|bland)|looks? (?:nice|good|great|clean|fine)|make it pop|elevate (?:it|the design)|more (?:visual )?interest)\b/i;
// Evidence points at something a reader can open: a file, a width, a screen, a strip, a measured fact.
const POINTS_AT = /\.(?:jpg|jpeg|png|webp|json|html)\b|\b\d{3,4}(?:x\d{3,4})?\b|\bscreen \d|\bstrip\b|\bflatplan\b|\bsheet\b|\bboard\b|\breport\b|\bfacts?\b|\bsignature\b|\bfocus walk\b|\bkeyboard\b|\breduced\b/i;

const argv = process.argv.slice(2);
const opt = (name) => { const i = argv.indexOf('--' + name); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null; };
const die = (msg) => { console.error('jury_score: ' + msg); process.exit(2); };
const bandOf = (share) => BANDS.find((b) => share < b.below).id;

if (argv[0] === 'rubric') {
  if (argv.includes('--json')) console.log(JSON.stringify({ rubric: RUBRIC, passTotal: PASS_TOTAL, bands: BANDS, disqualifiers: DISQUALIFIERS.map(([id, level, name]) => ({ id, level, name })) }, null, 2));
  else {
    console.log(`Pass: ${PASS_TOTAL}/100 or more, every minimum met, no disqualifier unresolved.\n`);
    for (const d of RUBRIC) console.log(`  ${String(d.weight).padStart(2)}  ${d.name}${d.min ? `  (at least ${d.min})` : ''}\n      ${d.asks}`);
    console.log('\nBands (share of the weight): ' + BANDS.map((b, i) => `${b.id} ${i ? Math.round(BANDS[i - 1].below * 100) : 0}–${Math.min(100, Math.round(b.below * 100) - 1)}%`).join(' · '));
    console.log('\nDisqualifiers:\n' + DISQUALIFIERS.map(([id, level, name]) => `  ${id.padEnd(22)} ${level.padEnd(9)} ${name}`).join('\n'));
  }
  process.exit(0);
}
if (argv[0] === 'template') {
  const scope = (opt('scope') || 'L').toUpperCase();
  if (!ROUNDS[scope]) die('--scope takes M, L, XL or review');
  console.log(JSON.stringify({
    version: 1, scope: scope === 'REVIEW' ? 'review' : scope, register: 'quiet | composed | expressive | radical', mode: '<mode>', round: 1, redirects: 0, newDirection: true,
    juror: { context: 'fresh | cold-self | user', sawRationaleBeforeColdRead: false },
    evidence: { browser: true, viewports: WIDTHS[scope].map((w) => SIZE[w]), fullPage: true, files: ['first.jpg', 'flatplan.jpg', 'sheet.jpg', 'report.json'],
      states: ['<each interactive state looked at: navigation open at 390, focus walk, hover on the main controls, an error state>'], motion: ['<strip.jpg for the entrance and each designed interaction>'],
      reducedMotion: true, floor: { status: 'PASS | FAIL | NOT RUN' }, uniqueness: { status: 'PASS | PARTIAL | FAIL | NOT RUN', file: '<uniqueness.mjs --json output saved to a file>' } },
    coldRead: { what: '', attitude: '', remember: '', blur: '', next: '', peak: '', swappable: '', phone: '' },
    twinTest: { outcome: 'structural | first-screen | finish | worse', differences: [''], competitorSwap: '' },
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
for (const a of argv) if (a.startsWith('--') && !['--previous', '--json'].includes(a)) die(`unknown option ${a}. See --help.`);
const file = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--previous') || '.ff/jury.json';
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { die(`cannot read ${f} (${e.code || e.message}). Start from: jury_score.mjs template > ${f}`); } return null; };
const j = read(file);
const prev = opt('previous') ? read(opt('previous')) : null;

const errors = [], warnings = [];
const filled = (v) => typeof v === 'string' && v.trim().length > 0 && !/^<.*>$/.test(v.trim()) && !/ \| /.test(v);
const scope = String(j.scope || '').toUpperCase();
if (!ROUNDS[scope]) errors.push('scope must be M, L, XL or review (S work has no jury: the floor and a look are enough)');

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

// ---- the reads ----
const cold = j.coldRead || {};
const coldMissing = ['what', 'attitude', 'remember', 'blur', 'next'].filter((k) => !filled(cold[k]));
if (coldMissing.length) errors.push(`the cold read is incomplete (${coldMissing.join(', ')}): it is written from first.jpg before anything else`);
if (scope !== 'M' && ['peak', 'swappable', 'phone'].some((k) => !filled(cold[k]))) errors.push('the flatplan read is incomplete (peak, swappable, phone)');
const twin = j.twinTest || {};
if (!['structural', 'first-screen', 'finish', 'worse'].includes(twin.outcome)) errors.push('twinTest.outcome must be structural, first-screen, finish or worse');
if (twin.outcome === 'structural' && !(twin.differences || []).some(filled)) errors.push('a structural twin test lists the differences it saw');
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

// ---- the marks against the evidence ----
const mark = (id) => (marks.find((m) => m.id === id) || {}).points;
const minOf = (id) => RUBRIC.find((d) => d.id === id).min;
if (['finish', 'worse'].includes(twin.outcome) && mark('originality') >= minOf('originality')) errors.push(`the twin test found differences of ${twin.outcome === 'worse' ? 'no benefit' : 'finish only'}, and originality is marked at its threshold or above. Both cannot be true`);
if (uniqReport) {
  const failed = new Set((uniqReport.checks || []).filter((c) => c.status === 'FAIL').map((c) => c.id));
  if (failed.has('template') && !open.some((o) => o.id === 'generic-template')) errors.push('the uniqueness gate measured the page as a category template; record critical.generic-template, or justify the structure in the direction file and run the gate again');
  if (failed.has('direction') && !open.some((o) => o.id === 'direction-mismatch')) errors.push('the uniqueness gate measured a mismatch between the chosen frame and the build; record critical.direction-mismatch, or record why the change was a decision');
  if (failed.has('template') && mark('originality') >= minOf('originality')) errors.push('originality is marked at its threshold while the page measures as a category template');
  if (failed.has('reach') && !findings.some((f) => f.level !== 'execution' && f.severity !== 'minor')) errors.push('the uniqueness gate measured the sections after the opening as stock kinds; record a system finding about how far the device reaches, or show in one why the order is the content\'s');
}

// ---- the verdict ----
const below = marks.filter((m) => m.belowMin).map((m) => m.id);
// Nothing may be weak, in any register: a weak mark on a dimension without a minimum still blocks SHIP.
const weak = marks.filter((m) => m.band === 'weak' && m.min === null).map((m) => m.id);
const serious = (level) => findings.some((f) => f.level === level && f.severity !== 'minor');
const openAt = (level) => open.some((o) => o.level === level);
let computed, because;
const mismatchOnly = openAt('system') && open.some((o) => o.id === 'direction-mismatch') && !serious('concept') && !openAt('concept') && !['finish', 'worse'].includes(twin.outcome);
if ((serious('concept') || openAt('concept') || ['finish', 'worse'].includes(twin.outcome) || below.includes('originality') || below.includes('specificity')) && !mismatchOnly) {
  computed = 'REDIRECT';
  because = [serious('concept') && 'a concept-level finding', openAt('concept') && 'generic template output', ['finish', 'worse'].includes(twin.outcome) && `the twin test found ${twin.outcome === 'worse' ? 'the twin would serve better' : 'differences of finish only'}`,
    below.includes('originality') && `originality ${mark('originality')}/20 below ${minOf('originality')}`, below.includes('specificity') && `specificity ${mark('specificity')}/15 below ${minOf('specificity')}`].filter(Boolean).join('; ');
} else if (serious('system') || openAt('system') || twin.outcome === 'first-screen' || below.includes('art-direction') || below.includes('composition') || mismatchOnly) {
  computed = 'REWORK';
  because = [serious('system') && 'a system-level finding', ...open.filter((o) => o.level === 'system').map((o) => o.name.toLowerCase()), twin.outcome === 'first-screen' && 'the device shapes the first screen only',
    below.includes('art-direction') && `art direction ${mark('art-direction')}/15 below ${minOf('art-direction')}`, below.includes('composition') && `composition ${mark('composition')}/15 below ${minOf('composition')}`,
    below.includes('originality') && `originality ${mark('originality')}/20 below ${minOf('originality')}, from the mismatch`].filter(Boolean).join('; ');
} else if (total < PASS_TOTAL || openAt('execution') || serious('execution') || below.length || weak.length || floorStatus !== 'PASS') {
  computed = 'REFINE';
  because = [total < PASS_TOTAL && `${total}/100 is below ${PASS_TOTAL}`, weak.length && `${weak.join(', ')} marked weak`, ...open.filter((o) => o.level === 'execution').map((o) => o.name.toLowerCase()), serious('execution') && 'execution findings remain', floorStatus !== 'PASS' && `the floor is ${floorStatus}`].filter(Boolean).join('; ');
} else { computed = 'SHIP'; because = `${total}/100, every minimum met, nothing disqualifying open`; }

const stated = String(j.verdict || '').toUpperCase();
if (!VERDICTS.includes(stated)) errors.push('verdict must be SHIP, REFINE, REWORK or REDIRECT');
else if (VERDICTS.indexOf(stated) < VERDICTS.indexOf(computed)) errors.push(`the stated verdict ${stated} is more lenient than the marks allow (${computed}: ${because})`);
else if (stated !== computed && !filled(j.reason)) errors.push(`the stated verdict ${stated} is stricter than the marks (${computed}); give the reason in one sentence`);
const verdict = VERDICTS.includes(stated) && VERDICTS.indexOf(stated) >= VERDICTS.indexOf(computed) ? stated : computed;

// ---- rounds ----
const round = Number(j.round) || 1, limit = ROUNDS[scope] || 1;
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
const out = { status, verdict: errors.length ? null : verdict, computed, because, total, passTotal: PASS_TOTAL, marks, belowMinimum: below, weak, open, findings: findings.length,
  floor: floorStatus, uniqueness: uniqStatus, juror: juror.context || null, round, limit, persisting, errors, warnings, notes };
if (argv.includes('--json')) console.log(JSON.stringify(out, null, 2));
else {
  console.log(`jury_score: ${file} · ${scope} · round ${round} of ${limit} · judged by ${juror.context || '?'}`);
  for (const m of marks) console.log(`  ${String(m.points).padStart(4)}/${String(m.weight).padEnd(2)} ${m.band.padEnd(13)} ${m.id}${m.belowMin ? `   below the minimum of ${m.min}` : ''}`);
  console.log(`  ${String(total).padStart(4)}/100 (pass at ${PASS_TOTAL}) · floor ${floorStatus} · uniqueness ${uniqStatus} · ${open.length} disqualifier(s) open · ${findings.length} finding(s)`);
  for (const o of open) console.log(`  ! ${o.name}: ${o.where}`);
  for (const e of errors) console.log(`  x ${e}`);
  for (const w of warnings) console.log(`  ? ${w}`);
  for (const n of notes) console.log(`  > ${n}`);
  if (errors.length) console.log(`JURY: INVALID. The record cannot be scored until the ${errors.length} problem(s) above are fixed.`);
  else console.log(`JURY: ${blocked ? `BLOCKED (no rendered evidence). Provisional verdict: ${verdict}` : verdict} · ${total}/100 · ${because}`);
}
process.exit(errors.length ? 2 : blocked ? 3 : verdict === 'SHIP' ? 0 : 1);
