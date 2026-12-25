// SPDX-License-Identifier: MIT
// F.O.R.C.E. for one section at a time. A page asks the catalogue one question and gets three references; a site has six to nine
// sections and each has a content, a job and neighbours of its own. This asks once for each, with that section's own fingerprint:
// which layouts of the kit can hold what is in it, which parts can move it, and which of them really fit.
//
//   layout   what the section is for (force.mjs, the structure role), whether the layout holds this kind of content (its shape,
//            how many things, how many words, whether there are pictures), and whether it is about the same thing in words.
//            Away from the neighbours, from what the page already uses, and from recent projects
//   parts    moments and surfaces for the same section, by what the row says should move
//
// "relevant" is a claim that can be held against the page later: a layout that fits this well and is not used needs a reason.
// Used by foundation.mjs (plan: every section of a build; ask: one section, anywhere). No dependencies.

import { GRAMMAR, OPENINGS, LAYOUTS, SHAPES, likeness, shapesOf } from './composition.mjs';
import { filled, said } from './concept.mjs';
import { CONFIG, SITES, filterPool, loadIndex, scoreEntry, similarity } from './force.mjs';

const list = (v) => (Array.isArray(v) ? v : []);
export const KINDS = CONFIG.taxonomy.sections;
// What people call a section, in the catalogue's word for it.
const CALLED = { hero: 'opening', open: 'opening', intro: 'opening', header: 'navigation', nav: 'navigation', menu: 'navigation', work: 'work-index', projects: 'work-index', index: 'work-index', 'selected-work': 'work-index', project: 'case-study', case: 'case-study',
  media: 'gallery', images: 'gallery', services: 'about', capabilities: 'about', practice: 'about', approach: 'process', method: 'process', steps: 'process', 'how-it-works': 'process', features: 'product-tour', feature: 'product-tour', product: 'product-tour', demo: 'product-tour', details: 'specs',
  text: 'story', history: 'story', timeline: 'story', essay: 'article', read: 'article', quote: 'testimonial', quotes: 'testimonial', reviews: 'testimonial', belief: 'statement', manifesto: 'statement', claim: 'statement', cta: 'contact', form: 'contact', signup: 'contact', subscribe: 'contact', enquiry: 'contact',
  plans: 'pricing', prices: 'pricing', stats: 'figures', numbers: 'figures', metrics: 'figures', compare: 'comparison', versus: 'comparison', people: 'team', map: 'visit', hours: 'visit', location: 'visit', schedule: 'programme', 'line-up': 'programme', agenda: 'programme', logos: 'recognition', awards: 'recognition', press: 'recognition', clients: 'recognition', questions: 'faq', code: 'docs' };
export function kindOf(name) {
  const n = String(name || '').toLowerCase().trim().replace(/[\s_]+/g, '-');
  if (KINDS.includes(n)) return n; if (CALLED[n]) return CALLED[n];
  return Object.entries(CONFIG.aliases.sections).find(([, rx]) => new RegExp(rx, 'i').test(n.replace(/-/g, ' ')))?.[0] || null;
}

