// SPDX-License-Identifier: MIT
// pass-through: a wall in the page's own ground with an opening cut in it, and a
// place behind. The opening is a word, the brand's mark, a row of windows or any
// drawn shape. The wall is thick: one sees the inside of the cut, and it slides
// against the front as one walks up to it. Scrolling walks the reader through it
// into the place. The other way round it begins in the place and steps back until
// the opening stands in its wall with the words beside it.
//   <section data-ff="pass-through">
//     <h2 data-ff-word>Harbour</h2>                          the word is the opening; or leave it out and give a path
//     <figure data-ff-world><img src="…" alt="…"></figure>
//     <div data-ff-on-wall>…</div>  <div data-ff-after>…</div>       optional: words on the wall, words on arrival
//   </section>
// opts: path (an SVG path in a box of 100 by 100, for a mark or windows), back (true: from inside to outside),
//       fill (share of the width, 0.86 for a word, 0.4 for a path), at ([x, y] of its middle, [0.5, 0.5]),
//       wall (how thick, 0.09; 0 is paper), letter (which letter to go through), length (screens, 1.8), minWidth (0).
// Speed is that of somebody walking evenly: what is far hardly grows, what is near rushes past.
import { hold, seg, show, ease } from './stage.js';
export const meta = { gsap: ['ScrollTrigger'] };

