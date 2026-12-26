import { ground } from './ground.js';
const $ = (s) => document.querySelector(s), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const still = matchMedia('(prefers-reduced-motion: reduce)'), root = document.documentElement, canvas = $('#ground');

// ---- what is true: 86 metres of iron between the ears, and a leak 29.9 metres from the hydrant
const LONG = 86, SPEED = 1.23, TRUE_MS = 21.3, far = (ms) => (LONG - SPEED * ms) / 2;
let ms = 0, found = false, wet = 0;

// ---- the two sheets of paint on the road
const sheet = () => { const c = document.createElement('canvas'); c.width = c.height = 2048; return c; };
const place = () => { const A = innerWidth / innerHeight, ear = 0.40 * A; return { A, ear, leak: -ear + (far(TRUE_MS) / LONG) * 2 * ear, guess: -ear + (far(ms) / LONG) * 2 * ear, thick: clamp(0.092 * A, 0.062, 0.135) }; };
const sheets = {
  words() {
    const c = sheet(), x = c.getContext('2d'), lines = ['Something', 'under this', 'street is', 'leaking'], S = 2048; x.fillStyle = '#efece2'; x.textBaseline = 'alphabetic';
    x.font = '800 400px Overpass'; const most = Math.max(...lines.map((l) => x.measureText(l).width)), k = (S * 0.985) / most;
    lines.forEach((l, i) => { x.save(); x.translate(8, S * (0.185 + i * 0.243)); x.scale(k, (S * 0.243) / 400 * 1.0); x.fillText(l, 0, 0); x.restore(); }); return c;
  },
  cross() {
    const { A, leak } = place(), c = sheet(), x = c.getContext('2d'), S = 2048, W = A * 0.98, T = 1.07, X = (leak / W + 0.5) * S, Y = 0.56 * S, upright = A < 1, w = (upright ? 0.30 : 0.27 / W) * S, h = ((upright ? 0.15 : 0.25) / T) * S;                 // the same square on the ground, whatever the screen
    const line = (a, b, wide) => { for (let n = 0; n < 3; n++) { x.lineWidth = wide * (1 - n * 0.18); x.globalAlpha = 0.5; x.beginPath(); x.moveTo(...a); x.quadraticCurveTo((a[0] + b[0]) / 2 + 9 - n * 8, (a[1] + b[1]) / 2 - 7 + n * 6, ...b); x.stroke(); } x.globalAlpha = 1; };
    x.lineCap = 'round'; x.strokeStyle = '#2f8dff'; x.fillStyle = '#2f8dff'; const thick = S * 0.024;
    line([X - w * 0.62, Y - h * 0.62], [X + w * 0.60, Y + h * 0.64], thick * 1.5); line([X + w * 0.64, Y - h * 0.60], [X - w * 0.60, Y + h * 0.62], thick * 1.5);
    x.setLineDash([S * 0.035, S * 0.03]); x.lineWidth = thick * 0.42; x.strokeStyle = '#efece2'; x.strokeRect(X - w, Y - h, w * 2, h * 2); x.setLineDash([]);
    x.save(); x.translate(upright ? X - w : X + w * 1.18, upright ? Y + h + S * 0.16 : Y + h * 0.95); x.scale(1, ((S / T) / (S / W)) * 1.25); x.font = `800 ${Math.round((upright ? 0.17 : 0.15 / W) * S)}px Overpass`; x.fillText('1.42 m', 0, 0); x.restore();
    return c;
  },
};