// ---- words: is this layout about the same thing? --------------------------------------------
const STOP = new Set('a an and are as at be by can each every for from has have how in into is it its of on one or our out own real same see so than that the their them there they this to two up what when where which who will with you your page section screen site visitor visitors shows show set sets under over left right top foot side something somebody thing things more most between while before after first last only say says said two three four five six seven eight nine ten short long text write read hour job work working take takes taken like not size made make full other others enough time need needs start starts running part parts itself another without'.split(' '));
const stem = (w) => w.replace(/(?:ies)$/, 'y').replace(/(?:ing|ed|es|s)$/, '');
const plainWords = (t) => (String(t || '').toLowerCase().match(/\p{L}{3,}/gu) || []).filter((w) => !STOP.has(w));
const terms = (t) => new Set(plainWords(t).map(stem).filter((w) => w.length > 2));
let RARE = null;
function rarity(index) {
  if (RARE) return RARE;
  const of = new Map(), n = {};
  for (const e of index.entries) { const g = LAYOUTS.find((l) => l.kit === e.id), o = OPENINGS.find((x) => x.kit === e.id), t = terms([e.name, e.job, e.principle, e.adapt, e.needs, g && `${g.name} ${g.how}`, o && `${o.name} ${o.when} ${o.how}`].filter(Boolean).join(' ')); of.set(e.id, t); for (const w of t) n[w] = (n[w] || 0) + 1; }
  RARE = { of, w: (x) => (n[x] ? Math.log(index.entries.length / n[x]) : 0) };
  return RARE;
}
function sameWords(row, id, index) {
  const r = rarity(index), mine = terms(textOf(row)), hit = [...mine].filter((w) => r.of.get(id)?.has(w)).map((w) => [w, r.w(w)]).filter(([, k]) => k > 1.2).sort((a, b) => b[1] - a[1]);
  return { points: Math.min(20, hit.slice(0, 5).reduce((a, [, k]) => a + k * 2.2, 0)), hit: hit.slice(0, 4).map(([w]) => plainWords(textOf(row)).find((x) => stem(x) === w) || w) };
}

// ---- the section's own fingerprint ------------------------------------------------------------
export const textOf = (row) => [row.job, row.sees, row.leads, row.moves, row.idea, row.heading, row.lead, ...list(row.body)].filter(filled).join('. ');
const PICTURES = /\b(?:photo\w*|picture|image|film|video|footage|portrait|still)s?\b/i;
export function sectionFingerprint(row, base) {
  const kind = kindOf(row.section), text = textOf(row), fp = JSON.parse(JSON.stringify(base)), read = (key) => Object.entries(CONFIG.aliases[key] || {}).filter(([, rx]) => new RegExp(rx, 'i').test(text)).map(([v]) => v);
  const own = { composition: [...read('composition'), ...read('structures')], motion: [...read('motion'), ...read('narratives')], triggers: read('triggers'), direction: [...read('direction'), ...read('media')], tech: read('tech') };
  fp.scope = 'M'; fp.levels = []; fp.named = Object.entries(CONFIG.named || {}).filter(([id, rx]) => id !== 'about' && new RegExp(rx, 'i').test(text)).map(([id]) => id);
  fp.wants.sections = kind ? { [kind]: 'explicit' } : {};
  // What the brief asks of the whole site in so many words is still true here, and counts for less than what this section says of
  // itself. What was only guessed from the brief ("architecture": something cropped) is a guess about the first screen, not about this.
  for (const dim of ['composition', 'motion', 'triggers', 'direction', 'tech']) { const w = {}; for (const [v, s] of Object.entries(base.wants[dim] || {})) if (s !== 'inferred') w[v] = s === 'explicit' ? 'inferred' : s; for (const v of own[dim]) if ((CONFIG.taxonomy[dim] || []).includes(v) || dim !== 'triggers') w[v] = 'dealt'; fp.wants[dim] = w; }
  fp.unknown = ['sections', 'composition', 'direction', 'motion', 'triggers', 'tech'].filter((d) => !Object.keys(fp.wants[d]).length);
  fp.section = { id: row.id, kind };
  return fp;
}

