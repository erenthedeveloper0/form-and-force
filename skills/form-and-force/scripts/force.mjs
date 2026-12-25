#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// F.O.R.C.E., the Fit-Oriented Reference Curation Engine. It turns a brief (and,
// inside a build, one dealt frame) into a compact packet of at most three
// references from catalog.json that fit it and complement each other, so an agent
// adapts a real implementation instead of composing from its defaults, without
// reading the whole library.
//
//   1. fingerprint   the brief as explicit wants, inferences and unknowns (never guessed tastes)
//   2. filter        drop only what an explicit constraint forbids ("no WebGL", "no images")
//   3. rank          seven weighted dimensions, each 0..1, over what the query specifies;
//                    an unknown preference is left out, never scored as a mismatch
//   4. shortlist     at most five candidates, the best of each role first, then by fit
//   5. triangulate   a structural anchor, a motion specialist and a visual direction,
//                    each chosen against what is already chosen (MMR, lambda 0.25);
//                    a role is filled only when something clears the floor
//   6. packet        what each demonstrates, why it matched, the principle to take,
//                    how to adapt it, what it needs, its limits, what not to copy, its source
//   7. one more pass when nothing fits well enough, with the inferred wants relaxed
//   8. feedback      verdicts per reference, kept for review; weights never change on their own
//
// Usage:
//   node force.mjs fingerprint "<brief>" [--json]
//   node force.mjs query "<brief>" [--site <type>] [--register <r>] [--scope S|M|L|XL]
//        [--frame <A|B|C> (from .ff/plan.json)] [--structure <id>] [--narrative <id>] [--medium <id>]
//        [--avoid id,id] [--candidates 5] [--select 3] [--json] [--explain] [--no-cache] [--no-history]
//   node force.mjs packet [--frame <A|B|C>] [--stage sketch|motion|build] [--json]
//                                                      the packet start.mjs stored for a frame (default: the chosen one), cut to
//                                                      what one stage decides: principles, the signature's motion, the files
//   node force.mjs show <id> [--source]                one entry; --source prints its implementation
//   node force.mjs list [--kind <k>] [--level layout|section|component|sequence|effect|primitive|experience]
//        [--section <s>] [--site <type>] [--category <c>] [--json]
//   node force.mjs validate [--json]                   schema, taxonomy, files, checked pages, kit routing
//   node force.mjs check [<id…>] [--kind composition|section|experience] [--at-once 4]
//                                                      render layouts and experiences at 1440 and 390: the signature
//                                                      each declares is the one it measures; no overflow, no collisions
//   node force.mjs bench --file <bench.json> [--json]  retrieval benchmark against reviewed expectations
//   node force.mjs feedback <id…> --verdict used|adapted|unused|redundant|failed|generic [--note "…"] [--with <id>]
//   node force.mjs review [--json]                     what the recorded feedback suggests; changes nothing
//
// Exit codes: 0 done, 1 validate/bench found problems or nothing adequate was found, 2 bad input.
// Zero dependencies; Node 18+. It reads catalog.json, force.json and sites.json; it writes only
// .ff/force.json and .ff/force-cache/ in the project, an index in the user cache, and (unless
// --no-history) a log of ids and verdicts, never the brief, beside the history.

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classify } from './activate.mjs';
import { historyFile, loadHistory, projectId, saveHistory } from './history.mjs';
import { SHAPES, optionError, shapeError } from './input.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.join(HERE, '..');
const readText = (f) => fs.readFileSync(path.join(HERE, f), 'utf8');
export const CONFIG = JSON.parse(readText('force.json'));
export const SITES = JSON.parse(readText('sites.json')).sites;
const GRAMMAR = JSON.parse(readText('grammar.json'));
const REGISTERS = ['quiet', 'composed', 'expressive', 'radical'];
const DIMS = CONFIG.dimensions;
const ROLE_NAMES = Object.keys(CONFIG.roles);

// Compared as real paths: a script reached through a symlink (a linked plugin folder, macOS /var) is still the one run.
const isMain = !!process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
const argv = isMain ? process.argv.slice(2) : [];
const flag = (n) => argv.includes('--' + n);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const die = (m, code = 2) => { console.error('force: ' + m); process.exit(code); };
const VALUE_FLAGS = new Set(['--at-once', '--site', '--register', '--scope', '--frame', '--structure', '--narrative', '--medium', '--avoid', '--candidates', '--select', '--file', '--verdict', '--note', '--with', '--kind', '--category', '--level', '--section', '--history', '--dir', '--gap']);
const positional = (from = 1) => argv.slice(from).filter((a, i, all) => !a.startsWith('--') && !(i > 0 && VALUE_FLAGS.has(all[i - 1])));

