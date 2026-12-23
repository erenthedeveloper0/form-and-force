// SPDX-License-Identifier: MIT
// through-cloud: from above the weather to the place under it. Two banks of cloud
// rise at different speeds until there is nothing but mist and one line in it; then
// it clears from the foot and the second picture is there.
//   <section data-ff="through-cloud">
//     <figure data-ff-above><img src="…" alt="…"></figure>
//     <div data-ff-before><h2>…</h2></div>                 on a ground of its own at the foot
//     <p data-ff-inside>Inside the cloud, 800 metres up</p>
//     <figure data-ff-below><img src="…" alt="…"></figure>
//     <div data-ff-after><p>…</p></div>                    on a ground of its own at the foot
//   </section>
// The cloud is drawn once on small canvases from layered noise, in --ff-c3 or the page's ground
// two thirds of the way to white. For two pictures of one place, or two states of one thing.
// opts: length (2), minWidth (700), seed (1).
// Ported from Taste Skill 2.6 (MIT, Copyright (c) 2026 Leonxlnx), assets/scenes/descend-through-weather at
// bada7b70eb0c; see licenses/taste-skill.txt. Changed: our stage and tokens, one noise for billow and body, smaller canvases.
import { hold, seg, ease, lerp, show, wipe } from './stage.js';
export const meta = { gsap: ['ScrollTrigger'], minWidth: 700 };

const colour = (css) => { const c = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }); c.fillStyle = css; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); };
// A strip of cloud: "edge" billows at the top and is solid at the foot, "body" is solid with wisps of the other tone.
function cloud(w, h, seed, a, b, body) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data;
  const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s); }, soft = (t) => t * t * (3 - 2 * t);
  const N = 64, grid = Float32Array.from({ length: N * N }, (_, i) => hash(i % N, Math.floor(i / N))), at = (i, j) => grid[(j & (N - 1)) * N + (i & (N - 1))];
  const noise = (u, v) => { const i = Math.floor(u), j = Math.floor(v), s = soft(u - i), t = soft(v - j); return lerp(lerp(at(i, j), at(i + 1, j), s), lerp(at(i, j + 1), at(i + 1, j + 1), s), t); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let n = 0, amp = 0.5, f = 3;
    for (let k = 0; k < 5; k++) { n += amp * noise((i / w) * f, (j / h) * f * 0.6 + k * 9); amp *= 0.5; f *= 2.1; }
    const q = (j * w + i) * 4, v = j / h;
    const m = body ? soft(Math.min(1, Math.max(0, (n - 0.42) / 0.3))) * Math.min(1, v / 0.18, (1 - v) / 0.18) * 0.85 : 0;
    for (let k = 0; k < 3; k++) d[q + k] = a[k] + (b[k] - a[k]) * m;
    d[q + 3] = body ? 255 : 255 * soft(Math.min(1, Math.max(0, (v - (0.22 + 0.5 * n) + 0.18) / 0.26)));
  }
  x.putImageData(img, 0, 0);
  return c;
}

export default function mount(el, o, lib) {
  const q = (s) => el.querySelector(s), above = q('[data-ff-above]'), below = q('[data-ff-below]'), before = q('[data-ff-before]'), inside = q('[data-ff-inside]'), after = q('[data-ff-after]');
  if (!above || !below) throw new Error('needs a [data-ff-above] and a [data-ff-below] picture');
  let banks = [], H = 0;
  return hold(el, lib, {
    length: o.length ?? 2, minWidth: o.minWidth ?? 700,
    enter() {
      const cs = getComputedStyle(el), own = cs.getPropertyValue('--ff-c3').trim(), ground = colour(cs.getPropertyValue('--ff-ground').trim() || '#fff'), ink = colour(cs.color);
      const light = own ? colour(own) : ground.map((v) => Math.round(v * 0.35 + 255 * 0.65)), shade = light.map((v, i) => Math.round(v * 0.9 + ink[i] * 0.1)), s = o.seed ?? 1;
      banks = [[shade, light], [light, shade]].map(([a, b], i) => {
        const n = document.createElement('div'); n.className = 'ff-cloud'; n.setAttribute('aria-hidden', 'true');
        n.append(cloud(420, 170, s + i, a, b, false), cloud(260, 300, s + i + 4, a, b, true), cloud(420, 170, s + i + 2, a, b, false));
        el.append(n); return n;
      });
    },
    measure(ctx) { H = ctx.H; },
    update(p) {
      const way = (a, b, t0, t1, t2) => lerp(lerp(a, b, seg(p, t0, t1, ease.inOut)), -2.7, seg(p, t1, t2, ease.inOut)) * H;
      banks[0].style.transform = `translate3d(0, ${way(1.02, -0.1, 0.3, 0.46, 0.66).toFixed(1)}px, 0)`;
      banks[1].style.transform = `translate3d(0, ${way(1.28, 0.02, 0.34, 0.5, 0.64).toFixed(1)}px, 0)`;
      above.style.transform = `scale(${(1 + 0.1 * seg(p, 0, 0.5)).toFixed(4)})`; above.style.visibility = p > 0.49 ? 'hidden' : 'visible';
      below.style.transform = `scale(${(1.12 - 0.12 * seg(p, 0.5, 1, ease.out)).toFixed(4)})`;
      show(before, 1 - seg(p, 0.3, 0.38, ease.inOut));
      show(inside, seg(p, 0.42, 0.47, ease.out) * (1 - seg(p, 0.51, 0.56)));
      const k = seg(p, 0.68, 0.84, ease.out);
      show(after, k); if (after) after.style.transform = `translate3d(0, ${((1 - k) * lib.tokens.distance).toFixed(1)}px, 0)`;
    },
    leave() { banks.forEach((n) => n.remove()); banks = []; wipe(above, below, before, inside, after); },
  });
}
