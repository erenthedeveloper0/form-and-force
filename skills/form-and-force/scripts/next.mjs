#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The one next step. A page has nine stages (a section seven, and sixteen where the idea is explored first: --explore), and
// the gate at the end lists everything that is open from the first minute on: an agent that reads the whole list at once skips to the part it likes, which is the markup. This reads
// the same files and the same evidence, finds the first stage that is not done, and prints that one: what it decides, what
// to read for it, what to run, which references F.O.R.C.E. has for it, and what proves it.
//
// It keeps no state of its own. A stage is done when its file holds or its evidence is there, so a stage that was undone
// by a later change comes back by itself, and a session that starts again knows where it is.
//
// Usage (from the project folder):
//   node next.mjs            the next step
//   node next.mjs --all      every stage in order, done or not
//   node next.mjs --json     { stage, of, id, does, read, run, force, open, done }
//
// Exit codes: 0 there is a next step, or nothing is open; 1 no build here; 2 bad input. Zero dependencies; Node 18+.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FACTS } from './brief.mjs';
import { checkSubject, filled } from './concept.mjs';
import { findBuild } from './evidence.mjs';
import { optionError } from './input.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const list = (v) => (Array.isArray(v) ? v : []);
// Frames that were dealt (a section, or --deal) have no ideas to find and no words to draft: one stage stands for the first
// seven, and of the rest only those are left that the gate asks of this plan.
const DEALT = { id: 'dealt', name: 'Answer the frames', does: 'What is true here, and what each dealt frame makes of it.', read: 'references/direction.md §2, §5, §7', run: ['fill in .ff/direction.json: the facts, and a position and a device for each frame', 'compose.mjs offer "<what the section holds>"   (three ways its content can stand)', 'direction_check.mjs .ff/direction.json'], gate: ['taste', 'concept', 'direction', 'copy'] };
const CHOICE = { id: 'sketch', name: 'The choice', does: 'Which frame the section is built from.', read: 'references/direction.md §9', force: 'sketch', run: ['start.mjs choose <A|B> --css <styles folder>/ff-tokens.css'], gate: ['plan'] };
function stagesFor(plan, checks) {
  if (plan && plan.kitFirst) return KIT_FIRST.filter((s) => plan.scope !== 'M' || !['benchmark', 'judge'].includes(s.id));
  if (!plan || plan.source === 'proposed') return STAGES;
  const asked = (s) => list(s.gate).some((id) => checks.has(id)), sketch = STAGES.findIndex((s) => s.id === 'sketch');
  // No draft and no score: nothing to compare the words with, and no acts to join.
  const without = (s) => (s.id !== 'build' ? s : { ...s, does: 'The section itself: pictures first, then the layout the frame asks for.', run: s.run.filter((c) => !(c.startsWith('copy.mjs') && !plan.copy) && !(c.startsWith('assemble.mjs') && !plan.flow)) });
  return [DEALT, checks.has('board') ? STAGES[sketch] : CHOICE, ...STAGES.slice(sketch + 1).filter(asked).map(without)];
}
const read = (f) => { try { const d = JSON.parse(fs.readFileSync(f, 'utf8')); return d && typeof d === 'object' ? d : null; } catch { return null; } };

