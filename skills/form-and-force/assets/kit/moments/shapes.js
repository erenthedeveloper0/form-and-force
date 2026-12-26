// SPDX-License-Identifier: MIT
// shapes.js: the shapes a cover leaves in. Not a part: opening and
// page-transition import it, kit.mjs copies and bundles it with them, and a
// scene of the page's own may use it too.
//
// cover(way, t, { from, x, y, count, w, h }) is the clip-path of what is left
// of a full cover: whole at t = 0, gone at t = 1. A cover that arrives is the
// same call with 1 - t. Every step is one polygon, so any browser can draw it.
//   lift    a straight edge
//   bow     the edge hangs in the middle, like cloth let go at its sides
//   tide    the edge is a wave that runs along itself while it goes
//   blades  upright strips, each a little after the one before (count)
//   iris    a round hole grows from a point (x, y, as fractions)
//   slit    it opens along a line through the point and both halves go
// from: the side the free edge starts at (bottom | top | left | right).
// Easing belongs to the caller; the waves need none of their own.
const pct = (v) => `${(v * 100).toFixed(2)}%`;
const clamp = (v) => Math.min(1, Math.max(0, v));
export const WAYS = ['lift', 'bow', 'tide', 'blades', 'iris', 'slit'];

export function cover(way, t, { from = 'bottom', x = 0.5, y = 0.5, count = 7, w = innerWidth, h = innerHeight } = {}) {
  t = clamp(t);
  if (t >= 1) return 'polygon(0 0, 0 0, 0 0)';
  if (t <= 0) return 'none';
  const across = from === 'left' || from === 'right';
  // (u along the edge, v from the side that is left last) to the box's own x, y
  const at = (u, v) => { const [a, b] = from === 'top' ? [u, 1 - v] : from === 'left' ? [1 - v, u] : from === 'right' ? [v, u] : [u, v]; return `${pct(a)} ${pct(b)}`; };
  const RECT = '0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%';
  if (way === 'iris') {
    const far = Math.hypot(Math.max(x, 1 - x) * w, Math.max(y, 1 - y) * h) * 1.02 * t, ring = [];
    for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2; ring.push(`${pct(x + (Math.cos(a) * far) / w)} ${pct(y + (Math.sin(a) * far) / h)}`); }
    return `polygon(evenodd, ${RECT}, ${ring.join(', ')}, 0% 0%)`;
  }
  if (way === 'slit') {
    const c = across ? x : y, a = c * (1 - t), b = c + (1 - c) * t;
    const hole = across ? [[a, 0], [b, 0], [b, 1], [a, 1], [a, 0]] : [[0, a], [1, a], [1, b], [0, b], [0, a]];
    return `polygon(evenodd, ${RECT}, ${hole.map(([p, q]) => `${pct(p)} ${pct(q)}`).join(', ')}, 0% 0%)`;
  }
  const edge = [];
  if (way === 'blades') {
    for (let i = 0; i < count; i++) { const v = 1 - clamp(t * 1.55 - (i / Math.max(1, count - 1)) * 0.55), e = v * v * (3 - 2 * v); edge.push([i / count, e], [(i + 1) / count, e]); }
  } else if (way === 'bow') {
    const hang = 0.2 * Math.sin(Math.PI * Math.pow(t, 0.8)); for (let i = 0; i <= 32; i++) { const u = i / 32; edge.push([u, 1 - t + hang * (1 - (2 * u - 1) ** 2) * (1 - t * 0.2) - hang * 0.12]); }
  } else if (way === 'tide') {
    const swell = Math.sin(Math.PI * t), base = 1 - t; for (let i = 0; i <= 48; i++) { const u = i / 48; edge.push([u, base + swell * (0.055 * Math.sin(u * 7.2 + t * 6) + 0.03 * Math.sin(u * 15.4 - t * 9.5))]); }
  } else edge.push([0, 1 - t], [1, 1 - t]);
  return `polygon(${at(0, 0)}, ${at(1, 0)}, ${edge.reverse().map(([u, v]) => at(u, v)).join(', ')})`;
}
