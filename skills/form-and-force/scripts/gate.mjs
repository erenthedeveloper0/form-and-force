#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The finish gate. A build that start.mjs began is not finished because the
// agent says so; it is finished when the evidence says so. The gate reads the
// plan, runs the static checks itself (direction_check, slop_scan) and reads
// .ff/evidence.json for the rendered ones (sketch board, kit check, audit,
// uniqueness, interactions, jury), each of which must have run after the last
// change to the page's source files, and .ff/force.json for a verdict on each
// reference F.O.R.C.E. handed the chosen frame. It prints what is missing, in
// the order to do it, with the command for each.
//
// As a Stop hook (hooks/hooks.json) it keeps the session working until the
// gate passes, and it never traps it:
//   - it acts only in a project whose .ff/gate.json is armed, and only in the
//     session that first stopped there;
//   - a stop that changes nothing (same failures, no file changed) is let
//     through, and so is every stop after 8 blocks; the user is told the gate
//     did not pass;
//   - a stop that ends on a question to the user is let through;
//   - `node gate.mjs --done "<the user's words>"` disarms it when the user
//     accepts the work as it is or asks to stop; FF_GATE=off disables it.
//
// Usage:
//   node gate.mjs [--json]                 run the gate now (exit 0 PASS, 1 not yet, 2 no build started)
//   node gate.mjs --done "<what the user said>"   disarm, with the reason, recorded
//   node gate.mjs arm [--scope M|L|XL] | disarm | status
//   node gate.mjs --hook                   Stop-hook mode: reads the hook's JSON on stdin
// Zero dependencies; Node 18+.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEvidence, record } from './evidence.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MAX_BLOCKS = 8;
const STALE_HOURS = 36;
const argv = process.argv.slice(2);
const flag = (n) => argv.includes('--' + n);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };

const SKIP_DIRS = new Set(['node_modules', '.git', '.ff', 'dist', 'build', 'out', '.next', '.nuxt', '.svelte-kit', '.astro', '.vercel', '.turbo', 'coverage', '.cache', 'ff-kit', 'vendor', '.taste-skill']);
const SOURCE = /\.(?:html?|css|scss|sass|less|js|mjs|jsx|ts|tsx|vue|svelte|astro|njk|liquid|hbs|ejs|twig|php|erb)$/i;
// The newest change to anything the page is made of. Evidence older than this is about another page.
export function newestSource(dir, depth = 0) {
  let t = 0, file = null;
  let list = [];
  try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch { return { t, file }; }
  for (const e of list) {
    if (e.name.startsWith('.') && e.name !== '.') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name) && depth < 6) { const r = newestSource(p, depth + 1); if (r.t > t) ({ t, file } = r); } }
    else if (SOURCE.test(e.name) && !/\.min\.js$/.test(e.name)) { try { const m = fs.statSync(p).mtimeMs; if (m > t) { t = m; file = p; } } catch { /* gone */ } }
  }
  return { t, file };
}

const node = (script, args, cwd) => spawnSync(process.execPath, [path.join(HERE, script), ...args], { cwd, encoding: 'utf8', env: { ...process.env, FF_EVIDENCE: path.join(cwd, '.ff', 'evidence.json') }, timeout: 60000 });

