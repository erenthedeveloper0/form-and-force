// SPDX-License-Identifier: MIT
// The rules of a composed section (references/composition.md §14): what shape its content has, which layouts satisfy that
// shape, how alike two sections stand, and what is wrong with a page's sections as a sequence. The same rules read a plan
// (.ff/layout.json) and a built page (SECTION_FACTS, measured in a browser). compose.mjs is the command; gate.mjs asks it.
// Data: grammar.json.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { filled } from './concept.mjs';
import { rng } from './propose.mjs';

export const GRAMMAR = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'grammar.json'), 'utf8'));
export const PROPS = Object.keys(GRAMMAR.properties), SHAPES = Object.keys(GRAMMAR.shapes), LAYOUTS = GRAMMAR.layouts;
export const layoutOf = (id) => LAYOUTS.find((l) => l.id === id) || null;
export const OPENINGS = GRAMMAR.openings, openingOf = (id) => OPENINGS.find((o) => o.id === id) || null;
const list = (v) => (Array.isArray(v) ? v : []), words = (t) => (String(t || '').match(/[\p{L}\p{N}]+(?:['’.,-][\p{L}\p{N}]+)*/gu) || []).length;

// ---- the grammar --------------------------------------------------------------------------
export const grammarOf = (row) => ({ ...((layoutOf(row.take) || {}).grammar || {}), ...Object.fromEntries(Object.entries(row.grammar || {}).filter(([, v]) => filled(v))) });
// The forces that are away from neutral (composition.md §1). A layout with fewer than two is a template, whatever is in it.
export const forcesOf = (g) => PROPS.filter((p) => g[p] && GRAMMAR.properties[p].neutral && !GRAMMAR.properties[p].neutral.includes(g[p]));
// How alike two sections stand, 0 to 1, over what is known of both. What leads and where weigh more than the gaps.
const WEIGH = { lead: 2, weight: 1.5, words: 1.5, edge: 0.6 };
export function likeness(a, b) {
  let same = 0, all = 0; for (const p of PROPS) if (a[p] && b[p]) { const w = WEIGH[p] || 1; all += w; if (a[p] === b[p]) same += w; }
  return all ? same / all : 0;
}
export const ALIKE = 0.7;
const sayAs = (g) => ['lead', 'weight', 'line', 'reads'].filter((p) => g[p]).map((p) => g[p]).join(', ');

// ---- what the content is, as a thing --------------------------------------------------------
// row: { section, heading, lead, body: [], sees, job, dominant }. Returns [{ shape, points, why }], best first. A guess with its
// reason: the person or agent who knows the content has the last word ("is" in .ff/layout.json).
export function shapesOf(row) {
  const items = list(row.body).filter(filled), text = [row.heading, row.lead, ...items].filter(filled).join('. '), all = [text, row.sees, row.job, row.dominant].filter(filled).join('. '), n = words(text), short = items.length && items.reduce((s, x) => s + words(x), 0) / items.length <= 12;
  const p = Object.fromEntries(SHAPES.map((s) => [s, { shape: s, points: 0, why: [] }])), add = (s, k, why) => { p[s].points += k; p[s].why.push(why); };
  for (const [id, s] of Object.entries(GRAMMAR.shapes)) {
    if (row.section && s.sections.includes(row.section)) add(id, 3, `a "${row.section}" section`);
    const m = s.rx && new RegExp(s.rx, 'iu').exec(all); if (m) add(id, 2, `says "${m[0].trim().slice(0, 40)}"`);
  }
  if (items.length >= 3 && short) add('equals', items.length >= 4 ? 3 : 2, `${items.length} short items`);
  if (items.length >= 7 && short) add('archive', 1, `${items.length} items`);
  if (n >= 140) add('argument', 3, `${n} words`);
  if (n && n <= 30 && items.length < 2) add('claim', 1, `${n} words`);   // weak: every good draft is short
  const many = /\b(?:\d{1,3}|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty)\s+(?!of\b|years?\b|days?\b|hours?\b|weeks?\b|minutes?\b|per\b)\p{L}{3,}s\b/iu.exec(`${row.dominant || ''}. ${row.sees || ''}`); if (many) { add('archive', 2, `shows "${many[0]}"`); add('equals', 1, `shows "${many[0]}"`); }
  if ([row.heading, row.dominant].some((t) => /\d/.test(String(t || '').split(/\s+/).slice(0, 4).join(' '))) && n <= 60) add('figure', many ? 1 : 2, 'a number leads');
  const run = String(row.dominant || row.sees || '').replace(/[.!?]$/, '').split(/\s*,\s*|\s+and\s+/).filter(Boolean); if (run.length >= 4 && run.every((x) => words(x) <= 3)) add('equals', 3, `${run.length} names in a row`);
  const out = Object.values(p).filter((x) => x.points).sort((a, b) => b.points - a.points).map((x) => ({ ...x, why: x.why.join(', ') }));
  return out.length ? out : [{ shape: 'claim', points: 0, why: 'nothing in the words says otherwise' }];
}

// ---- three layouts for it ---------------------------------------------------------------------
// c: { shapes: [ids, best first], register, loud, words, items, pictures (null: not known), beside: [grammars of the neighbours],
//      used: [ids on this page], recent: [ids of other projects], not: [ids], seed }
// What cannot hold the content is left out; what is left is ranked by fit, away from the neighbours and from recent work, and the
// three are far from each other. The seed settles only what is close.
export function offersFor(c, n = 3) {
  const rand = rng(`compose:${c.seed ?? 'ff'}`), out = [], shapes = list(c.shapes), quiet = c.register === 'quiet' || c.register === 'composed';
  const scored = LAYOUTS.map((l) => {
    const jitter = rand(), at = shapes.findIndex((s) => l.shapes.includes(s)), need = l.needs || {};
    if (at < 0 || list(c.not).includes(l.id)) return null;
    if (c.pictures != null && need.pictures > c.pictures) return null;
    if (c.items && need.items && (c.items < need.items[0] || c.items > need.items[1])) return null;
    if (c.words && l.room && c.words > l.room * 1.25) return null;
    if (quiet && c.register === 'quiet' && !l.loud.some((x) => x !== 'loud')) return null;
    let s = 10 - at * 3.5 + (l.shapes[0] === shapes[at] ? 1.5 : 0) + (l.kit ? 0.5 : 0);
    if (c.loud) s += l.loud.includes(c.loud) ? 2 : -2.5;
    s -= Math.max(0, ...list(c.beside).filter(Boolean).map((g) => likeness(g, l.grammar))) * 6;
    if (list(c.used).includes(l.id)) s -= 5; if (list(c.recent).includes(l.id)) s -= 2;
    return { l, s: s + jitter * 1.5 };
  }).filter(Boolean);
  while (out.length < n && scored.length) {
    scored.sort((a, b) => (b.s - Math.max(0, ...out.map((o) => likeness(o.grammar, b.l.grammar))) * 5) - (a.s - Math.max(0, ...out.map((o) => likeness(o.grammar, a.l.grammar))) * 5));
    out.push(scored.shift().l);
  }
  return out;
}

// ---- three openings ---------------------------------------------------------------------------
// c: { site, has: [what there is to show, or null: not known], register, used: [ids of recent projects, latest last], not: [ids], seed }
// An opening is a reason first ("when") and a composition second. What needs material there is none of is left out; the two that
// every page of a category opens with are offered last, and only with their question.
export function openingsFor(c, n = 3) {
  const rand = rng(`openings:${c.seed ?? 'ff'}`), out = [], used = list(c.used);
  const scored = OPENINGS.map((o) => {
    const jitter = rand(); if (list(c.not).includes(o.id)) return null;
    if (c.has && !o.has.some((h) => h === 'words' || c.has.includes(h))) return null;
    const ago = used.length - used.lastIndexOf(o.id);
    let s = (c.site ? (o.sites.includes(c.site) ? 6 - o.sites.indexOf(c.site) * 0.4 : -3) : 2) + (c.has && o.has.some((h) => h !== 'words' && c.has.includes(h)) ? 1.5 : 0) + (o.kit ? 0.5 : 0);
    if (o.stock) s -= 6; if (used.includes(o.id)) s -= 6 / ago; if (c.register === 'quiet' && o.grammar.scale === 'huge') s -= 2; if (c.register === 'radical' && o.grammar.scale !== 'huge' && o.grammar.depth === 'flat') s -= 1.5;
    return { o, s: s + jitter * 2.5 };
  }).filter(Boolean);
  const near = (a, b) => likeness(a.grammar, b.grammar) * 5 + (a.hero === b.hero ? 2.5 : 0), away = (x) => Math.max(0, ...out.map((o) => near(o, x.o)));
  while (out.length < n && scored.length) { scored.sort((a, b) => (b.s - away(b)) - (a.s - away(a))); out.push(scored.shift().o); }
  return out;
}

// ---- what keeps coming back ----------------------------------------------------------------------
// A form that was right once is easy to find again. now: { site, opening, sections: [{ id, take, is }] }; past: other projects, latest last,
// [{ at, site, opening, sections: [ids] }]. The same form for the same kind of site is habit; for another kind it is a question. Where
// little else can hold the content there is nothing to ask. Answered, like every fault, with a reason from the subject.
export function habitsOf(now, past) {
  const out = [], six = past.slice(-6), say = (level, where, text) => out.push({ level, rule: 'habit', where: [].concat(where), text }), when = (ps) => ps.map((p) => `${p.at || 'earlier'}${p.site ? `, ${p.site}` : ''}`).join('; ');
  const taken = list(now.sections).filter((r) => layoutOf(r.take));
  for (const r of taken) {
    const in_ = six.filter((p) => list(p.sections).includes(r.take)); if (in_.length < 2) continue;
    const others = LAYOUTS.filter((l) => l.id !== r.take && (r.is ? l.shapes.includes(r.is) : l.shapes.some((s) => layoutOf(r.take).shapes.includes(s)))).length, same = now.site && in_.some((p) => p.site === now.site);
    say(same && others >= 3 ? 'fail' : 'warn', r.id, `${r.take} again: it was in ${in_.length} of your last ${six.length} projects (${when(in_)}). ${others ? `${others} other layouts can hold ${r.is || 'this content'}` : 'Nothing else holds this content'}. What in this subject asks for it?`);
  }
  const ids = [...new Set(taken.map((r) => r.take))], twin = six.map((p) => ({ p, both: ids.filter((id) => list(p.sections).includes(id)) })).filter((x) => x.both.length >= 3 && x.both.length >= ids.length / 2).pop();
  if (twin) say('fail', taken.filter((r) => twin.both.includes(r.take)).map((r) => r.id), `${twin.both.length} of ${ids.length} layouts are those of one earlier project (${when([twin.p])}): that page is being built again`);
  const op = openingOf(now.opening), before = op ? six.slice(-4).filter((p) => p.opening === op.id) : [];
  if (before.length) say(now.site && before.some((p) => p.site === now.site) ? 'fail' : 'warn', 'open', `it opens as ${op.id}, and so did ${when(before)}. The reason for it is "${op.when}" Is that more true here than of another opening?`);
  else if (op && op.stock) say('warn', 'open', `${op.id} is how most pages of this kind open. ${op.when} Say why that holds here`);
  return out;
}

// ---- one screen as boxes -------------------------------------------------------------------------
export const BOX = { P: 'picture', G: 'drawing', D: 'display words', F: 'figure', T: 'text', N: 'rows', C: 'control', L: 'line' };
export function boxesOf(text, [w, h]) {
  if (!filled(text)) return null;
  const out = []; for (const b of text.trim().split(/\s+/)) { const m = /^([PGDFTNCL])(\d+(?:\.\d+)?),(\d+(?:\.\d+)?),(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/.exec(b); if (!m) return null; const o = { kind: m[1], x: +m[2], y: +m[3], w: +m[4], h: +m[5] }; if (o.x + o.w > w + 0.01 || o.y + o.h > h + 0.01) return null; out.push(o); }
  return out;
}
export const WIDE = [16, 10], NARROW = [8, 16];
export const drawn = (row) => { const l = layoutOf(row.take) || openingOf(row.take) || {}; return { wide: boxesOf(row.wide, WIDE) || boxesOf(l.wide, WIDE), narrow: boxesOf(row.narrow, NARROW) || boxesOf(l.narrow, NARROW) }; };

// ---- what is wrong, as a sequence -------------------------------------------------------------------
// rows: [{ id, g (grammar, or the part of it that was measured), loud?, series?, cards?, words?, stock? }]. ctx: { register, media }.
// measured: read from a page, where the browser cannot tell whether a gap means something, so one force fewer is asked for.
// media: false when the project has no pictures at all. Returns [{ where: [ids], rule, level, text }].
export function faultsOf(rows, { register = 'expressive', media = true } = {}) {
  const out = [], calm = register === 'quiet' || register === 'composed', say = (level, rule, where, text) => out.push({ level, rule, where: [].concat(where), text });
  const body = rows.filter((r) => !r.plain && Object.keys(r.g).length), n = body.length;
  for (const r of body) {
    const f = forcesOf(r.g), least = (r.loud === 'quiet' ? 1 : 2) - (r.measured ? 1 : 0), known = PROPS.filter((p) => GRAMMAR.properties[p].neutral && r.g[p]).length;
    if (r.cards) say('fail', 'cards', r.id, `${r.cards} equal boxes of words in a row. Say what they are (steps, a comparison, prices, names) and give them that form`);
    else if (known >= 5 && f.length < Math.max(least, r.measured ? 2 : 1)) say(f.length >= least || (calm && r.loud !== 'loud') ? 'warn' : 'fail', 'neutral', r.id, `${f.length ? `only ${f.join(', ')} is` : 'nothing is'} away from neutral: ${r.loud !== 'quiet' ? 'a layout that holds a screen pushes two forces or more' : 'even a quiet section stands somewhere on purpose'}`);
    if (r.loud === 'loud' && known >= 5 && !['huge'].includes(r.g.scale) && r.g.edge !== 'cut' && r.g.depth === 'flat' && r.g.reads === 'down') say('warn', 'plain-peak', r.id, 'the ledger calls it loud, and in the layout nothing is large, cut, layered or moved: the loudness would have to come from motion');
    if (r.loud === 'quiet' && f.length >= 6) say('warn', 'busy-rest', r.id, `a quiet section with ${f.length} forces pushed (${f.join(', ')}): it will not rest`);
  }
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i]; if (a.plain || b.plain || (filled(b.series) && !b.cards)) continue;
    const s = likeness(a.g, b.g); if (s >= ALIKE && PROPS.filter((p) => a.g[p] && b.g[p]).length >= 6) say(calm ? 'warn' : 'fail', 'twins', [a.id, b.id], `stand alike (${Math.round(s * 100)}%: ${sayAs(b.g)}). Change what leads, or where it stands; a real series says so ("series")`);
  }
  for (let i = 2; i < n; i++) { const t = body.slice(i - 2, i + 1); if (t[0].g.lead && t.every((r) => r.g.lead === t[0].g.lead) && !(i > 2 && body[i - 3].g.lead === t[0].g.lead)) say(calm ? 'warn' : 'fail', 'one-lead', t.map((r) => r.id), `three in a row led by ${GRAMMAR.properties.lead.values[t[0].g.lead]}`); }
  if (n >= 4) {
    const most = (p, skip = []) => { const c = {}; for (const r of body) if (r.g[p] && !skip.includes(r.g[p])) c[r.g[p]] = (c[r.g[p]] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1])[0] || [null, 0]; };
    const [line, l] = most('line'), [side, w] = most('weight', ['even']), [dens, d] = most('density');
    if (line === 'centre' && l >= n / 2) say(calm ? 'warn' : 'fail', 'centred', body.filter((r) => r.g.line === 'centre').map((r) => r.id), `${l} of ${n} sections stand on the middle: centring is what is left when nobody placed anything`);
    if (w > n * 0.7) say('warn', 'one-side', body.filter((r) => r.g.weight === side).map((r) => r.id), `the mass is always ${side}: the eye stops moving`);
    if (d === n) say('warn', 'one-density', body.map((r) => r.id), `every section is ${dens}: a page needs a full screen and an empty one`);
    if (body.every((r) => !r.g.edge || r.g.edge === 'inside')) say(calm ? 'warn' : 'fail', 'one-margin', body.map((r) => r.id), 'nothing touches or crosses the frame anywhere: every section sits inside the same margin');
    const told = body.filter((r) => ['words', 'list'].includes(r.g.lead)); if (media && told.length > n * 0.6) say(calm ? 'warn' : 'fail', 'told', told.map((r) => r.id), `${told.length} of ${n} sections are led by words: show more of what they say`);
    const stock = body.filter((r) => r.stock); if (stock.length >= 3 && stock.length > n / 2) say('fail', 'stock-order', stock.map((r) => r.id), `${stock.map((r) => r.stock).join(' › ')}: the order every page of this kind has`);
  }
  return out;
}

// ---- a plan ---------------------------------------------------------------------------------------------
const PLACED = /\d|\b(?:(?:one|two|three|four) (?:halves|thirds|quarters|fifths|sixths|eighths|tenths|twelfths)|a (?:half|third|quarter|fifth|sixth|eighth|tenth)|half|third|quarter|fifth|sixth|eighth|twice|double|true (?:size|spacing|scale)|full width|edge|foot|baseline)\b/i, STACKED = /^\W*(?:it )?(?:stack(?:s|ed)?|same|one column|single column|collapses?|responsive|smaller|scales? down)\b[^.;:]{0,40}\W*$/i;
export function rowsOf(doc) { return list(doc && doc.sections).filter(Boolean).map((r) => ({ id: r.id, g: grammarOf(r), loud: r.loud, series: r.series, words: r.words, plain: filled(r.plain) })); }
export function checkLayout(doc, { ledger = [], register = 'expressive', media = true, site = null, past = [] } = {}) {
  const out = [], fail = (where, rule, text) => out.push({ level: 'fail', where: [].concat(where), rule, text }), warn = (where, rule, text) => out.push({ level: 'warn', where: [].concat(where), rule, text });
  const rows = list(doc && doc.sections).filter(Boolean), have = new Set(rows.map((r) => r.id)), lost = ledger.filter((r) => !have.has(r.id)).map((r) => r.id);
  if (lost.length) fail(lost, 'row', 'in the ledger, and not laid out: node compose.mjs init adds the row');
  for (const r of rows) {
    if (filled(r.plain)) continue;
    const l = layoutOf(r.take), g = grammarOf(r), own = r.take === 'own' || r.take === 'sketch', empty = PROPS.filter((p) => !g[p]), odd = PROPS.filter((p) => g[p] && !GRAMMAR.properties[p].values[g[p]]);
    if (!l && !own) { fail(r.id, 'take', filled(r.take) ? `"${r.take}" is no layout: one of ${list(r.offered).join(', ')}, any other of node compose.mjs list, or "own"` : 'no layout chosen: take one that was offered as a start, or "own" and describe it'); continue; }
    if (odd.length) { fail(r.id, 'grammar', odd.map((p) => `${p} "${g[p]}" (${Object.keys(GRAMMAR.properties[p].values).join(', ')})`).join('; ')); continue; }
    if (empty.length) { fail(r.id, 'grammar', `not said: ${empty.join(', ')}`); continue; }
    if (r.take !== 'sketch') {
      if (!SHAPES.includes(r.is)) fail(r.id, 'shape', `what is the content, as a thing? One of ${SHAPES.join(', ')}`);
      if (!filled(r.seen) || words(r.seen) < 4) fail(r.id, 'seen', 'cover the heading: what can a stranger still tell from how it stands? One line');
      else if (/\b(?:explains?|tells? (?:the|our|about)|about our|introduces?|describes?|highlights?|showcases?|communicates?|conveys?)\b/i.test(r.seen)) fail(r.id, 'seen', `"${r.seen.slice(0, 60)}" is what the words do: say what stands there and what it shows without them`);
      if (!filled(r.how) || words(r.how) < 6) fail(r.id, 'how', 'one sentence on how it stands here, with this content');
      else if (!PLACED.test(r.how)) fail(r.id, 'how', `"${r.how.slice(0, 60)}" places nothing: name the ratio, the line or the crop`);
      else if (l && r.how.trim() === l.how) fail(r.id, 'how', 'this is the layout\'s own sentence: say it with the content of this section');
      if (!filled(r.phone) || STACKED.test(r.phone)) fail(r.id, 'phone', `${filled(r.phone) ? `"${r.phone.slice(0, 40)}" is what happens when nobody decides` : 'not said'}: what is the composition at 390, and what is lost?`);
      if (own) for (const [k, size] of [['wide', WIDE], ['narrow', NARROW]]) if (!boxesOf(r[k], size)) fail(r.id, 'boxes', `"${k}": draw it as boxes on ${size.join(' by ')}, such as "P5,0,11,10 D0.6,7,4,1.6" (${Object.entries(BOX).map(([a, b]) => `${a} ${b}`).join(', ')})`);
      if (l && SHAPES.includes(r.is) && !l.shapes.includes(r.is)) warn(r.id, 'shape', `${l.id} is a form for ${l.shapes.join(', ')}, and the content is ${r.is}: with the heading covered, does it still say so?`);
      if (l && l.room && r.words > l.room * 1.25) fail(r.id, 'room', `${r.words} words in a layout that holds about ${l.room}`);
    }
  }
  const same = {}; for (const r of rows) if (layoutOf(r.take) && !filled(r.series)) (same[r.take] ??= []).push(r.id);
  for (const [id, at] of Object.entries(same)) if (at.length > 1) fail(at, 'twice', `${id} more than once on one page`);
  const first = rows.find((r) => r.take === 'sketch'), like = first && filled(first.like) && !/^</.test(first.like) ? first.like : null;
  if (like && like !== 'own' && !openingOf(like)) fail(first.id, 'take', `"${like}" is no opening: node compose.mjs openings --all, or "own"`);
  out.push(...habitsOf({ site, opening: like, sections: rows }, past));
  if (!out.some((i) => i.rule === 'take' || i.rule === 'grammar')) out.push(...faultsOf(rowsOf(doc), { register, media }));
  return out;
}

// ---- a built page: how each section stands, measured in the browser ---------------------------------------
// Runs in the page. `select` names the sections; by default the acts, else what main holds. Only what can be measured is said:
// "reads" is held or across when the page proves it, and whether distance means something is never guessed.
export const SECTION_FACTS = (select) => {
  const W = innerWidth, H = innerHeight, vis = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05 && r.width > 2 && r.height > 2; };
  const top = (e) => e.getBoundingClientRect().top + scrollY;
  let hosts = select ? [...document.querySelectorAll(select)] : [...document.querySelectorAll('[data-act]')];
  if (hosts.length < 2 && !select) {
    let root = document.querySelector('main') || document.body; const kids = (r) => [...r.children].filter((e) => vis(e) && !/^(?:SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT|DIALOG)$/.test(e.tagName));
    for (let i = 0; i < 4 && kids(root).length === 1 && kids(root)[0].children.length > 1 && kids(root)[0].getBoundingClientRect().height > H * 1.6; i++) root = kids(root)[0];
    hosts = kids(root).filter((e) => e.getBoundingClientRect().height >= 60); const foot = document.querySelector('body > footer'); if (foot && vis(foot) && !hosts.includes(foot)) hosts.push(foot);
  }
  hosts = hosts.filter((e) => vis(e) && !hosts.some((o) => o !== e && o.contains(e)));
  const clip = (e, host) => { // the part of e that is seen: every ancestor that clips cuts it
    let r = e.getBoundingClientRect(), b = { l: r.left, r: r.right, t: r.top, b: r.bottom };
    for (let p = e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/hidden|clip|auto|scroll/.test(s.overflowX + s.overflowY)) { const q = p.getBoundingClientRect(); b = { l: Math.max(b.l, q.left), r: Math.min(b.r, q.right), t: Math.max(b.t, q.top), b: Math.min(b.b, q.bottom) }; } if (p === host) break; }
    return b.r - b.l > 2 && b.b - b.t > 2 ? b : null;
  };
  const area = (b) => Math.max(0, b.r - b.l) * Math.max(0, b.b - b.t), meet = (a, b) => ({ l: Math.max(a.l, b.l), r: Math.min(a.r, b.r), t: Math.max(a.t, b.t), b: Math.min(a.b, b.b) });
  // several short lists of the same kind under one another (a menu, an index by letters) are one long one
  const listed = (host, hb) => { const by = {}; for (const e of host.querySelectorAll('ol, ul, dl')) { if (!vis(e) || e.closest('nav')) continue; const k = [...e.children].filter(vis), t = new Set(k.map((x) => Math.round(x.getBoundingClientRect().top))); if (k.length >= 2 && t.size === k.length && e.getBoundingClientRect().width > hb.width * 0.45) (by[e.tagName + e.className] ||= []).push(k.length); } return Math.max(0, ...Object.values(by).filter((v) => v.length >= 2).map((v) => v.reduce((a, b) => a + b, 0))); };
  const held = (e, host) => { for (let p = e; p && p !== host; p = p.parentElement) if (getComputedStyle(p).position === 'sticky' && p.parentElement.getBoundingClientRect().height > p.getBoundingClientRect().height * 1.4) return true; return false; };
  return hosts.map((host, i) => {
    const hb = host.getBoundingClientRect(), texts = [], media = [], cut = { x: false };
    const walk = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    for (let nd = walk.nextNode(); nd; nd = walk.nextNode()) {
      const t = nd.nodeValue.trim(), p = nd.parentElement; if (!t || !p || !vis(p) || p.closest('svg, script, style, template, option')) continue;
      if (p.closest('[aria-hidden="true"]') && parseFloat(getComputedStyle(p).fontSize) < 40) continue;   // a figure drawn large beside its spoken twin is what is seen
      const rg = document.createRange(); rg.selectNodeContents(nd); const r = rg.getBoundingClientRect(), c = clip(p, host); if (!c || r.width < 2) continue;
      const b = meet({ l: r.left, r: r.right, t: r.top, b: r.bottom }, { l: c.l - 2, r: c.r + 2, t: c.t - 2, b: c.b + 2 }); if (area(b) < 4) continue;
      const s = getComputedStyle(p); texts.push({ b, size: parseFloat(s.fontSize), n: t.length, t, p, align: s.textAlign });
      if (r.right > W + 4 || r.left < -4) cut.x = true;
    }
    for (const e of host.querySelectorAll('img, video, canvas, svg, picture')) {
      if (e.tagName === 'PICTURE' || !vis(e) || (e.tagName === 'svg' && e.parentElement.closest('svg'))) continue;
      const r = e.getBoundingClientRect(), c = clip(e, host); if (!c || area(c) < 1600) continue;
      const drawing = e.tagName === 'svg' || (e.tagName === 'CANVAS' && !/webgl/.test(e.dataset.context || '')) || (e.tagName === 'IMG' && /\.svg(?:$|\?)/.test(e.currentSrc || e.src) && !e.dataset.sample && !/placeholder/i.test(e.src + e.alt));
      media.push({ b: c, a: area(c), kind: e.tagName === 'svg' || drawing ? 'drawing' : 'picture', veil: e.tagName === 'svg' && !!e.closest('[aria-hidden="true"]') && getComputedStyle(e).pointerEvents === 'none', ground: area(c) > hb.width * Math.min(hb.height, H) * 0.8, stays: held(e, host), cut: r.right > W + 4 || r.left < -4 || r.width * r.height > area(c) * 1.45 });
      if (r.right > W + 4 || r.left < -4) cut.x = true;
    }
    for (const e of host.querySelectorAll('*')) { const s = getComputedStyle(e); if (/url\(/.test(s.backgroundImage) && vis(e)) { const c = clip(e, host); if (c && area(c) > W * 40) media.push({ b: c, a: area(c), kind: 'picture', cut: false }); } }
    // a drawing made of boxes (bars, a band of hours): filled children of one parent that differ in size, because size is what they say
    const fill = (e) => { const c = getComputedStyle(e).backgroundColor, a = /rgba?\(([^)]+)\)/.exec(c), v = a ? a[1].split(/[\s,/]+/).filter(Boolean).map(Number) : null; return !v || (v[3] ?? 1) < 0.5 ? null : v.slice(0, 3).join(); };
    const ground = (() => { for (let e = host; e; e = e.parentElement) { const f = fill(e); if (f) return f; } return '255,255,255'; })();
    for (const e of host.querySelectorAll('*')) {
      if (e.closest('svg') || e.children.length < 2) continue;
      const own1 = (x) => fill(x) && fill(x) !== ground, k = [...e.children].map((x) => (own1(x) ? x : [...x.children].find((y) => own1(y)) || x)).filter((x) => vis(x) && !/^(?:IMG|VIDEO|CANVAS|INPUT|BUTTON|A)$/.test(x.tagName) && !x.querySelector('img, video, canvas') && fill(x) && fill(x) !== ground).map((x) => clip(x, host)).filter((c) => c && area(c) > 1600); if (k.length < 2) continue;
      const far = (f) => { const v = k.map(f); return Math.max(...v) / Math.max(1, Math.min(...v)); }; if (far((c) => c.r - c.l) < 1.4 && far((c) => c.b - c.t) < 1.4) continue;
      const own = fill(e) && fill(e) !== ground ? clip(e, host) : null, b = own || { l: Math.min(...k.map((c) => c.l)), r: Math.max(...k.map((c) => c.r)), t: Math.min(...k.map((c) => c.t)), b: Math.max(...k.map((c) => c.b)) };
      media.push({ b, a: own ? area(own) : k.reduce((s, c) => s + area(c), 0), kind: 'drawing', cut: false });
    }
    for (let k = media.length - 1; k >= 0; k--) if (media[k].veil && media.some((x) => !x.veil && area(meet(x.b, media[k].b)) > area(media[k].b) * 0.4)) media.splice(k, 1);   // an outline drawn over a picture is not a second picture
    const sum = (a, f) => a.reduce((s, x) => s + f(x), 0), chars = sum(texts, (t) => t.n), shown = Math.max(1, hb.width) * Math.max(1, hb.height), screens = hb.height / H;
    const inputs = host.querySelectorAll('input:not([type=hidden]), select, textarea, [role=slider], [contenteditable=true]').length, range = !!host.querySelector('input[type=range], [role=slider]');
    const rows = Math.max(host.querySelectorAll('tbody tr').length, ...[...host.querySelectorAll('ol, ul, dl')].filter((e) => vis(e) && !e.closest('nav')).map((e) => { const k = [...e.children].filter(vis); return k.length >= 5 && k.every((x) => x.getBoundingClientRect().width > hb.width * 0.45) ? k.length : 0; }), listed(host, hb), 0);
    const body = (() => { const by = {}; texts.forEach((t) => { by[Math.round(t.size)] = (by[Math.round(t.size)] || 0) + t.n; }); return +(Object.entries(by).sort((a, b) => b[1] - a[1])[0] || [16])[0]; })();
    const big = [...texts].sort((a, b) => b.size - a.size)[0], ratio = big ? big.size / Math.min(body, 22) : 0, m = [...media].sort((a, b) => b.a - a.a), lead = m[0] ? m[0].a / Math.min(shown, W * H * Math.max(1, Math.min(screens, 2))) : 0;
    const wordy = big ? sum(texts.filter((t) => t.size > big.size * 0.8), (t) => area(t.b)) / Math.min(shown, W * H) : 0, all = media.length ? sum(media, (x) => x.a) / shown : 0;
    const g = {};
    g.lead = range || inputs >= 3 ? 'tool' : lead >= 0.16 && lead >= wordy * 0.8 ? m[0].kind : media.length >= 4 && all >= 0.2 ? m[0].kind : big && /^[^\p{L}]*\d[\d.,:]*[^\p{L}]{0,2}\p{L}{0,4}$/u.test(big.t) && ratio >= 3.5 ? 'figure' : ratio >= 6 && wordy >= 0.1 && wordy >= lead * 0.8 ? 'words' : rows >= 5 && body < 34 ? 'list' : lead >= 0.12 ? m[0].kind : 'words';
    const ink = [...media.map((x) => [x.b, x.a * 0.9]), ...texts.map((t) => [t.b, area(t.b) * Math.min(1.6, 0.35 + t.size / 70)])], mass = sum(ink, (x) => x[1]) || 1;
    const cx = (sum(ink, ([b, w]) => ((b.l + b.r) / 2) * w) / mass - hb.left) / Math.max(1, hb.width) - 0.5, cy = (sum(ink, ([b, w]) => ((b.t + b.b) / 2) * w) / mass - hb.top) / Math.max(1, hb.height) - 0.5, spread = Math.sqrt(sum(ink, ([b, w]) => (((b.l + b.r) / 2 - hb.left) / hb.width - 0.5 - cx) ** 2 * w) / mass);
    g.weight = Math.abs(cx) >= 0.07 && Math.abs(cx) >= Math.abs(cy) * 0.6 ? (cx < 0 ? 'left' : 'right') : Math.abs(cy) >= 0.12 && screens <= 1.4 ? (cy < 0 ? 'top' : 'foot') : spread < 0.09 && ink.length && ink.every(([b]) => b.r - b.l < hb.width * 0.8) ? 'centre' : 'even';
    g.scale = ratio >= 6 || (m[0] && lead >= 0.38 && (!m[1] || m[0].a >= m[1].a * 3)) ? 'huge' : (ratio <= 1.35 || (big && sum(texts.filter((t) => t.size >= big.size * 0.85), (t) => t.n) >= chars * 0.8)) && media.length !== 1 ? 'one-size' : 'gentle';
    const read = texts.filter((t) => t.n >= 12), starts = {}; read.forEach((t) => { const k = Math.round((t.b.l - hb.left) / hb.width * 25); starts[k] = (starts[k] || 0) + t.n; });
    const kept = Object.entries(starts).filter(([, v]) => v >= sum(read, (t) => t.n) * 0.15).map(([k]) => +k / 25), mid = read.length && sum(read.filter((t) => t.align === 'center' || (Math.abs((t.b.l + t.b.r) / 2 - hb.left - hb.width / 2) < hb.width * 0.02 && t.b.r - t.b.l < hb.width * 0.75)), (t) => t.n) / sum(read, (t) => t.n);
    g.line = mid >= 0.55 ? 'centre' : kept.length >= 2 ? 'pair' : kept.length && kept[0] >= 0.16 ? 'third' : 'edge';
    const runs = [...host.querySelectorAll('*'), host].some((e) => e.scrollWidth > e.clientWidth * 1.25 && /auto|scroll/.test(getComputedStyle(e).overflowX) && e.clientWidth > W * 0.4), stays = [...host.querySelectorAll('*')].some((e) => getComputedStyle(e).position === 'sticky' && e.getBoundingClientRect().height > H * 0.12 && e.parentElement.getBoundingClientRect().height > e.getBoundingClientRect().height * 1.4);
    g.reads = runs ? 'across' : stays ? 'held' : range || host.querySelectorAll('button[aria-pressed], button[aria-expanded], [role=tab], input[type=radio]').length >= 3 ? 'at-will' : null;
    g.edge = cut.x || media.some((x) => x.cut && x.a > shown * 0.12) ? 'cut' : [...media, ...texts.filter((t) => t.size > 40)].some((x) => x.b.l <= hb.left + 3 || x.b.r >= hb.right - 3 || (x.b.r - x.b.l) >= hb.width * 0.93) ? 'touches' : 'inside';
    const over = texts.filter((t) => t.n >= 3 && media.some((x) => (x.kind === 'picture' || x.ground) && (x.stays ? Math.min(t.b.r, x.b.r) - Math.max(t.b.l, x.b.l) > (t.b.r - t.b.l) * 0.6 : area(meet(t.b, x.b)) > area(t.b) * 0.6))), laid = m.some((a, k) => m.slice(k + 1).some((b) => { const q = area(meet(a.b, b.b)); return q > b.a * 0.06 && q < b.a * 0.97; }));
    g.depth = laid || sum(over, (t) => t.n) >= Math.max(12, chars * 0.2) ? 'overlap' : 'flat';
    const near = g.lead === 'figure' ? big.b : m[0] && media.length < 4 ? m[0].b : null, by = near ? sum(texts.filter((t) => t !== big && t.b.b > near.t && t.b.t < near.b && (t.b.r <= near.l + 8 || t.b.l >= near.r - 8)), (t) => t.n) : 0;
    g.words = ['words', 'list'].includes(g.lead) ? (media.length && lead > 0.05 ? 'beside' : 'alone') : g.lead === 'figure' && by >= chars * 0.25 ? 'beside' : m[0]?.kind === 'drawing' && !m[0].ground && sum(texts.filter((t) => area(meet(t.b, m[0].b)) > area(t.b) * 0.6), (t) => t.n) >= chars * 0.4 ? 'inside' : sum(over, (t) => t.n) >= chars * 0.45 ? 'over' : near && by >= chars * 0.4 ? 'beside' : media.length ? 'under' : 'inside';
    const per = chars / Math.max(0.6, screens); g.density = per < 170 && media.length < 6 ? 'sparse' : per < 620 && media.length < 9 ? 'medium' : 'dense';
    // equal boxes that hold words and nothing to look at
    let cards = 0; for (const e of host.querySelectorAll('*')) { const k = [...e.children].filter(vis); if (k.length < 3 || k.length > 12) continue; const r = k.map((x) => x.getBoundingClientRect()), one = r.filter((x) => Math.abs(x.top - r[0].top) < 4), eq = one.length >= 3 && one.every((x) => Math.abs(x.width - one[0].width) < 4) && one[0].width > hb.width * 0.14; if (eq && k.every((x) => x.querySelector('h2, h3, h4, strong, b') && x.innerText.trim().length > 30 && ![...x.querySelectorAll('img, video, canvas, svg')].some((v) => v.getBoundingClientRect().height > 72))) cards = Math.max(cards, k.length); }
    for (const p of Object.keys(g)) if (g[p] === null) delete g[p];
    const h = host.querySelector('h1, h2, h3, [role=heading]');
    return { id: host.dataset.act || host.id || `${i + 1}`, tag: host.tagName.toLowerCase(), section: host.dataset.section || null, heading: h ? h.innerText.trim().replace(/\s+/g, ' ').slice(0, 90) : '', text: host.innerText.trim().replace(/\s+/g, ' ').slice(0, 1200), y: Math.round(top(host)), screens: +screens.toFixed(2), words: chars ? texts.reduce((s, t) => s + t.t.split(/\s+/).length, 0) : 0, pictures: media.length, items: Math.max(rows, cards), cards, g };
  });
};
// Plan and page: only what the browser reads reliably, and only a clear difference.
const SURE = ['lead', 'scale', 'edge', 'depth', 'density', 'words'], KIN = { object: 'picture', tool: 'tool' };
export const drift = (plan, page) => SURE.filter((p) => plan[p] && page[p] && (KIN[plan[p]] || plan[p]) !== page[p] && !(p === 'depth' && plan[p] === 'window'));
