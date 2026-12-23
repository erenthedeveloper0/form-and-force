// SPDX-License-Identifier: MIT
// letter-flood: a short line stands on one row; the camera goes at one straight
// letter in it until the letter's stem is a column of ink, and the column opens
// into the next section's ground with the next line already standing on it.
//   <section data-ff="letter-flood">
//     <h2 data-ff-line>Built to <span data-ff-letter>l</span>ast</h2>   two to four words; the letter is l, I or 1
//     <div data-ff-flood><p>The next line, four to eight words</p></div>
//   </section>
// Without the span the straight letter nearest the middle is taken. The column is a
// flat layer laid exactly on the glyph's stem, never the glyph scaled up, so its edge
// is sharp at every size. data-ff-flood is painted in the page's own ink (--ff-ink)
// with --ff-ground words, unless the page says otherwise.
// opts: length (1.5), width (share of the screen the line spans at the start, 0.68), minWidth (700).
// Ported from Taste Skill 2.6 (MIT, Copyright (c) 2026 Leonxlnx), assets/scenes/letter-bar-floods-the-ground at
// bada7b70eb0c; see licenses/taste-skill.txt. Changed: our stage, markup and tokens; the stem is found in the drawn glyph.
import { hold, seg, ease, lerp, box, show, wipe, fit } from './stage.js';
export const meta = { gsap: ['ScrollTrigger'], minWidth: 700 };

// Where the ink of a letter lies in its own advance and line box: a row through its middle gives the stem without its serifs.
function stemOf(node) {
  const cs = getComputedStyle(node), F = 200, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  const font = `${cs.fontStyle} ${cs.fontWeight} ${F}px ${cs.fontFamily}`;
  x.font = font;
  const ch = node.textContent, m = x.measureText(ch), adv = Math.max(1, m.width), asc = m.actualBoundingBoxAscent, pad = 40;
  c.width = Math.ceil(adv + pad * 2); c.height = F * 2;
  x.font = font; x.fillText(ch, pad, F * 1.3);
  const row = x.getImageData(0, Math.round(F * 1.3 - asc / 2), c.width, 1).data;
  let a = -1, b = -1;
  for (let i = 0; i < c.width; i++) if (row[i * 4 + 3] > 127) { if (a < 0) a = i; b = i; }
  if (a < 0) { a = pad + adv * 0.4; b = pad + adv * 0.6; }
  return { x0: (a - pad) / adv, x1: (b + 1 - pad) / adv, up: asc / F, down: m.actualBoundingBoxDescent / F, box: [m.fontBoundingBoxAscent / F, m.fontBoundingBoxDescent / F] };
}

export default function mount(el, o, lib) {
  const line = el.querySelector('[data-ff-line]'), flood = el.querySelector('[data-ff-flood]');
  if (!line || !flood) throw new Error('needs a [data-ff-line] and a [data-ff-flood]');
  const html = line.innerHTML;
  let letter = line.querySelector('[data-ff-letter]'), g = null, stem = null;
  if (!letter) {
    const t = line.textContent.replace(/\s+/g, ' ').trim(), mid = t.length / 2;
    const at = [...t].map((ch, i) => ('lI1|'.includes(ch) ? i : -1)).filter((i) => i >= 0).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0];
    if (at === undefined) throw new Error('the line has no straight letter (l, I or 1) to go through');
    letter = Object.assign(document.createElement('span'), { textContent: t[at] });
    line.replaceChildren(t.slice(0, at), letter, t.slice(at + 1));
  }
  const inner = [...flood.children];
  const held = hold(el, lib, {
    length: o.length ?? 1.5, minWidth: o.minWidth ?? 700,
    enter() { stem = document.createElement('div'); stem.className = 'ff-stem'; stem.setAttribute('aria-hidden', 'true'); el.insertBefore(stem, flood); },
    measure(ctx) {
      wipe(line, stem);
      const size = fit(line, ctx.W * (o.width ?? 0.68), 28, ctx.H * 0.42);
      const l = box(ctx, letter), L = box(ctx, line), k = stemOf(letter), [asc, desc] = k.box;
      const base = l.y + l.h / 2 + ((asc - desc) / 2) * size;             // the baseline inside the letter's inline box
      const x0 = l.x + k.x0 * l.w, x1 = l.x + k.x1 * l.w, y0 = base - k.up * size, y1 = base + k.down * size;
      const w = Math.max(2, x1 - x0), h = Math.max(2, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      const need = Math.min(ctx.W * 0.92, Math.max(0, ...inner.map((c) => { const r = document.createRange(); r.selectNodeContents(c); return r.getBoundingClientRect().width; })) + 64);
      g = { W: ctx.W, H: ctx.H, w, h, cx, cy, need, S: (ctx.W / w) * 1.06, shift: ctx.W / 2 - cx };
      line.style.transformOrigin = `${(cx - L.x).toFixed(1)}px ${(cy - L.y).toFixed(1)}px`;
    },
    update(p) {
      if (!g) return;
      const s = Math.exp(lerp(0, Math.log(g.S), seg(p, 0.08, 0.8, ease.inOut))), x = g.shift * seg(p, 0, 0.3, ease.inOut);
      const w = Math.min(g.w * s, g.W), h = g.h * s, full = h >= g.H * 1.05;       // past the screen's top and foot: the ground takes over
      line.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) scale(${s.toFixed(4)})`;
      line.style.visibility = full ? 'hidden' : 'visible';
      stem.style.transform = `translate3d(${(g.cx + x - w / 2).toFixed(1)}px, ${(g.cy - h / 2).toFixed(1)}px, 0) scale(${(w / g.W).toFixed(5)}, ${(h / g.H).toFixed(5)})`;
      stem.style.visibility = full ? 'hidden' : 'visible';
      flood.style.visibility = full ? 'visible' : 'hidden';
      flood.style.clipPath = `inset(0 ${Math.max(0, (g.W - w) / 2).toFixed(1)}px)`;
      const k = full ? Math.min(seg(w, g.need, Math.max(g.need * 1.25, g.need + 1), ease.out), seg(p, 0.4, 0.92, ease.out)) : 0;   // never a word cut by the column's edge
      for (const c of inner) { show(c, k); c.style.transform = `translate3d(0, ${((1 - k) * 18).toFixed(1)}px, 0)`; }
    },
    leave() { wipe(line, flood, inner); stem && stem.remove(); stem = null; },
  });
  return { destroy() { held.destroy(); line.innerHTML = html; } };
}