// ---- the catalogue, indexed ---------------------------------------------------
// The index is the catalogue with each entry's feature sets expanded and its
// quality tier computed. It is cached by the content hash of catalog.json,
// force.json and sites.json, so a changed catalogue is never served stale.
const ENTRY_DIMS = { composition: ['composition', 'structures'], direction: ['direction', 'media'], motion: ['motion', 'narratives'], triggers: ['triggers'], tech: ['tech'] };
function cacheRoot() { return path.join(process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache'), 'form-and-force', 'force'); }
function sourceHash() {
  const h = crypto.createHash('sha1');
  for (const f of ['catalog.json', 'force.json', 'sites.json']) h.update(readText(f));
  return h.digest('hex').slice(0, 12);
}
export function buildIndex(catalog = JSON.parse(readText('catalog.json'))) {
  const experiences = catalog.entries.filter((e) => e.kind === 'experience');
  const usedIn = (id) => experiences.filter((x) => x.id !== id && (x.uses || []).includes(id)).map((x) => x.id);
  const entries = catalog.entries.map((e) => {
    const sets = {};
    for (const [dim, fields] of Object.entries(ENTRY_DIMS)) sets[dim] = [...new Set(fields.flatMap((f) => e[f] || []))];
    const roles = ROLE_NAMES.filter((r) => CONFIG.roles[r].categories.some((c) => e.categories.includes(c)));
    const exp = usedIn(e.id);
    const tier = (e.checkedIn || []).length ? (exp.length || e.kind === 'experience' ? 3 : 2) : 1;
    return { ...e, sets, roles, tier, usedIn: exp, features: featuresOf(e) };
  });
  return { hash: sourceHash(), entries, byId: Object.fromEntries(entries.map((e) => [e.id, e])) };
}
let INDEX = null;
export function loadIndex({ noCache = false } = {}) {
  if (INDEX) return INDEX;
  const hash = sourceHash();
  const file = path.join(cacheRoot(), `index-${hash}.json`);
  if (!noCache) {
    try { const c = JSON.parse(fs.readFileSync(file, 'utf8')); if (c.hash === hash) { INDEX = { ...c, cached: true }; return INDEX; } } catch { /* build it */ }
  }
  INDEX = { ...buildIndex(), cached: false };
  if (!noCache) {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      for (const old of fs.readdirSync(path.dirname(file))) if (/^index-.*\.json$/.test(old) && old !== path.basename(file)) fs.rmSync(path.join(path.dirname(file), old), { force: true });
      fs.writeFileSync(file, JSON.stringify(INDEX));
    } catch { /* an unwritable cache only costs time */ }
  }
  return INDEX;
}
function featuresOf(e) {
  const f = new Set();
  for (const field of CONFIG.similarity.fields) for (const v of [].concat(e[field] || [])) f.add(`${field}:${v}`);
  for (const t of e.tech || []) if (!CONFIG.similarity.ignoreTech.includes(t)) f.add(`tech:${t}`);
  return [...f];
}
export function similarity(a, b) {
  if (a.id === b.id) return 1;
  const A = new Set(a.features), B = new Set(b.features);
  const inter = [...A].filter((x) => B.has(x)).length;
  const union = new Set([...A, ...B]).size;
  return union ? inter / union : 0;
}

// ---- 1. the fingerprint ---------------------------------------------------------
const SITE_ORDER = ['docs', 'dashboard', 'commerce', 'saas', 'editorial', 'studio', 'portfolio', 'place', 'service', 'product', 'campaign', 'brand', 'experimental'];
const WEBGL_WORDS = /\b(?:webgl|three\.?js|shaders?|glsl|generative|creative\s+(?:coding|developer|technologist)|3d|particles?)\b/i;
// What a brief rules out names nothing it wants: "no WebGL" is not an experimental site.
const ruledIn = (brief) => CONFIG.constraints.filter((c) => c.forbid).reduce((t, c) => t.replace(new RegExp(c.rx, 'gi'), ' '), String(brief || ''));
// Places where people are treated are a service, whatever they call the room: a surgery, a practice, a dental studio.
const CARE = '(?:dent(?:al|ists?|istry)|orthodont(?:ic|ics|ists?)|periodont\\w*|endodont\\w*|physio(?:therap(?:y|ists?))?|osteopath(?:s|y|ic)?|chiropract(?:ors?|ic)|optician\\w*|optometr\\w*|podiatr\\w*|midwi(?:fe|ves|fery)|therapists?|psychotherap\\w*|psycholog(?:ist|ists|y)|dermatolog\\w*|p(?:a)?ediatric(?:s|ian|ians)?|veterinary|veterinarians?|medical|doctors?|gp|nhs|health(?:care)?)';
const care = new RegExp([`\\b(?:${CARE})\\s+(?:practice|surgery|studio|clinic|cent(?:re|er)|rooms?|office)\\b`, '\\bclinics?\\b', '(?<!\\b(?:about|heart|brain|robotic)\\s)\\bsurger(?:y|ies)\\b', '\\b(?:dent(?:al|ists?)|orthodontists?|physio(?:therap(?:y|ists?))?|osteopaths?|chiropractors?|opticians?|podiatrists?|midwi(?:fe|ves)|therapists?|veterinary|veterinarians?)\\b', '\\b(?:our|my|the|a|local|village)\\s+vets?\\b', '\\btreatment\\s+rooms?\\b'].join('|'), 'i');
const careStudio = new RegExp(`\\b${CARE}\\s+studio\\b`, 'i');
// "Practice" names two trades. A design practice makes things; any other practice sees people. The words around it say which, and "design a site for our practice" says nothing.
const PRACTICE = /\b(?<!\b(?:best|good|common|to|you|we|i|and|daily)\s)practice\b(?!\s+(?:app|tests?|exams?|questions?|platform|your|the|makes\s+perfect|mode))/i;
const MAKERS = /\b(?:architect\w*|interiors?|furniture|landscape|exhibitions?|typograph\w*|curatorial|sculpt\w*|artists?|art|creative|spatial|(?:inter|multi)disciplinary|designers?|(?:graphic|product|industrial|fashion|lighting|garden|urban|sound|service|type|textile)\s+design|design\s+(?:practice|and|research))\b/i;
export function siteFor(text) {
  const brief = ruledIn(text);
  const named = SITE_ORDER.filter((id) => new RegExp(SITES[id].words, 'i').test(brief));
  const cares = care.test(brief), makes = MAKERS.test(brief);
  if (cares || (PRACTICE.test(brief) && !makes)) named.push('service');
  else if (PRACTICE.test(brief)) named.push('studio');
  // Booking an appointment says "service" only when nothing else in the brief says what the site is.
  if (!named.length && /\b(?:book|make)\s+an\s+appointment\b/i.test(brief)) named.push('service');
  const treats = careStudio.test(brief) && !/\bagency\b/i.test(brief) && !makes;
  const hits = SITE_ORDER.filter((id) => named.includes(id) && !(id === 'studio' && treats));
  const primary = hits.find((id) => id !== 'experimental') || hits[0] || null;
  const webgl = WEBGL_WORDS.test(brief);
  return { site: primary || 'brand', matched: hits, webgl, guessed: !primary };
}
const MODEST = /\b(?:nothing\s+(?:too\s+|very\s+)?(?:fancy|flashy|crazy|loud|showy|wild)|no[-\s]frills|no[-\s]nonsense|not\s+(?:too\s+|very\s+|so\s+)?(?:bold|loud|wild|flashy|fancy|showy)|keep\s+it\s+(?:simple|plain|calm|quiet|basic))\b/gi;
export function registerFor(site, text, webgl) {
  let i = REGISTERS.indexOf(SITES[site].register);
  const brief = String(text || '').replace(MODEST, ' plain ');   // "nothing fancy" asks for less, and "not too bold" does not ask for bold
  if (/\b(?:minimal(?:ist)?|calm|quiet|understated|simple|restrained|clean|sober|plain)\b/i.test(brief)) i -= 1;
  if (/\b(?:bold|loud|wild|experimental|immersive|awwwards|award[-\s]?(?:level|winning)|striking|unforgettable|daring|cinematic|maximal|exceptional|stunning|distinctive|standout|memorable|ambitious|agency[-\s]grade)\b/i.test(brief)) i += 1;
  if (webgl) i = Math.max(i, 2);
  return REGISTERS[Math.max(0, Math.min(3, i))];
}
const RX_CACHE = new Map();
const rx = (s) => { if (!RX_CACHE.has(s)) RX_CACHE.set(s, new RegExp(s, 'i')); return RX_CACHE.get(s); };

// Words that name a want while saying not to want it ("no WebGL", "without shaders") are constraints, not wants.
function stripNegated(text) {
  return text.replace(/\b(?:no|without|avoid|skip|zero|don'?t\s+(?:use|want))\s+(?:any\s+)?[\w.-]+(?:\s+[\w.-]+)?/gi, ' ');
}

// Narratives score with motion and media with direction, as the dealt cards do (withFrame).
const ALIAS_DIM = { narratives: 'motion', structures: 'composition', media: 'direction' };
export function fingerprint(brief, given = {}) {
  const text = String(brief || '').replace(/\s+/g, ' ').trim();
  const c = classify(text);
  const s = siteFor(text);
  const site = given.site || s.site;
  if (!SITES[site]) throw new Error(`unknown site type "${site}"`);
  const siteSource = given.site ? 'explicit' : s.guessed ? 'inferred' : 'explicit';
  const register = given.register || registerFor(site, text, s.webgl);
  const positive = stripNegated(text);
  // "A footer for a studio" asks for one thing and names whose it is; "a portfolio with a shader hero" asks for a page.
  const head = positive.split(/\s(?:for|of|with|that|where|which|who|on|to|in|about)\s/i)[0];
  const oneThing = !/\b(?:web\s*sites?|sites?|home\s*pages?|pages?|portfolios?|landing|apps?|shop|store|blog|redesign|experience)\b/i.test(head) && head.split(' ').length <= 6
    && (Object.entries(CONFIG.levels).some(([id, p]) => !['about', 'experience'].includes(id) && rx(p).test(head)) || Object.entries(CONFIG.aliases.sections).some(([id, p]) => (CONFIG.parts.ids || []).includes(id) && rx(p).test(head)));
  const scope = given.scope || (c.scope && c.scope !== 'review' && !(oneThing && ['L', 'XL'].includes(c.scope)) ? c.scope : oneThing ? 'M' : 'L');
  const wants = { sections: {}, composition: {}, direction: {}, motion: {}, triggers: {}, tech: {} };
  for (const [key, table] of Object.entries(CONFIG.aliases)) {
    const dim = ALIAS_DIM[key] || key;
    for (const [value, pattern] of Object.entries(table)) if (rx(pattern).test(positive) && !wants[dim][value]) wants[dim][value] = 'explicit';
  }
  if (s.webgl) wants.tech.webgl = 'explicit';
  // Inferred from the trade: what its own material is made of (an architect draws, a potter makes objects).
  const subjects = Object.entries(CONFIG.subjects || {}).filter(([, s]) => s.rx && rx(s.rx).test(positive)).map(([id]) => id);
  for (const id of subjects) for (const [key, values] of Object.entries(CONFIG.subjects[id])) if (Array.isArray(values)) for (const v of values) { const dim = ALIAS_DIM[key] || key; if (!wants[dim][v]) wants[dim][v] = 'inferred'; }
  // Inferred from the site type: the sections its playbook expects. Nothing about taste is inferred.
  // One section, named, is all that is asked for: the rest of the site it belongs to is not wanted.
  const oneSection = ['S', 'M'].includes(scope) && Object.values(wants.sections).includes('explicit');
  if (!oneSection) for (const sec of CONFIG.siteSections[site] || []) if (!wants.sections[sec]) wants.sections[sec] = 'inferred';
  const constraints = CONFIG.constraints.filter((k) => rx(k.rx).test(text)).map((k) => k.id);
  if (constraints.includes('no-webgl')) delete wants.tech.webgl;
  const profile = wants.tech.webgl === 'explicit' ? 'shader' : (c.kind === 'motion' ? 'motion' : CONFIG.profileFor[site] || 'default');
  const fp = {
    version: 1,
    goal: `${SITES[site].name}: ${c.kind === 'none' ? 'design work' : c.why}`,
    site: { value: site, source: siteSource, matched: s.matched },
    subjects,
    named: Object.entries(CONFIG.named || {}).filter(([id, p]) => id !== 'about' && rx(p).test(positive)).map(([id]) => id),
    kind: c.kind === 'none' ? 'site' : c.kind,
    scope,
    register: { value: register, source: given.register ? 'explicit' : 'inferred' },
    wants,
    unknown: [],
    constraints,
    levels: ['S', 'M'].includes(scope) ? Object.entries(CONFIG.levels).filter(([id, p]) => id !== 'about' && rx(p).test(positive)).map(([id]) => id) : [],   // what size of thing is asked for, when it is one thing
    material: given.has || [],
    profile,
  };
  fp.unknown = ['sections', 'composition', 'direction', 'motion', 'triggers', 'tech'].filter((d) => !Object.keys(wants[d]).length);
  const bad = validateAgainst(fp, CONFIG.schemas.fingerprint, 'fingerprint');
  if (bad.length) throw new Error(`fingerprint does not match its schema: ${bad.join('; ')}`);
  return fp;
}

// A dealt frame adds its cards as wants of their own source: the dealer's decision,
// stronger than an inference, weaker than the user's words.
export function withFrame(fp, frame) {
  if (!frame) return fp;
  const out = JSON.parse(JSON.stringify(fp));
  const put = (dim, value, source) => { if (value && !out.wants[dim][value]) out.wants[dim][value] = source; };
  put('composition', frame.structure, 'dealt');
  put('motion', frame.narrative, 'dealt');
  put('direction', frame.medium, 'dealt');
  for (const d of CONFIG.deck.lensDirection[frame.lensFamily] || []) put('direction', d, 'inferred');
  out.frame = { label: frame.label || null, structure: frame.structure || null, narrative: frame.narrative || null, medium: frame.medium || null, lensFamily: frame.lensFamily || null };
  out.unknown = out.unknown.filter((d) => !Object.keys(out.wants[d]).length);
  return out;
}

// An idea that was found has no cards. It says what it needs in its own words: what leads it, how it opens, what sets its
// signature off, which sections follow and what builds them. force.json, "treatment", puts those into the catalogue's terms.
export function withTreatment(fp, { label = null, treatment: t }) {
  const M = CONFIG.treatment, out = JSON.parse(JSON.stringify(fp)), list = (v) => (Array.isArray(v) ? v : []);
  const put = (dim, value, source) => { if (value && CONFIG.taxonomy[dim === 'direction' ? 'media' : dim]?.includes(value) && !out.wants[dim][value]) out.wants[dim][value] = source; };
  const opens = t.opens || {}, sig = t.signature || {}, on = M.trigger[sig.trigger] || {};
  for (const c of M.opens[opens.hero] || []) put('composition', c, 'dealt');
  for (const v of on.triggers || []) put('triggers', v, 'dealt');
  for (const v of on.motion || []) put('motion', v, 'dealt');
  for (const j of list(t.journey)) if (j && j.strength !== 'quiet') put('sections', M.sections[j.section], 'inferred');
  for (const x of list(t.execution)) if (x && [].concat(x.beats || []).includes('SIG')) for (const v of list(x.tech)) put('tech', M.tech[v] || v, 'inferred');
  const medium = M.hero[(t.hero || {}).kind] || null;
  put('direction', medium, 'dealt');
  out.frame = { label, structure: null, narrative: null, medium, lensFamily: null };
  out.unknown = out.unknown.filter((d) => !Object.keys(out.wants[d]).length);
  return out;
}

// ---- 2. constraint filtering ----------------------------------------------------
export function filterPool(entries, fp) {
  const rules = CONFIG.constraints.filter((k) => fp.constraints.includes(k.id));
  const pool = [], excluded = [];
  for (const e of entries) {
    let why = null;
    for (const r of rules) {
      const f = r.forbid || {};
      if (f.kind && f.kind.includes(e.kind)) why = r.say;
      else if (f.tech && (e.tech || []).some((t) => f.tech.includes(t))) why = r.say;
      else if (f.material && (e.material || []).some((m) => f.material.includes(m))) why = r.say;
      else if (f.cost && f.cost.includes(e.cost)) why = r.say;
      else if (f.mobile && f.mobile.includes(e.mobile)) why = r.say;
      else if (r.require && r.require.reduced && !(e.reduced && e.reduced.length >= 5)) why = r.say;
      if (why) break;
    }
    if (why) excluded.push({ id: e.id, why }); else pool.push(e);
  }
  return { pool, excluded };
}

// ---- 3. ranking -----------------------------------------------------------------
const SW = CONFIG.sourceWeight;
const strength = (wants) => Math.max(0, ...Object.values(wants).map((s) => SW[s] || 0));
function coverage(wants, have) {
  const total = Object.values(wants).reduce((a, s) => a + SW[s], 0);
  if (!total) return null;
  const hit = Object.entries(wants).filter(([v]) => have.includes(v));
  return { m: hit.reduce((a, [, s]) => a + SW[s], 0) / total, hit: hit.map(([v]) => v), miss: Object.keys(wants).filter((v) => !have.includes(v)) };
}
// The site type's playbook: the layouts it opens with (for the structure) and the parts it moves with.
const playbook = (e, site, role = null) => (role !== 'structure' && (SITES[site].kit || []).includes(e.id)) || (role !== 'motion' && role !== 'visual' && (SITES[site].layouts || []).includes(e.id));
function purposeMatch(e, fp, relaxed) {
  const site = fp.site.value;
  const preferred = playbook(e, site);
  const near = (CONFIG.near[site] || []).some((n) => e.fits.includes(n));
  // The site type's playbook names the parts and the layouts it opens with; anything else that fits is a step down.
  const layout = ['composition', 'section', 'experience'].includes(e.kind);
  const siteM = e.fits.includes(site) ? (preferred ? 1 : layout ? 0.9 : 0.85) : near ? (relaxed ? 0.85 : 0.5) : 0;
  const secWants = fp.wants.sections;
  let secM = null, hit = [];
  if (Object.keys(secWants).length && (e.sections || []).length) {
    hit = (e.sections || []).filter((s) => secWants[s]);
    // The best section it serves, and how much of what it is for was asked: an entry made for the wanted
    // section ranks above one that only touches it.
    secM = hit.length ? (Math.max(...hit.map((s) => SW[secWants[s]])) / strength(secWants)) * (0.8 + 0.2 * hit.length / e.sections.length) : 0;
    // What a section is for stands first in its list: a comparison that also carries prices is not the first answer to "pricing".
    if (secM && e.kind === 'section' && secWants[e.sections[0]] !== 'explicit' && Object.values(secWants).includes('explicit')) secM *= 0.88;
  }
  // A section the user named outweighs the site type; sections only the playbook expects weigh half as much.
  const k = 0.6 * (secM === null ? 0 : strength(secWants));
  return { m: (1 - k) * siteM + k * (secM || 0), hit: [e.fits.includes(site) ? site : near ? `near ${site}` : null, ...hit].filter(Boolean), miss: e.fits.includes(site) || near ? [] : [site] };
}
// One section, named, that is not the opening: a composition is a first screen and an experience a whole page, so both are a step down for it.
const lowerSection = (fp) => ['S', 'M'].includes(fp.scope) && Object.values(fp.wants.sections).includes('explicit') && !fp.wants.sections.opening;
// Each role is judged on its own techniques (force.json roles.*.tech): WebGL is the visual reference's
// business, GSAP the motion reference's, so a brief that wants both does not mark a motion part down for
// drawing no shader.
function techMatch(e, fp, only = null) {
  const parts = [];
  const wanted = only ? Object.fromEntries(Object.entries(fp.wants.tech).filter(([v]) => only.includes(v))) : fp.wants.tech;
  const cov = coverage(wanted, e.sets.tech);
  if (cov) parts.push(cov.m);
  const rules = CONFIG.constraints.filter((k) => fp.constraints.includes(k.id) && k.prefer);
  for (const r of rules) {
    if (r.prefer.cost) parts.push(e.cost === r.prefer.cost ? 1 : e.cost === 'mid' ? 0.5 : 0);
    if (r.prefer.mobile) parts.push(e.mobile === r.prefer.mobile ? 1 : e.mobile === 'adapted' ? 0.7 : 0.3);
  }
  if (!parts.length) return null;
  return { m: parts.reduce((a, b) => a + b, 0) / parts.length, hit: cov ? cov.hit : [], miss: cov ? cov.miss : [] };
}
const REGISTER_FIT = (e, register) => {
  if (e.registers.includes(register)) return 1;
  const i = REGISTERS.indexOf(register);
  return e.registers.some((r) => Math.abs(REGISTERS.indexOf(r) - i) === 1) ? 0.75 : 0.5;
};
export function scoreEntry(e, fp, { relaxed = false } = {}) {
  const weights = CONFIG.profiles[fp.profile] || CONFIG.profiles.default;
  const dims = {};
  for (const d of DIMS) {
    if (d === 'quality') { dims.quality = { m: e.tier / 3, w: weights.quality, hit: [`tier ${e.tier}`], miss: [] }; continue; }
    if (d === 'purpose') { const p = purposeMatch(e, fp, relaxed); dims.purpose = { ...p, w: weights.purpose * Math.max(SW[fp.site.source], strength(fp.wants.sections)) }; continue; }
    if (d === 'tech') { const t = techMatch(e, fp); if (t) dims.tech = { ...t, w: weights.tech * Math.max(strength(fp.wants.tech), t.hit.length || !Object.keys(fp.wants.tech).length ? 1 : 0) }; continue; }
    const wants = fp.wants[d];
    if (!Object.keys(wants).length || !e.sets[d].length) continue;   // unknown, or not this entry's business
    const cov = coverage(wants, e.sets[d]);
    dims[d] = { ...cov, w: weights[d] * strength(wants) };
  }
  const regFit = REGISTER_FIT(e, fp.register.value);
  // A brief for one component is not answered with a page layout because both are drawn with the same technique.
  const levelFit = (fp.levels || []).length && !fp.levels.includes(e.level) && !(fp.named || []).includes(e.id) ? CONFIG.limits.offLevel : 1;
  const roles = {};
  for (const r of e.roles) {
    const rd = { ...dims };
    const only = CONFIG.roles[r].tech;
    if (only) {
      const t = techMatch(e, fp, only);
      const wanted = Object.keys(fp.wants.tech).filter((v) => only.includes(v));
      if (t) rd.tech = { ...t, w: weights.tech * Math.max(strength(Object.fromEntries(wanted.map((v) => [v, fp.wants.tech[v]]))), t.hit.length || !wanted.length ? 1 : 0) };
      else delete rd.tech;
    }
    const use = CONFIG.roles[r].dims.filter((d) => rd[d] && rd[d].w > 0);
    const W = use.reduce((a, d) => a + rd[d].w, 0);
    // A role has a kind it is best served by (a layout anchors the structure); another kind may still take it, a step down.
    const kindFit = (CONFIG.roles[r].prefer || []).includes(e.kind) && !(['composition', 'experience'].includes(e.kind) && lowerSection(fp)) ? 1 : CONFIG.limits.offKind;
    // A page that has to be remembered needs a scene, and an entrance is not one (force.json roles.motion.finish).
    const f = CONFIG.roles[r].finish;
    const finish = f && f.ids.includes(e.id) && f.registers.includes(fp.register.value) && !(fp.named || []).includes(e.id) ? f.factor : 1;
    const h = CONFIG.roles[r].held, ofContent = h && h.ids.includes(e.id) && ['L', 'XL'].includes(fp.scope) && !(fp.named || []).includes(e.id) ? h.factor : 1;
    roles[r] = W ? Number((100 * regFit * kindFit * finish * ofContent * levelFit * use.reduce((a, d) => a + rd[d].w * rd[d].m, 0) / W).toFixed(1)) : 0;
  }
  const R = Math.max(0, ...Object.values(roles));
  return { id: e.id, R, roles, regFit, dims };
}

// ---- 4-7. shortlist, triangulate, retry -------------------------------------------
function recentEntries(history, index, limits) {
  const here = projectId();
  const seen = [];
  for (const r of [...(history.force || [])].reverse()) {
    if (r.project === here) continue;
    for (const id of r.ids || []) if (index.byId[id] && !seen.includes(id)) seen.push(id);
    if (seen.length >= limits.historyProjects * 3) break;
  }
  return seen.map((id) => index.byId[id]);
}
function penalty(e, chosen, recent, L) {
  const s1 = chosen.length ? Math.max(...chosen.map((c) => similarity(e, c))) : 0;
  const s2 = recent.length ? Math.max(...recent.map((c) => similarity(e, c))) : 0;
  return L.lambda * s1 + L.history * s2;
}

function rankOnce(fp, index, opts) {
  const L = { ...CONFIG.limits, ...opts.limits };
  const { pool, excluded } = filterPool(index.entries, fp);
  const scored = pool.map((e) => ({ e, s: scoreEntry(e, fp, { relaxed: opts.relaxed }) })).sort((a, b) => b.s.R - a.s.R || a.e.id.localeCompare(b.e.id));
  const avoid = (opts.avoid || []).map((id) => index.byId[id]).filter(Boolean);
  const recent = opts.recent || [];
  const order = CONFIG.roleOrder[fp.profile] || CONFIG.roleOrder.default;
  // A role is filled on evidence: something the query says about its core dimensions, a section the brief
  // names (for the structure and the motion; a section says nothing about visual taste), or, when it says
  // nothing, the site type's own playbook. Site fit alone never decides a taste the
  // brief left open.
  const said = (r, d) => Object.keys(fp.wants[d] || {}).filter((v) => d !== 'tech' || !CONFIG.roles[r].tech || CONFIG.roles[r].tech.includes(v)).length > 0;
  const holds = (a, b) => a.kind === 'section' && (a.uses || []).includes(b.id);   // a section brings its own part with it
  const clash = (a, b) => a.id !== b.id && (holds(a, b) || holds(b, a) || (a.avoidWith || []).includes(b.id) || (b.avoidWith || []).includes(a.id));
  const known = Object.fromEntries(ROLE_NAMES.map((r) => [r, CONFIG.roles[r].core.some((d) => said(r, d))]));
  const asked = (e) => (e.sections || []).some((sec) => fp.wants.sections[sec] === 'explicit');
  // A whole page stands on a layout for its opening; its other sections get theirs one at a time (compose.mjs). A section may
  // stand on a section layout, or on the part it is (a menu, a comparison).
  const page = fp.scope === 'L' || fp.scope === 'XL';
  // The kit's compositions are first screens: they serve a section only when the section is the opening.
  // Where a layout was made for the section that was named, that is what the section stands on, not a behaviour that passes through it.
  const made = lowerSection(fp) && scored.some((x) => x.e.kind === 'section' && asked(x.e) && x.s.roles.structure >= L.roleFloor);
  const small = !page && fp.levels.length && !fp.levels.some((l) => ['section', 'layout', 'experience'].includes(l));   // a component or an effect was asked for: nothing larger is offered to stand on
  const anchors = (e) => (small ? fp.levels.includes(e.level) : page ? ['composition', 'experience'].includes(e.kind) : made ? e.kind === 'section' && asked(e) : !(lowerSection(fp) && e.kind === 'composition' && !asked(e)));
  const can = (x, r) => x.s.roles[r] >= L.roleFloor && (r !== 'structure' || anchors(x.e)) && (known[r] || (r !== 'visual' && (playbook(x.e, fp.site.value, r) || asked(x.e))));
  // An effect the brief asks for by name is an instruction, not a preference: it takes its role before anything is ranked.
  const claims = {};
  for (const id of fp.named || []) {
    // Where a section is built on the part that was named, and is the section that was asked for, it answers both.
    const built = lowerSection(fp) && !index.byId[id]?.kind.match(/section|composition/) && scored.find((y) => y.e.kind === 'section' && (y.e.uses || []).includes(id) && asked(y.e));
    const x = built || scored.find((y) => y.e.id === id);
    if (x && page && x.e.kind === 'section') continue;   // a whole page is not stood on one of its sections, whatever the brief mentions
    const r = x && (['composition', 'section', 'experience'].includes(x.e.kind) ? ['structure'] : CONFIG.roles.visual.prefer.slice(0, 2).includes(x.e.kind) ? ['visual', 'motion'] : ['motion', 'visual']).find((q) => x.e.roles.includes(q) && !claims[q]);
    if (r) claims[r] = x;
  }
  // The shortlist: the best of each role first (so a page is never all motion), then by fit, each against what is in it.
  const short = order.map((r) => claims[r]).filter(Boolean);
  const inShort = (x) => short.some((y) => y.e.id === x.e.id);
  for (const r of order) {
    if (claims[r]) continue;
    const best = scored.filter((x) => can(x, r) && !inShort(x) && !short.some((y) => clash(x.e, y.e)))
      .map((x) => ({ x, d: x.s.roles[r] - 100 * penalty(x.e, [...short.map((y) => y.e), ...avoid], recent, L) }))
      .sort((a, b) => b.d - a.d || a.x.e.id.localeCompare(b.x.e.id))[0];
    if (best && short.length < L.candidates) short.push(best.x);
  }
  while (short.length < L.candidates) {
    const next = scored.filter((x) => !inShort(x) && x.s.R > 0)
      .map((x) => ({ x, d: x.s.R - 100 * penalty(x.e, [...short.map((y) => y.e), ...avoid], recent, L) }))
      .sort((a, b) => b.d - a.d || a.x.e.id.localeCompare(b.x.e.id))[0];
    if (!next) break;
    short.push(next.x);
  }
  // Triangulation: one reference per role, chosen against those already chosen; a role an
  // earlier pick already serves above the floor is covered, and an empty role stays empty.
  const selected = [], covered = {};
  for (const r of order) {
    if (selected.length >= L.select) break;
    if (claims[r]) { const x = claims[r]; x.role = r; x.named = true; x.adjusted = x.s.roles[r]; selected.push(x); continue; }
    // An earlier pick covers this role only if it serves it about as well as the best specialist would.
    const top = Math.max(0, ...short.filter((x) => can(x, r) && !selected.includes(x)).map((x) => x.s.roles[r]));
    const by = selected.find((y) => !y.named && can(y, r) && y.s.roles[r] >= top - 10);
    if (by) { covered[r] = by.e.id; continue; }
    const best = short.filter((x) => can(x, r) && !selected.includes(x) && !selected.some((y) => clash(x.e, y.e)))
      .map((x) => ({ x, d: x.s.roles[r] - 100 * penalty(x.e, [...selected.map((y) => y.e), ...avoid], recent, L) }))
      .sort((a, b) => b.d - a.d || a.x.e.id.localeCompare(b.x.e.id))[0];
    if (best) { best.x.role = r; best.x.adjusted = Number(best.d.toFixed(1)); selected.push(best.x); }
  }
  const top = selected.length ? Math.max(...selected.map((x) => x.s.roles[x.role])) : 0;
  return { pool: pool.length, excluded, scored, short, selected, covered, adequate: selected.length > 0 && top >= L.adequate, order };
}

function relax(fp) {
  const out = JSON.parse(JSON.stringify(fp));
  for (const d of ['composition', 'direction', 'motion', 'triggers']) for (const [v, s] of Object.entries(out.wants[d])) if (s === 'inferred') delete out.wants[d][v];
  out.unknown = ['sections', 'composition', 'direction', 'motion', 'triggers', 'tech'].filter((d) => !Object.keys(out.wants[d]).length);
  return out;
}

export function query(fp, opts = {}) {
  const t0 = process.hrtime.bigint();
  const index = loadIndex({ noCache: opts.noCache });
  const L = { ...CONFIG.limits, ...(opts.limits || {}) };
  const history = opts.history || {};
  const recent = recentEntries(history, index, L);
  const key = crypto.createHash('sha1').update(JSON.stringify({ fp, avoid: opts.avoid || [], recent: recent.map((e) => e.id), L, h: index.hash })).digest('hex').slice(0, 16);
  const cacheDir = opts.cacheDir;
  if (cacheDir && !opts.noCache) {
    try { const c = JSON.parse(fs.readFileSync(path.join(cacheDir, `${key}.json`), 'utf8')); return { ...c, cached: true, ms: Number(process.hrtime.bigint() - t0) / 1e6 }; } catch { /* compute */ }
  }
  let run = rankOnce(fp, index, { ...opts, recent, limits: L });
  let passes = 1, used = fp;
  if (!run.adequate && L.passes > 1) {
    const fp2 = relax(fp);
    const run2 = rankOnce(fp2, index, { ...opts, recent, limits: L, relaxed: true });
    passes = 2;
    if (run2.selected.length > run.selected.length || (run2.adequate && !run.adequate)) { run = run2; used = fp2; }
  }
  const view = (x) => ({ id: x.e.id, name: x.e.name, kind: x.e.kind, roles: x.s.roles, fit: x.s.R, ...(x.role ? { role: x.role, adjusted: x.adjusted } : {}), ...(x.named ? { named: true } : {}) });
  const result = {
    version: 1,
    key,
    catalog: index.hash,
    fingerprint: used,
    profile: used.profile,
    passes,
    adequate: run.adequate,
    considered: index.entries.length,
    pool: run.pool,
    excluded: run.excluded,
    candidates: run.short.map(view),
    selected: run.selected.map((x) => ({ ...view(x), why: explain(x.s), source: x.e.source })),
    covered: run.covered,
    recent: recent.map((e) => e.id),
  };
  result.packet = packetText(result, index);
  result.tokens = Math.ceil(result.packet.length / 4);
  if (cacheDir && !opts.noCache) {
    try {
      fs.mkdirSync(cacheDir, { recursive: true });
      fs.writeFileSync(path.join(cacheDir, `${key}.json`), JSON.stringify(result));
      const files = fs.readdirSync(cacheDir).map((f) => ({ f, t: fs.statSync(path.join(cacheDir, f)).mtimeMs })).sort((a, b) => b.t - a.t);
      for (const { f } of files.slice(L.cacheKeep)) fs.rmSync(path.join(cacheDir, f), { force: true });
    } catch { /* cache is optional */ }
  }
  result.cached = false;
  result.ms = Number(process.hrtime.bigint() - t0) / 1e6;
  return result;
}

function explain(s) {
  const out = {};
  for (const [d, v] of Object.entries(s.dims)) out[d] = { m: Number(v.m.toFixed(2)), hit: v.hit, miss: v.miss };
  if (s.regFit < 1) out.register = { m: s.regFit };
  return out;
}

// ---- the packet ---------------------------------------------------------------------
const ROLE_LABEL = { structure: 'STRUCTURE', motion: 'MOTION', visual: 'VISUAL' };
export function packetText(result, index = loadIndex()) {
  const fp = result.fingerprint;
  const L = [];
  const frame = fp.frame && fp.frame.label ? ` · frame ${fp.frame.label} (${[fp.frame.structure, fp.frame.narrative, fp.frame.medium].filter(Boolean).join(' × ')})` : '';
  L.push(`F.O.R.C.E. · ${fp.site.value} · ${fp.register.value}${frame} · profile ${result.profile} · ${result.selected.length} of ${result.pool} fitting (${result.considered} in the catalogue)${result.passes > 1 ? ' · second pass, inferred wants relaxed' : ''}`);
  if (fp.constraints.length) L.push(`Constraints: ${fp.constraints.join(', ')}${result.excluded.length ? ` (${result.excluded.length} excluded)` : ''}`);
  if (fp.unknown.length) L.push(`Unknown, not scored: ${fp.unknown.join(', ')}`);
  for (const s of result.selected) {
    const e = index.byId[s.id];
    const matched = (s.named ? 'asked for by name · ' : '') + Object.entries(s.why).filter(([d]) => d !== 'quality' && d !== 'register').map(([d, v]) => `${d} ${v.hit.length ? v.hit.join('+') : '—'}${v.miss.length ? ` (not ${v.miss.slice(0, 2).join(', ')})` : ''}`).join(' · ');
    L.push('');
    L.push(`${ROLE_LABEL[s.role]} · ${e.id}: ${e.name} (${e.kind}${e.kind === e.level ? '' : `, ${e.level}`}) · fit ${s.roles[s.role]}${Object.entries(result.covered).filter(([, id]) => id === e.id).map(([r]) => ` · also ${r}`).join('')}`);
    L.push(`  Demonstrates ${e.job}`);
    L.push(`  Matched      ${matched}`);
    L.push(`  Extract      ${e.principle}`);
    L.push(`  Adapt        ${e.adapt}`);
    const needs = [e.needs, `tech ${e.tech.join(', ')}`, `cost ${e.cost}`].filter(Boolean).join('; ');
    L.push(`  Needs        ${needs}`);
    L.push(`  Narrow       ${e.narrow}  Reduced: ${e.reduced}`);
    if ((e.avoid || []).length) L.push(`  Limits       ${e.avoid.join('; ')}`);
    L.push(`  Don't copy   ${e.dontCopy}`);
    L.push(`  Source       ${e.source}${e.kind === 'moment' || e.kind === 'surface' ? `  (node kit.mjs show ${e.id})` : ''}`);
  }
  if (!result.selected.length) L.push('\nNothing in the catalogue fits well enough. Build from the method (the references the plan routes to) and record the gap: node force.mjs feedback --gap "<what was missing>".');
  const rest = result.candidates.filter((c) => !result.selected.some((s) => s.id === c.id));
  if (rest.length) L.push(`\nAlso fitting: ${rest.map((c) => `${c.id} ${c.fit}`).join(', ')}`);
  L.push('Read only these sources. Take the principle, never the look. After the build: node force.mjs feedback <id> --verdict used|adapted|unused|redundant|failed|generic');
  return L.join('\n');
}

// ---- validation -------------------------------------------------------------------
function enumOf(spec) { return typeof spec === 'string' ? spec.split('.').reduce((o, k) => o[k], CONFIG) : spec; }
export function validateAgainst(value, schema, where) {
  const errs = [];
  const check = (v, s, at) => {
    if (s.enum) { const allowed = enumOf(s.enum); if (!allowed.includes(v)) errs.push(`${at}: "${v}" is not one of ${Array.isArray(allowed) ? allowed.slice(0, 8).join(', ') : allowed}${allowed.length > 8 ? '…' : ''}`); return; }
    if (s.type === 'string') { if (typeof v !== 'string') return errs.push(`${at}: not a string`); if (s.minLength && v.length < s.minLength) errs.push(`${at}: shorter than ${s.minLength}`); if (s.pattern && !new RegExp(s.pattern).test(v)) errs.push(`${at}: does not match ${s.pattern}`); return; }
    if (s.type === 'array') { if (!Array.isArray(v)) return errs.push(`${at}: not a list`); if (s.minItems && v.length < s.minItems) errs.push(`${at}: needs at least ${s.minItems}`); if (s.items) v.forEach((x, i) => check(x, s.items, `${at}[${i}]`)); return; }
    if (s.type === 'object') {
      if (!v || typeof v !== 'object' || Array.isArray(v)) return errs.push(`${at}: not an object`);
      for (const r of s.required || []) if (v[r] === undefined) errs.push(`${at}: missing ${r}`);
      for (const [k, sub] of Object.entries(s.properties || {})) if (v[k] !== undefined) check(v[k], sub, `${at}.${k}`);
    }
  };
  check(value, schema, where);
  return errs;
}

export function validate() {
  const catalog = JSON.parse(readText('catalog.json'));
  const index = buildIndex(catalog);
  const errors = [], warnings = [];
  const ids = new Set();
  for (const e of catalog.entries) {
    const at = `catalog ${e.id || '(no id)'}`;
    errors.push(...validateAgainst(e, CONFIG.schemas.entry, at));
    if (ids.has(e.id)) errors.push(`${at}: duplicate id`);
    ids.add(e.id);
  }
  for (const e of index.entries) {
    const at = `catalog ${e.id}`;
    const src = path.join(SKILL, e.source);
    if (!fs.existsSync(src)) { errors.push(`${at}: source ${e.source} does not exist`); continue; }
    const text = fs.readFileSync(src, 'utf8');
    if (e.kind === 'moment' || e.kind === 'surface') {
      const want = `assets/kit/${e.kind === 'surface' ? 'surfaces' : 'moments'}/${e.id}.js`;
      if (e.source !== want) errors.push(`${at}: a ${e.kind} lives at ${want}`);
      if (!/export default (?:async )?function mount/.test(text)) errors.push(`${at}: ${e.source} has no default mount()`);
      for (const k of ['markup', 'needs', 'gsap', 'webgl']) if (e[k] === undefined) errors.push(`${at}: a ${e.kind} needs "${k}"`);
    }
    if (e.kind === 'composition') {
      if (!text.includes(`data-ff-composition="${e.id}"`)) errors.push(`${at}: ${e.source} has no data-ff-composition="${e.id}" root`);
      if (!/<style data-ff-layout>/.test(text)) errors.push(`${at}: ${e.source} has no <style data-ff-layout> block to seed a sketch with`);
      if (!e.signature || !e.signature.hero) errors.push(`${at}: a composition declares the signature it renders (hero, lead)`);
    }
    if (e.kind === 'section') {
      if (e.source !== `assets/kit/sections/${e.id}.html`) errors.push(`${at}: a section lives at assets/kit/sections/${e.id}.html`);
      if (!text.includes(`data-ff-section="${e.id}"`) || !/<style data-ff-layout>/.test(text)) errors.push(`${at}: ${e.source} needs a data-ff-section="${e.id}" root and a <style data-ff-layout> block`);
      for (const u of e.uses || []) if (!text.includes(`data-ff="${u}"`)) errors.push(`${at}: says it uses "${u}" and does not mount it`);
      if (!GRAMMAR.layouts.some((l) => l.kit === e.id)) errors.push(`${at}: no layout of grammar.json leads to it, so compose.mjs never offers it`);
    }
    if (e.kind === 'treatment' && !text.includes(`ff-${e.id}`)) errors.push(`${at}: ${e.source} defines no .ff-${e.id} class`);
    if (e.kind === 'experience' && !(e.uses || []).length) errors.push(`${at}: an experience lists the entries it uses`);
    for (const u of e.uses || []) if (!ids.has(u)) errors.push(`${at}: uses unknown entry "${u}"`);
    for (const page of e.checkedIn || []) {
      const p = path.join(SKILL, page);
      if (!fs.existsSync(p)) { errors.push(`${at}: checked page ${page} does not exist`); continue; }
      const html = fs.readFileSync(p, 'utf8');
      const present = html.includes(`data-ff="${e.id}"`) || html.includes(`data-ff-composition="${e.id}"`) || html.includes(`data-ff-section="${e.id}"`) || html.includes(`ff-${e.id}`) || (e.kind === 'experience' && page === e.source);
      if (!present) errors.push(`${at}: ${page} does not use it, so it is not checked there`);
    }
    for (const r of e.roles) for (const d of CONFIG.roles[r].core) if (!e.sets[d].length) errors.push(`${at}: plays the ${r} role but declares nothing for ${d}`);
    if (!e.roles.length) errors.push(`${at}: its categories give it no role`);
    for (const k of [...(e.avoidWith || []), ...(e.pairs || [])]) if (!ids.has(k)) errors.push(`${at}: names unknown entry "${k}"`);
    if (e.signature && e.signature.hero && !HERO_KINDS.includes(e.signature.hero)) errors.push(`${at}: signature hero "${e.signature.hero}" is not a kind design_facts.mjs measures`);
  }
  // What came from another kit says so in three places that have to agree: here, in the file itself, and in the licence beside it.
  const origins = catalog.origins || {}, claimed = [...index.entries.filter((e) => e.origin).map((e) => ({ at: `catalog ${e.id}`, file: e.source, ...e.origin })), ...Object.entries(origins).flatMap(([kit, o]) => (o.shared || []).map((x) => ({ at: `catalog origins.${kit}`, kit, licence: o.licence, ...x })))];
  for (const [kit, o] of Object.entries(origins)) { const f = path.join(SKILL, o.text || ''); if (!/^[0-9a-f]{40}$/.test(o.commit || '')) errors.push(`catalog origins.${kit}: commit is not a full SHA`); if (!o.text || !fs.existsSync(f) || !fs.readFileSync(f, 'utf8').includes(o.copyright)) errors.push(`catalog origins.${kit}: ${o.text} does not hold "${o.copyright}"`); }
  for (const c of claimed) {
    const o = origins[c.kit]; if (!o) { errors.push(`${c.at}: comes from "${c.kit}", which origins does not describe`); continue; }
    const head = fs.existsSync(path.join(SKILL, c.file)) ? fs.readFileSync(path.join(SKILL, c.file), 'utf8').slice(0, 5000) : '', name = c.path.split('/').filter((x) => !/^(?:part|demo)\./.test(x)).pop();
    if (c.licence !== o.licence) errors.push(`${c.at}: licence ${c.licence}, but ${c.kit} is ${o.licence}`);
    for (const [what, text] of [['the copyright line', o.copyright], ['the commit', o.commit.slice(0, 12)], ['the upstream path', name], ['where the licence is', `licenses/${path.basename(o.text)}`]]) if (!head.includes(text)) errors.push(`${c.at}: ${c.file} does not say ${what} (${text})`);
  }
  for (const e of index.entries) if (!e.origin && Object.values(origins).some((o) => fs.existsSync(path.join(SKILL, e.source)) && fs.readFileSync(path.join(SKILL, e.source), 'utf8').slice(0, 5000).includes(o.copyright))) errors.push(`catalog ${e.id}: ${e.source} names another kit's copyright, and the entry has no origin`);
  for (const e of index.entries) if (!(LEVELS_OF[e.kind] || []).includes(e.level)) errors.push(`catalog ${e.id}: a ${e.kind} is not a ${e.level}`);
  for (const [id, p] of Object.entries(CONFIG.levels || {})) { if (id === 'about') continue; if (!CONFIG.taxonomy.levels.includes(id)) errors.push(`force.json levels: "${id}" is not in the taxonomy`); try { new RegExp(p, 'i'); } catch (err) { errors.push(`force.json levels.${id}: ${err.message}`); } }
  for (const l of GRAMMAR.layouts) if (l.kit && !ids.has(l.kit)) errors.push(`grammar.json ${l.id}: leads to unknown entry "${l.kit}"`);
  // The loader routes surfaces by a list of its own; it must match the catalogue.
  const loader = fs.readFileSync(path.join(SKILL, 'assets', 'kit', 'ff-kit.js'), 'utf8');
  const routed = new Set(((/const SURFACES = new Set\(\[([^\]]*)\]/.exec(loader) || [])[1] || '').match(/'[^']+'/g)?.map((s) => s.slice(1, -1)) || []);
  const surfaces = new Set(index.entries.filter((e) => e.kind === 'surface').map((e) => e.id));
  if ([...surfaces].some((s) => !routed.has(s)) || [...routed].some((s) => !surfaces.has(s))) errors.push('assets/kit/ff-kit.js: its SURFACES list does not match the catalogue\'s surfaces');
  for (const [id, p] of Object.entries(CONFIG.named || {})) { if (id === 'about') continue; if (!ids.has(id)) errors.push(`force.json named: unknown entry "${id}"`); try { new RegExp(p, 'i'); } catch (err) { errors.push(`force.json named.${id}: ${err.message}`); } }
  for (const [site, s] of Object.entries(SITES)) for (const k of s.layouts || []) if (!ids.has(k)) errors.push(`sites.json ${site}: layouts names unknown entry "${k}"`);
  for (const [site, s] of Object.entries(SITES)) for (const k of s.kit || []) if (!ids.has(k)) errors.push(`sites.json ${site}: kit names unknown entry "${k}"`);
  for (const [site, s] of Object.entries(SITES)) for (const k of s.layouts || []) if (!ids.has(k) || !['composition', 'experience'].includes(catalog.entries.find((e) => e.id === k)?.kind)) errors.push(`sites.json ${site}: layouts names "${k}", which is not a layout or experience`);
  for (const [dim, table] of Object.entries(CONFIG.aliases)) {
    const vocab = CONFIG.taxonomy[dim] || [];
    for (const [v, pattern] of Object.entries(table)) { if (!vocab.includes(v)) errors.push(`force.json aliases.${dim}: "${v}" is not in the taxonomy`); try { new RegExp(pattern, 'i'); } catch (err) { errors.push(`force.json aliases.${dim}.${v}: ${err.message}`); } }
  }
  for (const [name, w] of Object.entries(CONFIG.profiles)) { if (DIMS.some((d) => !(w[d] > 0))) errors.push(`force.json profile ${name}: every dimension needs a positive weight`); }
  for (const r of ROLE_NAMES) if (!index.entries.some((e) => e.roles.includes(r))) warnings.push(`no entry plays the ${r} role`);
  for (const cat of CONFIG.taxonomy.categories) if (!index.entries.some((e) => e.categories.includes(cat))) warnings.push(`no entry in category ${cat}`);
  const counts = {};
  for (const e of index.entries) counts[e.kind] = (counts[e.kind] || 0) + 1;
  return { ok: !errors.length, errors, warnings, counts, entries: index.entries.length, tiers: Object.fromEntries(index.entries.map((e) => [e.id, e.tier])) };
}
const LEVELS_OF = { composition: ['layout'], section: ['section'], experience: ['experience'], moment: ['effect', 'sequence', 'component', 'primitive'], surface: ['effect', 'sequence', 'component'], treatment: ['primitive', 'effect'] };
const HERO_KINDS = ['centred-stack', 'split', 'full-bleed-media', 'type-mass', 'artefact', 'index', 'offset', 'tool'];

// ---- feedback -----------------------------------------------------------------------
export const VERDICTS = ['used', 'adapted', 'unused', 'redundant', 'failed', 'generic'];
function projectLog(dir = process.cwd()) { return path.join(dir, '.ff', 'force.json'); }
function readJson(f, d) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } }
function writeJson(f, v) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n'); }
function globalLog(args) { return args.includes('--no-history') ? null : path.join(path.dirname(historyFile(args)), 'force-log.json'); }
const LOG_KEEP = 400;
function appendGlobal(args, events) {
  const f = globalLog(args);
  if (!f) return;
  const log = readJson(f, { version: 1, events: [] });
  log.events.push(...events);
  log.events = log.events.slice(-LOG_KEEP);
  try { writeJson(f, log); } catch { /* the log is optional */ }
}
// Recorded by start.mjs and query: which references were handed to which frame. Ids only, never the brief.
export function recordRetrieval(result, { frame = null, args = [], dir = process.cwd() } = {}) {
  const ids = result.selected.map((s) => s.id);
  const at = new Date().toISOString();
  if (fs.existsSync(path.join(dir, '.ff'))) {
    const log = readJson(projectLog(dir), { version: 1, retrievals: [], verdicts: [], gaps: [] });
    log.retrievals = [...log.retrievals.filter((r) => r.frame !== frame || r.key === result.key), { at, frame, key: result.key, ids, roles: Object.fromEntries(result.selected.map((s) => [s.id, s.role])), profile: result.profile }].slice(-30);
    writeJson(projectLog(dir), log);
  }
  appendGlobal(args, [{ at, kind: 'retrieved', project: projectId(dir), site: result.fingerprint.site.value, profile: result.profile, ids }]);
}
export function rememberChoice(ids, args = [], dir = process.cwd()) {
  if (args.includes('--no-history')) return null;
  const file = historyFile(args);
  const h = loadHistory(file);
  h.force = [...(h.force || []).filter((r) => r.project !== projectId(dir)), { project: projectId(dir), at: new Date().toISOString(), ids }].slice(-40);
  return saveHistory(file, h);
}
function feedback() {
  const gap = opt('gap');
  const ids = positional();
  const verdict = opt('verdict');
  if (!gap && !ids.length) die('name the references: node force.mjs feedback <id…> --verdict used|adapted|unused|redundant|failed|generic [--note "…"]');
  if (ids.length && !VERDICTS.includes(verdict)) die(`--verdict is one of ${VERDICTS.join(', ')}`);
  const index = loadIndex();
  for (const id of ids) if (!index.byId[id]) die(`no entry "${id}"`);
  const withId = opt('with');
  if (withId && !index.byId[withId]) die(`no entry "${withId}"`);
  const at = new Date().toISOString();
  const note = opt('note') || '';
  const dir = process.cwd();
  if (fs.existsSync(path.join(dir, '.ff'))) {
    const log = readJson(projectLog(dir), { version: 1, retrievals: [], verdicts: [], gaps: [] });
    for (const id of ids) log.verdicts = [...log.verdicts.filter((v) => v.id !== id), { at, id, verdict, note, with: withId || null }];
    if (gap) log.gaps = [...(log.gaps || []), { at, gap }].slice(-20);
    writeJson(projectLog(dir), log);
  }
  appendGlobal(argv, [...ids.map((id) => ({ at, kind: 'verdict', project: projectId(dir), id, verdict, with: withId || null })), ...(gap ? [{ at, kind: 'gap', project: projectId(dir), text: gap.slice(0, 160) }] : [])]);
  console.log(`recorded: ${ids.map((id) => `${id} ${verdict}`).join(', ')}${gap ? `${ids.length ? '; ' : ''}gap "${gap}"` : ''}`);
  return 0;
}
// What a finished page did with what it was given, said by the ledger (foundation.mjs) and not by hand. Only what changed is logged.
export function recordVerdicts(pairs, { args = [], dir = process.cwd() } = {}) {
  if (!fs.existsSync(path.join(dir, '.ff'))) return 0;
  const log = readJson(projectLog(dir), { version: 1, retrievals: [], verdicts: [], gaps: [] }), had = new Map((log.verdicts || []).map((v) => [v.id, v.verdict])), at = new Date().toISOString(), fresh = pairs.filter((p) => VERDICTS.includes(p.verdict) && had.get(p.id) !== p.verdict);
  if (!fresh.length) return 0;
  log.verdicts = [...(log.verdicts || []).filter((v) => !fresh.some((p) => p.id === v.id)), ...fresh.map((p) => ({ at, id: p.id, verdict: p.verdict, note: p.note || '', with: null, by: 'ledger' }))]; writeJson(projectLog(dir), log);
  appendGlobal(args, fresh.map((p) => ({ at, kind: 'verdict', project: projectId(dir), id: p.id, verdict: p.verdict, with: null })));
  return fresh.length;
}
export function reviewEvents(events) {
  const per = {};
  const get = (id) => (per[id] = per[id] || { retrieved: 0, ...Object.fromEntries(VERDICTS.map((v) => [v, 0])), redundantWith: {} });
  for (const ev of events) {
    if (ev.kind === 'retrieved') for (const id of ev.ids || []) get(id).retrieved += 1;
    if (ev.kind === 'verdict' && VERDICTS.includes(ev.verdict)) { const p = get(ev.id); p[ev.verdict] += 1; if (ev.verdict === 'redundant' && ev.with) p.redundantWith[ev.with] = (p.redundantWith[ev.with] || 0) + 1; }
  }
  const proposals = [];
  for (const [id, p] of Object.entries(per)) {
    if (p.retrieved >= 4 && p.used + p.adapted === 0 && p.unused >= 2) proposals.push({ id, change: 'review its metadata (fits, composition, direction): retrieved often, never used', evidence: `retrieved ${p.retrieved}, unused ${p.unused}` });
    if (p.failed >= 2) proposals.push({ id, change: 'run its rendered test and fix or archive it: failed in use twice', evidence: `failed ${p.failed}` });
    if (p.generic >= 2) proposals.push({ id, change: 'revise its principle or retire it: looked generic in use twice', evidence: `generic ${p.generic}` });
    for (const [w, n] of Object.entries(p.redundantWith)) if (n >= 2) proposals.push({ id, change: `consider merging with ${w}, or separating their metadata`, evidence: `redundant with ${w} ${n} times` });
    if (p.used + p.adapted >= 3 && p.failed === 0) proposals.push({ id, change: 'well used: worth a complete experience reference that exercises it', evidence: `used or adapted ${p.used + p.adapted}` });
  }
  return { entries: per, proposals, gaps: events.filter((e) => e.kind === 'gap').map((e) => e.text) };
}
function review() {
  const f = globalLog(argv);
  const events = [...(f ? readJson(f, { events: [] }).events : [])];
  const r = reviewEvents(events);
  if (flag('json')) { console.log(JSON.stringify(r, null, 1)); return 0; }
  console.log(`F.O.R.C.E. review: ${events.length} events${f ? ` in ${f}` : ''}. Nothing is changed; a person edits catalog.json or force.json, then runs node force.mjs bench.`);
  for (const [id, p] of Object.entries(r.entries).sort((a, b) => b[1].retrieved - a[1].retrieved)) console.log(`  ${id.padEnd(18)} retrieved ${p.retrieved}  ${VERDICTS.map((v) => `${v} ${p[v]}`).join('  ')}`);
  if (r.proposals.length) { console.log('\nProposals:'); for (const p of r.proposals) console.log(`  ${p.id}: ${p.change} (${p.evidence})`); }
  if (r.gaps.length) { console.log('\nGaps reported:'); for (const g of r.gaps.slice(-10)) console.log(`  - ${g}`); }
  return 0;
}

// ---- benchmark --------------------------------------------------------------------------
export function bench(cases, { noCache = true } = {}) {
  const index = loadIndex({ noCache });
  const rows = [];
  for (const c of cases) {
    const fp0 = fingerprint(c.brief, c.given || {});
    const fp = c.frame ? withFrame(fp0, c.frame) : fp0;
    const t0 = process.hrtime.bigint();
    const r = query(fp, { noCache: true, avoid: c.avoid || [] });
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    const ex = c.expect || {};
    const problems = [];
    if (ex.site && fp.site.value !== ex.site) problems.push(`site ${fp.site.value}, expected ${ex.site}`);
    if (ex.profile && fp.profile !== ex.profile) problems.push(`profile ${fp.profile}, expected ${ex.profile}`);
    for (const k of ex.constraints || []) if (!fp.constraints.includes(k)) problems.push(`constraint ${k} not detected`);
    for (const d of ex.unknown || []) if (!fp.unknown.includes(d)) problems.push(`${d} should be unknown`);
    for (const [d, vals] of Object.entries(ex.wants || {})) for (const v of vals) if (!fp.wants[d] || !fp.wants[d][v]) problems.push(`want ${d}:${v} not extracted`);
    const ids = r.selected.map((s) => s.id);
    for (const id of ex.never || []) if (ids.includes(id) || r.candidates.some((x) => x.id === id)) problems.push(`${id} retrieved, but the brief rules it out`);
    for (const [role, ok] of Object.entries(ex.roles || {})) {
      const got = r.selected.find((s) => s.role === role) || (r.covered[role] ? { id: r.covered[role] } : null);
      if (!got) problems.push(`no ${role} reference`);
      else if (!ok.includes(got.id)) problems.push(`${role} is ${got.id}, reviewed acceptable: ${ok.join(', ')}`);
    }
    const relevant = new Set([...(ex.relevant || []), ...Object.values(ex.roles || {}).flat()]);
    const precision = ids.length && relevant.size ? Number((ids.filter((id) => relevant.has(id)).length / ids.length).toFixed(2)) : null;
    const sel = ids.map((id) => index.byId[id]);
    let simSum = 0, pairs = 0;
    for (let i = 0; i < sel.length; i++) for (let j = i + 1; j < sel.length; j++) { simSum += similarity(sel[i], sel[j]); pairs += 1; }
    if (r.candidates.length > CONFIG.limits.candidates || r.selected.length > CONFIG.limits.select) problems.push('retrieval limits exceeded');
    for (const s of r.selected) if (!fs.existsSync(path.join(SKILL, s.source))) problems.push(`${s.id}: source missing`);
    rows.push({ id: c.id, brief: c.brief, selected: ids, roles: Object.fromEntries(r.selected.map((s) => [s.role, s.id])), precision, diversity: pairs ? Number((1 - simSum / pairs).toFixed(2)) : null, tokens: r.tokens, ms: Number(ms.toFixed(1)), passes: r.passes, problems });
  }
  const scored = rows.filter((r) => r.precision !== null);
  const summary = {
    cases: rows.length,
    passed: rows.filter((r) => !r.problems.length).length,
    precision: scored.length ? Number((scored.reduce((a, r) => a + r.precision, 0) / scored.length).toFixed(2)) : null,
    diversity: Number((rows.filter((r) => r.diversity !== null).reduce((a, r) => a + r.diversity, 0) / Math.max(1, rows.filter((r) => r.diversity !== null).length)).toFixed(2)),
    packetTokens: Math.round(rows.reduce((a, r) => a + r.tokens, 0) / Math.max(1, rows.length)),
    catalogTokens: Math.ceil(readText('catalog.json').length / 4),
    msPerQuery: Number((rows.reduce((a, r) => a + r.ms, 0) / Math.max(1, rows.length)).toFixed(1)),
  };
  return { summary, rows };
}

// ---- rendered check of layouts ---------------------------------------------------------
// The metadata says what a composition is; this measures what it renders, with the same facts the
// audit and the uniqueness gate use, so a layout cannot claim a first screen it does not make.
export async function renderCheck(entries, { widths = [1440, 390], out = null, atOnce = 4 } = {}) {
  const { launch, serve, sleep } = await import('./browser.mjs');
  const { DOM_FACTS, TEXT_COLLISIONS, designSignature } = await import('./design_facts.mjs');
  const { SECTION_FACTS, drift } = await import('./composition.mjs');
  const browser = await launch('force');
  const server = await serve(SKILL);
  const rows = [];
  // Pages are read at rest, each in a context of its own, so a few can be read side by side; the rows keep their order.
  const surfaces = loadIndex().entries.filter((x) => x.kind === 'surface').map((x) => x.id);
  const read = async (e, at) => {
    const row = { id: e.id, kind: e.kind, declared: e.signature || null, widths: {}, problems: [] };
    for (const w of widths) {
      const ctx = await browser.newContext({ viewport: { width: w, height: w >= 900 ? 900 : 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (err) => errors.push(String(err.message || err)));
      await page.goto(`${server.origin}/${e.source}`, { waitUntil: 'load' });
      // What a part draws belongs to the page: read it when every part stands, or the answer depends on the moment.
      await page.waitForFunction(() => { const c = document.documentElement.classList; return !c.contains('ff-js') || c.contains('ff-ready') || document.querySelector('[data-ff-failed]'); }, null, { timeout: 8000 }).catch(() => {});
      // A surface stands before its first picture does: in a cold browser the canvas comes a second later.
      await page.waitForFunction((ids) => [...document.querySelectorAll('[data-ff]')].filter((x) => { const r = x.getBoundingClientRect(); return ids.includes(x.dataset.ff) && r.top < innerHeight && r.bottom > 0 && !x.dataset.ffFailed; }).every((x) => x.matches('.is-live') || x.querySelector('.is-live')), surfaces, { timeout: 6000 }).catch(() => {});
      await sleep(250);
      // and when nothing is still fading in: a canvas at half its strength is not yet what leads the screen
      await page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().endTime !== Infinity), null, { timeout: 4000 }).catch(() => {});
      const dom = await page.evaluate(DOM_FACTS);
      const sig = designSignature(dom, null);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      const hits = await page.evaluate(TEXT_COLLISIONS).catch(() => []);
      if (out) { fs.mkdirSync(out, { recursive: true }); await page.screenshot({ path: path.join(out, `${e.id}-${w}.jpg`), type: 'jpeg', quality: 70 }); }
      row.widths[w] = { hero: sig ? sig.hero : 'unknown', lead: sig ? sig.lead : 'unknown', sequence: sig ? sig.sequence : [], overflow, collisions: hits.length };
      if (overflow > 1) row.problems.push(`${w}px: the page is ${overflow}px wider than the screen`);
      if (hits.length) row.problems.push(`${w}px: ${hits.length} text collision(s), e.g. ${JSON.stringify(hits[0]).slice(0, 120)}`);
      if (e.kind === 'section') { // it has no opening to measure: it stands as grammar.json says it does, nothing is cut off, and its part runs
        const [stands] = await page.evaluate(SECTION_FACTS, '[data-ff-section]'), l = GRAMMAR.layouts.find((x) => x.kit === e.id), off = w >= 900 && stands && l ? drift(l.grammar, stands.g) : [];
        if (off.length >= 3) row.problems.push(`${w}px: grammar.json says ${off.map((p) => `${p} ${l.grammar[p]}`).join(', ')}; it renders ${off.map((p) => stands.g[p]).join(', ')}`);
        const lost = await page.evaluate(() => ({ cut: [...document.querySelectorAll('main :is(p, h1, h2, h3, a, td, th, button)')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 1 && !x.closest('svg, [aria-hidden]') && (r.right > innerWidth + 1 || r.left < -1); }).map((x) => x.textContent.trim().slice(0, 30)), failed: [...document.querySelectorAll('[data-ff-failed]')].map((x) => `${x.dataset.ff}: ${x.dataset.ffFailed}`), waiting: [...document.querySelectorAll('[data-ff]:not([data-ff-mounted]):not([data-ff-failed])')].map((x) => x.dataset.ff) }));
        if (lost.cut.length) row.problems.push(`${w}px: runs off the screen: ${lost.cut.slice(0, 3).map((x) => `"${x}"`).join(', ')}`);
        for (const f of [...lost.failed, ...lost.waiting.map((x) => `${x} did not mount`)]) row.problems.push(`${w}px: ${f}`);
      }
      if (errors.length) row.problems.push(`${w}px: script error: ${errors[0]}`);
      await ctx.close();
    }
    const wide = row.widths[Math.max(...widths)];
    if (e.signature && e.signature.hero && wide.hero !== e.signature.hero) row.problems.push(`declares hero ${e.signature.hero}, renders ${wide.hero}`);
    if (e.signature && e.signature.lead && e.signature.lead !== 'interface' && wide.lead !== e.signature.lead) row.problems.push(`declares lead ${e.signature.lead}, renders ${wide.lead}`);
    rows[at] = row;
  };
  try {
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(atOnce, entries.length) }, async () => { while (next < entries.length) { const at = next++; await read(entries[at], at); } }));
  } finally { await server.close(); await browser.close(); }
  return rows;
}
async function checkRendered() {
  const index = loadIndex();
  const ids = positional();
  let es = ids.length ? ids.map((id) => index.byId[id] || die(`no entry "${id}"`)) : index.entries.filter((e) => ['composition', 'section', 'experience'].includes(e.kind));
  if (opt('kind')) es = es.filter((e) => e.kind === opt('kind'));
  if (!es.length) die('nothing to check: layouts, sections and experiences are rendered here; moments and surfaces with kit.mjs check');
  const { outDir } = await import('./evidence.mjs');
  const out = outDir('force-check', new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19));
  const rows = await renderCheck(es, { out, atOnce: Math.max(1, Math.min(8, parseInt(opt('at-once'), 10) || 4)) });
  const bad = rows.filter((r) => r.problems.length);
  if (flag('json')) console.log(JSON.stringify({ pass: !bad.length, out, rows }, null, 1));
  else {
    for (const r of rows) console.log(`${r.problems.length ? 'FAIL' : 'ok  '} ${r.id.padEnd(18)} ${Object.entries(r.widths).map(([w, v]) => `${w}: ${v.hero}/${v.lead}`).join('  ')}${r.problems.length ? '\n       ' + r.problems.join('\n       ') : ''}`);
    console.log(`\n${rows.length - bad.length}/${rows.length} render as declared. Screens: ${out}`);
  }
  return bad.length ? 1 : 0;
}

