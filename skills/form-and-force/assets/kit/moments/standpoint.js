// SPDX-License-Identifier: MIT
// standpoint: one picture, painted over slabs that stand at different distances
// in a room. From the side it is pieces with air between them; from one place,
// and only from there, they close into the whole picture. Scrolling walks the
// reader to that place. It is the trick of a painted hall, not a jigsaw: no
// piece moves, the eye does.
//   <section data-ff="standpoint">
//     <figure data-ff-picture><img src="…" alt="…"></figure>
//     <div data-ff-before>…</div>  <div data-ff-after>…</div>       optional: words on the way, words at the place
//   </section>
// opts: from ([turn, tilt] in degrees where one begins, [50, -12]), slabs (how many columns, 9; 5 on a phone),
//       deep (how far apart they stand, in screens, 0.45), away (steps back at the start, in screens, 0.35), seed (7),
//       leave (true: after the place one walks on, and it comes apart the other way), length (screens, 1.9), minWidth (0).
// The hand turns the head a little on the way. The picture keeps its own object-fit crop, so the last frame is the <img>.
import { clamp, ease, hold, seg, show } from './stage.js';
export const meta = { gsap: ['ScrollTrigger'] };

export default function mount(el, o, lib) {
  const pic = el.querySelector('[data-ff-picture]'), img = pic && pic.querySelector('img');
  if (!img) throw new Error('needs a [data-ff-picture] with an <img>');
  const before = el.querySelector('[data-ff-before]'), after = el.querySelector('[data-ff-after]'), [turn, tilt] = o.from || [50, -12];
  let room = null, eye = 2, look = { x: 0, y: 0 }, now = 0, toX = null, toY = null, whole = false;

  // The slabs: columns of uneven width, most of them cut once at an uneven height, each at its own distance. A slab further
  // away is made larger by just as much as distance makes it smaller, so from the front nothing shows.
  const build = ({ W, H }) => {
    const src = img.currentSrc || img.src, nw = img.naturalWidth || 3, nh = img.naturalHeight || 2, k = Math.max(W / nw, H / nh), [px, py] = (getComputedStyle(img).objectPosition || '50% 50%').split(' ').map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5));
    let s = o.seed ?? 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 3; i++) rnd();
    const n = Math.max(3, Math.round(W < 760 ? Math.min(5, o.slabs ?? 5) : o.slabs ?? 9)), wide = Array.from({ length: n }, () => 0.55 + rnd()), sum = wide.reduce((a, b) => a + b, 0), deep = (o.deep ?? 0.45) * W;
    eye = W * 1.05; room.parentNode.style.perspective = `${eye}px`; room.replaceChildren();
    let x = 0;
    wide.forEach((w, i) => {
      const x1 = i === n - 1 ? W : Math.round(x + (w / sum) * W), cut = rnd() < 0.78 ? Math.round(H * (0.2 + rnd() * 0.6)) : H;
      for (const [y0, y1] of cut < H ? [[0, cut], [cut, H]] : [[0, H]]) {
        const z = (rnd() * 2 - 1.15) * deep, slab = document.createElement('i'), far = clamp(-z / deep, 0, 1);
        slab.style.cssText = `left:${x}px;top:${y0}px;width:${x1 - x + 0.6}px;height:${y1 - y0 + 0.6}px;background-image:url("${src}");background-size:${nw * k}px ${nh * k}px;background-position:${(W - nw * k) * px - x}px ${(H - nh * k) * py - y0}px;transform-origin:${W / 2 - x}px ${H / 2 - y0}px;transform:translateZ(${z.toFixed(1)}px) scale(${((eye - z) / eye).toFixed(5)});--far:${(far * 0.5).toFixed(2)}`;
        room.append(slab);
      }
      x = x1;
    });
  };
  const draw = () => {
    if (!room) return;
    // Brisk at first, slow where the pieces close: the last ten degrees are what one came for.
    const there = o.leave ? 0.62 : 0.8, k = 1 - seg(now, 0, there, (t) => 1 - (1 - t) * (1 - t) * (1 + 0.6 * t)), on = o.leave ? seg(now, 0.76, 1, ease.in2) : 0, a = k - on * 0.62, h = Math.min(1, Math.abs(a) * 3);
    const flat = Math.abs(a) < 0.0006;
    if (flat !== whole) { whole = flat; room.style.visibility = flat ? 'hidden' : 'visible'; pic.style.opacity = flat ? '1' : '0'; }      // at the place it is simply the picture
    if (!flat) { room.style.setProperty('--apart', Math.min(1, Math.abs(a) * 1.6).toFixed(3)); room.style.transform = `translateZ(${(-Math.abs(a) * (o.away ?? 0.35) * eye).toFixed(1)}px) rotateX(${(a * tilt + look.y * 3 * h).toFixed(3)}deg) rotateY(${(a * turn + look.x * 7 * h).toFixed(3)}deg)`; }
    if (before) show(before, 1 - seg(now, there * 0.5, there * 0.78));
    if (after) { const q = seg(now, there + 0.01, there + 0.1, ease.out) * (1 - (o.leave ? seg(now, 0.74, 0.8) : 0)); show(after, q); after.style.transform = `translateY(${((1 - q) * lib.tokens.distance * 0.6).toFixed(1)}px)`; }
  };
  const onMove = (e) => { if (e.pointerType === 'touch' || !toX) return; toX(e.clientX / innerWidth * 2 - 1); toY(1 - e.clientY / innerHeight * 2); };
  const onLoad = () => lib.ScrollTrigger.refresh();
  if (!img.complete) { img.loading = 'eager'; img.addEventListener('load', onLoad, { once: true }); }
  const held = hold(el, lib, {
    length: o.length ?? 1.9, minWidth: o.minWidth || 0, minHeight: 0, scrub: 0.7,
    enter() {
      const view = document.createElement('div'); view.className = 'ff-sp-view'; view.setAttribute('aria-hidden', 'true');
      room = document.createElement('div'); view.append(room); pic.after(view); whole = false; pic.style.opacity = '0';
      toX = lib.gsap.quickTo(look, 'x', { duration: 0.9, ease: 'power2.out', onUpdate: draw }); toY = lib.gsap.quickTo(look, 'y', { duration: 0.9, ease: 'power2.out', onUpdate: draw });
      if (!lib.coarse()) el.addEventListener('pointermove', onMove, { passive: true });
    },
    measure: build,
    update(p) { now = p; draw(); },
    leave() {
      el.removeEventListener('pointermove', onMove); lib.gsap.killTweensOf(look); toX = toY = null; look = { x: 0, y: 0 };
      room && room.parentNode.remove(); room = null; pic.style.opacity = '';
      for (const n of [before, after]) if (n) for (const s of ['opacity', 'visibility', 'transform']) n.style[s] = '';
    },
  });
  return { destroy() { img.removeEventListener('load', onLoad); held.destroy(); } };
}
