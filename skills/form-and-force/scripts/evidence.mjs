// SPDX-License-Identifier: MIT
// The evidence log: every tool that produces evidence appends what it ran,
// when, on what, and what it found, to .ff/evidence.json in the project. The
// finish gate reads it, so "the page was rendered and judged after the last
// change" is a fact in a file instead of a sentence in a report.
//
// It writes only where a build was started (.ff/ exists in the current folder)
// or where FF_EVIDENCE names a file; anywhere else a tool runs as it always did.
// It holds tool names, times, paths and counts: never page text or screenshots.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const evidenceFile = (dir = process.cwd()) => process.env.FF_EVIDENCE || path.join(dir, '.ff', 'evidence.json');
const KEEP = 300;

export function loadEvidence(dir = process.cwd()) {
  try { const d = JSON.parse(fs.readFileSync(evidenceFile(dir), 'utf8')); return Array.isArray(d.runs) ? d : { version: 1, runs: [] }; } catch { return { version: 1, runs: [] }; }
}

export function record(tool, facts = {}, dir = process.cwd()) {
  const file = evidenceFile(dir);
  if (!process.env.FF_EVIDENCE && !fs.existsSync(path.dirname(file))) return false;
  try {
    const d = loadEvidence(dir);
    d.runs.push({ tool, at: new Date().toISOString(), ...facts });
    d.runs = d.runs.slice(-KEEP);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(d, null, 1));
    return true;
  } catch { return false; }
}

export const latest = (d, tool, pred = () => true) => [...d.runs].reverse().find((r) => r.tool === tool && pred(r)) || null;

// Where a rendered tool writes its pictures: inside the build (.ff/evidence/<kind>/<name>)
// when one was started here, so the juror and the gate find them with the project;
// otherwise the system's temporary folder, as before.
export function outDir(kind, name, dir = process.cwd()) {
  const ff = path.join(dir, '.ff');
  return fs.existsSync(ff) ? path.join(ff, 'evidence', kind, name) : path.join(os.tmpdir(), `ff-${kind}`, name);
}