export function evaluate(cwd = process.cwd()) {
  const ff = path.join(cwd, '.ff');
  const gate = readJson(path.join(ff, 'gate.json'));
  const plan = readJson(path.join(ff, 'plan.json'));
  const scope = (gate && gate.scope) || (plan && plan.scope) || 'L';
  const big = scope === 'L' || scope === 'XL';
  const checks = [];
  const add = (id, ok, text, fix = null) => checks.push({ id, ok, text, fix });
  const ev = loadEvidence(cwd);
  const src = newestSource(cwd);
  const fresh = (r) => r && Date.parse(r.at) >= src.t - 2000;
  const last = (tool, pred = () => true) => [...ev.runs].reverse().find((r) => r.tool === tool && pred(r)) || null;
  const since = plan ? Date.parse(plan.created) : 0;
  const age = (r) => (r ? (fresh(r) ? '' : ` (it ran before the last change, to ${path.relative(cwd, src.file || '')})`) : '');

  // 1. A plan, and a frame chosen from it.
  if (!plan) add('plan', false, 'no plan: the build was not started with start.mjs', 'node start.mjs "<the brief>"');
  else if (!plan.chosen) add('plan', false, `no frame chosen from ${plan.frames.length} dealt`, `node start.mjs choose <${plan.frames.map((f) => f.label).join('|')}> --css <styles>/ff-tokens.css`);
  else add('plan', true, `frame ${plan.chosen.label} chosen (${plan.chosen.type?.display || '?'} · ${plan.frames.find((f) => f.label === plan.chosen.label)?.palette?.strategy || '?'})`);

  // 2. The direction, checked (M and up).
  if (scope !== 'S') {
    const dirFile = path.join(ff, 'direction.json');
    if (!fs.existsSync(dirFile)) add('direction', false, 'no .ff/direction.json', 'node start.mjs "<brief>" writes one; fill in the subject and each frame\'s device');
    else {
      const r = node('direction_check.mjs', [dirFile, '--scope', scope, '--json'], cwd);
      let out = null; try { out = JSON.parse(r.stdout); } catch { /* reported below */ }
      if (out && out.status === 'PASS') add('direction', true, 'direction_check PASS');
      else add('direction', false, out ? `direction_check FAIL: ${out.issues.filter((i) => i.level === 'fail').slice(0, 3).map((i) => `${i.where}: ${i.text}`).join(' | ')}` : `direction_check could not run: ${(r.stderr || '').trim().split('\n')[0]}`, `fix .ff/direction.json, then node direction_check.mjs .ff/direction.json --scope ${scope}`);
    }
  }

  // 3. Sketches compared by looking (L, XL).
  if (big) {
    const b = last('sketch board', (r) => Date.parse(r.at) >= since);
    add('board', !!(b && b.frames >= 2), b ? `${b.frames} sketches boarded${b.sameStructure?.length ? `; same structure: ${b.sameStructure.join(', ')}` : ''}` : 'no sketch board since the plan was dealt', 'compose .ff/sketches/frame-*.html, then node sketch_board.mjs .ff/sketches/frame-*.html, and look at the board');
  }

  // 4. Static floor: no C findings.
  const s = node('slop_scan.mjs', [cwd, '--strict', '--json'], cwd);
  let scan = null; try { scan = JSON.parse(s.stdout); } catch { /* reported below */ }
  const C = scan ? (scan.summary ? scan.summary.C : (scan.findings || []).filter((f) => f.cat === 'C').length) : null;
  if (C === null) add('slop', false, `slop_scan could not run: ${(s.stderr || '').trim().split('\n')[0]}`, 'node slop_scan.mjs . --strict');
  else add('slop', C === 0, C === 0 ? `slop_scan: no C findings${scan.summary ? `, ${scan.summary.A} A trigger(s) to justify or fix` : ''}` : `slop_scan: ${C} C finding(s) (defects)`, 'node slop_scan.mjs . --strict, fix every C finding');

  // 5. The kit parts the plan committed to are on the page and work.
  const want = plan && plan.chosen ? plan.chosen.kit || [] : [];
  if (want.length) {
    const k = last('kit check');
    const ok = k && fresh(k) && k.pass && k.plan;
    add('kit', !!ok, k ? (k.pass ? (k.plan ? `kit check PASS with the plan${age(k)}` : 'kit check ran without the plan') : `kit check FAIL (${k.failures} failure(s)${k.missing?.length ? `; missing: ${k.missing.join(', ')}` : ''})${age(k)}`) : `no kit check (the plan commits to ${want.join(', ')})`, 'node kit.mjs check <page or URL>   (from the project folder: it reads .ff/plan.json)');
  }

  // 6. The rendered floor at every width, with reduced motion.
  const a = last('audit page');
  const unseen = a ? missingWidths(a.widths, big) : [];
  const gaps = a && a.pass ? [...(unseen.length ? [`not audited at ${unseen.join(', ')}`] : []), ...(a.reduced ? [] : ['not audited with reduced motion']), ...(a.reducedHidden ? [`${a.reducedHidden} element(s) stay hidden under reduced motion`] : [])] : [];
  add('audit', !!(a && fresh(a) && a.pass && !gaps.length), a ? (!a.pass ? `audit_page blockers: ${a.blockers.slice(0, 4).join('; ')}${age(a)}` : gaps.length ? `audit_page: ${gaps.join('; ')}${age(a)}` : `audit_page: no hard blockers at ${a.widths.join(', ')}, reduced motion included${age(a)}`) : 'the page was never rendered and audited', `node audit_page.mjs <page or URL>${big ? ' --viewports jury' : ''}   (then look at first.jpg, flatplan.jpg and sheet.jpg)`);

  // 7. The pictures the chosen frame owes: a page of type was the measured failure of 0.4.0.
  const owed = plan && plan.chosen && plan.chosen.pictures;
  if (owed && owed.pictures) {
    const p = a && a.pictures, n = p ? p.raster + p.video + Math.min(1, p.canvas) : 0;   // one coded surface counts as a picture, not four
    const led = !owed.lead || (p && (p.firstScreenShare >= 0.25 || p.pageShare >= 0.3));
    add('imagery', !!(p && fresh(a) && n >= owed.pictures && led), !p ? `no picture facts (the frame owes ${owed.pictures})` : n < owed.pictures ? `${n} picture(s) on the page; the frame owes ${owed.pictures}${age(a)}` : !led ? `the frame is led by a picture, and none leads: ${Math.round((p.firstScreenShare || 0) * 100)}% of the first screen, ${Math.round((p.pageShare || 0) * 100)}% of the page` : `${n} picture(s), ${owed.pictures} owed${age(a)}`, 'node assets.mjs search "<what is in the picture>", then get <ids> --to <image folder>; or assets.mjs art for labelled samples. Then audit again');
  }

  // 8-10. L and XL: uniqueness, interactions, and a jury that ships it.
  if (big) {
    const u = last('uniqueness');
    add('uniqueness', !!(u && fresh(u) && u.status !== 'FAIL' && u.status !== 'BLOCKED'), u ? `uniqueness ${u.status}${age(u)}` : 'uniqueness not run on the build', 'node uniqueness.mjs <the audit report.json> --direction .ff/direction.json');
    const i = last('interaction check');
    add('interactions', !!(i && fresh(i) && i.pass), i ? `interaction check ${i.pass ? 'PASS' : 'FAIL'}${age(i)}` : 'interaction check not run', 'node interaction_check.mjs <page or URL>');
    // The references F.O.R.C.E. handed the chosen frame: each gets a verdict once the build is made, so the
    // next retrieval learns what was used, adapted or ignored (force.mjs review reads them; weights never move).
    const refs = plan && plan.chosen ? plan.chosen.refs || [] : [];
    if (refs.length) {
      const log = readJson(path.join(ff, 'force.json')) || { verdicts: [] };
      const after = Date.parse(plan.chosen.at || 0) || 0;
      const judged = new Set((log.verdicts || []).filter((v) => Date.parse(v.at) >= after).map((v) => v.id));
      const open = refs.filter((id) => !judged.has(id));
      add('refs', open.length === 0, open.length ? `no verdict on ${open.length} of ${refs.length} reference(s): ${open.join(', ')}` : `a verdict on each of the ${refs.length} reference(s)`, `node force.mjs feedback ${open.join(' ') || '<id>'} --verdict used|adapted|unused|redundant|failed|generic [--note "why"]`);
    }
    const j = last('jury score');
    const shipped = j && fresh(j) && j.verdict === 'SHIP';
    const spent = j && fresh(j) && j.verdict === 'REFINE' && j.round >= j.limit;
    add('jury', !!(shipped || spent), j ? (shipped ? `jury: SHIP (${j.total}/100)` : spent ? `jury: REFINE at the last round (${j.round}/${j.limit}); report what is still open` : `jury: ${j.verdict || 'invalid record'}${j.total != null ? ` (${j.total}/100)` : ''}, round ${j.round}/${j.limit}${age(j)}`) : 'no jury on the build', 'a separate juror fills .ff/jury.json from the rendered evidence (references/jury.md), then node jury_score.mjs .ff/jury.json');
  }
  const failing = checks.filter((c) => !c.ok);
  return { status: failing.length ? 'OPEN' : 'PASS', scope, checks, failing: failing.map((c) => c.id), newest: src.file ? path.relative(cwd, src.file) : null };
}

