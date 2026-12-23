// SPDX-License-Identifier: MIT
// Interface icons from one family, and brand marks, as symbols in one file the page serves itself: used by assets.mjs.
// Three open families and one set of marks, each at a pinned version of its own package on jsDelivr. The package's list
// of files carries a SHA-256 for every one of them; what arrives is checked against it, and only plain shapes are kept.
//
// The method (one resolver, pinned sources, files kept with the site instead of a runtime request, a credit for each, a
// mark only for something the product really works with) is reimplemented from taste-skill (https://github.com/Leonxlnx/
// taste-skill @ bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb, skills/taste-skill/scripts/icons.mjs),
// Copyright (c) 2026 Leonxlnx, MIT: assets/kit/licenses/taste-skill.txt. Changed: written again for whole families with one weight of line, a
// symbol file instead of one image each, and hashes; its curated list and its icon files are not here.
import crypto from 'node:crypto';

export const SETS = {
  lucide: { pack: 'lucide-static@1.95.0', dir: '/icons/', text: '/LICENSE', licence: 'ISC', url: 'https://lucide.dev/license', by: 'Lucide contributors', about: 'even line, round ends, the plainest of the three', line: 2 },
  tabler: { pack: '@tabler/icons@3.61.0', dir: '/icons/outline/', text: '/LICENSE', licence: 'MIT', url: 'https://github.com/tabler/tabler-icons/blob/main/LICENSE', by: 'Paweł Kuna (Tabler)', about: 'even line, the widest choice of things', line: 2 },
  phosphor: { pack: '@phosphor-icons/core@2.1.1', dir: '/assets/regular/', text: '/LICENSE', licence: 'MIT', url: 'https://github.com/phosphor-icons/core/blob/main/LICENSE', by: 'Phosphor Icons', about: 'drawn as outlines, a little softer; its weight is fixed' },
  marks: { pack: 'simple-icons@16.41.0', dir: '/icons/', text: '/LICENSE.md', licence: 'CC0 1.0', url: 'https://github.com/simple-icons/simple-icons/blob/develop/LICENSE.md', by: 'Simple Icons', about: 'brand marks in one colour; the mark itself belongs to its owner' },
};
const base = (s) => `https://cdn.jsdelivr.net/npm/${SETS[s].pack}`;
const SAME = [['close', 'x'], ['menu', 'list'], ['search', 'magnifying-glass'], ['settings', 'gear'], ['email', 'mail', 'envelope'], ['cart', 'shopping'], ['edit', 'pencil', 'pen'], ['delete', 'trash'], ['time', 'clock'], ['location', 'map-pin', 'pin'], ['external', 'arrow-up-right'], ['call', 'phone'], ['date', 'calendar'], ['more', 'dots', 'ellipsis'], ['people', 'users'], ['home', 'house']];

