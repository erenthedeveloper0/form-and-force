#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Check the concept before anything is drawn. Reads .ff/concepts.json (twelve
// seeds, what killed the obvious ones, three treatments), the subject in
// .ff/direction.json and the critic's record in .ff/critic.json, and refuses
// what would waste a sketch: a concept any competitor could use, a spread with
// no idea about the brand itself, a beat nothing can build, a kit part with no
// job, a breach of the brief, a critic who read the rationale. Then it ranks
// the treatments from the critic's marks.
//
// Usage:
//   node concept_check.mjs [.ff/concepts.json] [--stage seeds|treatments|critic] [--scope L|XL] [--json]
//                                         each stage includes the ones before it; the default is critic
//   node concept_check.mjs moves [--json]  the moves and lenses a seed may answer, with their questions
//   node concept_check.mjs template        a blank concepts file to fill in
//   node concept_check.mjs critic-brief    write the critic's two pages: the subject first, then the treatments
//
// It checks that the work was done and holds together. Whether an idea is good
// is for the critic, then for whoever looks at the board (references/concept.md).
// Exit: 0 PASS, 1 FAIL (the report says what to answer again), 2 usage or
// unreadable input. Zero dependencies; Node 18+.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONCEPT, MOVES, TEMPLATE, checkCritic, checkSeeds, checkSubject, checkTreatments, criticBrief, keepFirst } from './concept.mjs';
import { record } from './evidence.mjs';
import { SHAPES, optionError, shapeError } from './input.mjs';
import { limitsFor } from './limits.mjs';

