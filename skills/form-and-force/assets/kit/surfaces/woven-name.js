// SPDX-License-Identifier: MIT
// woven-name: a cloth drafted from a word. A weaver's draft has three parts (which thread goes on which shaft, which
// shafts are tied together, in what order they are lifted) and here all three are read from the letters, so every name
// gives its own pattern and always the same one. It is woven row by row as it comes into view. Typing another word weaves that.
//   <div data-ff="woven-name" data-ff-opts='{"word":"Linnea Dahl"}'> <h2>…</h2> <input data-ff-word aria-label="A word to weave"> </div>
// opts: word (else the first heading's text), thread (px, 7), shafts (4 to 16, 8), fill ("host" | "all": behind the whole host, the default).
// Colours: --ff-c1 the warp (upright threads), --ff-c2 the weft (across), --ff-c3 the ground seen between them. Close in tone it is a
// damask that carries type; far apart it is a banner. Text on it needs a plain ground of its own when the two are far apart.
import { palette, pixelRatio } from './gl.js';
export const meta = { runsStill: true, near: true };
const css = (c, m = 1) => `rgb(${c.map((v) => Math.round(Math.max(0, Math.min(1, v * m)) * 255)).join(' ')})`;

// The draft of a word: the letters, walked forth and back, are the threading; the tie-up is a twill bent by the vowels.
export function draft(word, shafts = 8) {
  const code = [...word.normalize('NFKD').toUpperCase()].map((c) => c.charCodeAt(0)).filter((c) => c > 47); if (!code.length) code.push(65);
  const walk = []; let at = 0; for (const c of code) { const to = c % shafts, dir = Math.sign(to - at) || (c % 2 ? 1 : -1), run = Math.abs(to - at) || shafts; for (let i = 0; i < run; i++) { at = (at + dir + shafts) % shafts; walk.push(at); } }
  const point = [...walk, ...walk.slice(1, -1).reverse()], sum = code.reduce((a, c) => (a * 31 + c) % 65521, 7);
  const tie = Array.from({ length: shafts }, (_, t) => Array.from({ length: shafts }, (_, s) => { const d = (s - t + shafts) % shafts; return d === 0 || d === 1 || (d > 2 && d < shafts - 1 && ((sum >> (d % 13)) & 1) === 1); }));
  tie.forEach((row, t) => { if (row.every(Boolean)) row[(t + 2) % shafts] = false; if (!row.includes(true)) row[t] = true; });
  return { threading: point, treadling: point, up: (x, y) => tie[point[y % point.length]][point[x % point.length]] };
}

export default function mount(el, o, { still, late }) {
  const px = Math.max(3, Math.min(24, o.thread || 7)), shafts = Math.max(4, Math.min(16, Math.round(o.shafts || 8))), field = el.querySelector('[data-ff-word]'), c = document.createElement('canvas'), g = c.getContext('2d');
  c.className = 'ff-canvas'; c.setAttribute('aria-hidden', 'true'); el.prepend(c);
  let word = o.word || el.querySelector('h1, h2, h3')?.textContent.trim() || 'cloth', w = 0, h = 0, k = 1, done = still || late ? 1 : 0, raf = 0, pattern = null, kept = null;
  const tile = () => {
    const [warp, weft, gap] = palette(el), d = draft(word, shafts), W = d.threading.length, H = d.treadling.length, t = document.createElement('canvas'), u = Math.max(2, Math.round(px * k)); t.width = Math.min(4096, W * u); t.height = Math.min(4096, H * u);
    const x = t.getContext('2d'), e = Math.max(1, Math.round(u * 0.12)), nx = t.width / u, ny = t.height / u; x.fillStyle = css(gap, 0.92); x.fillRect(0, 0, t.width, t.height);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {   // a thread that lies on top is lit along its middle and dips at both ends
      const up = d.up(i, j), base = up ? warp : weft, X = i * u, Y = j * u, same = up ? [d.up(i, j + H - 1), d.up(i, j + 1)] : [!d.up(i + W - 1, j), !d.up(i + 1, j)];
      x.fillStyle = css(base, 0.9); if (up) x.fillRect(X + e, Y, u - e, u); else x.fillRect(X, Y + e, u, u - e); x.fillStyle = css(base, 1.05); if (up) x.fillRect(X + e * 2, Y, Math.max(1, u - e * 4), u); else x.fillRect(X, Y + e * 2, u, Math.max(1, u - e * 4));
      x.fillStyle = css(base, 0.74); if (!same[0]) up ? x.fillRect(X + e, Y, u - e, e) : x.fillRect(X, Y + e, e, u - e); if (!same[1]) up ? x.fillRect(X + e, Y + u - e, u - e, e) : x.fillRect(X + u - e, Y + e, e, u - e);
    }
    kept = t; pattern = g.createPattern(t, 'repeat');
  };
  const draw = () => {
    g.clearRect(0, 0, c.width, c.height); g.fillStyle = pattern; const u = Math.max(2, Math.round(px * k)), rows = Math.ceil(c.height / u), on = done * rows, whole = Math.floor(on), y = c.height - whole * u; g.save(); g.translate(0, c.height % kept.height); g.fillRect(0, y - (c.height % kept.height), c.width, c.height - y); g.restore();
    if (done < 1) { const [warp, weft] = palette(el), part = on - whole, e = Math.max(1, Math.round(u * 0.12)); g.fillStyle = css(warp, 0.9); g.globalAlpha = 0.5; for (let x = 0; x < c.width; x += u) g.fillRect(x + e, 0, u - e * 2, y); g.globalAlpha = 1; g.fillStyle = css(weft); const len = c.width * part; g.fillRect(whole % 2 ? c.width - len : 0, y - u + e, len, u - e * 2); }   // the warp waits; one weft is on its way
  };
  const fit = (force) => { const r = el.getBoundingClientRect(), nk = pixelRatio(); if (force !== true && Math.round(r.width * nk) === c.width && Math.round(r.height * nk) === c.height) return; w = r.width; h = r.height; k = nk; c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); tile(); draw(); };
  const weave = (ms) => { cancelAnimationFrame(raf); if (still) { done = 1; draw(); return; } const t0 = performance.now(); done = 0; const step = (t) => { const p = Math.min(1, Math.max(0, (t - t0) / ms)); done = p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2; if (p === 1) done = 1; draw(); raf = p < 1 ? requestAnimationFrame(step) : 0; }; raf = requestAnimationFrame(step); };
  let timer = 0; const type = () => { clearTimeout(timer); timer = setTimeout(() => { const v = field.value.trim().slice(0, 40); if (!v || v === word) return; word = v; tile(); weave(1100); el.dispatchEvent(new CustomEvent('ff:woven', { detail: { word } })); }, 350); };
  field?.addEventListener('input', type); const ro = new ResizeObserver(() => fit()); ro.observe(el); el.classList.add('is-live'); fit(true);
  const io = done < 1 ? new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); weave(2200); } }, { threshold: 0.25 }) : null; io?.observe(el);
  return { weave: (v) => { word = v; tile(); weave(1100); }, destroy() { io?.disconnect(); ro.disconnect(); clearTimeout(timer); cancelAnimationFrame(raf); field?.removeEventListener('input', type); c.remove(); el.classList.remove('is-live'); } };
}
