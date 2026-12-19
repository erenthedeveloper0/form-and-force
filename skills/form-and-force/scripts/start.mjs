#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Start a design job in one command, and leave nothing for taste-by-default to
// fill in. From the brief (and the repository) it works out the kind of site,
// the register and the scope; deals a hand of structurally different frames
// (deal.mjs); and makes each frame concrete enough to build: a type pairing
// with its font links, a palette as contrast-checked tokens, a motion
// character as tokens, an imagery plan with the commands that acquire it, the
// sections the site type needs, and from F.O.R.C.E. (force.mjs) the references
// that fit the frame: a composition the sketch starts from, the kit parts that
// carry its narrative, and a packet saying what to take from each.
// It writes:
//   .ff/plan.json        the frames, each with its execution (read by gate.mjs and kit.mjs check --plan)
//   .ff/direction.json   the direction file with the dealt cards and the site's twin filled in;
//                        you add the subject, the position and the device (direction_check.mjs)
//   .ff/sketches/        L and XL: one sketch file per frame, seeded with its composition, with its
//                        fonts, tokens and kit wired in
//   .ff/gate.json        arms the finish gate (gate.mjs), unless --no-gate
//
// Usage:
//   node start.mjs "<the brief, in the user's words>" [--site <type>] [--register quiet|composed|expressive|radical]
//        [--scope S|M|L|XL] [--has photo,ui,data,object,video|none] [--frames 3] [--seed <text>]
//        [--json] [--force] [--no-gate] [--history <file> | --no-history]
//   node start.mjs choose <A|B|C|n> [--css <path>]   commit a frame: plan.chosen, a tokens file to import, history
//   node start.mjs show [--json]                     print the plan again
//   node start.mjs sites                             the site types and what each expects
//
// Nothing here is a reason to ask the user a question: every default is
// written down in the plan, and the brief or the repository can override it.
// Zero dependencies; Node 18+. It reads the project, deck.json, type.json,
// sites.json, catalog.json and the history; it writes only inside .ff/ (and the
// --css file on choose).

import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classify } from './activate.mjs';
import { SECTION_KINDS } from './design_facts.mjs';
import { fingerprint, loadIndex, query, recordRetrieval, registerFor, rememberChoice, scoreEntry, siteFor, withFrame } from './force.mjs';
import { historyFile as resolveHistory, loadHistory } from './history.mjs';
import { ACTIONS, derive, toCss } from './motion_tokens.mjs';
import { css as paletteCss, hexToOklch, makePalette, STRATEGIES } from './palette.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => JSON.parse(fs.readFileSync(path.join(HERE, f), 'utf8'));
const TYPE = read('type.json');
const SITES = read('sites.json').sites;
const INDEX = loadIndex();
const KIT = { parts: INDEX.entries.filter((e) => e.kind === 'moment' || e.kind === 'surface') };
const ROOT = process.cwd();
const FF = path.join(ROOT, '.ff');
const PLAN = path.join(FF, 'plan.json');
const LABELS = ['A', 'B', 'C', 'D', 'E'];
const REGISTERS = ['quiet', 'composed', 'expressive', 'radical'];

const argv = process.argv.slice(2);
const flag = (n) => argv.includes('--' + n);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const die = (m, code = 2) => { console.error('start: ' + m); process.exit(code); };
const rel = (p) => path.relative(ROOT, p) || '.';

function rng(seed) {
  let h = crypto.createHash('sha256').update(String(seed)).digest(), i = 0;
  return () => { if (i + 4 > h.length) { h = crypto.createHash('sha256').update(h).digest(); i = 0; } const v = h.readUInt32BE(i); i += 4; return v / 2 ** 32; };
}

// ---- reading the brief ------------------------------------------------------
// The site type and register come from the fingerprint (force.mjs), which owns reading the brief.
export { registerFor, siteFor };
const MODE = { portfolio: 'studio', studio: 'studio', saas: 'saas-marketing', editorial: 'editorial', commerce: 'ecommerce', brand: 'brand', product: 'ecommerce', campaign: 'campaign', experimental: 'experimental', service: 'restrained', place: 'restrained', docs: 'documentation', dashboard: 'dashboard' };

// What the project can show. The brief and the repository say what exists; the
// site type says what can be made or honestly acquired (interface built in HTML,
// labelled sample data, licensed photographs of the subject's material).
const IMG = /\.(?:jpe?g|png|webp|avif)$/i;
function projectImages(dir = ROOT, depth = 0, out = []) {
  if (depth > 4 || out.length > 40) return out;
  let list = [];
  try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of list) {
    if (e.name.startsWith('.') || ['node_modules', 'dist', 'build', '.next', 'out', 'vendor', 'ff-kit'].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) projectImages(p, depth + 1, out);
    else if (IMG.test(e.name)) { try { if (fs.statSync(p).size > 30000) out.push(rel(p)); } catch { /* unreadable */ } }
  }
  return out;
}
export function hasFor(site, brief, given) {
  if (given) return { has: given === 'none' ? [] : given.split(',').map((s) => s.trim()).filter(Boolean), why: 'given with --has', own: [] };
  const own = projectImages();
  const has = new Set();
  const why = [];
  if (own.length >= 3) { has.add('photo'); why.push(`${own.length} images in the project`); }
  if (/\b(?:photos?|photograph(?:s|y)?|images?|pictures?)\b/i.test(brief) && !/\bno\s+(?:photos?|images?)\b/i.test(brief)) { has.add('photo'); why.push('the brief names photographs'); }
  if (/\b(?:screenshots?|the\s+app|ui|interface)\b/i.test(brief)) has.add('ui');
  if (/\b(?:data|metrics|stats|numbers|charts?)\b/i.test(brief)) has.add('data');
  if (/\b(?:video|film|footage|reel|showreel)\b/i.test(brief)) has.add('video');
  const media = SITES[site].media;
  if (media.includes('interface')) { has.add('ui'); why.push('the interface can be built in HTML'); }
  if (media.includes('data')) { has.add('data'); why.push('sample data can be shown, labelled'); }
  if (media.includes('photo') && !/\bno\s+(?:photos?|images?)\b/i.test(brief)) { has.add('photo'); if (!own.length) why.push('licensed photographs of the subject can be acquired (assets.mjs search) and labelled'); }
  return { has: [...has], why: why.join('; ') || 'type, drawing and generated surfaces only', own };
}

