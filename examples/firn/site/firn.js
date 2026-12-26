import { pane } from './window.js';
const $ = (s, r = document) => r.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), two = (n) => String(n).padStart(2, '0');
const tall = innerWidth < innerHeight, PICS = { hill: 'img/hill.webp', soft: 'img/hill-soft.webp', frost: tall ? 'img/frost-tall.webp' : 'img/frost.webp' };

// One day. Prices in cents for a kilowatt hour, hour by hour, and how full of cold the store is when each hour begins.
const PRICE = [9, 6, 3, 1, 0, 2, 8, 17, 24, 21, 14, 9, 6, 5, 8, 14, 23, 34, 41, 37, 28, 21, 15, 11];
const FULL = [.24, .32, .46, .62, .79, .93, 1, .96, .87, .76, .66, .60, .66, .77, .85, .81, .71, .58, .45, .33, .23, .17, .14, .17, .24];
const full = (h) => { const a = Math.floor(h) % 24, f = h - Math.floor(h); return FULL[a] + (FULL[a + 1] - FULL[a]) * f; };

// 1. The window over its sill
const win = $('.window'), range = $('#hour'), bars = $('.bars'), max = Math.max(...PRICE);
bars.innerHTML = PRICE.map((p) => `<i style="--h:${(p / max * 100).toFixed(1)}%"></i>`).join('');
let glass = null, at = 21, want = 21, raf = 0;
const say = (h) => {
  const i = Math.floor(h) % 24, f = full(h), rising = FULL[i + 1] > FULL[i]; win.style.setProperty('--wide', `${(100 + 9 * f).toFixed(2)}%`); win.style.setProperty('--at', h / 24);
  $('.clock').textContent = `${two(i)}:${two(Math.floor((h % 1) * 6) * 10)}`; $('.price').textContent = `${PRICE[i]} ct`; $('.temp').textContent = `−${(20 + 5 * f).toFixed(1)}°`; $('.does').textContent = rising ? 'making cold' : 'living on it';
  [...bars.children].forEach((b, k) => { b.className = k === i ? 'now' : FULL[k + 1] > FULL[k] ? 'on' : ''; }); range.setAttribute('aria-valuetext', `${two(i)}:00, ${PRICE[i]} cents, ${rising ? 'making cold' : 'living on it'}`);
  glass && glass.charge(f);
};
const run = () => { raf = 0; const d = want - at; if (Math.abs(d) < 0.01) { at = want; say(at); return; } at += d * (still ? 1 : 0.09); say(at); raf = requestAnimationFrame(run); };
const to = (h) => { want = clamp(h, 0, 23.99); raf ||= requestAnimationFrame(run); };
range.addEventListener('input', () => { touched = true; to(+range.value); }); let touched = false; say(at);
const night = () => {                                                      // it opens with last night: from nine in the evening, over midnight, to six
  if (still) { at = want = 6; range.value = 6; say(6); return; } const t0 = performance.now(), long = 4600;
  const step = (now) => { if (touched) return; const p = clamp((now - t0) / long), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, h = (21 + e * 9) % 24; at = want = h; range.value = h; say(h); if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
};
pane($('.window canvas'), PICS).then((g) => { glass = g; win.classList.add('is-live'); night(); }).catch(() => night());

// 2. The plan one can try to beat. Room 2 warms by 0.45 degrees an hour and cools by 1.5 while its compressor runs.
const WARM = .45, COLD = 1.95, LOW = -26, HIGH = -18, START = -21, KWH = 310;
const temps = (on) => { const t = [START]; for (let h = 0; h < 24; h++) t.push(+(t[h] + WARM - (on[h] ? COLD : 0)).toFixed(3)); return t; }, euros = (on) => on.reduce((s, v, h) => s + (v ? KWH * PRICE[h] / 100 : 0), 0), fine = (on) => temps(on).every((t) => t >= LOW - 1e-6 && t <= HIGH + 1e-6) && temps(on)[24] <= START + .75;
// Its own answer: of all the days that keep to the limits, the one that costs least.
const best = (() => { let set = new Map([[0, { c: 0, on: [] }]]); for (let h = 0; h < 24; h++) { const next = new Map(); for (const [runs, s] of set) for (const v of [1, 0]) { const n = runs + v, t = START + WARM * (h + 1) - COLD * n; if (t < LOW - 1e-6 || t > HIGH + 1e-6) continue; const c = s.c + (v ? KWH * PRICE[h] / 100 : 0), old = next.get(n); if (!old || c < old.c) next.set(n, { c, on: [...s.on, v] }); } set = next; } return [...set].filter(([n]) => START + WARM * 24 - COLD * n <= START + .75).sort((a, b) => a[1].c - b[1].c)[0][1].on; })();
const usual = Array.from({ length: 24 }, (_, h) => +(h % 4 === 1)); const plan = $('.plan'), cells = $('.cells', plan); let mine = [...usual];
cells.innerHTML = PRICE.map((p, h) => `<button type="button" aria-pressed="false" aria-label="${two(h)}:00, ${p} cents"><b style="--p:${p / max}"></b><span>${two(h)}</span></button>`).join('');
const line = $('.line path.t', plan), dots = $('.line .over', plan), W = 2400, Y = (t) => (HIGH + 2 - t) / 10 * 400;
const paint = () => {
  const t = temps(mine), bad = t.findIndex((v) => v > HIGH || v < LOW), cost = euros(mine), b = euros(best); [...cells.children].forEach((c, h) => c.setAttribute('aria-pressed', !!mine[h]));
  line.setAttribute('d', 'M' + t.map((v, h) => `${h * W / 24} ${Y(Math.max(-28, Math.min(-16, v))).toFixed(1)}`).join('L')); plan.classList.toggle('bad', bad > 0);
  $('.sum').textContent = `€${Math.round(cost)}`; const warm = t[24] > START + .75;
  $('.word').textContent = bad > 0 ? `At ${two(bad % 24)}:00 the room would be at ${String(t[bad].toFixed(1)).replace('-', '−')}°. Firn will not do that.` : warm ? 'The room ends the day warmer than it began. That is borrowing from tomorrow.' : cost <= b + .5 ? 'That is the best this day allows. It is also what Firn does, every day, for every room.' : mine.join() === usual.join() ? 'This is a thermostat: one hour in four, whatever the hour costs.' : `The peas are fine. There is a day that costs €${Math.round(cost - b)} less.`;
};
let paintOn = null; const cell = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY), b = el && el.closest('.cells button'); return b ? [...cells.children].indexOf(b) : -1; };
cells.addEventListener('pointerdown', (e) => { const h = cell(e); if (h < 0) return; paintOn = mine[h] ? 0 : 1; mine[h] = paintOn; cells.moved = true; paint(); });
addEventListener('pointermove', (e) => { if (paintOn === null || e.pointerType === 'touch') return; const h = cell(e); if (h >= 0 && mine[h] !== paintOn) { mine[h] = paintOn; paint(); } }); addEventListener('pointerup', () => { paintOn = null; });
cells.addEventListener('click', (e) => { if (e.detail) return; const h = [...cells.children].indexOf(e.target.closest('button')); if (h >= 0) { mine[h] = mine[h] ? 0 : 1; paint(); } });
const change = (next) => { if (still) { mine = [...next]; paint(); return; } next.forEach((v, h) => setTimeout(() => { mine[h] = v; paint(); }, h * 34)); };
$('.do-firn').addEventListener('click', () => change(best)); $('.do-usual').addEventListener('click', () => change(usual)); paint();

