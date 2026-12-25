#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The uniqueness gate: is the rendered page organised as this subject, or as
// its category? Reads what audit_page.mjs measured (report.json) or what
// sketch_board.mjs measured (board.json), builds the page's structural
// signature (design_facts.mjs), and compares it with:
//   1. the category's stock pages (centred landing, split-hero landing, banner
//      over a card grid, metric-card dashboard), for the project's mode;
//   2. the direction it was built from (.ff/direction.json: the chosen frame's
//      declared opening, sections and lead medium);
//   3. the structures your recent projects were planned and built with (history);
//   4. other pages you name (--against), such as the site before a redesign;
//   5. the kit's own layouts and your earlier projects' (layout_signature.mjs):
//      a page that wears one of them fails, and the layout is named. A page begun from the kit
//      (.ff/plan.json kitFirst) fails when its first screen has not moved from where it began;
//   6. the sketch that was chosen (--sketch board.json): the build keeps it;
//   7. on a board, the other frames.
// Then it prints the ten uniqueness questions, answered where a measure can
// answer them, and left to the jury where only looking can.
//
// Usage:
//   node uniqueness.mjs <report.json | board.json> [--direction .ff/direction.json]
//        [--mode <mode>] [--register quiet|composed|expressive|radical]
//        [--against <report.json> ...] [--sketch <board.json>] [--history <file> | --no-history] [--remember] [--json]
//   --remember  store this build's signature with the project's latest commitment,
//               so later projects are compared with what was actually built
//
// A signature says whether pages are organised alike. It is evidence for the
// jury, not a measure of originality: a match is reported with the features it
// shares, and a direction may justify one (direction.json "justified").
// Status: PASS, PARTIAL (a comparison could not run, e.g. no direction file),
// FAIL, BLOCKED (no rendered design facts to read), ERROR.
// Exit: 0 PASS or PARTIAL, 1 FAIL, 2 usage or unreadable input, 3 BLOCKED.
// Zero dependencies; Node 18+.

import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { HERO_KINDS, compareSignatures, describeSignature, designSignature, matchTemplates, STOCK_SECTIONS } from './design_facts.mjs';
import { historyFile, loadHistory, otherLayouts, otherSignatures, projectId, saveHistory, today } from './history.mjs';
import { rasterSimilarity, renderedClone } from './layout_signature.mjs';
import { record } from './evidence.mjs';
import { optionError } from './input.mjs';