// The default path: the kit is the foundation, and the idea, the bar and the words say what it is asked for.
export const KIT_FIRST = [
  { id: 'read', name: 'Read the subject', does: 'What is true here. Everything later stands on these facts.', read: 'references/brief.md §1', run: ['inspect_repo.mjs .', 'fill in "subject" in .ff/direction.json: the name, and the facts with their sources'] },
  { id: 'brief', name: 'The creative brief', does: 'What this is, its one idea and its one moment, what it always and never does, its voice and its look.', read: 'references/brief.md §2, §3', run: ['fill in .ff/brief.json', 'start.mjs brief --css <styles folder>/ff-tokens.css'], gate: ['plan'] },
  { id: 'benchmark', name: 'The bar', does: 'One Site of the Year, for what it does well and not for how it looks: three to five principles, each made this client\'s own.', read: 'references/benchmark.md', run: ['benchmark.mjs show   (another: benchmark.mjs use <slug>)', 'benchmark.mjs look   (the site itself, once)', 'fill in "here", "where" and "refine" in .ff/benchmark.json', 'benchmark.mjs check'], gate: ['browser', 'benchmark'] },
  { id: 'screens', name: 'Words and screens', does: 'Every section before there is a page: its one job, what the eye lands on, how loud it is, what moves, and its words.', read: 'references/brief.md §5, references/writing.md', run: ['copy.mjs init', 'fill in .ff/copy.json', 'copy.mjs check'], gate: ['copy'] },
  { id: 'kit', name: 'The kit, section by section', does: 'Which piece of the kit begins each section. Every section asks; every answer is looked at and read.', read: 'references/foundation.md §1, §2', run: ['foundation.mjs plan', 'foundation.mjs look   (all candidates in this site\'s colours: .ff/kit-look.jpg)', 'foundation.mjs open <the pieces you mean to use>', 'fill in "take", "because", "change" (and "not") in .ff/kit.json', 'foundation.mjs check'], gate: ['foundation'] },
  { id: 'assemble', name: 'The first page', does: 'The chosen pieces as one page, in the client\'s tokens. A foundation, not a finish.', read: 'references/foundation.md §3', run: ['foundation.mjs assemble --out <page.html>   (in an app: --as fragments --out <folder>)', 'open it and look: is it the right page, badly dressed?'], gate: ['assembled'] },
  { id: 'direct', name: 'Make it theirs', does: 'The real words and pictures, then the idea: what leads, how large, where it stands, what moves. The opening and the signature first.', read: 'references/foundation.md §4, references/component-craft.md, references/motion-craft.md', run: ['assets.mjs search "<what is in the picture>"', 'foundation.mjs section   (the next one to change: its markup and styles with their lines, its words, and what you said you would change)', 'change those lines where they are, one section after the other; never write the page again beside the kit\'s. Mark the one moment data-beat="SIG"', 'foundation.mjs ledger   (how far each piece has come)', 'copy.mjs page'], gate: ['kit use', 'copy page', 'idea', 'brief'] },
  { id: 'inspect', name: 'Look, and measure', does: 'What is broken, uneven, unreachable or slow, on the rendered page at every width.', read: 'references/floor.md, references/taste.md §13', run: ['slop_scan.mjs . --strict', 'kit.mjs check <url>', 'audit_page.mjs <url> --viewports jury --reduced', 'compose.mjs read <url>', 'taste.mjs measure', 'uniqueness.mjs <report.json> --direction .ff/direction.json --remember', 'interaction_check.mjs <url>'], gate: ['browser', 'slop', 'kit', 'sections', 'audit', 'measures', 'imagery', 'uniqueness', 'interactions'] },
  { id: 'judge', name: 'The judgement', does: 'Whether it is good, said by somebody who did not make it: against the brief, against the bar, and against the kit it came from.', read: 'references/jury.md', run: ['benchmark.mjs ask   (goes into the juror\'s brief)', 'one fresh juror fills .ff/jury.json from the rendered evidence. No agent may be started unasked? Then do not wait: sit the cold review (cold-self, references/jury.md §3), and say so in the report', 'jury_score.mjs .ff/jury.json'], gate: ['jury'] },
];

