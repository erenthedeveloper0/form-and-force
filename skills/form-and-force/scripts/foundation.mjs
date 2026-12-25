#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The kit as the foundation of the page. Every section asks the kit for itself (F.O.R.C.E., sections.mjs), the pieces are looked
// at and read, the page is put together from the ones that were chosen, in the client's tokens and with the client's headings,
// and only then designed into something of its own. What became of each piece is measured on the built page, not reported.
//
//   plan      asks the kit once for the page and once for every section of .ff/copy.json; writes .ff/kit.json
//   look      draws the candidates in this site's own colours and typefaces, on one sheet: .ff/kit-look.jpg
//   open      prints a piece as it is written (its layout, its markup, what to take and what not to copy) and notes that it was read
//   check     holds the choices: a piece for each section or a reason, nothing twice, neighbours that differ, a budget kept
//   assemble  writes the first page from the chosen pieces: markup, styles, parts, licences. A beginning, full of sample text
//   section   the next section to make theirs: what you said you would change, its words, and its markup and styles as they are now
//   ledger    reads the built page: which pieces are in it, how far each was taken from the kit, what sample text is still there
//   ask       one section, outside a build: what in the kit could hold this?
//
// Usage (from the project folder):
//   node foundation.mjs plan [--json]                    keeps every choice already made
//   node foundation.mjs look [--rows <id,id>] [--each 3]
//   node foundation.mjs open <kit id…> [--css]           --css prints the whole stylesheet of the piece too
//   node foundation.mjs check [--json]
//   node foundation.mjs assemble --out <page.html | folder> [--as html|fragments] [--assets <folder>] [--force]
//   node foundation.mjs section [<id>] [--json]
//   node foundation.mjs ledger [--json]
//   node foundation.mjs ask "<what the section holds>" --as <kind: pricing, faq, team…> [--site <type>] [--register <r>] [--pictures <n>] [--json]
//
// In .ff/kit.json each section says: "take": a kit id | "bespoke" | "in:<another section>" | "project" (a component that is already here);
// "because": why this layout for this content; "change": what will be different when it is finished; "with": parts to add;
// "not": [{ "id", "why" }] for the pieces that fitted and were left. "page" says the same for what belongs to no one section.
//
// How far a piece was taken, from the share of its layout rules that is still in the page: raw (its sample text is still there),
// dressed (85% or more: our colours on their layout), adapted (half or more), recomposed (less than half), trace
// (under 12%: it was written again), bespoke. A bespoke section that began as a piece is reported with the piece's name.
// Exit codes: 0 holds, 1 something to answer, 2 bad input. The sheet needs Playwright; nothing else does. Node 18+.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PINNED, budgetOf, filled, said } from './concept.mjs';
import { LAYOUTS, faultsOf } from './composition.mjs';
import { projectLook, record, sourceFiles, sourceState } from './evidence.mjs';
import { fingerprint, loadIndex, query, recordRetrieval, recordVerdicts } from './force.mjs';
import { historyFile, loadHistory, projectId } from './history.mjs';
import { SHAPES, optionError, shapeError } from './input.mjs';
import { tidyCopy } from './ledger.mjs';
import { RELEVANT, grammarFor, kindOf, partsFor, retrieve } from './sections.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), SKILL = path.join(HERE, '..'), KIT = path.join(SKILL, 'assets', 'kit');
const list = (v) => (Array.isArray(v) ? v : []), uniq = (a) => [...new Set(a.filter(Boolean))];
const readJson = (f) => { try { const d = JSON.parse(fs.readFileSync(f, 'utf8')); return d && typeof d === 'object' && !Array.isArray(d) ? d : null; } catch { return null; } };
const writeJson = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, `${JSON.stringify(d, null, 2)}\n`); };
const LAYOUT = (e) => e && (e.kind === 'section' || e.kind === 'composition'), PART = (e) => e && ['moment', 'surface', 'treatment'].includes(e.kind);
export const IN = /^in:\s*(\S+)$/, SPECIAL = (t) => t === 'bespoke' || t === 'project' || IN.test(t || '');
// How far a piece has to be taken: the numbers of the ledger, in one place.
export const KEPT = { dressed: 0.85, adapted: 0.5, trace: 0.12 }, SHARE = { used: 0.6, dressed: 0.5 };

