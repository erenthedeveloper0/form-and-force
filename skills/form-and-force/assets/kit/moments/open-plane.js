// SPDX-License-Identifier: MIT
// open-plane: an archive laid out on a table bigger than the screen. Things lie
// where they belong to each other, not in rows; the visitor pushes the table
// about with the hand, near things move a little more than far ones, and a
// throw carries on and settles. It opens from above, with everything in view,
// and comes down to the first thing, so nobody wonders how much there is.
//   <section data-ff="open-plane" aria-label="The archive">
//     <button type="button" data-ff-list>Show as a list</button>        optional: the way out
//     <ul data-ff-plane> <li style="--x:4;--y:10;--w:22"><a href="…"><img …><span>…</span></a></li> … </ul>
//   </section>
// --x, --y and --w place a thing in hundredths of the host's width (of 760 px on a phone, so that things stay worth looking at); without
// them they are set out from the middle in a loose spiral. Tab goes through the
// things in order and brings each to the middle; arrow keys go to the nearest
// one in that direction. The wheel keeps scrolling the page. On touch screens
// it is a native two-way scroller. Without motion or script it is the plain grid
// the CSS describes.
// opts: depth (how much nearness shifts things, 0.16), intro (true), throw (0.32 s of the speed at release).
export const meta = { gsap: ['Flip'] };

