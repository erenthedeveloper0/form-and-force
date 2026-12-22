#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The flow stage, between the chosen frame and the build (references/flow.md). The page is composed as one piece before
// any of it is built: three scores from three arcs, one chosen cold; a signature chosen by eye from rough films and
// then proven alone at full finish; a storyboard; and one folder for each builder, so that many hands build one page.
//
// Usage, in the order it is done:
//   node flow.mjs init                     three empty scores in .ff/scores/, from the chosen frame and the taste
//                                          brief, each with an arc dealt away from the last runs
//   node flow.mjs check [file] [--json]    hold the scores, or the chosen one, to the rules
//   node flow.mjs score-brief              the three scores without names, for one fresh critic
//   node flow.mjs choose                   the critic's choice becomes .ff/flow.json
//   node flow.mjs signature [--take]       a page for the rough film of each signature candidate; after the blind pick
//                                          (review.mjs pick … signature), --take writes the winner into the score
//   node flow.mjs spike-brief              the signature alone, at full finish and filmed: a pack for one fresh juror
//   node flow.mjs spike [--json]           its marks: 18 of 25 passes, with no mark of 1
//   node flow.mjs spike --accept|--more "<the user's words>"   after three rounds without a pass, the user decides
//   node flow.mjs handoff                  .ff/handoff/<builder>/ with everything that builder needs, and lead.md
// To read:
//   node flow.mjs arcs [--deal]            the shapes a page can take, or the three this run was dealt
//   node flow.mjs vocab [--verb <verb>]    the techniques by verb, and the hand-offs
//
// Options: --json, --history <file> | --no-history. Exit: 0 it holds · 1 not yet · 2 nothing to read, or usage.
// Zero dependencies; Node 18+. Only spike-brief needs a browser.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';
import { grammarOf, layoutOf } from './composition.mjs';
import { passage } from './copy.mjs';
import { filled, said } from './concept.mjs';
import { fileDigest, latest, loadEvidence, record } from './evidence.mjs';
import { historyFile, loadHistory, projectId, rememberTaste } from './history.mjs';
import { optionError, shapeError, SHAPES } from './input.mjs';
import { countReview, outOfRounds, packReview, PASS, reopen, roundsIn, ROUNDS, seal, shuffle, VAGUE, WHO } from './jurors.mjs';
import { rng } from './propose.mjs';
import { ARCS, arcOf, BENCH, boardShot, checkFlow, checkSet, dealArcs, describe, drawArc, handoffOf, loadBuild, madeOfAct, readJson, scoreDigest, seamsOf, shapeDigest, signatureDigest, STAGE, stageKeys, techOf, VOCAB } from './score.mjs';
import { checkTaste, contextOf, decisionsOf, readTaste, recentTaste, sheet } from './taste.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), argv = process.argv.slice(2);
const flag = (n) => argv.includes('--' + n), opt = (n) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null; };
const list = (v) => (Array.isArray(v) ? v : []);
class Stop extends Error { constructor(m, code = 1) { super(m); this.code = code; } }
const put = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof d === 'string' ? d : JSON.stringify(d, null, 2) + '\n'); };
const LETTERS = ['X', 'Y', 'Z'], DRAFTS = ['A', 'B', 'C'];
// What a fresh critic marks in a score, 1 to 5. Thirty in all.
export const SCORE_MARKS = {
  order: 'The order does work: name two parts and say what breaks when they change places',
  peak: 'One place it builds to, and that place is worth the way there',
  signature: 'The signature could only stand on this subject\'s page, and its return says something new',
  seams: 'You can see each part become the next; nothing just appears',
  close: 'The end answers the beginning',
  distance: 'It is not the page you expected, and not one of the recent ones',
};
export const SCORE_PASS = 20;
export const SPIKE_MARKS = {
  physicality: 'It has weight, momentum and response: it answers the hand or the scroll, and settles',
  material: 'It is made of something: light, depth, surface. Not drawn flat, not a glow',
  surprise: 'The second state, or the change, was not what the first frame led you to expect',
  meaning: 'From the film alone you could say what this brand is or does',
  replay: 'You would do it again, or show it to somebody',
};