// ---- the hiss at both ears: the same noise, 21.3 ms apart, each with a little of its own
const N = 850, RATE = N / 170;                                                                 // samples, and samples to a millisecond
const rough = (seed) => { let a = seed; const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; return Array.from({ length: 1400 }, r); };
const swell = (() => { const n = rough(7), lump = rough(21); return Array.from({ length: 1300 }, (_, i) => { let v = 0.05 + 0.11 * n[i]; for (let k = 0; k < 22; k++) { const at = ((k + 0.15 + 0.7 * lump[k]) / 22) * 1300, wide = 7 + lump[k + 40] * 17; v += (0.16 + 0.84 * lump[k + 80] ** 1.6) * Math.exp(-(((i - at) / wide) ** 2)) * (0.72 + 0.28 * n[(i * 3 + k) % 1400]); } return Math.min(1, v * 0.9); }); })();
const own = rough(99), A_ = Array.from({ length: N }, (_, i) => swell[i + 225]), B_ = (i) => { const j = Math.round(i + 225 - TRUE_MS * RATE); return j < 0 || j >= 1300 ? 0 : clamp(swell[j] * 0.94 + (own[(j + 1400) % 1400] - 0.5) * 0.05); };
const alike = (shift) => { let ab = 0, aa = 0, bb = 0, ma = 0, mb = 0, n = 0; for (let i = 0; i < N; i += 2) { ma += A_[i]; mb += B_(i - shift * RATE); n++; } ma /= n; mb /= n; for (let i = 0; i < N; i += 2) { const a = A_[i] - ma, b = B_(i - shift * RATE) - mb; ab += a * b; aa += a * a; bb += b * b; } return ab / Math.sqrt(aa * bb); };   // how much the two are the same noise when the lower one is moved by so many ms
const tried = new Map(), tracks = $('#tracks'), slide = $('.slide');

function drawTracks() {
  const k = Math.min(2, devicePixelRatio || 1), w = tracks.clientWidth, h = tracks.clientHeight; if (!w) return; if (tracks.width !== Math.round(w * k)) { tracks.width = Math.round(w * k); tracks.height = Math.round(h * k); }
  const x = tracks.getContext('2d'), mid = h * 0.42, tall = h * 0.38, step = w > 600 ? 5 : 4; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h);
  for (let px = 0; px < w; px += step) { const i = (px / w) * N, a = A_[Math.floor(i)] || 0, b = B_(i + ms * RATE); x.fillStyle = '#ece9e0'; x.fillRect(px, mid - 1.5 - a * tall, step - 2, a * tall); x.fillStyle = found && Math.abs(ms - TRUE_MS) < 0.05 ? '#5aa6ff' : '#ece9e0'; x.globalAlpha = 0.86; x.fillRect(px, mid + 1.5, step - 2, b * tall); x.globalAlpha = 1; }
  tried.set(Math.round(ms * 2) / 2, Math.max(0, alike(-ms)));                                                                 // the trace of what one has tried: a hill, and one summit
  const all = [...tried].sort((p, q) => p[0] - q[0]); x.strokeStyle = x.fillStyle = '#5aa6ff'; x.lineWidth = 2.5; x.beginPath(); let last = null; for (const [t, v] of all) { const X = w / 2 - (t / 170) * w, Y = h * 0.985 - v * h * 0.17; if (last !== null && t - last < 2.6) x.lineTo(X, Y); else x.moveTo(X, Y); last = t; } x.stroke();
}
function hear(to) {
  ms = clamp(to, -40, 40); if (Math.abs(ms - TRUE_MS) < 0.8) { ms = TRUE_MS; if (!found) { found = true; $('.found').textContent = 'There. 29.9 metres from the hydrant, 1.42 metres down.'; } }
  slide.style.transform = `translateX(${(-ms / 170) * tracks.clientWidth}px)`; slide.setAttribute('aria-valuenow', ms.toFixed(1)); slide.setAttribute('aria-valuetext', `${ms.toFixed(1)} milliseconds later at the valve, ${far(ms).toFixed(1)} metres from the hydrant`);
  $('.ms').textContent = `${ms.toFixed(1).replace('-', '−')} ms`; $('.far').textContent = `${far(ms).toFixed(1)} m from the hydrant`; drawTracks(); wake();
}
let from = 0; slide.addEventListener('pointerdown', (e) => { slide.setPointerCapture(e.pointerId); from = ms + (e.clientX * 170) / tracks.clientWidth; e.preventDefault(); slide.focus({ preventScroll: true }); });
slide.addEventListener('pointermove', (e) => { if (slide.hasPointerCapture(e.pointerId)) hear(from - (e.clientX * 170) / tracks.clientWidth); });
slide.addEventListener('keydown', (e) => { const d = { ArrowLeft: 0.5, ArrowDown: 0.5, ArrowRight: -0.5, ArrowUp: -0.5, PageDown: 5, PageUp: -5 }[e.key]; if (d) { e.preventDefault(); hear(ms + d); } });

