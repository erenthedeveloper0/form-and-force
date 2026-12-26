import { RATE, sound } from './sounds.js';
import { steel } from './steel.js';

const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)'), $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

/* ---- listening ---- */
let ctx = null, out = null, ear = null, on = false; const playing = {};
const wake = () => { if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0.7; ear = ctx.createAnalyser(); ear.fftSize = 512; out.connect(ear); ear.connect(ctx.destination); } if (ctx.state === 'suspended') ctx.resume(); };
const source = (name, loop) => { const d = sound(name), b = ctx.createBuffer(1, d.length, RATE), s = ctx.createBufferSource(); b.copyToChannel(d, 0); s.buffer = b; s.loop = loop; const g = ctx.createGain(); g.gain.value = loop ? 0 : 0.9; s.connect(g); g.connect(out); s.start(); return { s, g, at: ctx.currentTime }; };
const bar = $('.top'), button = $('.sound'), wave = $('.sound path');
button.addEventListener('click', () => { on = !on; if (on) wake(); button.setAttribute('aria-pressed', on); $('span', button).textContent = on ? 'Sound is on' : 'Sound is off'; if (!on) for (const p of Object.values(playing)) p.g.gain.setTargetAtTime(0, ctx.currentTime, 0.08); });

/* ---- the films, and what they were ---- */
const cues = $$('.cue').map((el, i) => ({ el, i, hold: $('.hold', el), film: $('.film', el), thing: $('.thing', el), name: el.dataset.sound, opens: el.dataset.opens, cut: 1, pulled: 0, t: 0, near: false }));
const LONG = 2.75;   // screens in which one film becomes one thing, the way in of the next one not counted
if (!still.matches) root.classList.add('moves');
for (const c of cues) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'pull'; b.setAttribute('role', 'slider'); b.setAttribute('aria-orientation', 'vertical'); b.setAttribute('aria-valuemin', 0); b.setAttribute('aria-valuemax', 100); b.setAttribute('aria-label', 'How much of the film is left'); b.innerHTML = '<svg viewBox="0 0 20 26" aria-hidden="true"><path d="M4 9l6-6 6 6M4 17l6 6 6-6"/></svg>';
  c.hold.append(b); c.pull = b; let from = null;
  b.addEventListener('pointerdown', (e) => { from = e.clientY - c.cut * innerHeight; b.setPointerCapture(e.pointerId); c.held = true; });
  b.addEventListener('pointermove', (e) => { if (from === null) return; const to = clamp((e.clientY - from) / innerHeight, 0.03, 0.97); c.pulled = to - c.auto; push = Math.min(1, push + Math.abs(to - c.cut) * 4); });
  for (const end of ['pointerup', 'pointercancel']) b.addEventListener(end, () => { from = null; c.held = false; });
  b.addEventListener('keydown', (e) => { const by = { ArrowUp: -0.08, ArrowDown: 0.08, PageUp: -0.3, PageDown: 0.3, Home: -2, End: 2 }[e.key]; if (by === undefined) return; e.preventDefault(); c.pulled = clamp(c.auto + c.pulled + by, 0.03, 0.97) - c.auto; push = Math.min(1, push + 0.4); });
}

