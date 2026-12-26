// SPDX-License-Identifier: MIT
// two-halves: the screen is cut along the horizon. The sky belongs to one
// photograph and the ground to another; scrolling moves the halves through the
// set in opposite directions, and every stop is a country that does not exist.
// At the last stop both halves show the same picture, and the seam is gone.
//   <div data-ff="two-halves">
//     <ul data-ff-pictures><li style="--h:.44"><img …></li> … </ul>      --h: where the horizon lies in the picture, 0 (top) to 1
//     <h2 data-ff-seam>…</h2>   <div data-ff-end>…</div>                  optional: words that hang from the seam; words of the last stop
//   </div>
// opts: above, below (the order of the pictures in each half, as indexes; they must end with the same one. Without them: a set
//       that never meets before the end), at (where the seam lies on the screen, 0.5), rest (how long it stands at each stop, 0..1,
//       0.4), length (screens, 0.8 for each stop), axis ("x" | "y": the halves pass sideways, or the sky up and the ground down).
// Any set works whose pictures share something at one height: horizons, table edges, waists, shorelines, the join of a box.
// Still, or without script, it is the pictures one after another, whole.
import { clamp, ease, hold, seg, show } from './stage.js';
export const meta = { gsap: ['ScrollTrigger'] };

export default function mount(el, o, lib) {
  const list = el.querySelector('[data-ff-pictures]'), items = list ? [...list.children] : [], n = items.length;
  if (n < 3) throw new Error('needs [data-ff-pictures] with three pictures or more');
  const seam = el.querySelector('[data-ff-seam]'), end = el.querySelector('[data-ff-end]'), at = clamp(o.at ?? 0.5, 0.2, 0.8), rest = clamp(o.rest ?? 0.4, 0, 0.9), up = o.axis === 'y';
  // The last stop is the first picture. Before it the lower half runs one behind the upper, so that no two agree by chance.
  const last = 0, others = [...Array(n).keys()].filter((i) => i !== last);
  const above = o.above || [...others, last], below = o.below || [...others.slice(1), others[0], last];
  if (above.length !== below.length || above.at(-1) !== below.at(-1)) throw new Error('above and below need the same number of stops and the same last one');
  const stops = above.length - 1, imgs = items.map((li) => li.querySelector('img'));
  let tracks = [], W = 0, H = 0;

  const half = (order, top) => {
    const box = document.createElement('div'), run = document.createElement('div'); box.className = `ff-th-half ${top ? 'is-above' : 'is-below'}`; box.setAttribute('aria-hidden', 'true');
    // The lower half is laid out from its end, so that moving the other way it still tells its order from first to last.
    order.forEach((i, k) => { const f = document.createElement('div'), im = document.createElement('img'); im.src = imgs[i].currentSrc || imgs[i].src; im.alt = ''; im.decoding = 'async'; f.dataset.i = i; f.style[up ? 'top' : 'left'] = `${(top ? k : -k) * 100}%`; f.append(im); run.append(f); });
    box.append(run); el.append(box); return { box, run, top };
  };
  const held = hold(el, lib, {
    length: o.length ?? stops * 0.8, minHeight: 0, scrub: 0.5,
    enter() { tracks = [half(above, true), half(below, false)]; },
    measure(ctx) {
      W = ctx.W; H = ctx.H; const line = Math.round(H * at); el.style.setProperty('--ff-seam', `${line}px`);
      for (const t of tracks) {
        t.box.style.top = t.top ? '0' : `${line}px`; t.box.style.height = `${t.top ? line : H - line}px`;
        for (const f of t.run.children) {
          const i = +f.dataset.i, im = f.firstChild, src = imgs[i], r = (src.naturalWidth || +src.getAttribute('width')) / (src.naturalHeight || +src.getAttribute('height')), h = clamp(parseFloat(getComputedStyle(items[i]).getPropertyValue('--h')) || 0.5, 0.05, 0.95);
          // Large enough to fill the whole screen with its horizon on the seam: the same size above and below, or it would not close.
          const high = Math.max(line / h, (H - line) / (1 - h), W / r) * 1.001, px = parseFloat(getComputedStyle(items[i]).getPropertyValue('--x')) || 0.5;
          im.style.cssText = `width:${high * r}px;height:${high}px;left:${(W - high * r) * px}px;top:${line - high * h - (t.top ? 0 : line)}px`;
        }
      }
    },
    update(p) {
      // A stop is a rest and a passage: it stands, so that one can look at it, then both halves go together.
      const s = clamp(p / 0.94) * stops, k = Math.min(stops - 1, Math.floor(s)), pos = k + ease.inOut(seg(s - k, rest * 0.5, 1 - rest * 0.5)), done = seg(p, 0.9, 0.97, ease.out);
      for (const t of tracks) { const v = (t.top ? -1 : 1) * pos * (up ? (t.top ? H * at : H * (1 - at)) : W); t.run.style.transform = up ? `translate3d(0, ${v.toFixed(1)}px, 0)` : `translate3d(${v.toFixed(1)}px, 0, 0)`; }
      if (seam) { const k = 1 - seg(p, 0.8, 0.87); show(seam, k); el.style.setProperty('--ff-shade', k.toFixed(3)); }
      if (end) { show(end, done); end.style.transform = `translateY(${((1 - done) * lib.tokens.distance * 0.6).toFixed(1)}px)`; }
    },
    leave() { tracks.forEach((t) => t.box.remove()); tracks = []; el.style.removeProperty('--ff-seam'); el.style.removeProperty('--ff-shade'); for (const x of [seam, end]) if (x) for (const s of ['opacity', 'visibility', 'transform']) x.style[s] = ''; },
  });
  return { destroy() { held.destroy(); } };
}
