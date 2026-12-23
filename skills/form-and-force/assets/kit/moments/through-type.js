// SPDX-License-Identifier: MIT
// through-type: one object falls through a wall of large words. Each line parts at
// its gap just as wide as the object is there, closes behind it, and takes its full
// colour as the object passes, so the sentence is read by what goes through it.
//   <section data-ff="through-type">
//     <blockquote data-ff-wall>
//       <p data-ff-row><span>Eighty</span> <span>cities</span></p> …         three to five rows of two halves
//     </blockquote>
//     <div data-ff-object><img src="…" alt="…"></div>                       a cut-out, or a drawing with a clear ground
//     <p data-ff-after>…who said it…</p>                                   optional
//   </section>
// Without motion the object stands beside the whole sentence.
// opts: length (1.8), minWidth (800), turn (degrees the object turns on its way, 24).
// Ported from Taste Skill 2.6 (MIT, Copyright (c) 2026 Leonxlnx), assets/scenes/object-through-giant-type at
// bada7b70eb0c; see licenses/taste-skill.txt. Changed: any cut-out instead of the upstream 3D renders, our stage and tokens.
import { hold, seg, ease, lerp, box, show, wipe } from './stage.js';
export const meta = { gsap: ['ScrollTrigger'], minWidth: 800 };

export default function mount(el, o, lib) {
  const wall = el.querySelector('[data-ff-wall]'), rows = [...el.querySelectorAll('[data-ff-row]')], object = el.querySelector('[data-ff-object]'), after = el.querySelector('[data-ff-after]');
  if (!wall || !rows.length || !object) throw new Error('needs a [data-ff-wall] of [data-ff-row]s and a [data-ff-object]');
  const halves = rows.map((r) => [...r.children]);
  if (halves.some((h) => h.length !== 2)) throw new Error('every [data-ff-row] is two spans: the object goes between them');
  const turn = o.turn ?? 24;
  let g = null;
  return hold(el, lib, {
    length: o.length ?? 1.8, minWidth: o.minWidth ?? 800,
    measure(ctx) {
      wipe(wall, object, halves.flat());
      const b = box(ctx, object);
      g = { O: Math.min(b.w, b.h), H: ctx.H, y0: b.cy, rows: rows.map((r, i) => { const l = box(ctx, r), a = box(ctx, halves[i][0]), c = box(ctx, halves[i][1]); return { cy: l.cy, h: l.h * 0.72, off: (a.x + a.w + c.x) / 2 - b.cx }; }) };
    },
    update(p) {
      if (!g) return;
      const { O, H } = g, y = lerp(-O * 0.8, H + O * 0.3, seg(p, 0, 0.86));
      const near = seg(p, 0.6, 0.72, ease.inOut) * (1 - seg(p, 0.76, 0.9, ease.in2)), away = seg(p, 0.76, 0.92, ease.in2), sc = 1 + 0.4 * near - 0.3 * away;
      object.style.transform = `translate3d(0, ${(y - g.y0).toFixed(1)}px, 0) rotate(${((p - 0.5) * turn).toFixed(2)}deg) scale(${sc.toFixed(4)})`;
      show(object, 1 - seg(p, 0.86, 0.94));
      const R = O * sc * 0.55, open = 1 - seg(p, 0.84, 0.94, ease.inOut);
      g.rows.forEach((L, i) => {
        const dy = y - L.cy, d = Math.max(0, Math.abs(dy) - L.h / 2);
        const round = d < R ? O * sc * 0.56 * Math.sqrt(1 - (d / R) ** 2) + O * 0.05 : 0, wake = O * 0.3 * Math.exp(-((dy / (O * 0.8)) ** 2) * 2.2);
        const gap = Math.max(round, wake) * open;
        rows[i].style.setProperty('--ff-k', seg(dy / (O * 0.75), -0.5, 0.4, ease.inOut).toFixed(3));
        halves[i][0].style.transform = `translate3d(${(-Math.max(0, gap + L.off)).toFixed(1)}px, 0, 0)`;
        halves[i][1].style.transform = `translate3d(${Math.max(0, gap - L.off).toFixed(1)}px, 0, 0)`;
      });
      show(after, seg(p, 0.9, 1, ease.out));
    },
    leave() { wipe(wall, object, after, rows, halves.flat()); },
  });
}
