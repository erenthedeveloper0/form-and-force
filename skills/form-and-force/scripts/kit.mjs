#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The kit: hard parts that already work, for when one of them is better than what would be written by hand.
//
// Three kinds of entry. A *part* (a moment or a surface: motion, WebGL, a held scene, a lit 3D stage) is a file that has been played
// at two widths, with reduced motion and after destroy; `add` copies it into the project, which owns it from then on.
// A *page to read* (a section) shows one unusual way to put something, with its markup and styles in
// one file: open it, look at it, take what serves. An *experiment* (an idea) was built once to see whether it holds: how its engine
// works, what else it could be, what is weak in it. It is thought further and built anew, never installed.
// Nothing here has a look: words, pictures, type and colour are yours.
//
// Usage:
//   node kit.mjs look                              the whole kit at a glance: what every entry does, by its place in a page, and pictures
//   node kit.mjs find "<what should happen>" ["<the next one>" …] [--n 6] [--kind moment|surface|section|idea] [--json]
//                                                  the nearest entries, a line each; several needs at once: every screen and seam of a plan
//   node kit.mjs for "<subject: what it does, how it should feel>" ["<the next direction>" …] [--n 4] [--json]
//                                                  what here could carry such an idea: found by what a thing stands for, not by what it does
//   node kit.mjs show <id>                         what it does, markup, options, needs, still and narrow behaviour, and the file to read;
//                                                  of an experiment its engine, its weak points and what else it could be
//   node kit.mjs look <id…> [--fresh]              it moving, as a row of pictures from the kit's own page: look before you take
//   node kit.mjs add <part…> [--to <dir>]          copy the loader and these parts (default: public/ff-kit, else ff-kit)
//   node kit.mjs check <url|file|dir> [--widths 1440,390] [--json] [--out <dir>]
//                                                  play the page: every part mounts, nothing fails or stays hidden (also
//                                                  under reduced motion), surfaces draw, destroy leaves nothing behind
//   node kit.mjs list [--kind …] [--json]
//
// find and for lay three moments of each answer beside each other as one picture, and print its path first (--words: no picture).
// check exits 1 when something failed, 2 when it could not run.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { optionError } from './input.mjs';
import { find, words } from './library.mjs';
import { outDir } from './output.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT = path.join(HERE, '..', 'assets', 'kit');
export const CATALOG = JSON.parse(fs.readFileSync(path.join(HERE, 'catalog.json'), 'utf8'));
export const PARTS = CATALOG.entries.filter((e) => e.kind === 'moment' || e.kind === 'surface');

const argv = process.argv.slice(2);
const cmd = argv[0] && !argv[0].startsWith('-') ? argv[0] : 'help';
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const flag = (n) => argv.includes('--' + n);
const die = (m, c = 2) => { console.error('kit: ' + m); process.exit(c); };
const positional = () => argv.slice(1).filter((a, i, all) => !a.startsWith('--') && !(i > 0 && all[i - 1].startsWith('--') && !['--json', '--fresh', '--words'].includes(all[i - 1])));

export const part = (id) => PARTS.find((p) => p.id === id);
const entry = (id) => CATALOG.entries.find((x) => x.id === id);
const VOICE = { loud: "loud: the one thing a page is remembered by", scene: 'carries its own section', quiet: 'quiet: stands beside anything' };
const FOLDER = { moment: 'moments', surface: 'surfaces' };
const noPart = (id) => { const e = entry(id), was = CATALOG.retired[id]; return was ? `${id} left the kit: Claude writes it as well by hand, or something here does it better. ${was.now}` : e ? `${id} is ${e.kind === 'idea' ? 'an experiment: something to think further and build anew' : `a ${e.kind}: a page to read and take from`}, not a part to install. node kit.mjs show ${id}` : `nothing here is called "${id}". node kit.mjs find "<what is needed>"`; };
// Files several parts share: copied beside them, and inlined once in the bundle.
const SHARED = [{ file: 'surfaces/gl.js', name: '__gl' }, { file: 'surfaces/ground.js', name: '__ground' }, { file: 'moments/stage.js', name: '__stage' }, { file: 'moments/shapes.js', name: '__shapes' }, { file: 'moments/outline.js', name: '__outline' }, { file: 'moments/loading.js', name: '__loading' }];   // one that uses another comes after it
const relOf = (p) => path.join(p.kind === 'surface' ? 'surfaces' : 'moments', `${p.id}.js`);
const importOf = (file) => new RegExp(`^import \\{([^}]+)\\} from '\\./${path.basename(file).replace('.', '\\.')}';$`, 'm');
const usedIn = (rel, from = KIT) => { const src = fs.readFileSync(path.join(from, rel), 'utf8'); return SHARED.filter((s) => path.dirname(s.file) === path.dirname(rel) && importOf(s.file).test(src)); };
const sharedBy = (p) => { const own = usedIn(relOf(p), p.from); return SHARED.filter((s) => own.includes(s) || own.some((o) => usedIn(o.file).includes(s))); };
// Parts that came from another kit carry its notice with them into the project.
const licencesOf = (ps) => [...new Set(ps.filter((p) => p.origin).map((p) => `licenses/${p.origin.kit}.txt`))];
const fileOf = (p) => path.join(KIT, p.kind === 'surface' ? 'surfaces' : 'moments', `${p.id}.js`);

const line = (e) => `${e.id.padEnd(24)} ${e.kind.padEnd(12)}${e.does}`;
const REACH = { site: ', through the whole site', page: ', can be how the whole site works' };
const idea = (e) => e.kind === 'idea';
const brief = (e) => `${e.id} (${e.voice || (idea(e) ? `experiment, ${e.place[0]}` : 'a whole screen to take apart')}${REACH[e.reach] || ''}): ${e.does}`;
function list() {
  const all = CATALOG.entries.filter((e) => !opt('kind') || e.kind === opt('kind'));
  if (flag('json')) return console.log(JSON.stringify(all, null, 1));
  for (const e of all) console.log(line(e));
  console.log(`\n${all.length} entries. node kit.mjs show <id>`);
}