// Each stage: what it decides, what to read, what to run, the F.O.R.C.E. packet that belongs to it. `gate` names the checks
// of gate.mjs that prove it; `done` is for the stages before there is a plan, which the gate sees as one.
export const STAGES = [
  { id: 'read', name: 'Read the subject', does: 'What is true here. Everything later stands on these facts.', read: 'references/direction.md §2, references/concept.md §2', run: ['inspect_repo.mjs .', 'fill in "subject" in .ff/direction.json: fifteen facts of six kinds, and the brand material'] },
  { id: 'seeds', name: 'Twelve ideas', does: 'What only this subject could have. The obvious ones are written down first, and spent.', read: 'references/concept.md §3, §4', run: ['fill in "first" and "seeds" in .ff/concepts.json', 'concept_check.mjs --stage seeds'] },
  { id: 'treatments', name: 'Three treatments', does: 'The three strongest, beat by beat, each with one signature moment that can be built.', read: 'references/concept.md §5', run: ['fill in "treatments" in .ff/concepts.json', 'concept_check.mjs --stage treatments'] },
  { id: 'critic', name: 'One cold critic', does: 'Which idea is best, said by somebody who did not have it.', read: 'references/concept.md §6', run: ['concept_check.mjs critic-brief', 'one fresh context marks them in .ff/critic.json'] },
  { id: 'proposal', name: 'The proposal', does: 'Type, palette, motion and imagery for each idea.', read: 'references/concept.md §7, §8, references/typography.md, references/colour-and-imagery.md', run: ['fill in .ff/proposal.json', 'start.mjs check-proposal'] },
  { id: 'taste', name: 'The taste brief', does: 'What this site always does, never does, spends on and holds back; one job for each section.', read: 'references/taste.md §1', run: ['fill in .ff/taste.json', 'start.mjs check-proposal   (writes the plan and the empty sketches)'], gate: ['taste', 'concept', 'direction'] },
  { id: 'copy', name: 'The words', does: 'What the page says, before there is a page. The sketches are drawn with these words.', read: 'references/writing.md', run: ['copy.mjs init', 'fill in .ff/copy.json', 'copy.mjs check'], gate: ['copy'] },
  { id: 'sketch', name: 'Sketches, and a choice', does: 'Which idea holds as a picture. Decided by looking.', read: 'references/concept.md §9, references/direction.md §8, references/composition.md', force: 'sketch', run: ['draw each .ff/sketches/frame-*.html from nothing', 'sketch_board.mjs .ff/sketches/frame-*.html', 'start.mjs choose <A|B|C> --css <styles folder>/ff-tokens.css'], gate: ['board', 'plan'] },
  { id: 'layout', name: 'How each section stands', does: 'The sections under the first screen, each from the shape of its content, drawn as boxes before any markup.', read: 'references/composition.md §13, §14', run: ['compose.mjs init', 'compose.mjs draw --offers   (look, then choose)', 'fill in .ff/layout.json', 'compose.mjs check', 'compose.mjs draw   (the page as one row of boxes)'], gate: ['layout'] },
  { id: 'score', name: 'The score', does: 'The page as one shape: how long and how loud each act is, and what crosses each seam.', read: 'references/flow.md §2, §3', run: ['flow.mjs init', 'flow.mjs check', 'flow.mjs score-brief, one fresh critic', 'flow.mjs choose'], gate: ['score'] },
  { id: 'signature', name: 'The signature, alone', does: 'Whether the one moment works before anything leans on it.', read: 'references/flow.md §4, §5, references/motion-craft.md', force: 'motion', run: ['flow.mjs signature', 'flow.mjs spike-brief, one fresh juror', 'flow.mjs spike'], gate: ['signature', 'spike'] },
  { id: 'storyboard', name: 'The storyboard', does: 'Every act and seam as a rough frame, at two widths.', read: 'references/flow.md §6, §7', run: ['storyboard.mjs init', 'storyboard.mjs render', 'storyboard.mjs check', 'flow.mjs handoff'], gate: ['storyboard'] },
  { id: 'build', name: 'The build', does: 'The page itself: pictures first, then the acts, with the words of the draft.', read: 'references/flow.md §8, references/kit.md §4, references/component-craft.md', force: 'build', run: ['assets.mjs search "<what is in the picture>"', 'kit.mjs add <the frame\'s parts> --to <public folder>', 'assemble.mjs build', 'copy.mjs page'], gate: ['copy page', 'idea', 'imagery', 'brief', 'clone'] },
  { id: 'finish', name: 'One hand', does: 'One finish, one motion, one type across every seam; something taken out.', read: 'references/flow.md §9', run: ['compose.mjs read <url>   (how the sections stand, and what to change)', 'seams.mjs <url>', 'seams.mjs finish'], gate: ['sections', 'seams', 'integration'] },
  { id: 'floor', name: 'The floor', does: 'What is broken, unreachable, slow or uneven. Measured on the rendered page.', read: 'references/floor.md', run: ['slop_scan.mjs . --strict', 'kit.mjs check <url>', 'audit_page.mjs <url> --viewports jury --reduced', 'taste.mjs measure', 'uniqueness.mjs <report.json> --direction .ff/direction.json --remember', 'interaction_check.mjs <url>'], gate: ['browser', 'slop', 'kit', 'audit', 'measures', 'uniqueness', 'interactions'] },
  { id: 'judge', name: 'The judgement', does: 'Whether it is good, said by people who did not make it.', read: 'references/taste.md §14, references/jury.md', run: ['review.mjs predict, open, three fresh jurors, close', 'jury_score.mjs .ff/jury.json', 'force.mjs feedback <ids> --verdict used|adapted|unused'], gate: ['review', 'jury', 'refs'] },
];

