#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Draw what no photograph shows: a thing at its true measures, the client's own mark as a pattern, and the streets
// around a real address. Everything comes out as one SVG in the page's own colours, with one light and three weights
// of line, named for somebody who cannot see it, so several drawings on a page are by one hand.
//
//   object  A box, table, shelf, chair, room, house, building, bottle, jar, can or dropper from the measures you give.
//           The drawing is to scale and says its measures. For things that are sold or made by size.
//   mark    A ground made from the client's initials, or from their own mark as a path: a field, mirrored, or one mark
//           so large that the frame cuts it.
//   place   The streets, water, parks and houses round one point, from OpenStreetMap, with a route or named places on
//           it. A real map of the real address, instead of a grey embed. It needs the network once.
//
// Usage:
//   node draw.mjs object <kind> [--size 160x80x74] [--dims off] [--says "No. 4"] --to <file.svg>
//   node draw.mjs mark <field|mirror|cut> (--initials RK | --path "M…" --box "24 24") [--on page|colour|ink] [--tall] --to <file.svg>
//   node draw.mjs place --at <lat,lon> [--across <metres, 900>] [--marks "lat,lon=Name; lat,lon=Name"]
//        [--route "lat,lon; lat,lon; …"] [--shape 16x10] --to <file.svg>
//   node draw.mjs list                                  the objects, and the measures each is drawn with by default
// Colours, for all three: --colours "#ground,#ink,#accent" or --tokens <tokens.css>, by default .ff/tokens.css.
// --size: width x depth x height in centimetres (metres for room, house and building); diameter x height in millimetres
//         for bottle, jar, can and dropper.
//
// Put the SVG in the page itself where it carries words, so that they take the page's typeface. "place" sends the point
// and nothing else to overpass-api.de; the credit "© OpenStreetMap contributors" is part of the drawing and has to stay
// readable (ODbL). It does not fill the open sea: where the land ends at a coast, crop to the land or draw the water on.
// Exit codes: 0 written, 1 the map service did not answer or had nothing there, 2 bad input.
//
// The stage for solids, the turned objects, the one light and the letters of "mark" are ported from taste-skill
// (https://github.com/Leonxlnx/taste-skill @ bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb, skills/taste-skill/tools/lib/draw),
// Copyright (c) 2026 Leonxlnx, MIT: assets/kit/licenses/taste-skill.txt. Changed: objects are drawn from the measures that
// are given, with their measures on them, instead of at one fixed size; phones, laptops and scenes are left out; "place"
// is ours and takes the streets from the map instead of inventing a town.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { record } from './evidence.mjs';
import { optionError } from './input.mjs';

const UA = 'form-and-force-assets/0.5 (open-source web design tool; Node.js)';
const r1 = (n) => Math.round(n * 10) / 10, esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rgb = (c) => c.slice(1).match(/../g).map((b) => parseInt(b, 16)), hex = (v) => '#' + v.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const e = rgb(b); return hex(rgb(a).map((v, i) => v + (e[i] - v) * t)); };
const lum = (c) => rgb(c).reduce((s, v, i) => { const x = v / 255; return s + [0.2126, 0.7152, 0.0722][i] * (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); }, 0);

// ---- one hand: three weights of line by what they do, three tones to a material, the light from the upper left ----
export function hand({ ground: bg, ink, accent }) {
  const night = lum(bg) < 0.18, shade = night ? mix(bg, '#000000', 0.55) : mix(ink, '#000000', 0.2), lift = night ? mix(ink, '#ffffff', 0.3) : '#ffffff';
  const tones = (c, k = 1) => ({ light: mix(c, lift, 0.38 * k), base: c, dark: mix(c, shade, 0.3 * k), deep: mix(c, shade, 0.52 * k) });
  return { bg, ink, accent, night, shade, line: night ? mix(ink, bg, 0.12) : ink, quiet: mix(ink, bg, 0.4), faint: mix(ink, bg, 0.84), paper: mix(bg, lift, night ? 0.08 : 0.5), body: tones(mix(bg, ink, night ? 0.34 : 0.2)), pale: tones(mix(bg, ink, night ? 0.16 : 0.07), 0.8), hue: tones(accent), glass: tones(mix(mix(bg, ink, night ? 0.3 : 0.12), accent, 0.18), 0.9), cast: mix(bg, shade, night ? 0.5 : 0.16), w: { outline: 1.8, part: 1.1, thin: 0.7 } };
}
const wrap = (title, w, h, body, attrs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}" fill="none" stroke-linecap="round" stroke-linejoin="round"${attrs}><title>${esc(title)}</title>${body}</svg>\n`;
const words = (x, y, s, st, { size = 13, fill, anchor = 'start', weight = 400, turn } = {}) => `<text x="${r1(x)}" y="${r1(y)}" font-family="inherit" font-size="${size}" font-weight="${weight}" fill="${fill || st.ink}" stroke="none" text-anchor="${anchor}"${turn ? ` transform="rotate(${turn} ${r1(x)} ${r1(y)})"` : ''}>${esc(s)}</text>`;

