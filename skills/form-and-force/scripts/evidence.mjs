// SPDX-License-Identifier: MIT
// The evidence log: every tool that produces evidence appends what it ran,
// when, on what, and what it found, to .ff/evidence.json in the project. The
// finish gate reads it, so "the page was rendered and judged after the last
// change" is a fact in a file instead of a sentence in a report.
//
// It writes only where a build was started (.ff/ exists in the current folder)
// or where FF_EVIDENCE names a file; anywhere else a tool runs as it always did.
// It holds tool names, times, paths and counts: never page text or screenshots.
//
// Each run is kept with a digest of the front-end source it looked at, and with
// the digest of the report it wrote. Evidence is current when the source is the
// same, whatever the clock or a checkout did to the files' dates, and it is worth
// something only while its report exists unchanged.

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const evidenceFile = (dir = process.cwd()) => process.env.FF_EVIDENCE || path.join(dir, '.ff', 'evidence.json');
const KEEP = 300;
// A judgement was made once, by somebody who cannot be asked again. The oldest runs of the other tools go first.
const JUDGED = new Set(['score choice', 'taste pick', 'signature', 'spike review', 'storyboard review', 'taste review', 'jury score']);

export function loadEvidence(dir = process.cwd()) {
  try { const d = JSON.parse(fs.readFileSync(evidenceFile(dir), 'utf8')); return Array.isArray(d.runs) ? d : { version: 1, runs: [] }; } catch { return { version: 1, runs: [] }; }
}

export function record(tool, facts = {}, dir = process.cwd()) {
  const file = evidenceFile(dir);
  if (!process.env.FF_EVIDENCE && !fs.existsSync(path.dirname(file))) return false;
  let mine = false;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    mine = hold(file + '.lock');
    const d = loadEvidence(dir);
    const report = facts.report || facts.file;
    const sha = report ? fileDigest(path.resolve(dir, report)) : null;
    d.runs.push({ tool, at: new Date().toISOString(), source: sourceState(process.env.FF_EVIDENCE ? path.dirname(path.dirname(file)) : dir).digest, ...facts, ...(sha ? { sha } : {}) });
    let over = d.runs.length - KEEP; if (over > 0) d.runs = d.runs.filter((r) => JUDGED.has(r.tool) || over-- <= 0);
    const next = `${file}.${process.pid}`;
    fs.writeFileSync(next, JSON.stringify(d, null, 1)); fs.renameSync(next, file);
    return true;
  } catch { return false; } finally { if (mine) try { fs.rmdirSync(file + '.lock'); } catch { /* gone already */ } }
}
// Several tools can run at the same time in one build, and each reads the log, adds a line and writes it back: one after the
// other, then. A lock that is older than five seconds was left by a run that was stopped.
function hold(lock) {
  const wait = new Int32Array(new SharedArrayBuffer(4));
  for (let i = 0; i < 200; i++) {
    try { fs.mkdirSync(lock); return true; } catch (e) { if (e.code !== 'EEXIST') return false; }
    try { if (Date.now() - fs.statSync(lock).mtimeMs > 5000) fs.rmdirSync(lock); } catch { /* let go in between */ }
    Atomics.wait(wait, 0, 0, 15);
  }
  return false;
}

// ---- the page's own source ----------------------------------------------------------
// What the page is made of: markup, styles and front-end code. Tests, servers, configuration and type
// declarations can change without the page changing, so they neither age the evidence nor wake the gate.
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', 'out', 'coverage', 'ff-kit', 'vendor', 'test', 'tests', '__tests__', 'spec', 'e2e', 'cypress', 'playwright', 'playwright-report', 'test-results', 'stories',
  'server', 'api', 'functions', 'migrations', 'prisma', 'supabase', 'db', 'database', 'backend', 'docs']);