// The widths an audit must have covered: at L and XL the five the jury reads (audit_page.mjs --viewports jury),
// below that a phone and a desktop. A nearby width counts: 375 is a phone, 1512 is a desktop.
const JURY_WIDTHS = [390, 768, 1024, 1280, 1440];
export function missingWidths(widths, big) {
  const have = (widths || []).map((w) => parseInt(w, 10));
  return (big ? JURY_WIDTHS : [390, 1440]).filter((w) => !have.some((h) => Math.abs(h - w) <= w * 0.08));
}

function readJson(f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } }
function writeJson(f, d) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(d, null, 2) + '\n'); }

function report(r) {
  const L = [`GATE: ${r.status === 'PASS' ? 'PASS' : `not yet (${r.failing.length} open)`} · scope ${r.scope}`];
  for (const c of r.checks) L.push(`  ${c.ok ? 'ok  ' : 'OPEN'} ${c.id.padEnd(12)} ${c.text}${!c.ok && c.fix ? `\n       → ${c.fix}` : ''}`);
  return L.join('\n');
}

function hookReason(r) {
  const open = r.checks.filter((c) => !c.ok);
  return [
    `Form & Force finish gate: the build is not finished. ${open.length} check(s) are open, in this order:`,
    ...open.map((c, i) => `${i + 1}. ${c.id}: ${c.text}${c.fix ? `\n   → ${c.fix}` : ''}`),
    `Run them from the project folder; the scripts are in ${HERE}. Look at every image they produce before you judge it.`,
    'If the user asked you to stop, or accepted the page as it is, run: node gate.mjs --done "<their words>" and say in your report which checks were not passed.',
  ].join('\n');
}

