// SPDX-License-Identifier: MIT
// waterline: the edge between two sections is a line under tension. The page's
// own scrolling sets it swinging, a hand that crosses it plucks it, and it
// comes to rest straight. The section keeps its place and its size: only the
// two colours change places along the seam.
//   <section data-ff="waterline"> … </section>          a section on a plain ground, after one on another ground
// opts: edge ("top" | "bottom"), reach (px the edge can move, 90), slack (how long it swings, 0..1, 0.5), hang (px it hangs at rest, 0),
//       colour (the section's own background), other (the ground on the other side of the seam; read from the neighbour)
export const meta = {};

export default function mount(el, o, { whileSeen, narrow }) {
  const bottom = o.edge === 'bottom', reach = (o.reach ?? 90) * (narrow() ? 0.6 : 1), slack = o.slack ?? 0.5, hang = o.hang ?? 0, NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path'), dip = document.createElementNS(NS, 'path'), P = 48, y = new Float32Array(P + 1), v = new Float32Array(P + 1);
  svg.setAttribute('class', `ff-wl${bottom ? ' ff-wl-bottom' : ''}`); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('preserveAspectRatio', 'none'); svg.append(path, dip); el.prepend(svg);
  const groundOf = (n) => { for (; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/, 0\)|transparent/.test(c)) return c; } return 'Canvas'; }; el.classList.add('is-live');
  let W = 1, seen = false, raf = 0, last = 0, sy = scrollY, px = null, kick = 0, dead = false;
  const size = () => { W = el.clientWidth || 1; svg.setAttribute('viewBox', `0 ${-reach} ${W} ${reach * 2}`); svg.style.height = `${reach * 2}px`; svg.style[bottom ? 'bottom' : 'top'] = `${-reach}px`; path.style.fill = o.colour || groundOf(el); dip.style.fill = o.other || groundOf((bottom ? el.nextElementSibling : el.previousElementSibling) || el.parentElement); path.style.clipPath = bottom ? `inset(${reach}px 0 0 0)` : `inset(0 0 ${reach}px 0)`; dip.style.clipPath = bottom ? `inset(0 0 ${reach}px 0)` : `inset(${reach}px 0 0 0)`; draw(); };
  const rest = (i) => hang * (1 - (2 * i / P - 1) ** 2);
  const lim = (n) => reach * 0.94 * Math.tanh(n / (reach * 0.94));
  function draw() {
    const at = (i) => [(i / P) * W, lim(y[i] + rest(i))]; let d = `M0 ${at(0)[1].toFixed(1)}`;
    for (let i = 1; i < P; i++) { const a = at(i), b = at(i + 1); d += `Q${a[0].toFixed(1)} ${a[1].toFixed(1)} ${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`; }
    d += `L${W} ${at(P)[1].toFixed(1)}`; path.setAttribute('d', `${d}V${bottom ? -reach : reach}H0Z`); dip.setAttribute('d', `${d}V${bottom ? reach : -reach}H0Z`);
  }
  const step = (now) => {
    raf = 0; const dt = Math.min(0.033, last ? (now - last) / 1000 : 0.016); last = now;
    const moved = scrollY - sy; sy = scrollY; kick += (moved / Math.max(dt, 0.008) - kick) * 0.3;
    const T = 380, K = 14, damp = 0.8 + (1 - slack) * 3, n = 4, h = dt / n, t = now / 1000;
    for (let s = 0; s < n; s++) {
      for (let i = 0; i <= P; i++) {
        const l = y[Math.max(0, i - 1)], r = y[Math.min(P, i + 1)], u = i / P;
        const push = -kick * (0.55 * Math.sin(Math.PI * u) + 0.4 * Math.sin(u * 8.3 + t * 2.1) * Math.sin(u * 3.1 - t));
        v[i] += ((l + r - 2 * y[i]) * T - y[i] * K + push * 5 - v[i] * damp) * h;
      }
      for (let i = 0; i <= P; i++) y[i] += v[i] * h;
    }
    draw();
    let e = Math.abs(kick) * 0.01; for (let i = 0; i <= P; i++) e = Math.max(e, Math.abs(y[i]), Math.abs(v[i]) * 0.05);
    if (seen && !dead && e > 0.15) go(); else last = 0;
  };
  const go = () => { if (!raf && !dead) raf = requestAnimationFrame(step); };
  const onScroll = () => { if (seen) go(); else sy = scrollY; };
  const onMove = (e) => {
    if (!seen) return; const r = el.getBoundingClientRect(), at = (bottom ? r.bottom : r.top), yy = e.clientY - at, xx = (e.clientX - r.left) / W, i = Math.round(Math.min(1, Math.max(0, xx)) * P);
    if (px !== null && Math.abs(yy) < reach) { const vel = Math.max(-60, Math.min(60, e.clientY - px)); for (let k = -5; k <= 5; k++) { const j = i + k; if (j >= 0 && j <= P) v[j] += vel * 9 * Math.exp(-(k * k) / 7) * (1 - Math.abs(yy) / reach); } go(); }
    px = e.clientY;
  };
  const unwatch = whileSeen(svg, (on) => { seen = on; sy = scrollY; if (on) go(); });
  size(); const ro = new ResizeObserver(size); ro.observe(el);
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('pointermove', onMove, { passive: true });
  return { pluck(at = 0.5, by = 60) { const i = Math.round(at * P); for (let k = -6; k <= 6; k++) if (i + k >= 0 && i + k <= P) v[i + k] += by * 9 * Math.exp(-(k * k) / 9); go(); }, destroy() { dead = true; cancelAnimationFrame(raf); unwatch(); ro.disconnect(); removeEventListener('scroll', onScroll); removeEventListener('pointermove', onMove); svg.remove(); el.classList.remove('is-live'); } };
}
