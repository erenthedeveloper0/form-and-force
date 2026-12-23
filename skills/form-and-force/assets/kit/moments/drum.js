// SPDX-License-Identifier: MIT
// drum: a list of names on the face of a slow drum. The name on the front line is
// in full colour, the others roll away above and below it, and the picture of the
// one in front stands beside it. For places, people or projects with short names.
//   <section data-ff="drum">
//     <ol data-ff-names>
//       <li><a href="…">Eriskay</a> <span data-ff-note>42 rooms</span> <img src="…" alt="…"></li> …   five to fourteen
//     </ol>
//   </section>
// The list stays a list: links work, and focus turns the drum to the name it lands on.
// Without motion it is the plain list with its pictures.
// opts: turn (screens of scroll per name, 0.24), radius (share of the screen's height, 0.46), minWidth (800).
// Reimplemented from the idea of Taste Skill 2.6 (MIT, Copyright (c) 2026 Leonxlnx), assets/scenes/scroll-turned-drum at
// bada7b70eb0c; see licenses/taste-skill.txt. Changed: a third of its size, one drum and a cut of pictures, links and focus.
import { hold, clamp, wipe } from './stage.js';
export const meta = { gsap: ['ScrollTrigger'], minWidth: 800 };

export default function mount(el, o, lib) {
  const list = el.querySelector('[data-ff-names]'), items = list ? [...list.children] : [];
  if (items.length < 5) throw new Error('needs a [data-ff-names] list of five names or more');
  const names = items.map((n) => n.querySelector('a, strong, h3') || n.firstElementChild), pics = items.map((n) => n.querySelector('img')), notes = items.map((n) => n.querySelector('[data-ff-note]'));
  const last = items.length - 1;
  let R = 0, step = 0, front = -1, st = null;
  const focus = (e) => {                                     // a name reached with the keyboard is brought to the front
    const i = items.findIndex((n) => n.contains(e.target));
    if (i >= 0 && st) scrollTo({ top: st.start + ((st.end - st.start) * i) / last, behavior: 'instant' });
  };
  const held = hold(el, lib, {
    length: (o.turn ?? 0.24) * last, minWidth: o.minWidth ?? 800, scrub: 0.3,
    enter() { list.addEventListener('focusin', focus); },
    measure(ctx) {
      const h = Math.max(...names.map((n) => n.offsetHeight));
      R = ctx.H * (o.radius ?? 0.46); step = (2 * Math.asin(Math.min(0.9, (h * 1.02) / 2 / R)) * 180) / Math.PI;
      st = lib.ScrollTrigger.getAll().find((t) => t.trigger === el) || null;
    },
    update(p) {
      // Each name rests on the front line for a moment: the turn is stepped, never an even spin.
      const x = p * last, i = Math.floor(x), f = x - i, at = i + (f < 0.5 ? 4 * f * f * f : 1 - (2 - 2 * f) ** 3 / 2), now = Math.round(at);
      names.forEach((n, j) => {
        const a = (j - at) * step, far = Math.abs(a);
        n.style.transform = `translate3d(0, -50%, ${(-R).toFixed(1)}px) rotateX(${(-a).toFixed(2)}deg) translateZ(${R.toFixed(1)}px)`;
        n.style.opacity = far > 86 ? '0' : (far < step * 0.5 ? 1 : clamp(0.62 - far / 130, 0.08, 0.62)).toFixed(3);
        n.style.pointerEvents = far < step * 0.5 ? '' : 'none';
      });
      if (now === front) return;
      front = now;
      items.forEach((n, j) => n.toggleAttribute('data-ff-front', j === now));
      pics.forEach((n, j) => { if (n) n.style.clipPath = j <= now ? 'inset(0)' : 'inset(100% 0 0 0)'; });
      notes.forEach((n, j) => { if (n) n.style.visibility = j === now ? 'visible' : 'hidden'; });
    },
    leave() { list.removeEventListener('focusin', focus); items.forEach((n) => n.removeAttribute('data-ff-front')); wipe(names, pics, notes); front = -1; },
  });
  return held;
}
