// SPDX-License-Identifier: MIT
// slit-sheet: a black plate that means nothing, and a sheet of slits. Where the
// sheet lies on the plate only every sixth line shows, and those lines are a
// figure; move the sheet by the width of one slit and the figure takes its next
// step. The reader is the motor: it runs as fast as they scroll.
//   <figure data-ff="slit-sheet" role="img" aria-label="A horse at a gallop"><img src="frames.webp" data-ff-frames="6" data-ff-across="3" alt=""></figure>
//   one picture with the frames of a loop in a grid (black on nothing), or one [data-ff-frame] (<svg> or <img>) for each frame
// opts: slits ("wave" | "straight" | "rings", "wave": any line works that the sheet crosses once), width (of a slit in px, 3 at most; finer where the figure is small),
//       drive ("scroll": as the reader moves | "hand": as the pointer crosses it | "time": by itself, steps a second in opts.rate, 11 | "held", "scroll"),
//       cover (true: the sheet comes in from the left first, so the trick is seen; false: it lies there), size (of the figure, share of the box it fills, 0.94).
// Ink is the element's own colour, the paper is what lies behind it. The plate is as dense as it looks: with six frames five sixths of it are never seen.
// el.ffPart.progress(0..1): as a loader the sheet comes over the plate as things arrive, and the figure runs once it is there.
// Six to eight frames of a loop, one colour, clear limbs. Still: the sheet lies on the plate, and the figure stands in lines.
// After the barrier grids of FabObscura (Sethapakdi et al., UIST 2025), whose step was that a slit may be any curve.
import { HEAD, createSurface, drawing, tween } from './gl.js';
export const meta = { runsStill: true };

const FRAG = HEAD + `
uniform sampler2D uPlate; uniform vec2 uGrid, uCell; uniform vec4 uBox; uniform float uN, uW, uSlide, uEdge, uKind, uK;
// In whole pixels of the screen, or the slits beat against them.
float line(vec2 p){ if (uKind > 1.5) return length(p - vec2(uBox.x + uBox.z * 0.5, uBox.y - uBox.w * 0.9)); if (uKind > 0.5) return p.x; float x = p.x / uK; return p.y + uK * (24.0 * sin(x * 0.0125) + 8.0 * sin(x * 0.031 + 1.0)); }
void main(){
  float a = 0.0; vec2 px = vUv * uRes;
  for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) {
    vec2 q = px + (vec2(float(i), float(j)) + 0.5) / 3.0 - 0.5; float at = floor(line(q) / uW), k = mod(at, uN);
    vec2 u = (q - uBox.xy) / uBox.zw; if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) continue;
    vec2 c = vec2(mod(k, uGrid.x), uGrid.y - 1.0 - floor(k / uGrid.x)); float v = smoothstep(0.35, 0.65, texture2D(uPlate, (c + clamp(u, 0.003, 0.997)) / uGrid).a);
    float open = 1.0 - step(0.5, abs(k - mod(floor(uSlide), uN))); a += v * (q.x < uEdge * uRes.x ? open : 1.0);
  }
  a /= 9.0; float rim = uEdge > 0.0 && uEdge < 1.0 ? smoothstep(1.4 * uK, 0.4 * uK, abs(px.x - uEdge * uRes.x)) : 0.0; a = max(a, rim * 0.9); gl_FragColor = vec4(uC2, 1.0) * a;
}`;

