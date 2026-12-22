#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The taste review: rounds that can only go up (references/taste.md §14). The builder writes down what it expects and
// what this round took away. Three fresh jurors, one for each lens, are first checked on pairs with a known answer.
// They compare this round with the best one so far, side by side, without being told which is which, and then mark both,
// so that nothing they are handed says which one is new. The round is kept if two of three would keep it. After three
// rounds without a pass it stops, and the user sees where it stands.
//
// Usage:
//   node review.mjs predict --marks art=18,type=17,motion=16 --why "<where it is weakest>"
//                           [--removed "<what this round took away>" --gone "<a selector or text; another>"]
//                                       from the second round on, something was removed: the check looks for it
//   node review.mjs open                draw the packs: .ff/review/round-<n>/<lens>/ with brief.md, pictures and
//                                       answers.json. Give each folder to one fresh context, and nothing else
//   node review.mjs close [--json]      check the answers, lift the seals, decide: PASS, AGAIN or STOP
//   node review.mjs recall <lens>       a juror whose eye was not in: new pairs for a new juror
//   node review.mjs status [--json]     the rounds so far: marks, guesses, which one is best
//   node review.mjs restore             bring back the source of the best round; what is there now is set aside first
//   node review.mjs more "<the user's words>"   one more round after a stop. Only the user can ask for it
//   node review.mjs pick open <name> --files a.jpg,b.jpg[,…] [--jurors 1-3] [--task "<what to choose for>"]
//   node review.mjs pick close <name> [--json]  a blind choice between versions of one thing: films of a signature,
//                                       variants of a key moment. Letters are dealt again for each juror
//
// `open` needs a current audit (audit_page.mjs --viewports jury), its measures answered (taste.mjs measure), and a
// current film strip (motion_strip.mjs). Exit: 0 done, or PASS · 1 not yet, AGAIN, STOP · 2 cannot run.
// Playwright is resolved as in audit_page.mjs. Zero other dependencies; Node 18+.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';
import { said } from './concept.mjs';
import { fileDigest, latest, loadEvidence, record, sourceFiles, sourceState } from './evidence.mjs';
import { optionError } from './input.mjs';
import { LENSES, LEAST, PASS, RIGHT, ROUNDS, VAGUE, answerSheet, calibration, checkSheet, dealPairs, decide, drawChoice, drawPairs, jurorBrief, shuffle, tally, total } from './jurors.mjs';
import { rng } from './propose.mjs';
import { madeOfPage } from './score.mjs';
import { checkTaste, contextOf, openTriggers, readTaste, sheet } from './taste.mjs';

const ROOT = process.cwd(), FF = path.join(ROOT, '.ff'), DIR = path.join(FF, 'review'), STATE = path.join(DIR, 'state.json');
const argv = process.argv.slice(2), flag = (n) => argv.includes('--' + n), opt = (n) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : null; };
const rel = (p) => path.relative(ROOT, p) || '.';
class Stop extends Error { constructor(m, code = 1) { super(m); this.code = code; } }
const get = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw new Stop(`cannot read ${rel(f)} (${e.message.split('\n')[0]})`, 2); } };
const put = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(d, null, 2) + '\n'); };
const state = () => get(STATE) || { version: 1, limit: ROUNDS, rounds: [], best: null };
const roundDir = (n) => path.join(DIR, `round-${n}`);
const lenses = Object.keys(LENSES);
const seed = () => crypto.randomBytes(8).toString('hex');