// ---- the way down and the way back
const listen = $('#listen'), up = $('#up'), dig = $('#dig'), hold = $('.hold'), out = $('.deep output'), notes = [...document.querySelectorAll('#street p, .note, .ears, #dig h2')];
let draw = null, lamp = null, hand = null, busy = false, last = 0;
const START = -0.93, PIPE_AT = 0.73;
function camera(s) {
  const a = listen.offsetTop / innerHeight, free = up.offsetTop / innerHeight - 1, home = free + 2.35, deep = a + START;                       // down with the page; held at the pipe; then back up to the road
  if (s <= a) return s + START; if (s <= free) return deep;
  if (still.matches) return s < free + 0.7 ? deep : START;
  return mix(deep, START, smooth(free, home, s)) + Math.max(0, s - $('#order').offsetTop / innerHeight + 0.8) * (innerWidth < innerHeight ? 0.95 : 0.42);
}
function quietAt() {                                                                            // the words that are nearest to the middle of the screen, and a dark place under them
  let best = null, near = 1; for (const n of notes) { const r = n.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 / innerHeight - 0.5); if (r.height > 4 && d < near) { near = d; best = r; } }
  if (!best) return [-3, -3, 0.01, 0.01]; return [(best.left + best.width / 2) / innerWidth, 1 - (best.top + best.height / 2) / innerHeight, best.width / 2 / innerWidth, best.height / 2 / innerHeight];
}
let quiet = [-3, -3, 0.01, 0.01];
function frame(t) {
  busy = false; const dt = Math.min(0.05, (t - last) / 1000 || 0.016), H = innerHeight, s = scrollY / H, top = camera(s), P = place(), calm = still.matches; last = t;
  const rest = [mix(-0.04, 0.17, smooth(0.2, 1.1, s)) * P.A + (calm ? 0 : Math.sin(t / 3100) * 0.10 * P.A), 0.40 + (calm ? 0 : Math.sin(t / 2300) * 0.05)], want = hand || rest; lamp ||= want.slice(); const k = calm ? 1 : 1 - Math.exp(-dt * 6); lamp = lamp.map((v, i) => v + (want[i] - v) * k);
  const q = quietAt(), jump = Math.abs(q[1] - quiet[1]) > 0.5; quiet = quiet.map((v, i) => (jump || calm ? q[i] : v + (q[i] - v) * (1 - Math.exp(-dt * 14))));
  wet += ((found ? 1 : 0) - wet) * (calm ? 1 : 1 - Math.exp(-dt * 1.6));
  const free = up.offsetTop / H - 1, close = smooth(free + 0.05, free - 0.22, s); hold.style.opacity = close.toFixed(3); hold.style.visibility = close < 0.02 ? 'hidden' : 'visible';
  const gone = smooth(dig.offsetTop / H + 0.30, dig.offsetTop / H + 0.06, s); dig.style.opacity = gone.toFixed(3); dig.style.visibility = gone < 0.02 ? 'hidden' : 'visible';   // before it would ride over the cross
  out.parentNode.style.opacity = smooth(START + 0.32, START + 0.12, s > free ? top : START).toFixed(2); out.textContent = Math.max(0, (top + PIPE_AT) * 0.3341).toFixed(2);
  draw({ top, now: calm ? 0 : t / 1000, thick: P.thick, found: Math.max(wet, s > free + 0.1 ? 1 : 0), mark: s > free + 0.4 ? 1 : 0, near: smooth(3.0, 3.45, top), lamp: [lamp[0], -(top + lamp[1]), 0], quiet, at: [P.leak, P.guess, P.ear] });
  if (!calm && !document.hidden) wake();
}
function wake() { if (draw && !busy) { busy = true; requestAnimationFrame(frame); } }

async function begin() {
  await document.fonts.load('800 100px Overpass'); const g = await ground(canvas, sheets); draw = g.draw; root.classList.add('digs'); hear(0);
  addEventListener('scroll', wake, { passive: true }); addEventListener('visibilitychange', wake); still.addEventListener('change', wake); let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; g.paint(); } tried.clear(); hear(ms); });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; hand = [(e.clientX - innerWidth / 2) / innerHeight, e.clientY / innerHeight]; wake(); }, { passive: true }); root.addEventListener('pointerleave', () => { hand = null; });
  wake();
}
begin().catch((e) => { console.warn('The ground is not drawn:', e.message); hear(0); });