export default async function mount(el, o, { still, tokens }) {
  const sheet = el.querySelector('[data-ff-frames]'), each = [...el.querySelectorAll('[data-ff-frame]')], n = sheet ? +sheet.dataset.ffFrames : each.length;
  if (!(n > 2)) throw new Error('needs an <img data-ff-frames="6">, or three [data-ff-frame] and more');
  // The frames in one grid, as large as they are ever drawn.
  const cols = sheet ? +(sheet.dataset.ffAcross || n) : Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), c = document.createElement('canvas'), x = c.getContext('2d'); let ratio = 1.6;
  if (sheet) { const img = await drawing(sheet, 0, 0), k = Math.min(1, 2048 / img.naturalWidth); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); x.drawImage(img, 0, 0, c.width, c.height); ratio = (img.naturalWidth / cols) / (img.naturalHeight / rows); }
  else { const b = each[0].getBoundingClientRect(); ratio = b.width / Math.max(1, b.height) || ratio; const w = Math.min(720, Math.floor(2048 / cols)), h = Math.round(w / ratio); c.width = w * cols; c.height = h * rows; for (let i = 0; i < n; i++) x.drawImage(await drawing(each[i], w, h), (i % cols) * w, Math.floor(i / cols) * h, w, h); }
  const drive = o.drive || 'scroll', cover = o.cover !== false && !still, W = Math.max(1, o.width ?? 3); let edge = cover ? 0 : 1.01, slide = 0, dead = false, raf = 0, run = null;
  const s = createSurface(el, {
    frag: FRAG, animate: false, still: false, pointer: false, textures: { uPlate: c }, uniforms: { uGrid: [cols, rows], uCell: [1 / cols, 1 / rows], uN: n, uKind: { straight: 1, rings: 2 }[o.slits] || 0 },
    onFrame({ state, set }) {
      const k = state.k || 1, f = o.size ?? 0.94, w = Math.min(state.w * f, state.h * f * ratio), h = w / ratio;
      set('uK', k); set('uW', Math.max(2, Math.round(Math.min(W, w / k / 330) * k)));                // a small figure needs finer slits, or it has no legs
      set('uBox', [(state.w - w) / 2, (state.h - h) / 2, w, h]); set('uEdge', edge); set('uSlide', slide);
    },
  });
  const put = (e, k) => { if (Math.abs(e - edge) < 0.0005 && Math.floor(k) === Math.floor(slide)) return; edge = e; slide = k; s.invalidate(); };
  // Where the reader is in the figure's way through the screen; the first third brings the sheet, and a step takes about 26 px of the page after that.
  const onScroll = () => { const r = el.getBoundingClientRect(), at = innerHeight * 0.86 - r.top, first = r.top + scrollY < innerHeight * 0.5, by = first ? scrollY : at; put(cover ? Math.min(1.01, Math.max(first ? edge : 0, by / (innerHeight * 0.5))) : edge, Math.max(0, first ? scrollY : at) / (o.step ?? 26)); };
  const onMove = (e) => { const r = el.getBoundingClientRect(), u = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); put(cover ? Math.max(edge, u) : edge, u * r.width / 14); };
  const tick = (t0) => { let vis = true; const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; }); io.observe(el); const step = (now) => { if (dead) { io.disconnect(); return; } if (vis && !document.hidden && !document.documentElement.classList.contains('ff-paused')) put(edge, (now - t0) / 1000 * (o.rate ?? 11)); raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); };
  if (!still && drive !== 'held') {
    if (drive === 'hand') addEventListener('pointermove', onMove, { passive: true });
    if (drive === 'scroll') { addEventListener('scroll', onScroll, { passive: true }); onScroll(); }
    // On the first screen the sheet is laid on by itself: nobody has moved yet.
    if (cover && (drive !== 'scroll' || el.getBoundingClientRect().top + scrollY < innerHeight * 0.5)) { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); run = tween(0, 1.01, tokens.scene * 1.8, (v) => put(v, slide + (drive === 'scroll' ? 0.16 : 0)), (t) => t * t * (3 - 2 * t)); if (drive === 'time') tick(performance.now()); } }, { threshold: 0.3 }); io.observe(el); }
    else if (drive === 'time') tick(performance.now());
  }
  return { get surface() { return s; }, progress(v) { put(Math.min(1.01, v * 1.4), v * n * 3); if (v >= 0.72 && !raf && !still) tick(performance.now() - v * n * 3 / 11 * 1000); }, probe() { const was = edge; edge = 1.01; return () => { edge = was; }; }, destroy() { dead = true; cancelAnimationFrame(raf); run && run.cancel(); removeEventListener('scroll', onScroll); removeEventListener('pointermove', onMove); s.destroy(); } };
}
