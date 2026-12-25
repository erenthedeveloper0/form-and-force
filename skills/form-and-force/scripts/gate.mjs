#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The finish gate. A build that start.mjs began is not finished because the
// agent says so; it is finished when the evidence says so. The gate reads the
// plan, runs the static checks itself (concept_check, direction_check, the taste
// brief, the words, the score, slop_scan, the anti-clone check, what the brief ruled out) and
// reads .ff/evidence.json for the judged and rendered ones (sketch board, score
// choice, signature, spike, storyboard, kit check, audit, what it measured of taste,
// uniqueness, interactions, seams, one hand, taste review, jury), each of which
// must have looked at the source as it is now, with its report still there as it
// was written, and .ff/force.json for a verdict on each reference F.O.R.C.E. handed
// a dealt frame. It prints what is missing, in the order to do it, with the command
// for each.
//
// Without a browser (browser.mjs setup was tried and failed) the rendered checks
// are "not run": they do not hold the build, and the report has to say that
// nobody has seen the page. The static checks still hold it.
//
// As a Stop hook (hooks/hooks.json) it keeps the session working until the
// gate passes, and it never traps it:
//   - it acts only where a build is open (here, in a folder above, or a level or
//     two below), and only in the session that first stopped there;
//   - a turn that changed nothing of the site or its build is let through: a
//     question answered or a test fixed is not an unfinished page;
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
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkBenchmark } from './benchmark.mjs';
import { briefSha } from './brief.mjs';
import { findPlaywright, systemBrowsers } from './browser.mjs';
import { shapeDigest, signatureDigest } from './score.mjs';
import { checkKit, runLedger, wantedParts } from './foundation.mjs';
import { fileDigest, findBuild, loadEvidence, record, sourceFiles, sourceState } from './evidence.mjs';
import { SHAPES, optionError, shapeError } from './input.mjs';
import { staticClone } from './layout_signature.mjs';
import { limitsFor, sayLimits } from './limits.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MAX_BLOCKS = 8;
const STALE_HOURS = 96;   // a build left over a long weekend is still held; a turn that does not touch the site is let through anyway
const argv = process.argv.slice(2);
const flag = (n) => argv.includes('--' + n);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };

const shaOf = (f) => { try { return createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 12); } catch { return null; } };
const short = (t, n) => { const s = String(t || '').trim(); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };
const node = (script, args, cwd) => spawnSync(process.execPath, [path.join(HERE, script), ...args], { cwd, encoding: 'utf8', env: { ...process.env, FF_EVIDENCE: path.join(cwd, '.ff', 'evidence.json') }, timeout: 60000 });

