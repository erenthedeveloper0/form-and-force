// SPDX-License-Identifier: MIT
// procession: things cut out of their pictures walk one behind the other along
// a path the page has drawn, over the name they belong to. They go a place at
// a time and rest; each follows the one before it a little late, leans into
// the slope and swings when it stops. The hand can pull the line along.
//   <section data-ff="procession" data-ff-opts='{"path":"M-10,18 C25,5 45,45 60,55 S95,90 112,70"}'>
//     <h1>…</h1>                                   whatever stands behind, as the page sets it
//     <ul data-ff-things><li><a href="…"><img src="book.webp" alt="Harbour almanac"></a></li> … </ul>
//   </section>
// The path is SVG path data in percent of the section (0 0 is its top left), and it should begin and end outside it.
// Five to twelve pictures with a transparent ground, lit from one side. Their widths are the page's (li { width }).
// It pauses under the hand, for the focus, off screen and with its button. Under reduced motion, or without script, the
// things stand in a row that scrolls sideways.
// opts: path, gap (between two things, as a share of the path; from their number), step (s for one place, 1.5), rest (s, 0.9; 0 never
//       stops), lean (how much of the slope they take, 0.55), swing (0..1, 0.6), grow (size at the end of the path against its beginning, 1.25),
//       back (true: it walks the other way)
export const meta = { gsap: [] };

