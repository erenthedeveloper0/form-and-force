#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Feedback between stages, and the lessons that outlast a project.
//
// A checkpoint is written after a milestone (the direction, the opening, a major
// section, a component, the motion, the narrow screens, the final inspection),
// from evidence that was looked at: a browser, a test, the jury, a strip, the
// interaction check, a comparison or the user. It holds at most five
// observations in about 120 tokens, in the order the next stage needs them:
//   FEEDBACK <stage> · <source>
//   KEEP  what works and must survive the next change
//   FIX   an observed defect (f1, f2…), open until `done`; a suggestion is marked as one
//   LEARN what this stage taught about the project
//   NEXT  what the next stage does first
// Repeated observations are not stored twice: a fix seen again is reported as
// persisting. `next` hands the next stage the open fixes, the last NEXT and the
// few lessons that apply to it.
//
// Lessons have five classes: general (design), component, motion, technical
// (verified engineering) and project (this client's preferences). Project
// lessons stay in the project (.ff/lessons.json). The others go to a small local
// store beside the history (~/.form-and-force/lessons.json) as candidates; one
// becomes a principle only when two projects confirmed it, or a person did.
// Similar lessons merge, unconfirmed ones expire, old principles retire, and the
// store keeps a fixed budget, so it stays small and current.
//
// Usage:
//   node feedback.mjs add --stage <stage> --source <source> [--keep "…"] [--fix "…"]
//                         [--suggest "…"] [--learn "…"] [--next "…"]     (each may repeat)
//   node feedback.mjs add --from <.ff/jury.json | interactions.json> [--stage <stage>]
//   node feedback.mjs done <f1 f2…>                close fixes that were made and checked
//   node feedback.mjs next [--stage <stage>] [--mode <id>]   what the next stage carries
//   node feedback.mjs show                          this project's checkpoints
//   node feedback.mjs learn "<lesson>" --class <class> --evidence "<what showed it>"
//                         [--tags a,b] [--confirmed] [--replaces <id>]
//   node feedback.mjs recall [--stage <stage>] [--mode <id>] [--tags a,b] [--limit 5] [--candidates]
//   node feedback.mjs lessons [--all]               the store: principles, then candidates
//   node feedback.mjs retire <id> --reason "…"      a lesson that proved wrong or outdated
//   Common: [--dir <project>] [--lessons <file> | --no-history] [--json]
//
// Stages: direction, hero, section, component, motion, responsive, final.
// Sources: browser, audit, strip, interactions, test, jury, comparison, user.
// Exit: 0 done · 1 refused (a checkpoint too long, vague, or without evidence) ·
// 2 usage or unreadable input. Zero dependencies; Node 18+. Nothing leaves the machine.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { optionError } from './input.mjs';
import { LESSON_LIMITS, lessonsFile, loadLessons, projectId, saveLessons, today } from './history.mjs';

const STAGES = ['direction', 'hero', 'section', 'component', 'motion', 'responsive', 'final'];
const SOURCES = ['browser', 'audit', 'strip', 'interactions', 'test', 'jury', 'comparison', 'user'];
const CLASSES = ['general', 'component', 'motion', 'technical', 'project'];
// Which lessons each stage is handed.
const STAGE_CLASSES = { direction: ['general', 'project'], hero: ['general', 'motion', 'project'], section: ['general', 'project'],
  component: ['component', 'technical', 'project'], motion: ['motion', 'technical', 'project'], responsive: ['general', 'component', 'technical', 'project'], final: CLASSES };
const MAX_ITEMS = 5, MAX_ITEM = 160, MAX_CHECKPOINT = 600, MAX_LESSON = 200, PROJECT_KEEP = 40;
// The jury's list of feelings that are not observations (jury_score.mjs).
const VAGUE = /\b(more premium|premium feel|improve the (?:aesthetics?|design|look|spacing|layout)|(?:add|needs?|more) (?:some )?personality|more modern|(?:needs?|more|some|extra) polish|feels? (?:generic|off|flat|bland)|looks? (?:nice|good|great|clean|fine)|make it pop|elevate (?:it|the design)|more (?:visual )?interest)\b/i;
const STOP = new Set('the and for with that this from into onto when then than they them their there what which while where your have has had are was were been being its not but all any each every more most less very just only also some such over under like make made uses used use rather instead'.split(' '));

