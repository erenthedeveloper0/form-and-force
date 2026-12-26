// SPDX-License-Identifier: MIT
// carved-bar: a loading bar that is the material the name is made of. It grows as the page arrives, thickens into a slab,
// and the name is cut out of it from one end to the other: what is not a letter falls. The mark is what remains.
//   <div data-ff="opening"><span class="wordmark" data-ff-into=".site-head .wordmark"><span data-ff="carved-bar">Tarn &amp; Lintel</span></span></div>
//   <h2 data-ff="carved-bar" data-ff-opts='{"start":"seen"}'>…</h2>                                     or anywhere on a page, by itself
// An <img data-ff-slab> in it is what the slab is made of (stone, wood, steel, a photograph) and runs on through all the
// letters; without one it is the colour of the type.
// opts: start ("held" inside an opening, which gives it progress() and then ready(); "done": already cut, for the place in the
//       page where the name goes and stays; else "seen"), bar (how thick the bar is, as a
//       share of the letters, 0.16), fall (the offcuts fall, true), pace (1).
// For heavy faces and 3 to 16 letters, on one line or a few; a thin face leaves nothing to stand on. The words stay in the
// page. Still, or without script, they are simply there.
import { FINE, imageReady, pixelRatio, textLines, tween } from './gl.js';
export const meta = {};

const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), sine = (t) => 0.5 - Math.cos(Math.PI * t) / 2;
const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.ceil(w)), height: Math.max(1, Math.ceil(h)) });

