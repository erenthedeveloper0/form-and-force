// SPDX-License-Identifier: MIT
// into-the-mark: the brand's own mark is a window on the next chapter's picture.
// It turns to face the reader, then the reader goes into it: the shape grows until
// its edges have passed every side of the screen and the picture is the page.
//   <section data-ff="into-the-mark" data-ff-opts='{"path":"M50 3 L91 27 …Z"}'>
//     <div data-ff-world><img src="…" alt="…"></div>
//     <div data-ff-after><h2>…</h2><p>…</p></div>         on a ground of its own, at the foot
//   </section>
// opts: path (one closed SVG path in a 100 by 100 box; absolute or relative commands), centre ([50, 50]: a
//       point well inside the shape) and room (40: the radius of the circle that fits round it),
//       turn (degrees it turns from, 34), length (1.6), minWidth (700).
// The clip is a CSS path() worked out in the page's pixels, so the edge is sharp at every size.
// Ported from Taste Skill 2.6 (MIT, Copyright (c) 2026 Leonxlnx), assets/scenes/fly-into-the-shape at
// bada7b70eb0c; see licenses/taste-skill.txt. Changed: our stage and tokens, no title printed on the mark's face.
import { hold, seg, ease, lerp, show, wipe } from './stage.js';
export const meta = { gsap: ['ScrollTrigger'], minWidth: 700 };

// The path scaled by k and moved by (x, y): absolute points move and scale, relative ones scale, an arc keeps its flags.
export function place(d, k, x, y) {
  let out = '', cmd = '', i = 0;
  for (const m of d.matchAll(/([a-z])|(-?\d*\.?\d+(?:e-?\d+)?)/gi)) {
    if (m[1]) { cmd = m[1]; i = 0; out += ` ${cmd}`; continue; }
    const v = +m[2], abs = cmd === cmd.toUpperCase(), c = cmd.toUpperCase(), j = c === 'A' ? i % 7 : i % 2;
    let across = c === 'H' || (c === 'A' ? j === 5 : c !== 'V' && j === 0), down = c === 'V' || (c === 'A' ? j === 6 : c !== 'H' && j === 1);
    const r = c === 'A' && j > 1 && j < 5 ? v : v * k + (abs ? (across ? x : down ? y : 0) : 0);
    out += ` ${+r.toFixed(2)}`; i++;
  }
  return out.trim();
}

export default function mount(el, o, lib) {
  const world = el.querySelector('[data-ff-world]'), after = el.querySelector('[data-ff-after]');
  const drawn = el.querySelector('[data-ff-mark] path'), d = o.path || (drawn && drawn.getAttribute('d'));
  if (!world || !d) throw new Error('needs a [data-ff-world] and the mark as opts.path');
  const [ax, ay] = o.centre || [50, 50], room = o.room ?? 40, turn = o.turn ?? 34;
  let g = null;
  return hold(el, lib, {
    length: o.length ?? 1.6, minWidth: o.minWidth ?? 700,
    measure({ W, H }) { g = { W, H, a: Math.min(W, H) * 0.62, b: (Math.hypot(W, H) / 2 / (room / 100)) * 1.04 }; },
    update(p) {
      if (!g) return;
      const S = Math.exp(lerp(Math.log(g.a), Math.log(g.b), seg(p, 0.16, 0.84, ease.in2))), k = S / 100, inside = S >= g.b * 0.995;
      const rise = (1 - seg(p, 0, 0.18, ease.out)) * g.H * 0.05, ry = turn * (1 - seg(p, 0, 0.32, ease.inOut));
      world.style.clipPath = inside ? 'none' : `path("${place(d, k, g.W / 2 - ax * k, g.H / 2 + rise - ay * k)}")`;
      world.style.transform = `perspective(1400px) rotateY(${ry.toFixed(2)}deg)`;
      const a = seg(p, 0.84, 0.98, ease.out);
      show(after, a); if (after) after.style.transform = `translate3d(0, ${((1 - a) * lib.tokens.distance).toFixed(1)}px, 0)`;
    },
    leave() { wipe(world, after); },
  });
}
