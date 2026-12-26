// SPDX-License-Identifier: MIT
// word-on-the-line: a word hangs from one straight edge, and every letter is as long as a real line runs deep under it: the
// tide, a road, a year of rain. Then the letters are drawn up, and what stays is the line, which was the reason all along.
//   <section data-ff="word-on-the-line"><div data-ff-chart><h1 data-ff-word>Mundholmen</h1>
//     <svg data-ff-line viewBox="0 0 1200 500" preserveAspectRatio="none" aria-hidden="true"><path d="…"/></svg></div>
//     <div data-ff-after>figures that belong on the line</div></section>
// The path is the data, in the box of the chart: its top edge is where the letters hang, a point's y is how far down it is there.
// Only the stems change length. Each letter is cut where nothing but stems crosses it, and the cut is drawn out or closed;
// heads, bars and bowls keep their weight, which scaling a letter does not. One without stems (A, V, S) is scaled.
// opts: lift (the letters go up as the reader scrolls on, over this many screens; 0: they stay, 0.9), draw (s for the line, 1.5),
//       fall (s for a letter, 0.95), least (the shortest letter, as a share of its own height, 0.3), weave (the line runs over
//       one letter and behind the next, true), gap (px between a foot and the line, 0).
// api: redraw() after the path has changed. For 5 to 14 letters of a heavy, narrow sans, and a line that is true; one that comes
// near the edge leaves slabs. Still: the word on its line. Without script: the word, and the line under it.
import { canvasFont, ease, hold, seg, show } from './stage.js';
export const meta = { gsap: ['ScrollTrigger'], runsStill: true };

