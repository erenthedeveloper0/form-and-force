// SPDX-License-Identifier: MIT
// The rules for jurors of taste (references/taste.md §14), shared by review.mjs, flow.mjs and storyboard.mjs: which
// lens looks at what, how an eye is checked before its marks count, how answers are sealed, and how several opinions
// become one decision. It holds no opinion about any page.
//
// An eye is checked on pairs (assets/pairs/): one subject with a fault, and with its repair. A juror sees six, and one
// of them shows the same side twice. Five right of six, or the marks are set aside. The expected answers are kept as
// salted digests, so an honest juror who opens the wrong file has still not seen them. It is a seal, not a lock.
//
// A library: it has no command of its own. Zero dependencies; Node 18+.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dataUri, renderHtml } from './browser.mjs';
import { filled, said } from './concept.mjs';
import { rng } from './propose.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const PAIR_DIR = path.join(HERE, '..', 'assets', 'pairs');

export const LENSES = {
  art: { name: 'art director', things: {
    idea: 'Is one idea in every section, and could a rival sign this page?', dominance: 'Does one thing lead each screen, and lead it clearly?', restraint: 'Is anything here that would not be missed?',
    material: 'Do pictures, objects and surfaces look made, under one light, with one finish?', pacing: 'Do loud and quiet take turns, and is there one peak?' } },
  type: { name: 'type and colour director', things: {
    scale: 'Is there a decision in the sizes, or only a series?', setting: 'Measure, leading, breaks, alignment: is it a pleasure to read?', colour: 'Has each colour one job, and do they belong to this subject?',
    words: 'Is every line specific, short, and in one voice?', finish: 'Quotes, figures, corners, edges, states: did somebody look at 200%?' } },
  motion: { name: 'motion and interaction director', things: {
    character: 'Does everything move as one character, with a weight you could name?', response: 'Does it answer at once, and settle well?', handoffs: 'Does each section hand something to the next, in different ways?',
    signature: 'Is the largest moment worth its cost, and does it say what the page is about?', calm: 'Does most of it hold still, and is it complete without motion?' } },
};
export const MARKS = ['1 a fault anyone sees', '2 it works, and any agent would have made it', '3 decided, with something still loose', '4 a studio would sign it', '5 the example you would show a colleague'];
// Defaults of this plugin, set by hand before any project was judged with them (references/taste.md §14).
export const PASS = 18, LEAST = 3, OF = 6, RIGHT = 5, ROUNDS = 3;
export const PAIRS = { art: ['leader', 'grouping', 'crop', 'removal', 'one-light', 'rest'], type: ['scale', 'measure', 'accent', 'neutrals', 'figures', 'words'], motion: ['arrive', 'cast', 'carry', 'press', 'bounce', 'leave'] };
// What a pair shows, in words that do not say which side is better.
export const SHOWS = { leader: 'an invitation to a repair day', grouping: 'the hours of a swimming pool', crop: 'a boat on trestles, with one line', removal: 'the first screen of a bow maker', 'one-light': 'three objects on a table', rest: 'nine screens of one page, small', scale: 'a fact about a lighthouse', measure: 'the opening of an article', accent: 'a list a harbour watches at night', neutrals: 'a label for a jar', figures: 'a table of tides', words: 'the first screen of a bakery',
  arrive: 'a panel comes in from below', cast: 'a heading and four lines come in', carry: 'one section becomes the next', press: 'a button is pressed at 0 ms and let go at 200', bounce: 'three tiles drop into place in a tool for work', leave: 'a sheet is closed at 0 ms' };
export const WHO = ['fresh-context', 'user', 'self-cold'];

export const VAGUE = /\b(more premium|premium feel|improve the (?:aesthetics?|design|look|spacing|layout)|(?:add|needs?|more) (?:some )?personality|more modern|(?:needs?|more|some|extra) polish|feels? (?:generic|off|flat|bland|premium|right|great)|looks? (?:nice|good|great|clean|fine|amazing|professional)|make it pop|elevate (?:it|the design)|more (?:visual )?interest|wow factor)\b/i;

export const shuffle = (list, rand) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const seal = (salt, key, value) => crypto.createHash('sha256').update(`${salt}|${key}|${value}`).digest('hex').slice(0, 24);

