// SPDX-License-Identifier: MIT
// hanging-threads: a photograph does not end at an edge, it goes on as thread.
// Along its lowest line every colour runs straight down, the bands draw
// together into single threads, and those hang to the foot of the section like
// the warp on a loom, in the order in which the place had its colours. The
// words stand in clearings between them. A hand that passes plucks them.
//   <section data-ff="hanging-threads">
//     <img src="…" alt="…" data-ff-picture>            at the top, as wide as the section; the page gives it its height
//     <p data-ff-clear>…</p> …                          words that need a clearing
//   </section>
// opts: every (how far apart, in px, 7), fine (how thick a thread is, in px, 1.1), draw (how soon a band has become a thread, share of the
//       height below the picture, 0.2), fall ("seen": they fall when the picture is seen | "scroll": as far as the reader has come, "seen"), hand (true).
// --ff-t1 to --ff-t5 are set on the section: five colours of that line, for a rule, a link, a ground further down.
// Look at the line first: one that crosses several things is a cloth, one through plain sky is a blind. Still, the threads hang.
import { FINE, imageReady, pixelRatio } from './gl.js';
export const meta = { runsStill: true };

export default async function mount(el, o, { still }) {
  const img = el.querySelector('img[data-ff-picture]') || el.querySelector('img');
  if (!img) throw new Error('needs an <img data-ff-picture>');
  await imageReady(img);
  const c = document.createElement('canvas'); c.className = 'ff-canvas'; c.setAttribute('aria-hidden', 'true');
  const x = c.getContext('2d'), k = pixelRatio(FINE); if (!x) throw new Error('no canvas');
  let W = 0, H = 0, top = 0, threads = [], clear = [], dead = false, raf = 0, last = 0, t0 = 0, len = still ? 1 : 0, awake = 0, visible = true;
  const read = () => {
    const r = el.getBoundingClientRect(), b = img.getBoundingClientRect(), cs = getComputedStyle(img); W = r.width; H = r.height; top = b.bottom - r.top;
    c.width = Math.round(W * k); c.height = Math.max(1, Math.round((H - top + 1) * k)); c.style.cssText = `position:absolute;left:0;top:${top - 1}px;width:${W}px;height:${H - top + 1}px`;
    // The lowest line that is really seen, four pixels of it, one colour to a thread.
    const n = Math.max(12, Math.round(W / (o.every ?? 7))), s = Math.max(b.width / img.naturalWidth, b.height / img.naturalHeight), [px, py] = cs.objectPosition.split(' ').map((p) => (p.endsWith('%') ? parseFloat(p) / 100 : 0.5));
    const sw = b.width / s, sx = (img.naturalWidth - sw) * px, sy = (img.naturalHeight - b.height / s) * py + b.height / s, row = Object.assign(document.createElement('canvas'), { width: n, height: 1 }), y = row.getContext('2d', { willReadFrequently: true });
    y.imageSmoothingQuality = 'high'; const mid = Object.assign(document.createElement('canvas'), { width: n * 4, height: 4 }); const m = mid.getContext('2d'); m.imageSmoothingQuality = 'high'; m.drawImage(img, sx, Math.max(0, sy - 5), sw, 4, 0, 0, n * 4, 4); y.drawImage(mid, 0, 0, n * 4, 4, 0, 0, n, 1);
    const d = y.getImageData(0, 0, n, 1).data; let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, below = H - top;
    threads = Array.from({ length: n }, (_, i) => { const was = threads[i]; return { x: (i + 0.5) * W / n, w: W / n + 0.8, thin: (o.fine ?? 1.1) * (0.7 + 0.6 * rnd()), at: below * (o.draw ?? 0.2) * (0.62 + 0.76 * rnd()), late: rnd() * 0.35, colour: `rgb(${d[i * 4]},${d[i * 4 + 1]},${d[i * 4 + 2]})`, d: was ? was.d : 0, v: 0, y: below * 0.5 }; });
    [0.08, 0.29, 0.5, 0.71, 0.92].forEach((p, i) => el.style.setProperty(`--ff-t${i + 1}`, threads[Math.floor(p * n)].colour));
    clear = [...el.querySelectorAll('[data-ff-clear]')].map((q) => { const a = q.getBoundingClientRect(); return [a.left - r.left - 14, a.top - r.top - top - 12, a.width + 28, a.height + 26]; });
  };
  const paint = () => {
    const below = H - top + 1; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, below);
    for (const t of threads) {
      const p = Math.min(1, Math.max(0, (len * 1.35 - t.late) / 1)), reach = below * p * p; if (reach <= 0) continue;
      const e = Math.min(t.at, Math.max(6, reach)), a = t.w / 2, b = t.thin / 2; x.fillStyle = x.strokeStyle = t.colour;
      x.beginPath(); x.moveTo(t.x - a, 0); x.lineTo(t.x + a, 0); x.bezierCurveTo(t.x + a, e * 0.6, t.x + b, e * 0.6, t.x + b, e); x.lineTo(t.x - b, e); x.bezierCurveTo(t.x - b, e * 0.6, t.x - a, e * 0.6, t.x - a, 0); x.fill();
      if (reach > e) { x.lineWidth = t.thin; x.beginPath(); x.moveTo(t.x, e - 0.5); if (Math.abs(t.d) < 0.05) x.lineTo(t.x, reach); else { const my = Math.min(reach - 1, Math.max(e + 1, t.y)); x.quadraticCurveTo(t.x + t.d * 0.9, e + (my - e) * 0.6, t.x + t.d, my); x.quadraticCurveTo(t.x + t.d * 0.9, my + (reach - my) * 0.4, t.x, reach); } x.stroke(); }
    }
    for (const q of clear) x.clearRect(...q);
  };
  const step = (now) => {
    raf = 0; if (dead || !visible) { last = 0; return; }
    const dt = Math.min(0.032, last ? (now - last) / 1000 : 0.016); last = now;
    if (t0) { len = Math.min(1, (now - t0) / 1900); if (len >= 1) t0 = 0; }
    let moving = !!t0; for (const t of threads) { if (!t.d && !t.v) continue; t.v += (-t.d * 620 - t.v * 5.2) * dt; t.d += t.v * dt; if (Math.abs(t.d) < 0.06 && Math.abs(t.v) < 2) t.d = t.v = 0; else moving = true; }
    paint(); if (moving || now < awake) raf = requestAnimationFrame(step); else last = 0;
  };
  const go = () => { raf ||= requestAnimationFrame(step); };
  // The hand takes along the threads it crosses, a little, and lets them go.
  let hx = null; const onMove = (e) => {
    const r = el.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top - top; if (py < 0 || py > H - top || px < 0 || px > W) { hx = null; return; }
    if (hx !== null && Math.abs(px - hx) > 0.5) { const lo = Math.min(hx, px) - 3, hi = Math.max(hx, px) + 3, way = Math.sign(px - hx), by = Math.min(16, 5 + Math.abs(px - hx) * 0.35); for (const t of threads) if (t.x > lo && t.x < hi) { t.y = Math.max(t.at + 10, py); t.d = way * by; t.v = 0; } go(); }
    hx = px;
  };
  const onScroll = () => { const r = img.getBoundingClientRect(), v = Math.min(1, Math.max(0, (innerHeight * 0.9 - r.bottom) / (innerHeight * 0.75))); if (Math.abs(v - len) < 0.002) return; len = v; go(); };
  el.prepend(c); read(); paint(); el.classList.add('is-live');
  let io = null; const watch = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) go(); }); watch.observe(el);
  if (!still) {
    if (o.fall === 'scroll') { addEventListener('scroll', onScroll, { passive: true }); onScroll(); }
    else { io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); t0 = performance.now(); go(); } }, { rootMargin: '0px 0px -12% 0px' }); io.observe(c); }
    if (o.hand !== false) el.addEventListener('pointermove', onMove, { passive: true });
  }
  let later = 0; const ro = new ResizeObserver(() => { clearTimeout(later); later = setTimeout(() => { if (dead || (Math.abs(el.clientWidth - W) < 1 && Math.abs(el.clientHeight - H) < 1)) return; read(); paint(); }, 120); }); ro.observe(el);
  document.fonts && document.fonts.ready.then(() => { if (!dead) { read(); paint(); } });
  return { progress(v) { len = Math.min(1, Math.max(0, v)); go(); }, probe() { const was = len; len = 1; paint(); return () => { len = was; }; }, destroy() { dead = true; cancelAnimationFrame(raf); io && io.disconnect(); watch.disconnect(); ro.disconnect(); clearTimeout(later); removeEventListener('scroll', onScroll); el.removeEventListener('pointermove', onMove); for (let i = 1; i < 6; i++) el.style.removeProperty(`--ff-t${i}`); c.remove(); el.classList.remove('is-live'); } };
}