export default async function mount(el, o, lib) {
  const { gsap, still, whileSeen, gone } = lib, h = el.querySelector('[data-ff-word]'), svg = el.querySelector('svg[data-ff-line]'), path = svg.querySelector('path'), chart = svg.parentElement, after = [...el.querySelectorAll('[data-ff-after]')], least = o.least ?? 0.3, draws = o.draw ?? 1.5;
  if (document.fonts) await document.fonts.ready; if (gone()) return { destroy() {} };
  const R = 200, cs = getComputedStyle(h), font = canvasFont(cs, R), keep = [...h.childNodes], plain = h.textContent.trim(), up = cs.textTransform === 'uppercase' ? plain.toLocaleUpperCase(h.closest('[lang]')?.lang || undefined) : plain;
  const x = Object.assign(document.createElement('canvas'), { width: 360, height: 280 }).getContext('2d', { willReadFrequently: true }); x.font = font;
  const m = x.measureText('H'), base = (1 - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) / R) / 2 + m.fontBoundingBoxAscent / R;    // the baseline in a box of line-height 1
  // Where may a letter be cut? The longest run of rows that carry the same ink is a stretch of plain stems.
  const read = (ch) => {
    x.clearRect(0, 0, 360, 280); x.fillText(ch, 60, 230); const m = x.measureText(ch), top = Math.round(230 - m.actualBoundingBoxAscent), foot = Math.round(230 + m.actualBoundingBoxDescent), d = x.getImageData(0, 0, 360, 280).data, rows = [];
    for (let r = top; r < foot; r++) { const e = []; let on = 0; for (let c = 0; c < 360; c++) { const v = d[(r * 360 + c) * 4 + 3] > 127 ? 1 : 0; if (v !== on) { e.push(c); on = v; } } rows.push(e); }
    let a = 0, b = 0, s = 0; for (let r = 1; r <= rows.length; r++) { const p = rows[r], q = rows[s]; if (!(p && p.length === q.length && p.every((v, k) => Math.abs(v - q[k]) <= 1))) { if (r - s > b - a) { a = s; b = r; } s = r; } }
    return { ch, w: m.width / R, cap: Math.max(1, foot - top) / R, off: base - m.actualBoundingBoxAscent / R, a: a / R, b: b / R, ok: b - a > (foot - top) * 0.06 };
  };
  const L = [...up].map(read), S = { grow: L.map(() => (still ? 1 : 0)), draw: still ? 1 : 0, up: 0 };
  h.setAttribute('aria-label', plain); h.replaceChildren();
  for (const l of L) { l.el = document.createElement('span'); l.el.className = 'ff-wl-letter'; l.el.setAttribute('aria-hidden', 'true'); l.p = [0, 1, 2].map(() => { const i = document.createElement('i'); i.textContent = l.ch; i.style.top = `${-l.off}em`; l.el.append(i); return i; }); h.append(l.el); }
  // The line goes behind every other letter and in front of the rest: a second copy on top, let through only there.
  let over = null, holes = null; if (o.weave !== false) { over = svg.cloneNode(true); over.classList.add('ff-wl-over'); const id = `ff-wl-${Math.random().toString(36).slice(2, 8)}`, clip = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath'); clip.id = id; over.prepend(clip); holes = clip; over.querySelector('path').setAttribute('clip-path', `url(#${id})`); svg.after(over); }
  const lines = [path, over && over.querySelector('path')].filter(Boolean); el.classList.add('is-live'); let len = 1, ink = 1, W = 1, size = 1;
  const draw = () => {
    L.forEach((l, i) => {
      const cap = l.cap * size, want = l.long * S.grow[i] * (1 - S.up), a = l.a * size, b = l.b * size, run = l.ok ? b - a : 0, box = l.off * size, [p, q, r] = l.p;
      l.el.style.visibility = want < 1 || !l.ch.trim() ? 'hidden' : ''; if (want < 1) return;
      const more = Math.max(want - cap, -run * 0.92), rest = l.ok ? want / (cap + more) : want / cap; l.el.style.transform = `scaleY(${rest.toFixed(4)})`;
      if (!l.ok) { q.style.display = r.style.display = 'none'; return; }
      const m = (a + b) / 2, u = more < 0 ? a + (run + more) / 2 : m;                                       // closing: the upper half of what is left of the stems stays
      p.style.clipPath = `inset(-9px -9px calc(100% - ${box + u + 0.5}px) -9px)`; r.style.clipPath = `inset(${box + (more < 0 ? u - more : m) - 0.5}px -9px -99px -9px)`; r.style.transform = `translateY(${more}px)`;
      q.style.display = more > 0 ? '' : 'none'; if (more > 0) { q.style.transformOrigin = `0 ${box + m - 1}px`; q.style.clipPath = `inset(${box + m - 1}px -9px calc(100% - ${box + m + 1}px) -9px)`; q.style.transform = `scaleY(${(more + 2) / 2})`; }
    });
    lines.forEach((p) => { p.style.strokeDasharray = S.draw < 1 ? `${ink} ${ink + 9}` : ''; p.style.strokeDashoffset = S.draw < 1 ? `${ink * (1 - S.draw)}` : ''; });
  };
  const measure = () => {
    if (over) over.querySelector('path').setAttribute('d', path.getAttribute('d'));
    const vb = svg.viewBox.baseVal, N = 400, y = new Float32Array(N + 1).fill(-1), H = chart.clientHeight; W = chart.clientWidth; size = W / L.reduce((s, l) => s + l.w, 0); len = path.getTotalLength(); let left = 0, cut = '', was = null; ink = 1;        // the stroke does not scale with the box, so its dashes are measured on the screen
    for (let i = 0; i <= 1600; i++) { const p = path.getPointAtLength(len * i / 1600), sx = p.x / vb.width * W, sy = p.y / vb.height * H; if (was) ink += Math.hypot(sx - was[0], sy - was[1]); was = [sx, sy]; const c = Math.round((p.x - vb.x) / vb.width * N); if (c >= 0 && c <= N) y[c] = Math.max(y[c], (p.y - vb.y) / vb.height); } for (let i = 1; i <= N; i++) if (y[i] < 0) y[i] = y[i - 1]; for (let i = N - 1; i >= 0; i--) if (y[i] < 0) y[i] = y[i + 1];
    L.forEach((l, i) => {
      const w = l.w * size, a = Math.max(0, Math.floor((left + w * 0.25) / W * N)), b = Math.min(N, Math.ceil((left + w * 0.75) / W * N)); let sum = 0; for (let k = a; k <= b; k++) sum += y[k];      // as deep as the line is under its middle half
      l.x = left; l.long = Math.max(least * l.cap * size, sum / (b - a + 1) * H - (o.gap ?? 0)); l.el.style.left = `${left}px`; l.el.style.fontSize = `${size}px`; if (i % 2 === 0) cut += `<rect x="${vb.x + left / W * vb.width}" y="${vb.y - 50}" width="${w / W * vb.width}" height="${vb.height + 100}"/>`; left += w;
    });
    if (holes) holes.innerHTML = cut; draw();
  };
  measure(); let tl = null, stop = null, held = null; const ro = new ResizeObserver(measure); ro.observe(chart);
  if (!still) {
    // A letter falls when the line has come past most of it: the moment is read back from the line's own ease.
    const by = gsap.parseEase('power2.inOut'), when = (to) => { let t = 0; while (t < 1 && by(t) < to) t += 0.01; return t; };
    tl = gsap.timeline({ paused: true }).to(S, { draw: 1, duration: draws, ease: 'power2.inOut', onUpdate: draw }); L.forEach((l, i) => tl.to(S.grow, { [i]: 1, duration: o.fall ?? 0.95, ease: 'expo.out' }, Math.max(0, when(Math.min(1, (l.x + l.w * size * 0.7) / W)) * draws - 0.1)));
    stop = whileSeen(el, (v) => { if (v) { stop && stop(); tl.play(); } });
    if (o.lift !== 0) held = hold(el, lib, { length: o.lift ?? 0.9, update(p) { S.up = seg(p, 0.04, 0.6, ease.inOut); if (S.up > 0 && tl.progress() < 1) tl.progress(1); draw(); after.forEach((n) => show(n, seg(p, 0.5, 0.78))); }, leave() { S.up = 0; draw(); after.forEach((n) => { n.style.opacity = n.style.visibility = ''; }); } });
  }
  return { redraw: measure, destroy() { ro.disconnect(); stop && stop(); tl && tl.kill(); held && held.destroy(); over && over.remove(); h.replaceChildren(...keep); h.removeAttribute('aria-label'); el.classList.remove('is-live'); lines.forEach((p) => { p.style.strokeDasharray = p.style.strokeDashoffset = ''; }); } };
}