const argv = process.argv.slice(2);
const flag = (n) => argv.includes('--' + n);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const die = (m) => { console.error('concept_check: ' + m); process.exit(2); };
const readJson = (f, must = true) => {
  let d;
  try { d = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { if (!must && e.code === 'ENOENT') return null; die(`cannot read ${f} (${e.code || e.message})`); }
  if (!d || typeof d !== 'object' || Array.isArray(d)) die(`${f} is not a JSON object`);
  const bent = shapeError(d, SHAPES[path.basename(f, '.json')] || []);
  if (bent) die(`${f}: ${bent}`);
  return d;
};

if (flag('help') || argv.includes('-h')) {
  const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
  console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(0);
}
{ const wrong = optionError(argv, { values: ['stage', 'scope'], flags: ['json'] }); if (wrong) die(wrong); }
const cmd = ['moves', 'template', 'critic-brief'].includes(argv[0]) ? argv[0] : null;

if (cmd === 'template') { console.log(JSON.stringify(TEMPLATE, null, 2)); process.exit(0); }
if (cmd === 'moves') {
  if (flag('json')) console.log(JSON.stringify(MOVES, null, 2));
  else {
    for (const m of MOVES) console.log(`${m.id.padEnd(22)} ${m.name}. From ${m.input}.\n${''.padEnd(23)}Ask: ${m.ask}\n${''.padEnd(23)}Goes wrong as: ${m.trap}`);
    console.log('\nThe deck\'s lenses are questions too: node deal.mjs deck lenses');
  }
  process.exit(0);
}

const file = (!cmd && argv.find((a, i) => !a.startsWith('--') && !['--stage', '--scope'].includes(argv[i - 1]))) || path.join('.ff', 'concepts.json');
const dir = path.dirname(file);
const doc = readJson(file);
const direction = readJson(path.join(dir, 'direction.json'), false) || {};
const request = readJson(path.join(dir, 'request.json'), false) || {};
const proposal = readJson(path.join(dir, 'proposal.json'), false) || {};
const given = proposal.fingerprint || {}, reading = request.reading || {};
const pick = (k) => (given[k] && !/^</.test(String(given[k])) ? given[k] : null) || reading[k];
const register = String(pick('register') || direction.register || 'expressive').toLowerCase();
const scope = opt('scope') || pick('scope') || direction.scope || 'L';
const ctx = { subject: direction.subject || {}, register, scope, limits: limitsFor(path.dirname(path.resolve(dir))), prompts: request.prompts || [], look: request.look || [], recentMoves: (request.recent && request.recent.moves) || [], recentIdeas: (request.recent && request.recent.ideas) || [], spent: request.spent || [],
  constraints: [...new Set([...(reading.constraints || []), ...(given.constraints || [])])], brandName: direction.subject && direction.subject.brand && direction.subject.brand.name && direction.subject.brand.name.text };
const treatments = Array.isArray(doc.treatments) ? doc.treatments : [];
if (!cmd && keepFirst(doc, ctx, request)) { ctx.spent = request.spent; fs.writeFileSync(path.join(dir, 'request.json'), JSON.stringify(request, null, 2) + '\n'); }

if (cmd === 'critic-brief') {
  const open = checkTreatments(doc, ctx).filter((i) => i.level === 'fail');
  if (open.length) { console.error(`concept_check: the treatments are not ready for a critic (${open.length} open; first: ${open[0].where}: ${open[0].text}). Run: node concept_check.mjs --stage treatments`); process.exit(1); }
  const out = path.join(dir, 'critic-brief.md');
  const pages = criticBrief({ brief: request.brief || direction.project || '', subject: ctx.subject, treatments, register });
  fs.writeFileSync(out, pages.first); fs.writeFileSync(path.join(dir, 'critic-treatments.md'), pages.second);
  console.log(`critic's brief: ${out}\nGive this file, and nothing else, to one fresh context (a subagent or a second session) or to the user. It asks for six ideas first, and then sends the critic to the treatments. The answer is ${path.join(dir, 'critic.json')}. Then: node concept_check.mjs`);
  process.exit(0);
}

const stage = opt('stage', 'critic');
if (!['seeds', 'treatments', 'critic'].includes(stage)) die('--stage takes seeds, treatments or critic');
const issues = [...checkSubject(ctx.subject), ...checkSeeds(doc, ctx)];
if (stage !== 'seeds') issues.push(...checkTreatments(doc, ctx));
let ranking = [];
let next = stage === 'seeds' ? 'escalate the three strongest survivors into treatments' : 'node concept_check.mjs critic-brief, and give the file to one fresh context';
if (stage === 'critic') {
  const c = checkCritic(readJson(path.join(dir, 'critic.json'), false), treatments, { scope, register, look: ctx.look, facts: ctx.subject.facts });
  issues.push(...c.issues); ranking = c.ranking;
  if (ranking.length && !ranking.some((r) => r.passes)) {
    const bar = `No treatment reaches the bar (${CONCEPT.critic.bar}/100, and each dimension's minimum)`;
    if ((doc.round || 1) < 2) issues.push({ where: 'critic', level: 'fail', text: `${bar}. Write new seeds once: set "round": 2, keep the critic's note in mind, and escalate three new treatments.` });
    else issues.push({ where: 'critic', level: 'warn', text: `${bar} after a second round. Go on with the best, ${ranking[0].id}, and say in the report that it fell short (${ranking[0].low.join(', ') || `${ranking[0].total}/100`}).` });
  }
  next = 'node start.mjs check-proposal';
}
const fails = issues.filter((i) => i.level === 'fail');
const status = fails.length ? 'FAIL' : 'PASS';
record('concept check', { stage, pass: !fails.length, fails: fails.length, best: ranking[0] ? ranking[0].id : null });
if (flag('json')) console.log(JSON.stringify({ status, stage, register, scope, round: doc.round || 1, issues, ranking, next: fails.length ? null : next }, null, 2));
else {
  const s = Array.isArray(doc.seeds) ? doc.seeds : [];
  console.log(`concept_check: ${file} · ${register} · ${s.length} seeds (${s.filter((x) => x.verdict === 'kill').length} killed, ${s.filter((x) => x.verdict === 'push').length} pushed) · ${treatments.length} treatments`);
  for (const i of issues) console.log(`  ${i.level === 'fail' ? '!' : '?'} ${i.where}: ${i.text}`);
  for (const [n, r] of ranking.entries()) console.log(`  ${n + 1}. ${r.id}  ${r.total}/100${r.passes ? '' : `  below the bar${r.low.length ? `: ${r.low.join(', ')}` : ''}`}`);
  console.log(`CONCEPT: ${status}. ${fails.length ? 'Answer these again.' : `Next: ${next}`}`);
}
process.exit(fails.length ? 1 : 0);