const argv = process.argv.slice(2);
const cmd = argv[0];
const die = (msg) => { console.error('feedback: ' + msg); process.exit(2); };
const refuse = (msg) => { console.error('feedback: ' + msg); process.exit(1); };
const opt = (name) => { const i = argv.indexOf('--' + name); return i >= 0 && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[i + 1] : null; };
const opts = (name) => argv.flatMap((a, i) => (a === '--' + name && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? [argv[i + 1]] : []));
const asJson = argv.includes('--json');

if (!cmd || argv.includes('--help') || argv.includes('-h')) {
  const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
  console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(cmd ? 0 : 2);
}
const VALUED = new Set(['--stage', '--source', '--keep', '--fix', '--suggest', '--learn', '--next', '--from', '--mode', '--tags', '--limit', '--class', '--evidence', '--replaces', '--reason', '--dir', '--lessons']);
{ const wrong = optionError(argv, { values: [...VALUED].map((v) => v.slice(2)), flags: ['json', 'confirmed', 'candidates', 'all', 'no-history'] }); if (wrong) die(wrong); }
const positional = argv.slice(1).filter((a, i, all) => !a.startsWith('--') && !VALUED.has(argv.slice(1)[i - 1]));

const dir = path.resolve(opt('dir') || process.cwd());
const ffFile = (name) => path.join(dir, '.ff', name);
const readJson = (file, empty) => {
  if (!fs.existsSync(file)) return empty;
  try { const d = JSON.parse(fs.readFileSync(file, 'utf8')); if (d && typeof d === 'object' && !Array.isArray(d)) return d; } catch {}
  die(`${file} is not a file this tool wrote. Move it aside and start again.`);
};
const writeJson = (file, data) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(data, null, 1) + '\n'); };
const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
// A crude stem, enough for "layouts" to meet "layout" and "reorders" to meet "reorder".
const stem = (w) => w.length > 5 && /(?:ing|ed)$/.test(w) ? w.replace(/(?:ing|ed)$/, '') : w.length > 4 && /[^s]s$/.test(w) ? w.slice(0, -1) : w;
const wordsOf = (t) => new Set((clean(t).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter((w) => w.length > 2 && !STOP.has(w)).map(stem));
const similar = (a, b) => { const A = wordsOf(a), B = wordsOf(b); if (!A.size || !B.size) return 0; let n = 0; for (const w of A) if (B.has(w)) n++; return n / (A.size + B.size - n); };
const SAME = 0.6;
// What a general lesson may not carry: an address, an email, or a file path ("hover/focus/active" is not one).
const NAMES = /https?:\/\/|www\.|[\w.+-]+@[\w-]+\.\w|(?:^|[\s("'`])(?:~|\.{1,2})?\/[\w.-]+\/|\b[A-Za-z]:\\/;

// ---- checkpoints -------------------------------------------------------------
const FEEDBACK = ffFile('feedback.json');
const loadFeedback = () => { const d = readJson(FEEDBACK, { version: 1, checkpoints: [] }); d.checkpoints = Array.isArray(d.checkpoints) ? d.checkpoints : []; return d; };
const openFixes = (fb) => fb.checkpoints.flatMap((c) => (c.fix || []).filter((f) => f.open).map((f) => ({ ...f, stage: c.stage })));
const lines = (c) => [
  `FEEDBACK ${c.stage} · ${c.source}`,
  ...(c.keep || []).map((k) => `KEEP  ${k}`),
  ...(c.fix || []).map((f) => `FIX   ${f.id}${f.kind === 'suggestion' ? ' (suggestion)' : ''} ${f.text}`),
  ...(c.learn || []).map((l) => `LEARN ${l}`),
  ...(c.next ? [`NEXT  ${c.next}`] : []),
];

function fromRecord(file) {
  let doc;
  try { doc = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { die(`cannot read ${file} (${e.code || e.message})`); }
  if (!doc || typeof doc !== 'object') die(`${file} is neither a jury record nor an interaction report`);
  if (Array.isArray(doc.interactions) && Array.isArray(doc.probes)) {
    const failed = [...doc.interactions, ...doc.probes].filter((r) => r.status === 'FAIL');
    const seen = new Set();
    const fix = [];
    for (const r of failed) {
      const text = `${r.id}: ${clean((r.failures && r.failures[0]) || r.text || 'failed')}`;
      const key = text.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key); fix.push(`${text} (${r.viewport}${r.motion === 'reduced' ? ', reduced' : ''})`);
    }
    const passed = doc.interactions.filter((r) => r.status === 'PASS').length;
    return { stage: 'component', source: 'interactions', keep: !failed.length && passed ? [`every planned interaction passed (${passed} runs at ${(doc.viewports || []).join(', ')})`] : [],
      fix: fix.slice(0, 4), suggest: [], learn: [], next: failed.length ? 'fix the failing triggers, then run interaction_check.mjs again' : null };
  }
  if (doc.scores && typeof doc.scores === 'object') {
    const marks = Object.entries(doc.scores).filter(([, s]) => s && ['distinguished', 'exceptional'].includes(s.band));
    const findings = (Array.isArray(doc.findings) ? doc.findings : []).filter((f) => f && f.severity !== 'minor' && f.where && f.change);
    const order = { concept: 0, system: 1, execution: 2 };
    findings.sort((a, b) => (order[a.level] ?? 3) - (order[b.level] ?? 3));
    return { stage: 'final', source: 'jury',
      keep: marks.slice(0, 2).map(([id, s]) => `${id} ${s.band}: ${clean((s.evidence || [])[0] || '')}`),
      fix: findings.slice(0, 3).map((f) => `${clean(f.where)}: ${clean(f.change)}`), suggest: [], learn: [],
      next: doc.verdict && doc.verdict !== 'SHIP' ? `${String(doc.verdict).toLowerCase()}: ${findings.length ? 'the fixes above, concept first' : 'see the record'}` : null };
  }
  die(`${file} is neither a jury record nor an interaction report`);
}

function addCheckpoint() {
  const from = opt('from');
  const draft = from ? fromRecord(from) : { stage: null, source: opt('source'), keep: opts('keep'), fix: opts('fix'), suggest: opts('suggest'), learn: opts('learn'), next: opt('next') };
  draft.stage = opt('stage') || draft.stage;
  if (!STAGES.includes(draft.stage)) die(`--stage takes ${STAGES.join(' | ')}`);
  if (!SOURCES.includes(draft.source)) die(`--source takes ${SOURCES.join(' | ')}: a checkpoint records what evidence showed, not an impression`);
  for (const k of ['keep', 'fix', 'suggest', 'learn']) draft[k] = draft[k].map(clean).filter(Boolean);
  draft.next = clean(draft.next) || null;
  const items = [...draft.keep, ...draft.fix, ...draft.suggest, ...draft.learn];
  if (!items.length && !draft.next) refuse('nothing to record: a checkpoint holds at least one KEEP, FIX, LEARN or NEXT');
  if (items.length > MAX_ITEMS) refuse(`${items.length} observations; a checkpoint holds at most ${MAX_ITEMS}. Keep the ones the next stage needs.`);
  for (const t of [...items, draft.next].filter(Boolean)) {
    if (t.length > MAX_ITEM) refuse(`"${t.slice(0, 50)}…" is ${t.length} characters; an observation is one line of ${MAX_ITEM} or fewer`);
    if (VAGUE.test(t)) refuse(`"${t.slice(0, 60)}" is a feeling, not an observation: name where, what is seen, and the change`);
  }
  for (const l of draft.learn) checkLesson(l);
  if ([...items, draft.next || ''].join(' ').length > MAX_CHECKPOINT) refuse(`the checkpoint is longer than ${MAX_CHECKPOINT} characters (about 120 tokens). Shorten it.`);

  const fb = loadFeedback();
  const notes = [];
  const known = fb.checkpoints.flatMap((c) => (c.keep || []).map((text) => ({ text, at: c.stage })));
  const keep = draft.keep.filter((t) => { const k = known.find((x) => similar(x.text, t) >= SAME); if (k) notes.push(`already kept at ${k.at}: "${t.slice(0, 50)}"`); return !k; });
  const open = openFixes(fb);
  let n = fb.checkpoints.reduce((m, c) => Math.max(m, ...(c.fix || []).map((f) => Number(String(f.id).slice(1)) || 0)), 0);
  const fix = [];
  for (const [kind, list] of [['defect', draft.fix], ['suggestion', draft.suggest]]) for (const t of list) {
    const same = open.find((f) => similar(f.text, t) >= SAME);
    if (same) {
      const orig = fb.checkpoints.flatMap((c) => c.fix || []).find((f) => f.id === same.id);
      orig.seen = (orig.seen || 1) + 1;
      notes.push(`${same.id} is still open (seen ${orig.seen} times, first at ${same.stage}): find its cause rather than repeating the fix`);
      continue;
    }
    fix.push({ id: `f${++n}`, text: t, kind, open: true });
  }
  if (!keep.length && !fix.length && !draft.learn.length && !draft.next) {
    writeJson(FEEDBACK, fb);
    return { recorded: null, notes: [...notes, 'nothing new to record'] };
  }
  const cp = { n: fb.checkpoints.length + 1, at: today(), stage: draft.stage, source: draft.source, keep, fix, learn: draft.learn, next: draft.next };
  fb.checkpoints.push(cp);
  writeJson(FEEDBACK, fb);
  for (const l of draft.learn) { const r = learnInto(l, 'project', { evidence: `${draft.stage} · ${draft.source}`, tags: [draft.stage] }); if (r.note) notes.push(r.note); }
  return { recorded: cp, notes };
}

// ---- lessons -----------------------------------------------------------------
const PROJECT_LESSONS = ffFile('lessons.json');
const globalFile = lessonsFile(argv);
const lessonId = (text) => 'L' + [...wordsOf(text)].sort().join(' ').split('').reduce((h, c) => ((h * 31) + c.charCodeAt(0)) >>> 0, 7).toString(36).slice(0, 6);

function checkLesson(text) {
  if (text.length > MAX_LESSON) refuse(`a lesson is one sentence of ${MAX_LESSON} characters or fewer (${text.length} given)`);
  if (wordsOf(text).size < 4) refuse(`"${text}" is too short to be a lesson: say what to do, and when`);
  if (VAGUE.test(text)) refuse(`"${text.slice(0, 60)}" is a feeling, not a lesson`);
}

function learnInto(text, cls, { evidence, tags = [], confirmed = false, replaces = null }) {
  text = clean(text);
  checkLesson(text);
  const isProject = cls === 'project';
  if (!isProject && NAMES.test(text + ' ' + evidence)) refuse('a general lesson holds no addresses, paths or names: write it as a principle, and keep the case in the project');
  const file = isProject ? PROJECT_LESSONS : globalFile;
  if (!file) return { note: 'history is off (--no-history): the lesson was not stored' };
  const store = isProject ? readJson(file, { version: 1, lessons: [] }) : loadLessons(file);
  store.lessons = Array.isArray(store.lessons) ? store.lessons : [];
  const project = projectId(dir);
  const at = today();
  let note;
  let lesson = store.lessons.find((l) => l.status !== 'retired' && l.class === cls && similar(l.text, text) >= SAME);
  if (lesson) {
    lesson.seen = (lesson.seen || 1) + 1;
    lesson.last = at;
    if (!lesson.projects.includes(project)) lesson.projects.push(project);
    if (evidence && !lesson.evidence.includes(evidence)) lesson.evidence = [...lesson.evidence, clean(evidence).slice(0, MAX_ITEM)].slice(-3);
    lesson.tags = [...new Set([...(lesson.tags || []), ...tags])].slice(0, 8);
    note = `merged with ${lesson.id} ("${lesson.text.slice(0, 50)}")`;
  } else {
    let id = lessonId(text + cls);
    while (store.lessons.some((l) => l.id === id)) id += 'x';
    lesson = { id, text, class: cls, tags: [...new Set(tags)].slice(0, 8), evidence: evidence ? [clean(evidence).slice(0, MAX_ITEM)] : [], projects: [project], seen: 1, first: at, last: at, status: 'candidate' };
    store.lessons.push(lesson);
    note = `stored as ${lesson.id}`;
  }
  if (confirmed) lesson.confirmed = true;
  if (!isProject && lesson.status === 'candidate' && (lesson.confirmed || lesson.projects.length >= 2)) {
    lesson.status = 'principle';
    note += `; now a principle (${lesson.confirmed ? 'confirmed by a person' : `seen in ${lesson.projects.length} projects`})`;
  }
  if (replaces) {
    const old = store.lessons.find((l) => l.id === replaces);
    if (!old) die(`--replaces ${replaces}: no such lesson`);
    old.status = 'retired'; old.retired = `replaced by ${lesson.id}`;
  }
  if (isProject) {
    store.lessons = store.lessons.sort((a, b) => String(b.last).localeCompare(String(a.last))).slice(0, PROJECT_KEEP);
    writeJson(file, store);
  } else {
    const err = saveLessons(file, store);
    if (err) note += `; ${err}`;
  }
  return { lesson, note };
}

function recall({ stage, mode, tags = [], limit = 5, candidates = false }) {
  const project = readJson(PROJECT_LESSONS, { lessons: [] }).lessons || [];
  const global = globalFile ? loadLessons(globalFile).lessons : [];
  const pool = [...project.map((l) => ({ ...l, from: 'project' })), ...global.filter((l) => l.status === 'principle' || (candidates && l.status === 'candidate')).map((l) => ({ ...l, from: 'store' }))]
    .filter((l) => l.status !== 'retired');
  const classes = stage ? STAGE_CLASSES[stage] : CLASSES;
  const want = new Set([...tags, mode, stage].filter(Boolean).map((t) => t.toLowerCase()));
  const scored = pool.map((l) => {
    const overlap = (l.tags || []).filter((t) => want.has(String(t).toLowerCase())).length;
    const score = (classes.includes(l.class) ? 2 : 0) + overlap + Math.min(l.seen || 1, 3) * 0.3 + (l.status === 'principle' ? 1 : 0) + (l.from === 'project' ? 0.5 : 0);
    return { l, score, relevant: classes.includes(l.class) || overlap > 0 };
  }).filter((x) => x.relevant).sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.l);
}
const lessonLine = (l) => `- [${l.class}${l.status === 'candidate' && l.class !== 'project' ? ', unconfirmed' : ''}] ${l.text}${l.projects && l.projects.length > 1 ? ` (${l.projects.length} projects)` : ''} · ${l.id}`;

// ---- commands ----------------------------------------------------------------
const print = (obj, text) => { if (asJson) console.log(JSON.stringify(obj, null, 2)); else console.log(text); };

if (cmd === 'add') {
  const { recorded, notes } = addCheckpoint();
  print({ recorded, notes }, [...(recorded ? lines(recorded) : []), ...notes.map((x) => `  > ${x}`)].join('\n'));
} else if (cmd === 'done') {
  if (!positional.length) die('done takes the ids of the fixes that were made (f1 f2…)');
  const fb = loadFeedback();
  const all = fb.checkpoints.flatMap((c) => c.fix || []);
  const unknown = positional.filter((id) => !all.some((f) => f.id === id));
  if (unknown.length) die(`no such fix: ${unknown.join(', ')}`);
  for (const f of all) if (positional.includes(f.id)) { f.open = false; f.closed = today(); }
  writeJson(FEEDBACK, fb);
  print({ closed: positional, open: openFixes(fb).map((f) => f.id) }, `closed ${positional.join(', ')} · ${openFixes(fb).length} still open`);
} else if (cmd === 'next') {
  const stage = opt('stage');
  if (stage && !STAGES.includes(stage)) die(`--stage takes ${STAGES.join(' | ')}`);
  const fb = loadFeedback();
  const open = openFixes(fb);
  const last = [...fb.checkpoints].reverse().find((c) => c.next);
  const lessons = recall({ stage, mode: opt('mode'), limit: 3 });
  const keep = fb.checkpoints.flatMap((c) => c.keep || []).slice(-2);
  print({ open, next: last ? last.next : null, keep, lessons }, [
    open.length ? open.map((f) => `FIX   ${f.id}${f.kind === 'suggestion' ? ' (suggestion)' : ''} ${f.text}${f.seen > 1 ? ` · seen ${f.seen}×` : ''}`).join('\n') : 'FIX   none open',
    ...keep.map((k) => `KEEP  ${k}`),
    ...(last ? [`NEXT  ${last.next}`] : []),
    ...lessons.map(lessonLine),
  ].join('\n'));
} else if (cmd === 'show') {
  const fb = loadFeedback();
  print(fb, fb.checkpoints.length ? fb.checkpoints.map((c) => lines(c).join('\n')).join('\n\n') : 'no checkpoints yet');
} else if (cmd === 'learn') {
  const text = positional[0];
  if (!text) die('learn takes the lesson as one sentence in quotes');
  const cls = opt('class');
  if (!CLASSES.includes(cls)) die(`--class takes ${CLASSES.join(' | ')}`);
  const evidence = opt('evidence');
  if (!clean(evidence)) refuse('a lesson needs --evidence: what showed it (a jury finding, a test, a comparison, the user)');
  const tags = (opt('tags') || '').split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
  const r = learnInto(text, cls, { evidence, tags, confirmed: argv.includes('--confirmed'), replaces: opt('replaces') });
  print(r, r.note);
} else if (cmd === 'recall') {
  const stage = opt('stage');
  if (stage && !STAGES.includes(stage)) die(`--stage takes ${STAGES.join(' | ')}`);
  const limit = Number(opt('limit') || 5);
  if (!(Number.isInteger(limit) && limit >= 1 && limit <= 20)) die('--limit takes a whole number from 1 to 20');
  const list = recall({ stage, mode: opt('mode'), tags: (opt('tags') || '').split(',').map((t) => t.trim()).filter(Boolean), limit, candidates: argv.includes('--candidates') });
  print(list, list.length ? list.map(lessonLine).join('\n') : 'no lessons apply');
} else if (cmd === 'lessons') {
  const project = readJson(PROJECT_LESSONS, { lessons: [] }).lessons || [];
  const global = globalFile ? loadLessons(globalFile).lessons : [];
  const shown = argv.includes('--all') ? global : global.filter((l) => l.status !== 'retired');
  const rank = { principle: 0, candidate: 1, retired: 2 };
  shown.sort((a, b) => rank[a.status] - rank[b.status] || String(b.last).localeCompare(String(a.last)));
  print({ file: globalFile, limits: LESSON_LIMITS, lessons: shown, project },
    [`store: ${globalFile || 'off (--no-history)'} · ${shown.filter((l) => l.status === 'principle').length} principle(s), ${shown.filter((l) => l.status === 'candidate').length} candidate(s)`,
      ...shown.map((l) => `${lessonLine(l)}${l.status === 'retired' ? ` (retired: ${l.retired})` : ''}`),
      ...(project.length ? [`this project (${PROJECT_LESSONS}):`, ...project.map(lessonLine)] : [])].join('\n'));
} else if (cmd === 'retire') {
  const id = positional[0], reason = clean(opt('reason'));
  if (!id || !reason) die('retire takes a lesson id and --reason "…"');
  let done = false;
  for (const [file, isProject] of [[PROJECT_LESSONS, true], [globalFile, false]]) {
    if (!file || !fs.existsSync(file)) continue;
    const store = isProject ? readJson(file, { lessons: [] }) : loadLessons(file);
    const l = (store.lessons || []).find((x) => x.id === id);
    if (!l) continue;
    l.status = 'retired'; l.retired = reason; done = true;
    if (isProject) writeJson(file, store); else saveLessons(file, store);
  }
  if (!done) die(`no lesson ${id}`);
  print({ retired: id, reason }, `retired ${id}: ${reason}`);
} else die(`unknown command "${cmd}". See --help.`);