// What the brief ruled out, looked for in the page's own source. Each pattern is the thing itself, not its name in a sentence.
const GSAP = String.raw`from\s+['"]gsap|src=["'][^"']*gsap|\bgsap\.(?:to|from|fromTo|timeline|registerPlugin|set|context|matchMedia)\(`;
const THREE = String.raw`from\s+['"](?:three|@react-three)|src=["'][^"']*three(?:\.module)?(?:\.min)?\.js|new\s+THREE\.`;
const RULED_OUT = {
  'no-webgl': new RegExp(String.raw`getContext\(\s*['"\x60](?:webgl2?|webgpu)|${THREE}`, 'i'),
  'no-canvas': /getContext\(|<canvas\b/i,
  'no-gsap': new RegExp(GSAP, 'i'),
  'no-libraries': new RegExp(`${GSAP}|${THREE}|from\\s+['"]lenis|src=["'][^"']*lenis`, 'i'),
  'no-js': /<script\b(?![^>]*type=["'](?:application\/(?:ld\+)?json|speculationrules))/i,
  'no-motion': new RegExp(String.raw`@keyframes\b|\sdata-ff=["']|${GSAP}`, 'i'),
  'no-images': /<(?:img|picture|video)\b|background(?:-image)?\s*:[^;]*url\([^)]*\.(?:jpe?g|png|webp|avif)/i,
};
export function briefBroken(cwd, plan) {
  const out = [], rules = (plan.constraints || []).filter((c) => RULED_OUT[c]), banned = new Map((plan.excluded || []).map((x) => [x.id, x.why]));
  const ownPictures = /(?:^|[/"'(])(?:kit|assets\/kit)\/(?:photos|placeholders)\/|data-ff-placeholder/i;
  for (const f of sourceFiles(cwd)) {
    let text = ''; try { text = fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, ' '); } catch { continue; }
    const name = path.relative(cwd, f);
    for (const c of rules) if (RULED_OUT[c].test(text)) out.push(`${name} breaks "${c}"`);
    for (const m of text.matchAll(/data-ff=["']([\w-]+)/g)) if (banned.has(m[1])) out.push(`${name} mounts ${m[1]} (${banned.get(m[1])})`);
    if (ownPictures.test(text)) out.push(`${name} shows a placeholder picture from the kit's own pages`);
  }
  return [...new Set(out)];
}

// Is there a browser to look with? Only a setup that was tried and failed counts as "no".
export function canRender(ev) {
  const found = findPlaywright();
  if (found) {
    let bundled = null; try { bundled = found.pw.chromium.executablePath(); } catch { /* none downloaded */ }
    if (process.env.FF_CHROMIUM_PATH || (bundled && fs.existsSync(bundled)) || systemBrowsers().length) return true;
  }
  const tried = [...ev.runs].reverse().find((r) => r.tool === 'browser setup');
  return tried && tried.pass === false ? false : null;   // null: nothing is set up, and nobody has tried
}

export function evaluate(cwd = process.cwd()) {
  const ff = path.join(cwd, '.ff');
  const gate = readJson(path.join(ff, 'gate.json')), plan = readJson(path.join(ff, 'plan.json')), request = readJson(path.join(ff, 'request.json'));
  const scope = (gate && gate.scope) || (plan && plan.scope) || 'L';
  const big = scope === 'L' || scope === 'XL';
  const checks = [];
  const add = (id, ok, text, fix = null) => checks.push({ id, ok: !!ok, text, fix });
  const ev = loadEvidence(cwd), src = sourceState(cwd);
  // Current when it looked at this source. Runs recorded before digests existed are judged by their time.
  const fresh = (r) => r && (r.source ? r.source === src.digest : Date.parse(r.at) >= src.t - 2000);
  const last = (tool, pred = () => true) => [...ev.runs].reverse().find((r) => r.tool === tool && pred(r)) || null;
  const since = plan ? Date.parse(plan.created) : 0;
  // The report a run points at has to be there, as it was written.
  const proof = (r) => { const f = r && (r.report || r.file); if (!f || !r.sha) return null; const now = fileDigest(path.resolve(cwd, f)); return now === r.sha ? null : now ? `its report (${path.relative(cwd, path.resolve(cwd, f))}) was changed after it was written` : `its report (${path.relative(cwd, path.resolve(cwd, f))}) is gone`; };
  const age = (r) => (!r ? '' : proof(r) ? `; ${proof(r)}: run it again` : fresh(r) ? '' : ` (it ran on an earlier version; last change: ${src.file || 'a source file'})`);
  const good = (r) => r && fresh(r) && !proof(r);
  const see = canRender(ev), blind = see === false;
  const rendered = (id, ok, text, fix) => (blind && !ok ? checks.push({ id, ok: true, notRun: true, text: 'not run: no browser could be set up, so nobody has seen this', fix: null }) : add(id, ok, text, fix));
  if (see === null && big) add('browser', false, 'no browser is set up: the page can be neither seen nor measured', 'node browser.mjs setup   (once; if it cannot be installed here, the rendered checks are marked "not run")');

  // 1. A plan, and a frame chosen from it.
  const chosen = plan && plan.chosen, frame = chosen ? plan.frames.find((f) => f.label === chosen.label) || {} : {}, idea = frame.treatment || null;
  const kitFirst = !!(plan ? plan.kitFirst : request && request.kitFirst);
  if (!plan && request && kitFirst) add('plan', false, 'the creative brief is not answered, or not checked', 'fill in "subject" in .ff/direction.json and .ff/brief.json (references/brief.md), then node start.mjs brief --css <styles>/ff-tokens.css');
  else if (!plan && request) add('plan', false, 'the proposal is not answered, or not checked', 'fill in .ff/concepts.json and .ff/proposal.json (references/concept.md), then node start.mjs check-proposal');
  else if (!plan) add('plan', false, 'no plan: the build was not started with start.mjs', 'node start.mjs "<the brief>"');
  else if (!chosen && kitFirst) add('plan', false, 'the brief holds and was never written into a plan', 'node start.mjs brief --css <styles>/ff-tokens.css');
  else if (!chosen) add('plan', false, `no frame chosen from ${plan.frames.length}`, `node start.mjs choose <${plan.frames.map((f) => f.label).join('|')}> --css <styles>/ff-tokens.css`);
  else if (kitFirst) { const doc = readJson(path.join(ff, 'brief.json')), now = doc && briefSha(doc); add('plan', !plan.briefSha || now === plan.briefSha, !plan.briefSha || now === plan.briefSha ? `the brief holds: ${short(plan.frames[0].idea, 90)} (${chosen.type?.display || '?'} · ${frame.palette?.strategy || '?'})${(plan.fallbacks || []).length ? `; dealt after failed tries: ${plan.fallbacks.map((f) => f.step).join(', ')}` : ''}` : now ? 'the creative brief was changed after it was checked' : '.ff/brief.json is gone', 'node start.mjs brief   (what is assembled stays, and so does a tokens file you changed yourself)'); }
  else add('plan', true, `frame ${chosen.label} chosen (${idea ? `${idea.title || idea.id} · ` : ''}${chosen.type?.display || '?'} · ${frame.palette?.strategy || '?'})${(plan.fallbacks || []).length ? `; dealt after failed tries: ${plan.fallbacks.map((f) => f.step).join(', ')}` : ''}`);

  // 2. The idea and the direction, checked (M and up).
  if (plan && plan.source === 'proposed') {
    const c = node('concept_check.mjs', [path.join(ff, 'concepts.json'), '--json'], cwd);
    let out = null; try { out = JSON.parse(c.stdout); } catch { /* reported below */ }
    add('concept', out && out.status === 'PASS', out ? (out.status === 'PASS' ? 'concept_check PASS' : `concept_check FAIL: ${out.issues.filter((i) => i.level === 'fail').slice(0, 3).map((i) => `${i.where}: ${i.text}`).join(' | ')}`) : `concept_check could not run: ${(c.stderr || '').trim().split('\n')[0]}`, 'fix .ff/concepts.json, then node concept_check.mjs');
  }
  if (scope !== 'S' && !kitFirst) {
    const dirFile = path.join(ff, 'direction.json');
    if (!fs.existsSync(dirFile)) add('direction', false, 'no .ff/direction.json', 'node start.mjs "<brief>" writes one; fill in the subject and each frame\'s device');
    else {
      const d = node('direction_check.mjs', [dirFile, '--scope', scope, '--json'], cwd);
      let out = null; try { out = JSON.parse(d.stdout); } catch { /* reported below */ }
      if (out && out.status === 'PASS') add('direction', true, 'direction_check PASS');
      else add('direction', false, out ? `direction_check FAIL: ${out.issues.filter((i) => i.level === 'fail').slice(0, 3).map((i) => `${i.where}: ${i.text}`).join(' | ')}` : `direction_check could not run: ${(d.stderr || '').trim().split('\n')[0]}`, `fix .ff/direction.json, then node direction_check.mjs .ff/direction.json --scope ${scope}`);
    }
  }

  // A plan made before 0.5.1, or one that was dealt, has no taste brief and no score, and is not held to them. That is said, never passed over.
  if (big && plan && plan.chosen && !kitFirst && !(plan.taste && plan.flow)) checks.push({ id: 'taste, flow', ok: true, skipped: true, fix: null, text: `not asked for: ${plan.source === 'dealt' ? 'the frames were dealt (--deal)' : 'the plan was made before 0.5.1'}, so there is no taste brief, no score, no storyboard and no review by jurors. Say so in the report` });
  // The taste brief, for the frame that was chosen.
  if (plan && plan.taste) {
    const c = node('taste.mjs', ['check', '--json', '--no-history'], cwd);
    let out = null; try { out = JSON.parse(c.stdout); } catch { /* reported below */ }
    add('taste', out && out.status === 'PASS', out ? (out.status === 'PASS' ? `the taste brief holds (${out.treatment})` : `taste brief: ${out.issues.filter((i) => i.level === 'fail').slice(0, 3).map((i) => `${i.where}: ${i.text}`).join(' | ')}`) : `no taste brief to hold the page to (${(c.stderr || '').trim().split('\n')[0]})`, 'answer again in .ff/taste.json (references/taste.md §1), then node taste.mjs check');
  }

  // A build that starts from the kit: the bar it is held to, the pieces it begins with, and what became of them.
  if (kitFirst && plan) {
    const wrong = (o) => o.filter((i) => i.level === 'fail'), few = (o) => `${wrong(o).slice(0, 3).map((i) => `${i.where}: ${i.text}`).join(' | ')}${wrong(o).length > 3 ? ` (+${wrong(o).length - 3})` : ''}`, copy = readJson(path.join(ff, 'copy.json')), kit = readJson(path.join(ff, 'kit.json'));
    if (big) { const b = readJson(path.join(ff, 'benchmark.json')), facts = (((readJson(path.join(ff, 'direction.json')) || {}).subject || {}).facts || []).map((f) => f && f.text).filter(Boolean), o = checkBenchmark(b, { sections: kit && copy ? copy.sections.map((s) => s.id) : null, facts });
      add('benchmark', !wrong(o).length, wrong(o).length ? `the benchmark: ${few(o)}` : b.source === 'none' ? 'no benchmark, as the user asked' : `${b.card.name}${b.card.award ? ` (${b.card.award})` : ', the user\'s reference'}: ${b.map.filter((m) => m.here && !/^</.test(m.here)).length} principles made this client's own${b.card.lookedAt ? '' : '; NOBODY LOOKED at the site itself: say so in the report'}`, 'node benchmark.mjs show, look; then "here", "where" and "refine" in .ff/benchmark.json (references/benchmark.md), then node benchmark.mjs check'); }
    if (!kit) add('foundation', false, 'the kit has not been asked: no section has its candidates', 'node foundation.mjs plan   (needs the rows of .ff/copy.json)');
    else {
      const o = checkKit(kit, { plan, copy }); add('foundation', !wrong(o).length, wrong(o).length ? `the foundation: ${few(o)}` : `${kit.sections.filter((r) => r.take && !/^(?:bespoke|project|in:)/.test(r.take)).length} of ${kit.sections.length} sections begin from the kit, each piece read and chosen for a reason`, 'node foundation.mjs look, open <ids>; "take", "because" and "change" in .ff/kit.json; then node foundation.mjs check');
      const use = src.files ? runLedger(cwd) : null, gone = use ? use.rows.filter((r) => r.level === 'missing') : [], open = use ? wrong(use.issues).filter((i) => !gone.some((g) => g.id === i.where)) : [];
      add('assembled', use && !gone.length, !use ? 'no page yet' : gone.length ? `${gone.length} of ${use.rows.length} sections are not on the page: ${gone.map((r) => r.id).join(', ')}` : `every section is on the page (${use.rows.length})`, 'node foundation.mjs assemble --out <page>   (in an app: --as fragments; each section keeps its data-act)');
      if (use && !gone.length) add('kit use', !open.length, open.length ? `the kit on the page: ${open.slice(0, 3).map((i) => `${i.where}: ${i.text}`).join(' | ')}${open.length > 3 ? ` (+${open.length - 3})` : ''}` : `${use.totals.integrated} sections built on the kit, ${use.totals.modified} of them changed, ${use.totals.bespoke} made here`, 'node foundation.mjs ledger names each section and how far it has come; then change what it names');
    }
  }

  // The words, written before the markup and held to on the page (a plan made before 0.5.2 has none, and is not asked).
  if (plan && plan.copy) {
    const ask = (args) => { const c = node('copy.mjs', [...args, '--json'], cwd); try { return JSON.parse(c.stdout); } catch { return { status: 'FAIL', issues: [{ level: 'fail', where: 'copy.json', text: (c.stderr || 'copy.mjs could not run').trim().split('\n')[0].replace(/^copy: /, '') }] }; } };
    const wrong = (o) => o.issues.filter((i) => i.level === 'fail'), few = (o) => `${wrong(o).slice(0, 3).map((i) => `${i.where}: ${i.text}`).join(' | ')}${wrong(o).length > 3 ? ` (+${wrong(o).length - 3})` : ''}`;
    const draft = ask(['check']);
    add('copy', draft.status === 'PASS', draft.status === 'PASS' ? 'the words were written first, and hold' : `the words: ${few(draft)}`, 'answer again in .ff/copy.json (references/writing.md), then node copy.mjs check');
    if (src.files && plan.chosen && draft.status === 'PASS') { const page = ask(['page']); add('copy page', page.status === 'PASS', page.status === 'PASS' ? 'the page says what was written, and nothing nobody could have known' : `the page and its words: ${few(page)}`, 'node copy.mjs page, then put the draft\'s words on the page, or take out what has no source'); }
  }

  // The sections of the built page, read in a browser as one sequence.
  const sectionsRead = (file) => { const r = last('compose'); rendered('sections', good(r) && r.pass, !r ? 'nobody read how the sections of the built page stand' : r.pass ? `${r.sections} sections read on the page: they hold as a sequence${age(r)}` : `the sections as built: ${r.fails} thing(s) to change${age(r)}`, `node compose.mjs read <page or URL>, then change what it names, or answer it under "justified" in .ff/${file}.json`); };
  // How each section stands, decided before the markup (an earlier plan has no such file, and is not asked).
  if (plan && plan.layout && plan.chosen) {
    const c = node('compose.mjs', ['check', '--json', '--no-history'], cwd); let out = null; try { out = JSON.parse(c.stdout); } catch { /* said below */ }
    const wrong = out ? out.issues.filter((i) => i.level === 'fail') : [];
    add('layout', out && out.status === 'PASS', !out ? `how the sections stand is not decided (${(c.stderr || '').trim().split('\n')[0].replace(/^compose: /, '')})` : wrong.length ? `the sections: ${wrong.slice(0, 3).map((i) => `${i.where.join(' + ')}: ${i.text}`).join(' | ')}${wrong.length > 3 ? ` (+${wrong.length - 3})` : ''}` : `every section stands as its content asks (${out.sections} drawn)`, 'node compose.mjs init, draw --offers, answer .ff/layout.json (references/composition.md §13), then node compose.mjs check');
    if (src.files && out && out.status === 'PASS') sectionsRead('layout');
  }

  // The flow of the page: a score chosen cold, a signature that works alone, a storyboard, and what was handed out.
  if (plan && plan.flow && plan.chosen) {
    let flow = null; try { flow = JSON.parse(fs.readFileSync(path.join(ff, 'flow.json'), 'utf8')); } catch { /* said below */ }
    if (!flow) add('score', false, 'no score for the page: the build began without a shape', 'node flow.mjs init, check, score-brief, one fresh critic, choose (references/flow.md)');
    else {
      const c = node('flow.mjs', ['check', path.join(ff, 'flow.json'), '--json', '--no-history'], cwd); let out = null; try { out = JSON.parse(c.stdout); } catch { /* said below */ }
      const pick = last('score choice'), wrong = out ? out.issues.filter((i) => i.level === 'fail') : [];
      add('score', out && out.status === 'PASS' && pick && pick.pass, !out ? `the score cannot be read (${(c.stderr || '').trim().split('\n')[0]})` : wrong.length ? `score: ${wrong.slice(0, 3).map((i) => `${i.where}: ${i.text}`).join(' | ')}` : !pick ? 'the score was never chosen from three by a fresh critic' : !pick.pass ? `no score was good enough (best ${pick.total} of 30)` : `the score holds: ${out.arc}, ${out.acts} acts, ${out.screens} screens (${pick.total} of 30${pick.cold ? ', chosen by the builder looking cold: say so' : ''})`, wrong.length ? 'node flow.mjs check, then the change, in the score or in the page' : 'node flow.mjs score-brief, one fresh critic, node flow.mjs choose');
      const seen = last('taste pick', (r) => r.name === 'signature'), took = last('signature'), sig = flow.signature || {}, same = took && (took.picked || null) === (sig.picked || null) && took.technique === sig.technique, sp = last('spike review'), sameSig = sp && sp.signature === signatureDigest(flow), sb = last('storyboard review'), sameShape = (r) => r && r.shape === shapeDigest(flow);
      rendered('signature', seen && same, !seen ? 'the signature was not chosen from films: the first idea was built' : !same ? `the signature in the score is not the one that was chosen (${took ? `${took.picked}, ${took.technique}` : seen.winner})` : `the signature was chosen blind from ${seen.of} films by ${took.cold ? 'the builder looking cold: say so' : `${seen.jurors} juror(s)`}`, 'node flow.mjs signature, and after the blind choice node flow.mjs signature --take');
      rendered('spike', sp && sameSig && (sp.pass || sp.accepted), !sp ? 'the signature was never proven alone' : !sameSig ? 'the signature changed after its spike was reviewed' : sp.pass ? `the signature passed alone, ${sp.total} of 25 in round ${sp.round}${sp.cold ? ' (the builder looked cold: say so)' : ''}` : sp.accepted ? `the signature DID NOT PASS (${sp.total} of 25); the user accepted it: say so` : `the signature did not pass alone: ${sp.total} of 25 in round ${sp.round}`, 'node flow.mjs spike-brief, one fresh juror, node flow.mjs spike');
      rendered('storyboard', sameShape(sb) && (sb.pass || sb.accepted), !sb ? 'no storyboard was reviewed before the build' : !sameShape(sb) ? 'the acts or seams changed after the storyboard was reviewed' : sb.accepted ? `the storyboard DID NOT PASS (${sb.total} of 25); the user accepted it: say so` : sb.pass ? `the storyboard passed, ${sb.total} of 25` : `the storyboard did not pass: ${sb.total} of 25`, 'node storyboard.mjs render, brief, one fresh juror, check');
    }
  }

  // 3. Sketches compared by looking (L, XL), none of them a layout of the kit's.
  if (big && !kitFirst) {
    const b = last('sketch board', (r) => Date.parse(r.at) >= since);
    const clones = (b && b.clones) || [], open = (b && b.open) || [];
    const ok = b && b.frames >= 2 && !clones.length && !open.length && !proof(b);
    rendered('board', ok, !b ? 'no sketch board since the plan was made' : clones.length ? `a sketch wears a layout it should only study: ${clones.join('; ')}` : open.length ? `sketch ${open.join(', ')} shows no signature moment` : `${b.frames} sketches boarded${b.sameStructure?.length ? `; same structure: ${b.sameStructure.join(', ')}` : ''}${proof(b) ? `; ${proof(b)}` : ''}`, 'draw .ff/sketches/frame-*.html from their ideas, then node sketch_board.mjs .ff/sketches/frame-*.html, and look at the board');
  }

  // 4. The build carries the idea that was chosen: its beats are on the page, and the line it needs is said.
  if (idea && chosen) {
    const text = sourceFiles(cwd).map((f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } }).join('\n');
    const marked = new Set([...text.matchAll(/data-beat\s*=\s*\{?["'`]([^"'`]+)/g)].flatMap((m) => m[1].split(/[\s,]+/)));
    const need = ['SIG', ...(idea.journey || []).map((j, i) => [j, `J${i + 1}`]).filter(([j]) => j.strength !== 'quiet').map(([, id]) => id)];
    const missing = need.filter((id) => !marked.has(id));
    const plain = (t) => String(t).toLowerCase().replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const page = plain(text), lines = (idea.copy || []).filter((c) => !c.sample).map((c) => c.line);
    const unsaid = lines.length && !lines.some((l) => page.includes(plain(l)));
    add('idea', !missing.length && !unsaid, !missing.length && !unsaid ? `the idea is built: ${need.join(', ')} are on the page` : [missing.length ? `no element carries ${missing.join(', ')} of the chosen treatment` : '', unsaid ? `the line it needs is not on the page ("${lines[0]}")` : ''].filter(Boolean).join('; '),
      `build the beat, then mark its element: data-beat="${missing[0] || 'SIG'}" (beats: .ff/plan.json, frame ${chosen.label})`);
  }

  // The same for a brief: its one moment is marked where it happens.
  if (kitFirst && chosen && src.files) {
    const there = sourceFiles(cwd).some((f) => { try { return /data-beat\s*=\s*\{?["'`][^"'`]*\bSIG\b/.test(fs.readFileSync(f, 'utf8')); } catch { return false; } }), sig = (plan.frames[0] || {}).signature || {};
    add('idea', there, there ? `the signature is on the page: ${short(sig.moment, 90)}` : `no element carries the signature ("${short(sig.moment, 90)}")`, 'build it, then mark its element: data-beat="SIG"');
  }

  if (kitFirst && big && chosen && src.files) sectionsRead('brief');

  // 5. What the brief ruled out, and the static floor.
  if (plan) { const broken = briefBroken(cwd, plan); add('brief', !broken.length, broken.length ? `${broken.slice(0, 4).join('; ')}${broken.length > 4 ? ` (+${broken.length - 4})` : ''}` : `nothing the brief ruled out is on the page${(plan.constraints || []).length ? ` (${plan.constraints.join(', ')})` : ''}`, 'take it out: the brief decides this, not the design'); }
  const s = node('slop_scan.mjs', [cwd, '--strict', '--json'], cwd);
  let scan = null; try { scan = JSON.parse(s.stdout); } catch { /* reported below */ }
  const C = scan ? (scan.summary ? scan.summary.C : (scan.findings || []).filter((f) => f.cat === 'C').length) : null;
  if (C === null) add('slop', false, `slop_scan could not run: ${(s.stderr || '').trim().split('\n')[0]}`, 'node slop_scan.mjs . --strict');
  else add('slop', C === 0, C === 0 ? `slop_scan: no C findings${scan.summary ? `, ${scan.summary.A} A trigger(s) to justify or fix` : ''}` : `slop_scan: ${C} C finding(s) (defects)`, 'node slop_scan.mjs . --strict, fix every C finding');

  // 6. Not a layout of the kit's: by where things stand when it was rendered, and by its source always. A page that begins from
  // the kit is asked how far it was taken instead (kit use, above).
  if (scope !== 'S' && !kitFirst) {
    const c = src.files ? staticClone(cwd) : { status: 'NOT RUN', text: 'no page yet' }, u = last('uniqueness');
    const worn = c.status === 'CLONE' ? c.text : u && u.clone ? u.clone : null;
    add('clone', !worn, worn || c.text || 'no page yet', 'draw this page\'s own structure from its idea; the kit\'s compositions are for study');
  }

  // 7. The kit parts the plan committed to are on the page and work.
  const kitDoc = kitFirst ? readJson(path.join(ff, 'kit.json')) : null, want = kitDoc && chosen ? wantedParts(kitDoc) : chosen ? chosen.kit || [] : [];
  if (want.length) {
    const k = last('kit check');
    rendered('kit', good(k) && k.pass && k.plan, k ? (k.pass ? (k.plan ? `kit check PASS with the plan${age(k)}` : 'kit check ran without the plan') : `kit check FAIL (${k.failures} failure(s)${k.missing?.length ? `; missing: ${k.missing.join(', ')}` : ''})${age(k)}`) : `no kit check (the plan commits to ${want.join(', ')})`, 'node kit.mjs check <page or URL>   (from the project folder: it reads .ff/plan.json)');
  }

  // 8. The rendered floor at every width, with reduced motion.
  const a = last('audit page');
  const unseen = a ? missingWidths(a.widths, big) : [];
  const gaps = a && a.pass ? [...(unseen.length ? [`not audited at ${unseen.join(', ')}`] : []), ...(a.reduced ? [] : ['not audited with reduced motion']), ...(a.reducedHidden ? [`${a.reducedHidden} element(s) stay hidden under reduced motion`] : [])] : [];
  rendered('audit', good(a) && a.pass && !gaps.length, a ? (!a.pass ? `audit_page blockers: ${a.blockers.slice(0, 4).join('; ')}${age(a)}` : gaps.length ? `audit_page: ${gaps.join('; ')}${age(a)}` : `audit_page: no hard blockers at ${a.widths.join(', ')}, reduced motion included${age(a)}`) : 'the page was never rendered and audited', `node audit_page.mjs <page or URL>${big ? ' --viewports jury' : ''}   (then look at first.jpg, flatplan.jpg and sheet.jpg)`);

  // What the audit measured of taste: each trigger is fixed, or answered with a fact.
  if (plan && (plan.taste || kitFirst) && a && a.report) {
    const m = node('taste.mjs', ['measure', path.resolve(cwd, a.report), '--json'], cwd);
    let out = null; try { out = JSON.parse(m.stdout); } catch { /* reported below */ }
    rendered('measures', good(a) && out && out.status === 'PASS', out ? (out.status === 'PASS' ? `taste, measured: nothing open${out.triggers.length ? ` (${out.triggers.length} answered with a reason)` : ''}${age(a)}` : `taste, measured: ${out.open.join(', ')}`) : `taste.mjs measure could not run: ${(m.stderr || '').trim().split('\n')[0]}`, `node taste.mjs measure, then fix each, or answer it in .ff/${kitFirst ? 'brief' : 'taste'}.json, "justified"`);
  }

  // 9. The pictures the chosen frame planned: a page of type where pictures were promised was the measured failure of 0.4.0.
  const owed = chosen && chosen.pictures;
  if (owed && owed.pictures) {
    const p = a && a.pictures, n = p ? p.raster + p.video + Math.min(1, p.canvas) : 0;   // one coded surface counts as a picture, not four
    const led = !owed.lead || (p && (p.firstScreenShare >= 0.25 || p.pageShare >= 0.3));
    rendered('imagery', p && good(a) && n >= owed.pictures && led, !p ? `no picture facts (the frame plans ${owed.pictures})` : n < owed.pictures ? `${n} picture(s) on the page; the frame plans ${owed.pictures}${age(a)}` : !led ? `the frame is led by a picture, and none leads: ${Math.round((p.firstScreenShare || 0) * 100)}% of the first screen, ${Math.round((p.pageShare || 0) * 100)}% of the page` : `${n} picture(s), ${owed.pictures} planned${age(a)}`, 'node assets.mjs search "<what is in the picture>", then get <ids> --to <image folder>; or assets.mjs art for labelled samples. Then audit again');
  }

  // 10-12. L and XL: uniqueness, interactions, and a jury that ships it.
  if (big) {
    const u = last('uniqueness');
    rendered('uniqueness', good(u) && u.status !== 'FAIL' && u.status !== 'BLOCKED', u ? `uniqueness ${u.status}${u.fails?.length ? ` (${u.fails.join(', ')})` : ''}${age(u)}` : 'uniqueness not run on the build', `node uniqueness.mjs <the audit report.json> --direction .ff/direction.json${kitFirst ? ' --remember' : ' --sketch <the board.json>'}`);
    const i = last('interaction check');
    rendered('interactions', good(i) && i.pass, i ? `interaction check ${i.pass ? 'PASS' : 'FAIL'}${age(i)}` : 'interaction check not run', 'node interaction_check.mjs <page or URL>');
    // The references F.O.R.C.E. handed a dealt frame: each gets a verdict once the build is made, so the
    // next retrieval learns what was used, adapted or ignored (force.mjs review reads them; weights never move).
    const refs = chosen ? chosen.refs || [] : [];
    if (refs.length) {
      const log = readJson(path.join(ff, 'force.json')) || { verdicts: [] };
      const after = Date.parse(chosen.at || 0) || 0;
      const judged = new Set((log.verdicts || []).filter((v) => Date.parse(v.at) >= after).map((v) => v.id));
      const open = refs.filter((id) => !judged.has(id));
      add('refs', open.length === 0, open.length ? `no verdict on ${open.length} of ${refs.length} reference(s): ${open.join(', ')}` : `a verdict on each of the ${refs.length} reference(s)`, `node force.mjs feedback ${open.join(' ') || '<id>'} --verdict used|adapted|unused|redundant|failed|generic [--note "why"]`);
    }
    // The built page against its score, and the one hand that finished it.
    if (plan && plan.flow && plan.chosen) {
      const s = last('seams'), i = last('integration');
      rendered('seams', good(s) && s.pass, !s ? 'nobody looked at the seams of the built page' : s.pass ? `every act keeps its length, and every seam was laid out${age(s)}` : `seams: ${s.faults.slice(0, 3).join('; ')}${age(s)}`, 'node seams.mjs <url>, then put right what it names');
      rendered('integration', good(i) && i.pass, !i ? 'no record of one hand finishing the page' : i.pass ? `one finish, one motion, one type; ${i.removed} thing(s) taken out${age(i)}` : `the finishing pass is not done${age(i)}`, 'fill in .ff/integration.json, then node seams.mjs finish');
    }
    // Rounds judged by fresh jurors: passed, or stopped after the last one with the best round in place and the user told.
    if (plan && plan.taste) {
      const v = last('taste review'), there = v && v.bestSource === src.digest && !proof(v), passed = v && (v.verdict === 'PASS' || v.bestVerdict === 'PASS'), marks = v && Object.entries(v.bestMarks || v.marks || {}).map(([k, n]) => `${k} ${n}/25`).join(', ');
      const text = !v ? 'no taste review: nobody but the builder has judged the taste of this page' : proof(v) ? `taste review: ${proof(v)}` : v.verdict === 'AGAIN' && !(there && passed) ? `taste review: round ${v.round} did not pass (${marks})` : !there ? `taste review: the page is not the round that was judged best (round ${v.best})`
        : passed ? `taste review: PASS in round ${v.best} (${marks})` : v.cold ? `taste review: the builder marked its own page (${marks}), which is NOT A PASS; show the user the page and say so` : `taste review: stopped after round ${v.round} WITHOUT A PASS (${marks}); show the user the best round and say so`;
      rendered('review', there && (passed || v.verdict === 'STOP'), text, !v || (v.verdict === 'AGAIN' && !passed) ? 'node review.mjs predict, open, three fresh jurors, close (references/taste.md §14)' : 'node review.mjs restore brings the best round back; a page that changed since is judged in a new round');
    }
    const j = last('jury score');
    const shipped = good(j) && j.verdict === 'SHIP';
    const spent = good(j) && j.verdict === 'REFINE' && j.round >= j.limit;
    const alone = j && j.juror === 'cold-self' ? '; the builder looked cold and nobody else has judged it: say so' : '';
    rendered('jury', shipped || spent, j ? (shipped ? `jury: SHIP (${j.total}/100)${alone}` : spent ? `jury: REFINE at the last round (${j.round}/${j.limit})${alone}; report what is still open` : `jury: ${j.verdict || 'invalid record'}${j.total != null ? ` (${j.total}/100)` : ''}, round ${j.round}/${j.limit}${age(j)}`) : 'no jury on the build', 'a fresh juror fills .ff/jury.json from the rendered evidence; when no agent may be started unasked, sit the cold review yourself now (cold-self, references/jury.md §3) and say so in the report. Then node jury_score.mjs .ff/jury.json');
  }
  const failing = checks.filter((c) => !c.ok), notRun = checks.filter((c) => c.notRun).map((c) => c.id), skipped = checks.filter((c) => c.skipped).map((c) => c.id);
  return { status: failing.length ? 'OPEN' : 'PASS', scope, limits: limitsFor(cwd), seen: !notRun.length, checks, failing: failing.map((c) => c.id), notRun, skipped, newest: src.file, source: src.digest };
}

// The widths an audit must have covered: at L and XL the five the jury reads (audit_page.mjs --viewports jury),
// below that a phone and a desktop. A nearby width counts: 375 is a phone, 1512 is a desktop.
const JURY_WIDTHS = [390, 768, 1024, 1280, 1440];
export function missingWidths(widths, big) {
  const have = (widths || []).map((w) => parseInt(w, 10));
  return (big ? JURY_WIDTHS : [390, 1440]).filter((w) => !have.some((h) => Math.abs(h - w) <= w * 0.08));
}

// What the gate reads was written by other tools and by people. A file it cannot read counts as not there: the check that
// needed it stays open and says what makes it, and a hook never ends in a stack trace.
function readJson(f) {
  try {
    const d = JSON.parse(fs.readFileSync(f, 'utf8'));
    return d && typeof d === 'object' && !Array.isArray(d) && !shapeError(d, SHAPES[path.basename(f, '.json')] || []) ? d : null;
  } catch { return null; }
}
function writeJson(f, d) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(d, null, 2) + '\n'); }

function report(r) {
  const L = [`GATE: ${r.status === 'PASS' ? (r.notRun.length ? 'PASS WITHOUT A BROWSER: nobody has seen this page, and the report has to say so' : r.skipped.length ? 'PASS WITHOUT TASTE AND FLOW, and the report has to say so' : 'PASS') : `not yet (${r.failing.length} open)`} · scope ${r.scope}`];
  for (const c of r.checks) L.push(`  ${c.notRun ? 'none' : c.skipped ? 'skip' : c.ok ? 'ok  ' : 'OPEN'} ${c.id.padEnd(12)} ${c.text}${!c.ok && c.fix ? `\n       → ${c.fix}` : ''}`);
  if (sayLimits(r.limits)) L.push(`  Limits set for this job, so name them in the report: ${sayLimits(r.limits)}`);
  return L.join('\n');
}

function hookReason(r) {
  const open = r.checks.filter((c) => !c.ok);
  return [
    `Form & Force finish gate: the build is not finished. ${open.length} check(s) are open, in this order:`,
    ...open.map((c, i) => `${i + 1}. ${c.id}: ${c.text}${c.fix ? `\n   → ${c.fix}` : ''}`),
    `Run them from the project folder; the scripts are in ${HERE}. Look at every image they produce before you judge it.`,
    'One step at a time: node next.mjs prints the first of these with what to read and run.',
    'If the user asked you to stop, or accepted the page as it is, run: node gate.mjs --done "<their words>" and say in your report which checks were not passed.',
  ].join('\n');
}

// The build's own working files: the proposal, the plan and the sketches. Not its evidence, which every check rewrites.
function buildDigest(cwd) {
  const ff = path.join(cwd, '.ff'); let t = 0; const parts = [];
  const files = ['request.json', 'concepts.json', 'critic.json', 'proposal.json', 'taste.json', 'brief.json', 'benchmark.json', 'copy.json', 'kit.json', 'layout.json', 'flow.json', 'integration.json', 'plan.json', 'direction.json', 'jury.json'].map((f) => path.join(ff, f));
  for (const d of ['sketches', 'scores', 'storyboard', 'review']) try { for (const f of fs.readdirSync(path.join(ff, d))) if (/\.(?:html|json)$/.test(f)) files.push(path.join(ff, d, f)); } catch { /* none yet */ }
  for (const f of files) { const d = fileDigest(f); if (d) { parts.push(d); t = Math.max(t, fs.statSync(f).mtimeMs); } }
  return { digest: createHash('sha256').update(parts.join('')).digest('hex'), t };
}

async function hook() {
  const raw = await new Promise((res) => { let d = ''; const t = setTimeout(() => res(d), 2000); process.stdin.on('data', (c) => (d += c)).on('end', () => { clearTimeout(t); res(d); }); });
  let input = {};
  try { input = JSON.parse(raw || '{}'); } catch { return 0; }
  if (process.env.FF_GATE === 'off') return 0;
  const cwd = findBuild(input.cwd || process.cwd(), { armed: true });
  if (!cwd) return 0;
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
  // Was this turn about the site? Its source, or the build's own files, changed since the turn began (activate.mjs
  // stamps that); without a stamp, since the last stop here.
  const src = sourceState(cwd), build = buildDigest(cwd), now = `${src.digest}:${build.digest}`;
  const turn = Date.parse(g.turn || 0) || 0;
  const worked = turn ? Math.max(src.t, build.t, Date.parse(g.since) || 0) >= turn - 1000 : g.seen !== now;
  const first = !g.seen; g.seen = now;
  if (!worked && !input.stop_hook_active && !(first && !turn)) { writeJson(gFile, g); return 0; }
  const r = evaluate(cwd);
  if (r.status === 'PASS') {
    g.armed = false; g.passed = new Date().toISOString(); writeJson(gFile, g);
    record('gate', { pass: true }, cwd);
    process.stdout.write(JSON.stringify({ systemMessage: r.notRun.length ? `Form & Force: the finish gate passed without a browser. Not run: ${r.notRun.join(', ')}. Nobody has seen this page yet.` : 'Form & Force: finish gate passed.' }));
    return 0;
  }
  const key = r.failing.join(',');
  const unchanged = g.lastFailing === key && g.lastSource === now && input.stop_hook_active;
  if (unchanged || (g.blocks || 0) >= MAX_BLOCKS) {
    g.lastFailing = key; g.lastSource = now; writeJson(gFile, g);
    record('gate', { pass: false, released: unchanged ? 'no progress' : 'block limit', open: r.failing }, cwd);
    process.stdout.write(JSON.stringify({ systemMessage: `Form & Force: the finish gate did not pass (${r.failing.join(', ')}); the session was let stop ${unchanged ? 'because nothing changed since the last block' : `after ${MAX_BLOCKS} blocks`}. Run node gate.mjs in the project to see what is open.` }));
    return 0;
  }
  g.blocks = (g.blocks || 0) + 1; g.lastFailing = key; g.lastSource = now; g.lastBlock = new Date().toISOString();
  writeJson(gFile, g);
  record('gate', { pass: false, blocked: g.blocks, open: r.failing }, cwd);
  process.stdout.write(JSON.stringify({ decision: 'block', reason: hookReason(r) }));
  return 0;
}

async function main() {
  if (flag('hook')) return hook();
  const wrong = optionError(argv, { values: ['done', 'scope'], flags: ['json'] });
  if (wrong) { console.error('gate: ' + wrong); return 2; }
  const home = findBuild(process.cwd()) || process.cwd();
  const gFile = path.join(home, '.ff', 'gate.json');
  const done = opt('done');
  if (flag('done')) {
    if (!done || done.trim().length < 3) { console.error('gate: --done needs the user\'s words, in quotes'); return 2; }
    const g = readJson(gFile) || {};
    g.armed = false; g.disarmed = { at: new Date().toISOString(), why: done.trim().slice(0, 300) };
    writeJson(gFile, g);
    const r = fs.existsSync(path.join(home, '.ff')) ? evaluate(home) : null;
    record('gate', { pass: false, done: done.trim().slice(0, 300), open: r ? r.failing : [] }, home);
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
  if (!fs.existsSync(path.join(home, '.ff'))) { console.error('gate: no build started here (.ff/ is missing): node start.mjs "<the brief>"'); return 2; }
  const r = evaluate(home);
  record('gate', { pass: r.status === 'PASS', open: r.failing, notRun: r.notRun, manual: true }, home);
  if (flag('json')) console.log(JSON.stringify(r, null, 2)); else console.log(report(r));
  return r.status === 'PASS' ? 0 : 1;
}

if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) process.exit(await main());