async function hook() {
  const raw = await new Promise((res) => { let d = ''; const t = setTimeout(() => res(d), 2000); process.stdin.on('data', (c) => (d += c)).on('end', () => { clearTimeout(t); res(d); }); });
  let input = {};
  try { input = JSON.parse(raw || '{}'); } catch { return 0; }
  if (process.env.FF_GATE === 'off') return 0;
  const cwd = input.cwd || process.cwd();
  const gFile = path.join(cwd, '.ff', 'gate.json');
  const g = readJson(gFile);
  if (!g || !g.armed) return 0;
  // One session owns the gate: the first one that stops here.
  if (!g.session) g.session = input.session_id || null;
  else if (input.session_id && g.session !== input.session_id) return 0;
  const idleHours = (Date.now() - Date.parse(g.lastBlock || g.since)) / 3.6e6;
  if (idleHours > STALE_HOURS) { g.armed = false; g.disarmed = { at: new Date().toISOString(), why: `idle for ${Math.round(idleHours)} h` }; writeJson(gFile, g); return 0; }
  // A question to the user is a legitimate pause.
  const lastMsg = String(input.last_assistant_message || '').trim();
  if (/\?\s*$/.test(lastMsg.split('\n').filter(Boolean).slice(-1)[0] || '')) { writeJson(gFile, g); return 0; }
  const r = evaluate(cwd);
  if (r.status === 'PASS') {
    g.armed = false; g.passed = new Date().toISOString(); writeJson(gFile, g);
    record('gate', { pass: true }, cwd);
    process.stdout.write(JSON.stringify({ systemMessage: 'Form & Force: finish gate passed.' }));
    return 0;
  }
  const key = r.failing.join(',');
  const unchanged = g.lastFailing === key && g.lastNewest === r.newest && input.stop_hook_active;
  if (unchanged || (g.blocks || 0) >= MAX_BLOCKS) {
    g.lastFailing = key; g.lastNewest = r.newest; writeJson(gFile, g);
    record('gate', { pass: false, released: unchanged ? 'no progress' : 'block limit', open: r.failing }, cwd);
    process.stdout.write(JSON.stringify({ systemMessage: `Form & Force: the finish gate did not pass (${r.failing.join(', ')}); the session was let stop ${unchanged ? 'because nothing changed since the last block' : `after ${MAX_BLOCKS} blocks`}. Run node gate.mjs in the project to see what is open.` }));
    return 0;
  }
  g.blocks = (g.blocks || 0) + 1; g.lastFailing = key; g.lastNewest = r.newest; g.lastBlock = new Date().toISOString();
  writeJson(gFile, g);
  record('gate', { pass: false, blocked: g.blocks, open: r.failing }, cwd);
  process.stdout.write(JSON.stringify({ decision: 'block', reason: hookReason(r) }));
  return 0;
}

async function main() {
  if (flag('hook')) return hook();
  const gFile = path.resolve('.ff', 'gate.json');
  const done = opt('done');
  if (flag('done')) {
    if (!done || done.trim().length < 3) { console.error('gate: --done needs the user\'s words, in quotes'); return 2; }
    const g = readJson(gFile) || {};
    g.armed = false; g.disarmed = { at: new Date().toISOString(), why: done.trim().slice(0, 300) };
    writeJson(gFile, g);
    const r = fs.existsSync(path.resolve('.ff')) ? evaluate() : null;
    record('gate', { pass: false, done: done.trim().slice(0, 300), open: r ? r.failing : [] });
    console.log(`Gate disarmed: "${done.trim()}".${r && r.failing.length ? ` Still open, say so in the report: ${r.failing.join(', ')}.` : ''}`);
    return 0;
  }
  const cmd = argv[0];
  if (cmd === 'arm') { const g = readJson(gFile) || {}; writeJson(gFile, { ...g, armed: true, since: new Date().toISOString(), scope: opt('scope', g.scope || 'L'), blocks: 0, session: null }); console.log(`Gate armed (${opt('scope', g.scope || 'L')}).`); return 0; }
  if (cmd === 'disarm') { const g = readJson(gFile) || {}; writeJson(gFile, { ...g, armed: false }); console.log('Gate disarmed.'); return 0; }
  if (cmd === 'status') { const g = readJson(gFile); console.log(g ? JSON.stringify(g, null, 2) : 'no gate here'); return 0; }
  if (cmd === '-h' || cmd === '--help') {
    const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
    console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    return 0;
  }
  if (!fs.existsSync(path.resolve('.ff'))) { console.error('gate: no build started here (.ff/ is missing): node start.mjs "<the brief>"'); return 2; }
  const r = evaluate();
  record('gate', { pass: r.status === 'PASS', open: r.failing, manual: true });
  if (flag('json')) console.log(JSON.stringify(r, null, 2)); else console.log(report(r));
  return r.status === 'PASS' ? 0 : 1;
}

if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) process.exit(await main());