// Six pairs for one juror: which side is where, and the one that shows no difference. `sealed` is what may be written down.
export function dealPairs(lens, seed) {
  const rand = rng(`${seed}:${lens}:pairs`), same = Math.floor(rand() * OF), salt = crypto.createHash('sha256').update(`${seed}:${lens}:salt`).digest('hex').slice(0, 16);
  const pairs = shuffle(PAIRS[lens], rand).map((id, i) => {
    if (i === same) { const side = rand() < 0.5 ? 'crude' : 'finished'; return { n: i + 1, id, X: side, Y: side, answer: 'same' }; }
    return rand() < 0.5 ? { n: i + 1, id, X: 'finished', Y: 'crude', answer: 'X' } : { n: i + 1, id, X: 'crude', Y: 'finished', answer: 'Y' };
  });
  return { pairs, sealed: { salt, answers: Object.fromEntries(pairs.map((p) => [p.n, seal(salt, p.n, p.answer)])) } };
}
// How many of the six a juror got right. { right, missed: [n], eye: bool }
export function calibration(answers, sealed) {
  const got = new Map((Array.isArray(answers) ? answers : []).map((a) => [Number(a && a.n), a && a.pick])), all = Object.keys(sealed.answers).map(Number);
  const missed = all.filter((n) => seal(sealed.salt, n, got.get(n)) !== sealed.answers[n]);
  return { right: all.length - missed.length, of: all.length, missed, eye: all.length - missed.length >= Math.ceil(all.length * RIGHT / OF) };
}

// With something to compare, X and Y are marked alike: one page alone would be the new one, and the choice no longer blind.
const blankPage = (lens) => ({
  marks: Object.fromEntries(Object.keys(LENSES[lens].things).map((k) => [k, { mark: 0, seen: '<which picture, which place, what is there>' }])),
  biggest: { where: '<picture and place>', seen: '<what is there>', why: '<why it is wrong on this page>', change: '<the smallest change that would show whether you are right>' },
  findings: [], remove: '<the next thing you would take out, or "nothing">',
});
export const answerSheet = (lens, { compare = false } = {}) => ({
  lens, juror: { who: WHO.join(' | '), built: false },
  pairs: Array.from({ length: OF }, (_, i) => ({ n: i + 1, pick: 'X | Y | same', why: '<what you saw>' })),
  ...(compare ? { compare: { ...Object.fromEntries(Object.keys(LENSES[lens].things).map((k) => [k, 'X | Y'])), better: 'X | Y', why: '<the one difference that decided it>' }, pages: { X: blankPage(lens), Y: blankPage(lens) } } : blankPage(lens)),
});
// What is wrong with a juror's sheet before anything is counted. [] when it can be read.
export function checkSheet(doc, lens, { compare = false } = {}) {
  const out = [], L = LENSES[lens], d = doc || {};
  if (d.lens !== lens) out.push(`lens is "${d.lens}", not "${lens}"`);
  if (!d.juror || !WHO.includes(d.juror.who)) out.push(`juror.who is one of ${WHO.join(', ')}`);
  else if (d.juror.built !== false) out.push('juror.built is not false: whoever built the page does not judge it');
  for (let n = 1; n <= OF; n++) { const p = (Array.isArray(d.pairs) ? d.pairs : []).find((x) => x && Number(x.n) === n); if (!p || !['X', 'Y', 'same'].includes(p.pick)) out.push(`pair ${n}: pick X, Y or same`); }
  if (compare) {
    const c = d.compare || {};
    for (const k of [...Object.keys(L.things), 'better']) if (!['X', 'Y'].includes(c[k])) out.push(`compare.${k}: X or Y. There is no tie: choose the one you would keep`);
    if (!said(c.why, 5) || VAGUE.test(c.why)) out.push('compare.why names the one difference that decided it');
  }
  for (const [on, page] of compare ? ['X', 'Y'].map((side) => [`pages.${side}.`, (d.pages || {})[side] || {}]) : [['', d]]) {
    for (const k of Object.keys(L.things)) {
      const m = (page.marks || {})[k] || {};
      if (!Number.isInteger(m.mark) || m.mark < 1 || m.mark > 5) out.push(`${on}marks.${k}.mark is a whole number from 1 to 5`);
      if (!said(m.seen, 5)) out.push(`${on}marks.${k}.seen says what is there, and where`);
      else if (VAGUE.test(m.seen)) out.push(`${on}marks.${k}: "${String(m.seen).slice(0, 60)}" is a feeling, not something seen`);
    }
    for (const [at, f] of [['biggest', page.biggest], ...(Array.isArray(page.findings) ? page.findings : []).map((f, i) => [`findings[${i}]`, f])]) {
      const open = ['where', 'seen', 'why', 'change'].filter((k) => !said(f && f[k], k === 'where' ? 1 : 4));
      if (open.length) out.push(`${on}${at} needs ${open.join(', ')}`);
      else for (const k of ['seen', 'why', 'change']) if (VAGUE.test(f[k])) out.push(`${on}${at}.${k}: "${String(f[k]).slice(0, 60)}" names no place, cause or change`);
    }
    if (!filled(page.remove)) out.push(`${on}remove: the next thing you would take out, or "nothing"`);
  }
  return out;
}