const SOURCE = /\.(?:html?|css|scss|sass|less|js|mjs|jsx|ts|tsx|vue|svelte|astro|njk|liquid|hbs|ejs|twig|php|erb|md|mdx)$/i;
const NOT_SOURCE = /(?:\.min\.js|\.d\.ts|\.(?:test|spec|stories|cy)\.[a-z]+|(?:^|[./-])config\.[cm]?[jt]s|^(?:server|middleware)\.[cm]?[jt]s|^(?:readme|changelog|license|contributing|claude|agents)(?:\.[a-z]+)?)$/i;
export function sourceFiles(dir, depth = 0, out = []) {
  let list = [];
  try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of list.sort((a, b) => (a.name < b.name ? -1 : 1))) {
    if (e.name.startsWith('.') || out.length >= 5000) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name) && depth < 7) sourceFiles(p, depth + 1, out); }
    else if (SOURCE.test(e.name) && !NOT_SOURCE.test(e.name)) out.push(p);
  }
  return out;
}
// The look that is there already: the names its styles give to colours, faces and measures (the first value of each, which is
// the page's default), its own typefaces, and the stylesheets it links for more. `but` marks a file of ours, which is left out.
export function projectLook(dir = process.cwd(), { but = null } = {}) {
  const props = new Map(), faces = [], links = new Set();
  for (const f of sourceFiles(dir).filter((x) => /\.(?:css|scss|sass|less|html?|vue|svelte|astro|jsx|tsx)$/i.test(x))) {
    let text = ''; try { text = fs.readFileSync(f, 'utf8'); } catch { continue; }
    if (but && text.includes(but)) continue;
    text = text.replace(/\/\*[\s\S]*?\*\//g, ' ');
    for (const m of text.matchAll(/(?:^|[\s;{])(--[\w-]+)\s*:\s*([^;{}]+)(?=[;}])/g)) if (!props.has(m[1])) props.set(m[1], m[2].trim());
    for (const m of text.matchAll(/@font-face\s*\{[^}]*\}/g)) faces.push(m[0].replace(/url\(\s*(["']?)(?!https?:|data:)([^"')]+)\1\s*\)/g, (all, q, u) => { const at = [path.resolve(path.dirname(f), u), path.join(dir, 'public', u), path.join(dir, u)].find((p) => fs.existsSync(p)); return at ? `url("file://${at}")` : all; }));
    for (const m of text.matchAll(/https:\/\/(?:fonts\.googleapis\.com\/css|api\.fontshare\.com\/)[^"'\s)]+/g)) links.add(m[0].replace(/&amp;/g, '&'));
  }
  return { props, faces, links: [...links] };
}
export function sourceState(dir = process.cwd()) {
  const h = crypto.createHash('sha256');
  let t = 0, file = null, files = 0;
  for (const p of sourceFiles(dir)) {
    try { const m = fs.statSync(p).mtimeMs; h.update(path.relative(dir, p) + '\0').update(fs.readFileSync(p)).update('\0'); files++; if (m > t) { t = m; file = path.relative(dir, p); } } catch { /* gone */ }
  }
  return { digest: files ? h.digest('hex').slice(0, 16) : null, t, file, files };
}
export function fileDigest(f) { try { return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 16); } catch { return null; } }

// The folder of the build this one belongs to: here, above (a session opened in src/), or a level or two below (a
// site inside a larger project). `armed` looks only for a build that is still open.
export function findBuild(cwd = process.cwd(), { armed = false } = {}) {
  const here = path.resolve(cwd), home = path.resolve(os.homedir());
  const gate = (d) => { try { const g = JSON.parse(fs.readFileSync(path.join(d, '.ff', 'gate.json'), 'utf8')); return !armed || g.armed ? g : null; } catch { return null; } };
  const open = (d) => (armed ? !!gate(d) : fs.existsSync(path.join(d, '.ff')));
  for (let d = here, i = 0; i < 6; i++) { if (d !== home && open(d)) return d; const up = path.dirname(d); if (up === d || d === home || fs.existsSync(path.join(d, '.git'))) break; d = up; }
  const below = [];
  const look = (d, depth) => { let l = []; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of l) if (e.isDirectory() && !e.name.startsWith('.') && !SKIP_DIRS.has(e.name)) { const p = path.join(d, e.name); if (open(p)) below.push(p); else if (depth < 2) look(p, depth + 1); } };
  look(here, 1);
  const when = (d) => { const g = gate(d) || {}; return Date.parse(g.lastBlock || g.since || 0) || 0; };
  return below.sort((a, b) => when(b) - when(a))[0] || null;
}

export const latest = (d, tool, pred = () => true) => [...d.runs].reverse().find((r) => r.tool === tool && pred(r)) || null;

// Where a rendered tool writes its pictures: inside the build (.ff/evidence/<kind>/<name>)
// when one was started here, so the juror and the gate find them with the project;
// otherwise the system's temporary folder, as before.
export function outDir(kind, name, dir = process.cwd()) {
  const ff = path.join(dir, '.ff'), base = fs.existsSync(ff) ? path.join(ff, 'evidence', kind, name) : path.join(os.tmpdir(), `ff-${kind}`, name);
  fs.mkdirSync(path.dirname(base), { recursive: true });
  // Made here, and only once: names go by the second, and two runs started together used to write over each other.
  for (let n = 1; ; n++) {
    const folder = n === 1 ? base : `${base}-${n}`;
    try { fs.mkdirSync(folder); return folder; } catch (e) { if (e.code !== 'EEXIST') throw e; }
  }
}