// ---- a stage for solids: 30 degree isometric; x to the lower right, y to the lower left, z up ----
const C = Math.cos(Math.PI / 6), P = (x, y, z = 0) => [(x - y) * C, (x + y) * 0.5 - z];
const convex = (pts) => { const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && cross(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } return h.slice(0, -1); }; return [...half(p), ...half(p.reverse())]; };
function stage(st) {
  const items = [], bounds = [], notes = [];
  const push = (pts, o) => { items.push({ pts, ...o }); bounds.push(...pts.filter((p) => typeof p[0] === 'number')); };
  const face = (at) => (b, u0, v0, u1, v1, fill, o = {}) => s.poly([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => at(b, u, v)), fill, { w: st.w.thin, ...o });
  const s = {
    poly(p3, fill, o = {}) { push(p3.map((p) => P(...p)), { fill, stroke: o.stroke === undefined ? st.line : o.stroke, w: o.w ?? st.w.part, close: true }); return s; },
    line(p3, o = {}) { push(p3.map((p) => P(...p)), { fill: 'none', stroke: o.stroke ?? st.line, w: o.w ?? st.w.thin }); return s; },
    shadow(x, y, w, d, h, k = 0.5) { const o = h * k, a = [[x, y], [x + w, y], [x + w, y + d], [x, y + d]]; push(convex([...a, ...a.map(([p, q]) => [p + o, q - o])].map(([p, q]) => P(p, q))), { fill: st.cast, stroke: 'none', w: 0, close: true }); return s; },
    box(x, y, z, w, d, h, m, o = {}) {
      s.poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], o.left ?? m.base).poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], o.right ?? m.dark).poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], o.top ?? m.light);
      return o.plain ? s : s.poly([[x, y + d, z], [x + w, y + d, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h], [x, y + d, z + h]], 'none', { w: st.w.outline });
    },
    onLeft: face(([x, y, z, w, d, h], u, v) => [x + w * u, y + d, z + h * v]), onRight: face(([x, y, z, w, d, h], u, v) => [x + w, y + d * (1 - u), z + h * v]), onTop: face(([x, y, z, w, d, h], u, v) => [x + w * u, y + d * v, z + h]),
    // the three measures of a box, on lines that stand off its lower edges and its right side
    sizes(w, d, h, say) { const off = Math.max(w, d, h) * 0.09; notes.push([P(0, d + off), P(w, d + off), say(w), 30], [P(w + off, d), P(w + off, 0), say(d), -30], [P(w + off, -off * 0.2), P(w + off, -off * 0.2, h), say(h), 0]); for (const [a, b] of notes) bounds.push(a, b); return s; },
    render(W, H, pad) {
      const xs = bounds.map((p) => p[0]), ys = bounds.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), side = notes.length ? 46 : 0;
      const k = Math.min((W - 2 * pad - 2 * side) / (x1 - x0), (H - 2 * pad - side) / (y1 - y0)), ox = (W - (x1 - x0) * k) / 2 - x0 * k, oy = (H - side * 0.6 - (y1 - y0) * k) / 2 - y0 * k, T = ([x, y]) => [x * k + ox, y * k + oy];
      const solid = items.map((it) => `<path d="${it.pts.map((p, i) => (i ? 'L' : 'M') + T(p).map(r1).join(' ')).join('')}${it.close ? 'Z' : ''}" fill="${it.fill}"${it.stroke && it.stroke !== 'none' ? ` stroke="${it.stroke}" stroke-width="${it.w}"` : ''}/>`).join('');
      return solid + notes.map(([a, b, t, turn]) => { const [p, q] = [T(a), T(b)], up = !turn, mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / len * 5, ny = (q[0] - p[0]) / len * 5; return `<path d="M${r1(p[0])} ${r1(p[1])}L${r1(q[0])} ${r1(q[1])}M${r1(p[0] - nx)} ${r1(p[1] - ny)}l${r1(nx * 2)} ${r1(ny * 2)}M${r1(q[0] - nx)} ${r1(q[1] - ny)}l${r1(nx * 2)} ${r1(ny * 2)}" stroke="${st.quiet}" stroke-width="${st.w.thin}"/>` + (up ? words(mx + 10, my + 5, t, st, { size: 15, fill: st.quiet }) : words(mx + (turn > 0 ? -10 : 10), my + 20, t, st, { size: 15, fill: st.quiet, anchor: 'middle', turn })); }).join('');
    },
  };
  return s;
}
const frac = (n, a, b) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / n);

