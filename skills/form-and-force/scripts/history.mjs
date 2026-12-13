// SPDX-License-Identifier: MIT
// The local history that deal.mjs, direction_check.mjs and uniqueness.mjs share:
// hands dealt, directions committed, and the structure each committed project
// was built with. It is how consecutive projects stop resembling each other.
//
// File: ~/.form-and-force/history.json, or --history <file>, or FF_HISTORY;
// --no-history disables it. It stores card ids, typeface names, the one-line
// device a person recorded and structural signatures (kinds of opening, section
// kinds, lead medium), keyed by a hash of the project path. It never stores the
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

// Structural signatures recorded for other projects: what to compare a new direction or build against.
export function otherSignatures(history, project) {
  const out = [];
  for (const c of history.committed) {
    if (c.project === project) continue;
    for (const [kind, sig] of [['built', c.rendered], ['planned', c.signature]]) if (sig && typeof sig === 'object') out.push({ at: c.at, kind, device: c.device || null, signature: sig });
  }
  return out.slice(-12);
}