export default function mount(el, o, { gsap, Flip, tokens, coarse }) {
  const plane = el.querySelector('[data-ff-plane]');
  const items = plane ? [...plane.children] : [];
  if (items.length < 6) throw new Error('needs a [data-ff-plane] with 6+ children');
  const listButton = el.querySelector('[data-ff-list]'), touch = coarse();
  const put = items.map((n, i) => {
    const cs = getComputedStyle(n), num = (v) => { const x = parseFloat(cs.getPropertyValue(v)); return Number.isFinite(x) ? x : null; };
    const w = num('--w') ?? [27, 18, 31, 21, 16, 24][i % 6], a = i * 2.39996, r = 23 * Math.sqrt(i + 0.1);
    return { n, w, x: num('--x') ?? Math.cos(a) * r * 1.2 - w / 2, y: num('--y') ?? Math.sin(a) * r * 0.78 - w / 2, had: n.getAttribute('style') };
  });
  const depth = (p) => 1 + ((p.w - 22) / 22) * (o.depth ?? 0.16);
  let at = { x: 0, y: 0, z: 1 }, box = null, W = 0, H = 0, glide = null, live = false;
  const measure = () => {
    W = el.clientWidth; H = el.clientHeight;
    const u = Math.max(W, 760) / 100, m = 6;                       // on a phone the table keeps its size and is pushed about, instead of shrinking to thumbnails
    const x0 = Math.min(...put.map((p) => p.x)) - m, y0 = Math.min(...put.map((p) => p.y)) - m;
    put.forEach((p) => { p.px = (p.x - x0) * u; p.py = (p.y - y0) * u; p.pw = p.w * u; p.n.style.width = `${p.pw}px`; p.n.style.left = `${p.px}px`; p.n.style.top = `${p.py}px`; });
    put.forEach((p) => { p.ph = p.n.offsetHeight; });
    box = { w: Math.max(...put.map((p) => p.px + p.pw)) + m * u, h: Math.max(...put.map((p) => p.py + p.ph)) + m * u };
    plane.style.width = `${box.w}px`; plane.style.height = `${box.h}px`;
  };
  const clamp = (v, size, view) => (size <= view ? (view - size) / 2 : Math.min(0, Math.max(view - size, v)));
  const draw = () => {
    plane.style.transform = `translate3d(${at.x}px, ${at.y}px, 0) scale(${at.z})`;
    const cx = W / 2 - at.x, cy = H / 2 - at.y;
    if (at.z === 1) put.forEach((p) => { const d = depth(p) - 1; p.n.style.transform = `translate3d(${(p.px + p.pw / 2 - cx) * d}px, ${(p.py + p.ph / 2 - cy) * d}px, 0)`; });
  };
  const centre = (p) => ({ x: clamp(W / 2 - p.px - p.pw / 2, box.w, W), y: clamp(H / 2 - p.py - p.ph / 2, box.h, H), z: 1 });
  const go = (to, d = tokens.scene, ease = tokens.travel) => { glide && glide.kill(); glide = gsap.to(at, { ...to, duration: d, ease, onUpdate: draw }); return glide; };

  let press = null, moved = 0;
  const down = (e) => { if (e.button || e.target.closest('button')) return; glide && glide.kill(); if (at.z !== 1) { at.z = 1; } press = { id: e.pointerId, x: e.clientX, y: e.clientY, ax: at.x, ay: at.y, t: performance.now(), vx: 0, vy: 0, lx: e.clientX, ly: e.clientY }; moved = 0; };
  const move = (e) => {
    if (!press || e.pointerId !== press.id) return;
    const dx = e.clientX - press.x, dy = e.clientY - press.y, t = performance.now(), dt = Math.max(1, t - press.t);
    moved = Math.max(moved, Math.hypot(dx, dy));
    if (moved > 5 && !el.hasPointerCapture(press.id)) { el.setPointerCapture(press.id); el.classList.add('is-dragging'); }
    press.vx = press.vx * 0.7 + ((e.clientX - press.lx) / dt) * 300; press.vy = press.vy * 0.7 + ((e.clientY - press.ly) / dt) * 300; press.lx = e.clientX; press.ly = e.clientY; press.t = t;
    at.x = clamp(press.ax + dx, box.w, W); at.y = clamp(press.ay + dy, box.h, H); draw();
  };
  const up = (e) => {
    if (!press || e.pointerId !== press.id) return;
    const k = o.throw ?? 0.32, still = performance.now() - press.t > 80;
    if (moved > 5 && !still) go({ x: clamp(at.x + press.vx * k, box.w, W), y: clamp(at.y + press.vy * k, box.h, H), z: 1 }, 1.1, 'power3.out');
    press = null; el.classList.remove('is-dragging');
  };
  const click = (e) => { if (moved > 5) { e.preventDefault(); e.stopPropagation(); moved = 0; } };
  // The browser scrolls the page towards a thing that is off the table; the table comes back and the thing is brought to it.
  const home = () => { el.scrollLeft = el.scrollTop = 0; el.scrollIntoView({ block: 'nearest', behavior: 'instant' }); };
  const focus = (e) => { const p = put.find((q) => q.n.contains(e.target)); if (p && !press) { home(); requestAnimationFrame(home); go(centre(p), tokens.scene * 0.8); } };
  const key = (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], me = put.find((q) => q.n.contains(document.activeElement));
    if (!d || !me) return;
    const c = (p) => [p.px + p.pw / 2, p.py + p.ph / 2], [mx, my] = c(me);
    let best = null, score = Infinity;
    for (const p of put) { if (p === me) continue; const [x, y] = c(p), along = (x - mx) * d[0] + (y - my) * d[1], off = Math.abs((x - mx) * d[1]) + Math.abs((y - my) * d[0]); if (along <= 4) continue; const s = along + off * 2.2; if (s < score) { score = s; best = p; } }
    const f = best && best.n.querySelector('a, button, [tabindex]');
    if (f) { e.preventDefault(); f.focus({ preventScroll: true }); }
  };
  const sized = () => { if (!live) return; measure(); if (!touch) { at = { ...at, x: clamp(at.x, box.w, W), y: clamp(at.y, box.h, H) }; draw(); } };
  const stopDrag = (e) => e.preventDefault();
  const open = () => {
    live = true; el.classList.add('is-live'); if (touch) el.classList.add('is-touch');
    measure();
    if (touch) { const c = centre(put[0]); el.scrollTo({ left: -c.x, top: -c.y, behavior: 'instant' }); return; }
    at = centre(put[0]); draw();
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('click', click, true); el.addEventListener('focusin', focus); el.addEventListener('keydown', key); plane.addEventListener('dragstart', stopDrag);
  };
  const shut = () => {
    live = false; glide && glide.kill(); el.classList.remove('is-live', 'is-touch', 'is-dragging');
    el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
    el.removeEventListener('click', click, true); el.removeEventListener('focusin', focus); el.removeEventListener('keydown', key); plane.removeEventListener('dragstart', stopDrag);
    plane.removeAttribute('style'); put.forEach((p) => (p.had === null ? p.n.removeAttribute('style') : p.n.setAttribute('style', p.had)));
  };
  const words = listButton && [listButton.textContent, listButton.dataset.ffBack || 'Show on the table'];
  const swap = () => {
    const state = Flip.getState(items);
    live ? shut() : open();
    el.scrollIntoView({ block: live ? 'nearest' : 'start', behavior: 'instant' });
    listButton.setAttribute('aria-pressed', String(!live)); listButton.textContent = words[live ? 0 : 1];
    if (!touch) Flip.from(state, { duration: tokens.scene, ease: tokens.travel, stagger: { amount: 0.18 }, absolute: false, scale: true, onComplete: () => { if (live) draw(); else gsap.set(items, { clearProps: 'transform' }); } });
  };
  if (listButton) { listButton.setAttribute('aria-pressed', 'false'); listButton.addEventListener('click', swap); }
  open();
  const ro = new ResizeObserver(sized); ro.observe(el);
  let io = null;
  if (!touch && o.intro !== false) {
    const z = Math.min(W / box.w, H / box.h, 0.9);
    at = { x: (W - box.w * z) / 2, y: (H - box.h * z) / 2, z }; draw();
    io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); if (live && !press && at.z !== 1) go(centre(put[0]), tokens.scene * 1.7).delay(0.55); } }, { threshold: 0.5 });
    io.observe(el);
  }
  return { destroy() { ro.disconnect(); io && io.disconnect(); shut(); if (listButton) { listButton.removeEventListener('click', swap); listButton.removeAttribute('aria-pressed'); listButton.textContent = words[0]; } } };
}