const node = (script, args, cwd) => { const r = spawnSync(process.execPath, [path.join(HERE, script), ...args], { cwd, encoding: 'utf8', timeout: 90000 }); try { return JSON.parse(r.stdout); } catch { return null; } };
// A file is answered when no slot of its template is left in it.
const slots = (v) => (typeof v === 'string' ? (/^<[\s\S]*>$/.test(v.trim()) ? 1 : 0) : v && typeof v === 'object' ? Object.values(v).reduce((n, x) => n + slots(x), 0) : 0);

// Before there is a plan the gate has one line for six stages. These read the files themselves, and never call
// check-proposal, which counts its tries.
function beforeBrief(ff, scope) {
  const subject = (read(path.join(ff, 'direction.json')) || {}).subject || {}, facts = list(subject.facts).filter((f) => f && filled(f.text)), [need, kinds] = FACTS[scope] || FACTS.L, missing = [];
  if (!filled(((subject.brand || {}).name || {}).text)) missing.push('no name (subject.brand.name.text)');
  if (facts.length < need) missing.push(`${facts.length} of ${need} facts, from ${kinds} kinds of source`);
  if (missing.length) return ['read', missing];
  const b = read(path.join(ff, 'brief.json')), left = b ? slots(b) : 0;
  return ['brief', [!b ? '.ff/brief.json is not there' : left ? `${left} slot(s) of .ff/brief.json are still empty` : 'the brief is written and not checked: start.mjs brief checks it, and writes the plan, the tokens and the benchmark']];
}
function beforePlan(ff, cwd) {
  const direction = read(path.join(ff, 'direction.json')) || {}, subject = direction.subject || {}, facts = list(subject.facts).filter((f) => f && filled(f.text)), critic = read(path.join(ff, 'critic.json')), proposal = read(path.join(ff, 'proposal.json')), taste = read(path.join(ff, 'taste.json'));
  const say = (o) => (o ? list(o.issues).filter((i) => i.level === 'fail').map((i) => `${i.where}: ${i.text}`) : ['the check could not run: run it by hand']);
  const missing = checkSubject(subject).filter((i) => i.level === 'fail').map((i) => i.text);
  if (facts.length < 15) missing.unshift(`${facts.length} of fifteen facts`);
  if (missing.length) return ['read', missing];
  for (const stage of ['seeds', 'treatments']) { const o = node('concept_check.mjs', ['--stage', stage, '--json'], cwd); if (!o || o.status !== 'PASS') return [stage, say(o)]; }
  if (!critic || !critic.scores || slots(critic.scores)) return ['critic', ['nobody has marked the treatments yet']];
  const left = proposal ? slots(proposal) : 0;
  if (!proposal || !list(proposal.frames).length || left) return ['proposal', [left ? `${left} slot(s) of .ff/proposal.json are still empty` : '.ff/proposal.json is not answered']];
  if (!taste || !filled((taste.idea || {}).line)) return ['taste', ['.ff/taste.json is not written']];
  return ['taste', ['the plan is not written yet: check-proposal reads all of it, and writes it']];
}

