// SPDX-License-Identifier: MIT
// two-windows: a place seen through two tall windows in a wall of the page's own
// ground. The windows widen, the bar between them closes, and the reader goes
// through the opening into the place.
//   <section data-ff="two-windows">
//     <div data-ff-world><img src="…" alt="…"></div>
//     <div data-ff-before><h2>…</h2></div>                on the wall, above the windows
//     <div data-ff-after><p>…</p></div>                   on a ground of its own, once inside
//   </section>
// The wall is five flat pieces in --ff-ground moved by transform: no mask, so no hairline.
// opts: length (1.7), minWidth (800), top (where the windows begin, share of the height, 0.36), foot (0.88), bar (px, 28).
// Ported from Taste Skill 2.6 (MIT, Copyright (c) 2026 Leonxlnx), assets/scenes/shaped-window-over-fixed-world at
// bada7b70eb0c; see licenses/taste-skill.txt. Changed: our stage, markup and tokens; the windows' lines are options.
import { hold, seg, ease, lerp, show, wipe } from './stage.js';
export const meta = { gsap: ['ScrollTrigger'], minWidth: 800 };

export default function mount(el, o, lib) {
  const world = el.querySelector('[data-ff-world]'), before = el.querySelector('[data-ff-before]'), after = el.querySelector('[data-ff-after]');
  if (!world) throw new Error('needs a [data-ff-world]');
  const bar = o.bar ?? 28;
  let wall = null, part = {}, g = null;
  return hold(el, lib, {
    length: o.length ?? 1.7, minWidth: o.minWidth ?? 800,
    enter() {
      wall = document.createElement('div'); wall.className = 'ff-wall'; wall.setAttribute('aria-hidden', 'true');
      for (const k of ['top', 'foot', 'left', 'right', 'bar']) wall.append(part[k] = document.createElement('i'));
      world.after(wall);
    },
    measure({ W, H }) {
      const y1 = H * (o.top ?? 0.36), y2 = H * (o.foot ?? 0.88), a = W / 2 - bar / 2, b = W / 2 + bar / 2, h = y2 - y1;
      const set = (n, x, y, w, hh) => { n.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${hh.toFixed(1)}px`; };
      // a pixel of overlap at every joint: a scaled seam would let the picture through
      set(part.top, -1, -1, W + 2, y1 + 2); set(part.foot, -1, y2 - 1, W + 2, H - y2 + 2); set(part.left, a - W, y1 - 1, W, h + 2); set(part.right, b, y1 - 1, W, h + 2); set(part.bar, a, y1 - 1, bar, h + 2);
      g = { W, H, y1, y2, a, b, w: W * 0.2, pad: Math.max(40, W * 0.05) };
    },
    update(p) {
      if (!g) return;
      const { W, H, y1, y2, a, b, w, pad } = g, wide = seg(p, 0, 0.36, ease.inOut), shut = seg(p, 0.38, 0.54, ease.inOut), into = seg(p, 0.56, 0.88, ease.in2);
      const x1 = lerp(a - w, pad, wide), x2 = lerp(b + w, W - pad, wide), cy = (y1 + y2) / 2;
      part.left.style.transform = `translate3d(${(x1 - a).toFixed(1)}px, 0, 0)`; part.right.style.transform = `translate3d(${(x2 - b).toFixed(1)}px, 0, 0)`;
      part.bar.style.transform = `scaleX(${(1 - shut).toFixed(4)})`;
      const need = Math.max(W / 2 / Math.max(1, W / 2 - pad), cy / (cy - y1), (H - cy) / (y2 - cy)) * 1.08;
      wall.style.transformOrigin = `50% ${cy.toFixed(1)}px`;
      wall.style.transform = `scale(${Math.exp(lerp(0, Math.log(need), into)).toFixed(4)})`;
      wall.style.visibility = into >= 1 ? 'hidden' : 'visible';
      world.style.transform = `scale(${(1.06 - 0.06 * seg(p, 0.5, 1, ease.out)).toFixed(4)})`;
      const t = 1 - seg(p, 0.42, 0.55, ease.inOut), k = seg(p, 0.8, 0.94, ease.out);
      show(before, t); show(after, k);
      if (after) after.style.transform = `translate3d(0, ${((1 - k) * lib.tokens.distance).toFixed(1)}px, 0)`;
    },
    leave() { wall && wall.remove(); wall = null; part = {}; wipe(world, before, after); },
  });
}