// ---- the source of a round --------------------------------------------------------
function keepSource(to) {
  for (const f of sourceFiles(ROOT)) { const p = path.join(to, path.relative(ROOT, f)); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.copyFileSync(f, p); }
}
const materialOf = (dir) => madeOfPage(get(path.join(dir, '.ff', 'flow.json')));
const textOf = (dir) => sourceFiles(dir).map((f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } }).join('\n');
// A removal is real when it was in the source it was taken from, and is not there now. A selector is looked for by its name.
const inSource = (text, what) => { const w = what.trim(); return /^[.#[][\w-]/.test(w) ? new RegExp(`(?<![\\w-])${w.replace(/^[.#[]/, '').replace(/\]$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`).test(text) : text.replace(/\s+/g, ' ').includes(w.replace(/\s+/g, ' ')); };

// ---- before a round ----------------------------------------------------------------
function predict() {
  const s = state(), last = s.rounds[s.rounds.length - 1], n = last && !last.verdict ? last.n : (last ? last.n + 1 : 1);
  if (last && !last.verdict) throw new Stop(`round ${n} is open and its guess is sealed: node review.mjs close`);
  if (last && last.verdict === 'STOP') throw new Stop(`${last.own ? 'the builder marked its own page, which is not a pass' : 'three rounds did not pass'}. Show the user the best one (round ${s.best}), its marks and its open findings; another round is their decision: node review.mjs more "<their words>"`);
  const marks = Object.fromEntries(String(opt('marks') || '').split(',').map((p) => p.trim().split('=')).filter((p) => p.length === 2).map(([k, v]) => [k, Number(v)]));
  const off = lenses.filter((l) => !Number.isInteger(marks[l]) || marks[l] < 5 || marks[l] > 25);
  if (off.length) throw new Stop(`--marks ${lenses.map((l) => `${l}=18`).join(',')}: a guess from 5 to 25 for ${off.join(', ')}`, 2);
  if (!said(opt('why'), 6) || VAGUE.test(opt('why'))) throw new Stop('--why says where this round is weakest, and what you see there. A guess without a reason teaches nothing', 2);
  const removed = opt('removed'), gone = String(opt('gone') || '').split(';').map((x) => x.trim()).filter(Boolean);
  if (n > 1) {
    if (!said(removed, 2) || !gone.length) throw new Stop('every round after the first takes something away: --removed "<what>" --gone "<its selector, or a piece of its text>"', 2);
    const before = [...new Set([last.n, s.best])].filter(Boolean).map((r) => textOf(path.join(roundDir(r), 'source'))), now = textOf(ROOT);
    const from = materialOf(ROOT), low = s.rounds.filter((r) => from && r.madeOf === from && (r.low || []).some((l) => /: material /.test(l)));
    if (low.length >= 2) throw new Stop(`material was marked under ${LEAST} in rounds ${low.map((r) => r.n).join(' and ')}, and every act is still made of the same things. Change where one comes from, not how it is drawn: a scan, a photograph, a model or a light map (node assets.mjs material search "<the thing>"), and write it in that act's "material" in .ff/flow.json`);
    const never = gone.filter((g) => !before.some((t) => inSource(t, g))), still = gone.filter((g) => inSource(now, g));
    if (never.length) throw new Stop(`"${never[0]}" was not in round ${last.n}: name something that was really taken away`);
    if (still.length) throw new Stop(`"${still[0]}" is still in the source`);
  }
  put(path.join(roundDir(n), 'prediction.json'), { round: n, at: new Date().toISOString(), marks, why: opt('why'), removed: removed || null, gone });
  console.log(`Round ${n}: guess kept (${lenses.map((l) => `${l} ${marks[l]}`).join(', ')}). It is sealed when the round opens. Then node review.mjs open`);
  return 0;
}

function ready(b, ev, src) {
  const now = (r) => r && r.source === src.digest, out = [];
  const audit = latest(ev, 'audit page', now), strips = [...ev.runs].reverse().filter((r) => r.tool === 'motion strip' && now(r) && fs.existsSync(path.resolve(ROOT, r.strip)));
  if (!b.taste) out.push('there is no taste brief to judge by: node taste.mjs init');
  else { const bad = checkTaste(b.taste, contextOf(b)).filter((i) => i.level === 'fail' && i.where !== 'repeats'); if (bad.length) out.push(`the taste brief does not hold (${bad[0].where}: ${bad[0].text}): node taste.mjs check`); }
  if (!audit) out.push('no audit of the page as it is now: node audit_page.mjs <page or URL> --viewports jury');
  else {
    if (!audit.pass) out.push(`the floor is not clear (${(audit.blockers || []).slice(0, 2).join('; ')}). Jurors are not asked about a page with defects`);
    const report = get(path.resolve(ROOT, audit.report)), open = report ? openTriggers(report, b).filter((m) => !m.answered) : [];
    if (open.length) out.push(`${open.length} measure(s) are neither fixed nor answered (${open.map((m) => m.id).join(', ')}): node taste.mjs measure`);
    const width = (w) => (audit.widths || []).some((x) => Math.abs(parseInt(x, 10) - w) <= w * 0.08);
    if (!width(1440) || !width(390)) out.push('the audit has to cover 390 and 1440: --viewports jury');
  }
  if (!strips.length) out.push('no film strip of the page as it is now: node motion_strip.mjs <page> --trigger scroll:<from>-<to> on the signature. A still cannot show weight or settling');
  return { out, audit, strips };
}

// The pictures of a round, copied, so that a later round can be laid beside them.
function keepPictures(to, audit, strips) {
  fs.mkdirSync(to, { recursive: true });
  const from = path.dirname(path.resolve(ROOT, audit.report)), all = fs.readdirSync(from).filter((f) => /\.jpg$/.test(f)), put1 = (f, as) => { fs.copyFileSync(f, path.join(to, as)); return as; };
  const near = (w) => all.filter((f) => { const n = parseInt(f, 10); return n && Math.abs(n - w) <= w * 0.08; });
  const plan = near(1440).filter((f) => /-plan-/.test(f)).sort(), phone = near(390).filter((f) => /-(?:00-top|\d\d-scroll|plan-\d+)\.jpg$/.test(f)).sort();
  return {
    flatplan: all.includes('flatplan.jpg') ? put1(path.join(from, 'flatplan.jpg'), 'flatplan.jpg') : null, first: all.includes('first.jpg') ? put1(path.join(from, 'first.jpg'), 'first.jpg') : null,
    wide: (plan.length ? plan : near(1440).filter((f) => /top|scroll/.test(f)).sort()).slice(0, 14).map((f, i) => put1(path.join(from, f), `wide-${String(i + 1).padStart(2, '0')}.jpg`)), phone: phone.slice(0, 6).map((f, i) => put1(path.join(from, f), `phone-${i + 1}.jpg`)),
    strips: strips.slice(0, 4).map((r, i) => put1(path.resolve(ROOT, r.strip), `strip-${i + 1}.jpg`)),
  };
}

async function openRound() {
  const s = state(), last = s.rounds[s.rounds.length - 1];
  if (last && !last.verdict) throw new Stop(`round ${last.n} is open: node review.mjs close`);
  const n = last ? last.n + 1 : 1, dir = roundDir(n), guess = get(path.join(dir, 'prediction.json'));
  if (!guess) throw new Stop(`write down what you expect before anyone looks: node review.mjs predict (round ${n})`);
  const b = readTaste(ROOT), src = sourceState(ROOT), { out, audit, strips } = ready(b, loadEvidence(ROOT), src);
  if (last && last.source === src.digest) out.unshift('nothing changed since the last round');
  if (out.length) throw new Stop(`not ready to be judged:\n  ${out.join('\n  ')}`);
  const browser = await launch('review'), best = s.best ? s.rounds.find((r) => r.n === s.best) : null, sd = seed(), rand = rng(`${sd}:sides`);
  try {
    // An opening that was stopped halfway leaves files that belong to no round.
    for (const f of ['source', 'pictures', ...lenses]) fs.rmSync(path.join(dir, f), { recursive: true, force: true });
    keepSource(path.join(dir, 'source'));
    const pics = keepPictures(path.join(dir, 'pictures'), audit, strips), at = (r, f) => path.join(roundDir(r), 'pictures', f);
    // Where the new round stands, X or Y: never on the same side for all three.
    const sides = Object.fromEntries(shuffle(lenses, rand).map((l, i) => [l, (i % 2 ? 'Y' : 'X')])), seals = {};
    const text = sheet(b.taste, contextOf(b)), answered = Object.entries(b.taste.justified || {}).map(([k, v]) => `- ${k}: ${v.because}`).join('\n');
    for (const lens of lenses) {
      const to = path.join(dir, lens), deal = dealPairs(lens, sd); fs.mkdirSync(to, { recursive: true });
      seals[lens] = deal.sealed; await drawPairs(browser, deal.pairs, to);
      const here = { n, pictures: pics }, on = (letter) => (letter === sides[lens] ? here : best);
      // The pictures this lens marks, of one round. Beside another round they are called x- and y-: a name of its own would say which is new.
      const lay = async ({ n: of, pictures: p }, pre = '') => {
        const names = { art: [p.first, p.flatplan], type: [], motion: [...p.strips, p.flatplan] }[lens].filter(Boolean).map((f) => { fs.copyFileSync(at(of, f), path.join(to, pre + f)); return pre + f; });
        if (lens !== 'type') return names;
        for (let i = 0; i < p.wide.length; i += 4) names.push(path.basename(await drawChoice(browser, [0, 2].map((k) => ({ title: `1440 wide, screens ${i + k + 1} on`, items: p.wide.slice(i + k, i + k + 2).map((f) => ({ letter: '', files: [at(of, f)] })) })).filter((r) => r.items.length), path.join(to, `${pre}wide-${i / 4 + 1}.jpg`), { width: 960 })));
        if (p.phone.length) names.push(path.basename(await drawChoice(browser, [{ title: '390 wide', items: p.phone.map((f) => ({ letter: '', files: [at(of, f)] })) }], path.join(to, `${pre}phone.jpg`), { width: 390 })));
        return names;
      };
      const mine = best ? { X: await lay(on('X'), 'x-'), Y: await lay(on('Y'), 'y-') } : await lay(here), compared = [];
      if (best) {
        const of = (letter, key) => { const r = on(letter); return [].concat(r.pictures[key] || []).map((f) => at(r.n, f)); };
        const rows = { art: [['The whole page', 'flatplan', 1500], ['The first screen', 'first', 1500]], type: [['Screens at 1440', 'wide', 900], ['Screens at 390', 'phone', 390]], motion: [['The film strips', 'strips', 1500], ['The whole page', 'flatplan', 1500]] }[lens];
        for (const [title, key, width] of rows) compared.push(path.basename(await drawChoice(browser, [{ title, items: ['X', 'Y'].map((letter) => ({ letter, files: of(letter, key).slice(0, key === 'wide' ? 5 : 3) })) }], path.join(to, `compare-${compared.length + 1}.jpg`), { width, stacked: key !== 'wide' && key !== 'phone' })));
      }
      fs.writeFileSync(path.join(to, 'brief.md'), jurorBrief(lens, { compare: !!best, pictures: mine, sheet: text + (answered ? `\n\nMeasured, and kept for a reason. You may disagree:\n${answered}` : '') }));
      put(path.join(to, 'answers.json'), answerSheet(lens, { compare: !!best }));
    }
    s.rounds.push({ n, at: new Date().toISOString(), source: src.digest, madeOf: materialOf(ROOT), prediction: fileDigest(path.join(dir, 'prediction.json')), audit: audit.report, pictures: pics, seals, sides: best ? sides : null, against: best ? best.n : null });
    put(STATE, s);
  } finally { await browser.close(); }
  console.log([`Round ${n} is open${best ? `, beside round ${best.n}` : ' (the first: marks only)'}. Three fresh contexts, one folder each, at the same time. Each reads brief.md and writes answers.json there:`, ...lenses.map((l) => `  ${rel(path.join(dir, l))}/   ${LENSES[l].name}`), 'Say nothing to them about the page, the round, or what you hope for. Then node review.mjs close'].join('\n'));
  return 0;
}

// ---- after a round -------------------------------------------------------------------
function closeRound() {
  const s = state(), r = s.rounds[s.rounds.length - 1];
  if (!r || r.verdict) throw new Stop('no round is open: node review.mjs predict, then open');
  const dir = roundDir(r.n), guess = get(path.join(dir, 'prediction.json')), first = !r.against;
  if (fileDigest(path.join(dir, 'prediction.json')) !== r.prediction) throw new Stop(`the guess for round ${r.n} was changed after it was sealed. Put it back, or say so to the user`);
  const jurors = [], open = [];
  for (const lens of lenses) {
    const d = get(path.join(dir, lens, 'answers.json')), wrong = checkSheet(d, lens, { compare: !first });
    if (wrong.length) { open.push(`${lens}: ${wrong.slice(0, 4).join('; ')}${wrong.length > 4 ? ` (+${wrong.length - 4})` : ''}`); continue; }
    const c = calibration(d.pairs, r.seals[lens]);
    if (!c.eye) { open.push(`${lens}: this juror saw ${c.right} of ${c.of} pairs, and ${RIGHT} are needed. The marks are set aside: node review.mjs recall ${lens}, and ask somebody new`); continue; }
    const page = first ? d : d.pages[r.sides[lens]], other = first ? null : d.pages[r.sides[lens] === 'X' ? 'Y' : 'X'];
    jurors.push({ lens, marks: page.marks, again: other && total(other.marks), who: d.juror.who, pairs: c.right, side: first ? null : r.sides[lens], better: first ? null : d.compare.better === r.sides[lens] ? 'round' : 'best', compare: first ? null : Object.fromEntries(Object.keys(LENSES[lens].things).map((k) => [k, d.compare[k] === r.sides[lens] ? 'round' : 'best'])), why: first ? null : d.compare.why, biggest: page.biggest, findings: page.findings || [], remove: page.remove });
  }
  if (open.length) throw new Stop(`round ${r.n} cannot be counted yet:\n  ${open.join('\n  ')}`);
  const lastPass = s.rounds.map((x) => x.verdict).lastIndexOf('PASS'), v = decide({ jurors, since: s.rounds.length - 1 - lastPass, limit: s.limit, first });
  const again = first ? null : Object.fromEntries(jurors.map((j) => [j.lens, j.again])); // what the same eyes gave the round it was laid beside
  Object.assign(r, { verdict: v.verdict, marks: v.marks, again, low: v.low, wins: v.wins, oneSided: v.oneSided, kept: v.better, expected: guess.marks, gap: Object.fromEntries(lenses.map((l) => [l, guess.marks[l] - v.marks[l]])), removed: guess.removed, cold: v.own, own: v.own && v.clears });
  if (v.better) s.best = r.n;
  const best = s.rounds.find((x) => x.n === s.best), file = path.join(dir, 'result.json');
  put(file, { round: r.n, ...v, expected: r.expected, gap: r.gap, against: r.against, again, best: s.best, jurors });
  put(STATE, s);
  record('taste review', { round: r.n, verdict: v.verdict, pass: v.verdict === 'PASS', marks: v.marks, low: v.low, wins: v.wins, again, gap: r.gap, best: s.best, bestSource: best.source, bestMarks: best.marks, bestVerdict: best.verdict, cold: r.cold, report: rel(file) }, ROOT);
  if (flag('json')) { console.log(JSON.stringify({ round: r.n, ...v, expected: r.expected, gap: r.gap, again, best: s.best, jurors }, null, 2)); return v.verdict === 'PASS' ? 0 : 1; }
  const L = [`TASTE REVIEW, round ${r.n}: ${v.verdict}`, ...jurors.map((j) => `  ${j.lens.padEnd(7)} ${v.marks[j.lens]}/25  (you guessed ${guess.marks[j.lens]})  ${Object.entries(j.marks).map(([k, m]) => `${k} ${m.mark}`).join(' · ')}${j.better ? `   would keep ${j.better === 'round' ? 'this round' : `round ${r.against}`}: ${j.why}` : ''}`)];
  if (!first) L.push(v.oneSided ? '  All three chose the same side of the sheet, so nothing was chosen. The best round stays.' : v.better ? `  ${v.wins} of 3 would keep this round: it is the best so far.` : `  ${v.wins} of 3 would keep this round, so round ${s.best} stays the best. node review.mjs restore brings it back.`, `  The same eyes marked round ${r.against} again, without knowing it: ${lenses.map((l) => `${l} ${again[l]}`).join(', ')}. Compare with those, not with what other jurors gave it.`);
  if (v.low.length) L.push(`  Under ${LEAST}: ${v.low.join(', ')}`);
  const far = lenses.filter((l) => Math.abs(r.gap[l]) >= 4); if (far.length) L.push(`  Your guess was off by ${far.map((l) => `${r.gap[l] > 0 ? '+' : ''}${r.gap[l]} for ${l}`).join(', ')}: look again at what that juror saw before you change anything.`);
  if (jurors.some((j) => j.marks.material && j.marks.material.mark <= 2) && s.rounds.filter((x) => (x.low || []).some((l) => /material/.test(l))).length >= 2) L.push('  Material was low twice. Stop adjusting it: change where it comes from (a scan, a photograph, a model). node assets.mjs material search "<what it is made of>"');
  L.push('  Biggest first:', ...jurors.map((j) => `    ${j.lens}: ${[j.biggest.where, j.biggest.seen, j.biggest.why].map((x) => x.trim().replace(/[.;]$/, '')).join('; ')} → ${j.biggest.change}`), `  They would take out next: ${jurors.map((j) => j.remove).join(' · ')}`);
  L.push(v.verdict === 'PASS' ? `Passed: every lens ${PASS} or more of 25, nothing under ${LEAST}.` : r.own ? `The marks are high enough, and ${jurors.filter((j) => j.who === 'self-cold').length} of 3 came from the builder, looking cold. Nobody passes their own page. Show the user its pictures and these marks, and let them decide: another round, with other jurors, is node review.mjs more "<their words>".` : v.verdict === 'STOP' ? `Stopped after ${s.limit} rounds without a pass. Restore round ${s.best}, then show the user its pictures, these marks and the open findings. Say plainly that it did not pass.` : 'Again: the biggest thing first, one thing removed, then predict and open.');
  console.log(L.join('\n'));
  return v.verdict === 'PASS' ? 0 : 1;
}

async function recall() {
  const s = state(), r = s.rounds[s.rounds.length - 1], lens = argv[1];
  if (!LENSES[lens]) throw new Stop(`recall takes a lens: ${lenses.join(', ')}`, 2);
  if (!r || r.verdict) throw new Stop('no round is open');
  const dir = path.join(roundDir(r.n), lens), given = get(path.join(dir, 'answers.json'));
  if (given && !checkSheet(given, lens, { compare: !!r.against }).length && calibration(given.pairs, r.seals[lens]).eye) throw new Stop(`this juror answered everything and saw the pairs, so the answers count. A low mark is no reason to ask somebody else: node review.mjs close`);
  const deal = dealPairs(lens, seed()), browser = await launch('review');
  try { await drawPairs(browser, deal.pairs, dir); } finally { await browser.close(); }
  const old = path.join(dir, 'answers.json'); let k = 1; while (fs.existsSync(path.join(dir, `set-aside-${k}.json`))) k++;
  fs.renameSync(old, path.join(dir, `set-aside-${k}.json`)); put(old, answerSheet(lens, { compare: !!r.against }));
  r.seals[lens] = deal.sealed; put(STATE, s);
  console.log(`New pairs in ${rel(dir)}/. The old answers are in set-aside-${k}.json. Ask a new juror, not the same one.`);
  return 0;
}

function restore() {
  const s = state(), best = s.rounds.find((r) => r.n === s.best);
  if (!best) throw new Stop('no round has been judged yet');
  if (sourceState(ROOT).digest === best.source) { console.log(`The source is round ${best.n} already.`); return 0; }
  const from = path.join(roundDir(best.n), 'source'), aside = path.join(DIR, `set-aside-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}`), kept = new Set(sourceFiles(from).map((f) => path.relative(from, f)));
  keepSource(aside);
  const extra = sourceFiles(ROOT).map((f) => path.relative(ROOT, f)).filter((f) => !kept.has(f));
  for (const f of extra) fs.rmSync(path.join(ROOT, f));   // it is in the folder set aside
  for (const f of kept) { fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true }); fs.copyFileSync(path.join(from, f), path.join(ROOT, f)); }
  console.log(`Round ${best.n} is back (${kept.size} source files). What was here is in ${rel(aside)}/${extra.length ? `, with ${extra.length} file(s) that round ${best.n} did not have` : ''}. Pictures and other assets were not touched. Run the audit again: evidence belongs to the source it saw.`);
  return 0;
}