// ---- a kit page, taken apart ---------------------------------------------------------------
// Every layout of the kit is one file: demo tokens (data-ff-demo), the layout itself (data-ff-layout) and one <main>.
const PIECES = new Map();
export function pieceOf(id) {
  if (PIECES.has(id)) return PIECES.get(id);
  const e = loadIndex().byId[id]; if (!LAYOUT(e)) return null;
  const html = fs.readFileSync(path.join(SKILL, e.source), 'utf8'), attr = `data-ff-${e.kind}`, main = /<main\b([^>]*)>([\s\S]*?)<\/main>/i.exec(html);
  const css = [...html.matchAll(/<style([^>]*)>([\s\S]*?)<\/style>/gi)].filter((m) => !/data-ff-demo/.test(m[1])).map((m) => m[2]).join('\n');
  // A composition is its <main>; a section stands inside one.
  const root = e.kind === 'composition' ? { tag: 'main', attrs: main[1], inner: main[2] } : (() => { const m = new RegExp(`<(section|footer|header|article|nav)\\b([^>]*\\b${attr}="${id}"[^>]*)>([\\s\\S]*)</\\1>`, 'i').exec(main[2]); return { tag: m[1], attrs: m[2], inner: m[3] }; })();
  const note = (/<!--([\s\S]*?)-->/.exec(html) || [])[1] || '';
  const p = { id, e, attr, ...root, css: css.trim(), selector: `[${attr}="${id}"]`, origin: e.origin ? note.replace(/\s+/g, ' ').trim() : null };
  PIECES.set(id, p); return p;
}
const strip = (html) => html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
const plain = (t) => String(t || '').replace(/&(?:amp|nbsp|shy|thinsp);/g, ' ').replace(/&[a-z]+;|&#\d+;/gi, ' ').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// The sentences a piece came with: what is still on the finished page of these was never replaced.
export function samplesOf(id) {
  const p = pieceOf(id); if (!p) return [];
  const texts = [...strip(p.inner).split(/<\/?(?:p|h[1-6]|li|dt|dd|td|th|tr|figcaption|a|b|strong|small|span|em|i|label|button|div|section|time|br|text|tspan|title|desc|ul|ol|article|header|footer|nav|figure|img|summary|details|legend|option|input|cite|blockquote|q|sup|sub|svg|g|path)\b[^>]*>/i), ...[...p.inner.matchAll(/\balt="([^"]+)"/g)].map((m) => m[1])];
  return uniq(texts.map(plain).filter((t) => t.split(' ').length >= 4));
}

// ---- styles, as rules ---------------------------------------------------------------------------
// A small reader of (nested) CSS: every declaration with the selectors and at-rules it stands under. Good enough for the kit's own
// files and for a page's stylesheets; what it cannot read it skips.
export function rulesOf(css) {
  const out = [], stack = []; let buf = '', quote = null, depth = 0;
  const text = String(css || '').replace(/\/\*[\s\S]*?\*\//g, ' ');
  const flush = () => { const d = buf.trim(); buf = ''; const at = d.indexOf(':'); if (at > 0 && !d.startsWith('@') && stack.length) out.push({ path: [...stack], prop: d.slice(0, at).trim().toLowerCase(), value: d.slice(at + 1).trim().replace(/\s+/g, ' ') }); };
  for (const c of text) {
    if (quote) { buf += c; if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'") { quote = c; buf += c; continue; }
    if (c === '(') depth++; if (c === ')') depth = Math.max(0, depth - 1);
    if (depth) { buf += c; continue; }
    if (c === '{') { stack.push(buf.trim().replace(/\s+/g, ' ')); buf = ''; } else if (c === '}') { flush(); stack.pop(); } else if (c === ';') flush(); else buf += c;
  }
  return out;
}
// Rules every page has say nothing about where a layout came from.
const COMMON = /^(?:margin|padding|inset|gap):0$|^display:(?:block|grid|flex|inline-block|none|contents)$|^position:(?:relative|absolute|sticky)$|^(?:list-style|text-decoration|border|background|transition|animation|outline):none$|^(?:color|font):inherit$|^(?:width|height|max-width):(?:100%|auto|none)$|^min-(?:width|height):0$|^box-sizing:border-box$|^object-fit:cover$|^overflow:(?:clip|hidden)$|^color:var\(--ff-(?:ink|muted|ground)\)$|^flex-direction:column$|^grid-column:1 \/ -1$/;
export const signOf = (rules) => uniq(rules.map((r) => `${r.prop}:${r.value.replace(/\s*,\s*/g, ',').replace(/\s*!important$/, '')}`).filter((k) => !COMMON.test(k)));

// ---- the page's context ------------------------------------------------------------------------------
const PICTURE = /\.(?:jpe?g|png|webp|avif)$/i;
function contextOf(dir) {
  const ff = path.join(dir, '.ff'), plan = readJson(path.join(ff, 'plan.json')), copy = tidyCopy(readJson(path.join(ff, 'copy.json'))), brief = readJson(path.join(ff, 'brief.json'));
  return { ff, plan, copy, brief, kit: readJson(path.join(ff, 'kit.json')) };
}
function baseOf(plan) {
  const fp = plan.fingerprint || fingerprint(plan.brief, { site: plan.site, register: plan.register, scope: plan.scope, has: plan.has });
  return JSON.parse(JSON.stringify(fp));
}
const picturesOf = (plan) => (plan.constraints || []).includes('no-images') ? 0 : list(plan.has).some((h) => ['photo', 'object', 'video'].includes(h)) || list(plan.ownImages).length ? Math.max(12, list(plan.ownImages).length) : 0;
const recentOf = (args) => { const h = loadHistory(historyFile(args)), here = projectId(); return uniq(list(h.kits).filter((r) => r.project !== here).slice(-3).flatMap((r) => r.ids || [])); };

// ---- plan: one question for the page, one for each section ---------------------------------------------
export function planKit({ plan, copy, brief }, old = null, { recent = [] } = {}) {
  const base = baseOf(plan), rows = list(copy.sections).filter((r) => r && r.id), kept = new Map(list(old && old.sections).map((r) => [r.id, r])), pictures = picturesOf(plan), idea = brief && brief.idea ? brief.idea.line : '';
  const used = [], parts = [];
  // The signature is the page's own moment: it asks for what sets it off, in its own words.
  const sig = brief && brief.signature ? { id: 'signature', section: rows.some((r) => r.id === 'open') ? 'opening' : (rows[0] || {}).section, sees: brief.signature.moment, moves: `${brief.signature.moment} (${brief.signature.on})`, job: idea } : null;
  const global = query(base, { noCache: true }), index = loadIndex(), before = (old && old.page) || {};
  const page = {
    asks: ['references for the whole page', 'what sets the signature off', 'what the page needs that is no section: a menu, a pass between pages, a cursor, a grain'],
    candidates: global.selected.map((x) => ({ id: x.id, role: x.role, fit: x.fit, job: index.byId[x.id].job })),
    signature: sig ? partsFor(sig, { base, webgl: !!plan.webgl || ['pointer', 'gesture'].includes(brief.signature.on), pictures, recent }, 5).map((x) => ({ id: x.id, fit: x.fit, why: x.why })) : [],
    shared: [...index.entries.filter((e) => PART(e) && ['transition', 'loader', 'background', 'navigation'].includes((e.sections || [])[0]) && e.fits.includes(plan.site) && e.registers.includes(plan.register)).map((e) => e.id)].slice(0, 8),
    take: list(before.take), because: before.because || '', not: list(before.not),
  };
  const sections = rows.map((r, i) => {
    const was = kept.get(r.id) || {}, next = kept.get((rows[i + 1] || {}).id), around = [used[used.length - 1], next && !SPECIAL(next.take) ? next.take : null].filter(Boolean);
    const got = retrieve(r, { base, used, parts, beside: around, recent, pictures, webgl: !!plan.webgl });
    const chosen = was.take && !SPECIAL(was.take) ? was.take : null; if (chosen) used.push(chosen); else if (!was.take && got.candidates[0]) used.push(got.candidates[0].id); parts.push(...list(was.with));
    return { id: r.id, section: r.section, kind: kindOf(r.section), holds: got.shapes, candidates: got.candidates.map(({ id, fit, why, uses }) => ({ id, fit, why, ...(uses.length ? { uses } : {}) })), parts: got.parts.map(({ id, fit, why }) => ({ id, fit, why })), relevant: got.relevant,
      take: was.take || '', because: was.because || '', change: was.change || '', with: list(was.with), not: list(was.not) };
  });
  return { version: 1, at: new Date().toISOString(), page, sections, inspected: (old && old.inspected) || {} , ...(global ? { _global: global } : {}) };
}

// One section is free: the opening, or a loud one, that is made here from the start because it carries what the page is
// remembered for. It is not counted among those the kit could have carried.
const freeOne = (rows, loud, begun) => rows.find((r) => r.take === 'bespoke' && !begun.has(r.id) && (r.id === 'open' || loud.get(r.id) === 'loud'));

// ---- check: are the choices choices? -----------------------------------------------------------------------
export function checkKit(doc, { plan, copy }) {
  const out = [], fail = (where, rule, text) => out.push({ where, rule, level: 'fail', text }), warn = (where, rule, text) => out.push({ where, rule, level: 'warn', text });
  const index = loadIndex(), rows = list(doc && doc.sections), have = new Set(rows.map((r) => r.id)), words = list(copy && copy.sections).filter((r) => r && r.id), read = (doc && doc.inspected) || {}, big = plan.scope !== 'M';
  for (const r of words) if (!have.has(r.id)) fail(r.id, 'plan', 'is in the words and never asked the kit for anything: node foundation.mjs plan');
  const seen = new Map();
  for (const r of rows) {
    const rejected = new Map(list(r.not).filter(Boolean).map((x) => [x.id, x.why])), best = (r.candidates || [])[0], left = list(r.relevant).filter((id) => id !== r.take), t = r.take || '';
    if (!filled(t)) { fail(r.id, 'take', list(r.candidates).length ? `nothing chosen. The kit has ${r.candidates.slice(0, 3).map((c) => `${c.id} (${c.fit})`).join(', ')}; or "bespoke", with a reason` : 'nothing chosen. The kit has nothing for this: "bespoke", and say what it will be'); continue; }
    if (SPECIAL(t)) {
      if (IN.test(t) && (!have.has(IN.exec(t)[1]) || IN.exec(t)[1] === r.id)) { fail(r.id, 'take', `"${t}": there is no other section "${IN.exec(t)[1]}"`); continue; }
      if (!said(r.because, 5)) fail(r.id, 'because', t === 'bespoke' ? 'made from nothing: what will it be, and why can no piece of the kit begin it?' : t === 'project' ? 'which component of this project carries it, and where is it?' : 'how does the other section carry this one?');
      if (t === 'bespoke' && left.length) {
        const no = left.slice(0, 2).filter((id) => !said(rejected.get(id), 5)), unread = ![...left, ...(r.candidates || []).map((c) => c.id)].some((id) => read[id]);
        if (no.length) fail(r.id, 'ignored', `${no.join(' and ')} fit${no.length === 1 ? 's' : ''} this section well (${r.candidates.filter((c) => no.includes(c.id)).map((c) => `${c.fit}: ${c.why}`).join(' | ')}) and nothing says why not ("not")`);
        if (unread) fail(r.id, 'unread', `everything the kit has for it was turned down and none of it was read: node foundation.mjs open ${best.id}`);
      }
      continue;
    }
    const e = index.byId[t];
    if (!LAYOUT(e)) { fail(r.id, 'take', e ? `${t} is a ${e.kind}: it goes in "with", and the section stands on a layout` : `"${t}" is nothing in the kit: node force.mjs list --kind section`); continue; }
    if (!read[t]) fail(r.id, 'unread', `${t} was chosen and never read: node foundation.mjs open ${t}`);
    if (!said(r.because, 5)) fail(r.id, 'because', `why ${t} for this content? Say what in the content asks for it`);
    if (!said(r.change, 6)) fail(r.id, 'change', `what will be different when it is finished: what leads, how large, where it stands, what moves. ${t} as it is belongs to the kit`);
    if (seen.has(t)) fail(r.id, 'twice', `${t} is already ${seen.get(t)}: one layout, once`); seen.set(t, r.id);
    if (best && !list(r.candidates).some((c) => c.id === t)) warn(r.id, 'own-find', `${t} was not among the candidates; the best was ${best.id} (${best.fit}). That is allowed, and worth a second look`);
    else if (best && best.id !== t && best.fit - (r.candidates.find((c) => c.id === t) || {}).fit >= 15 && !said(rejected.get(best.id), 4)) fail(r.id, 'ignored', `${best.id} fits better (${best.fit}: ${best.why}): say why not, in "not"`);
    for (const id of list(r.with)) if (!PART(index.byId[id])) fail(r.id, 'with', index.byId[id] ? `${id} is a layout, not a part` : `"${id}" is nothing in the kit`);
  }
  for (const id of list(doc && doc.page && doc.page.take)) if (!PART(index.byId[id])) fail('page', 'take', index.byId[id] ? `${id} is a layout: it is taken by a section` : `"${id}" is nothing in the kit`);
  if (doc && doc.page && list(doc.page.take).length && !said(doc.page.because, 4)) fail('page', 'because', `what does the page need ${doc.page.take.join(', ')} for?`);
  // The kit is the foundation: where it has something that fits, most of the page stands on it.
  // Once the page has been put together, this is no longer asked of the choices but of the page (the ledger).
  const begun = new Set(list(plan.chosen && plan.chosen.layouts).map((x) => x.section)), own = big ? freeOne(rows, new Map(words.map((w) => [w.id, w.loud])), begun) : null, could = rows.filter((r) => r !== own && list(r.relevant).length && !IN.test(r.take || '') && r.take !== 'project'), does = could.filter((r) => LAYOUT(index.byId[r.take]) || begun.has(r.id));
  if (rows.every((r) => filled(r.take)) && could.length && does.length < Math.ceil(could.length * (big ? SHARE.used : 1)) && (big || !could.every((r) => list(r.not).length))) fail('page', 'foundation', `the kit fits ${could.length} of these sections and ${does.length} stand on it. Start from it (${Math.ceil(could.length * SHARE.used)} or more) and take it somewhere else, rather than starting from nothing: ${could.filter((r) => !does.includes(r)).map((r) => `${r.id} → ${r.relevant[0]}`).join(', ')}`);
  // Together: the same rules a composed page is held to (composition.mjs), over the pieces that were taken.
  if (big) {
    const loud = new Map(words.map((w) => [w.id, w.loud])), seq = rows.map((r) => ({ id: r.id, g: grammarFor(r.take) || {}, loud: loud.get(r.id), plain: ['navigation', 'footer'].includes(r.kind) || !grammarFor(r.take) }));
    for (const f of faultsOf(seq, { register: plan.register, media: picturesOf(plan) > 0 })) if (['twins', 'one-lead', 'centred', 'told'].includes(f.rule)) (f.rule === 'twins' && f.level === 'fail' ? fail : warn)(f.where.join(' + '), f.rule, `${f.text}. Take another piece for one of them, or say in "change" how it will stand differently`);
  }
  const moving = partsOf(doc), pins = moving.filter((id) => PINNED.has(id) || (index.byId[id].triggers || []).includes('scroll') && index.byId[id].level === 'sequence'), surfaces = moving.filter((id) => index.byId[id].kind === 'surface'), [nM, nS] = budgetOf(plan.register, plan.limits), asked = moving.filter((id) => index.byId[id].kind === 'moment' && index.byId[id].level !== 'component');
  if (pins.length > (plan.register === 'radical' ? 3 : 2)) fail('page', 'budget', `${pins.length} scenes that hold the screen while it scrolls (${pins.join(', ')}): two at most, or nobody remembers one`);
  if (asked.length > nM) fail('page', 'budget', `${asked.length} moving parts (${asked.join(', ')}) for ${plan.register} work, which carries ${nM}: keep the ones that serve the idea`);
  if (surfaces.length > Math.max(nS, 1) + (plan.webgl ? 1 : 0)) fail('page', 'budget', `${surfaces.length} drawn surfaces (${surfaces.join(', ')}): ${Math.max(nS, 1)} at most`);
  return out;
}
// The parts the page mounts: those its layouts bring, those that were added, and the page's own.
export function partsOf(doc) {
  const index = loadIndex();
  return uniq([...list(doc && doc.sections).flatMap((r) => [...((index.byId[r.take] || {}).uses || []), ...list(r.with)]), ...list(doc && doc.page && doc.page.take)]).filter((id) => PART(index.byId[id]));
}

// Those that have to be on the page and work: a part that went, with its section or on its own with a reason under "not", is not asked for.
export function wantedParts(doc) {
  const index = loadIndex(), out = new Set([...list(doc && doc.sections), (doc && doc.page) || {}].flatMap((r) => list(r.not)).filter((x) => x && said(x.why, 4)).map((x) => x.id));
  return partsOf(doc).filter((id) => index.byId[id].kind !== 'treatment' && !out.has(id));
}

// ---- assemble: the first page ---------------------------------------------------------------------------------
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const comment = (t) => String(t ?? '').replace(/--+>?/g, '—');
const REFS = /\b(id|for|aria-labelledby|aria-controls|aria-describedby|aria-owns|headers|list|popovertarget|commandfor|href|xlink:href|data-[\w-]+)="([^"]*)"/g;
// One piece, rewritten for one section of this page: its own selector, its own ids, the section's heading.
export function dress(id, row, { taken = new Set(), assets = 'assets' } = {}) {
  const p = pieceOf(id), notes = []; let { inner, attrs, css } = p, tag = p.tag; const kind = kindOf(row.section), open = row.id === 'open' || kind === 'opening';
  tag = kind === 'footer' ? 'footer' : kind === 'navigation' ? 'header' : tag === 'main' || tag === 'footer' || tag === 'header' ? 'section' : tag;
  css = css.split(p.selector).join(`[data-act="${row.id}"]`);
  // One heading of the first rank on a page, and it is the opening's.
  const has1 = /<h1\b/i.test(inner), turn = (a, b) => { inner = inner.replace(new RegExp(`<(/?)${a}\\b`, 'gi'), `<$1${b}`); css = css.replace(new RegExp(`(^|[\\s,>+~(&])${a}(?=[\\s,>+~):.\\[{]|$)`, 'gm'), `$1${b}`); };
  if (open && !has1 && (inner.match(/<h2\b/gi) || []).length === 1) turn('h2', 'h1'); else if (!open && has1) { if (/<h2\b/i.test(inner)) turn('h2', 'h3'); turn('h1', 'h2'); }
  // Two pieces may use one id.
  const ids = uniq([...inner.matchAll(/\bid="([^"]+)"/g), ...attrs.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])), clash = new Set(ids.filter((x) => taken.has(x)));
  if (clash.size) {
    const own = (x) => `${row.id}-${x}`, fix = (s) => s.replace(REFS, (m, a, v) => `${a}="${v.split(/(\s+)/).map((w) => (clash.has(w) ? own(w) : w.startsWith('#') && clash.has(w.slice(1)) ? `#${own(w.slice(1))}` : w)).join('')}"`);
    inner = fix(inner); attrs = fix(attrs); for (const x of clash) css = css.replace(new RegExp(`#${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`, 'g'), `#${own(x)}`); css = css.replace(/(\[(?:popovertarget|commandfor|for|aria-controls)=")([^"]+)(?=")/g, (m, b, x) => (clash.has(x) ? `${b}${own(x)}` : m));
  }
  for (const x of ids) taken.add(clash.has(x) ? `${row.id}-${x}` : x);
  // The words that are written already: the heading. The rest is content somebody has to place.
  if (filled(row.heading)) {
    let done = false;
    inner = inner.replace(/<h([12])\b([^>]*)>([\s\S]*?)<\/h\1>/i, (m, n, a, body) => { if (/data-ff|<a\b|<b\b|ff-said/.test(a + body)) { notes.push('its heading is built of pieces: set yours in them by hand'); done = true; return m; } done = true; return `<h${n}${a}>${esc(row.heading)}</h${n}>`; });
    if (!done && kind !== 'navigation') notes.push('it has no heading of its own: say where yours stands');
  }
  // A value the kit set for its own sample word or face says so beside it, and has to be set again here.
  for (const m of css.matchAll(/(--[\w-]+):\s*([^;]+);\s*\/\*\s*([^*]*\b(?:measure it|set it)\b[^*]*)\*\//g)) notes.push(`set ${m[1]} (${m[2].trim()} now): ${m[3].trim()}`);
  const pictures = uniq([...inner.matchAll(/\.\.\/placeholders\/([\w.-]+)/g)].map((m) => m[1]));
  inner = inner.replace(/(["'(\s,])\.\.\/placeholders\//g, `$1${assets}/kit/placeholders/`).replace(/<(img|image|source)\b(?=[^>]*\/kit\/placeholders\/)/gi, '<$1 data-ff-placeholder');
  attrs = attrs.replace(new RegExp(`\\s*\\b${p.attr}="${id}"`), '').replace(/\s+/g, ' ').trimEnd();
  return { tag, attrs, inner: inner.replace(/^\n+|\s+$/g, ''), css: css.trim(), pictures, notes, origin: p.origin, licence: p.e.origin ? p.e.origin.kit : null, uses: list(p.e.uses) };
}
const wordsNote = (row) => [row.lead && `lead: ${row.lead}`, ...list(row.body).map((b) => `text: ${b}`), row.action && `action: ${row.action}`, row.sees && `shows: ${row.sees}`, row.moves && `moves: ${row.moves}`].filter(Boolean).map((l) => `       ${comment(l)}`).join('\n');
function bare(row) {   // a section that begins with nothing: the words in order, and no layout to mistake for one
  const h = row.id === 'open' ? 'h1' : 'h2';
  return `  <${h}>${esc(row.heading || row.id)}</${h}>${row.lead ? `\n  <p>${esc(row.lead)}</p>` : ''}${list(row.body).length ? `\n  <ul>\n${list(row.body).map((b) => `    <li>${esc(b)}</li>`).join('\n')}\n  </ul>` : ''}${row.action ? `\n  <p><a href="#">${esc(row.action)}</a></p>` : ''}`;
}
export function assemble({ plan, copy, kit }, { assets = 'assets', tokens = null, head = '' } = {}) {
  const index = loadIndex(), rows = list(kit.sections), words = new Map(list(copy.sections).filter(Boolean).map((r) => [r.id, r])), taken = new Set(['main']), out = [], css = [], pictures = new Set(), licences = new Set();
  for (const r of rows) {
    const row = { ...(words.get(r.id) || {}), id: r.id, section: (words.get(r.id) || {}).section || r.section }, kind = kindOf(row.section);
    if (IN.test(r.take || '')) { out.push({ id: r.id, kind, inside: IN.exec(r.take)[1], html: null, words: wordsNote(row) }); continue; }
    if (SPECIAL(r.take) || !LAYOUT(index.byId[r.take])) { const tag = kind === 'footer' ? 'footer' : kind === 'navigation' ? 'header' : 'section'; out.push({ id: r.id, kind, from: r.take, tag, html: `<!-- ${r.id}: ${r.take === 'project' ? 'from this project' : 'made here'}. ${comment(r.because)} -->\n<${tag} data-act="${r.id}" data-from="${r.take}">\n${bare(row)}\n</${tag}>` }); continue; }
    const d = dress(r.take, row, { taken, assets }), extra = uniq(list(r.with)).map((id) => `       with ${id}: ${comment(index.byId[id].markup || index.byId[id].job)}`).join('\n');
    d.pictures.forEach((x) => pictures.add(x)); if (d.licence) licences.add(d.licence);
    out.push({ id: r.id, kind, from: r.take, tag: d.tag, notes: d.notes, html: `<!-- ${r.id}: begins as ${r.take}. To change: ${comment(r.change)}\n       Written for it${filled(row.heading) && !d.notes.some((n) => /\bheading\b/.test(n)) ? ' (its heading is set)' : ''}:\n${filled(row.heading) && d.notes.some((n) => /\bheading\b/.test(n)) ? `       heading: ${comment(row.heading)}\n` : ''}${wordsNote(row) || '       nothing more'}${extra ? `\n${extra}` : ''}${d.notes.length ? `\n       Note: ${d.notes.join('; ')}` : ''} -->\n<${d.tag} data-act="${r.id}" data-from="${r.take}"${d.attrs ? ` ${d.attrs.trim()}` : ''}>\n${d.inner}\n</${d.tag}>` });
    css.push({ id: r.id, from: r.take, text: `/* ---- ${r.id}: begins as ${r.take}${d.origin ? `. ${comment(d.origin).slice(0, 420)}` : ''} ---- */\n${d.css}` });
  }
  return { sections: out, css, pictures: [...pictures], licences: [...licences], parts: partsOf(kit), tokens, head, plan };
}
const BASE = `/* The page, begun from Form & Force's kit and owned by this project from here on: change it, cut it, rename it.
   Each block stands under its own section, [data-act="…"]. Colours, faces and motion come from the tokens file. */
html { background: var(--ff-ground); color: var(--ff-ink); font-family: var(--font-text); -webkit-text-size-adjust: 100%; }
body { margin: 0; }
.skip { position: absolute; left: 0; top: 0; z-index: 99; padding: 12px 16px; background: var(--ff-ink); color: var(--ff-ground); translate: 0 -110%; }
.skip:focus { translate: 0 0; }
`;
function pageHtml(a, { copy, css, cssFiles, kitHref, title, lang, links }) {
  const of = (k) => a.sections.filter((s) => s.html && s.kind === k).map((s) => s.html).join('\n\n'), inside = a.sections.filter((s) => s.inside).map((s) => `<!-- ${s.id} is carried by ${s.inside}. Its words:\n${s.words || '       (none)'} -->`).join('\n');
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(copy.is || '').replace(/"/g, '&quot;')}">
${links.map((l) => `<link rel="stylesheet" href="${l.replace(/&(?!amp;)/g, '&amp;')}">`).concat(cssFiles.map((f) => `<link rel="stylesheet" href="${f}">`)).join('\n')}
<link rel="stylesheet" href="${css}">${kitHref ? `\n<script src="${kitHref}/ff-kit.bundle.js" defer></script>` : ''}
</head>
<body>
<a class="skip" href="#main">Skip to the content</a>
${inside ? `${inside}\n` : ''}${of('navigation')}${of('navigation') ? '\n\n' : ''}<main id="main">
${a.sections.filter((s) => s.html && !['navigation', 'footer'].includes(s.kind)).map((s) => s.html).join('\n\n')}
</main>${of('footer') ? `\n\n${of('footer')}` : ''}
</body>
</html>
`;
}

// ---- the ledger: what became of each piece ----------------------------------------------------------------------
const STYLE = /\.(?:css|scss|sass|less)$/i, PAGE = /\.(?:html?|jsx|tsx|vue|svelte|astro|njk|liquid|hbs|ejs|twig|php|erb|mdx?|js|ts|mjs)$/i;
export function readBuild(dir) {
  const files = sourceFiles(dir).map((f) => ({ f, text: fs.readFileSync(f, 'utf8') })), pages = files.filter((x) => PAGE.test(x.f)), styles = files.filter((x) => STYLE.test(x.f)).map((x) => x.text).concat(pages.flatMap((x) => [...x.text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1])));
  const text = pages.map((x) => x.text).join('\n'), inline = [...text.matchAll(/\bstyle="([^"]+)"/g)].map((m) => `x{${m[1]}}`);
  return { text: strip(text), raw: text, words: ` ${plain(strip(text).replace(/<[^>]+>/g, ' '))} ${[...text.matchAll(/\balt="([^"]+)"/g)].map((m) => plain(m[1])).join(' ')} `, rules: rulesOf([...styles, ...inline].join('\n')) };
}
export function ledgerOf({ plan, copy, kit }, build) {
  const index = loadIndex(), rows = list(kit.sections), loud = new Map(list(copy && copy.sections).filter(Boolean).map((r) => [r.id, r.loud])), acts = (r) => r.path.map((p) => (/\[data-act="?([\w-]+)"?\]/.exec(p) || [])[1]).find(Boolean);
  const free = build.rules.filter((r) => !acts(r)), mounted = new Set([...build.raw.matchAll(/\bdata-ff="([\w-]+(?:\s+[\w-]+)*)"/g)].flatMap((m) => m[1].split(/\s+/)));
  const begun = new Map(list(plan && plan.chosen && plan.chosen.layouts).map((x) => [x.section, x.id]));
  const out = rows.map((r) => {
    const t = r.take || '', base = { id: r.id, section: r.section, take: t, ...(!LAYOUT(index.byId[t]) && begun.has(r.id) ? { began: begun.get(r.id) } : {}), relevant: list(r.relevant), read: !!((kit.inspected || {})[t]), rejected: list(r.not).filter((x) => x && filled(x.why)).length, parts: uniq([...((index.byId[t] || {}).uses || []), ...list(r.with)]).map((id) => ({ id, on: mounted.has(id) || new RegExp(`\\bff-${id}\\b`).test(build.raw) })) };
    const there = new RegExp(`data-act=["'{\`]+${r.id}\\b`).test(build.raw);
    if (IN.test(t)) return { ...base, level: 'inside', kept: null };
    if (!LAYOUT(index.byId[t])) return { ...base, level: there ? 'bespoke' : 'missing', kept: null };
    const was = signOf(rulesOf(pieceOf(t).css)), scoped = build.rules.filter((x) => acts(x) === r.id), now = new Set(signOf(scoped.length ? scoped : free)), same = was.filter((k) => now.has(k)).length, kept = was.length ? Math.round((same / was.length) * 100) / 100 : 0;
    const sample = samplesOf(t).filter((s) => build.words.includes(` ${s} `)), from = new RegExp(`data-from=["'{\`]+${t}\\b`).test(build.raw);
    const level = !there && !from ? 'missing' : sample.length ? 'raw' : kept >= KEPT.dressed ? 'dressed' : kept >= KEPT.adapted ? 'adapted' : kept >= KEPT.trace || base.parts.some((p) => p.on) ? 'recomposed' : 'trace';
    return { ...base, level, kept, sample: sample.slice(0, 4), samples: sample.length };
  });
  const issues = [], fail = (where, text) => issues.push({ where, level: 'fail', text }), warn = (where, text) => issues.push({ where, level: 'warn', text }), on = out.filter((r) => ['raw', 'dressed', 'adapted', 'recomposed'].includes(r.level)), dressed = out.filter((r) => r.level === 'dressed');
  for (const r of out) {
    if (r.level === 'missing') fail(r.id, `is not on the page: no element with data-act="${r.id}"`);
    if (r.level === 'raw') fail(r.id, `${r.samples} line(s) of ${r.take}'s sample text are still there: "${r.sample[0].slice(0, 60)}"`);
    if (r.level === 'trace') fail(r.id, `.ff/kit.json says it stands on ${r.take}, and ${Math.round(r.kept * 100)}% of that layout is on the page: it was written again, not built from the piece. Bring the piece back and change it where it stands (node foundation.mjs open ${r.take} --css), or say "bespoke" and why nothing in the kit would do`);
    for (const p of r.parts) if (!p.on && !['raw', 'missing'].includes(r.level) && list((rows.find((x) => x.id === r.id) || {}).with).includes(p.id)) fail(r.id, `${p.id} was added to it and is not on the page`);
  }
  for (const id of list(kit.page && kit.page.take)) if (!mounted.has(id) && !new RegExp(`\\bff-${id}\\b`).test(build.raw)) fail('page', `${id} was taken for the page and is not on it`);
  if (/data-ff-placeholder|\/kit\/placeholders\//.test(build.raw)) fail('page', `${(build.raw.match(/data-ff-placeholder/g) || ['']).length} of the kit's placeholder pictures are still on the page`);
  const key = out.filter((r) => r.level === 'dressed' && (r.id === 'open' || loud.get(r.id) === 'loud'));
  for (const r of key) fail(r.id, `is the kit's ${r.take} in our colours (${Math.round(r.kept * 100)}% of its rules unchanged), and it is one of the screens this site is remembered for: change what leads, the scale, where it stands`);
  const pieces = out.filter((r) => LAYOUT(index.byId[r.take])).length;
  if (dressed.length > Math.max(1, Math.floor(pieces * SHARE.dressed))) fail('page', `${dressed.length} of ${pieces} pieces are the kit's layouts in our colours (${dressed.map((r) => r.id).join(', ')}): the page would be taken for the kit's demo`);
  else for (const r of dressed) if (!key.includes(r)) warn(r.id, `${r.take} is almost as it came (${Math.round(r.kept * 100)}%): fine for a quiet section, if it is one`);
  const own = freeOne(out, loud, begun), could = out.filter((r) => r !== own && r.relevant.length && r.level !== 'inside' && r.take !== 'project'), does = could.filter((r) => on.includes(r));
  if (plan.scope !== 'M' && could.length && does.length < Math.ceil(could.length * SHARE.used)) fail('page', `the kit fits ${could.length} sections and ${does.length} are built on it; ${Math.ceil(could.length * SHARE.used)} is the least. ${could.some((r) => !does.includes(r) && r.began) ? `Written again: ${could.filter((r) => !does.includes(r) && r.began).map((r) => `${r.id} (began as ${r.began})`).join(', ')}. For those that lost by it, bring the piece back and put your idea into it where it stands: "take" it again, then node foundation.mjs open <id> --css` : `Made here: ${could.filter((r) => !does.includes(r)).map((r) => `${r.id} (${r.relevant[0]} fits)`).join(', ')}`}`);
  return { rows: out, issues, totals: { sections: out.length, asked: rows.length + 1, relevant: out.filter((r) => r.relevant.length).length, ...(own ? { own: own.id } : {}), read: Object.keys(kit.inspected || {}).length, integrated: on.length, modified: out.filter((r) => ['adapted', 'recomposed'].includes(r.level)).length, dressed: dressed.length, raw: out.filter((r) => r.level === 'raw').length, bespoke: out.filter((r) => r.level === 'bespoke' || r.level === 'trace').length, writtenAgain: out.filter((r) => r.level === 'trace' || (r.level === 'bespoke' && r.began)).length, rejected: out.reduce((a, r) => a + r.rejected, 0), parts: uniq(out.flatMap((r) => r.parts.filter((p) => p.on).map((p) => p.id)).concat(list(kit.page && kit.page.take).filter((id) => mounted.has(id)))) } };
}

// ---- one section at a time ------------------------------------------------------------------------------------------
// A page is changed where it stands. What a section is made of now, with the lines it is written on: whoever designs it has the code
// in front of them, and does not write the page a second time from memory.
export function elementIn(text, id) {
  const m = new RegExp(`<([A-Za-z][\\w.-]*)\\b(?:[^>"']|"[^"]*"|'[^']*')*?\\bdata-act=["'{\`]+${id}["'\`}]`).exec(text); if (!m) return null;
  const tags = new RegExp(`<(/?)${m[1].replace('.', '\\.')}\\b(?:[^>"']|"[^"]*"|'[^']*')*?(/?)>`, 'g'); tags.lastIndex = m.index; let depth = 0, t;
  while ((t = tags.exec(text))) { if (t[2] && !t[1]) { if (!depth) return [m.index, tags.lastIndex]; continue; } depth += t[1] ? -1 : 1; if (depth <= 0) return [m.index, tags.lastIndex]; }
  return [m.index, Math.min(text.length, m.index + 4000)];
}
export function rulesAt(css, id) {
  const out = [], own = new RegExp(`data-act=["']?${id}["']?\\]`); let depth = 0, from = 0, quote = null, head = '';
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (quote) { if (c === quote && css[i - 1] !== '\\') quote = null; continue; }
    if (c === '/' && css[i + 1] === '*') { const e = css.indexOf('*/', i + 2); i = e < 0 ? css.length : e + 1; if (!depth) from = i + 1; continue; }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === ';' && !depth) { from = i + 1; continue; }
    if (c === '{') { if (!depth) head = css.slice(from, i); depth++; } else if (c === '}') { depth = Math.max(0, depth - 1); if (!depth) { const body = css.slice(from, i + 1); if (own.test(head) || (head.trim().startsWith('@') && own.test(body))) out.push([from + body.length - body.trimStart().length, i + 1]); from = i + 1; } }
  }
  return out;
}
// The order the work is done in: the screen everybody sees, then the loud ones, then the rest, and what stands round the page last.
const WORK = (r, loud) => (r.id === 'open' ? 0 : ['navigation', 'footer'].includes(kindOf(r.section)) ? 4 : { loud: 1, mid: 2, quiet: 3 }[loud] ?? 2);
export function sectionNow(c, dir, id) {
  const { rows, issues } = ledgerOf(c, readBuild(dir)), words = new Map(list(c.copy.sections).filter(Boolean).map((r) => [r.id, r])), kit = new Map(list(c.kit.sections).map((r) => [r.id, r]));
  const at = (r) => WORK(r, (words.get(r.id) || {}).loud), open = rows.filter((r) => issues.some((i) => i.level === 'fail' && i.where === r.id)), order = [...rows].filter((r) => r.level !== 'inside').sort((a, b) => at(a) - at(b));
  const row = id ? rows.find((r) => r.id === id) : order.find((r) => open.includes(r)) || order.filter((r) => typeof r.kept === 'number').sort((a, b) => b.kept - a.kept)[0]; if (!row) return null;
  const files = sourceFiles(dir).map((f) => ({ f, text: fs.readFileSync(f, 'utf8') })), line = (text, i) => text.slice(0, i).split('\n').length, cut = (x, [a, b]) => ({ file: path.relative(dir, x.f), from: line(x.text, a), to: line(x.text, b), text: x.text.slice(a, b) });
  const markup = files.filter((x) => PAGE.test(x.f)).map((x) => { const at = elementIn(x.text, row.id); return at && cut(x, at); }).filter(Boolean)[0] || null;
  return { row, words: words.get(row.id) || {}, kit: kit.get(row.id) || {}, issues: issues.filter((i) => i.where === row.id), open: open.map((r) => r.id), markup, styles: files.filter((x) => STYLE.test(x.f)).flatMap((x) => rulesAt(x.text, row.id).map((at) => cut(x, at))) };
}

// ---- the command ---------------------------------------------------------------------------------------------------
const argv = process.argv.slice(2), flag = (n) => argv.includes(`--${n}`), opt = (n, d = null) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const die = (m, code = 2) => { console.error(`foundation: ${m}`); process.exit(code); };
const named = () => argv.slice(1).filter((a, i, all) => !a.startsWith('--') && !['--out', '--as', '--assets', '--rows', '--each', '--history'].includes(all[i - 1])).flatMap((x) => x.split(/[\s,]+/)).filter(Boolean);
function needs(c, what) {
  if (!c.plan || !c.plan.kitFirst) die(c.plan ? 'this build was not started from the kit: its plan has no kitFirst (start.mjs without --explore)' : 'no plan here: node start.mjs "<brief>", then node start.mjs brief', 1);
  if (what.includes('copy') && !(c.copy && list(c.copy.sections).length)) die('no sections yet: node copy.mjs init, and say what each one holds', 1);
  if (what.includes('kit') && !c.kit) die('the kit was not asked yet: node foundation.mjs plan', 1);
  const bent = (c.kit && shapeError(c.kit, SHAPES.kit)) || (c.copy && shapeError(c.copy, SHAPES.copy)); if (bent) die(`a file in .ff is bent: ${bent}`);
  return c;
}
const table = (issues) => issues.map((i) => `  ${i.level === 'fail' ? '!' : '?'} ${i.where}${i.rule ? ` [${i.rule}]` : ''}: ${i.text}`).join('\n');

function cmdPlan() {
  const c = needs(contextOf(process.cwd()), ['copy']), blank = list(c.copy.sections).filter((r) => r && !filled(r.sees) && !filled(r.job));
  if (blank.length) die(`the kit is asked with what a section holds, and ${blank.map((r) => r.id).join(', ')} say${blank.length === 1 ? 's' : ''} nothing yet (.ff/copy.json: job, sees, heading)`, 1);
  const doc = planKit(c, c.kit, { recent: recentOf(argv) }), global = doc._global; delete doc._global;
  writeJson(path.join(c.ff, 'kit.json'), doc);
  recordRetrieval(global, { frame: 'page', args: argv });
  record('kit plan', { sections: doc.sections.length, relevant: doc.sections.filter((r) => r.relevant.length).length, none: doc.sections.filter((r) => !r.relevant.length).map((r) => r.id) });
  if (flag('json')) { console.log(JSON.stringify(doc, null, 2)); return 0; }
  const L = [`THE KIT, ASKED ${doc.sections.length + 1} TIMES · ${c.plan.siteName || c.plan.site} · ${c.plan.register}. Fit is out of 100; from ${RELEVANT} a piece really fits, and leaving it needs a reason.`];
  L.push(`\npage        ${doc.page.candidates.map((x) => `${x.id} (${x.role} ${x.fit})`).join(' · ') || 'nothing for the whole page'}${doc.page.signature.length ? `\n  signature ${doc.page.signature.map((x) => `${x.id} ${x.fit}`).join(' · ')}` : ''}${doc.page.shared.length ? `\n  shared    ${doc.page.shared.join(' · ')}` : ''}`);
  for (const r of doc.sections) { L.push(`\n${r.id.padEnd(11)} ${r.kind || r.section || '?'}, holds ${r.holds.slice(0, 2).join(' or ')}${r.take ? `   → ${r.take}` : ''}`); for (const x of r.candidates) L.push(`  ${String(x.fit).padStart(3)} ${x.id.padEnd(26)} ${x.why}`); if (!r.candidates.length) L.push('      nothing in the kit holds this: it will be made here'); if (r.parts.length) L.push(`      parts: ${r.parts.map((x) => `${x.id} ${x.fit}`).join(' · ')}`); }
  L.push('\nNext: node foundation.mjs look   (the candidates in your colours, on one sheet), node foundation.mjs open <ids> for those you mean to use, then in .ff/kit.json "take", "because" and "change" for each section, and node foundation.mjs check.');
  console.log(L.join('\n')); return 0;
}

// One question outside a build: a section for a page that exists, or a look at what there is.
function cmdAsk() {
  const holds = argv.slice(1).filter((a, i, all) => !a.startsWith('--') && !String(all[i - 1] || '').startsWith('--')).join(' '), as = opt('as'); if (!holds) die('say what the section holds: node foundation.mjs ask "six questions with answers" --as faq');
  if (as && !kindOf(as)) die(`--as "${as}" is no kind of section the kit knows`);
  let base; try { base = fingerprint(holds, { site: opt('site'), register: opt('register'), scope: 'M' }); } catch (e) { die(e.message); }
  const got = retrieve({ id: 'one', section: as || '', sees: holds, moves: holds }, { base, used: [], parts: [], beside: [], recent: recentOf(argv), pictures: opt('pictures') === null ? null : Number(opt('pictures')), webgl: false });
  if (flag('json')) { console.log(JSON.stringify({ holds: got.shapes, relevant: got.relevant, candidates: got.candidates, parts: got.parts }, null, 2)); return got.candidates.length ? 0 : 1; }
  console.log([`It holds ${got.shapes.slice(0, 2).join(' or ')}. From ${RELEVANT} a piece really fits.`, ...got.candidates.map((c) => `  ${String(c.fit).padStart(3)} ${c.id.padEnd(26)} ${c.why}`), ...(got.candidates.length ? [] : ['  nothing in the kit holds this']), ...(got.parts.length ? [`  parts: ${got.parts.map((x) => `${x.id} ${x.fit}`).join(' · ')}`] : []), `Read one: node foundation.mjs open ${(got.candidates[0] || { id: '<id>' }).id}`].join('\n'));
  return got.candidates.length ? 0 : 1;
}

const tokensFile = (c) => { const own = c.plan.chosen && c.plan.chosen.css; return own && fs.existsSync(own) ? own : path.join(c.ff, 'tokens.css'); };
async function cmdLook() {
  const c = needs(contextOf(process.cwd()), ['copy', 'kit']), want = opt('rows') ? opt('rows').split(',') : null, each = Number(opt('each', 3)), words = new Map(list(c.copy.sections).map((r) => [r.id, r]));
  if (!(each >= 1 && each <= 4)) die('--each takes 1 to 4');
  const { launch, renderHtml, dataUri, SHEET_CSS, esc: safe, sleep } = await import('./browser.mjs'), joined = c.plan.frames[0].palette.joined ? projectLook(process.cwd()) : null;
  // A section that joins a page is drawn with the names that page has for its colours and faces.
  const tokens = `${joined ? `${joined.faces.join('\n')}\n:root {${[...joined.props].map(([k, v]) => ` ${k}: ${v};`).join('')} }\n` : ''}${fs.readFileSync(tokensFile(c), 'utf8')}`, links = [...(c.plan.frames[0].type.links || []), ...(joined ? joined.links : [])];
  const jobs = c.kit.sections.filter((r) => (want ? want.includes(r.id) : true)).flatMap((r) => uniq([SPECIAL(r.take) ? null : r.take, ...r.candidates.map((x) => x.id)]).filter((id) => pieceOf(id)).slice(0, each).map((id) => ({ row: r, id })));
  if (!jobs.length) die(want ? `no candidates for ${want.join(', ')}` : 'there are no candidates to look at', 1);
  const dir = path.join(c.ff, 'kit-look'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const browser = await launch('foundation'), queue = [...jobs];
  // Each piece where it lives, with this site's tokens over its sample ones and the section's own heading in it.
  const worker = async () => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    for (let j = queue.shift(); j; j = queue.shift()) {
      const e = pieceOf(j.id).e, h = (words.get(j.row.id) || {}).heading; j.file = path.join(dir, `${j.row.id}-${j.id}.jpg`);
      try {
        await page.goto(`file://${path.join(SKILL, e.source)}`, { waitUntil: 'load', timeout: 20000 });
        await page.evaluate(({ css, links: ls, h: text }) => { for (const l of ls) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: l })); document.querySelector('style[data-ff-demo]')?.append(' '); document.head.append(Object.assign(document.createElement('style'), { textContent: css })); document.querySelectorAll('.ff-credit').forEach((x) => x.remove()); const t = document.querySelector('main h1, main h2'); if (t && text && !t.querySelector('[data-ff], a, b, .ff-said')) t.textContent = text; }, { css: tokens, links, h: filled(h) ? h : null });
        await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => null); await sleep(500);
        await page.screenshot({ path: j.file, type: 'jpeg', quality: 72 });
      } catch (err) { j.file = null; j.error = err.message.split('\n')[0]; }
    }
    await page.close();
  };
  await Promise.all(Array.from({ length: Math.min(4, jobs.length) }, worker));
  const rows = c.kit.sections.filter((r) => jobs.some((j) => j.row.id === r.id)), out = path.join(c.ff, 'kit-look.jpg');
  await renderHtml(browser, `<!doctype html><meta charset="utf-8"><style>${SHEET_CSS} body{width:${each * 560 + 200}px} .r{display:flex;gap:14px;margin:0 0 22px;align-items:flex-start} .r>b{width:150px;flex:none;font:600 17px/1.3 system-ui} .r figure{margin:0;width:540px} .r img{width:540px;display:block;outline:1px solid #8886} .r figcaption{font:14px/1.4 system-ui;padding:5px 0}</style><h1>The kit in this site's colours. The words in it are samples.</h1>${rows.map((r) => `<div class="r"><b>${safe(r.id)}${r.kind && r.kind !== r.id ? `<br>${safe(r.kind)}` : ''}</b>${jobs.filter((j) => j.row.id === r.id).map((j) => `<figure>${j.file ? `<img src="${dataUri(j.file)}">` : `<p>${safe(j.error || '')}</p>`}<figcaption>${safe(j.id)} · ${(r.candidates.find((x) => x.id === j.id) || {}).fit ?? ''}</figcaption></figure>`).join('')}</div>`).join('')}`, out);
  await browser.close();
  const doc = c.kit; doc.looked = { at: new Date().toISOString(), pieces: jobs.length }; writeJson(path.join(c.ff, 'kit.json'), doc);
  record('kit look', { pieces: jobs.length, rows: rows.length, file: out });
  console.log(`${jobs.length} pieces for ${rows.length} sections, in this site's colours: ${path.relative(process.cwd(), out)}\nLook at it. Then read the ones you mean to use: node foundation.mjs open ${uniq(rows.map((r) => (SPECIAL(r.take) ? null : r.take) || (r.candidates[0] || {}).id)).slice(0, 4).join(' ')} …`);
  return 0;
}

function cmdOpen() {
  const ids = named(), index = loadIndex(), c = contextOf(process.cwd()); if (!ids.length) die('name the pieces to read: node foundation.mjs open strips-that-open');
  for (const id of ids) if (!index.byId[id]) die(`"${id}" is nothing in the kit: node force.mjs list`);
  const L = [];
  for (const id of ids) {
    const e = index.byId[id], g = LAYOUTS.find((l) => l.kit === id);
    L.push(`${'='.repeat(6)} ${id}: ${e.name} (${e.kind})`, `Take       ${e.principle}`, `Adapt      ${e.adapt}`, `Not yours  ${e.dontCopy}`, ...(e.needs ? [`Needs      ${e.needs}`] : []), ...(g ? [`Falls flat ${g.trap}`] : []), `Phone      ${e.narrow}`, ...(list(e.uses).length ? [`Brings     ${e.uses.join(', ')}`] : []));
    const p = pieceOf(id);
    if (p) { const css = p.css.replace(/\n\s*\n/g, '\n'), short = (t, n) => (t.length > n ? `${t.slice(0, n)}\n  … (${t.length - n} more characters: ${flag('css') ? path.join(SKILL, e.source) : `node foundation.mjs open ${id} --css`})` : t); L.push(`\n<${p.tag}${p.attrs}>${short(p.inner.replace(/(\sd|\spoints)="[^"]{120,}"/g, '$1="…"'), 2600)}</${p.tag}>`, `\n${short(css, flag('css') ? 20000 : 2600)}`); }
    else if (PART(e)) L.push(`Mount      ${e.markup || e.source}`, `Reduced    ${e.reduced}`, `Source     ${e.source}   (node kit.mjs show ${id})`);
    else L.push(`Source     ${e.source}   (a whole page that puts its pieces together: open it in a browser)`);
    L.push('');
  }
  console.log(L.join('\n'));
  if (c.kit) { c.kit.inspected ||= {}; for (const id of ids) c.kit.inspected[id] = new Date().toISOString(); writeJson(path.join(c.ff, 'kit.json'), c.kit); }
  return 0;
}

function cmdCheck() {
  const c = needs(contextOf(process.cwd()), ['copy', 'kit']), issues = checkKit(c.kit, c), fails = issues.filter((i) => i.level === 'fail'), index = loadIndex(), on = c.kit.sections.filter((r) => LAYOUT(index.byId[r.take]));
  record('kit choice', { pass: !fails.length, failures: fails.length, on: on.length, bespoke: c.kit.sections.filter((r) => r.take === 'bespoke').map((r) => r.id) });
  if (flag('json')) console.log(JSON.stringify({ status: fails.length ? 'FAIL' : 'PASS', issues }, null, 2));
  else console.log(fails.length ? `THE FOUNDATION: not yet. ${fails.length} thing(s) to answer:\n${table(issues)}` : `THE FOUNDATION: holds. ${on.length} of ${c.kit.sections.length} sections begin from the kit${on.length ? ` (${on.map((r) => `${r.id} ${r.take}`).join(', ')})` : ''}.${issues.length ? `\n${table(issues)}` : ''}\nNext: node foundation.mjs assemble --out <page>`);
  return fails.length ? 1 : 0;
}

function cmdAssemble() {
  const c = needs(contextOf(process.cwd()), ['copy', 'kit']), out = opt('out'), as = opt('as', 'html'); if (!out) die('say where the page goes: --out index.html, or --as fragments --out src/sections');
  if (!['html', 'fragments'].includes(as)) die('--as takes html (one page) or fragments (one file for each section, to move into components)');
  const wrong = checkKit(c.kit, c).filter((i) => i.level === 'fail'); if (wrong.length) die(`the choices do not hold yet (node foundation.mjs check):\n${table(wrong.slice(0, 6))}`, 1);
  const file = path.resolve(out), folder = as === 'html' ? path.dirname(file) : file, assets = path.resolve(opt('assets') || (fs.existsSync('public') ? 'public' : as === 'html' ? path.join(folder, 'assets') : 'assets'));
  if (as === 'html' && !/\.html?$/i.test(file)) die('--out names a page (index.html); for a folder of pieces add --as fragments');
  if (fs.existsSync(file) && as === 'html' && !flag('force')) die(`${path.relative(process.cwd(), file)} is there already. --force writes over it; or give another name and move the sections across`, 1);
  const web = (p) => { const r = path.relative(as === 'html' ? folder : path.dirname(assets), p).split(path.sep).join('/'), pub = path.relative(path.resolve('public'), p); return fs.existsSync('public') && !pub.startsWith('..') ? `/${pub.split(path.sep).join('/')}` : r; };
  const a = assemble(c, { assets: web(assets) }), run = [];
  fs.mkdirSync(assets, { recursive: true });
  const kitDir = path.join(assets, 'ff-kit'), parts = a.parts.filter((id) => loadIndex().byId[id].kind !== 'treatment');
  if (parts.length) { const k = spawnSync(process.execPath, [path.join(HERE, 'kit.mjs'), 'add', ...parts, '--to', kitDir], { encoding: 'utf8' }); if (k.status !== 0) die(`kit.mjs add: ${(k.stderr || k.stdout).trim().split('\n')[0]}`); run.push(`parts: ${parts.join(', ')}`); }
  else { fs.mkdirSync(kitDir, { recursive: true }); fs.copyFileSync(path.join(KIT, 'ff-kit.css'), path.join(kitDir, 'ff-kit.css')); }
  for (const l of a.licences) { fs.mkdirSync(path.join(kitDir, 'licenses'), { recursive: true }); fs.copyFileSync(path.join(KIT, 'licenses', `${l}.txt`), path.join(kitDir, 'licenses', `${l}.txt`)); }
  if (a.pictures.length) { const to = path.join(assets, 'kit', 'placeholders'); fs.mkdirSync(to, { recursive: true }); for (const p of a.pictures) fs.copyFileSync(path.join(KIT, 'placeholders', p), path.join(to, p)); }
  // The tokens stand beside the page. Their typefaces are named from where the file stands.
  let tokens = c.plan.chosen && c.plan.chosen.css && fs.existsSync(c.plan.chosen.css) ? path.resolve(c.plan.chosen.css) : null;
  if (!tokens) { tokens = path.join(assets, 'ff-tokens.css'); fs.writeFileSync(tokens, fs.readFileSync(path.join(c.ff, 'tokens.css'), 'utf8').replace(/url\("(?!https?:|\/|data:)([^"]+)"\)/g, (m, u) => `url("${path.relative(assets, path.resolve(c.ff, u)).split(path.sep).join('/')}")`)); c.plan.chosen.css = path.relative(process.cwd(), tokens); }
  const links = c.plan.chosen && c.plan.chosen.fonts ? [] : c.plan.frames[0].type.links || [], name = (((readJson(path.join(c.ff, 'direction.json')) || {}).subject || {}).brand || {}).name, title = (name && name.text) || c.plan.siteName;
  if (as === 'html') {
    const css = path.join(assets, 'site.css'); fs.writeFileSync(css, `${BASE}\n${a.css.map((x) => x.text).join('\n\n')}\n`);
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(file, pageHtml(a, { copy: c.copy, css: web(css), cssFiles: [web(tokens), `${web(kitDir)}/ff-kit.css`], kitHref: parts.length ? web(kitDir) : null, title, lang: c.plan.language || 'en', links }));
    run.unshift(`page: ${path.relative(process.cwd(), file)}, styles: ${path.relative(process.cwd(), css)}, tokens: ${path.relative(process.cwd(), tokens)}`);
  } else {
    fs.mkdirSync(folder, { recursive: true }); 
    // A section that joins a page brings no rules for the page: its ground, ink and face stand on the section itself.
    const joins = !!(c.plan.frames[0].palette || {}).joined; if (joins) for (const x of a.css) x.text = `[data-act="${x.id}"] { background: var(--ff-ground); color: var(--ff-ink); font-family: var(--font-text); }\n${x.text}`; else fs.writeFileSync(path.join(folder, 'base.css'), BASE);
    for (const s of a.sections) if (s.html) fs.writeFileSync(path.join(folder, `${s.id}.html`), `${s.html}\n`);
    for (const x of a.css) fs.writeFileSync(path.join(folder, `${x.id}.css`), `${x.text}\n`);
    run.unshift(`${a.sections.filter((s) => s.html).length} sections in ${path.relative(process.cwd(), folder)}, one .html and one .css each: move each into a component, keep data-act and data-from on its root, then delete the folder (references/kit.md §10)`);
  }
  const index = loadIndex(); c.plan.chosen = { ...c.plan.chosen, moments: a.parts.filter((id) => index.byId[id].kind === 'moment'), surfaces: a.parts.filter((id) => index.byId[id].kind === 'surface'), kit: a.parts.filter((id) => index.byId[id].kind !== 'treatment'), layouts: c.kit.sections.filter((r) => LAYOUT(index.byId[r.take])).map((r) => ({ section: r.id, id: r.take })) };
  writeJson(path.join(c.ff, 'plan.json'), c.plan);
  remember(c.plan.chosen.layouts.map((x) => x.id));
  record('kit assemble', { as, sections: a.sections.length, layouts: c.plan.chosen.layouts.length, parts: a.parts, page: path.relative(process.cwd(), file) });
  console.log(`ASSEMBLED: ${c.plan.chosen.layouts.length} of ${a.sections.length} sections from the kit.\n  ${run.join('\n  ')}${a.pictures.length ? `\n  ${a.pictures.length} placeholder pictures, marked data-ff-placeholder: each is replaced or taken out before the page is finished` : ''}`);
  for (const s of a.sections.filter((x) => (x.notes || []).length)) console.log(`  ${s.id}: ${s.notes.join('; ')}`);
  console.log(`This is the beginning, not the page: the layouts are the kit's and most of the text is sample. Now make it this client's (references/foundation.md §4), one section at a time and where it stands: change these files, never write the page again beside them. A page written again has left the kit behind, and the gate says so.
Next: node foundation.mjs section   (the opening first: what you said you would change, its words, and its markup and styles with their lines)`);
  return 0;
}

function cmdSection() {
  const c = needs(contextOf(process.cwd()), ['copy', 'kit']), id = argv.slice(1).find((a) => !a.startsWith('--')), s = sectionNow(c, process.cwd(), id); if (!s) die(id ? `"${id}" is no section of .ff/kit.json: ${list(c.kit.sections).map((r) => r.id).join(', ')}` : 'no section of this page came from the kit', 1);
  if (flag('json')) { console.log(JSON.stringify(s, null, 2)); return 0; }
  const { row, words: w, kit: k } = s, show = (x, what) => `---- ${what}: ${x.file}:${x.from}-${x.to} ----\n${x.text}`, say = (n, v) => (filled(v) ? `  ${n.padEnd(8)} ${v}` : null);
  const L = [`${row.id.toUpperCase()} · ${row.section || ''}${w.loud ? `, ${w.loud}` : ''} · ${/^(?:bespoke|project)$/.test(row.take) || !row.take ? row.take || 'nothing taken' : `began as ${row.take}`}${row.kept === null ? '' : `, ${Math.round(row.kept * 100)}% as it came`} · ${row.level}`,
    say('change', k.change), say('job', w.job), say('leads', w.leads), say('moves', w.moves), say('heading', w.heading), say('lead', w.lead), ...list(w.body).filter(filled).map((b, i) => say(i ? '' : 'body', b))].filter(Boolean);
  if (s.issues.length) L.push('', table(s.issues));
  if (row.level !== 'missing' && s.markup) L.push('', show(s.markup, 'markup')); else L.push('', `No element on the page has data-act="${row.id}".`);
  for (const x of s.styles) L.push('', show(x, 'styles'));
  const rest = s.open.filter((x) => x !== row.id);
  L.push('', `Change these lines where they are: what leads, how large, the line it stands on, the crop, the order, what a visitor does. Keep data-act and data-from.${rest.length ? ` Still open after this: ${rest.join(', ')}.` : ''}`, 'Then node foundation.mjs section again.');
  console.log(L.join('\n')); return 0;
}
function remember(ids) {
  if (argv.includes('--no-history')) return; const file = historyFile(argv), h = loadHistory(file), here = projectId();
  h.kits = [...list(h.kits).filter((r) => r.project !== here), { project: here, at: new Date().toISOString().slice(0, 10), ids }].slice(-30);
  try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, `${JSON.stringify(h, null, 1)}\n`); } catch { /* remembered next time */ }
}

export function runLedger(dir = process.cwd()) {
  const c = contextOf(dir); if (!c.plan || !c.kit) return null;
  return ledgerOf(c, readBuild(dir));
}
function cmdLedger() {
  const c = needs(contextOf(process.cwd()), ['copy', 'kit']), { rows, issues, totals } = ledgerOf(c, readBuild(process.cwd())), fails = issues.filter((i) => i.level === 'fail'), file = path.join(c.ff, 'kit-use.json');
  writeJson(file, { version: 1, at: new Date().toISOString(), source: sourceState(process.cwd()).digest, rows, totals, issues });
  record('kit use', { pass: !fails.length, failures: fails.length, ...totals, file });
  // The engine learns from what pages do with its answers: a layout that was changed, one that only wore our colours, one that was read and left.
  if (!totals.raw && !rows.some((r) => r.level === 'missing')) recordVerdicts([...rows.filter((r) => ['adapted', 'recomposed', 'dressed'].includes(r.level)).map((r) => ({ id: r.take, verdict: r.level === 'dressed' ? 'used' : 'adapted' })), ...list(c.kit.sections).flatMap((r) => list(r.not).filter((x) => x && filled(x.why) && loadIndex().byId[x.id]).map((x) => ({ id: x.id, verdict: 'unused', note: String(x.why).slice(0, 160) }))).filter((x) => !rows.some((r) => r.take === x.id))], { args: argv });
  if (flag('json')) { console.log(JSON.stringify({ status: fails.length ? 'FAIL' : 'PASS', rows, totals, issues }, null, 2)); return fails.length ? 1 : 0; }
  const L = [`KIT USE · ${totals.integrated} of ${totals.sections} sections are built on the kit (${totals.modified} changed, ${totals.dressed} only dressed, ${totals.raw} still with sample text), ${totals.bespoke} made here${totals.writtenAgain ? ` (${totals.writtenAgain} of them began as a piece and were written again)` : ''} · asked ${totals.asked} times, ${totals.relevant} sections had a piece that fits, ${totals.read} pieces read, ${totals.rejected} turned down with a reason`];
  for (const r of rows) L.push(`  ${r.id.padEnd(11)} ${r.level.padEnd(11)} ${(r.kept === null ? '' : `${Math.round(r.kept * 100)}% as it came`).padEnd(17)} ${r.take}${r.began ? `, began as ${r.began}` : ''}${r.parts.length ? `  + ${r.parts.map((p) => `${p.id}${p.on ? '' : ' (not on the page)'}`).join(', ')}` : ''}`);
  if (issues.length) L.push('', table(issues));
  L.push(fails.length ? `KIT USE: not yet, ${fails.length} thing(s) to do` : 'KIT USE: holds'); console.log(L.join('\n'));
  return fails.length ? 1 : 0;
}

if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) {
  const cmd = argv[0], wrong = optionError(argv, { values: ['out', 'as', 'assets', 'rows', 'each', 'history', 'site', 'register', 'pictures'], flags: ['json', 'css', 'force', 'no-history'] });
  if (!cmd || ['-h', '--help', 'help'].includes(cmd)) { const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2); console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(cmd ? 0 : 2); }
  if (wrong) die(wrong);
  const run = { plan: cmdPlan, look: cmdLook, open: cmdOpen, check: cmdCheck, assemble: cmdAssemble, section: cmdSection, ledger: cmdLedger, ask: cmdAsk }[cmd]; if (!run) die(`"${cmd}" is not a command. See --help.`);
  process.exit(await run());
}
