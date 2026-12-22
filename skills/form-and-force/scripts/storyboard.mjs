#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The storyboard: one rough frame for every act and every seam of the score, seen in a row at two widths before any
// builder starts (references/flow.md §6). It is where a page that does not hang together is cheap to change.
//
// Usage:
//   node storyboard.mjs init               one empty frame for each act and each seam, in .ff/storyboard/
//   node storyboard.mjs render [--json]    draw them at 1440 and 390, in the order of the page: board.jpg and
//                                          board-phone.jpg; names frames that are empty, alike, or too wide for a phone
//   node storyboard.mjs brief              the two boards, for one fresh juror
//   node storyboard.mjs check [--json]     the marks: 18 of 25 passes, with no mark of 1
//   node storyboard.mjs check --accept|--more "<the user's words>"   after three rounds without a pass
//
// A frame is a sketch: real words, real proportions, plain shapes for pictures, no motion and no polish. A seam's frame
// is the middle of the crossing, with both acts in it. Exit: 0 done, or it passes · 1 not yet · 2 cannot run.
// Playwright is resolved as in audit_page.mjs. Zero other dependencies; Node 18+.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { dataUri, launch, renderHtml, esc } from './browser.mjs';
import { said } from './concept.mjs';
import { fileDigest, record } from './evidence.mjs';
import { optionError } from './input.mjs';
import { countReview, outOfRounds, packReview, PASS, reopen, roundsIn } from './jurors.mjs';
import { boardShot, checkFlow, handoffOf, loadBuild, seamsOf, shapeDigest } from './score.mjs';

const argv = process.argv.slice(2), flag = (n) => argv.includes('--' + n), opt = (n) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null; };
class Stop extends Error { constructor(m, code = 1) { super(m); this.code = code; } }
const put = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof d === 'string' ? d : JSON.stringify(d, null, 2) + '\n'); };
const list = (v) => (Array.isArray(v) ? v : []);
export const WIDTHS = [[1440, 900], [390, 844]];
export const BOARD_MARKS = {
  order: 'Read in a row, the frames tell one thing, and it builds to somewhere',
  leaders: 'In every frame one thing leads, and you see it before anything else',
  seams: 'In the frames between two parts you can see the one become the other',
  phone: 'The narrow frames are composed for a hand, not the wide ones made small',
  hand: 'It could all have been drawn by one person: one type, one colour, one sense of space',
};

