// SPDX-License-Identifier: MIT
// What the page is made of, whichever way it was planned. A build that explores ideas writes .ff/taste.json, with a ledger of
// its sections; a build that starts from the kit writes .ff/brief.json (what the site is and will not be) and says in .ff/copy.json
// what each section is for. The checks of the words, the sections and the taste read one form of it: this one.

import fs from 'node:fs';
import path from 'node:path';

const list = (v) => (Array.isArray(v) ? v : []);
const read = (dir, f) => { try { const d = JSON.parse(fs.readFileSync(path.join(dir, '.ff', f), 'utf8')); return d && typeof d === 'object' && !Array.isArray(d) ? d : null; } catch { return null; } };

// The page's one action is written { label, then }, and a section's often is as well: its label is the line that counts.
export const tidyCopy = (doc) => { for (const s of list(doc && doc.sections)) if (s && s.action && typeof s.action === 'object' && typeof s.action.label === 'string') s.action = s.action.label; return doc; };
export const isKitFirst = (dir = process.cwd()) => { const p = read(dir, 'plan.json') || read(dir, 'request.json'); return !!(p && p.kitFirst); };
// One row for each section of the page, from the words that were written for it. A list is given room for what is in it.
export const rowsOf = (copy) => list(copy && copy.sections).filter((s) => s && s.id).map((s) => ({ id: s.id, section: s.section, job: s.job, dominant: s.leads, loud: s.loud || 'mid', ...(Number.isInteger(s.words) ? { words: s.words } : list(s.body).length >= 3 ? { words: ({ loud: 35, mid: 80, quiet: 120 }[s.loud] || 80) + 8 * s.body.length } : {}) }));
export function tasteOf(dir = process.cwd()) {
  if (!isKitFirst(dir)) return read(dir, 'taste.json');
  const b = read(dir, 'brief.json'); if (!b) return null;
  return { version: 1, kitFirst: true, treatment: 'A', idea: b.idea || {}, always: list(b.always), never: list(b.never), voice: b.voice || {}, ledger: rowsOf(read(dir, 'copy.json')), decisions: {},
    justified: Object.fromEntries(Object.entries(b.justified || {}).map(([k, v]) => [k, typeof v === 'string' ? { because: v } : v])) };
}