// ---- the objects. Measures in, drawing out: what has a thickness keeps it, what repeats repeats as often as it fits ----
const cm = (v) => `${v} cm`, m = (v) => `${v} m`;
export const SOLIDS = {
  box: { size: [40, 30, 25], unit: cm, says: 'A box', draw(s, st, w, d, h) { const b = [0, 0, 0, w, d, h]; s.shadow(0, 0, w, d, h).box(...b, st.body).onTop(b, 0, 0.42, 1, 0.58, st.hue.light).onRight(b, 0.42, 0.7, 0.58, 1, st.hue.dark).line([[0, d / 2, h], [w, d / 2, h]]).onLeft(b, 0.1, 0.16, 0.46, 0.52, st.paper); } },
  table: { size: [160, 80, 74], unit: cm, says: 'A table', draw(s, st, w, d, h) { const leg = Math.min(7, w * 0.05 + 1), i = leg * 0.8; s.shadow(0, 0, w, d, h, 0.35); for (const [x, y] of [[i, i], [w - i - leg, i], [i, d - i - leg], [w - i - leg, d - i - leg]]) s.box(x, y, 0, leg, leg, h - 4, st.body); s.box(0, 0, h - 4, w, d, 4, st.hue); } },
  chair: { size: [45, 45, 87], unit: cm, says: 'A chair', draw(s, st, w, d, h) { const L = 4, seat = h * 0.52; s.shadow(0, 0, w, d, h * 0.5, 0.4); for (const [x, y] of [[0, 0], [w - L, 0], [0, d - L], [w - L, d - L]]) s.box(x, y, 0, L, L, seat, st.body); s.box(0, 0, seat, w, d, 4, st.hue).box(0, 0, seat + 4, L, L, h - seat - 4, st.body).box(w - L, 0, seat + 4, L, L, h - seat - 4, st.body).box(L, 0.8, h - h * 0.22, w - 2 * L, 2.4, h * 0.19, st.hue); } },
  shelf: { size: [80, 30, 180], unit: cm, says: 'A shelf', draw(s, st, w, d, h) { const b = [0, 0, 0, w, d, h], n = Math.max(1, Math.round(h / 36)); s.shadow(0, 0, w, d, h, 0.22).box(...b, st.pale); for (const v of frac(n, 0.012, 1)) { s.onLeft(b, 0.03, v, 0.97, v + 1 / n - 0.024, st.body.dark, { stroke: 'none' }); const end = 0.45 + ((v * 997) % 1) * 0.45, fills = [st.pale.base, st.hue.base, st.body.light, st.paper, st.hue.dark]; for (let u = 0.05, k = 0; u < end; k++) { const q = ((v * 71 + k * 0.618) % 1), bw = (3 + q * 3.2) / w; s.onLeft(b, u, v, Math.min(u + bw, 0.95), v + (1 / n) * (0.58 + q * 0.3), fills[Math.floor(q * 97) % 5]); u += bw; } } } },
  room: { size: [5, 4, 2.6], unit: m, says: 'A room', draw(s, st, w, d, h) { const t = 0.14, q = st.pale; s.poly([[0, 0, 0], [w, 0, 0], [w, d, 0], [0, d, 0]], q.light, { w: st.w.outline }); for (const y of frac(Math.round(d * 2), 0, d).slice(1)) s.line([[0, y, 0], [w, y, 0]], { stroke: st.faint }); s.poly([[0, 0, 0], [w, 0, 0], [w, 0, h], [0, 0, h]], q.base).poly([[0, 0, 0], [0, d, 0], [0, d, h], [0, 0, h]], q.dark).poly([[-t, -t, h], [w, -t, h], [w, 0, h], [0, 0, h], [0, d, h], [-t, d, h]], st.body.base, { w: st.w.outline }); const a = w * 0.28, z = w * 0.72; s.poly([[a, 0, 0.9], [z, 0, 0.9], [z, 0, h - 0.4], [a, 0, h - 0.4]], st.glass.light).line([[(a + z) / 2, 0, 0.9], [(a + z) / 2, 0, h - 0.4]]); s.poly([[0, d - 1.4, 0], [0, d - 0.5, 0], [0, d - 0.5, Math.min(2.05, h - 0.1)], [0, d - 1.4, Math.min(2.05, h - 0.1)]], st.hue.dark); } },
  house: { size: [9, 7, 8], unit: m, says: 'A house', draw(s, st, w, d, r) { const h = r * 0.64, o = 0.45, q = st.pale, b = [0, 0, 0, w, d, h], n = Math.max(2, Math.round(w / 2.6)); s.shadow(0, 0, w, d, r * 0.8).poly([[0, d, 0], [w, d, 0], [w, d, h], [0, d, h]], q.base, { w: st.w.outline }).poly([[w, 0, 0], [w, d, 0], [w, d, h], [w, d / 2, r], [w, 0, h]], q.dark, { w: st.w.outline }); const door = Math.floor(n / 2); frac(n, 0.04, 1).forEach((u, i) => { s.onLeft(b, u, 0.58, u + 1.2 / w, 0.86, st.glass.dark); if (i === door) s.onLeft(b, u, 0, u + 1.1 / w, Math.min(0.5, 2.2 / h), st.hue.dark); else s.onLeft(b, u, 0.12, u + 1.2 / w, 0.42, st.glass.dark); }); s.onRight(b, 0.2, 0.12, 0.2 + 1.4 / d, 0.42, st.glass.deep).onRight(b, 0.6, 0.12, 0.6 + 1.4 / d, 0.42, st.glass.deep); s.poly([[-o, d + o, h - o * 0.8], [w + o, d + o, h - o * 0.8], [w + o, d / 2, r], [-o, d / 2, r]], st.hue.base, { w: st.w.outline }); for (const f of [0.25, 0.5, 0.75]) s.line([[-o, d / 2 + (d / 2 + o) * f, r - (r - h + o * 0.8) * f], [w + o, d / 2 + (d / 2 + o) * f, r - (r - h + o * 0.8) * f]], { stroke: st.hue.dark }); s.poly([[w + o, d + o, h - o * 0.8], [w + o, d / 2, r], [w + o, -o, h - o * 0.8], [w + o, -o, h - o * 0.8 - 0.25], [w + o, d / 2, r - 0.25], [w + o, d + o, h - o * 0.8 - 0.25]], st.hue.deep).box(w * 0.18, d / 2 - 0.4, r - 0.5, 0.9, 0.8, 1.4, st.body); } },
  building: { size: [16, 11, 20], unit: m, says: 'A building', draw(s, st, w, d, h) { const b = [0, 0, 0, w, d, h], f = Math.max(1, Math.round((h - 4) / 3.1)), g = 4 / h, a = Math.max(2, Math.round(w / 2.6)), c = Math.max(2, Math.round(d / 2.7)); s.shadow(0, 0, w, d, h, 0.4).box(...b, st.pale).onLeft(b, 0, 0, 1, g, st.body.base).onRight(b, 0, 0, 1, g, st.body.dark); for (const u of frac(3, 0.05, 1)) s.onLeft(b, u, 0.01, u + 0.26, g * 0.8, st.glass.dark); s.onLeft(b, 0.05, g * 0.84, 0.31, g * 0.95, st.hue.base, { stroke: 'none' }); for (const v of frac(f, g, 1)) { const v0 = v + (1 - g) / f * 0.28, v1 = v + (1 - g) / f * 0.82; for (const u of frac(a, 0.03, 1)) s.onLeft(b, u + 0.02, v0, u + 0.02 + 0.6 / a, v1, st.glass.dark); for (const u of frac(c, 0.03, 1)) s.onRight(b, u + 0.02, v0, u + 0.02 + 0.6 / c, v1, st.glass.deep); } } },
};
// a thing turned on a lathe, in true side view: parts on one axis, each a profile of [radius, height from the top], in shares of the whole
export const TURNED = {
  bottle: { size: [75, 300], says: 'A bottle', label: [0.5, 0.82, 1], parts: [['glass', 6, [[0.35, 0.043, 0], [0.587, 0.073, 0], [0.587, 0.083, 1], [0.4, 0.1, 2], [0.36, 0.107, 1], [0.387, 0.317, 10], [1, 0.5, 26], [1, 1, 5]]], ['hue', 2, [[0.413, 0], [0.413, 0.08]]]] },
  jar: { size: [70, 108], says: 'A jar', label: [0.41, 0.83, 1], fill: 0.333, parts: [['glass', 4, [[0.857, 0.13, 0], [0.886, 0.222, 3], [1, 0.315, 5], [1, 1, 7]]], ['hue', 2, [[0.929, 0], [0.929, 0.157]]]] },
  can: { size: [66, 115], says: 'A can', label: [0.26, 0.77, 1], parts: [['body', 2, [[0.788, 0, 1], [0.818, 0.026, 1], [1, 0.113, 3], [1, 0.922, 3], [0.848, 1, 2]]]] },
  dropper: { size: [33, 104], says: 'A dropper bottle', label: [0.5, 0.865, 1], parts: [['glass', 3, [[0.545, 0.327, 0], [0.545, 0.385, 2], [1, 0.442, 5], [1, 1, 3]]], ['body', 2, [[0.606, 0.212], [0.606, 0.346]]], ['hue', 4, [[0.303, 0, 4], [0.455, 0.058, 3], [0.455, 0.173, 2], [0.303, 0.212, 1]]]] },
};
function rounded(points) {   // a closed outline whose corners are rounded by the third number of each point
  const n = points.length; let d = '';
  points.forEach((p, i) => { const a = points[(i + n - 1) % n], b = points[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ra = Math.min(p[2], la / 2), rb = Math.min(p[2], lb / 2); d += i ? 'L' : 'M'; if (!(p[2] > 0) || !la || !lb) { d += `${r1(p[0])} ${r1(p[1])}`; return; } d += `${r1(p[0] + (a[0] - p[0]) * ra / la)} ${r1(p[1] + (a[1] - p[1]) * ra / la)}Q${r1(p[0])} ${r1(p[1])} ${r1(p[0] + (b[0] - p[0]) * rb / lb)} ${r1(p[1] + (b[1] - p[1]) * rb / lb)}`; });
  return d + 'Z';
}
function turned(st, spec, dia, tall, o) {
  const W = 640, H = 480, R = dia / 2, dims = !o.bare, k = Math.min((H - (dims ? 130 : 96)) / tall, (W - (dims ? 300 : 120)) / dia), cx = W / 2 + (dims ? 18 : 0), base = H - (dims ? 92 : 56), top = base - tall * k, X = (r) => cx + r * R * k, Y = (y) => top + y * tall * k, id = `t${Math.round(dia * 7 + tall)}`;
  let out = `<path d="M${r1(X(-0.9))} ${r1(base)}Q${r1(X(0.6))} ${r1(base + R * k * 0.2)} ${r1(X(2.5))} ${r1(base)}Z" fill="${st.cast}"/><path d="M${r1(X(-1.7))} ${r1(base)}H${r1(X(2.7))}" stroke="${st.line}" stroke-width="${st.w.part}"/>`;
  spec.parts.forEach(([mat, round, pr], i) => {
    const t = st[mat], c = (v) => (v === undefined ? round : v * k * tall / 300), right = pr.map(([r, y, q]) => [X(r), Y(y), c(q)]), d = rounded([...right, ...[...pr].reverse().map(([r, y, q]) => [X(-r), Y(y), c(q)])]);
    const band = (a, b) => 'M' + pr.map(([r, y]) => `${r1(X(a * r))} ${r1(Y(y))}`).join('L') + 'L' + [...pr].reverse().map(([r, y]) => `${r1(X(b * r))} ${r1(Y(y))}`).join('L') + 'Z';
    out += `<clipPath id="${id}-${i}"><path d="${d}"/></clipPath><path d="${d}" fill="${t.base}"/><g clip-path="url(#${id}-${i})"><path d="${band(-0.8, -0.52)}" fill="${t.light}"/><path d="${band(0.4, 1.05)}" fill="${t.dark}"/><path d="${band(0.8, 1.05)}" fill="${t.deep}"/>${spec.fill && mat === 'glass' ? `<path d="M${r1(X(-1))} ${r1(Y(spec.fill))}H${r1(X(1))}V${r1(base)}H${r1(X(-1))}Z" fill="${st.hue.light}" opacity=".5"/>` : ''}</g><path d="${d}" stroke="${st.line}" stroke-width="${st.w.outline}"/>`;
  });
  if (o.says) {
    const [y0, y1, r] = spec.label, sag = R * k * 0.09, x0 = X(-r), x1 = X(r), d = `M${r1(x0)} ${r1(Y(y0))}Q${r1(cx)} ${r1(Y(y0) + sag)} ${r1(x1)} ${r1(Y(y0))}V${r1(Y(y1))}Q${r1(cx)} ${r1(Y(y1) + sag)} ${r1(x0)} ${r1(Y(y1))}Z`, size = Math.max(9, Math.min(24, ((x1 - x0) * 1.5) / Math.max(5, o.says.length)));
    out += `<path d="${d}" fill="${st.paper}" stroke="${st.line}" stroke-width="${st.w.part}"/>` + words(cx, (Y(y0) + Y(y1)) / 2 + sag * 0.6 + size * 0.35, o.says, st, { size: r1(size), weight: 600, anchor: 'middle' });
  }
  if (dims) { const x = X(-1) - 34, y = base + 34, tick = `stroke="${st.quiet}" stroke-width="${st.w.thin}"`; out += `<path d="M${r1(x)} ${r1(top)}V${r1(base)}M${r1(x - 5)} ${r1(top)}h10M${r1(x - 5)} ${r1(base)}h10M${r1(X(-1))} ${r1(y)}H${r1(X(1))}M${r1(X(-1))} ${r1(y - 5)}v10M${r1(X(1))} ${r1(y - 5)}v10" ${tick}/>` + words(x - 12, (top + base) / 2 + 4, `${tall} mm`, st, { size: 15, fill: st.quiet, anchor: 'end' }) + words(cx, y + 22, `⌀ ${dia} mm`, st, { size: 15, fill: st.quiet, anchor: 'middle' }); }
  return out;
}
export function object(kind, { size, bare = false, says = '', colours }) {
  const st = hand(colours), solid = SOLIDS[kind], spec = solid || TURNED[kind]; if (!spec) throw new Error(`no object "${kind}": ${[...Object.keys(SOLIDS), ...Object.keys(TURNED)].join(', ')}`);
  const dims = size || spec.size; if (dims.length !== spec.size.length || dims.some((v) => !(v > 0))) throw new Error(`--size of a ${kind} is ${solid ? 'width x depth x height' : 'diameter x height'}, like ${spec.size.join('x')}`);
  if (Math.max(...dims) / Math.min(...dims) > 40) throw new Error('one measure is more than forty times another: are they in one unit?');
  if (!solid) return wrap(`${spec.says}, side view, ${dims[0]} mm across and ${dims[1]} mm high`, 640, 480, turned(st, spec, dims[0], dims[1], { bare, says }));
  const s = stage(st); solid.draw(s, st, ...dims); if (!bare) s.sizes(...dims, solid.unit); return wrap(`${spec.says}, ${dims.map(solid.unit).join(' by ')}, ${kind === 'room' ? 'seen from above' : 'drawn to scale'}`, 640, 480, s.render(640, 480, 28));
}

// ---- the mark: letters as shapes on a 4 by 6 grid, one weight of stroke; or the client's own path ----
const LETTERS = { A: [4, 'M0 6L2 0L4 6M.73 3.8H3.27'], B: [4, 'M0 0V6H2.4A1.6 1.6 0 0 0 2.4 2.8H0M0 0H2.2A1.4 1.4 0 0 1 2.2 2.8'], C: [4, 'M4 2A2 2 0 0 0 0 2V4A2 2 0 0 0 4 4'], D: [4, 'M0 0V6H1A3 3 0 0 0 1 0Z'], E: [3.6, 'M3.6 0H0V6H3.6M0 3H2.8'], F: [3.6, 'M3.6 0H0V6M0 3H2.8'], G: [4, 'M4 2A2 2 0 0 0 0 2V4A2 2 0 0 0 4 4V3.2H2.4'], H: [4, 'M0 0V6M4 0V6M0 3H4'], I: [0, 'M0 0V6'], J: [3, 'M3 0V4.5A1.5 1.5 0 0 1 0 4.5'], K: [4, 'M0 0V6M4 0L0 3.4M1.3 2.3L4 6'], L: [3.4, 'M0 0V6H3.4'], M: [5, 'M0 6V0L2.5 3.6L5 0V6'], N: [4, 'M0 6V0L4 6V0'], O: [4, 'M2 0A2 2 0 0 1 4 2V4A2 2 0 0 1 0 4V2A2 2 0 0 1 2 0Z'], P: [4, 'M0 6V0H2.3A1.7 1.7 0 0 1 2.3 3.4H0'], Q: [4, 'M2 0A2 2 0 0 1 4 2V4A2 2 0 0 1 0 4V2A2 2 0 0 1 2 0ZM2.6 4.4L4.2 6.2'], R: [4, 'M0 6V0H2.3A1.7 1.7 0 0 1 2.3 3.4H0M2 3.4L4 6'], S: [4, 'M3.9 1.5A1.5 1.5 0 0 0 2.4 0H1.6A1.5 1.5 0 0 0 1.6 3H2.4A1.5 1.5 0 0 1 2.4 6H1.6A1.5 1.5 0 0 1 .1 4.5'], T: [4, 'M0 0H4M2 0V6'], U: [4, 'M0 0V4A2 2 0 0 0 4 4V0'], V: [4, 'M0 0L2 6L4 0'], W: [5.4, 'M0 0L1.4 6L2.7 1.8L4 6L5.4 0'], X: [4, 'M0 0L4 6M4 0L0 6'], Y: [4, 'M0 0L2 3L4 0M2 3V6'], Z: [4, 'M0 0H4L0 6H4'] };
export function mark(how, { initials, d, box = '24 24', on = 'page', tall = false, colours }) {
  const st = hand(colours), W = tall ? 900 : 1600, H = tall ? 1500 : 900; let u;
  if (d) { if (!/^[\sMmLlHhVvCcSsQqTtAaZz\d.,+-]+$/.test(d)) throw new Error('--path is the "d" of one SVG path'); const [w, h] = box.split(/[ ,x]+/).map(Number); if (!(w > 0 && h > 0)) throw new Error('--box is the width and height of the mark\'s own view box, like "24 24"'); u = { w, h, g: (c) => `<path d="${d}" fill="${c}"/>`, name: 'the mark' }; } else {
    const L = String(initials || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3); if (!L) throw new Error('give --initials (one to three letters A to Z) or --path'); let x = 0.5, g = ''; for (const c of L) { g += `<path d="${LETTERS[c][1]}" transform="translate(${r1(x)} .5)"/>`; x += LETTERS[c][0] + 1.9; } u = { w: x - 1.4, h: 7, g: (c) => `<g stroke="${c}" stroke-linecap="butt" fill="none">${g}</g>`, name: L };
  }
  const col = on === 'colour' ? { bg: st.accent, quiet: mix(st.accent, lum(st.accent) > 0.35 ? '#000000' : '#ffffff', 0.13), strong: lum(st.accent) > 0.5 ? st.ink : st.bg } : on === 'ink' ? { bg: st.ink, quiet: mix(st.ink, st.bg, 0.14), strong: st.accent } : { bg: st.bg, quiet: mix(st.bg, st.ink, 0.11), strong: st.accent };
  const put = (c, x, y, k) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${Math.round(k * 1000) / 1000})">${u.g(c)}</g>`; let body = `<path d="M0 0h${W}v${H}H0Z" fill="${col.bg}"/>`, what;
  if (how === 'cut') { const k = (H * 1.18) / u.h; body += put(on === 'page' ? st.accent : col.quiet, W * 0.42 - u.w * k * 0.06, H * 0.12, k); what = 'once, so large that the frame cuts it'; } else {
    let tw, th, t = '';
    if (how === 'field') { const k = 44 / u.h, cw = u.w * k * 1.62, ch = u.h * k * 1.78; tw = cw * 3; th = ch * 2; for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { const x = i * cw + cw * 0.19 + (r ? cw / 2 : 0), y = r * ch + ch * 0.22, c = r && i === 1 ? col.strong : col.quiet; t += put(c, x, y, k); if (x + u.w * k > tw) t += put(c, x - tw, y, k); } what = 'repeated, every second row half a step on, one in six in colour'; } else if (how === 'mirror') { const k = 72 / u.h; tw = u.w * k * 2; th = u.h * k * 2; const one = put(col.quiet, 0, 0, k); t = put(col.strong, 0, 0, k) + `<g transform="translate(${r1(tw)} 0) scale(-1 1)">${one}</g><g transform="translate(0 ${r1(th)}) scale(1 -1)">${one}</g><g transform="translate(${r1(tw)} ${r1(th)}) scale(-1 -1)">${one}</g>`; what = 'mirrored four ways, so that the strokes meet'; } else throw new Error('a mark is drawn as field, mirror or cut');
    const id = `mk-${how}-${u.name.replace(/\W/g, '')}`; body += `<defs><pattern id="${id}" width="${r1(tw)}" height="${r1(th)}" patternUnits="userSpaceOnUse">${t}</pattern></defs><path d="M0 0h${W}v${H}H0Z" fill="url(#${id})"/>`;
  }
  return wrap(`${u.name}, ${what}`, W, H, body, ' preserveAspectRatio="xMidYMid slice"');
}

