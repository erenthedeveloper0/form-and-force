// SPDX-License-Identifier: MIT
// page-hours: the page has a time of day. Its ground and its ink follow the clock, and a small dial lets one turn it: another
// answer to "light or dark". The photographs do not change, so they begin to glow in the evening.
//   <div data-ff="page-hours"><div data-ff-dial aria-label="Time of day"></div> <output data-ff-time></output> <button type="button" data-ff-now>Back to now</button></div>
// The day is yours: a few moods as [time, ground, ink], mixed by eye out of the subject's own colours, four to six of them.
//   opts: hours ([["05:30","#…","#…"], ["12:00","#…","#…"], ["19:30","#…","#…"], ["23:00","#…","#…"]]), or the same list in window.ffHours.
// Without them a day is made from the page's own ground, ink and accent, which is a beginning and not a design.
//   place ("Europe/Oslo": it is the hour there, not where the visitor sits), step (minutes for one press of a key, 15).
// It writes --ff-ground and --ff-ink on <html> (colour everything from these two, and lines from the ink with color-mix), data-ff-light
// ("day" | "night") beside them, and says "ff:hour" on document with { minute, time, ground, ink }: a word or a price can follow.
// No flash before it runs: this in <head>, after the moods, sets the nearest one at once.
//   <script>(h=>{var d=new Date,m=sessionStorage.ffHour??d.getHours()*60+d.getMinutes(),t=x=>{var p=x[0].split(':');return p[0]*60+ +p[1]},s=h.filter(x=>t(x)<=m).pop()||h[h.length-1],r=document.documentElement.style;r.setProperty('--ff-ground',s[1]);r.setProperty('--ff-ink',s[2])})(window.ffHours=[["05:30","#…","#…"], …])</script>
// The dial is a range input: arrow keys, and spoken as a time. What is set holds for the visit, on every page. No libraries.
// Still, the colours jump. Without script the page keeps the colours of its stylesheet.
export const meta = { runsStill: true };

