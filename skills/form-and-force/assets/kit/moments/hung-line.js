// SPDX-License-Identifier: MIT
// hung-line: a line of large type hangs across the section like a rope between two
// walls. It has weight: it drops into place, scrolling past sets it swinging, and a
// hand that crosses it carries it along. The letters follow the rope and lean with
// it. Several of them at different heights make a sky of lines.
//   <p data-ff="hung-line">Everything we own is drying outside</p>
// Works on any element that holds one line of text; a link stays a link.
// opts: from, to (where the ends are fixed, 0 top to 1 foot of the host: 0.3, 0.3), sag (0.32 of the host's height),
//       under (false: the words stand on the rope; true: they hang below it), rope (its thickness in px, 2; 0 hides it),
//       fill (share of the width the words take, 0.94), hand (true), wind (0; 0.3 is a breeze that never quite stops).
// Under reduced motion it hangs still.
export const meta = { runsStill: true };

const NS = 'http://www.w3.org/2000/svg', N = 26;
let uid = 0;

export default async function mount(el, o, { still, whileSeen, gone }) {
  if (document.fonts) await document.fonts.ready;
  if (gone()) return { destroy() {} };
  const text = el.textContent.replace(/\s+/g, ' ').trim(), was = el.innerHTML, id = `ff-rope-${++uid}`;
  if (!text) throw new Error('needs a line of text');
  const say = Object.assign(document.createElement('span'), { className: 'ff-said', textContent: text }), svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'ff-rope');
  svg.innerHTML = `<path id="${id}" fill="none" stroke="currentColor"/><text fill="currentColor"><textPath href="#${id}" startOffset="50%" text-anchor="middle"></textPath></text>`;
  svg.querySelector('textPath').textContent = text;
  el.classList.add('is-live'); el.replaceChildren(say, svg);
  const line = svg.firstChild, letters = svg.lastChild, pt = Array.from({ length: N }, () => ({ x: 0, y: 0, ox: 0, oy: 0 }));
  let W = 0, H = 0, step = 1, raf = 0, seen = false, calm = 0, last = null, scrolled = scrollY, t = 0;
  const y0 = o.from ?? 0.3, y1 = o.to ?? 0.3;
  const pin = () => { const a = pt[0], b = pt[N - 1]; a.x = a.ox = -W * 0.02; a.y = a.oy = H * y0; b.x = b.ox = W * 1.02; b.y = b.oy = H * y1; };
  const solve = (n) => { for (let k = 0; k < n; k++) { for (let i = 1; i < N; i++) { const a = pt[i - 1], b = pt[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - step) / d / 2; a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f; } pin(); } };
  const draw = () => {
    let d = `M${pt[0].x.toFixed(1)} ${pt[0].y.toFixed(1)}`;
    for (let i = 0; i < N - 1; i++) { const a = pt[Math.max(0, i - 1)], b = pt[i], c = pt[i + 1], e = pt[Math.min(N - 1, i + 2)]; d += `C${(b.x + (c.x - a.x) / 6).toFixed(1)} ${(b.y + (c.y - a.y) / 6).toFixed(1)} ${(c.x - (e.x - b.x) / 6).toFixed(1)} ${(c.y - (e.y - b.y) / 6).toFixed(1)} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`; }
    line.setAttribute('d', d);
  };
  const forward = (wind) => {
    let e = 0;
    for (let i = 1; i < N - 1; i++) { const p = pt[i], vx = (p.x - p.ox) * 0.985, vy = (p.y - p.oy) * 0.985; p.ox = p.x; p.oy = p.y; p.x += vx + wind * Math.sin(t * 1.3 + i * 0.35) * 0.25; p.y += vy + 0.42 + wind * Math.sin(t * 0.9 + i * 0.5) * 0.2; e += vx * vx + vy * vy; }
    solve(10); return e / N;
  };
  const measure = () => {
    W = el.clientWidth; H = el.clientHeight; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const wide = W * 1.04, sag = H * (o.sag ?? 0.32), run = Math.hypot(wide, H * (y1 - y0)); step = (run * (1 + (8 / 3) * (sag / wide) ** 2)) / (N - 1);   // the length of a shallow hanging line
    pt.forEach((p, i) => { const k = i / (N - 1); p.x = p.ox = -W * 0.02 + wide * k; p.y = p.oy = H * (y0 + (y1 - y0) * k) + 4 * sag * k * (1 - k); });
    pin(); for (let i = 0; i < 90; i++) forward(0);
    const size = 100; letters.style.fontSize = `${size}px`;
    const long = letters.getComputedTextLength() || 1, px = Math.min(H * 0.62, ((o.fill ?? 0.94) * W * size) / long); letters.style.fontSize = `${px}px`;
    line.style.strokeWidth = o.rope ?? 2; letters.setAttribute('dy', o.under ? px * 0.78 + (o.rope ?? 2) : -px * 0.09);
    draw();
  };
  const loop = () => {
    raf = 0; t += 1 / 60; const wind = (o.wind || 0) * (document.documentElement.classList.contains('ff-paused') ? 0 : 1), e = forward(wind); draw();
    calm = e < 0.0006 && !wind ? calm + 1 : 0;
    if (seen && calm < 20) raf = requestAnimationFrame(loop);
  };
  const ask = () => { calm = 0; if (!raf && seen && !still) raf = requestAnimationFrame(loop); };
  measure();
  // It is let go from a tight line the first time it is seen.
  let fresh = !still && el.getBoundingClientRect().top > innerHeight * 0.2;
  if (fresh) { pt.forEach((p, i) => { const k = i / (N - 1); p.y = p.oy = H * (y0 + (y1 - y0) * k); }); draw(); }
  const stop = still ? null : whileSeen(el, (v) => { seen = v; if (v) { scrolled = scrollY; ask(); } });
  const onScroll = () => { const v = Math.max(-34, Math.min(34, scrollY - scrolled)); scrolled = scrollY; if (!seen) return; for (let i = 1; i < N - 1; i++) pt[i].oy += v * 0.16 * Math.sin((Math.PI * i) / (N - 1)); ask(); };
  const onMove = (e) => {
    const r = svg.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, p = last; last = { x, y }; if (!p || !seen) return;
    const reach = Math.max(46, W * 0.05), vx = Math.max(-40, Math.min(40, x - p.x)), vy = Math.max(-40, Math.min(40, y - p.y));
    for (let i = 1; i < N - 1; i++) { const q = pt[i], d = Math.hypot(q.x - x, q.y - y - reach * 0.3); if (d < reach * 1.6) { const f = (1 - d / (reach * 1.6)) * 0.34; q.x += vx * f * 0.4; q.y += vy * f; ask(); } }
  };
  if (!still) { addEventListener('scroll', onScroll, { passive: true }); if (o.hand !== false) addEventListener('pointermove', onMove, { passive: true }); }
  const ro = new ResizeObserver(() => { if (el.clientWidth !== W || el.clientHeight !== H) { measure(); ask(); } }); ro.observe(el);
  return { destroy() { stop && stop(); cancelAnimationFrame(raf); seen = false; ro.disconnect(); removeEventListener('scroll', onScroll); removeEventListener('pointermove', onMove); el.innerHTML = was; el.classList.remove('is-live'); } };
}