// ---- the history ------------------------------------------------------------
function recentUse(history) {
  const faces = new Set(), hues = [];
  for (const c of (history.committed || []).slice(-6)) {
    for (const f of [].concat(c.type || [])) if (String(f).trim()) faces.add(String(f).trim());
    for (const hx of String(c.palette || '').match(/#[0-9a-f]{6}\b/gi) || []) { const o = hexToOklch(hx); if (o && o.C > 0.05) hues.push(Math.round(o.h)); }
  }
  return { faces, hues };
}

// ---- execution per frame ------------------------------------------------------
const LENS_VOICE = { truth: ['civic', 'editorial', 'technical'], inversion: ['brutal', 'severe', 'playful'], transposition: ['technical', 'industrial', 'literary'], 'scale-time': ['brutal', 'luxurious', 'severe'], viewpoint: ['literary', 'warm', 'editorial'], material: ['industrial', 'warm', 'soft'], constraint: ['severe', 'neutral', 'civic'], system: ['technical', 'industrial', 'severe'] };
const STRUCTURE_VOICE = { axis: ['editorial', 'severe'], mass: ['brutal', 'luxurious'], field: ['technical', 'civic', 'neutral'], sequence: ['editorial', 'literary'], layer: ['luxurious', 'soft', 'playful'], edge: ['brutal', 'playful', 'industrial'] };

function dealType(frame, ctx, rand, used) {
  const want = new Set([...(LENS_VOICE[frame.lens.family] || []), ...(STRUCTURE_VOICE[frame.archetype.family] || [])]);
  const scored = TYPE.pairs.map((p) => {
    const faces = [p.display, p.text, p.mono].filter(Boolean);
    if (faces.some((f) => used.has(f))) return null;
    let s = rand() * 1.5;
    if (p.sites.includes(ctx.site)) s += 3;
    if (p.registers.includes(ctx.register)) s += 3; else s -= 2;
    s += p.voice.filter((v) => want.has(v)).length * 1.2;
    if (p.common || faces.some((f) => TYPE.faces[f].common)) s -= 8;
    if (faces.some((f) => ctx.recent.faces.has(f))) s -= 5;
    if (frame.medium.id === 'type' && /wdth|opsz/.test(TYPE.faces[p.display].axes)) s += 1.5;   // a type-led frame wants axes to play
    return { p, s };
  }).filter(Boolean).sort((a, b) => b.s - a.s);
  const p = scored[0].p;
  for (const f of [p.display, p.text, p.mono]) if (f) used.add(f);
  return typeSpec(p);
}
export function typeSpec(p) {
  const faces = [...new Set([p.display, p.text, p.mono, ...(p.extra || [])].filter(Boolean))];
  const google = faces.filter((f) => TYPE.faces[f].src === 'google');
  const share = faces.filter((f) => TYPE.faces[f].src === 'fontshare');
  const links = [];
  if (google.length) links.push(`https://fonts.googleapis.com/css2?${google.map((f) => `family=${f.replace(/ /g, '+')}${TYPE.faces[f].axes ? ':' + TYPE.faces[f].axes : ''}`).join('&')}&display=swap`);
  if (share.length) links.push(`https://api.fontshare.com/v2/css?${share.map((f) => `f[]=${TYPE.faces[f].slug}@${TYPE.faces[f].axes}`).join('&')}&display=swap`);
  const stack = (f) => `'${f}', ${TYPE.faces[f].class === 'serif' ? 'Georgia, serif' : TYPE.faces[f].class === 'mono' ? 'ui-monospace, monospace' : 'system-ui, sans-serif'}`;
  return { pair: p.id, display: p.display, text: p.text, mono: p.mono || null, voice: p.voice, use: p.use, links, stacks: { display: stack(p.display), text: stack(p.text), mono: p.mono ? stack(p.mono) : 'ui-monospace, monospace' } };
}

const MEDIUM_STRATEGY = { photo: ['paper-and-signal', 'ink-on-stone', 'deep-ground'], generative: ['deep-ground', 'colour-field', 'duotone'], type: ['colour-field', 'tinted-paper', 'paper-and-signal'], drawing: ['tinted-paper', 'paper-and-signal', 'ink-on-stone'], interface: ['paper-and-signal', 'deep-ground', 'ink-on-stone'], data: ['paper-and-signal', 'ink-on-stone', 'deep-ground'], object: ['ink-on-stone', 'colour-field', 'deep-ground'], footage: ['deep-ground', 'ink-on-stone', 'duotone'] };
function dealPalette(frame, ctx, rand, usedStrategies, usedHues, seed) {
  const allowed = Object.entries(STRATEGIES).filter(([, s]) => s.registers.includes(ctx.register)).map(([id]) => id);
  const pref = (MEDIUM_STRATEGY[frame.medium.id] || []).filter((id) => allowed.includes(id) && !usedStrategies.has(id));
  const rest = allowed.filter((id) => !usedStrategies.has(id) && !pref.includes(id));
  const pool = pref.length ? pref : rest.length ? rest : allowed;
  const strategy = pool[Math.floor(rand() * Math.min(pool.length, 2))];
  usedStrategies.add(strategy);
  const p = makePalette({ strategy, seed, avoid: [...ctx.recent.hues, ...usedHues] });
  usedHues.push(p.hue);
  return p;
}

// The motion character: how things move (motion_tokens.mjs), from the register and the narrative.
const NARRATIVE_ACTION = { order: ['glide', 'bound'], argument: ['punch', 'bound'], immersion: ['float', 'free'], index: ['dab', 'bound'], object: ['press', 'bound'], contrast: ['slash', 'bound'] };
function dealMotion(frame, ctx) {
  let [action, flow] = NARRATIVE_ACTION[frame.narrative.family] || ['glide', 'bound'];
  if (ctx.register === 'quiet') [action, flow] = ['glide', 'bound'];
  if (ctx.register === 'composed' && ['slash', 'punch'].includes(action)) action = 'dab';
  const factors = { ...ACTIONS[action], flow: flow === 'free' ? 0.8 : 0.15 };
  const label = `${action} (${ACTIONS[action].feel}), ${flow} flow`;
  return { action, flow, feel: ACTIONS[action].feel, command: `node motion_tokens.mjs --action ${action} --flow ${flow}`, css: toCss(derive(factors), label) };
}

// References and kit parts, from F.O.R.C.E.: the frame's cards join the brief's fingerprint, the
// engine returns up to three complementary references (a structural anchor, a motion specialist, a
// visual direction), and the parts the page mounts are the packet's parts plus the best-fitting others
// within the register's budget. The knowledge that used to live in maps here lives in catalog.json.
const PINNED = new Set(['pinned-steps', 'horizontal-track', 'zoom-through', 'observer-slides', 'aperture-pass']);
const BUDGET = { quiet: [1, 0], composed: [2, 1], expressive: [3, 1], radical: [4, 2] };
const POINTER_FOLLOWERS = new Set(['cursor', 'image-trail', 'ink-trail', 'hover-preview']);
function forceFrame(frame, ctx, fp, used) {
  const ffp = withFrame(fp, { label: frame.label, structure: frame.structure.id, narrative: frame.narrative.id, medium: frame.medium.id, lensFamily: frame.lens.family });
  const r = query(ffp, { avoid: [...used.refs], history: ctx.history, cacheDir: path.join(FF, 'force-cache') });
  for (const x of r.selected) used.refs.add(x.id);
  // The composition the sketch starts from: the structural anchor when it is one, else the best layout for this frame.
  let comp = r.selected.find((x) => x.kind === 'composition') || null;
  if (!comp) {
    const best = INDEX.entries.filter((e) => e.kind === 'composition' && !used.compositions.has(e.id) && e.registers.includes(ctx.register))
      .map((e) => ({ e, s: scoreEntry(e, ffp).roles.structure || 0 })).sort((a, b) => b.s - a.s || a.e.id.localeCompare(b.e.id))[0];
    if (best) comp = { id: best.e.id, kind: 'composition', fit: best.s, role: 'structure', fallback: true };
  }
  if (comp) used.compositions.add(comp.id);
  return { ffp, result: r, composition: comp ? comp.id : null };
}
function dealKit(frame, ctx, ffp, picked, used) {
  const fits = (p) => p.fits.includes(ctx.site) && p.registers.includes(ctx.register);
  // An image surface needs images to work on: only where the project has them or the frame leads with them.
  const imageLed = ['photo', 'object', 'footage'].includes(frame.medium.id);
  const pool = KIT.parts.filter((p) => fits(p) && (p.family !== 'image' || p.kind !== 'surface' || (imageLed && ctx.has.includes('photo'))));
  const ranked = pool.map((p) => {
    const sc = scoreEntry(p, ffp);
    let s = (p.kind === 'surface' ? sc.roles.visual || sc.R : sc.roles.motion || sc.R);
    if (picked.includes(p.id)) s += 100;                                   // the packet's own parts go first
    if (p.kind === 'surface' && used.surfaces.has(p.id)) s -= 25;           // each frame its own surface where the register allows one
    return { p, s };
  }).sort((a, b) => b.s - a.s || a.p.id.localeCompare(b.p.id));
  const [nMoments, nSurfaces] = BUDGET[ctx.register];
  const moments = [], surfaces = [];
  let pinned = 0;
  for (const { p } of ranked) {
    const list = p.kind === 'surface' ? surfaces : moments;
    const cap = p.kind === 'surface' ? nSurfaces + (ctx.webgl && !surfaces.length ? 1 : 0) : nMoments;
    if (list.length >= cap) continue;
    if (PINNED.has(p.id) && pinned >= (ctx.register === 'composed' ? 1 : 2)) continue;
    const chosen = [...moments, ...surfaces];
    if (chosen.some((c) => (c.avoidWith || []).includes(p.id) || (p.avoidWith || []).includes(c.id))) continue;
    if (POINTER_FOLLOWERS.has(p.id) && chosen.some((c) => POINTER_FOLLOWERS.has(c.id))) continue;   // one thing follows the pointer, at most
    if (!moments.length && p.kind === 'moment' && used.leads.has(p.id) && ranked.some((r) => r.p.kind === 'moment' && !used.leads.has(r.p.id) && r.p.id !== p.id)) continue;   // each frame leads with a different moment
    list.push(p);
    if (PINNED.has(p.id)) pinned += 1;
  }
  if (moments[0]) used.leads.add(moments[0].id);
  for (const p of surfaces) used.surfaces.add(p.id);
  const job = (p) => ({ id: p.id, job: p.job, cost: p.cost, webgl: !!p.webgl });
  return { moments: moments.map(job), surfaces: surfaces.map(job), add: `node kit.mjs add ${[...moments, ...surfaces].map((p) => p.id).join(' ')}` };
}

const MEDIUM_IMAGERY = {
  type: 'Type leads: set the display face at the scale the structure asks for. The work or the subject it introduces is still shown in pictures.',
  drawing: 'Drawn in SVG for this subject: plans, diagrams, figures or a mark. Draw it; do not use icons or clip art.',
  generative: 'Made in code: the frame\'s surface, in the palette tokens, with its still fallback.',
  interface: 'The interface built in HTML and CSS at real size, with real states. No screenshot mockups, no fake browser chrome.',
  data: 'Charts and tables in SVG or HTML from real data, or from sample data labelled "sample" in the page.',
  photo: 'Photographs: the project\'s own if it has them; otherwise licensed photographs of the subject\'s material (assets.mjs search), credited, and labelled "sample" where they stand in for the owner\'s work.',
  object: 'The object, photographed (the project\'s own) or drawn as a study in SVG.',
  footage: 'Film: the project\'s own footage; otherwise a generated surface in its place, labelled.',
};
// How many pictures the built page owes its visitor: the gate holds the page to this number (gate.mjs, imagery).
// A frame led by a picture owes a page of them; a site that shows work or a subject owes some whatever leads it;
// a brief that rules pictures out, a quiet service page or an interface owes none.
const SHOWS_WORK = new Set(['portfolio', 'studio', 'commerce', 'brand', 'product', 'place', 'editorial', 'campaign']);
export function picturesOwed(medium, { site, register, scope, has }) {
  const lead = ['photo', 'object', 'footage'].includes(medium);
  if (scope === 'S' || (!lead && !has.includes('photo'))) return { pictures: 0, lead: false };
  if (scope === 'M') return { pictures: lead ? 1 : 0, lead };
  if (lead) return { pictures: SHOWS_WORK.has(site) && register !== 'quiet' ? 5 : 2, lead };
  return { pictures: SHOWS_WORK.has(site) ? (register === 'quiet' ? 1 : 3) : 0, lead };
}
function dealImagery(frame, ctx) {
  const words = [frame.lens.name, frame.archetype.name].join(' ').toLowerCase();
  const plan = { medium: frame.medium.id, how: MEDIUM_IMAGERY[frame.medium.id], owed: picturesOwed(frame.medium.id, ctx), steps: [] };
  if (frame.medium.id === 'photo' || ctx.has.includes('photo')) {
    if (ctx.own.length) plan.steps.push(`Use the project's own images first (${ctx.own.slice(0, 3).join(', ')}${ctx.own.length > 3 ? ', …' : ''}).`);
    else plan.steps.push(`node assets.mjs search "<the subject's material, place or process in 2-4 words>" --count 12   (licensed; look at the contact sheet before choosing)`, 'node assets.mjs get <ids> --to <public image folder>   (writes credits.json; show the credit near each image or on a credits page)');
  }
  if (ctx.sample) plan.steps.push(`node assets.mjs art --surface ${ctx.webgl || frame.medium.id === 'generative' ? 'noise-field' : 'contour'} --count 4 --to <image folder>   (generated covers for sample entries, labelled "sample")`);
  plan.never = ctx.sample ? 'No invented clients, projects, quotes, numbers or history. Sample entries say they are samples.' : 'Nothing presented as the owner\'s that is not theirs.';
  void words;
  return plan;
}

// ---- writing ------------------------------------------------------------------
const LEAD_FOR = { type: 'type', drawing: 'drawing', generative: 'canvas', interface: 'interface', data: 'drawing', photo: 'image', object: 'image', footage: 'film' };
// A composition's layout and markup, ready to sit in a sketch on the frame's tokens.
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
export function compositionParts(id) {
  const e = INDEX.byId[id];
  if (!e || e.kind !== 'composition') return null;
  const html = fs.readFileSync(path.join(HERE, '..', e.source), 'utf8');
  const style = (/<style data-ff-layout>([\s\S]*?)<\/style>/.exec(html) || [])[1];
  const main = (/(<main data-ff-composition="[^"]+">[\s\S]*?<\/main>)/.exec(html) || [])[1];
  if (!style || !main) return null;
  // The layout shows real photographs when it is opened on its own. A sketch gets a neutral box that says what belongs there, never somebody else's picture.
  const neutral = main.replace(/src="\.\.\/photos\/[^"]+" data-sample="([^"]*)" alt="[^"]*"/g, (_, what) => `src="${BLANK}" alt="Sample: ${what}"`);
  // The layout opens the page; the sections that follow belong in the same <main>.
  const inMain = neutral.replace(/^<main( data-ff-composition="[^"]+")>/, '<main>\n<div$1>').replace(/<\/main>$/, '</div>\n<!-- The next sections go here, inside main. -->\n</main>');
  return { id, style: style.trim(), main: inMain };
}
function directionSkeleton(ctx, frames) {
  const twin = SITES[ctx.site].twin;
  return {
    version: 1,
    project: path.basename(ROOT),
    scope: ctx.scope,
    mode: MODE[ctx.site],
    register: ctx.register,
    subject: {
      audience: '<who comes, and what they already know>',
      primaryAction: '<the one thing the visitor should be able to do>',
      differentiator: 'F1',
      facts: [],
      truth: [{ proof: SITES[ctx.site].proof, exists: !ctx.sample, slot: ctx.sample ? 'labelled sample entries' : '<where the real proof goes>' }],
      material: ctx.has,
      expectations: SITES[ctx.site].expect.map((what) => ({ what, keep: true, why: '<why the page keeps it, or the subject\'s reason to bend it>' })),
    },
    twin: { lines: twin.lines, signature: twin.signature },
    frames: frames.map((f) => ({
      label: f.label, lens: f.lens.id, structure: f.structure.id, medium: f.medium.id, narrative: f.narrative.id,
      position: '<what we hold true that a rival would not say>', device: '<fact>, therefore <a rule you could see in a screenshot>', facts: [],
      firstOrder: '<the obvious skin you rejected>', thumbnail: '<what makes it recognisable at 200 px>', focal: '<what the eye lands on first>', hierarchy: ['<first>', '<second>', '<third>'],
      interaction: '<the visitor\'s verb and its object>',
      // direction_check.mjs reads all of these: how far the device reaches, what it rules out, where it is spent, what stays plain.
      extends: Object.fromEntries(['grid', 'type', 'colour', 'image', 'motion', 'interaction', 'navigation', 'copy'].map((a) => [a, '<how the device shapes it; at least four, else leave this>'])),
      forbids: ['<a tempting thing this device rules out>'], spend: ['<section kinds from signature.sequence where the device is at full strength>'], restraint: ['<what this frame keeps conventional on purpose>'],
      // The opening is the composition's (F.O.R.C.E. measured it); the lead comes from the dealt medium. Declare the sections.
      signature: { hero: f.composition ? INDEX.byId[f.composition].signature.hero : '<kind>', lead: LEAD_FOR[f.medium.id], sequence: ['hero', `<then the sections in order, each one of: ${Object.keys(SECTION_KINDS).filter((k) => k !== 'hero').join(', ')}>`] },
      references: f.refs ? f.refs.selected.map((x) => x.id) : [],
      execution: { type: f.type.pair, palette: f.palette.strategy, motion: f.motion.action, kit: [...f.kit.moments, ...f.kit.surfaces].map((k) => k.id), composition: f.composition },
    })),
  };
}

function sketchHtml(f, ctx, kitHref) {
  const t = f.type;
  const comp = f.composition ? compositionParts(f.composition) : null;
  const ids = [...f.kit.moments, ...f.kit.surfaces].map((k) => k.id);
  const parts = ids.join(', ');
  const markup = ids.map((id) => { const k = KIT.parts.find((x) => x.id === id); return k ? `    ${id}: ${k.markup}` : null; }).filter(Boolean).join('\n').replace(/-->/g, '- ->');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sketch ${f.label}: ${f.lens.name} · ${f.structure.name}</title>
${t.links.map((l) => `<link rel="stylesheet" href="${l}">`).join('\n')}
<link rel="stylesheet" href="${kitHref}/ff-kit.css">
<style>
/* Frame ${f.label}. Palette: ${f.palette.strategy} (hue ${f.palette.hue}). ${f.palette.say} */
:root {
${paletteCss(f.palette)}
  --font-display: ${t.stacks.display};
  --font-text: ${t.stacks.text};
  --font-mono: ${t.stacks.mono};
}
${f.motion.css}
html { background: var(--ff-ground); color: var(--ff-ink); font-family: var(--font-text); }
body { margin: 0; }
/* Type: ${t.use} */
</style>${comp ? `
<style data-ff-layout>
/* Seeded from the composition "${comp.id}" (F.O.R.C.E.). Change its proportions to this frame's cards; keep what carries the device. */
${comp.style}
</style>` : ''}
</head>
<body>
<!--
  Sketch ${f.label}, ${ctx.site} · ${ctx.register}
  Lens: ${f.lens.name}. ${f.lens.ask}
  Structure: ${f.structure.name}. ${f.structure.principle}
  Narrative: ${f.narrative.name}. ${f.narrative.principle}
  Medium: ${f.medium.name}. ${f.imagery.how}
  References (F.O.R.C.E.; the packet: node force.mjs packet --frame ${f.label}): ${f.refs && f.refs.selected.length ? f.refs.selected.map((x) => `${x.id} (${x.role})`).join(', ') : 'none fitted'}
  ${comp ? `The markup below is the composition "${comp.id}": a starting structure, not the answer. Replace every sample word
  with the subject's facts, re-proportion it to this frame's structure card, and keep its opening kind
  (${INDEX.byId[comp.id].signature.hero}) unless the frame's device argues otherwise: the build is checked against it.` : 'No composition fitted: compose the first screen from the structure card.'}
  Kit parts for this frame: ${parts || 'none'}. Their markup (node kit.mjs show <id> for the rest):
${markup || '    none'}
  Compose the first screen and the start of the second here, at real size, in this frame's
  type and tokens, with its parts in place. Then: node sketch_board.mjs .ff/sketches/frame-*.html
-->
${comp ? comp.main : ''}
<script src="${kitHref}/ff-kit.bundle.js" defer></script>
</body>
</html>
`;
}

function startJob() {
  const brief = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--') && !['--json', '--force', '--no-gate', '--no-history'].includes(argv[i - 1]))).join(' ').trim();
  if (!brief) die('give the brief in quotes: node start.mjs "Make me a portfolio website."');
  if (fs.existsSync(PLAN) && !flag('force')) {
    const old = JSON.parse(fs.readFileSync(PLAN, 'utf8'));
    die(`a plan already exists (${rel(PLAN)}, ${old.site}, ${old.frames.length} frames${old.chosen ? `, frame ${old.chosen.label} chosen` : ''}). Use \`node start.mjs show\`, or --force to deal again.`, 1);
  }
  const s = siteFor(brief);
  const site = opt('site') || s.site;
  if (!SITES[site]) die(`unknown site type "${site}". Run \`node start.mjs sites\`.`);
  const register = opt('register') || registerFor(site, brief, s.webgl);
  if (!REGISTERS.includes(register)) die(`unknown register "${register}"`);
  const c = classify(brief);
  const scope = opt('scope') || (c.scope && c.scope !== 'review' ? c.scope : 'L');
  const h = hasFor(site, brief, opt('has'));
  const sample = !h.own.length;
  const historyArgs = flag('no-history') ? ['--no-history'] : opt('history') ? ['--history', opt('history')] : [];
  const history = flag('no-history') ? {} : loadHistory(resolveHistory(argv));
  const nFrames = Number(opt('frames', scope === 'S' ? 1 : scope === 'M' ? 2 : 3));
  const seed = opt('seed') || crypto.randomBytes(6).toString('hex');
  const dealArgs = [path.join(HERE, 'deal.mjs'), 'hand', '--register', register, '--frames', String(nFrames), '--has', h.has.length ? h.has.join(',') : 'none', '--seed', seed, '--json', ...historyArgs];
  const r = spawnSync(process.execPath, dealArgs, { encoding: 'utf8' });
  if (r.status !== 0) die(`deal.mjs failed: ${(r.stderr || r.stdout).trim()}`);
  const hand = JSON.parse(r.stdout);
  const ctx = { site, register, scope, has: h.has, own: h.own, sample, webgl: s.webgl, recent: recentUse(history), history };
  const fp = fingerprint(brief, { site, register: opt('register') || register, scope, has: h.has });
  const rand = rng(seed);
  const usedFaces = new Set(), usedStrategies = new Set(), usedHues = [];
  const used = { refs: new Set(), compositions: new Set(), leads: new Set(), surfaces: new Set() };
  const frames = hand.frames.map((fr, i) => {
    const f = { label: LABELS[i], lens: fr.lens, structure: fr.archetype, archetype: fr.archetype, medium: fr.medium, narrative: fr.narrative };
    f.type = dealType(f, ctx, rand, usedFaces);
    f.palette = dealPalette(f, ctx, rand, usedStrategies, usedHues, `${seed}:${i}`);
    f.motion = dealMotion(f, ctx);
    const ref = forceFrame(f, ctx, fp, used);
    f.composition = ref.composition;
    f.refs = { key: ref.result.key, profile: ref.result.profile, passes: ref.result.passes, selected: ref.result.selected.map((x) => ({ id: x.id, kind: x.kind, role: x.role, fit: x.roles[x.role] })), candidates: ref.result.candidates.map((x) => ({ id: x.id, fit: x.fit })), packet: ref.result.packet, tokens: ref.result.tokens };
    f.kit = dealKit(f, ctx, ref.ffp, ref.result.selected.filter((x) => x.kind === 'moment' || x.kind === 'surface').map((x) => x.id), used);
    f.imagery = dealImagery(f, ctx);
    f._result = ref.result;
    delete f.archetype;
    return f;
  });
  const fpStored = { ...fp };
  const needs = ['motion', 'type', 'imagery', ...(frames.some((f) => f.kit.surfaces.length) || s.webgl ? ['webgl'] : []), ...(frames.some((f) => f.kit.moments.some((m) => PINNED.has(m.id))) ? ['scroll'] : [])];
  const route = spawnSync(process.execPath, [path.join(HERE, 'route.mjs'), '--scope', scope, '--mode', MODE[site], '--needs', needs.join(','), '--json'], { encoding: 'utf8' });
  let reading = [];
  try { reading = JSON.parse(route.stdout).stages.flatMap((st) => st.read.map((x) => ({ stage: st.id, ref: x.ref, sections: x.sections || null }))); } catch { /* route is advisory here */ }
  const plan = {
    version: 1, created: new Date().toISOString(), brief, site, siteName: SITES[site].name, siteGuessed: s.guessed && !opt('site'), register, scope, mode: MODE[site],
    kind: c.kind, webgl: s.webgl, has: h.has, hasWhy: h.why, ownImages: h.own, sample, seed, dealt: { seed: hand.seed, swaps: hand.swaps || [] },
    playbook: { expect: SITES[site].expect, proof: SITES[site].proof, imagery: SITES[site].imagery, sections: SITES[site].sections, twin: SITES[site].twin.lines },
    fingerprint: fpStored, frames, chosen: null, reading,
  };
  fs.mkdirSync(FF, { recursive: true });
  for (const f of frames) { recordRetrieval(f._result, { frame: f.label, args: historyArgs }); delete f._result; }
  fs.writeFileSync(PLAN, JSON.stringify(plan, null, 2) + '\n');
  const dirFile = path.join(FF, 'direction.json');
  if (!fs.existsSync(dirFile) || flag('force')) fs.writeFileSync(dirFile, JSON.stringify(directionSkeleton(ctx, frames), null, 2) + '\n');
  const sketches = [];
  if (scope === 'L' || scope === 'XL') {
    const dir = path.join(FF, 'sketches');
    fs.mkdirSync(dir, { recursive: true });
    // The sketches get their own copy of the dealt parts, bundled as one classic script, so they
    // render from disk (Chrome refuses module scripts on file://) and never point into the plugin.
    const all = [...new Set(frames.flatMap((f) => [...f.kit.moments, ...f.kit.surfaces].map((k) => k.id)))];
    if (all.length) {
      const k = spawnSync(process.execPath, [path.join(HERE, 'kit.mjs'), 'add', ...all, '--to', path.join(FF, 'kit')], { encoding: 'utf8', cwd: ROOT });
      if (k.status !== 0) die(`kit.mjs add failed: ${(k.stderr || k.stdout).trim().split('\n')[0]}`);
    }
    const kitHref = '../kit';
    for (const f of frames) { const p = path.join(dir, `frame-${f.label}.html`); if (!fs.existsSync(p) || flag('force')) fs.writeFileSync(p, sketchHtml(f, ctx, kitHref)); sketches.push(rel(p)); }
  }
  if (!flag('no-gate') && (c.kind === 'site' || c.kind === 'redesign' || opt('scope') || opt('site'))) {
    fs.writeFileSync(path.join(FF, 'gate.json'), JSON.stringify({ armed: true, since: new Date().toISOString(), scope, kind: c.kind === 'none' ? 'site' : c.kind, blocks: 0 }, null, 2) + '\n');
  }
  if (flag('json')) { console.log(JSON.stringify(plan, null, 2)); return 0; }
  printPlan(plan, sketches);
  return 0;
}

function printPlan(plan, sketches = []) {
  const L = [];
  L.push(`FORM & FORCE · ${plan.siteName}${plan.siteGuessed ? ' (guessed: say --site to change it)' : ''} · register ${plan.register} · scope ${plan.scope}${plan.webgl ? ' · WebGL asked for' : ''}`);
  L.push(`Material: ${plan.has.join(', ') || 'none'} (${plan.hasWhy})${plan.sample ? ' · nothing real supplied: sample content, labelled' : ''}`);
  L.push(`The twin to beat (what any agent makes for this):\n  ${plan.playbook.twin.join('\n  ')}`);
  for (const f of plan.frames) {
    L.push(`\n${f.label} · ${f.lens.name} × ${f.structure.name} × ${f.narrative.name} · lead medium ${f.medium.name}`);
    L.push(`   ask       ${f.lens.ask}`);
    L.push(`   structure ${f.structure.principle}`);
    L.push(`   type      ${f.type.display}${f.type.text !== f.type.display ? ' / ' + f.type.text : ''}${f.type.mono && f.type.mono !== f.type.text ? ' / ' + f.type.mono : ''} (${f.type.pair}): ${f.type.use}`);
    L.push(`   palette   ${f.palette.strategy}, hue ${f.palette.hue}: ground ${f.palette.tokens.ground} · ink ${f.palette.tokens.ink} · accent ${f.palette.tokens.accent} (ink/ground ${f.palette.contrast['ink/ground']}:1)`);
    L.push(`   motion    ${f.motion.action}, ${f.motion.flow}: ${f.motion.feel}`);
    L.push(`   layout    ${f.composition ? `${f.composition} (opens as ${INDEX.byId[f.composition]?.signature?.hero}); seeded into the sketch` : 'none fitted: compose from the structure card'}`);
    L.push(`   kit       ${[...f.kit.moments, ...f.kit.surfaces].map((k) => k.id).join(', ') || 'none'}`);
    if (f.refs) L.push(`   refs      ${f.refs.selected.map((x) => `${x.id} (${x.role} ${x.fit})`).join(' · ') || 'nothing fitted well enough'}`);
    L.push(`   imagery   ${f.imagery.how}${f.imagery.owed?.pictures ? ` At least ${f.imagery.owed.pictures} pictures on the page${f.imagery.owed.lead ? ', one of them leading a screen' : ''}.` : ''}`);
  }
  if (plan.chosen) L.push(`\nChosen: frame ${plan.chosen.label}.`);
  else {
    const big = plan.scope === 'L' || plan.scope === 'XL';
    L.push('\nNext:');
    L.push(`  1. Fill in .ff/direction.json: the subject's facts (references/direction.md §2), and for each frame its position and device. Then node direction_check.mjs .ff/direction.json --scope ${plan.scope}`);
    if (big) L.push(`  2. Compose each sketch in ${sketches.join(', ') || '.ff/sketches/'} (fonts, tokens and kit are wired in). Then node sketch_board.mjs .ff/sketches/frame-*.html and choose by looking.`);
    L.push(`  ${big ? 3 : 2}. node start.mjs choose <${plan.frames.map((f) => f.label).join('|')}> --css <your styles folder>/ff-tokens.css   (fonts, palette and motion tokens to import)`);
    L.push(`  ${big ? 4 : 3}. node kit.mjs add <the chosen frame's parts> --to <public folder>, then build. Acquire imagery as the frame's plan says.`);
    L.push(`  ${big ? 5 : 4}. Finish: node gate.mjs   (it runs the checks that remain, and says what is missing)`);
    L.push('Plan: .ff/plan.json. Do not ask the user for what the plan already assumes; state the assumptions in the report.');
  }
  console.log(L.join('\n'));
}

function choose() {
  if (!fs.existsSync(PLAN)) die('no plan yet: run node start.mjs "<brief>" first', 1);
  const plan = JSON.parse(fs.readFileSync(PLAN, 'utf8'));
  const key = String(argv[1] || '').toUpperCase();
  const f = plan.frames.find((x) => x.label === key) || plan.frames[Number(key) - 1];
  if (!f) die(`no frame "${argv[1]}": choose one of ${plan.frames.map((x) => x.label).join(', ')}`);
  plan.chosen = { label: f.label, at: new Date().toISOString(), moments: f.kit.moments.map((k) => k.id), surfaces: f.kit.surfaces.map((k) => k.id), kit: [...f.kit.moments, ...f.kit.surfaces].map((k) => k.id), type: f.type, palette: f.palette.tokens, motion: f.motion.action, composition: f.composition || null, pictures: f.imagery.owed || null, refs: f.refs ? f.refs.selected.map((x) => x.id) : [] };
  const cssFile = opt('css');
  const body = `/* Form & Force tokens: frame ${f.label} (${f.lens.name} × ${f.structure.name}). Generated by start.mjs choose.
   Fonts: ${f.type.links.join('  ')}
   Type: ${f.type.use} */
${f.type.links.map((l) => `@import url("${l}");`).join('\n')}
:root {
${paletteCss(f.palette)}
  --font-display: ${f.type.stacks.display};
  --font-text: ${f.type.stacks.text};
  --font-mono: ${f.type.stacks.mono};
  color-scheme: ${hexToOklch(f.palette.tokens.ground).L < 0.5 ? 'dark' : 'light'};
}
${f.motion.css}
`;
  if (cssFile) { fs.mkdirSync(path.dirname(path.resolve(cssFile)), { recursive: true }); fs.writeFileSync(cssFile, body); plan.chosen.css = rel(path.resolve(cssFile)); }
  fs.writeFileSync(path.join(FF, 'tokens.css'), body);
  fs.writeFileSync(PLAN, JSON.stringify(plan, null, 2) + '\n');
  // Remember it, so the next project is dealt away from it.
  const hist = flag('no-history') ? ['--no-history'] : opt('history') ? ['--history', opt('history')] : [];
  // The direction file names the chosen frame too; its declared structure is recorded once it has one.
  const dirFile = path.join(FF, 'direction.json');
  let withDirection = [];
  try {
    const doc = JSON.parse(fs.readFileSync(dirFile, 'utf8'));
    doc.chosen = f.label;
    fs.writeFileSync(dirFile, JSON.stringify(doc, null, 2) + '\n');
    const df = (doc.frames || []).find((x) => x.label === f.label);
    if (df && df.signature) withDirection = ['--direction', dirFile];
  } catch { /* no direction file: the plan alone is recorded */ }
  const device = (() => { try { const d = JSON.parse(fs.readFileSync(dirFile, 'utf8')).frames.find((x) => x.label === f.label).device; return d && !d.startsWith('<') ? d : null; } catch { return null; } })();
  const rec = spawnSync(process.execPath, [path.join(HERE, 'deal.mjs'), 'record', '--frame', String(plan.frames.indexOf(f) + 1), '--device', device || `${f.lens.name} × ${f.structure.name} (${plan.site})`, '--type', [f.type.display, f.type.text].join(', '), '--palette', `${f.palette.strategy} ${f.palette.tokens.ground} ${f.palette.tokens.accent}`, '--motion', f.motion.action, ...withDirection, ...hist], { encoding: 'utf8' });
  console.log(`Chosen: frame ${f.label} · ${f.type.display} / ${f.type.text} · ${f.palette.strategy} · ${f.motion.action}`);
  console.log(`Tokens: ${cssFile ? rel(path.resolve(cssFile)) + ' and ' : ''}.ff/tokens.css (import it before your own styles; use var(--ff-ground) etc., never new hex values)`);
  console.log(`Kit: ${plan.chosen.kit.length ? `node kit.mjs add ${plan.chosen.kit.join(' ')} --to <public folder>` : 'none for this frame'}`);
  if (f.refs) {
    const remembered = rememberChoice(plan.chosen.refs, hist);
    console.log(`\n${f.refs.packet}`);
    if (remembered) console.log(`(${remembered})`);
  }
  if (rec.status !== 0) console.log(`(history not updated: ${(rec.stderr || rec.stdout).trim().split('\n')[0]})`);
  return 0;
}

function sites() {
  for (const [id, s] of Object.entries(SITES)) console.log(`${id.padEnd(13)} ${s.register.padEnd(11)} ${s.name}: ${s.expect[0]}`);
  return 0;
}

function main() {
  const cmd = argv[0];
  if (!cmd || cmd === '-h' || cmd === '--help') {
    const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
    console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    return cmd ? 0 : 2;
  }
  if (cmd === 'choose') return choose();
  if (cmd === 'sites') return sites();
  if (cmd === 'show') {
    if (!fs.existsSync(PLAN)) die('no plan yet', 1);
    const plan = JSON.parse(fs.readFileSync(PLAN, 'utf8'));
    if (flag('json')) console.log(JSON.stringify(plan, null, 2)); else printPlan(plan);
    return 0;
  }
  return startJob();
}

if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) process.exit(main());
