// SPDX-License-Identifier: MIT
// pull-back: the section opens inside the thing, so close that its screen or its
// surface is all there is; scrolling steps back at an even rate until the thing
// stands whole in its place on the page, and the words that belong to it arrive.
//   <section data-ff="pull-back">
//     <div data-ff-thing><div data-ff-face>…the interface, or one large picture…</div></div>
//     <div data-ff-after><h2>…</h2><p>…</p></div>
//     <div data-ff-room aria-hidden="true"></div>        optional: the ground it turns out to stand on
//   </section>
// data-ff-face is what fills the screen at the start; data-ff-thing may add a frame round it.
// Lay the section out as it should end: that is what a phone and reduced motion show.
// opts: length (screens of scroll, 1.6), minWidth (900).
// Ported from Taste Skill 2.6 (MIT, Copyright (c) 2026 Leonxlnx), assets/scenes/powers-of-ten-pullback at
// bada7b70eb0c; see licenses/taste-skill.txt. Changed: our stage and markup, no product window assumed.
import { hold, seg, ease, lerp, box, show, wipe } from './stage.js';
export const meta = { gsap: ['ScrollTrigger'], minWidth: 900 };

export default function mount(el, o, lib) {
  const thing = el.querySelector('[data-ff-thing]'), face = el.querySelector('[data-ff-face]'), after = el.querySelector('[data-ff-after]'), room = el.querySelector('[data-ff-room]');
  if (!thing || !face) throw new Error('needs a [data-ff-thing] holding a [data-ff-face]');
  let g = null;
  return hold(el, lib, {
    length: o.length ?? 1.6, minWidth: o.minWidth ?? 900,
    measure(ctx) {
      thing.style.transform = '';
      const t = box(ctx, thing), f = box(ctx, face), S = Math.max(ctx.W / f.w, ctx.H / f.h) * 1.03, cx = ctx.W / 2, cy = ctx.H / 2;
      g = { L: Math.log(S), x0: cx - t.cx - (f.cx - t.cx) * S, y0: cy - t.cy - (f.cy - t.cy) * S, xm: cx - t.cx, ym: cy - t.cy };
    },
    update(p) {
      if (!g) return;
      // The scale moves in its logarithm, so the step back never seems to slow down or to rush.
      const s = Math.exp(lerp(g.L, 0, seg(p, 0, 0.9, ease.inOut))), k = g.L ? Math.log(s) / g.L : 0, m = 1 - seg(p, 0.5, 0.92, ease.inOut);
      const x = ((g.x0 - g.xm) * k + g.xm) * m, y = ((g.y0 - g.ym) * k + g.ym) * m;
      thing.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${s.toFixed(4)})`;
      const a = seg(p, 0.66, 0.94, ease.out);
      show(after, a);
      if (after) after.style.transform = `translate3d(0, ${((1 - a) * lib.tokens.distance * 0.5).toFixed(1)}px, 0)`;
      if (room) room.style.opacity = seg(p, 0.2, 0.6, ease.inOut).toFixed(3);
    },
    leave() { wipe(thing, after, room); },
  });
}