// ---- layouts ------------------------------------------------------------------------------------
const grammarOf = (id) => LAYOUTS.find((l) => l.kit === id) || null, openingOf = (id) => OPENINGS.find((o) => o.kit === id) || null;
export const grammarFor = (id) => (grammarOf(id) || openingOf(id) || {}).grammar || null;
export const RELEVANT = 60;
// ctx: { base (the page's fingerprint), beside: [kit ids of the neighbours], used: [ids on this page], recent: [ids of other projects], pictures: how many there are, or null }
export function layoutsFor(row, ctx, n = 4) {
  const index = loadIndex(), fp = sectionFingerprint(row, ctx.base), kind = fp.section.kind, shapes = shapesOf({ ...row, section: Object.values(GRAMMAR.shapes).some((x) => x.sections.includes(row.section)) ? row.section : kind || row.section, dominant: row.leads }).map((s) => s.shape).slice(0, 3), items = list(row.body).filter(filled).length, words = (textOf({ heading: row.heading, lead: row.lead, body: row.body }).match(/\p{L}[\p{L}\p{N}'’-]*/gu) || []).length;
  const { pool, excluded } = filterPool(index.entries, fp), pictures = fp.constraints.includes('no-images') ? 0 : ctx.pictures;
  const out = pool.filter((e) => e.kind === 'section' || (e.kind === 'composition' && kind === 'opening')).map((e) => {
    const g = grammarOf(e.id), o = openingOf(e.id), tag = (e.sections || []).indexOf(kind), why = [], need = (g && g.needs) || {};
    // What the kit's pages are for comes first. A layout made for another section may still hold this content: a "figure" is a figure wherever it stands.
    const at = g ? shapes.findIndex((s) => g.shapes.includes(s)) : -1;
    if (tag < 0 && (at !== 0 || kind === 'navigation' || kind === 'footer' || kind === 'opening')) return null;
    if (pictures === 0 && (need.pictures || (e.media || []).length && e.media.every((m) => ['photo', 'footage', 'object'].includes(m)))) return null;
    if (items && need.items && (items < need.items[0] - 1 || items > need.items[1] + 2)) return null;
    let s = scoreEntry(e, fp).roles.structure * 0.5;
    s += tag === 0 ? 16 : tag === 1 ? 12 : tag > 1 ? 8 : 0; if (tag >= 0) why.push(`made for ${kind}`);
    if (kind !== 'opening' && kind !== 'navigation') { s += at === 0 ? 16 : at === 1 ? 10 : at === 2 ? 6 : 0; if (at >= 0) why.push(`holds ${/^[aeiou]/.test(shapes[at]) ? 'an' : 'a'} ${shapes[at]}`); }
    else { s += o && o.sites.includes(fp.site.value) ? 14 - o.sites.indexOf(fp.site.value) : e.kind === 'section' ? 8 : 4; if (o && o.sites.includes(fp.site.value)) why.push(`opens a ${fp.site.value} site`); if (o && o.stock) s -= 8; if (g && at >= 0 && kind === 'opening') { s += at === 0 ? 10 : 6; why.push(`holds ${/^[aeiou]/.test(shapes[at]) ? 'an' : 'a'} ${shapes[at]}`); } }
    const w = sameWords(row, e.id, index); s += w.points; if (w.hit.length) why.push(`about ${w.hit.join(', ')}`);
    if (row.loud && g) s += g.loud.includes(row.loud) ? 3 : -4;
    if (g && g.room && words > g.room * 1.4) { s -= 8; why.push(`written for ${g.room} words, this has ${words}`); }
    if (list(ctx.used).includes(e.id)) { s -= 30; why.push('already on this page'); }
    const mine = grammarFor(e.id), near = Math.max(0, ...list(ctx.beside).map(grammarFor).filter(Boolean).map((b) => (mine ? likeness(b, mine) : 0)));
    if (near >= 0.7) { s -= 10; why.push('stands like its neighbour'); }
    if (list(ctx.recent).includes(e.id)) { s -= 6; why.push('used in a recent project'); }
    return { id: e.id, name: e.name, kind: e.kind, fit: Math.max(0, Math.min(100, Math.round(s))), why: why.join('; '), uses: list(e.uses), source: e.source };
  }).filter(Boolean).sort((a, b) => b.fit - a.fit || a.id.localeCompare(b.id));
  // The best stands whatever it is like; the others are kept apart from it, so that there is a choice and not one layout three times.
  const top = []; while (top.length < n && out.length) { const pick = out.map((x) => ({ x, d: x.fit - 22 * Math.max(0, ...top.map((t) => { const a = grammarFor(t.id), b = grammarFor(x.id); return a && b ? likeness(a, b) : similarity(index.byId[t.id], index.byId[x.id]); })) })).sort((a, b) => b.d - a.d)[0].x; top.push(pick); out.splice(out.indexOf(pick), 1); }
  return { fingerprint: fp, shapes, candidates: top.sort((a, b) => b.fit - a.fit), relevant: top.filter((x) => x.fit >= RELEVANT).map((x) => x.id), excluded: excluded.length };
}

// ---- parts ----------------------------------------------------------------------------------------
const STILL = /^\W*(?:nothing|still|none|no)\b/i;
export function partsFor(row, ctx, n = 3) {
  const index = loadIndex(), fp = sectionFingerprint(row, ctx.base), kind = fp.section.kind, moves = filled(row.moves) && !STILL.test(row.moves), said = { ...row, heading: null, lead: null, body: [], job: null };
  const { pool } = filterPool(index.entries, fp), pictures = fp.constraints.includes('no-images') ? 0 : ctx.pictures;
  return pool.filter((e) => ['moment', 'surface', 'treatment'].includes(e.kind)).map((e) => {
    const tag = (e.sections || []).indexOf(kind), s0 = scoreEntry(e, fp), w = sameWords(moves ? { ...said, sees: `${row.sees || ''}` } : said, e.id, index);
    if (tag < 0 && w.points < 12 && !fp.named.includes(e.id)) return null;
    if (e.kind === 'surface' && !(ctx.webgl || w.points >= 8)) return null;                         // a surface has a reason, or it is decoration
    if (pictures === 0 && /\b(?:picture|photograph)s?\b/i.test(e.needs || '')) return null;
    let s = Math.max(s0.roles.motion || 0, s0.roles.visual || 0) * 0.62 + w.points + (tag === 0 ? 14 : tag > 0 ? 9 : 0) + (fp.named.includes(e.id) ? 20 : 0);
    if (list(ctx.parts).includes(e.id)) s -= 25; if (list(ctx.recent).includes(e.id)) s -= 6;
    return { id: e.id, name: e.name, kind: e.kind, fit: Math.max(0, Math.min(100, Math.round(s))), why: [tag >= 0 ? `for ${kind}` : null, w.hit.length ? `about ${w.hit.join(', ')}` : null].filter(Boolean).join('; '), needs: e.needs || '', source: e.source };
  }).filter(Boolean).sort((a, b) => b.fit - a.fit || a.id.localeCompare(b.id)).slice(0, n);
}

// One section, both answers. The parts a layout brings with it are not offered a second time.
export function retrieve(row, ctx) {
  const l = layoutsFor(row, ctx), brought = new Set(l.candidates.flatMap((c) => c.uses));
  return { ...l, parts: partsFor(row, ctx).filter((p) => !brought.has(p.id)) };
}

// ---- the screens: what each section is, before the kit is asked ------------------------------------
const ID = { opening: 'open', navigation: 'nav', footer: 'foot', 'work-index': 'work', 'product-tour': 'tour' };
const screen = (kind) => ({ id: ID[kind] || kind, section: kind, job: '<its one job>', sees: '<what the visitor sees here: which picture, drawing, table or piece of the product, and how many>', leads: '<what the eye lands on first, and where it stands>', loud: 'quiet|mid|loud', moves: '<what moves, set off by what; or: nothing>', heading: '<the point of this section, not its name>', lead: '<one sentence it adds; or leave it out>', body: [], action: null, facts: ['F?'], sample: false });
// The sections this kind of site usually needs, as a start: a page is not this list. A part of a page is the one that was asked for.
export function screensFor(plan) {
  const wants = (plan.fingerprint && plan.fingerprint.wants && plan.fingerprint.wants.sections) || {}, asked = Object.keys(wants).filter((k) => wants[k] === 'explicit');
  if (plan.scope === 'M') return (asked.length ? asked.slice(0, 1) : ['statement']).map(screen);
  return [...new Set(['navigation', 'opening', ...(CONFIG.siteSections[plan.site] || []), ...asked, 'footer'])].sort((a, b) => ORDER(a) - ORDER(b)).map(screen);
}
// What any agent makes of one section, so that a part of a page is not compared with a whole one.
const USUAL = {
  opening: 'a slogan, a line under it and two buttons, over a picture or a gradient', navigation: 'the logo left, five links, a button right, and a panel that slides in on a phone', 'work-index': 'a grid of equal cards that lift under the pointer', gallery: 'a grid of equal squares that open in an overlay',
  'case-study': 'a full-width picture, three columns of facts and a run of screenshots', about: 'a portrait beside three paragraphs', process: 'four numbered cards with an icon each', 'product-tour': 'three rows, text and screenshot changing sides', story: 'a vertical line with dates on alternating sides', statement: 'one centred sentence in large type',
  contact: 'a form of four fields beside a map', footer: 'four columns of links over a thin line', pricing: 'three cards, the middle one raised and marked as the most popular', specs: 'a striped table in small type', testimonial: 'three cards with a round portrait, five stars and a sentence nobody would say', faq: 'a centred column of lines with a plus sign that unfold',
  team: 'a grid of round portraits with a name and a title', booking: 'a calendar in a card', figures: 'four big numbers that count up', comparison: 'a table of ticks and crosses with our column tinted', recognition: 'a row of grey logos', visit: 'an address, a map and the hours in three columns', programme: 'a list of dates in cards', archive: 'cards with a filter of pills above', docs: 'a sidebar of links, a column of text and a list of headings',
};
export const usualOf = (kind) => `${kind === 'opening' ? 'An opening' : `A section (${kind})`}: ${USUAL[kind] || 'a centred heading, a line under it and three equal cards'}, rising and fading in one after another.`;
export const askedSection = (fp) => { const w = (fp && fp.wants && fp.wants.sections) || {}; return Object.keys(w).find((k) => w[k] === 'explicit') || null; };
const ORDER = (k) => ({ navigation: 0, opening: 1, contact: 8, footer: 9 }[k] ?? 5);
export function checkScreens(rows, { scope = 'L', register = 'expressive' } = {}) {
  const out = [], fail = (where, rule, text) => out.push({ where, rule, level: 'fail', text }), warn = (where, rule, text) => out.push({ where, rule, level: 'warn', text }), ids = new Set(), big = scope !== 'M';
  for (const r of rows) {
    const at = r.id || '?';
    if (!/^[a-z][\w-]*$/i.test(r.id || '')) fail(at, 'screen', 'an id is one word (open, work, contact): it goes on the page as data-act'); else if (ids.has(r.id)) fail(at, 'screen', 'two sections have this id'); ids.add(r.id);
    if (!kindOf(r.section)) fail(at, 'screen', `"${r.section || ''}" is no kind of section the kit knows: ${KINDS.join(', ')}`);
    if (!said(r.job, 3)) fail(at, 'screen', 'job: the one thing this section is for');
    if (!said(r.leads, 3)) fail(at, 'screen', 'leads: what the eye lands on first, and where it stands');
    if (!['quiet', 'mid', 'loud'].includes(r.loud)) fail(at, 'screen', 'loud: quiet, mid or loud');
    if (!filled(r.moves)) fail(at, 'screen', 'moves: what moves and what sets it off; "nothing" is an answer');
  }
  if (!big) return out;
  const body = rows.filter((r) => !['navigation', 'footer'].includes(kindOf(r.section))), loud = body.filter((r) => r.loud === 'loud');
  if (!rows.some((r) => r.id === 'open')) fail('open', 'screen', 'the first screen has the id "open"');
  if (body.length < 4) warn('sections', 'screen', `${body.length} sections between the menu and the footer: is there not more to show?`);
  if (!loud.length) (register === 'quiet' ? warn : fail)('sections', 'screen', 'nothing on this page is loud: which screen is it remembered for?');
  if (loud.length > Math.max(2, body.length / 2)) fail('sections', 'screen', `${loud.length} of ${body.length} sections are loud (${loud.map((r) => r.id).join(', ')}): then none is`);
  for (let i = 1; i < body.length; i++) if (kindOf(body[i].section) && kindOf(body[i].section) === kindOf(body[i - 1].section)) warn(body[i].id, 'screen', `follows another ${kindOf(body[i].section)}: are these one section?`);
  return out;
}
export { SHAPES, SITES, PICTURES };