// The way one scene opens in the one before is taken from the thing that lies there: the light on the steel, the round of the
// pan, the ribs of the umbrella. They are also what films have always used: a slit, an iris, a fan.
const PAN = { x: 0.508, y: 0.5 }, HUB = { x: 0.862, y: 1.158 };   // where the pan and the hub are, in shares of their pictures
const spot = (c, p) => { const im = $('img', c.thing), W = innerWidth, H = innerHeight, w = im?.naturalWidth || 22, h = im?.naturalHeight || 14, k = Math.max(W / w, H / h); return [W / 2 + (p.x - 0.5) * w * k, H / 2 + (p.y - 0.5) * h * k]; };
const tall = () => innerWidth <= innerHeight;
const SHAPE = {
  slit(k) { const a = 50 - 50 * ease(k), lean = 9 * (1 - k); return `polygon(${a + lean}% 0, ${100 - a + lean}% 0, ${100 - a - lean}% 100%, ${a - lean}% 100%)`; },
  iris(k, c) { const [x, y] = spot(cues[c.i - 1], tall() ? { x: 0.5, y: 0.5 } : PAN), far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)); return `circle(${far * k ** 1.7}px at ${x}px ${y}px)`; },
  fan(k, c) { const [x, y] = spot(cues[c.i - 1], tall() ? { x: 1.7, y: 0.57 } : HUB), r = Math.hypot(innerWidth, innerHeight), half = Math.PI * k ** 1.25, n = 24, at = Math.PI * -0.68; return `polygon(${x}px ${y}px, ${Array.from({ length: n + 1 }, (_, i) => { const a = at - half + (2 * half * i) / n; return `${(x + Math.cos(a) * r * 1.5).toFixed(1)}px ${(y + Math.sin(a) * r * 1.5).toFixed(1)}px`; }).join(', ')})`; },
};

let push = 0, lastY = scrollY, lastT = 0; const N = 96;
function edge(c, cut) {   // the film ends where its sound is
  const d = sound(c.name), W = innerWidth, H = innerHeight, y = cut * H, open = Math.sin(Math.PI * clamp(cut)) ** 0.5, tall = Math.min(H * 0.09, 84) * open * (0.4 + 0.6 * push), step = Math.floor((c.name === 'thunder' ? 0.5 : c.name === 'wings' ? 0.42 : 0.11) * RATE / N), at = Math.floor(c.t * RATE);
  if (cut >= 0.999) return 'none'; if (cut <= 0.001) return 'inset(0 0 100% 0)';
  let s = `polygon(0 0, ${W}px 0`; for (let i = N; i >= 0; i--) { let v = 0; for (let j = 0; j < 4; j++) { const x = d[(at + i * step + ((j * step) >> 2)) % d.length]; if (Math.abs(x) > Math.abs(v)) v = x; } s += `, ${((i / N) * W).toFixed(1)}px ${(y + v * tall).toFixed(1)}px`; } return s + ')';
}

const sheet = steel($('.steel'));
function draw(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016), y = scrollY, H = innerHeight, v = Math.abs(y - lastY) / H; lastT = now; lastY = y;
  push += (Math.min(1, v * 14) - push) * (v * 14 > push ? 0.25 : 1 - Math.exp(-dt * 1.7)); if (cues.some((c) => c.held)) push = Math.max(push, 0.35);
  let loud = null;
  for (const c of cues) {
    const r = c.el.getBoundingClientRect(), p = -r.top / H; c.near = r.top < H && r.bottom > -H * 0.2; if (!c.near) { quiet(c); continue; }
    // p: 0 when this one has filled the screen (the first begins there), LONG when the next one begins to open in it.
    if (c.opens) { const o = p < 0 ? clamp(p + 1) : 1; c.hold.style.clipPath = o >= 1 ? 'none' : SHAPE[c.opens](o, c); c.hold.style.transform = p < 0 ? `translateY(${p * H}px)` : ''; }
    const start = c.i ? 0.3 : 0.12, k = clamp((p - start) / 1.75); c.auto = 1 - (k < 1 ? k + Math.sin(2 * Math.PI * k) * 0.07 : 1); if (!c.held && v > 0.0005) c.pulled *= 1 - Math.min(1, v * 9);
    const cut = clamp(c.auto + c.pulled); c.cut = cut;
    const heard = playing[c.name] && on; c.t = heard ? (ctx.currentTime - playing[c.name].at) : c.t + dt * (0.05 + push * 0.9);
    c.film.style.clipPath = edge(c, cut); const shown = clamp(cut, 0.07, 0.93); c.pull.style.transform = `translateY(${shown * H}px)`; c.pull.setAttribute('aria-valuenow', Math.round(cut * 100)); c.pull.setAttribute('aria-valuetext', `${Math.round(cut * 100)} per cent film, ${Math.round(100 - cut * 100)} per cent what it was`);
    c.film.inert = cut < 0.03; c.thing.inert = cut > 0.97;
    if (p > -0.5 && p < LONG + 0.5) loud = c;
    if (c.i === 0) sheet.draw(now / 1000, push, p);
  }
  for (const c of cues) c === loud ? hear(c) : quiet(c);
  const front = cues.filter((c) => c.near && c.el.getBoundingClientRect().top < H * 0.35).at(-1); bar.classList.toggle('ink', !!front?.el.classList.contains('light') && after.getBoundingClientRect().top > H * 0.5);
  close(H); if (on && ear) { const b = new Uint8Array(44); ear.getByteTimeDomainData(b); wave.setAttribute('d', 'M' + [...b].map((x, i) => `${i} ${(10 + (x - 128) / 9).toFixed(1)}`).join('L')); } else wave.setAttribute('d', 'M0 10h44');
  requestAnimationFrame(draw);
}
const hear = (c) => { if (!on || !ctx) return; const p = (playing[c.name] ||= source(c.name, true)); p.g.gain.setTargetAtTime(0.35 + 0.55 * push, ctx.currentTime, 0.09); };
const quiet = (c) => { const p = playing[c.name]; if (p && ctx && p.g.gain.value > 0.001) p.g.gain.setTargetAtTime(0, ctx.currentTime, 0.12); };

