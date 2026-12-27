// Low Light. What the page does with the hour: the lamp comes on, its two beams go round, six lights blink on the horizon.
// The hour itself, the menu and the form are parts of Form & Force's kit; this file is what was made for this house.
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
let dark = 0; const turned = [];
const light = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
// How much day there is, from the page's own ground: the house is as bright as its sky, and below a certain light the lamp is lit.
const hour = (ground) => { const v = light(ground); dark = 1 - smooth(0.2, 0.44, v); root.style.setProperty('--dark', dark.toFixed(3)); root.style.setProperty('--day', (0.52 + 1.22 * smooth(0.05, 0.85, v)).toFixed(3)); root.style.setProperty('--sat', (0.8 + 0.4 * v).toFixed(2)); root.style.setProperty('--out', (1 - smooth(0.02, 0.3, dark)).toFixed(2)); turned.forEach((f) => f()); };
const hex = (c) => { const m = c.match(/^#([\da-f]{3}|[\da-f]{6})$/i); if (m) return m[1].length === 3 ? `#${[...m[1]].map((x) => x + x).join('')}` : c; const n = (c.match(/[\d.]+/g) || [0, 0, 0]).map(Number); return `#${n.slice(0, 3).map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`; };
document.addEventListener('ff:hour', (e) => hour(hex(e.detail.ground))); hour(hex(getComputedStyle(root).getPropertyValue('--ff-ground').trim()));
// Runs only while it can be seen, and only when there is something to do.
const while_ = (el, draw, wants = () => true) => { let on = false, id = 0; const go = (t) => { id = 0; if (!on || !wants()) return; draw(t / 1000); if (!still) id = requestAnimationFrame(go); }, wake = () => { if (on && !id) id = requestAnimationFrame(go); }; new IntersectionObserver((e) => { on = e[0].isIntersecting; wake(); }).observe(el); turned.push(wake); return wake; };

// The beam. The optic goes round once in fifteen seconds and has two panes close together: two flashes, then dark.
const arrive = $('.arrive');
if (arrive) {
  const [under, over] = $$('canvas', arrive), a = under.getContext('2d'), b = over.getContext('2d'), text = document.createElement('canvas'), t2 = text.getContext('2d'), house = $('.house', arrive), title = $('h1', arrive), GAP = 0.72; let W, H, k, lx, ly, lines, gone = 0;
  const size = () => { const was = arrive.style.getPropertyValue('--gone'); arrive.style.setProperty('--gone', 0); const r = $('.first', arrive).getBoundingClientRect(), q = house.getBoundingClientRect(); W = r.width; H = r.height; k = Math.min(1.5, devicePixelRatio || 1); for (const c of [under, over, text]) { c.width = W * k; c.height = H * k; } lx = q.left - r.left + q.width * 0.8045; ly = q.top - r.top + q.height * 0.178;
    const cs = getComputedStyle(title); lines = $$('span', title).map((s) => { const p = document.createElement('i'); p.style.cssText = 'display:inline-block;width:0;height:0'; s.prepend(p); const m = p.getBoundingClientRect(); p.remove(); return { text: s.textContent, x: m.left - r.left, y: m.bottom - r.top, font: `${cs.fontSize} ${cs.fontFamily}`, gap: cs.letterSpacing }; }); arrive.style.setProperty('--gone', was || 0); };
  const beam = (x, th, gain) => {
    const D = W * 1.5, eye = H * 0.86, h = eye - ly, far = Math.max(W, H) * 2.6, P = (s) => { const q = D / Math.max(D * 0.09, D - s * Math.sin(th)); return [lx + s * Math.cos(th) * q, eye - h * q, q]; }, n = 26, pts = []; let end = 0;
    for (let i = 0; i <= n; i++) { const s = far * (i / n) ** 2; pts.push([...P(s), s]); if (s * Math.sin(th) < D * 0.86) end = i; }
    const [ex, ey] = pts[Math.max(3, end)], g = x.createLinearGradient(lx, ly, ex, ey); g.addColorStop(0, `rgba(255,226,158,${0.95 * gain})`); g.addColorStop(0.3, `rgba(255,222,150,${0.5 * gain})`); g.addColorStop(1, `rgba(255,220,150,${0.1 * gain})`); x.fillStyle = g;
    for (const wide of [1, 0.66, 0.36]) { const L = [], R = []; for (let i = 0; i <= Math.max(3, end); i++) { const [px, py, q, s] = pts[i], [nx, ny] = pts[Math.min(n, i + 1)], [bx, by] = pts[Math.max(0, i - 1)], dx = nx - bx, dy = ny - by, l = Math.hypot(dx, dy) || 1, w = (3 + s * 0.042) * q * wide; L.push([px - (dy / l) * w, py + (dx / l) * w]); R.push([px + (dy / l) * w, py - (dx / l) * w]); } x.globalAlpha = 0.34; x.beginPath(); [...L, ...R.reverse()].forEach(([u, v], i) => (i ? x.lineTo(u, v) : x.moveTo(u, v))); x.closePath(); x.fill(); } x.globalAlpha = 1;
  };
  const draw = (t) => {
    if (!W) size(); const th = still ? Math.PI * 1.02 : (t / 15) * Math.PI * 2 + 2.2, two = [th, th + GAP]; for (const x of [a, b, t2]) { x.setTransform(k, 0, 0, k, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); }
    // The letters are lit exactly where the beam lies on them.
    two.forEach((v) => beam(t2, v, 2.2)); two.forEach((v) => beam(t2, v, 2.2)); t2.globalCompositeOperation = 'destination-in'; const cut = document.createElement('canvas'); cut.width = text.width; cut.height = text.height; const c = cut.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); for (const l of lines) { c.font = l.font; if ('letterSpacing' in c) c.letterSpacing = l.gap; c.fillText(l.text, l.x, l.y - gone * (innerHeight * 0.78 + H * 1.04)); } t2.setTransform(1, 0, 0, 1, 0, 0); t2.drawImage(cut, 0, 0);
    a.globalAlpha = dark; two.forEach((v) => beam(a, v, 0.62)); a.setTransform(1, 0, 0, 1, 0, 0); a.globalAlpha = dark; a.drawImage(text, 0, 0); a.globalAlpha = 1;
    const at = two.map((v) => { const d = Math.atan2(Math.sin(v - Math.PI / 2), Math.cos(v - Math.PI / 2)); return Math.exp(-((d / 0.1) ** 2)); }).reduce((x, y) => x + y, 0), r = (120 + at * 520) * (W < 700 ? 0.6 : 1), g = b.createRadialGradient(lx, ly, 0, lx, ly, r); g.addColorStop(0, `rgba(255,240,205,${(0.8 + 0.2 * Math.min(1, at)) * dark})`); g.addColorStop(0.1, `rgba(255,226,160,${(0.42 + 0.4 * at) * dark})`); g.addColorStop(0.34, `rgba(255,214,140,${(0.12 + 0.24 * at) * dark})`); g.addColorStop(1, 'rgba(255,214,140,0)'); b.fillStyle = g; b.fillRect(lx - r, ly - r, r * 2, r * 2); if (at > 0.02) { b.fillStyle = `rgba(255,220,150,${at * 0.09 * dark})`; b.fillRect(0, 0, W, H); }
  };
  // Scrolled, the camera stays: the house goes down, the sea comes up over it, and the question rises from behind the sea.
  if (!still) {
    arrive.classList.add('pan'); const far = () => arrive.offsetHeight - innerHeight, set = (n, v) => arrive.style.setProperty(n, v.toFixed(4)), move = () => { const s = clamp(scrollY / (far() || 1)); gone = smooth(0, 0.7, s); set('--gone', gone); set('--sea', smooth(0.1, 0.55, s)); set('--say', smooth(0.36, 0.82, s)); };
    addEventListener('scroll', move, { passive: true }); addEventListener('resize', move); move(); $('.coast', arrive).addEventListener('focusin', () => { if (scrollY < far() * 0.9) scrollTo({ top: far(), behavior: 'instant' }); });
  }
  const wake = while_(arrive, draw, () => dark > 0.02 || (a.clearRect(0, 0, 1e4, 1e4), b.clearRect(0, 0, 1e4, 1e4), false)); document.fonts.ready.then(() => { size(); wake(); }); new ResizeObserver(() => { size(); wake(); }).observe(arrive);
}

// The coast: every light keeps its own time. on(t) is one or nothing, softened as a lamp is.
const coast = $('.coast');
if (coast) {
  const flash = (at, long = 0.42) => (t) => { const d = Math.abs(t - at); return 1 - smooth(long * 0.55, long, d); }, sum = (...f) => (t) => Math.min(1, f.reduce((n, g) => n + g(t), 0));
  const RHYTHM = { iso: [4, (t) => 1 - smooth(1.8, 2, t) + smooth(3.85, 4, t)], long: [10, flash(2, 1.5)], us: [15, sum(flash(1), flash(2.7))], quick: [1.2, flash(0.4, 0.4)], dips: [6, (t) => smooth(1.4, 1.6, t)], three: [15, sum(flash(6), flash(7.7), flash(9.4))] }, all = $$('.lights li', coast), out = $('.answer .bynight', coast);
  while_(coast, (t) => all.forEach((li, i) => { const [p, f] = RHYTHM[li.dataset.light]; li.style.setProperty('--on', still ? 1 : f((t + i * 1.3) % p).toFixed(2)); }), () => dark > 0.02);
  all.forEach((li) => $('button', li).addEventListener('click', () => { out.textContent = li.dataset.say; }));
  $('.byday button', coast).addEventListener('click', () => { const d = $('[data-ff-dial] input'); d.value = 22 * 60 + 30; d.dispatchEvent(new Event('input', { bubbles: true })); });
}

// A lens, and the same lens without the glass that only makes it heavy. The curve in every ring is the curve of the whole.
const bench = $('.bench');
if (bench) {
  const input = $('input', bench), out = $('output', bench), svg = $('svg', bench), X = 330, R = 210, T = 170, BACK = 12, F = 40, sag = (y) => T * (1 - (y / R) ** 2);
  const draw = () => {
    const n = +input.value, edge = (i) => R * Math.sqrt(i / n), pts = []; let part = 0, whole = 0;
    for (let i = 0; i < n; i++) { const y0 = edge(i), y1 = edge(i + 1), low = sag(y1); for (let j = 0; j <= 10; j++) { const y = y0 + ((y1 - y0) * j) / 10; pts.push([X + BACK + sag(y) - low, y]); } }
    for (let y = 0.5; y < R; y++) { whole += y * (sag(y) + BACK); let i = 0; while (edge(i + 1) < y) i++; part += y * (sag(y) - sag(edge(i + 1)) + BACK); }
    const right = [...pts].reverse().map(([x, y]) => `${x.toFixed(1)},${(250 - y).toFixed(1)}`).concat(pts.map(([x, y]) => `${x.toFixed(1)},${(250 + y).toFixed(1)}`)), full = Array.from({ length: 41 }, (_, i) => -R + (i * R) / 20).map((y) => `${(X + BACK + sag(y)).toFixed(1)},${250 + y}`), rays = Array.from({ length: 13 }, (_, i) => (i - 6) * 32);
    svg.innerHTML = `${rays.map((y) => `<path class="ray" d="M${F} 250 L${X} ${250 + y} L1000 ${250 + y}"/>`).join('')}${n > 1 ? `<polyline class="ghost" points="${full.join(' ')}"/>` : ''}<polygon class="lens" points="${X},${250 - R} ${right.join(' ')} ${X},${250 + R}"/><circle cx="${F}" cy="250" r="9" fill="var(--lamp)" stroke="var(--ff-ink)" stroke-width="2.5"/>`;
    const kg = Math.round((1900 * part) / whole / 10) * 10; out.textContent = n === 1 ? `One piece of glass, ${kg.toLocaleString('en-GB')} kg. No tower would hold it.` : `${n} rings, ${kg.toLocaleString('en-GB')} kg. The light goes where it went before.`; input.setAttribute('aria-valuetext', out.textContent);
  };
  input.addEventListener('input', draw); draw();
}