// Where the opening is widest: the point furthest from any edge, from a small drawing of it. To walk through anywhere
// else ends half in the wall. Of two that are nearly as wide the one nearer the middle is taken.
function widest(mask, w, h, [mx, my], from = 0, to = w) {
  const far = new Float32Array(w * h), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : far[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) far[y * w + x] = mask[(y * w + x) * 4 + 3] < 200 ? 0 : 1 + Math.min(at(x - 1, y), at(x, y - 1), at(x - 1, y - 1) + 0.41, at(x + 1, y - 1) + 0.41);
  let best = -1, hit = [mx, my], room = 1;
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const n = y * w + x; if (!far[n]) continue;
    far[n] = Math.min(far[n], 1 + Math.min(at(x + 1, y), at(x, y + 1), at(x + 1, y + 1) + 0.41, at(x - 1, y + 1) + 0.41));
    const worth = far[n] * (1 - 0.35 * Math.hypot((x - mx) / w, (y - my) / h));
    if (x >= from && x <= to && worth > best) { best = worth; hit = [x, y]; room = far[n]; }
  }
  return { hit, room };
}
const blend = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const seen = (css) => { const c = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d'); c.fillStyle = css; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); };

export default async function mount(el, o, lib) {
  const word = el.querySelector('[data-ff-word]'), world = el.querySelector('[data-ff-world]');
  const onWall = [...el.querySelectorAll('[data-ff-on-wall]')], after = el.querySelector('[data-ff-after]');
  if (!world || (!word && !o.path)) throw new Error('needs a [data-ff-world] picture, and a [data-ff-word] or opts.path to see it through');
  const text = word ? word.textContent.trim() : '';
  if (word && (!text || text.length > 14)) throw new Error('the opening is one short word (1 to 14 characters)');
  if (document.fonts) await document.fonts.ready;
  const path = word ? null : new Path2D(o.path), k = Math.min(devicePixelRatio || 1, 1.5), thick = Math.max(0, o.wall ?? 0.09);
  let plates = [], font = '', spacing = '0px', put = { x: 0, y: 0, u: 1 }, O = [0, 0], full = 40, fills = [];

  // The opening, at s times its size round the point one walks towards.
  const cut = (c, s, q = k) => {
    c.setTransform(q * s, 0, 0, q * s, q * O[0] * (1 - s), q * O[1] * (1 - s));
    c.translate(put.x, put.y);
    if (path) { c.scale(put.u, put.u); c.fill(path); return; }
    c.font = font; if ('letterSpacing' in c) c.letterSpacing = spacing;
    c.fillText(text, 0, 0);
  };
  const plate = (cv, colour, s) => {
    const c = cv.getContext('2d');
    c.globalCompositeOperation = 'source-over'; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    c.fillStyle = colour; c.fillRect(0, 0, cv.width, cv.height);
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; cut(c, s);
  };
  const measure = ({ W, H }) => {
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), [ax, ay] = o.at || [0.5, 0.5];
    let from = 0, to = Infinity;
    if (word) {
      const cs = getComputedStyle(word), face = (px) => `${cs.fontStyle} ${cs.fontWeight} ${px}px ${cs.fontFamily}`, tight = (parseFloat(cs.letterSpacing) || 0) / parseFloat(cs.fontSize);
      const set = (px) => { c.font = face(px); if ('letterSpacing' in c) c.letterSpacing = `${tight * px}px`; return c.measureText(text); };
      const m = set(100), size = Math.min((W * (o.fill ?? 0.86) * 100) / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight), (H * 0.74 * 100) / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)), b = set(size);
      font = face(size); spacing = `${tight * size}px`;
      put = { x: W * ax - (b.actualBoundingBoxRight - b.actualBoundingBoxLeft) / 2, y: H * ay + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2, u: 1 };
      if (Number.isInteger(o.letter)) { from = put.x + c.measureText(text.slice(0, o.letter)).width; to = put.x + c.measureText(text.slice(0, o.letter + 1)).width; }
    } else {
      const u = Math.min(W * (o.fill ?? 0.4), H * 0.74) / 100;
      put = { x: W * ax - 50 * u, y: H * ay - 50 * u, u };
    }
    const q = Math.min(1, 520 / W), w = Math.ceil(W * q), h = Math.ceil(H * q);
    c.canvas.width = w; c.canvas.height = h; O = [0, 0]; cut(c, 1, q);
    const { hit, room } = widest(c.getImageData(0, 0, w, h).data, w, h, [w * ax, h * ay], from * q, to * q);
    O = [hit[0] / q, hit[1] / q];
    full = Math.min(160, (Math.hypot(Math.max(O[0], W - O[0]), Math.max(O[1], H - O[1])) / Math.max(1, (room - 1) / q)) * 1.2);   // until the furthest corner is inside it, and no further
    plates.forEach((p) => { p.width = Math.round(W * k); p.height = Math.round(H * k); });
    const cs = getComputedStyle(el), g = seen(cs.getPropertyValue('--ff-ground').trim() || cs.backgroundColor), ink = [12, 14, 20], css = (v) => `rgb(${v.join(' ')})`;
    const deep = plates[1].getContext('2d').createLinearGradient(0, 0, W * k * 0.35, H * k);      // light from above: the lintel's underside is dark, the sill is lit
    deep.addColorStop(0, css(blend(g, ink, 0.62))); deep.addColorStop(1, css(blend(g, ink, 0.16)));
    fills = [css(g), deep];
  };
  return hold(el, lib, {
    length: o.length ?? 1.8, minWidth: o.minWidth || 0, minHeight: 0,
    enter() {
      plates = ['ff-wall', 'ff-wall ff-wall-inside'].map((n) => { const p = document.createElement('canvas'); p.className = n; p.setAttribute('aria-hidden', 'true'); return p; });
      world.after(plates[1], plates[0]);
    },
    measure,
    update(p) {
      const t = o.back ? 1 - p : p, end = 1 / full - thick, z = 1 - (1 - end) * (t + (ease.inOut(t) - t) * 0.3), front = z > 0.006;   // z: how far the wall still is
      plates[0].style.visibility = front ? 'visible' : 'hidden';
      if (front) plate(plates[0], fills[0], 1 / z);
      const past = z + thick <= 1 / full + 1e-4;
      plates[1].style.visibility = past || !thick ? 'hidden' : 'visible';
      if (!past && thick) plate(plates[1], fills[1], 1 / (z + thick));
      world.style.transform = `scale(${(1.14 * 7) / (z + 6) / 1.14 * 1.02})`;
      for (const n of onWall) { n.style.transformOrigin = `${O[0] - n.offsetLeft}px ${O[1] - n.offsetTop}px`; n.style.transform = `scale(${front ? 1 / z : 1})`; show(n, front ? 1 - seg(1 / z, 2.2, 5) : 0); }
      if (after) { const a = seg(p, 0.86, 0.98, ease.out); show(after, a); after.style.transform = `translateY(${((1 - a) * lib.tokens.distance).toFixed(1)}px)`; }
    },
    leave() { plates.forEach((p) => p.remove()); plates = []; world.style.transform = ''; for (const n of [...onWall, after]) if (n) for (const s of ['transform', 'transformOrigin', 'opacity', 'visibility']) n.style[s] = ''; },
  });
}
