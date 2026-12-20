// SPDX-License-Identifier: MIT
// The limits a job may change, and the ones it has. Most limits here hold for every page and stay in the script that applies
// them (docs/development/limits.md lists them all, with the reason). These depend on the job: a film archive needs heavier
// pictures than a dentist, and a quiet page may have one good reason for a surface. They are set once, for the whole job:
// start.mjs "<brief>" --limits "surfaces=1,images-kb=6000" writes them to .ff/request.json (or plan.json where frames are
// dealt), and every check reads them from there and says which were changed. A library: it has no command of its own.

import fs from 'node:fs';
import path from 'node:path';

// key: [least, most, what it limits]
export const ADJUSTABLE = {
  moments: [0, 8, 'kit moments a frame may mount'],
  surfaces: [0, 4, 'canvas or WebGL surfaces a frame may mount'],
  'image-kb': [100, 4000, 'KB, the heaviest picture'],
  'images-kb': [500, 20000, 'KB, all pictures of a page'],
  'script-kb': [100, 4000, 'KB, scripts of a page, compressed'],
  rounds: [1, 6, 'rounds the jury may sit'],
};

// What a page may weigh where the job says nothing. The register's parts are in concept.mjs (BUDGET), the rounds in jury_score.mjs.
export const NORMAL = { 'image-kb': 700, 'images-kb': 3500, 'script-kb': 900 };

// "surfaces=1,rounds=3" → { limits } or { error }, in a sentence.
export function parseLimits(text) {
  const limits = {};
  for (const part of String(text || '').split(',').map((s) => s.trim()).filter(Boolean)) {
    const m = /^([a-z-]+)\s*=\s*(\d+)$/.exec(part);
    if (!m) return { error: `--limits takes name=number, separated by commas (got "${part}")` };
    limits[m[1]] = Number(m[2]);
  }
  if (!Object.keys(limits).length) return { error: `--limits takes name=number: ${Object.keys(ADJUSTABLE).join(', ')}` };
  const error = limitsError(limits);
  return error ? { error } : { limits };
}
export function limitsError(limits) {
  if (!limits || typeof limits !== 'object' || Array.isArray(limits)) return 'limits is not an object';
  for (const [k, v] of Object.entries(limits)) {
    const a = Object.hasOwn(ADJUSTABLE, k) && ADJUSTABLE[k];
    if (!a) return `there is no limit "${k}" to change: ${Object.keys(ADJUSTABLE).join(', ')}`;
    if (!Number.isInteger(v) || v < a[0] || v > a[1]) return `${k} (${a[2]}) goes from ${a[0]} to ${a[1]}, not ${JSON.stringify(v)}`;
  }
  return null;
}

// What the build in this folder changed. A value that is out of range changes nothing here; start.mjs refuses it by name.
export function limitsFor(dir = process.cwd()) {
  const found = {};
  for (const f of ['plan.json', 'request.json']) {
    let doc = null; try { doc = JSON.parse(fs.readFileSync(path.join(dir, '.ff', f), 'utf8')); } catch { continue; }
    for (const [k, v] of Object.entries((doc && doc.limits) || {})) if (!limitsError({ [k]: v })) found[k] = v;
  }
  return found;
}
export const sayLimits = (limits) => Object.entries(limits || {}).map(([k, v]) => `${k} ${v}`).join(', ');