// The frames of a score, in the order of the page: act, seam, act, seam, act.
export function framesOf(flow, taste = null) {
  const seams = seamsOf(flow), rows = new Map(list(taste && taste.ledger).map((r) => [r.id, r]));
  return list(flow.acts).flatMap((a, i) => { const r = rows.get(a.row), s = seams[i - 1]; return [...(s ? [{ id: s.id, kind: 'seam', title: `${s.from} becomes ${s.to}`, says: `${(handoffOf(s.by) || { name: s.by || '?' }).name}. ${s.how}${s.crosses ? ` What crosses: ${s.crosses}.` : ''}` }] : []), { id: a.id, kind: 'act', title: a.title, says: `${a.loud}, ${a.screens} screens. ${a.task}${r ? ` What leads: ${r.dominant}. ${a.words || r.words} words at most.` : ''}` }]; });
}
function open() {
  const b = loadBuild(); if (!b.flow) throw new Stop('no score yet: node flow.mjs init', 2);
  return { b, dir: path.join(b.dir, '.ff', 'storyboard'), frames: framesOf(b.flow, b.taste) };
}
const shell = (f) => `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(f.title)}</title>
<!-- ${f.kind === 'seam' ? 'The middle of a seam, with both acts in it' : 'The key frame of an act'}. ${f.says.replace(/--/g, '–')}
     One screen, 1440 by 900 and 390 by 844. Real words, real proportions, plain shapes for pictures. No motion, no polish. -->
<link rel="stylesheet" href="../tokens.css">
<style>html,body{margin:0;height:100%}body{background:var(--ff-ground);color:var(--ff-ink);font-family:var(--font-text)}</style>
<main></main>
</html>
`;
function init() {
  const { b, dir, frames } = open(), r = checkFlow(b.flow, b); if (r.status !== 'PASS') throw new Stop('the score does not hold yet, so there is nothing to draw: node flow.mjs check');
  const made = frames.filter((f) => { const p = path.join(dir, `${f.id}.html`); if (fs.existsSync(p)) return false; put(p, shell(f)); return true; }), extra = (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter((f) => /\.html$/.test(f) && !frames.some((x) => `${x.id}.html` === f));
  console.log(`${frames.length} frames in .ff/storyboard/, ${made.length} of them new: ${frames.map((f) => f.id).join(', ')}${extra.length ? `\nNo longer in the score: ${extra.join(', ')}` : ''}\nDraw each roughly, then: node storyboard.mjs render`);
  return 0;
}

// How empty a picture is, and how unlike the frame before it and the act before that, from small grey copies.
const MEASURE = async (uris) => {
  const grey = async (u) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = 48; c.height = 32; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 48, 32); const d = g.getImageData(0, 0, 48, 32).data; return Array.from({ length: 48 * 32 }, (_, i) => 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]); };
  const all = []; for (const u of uris) all.push(await grey(u));
  return all.map((a, i) => { const m = a.reduce((x, y) => x + y, 0) / a.length, spread = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length), from = (b) => (b ? a.reduce((x, y, j) => x + Math.abs(y - b[j]), 0) / a.length : null); return { spread, change: [from(all[i - 1]), from(all[i - 2])] }; });
};
const boardHtml = (rows, width) => `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:18px;background:#6d6d6d;color:#fff;font:15px/1.35 system-ui,sans-serif;display:inline-block}.g{display:grid;grid-template-columns:repeat(${width > 700 ? 3 : 6},${width > 700 ? 560 : 230}px);gap:18px 14px;align-items:start}figure{margin:0}img{display:block;width:100%}figcaption{margin:0 0 5px;font-weight:600}.seam figcaption{font-weight:400;font-style:italic}.seam img{outline:3px dashed #ddd;outline-offset:-3px}</style><div class="g">${rows.map((f, i) => `<figure class="${f.kind}"><figcaption>${i + 1}. ${f.kind === 'seam' ? 'between the frame before and the one after' : esc(f.title)}</figcaption><img src="${dataUri(f.shot)}"></figure>`).join('')}</div>`;
async function render() {
  const { b, dir, frames } = open(), gone = frames.filter((f) => !fs.existsSync(path.join(dir, `${f.id}.html`))); if (gone.length) throw new Stop(`${gone.map((f) => f.id).join(', ')} ${gone.length > 1 ? 'have' : 'has'} no frame: node storyboard.mjs init`);
  const browser = await launch('storyboard'), empty = [], alike = [], wide = [];
  try {
    fs.mkdirSync(path.join(dir, 'shots'), { recursive: true });
    for (const [w, h] of WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      await Promise.all(frames.map(async (f) => { const page = await ctx.newPage(); await page.goto(pathToFileURL(path.join(dir, `${f.id}.html`)).href, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(150); if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) wide.push(`${f.id} at ${w}`); await page.screenshot({ path: boardShot(b.dir, f.id, w), type: 'jpeg', quality: 80 }); await page.close(); }));
      await ctx.close();
      const page = await browser.newPage(), m = await page.evaluate(MEASURE, frames.map((f) => dataUri(boardShot(b.dir, f.id, w)))); await page.close();
      m.forEach((x, i) => { if (x.spread < 3) empty.push(`${frames[i].id} at ${w}`); else x.change.forEach((c, back) => { const other = frames[i - 1 - back]; if (c !== null && c < 3 && (!back || other.kind === 'act') && m[i - 1 - back].spread >= 3) alike.push(`${other.id} and ${frames[i].id} at ${w}`); }); });
      await renderHtml(browser, boardHtml(frames.map((f) => ({ ...f, shot: boardShot(b.dir, f.id, w) })), w), path.join(dir, w > 700 ? 'board.jpg' : 'board-phone.jpg'), { quality: 80, maxSide: 9000 });
    }
  } finally { await browser.close(); }
  const pass = !empty.length && !alike.length && !wide.length;
  record('storyboard', { pass, frames: frames.length, empty, alike, wide, shape: shapeDigest(b.flow), report: path.relative(b.dir, path.join(dir, 'board.jpg')) }, b.dir);
  if (flag('json')) console.log(JSON.stringify({ pass, frames: frames.map((f) => f.id), empty, alike, wide }, null, 2));
  else { for (const x of empty) console.log(`  x ${x}: nothing is drawn there`); for (const x of alike) console.log(`  x ${x} cannot be told apart: a seam shows the crossing, and an act its own moment`); for (const x of wide) console.log(`  x ${x}: wider than the screen`); console.log(`STORYBOARD: ${frames.length} frames at 1440 and 390${pass ? '. Look at .ff/storyboard/board.jpg and board-phone.jpg, change what you see, then: node storyboard.mjs brief' : ', not ready'}`); }
  return pass ? 0 : 1;
}
async function brief() {
  const { b, dir, frames } = open(), file = path.join(dir, 'rounds.json'), st = roundsIn(file), boards = ['board.jpg', 'board-phone.jpg'].map((f) => path.join(dir, f));
  if (outOfRounds(st)) throw new Stop(`${st.rounds.length} rounds without a pass. Show the user the board and the marks, then: node storyboard.mjs check --more "<their words>", or --accept "<their words>"`);
  const drawn = Math.min(...boards.map((f) => (fs.existsSync(f) ? fs.statSync(f).mtimeMs : 0))), tokens = path.join(b.dir, '.ff', 'tokens.css'), late = [...frames.filter((f) => { const p = path.join(dir, `${f.id}.html`); return !fs.existsSync(p) || fs.statSync(p).mtimeMs > drawn; }).map((f) => f.id), ...(fs.existsSync(tokens) && fs.statSync(tokens).mtimeMs > drawn ? ['tokens.css'] : [])];
  if (late.length) throw new Stop(`${late.join(', ')} changed since the boards were drawn: node storyboard.mjs render`);
  const now = [...frames.map((f) => path.join(dir, `${f.id}.html`)), tokens].map((f) => (fileDigest(f) || '').slice(0, 8)).join(''), again = reopen(st, dir, now); if (again) throw new Stop(`${again}: node storyboard.mjs check counts one, and a change to the frames opens the next`);
  const n = st.rounds.length + 1, browser = await launch('storyboard'); let sealed;
  try {
    sealed = await packReview(browser, path.join(dir, `review-${n}`), { lens: 'art', title: 'A page, before it is built', things: BOARD_MARKS, read: 'say in one sentence what this page is for, and which frame you would remember tomorrow',
      pictures: [{ file: boards[0], as: 'board.jpg', says: 'a wide screen' }, { file: boards[1], as: 'board-phone.jpg', says: 'a phone' }], about: 'rough frames of one page, in the order a visitor meets them. A frame with a dashed edge is the middle of a crossing between the frame before it and the frame after it. They are sketches: judge order, leading, crossings and proportion, and not finish.' });
  } finally { await browser.close(); }
  st.open = { n, sealed, page: now, shape: shapeDigest(b.flow), at: new Date().toISOString() }; put(file, st);
  console.log(`Round ${n} of the storyboard is in .ff/storyboard/review-${n}/. Give that folder to one fresh context, and nothing else. Then: node storyboard.mjs check`);
  return 0;
}
function check() {
  const { b, dir } = open(), file = path.join(dir, 'rounds.json'), st = roundsIn(file), last = st.rounds[st.rounds.length - 1];
  for (const k of ['accept', 'more']) if (flag(k)) {
    if (!said(opt(k), 2)) throw new Stop(`--${k} takes the user's own words, in quotes`, 2);
    if (!last || !outOfRounds(st)) throw new Stop('only after three rounds without a pass');
    if (k === 'more') st.more++; else { st.accepted = { words: opt(k), at: new Date().toISOString(), round: last.n }; record('storyboard review', { pass: false, accepted: true, total: last.total, marks: last.marks, round: last.n, shape: last.shape, report: path.relative(b.dir, file) }, b.dir); }
    put(file, st); console.log(k === 'more' ? 'One more round.' : `Accepted at ${last.total} of 25, in the user's words. The report says that it did not pass.`); return 0;
  }
  if (!st.open) throw new Stop('no review of the storyboard is open: node storyboard.mjs brief', 2);
  let d = null; try { d = JSON.parse(fs.readFileSync(path.join(dir, `review-${st.open.n}`, 'answers.json'), 'utf8')); } catch { /* said below */ }
  const r = countReview(d, BOARD_MARKS, st.open.sealed); if (r.status === 'EYE') { delete st.open; put(file, st); }
  if (r.errors.length) throw new Stop(`the review cannot be counted:\n  ${r.errors.join('\n  ')}`);
  const round = { n: st.open.n, pass: r.status === 'PASS', total: r.total, marks: r.marks, page: st.open.page, shape: st.open.shape, read: d.read, first: d.first, cold: d.juror.who === 'self-cold' }; st.rounds.push(round); delete st.open; put(file, st);
  const stop = outOfRounds(st);
  record('storyboard review', { pass: round.pass, verdict: round.pass ? 'PASS' : stop ? 'STOP' : 'AGAIN', total: r.total, marks: r.marks, round: round.n, shape: round.shape, cold: round.cold, report: path.relative(b.dir, file) }, b.dir);
  if (flag('json')) console.log(JSON.stringify({ ...round, stop }, null, 2));
  else console.log(`STORYBOARD, round ${round.n}: ${round.pass ? 'PASS' : stop ? 'STOP' : 'not yet'} · ${r.total} of 25 (${PASS} passes; ${Object.entries(r.marks).map(([k, n]) => `${k} ${n}`).join(' · ')})\n  Read as: ${d.read}\n  Change first: ${d.first}\n  ${round.pass ? 'Make that change if it holds, then: node flow.mjs handoff' : stop ? 'Three rounds without a pass. Show the user the board and the marks, and ask.' : 'Change the frames or the score, render again, and give it to somebody new.'}`);
  return round.pass ? 0 : 1;
}

async function main() {
  const cmd = argv[0];
  if (!cmd || ['-h', '--help', 'help'].includes(cmd) || flag('help')) { const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2); console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); return cmd ? 0 : 2; }
  const wrong = optionError(argv, { values: ['accept', 'more'], flags: ['json'] }); if (wrong) throw new Stop(wrong, 2);
  const run = { init, render, brief, check }[cmd]; if (!run) throw new Stop(`"${cmd}" is not a command. See --help.`, 2);
  return run();
}
if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) {
  try { process.exitCode = await main(); } catch (e) { if (!(e instanceof Stop)) throw e; console.error('storyboard: ' + e.message); process.exitCode = e.code; }
}