// 3. The last window is frozen over. A hand clears it, and it closes again.
const end = $('.last .pane'), last = $('.last canvas');
new IntersectionObserver((es, io) => {
  if (!es.some((e) => e.isIntersecting)) return; io.disconnect();
  pane(last, { ...PICS, wipe: true }).then((g) => {
    if (!g) return; end.classList.add('is-live'); g.charge(1); let open = 0, tick = 0, prev = null; const shut = () => { tick = 0; open -= .012; g.fade(.018); if (open > 0) tick = requestAnimationFrame(shut); };
    const rub = (x, y) => { g.rub(x, y, tall ? 70 : 40); open = 3; clearTimeout(rub.t); rub.t = setTimeout(() => { tick ||= requestAnimationFrame(shut); }, 1600); };
    end.addEventListener('pointermove', (e) => { const r = last.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; if (prev) { const n = Math.ceil(Math.hypot(x - prev[0], y - prev[1]) * 40); for (let i = 1; i <= n; i++) rub(prev[0] + (x - prev[0]) * i / n, prev[1] + (y - prev[1]) * i / n); } prev = [x, y]; }); end.addEventListener('pointerleave', () => { prev = null; });
    if (still) return; // Somebody has already wiped a place to look out of.
    const wave = (now) => { wave.t ??= now; const p = (now - wave.t) / 1500; if (p > 1) return; rub(.13 + .74 * p, .72 - .16 * p + .07 * Math.sin(p * 13)); requestAnimationFrame(wave); }; new IntersectionObserver((s, o) => { if (s.some((e) => e.isIntersecting)) { o.disconnect(); requestAnimationFrame(wave); } }, { threshold: .6 }).observe(end);
  }).catch(() => null);
}, { rootMargin: '60% 0px' }).observe(end);
