// SPDX-License-Identifier: MIT
// panels-lock: one word fills the stage, then steps back into its own place inside
// the product's screen while the screen's panels come in from the sides they sit
// on and close round it; then the detail is drawn in, layer by layer.
//   <section data-ff="panels-lock">
//     <p data-ff-word aria-hidden="true">2027</p>                      a word the screen shows
//     <div data-ff-screen>
//       <div data-ff-panel="top">…</div> <div data-ff-panel="left">…</div>
//       <div data-ff-panel="bottom">… <b data-ff-land>2027</b> … <i data-ff-layer="1">…</i></div>
//     </div>
//     <div data-ff-after>…</div>                                       optional
//   </section>
// data-ff-panel says the side it comes from. data-ff-layer="1"… is the order the detail
// arrives in; data-ff-layer-from="left" grows a bar from its left edge.
// opts: length (1.8), minWidth (1000).
// Ported from Taste Skill 2.6 (MIT, Copyright (c) 2026 Leonxlnx), assets/scenes/parts-lock-into-the-whole at
// bada7b70eb0c; see licenses/taste-skill.txt. Changed: any grid of panels, our stage and tokens; the closing step aside is the page's own layout.
import { hold, seg, ease, box, show, wipe } from './stage.js';
export const meta = { gsap: ['ScrollTrigger'], minWidth: 1000 };

export default function mount(el, o, lib) {
  const word = el.querySelector('[data-ff-word]'), screen = el.querySelector('[data-ff-screen]'), after = el.querySelector('[data-ff-after]');
  const panels = [...el.querySelectorAll('[data-ff-panel]')], layers = [...el.querySelectorAll('[data-ff-layer]')], land = el.querySelector('[data-ff-land]');
  if (!screen || panels.length < 2) throw new Error('needs a [data-ff-screen] of two or more [data-ff-panel]s');
  if (word && !land) throw new Error('the [data-ff-word] needs a [data-ff-land] in the screen to step back into');
  const N = Math.max(1, ...layers.map((n) => +n.dataset.ffLayer || 1));
  let g = null;
  return hold(el, lib, {
    length: o.length ?? 1.8, minWidth: o.minWidth ?? 1000,
    measure(ctx) {
      wipe(screen, panels, word);
      const from = panels.map((n) => { const b = box(ctx, n), side = n.dataset.ffPanel; return side === 'top' ? [0, -(b.y + b.h + 20)] : side === 'left' ? [-(b.x + b.w + 20), 0] : side === 'right' ? [ctx.W - b.x + 20, 0] : [0, ctx.H - b.y + 20]; });
      let step = null;
      if (word) { const a = box(ctx, word), b = box(ctx, land); step = { s: b.h / a.h, x: b.x - a.x, y: b.y - a.y }; }
      g = { from, step };
    },
    update(p) {
      if (!g) return;
      panels.forEach((n, i) => { const k = seg(p, 0.04 + Math.min(0.08, i * 0.02), 0.36, ease.out); n.style.transform = k < 1 ? `translate3d(${(g.from[i][0] * (1 - k)).toFixed(1)}px, ${(g.from[i][1] * (1 - k)).toFixed(1)}px, 0)` : 'none'; });
      if (word) {
        const k = seg(p, 0.02, 0.34, ease.inOut), there = p >= 0.34;
        word.style.transform = `translate3d(${(g.step.x * k).toFixed(1)}px, ${(g.step.y * k).toFixed(1)}px, 0) scale(${(1 + (g.step.s - 1) * k).toFixed(4)})`;
        word.style.visibility = there ? 'hidden' : 'visible'; land.style.visibility = there ? 'visible' : 'hidden';
      }
      screen.style.transform = `scale(${(1 + 0.012 * Math.sin(seg(p, 0.34, 0.42) * Math.PI)).toFixed(4)})`;    // the parts meet
      const a = 0.42, span = 0.42 / N;
      for (const n of layers) {
        const i = (+n.dataset.ffLayer || 1) - 1, k = seg(p, a + i * span, a + (i + 0.6) * span, ease.out);
        show(n, k);
        n.style.transform = n.dataset.ffLayerFrom === 'left' ? `scaleX(${k.toFixed(3)})` : `translate3d(0, ${((1 - k) * 6).toFixed(1)}px, 0)`;
      }
      show(after, seg(p, 0.84, 0.96, ease.out));
    },
    leave() { wipe(screen, panels, word, land, layers, after); },
  });
}