const recentArcs = (dir) => { const f = historyFile(argv); return f ? recentTaste(loadHistory(f), projectId(dir)).map((c) => c.taste.arc).filter(Boolean).slice(-3) : []; };
const context = (b, flow) => ({ register: b.register || flow.register, scope: b.scope, subject: b.subject, taste: b.taste, treatment: b.treatment, recentArcs: recentArcs(b.dir) });
const scoresDir = (b) => path.join(b.dir, '.ff', 'scores');
const needPlan = (b) => { if (!b.plan || !b.plan.chosen) throw new Stop('no frame is chosen yet: the score is written for the chosen one (node start.mjs choose <A|B|C>)', 2); };
const readFlow = (f) => { let d; try { d = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { throw new Stop(`${path.relative(process.cwd(), f)} ${e.code === 'ENOENT' ? 'is not there' : 'is not JSON'}`, 2); } const wrong = shapeError(d, SHAPES.flow); if (wrong) throw new Stop(`${path.relative(process.cwd(), f)}: ${wrong}`, 2); return d; };
const drafts = (b) => Object.fromEntries(DRAFTS.filter((k) => fs.existsSync(path.join(scoresDir(b), `${k}.json`))).map((k) => [k, readFlow(path.join(scoresDir(b), `${k}.json`))]));

// The words were written before the sketches (.ff/copy.json); each act starts with those of its row.
function wordsOf(b, row) { let d = null; try { d = JSON.parse(fs.readFileSync(path.join(b.dir, '.ff', 'copy.json'), 'utf8')); } catch { /* an older build has none */ } const s = d && list(d.sections).find((x) => x && x.id === row); return s ? passage(s) : ''; }

// ---- three drafts ----------------------------------------------------------------------------------
export function draft(b, arc) {
  const rows = list(b.taste && b.taste.ledger), t = b.treatment || {}, sigRow = ((b.taste && list(b.taste.spend)[0]) || {}).on || 'open', step = arc && arc.step ? `<${arc.step}>` : undefined;
  const act = (r, i, last) => ({ id: `A${i + 1}`, row: r.id, title: '<a few words, as the visitor would call it>', beat: r.id === 'open' ? 'O1 SIG' : r.id, role: i === 0 ? 'open' : r.section === 'form' ? 'act' : last ? 'close' : 'explain | prove | decide', loud: r.loud, screens: i === 0 ? 2 : 1.5, held: 0, ...(step ? { step } : {}),
    task: r.job, technique: r.loud === 'quiet' ? null : '<technique id, or null in a quiet act>', fact: '<fact id>', earned: '<why this technique is true here>', shows: '<what is seen to happen, in this act\'s own terms>', copy: wordsOf(b, r.id),
    ...(i ? { enter: { handoff: '<hand-off id>', crosses: '<what goes over the seam>', how: '<what the visitor sees while the last act becomes this one>' } } : {}),
    owner: r.id === sigRow ? 'signature' : `builder-${i}`, details: ['<one input, one change>'], reduced: '<the designed still version>', phone: '<the designed touch version>',
    ...(r.loud === 'loud' ? { material: { kind: 'type | code | interface | model | photo | film | scan', what: '<the surface, the light on it, what is seen up close>', origin: '<for anything brought in: polyhaven:<id>, ambientcg:<id>, a page, the owner>', licence: '<CC0, CC BY, own work, the owner\'s>', lit: '<for code: the light map or scan it is lit or surfaced with>' } } : {}) });
  return {
    version: 2, register: b.register || 'expressive', scope: b.scope, sharedCanvas: false,
    arc: { id: arc ? arc.id : '<arc id>', why: '<why this subject has this shape>', peak: '<act id>' },
    verb: { id: Object.keys(VOCAB.verbs).join(' | '), fact: t.fact || '<fact id>', states: ['<for reveal and transform: the first true state>', '<and the second>'] },
    thread: { what: '<one small thing that travels the whole page>', fact: '<fact id>', opens: '<how it appears>', changes: { A2: '<what it is here>', A3: '<and here>' }, closes: '<what has become of it>' },
    signature: { act: '<act id>', technique: '<technique id>', input: ['scroll'], keyboard: '<designed>', phone: '<designed>', reduced: '<designed>', returns: { act: '<a later act>', change: '<what is different>' },
      candidates: ['S1', 'S2', 'S3'].map((id) => ({ id, fact: '<a different fact for each>', technique: '<technique id>', does: '<what is seen, from the first second to the last>', input: ['scroll'] })) },
    atmosphere: Object.fromEntries(VOCAB.atmosphere.map((k) => [k, ''])),
    acts: rows.length ? rows.map((r, i) => act(r, i, i === rows.length - 1)) : [act({ id: 'open', loud: 'loud', job: '<its one job>' }, 0, false)],
    lead: [], details: ['<site-wide: links, focus, press, cursor, numbers, form states, idle>'],
    performance: { first: '<what paints first>', heavy: '<the heaviest thing, and when it starts loading>', phone: '<what a phone does not get, and what it gets instead>' },
  };
}
function init() {
  const b = loadBuild(); needPlan(b);
  if (b.plan.source === 'dealt') throw new Stop('this plan was dealt (start.mjs --deal), so there is no treatment to write a taste brief or a score for. Build from the frame that was chosen; the gate says that taste and flow were not asked for. For both, begin again without --deal');
  if (!b.taste) throw new Stop('there is no taste brief to compose to: node taste.mjs init');
  const kept = drafts(b), arcs = dealArcs(`${b.plan.seed || b.plan.created}:${b.plan.chosen.label}`, recentArcs(b.dir)), made = [];
  DRAFTS.forEach((k, i) => { if (!kept[k]) { put(path.join(scoresDir(b), `${k}.json`), draft(b, arcs[i])); made.push(`${k}: ${arcs[i].name}. ${arcs[i].does}. Needs ${arcs[i].needs}.`); } });
  console.log(made.length ? `Three scores to write in .ff/scores/, each a different shape, verb and fact:\n  ${made.join('\n  ')}\nAn arc no fact of this subject can carry may be swapped for another (node flow.mjs arcs). Then: node flow.mjs check` : 'The three scores are there already: node flow.mjs check');
  return 0;
}

// ---- check --------------------------------------------------------------------------------------------
const show = (label, r) => { for (const x of r.issues) console.log(`  ${x.level === 'fail' ? 'x' : '?'} ${x.where}: ${x.text}`); console.log(`${label}: ${r.status} · ${r.arc || 'no arc'} · ${r.acts} acts, ${r.screens} screens · signature ${r.signature || '?'} · ${r.crossing} seams carry something`); };
function check() {
  const b = loadBuild(), named = argv.slice(1).find((a, i) => !a.startsWith('--') && argv[i] !== '--history'), one = named ? path.resolve(named) : path.join(b.dir, '.ff', 'flow.json');
  if (named || fs.existsSync(one)) {
    const flow = readFlow(one), r = checkFlow(flow, context(b, flow));
    if (one === path.join(b.dir, '.ff', 'flow.json')) record('flow check', { pass: r.status === 'PASS', arc: r.arc, acts: r.acts, signature: r.signature, flow: scoreDigest(b.dir) }, b.dir);
    if (flag('json')) console.log(JSON.stringify(r, null, 2)); else { console.log(`  ${drawArc(flow)}`); show('SCORE', r); }
    return r.status === 'PASS' ? 0 : 1;
  }
  const all = drafts(b); if (!Object.keys(all).length) throw new Stop('no score yet: node flow.mjs init', 2);
  const each = Object.fromEntries(Object.entries(all).map(([k, f]) => [k, checkFlow(f, context(b, f))])), set = checkSet(all), pass = !set.length && Object.values(each).every((r) => r.status === 'PASS');
  if (flag('json')) console.log(JSON.stringify({ status: pass ? 'PASS' : 'FAIL', scores: each, set }, null, 2));
  else { for (const [k, r] of Object.entries(each)) { console.log(`\n${k}  ${drawArc(all[k])}`); show(`SCORE ${k}`, r); } for (const s of set) console.log(`  x ${s}`); console.log(pass ? '\nThree scores that differ. Next: node flow.mjs score-brief' : '\nSCORES: not yet'); }
  return pass ? 0 : 1;
}

// ---- one critic, cold ------------------------------------------------------------------------------------
function scoreBrief() {
  const b = loadBuild(), all = drafts(b), set = checkSet(all), bad = Object.entries(all).filter(([, f]) => checkFlow(f, context(b, f)).status !== 'PASS').map(([k]) => k);
  if (set.length || bad.length) throw new Stop(`the scores do not hold yet${bad.length ? ` (${bad.join(', ')})` : `: ${set.join('; ')}`}: node flow.mjs check`);
  const salt = crypto.randomBytes(8).toString('hex'), order = shuffle(DRAFTS, rng(salt)), f = historyFile(argv), recent = f ? recentTaste(loadHistory(f), projectId(b.dir)) : [];
  put(path.join(scoresDir(b), 'deal.json'), { at: new Date().toISOString(), salt, letters: Object.fromEntries(order.map((k, i) => [LETTERS[i], seal(salt, LETTERS[i], k)])), digests: Object.fromEntries(DRAFTS.map((k) => [k, fileDigest(path.join(scoresDir(b), `${k}.json`))])) });
  const pb = b.plan.playbook || {}, stock = list(pb.sections || pb.expects).map((s) => (typeof s === 'string' ? s : s.section || s.name || s.id)).filter(Boolean), twin = [].concat(pb.twin || []).join(' ').replace(/[.\s]+$/, '');
  put(path.join(scoresDir(b), 'brief.md'), `# Choose the shape of a page

Three plans for one page are waiting in the file beside this one. You wrote none of them. Read this page, do what it asks, and only then open the other. Write only \`choice.json\`.

The request was: "${b.plan.brief || ''}"

Write in "expected" in \`choice.json\` the page you would expect for that request: its parts, in order, and its one effect. Save it. Then open \`scores.md\` and leave "expected" as it is.
`);
  put(path.join(scoresDir(b), 'scores.md'), `# Three scores

If "expected" in \`choice.json\` is still empty, go back to \`brief.md\` first.

## 1. What the page must not be

${twin ? `The page this category usually gets: ${twin}` : `The page this category usually gets${stock.length ? `: ${stock.join(', ')}` : ', as you wrote it'}`}.
${recent.length ? `Shapes the last runs used: ${recent.map((c) => [c.taste.arc && (arcOf(c.taste.arc) || {}).name, c.taste.verb && `it ${c.taste.verb}s`].filter(Boolean).join(', ')).filter(Boolean).join(' · ') || 'none recorded'}.` : 'No earlier run is recorded, so "distance" is measured against the usual page and the one you expected.'}

## 2. The three

One bar for each part: its height is how loud it is, its length how long it runs.

${order.map((k, i) => `### ${LETTERS[i]}\n\n${describe(all[k])}`).join('\n\n')}

## 3. Mark each from 1 to 5

${Object.entries(SCORE_MARKS).map(([k, v]) => `- **${k}** ${v}`).join('\n')}

1 is absent, 3 works, 5 is an example you would show a colleague. Beside each mark, say which part it rests on. Then pick one, and say what to change first in it. A pick needs ${SCORE_PASS} of 30 and no mark of 1. If none has that, pick none: "pick": "none", and say what all three lack.
`);
  put(path.join(scoresDir(b), 'choice.json'), { critic: { who: WHO.join(' | '), wrote: false }, expected: '', scores: Object.fromEntries(LETTERS.map((l) => [l, Object.fromEntries(Object.keys(SCORE_MARKS).map((k) => [k, { mark: 0, seen: '<which part, and what in it>' }]))])), pick: 'X | Y | Z | none', why: '', fix: '' });
  console.log('Wrote .ff/scores/brief.md. Give that file to one fresh context that has seen nothing of this work. It says what it expects first, then opens scores.md, and answers in .ff/scores/choice.json. Then: node flow.mjs choose');
  return 0;
}
export function readChoice(c, deal) {
  const out = [], sums = {}, who = c.critic || {};
  if (!WHO.includes(who.who) || who.wrote !== false) out.push(`critic: who is one of ${WHO.join(', ')}, and wrote is false`);
  if (!said(c.expected, 8)) out.push('expected: the page you would have expected, written before reading');
  for (const l of LETTERS) { const m = (c.scores || {})[l] || {}; sums[l] = 0; for (const k of Object.keys(SCORE_MARKS)) { const x = m[k] || {}; if (!Number.isInteger(x.mark) || x.mark < 1 || x.mark > 5) out.push(`${l}.${k}: a whole number from 1 to 5`); else { sums[l] += x.mark; if (!said(x.seen, 4) || VAGUE.test(x.seen)) out.push(`${l}.${k}: say which part it rests on, and what is there`); } } }
  if (!LETTERS.includes(c.pick) && c.pick !== 'none') out.push('pick: X, Y, Z or none');
  if (!said(c.why, 6) || VAGUE.test(c.why || '')) out.push('why: what decided it');
  if (!said(c.fix, 5)) out.push('fix: what to change first');
  if (out.length) return { errors: out };
  const ones = LETTERS.includes(c.pick) ? Object.entries(c.scores[c.pick]).filter(([, m]) => m.mark === 1).map(([k]) => k) : [], best = Math.max(...Object.values(sums));
  if (c.pick !== 'none' && sums[c.pick] < best) return { errors: [`pick: ${c.pick} has ${sums[c.pick]} and another has ${best}; the pick and the marks disagree`] };
  const from = LETTERS.includes(c.pick) ? DRAFTS.find((k) => seal(deal.salt, c.pick, k) === deal.letters[c.pick]) : null;
  return { errors: [], sums, from, total: from ? sums[c.pick] : best, pass: !!from && sums[c.pick] >= SCORE_PASS && !ones.length, ones };
}
function choose() {
  const b = loadBuild(), deal = readJson(path.join(scoresDir(b), 'deal.json')), c = readJson(path.join(scoresDir(b), 'choice.json'));
  if (!deal || !c) throw new Stop('no choice to read: node flow.mjs score-brief, then one fresh critic', 2);
  const changed = DRAFTS.filter((k) => fileDigest(path.join(scoresDir(b), `${k}.json`)) !== deal.digests[k]); if (changed.length) throw new Stop(`score ${changed.join(', ')} changed after the critic was given it: node flow.mjs score-brief again`);
  const r = readChoice(c, deal); if (r.errors.length) throw new Stop(`the choice cannot be read yet:\n  ${r.errors.join('\n  ')}`);
  const had = latest(loadEvidence(b.dir), 'score choice'), round = had && !had.pass ? (had.round || 1) + 1 : 1;
  record('score choice', { pass: r.pass, from: r.from, total: r.total, of: 30, round, cold: c.critic.who === 'self-cold' }, b.dir);
  if (!r.pass) { console.log(`SCORES: none is good enough (${r.from ? `${r.from}: ${r.total} of 30${r.ones.length ? `, ${r.ones.join(' and ')} marked 1` : ''}` : `best ${r.total} of 30`}; ${SCORE_PASS} and no mark of 1 pass).\n  What to change: ${c.fix}\n  ${round >= ROUNDS ? 'That was the third time. Show the user the three scores and what the critic said, and ask which way to go.' : 'Write them again where the critic says, or take other arcs, then: node flow.mjs check'}`); return 1; }
  const flow = { ...readFlow(path.join(scoresDir(b), `${r.from}.json`)), chosen: { from: r.from, total: r.total, of: 30, why: c.why, fix: c.fix } };
  // The score somebody has worked on since the last choice is not lost: it is laid beside the drafts.
  const at = path.join(b.dir, '.ff', 'flow.json'), had1 = fs.existsSync(at) ? fs.readFileSync(at, 'utf8') : null; let aside = null;
  if (had1 !== null && had1 !== JSON.stringify(flow, null, 2) + '\n') { let k = 1; while (fs.existsSync(path.join(scoresDir(b), `set-aside-${k}.json`))) k++; aside = path.join(scoresDir(b), `set-aside-${k}.json`); fs.renameSync(at, aside); }
  put(at, flow);
  const { taste } = readTaste(b.dir), h = historyFile(argv); if (h) rememberTaste(h, projectId(b.dir), decisionsOf({ taste, frame: b.frame, flow }));
  console.log(`SCORES: ${r.from}, ${arcOf(flow.arc.id).name}, ${r.total} of 30. It is .ff/flow.json now.\n  ${drawArc(flow)}\n  Why: ${c.why}\n  Change first: ${c.fix}${aside ? `\n  The score that was in .ff/flow.json is in ${path.relative(b.dir, aside)} now.` : ''}\nMake that change, then node flow.mjs check, then node flow.mjs signature`);
  const h1 = h ? loadHistory(h) : null, again = h1 && taste ? checkTaste(taste, contextOf(readTaste(b.dir), { history: h1, project: projectId(b.dir) })).find((i) => i.where === 'repeats') : null;
  if (again) console.log(`  ! ${again.text}`);
  return 0;
}

// ---- the signature, by eye ---------------------------------------------------------------------------------
export function checkCandidates(flow, facts = null) {
  const c = list((flow.signature || {}).candidates), out = [];
  if (c.length < 3) out.push(`${c.length} candidate(s); three or more`);
  for (const x of c) { if (!/^\w+$/.test(x.id || '')) out.push('each candidate has an id: S1, S2, S3'); if (!techOf(x.technique)) out.push(`${x.id}: "${x.technique}" is not in the vocabulary`); if (!said(x.fact, 1) || (facts && !facts.has(x.fact))) out.push(`${x.id}: a fact that exists`); if (!said(x.does, 8)) out.push(`${x.id}: does: what is seen, from the first second to the last`); if (!list(x.input).length) out.push(`${x.id}: input`); }
  const same = c.map((x) => x.fact).filter((f, i, a) => a.indexOf(f) !== i); if (same.length) out.push(`two candidates stand on ${[...new Set(same)].join(', ')}: three films of one thought are one film`);
  if (c.length >= 3 && new Set(c.map((x) => x.technique)).size < 2) out.push('every candidate uses one technique');
  return out;
}
const PREVIS = (c, tokens) => `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${c.id}</title>
<!-- A rough film, not a finished thing. ${c.does}
     Input: ${list(c.input).join(', ')}. Blocks, plain shapes, greys and one accent. Real timing, real weight, real size.
     No type beyond one line, no texture, no polish: what is chosen here is the movement and the idea in it. -->
${tokens ? `<link rel="stylesheet" href="${tokens}">\n` : ''}<style>html{background:#d9d9d9;color:#222}body{margin:0;min-height:300vh;font:16px/1.4 system-ui}</style>
<main></main>
<script type="module"></script>
</html>
`;
function signature() {
  const b = loadBuild(), file = path.join(b.dir, '.ff', 'flow.json'), flow = readFlow(file), facts = list(b.subject.facts).length ? new Set(b.subject.facts.map((f) => f.id)) : null, bad = checkCandidates(flow, facts), c = list((flow.signature || {}).candidates);
  if (bad.length) throw new Stop(`the signature needs candidates to choose from (signature.candidates in .ff/flow.json):\n  ${bad.join('\n  ')}`);
  const pages = c.map((x) => path.join(b.dir, '.ff', 'signature', x.id, 'index.html'));
  if (!flag('take')) {
    const made = c.filter((x, i) => { if (fs.existsSync(pages[i])) return false; put(pages[i], PREVIS(x, null)); return true; });
    console.log(`${made.length ? `Wrote ${made.map((x) => `.ff/signature/${x.id}/index.html`).join(', ')}. ` : ''}Make each a rough film of a few seconds, in greys, with real timing. Then film each and let three jurors choose blind:\n${c.map((x) => `  node motion_strip.mjs .ff/signature/${x.id}/index.html --trigger ${list(x.input).includes('scroll') ? 'scroll:0-1800' : list(x.input).includes('time') ? 'load' : '<click:selector | key:Space | hover:selector>'} --clip viewport --out .ff/signature/${x.id}`).join('\n')}\n  node review.mjs pick open signature --files ${c.map((x) => `.ff/signature/${x.id}/strip.jpg`).join(',')} --task "The one moment a visitor would tell somebody about"\n  node review.mjs pick close signature, then node flow.mjs signature --take`);
    return 0;
  }
  const pick = latest(loadEvidence(b.dir), 'taste pick', (r) => r.name === 'signature'); if (!pick) throw new Stop('no blind pick called "signature" has been closed: node flow.mjs signature says how');
  // Every film was in the choice, and it was not the builder's own eye alone that made it, unless it says so.
  const inPick = list(pick.order).flatMap((f) => String(f).split(/[\\/]/)), left = c.filter((x) => !inPick.includes(x.id)).map((x) => x.id); if (left.length) throw new Stop(`the choice was made without ${left.join(', ')}: every candidate is filmed and laid before the jurors (node flow.mjs signature)`);
  if (pick.jurors < 3 && !list(pick.who).some((w) => w === 'user' || w === 'self-cold')) throw new Stop(`${pick.jurors} juror(s) chose. Three do, or the user, or you alone where no fresh context can be started, and then it says so: node review.mjs pick open signature --files …`);
  const won = c.find((x) => String(pick.winner).split(/[\\/]/).includes(x.id)); if (!won) throw new Stop(`the pick chose ${pick.winner}, which is none of ${c.map((x) => x.id).join(', ')}`);
  const t = techOf(won.technique), act = list(flow.acts).find((a) => a.id === flow.signature.act), before = flow.signature.technique;
  flow.signature = { ...flow.signature, picked: won.id, technique: won.technique, input: won.input };
  if (flow.verb.id !== t.verb || flow.verb.fact !== won.fact) flow.verb = { ...flow.verb, id: t.verb, fact: won.fact };
  if (act) { act.technique = won.technique; act.fact = won.fact; }
  const back = list(flow.acts).find((a) => a.id === (flow.signature.returns || {}).act); if (back && back.technique === before) back.technique = won.technique;
  put(file, flow);
  const r = checkFlow(flow, context(b, flow));
  record('signature', { pass: true, picked: won.id, technique: won.technique, jurors: pick.jurors, cold: list(pick.who).includes('self-cold'), signature: signatureDigest(flow) }, b.dir);
  console.log(`SIGNATURE: ${won.id}, ${t.name}: ${won.does}`);
  if (r.status !== 'PASS') { console.log('The score has to follow it:'); show('SCORE', r); return 1; }
  console.log('Now build it alone at full finish in .ff/spike/index.html, with its real material, phone and reduced versions, and film it:\n  node motion_strip.mjs .ff/spike/index.html --trigger <its input> --clip viewport --reduced --out .ff/spike\n  node flow.mjs spike-brief');
  return 0;
}

// ---- the spike --------------------------------------------------------------------------------------------------
const spikeDir = (b) => path.join(b.dir, '.ff', 'spike');
const spikeState = (b) => roundsIn(path.join(spikeDir(b), 'rounds.json'));
export const madeOf = (flow) => madeOfAct(list(flow.acts).find((x) => x.id === (flow.signature || {}).act));
// Twice low on material with the same source: another shader will not help, another source might.
export const sourceSpent = (rounds, now) => { const low = rounds.filter((r) => r.madeOf === now && r.marks && r.marks.material <= 2); return low.length >= 2 ? low.length : 0; };
// The files the page is made of, in every folder of it, without its films and reviews.
const FILMED = /^(?:rounds\.json|motion\.json|strip\.jpg|(?:full|reduced)-\d+\.jpg)$/;
const partsOf = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)).flatMap((e) => { const p = path.join(dir, e.name); return e.isDirectory() ? (/^(?:review-\d+|shots|frames)$/.test(e.name) ? [] : partsOf(p)) : FILMED.test(e.name) || e.name.startsWith('.') ? [] : [p]; }) : []);
const newest = (dir) => Math.max(0, ...partsOf(dir).map((p) => fs.statSync(p).mtimeMs));
const pageOf = (dir) => { const h = crypto.createHash('sha256'); for (const p of partsOf(dir)) h.update(path.relative(dir, p)).update(fs.readFileSync(p)); return h.digest('hex').slice(0, 16); };
async function spikeBrief() {
  const b = loadBuild(), flow = readFlow(path.join(b.dir, '.ff', 'flow.json')), dir = spikeDir(b), st = spikeState(b), page = path.join(dir, 'index.html');
  if (!fs.existsSync(page)) throw new Stop('no spike yet: the signature alone, at full finish, in .ff/spike/index.html');
  if (outOfRounds(st)) throw new Stop(`${st.rounds.length} rounds without a pass. Show the user the film and the marks, then: node flow.mjs spike --more "<their words>", or --accept "<their words>"`);
  const spent = sourceSpent(st.rounds, madeOf(flow)); if (spent) throw new Stop(`material was marked 2 or less ${spent} times with the same source (${madeOf(flow)}). Change what it is made of, not the shader: a scan, a photograph, a model or a light map (node assets.mjs material search "<the thing>"), and write it in the act's "material"`);
  const films = loadEvidence(b.dir).runs.filter((r) => r.tool === 'motion strip' && [r.target, r.strip].some((f) => /(?:^|[\\/])\.ff[\\/]spike[\\/]/.test(String(f))) && Date.parse(r.at) >= newest(dir) - 1000 && fs.existsSync(path.resolve(b.dir, r.strip || '')));
  if (!films.length) throw new Stop('no film of the spike as it is now. A still cannot show weight or settling:\n  node motion_strip.mjs .ff/spike/index.html --trigger <its input> --clip viewport --reduced --out .ff/spike');
  const now = pageOf(dir), again = reopen(st, dir, now); if (again) throw new Stop(`${again}: node flow.mjs spike counts one, and a change to .ff/spike/ opens the next`);
  const n = st.rounds.length + 1, to = path.join(dir, `review-${n}`), shown = [...new Map(films.slice(-3).map((r) => [r.strip, r])).values()], browser = await launch('flow');
  let sealed; try {
    sealed = await packReview(browser, to, { lens: 'motion', title: 'One moment, seen cold', things: SPIKE_MARKS, read: 'say in one sentence what this brand is or does, from the film alone',
      pictures: shown.map((r, i) => ({ file: path.resolve(b.dir, r.strip), as: `film-${i + 1}.jpg`, says: `${String(r.trigger)}, ${r.width} px wide` })),
      about: `a moment from a website, built alone, as a strip of frames in time from left to right. It is driven by ${list(flow.signature.input).join(', ')}. A second strip in the same picture, if there is one, is what people see who asked for less motion.` });
  } finally { await browser.close(); }
  st.open = { n, sealed, page: now, madeOf: madeOf(flow), signature: signatureDigest(flow), at: new Date().toISOString() }; put(path.join(dir, 'rounds.json'), st);
  console.log(`Round ${n} of the spike is in .ff/spike/review-${n}/. Give that folder to one fresh context, and nothing else. Then: node flow.mjs spike`);
  return 0;
}
export const scoreSpike = (d, sealed) => countReview(d, SPIKE_MARKS, sealed);
function spike() {
  const b = loadBuild(), st = spikeState(b), file = path.join(spikeDir(b), 'rounds.json'), last = st.rounds[st.rounds.length - 1];
  for (const k of ['accept', 'more']) if (flag(k)) {
    if (!said(opt(k), 2)) throw new Stop(`--${k} takes the user's own words, in quotes`, 2);
    if (st.rounds.length < ROUNDS || !last || last.pass) throw new Stop(`only after three rounds without a pass, and there ${st.rounds.length === 1 ? 'was 1' : `were ${st.rounds.length}`}`);
    if (k === 'more') st.more++; else st.accepted = { words: opt(k), at: new Date().toISOString(), round: last.n };
    put(file, st); if (k === 'accept') record('spike review', { pass: false, accepted: true, total: last.total, marks: last.marks, round: last.n, signature: last.signature, report: path.relative(b.dir, file) }, b.dir);
    console.log(k === 'more' ? 'One more round.' : `Accepted at ${last.total} of 25, in the user's words. The report says that it did not pass.`); return 0;
  }
  if (!st.open) throw new Stop('no review of the spike is open: node flow.mjs spike-brief', 2);
  const d = readJson(path.join(spikeDir(b), `review-${st.open.n}`, 'answers.json')), r = scoreSpike(d, st.open.sealed);
  if (r.status === 'EYE') { delete st.open; put(file, st); }
  if (r.errors.length) throw new Stop(`the review cannot be counted:\n  ${r.errors.join('\n  ')}`);
  const round = { n: st.open.n, pass: r.status === 'PASS', total: r.total, marks: r.marks, page: st.open.page, madeOf: st.open.madeOf, signature: st.open.signature, read: d.read, first: d.first, cold: d.juror.who === 'self-cold' };
  st.rounds.push(round); delete st.open; put(file, st);
  const stop = outOfRounds(st);
  record('spike review', { pass: round.pass, verdict: round.pass ? 'PASS' : stop ? 'STOP' : 'AGAIN', total: r.total, marks: r.marks, round: round.n, signature: round.signature, cold: round.cold, report: path.relative(b.dir, file) }, b.dir);
  if (flag('json')) console.log(JSON.stringify({ ...round, stop }, null, 2));
  else console.log(`SPIKE, round ${round.n}: ${round.pass ? 'PASS' : stop ? 'STOP' : 'not yet'} · ${r.total} of 25 (${Object.entries(r.marks).map(([k, n]) => `${k} ${n}`).join(' · ')})\n  Seen as: ${d.read}\n  Change first: ${d.first}\n  ${round.pass ? 'Next: node storyboard.mjs init' : stop ? 'Three rounds without a pass. Show the user the film, the marks and this line, and ask whether to go on.' : r.marks.meaning <= 2 ? 'Meaning is low: the verb or the fact is wrong. Take another candidate (node flow.mjs signature).' : sourceSpent(st.rounds, round.madeOf) ? 'Material was low twice: change its source, not the shader.' : 'The idea reads. Rebuild what the juror named first, film it again, and give it to somebody new.'}`);
  return round.pass ? 0 : 1;
}

// ---- one folder for each builder ---------------------------------------------------------------------------------
const orderOf = (flow) => { const sig = (list(flow.acts).find((a) => a.id === (flow.signature || {}).act) || {}).owner, all = [...new Set(list(flow.acts).map((a) => a.owner))]; return { first: sig, rest: all.filter((o) => o !== sig) }; };
// What several acts use, with what each script says about itself in its first comment.
export function sharedFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(dir, f)).isFile() && !/(?:^|[\\/])(?:lib[\\/]|\.)/.test(f)).sort().map((f) => {
    const head = /\.m?js$/.test(f) ? fs.readFileSync(path.join(dir, f), 'utf8').split('\n') : [], from = head.findIndex((l) => l.startsWith('//') && !/SPDX/.test(l));
    if (/\.css$/.test(f)) { const c = /\/\*([\s\S]*?)\*\//.exec(fs.readFileSync(path.join(dir, f), 'utf8')); return { file: f.split(path.sep).join('/'), says: c ? c[1].replace(/\s+/g, ' ').trim() : '' }; }
    const to = from < 0 ? 0 : head.slice(from).findIndex((l) => !l.startsWith('//')); return { file: f.split(path.sep).join('/'), says: from < 0 ? '' : head.slice(from, from + (to < 0 ? 12 : to)).map((l) => l.replace(/^\/\/ ?/, '')).join(' ').trim() };
  });
}
export function contract(flow, { keys = stageKeys(), brief = '', shared = [] } = {}) {
  const sig = flow.signature || {};
  return `# The contract every builder keeps

Written by flow.mjs from .ff/flow.json and from the code of ff-stage.js.${brief ? ` The request: "${brief}"` : ''}
Register: ${flow.register}. The page ${(flow.verb || {}).id}s${list((flow.verb || {}).states).length === 2 ? ` (${flow.verb.states.join(' → ')})` : ''}. Its signature is ${sig.technique}, in ${sig.act}, and it comes back in ${(sig.returns || {}).act}.
Its shape: ${(arcOf((flow.arc || {}).id) || {}).name}. ${drawArc(flow)}

## The stage

Your act registers once: \`FFStage.act('<id>', { mount(el, stage) { …; return () => { /* clean up */ } } })\`. \`el\` is your section. This is everything \`stage\` has. What is not in this list does not exist:

${keys.map((k) => `- \`stage.${k.call}\` ${k.note}`).join('\n')}

