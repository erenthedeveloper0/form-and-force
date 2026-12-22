// SPDX-License-Identifier: MIT
// The rules of a scored page (references/flow.md): what an arc asks of its acts, what a page may carry in each
// register, how long an act may run, what must cross every seam, and how the score follows the taste brief. flow.mjs,
// storyboard.mjs, assemble.mjs, seams.mjs and gate.mjs hold a score to them. Data: arcs.json and techniques.json.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fileDigest, findBuild } from './evidence.mjs';
import { said, tiedTo, vocabulary } from './concept.mjs';
import { rng } from './propose.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => JSON.parse(fs.readFileSync(path.join(HERE, f), 'utf8'));
export const ARCS = read('arcs.json'), VOCAB = read('techniques.json');
export const arcOf = (id) => ARCS.arcs.find((a) => a.id === id) || null;
export const techOf = (id) => VOCAB.techniques.find((t) => t.id === id) || null;
export const handoffOf = (id) => VOCAB.handoffs.find((h) => h.id === id) || null;
export const ROLES = ['open', 'explain', 'prove', 'decide', 'act', 'close'], LOUDS = ['quiet', 'mid', 'loud'];
const GPU = ['webgl', 'webgpu', 'three'], LICENCES = /^(?:CC0|CC[- ]BY(?:[- ]SA)?(?: ?\d(?:\.\d)?)?|public domain|own work|the owner'?s?|MIT|Apache-2\.0)\b/i;
// Kinds of material that come from outside the page's own code, so they carry an origin and a licence.
const BROUGHT = ['model', 'photo', 'film', 'scan'];
const ADJECTIVE = /\b(nice|cool|smooth|subtle|premium|polish(?:ed)?|modern|clean|sleek|engaging|delight\w*|beautiful|stunning|awesome|good)\b(?:\s+\w+){0,2}\s*$/i;
const list = (v) => (Array.isArray(v) ? v : []);
const level = (a) => LOUDS.indexOf(a.loud);

export const readJson = (f) => { try { const d = JSON.parse(fs.readFileSync(f, 'utf8')); return d && typeof d === 'object' && !Array.isArray(d) ? d : null; } catch { return null; } };
// Everything a score is read beside: the facts, the taste brief, the chosen frame.
export function loadBuild(cwd = process.cwd()) {
  const dir = findBuild(cwd) || cwd, at = (f) => readJson(path.join(dir, '.ff', f)), direction = at('direction.json'), plan = at('plan.json'), subject = (direction && direction.subject) || {};
  const frame = plan && plan.chosen ? list(plan.frames).find((f) => f.label === plan.chosen.label) || null : null;
  return { dir, subject, plan, frame, treatment: (frame && frame.treatment) || null, taste: at('taste.json'), flow: at('flow.json'), register: (plan && plan.register) || null, scope: (plan && plan.scope) || 'L' };
}
const brandName = (s) => (s && s.brand && s.brand.name && (s.brand.name.text || s.brand.name)) || '';

// ---- three arcs, from three families, away from the last runs -----------------------------------
export function dealArcs(seed, recent = [], n = 3) {
  const rand = rng(`arcs:${seed}`), shuffled = (a) => a.map((x) => [rand(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const fresh = ARCS.arcs.filter((a) => !recent.includes(a.id)), out = [];
  for (const f of shuffled(Object.keys(ARCS.families))) { const a = shuffled(fresh.filter((x) => x.family === f))[0]; if (a && out.length < n) out.push(a); }
  return out;
}

// ---- does the page have the shape it names ------------------------------------------------------
// A number with its unit, so that 2 km stands above 90 m and a year above a day. An unknown unit counts as it is written.
const UNITS = { km: 1e3, m: 1, cm: 1e-2, mm: 1e-3, µm: 1e-6, um: 1e-6, nm: 1e-9, t: 1e3, kg: 1, g: 1e-3, years: 31557600, year: 31557600, days: 86400, day: 86400, hours: 3600, hour: 3600, h: 3600, minutes: 60, minute: 60, min: 60, seconds: 1, second: 1, s: 1, ms: 1e-3 };
const num = (v) => { const m = /(-?\d+(?:[.,]\d+)?)\s*([a-zµ]+)?/i.exec(String(v ?? '')); return m ? Number(m[1].replace(',', '.')) * (Object.hasOwn(UNITS, (m[2] || '').toLowerCase()) ? UNITS[m[2].toLowerCase()] : 1) : NaN; };
const clock = (v) => { const m = /^\s*(\d{1,2}):(\d{2})\s*$/.exec(String(v ?? '')); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : NaN; };
export function arcFaults(arc, acts, peak) {
  const out = [], r = arc.rule, steps = acts.map((a) => ({ id: a.id, v: a.step == null ? '' : String(a.step) })).filter((s) => said(s.v, 1)), where = acts.findIndex((a) => a.id === peak), share = where / Math.max(1, acts.length - 1);
  const word = (s, ...of) => of.find((w) => new RegExp(`^${w}\\b`, 'i').test(String(s.v).trim())) || null;
  const asks = `each act's "step" says ${arc.step}`;
  if (r.type === 'peak') {
    if (share < r.from - 1e-9 || share > r.to + 1e-9) out.push(`the peak ${peak} is ${Math.round(share * 100)}% of the way through; in this arc it stands between ${r.from * 100}% and ${r.to * 100}%`);
    if (r.hush && where > 0 && acts[where - 1].loud === 'loud') out.push(`${acts[where - 1].id}, just before the turn, is loud: the turn needs a quieter act to turn from`);
    if (r.rise) { const dips = acts.slice(1, where + 1).filter((a, i) => level(a) < level(acts[i])).map((a) => a.id); if (dips.length > 1) out.push(`it falls back at ${dips.join(', ')}; a crescendo gives way once at most before its peak`); }
  } else if (r.type === 'falls' || r.type === 'rises') {
    const n = steps.map((s) => ({ ...s, n: num(s.v) })).filter((s) => Number.isFinite(s.n)), f = r.factor || 1;
    if (n.length < r.least) out.push(`${n.length} act(s) carry a number; at least ${r.least} do (${asks})`);
    for (let i = 1; i < n.length; i++) if (r.type === 'falls' ? !(n[i].n < n[i - 1].n && (f === 1 || n[i].n * f <= n[i - 1].n)) : !(n[i].n > n[i - 1].n)) { out.push(`${n[i - 1].id} stands at ${n[i - 1].v} and ${n[i].id} at ${n[i].v}: it ${r.type === 'falls' ? `falls${f > 1 ? ` to a half or less` : ''}` : 'grows'} from act to act`); break; }
  } else if (r.type === 'theme') {
    if (steps.length < r.least) out.push(`${steps.length} variation(s); at least ${r.least} (${asks})`);
    const same = steps.filter((s, i) => steps.findIndex((x) => x.v.trim().toLowerCase() === s.v.trim().toLowerCase()) !== i).map((s) => s.id); if (same.length) out.push(`${same.join(', ')} changes what an act before it changed`);
  } else if (r.type === 'refrain') {
    const at = acts.map((a, i) => (word({ v: a.step }, 'refrain') ? i : -1)).filter((i) => i >= 0);
    if (at.length < r.least) out.push(`the refrain is heard ${at.length} time(s); at least ${r.least} (${asks})`);
    if (at.some((x, i) => i && x - at[i - 1] < 2)) out.push('two refrains stand side by side: an episode goes between them');
  } else if (r.type === 'turns') {
    const seq = steps.map((s) => word(s, 'call', 'response')).filter(Boolean); let pairs = 0;
    for (let i = 0; i < seq.length; i++) if (seq[i] === 'call' && seq[i + 1] === 'response') { pairs++; i++; } else { out.push(`the ${seq[i]} at ${steps[i] ? steps[i].id : '?'} has no ${seq[i] === 'call' ? 'answer' : 'call before it'}`); break; }
    if (pairs < r.pairs) out.push(`${pairs} exchange(s); at least ${r.pairs} (${asks})`);
  } else if (r.type === 'worlds') {
    const seq = steps.map((s) => word(s, 'both', 'A', 'B')).filter(Boolean), alone = seq.filter((x) => x !== 'both'), changes = alone.filter((x, i) => i && x.toLowerCase() !== alone[i - 1].toLowerCase()).length, met = seq.indexOf('both');
    if (changes < r.changes) out.push(`it changes place ${changes} time(s); at least ${r.changes} (${asks})`);
    if (met < 0) out.push('the two worlds never meet: one act has the step "both"'); else if (met < seq.length / 2) out.push('the worlds meet in the first half; they meet late, or nothing is waited for');
  } else if (r.type === 'case') {
    const seq = steps.map((s) => ({ id: s.id, w: word(s, 'question', 'lead', 'false', 'answer') })).filter((s) => s.w), at = (w) => seq.findIndex((s) => s.w === w), answer = acts.findIndex((a) => word({ v: a.step }, 'answer'));
    if (at('question') !== 0) out.push(`it opens on the question (${asks})`);
    if (at('false') < 0) out.push('no lead turns out to be false: without one it is a list of features');
    if (answer < 0 || answer / Math.max(1, acts.length - 1) < r.after) out.push('the answer comes in the second half'); else if (seq.some((s, i) => s.w === 'false' && i > at('answer'))) out.push('a false lead comes after the answer');
  } else if (r.type === 'clock') {
    const n = steps.map((s) => ({ ...s, n: clock(s.v) })), bad = n.filter((s) => !Number.isFinite(s.n)); if (bad.length) out.push(`${bad.map((s) => s.id).join(', ')}: ${asks}`);
    const ok = n.filter((s) => Number.isFinite(s.n)); if (ok.length < r.least) out.push(`${ok.length} act(s) have an hour; at least ${r.least}`);
    let nights = 0; for (let i = 1; i < ok.length; i++) if (ok[i].n <= ok[i - 1].n) nights++; if (nights > 1 || (nights === 1 && ok[ok.length - 1].n >= ok[0].n)) out.push('the hours do not run forward through one day');
  } else if (r.type === 'take') {
    const hand = acts.slice(1).map((a) => a.enter && a.enter.handoff), moved = hand.filter((h) => { const x = handoffOf(h); return x && ['view', 'carried'].includes(x.group); }).length;
    if (hand.includes('cut')) out.push('a hard cut ends the take: every act is reached by moving on');
    if (moved / Math.max(1, hand.length) < r.share) out.push(`${moved} of ${hand.length} seams move the view or carry something along; at least ${Math.round(r.share * 100)}% in one take`);
  }
  return out;
}

// ---- the score ----------------------------------------------------------------------------------
export function checkFlow(flow, ctx = {}) {
  const issues = [], fail = (where, text) => issues.push({ level: 'fail', where, text }), warn = (where, text) => issues.push({ level: 'warn', where, text });
  const register = ctx.register || flow.register || 'composed', scope = String(ctx.scope || flow.scope || 'L').toUpperCase(), B = VOCAB.budgets[register] || VOCAB.budgets.composed, taste = ctx.taste || null, subject = ctx.subject || {};
  const facts = list(subject.facts).length ? new Map(subject.facts.map((f) => [f.id, f])) : null, own = vocabulary(facts ? [...facts.values()] : []), name = brandName(subject);
  const stands = (where, id, line, what) => {   // a fact that exists, and a line that is really about it
    if (!said(id, 1)) return fail(where, `${what}: name the fact it stands on`);
    if (facts && !facts.has(id)) return fail(where, `${id} is not a fact in .ff/direction.json`);
    if (facts && line && !tiedTo(line, facts.get(id).text, own, name)) return fail(where, `"${String(line).slice(0, 60)}" shares nothing with ${id} (${facts.get(id).text.slice(0, 70)}): say what in the fact makes this true`);
    return true;
  };
  if (!VOCAB.budgets[register]) fail('register', `register is one of ${Object.keys(VOCAB.budgets).join(', ')}`);
  const acts = list(flow.acts).filter((a) => a && typeof a === 'object'), ids = acts.map((a) => a.id), at = (id) => ids.indexOf(id), sig = flow.signature || {}, ret = sig.returns || {}, L = VOCAB.lengths;

  // 1. The shape.
  const shape = flow.arc || {}, arc = arcOf(shape.id), peak = acts[at(shape.peak)];
  if (!arc) fail('arc', `the shape of the page: ${ARCS.arcs.map((a) => a.id).join(', ')} (node flow.mjs arcs)`);
  if (!said(shape.why, 6)) fail('arc.why', 'why this subject has this shape, in a sentence');
  if (!peak) fail('arc.peak', 'the id of the act the page is remembered for'); else if (peak.loud !== 'loud') fail('arc.peak', `${peak.id} is the peak and is ${peak.loud}: the peak is loud`);
  if (arc && peak) for (const t of arcFaults(arc, acts, peak.id)) fail(`arc ${arc.id}`, t);
  if (arc && list(ctx.recentArcs).includes(arc.id) && !said(shape.again, 5)) fail('arc', `${arc.id} shaped one of the last runs: take another, or say why again in arc.again`);

  // 2. The verb, and its two states.
  const verb = flow.verb || {}, V = VOCAB.verbs[verb.id];
  if (!V) fail('verb', `name the verb: ${Object.keys(VOCAB.verbs).join(', ')} (node flow.mjs vocab)`);
  else {
    stands('verb.fact', verb.fact, null, V.needs);
    if (['reveal', 'transform'].includes(verb.id)) { const s = list(verb.states); if (s.length !== 2 || !s.every((x) => said(x, 2)) || s[0].trim().toLowerCase() === s[1].trim().toLowerCase()) fail('verb.states', `${verb.id} moves between two true states of one subject: give both, a few words each`); }
  }

  // 3. The acts.
  const least = { M: 2, L: 5, XL: 6 }[scope] || 5;
  if (acts.length < least) fail('acts', `${acts.length} act(s); ${scope} work composes at least ${least}, from the opening to the close`);
  if (new Set(ids).size !== ids.length || ids.some((i) => !/^[A-Za-z][\w-]*$/.test(i || ''))) fail('acts', 'each act has an id of its own, letters and digits');
  let screens = 0;
  for (const [i, a] of acts.entries()) {
    const w = `acts.${a.id || i}`, t = a.technique != null ? techOf(a.technique) : null, loud = a.loud !== 'quiet';
    if (!said(a.title, 1)) fail(w, 'no title');
    if (!ROLES.includes(a.role)) fail(w, `role is one of ${ROLES.join(', ')}`);
    if (!LOUDS.includes(a.loud)) fail(w, `loud is one of ${LOUDS.join(', ')}`);
    if (!said(a.task, 4)) fail(w, 'task: what the visitor learns or does here, in a sentence');
    if (!said(a.owner, 1)) fail(w, 'owner: which builder makes this act');
    // Length, by what the act is for.
    const cap = a.id === sig.act || a.id === ret.act ? L.signature : L[a.role] || 2, n = Number(a.screens), held = Number(a.held || 0);
    if (!(n > 0)) fail(w, `screens: how long it runs, in screens (a ${a.role || 'plain'} act up to ${cap})`);
    else { screens += n; if (n > cap && !said(a.long, 5)) fail(w, `${n} screens; ${a.id === sig.act ? 'the signature' : a.id === ret.act ? 'its return' : `an act that ${{ open: 'opens', explain: 'explains', prove: 'proves', decide: 'helps decide', act: 'asks', close: 'closes' }[a.role] || 'explains'}`} runs ${cap} at most, or says in "long" what fills them (a default)`); }
    if (held > L.held) fail(w, `holds the scroll for ${held} screens; ${L.held} at most, or visitors lose their place`); else if (n > 0 && held > n) fail(w, `holds ${held} screens of its ${n}`);
    if (a.technique != null) {
      if (!t) fail(w, `"${a.technique}" is not in the vocabulary (node flow.mjs vocab)`);
      else if (stands(w, a.fact, said(a.earned, 6) ? a.earned : null, `${t.id} is earned if ${t.earnedIf}`) && !said(a.earned, 6)) fail(w, `earned: why ${t.id} is true here and not decoration (${t.earnedIf})`);
      if (t && !said(a.shows, 6)) fail(w, `shows: what is seen to happen here, in this act's own terms and not the vocabulary's`);
    } else if (loud) fail(w, `a ${a.loud} act names its technique; only a quiet act may have none`);
    if (['decide', 'act'].includes(a.role) && a.loud === 'loud') fail(w, `the visitor ${a.role === 'act' ? 'acts' : 'decides'} here: this act is quiet or mid, never loud`);
    // The seam before it.
    if (i > 0) {
      const e = a.enter || {}, h = handoffOf(e.handoff), weak = Object.hasOwn(VOCAB.weak, e.handoff || '');
      if (!h && !weak) fail(w, `enter.handoff: how it is reached from ${ids[i - 1]} (${VOCAB.handoffs.map((x) => x.id).join(', ')}); nothing simply appears`);
      else if (h) {
        if (!said(e.how, 6)) fail(w, `enter.how: what the visitor sees while ${ids[i - 1]} becomes ${a.id}`);
        if (h.group !== 'stops' && !said(e.crosses, 1)) fail(w, `enter.crosses: what goes over the seam (${h.id} needs ${h.needs})`);
        if (h.id === 'settle' && a.loud === 'loud') fail(w, 'settle leads into a quiet act, not a loud one');
      }
    }
    const det = list(a.details).filter((d) => said(d, 3));
    if (loud && det.length < 2) fail(w, `${det.length} small response(s): a ${a.loud} act lists at least two (what each hover, press, focus or number does)`);
    for (const d of det) if (ADJECTIVE.test(d)) fail(w, `"${d.slice(0, 50)}" is an adjective, not a response: say what changes, on what input`);
    if (loud && t) { if (!said(a.reduced, 3)) fail(w, `reduced: the designed version under reduced motion (${t.reduced})`); if (!said(a.phone, 3)) fail(w, `phone: what touch gets (${t.phone})`); }
    // What it is made of, wherever it is looked at closely.
    if (a.loud === 'loud') {
      const m = a.material || {}, kinds = ['type', 'code', 'interface', ...BROUGHT];
      if (!kinds.includes(m.kind)) fail(`${w}.material`, `kind is one of ${kinds.join(', ')}`);
      else {
        if (!said(m.what, 4)) fail(`${w}.material`, 'what: the surface, how light falls on it, and what is seen up close');
        if (BROUGHT.includes(m.kind) && (!said(m.origin, 1) || !LICENCES.test(String(m.licence || '')))) fail(`${w}.material`, `a ${m.kind} has an origin (a page, polyhaven:<id>, ambientcg:<id>, the owner, or made for this page) and a licence (CC0, CC BY, public domain, own work, the owner's)`);
        if (m.kind === 'code' && t && t.medium.some((x) => GPU.includes(x)) && !said(m.lit, 2)) warn(`${w}.material`, 'drawn by code alone, this stayed at 2 of 5 for material through four rounds of the first scored build. Say in "lit" which light map, scan or photograph it is lit or surfaced with (assets.mjs material search)');
      }
    }
  }
  const total = L.page[register] || 13; if (screens > total && !said(flow.long, 5)) fail('acts', `${Math.round(screens * 10) / 10} screens in all; a ${register} page runs ${total} at most, or says why in "long" (a default)`);

  // 4. One signature: its verb, its versions, its return.
  const sigAct = acts[at(sig.act)], st = techOf(sig.technique);
  if (!sigAct) fail('signature.act', 'the id of the act that holds the signature');
  if (!st) fail('signature.technique', 'the technique of the signature, from the vocabulary');
  else {
    if (V && st.verb !== verb.id) fail('signature.technique', `${st.id} does "${st.verb}", but the page's verb is "${verb.id}": the signature is where the verb is spent`);
    if (sigAct && sigAct.technique !== sig.technique) fail('signature', `act ${sig.act} uses ${sigAct.technique || 'no technique'}, not the signature's ${sig.technique}`);
    if (sigAct && sigAct.loud !== 'loud') fail('signature', `act ${sig.act} holds the signature, so it is loud`);
  }
  if (sigAct && at(sig.act) > 1 && !said(sig.promise, 5)) fail('signature.promise', 'it is first met after the second act, where a quarter of the attention is gone: what in the opening promises it');
  for (const k of ['phone', 'reduced', 'keyboard']) if (!said(sig[k], 3)) fail(`signature.${k}`, `the signature's designed ${k} version, in a sentence`);
  if (!list(sig.input).length) fail('signature.input', 'what drives it: pointer, scroll, drag, press, time, touch-hold, keys');
  if (at(ret.act) < 0) fail('signature.returns', 'the act where the signature comes back, changed (the end pays off the beginning)');
  else if (sigAct && at(ret.act) <= at(sig.act)) fail('signature.returns', 'the return comes after the signature');
  if (!said(ret.change, 4)) fail('signature.returns.change', 'what is different when it comes back');
  const again = acts.filter((a) => a.technique && a.technique === sig.technique && a.id !== sig.act && a.id !== ret.act).map((a) => a.id);
  if (again.length) fail('signature', `${sig.technique} is used again in ${again.join(', ')}: the signature is spent once and returns once`);

  // 5. One thread, from the first screen to the last.
  const th = flow.thread || {}, changes = Object.entries(th.changes && typeof th.changes === 'object' ? th.changes : {}).filter(([, v]) => said(v, 3));
  if (!said(th.what, 1)) fail('thread', 'one small thing that travels the whole page: a line, a mark, a number, a light');
  else {
    stands('thread.fact', th.fact, null, 'the thread comes from the subject');
    if (!said(th.opens, 4)) fail('thread.opens', `how it appears in ${ids[0] || 'the opening'}`);
    if (!said(th.closes, 4)) fail('thread.closes', `what has become of it in ${ids[ids.length - 1] || 'the close'}`); else if (String(th.closes).trim().toLowerCase() === String(th.opens).trim().toLowerCase()) fail('thread.closes', 'it ends as it began: something happened to it on the way');
    const lost = changes.filter(([k]) => at(k) < 0).map(([k]) => k); if (lost.length) fail('thread.changes', `${lost.join(', ')} is not an act`);
    if (changes.length < Math.min(2, Math.max(1, acts.length - 2))) fail('thread.changes', `it changes in ${changes.length} act(s) between the first and the last; two at least, each said`);
  }

  // 6. The cast, and what it costs.
  const cast = acts.filter((a) => a.technique && a.id !== sig.act && a.id !== ret.act), used = cast.map((a) => a.technique), cmax = B.cast;
  // There is a most and no least: an act that is not quiet names its technique (above), and a section the taste brief keeps quiet owes none.
  if (cast.length > cmax) fail('cast', `${cast.length} supporting moments; the ${register} register carries at most ${cmax}: more is a chorus, not a cast`);
  const twice = [...new Set(used.filter((t, i) => used.indexOf(t) !== i))]; if (twice.length) fail('cast', `the cast repeats ${twice.join(', ')}: each supporting moment is a different technique`);
  const kinds = [...new Map(acts.map((a) => techOf(a.technique)).filter(Boolean).map((t) => [t.id, t])).values()], high = kinds.filter((t) => t.cost === 'high'), gpu = kinds.filter((t) => t.medium.some((m) => GPU.includes(m)));
  if (high.length > B.highCost) fail('budget', `${high.length} high-cost technique(s) (${high.map((t) => t.id).join(', ')}); the ${register} register allows ${B.highCost}`);
  if (gpu.length > B.surfaces && !flow.sharedCanvas) fail('budget', `${gpu.length} WebGL techniques and no shared canvas; the ${register} register allows ${B.surfaces} surface(s), or draw them in one shared canvas (sharedCanvas: true)`);
  if (register !== 'quiet' && kinds.length && kinds.every((t) => t.cost === 'low') && !said(flow.allLow, 5)) warn('budget', 'every technique is low-cost: the page will read as a document. Say why in allLow, or spend the signature on a surface');

  // 7. Loud and quiet, and the seams together.
  const quiet = acts.filter((a) => a.loud === 'quiet').length;
  if (acts.length && quiet / acts.length < B.quietShare - 1e-9) fail('rhythm', `${quiet} of ${acts.length} acts are quiet; the ${register} register keeps at least ${Math.round(B.quietShare * 100)}% quiet`);
  for (let i = 2; i < acts.length; i++) if (acts.slice(i - 2, i + 1).every((a) => a.loud === 'loud')) { fail('rhythm', `${ids.slice(i - 2, i + 1).join(', ')} are all loud: put a quieter act between them`); break; }
  const hand = acts.slice(1).map((a) => (a.enter && a.enter.handoff) || null), named = hand.filter(Boolean), fades = named.filter((h) => VOCAB.weak[h]).length, crossing = named.filter((h) => handoffOf(h) && handoffOf(h).group !== 'stops');
  if (fades > 1) fail('handoffs', fades === named.length ? 'every act fades in: nothing crosses a seam anywhere on this page' : `${fades} fades: ${VOCAB.weak.fade}`);
  for (let i = 1; i < hand.length; i++) if (hand[i] && hand[i] === hand[i - 1]) fail('handoffs', `${ids[i]} and ${ids[i + 1]} are both entered by ${hand[i]}: two alike in a row become a habit`);
  if (named.filter((h) => h === 'cut').length > 2) fail('handoffs', 'more than two hard cuts: a cut is punctuation');
  const need = { quiet: 1, composed: 2, expressive: 3, radical: 3 }[register] || 2;
  if (acts.length >= 4 && crossing.length < need) fail('handoffs', `something crosses at ${crossing.length} of ${named.length} seams; a ${register} page carries, matches or moves over at least ${need}`);

  // 8. One air, and what the hand gets back.
  const atmo = flow.atmosphere || {}, air = VOCAB.atmosphere.filter((k) => said(atmo[k], 2)), airs = { quiet: 1, composed: 2, expressive: 3, radical: 3 }[register] || 2;
  if (air.length < airs) fail('atmosphere', `${air.length} of ${VOCAB.atmosphere.join(', ')} said; the ${register} register sets at least ${airs} (what the grain, grade, light or depth is, in a few words)`);
  const details = [...list(flow.details), ...acts.flatMap((a) => list(a.details))].filter((d) => said(d, 3));
  if (details.length < B.details) fail('details', `${details.length} small responses listed; the ${register} register lists at least ${B.details} (every link type, press, focus, cursor state, number change, form state, idle)`);
  if (new Set(details.map((d) => d.toLowerCase().trim())).size < details.length) warn('details', 'some details are listed twice');
  const perf = flow.performance || {};
  for (const [k, ask] of [['first', 'what paints first, and why nothing heavy waits in front of it'], ['heavy', 'the heaviest thing, and when it starts loading'], ['phone', 'what a phone does not get, and what it gets instead']]) if (!said(perf[k], 5)) fail(`performance.${k}`, ask);

  // 9. The taste brief decides what the page may spend.
  if (taste && list(taste.ledger).length) {
    const rows = new Map(list(taste.ledger).map((r) => [r.id, r])), covered = new Map();
    for (const a of acts) {
      if (!a.row) { if (a.role !== 'close') fail(`acts.${a.id}`, `row: which section of the taste brief it is (${[...rows.keys()].join(', ')}); only a close may stand outside it`); else if (a.loud === 'loud') fail(`acts.${a.id}`, 'it is outside the ledger and loud: nothing was set aside for it'); continue; }
      if (!rows.has(a.row)) { fail(`acts.${a.id}`, `${a.row} is not in the ledger`); continue; }
      covered.set(a.row, [...(covered.get(a.row) || []), a]);
    }
    const missing = [...rows.keys()].filter((r) => !covered.has(r)); if (missing.length) fail('ledger', `${missing.join(', ')} of the taste brief ${missing.length > 1 ? 'have' : 'has'} no act`);
    for (const [r, as] of covered) { const top = Math.max(...as.map(level)), want = LOUDS.indexOf(rows.get(r).loud); if (want >= 0 && top !== want) fail(`ledger ${r}`, `${as.map((a) => a.id).join(', ')} ${as.length > 1 ? 'reach' : 'is'} ${LOUDS[top]}, and the taste brief says ${rows.get(r).loud}: change the act, or change the brief and check it again`); }
    if (sigAct && sigAct.row && !list(taste.spend).some((s) => s && s.on === sigAct.row)) fail('signature', `the taste brief spends on ${list(taste.spend).map((s) => s.on).join(', ')}, and the signature stands in ${sigAct.row}`);
  }

  // 10. The chosen treatment's beats all have a place.
  const beats = ctx.treatment ? ['SIG', ...list(ctx.treatment.journey).map((j, i) => (j && j.strength !== 'quiet' ? `J${i + 1}` : null)).filter(Boolean)] : [], placed = new Set(acts.flatMap((a) => String(a.beat || '').split(/[\s,]+/)).filter(Boolean)), out = beats.filter((b) => !placed.has(b));
  if (out.length) fail('beats', `the chosen treatment's ${out.join(', ')} ${out.length > 1 ? 'have' : 'has'} no act (beat: "<id>")`);

  const fails = issues.filter((x) => x.level === 'fail');
  return { status: fails.length ? 'FAIL' : 'PASS', register, scope, arc: arc ? arc.id : null, acts: acts.length, screens: Math.round(screens * 10) / 10, cast: used, signature: sig.technique || null, verb: verb.id || null, high: high.length, surfaces: gpu.length, quiet, crossing: crossing.length, details: details.length, issues };
}

// Three scores are a choice only if they differ in what matters.
export function checkSet(flows) {
  const out = [], of = (label, get) => { const seen = {}; for (const [k, f] of Object.entries(flows)) { const v = get(f); if (v) (seen[v] ||= []).push(k); } for (const [v, k] of Object.entries(seen)) if (k.length > 1) out.push(`${k.join(' and ')} have the same ${label} (${v})`); };
  if (Object.keys(flows).length < 3) out.push(`${Object.keys(flows).length} score(s); three to choose from`);
  of('arc', (f) => f.arc && f.arc.id); of('verb', (f) => f.verb && f.verb.id); of('fact under the signature', (f) => f.verb && f.verb.fact);
  return out;
}

// ---- in pictures and words ------------------------------------------------------------------------
const BARS = { quiet: '▁', mid: '▄', loud: '█' };
export const drawArc = (flow) => list(flow.acts).map((a) => (BARS[a.loud] || '·').repeat(Math.max(1, Math.round((Number(a.screens) || 1) * 2)))).join(' ');
export function describe(flow, { act = (a, i) => `${i + 1}` } = {}) {
  const arc = arcOf((flow.arc || {}).id) || {}, sig = flow.signature || {}, acts = list(flow.acts), label = (id) => { const i = acts.findIndex((a) => a.id === id); return i < 0 ? '?' : act(acts[i], i); };
  return [`Shape: ${arc.name}. It ${arc.does || ''}. ${(flow.arc || {}).why || ''}`, `\n    ${drawArc(flow)}\n`,
    `It ${(flow.verb || {}).id}s${list((flow.verb || {}).states).length ? `: ${flow.verb.states.join(' → ')}` : ''}. The signature stands in part ${label(sig.act)}, driven by ${list(sig.input).join(', ')}, and comes back in part ${label((sig.returns || {}).act)}: ${(sig.returns || {}).change}`,
    `Through all of it goes ${(flow.thread || {}).what}. At first: ${(flow.thread || {}).opens} At the end: ${(flow.thread || {}).closes}`, '',
    ...acts.map((a, i) => `${act(a, i)}. **${a.title}** (${a.loud}, ${a.screens} screen${Number(a.screens) === 1 ? '' : 's'}${a.step ? `, ${a.step}` : ''}). ${a.task}${a.shows ? ` What happens: ${a.shows}` : ''}${a.earned ? ` ${a.earned}` : ''}${i ? `\n   Reached by: ${a.enter && a.enter.how ? a.enter.how : 'nothing said'}` : ''}`)].join('\n');
}

// ---- the contract, from the stage's own code ------------------------------------------------------
export const STAGE = path.join(HERE, '..', 'assets', 'stage', 'ff-stage.js'), BENCH = path.join(path.dirname(STAGE), 'bench.html');
// What a builder may call: the keys of the object that an act is mounted with, each with the comment that stands on its line.
export function stageKeys(file = STAGE) {
  const src = fs.readFileSync(file, 'utf8'), at = src.indexOf('const stage = {'), out = [];
  if (at < 0) throw new Error('ff-stage.js has no "const stage = {"');
  for (const line of src.slice(at).split('\n').slice(1)) {
    if (/^ {2}\};/.test(line)) break;
    const m = /^ {4}(?:get )?(\w+)(\s*\(([^)]*)\)|:\s*\(([^)]*)\)\s*=>|,|:|\()/.exec(line), note = /\/\/ (.*)$/.exec(line); const args = m && !/^ {4}get /.test(line) ? m[3] ?? m[4] : undefined; if (m) out.push({ key: m[1], call: args === undefined ? m[1] : `${m[1]}(${args})`, note: note ? note[1] : '' });
  }
  return out;
}
export const scoreDigest = (dir) => fileDigest(path.join(dir, '.ff', 'flow.json'));
const digest = (v) => crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex').slice(0, 16);
// What a review of the score, the spike or the storyboard was about. Words can change afterwards; these cannot, or it is looked at again.
export const shapeDigest = (flow) => digest([(flow.arc || {}).id, (flow.arc || {}).peak, (flow.signature || {}).act, list(flow.acts).map((a) => [a.id, a.loud, a.technique || null, (a.enter || {}).handoff || null])]);
// What an act is made of: its kind, where that came from, and any scan, light map, picture or model named in "lit". Saying the same thing in other words changes nothing.
const NAMED = /\b(?:polyhaven|ambientcg):[\w-]+|https?:\/\/\S+|[\w./-]+\.(?:hdr|exr|jpe?g|png|webp|avif|glb|gltf|ktx2|mp4|webm)\b/gi;
export const madeOfAct = (a) => { const m = (a && a.material) || {}, s = (x) => (typeof x === 'string' ? x.trim().toLowerCase() : ''); return [s(m.kind), s(m.origin), ...(s(m.lit).match(NAMED) || []).sort()].filter(Boolean).join(' · '); };
export const madeOfPage = (flow) => list(flow && flow.acts).map((a) => `${a.id} ${madeOfAct(a)}`).join(' | ');
export const signatureDigest = (flow) => { const s = flow.signature || {}; return digest([s.technique, (flow.verb || {}).id, (flow.verb || {}).fact, s.input]); };
// The seams of a page, in order: [{ id: 'A1--A2', from, to, by, how }].
export const seamsOf = (flow) => list(flow.acts).slice(1).map((a, i) => ({ id: `${flow.acts[i].id}--${a.id}`, from: flow.acts[i].id, to: a.id, by: (a.enter || {}).handoff, how: (a.enter || {}).how || '', crosses: (a.enter || {}).crosses || '' }));
export const boardShot = (dir, id, width) => path.join(dir, '.ff', 'storyboard', 'shots', `${id}-${width}.jpg`);
