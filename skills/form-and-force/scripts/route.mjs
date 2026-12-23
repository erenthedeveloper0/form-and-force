#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The reading route for one task: which reference to read, which sections,
// before which stage, and why. The skill's knowledge is in its references; this
// makes sure the ones a task needs are read before the decisions they govern,
// and that the ones it does not need are left closed. The table is routes.json.
//
// Usage:
//   node route.mjs --scope S|M|L|XL|review --mode <mode> [--needs motion,webgl,scroll,component,forms,type,imagery,picture] [--json]
//   node route.mjs modes       the modes and the needs, with what each is for
//   node route.mjs check       prove the table: every reference and template is reachable,
//                              every file and section it names exists, no mode both adds and skips a file
//
// Read the route before stage 1 and put it in the report: what was read, at which stage.
// Exit: 0, or 1 when `check` finds a problem, or 2 for usage. Zero dependencies; Node 18+.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(HERE);
const ROUTES = JSON.parse(fs.readFileSync(path.join(HERE, 'routes.json'), 'utf8'));
const argv = process.argv.slice(2);
const opt = (name) => { const i = argv.indexOf('--' + name); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null; };
const die = (msg) => { console.error('route: ' + msg); process.exit(2); };
const SCOPES = ['S', 'M', 'L', 'XL', 'review'];
const order = Object.fromEntries(ROUTES.stages.map((s, i) => [s.id, i]));