${flow.sharedCanvas ? 'WebGL acts draw into the one canvas behind the page, through `stage.view`.' : 'The page has no shared canvas: at most one act draws in WebGL, through `stage.view`. Ask the lead before you add another.'} You start no animation loop, no WebGL context, no smooth scroller and no scroll listener of your own.

${shared.length ? `## Shared files\n\nSeveral acts use these, so nobody changes them alone. A script takes them as \`../shared/<file>\`; HTML and CSS as \`shared/<file>\`.\n\n${shared.map((s) => `- \`${s.file}\`${s.says ? ` ${s.says}` : ''}`).join('\n')}\n\n` : ''}${list(flow.lead).length ? `## Decided for everybody\n\n${list(flow.lead).map((x) => `- ${x}`).join('\n')}\n\n` : ''}## Every seam

${seamsOf(flow).map((s) => `- **${s.from} → ${s.to}**, ${(handoffOf(s.by) || { name: s.by }).name}: ${s.how}${s.crosses ? ` What crosses: ${s.crosses}.` : ''}`).join('\n')}

The act that leaves prepares its last frame and shares what crosses (\`stage.share\`). The act that arrives takes it (\`stage.shared\`) and plays the seam on \`stage.enter\`. Both see the frame of the seam in \`frames/\`.

## The thread

${(flow.thread || {}).what}. It opens: ${(flow.thread || {}).opens} ${Object.entries((flow.thread || {}).changes || {}).map(([k, v]) => `In ${k}: ${v}`).join(' ')} It ends: ${(flow.thread || {}).closes}

## The air

${VOCAB.atmosphere.filter((k) => filled((flow.atmosphere || {})[k])).map((k) => `- ${k}: ${flow.atmosphere[k]}`).join('\n')}
The lead adds grain and grade once, for the whole page. You add none.
`;
}
// How the section stands, as it was drawn (.ff/layout.json): a builder starts from the boxes, not from a habit.
function standsAs(dir, row) {
  let doc = null; try { doc = JSON.parse(fs.readFileSync(path.join(dir, '.ff', 'layout.json'), 'utf8')); } catch { return []; }
  const r = list(doc && doc.sections).find((x) => x && x.id === row); if (!r || r.take === 'sketch' || filled(r.plain) || !filled(r.take)) return [];
  const l = layoutOf(r.take), g = grammarOf(r); return ['', `## How it stands: ${l ? l.name : 'its own layout'}`, '', `${filled(r.how) ? r.how : l ? l.how : ''}`, '', `- With the heading covered it still says: ${r.seen}`, `- ${Object.entries(g).map(([k, v]) => `${k} ${v}`).join(', ')}`, `- At 390: ${r.phone}`, ...(l ? [`- Not: ${l.trap}`] : []), ...(l && l.kit ? [`- To study, never to copy: node force.mjs show ${l.kit}`] : [])];
}
function actBrief(flow, a, taste, dir) {
  const i = flow.acts.indexOf(a), t = techOf(a.technique), sig = flow.signature || {}, row = list(taste && taste.ledger).find((r) => r.id === a.row), prev = flow.acts[i - 1], next = flow.acts[i + 1], h = a.enter && handoffOf(a.enter.handoff), nh = next && next.enter && handoffOf(next.enter.handoff);
  return [`# ${a.id}: ${a.title}`, '', `${a.role}, ${a.loud}, ${a.screens} screen${Number(a.screens) === 1 ? '' : 's'}${a.held ? `, of which ${a.held} held` : ''}.${a.beat ? ` Beat: ${a.beat}.` : ''}${a.step ? ` Its step in the arc: ${a.step}.` : ''}`, '', `**The visitor's task here:** ${a.task}`,
    ...(row ? ['', `**From the ledger (${row.id}):** its one job: ${row.job} What leads: ${row.dominant}. Words: ${a.words || row.words} at most. Already left out: ${row.cut}`] : []), '', `**The words:** ${filled(a.copy) ? a.copy : 'not given yet. Ask the lead for them before you set any: words are not a builder\'s to invent.'}`, ...standsAs(dir, a.row),
    '', ...(t ? [`## What happens: ${t.name}`, '', ...(a.shows ? [a.shows, ''] : []), `The kind of thing it is: ${t.does}.`, '', `- True here because: ${a.earned} (${a.fact})`, `- Nearest kit parts: ${t.kit.length ? `${t.kit.join(', ')} (kit.mjs show <id>)` : 'none; write it'}`, `- Less motion: ${a.reduced}`, `- Phone: ${a.phone}`] : ['## Nothing performs here', '', 'A quiet act: familiar forms, set with great care.']),
    ...(a.material ? ['', `## Made of`, '', `${a.material.kind}: ${a.material.what}${filled(a.material.origin) ? ` From ${a.material.origin}, ${a.material.licence}.` : ''}${filled(a.material.lit) ? ` Lit or surfaced with ${a.material.lit}.` : ''} Its files are in the project already, or the lead fetches them. Never draw in code what a scan or a photograph should be.`] : []),
    ...(a.id === sig.act ? ['', '## This is the signature', '', `It was chosen by eye and has passed on its own. Bring \`.ff/spike/\` into the page unchanged in kind. Keyboard: ${sig.keyboard} Phone: ${sig.phone} Less motion: ${sig.reduced}`] : []),
    ...(a.id === (sig.returns || {}).act ? ['', '## The signature comes back here', '', `${sig.returns.change} Use the signature's own code; do not copy it.`] : []),
    '', '## In and out', '', prev ? `- Reached from ${prev.id} (${prev.title}) by ${h ? h.name.toLowerCase() : a.enter.handoff}: ${a.enter.how || ''}${filled(a.enter.crosses) ? ` What crosses: ${a.enter.crosses}.` : ''}` : '- The page opens here.', next ? `- Left for ${next.id} (${next.title}, ${next.owner}) by ${nh ? nh.name.toLowerCase() : next.enter && next.enter.handoff}: ${(next.enter && next.enter.how) || ''}` : '- The page ends here.',
    '', '## Small responses, all of them', '', ...(list(a.details).length ? a.details.map((d) => `- ${d}`) : ['- Those of the whole page.']), ''].join('\n');
}
function handoff() {
  const b = loadBuild(), flow = readFlow(path.join(b.dir, '.ff', 'flow.json')), r = checkFlow(flow, context(b, flow)), ev = loadEvidence(b.dir);
  if (r.status !== 'PASS') { show('SCORE', r); throw new Stop('the score does not hold, so nothing is handed out'); }
  const ctx = contextOf(readTaste(b.dir)), unfit = b.taste ? checkTaste(b.taste, ctx).filter((x) => x.level === 'fail') : [{ where: 'taste.json', text: 'is not there' }]; if (unfit.length) throw new Stop(`the taste brief does not hold (${unfit[0].where}: ${unfit[0].text}): node taste.mjs check`);
  const sp = latest(ev, 'spike review'), sb = latest(ev, 'storyboard review');
  if (!sp || (!sp.pass && !sp.accepted) || sp.signature !== signatureDigest(flow)) throw new Stop(sp && (sp.pass || sp.accepted) ? 'the signature changed after its spike was reviewed: film and review it again' : `the signature has not passed on its own${sp ? ` (${sp.total} of 25)` : ''}: node flow.mjs spike-brief. No section is built around a moment that does not work`);
  if (!sb || (!sb.pass && !sb.accepted) || sb.shape !== shapeDigest(flow)) throw new Stop(sb && (sb.pass || sb.accepted) ? 'the acts or seams changed after the storyboard was reviewed: node storyboard.mjs render, brief, check' : 'the storyboard has not passed: node storyboard.mjs init');
  const out = path.join(b.dir, '.ff', 'handoff'), ord = orderOf(flow), builders = {}; for (const a of flow.acts) (builders[a.owner] ||= []).push(a);
  fs.rmSync(out, { recursive: true, force: true });
  const shared = path.join(b.dir, '.ff', 'shared'), tokens = path.join(b.dir, '.ff', 'tokens.css'), words = contract(flow, { brief: b.plan && b.plan.brief, shared: sharedFiles(shared) }), seams = seamsOf(flow);
  for (const [who, acts] of Object.entries(builders)) {
    const to = path.join(out, who.replace(/[^\w-]+/g, '-')), near = seams.filter((s) => acts.some((a) => a.id === s.from || a.id === s.to)).map((s) => s.id);
    put(path.join(to, 'brief.md'), acts.map((a) => actBrief(flow, a, b.taste, b.dir)).join('\n\n---\n\n')); put(path.join(to, 'contract.md'), words);
    put(path.join(to, 'taste.md'), `# What this page is, and is not\n\nEvery builder works to this one filter. Where a brief leaves something open, this decides.\n\n\`\`\`\n${sheet(b.taste, ctx)}\n\`\`\`\n`);
    fs.copyFileSync(path.join(HERE, '..', 'assets', 'builder-rules.md'), path.join(to, 'rules.md')); fs.copyFileSync(STAGE, path.join(to, 'ff-stage.js')); if (fs.existsSync(tokens)) fs.copyFileSync(tokens, path.join(to, 'tokens.css'));
    for (const id of [...acts.map((a) => a.id), ...near]) for (const w of [1440, 390]) { const f = boardShot(b.dir, id, w); if (fs.existsSync(f)) { fs.mkdirSync(path.join(to, 'frames'), { recursive: true }); fs.copyFileSync(f, path.join(to, 'frames', path.basename(f))); } }
  }
  const bench = path.join(b.dir, '.ff', 'acts'); fs.mkdirSync(bench, { recursive: true }); fs.copyFileSync(STAGE, path.join(bench, 'ff-stage.js')); fs.copyFileSync(BENCH, path.join(bench, 'bench.html')); if (fs.existsSync(tokens)) fs.copyFileSync(tokens, path.join(bench, 'tokens.css'));
  if (fs.existsSync(shared)) fs.cpSync(shared, path.join(bench, 'shared'), { recursive: true });
  const loud = flow.acts.filter((a) => a.loud === 'loud' && a.id !== flow.signature.act && a.id !== flow.signature.returns.act).map((a) => a.id);
  put(path.join(out, 'lead.md'), `# The lead's order of work

1. **${ord.first}** brings the signature in first (${builders[ord.first].map((a) => a.id).join(', ')}): the others share what it shares.
2. Then all at once, one builder for each folder, and nothing but that folder: ${ord.rest.map((o) => `**${o}** (${builders[o].map((a) => a.id).join(', ')})`).join('; ') || 'nobody else'}.
3. Each hands back \`.ff/acts/<id>/\` with act.html, act.css, act.js and note.md${loud.length ? `. For ${loud.join(', ')} also a second version of the key moment, in \`.ff/acts/${loud[0]}-b/\`, both filmed. Choose without knowing which is which: \`node review.mjs pick open act-${loud[0]} --files <strips> --jurors 1\`` : ''}.
4. \`node assemble.mjs check\`, then \`node assemble.mjs build --shell <page> --out <page>\`: the acts in the order of the score.
5. You are now the only hand. One finish over the whole page, one motion, one type. \`node seams.mjs <url>\` lays every seam and every length side by side. Take something out. Write it in .ff/integration.json; \`node seams.mjs finish\`.
6. The floor, the taste review in rounds, the jury.
`);
  put(path.join(out, 'manifest.json'), { version: 2, created: new Date().toISOString(), flow: scoreDigest(b.dir), first: ord.first, parallel: ord.rest, builders: Object.fromEntries(Object.entries(builders).map(([k, v]) => [k, v.map((a) => a.id)])) });
  record('handoff', { pass: true, builders: Object.keys(builders).length, shape: shapeDigest(flow) }, b.dir);
  const mute = flow.acts.filter((a) => !filled(a.copy)).map((a) => a.id); if (mute.length) console.log(`  ! no words yet for ${mute.join(', ')}: write them as "copy" in .ff/flow.json and hand off again, or a builder will invent them`);
  console.log(`HAND-OFF: ${Object.keys(builders).length} folder(s) in .ff/handoff/, and lead.md. First ${ord.first}; then together ${ord.rest.join(', ') || 'nobody'}.`);
  return 0;
}