export const total = (marks) => Object.values(marks).reduce((n, m) => n + m.mark, 0);
// One round, decided. jurors: [{ lens, marks, better: 'round' | 'best' | null, side }]; side is where the new round stood.
// A builder who looked cold in place of a juror has marked its own page: good marks end the rounds, and they are not a pass.
export function decide({ jurors, since = 1, limit = ROUNDS, first = false }) {
  const marks = Object.fromEntries(jurors.map((j) => [j.lens, total(j.marks)])), low = jurors.flatMap((j) => Object.entries(j.marks).filter(([, m]) => m.mark < LEAST).map(([k, m]) => `${j.lens}: ${k} ${m.mark}`));
  const clears = jurors.length === Object.keys(LENSES).length && Object.values(marks).every((n) => n >= PASS) && !low.length;
  const wins = jurors.filter((j) => j.better === 'round').length;
  // Everybody chose the same side of the sheet, whatever stood there: that is a habit of the eye, not a choice.
  const oneSided = !first && jurors.length > 1 && new Set(jurors.map((j) => (j.better === 'round' ? j.side : j.side === 'X' ? 'Y' : 'X'))).size === 1 && new Set(jurors.map((j) => j.side)).size > 1;
  const better = first || (wins * 2 > jurors.length && !oneSided);
  const own = jurors.some((j) => j.who === 'self-cold');
  return { marks, low, wins: first ? null : wins, of: jurors.length, oneSided, better, clears, own, verdict: clears && better ? (own ? 'STOP' : 'PASS') : since >= limit ? 'STOP' : 'AGAIN' };
}
// A ranking from several: places are points (Borda), then first places. { order, points, tie }
export function tally(rankings, ids) {
  const points = Object.fromEntries(ids.map((id) => [id, 0])), firsts = Object.fromEntries(ids.map((id) => [id, 0]));
  for (const r of rankings) r.forEach((id, i) => { points[id] += ids.length - 1 - i; if (!i) firsts[id]++; });
  const order = [...ids].sort((a, b) => points[b] - points[a] || firsts[b] - firsts[a]);
  return { order, points, firsts, tie: order.length > 1 && points[order[0]] === points[order[1]] && firsts[order[0]] === firsts[order[1]] };
}