export default function mount(el, o, { tokens, whileSeen, narrow }) {
  const list = el.querySelector('[data-ff-things]'), items = list ? [...list.children] : [];
  if (items.length < 3) throw new Error('needs [data-ff-things] with at least three things');
  const N = items.length, d = o.path || 'M-12,16 C18,-2 38,26 50,48 S84,96 112,78', step = o.step ?? 1.5, rest = o.rest ?? 0.9, lean = o.lean ?? 0.55, swing = o.swing ?? 0.6, grow = o.grow ?? 1.25, dir = o.back ? -1 : 1;
  const way = document.createElementNS('http://www.w3.org/2000/svg', 'path'); way.setAttribute('d', d);
  const PTS = 240, raw = [], total = way.getTotalLength(); for (let i = 0; i <= PTS; i++) { const p = way.getPointAtLength((total * i) / PTS); raw.push([p.x / 100, p.y / 100]); }
  let W = 1, H = 1, lens = [0], L = 1, gap = 1, loop = 1;
  const measure = () => {
    W = el.clientWidth; H = el.clientHeight; lens = [0]; for (let i = 1; i <= PTS; i++) lens.push(lens[i - 1] + Math.hypot((raw[i][0] - raw[i - 1][0]) * W, (raw[i][1] - raw[i - 1][1]) * H)); L = lens[PTS];
    // On a small screen fewer things fit on the way: they keep their distance, and the line is longer than the path.
    const widest = Math.max(...items.map((n) => n.offsetWidth)); gap = Math.max(L / N, o.gap ? o.gap * L : 0, widest * 1.02); loop = gap * N;
  };
  const at = (s) => { let a = 0, b = PTS; while (b - a > 1) { const m = (a + b) >> 1; lens[m] <= s ? (a = m) : (b = m); } const f = Math.min(1, Math.max(0, (s - lens[a]) / Math.max(1e-6, lens[b] - lens[a]))), p = raw[a], q = raw[b]; return { x: (p[0] + (q[0] - p[0]) * f) * W, y: (p[1] + (q[1] - p[1]) * f) * H, a: Math.atan2((q[1] - p[1]) * H, (q[0] - p[0]) * W) }; };
  const mod = (v, n) => ((v % n) + n) % n;
  el.classList.add('is-live'); measure();

  // head: how many places the line has gone. Each thing has its own place, speed, lean and swing, and chases the head's.
  const S = { head: 0, from: 0, to: 0, t: 0, wait: 0.2, held: false, throwV: 0, run: false, stop: false, over: false, raf: 0, last: 0 };
  const body = items.map((n, i) => ({ n, i, at: 0, v: 0, ang: 0, va: 0, on: null, z: null }));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const draw = (dt) => {
    for (const b of body) {
      const place = mod(b.i * gap + b.at * gap, loop), p = at(Math.min(L, place)), k = place / L, vis = place < L;
      const want = dt ? (S.head - b.at) : 0;
      if (dt) {
        // The first in the line answers at once, the last is the latest: a spring for each, softer down the line.
        const order = mod(-b.i - Math.floor(b.at) * dir, N) / N, w = 13 - order * 6.5, acc = w * w * want - 2 * w * 0.86 * b.v; b.v += acc * dt; b.at += b.v * dt;
        const pull = -acc * gap * 0.00022 * swing * Math.cos(p.a), g = 52; b.va += (pull * g - g * b.ang - 5.2 * b.va) * dt; b.ang += b.va * dt; b.ang = Math.max(-0.5, Math.min(0.5, b.ang));
      }
      if (vis !== b.on) { b.on = vis; b.n.style.visibility = vis ? '' : 'hidden'; }
      const z = Math.round(k * 100); if (z !== b.z) { b.z = z; b.n.style.zIndex = z; }
      if (vis) b.n.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(p.a * lean + b.ang).toFixed(4)}rad) scale(${(1 + (grow - 1) * k).toFixed(4)})`;
    }
  };
  const tick = (now) => {
    S.raf = 0; const dt = Math.min(0.032, S.last ? (now - S.last) / 1000 : 0.016); S.last = now;
    if (S.held) { /* the hand moves the head */ }
    else if (Math.abs(S.throwV) > 0.05) { S.throwV *= Math.exp(-dt * 2.6); S.head += S.throwV * dt; if (Math.abs(S.throwV) <= 0.05) { S.from = S.head; S.to = Math.round(S.head); S.t = 0.35; S.throwV = 0; } }
    else if (S.t < 1 && S.from !== S.to) { S.t = Math.min(1, S.t + dt / step); S.head = S.from + (S.to - S.from) * ease(S.t); if (S.t >= 1) { S.head = S.from = S.to; S.wait = rest; } }
    else if (S.run && !S.stop && !S.over) { S.wait -= dt; if (S.wait <= 0) { S.from = S.head; S.to = Math.round(S.head) + dir; S.t = 0; } }
    draw(dt); draw(0);
    const still = !S.held && S.from === S.to && !S.throwV && body.every((b) => Math.abs(b.v) < 0.002 && Math.abs(b.ang) + Math.abs(b.va) < 0.002);
    if (S.seen && (!still || (S.run && !S.stop && !S.over))) go(); else S.last = 0;
  };
  const go = () => { if (!S.raf) S.raf = requestAnimationFrame(tick); };
  draw(0);
  const unwatch = whileSeen(el, (v) => { S.seen = v; S.run = v; if (v) go(); });
  const seat = (i) => { const mid = Math.round(((L * 0.5) / gap)), now = Math.round(S.head), off = mod(mid - i - now + N / 2, N) - N / 2; S.from = S.head; S.to = now + off; S.t = 0; S.throwV = 0; S.seen = true; go(); };

  // The hand: along the path's own direction where it was taken hold of.
  let hold = null;
  const down = (e) => { if (e.button) return; const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = 1e9, a = 0; for (let i = 0; i < PTS; i += 4) { const q = Math.hypot(raw[i][0] * W - x, raw[i][1] * H - y); if (q < best) { best = q; a = i; } } const n = raw[Math.min(PTS, a + 4)], m = raw[a], tx = (n[0] - m[0]) * W, ty = (n[1] - m[1]) * H, l = Math.hypot(tx, ty) || 1; hold = { x: e.clientX, y: e.clientY, tx: tx / l, ty: ty / l, head: S.head, far: 0, v: 0, lp: 0, t: performance.now(), id: e.pointerId }; };
  const move = (e) => { if (!hold) return; const dx = e.clientX - hold.x, dy = e.clientY - hold.y; hold.far = Math.max(hold.far, Math.hypot(dx, dy)); if (hold.far < 6) return; if (!S.held) { S.held = true; try { list.setPointerCapture(hold.id); } catch { /* the finger has gone */ } el.classList.add('is-held'); } const p = (dx * hold.tx + (e.pointerType === 'mouse' ? dy * hold.ty : 0)) / gap, now = performance.now(); hold.v += (((p - hold.lp) / Math.max(8, now - hold.t)) * 1000 - hold.v) * 0.4; hold.lp = p; hold.t = now; S.head = hold.head + p; S.throwV = 0; go(); };
  const up = () => { if (!hold) return; const h = hold; hold = null; if (!S.held) return; S.held = false; el.classList.remove('is-held'); S.throwV = performance.now() - h.t > 90 ? 0 : Math.max(-6, Math.min(6, h.v)); if (!S.throwV) { S.from = S.head; S.to = Math.round(S.head); S.t = 0.3; } S.moved = true; setTimeout(() => { S.moved = false; }, 0); go(); };
  const click = (e) => { if (S.moved) { e.preventDefault(); e.stopPropagation(); } };
  const focus = (e) => { const i = items.findIndex((n) => n.contains(e.target)); S.over = true; if (i >= 0 && e.target.matches(':focus-visible')) seat(i); }, blur = () => { S.over = false; S.wait = rest; go(); };
  const enter = (e) => { if (e.pointerType === 'mouse' && e.target.closest('[data-ff-things] > *')) S.over = true; }, leave = (e) => { if (e.pointerType === 'mouse') { S.over = false; go(); } };
  const nodrag = (e) => e.preventDefault();
  for (const [k, f] of [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['focusin', focus], ['focusout', blur], ['pointerover', enter], ['pointerout', leave], ['dragstart', nodrag]]) list.addEventListener(k, f);
  list.addEventListener('click', click, true);
  const btn = Object.assign(document.createElement('button'), { type: 'button', className: 'ff-pause', textContent: 'Pause' }), press = () => { S.stop = !S.stop; btn.textContent = S.stop ? 'Play' : 'Pause'; go(); };
  btn.addEventListener('click', press); el.append(btn);
  const ro = new ResizeObserver(() => { measure(); draw(0); }); ro.observe(el);
  return {
    seat, step: (n = 1) => { S.from = S.head; S.to = Math.round(S.head) + n; S.t = 0; go(); },
    destroy() {
      cancelAnimationFrame(S.raf); S.raf = 1; unwatch(); ro.disconnect(); btn.remove(); el.classList.remove('is-live', 'is-held');
      for (const [k, f] of [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['focusin', focus], ['focusout', blur], ['pointerover', enter], ['pointerout', leave], ['dragstart', nodrag]]) list.removeEventListener(k, f);
      list.removeEventListener('click', click, true); items.forEach((n) => { n.style.transform = n.style.visibility = n.style.zIndex = ''; });
    },
  };
}