// ---- the place: what the map holds round one point, drawn as a printed plan ----
const point = (s) => { const v = String(s).split(',').map(Number); if (v.length !== 2 || !(Math.abs(v[0]) <= 85) || !(Math.abs(v[1]) <= 180)) throw new Error(`"${s}" is not a point: latitude,longitude, like 48.2082,16.3738`); return v; };
export const placeQuery = ([lat, lon], w, h) => { const dy = h / 2 / 111320, dx = w / 2 / (111320 * Math.cos((lat * Math.PI) / 180)), b = [lat - dy, lon - dx, lat + dy, lon + dx].map((v) => v.toFixed(5)).join(','); return `[out:json][timeout:25][maxsize:33554432];(way["highway"]["area"!="yes"](${b});${Math.max(w, h) <= 1700 ? `way["building"](${b});` : ''}way["natural"="water"](${b});relation["natural"="water"](${b});way["waterway"~"^(river|canal|stream)$"](${b});way["leisure"~"^(park|garden|pitch)$"](${b});way["landuse"~"^(grass|forest|meadow|cemetery|orchard|vineyard)$"](${b});way["natural"="wood"](${b});way["railway"="rail"](${b});way["natural"="coastline"](${b}););out tags geom(${b});`; };
export function place(data, { at, across, shape = [16, 10], marks = [], route = [], colours }) {
  const st = hand(colours), W = 1600, H = Math.round((W * shape[1]) / shape[0]), k = W / across, cos = Math.cos((at[0] * Math.PI) / 180), T = (lat, lon) => [(lon - at[1]) * 111320 * cos * k + W / 2, (at[0] - lat) * 111320 * k + H / 2];
  const run = (g, close) => { let d = '', open = false, last = null; for (const p of g || []) { if (!p) { open = false; continue; } const q = T(p.lat, p.lon).map(r1); if (open && last && Math.hypot(q[0] - last[0], q[1] - last[1]) < 0.8) continue; d += `${open ? 'L' : 'M'}${q.join(' ')}`; open = true; last = q; } return d && close ? d + 'Z' : d; };
  const L = { green: '', water: '', houses: '', rail: '', stream: {}, streets: {} }, WIDE = { motorway: 15, trunk: 14, primary: 13, secondary: 11, tertiary: 9, residential: 6.5, unclassified: 6.5, living_street: 6, pedestrian: 6, service: 3.4, cycleway: 2, footway: 1.6, path: 1.6, steps: 1.6, track: 2 };
  for (const e of data.elements || []) {
    const t = e.tags || {}, g = e.geometry; if (t.tunnel === 'yes' && !t.highway) continue;
    if (e.type === 'relation') { for (const w of e.members || []) if (w.role !== 'inner') L.water += run(w.geometry, true); } else if (t.building) L.houses += run(g, true); else if (t.natural === 'water') L.water += run(g, true); else if (t.waterway) { const w = t.waterway === 'stream' ? 3 : 14; L.stream[w] = (L.stream[w] || '') + run(g); } else if (t.railway) L.rail += run(g); else if (t.natural === 'coastline') L.stream[2.4] = (L.stream[2.4] || '') + run(g); else if (t.highway) { const w = WIDE[t.highway.replace('_link', '')] || 4; L.streets[w] = (L.streets[w] || '') + run(g); } else L.green += run(g, true);
  }
  if (!Object.keys(L.streets).length) return null;
  const soil = st.night ? mix(st.bg, st.ink, 0.08) : mix(st.bg, st.ink, 0.07), street = st.night ? mix(st.bg, st.ink, 0.26) : st.paper, water = mix(st.bg, st.accent, st.night ? 0.3 : 0.24), green = mix(soil, st.accent, 0.1), z = Math.max(0.55, Math.min(2.6, 900 / across)), P2 = (d, a) => (d ? `<path d="${d}" ${a}/>` : '');
  let s = `<path d="M0 0h${W}v${H}H0Z" fill="${soil}"/>` + P2(L.green, `fill="${green}"`) + P2(L.water, `fill="${water}"`) + Object.entries(L.stream).map(([w, d]) => P2(d, `stroke="${water}" stroke-width="${r1(w * z)}"`)).join('') + Object.entries(L.streets).sort((a, b) => a[0] - b[0]).map(([w, d]) => P2(d, `stroke="${street}" stroke-width="${r1(w * z)}"`)).join('') + P2(L.rail, `stroke="${st.quiet}" stroke-width="1.4" stroke-dasharray="9 5"`) + P2(L.houses, `fill="${mix(soil, st.ink, st.night ? 0.2 : 0.16)}" fill-rule="evenodd"`);
  if (route.length > 1) { const d = route.map((p, i) => (i ? 'L' : 'M') + T(...p).map(r1).join(' ')).join(''); s += P2(d, `stroke="${street}" stroke-width="13"`) + P2(d, `stroke="${st.accent}" stroke-width="6"`); }
  for (const { p, name } of marks) { const [x, y] = T(...p), w = name.length * 13.4 + 30, left = x > W * 0.62; s += `<circle cx="${r1(x)}" cy="${r1(y)}" r="13" fill="${st.accent}" stroke="${street}" stroke-width="4"/>${name ? `<path d="M${r1(left ? x - 26 - w : x + 26)} ${r1(y - 21)}h${r1(w)}v42h${r1(-w)}z" fill="${st.ink}"/>` + words(left ? x - 26 - w / 2 : x + 26 + w / 2, y + 8, name, st, { size: 24, weight: 600, fill: st.bg, anchor: 'middle' }) : ''}`; }
  const bar = [50, 100, 200, 500, 1000].find((v) => v * k > 110) || 1000; s += `<path d="M24 ${H - 66}h${r1(bar * k + 78)}v44H24z" fill="${soil}"/><path d="M36 ${H - 40}h${r1(bar * k)}M36 ${H - 47}v14M${r1(36 + bar * k)} ${H - 47}v14" stroke="${st.ink}" stroke-width="2"/>` + words(44 + bar * k, H - 33, `${bar} m`, st, { size: 20 }) + `<path d="M${W - 322} ${H - 58}h298v36h-298z" fill="${soil}"/>` + words(W - 36, H - 33, '© OpenStreetMap contributors', st, { size: 19, anchor: 'end' });
  const named = marks.filter((x) => x.name).map((x) => x.name); return wrap(`A map${named.length ? ` with ${named.join(', ')}` : ''}, ${across} metres across, north at the top`, W, H, s, ' preserveAspectRatio="xMidYMid slice"');
}

