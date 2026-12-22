#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Does one brief, run again and again, give different sites? Reads the .ff folders of finished proposals, keeps the few
// facts that say what was proposed, and counts how many of each are distinct. It needs no model: the runs are recorded.
//
//   node tooling/variety.mjs collect <folder with .ff> … --brief "<the brief>" --model <id> --out <file>
//   node tooling/variety.mjs count <file> [--against <file>] [--json]
//
// `collect` also reads the plans of 0.5.0, which dealt its frames, so both releases are counted by one rule.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { sameIdea, vocabulary } = await import(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'form-and-force', 'scripts', 'concept.mjs')).href);
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const SCRIPTS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'form-and-force', 'scripts');

// One run: what each of its treatments proposed.
export function digest(dir) {
  const ff = path.join(dir, '.ff'), has = (f) => fs.existsSync(path.join(ff, f));
  const plan = has('plan.json') ? read(path.join(ff, 'plan.json')) : null;
  if (!has('concepts.json')) {      // 0.5.0: a frame was a hand of cards and a kit layout
    return { accepted: true, fallbacks: [], frames: plan.frames.map((f) => ({ move: f.lens.id, hero: f.medium.id, title: null, type: `${f.type.display} + ${f.type.text}`, palette: f.palette.strategy, motion: `${f.motion.action}-${f.motion.flow}`, parts: f.kit.moments.map((m) => m.id || m), opens: f.composition })) };
  }
  const c = read(path.join(ff, 'concepts.json')), p = read(path.join(ff, 'proposal.json')), seeds = Object.fromEntries(c.seeds.map((s) => [s.id, s]));
  const own = has('direction.json') ? [...vocabulary((read(path.join(ff, 'direction.json')).subject || {}).facts)] : [];
  return {
    accepted: !!plan, fallbacks: (plan && plan.fallbacks) || [], round: c.round, own,
    frames: c.treatments.map((t) => {
      const f = p.frames.find((x) => x.treatment === t.id), o = f && f.type.options[f.type.pick || 0];
      return { move: seeds[t.seed] ? seeds[t.seed].from : null, hero: t.hero.kind, title: t.title, idea: t.idea, type: o ? `${o.display} + ${o.text}` : null, palette: f ? f.palette.strategy : null, motion: f ? f.motion.character : null,
        parts: [...new Set(t.execution.flatMap((e) => e.parts || []))], opens: [t.opens.hero, t.opens.lead, t.opens.alignment].join(' / ') };
    }),
  };
}

// Which ideas are one idea in other words, across runs: joined in groups by the rule the concept stage itself uses.
export function groups(record) {
  const all = record.runs.flatMap((r, run) => (r.accepted ? r.frames : []).filter((f) => f.idea).map((f) => ({ run, own: new Set(r.own || []), text: `${f.title}. ${f.idea}`, title: f.title }))), into = all.map((_, i) => i);
  const root = (i) => (into[i] === i ? i : (into[i] = root(into[i])));
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (all[i].run !== all[j].run && (sameIdea(all[i].text, all[j].text, all[i].own) || sameIdea(all[i].text, all[j].text, all[j].own))) into[root(j)] = root(i);
  const by = new Map(); all.forEach((x, i) => by.set(root(i), [...(by.get(root(i)) || []), x]));
  return [...by.values()].map((l) => ({ runs: new Set(l.map((x) => x.run)).size, frames: l.length, titles: l.map((x) => x.title) })).sort((a, b) => b.runs - a.runs || b.frames - a.frames);
}

export const COUNTED = ['kind', 'type', 'palette', 'motion', 'lead', 'opens'];
export function count(record) {
  const frames = record.runs.filter((r) => r.accepted).flatMap((r) => r.frames);
  // The lead part is the first kit part a treatment names; a treatment that writes its own lead counts as its own.
  const of = { kind: (f) => `${f.move} × ${f.hero}`, type: (f) => f.type, palette: (f) => f.palette, motion: (f) => f.motion, lead: (f) => f.parts[0] || null, opens: (f) => f.opens };
  const out = { runs: record.runs.length, accepted: record.runs.filter((r) => r.accepted).length, frames: frames.length };
  for (const k of COUNTED) {
    const n = {};
    for (const f of frames) { const v = of[k](f); if (v) n[v] = (n[v] || 0) + 1; }
    const top = Object.entries(n).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0] || [null, 0];
    out[k] = { distinct: Object.keys(n).length, most: top[0], times: top[1] };
  }
  const g = groups(record);
  out.ideas = { distinct: g.length, repeated: g.filter((x) => x.runs > 1).reduce((n, x) => n + x.frames, 0), widest: g.length ? { runs: g[0].runs, title: g[0].titles[0] } : null };
  const used = {};
  for (const f of frames) for (const p of f.parts) used[p] = (used[p] || 0) + 1;
  const part = Object.entries(used).sort((a, b) => b[1] - a[1])[0] || [null, 0];
  out.commonestPart = { id: part[0], frames: part[1], share: frames.length ? +(part[1] / frames.length).toFixed(2) : 0 };
  out.bespokeLeads = frames.filter((f) => !f.parts.length).length;
  return out;
}

function main(argv) {
  const at = (n) => { const i = argv.indexOf(`--${n}`); return i < 0 ? null : argv[i + 1]; };
  const taken = new Set(['brief', 'model', 'out', 'against', 'release'].flatMap((n) => { const i = argv.indexOf(`--${n}`); return i < 0 ? [] : [i, i + 1]; }));
  const [cmd, ...rest] = argv.filter((a, i) => !taken.has(i) && a !== '--json');
  if (cmd === 'collect' && rest.length && at('out')) {
    const record = { version: 1, release: at('release') || read(path.join(SCRIPTS, '..', '..', '..', '.claude-plugin', 'plugin.json')).version, brief: at('brief'), model: at('model'), runs: rest.map(digest) };
    fs.writeFileSync(at('out'), `${JSON.stringify(record, null, 1)}\n`);
    console.log(`variety: ${record.runs.length} run(s) recorded in ${at('out')}`);
    return 0;
  }
  if (cmd === 'count' && rest[0]) {
    const a = count(read(rest[0])), b = at('against') ? count(read(at('against'))) : null;
    if (argv.includes('--json')) { console.log(JSON.stringify(b ? { now: a, before: b } : a, null, 2)); return 0; }
    const line = (r, k) => `${r[k].distinct} distinct in ${r.frames} frames, most often ${r[k].most} (${r[k].times})`;
    for (const k of COUNTED) console.log(`${k.padEnd(8)} ${line(a, k)}${b ? `\n${''.padEnd(8)} before: ${line(b, k)}` : ''}`);
    for (const r of b ? [a, b] : [a]) if (r.ideas.distinct) console.log(`ideas    ${r.ideas.distinct} distinct in ${r.frames} frames; ${r.ideas.repeated} frames hold an idea that another run also had; "${r.ideas.widest.title}" and its like in ${r.ideas.widest.runs} of ${r.runs} runs`);
    for (const r of b ? [a, b] : [a]) console.log(`commonest part ${r.commonestPart.id}: ${r.commonestPart.frames} of ${r.frames} frames; ${r.accepted} of ${r.runs} runs accepted`);
    return 0;
  }
  console.error('usage: variety.mjs collect <folder> … --brief "…" --model <id> --out <file>  |  variety.mjs count <file> [--against <file>] [--json]');
  return 2;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) process.exitCode = main(process.argv.slice(2));
