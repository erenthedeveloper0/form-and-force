// SPDX-License-Identifier: MIT
// The local history that deal.mjs, direction_check.mjs and uniqueness.mjs share:
// hands dealt, directions committed, and the structure each committed project
// was built with, and the taste it decided on. It is how consecutive projects stop resembling each other.
//
// File: ~/.form-and-force/history.json, or --history <file>, or FF_HISTORY;
// --no-history disables it. It stores card ids, typeface names, the one-line
// device a person recorded and structural signatures (kinds of opening, section
// kinds, lead medium) and what the taste brief decided (hue, ground, pacing, arc,
// signature verb), keyed by a hash of the project path. It never stores the
// path, page text or screenshots, and nothing is sent anywhere.
//
// A history is a memory, not a rule: a repeated structure is reported so it can
// be chosen again on purpose, never forbidden.

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const KEEP = 40;   // hands and commitments remembered

// The history file named by the command line, the environment or the default; null when disabled.
export function historyFile(argv) {
  if (argv.includes('--no-history')) return null;
  const i = argv.indexOf('--history');
  const given = i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null;
  return path.resolve(given || process.env.FF_HISTORY || path.join(os.homedir(), '.form-and-force', 'history.json'));
}

// A project is identified by a hash of its folder, never by the folder itself.
export const projectId = (dir = process.cwd()) => crypto.createHash('sha1').update(dir).digest('hex').slice(0, 8);

export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };   // the local date

export function loadHistory(file) {
  const empty = { version: 1, hands: [], committed: [] };
  if (!file) return empty;
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    return { ...empty, ...data, hands: data.hands || [], committed: data.committed || [] };
  } catch { return empty; }
}

// Returns null on success, or a note saying why the history was not saved (the caller's result still stands).
export function saveHistory(file, h) {
  if (!file) return null;
  h.hands = h.hands.slice(-KEEP); h.committed = h.committed.slice(-KEEP);
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(h, null, 1) + '\n');
    return null;
  } catch (e) { return `history not saved (${e.code || e.message})`; }
}

// A choice is what is remembered: the frame a project committed to, and the hand it was chosen from if one was
// dealt. Starting a job, or dealing again, leaves no trace. Returns null, or why it was not saved.
export function commitChoice(file, entry, hand = null) {
  if (!file) return null;
  const h = loadHistory(file);
  if (hand) h.hands.push(hand);
  h.committed = [...h.committed.filter((c) => !(c.project === entry.project && !c.rendered)), entry];   // choosing again replaces the first choice, unless that one was built
  return saveHistory(file, h);
}

// What a run decided about its look and its flow (taste.mjs decisionsOf), kept beside its choice: words and names of kinds, so that
// the next run can see that it is about to decide the same again.
export function rememberTaste(file, project, taste) {
  if (!file) return null;
  const h = loadHistory(file), entry = [...h.committed].reverse().find((c) => c.project === project);
  if (!entry) return null;
  entry.taste = { ...(entry.taste || {}), ...taste };
  return saveHistory(file, h);
}

// Where things stood on the pages of other projects (uniqueness.mjs --remember): layouts a new page may not wear.
export function otherLayouts(history, project) {
  return history.committed.filter((c) => c.project !== project && c.layout && c.layout.d).slice(-12).map((c) => ({ id: `project ${c.at}`, kind: 'project', at: c.at, raster: c.layout }));
}

// Structural signatures recorded for other projects: what to compare a new direction or build against.
export function otherSignatures(history, project) {
  const out = [];
  for (const c of history.committed) {
    if (c.project === project) continue;
    for (const [kind, sig] of [['built', c.rendered], ['planned', c.signature]]) if (sig && typeof sig === 'object') out.push({ at: c.at, kind, device: c.device || null, signature: sig });
  }
  return out.slice(-12);
}

// ---- lessons ----------------------------------------------------------------
// What earlier projects taught, kept beside the history (feedback.mjs writes and
// recalls them). A lesson is one sentence with its evidence; it becomes a
// principle only when two projects confirmed it, or a person did. Project-specific
// preferences never come here: they stay in the project's .ff/lessons.json.
// File: ~/.form-and-force/lessons.json, or --lessons <file>, or FF_LESSONS;
// --no-history disables it, as it disables the history.

export const LESSON_LIMITS = { principles: 40, candidates: 60, retired: 20, candidateDays: 180, principleDays: 540 };

export function lessonsFile(argv) {
  if (argv.includes('--no-history')) return null;
  const i = argv.indexOf('--lessons');
  const given = i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null;
  return path.resolve(given || process.env.FF_LESSONS || path.join(os.homedir(), '.form-and-force', 'lessons.json'));
}

export function loadLessons(file) {
  const empty = { version: 1, lessons: [] };
  if (!file) return empty;
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    return { ...empty, ...data, lessons: Array.isArray(data.lessons) ? data.lessons : [] };
  } catch { return empty; }
}

const ageDays = (date) => { const t = Date.parse(date); return Number.isFinite(t) ? (Date.now() - t) / 86400000 : 0; };

// Keeps the store small and current: stale candidates go, old principles retire, budgets hold.
export function pruneLessons(data) {
  const L = LESSON_LIMITS;
  for (const x of data.lessons) if (x.status === 'principle' && ageDays(x.last) > L.principleDays) { x.status = 'retired'; x.retired = `not confirmed for ${L.principleDays} days`; }
  let kept = data.lessons.filter((x) => !(x.status === 'candidate' && ageDays(x.last) > L.candidateDays));
  const by = (status) => kept.filter((x) => x.status === status).sort((a, b) => String(b.last).localeCompare(String(a.last)) || (b.seen || 0) - (a.seen || 0));
  const principles = by('principle'), candidates = by('candidate'), retired = by('retired');
  for (const x of principles.slice(L.principles)) { x.status = 'retired'; x.retired = 'over the budget of principles'; }
  kept = [...principles.slice(0, L.principles), ...candidates.slice(0, L.candidates), ...[...retired, ...principles.slice(L.principles)].slice(0, L.retired)];
  data.lessons = kept;
  return data;
}

export function saveLessons(file, data) {
  if (!file) return null;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(pruneLessons(data), null, 1) + '\n');
    return null;
  } catch (e) { return `lessons not saved (${e.code || e.message})`; }
}
