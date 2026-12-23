// SPDX-License-Identifier: MIT
// rising-columns: a row of short texts on the page's ground fills with solid colour
// from the foot, each column at its own pace. For a moment it reads as a chart of
// how far each has come; then they stand level and are one block, and the next
// section begins on it.
//   <section data-ff="rising-columns" data-ff-opts='{"levels":[1,0.7,0.5,0.35]}'>
//     <h2>…</h2>
//     <ol data-ff-cols> <li><h3>…</h3><p>…</p></li> … </ol>          three to five
//   </section>
// The column's colour is --ff-ink and its words turn to --ff-ground exactly at its edge.
// opts: levels (how far each has risen half way, 0 to 1; give the real ones when there are any),
//       length (1.5), minWidth (800).
// Reimplemented from the idea of Taste Skill 2.6 (MIT, Copyright (c) 2026 Leonxlnx), assets/scenes/stepped-columns-raise-a-stage
// at bada7b70eb0c; see licenses/taste-skill.txt. Changed: a twentieth of its size, one clip per column, levels that can be data.
import { hold, seg, ease, lerp } from './stage.js';
export const meta = { gsap: ['ScrollTrigger'], minWidth: 800 };

export default function mount(el, o, lib) {
  const cols = [...(el.querySelector('[data-ff-cols]')?.children || [])];
  if (cols.length < 2) throw new Error('needs a [data-ff-cols] list of two columns or more');
  const levels = Array.isArray(o.levels) ? o.levels : cols.map((_, i) => 1 - (i / cols.length) * 0.8);
  let full = [];
  return hold(el, lib, {
    length: o.length ?? 1.5, minWidth: o.minWidth ?? 800,
    enter() {
      // The same words in the other colour, clipped to the risen part: a word is never on a ground it cannot be read on.
      full = cols.map((c) => { const n = document.createElement('div'); n.className = 'ff-risen'; n.setAttribute('aria-hidden', 'true'); n.inert = true; n.innerHTML = c.innerHTML; n.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id')); c.append(n); return n; });
    },
    update(p) {
      full.forEach((n, i) => {
        const k = lerp(levels[i % levels.length] * seg(p, 0.02 + i * 0.03, 0.44 + i * 0.03, ease.out), 1, seg(p, 0.6, 0.94, ease.inOut));
        n.style.clipPath = `inset(${((1 - k) * 100).toFixed(2)}% -1px -1px -1px)`;
      });
    },
    leave() { full.forEach((n) => n.remove()); full = []; },
  });
}