// ---- to read ----------------------------------------------------------------------------------------------------------
function arcs() {
  const b = loadBuild(), dealt = flag('deal') && b.plan ? dealArcs(`${b.plan.seed || b.plan.created}:${(b.plan.chosen || {}).label}`, recentArcs()) : ARCS.arcs;
  if (flag('json')) { console.log(JSON.stringify(dealt, null, 2)); return 0; }
  for (const a of dealt) console.log(`${a.id}: ${a.name} (${ARCS.families[a.family]})\n  ${a.does}\n  Needs ${a.needs}.${a.step ? ` In each act, step: ${a.step}.` : ''}\n  Usual fault: ${a.fault}\n`);
  return 0;
}
function vocab() {
  const v = opt('verb'); if (v && !VOCAB.verbs[v]) throw new Stop(`no verb "${v}": ${Object.keys(VOCAB.verbs).join(', ')}`, 2);
  if (flag('json')) { console.log(JSON.stringify(v ? VOCAB.techniques.filter((t) => t.verb === v) : VOCAB, null, 2)); return 0; }
  for (const [id, x] of Object.entries(VOCAB.verbs)) if (!v || id === v) { console.log(`\n${id.toUpperCase()}: ${x.does}\n  needs: ${x.needs}`); for (const t of VOCAB.techniques.filter((y) => y.verb === id)) console.log(`  ${t.id.padEnd(16)} ${t.cost.padEnd(4)} ${t.does}\n  ${''.padEnd(21)}earned if ${t.earnedIf}`); }
  if (!v) for (const [g, name] of Object.entries(VOCAB.groups)) { console.log(`\nHAND-OFFS. ${name}`); for (const h of VOCAB.handoffs.filter((x) => x.group === g)) console.log(`  ${h.id.padEnd(16)} ${h.does}\n  ${''.padEnd(16)} needs ${h.needs}`); }
  return 0;
}

async function main() {
  const cmd = argv[0];
  if (!cmd || ['-h', '--help', 'help'].includes(cmd) || flag('help')) { const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2); console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); return cmd ? 0 : 2; }
  const wrong = optionError(argv, { values: ['verb', 'accept', 'more', 'history'], flags: ['json', 'deal', 'take', 'no-history'] }); if (wrong) throw new Stop(wrong, 2);
  const run = { init, check, 'score-brief': scoreBrief, choose, signature, 'spike-brief': spikeBrief, spike, handoff, arcs, vocab }[cmd];
  if (!run) throw new Stop(`"${cmd}" is not a command. See --help.`, 2);
  return run();
}
if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) {
  try { process.exitCode = await main(); } catch (e) { if (!(e instanceof Stop)) throw e; console.error('flow: ' + e.message); process.exitCode = e.code; }
}