// ---- pictures -----------------------------------------------------------------------------
const SHEET = 'body{margin:0;padding:14px;background:#6d6d6d;color:#fff;font:600 17px/1.3 system-ui,sans-serif;display:inline-block}h2{font-size:17px;margin:0 0 6px}.row{display:flex;gap:14px;margin:0 0 18px;align-items:flex-start}img{display:block}figure{margin:0}figcaption{margin:0 0 5px}';
// The six pairs, three to a picture, X on the left. Nothing in the picture or its name says which side is which.
export async function drawPairs(browser, pairs, dir) {
  const shots = await Promise.all(pairs.flatMap((p) => ['X', 'Y'].map(async (at) => {
    const html = fs.readFileSync(path.join(PAIR_DIR, `${p.id}.html`), 'utf8').replace(/data-side="\w+"/, `data-side="${p[at]}"`).replace(/<link rel="stylesheet" href="pair.css">/, `<style>${fs.readFileSync(path.join(PAIR_DIR, 'pair.css'), 'utf8')}</style>`);
    const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
    try { await page.setContent(html, { waitUntil: 'load' }); return [`${p.n}${at}`, (await page.screenshot({ type: 'jpeg', quality: 82 })).toString('base64')]; } finally { await page.close(); }
  })));
  const of = new Map(shots), files = [];
  for (let i = 0; i < pairs.length; i += 3) {
    const rows = pairs.slice(i, i + 3).map((p) => `<h2>Pair ${p.n}: ${SHOWS[p.id]}</h2><div class="row">${['X', 'Y'].map((at) => `<figure><figcaption>${at}</figcaption><img width="720" src="data:image/jpeg;base64,${of.get(`${p.n}${at}`)}"></figure>`).join('')}</div>`).join('');
    files.push(await renderHtml(browser, `<!doctype html><meta charset="utf-8"><style>${SHEET}</style>${rows}`, path.join(dir, `pairs-${files.length + 1}.jpg`), { quality: 82 }));
  }
  return files;
}
// Two or more things to choose between, under letters. rows: [{ title, items: [{ letter, files }] }]
export async function drawChoice(browser, rows, file, { width = 1100, stacked = false } = {}) {
  const items = (r) => r.items.map((x) => `<figure><figcaption>${x.letter}</figcaption>${x.files.map((f) => `<img style="width:${width}px;margin-bottom:8px" src="${dataUri(f)}">`).join('')}</figure>`).join('');
  return renderHtml(browser, `<!doctype html><meta charset="utf-8"><style>${SHEET}.stack{flex-direction:column}</style>${rows.map((r) => `<h2>${r.title}</h2><div class="row${stacked ? ' stack' : ''}">${items(r)}</div>`).join('')}`, file, { quality: 80, maxSide: 8000 });
}

export function jurorBrief(lens, { compare = false, task = '', pictures = [], sheet = '' } = {}) {
  const L = LENSES[lens], list = (files) => files.map((p) => `\`${p}\``).join(', ');
  return `# You are the ${L.name}

You did not build this page. Do not look for who did, or for how it was made: open only the pictures named here. Write your answers into \`answers.json\` in this folder, and nothing else anywhere.

${task ? task + '\n\n' : ''}## 1. Your eye first

Open \`pairs-1.jpg\` and \`pairs-2.jpg\`. Six pairs: each shows one subject twice. One side has a fault, the other its repair. **One of the six shows no difference:** for that one, answer "same". For each: which side would you sign, X or Y, and what did you see?

${compare ? `## 2. Which one stays

Open the pictures that begin with \`compare\`. X and Y are two rounds of one page. You are not told which is newer, and nothing in this folder says so. For each of the five things below choose X or Y, then the one you would keep. There is no tie.

` : ''}## ${compare ? '3. Both pages' : '2. The page'}

${compare ? `X: ${list(pictures.X)}. Y: ${list(pictures.Y)}. Look at one, answer for it under \`pages\`, then do the same for the other. Mark each as if you had seen only that one: both can be good, and both can be weak.` : `Open ${list(pictures)}.`} Mark five things from 1 to 5:

${Object.entries(L.things).map(([k, q]) => `- **${k}** ${q}`).join('\n')}

What the marks mean: ${MARKS.join(' · ')}. Most good work is 3 and 4. Beside each mark, say which picture and which place it rests on, and what is there. "Feels premium" is not something seen, and is refused.

Then **the biggest thing wrong**${compare ? ' with that page' : ''}: one, the largest, not the easiest. Where, what is there, why it is wrong on *this* page, and the smallest change that would show whether you are right. Other findings if there are any. Last, the next thing you would take out.

## What this page set out to do