const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055), unit = (v) => Math.min(1, Math.max(0, v)), DAY = 1440, wrap = (m) => ((m % DAY) + DAY) % DAY;
const hex3 = (h) => { const s = h.replace('#', ''), f = s.length < 6 ? [...s].map((c) => c + c).join('') : s; return [0, 2, 4].map((i) => lin(parseInt(f.slice(i, i + 2), 16) / 255)); };
const lab = ([r, g, b]) => { const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
const rgb = ([L, a, b]) => { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(unit); };
const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], css = (c) => `#${c.map((v) => Math.round(255 * unit(gam(v))).toString(16).padStart(2, '0')).join('')}`, between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const contrast = (a, b) => { const x = lum(typeof a === 'string' ? hex3(a) : a), y = lum(typeof b === 'string' ? hex3(b) : b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const minutes = (t) => { const [h, m] = String(t).split(':'); return +h * 60 + (+m || 0); };
// The moods as a ring of { at, ground, ink } in OKLab.
export function ring(hours) { return hours.map(([t, g, i]) => ({ at: wrap(minutes(t)), g: lab(hex3(g)), i: lab(hex3(i)), dark: lum(hex3(g)) < lum(hex3(i)) })).sort((a, b) => a.at - b.at); }
// Ground and ink at a minute of the day. Between two moods of one kind both are mixed. Where day meets night the ground would pass
// a grey on which neither ink can be read: there the first ink stays as long as it holds 4.6 to 1, then ground and ink step over it.
export function hour(moods, minute) {
  const m = wrap(minute), k = moods.findLastIndex((s) => s.at <= m), a = moods[k < 0 ? moods.length - 1 : k], b = moods[(k + 1) % moods.length], long = wrap(b.at - a.at) || DAY, t = wrap(m - a.at) / long;
  if (a.dark === b.dark) return { ground: css(rgb(between(a.g, b.g, t))), ink: css(rgb(between(a.i, b.i, t))), dark: a.dark };
  const holds = (v, ink) => contrast(rgb(between(a.g, b.g, v)), rgb(ink)) >= 4.6; let lo = 0, hi = 1; while (lo < 0.98 && holds(lo + 0.02, a.i)) lo += 0.02; while (hi > 0.02 && holds(hi - 0.02, b.i)) hi -= 0.02;
  return t < 0.5 ? { ground: css(rgb(between(a.g, b.g, t * 2 * lo))), ink: css(rgb(a.i)), dark: a.dark } : { ground: css(rgb(between(a.g, b.g, hi + (1 - hi) * (t * 2 - 1)))), ink: css(rgb(b.i)), dark: b.dark };
}
// A day out of two or three colours: noon is the page as it is, the evening leans to the accent, the night to the ink.
export function dayOf(ground, ink, accent = ink) {
  const G = lab(hex3(ground)), I = lab(hex3(ink)), C = lab(hex3(accent)), turn = (c, L, chroma) => { const n = Math.hypot(c[1], c[2]); return css(rgb([L, ...(n > 0.012 ? [(c[1] / n) * chroma, (c[2] / n) * chroma] : [0, 0])])); }, day = G[0] > I[0], light = day ? css(rgb(G)) : turn(C, 0.95, 0.012), dark = day ? css(rgb(I)) : turn(G, 0.2, 0.02), warm = Math.min(0.09, Math.hypot(C[1], C[2]));
  return [['05:30', turn(I, 0.74, 0.02), dark], ['08:00', turn(C, 0.93, 0.02), dark], ['12:00', light, dark], ['17:30', turn(C, 0.86, warm * 0.7), dark], ['19:30', turn(C, 0.37, warm * 0.6), turn(C, 0.9, warm * 0.8)], ['23:00', day ? turn(I, 0.25, 0.025) : css(rgb(G)), day ? turn(I, 0.86, 0.02) : css(rgb(I))]];
}

const KEY = 'ffHour', SVG = '<svg viewBox="-50 -50 100 100" aria-hidden="true"><circle r="48.5" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"/><path d="M0-48V-41M48 0H41M0 48V41M-48 0H-41" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"/><circle class="ff-ph-dot" r="5.5" fill="currentColor"/></svg>';
export default function mount(el, o, { still }) {
  const root = document.documentElement, dial = el.querySelector('[data-ff-dial]'), out = el.querySelector('[data-ff-time]'), back = el.querySelector('[data-ff-now]'), page = getComputedStyle(root), plain = (v, d) => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = d; c.fillStyle = (v || '').trim() || d; return /^#/.test(c.fillStyle) ? c.fillStyle : d; };
  const had = ['--ff-ground', '--ff-ink'].map((k) => [k, root.style.getPropertyValue(k)]), hours = o.hours || window.ffHours || dayOf(plain(page.getPropertyValue('--ff-ground'), '#f6f5f2'), plain(page.getPropertyValue('--ff-ink'), '#141414'), plain(page.getPropertyValue('--ff-accent') || page.getPropertyValue('--ff-ink'), '#141414'));
  if (hours.length < 2) throw new Error('needs at least two moods in "hours"'); const moods = ring(hours); for (const [t, g, i] of hours) if (contrast(g, i) < 4.5) console.warn(`ff-kit: page-hours: at ${t} the ink is ${contrast(g, i).toFixed(1)} to 1 on its ground, below 4.5`);
  const clock = () => { if (o.place) try { return minutes(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: o.place }).format()); } catch { /* an unknown place: the visitor's clock */ } const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  let m = clock(), held = false, shown = null, raf = 0, turn = 0; try { const s = sessionStorage.getItem(KEY); if (s !== null && s !== '') { m = +s; held = true; } } catch { /* no storage: it is now */ }
  let input = null, dot = null; if (dial) { dial.insertAdjacentHTML('afterbegin', SVG); dot = dial.querySelector('.ff-ph-dot'); input = Object.assign(document.createElement('input'), { type: 'range', min: 0, max: DAY - 1, step: 1 }); input.setAttribute('aria-label', dial.getAttribute('aria-label') || 'Time of day'); dial.append(input); }
  // The ground goes after the hour quickly; the ink is always the one that can be read better on the ground as it is this moment.
  const paint = () => {
    raf = 0; const h = hour(moods, m), g = lab(hex3(h.ground)); shown = !shown || still ? { g, i: h.ink } : { g: between(shown.g, g, 0.24), i: shown.i }; const near = Math.hypot(...shown.g.map((v, k) => v - g[k])) < 0.003; if (near) shown.g = g;
    const now = rgb(shown.g); if (near || contrast(now, h.ink) >= contrast(now, shown.i)) shown.i = h.ink; root.style.setProperty('--ff-ground', near ? h.ground : css(now)); root.style.setProperty('--ff-ink', shown.i); if (!near) raf = requestAnimationFrame(paint);
  };
  const show = () => {
    const v = wrap(m), h = hour(moods, v), t = `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(Math.floor(v % 60)).padStart(2, '0')}`, a = (v / DAY) * Math.PI * 2 + Math.PI / 2;
    if (dot) { dot.setAttribute('cx', (Math.cos(a) * 34).toFixed(2)); dot.setAttribute('cy', (Math.sin(a) * 34).toFixed(2)); input.value = Math.round(v); input.setAttribute('aria-valuetext', t); }
    if (out) out.textContent = t; if (back) back.hidden = !held; el.classList.toggle('is-turned', held); root.dataset.ffLight = h.dark ? 'night' : 'day'; root.style.colorScheme = h.dark ? 'dark' : 'light';
    document.dispatchEvent(new CustomEvent('ff:hour', { detail: { minute: Math.floor(v), time: t, ground: h.ground, ink: h.ink } })); if (!raf) paint();
  };
  const keep = () => { cancelAnimationFrame(turn); held = true; try { sessionStorage.setItem(KEY, String(Math.round(wrap(m)))); } catch { /* for this page only */ } show(); };
  // Midnight at the foot, noon at the top, as the sun goes.
  let hand = null; const by = (e) => { const b = dial.getBoundingClientRect(); m = wrap(((Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) - Math.PI / 2) / (2 * Math.PI)) * DAY); keep(); };
  const down = (e) => { hand = e.pointerId; dial.setPointerCapture(hand); by(e); input.focus({ preventScroll: true }); e.preventDefault(); }, move = (e) => { if (hand === e.pointerId) by(e); }, up = () => { hand = null; };
  const key = (e) => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 4, PageDown: -4 }[e.key]; if (!d) return; e.preventDefault(); m = wrap(m + d * (o.step ?? 15)); keep(); }, slide = () => { m = +input.value; keep(); };
  const now = () => { const a = wrap(m), d = wrap(clock() - a + DAY / 2) - DAY / 2, t0 = performance.now(); held = false; try { sessionStorage.removeItem(KEY); } catch { /* nothing was kept */ } if (dial && document.activeElement === back) input.focus({ preventScroll: true }); const go = (n) => { const t = still ? 1 : Math.min(1, (n - t0) / 1300); m = a + d * (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2); show(); if (t < 1) turn = requestAnimationFrame(go); }; go(t0); };
  if (dial) { dial.addEventListener('pointerdown', down); dial.addEventListener('pointermove', move); dial.addEventListener('pointerup', up); dial.addEventListener('pointercancel', up); input.addEventListener('keydown', key); input.addEventListener('input', slide); } back && back.addEventListener('click', now);
  const tick = setInterval(() => { if (!held && !document.hidden) { m = clock(); show(); } }, 20000); el.classList.add('is-live'); show();
  return { set(t) { m = typeof t === 'number' ? t : minutes(t); keep(); }, now, get minute() { return wrap(m); }, destroy() {
    clearInterval(tick); cancelAnimationFrame(raf); cancelAnimationFrame(turn); if (dial) { dial.removeEventListener('pointerdown', down); dial.removeEventListener('pointermove', move); dial.removeEventListener('pointerup', up); dial.removeEventListener('pointercancel', up); dial.querySelector('svg').remove(); input.remove(); } back && (back.removeEventListener('click', now), (back.hidden = false));
    el.classList.remove('is-live', 'is-turned'); delete root.dataset.ffLight; root.style.colorScheme = ''; had.forEach(([k, v]) => (v ? root.style.setProperty(k, v) : root.style.removeProperty(k)));
  } };
}