// ---- command line -------------------------------------------------------------------------
// What a build keeps of a retrieval (plan.json, frames[].refs): enough to print the packet of any stage again.
export function refsOf(result) {
  const why = (s) => Object.entries(s.why).filter(([d, v]) => d !== 'quality' && d !== 'register' && v.hit.length).map(([d, v]) => `${d} ${v.hit.join('+')}`).join(' · ');
  return { key: result.key, profile: result.profile, passes: result.passes, selected: result.selected.map((x) => ({ id: x.id, kind: x.kind, role: x.role, fit: x.roles[x.role], matched: why(x) })), candidates: result.candidates.map((x) => ({ id: x.id, fit: x.fit })), packet: result.packet, tokens: result.tokens };
}

// The same three references, cut to what one stage decides. A sketch is drawn from principles: it is told no source, because
// a part that is opened first becomes the idea. The signature gets the motion reference alone. The build gets the files.
export const STAGES = { sketch: ['structure', 'visual'], motion: ['motion'], build: ['structure', 'motion', 'visual'] };
export function stagePacket(frame, stage, index = loadIndex()) {
  const t = frame.treatment || null, picked = ((frame.refs && frame.refs.selected) || []).filter((r) => STAGES[stage].includes(r.role) && index.byId[r.id]);
  const here = t ? { structure: `the opening: ${(t.opening || []).map((o) => o.beat).slice(0, 1).join('') || t.title}`, motion: `the signature, on ${(t.signature || {}).trigger}: ${(t.signature || {}).moment}`, visual: `the world of the idea: ${t.rule || t.idea}` } : {};
  const L = [`F.O.R.C.E. for the ${stage === 'build' ? 'build' : stage === 'motion' ? 'signature' : 'sketches'} · frame ${frame.label} · ${picked.length} reference(s)`];
  for (const r of picked) {
    const e = index.byId[r.id];
    L.push('', `${ROLE_LABEL[r.role]} · ${e.name}${stage === 'sketch' ? '' : ` (${e.id})`} · fit ${r.fit}`);
    if (here[r.role]) L.push(`  Serves       ${here[r.role]}`);
    if (r.matched) L.push(`  Chosen for   ${r.matched}`);
    L.push(`  Learn        ${e.principle}`, `  Adapt        ${e.adapt}`, `  Leave        ${e.dontCopy}`);
    if (stage === 'sketch') continue;
    L.push(`  Needs        ${[e.needs, `tech ${e.tech.join(', ')}`, `cost ${e.cost}`].filter(Boolean).join('; ')}`, `  Phone        ${e.narrow}  Reduced: ${e.reduced}`);
    if ((e.avoid || []).length) L.push(`  Limits       ${e.avoid.join('; ')}`);
    L.push(`  Source       ${e.source}${e.kind === 'moment' || e.kind === 'surface' ? `  (node kit.mjs show ${e.id})` : ''}`);
  }
  if (!picked.length) L.push('Nothing in the catalogue fits this stage well enough. Work from the idea and the references the plan routes to.');
  L.push('', stage === 'sketch' ? 'Principles only. The sketch is drawn from the idea; the files come with the build: node force.mjs packet --stage build' : 'Read only these. Take the principle, never the look.');
  return L.join('\n');
}

