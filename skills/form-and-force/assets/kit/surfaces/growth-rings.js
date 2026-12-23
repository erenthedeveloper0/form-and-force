// SPDX-License-Identifier: MIT
// growth-rings: a run of years drawn as a cross-section. Every year is one ring, as wide as what happened in it, and a
// dry year stays a dry year. The rings are cut as an engraver would: fine lines that close up toward the end of each year.
// The hand (or the arrow keys) goes through the years, and the page says what that one was.
//   <figure data-ff="growth-rings">
//     <div data-ff-face></div> <p data-ff-year aria-live="off">Forty-one years, one ring each.</p>
//     <table><tr data-ff-ring="12"><th scope="row">1984</th><td>12 houses</td></tr> … </table>
//   </figure>
// The table is the page's own and stays the full answer. The first row is the heart. 5 to 120 rows.
// opts: seed (the same number always gives the same tree), wobble (how far from a circle, 0.05), heart ([x, y] of the middle, [0.47, 0.53]),
//       crop (1: the whole disc in its box; 1.6: running off it), label (the slider's name). Colours: --ff-c1 ground, --ff-c2 lines, --ff-c4 the year in hand.
import { palette, pixelRatio } from './gl.js';
export const meta = { runsStill: true, near: true };
const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;

export default function mount(el, o, { still, late }) {
  const face = el.querySelector('[data-ff-face]'), said = el.querySelector('[data-ff-year]'), rows = [...el.querySelectorAll('[data-ff-ring]')], n = rows.length;
  if (!face || n < 5 || n > 120) throw new Error('needs [data-ff-face] and 5 to 120 rows with data-ff-ring');
  const size = rows.map((r) => Math.max(0, +r.dataset.ffRing || 0)), least = Math.max(...size) * 0.05, sum = size.reduce((a, b) => a + Math.max(b, least), 0), out = []; size.reduce((a, b, i) => (out[i] = a + Math.max(b, least) / sum), 0);
  let seed = (o.seed || 7) * 9301 + 49297; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const waves = Array.from({ length: 7 }, (_, k) => [k + 1, rnd() * 6.283, (rnd() * 0.7 + 0.3) / (k + 1.4), rnd() * 0.9]), knot = [rnd() * 6.283, 0.5 + rnd() * 0.3], amp = o.wobble ?? 0.05;
  // the outline of ring r (0..1): it wanders more the further out it lies, and closes round one knot
  const bend = (r, a) => { let v = 0; for (const [k, p, m, d] of waves) v += Math.sin(a * k + p + r * d) * m; const far = Math.atan2(Math.sin(a - knot[0]), Math.cos(a - knot[0])); return r * (1 + v * amp * (0.35 + r)) - 0.05 * Math.exp(-far * far * 26) * Math.exp(-((r - knot[1]) ** 2) * 60); };
  const c = document.createElement('canvas'), g = c.getContext('2d'), range = document.createElement('input'), was = said && said.innerHTML; c.className = 'ff-canvas'; c.setAttribute('aria-hidden', 'true');
  Object.assign(range, { type: 'range', min: 0, max: n - 1, step: 1, value: n - 1, className: 'ff-ring-pick' }); range.setAttribute('aria-label', o.label || 'Go through the years');
  face.prepend(c); face.append(range); el.classList.add('is-live');
  let w = 0, h = 0, k = 1, grown = still || late ? 1 : 0, at = -1, raf = 0, plate = null, inks = palette(el);
  const heart = o.heart || [0.47, 0.53], R = () => Math.min(w, h) * 0.445 * (o.crop || 1), ringPath = (x, r) => { const steps = 40 + Math.round(r * 220), rr = R(); x.beginPath(); for (let i = 0; i <= steps; i++) { const a = (i / steps) * 6.2832, q = bend(r, a) * rr; x[i ? 'lineTo' : 'moveTo'](w * heart[0] + Math.cos(a) * q, h * heart[1] + Math.sin(a) * q * 0.985); } x.closePath(); };
  const cut = (to) => {   // the plate: drawn once, and as far out as the tree has grown
    const p = plate || (plate = document.createElement('canvas')); p.width = c.width; p.height = c.height; const x = p.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.strokeStyle = css(inks[1]); x.lineJoin = 'round';
    for (let i = 0; i < n; i++) { const a = i ? out[i - 1] : 0, b = out[i]; if (a > to) break; const gap = (b - a) * R(), lines = Math.max(1, Math.min(14, Math.round(gap / 3.1)));
      for (let j = 1; j <= lines; j++) { const t = 1 - (1 - j / lines) ** 1.7, r = a + (b - a) * t; if (r > to) break; x.lineWidth = j === lines ? Math.min(2.2, 0.9 + gap * 0.05) : 0.45 + 0.75 * t; x.globalAlpha = j === lines ? 1 : 0.45 + 0.4 * t; ringPath(x, r); x.stroke(); } }
    x.globalAlpha = 1; x.strokeStyle = css(inks[0]); for (const [a, l, wd] of [[knot[0] + 2.2, 0.62, 3.2], [knot[0] + 3.7, 0.34, 2]]) { x.lineWidth = wd; x.beginPath(); for (let i = 0; i <= 14; i++) { const r = l * (i / 14) * Math.min(1, to), q = bend(r, a) * R(), aa = a + Math.sin(i * 1.9) * 0.012; x[i ? 'lineTo' : 'moveTo'](w * heart[0] + Math.cos(aa) * q, h * heart[1] + Math.sin(aa) * q); } x.stroke(); }   // two checks, where it dried
  };
  const draw = () => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); if (plate) g.drawImage(plate, 0, 0); if (at < 0) return;
    g.setTransform(k, 0, 0, k, 0, 0); g.beginPath(); const a = at ? out[at - 1] : 0, b = out[at]; g.save(); ringPath(g, b); g.clip(); g.fillStyle = css(inks[3]); g.globalAlpha = 0.9; ringPath(g, b); g.fill(); g.restore();
    if (a > 0) { g.save(); ringPath(g, a); g.clip(); g.clearRect(0, 0, w, h); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(plate, 0, 0); g.restore(); }
  };
  const tell = (i) => { if (i === at) return; at = i; rows.forEach((r, q) => r.classList.toggle('is-on', q === i)); if (said) { if (i < 0) said.innerHTML = was; else { said.replaceChildren(); [...rows[i].cells || rows[i].children].forEach((d, q) => { const b = document.createElement(q ? 'span' : 'b'); b.textContent = d.textContent; said.append(b, ' '); }); } } if (i >= 0) { range.value = i; range.setAttribute('aria-valuetext', rows[i].textContent.replace(/\s+/g, ' ').trim()); } draw(); };
  const fit = () => { const r = face.getBoundingClientRect(), nk = pixelRatio(); if (Math.round(r.width * nk) === c.width && Math.round(r.height * nk) === c.height) return; w = r.width; h = r.height; k = nk; c.width = Math.round(w * k); c.height = Math.round(h * k); inks = palette(el); cut(grown); draw(); };
  const move = (e) => { if (grown < 1) return; const r = c.getBoundingClientRect(), x = e.clientX - r.x - w * heart[0], y = (e.clientY - r.y - h * heart[1]) / 0.985, a = Math.atan2(y, x), d = Math.hypot(x, y) / R(); let i = 0; while (i < n && bend(out[i], a) < d) i++; tell(i < n ? i : -1); };
  const leave = (e) => { if (e.pointerType === 'mouse' && document.activeElement !== range) tell(-1); }, slide = () => tell(+range.value), blur = () => tell(-1);
  face.addEventListener('pointermove', move, { passive: true }); face.addEventListener('pointerdown', move, { passive: true }); face.addEventListener('pointerleave', leave); range.addEventListener('input', slide); range.addEventListener('focus', slide); range.addEventListener('blur', blur);
  const ro = new ResizeObserver(fit); ro.observe(face); fit();
  const grow = (t0) => { const step = (t) => { const p = Math.min(1, (t - t0) / 1700); grown = 1 - (1 - p) ** 2.2; cut(grown); draw(); raf = p < 1 ? requestAnimationFrame(step) : 0; }; raf = requestAnimationFrame(step); };
  const io = grown < 1 ? new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); grow(performance.now()); } }, { threshold: 0.35 }) : null; io?.observe(face);
  // probe: a check may look before the rings have grown; it sees them whole, and then the drawing as it was
  return { show: tell, probe() { const was = grown; cut(1); draw(); return () => { cut(was); draw(); }; }, destroy() { io?.disconnect(); ro.disconnect(); cancelAnimationFrame(raf); face.removeEventListener('pointermove', move); face.removeEventListener('pointerdown', move); face.removeEventListener('pointerleave', leave); c.remove(); range.remove(); if (said) said.innerHTML = was; rows.forEach((r) => r.classList.remove('is-on')); el.classList.remove('is-live'); } };
}