// every icon of a set: name -> sha256 (base64), read once a day from the package's own list
export async function listIcons(set, { get, cache = {} }) {
  if (cache[set]) return cache[set];
  const d = await get(`https://data.jsdelivr.com/v1/packages/npm/${SETS[set].pack}?structure=flat`), out = {};
  for (const f of d.files || []) if (f.name.startsWith(SETS[set].dir) && /^[a-z0-9.-]+\.svg$/.test(f.name.slice(SETS[set].dir.length))) out[f.name.slice(SETS[set].dir.length, -4)] = f.hash;
  if (!Object.keys(out).length) throw new Error(`${SETS[set].pack} lists no icons`);
  return (cache[set] = out);
}
export function matchIcons(names, words, count = 12) {
  const q = words.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean), alike = (w) => SAME.filter((s) => s.includes(w)).flat().filter((x) => x !== w);
  return names.map((n) => { const p = n.split('-'); let s = n === q.join('-') ? 40 : 0; for (const w of q) s += p[0] === w ? 12 : p.includes(w) ? 9 : n.includes(w) && w.length > 2 ? 4 : alike(w).some((x) => n === x || n.startsWith(x + '-') || p.includes(x)) ? (alike(w).includes(n) ? 26 : 7) : -2; return [n, s - p.length * 0.8]; }).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, count).map(([n]) => n);
}
const SHAPE = { path: ['d'], circle: ['cx', 'cy', 'r'], ellipse: ['cx', 'cy', 'rx', 'ry'], rect: ['x', 'y', 'width', 'height', 'rx', 'ry'], line: ['x1', 'y1', 'x2', 'y2'], polyline: ['points'], polygon: ['points'] };
// one <symbol>: shapes and their geometry only. No style, no script, no reference, no colour but the text's
export function toSymbol(svg, { set, name, stroke }) {
  const open = /<svg\b[^>]*>/i.exec(svg), box = open && /viewBox="([\d.\s-]+)"/.exec(open[0]); if (!box) throw new Error('is not an SVG with a view box');
  const inner = svg.slice(open.index + open[0].length).replace(/<!--[\s\S]*?-->/g, '').replace(/<title>[^<]*<\/title>/g, ''), parts = [];
  for (const [, tag, attrs] of inner.matchAll(/<([a-zA-Z]+)\b([^>]*?)\/?>/g)) {
    if (tag === 'g') continue; if (!SHAPE[tag]) throw new Error(`holds <${tag}>, which an icon does not need`);
    const a = Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]])); if (a.stroke === 'none' && a.fill === 'none') continue;   // the family's own empty bounding box
    const keep = SHAPE[tag].filter((k) => a[k] !== undefined).map((k) => { if (!/^[\w\s.,+-]*$/.test(a[k])) throw new Error(`has an odd ${k}`); return `${k}="${a[k].trim()}"`; }); parts.push(`<${tag} ${keep.join(' ')}/>`);
  }
  if (!parts.length) throw new Error('is empty');
  const line = SETS[set].line; return `<symbol id="${name}" viewBox="${box[1].trim()}"${line ? ` fill="none" stroke="currentColor" stroke-width="${stroke || line}" stroke-linecap="round" stroke-linejoin="round"` : ' fill="currentColor"'}>${parts.join('')}</symbol>`;
}
export async function takeIcon(set, name, { get, cache, stroke }) {
  const all = await listIcons(set, { get, cache }); if (!all[name]) { const near = matchIcons(Object.keys(all), name.replace(/-/g, ' '), 4); throw new Error(`${set} has no "${name}"${near.length ? `; it has ${near.join(', ')}` : ''}`); }
  const buf = await get(base(set) + SETS[set].dir + name + '.svg', { json: false }), sum = crypto.createHash('sha256').update(buf).digest('base64'); if (sum !== all[name]) throw new Error(`${name} is not the file the package lists (its SHA-256 differs)`);
  return toSymbol(buf.toString('utf8'), { set, name, stroke });
}
// the family's licence, word for word: it asks to stand beside every copy
export const licenceText = async (set, { get }) => (await get(base(set) + SETS[set].text, { json: false })).toString('utf8');
// the page's file of symbols: read, added to, written in order. The family stands in it, so that a second one is noticed.
export function readSheet(text) { const set = /data-set="([\w-]+)"/.exec(text || ''), stroke = /data-stroke="([\d.]+)"/.exec(text || ''); return { set: set && set[1], stroke: stroke && +stroke[1], symbols: Object.fromEntries([...(text || '').matchAll(/<symbol id="([\w.-]+)"[\s\S]*?<\/symbol>/g)].map((m) => [m[1], m[0]])) }; }
export const writeSheet = ({ set, stroke, symbols }) => `<svg xmlns="http://www.w3.org/2000/svg" data-set="${set}"${stroke ? ` data-stroke="${stroke}"` : ''}>\n${Object.keys(symbols).sort().map((k) => symbols[k]).join('\n')}\n</svg>\n`;