function frameFromPlan(label) {
  const plan = readJson(path.join(process.cwd(), '.ff', 'plan.json'), null);
  if (!plan) die('no .ff/plan.json here: run start.mjs first, or give --structure/--narrative/--medium', 1);
  const f = plan.frames.find((x) => x.label === String(label).toUpperCase());
  if (!f) die(`no frame ${label} in the plan`);
  if (f.treatment) return { plan, frame: null, treatment: f.treatment, label: f.label };
  return { plan, frame: { label: f.label, structure: f.structure.id, narrative: f.narrative.id, medium: f.medium.id, lensFamily: f.lens.family } };
}

function main() {
  const cmd = argv[0];
  if (!cmd || cmd === '-h' || cmd === '--help') {
    const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
    console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    return cmd ? 0 : 2;
  }
  const wrong = optionError(argv, { values: ['site', 'level', 'section', 'register', 'scope', 'frame', 'structure', 'narrative', 'medium', 'avoid', 'candidates', 'select', 'kind', 'category', 'file', 'verdict', 'note', 'with', 'gap', 'history', 'stage', 'at-once'], flags: ['json', 'explain', 'source', 'no-cache', 'no-history'] });
  if (wrong) die(wrong);
  if (cmd === 'fingerprint') {
    const brief = positional().join(' ');
    if (!brief) die('give the brief in quotes');
    let fp;
    try { fp = fingerprint(brief, { site: opt('site'), register: opt('register'), scope: opt('scope') }); } catch (e) { die(e.message); }
    if (flag('json')) console.log(JSON.stringify(fp, null, 1));
    else {
      console.log(`goal      ${fp.goal}\nsite      ${fp.site.value} (${fp.site.source})\nregister  ${fp.register.value} (${fp.register.source}) · scope ${fp.scope} · profile ${fp.profile}`);
      for (const [d, w] of Object.entries(fp.wants)) if (Object.keys(w).length) console.log(`${d.padEnd(9)} ${Object.entries(w).map(([v, s]) => `${v} (${s})`).join(', ')}`);
      console.log(`unknown   ${fp.unknown.join(', ') || 'none'}\nconstraints ${fp.constraints.join(', ') || 'none'}`);
    }
    return 0;
  }
  if (cmd === 'query') {
    let brief = positional().join(' ');
    let frame = null, found = null;
    if (opt('frame')) { const r = frameFromPlan(opt('frame')); frame = r.frame; if (r.treatment) found = r; brief = brief || r.plan.brief; }
    if (!brief) die('give the brief in quotes (or --frame inside a build)');
    if (opt('structure') || opt('narrative') || opt('medium')) frame = { ...(frame || {}), structure: opt('structure') || frame?.structure, narrative: opt('narrative') || frame?.narrative, medium: opt('medium') || frame?.medium };
    let fp;
    try { fp = withFrame(fingerprint(brief, { site: opt('site'), register: opt('register'), scope: opt('scope') }), frame); if (found) fp = withFrame(withTreatment(fp, found), frame ? { ...frame, label: found.label } : null); } catch (e) { die(e.message); }
    const limits = {};
    if (opt('candidates')) limits.candidates = Math.max(1, Math.min(10, Number(opt('candidates'))));
    if (opt('select')) limits.select = Math.max(1, Math.min(3, Number(opt('select'))));
    const history = flag('no-history') ? {} : loadHistory(historyFile(argv));
    const inBuild = fs.existsSync(path.join(process.cwd(), '.ff'));
    const r = query(fp, { avoid: (opt('avoid') || '').split(',').filter(Boolean), limits, history, noCache: flag('no-cache'), cacheDir: inBuild ? path.join(process.cwd(), '.ff', 'force-cache') : null });
    if (inBuild) recordRetrieval(r, { frame: frame?.label || found?.label || null, args: argv });
    if (flag('json')) console.log(JSON.stringify(r, null, 1));
    else {
      console.log(r.packet);
      if (flag('explain')) for (const c of r.candidates) console.log(`  ${c.id.padEnd(18)} fit ${String(c.fit).padStart(5)}  ${Object.entries(c.roles).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
      console.log(`(${r.tokens} tokens · ${r.ms.toFixed(1)} ms${r.cached ? ' · cached' : ''})`);
    }
    return r.selected.length ? 0 : 1;
  }
  if (cmd === 'packet') {
    const planFile = path.join(process.cwd(), '.ff', 'plan.json');
    if (!fs.existsSync(planFile)) die('no .ff/plan.json here', 1);
    const plan = readJson(planFile, null);
    const bent = !plan || typeof plan !== 'object' || !Array.isArray(plan.frames) ? 'it holds no plan' : shapeError(plan, SHAPES.plan);
    if (bent) die(`cannot read .ff/plan.json (${bent}): node start.mjs check-proposal writes it again`);
    const label = (opt('frame') || plan.chosen?.label || '').toUpperCase();
    const f = plan.frames.find((x) => x.label === label);
    if (!f) die(label ? `no frame ${label}` : 'no frame chosen yet: name one with --frame', 1);
    if (!f.refs) die(`frame ${label} has no packet (made by an older start.mjs): node force.mjs query --frame ${label}`, 1);
    const stage = opt('stage');
    if (stage && !STAGES[stage]) die(`--stage takes ${Object.keys(STAGES).join(', ')}`);
    if (stage && !flag('json')) { console.log(stagePacket(f, stage)); return 0; }
    if (flag('json')) console.log(JSON.stringify(f.refs, null, 1)); else console.log(f.refs.packet);
    return 0;
  }
  if (cmd === 'show') {
    const id = positional()[0];
    const index = loadIndex();
    const e = index.byId[id];
    if (!e) die(`no entry "${id}". node force.mjs list`);
    if (flag('json')) { console.log(JSON.stringify(e, null, 1)); return 0; }
    console.log(`${e.id}: ${e.name} (${e.kind}; ${e.categories.join(', ')}; tier ${e.tier})`);
    for (const k of ['job', 'principle', 'adapt', 'dontCopy', 'needs', 'narrow', 'reduced', 'markup']) if (e[k]) console.log(`  ${k.padEnd(10)} ${e[k]}`);
    for (const k of ['fits', 'sections', 'composition', 'structures', 'direction', 'media', 'motion', 'narratives', 'triggers', 'tech', 'pairs', 'uses']) if ((e[k] || []).length) console.log(`  ${k.padEnd(10)} ${e[k].join(', ')}`);
    if (e.signature) console.log(`  signature  ${JSON.stringify(e.signature)}`);
    console.log(`  source     ${e.source}\n  checked in ${e.checkedIn.join(', ')}`);
    if (flag('source')) console.log('\n' + fs.readFileSync(path.join(SKILL, e.source), 'utf8'));
    return 0;
  }
  if (cmd === 'list') {
    let es = loadIndex().entries;
    if (opt('kind')) es = es.filter((e) => e.kind === opt('kind'));
    if (opt('level')) es = es.filter((e) => e.level === opt('level'));
    if (opt('section')) es = es.filter((e) => (e.sections || []).includes(opt('section')));
    if (opt('site')) es = es.filter((e) => (e.fits || []).includes(opt('site')));
    if (opt('category')) es = es.filter((e) => e.categories.includes(opt('category')));
    if (flag('json')) { console.log(JSON.stringify(es.map(({ features, sets, ...e }) => e), null, 1)); return 0; }
    for (const e of es) console.log(`${e.id.padEnd(27)} ${e.kind.padEnd(11)} ${e.level.padEnd(10)} ${e.categories.join(',').padEnd(28)} ${e.job.slice(0, 90)}`);
    console.log(`\n${es.length} entries. node force.mjs show <id>`);
    return 0;
  }
  if (cmd === 'validate') {
    const v = validate();
    if (flag('json')) console.log(JSON.stringify(v, null, 1));
    else {
      console.log(`F.O.R.C.E. catalogue: ${v.entries} entries (${Object.entries(v.counts).map(([k, n]) => `${n} ${k}`).join(', ')}) · ${v.ok ? 'valid' : `${v.errors.length} error(s)`}`);
      for (const e of v.errors) console.log(`  ERROR ${e}`);
      for (const w of v.warnings) console.log(`  WARN  ${w}`);
    }
    return v.ok ? 0 : 1;
  }
  if (cmd === 'bench') {
    const file = opt('file');
    if (!file) die('give the benchmark: --file <bench.json> (the repository keeps one in tests/fixtures/force/bench.json)');
    const cases = readJson(path.resolve(file), null);
    if (!cases || !Array.isArray(cases.cases)) die(`${file}: expected { "cases": [...] }`);
    const r = bench(cases.cases);
    if (flag('json')) console.log(JSON.stringify(r, null, 1));
    else {
      for (const row of r.rows) console.log(`${row.problems.length ? 'FAIL' : 'ok  '} ${row.id.padEnd(28)} ${Object.entries(row.roles).map(([k, v]) => `${k[0]}:${v}`).join(' ').padEnd(56)} p ${row.precision ?? '—'} d ${row.diversity ?? '—'} ${row.tokens}t${row.problems.length ? '\n       ' + row.problems.join('\n       ') : ''}`);
      const s = r.summary;
      console.log(`\n${s.passed}/${s.cases} cases as reviewed · precision ${s.precision} · diversity ${s.diversity} · packet ${s.packetTokens} tokens (whole catalogue ${s.catalogTokens}) · ${s.msPerQuery} ms a query`);
    }
    return r.summary.passed === r.summary.cases ? 0 : 1;
  }
  if (cmd === 'check') return checkRendered();
  if (cmd === 'feedback') return feedback();
  if (cmd === 'review') return review();
  die(`unknown command "${cmd}". See --help.`);
}

if (isMain) Promise.resolve(main()).then((code) => process.exit(code ?? 0), (e) => { console.error('force: ' + (e && e.stack || e)); process.exit(2); });
