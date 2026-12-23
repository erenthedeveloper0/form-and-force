// SPDX-License-Identifier: MIT
// full-stop: a large dot lands, and the sentence grows out of it one word at a time;
// with each word the dot moves on and gets smaller, until it is the sentence's own
// full stop. For a claim that is finished when it is said.
//   <section data-ff="full-stop">
//     <h2 data-ff-line>Every invoice paid in days.</h2>       four to seven words ending on a full stop
//     <p data-ff-after>One line under it.</p>                 optional
//   </section>
// opts: length (1.5), width (share of the screen the line may span, 0.86).
// Ported from Taste Skill 2.6 (MIT, Copyright (c) 2026 Leonxlnx), assets/scenes/dot-becomes-the-full-stop at
// bada7b70eb0c; see licenses/taste-skill.txt. Changed: our stage and tokens; the optional cut to an inverse ground is left to the page.
import { hold, seg, ease, lerp, clamp, box, show, wipe, words, fit } from './stage.js';
export const meta = { gsap: ['ScrollTrigger'] };

export default function mount(el, o, lib) {
  const line = el.querySelector('[data-ff-line]'), after = el.querySelector('[data-ff-after]');
  if (!line) throw new Error('needs a [data-ff-line]');
  if (!/\.\s*$/.test(line.textContent)) throw new Error('the line must end on a full stop: the dot becomes it');
  let w = null, stop = null, dot = null, at = [], g = null;
  return hold(el, lib, {
    length: o.length ?? 1.5,
    enter() {
      w = words(line);
      const last = w.parts[w.parts.length - 1];
      last.textContent = last.textContent.replace(/\.$/, '');
      stop = Object.assign(document.createElement('span'), { textContent: '.' }); last.append(stop);
      dot = document.createElement('span'); dot.className = 'ff-dot'; dot.setAttribute('aria-hidden', 'true'); line.append(dot);
    },
    measure(ctx) {
      line.style.cssText = '';
      const small = ctx.W < 700, room = ctx.W * (o.width ?? 0.86), size = fit(line, room, small ? 38 : 44, small ? 62 : ctx.H * 0.24);
      if (line.scrollWidth > room + 1) line.style.whiteSpace = 'normal';
      const L = box(ctx, line), s = box(ctx, stop), D = Math.min(ctx.H * 0.2, ctx.W * 0.16, size * 1.6), d = Math.max(6, size * 0.13), n = w.parts.length;
      // The baseline is where the drawn stop stands; the dot rides at that height and lands on it.
      const c = document.createElement('canvas').getContext('2d'), cs = getComputedStyle(line); c.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
      const m = c.measureText('.'), stopD = Math.max(4, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) || d, drop = ((m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 || size * 0.35) - stopD / 2;
      const inkX = (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2 || s.w / 2;
      at = w.parts.map((node, i) => {
        const b = box(ctx, node), last = i === n - 1, k = D * (stopD / D) ** ((i + 1) / n);
        return { x: last ? s.x - L.x + inkX : b.x + b.w - L.x + size * 0.12 + k / 2, y: b.cy - L.y + drop - (last ? 0 : (k - stopD) / 2), d: k, row: Math.round(b.y) };
      });
      at.unshift({ x: D / 2, y: at[0].y - (D - at[0].d) / 2, d: D, row: at[0].row });
      g = { D, W: L.w, n, wrapped: at[1].row !== at[n].row, fall: Math.min(L.y + D, ctx.H * 0.18) };
      dot.style.width = dot.style.height = `${D.toFixed(1)}px`;
    },
    update(p) {
      if (!g) return;
      const { n, D } = g, when = (i) => 0.24 + ((i - 1) / Math.max(1, n - 1)) * 0.54, win = Math.min(0.1, n > 1 ? 0.54 / (n - 1) : 0.1);
      let i = 0, f = 0, rise = 0;
      for (let k = 1; k <= n; k++) {
        const b = when(k), a = b - win;
        if (p >= b) i = k;
        else { if (p > a) { f = seg(p, a, a + win * 0.7, ease.out2); rise = seg(p, a + win * 0.3, b, ease.out2); } break; }
      }
      const from = at[i], to = at[Math.min(n, i + 1)], x = lerp(from.x, to.x, f), y = lerp(from.y, to.y, f), d = Math.exp(lerp(Math.log(from.d), Math.log(to.d), f));
      const done = p >= when(n);
      line.style.transform = `translate3d(${(done || g.wrapped ? 0 : (g.W - x - d / 2) / 2).toFixed(1)}px, 0, 0)`;     // what has been said so far stays in the middle
      dot.style.transform = `translate3d(${(x - D / 2).toFixed(1)}px, ${(y - D / 2 - (1 - seg(p, 0.02, 0.14, ease.out2)) * g.fall).toFixed(1)}px, 0) scale(${(d / D).toFixed(4)})`;
      dot.style.opacity = done ? '0' : '1'; stop.style.opacity = done ? '1' : '0';
      w.parts.forEach((node, j) => { const k = clamp(i + rise - j); node.style.opacity = k.toFixed(3); node.style.transform = `translate3d(0, ${((1 - k) * 0.3).toFixed(3)}em, 0)`; });
      show(after, seg(p, 0.86, 0.97, ease.out2));
    },
    leave() { dot && dot.remove(); w && w.undo(); wipe(line, after); w = dot = stop = g = null; at = []; },
  });
}