export default async function mount(el, o, { whileSeen }) {
  const pic = el.querySelector('img[data-ff-slab]'); if (pic) await imageReady(pic).catch(() => null);
  if (document.fonts) await document.fonts.ready;
  const start = o.start ?? (el.closest('[data-ff="opening"]') ? 'held' : 'seen'), thin = o.bar ?? 0.16, pace = o.pace ?? 1;
  const layer = document.createElement('canvas'); layer.className = 'ff-cb-layer'; layer.setAttribute('aria-hidden', 'true'); const x = layer.getContext('2d');
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative'; el.append(layer); el.classList.add('is-live');
  const S = { bar: 0, thick: 0, cut: 0 }; let g = null, over = false, raf = 0, seen = null, runs = [];

  // Everything is made once from the words as they stand: the material, the letters in it, and what is cut away, in pieces.
  function make() {
    const box = el.getBoundingClientRect(), t = textLines(el), k = Math.min(pixelRatio(FINE), 2600 / Math.max(1, box.width)), m = sheet(4, 4).getContext('2d'); m.font = t.font; if ('letterSpacing' in m) m.letterSpacing = `${t.spacing}px`;
    const lines = t.lines.map((l) => { const b = m.measureText(l.text); return { ...l, top: l.baseline - b.actualBoundingBoxAscent, foot: l.baseline + b.actualBoundingBoxDescent, left: l.x - b.actualBoundingBoxLeft, right: l.x + b.actualBoundingBoxRight }; });
    const L = Math.min(...lines.map((l) => l.left)), R = Math.max(...lines.map((l) => l.right)), T = Math.min(...lines.map((l) => l.top)), B = Math.max(...lines.map((l) => l.foot)), w = R - L, h = B - T, down = o.fall === false ? 8 : Math.min(innerHeight, Math.max(h, innerHeight - box.top - T));
    const stone = sheet(w * k, h * k), s = stone.getContext('2d'); s.fillStyle = t.colour; s.fillRect(0, 0, stone.width, stone.height);
    if (pic && pic.naturalWidth) { const f = Math.max(stone.width / pic.naturalWidth, stone.height / pic.naturalHeight); s.drawImage(pic, (stone.width - pic.naturalWidth * f) / 2, (stone.height - pic.naturalHeight * f) / 2, pic.naturalWidth * f, pic.naturalHeight * f); }
    const write = (c) => { c.save(); c.scale(k, k); c.translate(-L, -T); c.font = t.font; if ('letterSpacing' in c) c.letterSpacing = `${t.spacing}px`; c.fillStyle = '#000'; for (const l of lines) c.fillText(l.text, l.x, l.baseline); c.restore(); };
    const letters = sheet(w * k, h * k), a = letters.getContext('2d'); write(a); a.globalCompositeOperation = 'source-in'; a.drawImage(stone, 0, 0);
    const waste = sheet(w * k, h * k), b = waste.getContext('2d'); for (const l of lines) { b.save(); b.beginPath(); b.rect((l.left - L) * k, (l.top - T) * k, (l.right - l.left) * k, (l.foot - l.top) * k); b.clip(); b.drawImage(stone, 0, 0); b.restore(); } b.globalCompositeOperation = 'destination-out'; write(b);
    // The pieces that hang together, found on a small copy; a long one (over small letters) breaks above the middle of each letter.
    const q = Math.min(1, 360 / waste.width, 150 / waste.height * lines.length), sw = Math.max(2, Math.round(waste.width * q)), sh = Math.max(2, Math.round(waste.height * q)), small = sheet(sw, sh).getContext('2d', { willReadFrequently: true }); small.drawImage(waste, 0, 0, sw, sh);
    const d = small.getImageData(0, 0, sw, sh).data, cell = new Int16Array(sw * sh); lines.forEach((l, i) => { const mids = []; let run = ''; for (const ch of l.text) { const at = m.measureText(run).width, wide = m.measureText(ch).width; mids.push((l.x + at + wide / 2 - L) * k * q); run += ch; } const y0 = Math.floor((l.top - T) * k * q), y1 = Math.ceil((l.foot - T) * k * q); for (let y = Math.max(0, y0); y < Math.min(sh, y1); y++) for (let c = 0; c < sw; c++) { let n = 0; while (n < mids.length && c > mids[n]) n++; cell[y * sw + c] = i * 100 + n; } });
    const mark = (split) => { const id = new Int32Array(sw * sh), all = [], st = []; for (let i = 0; i < id.length; i++) { if (id[i] || d[i * 4 + 3] < 110) continue; const p = { n: all.length + 1, x0: sw, x1: 0, y0: sh, y1: 0, size: 0, cells: new Set() }; all.push(p); st.push(i); id[i] = p.n; while (st.length) { const j = st.pop(), px = j % sw, py = (j / sw) | 0; p.size++; p.cells.add(cell[j]); p.x0 = Math.min(p.x0, px); p.x1 = Math.max(p.x1, px); p.y0 = Math.min(p.y0, py); p.y1 = Math.max(p.y1, py); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const cx = px + u, cy = py + v, e = cy * sw + cx; if (cx >= 0 && cy >= 0 && cx < sw && cy < sh && !id[e] && d[e * 4 + 3] >= 110 && (!split || cell[e] === cell[j])) { id[e] = p.n; st.push(e); } } } } return { id, all }; };
    const one = mark(false), wide = sw / Math.max(...lines.map((l) => l.text.length)), got = one.all.some((p) => p.x1 - p.x0 > wide * 1.9) ? mark(true) : one, pieces = [];
    for (const p of got.all) { if (p.size < 5) continue; const f = 1 / q, X = Math.max(0, Math.floor((p.x0 - 2) * f)), Y = Math.max(0, Math.floor((p.y0 - 2) * f)), PW = Math.min(waste.width, Math.ceil((p.x1 + 3) * f)) - X, PH = Math.min(waste.height, Math.ceil((p.y1 + 3) * f)) - Y;
      const mask = sheet(sw, sh), mc = mask.getContext('2d'), im = mc.createImageData(sw, sh); for (let i = 0; i < got.id.length; i++) { const c = i % sw; if (got.id[i] === p.n || (c && got.id[i - 1] === p.n) || (c < sw - 1 && got.id[i + 1] === p.n) || got.id[i - sw] === p.n || got.id[i + sw] === p.n) im.data[i * 4 + 3] = 255; } mc.putImageData(im, 0, 0);
      const c = sheet(PW, PH), cc = c.getContext('2d'); cc.drawImage(mask, -X, -Y, waste.width, waste.height); cc.globalCompositeOperation = 'source-in'; cc.drawImage(waste, -X, -Y); const r = Math.sin(p.n * 91.7) * 0.5;
      pieces.push({ c, x: X, y: Y, w: PW, h: PH, at: (X + PW * 0.5) / waste.width, born: 0, spin: r * 1.6, drift: r * 60 * k }); }
    const pad = 30, room = Math.max(w + pad, Math.min(w + pad * 2, document.documentElement.clientWidth - box.left - L + pad)); layer.width = room * k;      // room for what turns as it falls, and never wider than the page
    layer.height = (h + down) * k; layer.style.cssText = `left:${L - pad}px;top:${T}px;width:${room}px;height:${h + down}px`;
    g = { k, w: w * k, h: h * k, pad: pad * k, letters, stone, pieces, colour: t.colour, lines: lines.map((l) => ({ x: (l.left - L) * k, y: (l.top - T) * k, w: (l.right - l.left) * k, h: (l.foot - l.top) * k })), long: lines.reduce((v, l) => v + l.right - l.left, 0) * k };
  }
  function draw() {
    if (!g) return false; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, layer.width, layer.height); x.translate(g.pad, 0); const now = performance.now(); let busy = false, before = 0;
    if (S.cut <= 0) for (const l of g.lines) {                                                        // the bar, line after line, and how thick it is by now
      const wide = Math.min(l.w, Math.max(0, S.bar * g.long - before)), tall = l.h * (thin + (1 - thin) * S.thick), y = l.y + (l.h - tall) / 2; before += l.w; if (wide > 0) x.drawImage(g.stone, l.x, y, wide, tall, l.x, y, wide, tall);
    } else {
      // Not yet reached, it is one solid slab: the joints between a letter and its waste must not show before the cut is there.
      for (const p of g.pieces) if (!p.born && S.cut >= p.at) p.born = now;
      const solid = Math.max(0, ...g.pieces.filter((p) => p.born).map((p) => p.x + p.w)); x.drawImage(g.letters, 0, 0);
      if (g.pieces.some((p) => !p.born)) for (const l of g.lines) { const from = Math.max(l.x, solid), wide = l.x + l.w - from; if (wide > 0) x.drawImage(g.stone, from, l.y, wide, l.h, from, l.y, wide, l.h); }
      for (const p of g.pieces) {
        const t = p.born ? (now - p.born) / 1000 * pace : 0, fall = 2100 * g.k * t * t; if (o.fall === false ? t > 0 : fall > layer.height) continue;
        busy = true; x.save(); x.translate(p.x + p.w / 2 + p.drift * t, p.y + p.h / 2 + fall); x.rotate(p.spin * t); x.globalAlpha = Math.max(0, Math.min(1, (layer.height - g.h - fall) / (g.h * 0.6) + 0.4)); x.drawImage(p.c, -p.w / 2, -p.h / 2); x.restore();
      }
    }
    return busy;
  }
  const loop = () => { raf = 0; if (!over && draw()) raf = requestAnimationFrame(loop); };
  const step = (k, seconds, ease) => { if (over) return Promise.resolve(); const t = tween(S[k], 1, seconds / pace, (v) => { S[k] = v; draw(); }, ease); runs.push(t); return t; };
  const progress = (v) => { if (v < S.bar || over) return; S.bar = v; draw(); };
  async function ready(hurry) { const f = hurry ? 0.5 : 1; if (S.bar < 1) await step('bar', 0.5 * f, inOut); await step('thick', 0.46 * f, inOut); await new Promise((r) => setTimeout(r, 130 * f / pace)); await step('cut', (0.34 + 0.05 * g.pieces.length ** 0.8) * f, sine); if (over) return; cancelAnimationFrame(raf); loop(); await new Promise((r) => setTimeout(r, 420 * f / pace)); }
  if (start === 'done') Object.assign(S, { bar: 1, thick: 1, cut: 1 });
  make(); if (start === 'done') g.pieces = []; draw();
  if (start === 'seen') seen = whileSeen(el, (on) => { if (on && S.bar === 0) { seen && seen(); step('bar', 0.7, inOut).then(() => ready()); } });
  let wide = el.clientWidth; const ro = new ResizeObserver(() => { if (Math.abs(el.clientWidth - wide) < 2) return; wide = el.clientWidth; const cut = S.cut >= 1; make(); if (cut) g.pieces = []; draw(); }); ro.observe(el);
  return { progress, ready,
    tint() { const c = getComputedStyle(el).color; if (pic || !g || c === g.colour) return; g.colour = c; const a = g.letters.getContext('2d'); a.globalCompositeOperation = 'source-in'; a.fillStyle = c; a.fillRect(0, 0, g.letters.width, g.letters.height); draw(); },
    probe() { const was = { ...S }; Object.assign(S, { bar: 1, thick: 1, cut: 0 }); draw(); return () => { Object.assign(S, was); draw(); }; },
    destroy() { over = true; runs.forEach((t) => t.cancel()); cancelAnimationFrame(raf); seen && seen(); ro.disconnect(); layer.remove(); el.classList.remove('is-live'); el.style.position = ''; } };
}
