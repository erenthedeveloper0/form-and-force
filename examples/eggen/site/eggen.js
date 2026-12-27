// SPDX-License-Identifier: MIT
// The page is a stack of printed sheets, and the only way to the next one is through the one on top. A knife lies on each. Its
// tip draws a line; along that line the sheet is two sheets, each a clipped copy of the print, and they fall. The scroll cuts
// every sheet in the way its knife is made for; a hand on the handle cuts it however it likes.
(() => {
  const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)'), $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), odd = (n) => { const x = Math.sin(n * 127.1 + 3) * 43758.5; return x - Math.floor(x); }, NS = 'http://www.w3.org/2000/svg';
  // Millimetres, as forged: blade, height, and where in the picture the point is that touches the paper.
  const KNIVES = { gyuto: { name: 'gyuto', B: 210, H: 47, tip: [0, 23], tilt: -5 }, nakiri: { name: 'nakiri', B: 165, H: 52, tip: [2, 47], tilt: -4, chop: true }, petty: { name: 'petty', B: 120, H: 28, tip: [0, 15.5], tilt: -9 }, bread: { name: 'bread knife', B: 240, H: 37, tip: [0, 24], tilt: -5, teeth: 9 } }, PAD = 8, GRIP = 141, HOLD = 0.18, DONE = 0.8;
  const stack = $('.stack'), table = $('.table'), all = $$('.sheet'), head = $('header'), order = new Set(); root.classList.add('is-live');
  let W, H, mm, narrow, near = -1, last = 0, awake = false, touched = false;

  all.slice(1).forEach((s) => $('header', s).replaceWith(head.cloneNode(true)));
  const sheets = all.map((el, i) => {
    const s = { i, el, id: el.id, print: $('.print', el), k: KNIVES[el.id], p: 0, seen: 0, user: null, fall: null, free: null, pieces: [] }; el.style.zIndex = 20 - i; const here = $(`nav a[href="#${s.id}"]`, el); here?.setAttribute('aria-current', 'page');
    if (s.k) { s.under = new Image(); s.under.className = 'under'; s.under.alt = ''; s.under.src = `img/${s.id}-shadow.webp`; s.knife = document.createElement('button'); s.knife.type = 'button'; s.knife.className = 'knife'; s.knife.innerHTML = `<img src="img/${s.id}.webp" alt="" draggable="false">`; s.knife.setAttribute('aria-label', `Cut this sheet with the ${s.k.name}`); s.box = document.createElement('div'); s.box.className = 'pieces'; s.box.setAttribute('aria-hidden', 'true'); el.append(s.box, s.under, s.knife); hold(s); }
    return s;
  });
  const crumbs = document.createElement('canvas'), cc = crumbs.getContext('2d'); let bits = []; crumbs.className = 'crumbs'; crumbs.style.zIndex = 40; table.append(crumbs);

  // ---- lines on the paper
  const line = (f, n = 60) => Array.from({ length: n + 1 }, (_, k) => f(k / n)), lengths = (p) => { let d = 0; return p.map((q, k) => (d += k ? Math.hypot(q[0] - p[k - 1][0], q[1] - p[k - 1][1]) : 0)); };
  function own(s) {
    const w = W, h = H; if (s.user) return [s.user.map(([x, y]) => [x * w, y * h])];
    if (s.id === 'gyuto') return [line((t) => [t * w, h * mix(narrow ? 0.42 : 0.47, narrow ? 0.2 : 0.27, t) - Math.sin(t * Math.PI) * h * 0.02])];
    if (s.id === 'nakiri') { const n = narrow ? 6 : 9; return Array.from({ length: n - 1 }, (_, j) => { const x = (w * (j + 1)) / n + (odd(j) - 0.5) * w * 0.022, a = (odd(j + 9) - 0.5) * w * 0.014; return line((t) => [x + a * (t - 0.5), t * h], 2); }); }
    if (s.id === 'petty') return [0.2, 0.3, 0.4, 0.5].map((y, j) => line((t) => [t * w, h * (y + Math.sin(t * 5.2 + j * 0.35) * 0.028 - t * 0.02)]));
    const T = s.k.teeth * mm; return [[0.31, 0.27], [0.51, 0.46]].map(([a, b]) => line((t) => { const x = t * w; return [x, h * mix(a, b, t) + Math.abs(Math.sin((Math.PI * x) / T)) * T * 0.36]; }, Math.ceil((w / T) * 8)));
  }
  // A line moved aside by a gap that is widest where the cut began and closes at the point of the knife.
  function aside(path, len, c, side, wide) { const tip = len.at(-1) * c, out = []; for (let k = 0; k < path.length; k++) { const a = path[Math.max(0, k - 1)], b = path[Math.min(path.length - 1, k + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, g = c <= 0 ? 0 : wide * Math.max(0, 1 - len[k] / tip) ** 0.75, m = g ? side * g : side > 0 ? 0 : 1.4; out.push([path[k][0] - ((b[1] - a[1]) / d) * m, path[k][1] + ((b[0] - a[0]) / d) * m]); }
    for (const k of [0, path.length - 1]) { const [x, y] = path[k]; if (x < 1 || x > W - 1) out[k][0] = x; else out[k][1] = y; } return out; }   // both ends stay on the rim of the sheet
  const perimeter = ([x, y]) => (y <= 0.5 ? x : x >= W - 0.5 ? W + y : y >= H - 0.5 ? W + H + (W - x) : 2 * W + H + (H - y)), CORNER = () => [[W, [W, 0]], [W + H, [W, H]], [2 * W + H, [0, H]], [2 * (W + H), [0, 0]]];
  const walk = (a, b) => { const all2 = 2 * (W + H), from = perimeter(a); let to = perimeter(b); if (to <= from) to += all2; return [...CORNER(), ...CORNER().map(([u, c]) => [u + all2, c])].filter(([u]) => u > from && u < to).map(([, c]) => c); };

  // ---- the pieces: copies of the print, each in a frame of its own size
  function build(s) {
    s.box.textContent = ''; s.paths = own(s); s.len = s.paths.map(lengths); s.v = !!s.k.chop && !s.user && !s.free; s.key = ''; const n = s.paths.length, two = n === 1; s.wide = (narrow ? 9 : 16) * (s.v ? 0.5 : n > 1 ? 0.7 : 1);
    s.pieces = Array.from({ length: n + 1 }, (_, j) => {
      let b = [0, 0, W, H]; if (!two) { const m = s.wide + 2, a = s.paths[j - 1], z = s.paths[j], q = s.v ? 0 : 1; b[q] = a ? Math.floor(Math.min(...a.map((t) => t[q])) - m) : 0; b[q + 2] = z ? Math.ceil(Math.max(...z.map((t) => t[q])) + m) : q ? H : W; }
      const el = document.createElement('div'); el.className = 'piece'; el.style.cssText = `left:${b[0]}px;top:${b[1]}px;width:${b[2] - b[0]}px;height:${b[3] - b[1]}px`; el.innerHTML = '<div class="shade"><div class="clip"></div></div>'; const clip = el.firstChild.firstChild, copy = s.print.cloneNode(true); $$('[id]', copy).forEach((e) => e.removeAttribute('id')); $$('a, button', copy).forEach((e) => (e.tabIndex = -1)); copy.style.cssText = `left:${-b[0]}px;top:${-b[1]}px;width:${W}px;height:${H}px;min-height:0`; clip.append(copy);
      const rim = document.createElementNS(NS, 'svg'); rim.setAttribute('class', 'rim'); rim.innerHTML = '<path/><path/>'; clip.append(rim); s.box.append(el); return { el, clip, b, rim: [...rim.children] };
    }); order.size && marks();
  }
  function shape(s, cuts) {
    const key = cuts.map((c) => c.toFixed(4)).join(); if (key === s.key && !s.free) return; s.key = key; const sg = s.v ? -1 : 1, two = s.paths.length === 1, put = (pc, poly, r0, r1) => { const [x, y] = pc.b, str = (p) => p.map((q) => `${(q[0] - x).toFixed(1)}px ${(q[1] - y).toFixed(1)}px`).join(); pc.clip.style.clipPath = `polygon(${str(poly)})`; [r0, r1].forEach((r, k) => pc.rim[k].setAttribute('d', r?.length > 1 ? `M${r.map((q) => `${(q[0] - x).toFixed(1)} ${(q[1] - y).toFixed(1)}`).join('L')}` : '')); };
    const cutPart = (p, j) => p.filter((_, k) => s.len[j][k] < s.len[j].at(-1) * cuts[j] + 1 && cuts[j] > 0);
    if (two) { const p = s.paths[0], a = p[0], b = p.at(-1), lo = aside(p, s.len[0], cuts[0], 1, s.wide), up = aside(p, s.len[0], cuts[0], -1, s.wide); put(s.pieces[0], [...up.slice().reverse(), ...walk(a, b)], cutPart(up, 0)); put(s.pieces[1], [...lo, ...walk(b, a)], cutPart(lo, 0)); s.low = mass([...p, ...walk(b, a)]) >= mass([...p.slice().reverse(), ...walk(a, b)]) ? 1 : 0; return; }
    s.pieces.forEach((pc, j) => { const A = s.paths[j - 1] && aside(s.paths[j - 1], s.len[j - 1], cuts[j - 1], sg, s.wide), Z = s.paths[j] && aside(s.paths[j], s.len[j], cuts[j], -sg, s.wide), a = A || (s.v ? [[0, 0], [0, H]] : [[0, 0], [W, 0]]), z = Z || (s.v ? [[W, 0], [W, H]] : [[0, H], [W, H]]); put(pc, [...a, ...z.slice().reverse()], A && cutPart(A, j - 1), Z && cutPart(Z, j)); });
  }
  const mass = (poly) => { let a = 0, y = 0; poly.forEach((p, k) => { const q = poly[(k + 1) % poly.length], c = p[0] * q[1] - q[0] * p[1]; a += c; y += (p[1] + q[1]) * c; }); return y / (3 * a || 1); };

  // ---- one sheet at p: 0 whole, 0.8 cut through, 1 gone
  const along = (path, len, c) => { const d = len.at(-1) * c; let k = 1; while (k < len.length - 1 && len[k] < d) k++; const t = (d - len[k - 1]) / (len[k] - len[k - 1] || 1); return [mix(path[k - 1][0], path[k][0], t), mix(path[k - 1][1], path[k][1], t)]; };
  function drop(pc, t, j, s) { if (t <= 0) return (pc.el.style.transform = ''); const g = t * t; if (s.paths.length === 1) { if (j === s.low) pc.el.style.transform = `translate(${g * W * 0.03}px,${g * H * 1.35}px) rotate(${g * 7}deg)`; else { const a = ease(clamp(t / 0.6)) * 13 + clamp((t - 0.6) / 0.4) * 9, f = clamp((t - 0.42) / 0.58) ** 2; pc.el.style.transformOrigin = `${W * 0.985}px 0`; pc.el.style.transform = `translateY(${f * H * 1.7}px) rotate(${-a}deg)`; } return; } if (s.v) { pc.el.style.transformOrigin = '50% 100%'; pc.el.style.transform = `translate(${(odd(j + 4) - 0.6) * g * W * 0.09}px,${g * H * 1.25}px) rotate(${(odd(j) - 0.62) * 26 * t}deg)`; return; } pc.el.style.transformOrigin = '100% 0'; pc.el.style.transform = `translateY(${g * H * 1.5}px) rotate(${-(4 + odd(j + 2) * 9) * t}deg)`; }
  function pose(s, x, y, deg, lift = 0) { const k = s.k, u = 1 + lift * 0.06, ax = (PAD + k.tip[0]) * mm, ay = (PAD + k.tip[1]) * mm; s.at = { x, y, deg }; s.knife.style.transform = `translate(${x}px,${y}px) rotate(${deg}deg) scale(${u}) translate(${-ax}px,${-ay}px)`; const q = s.scale; s.under.style.transform = `translate(${x + 5 + lift * 26}px,${y + 9 + lift * 40}px) rotate(${deg}deg) scale(${u}) translate(${-ax - 26 * q}px,${-ay - 26 * q}px)`; }
  function render(s, p, dt) {
    const cut = p > 0 || s.free; if (cut && !s.pieces.length) build(s); s.el.classList.toggle('is-cut', !!cut); s.box.style.display = cut ? '' : 'none'; if (s.free) return free(s);
    const paths = s.paths || (s.paths = own(s)); s.len ||= paths.map(lengths); const n = paths.length, chop = s.k.chop && !s.user, win = DONE / n, now = Math.min(n - 1, Math.floor(p / win)), q = clamp(p / win - now), cuts = paths.map((_, j) => (j < now ? 1 : j > now ? 0 : chop ? clamp((q - 0.55) / 0.14) : clamp(q / (n > 1 ? 0.8 : 1))));
    if (cut) { shape(s, cuts); s.pieces.forEach((pc, j) => { const from = Math.min(DONE, (j + 1) * win); const t = clamp((p - from) / (1 - DONE)); pc.el.classList.toggle('is-falling', t > 0); drop(pc, t, j, s); }); }
    if (chop) { const X = (j) => (j < 0 ? 0 : paths[j][0][0]), up = Math.sin(clamp(q / 0.55) * Math.PI), out = clamp((p - DONE) / 0.2); pose(s, mix(X(now - 1), X(now), ease(clamp(q / 0.5))) + 5 * mm + (p > 0 ? out * out * W * 0.7 : 0), H * (narrow ? 0.055 : 0.13) - up * H * 0.03, 90, p > 0 ? up + out * 0.6 : 0); return; }
    const c = cuts[now], back = n > 1 && now < n - 1 ? ease(clamp((q - 0.8) / 0.2)) : 0, path = paths[now], saw = s.k.teeth && c > 0 && c < 1 ? Math.sin(p * 240) * 16 : 0, a = along(path, s.len[now], c), f = path[0], t = path.at(-1), slope = (Math.atan2(t[1] - f[1], t[0] - f[0]) * 180) / Math.PI;
    if (back) { const g = paths[now + 1][0]; pose(s, mix(W, g[0], back), mix(a[1], g[1], back), slope + s.k.tilt, Math.sin(back * Math.PI)); } else pose(s, a[0] + saw, a[1] + saw * Math.tan((slope * Math.PI) / 180), slope + s.k.tilt + (s.nudge || 0));
    if (s.k.teeth && c > 0 && c < 1 && Math.abs(p - (s.was || 0)) > 0.0008 && !still.matches) for (let m = 0; m < 3; m++) bits.push({ x: a[0] + Math.random() * 60, y: a[1], vx: (Math.random() - 0.7) * 260, vy: -Math.random() * 260, r: 1.4 + Math.random() * 3.4, c: Math.random() > 0.4 ? '#f6dcae' : '#6d3d14' }); s.was = p;
  }

  const clear = (s) => { s.pieces = []; s.paths = null; s.len = null; s.box.textContent = ''; };

  // ---- by hand: the point trails behind the hand like a cart, and the paper opens behind the point
  function hold(s) {
    const at = (e) => { const r = table.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; let id = null;
    s.knife.addEventListener('pointerdown', (e) => { if (e.button || s.fall !== null) return; touched = true; if (s.p > 0.001) return; id = e.pointerId; s.knife.setPointerCapture(id); const m = at(e), a = s.at, r = Math.max(40, Math.hypot(m[0] - a.x, m[1] - a.y)); s.free = { pts: [[Math.max(0, a.x), clamp(a.y, 0, H)]], tip: [Math.max(0, a.x), clamp(a.y, 0, H)], r, off: a.deg - (Math.atan2(m[1] - a.y, m[0] - a.x) * 180) / Math.PI, deg: a.deg, live: true }; if (s.k.chop) { s.free.pts = [[0, clamp(a.y, 0, H)]]; } s.user = null; clear(s); s.moved = false; wake(); });
    s.knife.addEventListener('pointermove', (e) => {
      const f = s.free; if (!f?.live || e.pointerId !== id) return; const m = at(e), dx = f.tip[0] - m[0], dy = f.tip[1] - m[1], d = Math.hypot(dx, dy) || 1; f.deg = (Math.atan2(-dy, -dx) * 180) / Math.PI + f.off; if (d <= f.r) return wake(); const t = [m[0] + (dx / d) * f.r, m[1] + (dy / d) * f.r]; s.moved = true; f.tip = t; const l = f.pts.at(-1);
      if (Math.hypot(t[0] - l[0], t[1] - l[1]) > 4) { if (t[0] >= W || t[1] <= 0 || t[1] >= H || (t[0] <= 0 && f.pts.length > 6)) { f.pts.push(edgeOf(l, t)); return through(s); } if (t[0] > 0) f.pts.push(t); } wake();
    });
    const up = (e) => { if (e.pointerId !== id) return; id = null; const f = s.free; if (!f?.live) return; f.live = false; if (!s.moved) { s.free = null; clear(s); return cutNow(s); } const len = lengths(f.pts).at(-1); if (len < Math.min(W, H) * 0.16) f.back = true; else f.on = true; wake(); };
    s.knife.addEventListener('pointerup', up); s.knife.addEventListener('pointercancel', up); s.knife.addEventListener('click', (e) => { if (e.detail === 0) cutNow(s); });
  }
  const edgeOf = (a, b) => { const dx = b[0] - a[0] || 1e-6, dy = b[1] - a[1] || 1e-6, t = Math.min(...[(W - a[0]) / dx, -a[0] / dx, (H - a[1]) / dy, -a[1] / dy].filter((v) => v > 0)); return [clamp(a[0] + dx * t, 0, W), clamp(a[1] + dy * t, 0, H)]; };
  function free(s) {
    const f = s.free, l = f.pts.at(-1), r = ((f.deg - s.k.tilt * 0) * Math.PI) / 180, dir = f.pts.length > 5 ? (() => { const a = f.pts.at(-6); return Math.hypot(l[0] - a[0], l[1] - a[1]) > 2 ? [l[0] - a[0], l[1] - a[1]] : [Math.cos(r), Math.sin(r)]; })() : [Math.cos(r), Math.sin(r)], end = edgeOf(l, [l[0] + dir[0], l[1] + dir[1]]), rest = line((t) => [mix(l[0], end[0], t), mix(l[1], end[1], t)], 16).slice(1), path = [...f.pts, ...rest]; if (path.length < 3) return;
    if (s.pieces.length !== 2) { s.user = [[0, 0.5], [1, 0.5]]; build(s); s.user = null; } s.paths = [path]; s.len = [lengths(path)]; s.v = false; const cut = lengths(f.pts).at(-1); shape(s, [clamp(cut / (s.len[0].at(-1) || 1))]); s.pieces.forEach((pc) => (pc.el.style.transform = '')); pose(s, f.tip[0], f.tip[1], f.deg);
  }
  function through(s) { const f = s.free; s.user = f.pts.map(([x, y]) => [x / W, y / H]); s.free = null; clear(s); build(s); s.fall = DONE; drawCuts(); wake(); }
  const cutNow = (s) => { if (s.fall === null && s.p < 1) { s.fall = Math.max(0.001, s.p); wake(); } };

  // ---- the frame
  const L = () => (stack.offsetHeight - innerHeight) / 4, goto = (k, how) => scrollTo({ top: stack.offsetTop + k * L() + 2, behavior: how || (still.matches ? 'instant' : 'smooth') });
  function frame(time) {
    const dt = clamp((time - last) / 1000, 0.001, 0.04); last = time; let busy = false; const at = clamp((scrollY - stack.offsetTop) / L(), 0, 4);
    for (const s of sheets) {
      if (!s.k) continue; const f = clamp(at - s.i), want = still.matches ? (f > 0.5 ? 1 : 0) : clamp((f - HOLD) / (1 - HOLD - 0.02));
      if (s.free && !s.free.live) { const r = s.free; busy = true; if (r.back) { r.pts.splice(-Math.max(1, Math.ceil(r.pts.length * dt * 9))); if (r.pts.length < 2) { s.free = null; clear(s); } else { r.tip = r.pts.at(-1); } } else if (r.on) { const a = r.pts.at(-1), b = r.pts.at(-Math.min(6, r.pts.length)), d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, v = W * 2.1 * dt, t = [a[0] + ((a[0] - b[0]) / d) * v, a[1] + ((a[1] - b[1]) / d) * v]; if (t[0] >= W || t[0] <= 0 || t[1] <= 0 || t[1] >= H) { r.pts.push(edgeOf(a, t)); through(s); } else { r.pts.push(t); r.tip = t; } } }
      if (s.free && want > 0.02) { s.free = null; clear(s); }
      if (s.fall !== null) { busy = true; s.fall = still.matches ? 1 : s.fall + dt * (s.fall < DONE ? 0.62 : 0.24); s.p = s.fall; if (s.fall >= 1) { s.fall = null; s.p = 1; if (at < s.i + 0.99) goto(s.i + 1, 'instant'); } } else { const by = (want - s.p) * (still.matches ? 1 : 1 - Math.exp(-dt * 11)); if (Math.abs(want - s.p) > 0.0004) { s.p += by; busy = true; } else s.p = want; }
      const show = s.p < 1 && (s.i === 0 || sheets[s.i - 1].p > 0 || !!sheets[s.i - 1].free); if (s.p <= 0 && !s.free && s.pieces.length && s.shown > 0) { clear(s); } s.shown = s.p; s.el.classList.toggle('is-near', show); if (show) render(s, s.p, dt);
    }
    const top = sheets.findIndex((s) => !s.k || s.p < 1); sheets.at(-1).el.classList.toggle('is-near', sheets[3].p > 0 || !!sheets[3].free); if (top !== near) { near = top; sheets.forEach((s) => { s.print.inert = s.i !== near; if (s.knife) s.knife.inert = s.i !== near; }); if (near === 4) drawCuts(); nudge(); }
    if (bits.length) { busy = true; const q = crumbs.width / W; cc.setTransform(q, 0, 0, q, 0, 0); cc.clearRect(0, 0, W, H); bits = bits.filter((b) => b.y < H + 10); for (const b of bits) { b.vy += 1700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; cc.fillStyle = b.c; cc.fillRect(b.x, b.y, b.r, b.r * 0.8); } if (!bits.length) cc.clearRect(0, 0, W, H); }
    if (busy || sheets.some((s) => s.free?.live)) requestAnimationFrame(frame); else awake = false;
  }
  const wake = () => { if (!awake) { awake = true; last = performance.now(); requestAnimationFrame(frame); } };
  // Until somebody has taken a knife, the one on top asks for it.
  let ask = 0; function nudge() { clearTimeout(ask); if (still.matches) return; ask = setTimeout(() => { const s = sheets[near]; if (touched || !s?.k || s.p > 0 || s.free) return; const t0 = performance.now(), go = (t) => { const u = (t - t0) / 900; s.nudge = u < 1 && !s.free && s.p === 0 ? -Math.sin(u * Math.PI) * 2.6 : 0; if (s.p === 0 && !s.free) render(s, 0, 0); if (u < 1 && !s.free) requestAnimationFrame(go); else nudge(); }; requestAnimationFrame(go); }, 3200); }

  // ---- what is left of the sheets, on the last one
  function drawCuts() {
    const box = $('.cuts'); box.innerHTML = sheets.slice(0, 4).map((s) => { const st = getComputedStyle(s.el), paper = st.getPropertyValue('--paper'), ink = st.getPropertyValue('--ink'), paths = own(s), u = !!s.user, v = s.k.chop && !u, o = s.print.getBoundingClientRect(), h = $('.word', s.print).getBoundingClientRect().bottom - o.top + H * 0.03, words = $$('.word span', s.print).map((w) => { const r = w.getBoundingClientRect(), f = parseFloat(getComputedStyle(w).fontSize); return `<text x="${r.left - o.left}" y="${r.bottom - o.top - f * 0.02}" font-size="${f}" font-family="Big Shoulders" font-weight="900" letter-spacing="${-0.012 * f}" fill="${ink}">${w.textContent}</text>`; }).join('');
      const polys = paths.length === 1 ? (() => { const p = paths[0], a = p[0], b = p.at(-1); return [[...p.slice().reverse(), ...walk(a, b)], [...p, ...walk(b, a)]]; })() : Array.from({ length: paths.length + 1 }, (_, j) => [...(paths[j - 1] || (v ? [[0, 0], [0, H]] : [[0, 0], [W, 0]])), ...(paths[j] || (v ? [[W, 0], [W, H]] : [[0, H], [W, H]])).slice().reverse()]);
      return `<a href="#${s.id}" aria-label="Back to the ${s.k.name}, cut ${u ? 'by you' : 'for you'}"><svg viewBox="0 0 ${W} ${h}" aria-hidden="true">${polys.map((p, j) => { const m = j - (polys.length - 1) / 2; return `<clipPath id="c${s.id}${j}"><path d="M${p.map((q) => `${q[0].toFixed(0)} ${q[1].toFixed(0)}`).join('L')}Z"/></clipPath><g transform="${v ? `translate(${m * W * 0.012} ${(odd(j) - 0.5) * H * 0.07}) rotate(${(odd(j + 3) - 0.5) * 4} ${W * ((j + 0.5) / polys.length)} ${h / 2})` : `translate(${m * W * 0.02} ${m * H * 0.035}) rotate(${m * 1.6} ${W / 2} ${h / 2})`}"><g clip-path="url(#c${s.id}${j})"><rect width="${W}" height="${h}" fill="${paper}"/>${words}</g></g>`; }).join('')}</svg></a>`; }).join('');
  }

  // ---- the order
  const PRICE = { gyuto: 340, nakiri: 310, petty: 190, bread: 360 }, NAME = { gyuto: 'Gyuto, 210 mm', nakiri: 'Nakiri, 165 mm', petty: 'Petty, 120 mm', bread: 'Bread knife, 240 mm, in March' };
  function marks() { $$('[data-aside]').forEach((b) => { const on = order.has(b.dataset.aside); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Set aside for you' : 'Put one aside'; }); $$('.count').forEach((c) => (c.textContent = order.size ? ` (${order.size})` : '')); }
  function slip() { const l = $('#order .lines'), a = $('#order .send'), list = [...order]; l.innerHTML = list.length ? list.map((k) => `<li><span>${NAME[k]}</span><span>€${PRICE[k]} <button type="button" data-back="${k}" aria-label="Put the ${KNIVES[k].name} back">Put back</button></span></li>`).join('') + (list.length > 1 ? `<li><b>Together</b><b>€${list.reduce((n, k) => n + PRICE[k], 0)}</b></li>` : '') : '<li>Nothing yet. The knives are on the other sheets.</li>'; a.textContent = list.length ? 'Write to Kari to have it sent' : 'kari@eggen.example'; a.href = `mailto:kari@eggen.example${list.length ? `?subject=${encodeURIComponent('Knives set aside')}&body=${encodeURIComponent(list.map((k) => `${NAME[k]}, €${PRICE[k]}`).join('\n'))}` : ''}`; }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-aside], [data-back]'), a = e.target.closest('a[href^="#"]'); if (b) { const k = b.dataset.aside || b.dataset.back; order.has(k) ? order.delete(k) : order.add(k); marks(); slip(); } if (a) { const k = sheets.findIndex((s) => `#${s.id}` === a.getAttribute('href')); if (k >= 0) { e.preventDefault(); goto(k); history.replaceState(null, '', a.hash); } } });

  // ---- sizes: a word is as wide as its sheet
  function fit() {
    W = table.clientWidth; H = table.clientHeight; narrow = W < 760; mm = narrow ? W / 215 : Math.min(W / 452, H / 262); const q = Math.min(2, devicePixelRatio || 1); crumbs.width = W * q; crumbs.height = H * q;
    sheets.forEach((s) => { const w = $('.word', s.print), sp = $$('span', w), pad = parseFloat(getComputedStyle(s.print).paddingLeft), room = W - pad * 2, last5 = !s.k; w.style.cssText = ''; sp.forEach((e) => (e.style.fontSize = '')); if (narrow) { const f = sp.map((e) => { e.style.display = 'inline-block'; const r = (room / e.getBoundingClientRect().width) * parseFloat(getComputedStyle(e).fontSize); e.style.display = ''; return r; }), sum = f.reduce((a, b) => a + b, 0) * 0.82, most = H * (last5 ? 0.3 : 0.55), k = Math.min(1, most / sum); sp.forEach((e, n) => { e.style.fontSize = `${f[n] * k}px`; }); } else { w.style.display = 'inline-block'; w.style.justifySelf = 'start'; const f = parseFloat(getComputedStyle(w).fontSize), full = (room / w.getBoundingClientRect().width) * f; w.style.fontSize = `${Math.min(full, (H * (last5 ? 0.31 : 0.56)) / 0.8)}px`; }
      if (s.k) { const wide = (s.k.B + GRIP + PAD * 2) * mm; s.scale = wide / Math.round((s.k.B + GRIP + 16) * 5.4) * 4; s.knife.style.width = `${wide}px`; s.under.style.width = `${wide + 52 * s.scale}px`; clear(s); s.box.textContent = ''; s.free = null; } });
    drawCuts(); wake();
  }
  addEventListener('scroll', wake, { passive: true }); let rs = 0; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(fit, 120); }); still.addEventListener('change', fit);
  (document.fonts?.ready || Promise.resolve()).then(() => Promise.all(['900 100px "Big Shoulders"', '500 20px Wittgenstein'].map((f) => document.fonts.load(f)))).then(() => { fit(); const k = sheets.findIndex((s) => `#${s.id}` === location.hash); if (k > 0) goto(k, 'instant'); nudge(); });
})();