// The last film goes the way films go: the iris closes, and it is dark.
const dark = $('.dark'), after = $('.cues');
function close(H) { const r = after.getBoundingClientRect(), k = clamp(1 - r.top / H); if (k <= 0 || k >= 1) { dark.style.clipPath = ''; dark.style.transform = ''; dark.style.visibility = k <= 0 ? 'hidden' : ''; return; } dark.style.visibility = ''; dark.style.transform = `translateY(${-r.top}px)`; const R = Math.hypot(innerWidth, H) * 0.56, a = R * (1 - k) ** 1.4, x = innerWidth * (tall() ? 0.5 : 0.62), y = H * 0.42; dark.style.clipPath = `path(evenodd, "M0 0H${innerWidth}V${Math.max(H, dark.offsetHeight)}H0ZM${x - a} ${y}a${a} ${a} 0 1 0 ${2 * a} 0a${a} ${a} 0 1 0 ${-2 * a} 0Z")`; }

/* ---- the cue sheet: heard first, told after ---- */
for (const b of $$('[data-cue]')) {   // what a sound looks like, from the sound itself
  const d = sound(b.dataset.cue), n = 150, bin = Math.floor((RATE * 2.6) / n), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); let s = '';
  for (let i = 0; i < n; i++) { let m = 0; for (let j = 0; j < bin; j++) m = Math.max(m, Math.abs(d[i * bin + j] || 0)); const h = Math.max(0.6, m * 48); s += `M${i * 4} ${(50 - h).toFixed(1)}h2v${(2 * h).toFixed(1)}h-2z`; }
  path.setAttribute('d', s); svg.setAttribute('viewBox', '0 0 600 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true'); svg.append(path); b.append(svg);
}
for (const b of $$('[data-cue]')) b.addEventListener('click', () => { wake(); const one = source(b.dataset.cue, false); delete b.dataset.told; clearTimeout(b.later); b.later = setTimeout(() => { b.dataset.told = ''; }, still.matches ? 0 : Math.min(1100, one.s.buffer.duration * 700)); });

fetch('img/credits.json').then((r) => r.json()).then((all) => { $('#credits').innerHTML = all.map((c) => `<a href="${c.landing}">${c.short}</a>, ${c.creator}`).join('; ') + ' (all CC0). The foil and the steel are drawn by this site’s own code.'; }).catch(() => { $('#credits').textContent = 'see img/credits.json.'; });
if (still.matches) { sheet.draw(1.3, 0.2, 0); } else requestAnimationFrame(draw);
still.addEventListener('change', () => location.reload());
