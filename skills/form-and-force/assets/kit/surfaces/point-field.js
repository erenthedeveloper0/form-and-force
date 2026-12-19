// SPDX-License-Identifier: MIT
// point-field: a word (a name, a number, a mark) drawn as a field of points
// that gather into it on arrival and scatter from the pointer, springing back.
// Canvas 2D, a few thousand points at most. The real text stays in the page,
// transparent while the field draws it, so it is still read and selected.
//   <h1 data-ff="point-field" data-ff-opts='{"gap":5}'>Lumen</h1>
// opts: gap (px between points; from the type size, 3–8), size (dot px, 0.42 of the gap),
//       radius (pointer, 110), max (points, 6000; past it the grid widens, never truncates).
import { drawText } from './gl.js';
export const meta = { runsStill: true };

export default async function mount(el, o, { still }) {
  if (document.fonts) await document.fonts.ready;
  const cs = getComputedStyle(el);
  const colour = cs.color;
  const canvas = document.createElement('canvas');
  canvas.className = 'ff-canvas'; canvas.setAttribute('aria-hidden', 'true');
  el.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const fs = parseFloat(cs.fontSize) || 100;
  const gap = o.gap ?? Math.min(8, Math.max(3, fs / 44)), size = o.size ?? gap * 0.42, radius = o.radius ?? 110, max = o.max ?? 6000;
  let pts = [], raf = 0, w = 0, h = 0, k = 1, dot = 1, mx = -1e4, my = -1e4, visible = true, settled = false;
  const build = () => {
    const r = el.getBoundingClientRect();
    k = Math.min(devicePixelRatio || 1, 2);
    w = canvas.width = Math.max(1, Math.round(r.width * k)); h = canvas.height = Math.max(1, Math.round(r.height * k));
    if (!w || !h) return;
    // The lines as the browser set them (wrapping, case, spacing and alignment), read before the text goes transparent.
    const data = drawText(el, k).getContext('2d').getImageData(0, 0, w, h).data;
    const ink = (x, y) => data[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] > 128;
    let step = gap * k, n = 0;
    for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) if (ink(x, y)) n++;
    if (n > max) step *= Math.sqrt(n / max) * 1.02;   // too many: a wider grid, not a word cut off at the bottom
    dot = size * k * (step / (gap * k));
    const old = pts;
    pts = [];
    for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) {
      if (!ink(x, y) || pts.length >= max) continue;
      const p = old[pts.length];
      pts.push({ tx: x, ty: y, x: p ? p.x : Math.random() * w, y: p ? p.y : h / 2 + (Math.random() - 0.5) * h * 2, vx: 0, vy: 0 });
    }
    if (still) pts.forEach((p) => { p.x = p.tx; p.y = p.ty; });
  };
  const draw = () => {
    ctx.clearRect(0, 0, w, h); ctx.fillStyle = colour;
    for (const p of pts) ctx.fillRect(p.x - dot / 2, p.y - dot / 2, dot, dot);
  };
  const step = () => {
    raf = 0;
    let energy = 0;
    const R = radius * k;
    for (const p of pts) {
      const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
      if (d2 < R * R) { const d = Math.sqrt(d2) || 1, f = (1 - d / R) * 6; p.vx += (dx / d) * f; p.vy += (dy / d) * f; }
      p.vx += (p.tx - p.x) * 0.06; p.vy += (p.ty - p.y) * 0.06;
      p.vx *= 0.82; p.vy *= 0.82; p.x += p.vx; p.y += p.vy;
      energy += Math.abs(p.vx) + Math.abs(p.vy);
    }
    draw();
    settled = energy < pts.length * 0.01;
    if (visible && !settled) raf = requestAnimationFrame(step);
  };
  const wake = () => { if (!raf && visible && !still) raf = requestAnimationFrame(step); };
  const onMove = (e) => { const r = canvas.getBoundingClientRect(); mx = (e.clientX - r.left) * k; my = (e.clientY - r.top) * k; wake(); };
  const onLeave = () => { mx = my = -1e4; wake(); };
  build();
  const prev = el.style.color;
  el.style.color = 'transparent';
  el.classList.add('is-live');
  if (still) draw(); else wake();
  const ro = new ResizeObserver(() => { build(); still ? draw() : wake(); });
  ro.observe(el);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); });
  io.observe(el);
  if (!still) { el.addEventListener('pointermove', onMove, { passive: true }); el.addEventListener('pointerleave', onLeave); }
  return {
    destroy() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave);
      canvas.remove(); el.style.color = prev; el.classList.remove('is-live');
    },
  };
}