${sheet}
`;
}

// ---- one thing reviewed by one fresh juror: the signature alone, the storyboard ---------------------------------
// The state of its rounds, in rounds.json: { rounds, more, accepted, open }.
export const roundsIn = (file) => { try { return { rounds: [], more: 0, accepted: null, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch { return { rounds: [], more: 0, accepted: null }; } };
export const outOfRounds = (st) => st.rounds.length >= ROUNDS + st.more && !(st.rounds[st.rounds.length - 1] || {}).pass;
// A round follows a change, and a review that was answered is counted: nobody asks again until somebody likes it.
export function reopen(st, dir, now) {
  const last = st.rounds[st.rounds.length - 1];
  if (last && !last.pass && last.page === now) return `nothing has changed since round ${last.n}. A new round follows a change, not another juror`;
  if (st.open) { let d = null; try { d = JSON.parse(fs.readFileSync(path.join(dir, `review-${st.open.n}`, 'answers.json'), 'utf8')); } catch { /* never answered */ } if (d && Object.values(d.marks || {}).some((m) => m && Number(m.mark) >= 1)) return `round ${st.open.n} has been answered and not counted yet`; }
  return null;
}
const word = (s, n) => typeof s === 'string' && !/^<.*>$/.test(s.trim()) && s.trim().split(/\s+/).filter(Boolean).length >= n;
// A folder with the pictures, six pairs to check the eye, a brief and an empty answer. Returns the sealed answers of the pairs.
export async function packReview(browser, to, { lens, title, about, pictures, things, read }) {
  const deal = dealPairs(lens, crypto.randomBytes(8).toString('hex'));
  fs.rmSync(to, { recursive: true, force: true }); fs.mkdirSync(to, { recursive: true });
  await drawPairs(browser, deal.pairs, to);
  for (const p of pictures) fs.copyFileSync(p.file, path.join(to, p.as));
  fs.writeFileSync(path.join(to, 'brief.md'), `# ${title}

You did not make this, and you are not told whose it is. Open only the pictures in this folder, and write only \`answers.json\`.

1. \`pairs-1.jpg\`, \`pairs-2.jpg\`: six pairs, each one subject twice, with a fault and with its repair. One of the six shows no difference: answer "same". Which side would you sign, X or Y, and what did you see?
2. ${pictures.map((p) => `\`${p.as}\`${p.says ? ` (${p.says})` : ''}`).join(', ')}: ${about}
3. In "read": ${read}
4. Mark each from 1 (absent) to 5 (as good as the best you have seen). Beside each, say which frame it rests on and what is there. "Feels premium" is not something seen, and is refused.
${Object.entries(things).map(([k, v]) => `   - **${k}** ${v}`).join('\n')}
5. In "first", the one thing you would change first, and in which frame.
`);
  fs.writeFileSync(path.join(to, 'answers.json'), JSON.stringify({ juror: { who: WHO.join(' | '), built: false }, pairs: Array.from({ length: OF }, (_, i) => ({ n: i + 1, pick: 'X | Y | same', why: '' })), read: '', marks: Object.fromEntries(Object.keys(things).map((k) => [k, { mark: 0, seen: '<which frame, and what is there>' }])), first: '' }, null, 2) + '\n');
  return deal.sealed;
}
// PASS, FAIL, EYE (the juror's eye was not in, so nothing counts) or INVALID (something is not answered).
export function countReview(d, things, sealed = null) {
  const errors = [], marks = {}, j = (d && d.juror) || {};
  if (!WHO.includes(j.who) || j.built !== false) errors.push(`juror: who is one of ${WHO.join(', ')}, and built is false`);
  if (!word(d && d.read, 5)) errors.push('read: a sentence');
  if (!word(d && d.first, 4)) errors.push('first: the one thing to change');
  for (const k of Object.keys(things)) { const m = ((d && d.marks) || {})[k] || {}; if (!Number.isInteger(m.mark) || m.mark < 1 || m.mark > 5) errors.push(`marks.${k}: a whole number from 1 to 5`); else { marks[k] = m.mark; if (!word(m.seen, 5) || VAGUE.test(m.seen)) errors.push(`marks.${k}: which frame, and what is there`); } }
  if (errors.length) return { status: 'INVALID', errors };
  const eye = sealed ? calibration(d.pairs, sealed) : { eye: true };
  if (!eye.eye) return { status: 'EYE', errors: [`the juror saw ${eye.right} of ${eye.of} pairs, so the marks are set aside: open it again for a new juror`] };
  const sum = Object.values(marks).reduce((a, x) => a + x, 0), ones = Object.keys(marks).filter((k) => marks[k] === 1);
  return { status: sum >= PASS && !ones.length ? 'PASS' : 'FAIL', total: sum, marks, ones, errors };
}
