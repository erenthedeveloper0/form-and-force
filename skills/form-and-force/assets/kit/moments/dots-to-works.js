// SPDX-License-Identifier: MIT
// dots-to-works: while the page waits, every work that has arrived is a dot in its own colours. The dots stand in a row; the
// row turns a quarter round its middle, each dot grows into its picture on the way, and the row is the column one scrolls.
//   <ol data-ff="dots-to-works"><li data-ff-work><a href="…"><img src="…" alt="…"></a></li> … </ol>      the page's own list
//   <p data-ff-late>…</p>                                 anywhere: comes up when the column stands
// and the line of the opening in <head> (kit.mjs show opening), so that nothing flashes before the first dot.
// One picture, one dot: it comes when its picture has been decoded, so the row is the progress. The list stands where the
// page's CSS puts it, a column, two, or a loose one; at the end every inline style is gone. It comes once in a session, a key, a
// click or the wheel hurries it, and it never waits longer than `most`. document hears "ff:open" and "ff:opened".
// opts: dot (px, 9), pitch (px between dots, 34), first (which one the row turns round; the one nearest the middle of the
//       screen), turn (s, 1.35), least (s, 0.9), most (s, 6), once (true).
// For 7 to 14 things whose pictures differ in colour. One thing needs no row, thirty make a crowd, and grey ones make grey dots.
import { skip } from './loading.js';
export const meta = { gsap: [], holds: true };

export default async function mount(el, o, { gsap, gone }) {
  const root = document.documentElement, items = [...el.querySelectorAll('[data-ff-work]')], pics = items.map((i) => i.querySelector('img')), n = items.length;
  const free = () => { root.classList.remove('ff-opening'); el.classList.remove('is-waiting'); };
  if (skip(o) || n < 2) { free(); return { destroy() {} }; }
  root.classList.add('ff-opening', 'ff-opening-live');
  const say = (t) => document.dispatchEvent(new CustomEvent(t)), S = { open: 0 }, here = items.map(() => 0), born = performance.now(), least = o.least ?? 0.9, pitch = Math.min(o.pitch ?? 34, (innerWidth - 48) / n), dot = o.dot ?? 9;
  let box = [], first = 0, W = 0, H = 0, X = 0, Y = 0, tl = null, hurry = false;
  const clean = () => { items.forEach((i) => { for (const k of ['transform', 'clipPath', 'zIndex', 'willChange', 'transition']) i.style[k] = ''; }); };
  const measure = () => {                                       // the resting layout is the page's own: read without our transforms, in the screen's coordinates
    clean(); W = root.clientWidth; H = innerHeight; box = items.map((i) => { const b = i.getBoundingClientRect(); return { w: b.width, h: b.height, x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    X = W / 2; Y = H / 2; first = o.first ?? box.reduce((k, b, i) => (Math.hypot(b.x - X, b.y - Y) < Math.hypot(box[k].x - X, box[k].y - Y) ? i : k), 0); items.forEach((i) => { i.style.willChange = 'transform, clip-path'; i.style.transition = 'none'; });
  };
  const lerp = (a, b, t) => a + (b - a) * t, geo = (a, b, t) => a * (b / a) ** t;      // an even zoom: the same factor at every step, or all of it happens in two frames
  const turnAt = gsap.parseEase('power3.inOut'), growAt = gsap.parseEase('power2.inOut');
  function draw() {
    const a = turnAt(S.open) * Math.PI / 2, g = growAt(Math.max(0, (S.open - 0.1) / 0.9)), count = here.reduce((s, v) => s + v, 0), c = box[first]; let before = 0;
    const pivot = (here.slice(0, first).reduce((s, v) => s + v, 0) + here[first] / 2 - count / 2) * pitch, cx = lerp(X + pivot, c.x, g), cy = lerp(Y, c.y, g);
    items.forEach((it, i) => {
      const b = box[i], row = (before + here[i] / 2 - count / 2) * pitch - pivot, short = Math.min(b.w, b.h); before += here[i];
      // Where it will stand, seen from the middle one, and how far along that way it is: out along the row, round, and into its place.
      const dx = b.x - c.x, dy = b.y - c.y, end = Math.hypot(dx, dy) || 1, dir = i === first ? 0 : Math.atan2(dy, dx), side = i < first ? -1 : 1, from = side < 0 ? Math.PI : 0, to = i === first ? 0 : side < 0 ? from + ((dir - from) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI : dir;
      const far = i === first ? 0 : geo(Math.max(1, Math.abs(row)), end, g ** 1.2), at = i === first ? 0 : lerp(from, to, a / (Math.PI / 2)), s = geo(dot / short, 1, g) * Math.min(1, here[i] * 1.4), q = 1 - Math.min(1, g * 3), ix = ((b.w - short) / 2) * q, iy = ((b.h - short) / 2) * q;
      it.style.transform = `translate(${(cx + far * Math.cos(at) - b.x).toFixed(2)}px,${(cy + far * Math.sin(at) - b.y).toFixed(2)}px) scale(${s.toFixed(4)})`; it.style.clipPath = g > 0.999 ? '' : `inset(${iy.toFixed(1)}px ${ix.toFixed(1)}px round ${(q * short / 2).toFixed(1)}px)`; it.style.zIndex = i === first ? 2 : 1;
    });
  }
  const rush = () => { hurry = true; tl && tl.timeScale(3); }, EV = ['pointerdown', 'keydown', 'wheel', 'touchmove']; EV.forEach((k) => addEventListener(k, rush, { passive: true }));
  if (document.fonts) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
  let over = false; const re = () => { if (!over) { measure(); draw(); } };
  const end = () => { if (over) return; over = true; tl && tl.kill(); gsap.killTweensOf(here); clean(); EV.forEach((k) => removeEventListener(k, rush)); removeEventListener('resize', re); el.classList.remove('is-waiting'); root.classList.remove('ff-opening', 'ff-opening-live'); say('ff:opened'); };
  if (gone()) { end(); return { destroy() {} }; }
  measure(); draw(); el.classList.add('is-waiting'); addEventListener('resize', re);
  const late = new Promise((r) => setTimeout(r, (o.most ?? 6) * 1000)), mid = (n - 1) / 2;
  await Promise.all(pics.map(async (im, i) => { if (im) { im.loading = 'eager'; await Promise.race([im.decode ? im.decode().catch(() => null) : null, late]); } if (over || gone()) return; await new Promise((r) => { gsap.to(here, { [i]: 1, duration: hurry ? 0.2 : 0.7, ease: 'power3.inOut', delay: hurry ? 0 : least * Math.abs(i - mid) / n, onUpdate: draw, onComplete: r }); }); }));
  if (gone()) { end(); return { destroy() {} }; }
  tl = gsap.timeline({ delay: hurry ? 0 : Math.max(0.25, least - (performance.now() - born) / 1000), onComplete: end });
  tl.to(S, { open: 1, duration: o.turn ?? 1.35, ease: 'none', onUpdate: draw }).add(() => { root.classList.remove('ff-opening'); say('ff:open'); }, (o.turn ?? 1.35) * 0.86); if (hurry) tl.timeScale(3);
  return { get open() { return over; }, finish: end, destroy: end };
}