function more() {
  const words = argv[1], s = state(), last = s.rounds[s.rounds.length - 1];
  if (!last || last.verdict !== 'STOP') throw new Stop('there is nothing to go on from: the review has not stopped');
  if (!words || words.startsWith('--') || !said(words, 2)) throw new Stop('more needs what the user said, in quotes. It is their decision, not yours', 2);
  last.verdict = 'AGAIN'; last.more = { at: new Date().toISOString(), said: words }; s.limit += 1; put(STATE, s);
  console.log(`One more round, because the user said: "${words}".`);
  return 0;
}

function status() {
  const s = state(), src = sourceState(ROOT).digest;
  if (flag('json')) { console.log(JSON.stringify({ limit: s.limit, best: s.best, rounds: s.rounds.map(({ seals, sides, ...r }) => r) }, null, 2)); return 0; }
  if (!s.rounds.length) { console.log('No round yet: node review.mjs predict'); return 0; }
  for (const r of s.rounds) console.log(`round ${r.n}  ${(r.verdict || 'open').padEnd(6)} ${r.marks ? lenses.map((l) => `${l} ${r.marks[l]}/25 (guess ${r.expected[l]})`).join('  ') : ''}${r.n === s.best ? '  best' : ''}${r.removed ? `  removed: ${r.removed}` : ''}${r.source === src ? '  ← the source now' : ''}`);
  return 0;
}