// ---- the command ----
const argv = process.argv.slice(2), opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
function colours() {
  let list = opt('colours'); if (list) list = list.split(',').map((x) => x.trim().toLowerCase()); else {
    const file = opt('tokens') || (fs.existsSync('.ff/tokens.css') ? '.ff/tokens.css' : null); if (!file) throw new Error('give the page\'s colours: --colours "#ground,#ink,#accent", or --tokens <file with --ff-ground, --ff-ink, --ff-accent>');
    const css = fs.readFileSync(file, 'utf8'); list = ['ground', 'ink', 'accent'].map((k) => (css.match(new RegExp(`--ff-${k}:\\s*(#[0-9a-f]{3}(?:[0-9a-f]{3})?)\\b`, 'i')) || [])[1]);
  }
  list = list.map((c) => (/^#[0-9a-f]{3}$/i.test(c || '') ? '#' + [...c.slice(1)].map((x) => x + x).join('') : c));
  if (list.length < 3 || list.slice(0, 3).some((c) => !/^#[0-9a-f]{6}$/i.test(c || ''))) throw new Error('three colours are needed as hex: ground, ink, accent ("#f1efe6,#1d2b26,#c2410c")'); return { ground: list[0], ink: list[1], accent: list[2] };
}
async function main() {
  const cmd = argv[0], wrong = optionError(argv, { values: ['size', 'dims', 'says', 'to', 'initials', 'path', 'box', 'on', 'at', 'across', 'marks', 'route', 'shape', 'colours', 'tokens'], flags: ['tall'] });
  if (!cmd || ['help', '--help', '-h'].includes(cmd)) { const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2); console.log(head.slice(0, head.findIndex((l) => l.startsWith('// The stage for solids') || !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); return cmd ? 0 : 2; }
  if (wrong) throw new Error(wrong);
  if (cmd === 'list') { for (const [k, v] of Object.entries(SOLIDS)) console.log(`${k.padEnd(10)} ${v.size.join(' x ')} ${v.unit('').trim()}  width x depth x height`); for (const [k, v] of Object.entries(TURNED)) console.log(`${k.padEnd(10)} ${v.size.join(' x ')} mm  diameter x height`); return 0; }
  const to = opt('to'); if (!['object', 'mark', 'place'].includes(cmd)) throw new Error('say what to draw: object, mark or place'); if (!to || !/\.svg$/i.test(to)) throw new Error('--to <file.svg>');
  const c = colours(), size = opt('size'); let svg, credit = null;
  if (cmd === 'object') svg = object(argv[1], { size: size && size.split(/[x×]/i).map(Number), bare: opt('dims') === 'off', says: opt('says') || '', colours: c });
  if (cmd === 'mark') svg = mark(argv[1], { initials: opt('initials'), d: opt('path'), box: opt('box') || undefined, on: opt('on') || 'page', tall: argv.includes('--tall'), colours: c });
  if (cmd === 'place') {
    const at = point(opt('at') || ''), across = Number(opt('across', 900)), shape = opt('shape', '16x10').split(/[x×:]/i).map(Number); if (!(across >= 150 && across <= 6000)) throw new Error('--across is 150 to 6000 metres'); if (shape.length !== 2 || !(shape[0] / shape[1] >= 0.4 && shape[0] / shape[1] <= 4)) throw new Error('--shape is a proportion, like 16x10');
    const list = (s) => (s || '').split(';').map((x) => x.trim()).filter(Boolean), marks = list(opt('marks')).map((x) => { const [p, ...n] = x.split('='); return { p: point(p), name: n.join('=').trim() }; }), route = list(opt('route')).map(point);
    let data = null, why = ''; const body = 'data=' + encodeURIComponent(placeQuery(at, across, (across * shape[1]) / shape[0]));
    for (let i = 0; i < 2 && !data; i++) { try { const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'user-agent': UA, 'content-type': 'application/x-www-form-urlencoded' }, body, signal: AbortSignal.timeout(40000) }); if (r.ok) data = await r.json(); else why = `HTTP ${r.status}`; } catch (e) { why = e.message; } if (!data && !i) await new Promise((r) => setTimeout(r, 2500)); }
    if (!data) { console.error(`draw: the map service did not answer (${why}). Try again in a minute; nothing was written.`); return 1; }
    svg = place(data, { at, across, shape, marks, route, colours: c }); if (!svg) { console.error('draw: the map has no streets there. Is it latitude first, then longitude?'); return 1; } credit = '© OpenStreetMap contributors';
  }
  fs.mkdirSync(path.dirname(path.resolve(to)), { recursive: true }); fs.writeFileSync(to, svg);
  if (credit) { const f = path.join(path.dirname(to), 'credits.json'), all = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : [], id = `draw:${path.basename(to)}`, e = { id, files: [{ file: path.basename(to), width: 1600 }], title: 'Map', creator: 'OpenStreetMap contributors', licence: 'ODbL 1.0', licenceUrl: 'https://opendatacommons.org/licenses/odbl/1-0/', source: 'https://www.openstreetmap.org/copyright', credit, generated: false }; const i = all.findIndex((x) => x.id === id); if (i >= 0) all[i] = e; else all.push(e); fs.writeFileSync(f, JSON.stringify(all, null, 2) + '\n'); }
  record('draw', { what: `${cmd}${cmd === 'place' ? '' : ` ${argv[1]}`}`, to: path.relative(process.cwd(), path.resolve(to)) });
  console.log(`${to}: ${Math.round(svg.length / 1024) || 1} KB. ${/aria-label="([^"]*)"/.exec(svg)[1]}.${svg.length > 400000 ? ' That is heavy for a page: draw fewer metres across, or save it as webp at the size it is shown.' : ''}${credit ? ' The credit stands in the drawing and has to stay readable.' : ''}`); return 0;
}
if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) process.exit(await main().catch((e) => { console.error('draw: ' + e.message); return 2; }));