const argv = process.argv.slice(2);
const opt = (name) => { const i = argv.indexOf('--' + name); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null; };
const many = (name) => argv.flatMap((a, i) => (a === '--' + name && argv[i + 1] ? [argv[i + 1]] : []));
const die = (msg, code = 2) => { console.error('uniqueness: ' + msg); process.exit(code); };
if (argv.includes('--help') || argv.includes('-h') || !argv.length) {
  const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
  console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(argv.length ? 0 : 2);
}
const VALUED = ['--direction', '--mode', '--register', '--against', '--sketch', '--history'];
{ const wrong = optionError(argv, { values: VALUED.map((v) => v.slice(2)), flags: ['json', 'remember', 'no-history'] }); if (wrong) die(wrong); }
const input = argv.find((a, i) => !a.startsWith('--') && !VALUED.includes(argv[i - 1]));
if (!input) die('pass the report.json from audit_page.mjs or the board.json from sketch_board.mjs');
// A report from audit_page.mjs is an object (or, from an older audit, an array of them); a direction file is an object.
const readJson = (f, array = false) => {
  let doc;
  try { doc = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { die(`cannot read ${f} (${e.code || e.message})`); }
  if (!doc || typeof doc !== 'object' || (Array.isArray(doc) && !array)) die(`${f} is not ${array ? 'a report or a board' : 'a direction file'} (a JSON object)`);
  return doc;
};

// The widest viewport with design facts: structure is judged where the layout has room to differ.
function signatureOfReport(r) {
  const report = Array.isArray(r) ? r[0] : r;
  const views = (report && report.viewports ? report.viewports : []).filter((v) => v.design && v.design.type);
  if (!views.length) return null;
  const v = views.sort((a, b) => parseInt(b.viewport, 10) - parseInt(a.viewport, 10))[0];
  // Recomputed from the facts, never read from a stored field: a report edited by hand cannot carry a kinder signature.
  return designSignature(v.design, v.design.firstScreen);
}

const layoutOf = (r) => { const v = ((Array.isArray(r) ? r[0] : r).viewports || []).filter((x) => x.layout && x.layout.d).sort((a, b) => parseInt(b.viewport, 10) - parseInt(a.viewport, 10))[0]; return v ? v.layout : null; };

const raw = readJson(input, true);
const isBoard = raw && Array.isArray(raw.frames) && !raw.viewports && raw.board;
const direction = opt('direction') ? readJson(opt('direction')) : null;
const register = (opt('register') || (direction && direction.register) || '').toLowerCase();
const mode = opt('mode') || (direction && direction.mode) || null;
const justified = (direction && direction.justified) || {};
const strictRegister = ['composed', 'expressive', 'radical'].includes(register);
const kitFirst = (() => { try { return JSON.parse(fs.readFileSync('.ff/plan.json', 'utf8')).kitFirst === true; } catch { return false; } })(), UNMOVED = 0.92;
const checks = [];   // { id, status: PASS|WARN|FAIL|NOT RUN|JUSTIFIED, text }
const add = (id, status, text) => checks.push({ id, status, text });

function finish(sig, extra = {}) {
  const fails = checks.filter((c) => c.status === 'FAIL');
  const notRun = checks.filter((c) => c.status === 'NOT RUN');
  const warns = checks.filter((c) => c.status === 'WARN');
  const status = !sig ? 'BLOCKED' : fails.length ? 'FAIL' : notRun.length ? 'PARTIAL' : 'PASS';
  const questions = QUESTIONS.map(([n, q, from]) => ({ n, question: q, measured: from(sig) || null, answeredBy: from(sig) ? 'tool, then the jury' : 'the jury' }));
  const out = { status, warnings: warns.length, input, mode, register: register || null, signature: sig, checks, questions, ...extra };
  if (argv.includes('--json')) console.log(JSON.stringify(out, null, 2));
  else {
    console.log(`uniqueness: ${input}${mode ? ` · mode ${mode}` : ''}${register ? ` · register ${register}` : ''}`);
    if (extra.frames) for (const f of extra.frames) console.log(`  ${f.label}: ${describeSignature(f.signature)}`);
    else console.log('  ' + describeSignature(sig));
    for (const c of checks) console.log(`  ${c.status.padEnd(9)} ${c.id}: ${c.text}`);
    console.log('\nThe ten questions (the jury answers each with evidence; a measured line is a starting point, not the answer):');
    for (const q of out.questions) console.log(`  ${String(q.n).padStart(2)}. ${q.question}${q.measured ? `\n      measured: ${q.measured}` : ''}`);
    const also = warns.length ? ` (${warns.length} warning${warns.length === 1 ? '' : 's'} for the jury: ${warns.map((c) => c.id).join(', ')})` : '';
    console.log(`\nUNIQUENESS: ${status}${status === 'FAIL' ? `: ${fails.map((c) => c.id).join(', ')}` : ''}${also}`);
  }
  record('uniqueness', { target: input, status, fails: fails.map((c) => c.id), clone: (checks.find((c) => c.id === 'clone' && c.status === 'FAIL') || {}).text || null });
  process.exit(status === 'BLOCKED' ? 3 : status === 'FAIL' ? 1 : 0);
}

// Measured answers to the ten questions, where a measure has anything to say.
let LAST = { templates: [], echoes: [], directionGap: null };
const QUESTIONS = [
  [1, 'Is the composition distinguishable from the category, and from the other options?', () => LAST.templates[0] ? `closest stock page: ${LAST.templates[0].name} (${Math.round(LAST.templates[0].score * 100)}% of its features)` : null],
  [2, 'Does it communicate this subject\'s actual identity? (cold read: "what is this?")', () => null],
  [3, 'Is the first impression memorable? (cold read: "the one thing you will remember")', () => null],
  [4, 'Are the visual decisions connected to real product facts? (each device cites a fact)', () => (direction && Array.isArray(direction.frames) ? `${direction.frames.filter((f) => Array.isArray(f.facts) && f.facts.length).length} of ${direction.frames.length} declared frames cite facts` : null)],
  [5, 'Are the sections structured by the content, or by the category\'s order?', (s) => (s && s.stockShare !== null ? `${Math.round(s.stockShare * 100)}% of the sections after the opening are stock kinds (${s.sequence.join(' › ')})` : null)],
  [6, 'Are the images and media specific to this subject?', (s) => (s ? `lead medium measured as ${s.lead}; stock photographs measure as images, so look` : null)],
  [7, 'Is the interaction language distinctive, and right for this content?', (s) => (s ? `motion habit measured as ${s.motion}` : null)],
  [8, 'Could it be mistaken for a different product\'s site? (swap in a competitor\'s name and logo)', () => null],
  [9, 'Does it closely resemble the standard AI-generated category template?', () => (LAST.templates[0] ? `${LAST.templates[0].name}: ${LAST.templates[0].matched.join('; ') || 'no shared features'}` : null)],
  [10, 'Does it repeat this system\'s own previous output without a reason?', () => (LAST.echoes.length ? LAST.echoes.map((e) => `${e.at} (${e.kind}, similarity ${e.similarity})`).join(', ') : 'no recorded project is organised alike')],
];

// ---- a board: compare the frames with each other ----
if (isBoard) {
  // Recomputed from the facts each frame keeps, as for a report.
  const frames = raw.frames.map((f) => ({ ...f, signature: f.facts && f.facts.structure ? designSignature(f.facts, f.facts.firstScreen) : null })).filter((f) => f.signature);
  if (!frames.length) { add('frames', 'NOT RUN', 'the board holds no signatures; render it again with this version of sketch_board.mjs'); finish(null); }
  for (let i = 0; i < frames.length; i++) for (let j = i + 1; j < frames.length; j++) {
    const c = compareSignatures(frames[i].signature, frames[j].signature);
    if (!c) continue;
    add(`frames ${frames[i].label}/${frames[j].label}`, c.similarity >= 0.8 ? 'FAIL' : c.similarity >= 0.65 ? 'WARN' : 'PASS',
      c.similarity >= 0.65 ? `similarity ${c.similarity}: ${c.shared.join('; ')}. One of them did not obey its cards.` : `similarity ${c.similarity}: they differ in ${c.differs.slice(0, 3).join('; ')}`);
  }
  for (const f of frames) {
    const t = matchTemplates(f.signature, mode)[0];
    if (t && t.score >= 0.75) add(`frame ${f.label}`, 'WARN', `measures as ${t.name} (${t.matched.join('; ')}). A sketch is rough; is this the frame's structure or a placeholder for it?`);
  }
  for (const f of raw.frames) if (f.layout) {
    const c = renderedClone(f.layout, otherLayouts(loadHistory(historyFile(argv)), projectId()));
    if (c.status !== 'CLEAR') add(f.clone && f.clone.status === 'CLONE' ? `clone ${f.label}` : `layout ${f.label}`, c.status === 'CLONE' ? 'FAIL' : 'WARN', c.text);
  }
  finish(frames[0].signature, { frames: frames.map((f) => ({ label: f.label, signature: f.signature })) });
}

// ---- a built page ----
const sig = signatureOfReport(raw);
if (!sig) { add('design facts', 'NOT RUN', 'the report has no design facts (audit_page.mjs ran with --plan-tiles 0, or could not render). Nothing structural can be said.'); finish(null); }

// 1. The category's stock pages.
const templates = matchTemplates(sig, mode);
LAST.templates = templates;
const best = templates[0];
if (best) {
  const why = `the page matches ${best.name} on ${best.matched.length} of ${best.of} features (${Math.round(best.score * 100)}% by weight): ${best.matched.join('; ')}`;
  if (justified[best.id] || justified.template) add('template', 'JUSTIFIED', `${why}. Justified in the direction: ${justified[best.id] || justified.template}`);
  else if (best.score >= 0.85) add('template', strictRegister ? 'FAIL' : 'WARN', `${why}. ${strictRegister ? `In the ${register} register that is the twin, built.` : 'In a Quiet register that can be right; the jury decides whether the conviction holds.'}`);
  else if (best.score >= 0.7) add('template', 'WARN', `${why}. Close enough to name in the jury's twin test.`);
  else add('template', 'PASS', `closest stock page is ${best.name} at ${Math.round(best.score * 100)}% (${best.matched.join('; ') || 'nothing shared'})`);
}

// 2. The direction it was built from.
if (kitFirst) { /* no sketch was chosen here: brief.json is held by the gate, the pieces by the ledger */ } else if (!direction) add('direction', 'NOT RUN', 'no --direction file: the build cannot be compared with the frame it was meant to carry');
else {
  const chosen = (direction.frames || []).find((f) => f.label === direction.chosen);
  if (!chosen || !chosen.signature) add('direction', 'NOT RUN', 'the direction file names no chosen frame with a declared signature');
  else {
    // What the build changed on purpose stays beside what was proposed: frame.built = { hero, lead, sequence, why }.
    const built = chosen.built && typeof chosen.built === 'object' && String(chosen.built.why || '').trim().split(/\s+/).length >= 8 ? chosen.built : null;
    const d = { ...chosen.signature, ...(built ? { ...(built.hero && { hero: built.hero }), ...(built.lead && { lead: built.lead }), ...(built.sequence && { sequence: built.sequence }) } : {}) }, gaps = [];
    if (d.hero && d.hero !== sig.hero) gaps.push(`the direction declares ${HERO_KINDS[d.hero] ? `${d.hero} (${HERO_KINDS[d.hero]})` : d.hero}, and the rendered first screen is ${sig.hero} (${HERO_KINDS[sig.hero] || 'unclassified'})`);
    if (d.lead && d.lead !== 'interface' && d.lead !== sig.lead) gaps.push(`the planned lead medium is ${d.lead} and the page measures as ${sig.lead}`);
    let order = null;
    if (Array.isArray(d.sequence) && d.sequence.length && sig.sequence.length) {
      order = compareSignatures({ sequence: d.sequence }, { sequence: sig.sequence });
      if (order && order.similarity !== null && order.similarity < 0.5) gaps.push(`the section order drifted (planned ${d.sequence.join(' › ')}, built ${sig.sequence.join(' › ')})`);
    }
    LAST.directionGap = gaps;
    if (!gaps.length) add('direction', 'PASS', `the build keeps the chosen frame's structure (${chosen.label}: ${d.hero}${order && order.similarity !== null ? `, section order similarity ${order.similarity}` : ''})${built ? ', as changed by decision: the reason is in the direction file, where a juror does not read it' : ''}`);
    else add('direction', d.hero && d.hero !== sig.hero ? 'FAIL' : 'WARN', `${gaps.join('; ')}. The jury reads this as a mismatch between direction and implementation unless the change was a decision, recorded on the chosen frame in the direction file: "built": { "hero": "…", "why": "<what changed and what it serves>" }.`);
  }
}

// 3. Does the idea reach past the first screen?
const after = sig.sequence.slice(1).filter((k) => k !== 'footer');
if (after.length >= 3 && sig.stockShare >= 0.6) {
  const stock = after.filter((k) => STOCK_SECTIONS.includes(k));
  const distinctive = !['centred-stack', 'split'].includes(sig.hero);
  add('reach', sig.stockShare >= 0.75 && ['expressive', 'radical'].includes(register) ? 'FAIL' : 'WARN',
    `${stock.length} of the ${after.length} sections after the opening are stock kinds (${[...new Set(stock)].join(', ')})${distinctive ? `: the page opens as ${sig.hero} and then becomes the category's page, so the device is a hero treatment` : ''}`);
} else if (after.length >= 3) add('reach', 'PASS', `${after.length} sections after the opening; ${Math.round((sig.stockShare || 0) * 100)}% are stock kinds`);
else add('reach', 'NOT RUN', 'fewer than three sections after the opening were measured');

// 3b. How things move, and the two execution defaults a casual brief lands on (type and palette).
{
  const report = Array.isArray(raw) ? raw[0] : raw;
  const wide = (report.viewports || []).filter((v) => v.design && v.design.type).sort((a, b) => parseInt(b.viewport, 10) - parseInt(a.viewport, 10))[0];
  const rv = wide && wide.design.motion ? wide.design.motion.reveals : null;
  const asked = new Map(((wide && wide.design.read && wide.design.read.questions) || []).map((q) => [q.id, q.text]));
  const loud = ['expressive', 'radical'].includes(register);
  if (justified.motion) add('motion', 'JUSTIFIED', `motion measured as ${sig.motion}. Justified in the direction: ${justified.motion}`);
  else if (sig.motion === 'fade-up') add('motion', loud ? 'FAIL' : 'WARN', `${rv ? `${Math.round(rv.fadeShare * 100)}% of the ${rv.revealed} elements that animate in` : 'the elements that animate in'} share one fade-up. ${loud ? `In the ${register} register that is the twin's motion: give the sections their own moments (kit.mjs list), or justify it in the direction.` : 'Name it in the jury\'s twin test.'}`);
  else if (sig.motion === 'still' && loud) add('motion', 'WARN', `nothing on the page moves as it is scrolled or entered, in the ${register} register. Is stillness the idea?`);
  else add('motion', rv ? 'PASS' : 'NOT RUN', rv ? `${rv.revealed} entrances measured: ${Object.entries(rv.kinds || {}).slice(0, 4).map(([k, n]) => `${k} ${n}`).join(', ') || 'none'}` : 'no reveal measurement in the report (audit_page.mjs from 0.5.0 measures it)');
  if (asked.has('common-type')) add('type', justified.type ? 'JUSTIFIED' : 'WARN', justified.type ? `${asked.get('common-type')} Justified: ${justified.type}` : asked.get('common-type'));
  if (asked.has('default-palette')) add('palette', justified.palette ? 'JUSTIFIED' : 'WARN', justified.palette ? `${asked.get('default-palette')} Justified: ${justified.palette}` : asked.get('default-palette'));
}

// 4. History and named pages.
const hfile = historyFile(argv);
const history = loadHistory(hfile);
const project = projectId();
const echoes = [];
for (const o of otherSignatures(history, project)) {
  const c = compareSignatures(sig, o.signature);
  if (c && c.similarity >= 0.8) echoes.push({ at: o.at, kind: o.kind, similarity: c.similarity, shared: c.shared });
}
LAST.echoes = echoes;
if (!hfile) add('history', 'NOT RUN', 'history disabled (--no-history)');
else if (echoes.length) add('history', 'WARN', echoes.map((e) => `organised like the project ${e.kind} on ${e.at} (similarity ${e.similarity}: ${e.shared.slice(0, 3).join('; ')})`).join(' · '));
else add('history', 'PASS', `no recorded project is organised alike (${otherSignatures(history, project).length} compared)`);
for (const other of many('against')) {
  const c = compareSignatures(sig, signatureOfReport(readJson(other, true)));
  if (!c) add(`against ${other}`, 'NOT RUN', 'that report has no design facts');
  else add(`against ${other}`, c.similarity >= 0.85 ? 'WARN' : 'PASS', `similarity ${c.similarity}${c.shared.length ? `: ${c.shared.slice(0, 4).join('; ')}` : ''}`);
}

// 5. The kit's layouts, worn. 6. The sketch that was chosen, kept.
const layout = layoutOf(raw);
{
  const c = renderedClone(layout, otherLayouts(history, project));
  if (!layout) add('clone', 'NOT RUN', 'the report has no layout facts (audit_page.mjs from 0.5.1 measures them)');
  else if (justified.clone) add('clone', 'JUSTIFIED', `${c.text} Justified in the direction: ${justified.clone}`);
  // A page begun from the kit (plan.kitFirst) stands near the layout it began as, and the ledger measures how far it has come
  // (foundation.mjs ledger). It fails here only when nothing has moved. An earlier project's layout is taken either way.
  else if (kitFirst && c.status !== 'CLEAR' && c.best.kind !== 'project') add('clone', c.best.score >= UNMOVED ? 'FAIL' : 'WARN', c.best.score >= UNMOVED ? `the first screen stands exactly where the kit's "${c.best.id}" stands (similarity ${c.best.score}): the kit is where this page begins, not what it is. Change what leads, its scale, or the line it stands on` : `the first screen still stands much as the kit's "${c.best.id}" does (similarity ${c.best.score}). Would somebody who knows the kit name it?`);
  else add('clone', c.status === 'CLONE' ? 'FAIL' : c.status === 'CLOSE' ? 'WARN' : 'PASS', c.text);
  const boardFile = opt('sketch'), board = boardFile ? readJson(boardFile) : null;
  const sketch = board && (board.frames || []).find((f) => f.label === (direction && direction.chosen));
  if (board && !(sketch && sketch.layout)) add('sketch', 'NOT RUN', 'the board holds no layout for the chosen frame');
  else if (sketch) {
    const s = rasterSimilarity(layout, sketch.layout), kept = s ? Math.max(s.fold, s.order || 0) : 0;
    // A sketch is rough, so the bar is low: below it the page opens with something else than what was chosen.
    add('sketch', kept < 0.25 ? 'FAIL' : kept < 0.4 ? 'WARN' : 'PASS', kept < 0.4 ? `the page does not open like the sketch that was chosen (${sketch.label}; ${Math.round(kept * 100)}% in the same places). The sketch was the decision: build it, or change the sketch and say why.` : `the page keeps its sketch (${sketch.label}; ${Math.round(kept * 100)}% in the same places)`);
  }
}

if (argv.includes('--remember')) {
  let mine = [...history.committed].reverse().find((c) => c.project === project);
  if (mine) mine.rendered = sig; else history.committed.push(mine = { at: today(), project, device: null, rendered: sig });
  if (layout) mine.layout = layout;
  const note = saveHistory(hfile, history);
  add('remember', note ? 'WARN' : 'PASS', note || `signature stored in ${hfile}`);
}
finish(sig);