export async function nextStep(cwd) {
  const ff = path.join(cwd, '.ff'), plan = read(path.join(ff, 'plan.json')), request = read(path.join(ff, 'request.json'));
  if (!plan && !request) return null;
  const scope = (plan || (request.reading || {})).scope || 'L';
  if (!plan && request.kitFirst) { const all = KIT_FIRST.filter((s) => scope !== 'M' || !['benchmark', 'judge'].includes(s.id)), [id, open] = beforeBrief(ff, scope), at = all.findIndex((s) => s.id === id); return { scope, all, at, stage: all[at], open: open.map((text) => ({ id, text, fix: null })), done: all.slice(0, at).map((s) => s.id), frame: null }; }
  if (!plan) { const [id, open] = beforePlan(ff, cwd); const at = STAGES.findIndex((s) => s.id === id); return { scope, all: STAGES, at, stage: STAGES[at], open: open.map((text) => ({ id, text, fix: null })), done: STAGES.slice(0, at).map((s) => s.id), frame: null }; }
  // The gate judges every stage from here on; its checks are asked for in the order of the work, not of its list.
  const { evaluate } = await import('./gate.mjs');
  const r = evaluate(cwd), by = new Map(r.checks.map((c) => [c.id, c])), frame = (plan.chosen && plan.chosen.label) || null;
  const all = stagesFor(plan, by), stages = all.map((s) => ({ ...s, open: list(s.gate).map((id) => by.get(id)).filter((c) => c && !c.ok) }));
  // A later check can pass on a page nobody has started (nothing is ruled out on an empty page), so nothing after the first
  // open stage is called done.
  const at = stages.findIndex((s) => s.open.length);
  return { scope, all, at, stage: at < 0 ? null : stages[at], open: at < 0 ? [] : stages[at].open, done: stages.slice(0, at < 0 ? stages.length : at).map((s) => s.id), frame, notRun: r.notRun, skipped: r.skipped };
}

const command = (c) => (/^[a-z_]+\.mjs\b/.test(c) ? `node "${path.join(HERE, c.split(' ')[0])}"${c.includes(' ') ? c.slice(c.indexOf(' ')) : ''}` : c);
async function main() {
  const argv = process.argv.slice(2), flag = (n) => argv.includes(`--${n}`);
  if (flag('help') || argv.includes('-h')) {
    const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
    console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); return 0;
  }
  const wrong = optionError(argv, { flags: ['all', 'json'] });
  if (wrong) { console.error(`next: ${wrong}`); return 2; }
  const cwd = findBuild(process.cwd()), n = cwd && (await nextStep(cwd));
  if (!n) { console.error('next: no build is open here. For a page, a site or a section: node start.mjs "<the brief, in the user\'s words>"'); return 1; }
  if (flag('json')) { console.log(JSON.stringify({ stage: n.at + 1, of: n.all.length, id: n.stage && n.stage.id, does: n.stage && n.stage.does, read: n.stage && n.stage.read, run: n.stage ? n.stage.run : [], force: (n.stage && n.stage.force) || null, open: n.open.map((c) => ({ id: c.id, text: c.text, fix: c.fix })), done: n.done }, null, 2)); return 0; }
  if (flag('all')) { n.all.forEach((s, i) => console.log(`${n.stage && i === n.at ? '→' : n.done.includes(s.id) ? '✓' : ' '} ${String(i + 1).padStart(2)}  ${s.name.padEnd(24)} ${s.does}`)); return 0; }
  if (!n.stage) { console.log(`Every stage is done.${n.notRun && n.notRun.length ? ` Not run, for want of a browser: ${n.notRun.join(', ')}.` : ''} Close it: ${command('gate.mjs')}   then report (assets/report-template.md)`); return 0; }
  const s = n.stage, L = [`STAGE ${n.at + 1} of ${n.all.length} · ${s.name}`, s.does, ''];
  for (const c of n.open.slice(0, 5)) L.push(`  open  ${c.text}${c.fix ? `\n        → ${c.fix}` : ''}`);
  if (n.open.length > 5) L.push(`        and ${n.open.length - 5} more`);
  L.push('', `Read  ${s.read}`, 'Do', ...s.run.map((c, i) => `  ${i + 1}. ${command(c)}`));
  if (s.force && n.at >= n.all.findIndex((x) => x.id === 'sketch')) L.push(`Study ${command(`force.mjs packet${n.frame ? '' : ' --frame A'} --stage ${s.force}`)}${n.frame ? '' : '   (then each of the others)'}`);
  L.push(n.at + 1 < n.all.length ? `\nThen  node next.mjs again. After this: ${n.all[n.at + 1].name.toLowerCase()}.` : '\nThen  node next.mjs again.');
  console.log(L.join('\n'));
  return 0;
}
if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) process.exit(await main());