// Section numbers named in a pointer such as "§1, §4–6".
function sectionsOf(text) {
  const out = [];
  for (const [, a, b] of String(text || '').matchAll(/§\s?(\d+)(?:\s?[–-]\s?(\d+))?/g)) for (let n = Number(a); n <= Number(b || a); n++) out.push(n);
  return out;
}
const numbered = (file) => new Set([...fs.readFileSync(file, 'utf8').matchAll(/^## (\d+)\. /gm)].map((m) => Number(m[1])));

function check() {
  const problems = [];
  const entries = [...ROUTES.always.map((e) => ['always', e]), ...Object.entries(ROUTES.needs).flatMap(([k, n]) => n.refs.map((e) => [`needs.${k}`, e])),
    ...ROUTES.modes.flatMap((m) => m.add.map((e) => [`mode ${m.id}`, e]))];
  for (const [where, e] of entries) {
    const file = path.join(SKILL, e.ref);
    if (!fs.existsSync(file)) { problems.push(`${where}: ${e.ref} does not exist`); continue; }
    if (!(e.stage in order)) problems.push(`${where}: ${e.ref} names an unknown stage "${e.stage}"`);
    if (!e.why || e.why.length < 12) problems.push(`${where}: ${e.ref} has no reason to be read`);
    if (!Array.isArray(e.scopes) || !e.scopes.length || e.scopes.some((s) => !SCOPES.includes(s))) problems.push(`${where}: ${e.ref} has no valid scopes`);
    const have = numbered(file);
    for (const n of sectionsOf(e.sections)) if (!have.has(n)) problems.push(`${where}: ${e.ref} §${n} does not exist`);
  }
  // Reachability: every runtime document of the skill has a route into it.
  const routed = new Set(entries.map(([, e]) => e.ref));
  for (const dir of ['references', 'assets']) for (const f of fs.readdirSync(path.join(SKILL, dir)).filter((x) => x.endsWith('.md'))) {
    if (!routed.has(`${dir}/${f}`)) problems.push(`${dir}/${f} is not routed: no task would be told to read it`);
  }
  // Modes match project-modes.md, one route per mode section, and no mode both adds and skips a file.
  const pm = fs.readFileSync(path.join(SKILL, 'references', 'project-modes.md'), 'utf8');
  const sections = [...pm.matchAll(/^## (\d+)\. (.+)$/gm)].map((m) => ({ n: Number(m[1]), title: m[2] }));
  const ids = new Set();
  for (const m of ROUTES.modes) {
    if (ids.has(m.id)) problems.push(`mode ${m.id} is listed twice`);
    ids.add(m.id);
    if (!sections.some((s) => s.n === m.section)) problems.push(`mode ${m.id} points at project-modes §${m.section}, which does not exist`);
    for (const s of m.skip) if (m.add.some((e) => e.ref === s)) problems.push(`mode ${m.id} both adds and skips ${s}`);
    for (const s of m.skip) if (!fs.existsSync(path.join(SKILL, s))) problems.push(`mode ${m.id} skips ${s}, which does not exist`);
  }
  const modeSections = sections.filter((s) => s.n >= 2 && !/^Budgets/.test(s.title));
  for (const s of modeSections) if (!ROUTES.modes.some((m) => m.section === s.n) && !Object.values(ROUTES.needs).some((x) => x.refs.some((e) => e.ref === 'references/project-modes.md' && String(e.sections || '').split(/,\s*/).includes(`§${s.n}`)))) problems.push(`project-modes §${s.n} (${s.title}) has no route`);
  const seen = new Set();
  for (const e of ROUTES.always) { const k = `${e.stage}|${e.ref}|${e.sections || ''}`; if (seen.has(k)) problems.push(`always: ${e.ref} at ${e.stage} is listed twice`); seen.add(k); }
  return problems;
}

function route(scope, mode, needs) {
  const list = [];
  const push = (e, from) => {
    if (!e.scopes.includes(scope)) return;
    const same = list.find((x) => x.stage === e.stage && x.ref === e.ref);
    if (same) { if (e.sections && same.sections && same.sections !== e.sections) same.sections = `${same.sections}, ${e.sections}`; else if (!e.sections) same.sections = null; same.from.push(from); return; }
    list.push({ ...e, from: [from] });
  };
  for (const e of ROUTES.always) push(e, 'always');
  for (const n of needs) for (const e of ROUTES.needs[n].refs) push(e, `needs ${n}`);
  for (const e of mode.add) push(e, `mode ${mode.id}`);
  const modeLine = list.find((x) => x.ref === 'references/project-modes.md');
  if (modeLine) modeLine.sections = `§1, §${mode.section}`;
  const skipped = mode.skip.filter((s) => !list.some((x) => x.ref === s));
  const kept = list.filter((x) => !mode.skip.includes(x.ref) || x.from.some((f) => f.startsWith('needs')));
  return { scope, mode: mode.id, modeName: mode.name, needs, stages: ROUTES.stages.map((s) => ({ ...s, read: kept.filter((x) => x.stage === s.id) })).filter((s) => s.read.length), skipped };
}

if (argv.includes('--help') || argv.includes('-h') || !argv.length) {
  const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
  console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(argv.length ? 0 : 2);
}
if (argv[0] === 'check') {
  const problems = check();
  for (const p of problems) console.log('  ! ' + p);
  console.log(`route check: ${problems.length ? `FAIL (${problems.length})` : 'PASS'}`);
  process.exit(problems.length ? 1 : 0);
}
if (argv[0] === 'modes') {
  for (const m of ROUTES.modes) console.log(`  ${m.id.padEnd(15)} project-modes §${m.section}  ${m.name}`);
  console.log('\nneeds:');
  for (const [k, n] of Object.entries(ROUTES.needs)) console.log(`  ${k.padEnd(10)} ${n.about}`);
  process.exit(0);
}
for (const a of argv) if (a.startsWith('--') && !['--scope', '--mode', '--needs', '--json'].includes(a)) die(`unknown option ${a}. See --help.`);
const scopeRaw = opt('scope');
const scope = scopeRaw && (scopeRaw.toLowerCase() === 'review' ? 'review' : scopeRaw.toUpperCase());
if (!SCOPES.includes(scope)) die('--scope takes S, M, L, XL or review (SKILL.md §1)');
const mode = ROUTES.modes.find((m) => m.id === opt('mode'));
if (!mode) die(`--mode takes one of: ${ROUTES.modes.map((m) => m.id).join(', ')} (route.mjs modes)`);
const needs = (opt('needs') || '').split(',').map((s) => s.trim()).filter(Boolean);
const unknown = needs.filter((n) => !ROUTES.needs[n]);
if (unknown.length) die(`unknown need(s) ${unknown.join(', ')}: use ${Object.keys(ROUTES.needs).join(', ')}`);
const r = route(scope, mode, needs);
if (argv.includes('--json')) console.log(JSON.stringify(r, null, 2));
else {
  console.log(`Route: ${scope} · ${r.modeName} (project-modes §${mode.section})${needs.length ? ` · needs ${needs.join(', ')}` : ''}`);
  console.log('Read each one before the stage it governs, and list what you read in the report.\n');
  for (const s of r.stages) {
    console.log(`${s.skill}`);
    for (const x of s.read) console.log(`  ${x.ref}${x.sections ? ` ${x.sections}` : ''}\n      ${x.why}${x.how ? `\n      how: ${x.how}` : ''}`);
  }
  if (r.skipped.length) console.log(`\nLeave closed for this task: ${r.skipped.join(', ')}`);
}