// A word search always finds something. An answer is only given when it covers enough of what was asked (by the weight of
// the words, so that "gallery" counts less than "conveyor") and comes near the best one; the rest is named, not offered.
const FIELDS = [['id', 4], ['name', 4], ['does', 4], ['idea', 4], ['use', 2], ['see', 2], ['also', 3.5], ['asks', 3], ['tags', 1.5]];
// What people call a thing is worth more than its words one by one: "page transitions", "image trail".
const say = (t) => ` ${String(t).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').map((w) => (w.length > 3 ? w.replace(/s$/, '') : w)).join(' ')} `;
// Where and how many says nothing about what: "water seen from above" is about water.
const LOOSE = /\b(above|below|between|through|into|under|over|behind|beside|seen|see|itself|one|two|three|while|every)\b/gi;
// A wide wish ("something unforgettable for the first screen") names no part, but it does name a place in the page.
export const PLACES = {
  opening: ['While it loads', /\b(pre-?load\w*|load(er|ing)|splash|intro|entrance|wait(ing)?)\b/i], end: ['The end of the page', /\b(footer|foot|last (screen|scene|section)|(end|bottom) of the (page|site)|closing|farewell)\b/i],
  way: ['Ways round the site', /\b(menu|navigation|navigate|nav|table of contents|wayfinding|ways? (a?round|through) the (site|page|pages))\b/i], between: ['Between two sections', /\b(transitions?|seam|next (scene|section|chapter|picture)|between (two|the|sections|chapters|pages))\b/i],
  services: ['What is offered', /\b(services?|what (we|they|you|i) (do|offer)|offerings?|menu of|disciplines|capabilities|expertise|trades)\b/i],
  first: ['The first screen', /\b(hero|first (screen|impression|view)|above the fold|home ?page|landing|opening (screen|image|scene))\b/i], ground: ['What lies behind', /\b(background|backdrop|ground|wallpaper)\b/i],
  product: ['One thing, shown', /\b(product|features?|configurator|object)\b/i], work: ['A body of work', /\b(gallery|projects?|portfolio|archive|works|collection|exhibits?|case stud(y|ies)|team|(our|the|your) people|members|staff|crew)\b/i],
  data: ['Figures and years', /\b(numbers|figures|data|statistics|timeline|history|years|charts?)\b/i], words: ['Words alone', /\b(headline|typograph\w*|lettering|manifesto|quote|paragraph|statement|type)\b/i], story: ['Told along the way', /\b(story\w*|narrat\w*|chapters?|scroll\w*)\b/i],
  about: ['Who they are', /\b(about (us|page|section)|who (we|they) are|our (story|history|house)|origins?|founders?|biograph\w+)\b/i], proof: ['Why one should believe it', /\b(proof|testimonials?|reviews?|awards?|prizes|clients?|customers? (say|said|quotes?)|quotes|endorsements?|partners|logo wall|trust\w*)\b/i],
  action: ['What the visitor should do', /\b(call to action|cta|contact (us|page|form|section|area)|(to )?book (a|an|now|your)|booking|sign ?-?up|subscribe|newsletter|rsvp|enquir\w+|inquir\w+|appointment|reserv(e|ation)s?|order (form|now)|get in touch)\b/i],
};
// Turns of phrase whose words, taken one by one, mean nothing here or something else.
const MEANT = [[/\b(get|gets|getting|find|finds|finding|move|moving|go|going) (their |your |one's |a |the )?(way )?(a?round|about|through) (the |a )?(web)?(site|pages)\b/gi, 'navigation'], [/\bfrom (one )?page to (the )?(page|next)\b/gi, 'page transition'], [/\b(from top to bottom|from (the )?(first|start|beginning)( \w+)? to (the )?(last|end)|all the way down|(down|through(out)?) the (whole |entire )?page|the whole way)\b/gi, 'through sections stays'],
  [/\b(visible|seen|shown|there) (all )?at once\b/gi, 'side by side'], [/\b(depending on when|whenever|different (each|every) (time|visit|hour))\b/gi, 'time of day hour'], [/\bwhile (you|one|they|people|we) waits?\b/gi, 'loading'], [/\b(rummag\w+|leaf(s|ing)? through|flip(s|ping)? through)\b/gi, 'archive folders'], [/\bpick\w* up\b/gi, 'drag'], [/\b(whether|if) (they|you|people|guests|somebody|one) (will |can |are |is )?(come|comes|coming|attend\w*)\b/gi, 'rsvp guests'], [/\blike (a |an )?(talk|talking|chat|conversation)\b|\bas a conversation\b/gi, 'conversation answer sentence'], [/\b(secret|for the curious|easter egg|rewards? curiosity)\b/gi, 'hidden'], [/\b(everything|the whole (site|page)|the (site|page) itself) is (one|a single)\b/gi, 'whole site one']];
// Somebody who asks for the unusual has said that the ordinary answer is not wanted. The word itself names nothing in the kit.
const BOLD = /\b(unusual|unexpected|unconventional|unforgettable|memorable|surprising|striking|signature|distinctive|original|radical|experimental|remarkable|extraordinary|never seen|nobody (else )?has( seen)?( before)?|not the usual|unlike any\w*|new way|worth opening)\b/gi;
export const placeOf = (need) => Object.keys(PLACES).find((k) => PLACES[k][1].test(need)) || null;
export const at = (place, ideas = false) => CATALOG.entries.filter((e) => idea(e) === ideas && e.place.includes(place)).sort((a, b) => a.place.indexOf(place) - b.place.indexOf(place) || (b.voice === 'loud') - (a.voice === 'loud'));
export function answers(wish, { kind = null, n = 5 } = {}) {
  const bold = wish.search(BOLD) >= 0, need = MEANT.reduce((t, [from, to]) => t.replace(from, to), bold && words(wish.replace(BOLD, ' ')).length ? wish.replace(BOLD, ' ') : wish);
  // Experiments are asked for by themselves, so that what somebody tried never pushes what has been checked out of an answer.
  const from = [...CATALOG.entries.filter((e) => idea(e) === (kind === 'idea')).map((e) => ({ id: e.id, name: e.name, role: e.kind, tags: e.tags, also: e.also, does: e.does, idea: e.job, use: e.principle, see: e.needs, asks: e.asks, e })),
    ...(kind ? [] : Object.entries(CATALOG.retired).map(([id, r]) => ({ id, name: r.was, role: 'retired', tags: [], also: r.words, does: '', idea: '', use: '', see: '', asks: '', r }))),
    ...(kind === 'idea' ? [] : [{ id: 'ordinary', name: CATALOG.ordinary.was, role: 'retired', tags: [], also: CATALOG.ordinary.words, does: '', idea: '', use: '', see: '', asks: '', r: CATALOG.ordinary }])];
  const place = placeOf(need) || placeOf(wish);
  const asked = say(need), called = (s) => [s.id, s.name, ...s.also.split(',')].some((t) => { const own = say(t); return own === asked || ((s.id === 'ordinary' || own.trim().includes(' ')) && asked.includes(own)) || (asked.trim().includes(' ') && own.includes(asked)); });
  const bare = need.replace(LOOSE, ' '), core = words(bare).length ? bare : need, said = core.split(/\s+/).map((w) => words(w)).filter((w) => w.length);
  // One word of three is a coincidence: an entry has to meet at least two of them, unless it goes by the name that was said.
  const got = find(core, { role: kind, n: from.length, from, fields: FIELDS, spread: 0 }).map((x) => { const named = called(x.s); return { ...x, named, score: x.score + (named ? x.full * 0.8 : 0) + (place && x.s.e?.place.includes(place) ? x.full * 0.14 : 0) + (bold && x.s.e && (x.s.e.reach || x.s.e.voice !== 'quiet') ? x.full * 0.06 : 0), meets: named || said.length < 3 || said.filter((w) => w.some((k) => x.hit.includes(k))).length > 1 }; }).sort((a, b) => b.score - a.score);
  const full = got.length ? got[0].full : 1, here = got.filter((x) => x.s.e), plain = got.find((x) => x.s.r), byHand = !!plain && plain.meets && plain.score >= full * 0.6 && plain.score >= (here[0]?.score || 0);
  // An ordinary thing named in passing ("a bar that becomes the contact section") does not hide a part that meets most of the wish.
  const most = (x) => x && x.meets && x.score > full * 0.5 && said.filter((w) => w.some((k) => x.hit.includes(k))).length > 2;
  // It does when the wish says hardly anything else ("sticky header that hides on scroll").
  const plainly = new Set(CATALOG.ordinary.words.split(',').filter((t) => asked.includes(say(t))).flatMap((t) => words(t))), besides = said.filter((w) => !w.some((k) => plainly.has(k))).length;
  if (byHand && !bold && plain.s.id === 'ordinary' && plain.named && !here.some((x) => x.named) && (besides < 2 || !most(here[0]))) return { good: [], near: [], floor: new Set(), byHand: { id: 'ordinary', ...plain.s.r }, place };
  const top = byHand && !most(here[0]) ? plain.score : here[0]?.score || 0, good = here.filter((x) => x.meets && x.score >= full * (said.length > 4 ? 0.33 : 0.36) && x.score >= top * 0.6), near = here.filter((x) => !good.includes(x));
  return { good: good.slice(0, n).map((x) => x.s.e), near: [...good.slice(n), ...near].slice(0, 12).map((x) => x.s.e), floor: new Set([...good, ...near.filter((x) => x.score >= full * 0.14)].map((x) => x.s.e.id)), byHand: byHand && !bold ? { id: plain.s.id, ...plain.s.r } : null,
    // Something one writes in a few lines that came near: named beside the parts, because it is often the better way.
    orByHand: !byHand && plain?.meets && plain.s.id !== 'ordinary' && plain.score >= full * 0.28 ? { id: plain.s.id, ...plain.s.r } : null, place };
}
// The search compares words; what is meant only the reader knows. So it names enough candidates, says of each in one line what
// one would see, and leaves the choice to whoever asked. Several quoted needs are several questions: the screens of a plan.
export const needsOf = (said) => (said.some((x) => /\s/.test(x.trim())) ? said : [said.join(' ')]).map((x) => x.trim()).filter(Boolean);
export function candidates(need, { kind = null, n = 6 } = {}) {
  const { good, near, byHand, orByHand = null, place, floor } = answers(need, { kind, n: Math.min(n, 5) });
  if (byHand && !good.length) return { good, more: [], byHand, orByHand, place };
  // A wish for a place ("an ending", "between these two") gets what works there; any other gets what its words came near to,
  // and so does a place for which there is hardly anything.
  const worded = near.filter((e) => floor.has(e.id)), stands = place ? at(place, kind === 'idea') : [];
  const there = place ? [...near.filter((e) => e.place.includes(place)), ...stands, ...(stands.length < 3 ? worded : [])].filter((e) => !kind || e.kind === kind) : worded;
  return { good, more: [...new Set(there)].filter((e) => !good.includes(e)).slice(0, Math.max(place ? 3 : 0, n - good.length)), byHand, orByHand, place };
}
// What somebody once tried in this place, or near these words: a second, shorter answer beside the parts.
export function experiments(need, n = 3) {
  const { good, place } = answers(need, { kind: 'idea', n }), plain = answers(need, { n: 1 });
  return [...new Set([...good, ...(place && !(plain.byHand && !plain.good.length) ? at(place, true) : [])])].slice(0, n);
}
// The other way to ask. A direction begins with a subject, its verb and a feeling ("a distillery: years of waiting in the dark"),
// and none of these words says what should happen on a screen. So every entry says what it stands for (`means`), an experiment
// for whom else it could be (`elsewhere`), and most of them which of these seventeen things they are about (`about`). Words only
// reach so far; whoever reads the seventeen lines knows that a mediator is two that meet.
export const ABOUT = {
  time: ['Time: waiting, ripening, growing old', 'time wait patience patient ripe age old ancient mediaeval medieval year century generation history slow ferment mature grow endure season decade tradition anniversary heritage hour long inherit genealogist ancestor'],
  loss: ['Loss: what goes, and what comes back', 'loss lost lose vanish disappear evaporate dust ash forget remember memory fade demolish destroy break broken crumble extinct mourn ruin decay erase repair restore mend recycle reuse return again gone thrown smoke mist'],
  two: ['Two that meet', 'two both pair twin mediate mediator match meet agree opposite face facing between bridge border translate translator language join together partner couple mirror duel neighbour reconcile dialogue'],
  weight: ['Weight, tension, a force that holds', 'weight heavy carry hold pull push rope tension load strong balance fall gravity force strain lift twist bend muscle anchor crane jump string'],
  close: ['Looking closely', 'small detail precise precision exact inspect close trace careful fine tiny measure examine eye look patient research sharp diagnose observe microscope hear listen'],
  inside: ['What is inside, and how it is built', 'inside open cut construct build plan anatomy machine mechanism structure engineer bridge invent develop surgeon layer architecture assemble fit'],
  hidden: ['What is hidden, and comes to light', 'secret hide hidden uncover reveal discover find dig behind door mystery blur veil under underneath unknown quiet detective trace treasure mask'],
  passage: ['A way from here to there', 'travel journey cross way road route arrive leave migrate deliver guide map ferry parcel courier ship move walk climb coast harbour sail train flight reach trace send drift balloon tunnel street'],
  many: ['Many that are one', 'many thousand hundred crowd swarm community together field seed collection town choir ensemble team everybody family everyone neighbourhood crew join share million'],
  hand: ['Made by hand, before one\'s eyes', 'hand make maker craft tool weave print carve stitch sew knit bake workshop handmade mend twist rope wig basket paint build repair cook tailor'],
  matter: ['Raw matter', 'earth stone wood paper cloth leather clay sand salt ice snow rough raw metal marble wool crystal glacier bread cheese rock rust mineral skin wax soil'],
  wet: ['Water, heat, what flows and changes its shape', 'water wet warm warmth bath pool liquid melt flow pour mix drop boil oil wine fire glass sea river sweat steam ice cream drink heat hot wave rain brew oyster swim distil'],
  night: ['Night, lamps, the hours of a day', 'night dark lamp light dawn dusk evening day moon star shadow sleep candle awake morning hour clear cinema moth glow sun'],
  voice: ['A voice, a word, a promise', 'voice speak word write sign tell sing promise letter language story poem speech court record report read name talk hear noise sound silence reporter interview'],
  keeping: ['Keeping, sorting, choosing', 'archive keep store order sort file choose select edit collect collector library museum catalogue preserve locker storage pharmacy curate seed'],
  play: ['Play, company, a joke', 'play joke funny children child clown toy pet silly cheeky game laugh puzzle crossword magic fun animal dog cat trick humour party'],
  stage: ['A stage, an entrance, a farewell', 'theatre perform dance opera show stage applause farewell goodbye funeral premiere actor stunt circus concert parade costume wig wedding ceremony launch celebrate'],
};
// Tides are a tide, knives a knife, and cutting is a cut: `words` leaves short ones as they are, and a direction is full of them.
const CARRY = [['means', 4], ['elsewhere', 3.5], ['asks', 2], ['principle', 1.5], ['also', 1], ['does', 1]], bare = (w) => w.replace(/^(.{3,})s$/, (m, r) => (r.endsWith('s') ? m : r)).replace(/e$/, '').replace(/([^aeiou])\1$/, '$1').replace(/^(kni|wol|shel|loa|thie|hoo)v$/, '$1f'), NEVER = new Set(words('after before later always never other same whole much many more most back down out off away come came go went gone get give take put bring let say one small big new good way maker make made work company tool product table search software app user everything').map(bare));
const roots = (t, all = false) => new Set(words(t).map(bare).filter((w) => all || !NEVER.has(w))), textOf = (e, f) => (f === 'elsewhere' ? Object.entries(e.elsewhere || {}).flat().join(' ') : e[f] || '');
const HARDLY = 0.3;    // fewer of its words than that mean anything here: a coincidence, and said as one
let bags = null, notions = null;
export function carriers(wish, { n = 4, tried = 2 } = {}) {
  bags ||= CATALOG.entries.map((e) => ({ e, by: CARRY.map(([f, w]) => [roots(textOf(e, f)), w, f]) })); notions ||= Object.entries(ABOUT).map(([k, [, t]]) => [k, roots(t, true)]);
  const said = String(wish).split(/[^\p{L}\p{N}'’-]+/u).filter(Boolean).map((w) => ({ w: w.toLowerCase(), k: [...roots(w)], wide: [...roots(w, true)] })).filter((x) => x.wide.length), own = (f) => f === 'means' || f === 'elsewhere';
  const touched = Object.fromEntries(notions.map(([k, set]) => [k, said.filter((x) => x.wide.some((r) => set.has(r))).map((x) => x.w)]).filter(([, w]) => w.length));
  const rare = said.map(({ k }) => (k.length ? Math.log(1 + bags.length / (1 + bags.filter((b) => b.by.some(([bag, , f]) => own(f) && k.some((x) => bag.has(x)))).length)) : 0));
  const all = bags.map(({ e, by }) => {
    const at = said.map(({ k }) => by.filter(([bag]) => k.some((x) => bag.has(x)))), about = (e.about || []).filter((k) => touched[k]), why = [...said.filter((_, i) => at[i].some(([, , f]) => own(f))).map((x) => x.w), ...about.flatMap((k) => touched[k])];
    const word = at.reduce((sum, hits, i) => sum + rare[i] * Math.max(0, ...hits.map(([, w]) => w)), 0), idea2 = about.reduce((sum, k) => sum + 6 * touched[k].length / (1 + e.about.indexOf(k) * 0.25), 0);
    return { e, about, why: [...new Set(why)], score: (word + idea2) * (e.reach || e.voice === 'loud' ? 1.12 : e.voice === 'quiet' ? 0.8 : 1) };   // what can carry a page comes before what stands beside one
  }).filter((x) => x.why.length).sort((a, b) => b.score - a.score || a.e.id.localeCompare(b.e.id));
  const known = said.filter((x) => Object.values(touched).flat().includes(x.w) || all.some((a) => a.why.includes(x.w))).length, met = known / (said.length || 1), weak = met < HARDLY || !!answers(wish, { n: 1 }).byHand; if (weak) { n = Math.min(n, 2); tried = 1; }
  // Five openings are one answer: what works in another place of a page comes before the next of the same.
  const pick = (from, k) => { const out = [], left = from.filter((x) => x.score >= (all[0]?.score || 0) * 0.4); while (out.length < k && left.length) { const kin = (x) => out.filter((o) => o.e.place[0] === x.e.place[0]).length, worth = (x) => x.score * 0.9 ** kin(x); left.sort((a, b) => worth(b) - worth(a)); out.push(left.shift()); } return out.map((x) => ({ ...x.e, why: x.why })); };
  return { ready: pick(all.filter((x) => !idea(x.e)), n), tried: pick(all.filter((x) => idea(x.e)), tried), about: Object.keys(touched), met, weak };
}
const isAbout = (k) => CATALOG.entries.filter((e) => e.about?.includes(k)).sort((a, b) => a.about.indexOf(k) - b.about.indexOf(k) || (b.voice === 'loud') - (a.voice === 'loud'));
const aboutLine = (k) => `  ${ABOUT[k][0]}: ${isAbout(k).map((e) => (idea(e) ? `${e.id}*` : e.id)).join(', ')}`;
// Answers one can see. Three moments of every entry ship with the skill; those of an answer are cut out of the sheets and laid
// under the words that were asked, as one picture, and its path is the first line that is printed: whoever reads only the
// beginning of an answer has to learn there that there is something to look at. Without a browser the sheets themselves are named.
const SHEETS = path.join(KIT, 'overview'), sheets = () => (fs.existsSync(SHEETS) ? fs.readdirSync(SHEETS).filter((f) => f.endsWith('.jpg')).sort().map((f) => path.join(SHEETS, f)) : []);
async function pictured(rows) {
  if (flag('words') || !fs.existsSync(path.join(SHEETS, 'index.json'))) return;
  const index = JSON.parse(fs.readFileSync(path.join(SHEETS, 'index.json'), 'utf8')), at = new Map(Object.entries(index).flatMap(([file, its]) => Object.entries(its).map(([id, box]) => [id, { file, box }]))), most = rows.length > 3 ? 4 : 6, shown = new Set();
  const asked = rows.map(({ need, its }) => ({ need, ids: its.map((e) => e.id).filter((id) => at.has(id) && !shown.has(id)).slice(0, most).filter((id) => shown.add(id)) })).filter((x) => x.ids.length); if (!asked.length) return;
  const { HOME } = await import('./library.mjs'), { createHash } = await import('node:crypto'), used = [...new Set([...shown].map((id) => at.get(id).file))], out = path.join(HOME, '..', 'kit', 'asked', `${createHash('sha256').update(JSON.stringify([asked, CATALOG.version, [...shown].map((id) => at.get(id))])).digest('hex').slice(0, 12)}.jpg`);
  let why = null;
  if (!fs.existsSync(out)) {
    const { tryLaunch, renderHtml, dataUri, esc } = await import('./browser.mjs'), { browser, why: none } = await tryLaunch(); why = none;
    if (browser) try {
      const strip = (id) => { const { file, box: [x, y, w, h] } = at.get(id), e = entry(id); return `<figure><figcaption><b>${id}</b> ${idea(e) ? 'an experiment' : e.kind === 'section' ? 'a whole screen to take apart' : e.voice}</figcaption><i class="s${used.indexOf(file)}" style="width:${w}px;height:${h}px;background-position:-${x}px -${y}px"></i></figure>`; };
      fs.mkdirSync(path.dirname(out), { recursive: true });
      await renderHtml(browser, `<style>${used.map((f, i) => `.s${i}{background-image:url(${dataUri(path.join(SHEETS, f))})}`).join('')}body{margin:0;padding:8px 12px 14px;width:1442px;background:#5f5f5f;color:#fff;font:500 14px/1.2 system-ui}h2{font:600 17px/1.2 system-ui;margin:14px 0 8px}main{display:grid;grid-template-columns:712px 712px;gap:9px 18px}figure{margin:0}figcaption{padding:0 0 3px}i{display:block}</style>${asked.map(({ need, ids }) => `<h2>${esc(need)}</h2><main>${ids.map(strip).join('')}</main>`).join('')}`, out, { quality: 80 });
    } catch (e) { why = String(e.message).split('\n')[0]; } finally { await browser.close(); }
  }
  if (!why) return console.log(`OPEN WITH READ: ${out}\n  Three moments of each thing named below. Look first: a line of words cannot show what moves.\n`);
  console.log(`${used.map((f) => `OPEN WITH READ: ${path.join(SHEETS, f)}  (${[...shown].filter((id) => at.get(id).file === f).join(', ')})`).join('\n')}\n  Three moments of each thing named below. Look first: a line of words cannot show what moves.\n`);
}
async function carry() {
  const needs = needsOf(positional()); if (!needs.length || (needs.length === 1 && !needs[0])) return console.log(`What the things here are about (* an experiment). Which of these is your subject, before it is anything else?\n${Object.keys(ABOUT).map(aboutLine).join('\n')}\n\nThen in its own words: node kit.mjs for "a distillery: years of waiting in the dark"`);
  const n = Number(opt('n', needs.length > 1 ? 3 : 4)), all = needs.map((need) => ({ need, ...carriers(need, { n }) }));
  if (flag('json')) return console.log(JSON.stringify(all, null, 1));
  await pictured(all.map(({ need, ready, tried }) => ({ need, its: [...ready, ...tried] })));
  const tell = (e) => console.log(`    ${brief(e)}\n      answers to: ${e.why.join(', ')}. ${e.principle}${e.known ? ` ${e.known}` : ''}`);
  for (const { need, ready, tried, weak } of all) {
    console.log(`"${need}"`);
    if (weak) console.log(`  Hardly a word of this is known here${ready.length || tried.length ? '; these meet one of them' : ''}. The lines below say what the things here are about.`);
    if (ready.length) { console.log(weak ? '  Ready:' : '  Ready, and could carry it:'); ready.forEach(tell); }
    if (tried.length) { console.log('  Tried once, to think further:'); tried.forEach(tell); }
    console.log('');
  }
  const open = all.some((x) => x.weak) ? Object.keys(ABOUT) : [...new Set(all.flatMap((x) => x.about))].slice(0, 6);
  console.log(THREE);
  if (open.length) console.log(`\nWords find words, and you know better what the subject is about (* an experiment):\n${open.map(aboutLine).join('\n')}`);
}
const THREE = `Hold them against your own directions: does one of these make one of yours larger, or show that something in it can be done? Then it is worth seeing move (node kit.mjs look <id>). If not, your idea stands as it is, and goes on being
  made    your own, as if nothing of this were here
  turned  with a piece of this in it, changed until only this subject could have it
  set in  with a piece of this as it is, inside a composition that is yours
Take what somebody would tell a friend about. Neither making nor taking is the better habit: do not draw again, worse, what is here and right, and do not take what the subject does not do.`;
async function search() {
  const needs = needsOf(positional()); if (!needs.length) die('say what should happen: node kit.mjs find "the picture of the first screen goes on into the next section"');
  const n = Number(opt('n', needs.length > 1 ? 5 : 8)), all = needs.map((need) => ({ need, ...candidates(need, { kind: opt('kind'), n }), ideas: opt('kind') ? [] : experiments(need, needs.length > 1 ? 2 : 3) }));
  if (flag('json')) return console.log(JSON.stringify(needs.length > 1 ? all.map(({ need, good, more, ideas }) => ({ need, good, more, ideas })) : all[0].good, null, 1));
  await pictured(all.map(({ need, good, more, ideas }) => ({ need, its: [...good, ...more.slice(0, Math.max(0, 3 - good.length)), ...ideas] })));
  for (const { need, good, more, byHand, orByHand, place, ideas } of all) {
    if (needs.length > 1) console.log(`"${need}"`);
    if (byHand) console.log(`  Not kept here on purpose (${byHand.was.toLowerCase()}). ${byHand.now}`);
    for (const e of good) console.log(`  ${brief(e)}${needs.length === 1 ? `\n      needs: ${e.needs}${e.not ? `\n      not: ${e.not}` : ''}${e.known ? `\n      ${e.known}` : ''}` : ''}`);
    if (more.length) console.log(`${place ? `  ${PLACES[place][0]}, ${good.length ? 'also' : 'whatever it is called'}:` : good.length ? '  Further off, by its words:' : '  Nothing answers to these words. Nearest, if one of them is what is meant:'}\n${more.map((e) => `    ${brief(e)}`).join('\n')}`);
    if (orByHand) console.log(`  Or in a few lines of your own (${orByHand.was.toLowerCase()}): ${orByHand.now}`);
    if (ideas.length) console.log(`  Tried once, to think further (show <id>: its engine, and what else it could be):\n${ideas.map((e) => `    ${brief(e)}`).join('\n')}`);
    if (!good.length && !more.length && !byHand && !orByHand && !ideas.length) console.log('  Nothing in the kit is made for that. It is yours to make: references/motion-craft.md, references/creative-coding.md.');
    console.log('');
  }
  if (all.some((x) => x.good.length || x.more.length || x.ideas.length)) console.log('The order is a guess from words; judge by the lines. Then see the likely ones move (node kit.mjs look <id> <id>), and read one before you decide (show <id>: limits, options, the source).\nTake it, change it, join two, take only its idea, or make your own, whichever makes the better screen; what the page is remembered by can come from here as well as from you. This finds what a thing does. By what it stands for ("a distillery: years of waiting"): node kit.mjs for. The whole list, a line for each: node kit.mjs look');
}

// What a part does cannot be read from a sentence. Its page in the kit is played once and filmed: as it arrives, as the page
// is scrolled past it, and under a hand, whichever of these it answers to. Kept beside the library's own pictures.
const PAGES = () => [...fs.readdirSync(KIT).filter((f) => /^gallery.*\.html$/.test(f)).sort((a, b) => b.length - a.length).map((f) => path.join(KIT, f)), ...CATALOG.entries.filter((e) => !FOLDER[e.kind]).map((e) => path.join(HERE, '..', e.source))];
export const pageOf = (id) => (FOLDER[entry(id).kind] ? PAGES().find((f) => fs.readFileSync(f, 'utf8').includes(`data-ff="${id}"`)) : path.join(HERE, '..', entry(id).source));
// One step of what the catalogue calls play: a thing hovered, clicked, written in, set, pulled from one point to another, an end of the page, or nothing but a moment to wait.
async function use(page, [how, where, what]) {
  const first = (x) => page.locator(x).filter({ visible: true }).first(), go = async (y) => { await page.evaluate((to) => scrollTo({ top: to, behavior: 'instant' }), y); };
  if (how === 'top') { await go(0); await new Promise((r) => setTimeout(r, 300)); } else if (how === 'end') { await go(1e6); await new Promise((r) => setTimeout(r, 1500)); }
  else if (how === 'drag') { await page.mouse.move(...where); await page.mouse.down(); await page.mouse.move(...what, { steps: 14 }); }
  else if (how === 'set') await page.locator(where).first().evaluate((n, v) => { n.value = v; n.dispatchEvent(new Event('input', { bubbles: true })); }, what);
  else if (how === 'type') { await first(where).click(); await page.keyboard.type(String(what), { delay: 14 }); } else if (where) await first(where)[how]();
}
// One entry, played on its own page of the kit: strips of pictures, for `look` and for the overview the kit is shipped with.
export async function played(id, { page, base, dir }) {
  const { sleep } = await import('./browser.mjs'), { filmHand, filmScroll, filmTime } = await import('./film.mjs'), p = entry(id), own = !FOLDER[p.kind], file = pageOf(id), tags = new Set(p.tags);
    const url = new URL(path.relative(KIT, file).split(path.sep).join('/'), base).href, strips = [];
    if (idea(p)) {                                         // an experiment: how it comes, the way down when it is long, what a hand does in it, and the same on a phone
      await page.goto(url, { waitUntil: 'commit' }); strips.push({ label: 'as it loads', frames: await filmTime(page, { dir, name: 'load', frames: 12, gap: 460 }) });
      const long = () => page.evaluate(() => document.documentElement.scrollHeight - innerHeight), down = await long(); if (down > 200) strips.push({ label: 'scrolled', frames: await filmScroll(page, { dir, name: 'scroll', frames: 12, from: 0, to: down }) });
      const frames = []; for (const [k, step] of (p.play || []).entries()) { await use(page, step); frames.push(...await filmTime(page, { dir, name: `use-${k}`, frames: 3, gap: 420 })); await page.mouse.up(); }
      if (frames.length) strips.push({ label: 'in use', frames });
      await page.setViewportSize({ width: 390, height: 800 }); await page.reload({ waitUntil: 'load' }); await sleep(3800); const tall = await long();
      strips.push({ label: 'on a phone', frames: tall > 200 ? await filmScroll(page, { dir, name: 'phone', frames: 6, from: 0, to: tall }) : await filmTime(page, { dir, name: 'phone', frames: 2, gap: 500 }) });
      return strips;
    }
    // What stands inside the opening on its page is played as the page loads; everything else where it stands.
    if (tags.has('loader') && (p.kind === 'moment' || new RegExp(`data-ff="opening"[^]{0,400}?data-ff="${id}"`).test(fs.readFileSync(file, 'utf8')))) { await page.goto(url, { waitUntil: 'commit' }); strips.push({ label: 'as the page loads', frames: await filmTime(page, { dir, name: 'load', frames: 18, gap: 260 }) }); if (p.reach === 'site' && tags.has('scroll') && p.kind === 'moment') { const long = await page.evaluate(() => document.documentElement.scrollHeight); strips.push({ label: 'down the whole page', frames: await filmScroll(page, { dir, name: 'scroll', frames: 12, from: 0, to: long - 800 }) }); } }
    else if (own) {                                        // a layout to read: the screen as it stands, what a hand changes in it, the rest of it, and the same on a phone
      await page.goto(url, { waitUntil: 'load' }); await page.waitForFunction(() => !document.querySelector('[data-ff]') || document.documentElement.classList.contains('ff-ready'), null, { timeout: 15000 }).catch(() => null); await sleep(500);
      strips.push({ label: 'as it stands', frames: await filmTime(page, { dir, name: 'time', frames: 3, gap: 500 }) });
      strips.push({ label: 'under a hand', frames: await filmHand(page, { x: 0, y: 0, width: 1280, height: 800 }, { dir, name: 'hand', frames: 6 }) });
      const long = await page.evaluate(() => document.documentElement.scrollHeight); if (long > 1100) strips.push({ label: 'scrolled', frames: await filmScroll(page, { dir, name: 'scroll', frames: 6, from: 0, to: long - 800 }) });
      await page.setViewportSize({ width: 390, height: 800 }); await page.reload({ waitUntil: 'load' }); await sleep(1200); const tall = await page.evaluate(() => document.documentElement.scrollHeight);
      strips.push({ label: 'on a phone', frames: await filmScroll(page, { dir, name: 'phone', frames: 6, from: 0, to: Math.max(0, tall - 800) }) });
    } else {
      await page.goto(url, { waitUntil: 'load' }); await page.waitForFunction(() => document.documentElement.classList.contains('ff-ready') && !document.documentElement.classList.contains('ff-opening'), null, { timeout: 15000 }).catch(() => null);
      // Measured by what is in it: a host that is display: contents has no box, and its children stand where they stand.
      const place = () => page.evaluate((x) => { const box = (n) => { const r = n.getBoundingClientRect(); if (r.height) return r; const all = document.createRange(); all.selectNodeContents(n); return all.getBoundingClientRect(); }, all = [...document.querySelectorAll(`[data-ff="${x}"]`)].filter((n) => !n.closest('[data-ff="opening"]')).map(box).filter((r) => r.height && r.width), r = all.sort((a, b) => b.height * b.width - a.height * a.width)[0]; return r ? { top: r.top + scrollY, h: r.height, left: r.left, w: r.width } : null; }, id);
      const wrong = await page.evaluate((x) => document.querySelector(`[data-ff="${x}"][data-ff-failed]`)?.dataset.ffFailed, id); if (wrong) throw new Error(`it failed: ${wrong}`);
      const at = await place(); if (!at) throw new Error('it is not on its page');
      const go = async () => { const b = await place(); await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.max(0, b.h > 760 ? b.top : b.top - (800 - b.h) / 2)); };
      await go(); if (p.kind === 'surface') await page.waitForFunction(() => !document.querySelector('[data-ff-waiting]'), null, { timeout: 2500 }).catch(() => null);
      strips.push({ label: 'arriving', frames: await filmTime(page, { dir, name: 'time', frames: 6, gap: 380 }) });
      if (tags.has('scroll') || (p.gsap || []).includes('ScrollTrigger')) { const pinned = await page.evaluate((x) => { const n = document.querySelector(`[data-ff="${x}"]`), s = n && n.closest('.pin-spacer'); return s ? s.getBoundingClientRect().height : 0; }, id); strips.push({ label: 'scrolled past', frames: await filmScroll(page, { dir, name: 'scroll', frames: 12, from: Math.max(0, at.top - (pinned ? 0 : 640)), to: at.top + (pinned ? pinned - 800 : Math.max(200, at.h - 160)) }) }); }
      // What only shows itself when it is used in a certain way says so in the catalogue ("play"): written in, sent, turned.
      if (p.play) {
        const frames = [];
        for (const [k, step] of p.play.entries()) {
          await use(page, step); if (step[0] === 'top') continue;
          frames.push(...await filmTime(page, { dir, name: `use-${k}`, frames: 3, gap: 420 }));
        }
        strips.push({ label: 'in use', frames });
      } else if (['hover', 'pointer', 'drag'].some((t) => tags.has(t))) { await go(); await sleep(700); const r = await place(), y0 = await page.evaluate(() => scrollY), top = Math.max(0, r.top - y0), box = { x: r.left, y: top, width: r.w, height: Math.min(r.top - y0 + r.h, 800) - top }; strips.push({ label: tags.has('drag') ? 'pulled by a hand' : 'under a hand', frames: await filmHand(page, box, { dir, name: 'hand', frames: 6, drag: tags.has('drag') }) }); }
      const turns = await page.evaluate((x) => { const n = document.querySelector(`[data-ff="${x}"]`), f = n && n.ffPart && n.ffPart.turn; if (f) f(() => new Promise((r) => setTimeout(r, 60))); return !!f; }, id);
      if (turns) strips.push({ label: 'between two pages', frames: await filmTime(page, { dir, name: 'turn', frames: 12, gap: 110 }) });
      else if (tags.has('click') && !p.play) { await go(); await sleep(400); const key = await page.evaluate((x) => { const n = [...document.querySelectorAll(`[data-ff="${x}"]`)].find((k) => k.getClientRects().length || k.querySelector('button, a[href]')?.getClientRects().length), all = n ? [...n.querySelectorAll('button, a[href], summary, [role="button"]')].filter((k) => { const r = k.getBoundingClientRect(); return r.width > 4 && r.bottom > 0 && r.top < innerHeight && !k.classList.contains('ff-pause'); }) : [], b = all[Math.min(1, all.length - 1)]; if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, id); if (key) { await page.mouse.click(key.x, key.y); strips.push({ label: 'pressed', frames: await filmTime(page, { dir, name: 'press', frames: 12, gap: 190 }) }); } }
    }
  return strips;
}
// Without a name: the whole kit at a glance, sorted by where in a page a thing does its work.
function glance() {
  const order = Object.keys(PLACES), tried = CATALOG.entries.filter(idea);   // in the order one meets them on a page
  const parts = CATALOG.entries.filter((e) => !idea(e)), first = parts.filter((e) => e.reach);
  // The pictures first: this list is long, and whoever cuts it short has to have seen where they are.
  for (const f of sheets()) console.log(`OPEN WITH READ: ${f}`);
  console.log(`  ${parts.length} things that are ready and ${tried.length} experiments, three moments of each. Open these before the list below: a line of words cannot show what moves. Hold each of your three sites against them: which gets stronger by one of these, by two joined, by one changed? What had you not thought possible? Then ask for each direction in its own words, its subject, its verb and its feeling: node kit.mjs for "<direction>" "<direction>". Two of them moving: node kit.mjs look <id> <id>\n`);
  const group = (name, all) => all.length && console.log(`${name}\n${all.map((e) => `  ${brief({ ...e, reach: '' })}`).join('\n')}\n`);
  group('Can be how the whole site works, and is then decided before any screen (its way round, its scroll, its frame)', first);
  group('Tried once: what a site could be remembered by. To think further, to join, to take one thing from; not to install, and not to repeat', tried);
  for (const place of order) group(PLACES[place][0], parts.filter((e) => !e.reach && e.place[0] === place).sort((a, b) => (b.voice === 'loud') - (a.voice === 'loud')));
}
async function look() {
  const ids = [...new Set(positional().flatMap((x) => x.split(/[\s,]+/)).filter(Boolean))]; if (!ids.length) return glance();
  ids.forEach((id) => entry(id) || die(noPart(id)));
  const { HOME } = await import('./library.mjs'), home = path.join(HOME, '..', 'kit'), outOf = (id) => path.join(home, `${id}.jpg`);
  const made = (id) => Math.max(...[path.join(HERE, '..', entry(id).source), pageOf(id)].map((f) => fs.statSync(f).mtimeMs));
  const todo = ids.filter((id) => flag('fresh') || !fs.existsSync(outOf(id)) || fs.statSync(outOf(id)).mtimeMs < made(id));   // a part that has changed, or whose page has, is played again
  if (todo.length) {
    const { launch, SCENE_GL, serve } = await import('./browser.mjs'), { sheet } = await import('./film.mjs');
    fs.mkdirSync(home, { recursive: true }); const server = await serve(KIT), base = new URL('.', server.url).href, browser = await launch('kit', undefined, { args: SCENE_GL });
    const one = async (id) => {
      const dir = path.join(home, `.${id}`), ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
      fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
      try { await sheet(browser, await played(id, { page, base, dir }), outOf(id), { cols: 6, width: 320, title: `${id}: ${entry(id).name}` });
      } catch (e) { console.error(`kit: ${id} could not be filmed: ${String(e.message).split('\n')[0]}`); process.exitCode = 1; } finally { await ctx.close(); fs.rmSync(dir, { recursive: true, force: true }); }
    };
    try { while (todo.length) await Promise.all(todo.splice(0, 3).map(one)); } finally { await browser.close(); await server.close(); }
  }
  for (const id of ids) if (fs.existsSync(outOf(id))) console.log(`OPEN WITH READ: ${outOf(id)}\n  ${id}: ${entry(id).does}. ${entry(id).principle}`);
  console.log("The words, pictures, type and colours are the kit's example. Judge the movement: would it do this page's work better than what you would make?");
}

function show() {
  const id = positional()[0], e = entry(id);
  if (!e) die(noPart(id));
  if (flag('json')) return console.log(JSON.stringify(e, null, 1));
  const said = () => { console.log(`Needs:    ${e.needs}`); if (e.not) console.log(`Not:      ${e.not}`); if (e.voice) console.log(`Voice:    ${VOICE[e.voice]}${e.known ? `. ${e.known}` : ''}`); if (e.reach) console.log(e.reach === 'site' ? 'Reach:    the whole site. Every page and every screen has to agree with it, so it is decided before the first of them' : 'Reach:    a section, or the way the whole site works: its index, its scroll and its way round in one. The second is the stronger use'); console.log(`Reduced:  ${e.reduced}\nNarrow:   ${e.narrow}`); if (e.access) console.log(`Access:   ${e.access}`); for (const [id, when] of Object.entries(e.rather || {})) console.log(`Rather:   ${id}, if ${when}`); for (const [id, then] of Object.entries(e.joins || {})) console.log(`Joined:   with ${id}: ${then}`); };
  if (!FOLDER[e.kind]) {
    const file = path.resolve(HERE, '..', e.source);
    console.log(`${e.id} (${CATALOG.kinds[e.kind].state}): ${e.does}\n\n${e.job}\n${e.principle}\n`);
    if (idea(e)) {
      const all = (name, items) => items?.length && console.log(`${name}\n${items.map((x) => `  ${x}`).join('\n')}`);
      console.log(`Engine:   ${e.build}`); all('It could also be', Object.entries(e.elsewhere).map(([who, what]) => `${who}: ${what}`)); console.log(''); said();
      console.log(`Cost:     ${e.cost}\nWeak:     ${e.weak}\nFlat:     ${e.flat.join(' / ')}\nProve it: ${e.prove.join(' / ')}\nLeave:    ${e.leave}\nAfter:    ${e.after}`);
      return console.log(`\nRead it:  ${file}\nSee it:   node kit.mjs look ${e.id}\n\n${CATALOG.kinds.idea.state[0].toUpperCase()}${CATALOG.kinds.idea.state.slice(1)}. ${CATALOG.kinds.idea.means}`);
    }
    said();
    console.log(`\nRead it:  ${file}\nSee it:   node kit.mjs look ${e.id}`);
    if (e.uses?.length) console.log(`Parts:    node kit.mjs add ${e.uses.join(' ')}`);
    return console.log('Take how it is put together. Its words, colours, faces and drawings belong to an example.');
  }
  const p = e, src = fs.readFileSync(fileOf(p), 'utf8');
  const lines = src.split('\n'), first = lines.findIndex((l) => l.startsWith('//') && !l.includes('SPDX'));
  const head = lines.slice(first, lines.findIndex((l, i) => i > first && !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n');
  console.log(`${e.does}.\n\n${head}\n`); said();
  const bare = !/^export const meta = \{[^}]*\bgsap:/m.test(src);      // the loader brings GSAP only to a part whose meta names it
  if (p.dpr) console.log(`Pixels:   ${p.dpr}`);
  if (p.avoidWith?.length) console.log(`Not with: ${p.avoidWith.join(', ')}`);
  if (p.origin) console.log(`From:     ${p.origin.path} in ${p.origin.kit} (${p.origin.licence}), ${p.origin.how}; keep licenses/${p.origin.kit}.txt beside it`);
  console.log(`Loads:    ${p.id === 'studio' ? 'Three.js' : p.gsap?.length ? `GSAP with ${p.gsap.join(', ')}` : p.kind === 'surface' ? 'nothing (WebGL or canvas)' : bare ? 'nothing' : 'GSAP'}`);
  console.log(`Read it:  ${fileOf(p)} (${lines.length} lines${sharedBy(p).length ? `, with ${sharedBy(p).map((x) => x.file).join(', ')}` : ''}). Its numbers, paths and shapes are there to be changed, or to be taken into something of your own`);
  console.log(`See it:   node kit.mjs look ${p.id}\n\nnode kit.mjs add ${p.id}, then in plain HTML\n  <link rel="stylesheet" href="ff-kit/ff-kit.css">  <script src="ff-kit/ff-kit.bundle.js" defer></script>\n  ${p.markup}`);
  const name = p.id.replace(/-(\w)/g, (_, c) => c.toUpperCase()), libs = p.id === 'studio' ? ['THREE', 'GLTFLoader'] : (p.kind === 'surface' || bare) && !p.gsap?.length ? [] : ['gsap', ...(p.gsap || [])];
  console.log(`In React, Vue or Svelte, in a client component:\n  import { configure, scope } from './ff-kit/ff-kit.js';\n  import * as ${name} from './ff-kit/${FOLDER[p.kind]}/${p.id}.js';\n  configure({ ${libs.length ? `${libs.join(', ')}, ` : ''}parts: { '${p.id}': ${name} } });${libs.length ? '   // from your own packages' : ''}\n  useLayoutEffect(() => scope(ref.current), []);          // scope() returns the clean-up`);
}

// One classic script with the loader and the named parts inline, for pages
// opened from disk (Chrome refuses module scripts on file://) and for sites
// with no build step. The kit's files are written in one plain form (named
// exports, one default mount, imports only from the SHARED files), which is what lets a
// few textual rewrites stand in for a bundler; check() proves the result runs.
export function bundle(ids, kept = [], notices = []) {
  const ps = [...ids.map((id) => part(id) || die(noPart(id))), ...kept];
  const strip = (src) => src.replace(/^export default (async )?function mount/m, '$1function mount').replace(/^export (async function|function|const|let) /gm, '$1 ');
  const src = (rel, from = KIT) => fs.readFileSync(path.join(from, rel), 'utf8');
  const out = ['/* Form & Force kit, bundled by kit.mjs for: ' + ps.map((p) => p.id).join(', ') + '. SPDX-License-Identifier: MIT */', '(function () {', "'use strict';", 'const __ffSrc = (document.currentScript && document.currentScript.src) || location.href;', 'const __ffParts = (globalThis.__ffParts = globalThis.__ffParts || {});'];
  for (const f of licencesOf(ps)) out.push(`/* Some of these parts are adapted from another kit:\n${src(f).trim()}\n*/`);
  for (const text of notices) out.push(`/* Some of these parts are adapted from another kit:\n${text.trim()}\n*/`);
  for (const sh of SHARED.filter((x) => ps.some((p) => sharedBy(p).includes(x)))) {
    const names = [...src(sh.file).matchAll(/^export (?:async function|function|const|let) ([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
    let code = src(sh.file);
    for (const x of usedIn(sh.file)) code = code.replace(importOf(x.file), `const {$1} = ${x.name};`);
    out.push(`const ${sh.name} = (function () {\n${strip(code)}\nreturn { ${names.join(', ')} };\n})();`);
  }
  for (const p of ps) {
    let code = src(relOf(p), p.from);
    for (const sh of usedIn(relOf(p), p.from)) code = code.replace(importOf(sh.file), `const {$1} = ${sh.name};`);
    if (/^import /m.test(code)) die(`${p.id}: an import kit.mjs cannot bundle`);
    out.push(`__ffParts[${JSON.stringify(p.id)}] = (function () {\n${strip(code)}\nreturn { meta, default: mount };\n})();`);
  }
  const loader = strip(src('ff-kit.js')).replace('const HERE = import.meta.url;', 'const HERE = __ffSrc;');
  if (/import\.meta|^import /m.test(loader)) die('ff-kit.js: a module-only line kit.mjs cannot bundle');
  // A module waits to be called; this script is the page's own, so it starts by itself.
  out.push(loader, 'window.ffKit = kit;', 'if (!window.ffKitManual) autoStart();', '})();', '');
  return out.join('\n');
}

// What a project took from an earlier kit and this one no longer ships. An update must not break a site, so its copies,
// their styles and their place in the bundle stay.
function keptIn(to) {
  const kept = ['moments', 'surfaces'].flatMap((dir) => (fs.existsSync(path.join(to, dir)) ? fs.readdirSync(path.join(to, dir)) : []).filter((f) => f.endsWith('.js') && CATALOG.retired[f.slice(0, -3)]).map((f) => ({ id: f.slice(0, -3), kind: dir.slice(0, -1), from: to })));
  const css = path.join(to, 'ff-kit.css'), notices = path.join(to, 'licenses');
  return { kept, css: kept.length && fs.existsSync(css) ? fs.readFileSync(css, 'utf8') : '', notices: kept.length && fs.existsSync(notices) ? fs.readdirSync(notices) : [] };
}
// A stylesheet as its top-level rules, comments left out.
function rules(css) {
  const out = []; let depth = 0, from = 0; css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (let i = 0; i < css.length; i++) { if (css[i] === '{') depth++; else if ((css[i] === '}' && --depth === 0) || (css[i] === ';' && depth === 0)) { out.push(css.slice(from, i + 1).trim()); from = i + 1; } }
  return out;
}

function add() {
  const ids = [...new Set(positional().flatMap((x) => x.split(/[\s,]+/)).filter(Boolean))];   // zsh hands a list in one variable over as one word
  if (!ids.length) die('name the parts to add: node kit.mjs add waterline lens');
  const ps = ids.map((id) => part(id) || die(noPart(id)));
  const to = path.resolve(opt('to') || (fs.existsSync('public') ? 'public/ff-kit' : 'ff-kit'));
  fs.mkdirSync(path.join(to, 'moments'), { recursive: true });
  fs.mkdirSync(path.join(to, 'surfaces'), { recursive: true });
  const copied = [], old = keptIn(to), kept = old.kept.map((p) => p.id);
  const copy = (rel) => { fs.copyFileSync(path.join(KIT, rel), path.join(to, rel)); copied.push(rel); };
  copy('ff-kit.js'); copy('ff-kit.css');
  if (kept.length) {
    const css = path.join(to, 'ff-kit.css'), js = path.join(to, 'ff-kit.js'), now = fs.readFileSync(css, 'utf8'), have = new Set(rules(now)), ours = new Set(PARTS.map((p) => p.id));
    const stay = rules(old.css).filter((r) => { const names = [...r.matchAll(/data-ff="([\w-]+)"/g)].map((m) => m[1]); return !have.has(r) && !(names.length && names.every((n) => ours.has(n))); });
    fs.writeFileSync(css, `/* Kept for ${kept.join(', ')}: this project has them, the kit no longer does. */\n${stay.join('\n')}\n\n${now}`);
    const surfaces = old.kept.filter((p) => p.kind === 'surface').map((p) => `'${p.id}', `).join('');
    fs.writeFileSync(js, fs.readFileSync(js, 'utf8').replace('const SURFACES = new Set([', (m) => m + surfaces));
  }
  for (const p of ps) {
    copy(path.join(p.kind === 'surface' ? 'surfaces' : 'moments', `${p.id}.js`));
    for (const sh of sharedBy(p)) copy(sh.file);
  }
  const notices = licencesOf(ps);
  if (notices.length) fs.mkdirSync(path.join(to, 'licenses'), { recursive: true });
  notices.forEach(copy);
  // The bundle holds every part in the folder, not only the ones named this time.
  const present = PARTS.filter((p) => fs.existsSync(path.join(to, p.kind === 'surface' ? 'surfaces' : 'moments', `${p.id}.js`))).map((p) => p.id);
  const theirs = old.notices.filter((f) => !licencesOf(present.map(part)).includes(`licenses/${f}`)).map((f) => fs.readFileSync(path.join(to, 'licenses', f), 'utf8'));
  fs.writeFileSync(path.join(to, 'ff-kit.bundle.js'), bundle(present, old.kept, theirs));
  copied.push('ff-kit.bundle.js');
  const rel = path.relative(process.cwd(), to) || '.';
  console.log(`copied ${[...new Set(copied)].length} files to ${rel}/ (the project now owns them; edit freely). Bundle: ${[...present, ...kept].join(', ')}`);
  if (kept.length) console.log(`kept from before: ${kept.join(', ')}. The kit no longer has ${kept.length > 1 ? 'them; your copies, their' : 'it; your copy, its'} styles and ${kept.length > 1 ? 'their' : 'its'} place in the bundle stay.`);
  const web = rel.startsWith('public') ? '/' + rel.replace(/^public\/?/, '').split(path.sep).join('/') : rel.split(path.sep).join('/');
  console.log(`\nStatic HTML (also works opened from disk), in the head:\n  <link rel="stylesheet" href="${web}/ff-kit.css">\n  <script src="${web}/ff-kit.bundle.js" defer></script>`);
  console.log(`As ES modules: <script type="module" src="${web}/ff-kit.js"></script>. In an app: import { configure, scope } from '.../ff-kit.js' (node kit.mjs show <id> prints the component).`);
  console.log(`\nGSAP (3.15.1) and Three.js (0.188.0) load from jsDelivr, only for parts that use them, unless the page has them. To serve it yourself: npm i gsap, copy node_modules/gsap/dist into the site,\nand add <meta name="ff-gsap" content="/vendor/gsap/">; or in a bundled app import gsap and call configure({ gsap, ScrollTrigger, SplitText, Flip }).`);
  for (const p of ps) console.log(`\n${p.id}: ${p.markup}`);
  const loud = PARTS.filter((p) => present.includes(p.id) && p.voice === 'loud').map((p) => p.id);
  if (loud.length > 1) console.log(`\n${loud.join(' and ')} each ask to be what the page is remembered by. On one page that is one of them; elsewhere on the site, the other.`);
}

// ---- check -------------------------------------------------------------------
const PARTS_IN_PAGE = () => [...document.querySelectorAll('[data-ff]')].filter((el) => !(el.parentElement && el.parentElement.closest('[data-ff="opening"]'))).map(   // what an opening held has gone with it
  (el) => ({
  id: el.dataset.ff, mounted: el.dataset.ffMounted === '1', still: el.dataset.ffStill || '', failed: el.dataset.ffFailed || '',
  waiting: el.dataset.ffWaiting === '1', live: el.classList.contains('is-live'), tag: el.tagName.toLowerCase() + (el.id ? '#' + el.id : ''),
}));
// Whether each canvas the kit made has drawn something: a WebGL surface is asked to render and read in the same task.
const CANVAS_DRAWN = () => {
  const out = [];
  const probe = document.createElement('canvas'); probe.width = 24; probe.height = 24;
  const ctx = probe.getContext('2d', { willReadFrequently: true });
  for (const c of document.querySelectorAll('canvas.ff-canvas')) {
    const host = c.parentElement && c.parentElement.closest('[data-ff]');
    let back = null;   // a surface that is transparent at rest shows its working state for the reading (probe), then goes back
    try { const p = host && host.ffPart; back = p && p.probe ? p.probe() : null; p && p.surface && p.surface.render(); } catch { /* reported below as blank */ }
    ctx.clearRect(0, 0, 24, 24);
    try { ctx.drawImage(c, 0, 0, 24, 24); } catch { out.push({ part: host?.dataset.ff, drawn: false, why: 'unreadable' }); continue; } finally { try { back && back(); } catch { /* it stays where it was shown */ } }
    const d = ctx.getImageData(0, 0, 24, 24).data;
    let min = 765, max = 0, alpha = 0;
    for (let i = 0; i < d.length; i += 4) { const v = d[i] + d[i + 1] + d[i + 2]; min = Math.min(min, v); max = Math.max(max, v); alpha = Math.max(alpha, d[i + 3]); }
    out.push({ part: host?.dataset.ff || '?', drawn: alpha > 0 && (max - min > 6 || max > 0), range: max - min, alpha });
  }
  return out;
};
// The pictures of the kit's examples (photographs/sample-*, one drawing) show a part at its best. One of them on a real page
// is a picture that nobody chose for it, wherever it stands: in an <img>, in a stylesheet, in a shader.
const STAND_INS = async (names) => { const own = [...new Set([...performance.getEntriesByType('resource').map((r) => r.name), ...[...document.images].map((i) => i.currentSrc || i.src)])], file = (u) => u.split(/[?#]/)[0].split('/').pop(), drawn = own.filter((u) => /\.svg(\?|$)/.test(u)); return [...new Set([...own.map(file).filter((f) => names.includes(f)), ...(await Promise.all(drawn.map((u) => fetch(u).then((r) => r.text()).then((t) => (t.slice(0, 900).includes('<title>Placeholder: ') ? file(u) : null), () => null)))).filter(Boolean)])]; };
const AFTER_DESTROY = () => {
  window.ffKit && window.ffKit.destroyAll();
  const st = window.ScrollTrigger;
  return {
    scrollTriggers: st && st.getAll ? st.getAll().length : 0,
    pinSpacers: document.querySelectorAll('.pin-spacer').length,
    leftovers: document.querySelectorAll('.ff-canvas, .ff-flow, .ff-pause').length,
    repeating: window.gsap ? window.gsap.globalTimeline.getChildren(true, true, false).filter((t) => t.repeat() === -1).length : 0,
    mountedLeft: document.querySelectorAll('[data-ff][data-ff-mounted]').length,
  };
};

async function check() {
  const target = positional()[0];
  if (!target) die('give a URL, an HTML file or a folder to check');
  const { launch, SCENE_GL, serve, siteRoot, sleep, stamp } = await import('./browser.mjs');
  const { CLIPPED_TEXT, LIFECYCLE, LIFECYCLE_READ, revealPass, waitSettled } = await import('./page_probes.mjs');
  let server = null, url = target;
  if (!/^https?:\/\//.test(target)) {
    if (!fs.existsSync(target)) die(`${target} does not exist`);
    server = await serve(target, { root: opt('root') || siteRoot(target) });
    url = server.url;
  }
  const widths = (opt('widths') || '1440,390').split(',').map(Number).filter(Boolean);
  const browser = await launch('kit', undefined, { args: SCENE_GL });
  const report = { url: target, checked: new Date().toISOString(), runs: [], failures: [], warnings: [] };
  const fail = (m) => report.failures.push(m), warn = (m) => report.warnings.push(m);
  const runs = [...widths.map((w) => ({ w, reduced: false })), { w: widths[0], reduced: true }];
  for (const r of runs) {
    const mobile = r.w < 700;
    const ctx = await browser.newContext({ viewport: { width: r.w, height: mobile ? 844 : 900 }, hasTouch: mobile, isMobile: mobile, reducedMotion: r.reduced ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage();
    await page.addInitScript(LIFECYCLE);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
    const label = `${r.w}${r.reduced ? ' reduced' : ''}`;
    try { await page.goto(url, { waitUntil: 'load', timeout: 45000 }); } catch (e) { fail(`${label}: page did not load: ${e.message.split('\n')[0]}`); await ctx.close(); continue; }
    await page.waitForFunction(() => document.documentElement.classList.contains('ff-ready'), null, { timeout: 15000 }).catch(() => null);
    await sleep(600);
    const ready = await page.evaluate(() => document.documentElement.classList.contains('ff-ready'));
    const hidden = await revealPass(page, mobile ? 844 : 900);
    // Read after the pass: a part that waits for its picture mounts when the reader comes near it.
    await page.waitForFunction(() => !document.querySelector('[data-ff-waiting]'), null, { timeout: 4000 }).catch(() => null);
    const parts = await page.evaluate(PARTS_IN_PAGE);
    if (parts.length && !ready) fail(`${label}: the kit never finished mounting (no html.ff-ready): is ff-kit.js loaded as a module?`);
    for (const p of parts) {
      if (p.waiting) warn(`${label}: ${p.id} on ${p.tag} never came near the screen, so it was not played`);
      else if (p.failed) fail(`${label}: ${p.id} on ${p.tag} failed: ${p.failed}`);
      else if (!p.mounted && ready) fail(`${label}: ${p.id} on ${p.tag} did not mount`);
      if (r.reduced && p.mounted && !p.still) fail(`${label}: ${p.id} ran under reduced motion instead of showing its settled state`);
    }
    if (hidden.count) fail(`${label}: ${hidden.count} piece(s) of content stayed hidden on screen: ${hidden.samples.slice(0, 4).join('; ')}`);
    await waitSettled(page, 1500);
    for (const c of await page.evaluate(CLIPPED_TEXT)) fail(`${label}: letters cut off in ${c.el} (${c.cut}px ${c.way}, by ${c.by}): "${c.text}"`);
    const canvases = await page.evaluate(CANVAS_DRAWN);
    for (const c of canvases) if (!c.drawn) fail(`${label}: the ${c.part} surface drew nothing`);
    if (r === runs[0] && !path.resolve(target).startsWith(path.resolve(KIT))) for (const f of await page.evaluate(STAND_INS, fs.readdirSync(path.join(KIT, 'photographs')).filter((f) => /^sample-/.test(f)))) fail(`${f} is a picture of the kit's own example: put this page's picture there`);
    if (r === runs[0] && !path.resolve(target).startsWith(path.resolve(KIT))) { const still = await page.evaluate(() => document.querySelector('[data-ff-idea]')?.dataset.ffIdea); if (still) fail(`this is still the kit's experiment ${still}: an experiment is thought further and built anew, with this page's own subject, words and drawing`); }
    const life = await page.evaluate(LIFECYCLE_READ, { idleMs: 0 });
    const after = await page.evaluate(AFTER_DESTROY);
    if (after.scrollTriggers) fail(`${label}: ${after.scrollTriggers} ScrollTrigger(s) left after destroyAll()`);
    if (after.pinSpacers) fail(`${label}: ${after.pinSpacers} pin spacer(s) left after destroyAll()`);
    if (after.leftovers) fail(`${label}: ${after.leftovers} kit element(s) (canvas, float, trail, button) left after destroyAll()`);
    if (after.repeating) fail(`${label}: ${after.repeating} endless tween(s) still running after destroyAll()`);
    for (const e of errors.slice(0, 5)) (/ff-kit|SplitText|ScrollTrigger|gsap|WebGL|shader/i.test(e) ? fail : warn)(`${label}: ${e}`);
    report.runs.push({ label, parts, canvases, hidden: hidden.count, life, afterDestroy: after, errors: errors.slice(0, 10) });
    if (opt('out') && r === runs[0]) { fs.mkdirSync(opt('out'), { recursive: true }); }
    await ctx.close();
  }
  await browser.close();
  if (server) await server.close();
  const out = opt('out') || outDir('kit-check', stamp());
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'kit-check.json'), JSON.stringify(report, null, 1));
  if (flag('json')) console.log(JSON.stringify(report, null, 1));
  else {
    const first = report.runs[0];
    if (first) {
      console.log(`parts on the page: ${first.parts.length ? first.parts.map((p) => p.id + (p.still ? `(${p.still})` : '')).join(', ') : 'none'}`);
      if (first.canvases.length) console.log(`surfaces drawn: ${first.canvases.map((c) => `${c.part} ${c.drawn ? 'yes' : 'NO'}`).join(', ')}`);
    }
    for (const w of report.warnings) console.log(`WARN ${w}`);
    for (const f of report.failures) console.log(`FAIL ${f}`);
    console.log(report.failures.length ? `KIT CHECK: FAIL ${report.failures.length}` : `KIT CHECK: PASS (${runs.map((r) => `${r.w}${r.reduced ? ' reduced' : ''}`).join(', ')})`);
    console.log(`report: ${path.join(out, 'kit-check.json')}`);
  }
  process.exit(report.failures.length ? 1 : 0);
}

// Compared as real paths: a script reached through a symlink (a linked plugin folder, macOS /var) is still the one run.
const isMain = !!process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) {
  const wrong = optionError(argv, { values: ['kind', 'n', 'to', 'widths', 'out', 'root'], flags: ['json', 'fresh', 'words'] });
  if (wrong) die(wrong);
  if (cmd === 'find') await search();
  else if (cmd === 'for') await carry();
  else if (cmd === 'list') list();
  else if (cmd === 'show') show();
  else if (cmd === 'look') await look();
  else if (cmd === 'add') add();
  else if (cmd === 'check') await check();
  else {
    const head = fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(2);
    console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(cmd === 'help' || flag('help') ? 0 : 2);
  }
}