// ---- a blind choice ---------------------------------------------------------------------
async function pick() {
  const [, act, name] = argv, dir = path.join(DIR, `pick-${name}`), file = path.join(dir, 'pick.json');
  if (!['open', 'close'].includes(act) || !/^[\w-]+$/.test(name || '')) throw new Stop('pick open <name> --files a.jpg,b.jpg, or pick close <name>', 2);
  if (act === 'open') {
    const files = String(opt('files') || '').split(',').map((f) => f.trim()).filter(Boolean), count = opt('jurors') ? Number(opt('jurors')) : 3, gone = files.filter((f) => !fs.existsSync(f));
    if (files.length < 2 || files.length > 6) throw new Stop('--files takes two to six pictures, separated by commas', 2);
    if (gone.length) throw new Stop(`${gone.join(', ')}: not there`, 2);
    if (new Set(files.map(fileDigest)).size < files.length) throw new Stop('two of the pictures are the same file: there is nothing to choose between them', 2);
    if (![1, 2, 3].includes(count)) throw new Stop('--jurors takes 1, 2 or 3', 2);
    if (fs.existsSync(file) && !get(file).winner && !get(file).void) throw new Stop(`${name} is open already: node review.mjs pick close ${name}`);
    fs.rmSync(dir, { recursive: true, force: true });
    const sd = seed(), browser = await launch('review'), ids = files.map((_, i) => String(i)), jurors = [];
    try {
      for (let j = 1; j <= count; j++) {
        const to = path.join(dir, `juror-${j}`), lens = ['motion', 'art', 'type'][j - 1], deal = dealPairs(lens, `${sd}:${j}`), order = shuffle(ids, rng(`${sd}:${j}:order`)), letters = Object.fromEntries(order.map((id, i) => ['ABCDEF'[i], id]));
        fs.mkdirSync(to, { recursive: true }); await drawPairs(browser, deal.pairs, to);
        await drawChoice(browser, [{ title: 'One of these stays', items: order.map((id, i) => ({ letter: 'ABCDEF'[i], files: [files[Number(id)]] })) }], path.join(to, 'choice.jpg'), { width: 1500, stacked: true });
        fs.writeFileSync(path.join(to, 'brief.md'), `# Choose one\n\nYou made none of these. Open only the pictures in this folder, and write only \`answers.json\`.\n\n1. \`pairs-1.jpg\`, \`pairs-2.jpg\`: six pairs, each one subject twice, with a fault and with its repair. One of the six shows no difference: answer "same". Which side would you sign?\n2. \`choice.jpg\`: ${files.length} versions of one thing. ${opt('task') || 'Which one would you still remember tomorrow, and which one belongs to this subject?'}\n   Put all the letters in order, best first (\`rank\`). Say what decided it, by what is seen and where (\`why\`), and what is still wrong with your first (\`biggest\`).\n`);
        put(path.join(to, 'answers.json'), { juror: { who: 'fresh-context | user | self-cold', built: false }, pairs: Array.from({ length: 6 }, (_, i) => ({ n: i + 1, pick: 'X | Y | same', why: '' })), rank: ['<best>', '<…>'], why: '', biggest: '' });
        jurors.push({ sealed: deal.sealed, letters });
      }
    } finally { await browser.close(); }
    put(file, { name, at: new Date().toISOString(), files: files.map((f) => ({ file: rel(path.resolve(f)), sha: fileDigest(f) })), jurors });
    console.log(`${files.length} versions are laid out blind in ${rel(dir)}/juror-1${count > 1 ? ` to juror-${count}` : ''}/. ${count > 1 ? 'One fresh context each.' : 'Whoever chooses did not make them.'} Then node review.mjs pick close ${name}`);
    return 0;
  }
  const p = get(file); if (!p) throw new Stop(`no choice called "${name}" is open`);
  const ids = p.files.map((_, i) => String(i)), ranks = [], open = [], said1 = [], who1 = [];
  // A choice that can never be counted is let go, so that it can be opened again.
  const spoilt = (why) => { p.void = why; put(file, p); };
  p.jurors.forEach((j, i) => {
    const d = get(path.join(dir, `juror-${i + 1}`, 'answers.json')) || {}, who = `juror-${i + 1}`, rank = (Array.isArray(d.rank) ? d.rank : []).map((l) => j.letters[l]);
    if (!d.juror || d.juror.built !== false || !['fresh-context', 'user', 'self-cold'].includes(d.juror.who)) return open.push(`${who}: juror.who and juror.built (false)`);
    if (rank.length !== ids.length || new Set(rank).size !== ids.length || rank.some((x) => x === undefined)) return open.push(`${who}: rank holds every letter once, best first`);
    if (!said(d.why, 6) || VAGUE.test(d.why)) return open.push(`${who}: why says what is seen, and where`);
    const c = calibration(d.pairs, j.sealed); if (!c.eye) return open.push(`${who}: saw ${c.right} of ${c.of} pairs; the ranking is set aside. Open the choice again for new jurors`), spoilt('eye');
    ranks.push(rank); said1.push({ why: d.why, biggest: d.biggest || null, first: rank[0] }); who1.push(d.juror.who);
  });
  const changed = p.files.filter((f) => fileDigest(path.resolve(ROOT, f.file)) !== f.sha).map((f) => f.file); if (changed.length) { open.push(`${changed.join(', ')} changed since the choice was opened: open it again`); spoilt('changed'); }
  if (open.length) throw new Stop(`${name} cannot be counted yet:\n  ${open.join('\n  ')}`);
  const t = tally(ranks, ids), win = p.files[Number(t.order[0])];
  if (t.tie) { spoilt('tie'); throw new Stop(`${name}: a tie between ${t.order.slice(0, 2).map((id) => p.files[Number(id)].file).join(' and ')}. Make the difference larger, or open it again with three jurors`); }
  Object.assign(p, { winner: win.file, order: t.order.map((id) => p.files[Number(id)].file), points: t.points, said: said1 }); put(file, p);
  record('taste pick', { name, winner: win.file, of: p.files.length, jurors: p.jurors.length, order: p.order, who: who1, report: rel(file) }, ROOT);
  if (flag('json')) console.log(JSON.stringify(p, null, 2));
  else console.log([`${name}: ${win.file}`, ...t.order.map((id, i) => `  ${i + 1}. ${p.files[Number(id)].file} (${t.points[id]} points)`), ...said1.map((x) => `  · ${x.why}${x.biggest ? ` Still wrong: ${x.biggest}` : ''}`)].join('\n'));
  return 0;
}

async function main() {
  const cmd = argv[0];
  if (!cmd || ['-h', '--help', 'help'].includes(cmd)) {
    const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
    console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    return cmd ? 0 : 2;
  }
  const wrong = optionError(argv, { values: ['marks', 'why', 'removed', 'gone', 'files', 'jurors', 'task'], flags: ['json'] });
  if (wrong) throw new Stop(wrong, 2);
  const run = { predict, open: openRound, close: closeRound, recall, status, restore, more, pick }[cmd];
  if (!run) throw new Stop(`"${cmd}" is not a command. See --help.`, 2);
  if (!fs.existsSync(FF)) throw new Stop('no build started here (.ff/ is missing): node start.mjs "<the brief>"', 2);
  return run();
}
main().then((c) => process.exit(c)).catch((e) => { console.error('review: ' + (e instanceof Stop ? e.message : e.message || e)); process.exit(e instanceof Stop ? e.code : 2); });
