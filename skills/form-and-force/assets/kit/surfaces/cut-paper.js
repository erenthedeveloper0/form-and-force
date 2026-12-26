// SPDX-License-Identifier: MIT
// cut-paper: a photograph rebuilt as sheets of coloured paper laid one on
// another. Its light parts are the sheet at the back, its shadows the sheets on
// top; every edge is cut as with a knife, shows the thickness of the paper and
// throws a shadow on whatever lies under it. The sheets are laid down one after
// another as the reader comes, and the lamp follows the hand.
//   <figure data-ff="cut-paper"><img src="…" alt="…"></figure>          a frame, or
//   <section data-ff="cut-paper"><img src="…" alt="…" data-ff-behind> …words… </section>    the ground of a section
// The colours are the photograph's own, one for each sheet, unless you give the papers.
// opts: sheets (3 to 8 at most, 6; an even picture gives fewer), papers (["#…", …] from the back to the top; their number is the number of sheets),
//       lay ("scroll" | "seen" | false, "scroll": how they come), smooth (how far the knife rounds its corners, 1),
//       high (how thick the pile is, so how long its shadows are, 1), hand (true), up (true: shadows of the picture lie on
//       top; false: its lights do).
// A picture with a few large masses and a clear light makes the best sheets: a ridge, a coast, a face from the side.
// Still, it is the finished pile. Without WebGL 2 it is the photograph.
import { HEAD, NOISE, createSurface, field, imageReady, rgb, soften, tween } from './gl.js';
export const meta = { near: true, runsStill: true };

const MAX = 8;
const FRAG = HEAD + NOISE + `
uniform sampler2D uTone; uniform vec2 uCrop; uniform vec3 uPaper[${MAX}]; uniform float uLevel[${MAX}], uLaid[${MAX}], uSheets, uK, uHigh; uniform vec2 uLight, uLean;
// How far this place lies inside sheet k, in pixels: above nothing is cut away. A sheet that is still coming is smaller.
float inside(vec2 p, int k){
  float t = texture2D(uTone, (p / uRes - 0.5) * uCrop + 0.5 + uLean * float(k)).r, l = 0.0, on = 0.0;
  for (int i = 1; i < ${MAX}; i++) if (i == k) { l = uLevel[i]; on = uLaid[i]; }
  return l - t - (1.0 - on) * 0.55;
}
void main(){
  vec2 p = vUv * uRes; int top = 0; vec3 paper = uPaper[0]; float edge = 1.0;
  for (int k = 1; k < ${MAX}; k++) { if (float(k) >= uSheets) break; float d = inside(p, k); if (d > 0.0) { top = k; paper = uPaper[k]; } }
  // The light is lost behind every sheet that lies higher; the higher it lies the further and the softer its shadow.
  float light = 1.0;
  for (int k = 1; k < ${MAX}; k++) {
    if (float(k) >= uSheets) break; if (k <= top) continue;
    float h = float(k - top), s = 0.0;
    for (int j = 0; j < 6; j++) { float f = 0.12 + 0.2 * float(j); s += smoothstep(-0.004, 0.004, inside(p + uLight * h * f * 13.0 * uK * uHigh, k)); }
    light *= 1.0 - 0.5 * (s / 6.0) / sqrt(h);
  }
  // The cut itself: a thin line of the paper's core, bright where it faces the lamp.
  if (top > 0) { float w = 1.3 * uK, a = inside(p + uLight * w, top), b = inside(p - uLight * w, top); edge = a < 0.0 ? 1.16 : b < 0.0 ? 0.9 : 1.0; }
  float fibre = noise(p / uK * vec2(0.42, 0.95) + float(top) * 31.0) * 0.55 + noise(p / uK * 0.11 + float(top) * 7.0) * 0.45;
  vec3 dark = paper * mix(vec3(0.42, 0.4, 0.5), paper, 0.35);
  gl_FragColor = vec4(mix(dark, paper, light) * edge * (0.965 + 0.06 * fibre), 1.0);
}`;

export default async function mount(el, o, { still, tokens }) {
  if (!window.WebGL2RenderingContext) throw new Error('no WebGL 2');
  const img = el.matches('img') ? null : el.querySelector('img');
  if (!img) throw new Error('needs an <img> inside');
  await imageReady(img);
  const up = o.up !== false, given = Array.isArray(o.papers) && o.papers.length > 1 ? o.papers.slice(0, MAX) : null, most = given ? given.length : Math.min(MAX, Math.max(3, Math.round(o.sheets ?? 6))); let n = most;

  // The tone of the picture, softened until a knife could follow it, and the levels at which the sheets are cut: between the
  // masses of tone the picture really has, so that an even sky stays one sheet and is not cut into islands.
  const read = () => {
    n = most; const box = el.getBoundingClientRect(), nw = img.naturalWidth, nh = img.naturalHeight, k = 620 / Math.max(nw, nh), w = Math.round(nw * k), h = Math.round(nh * k);
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, tone = new Float32Array(w * h);
    for (let i = 0; i < tone.length; i++) { const v = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255; tone[i] = up ? v : 1 - v; }
    soften(tone, w, h, 4 * (o.smooth ?? 1), 3);
    const rc = box.width / Math.max(1, box.height), ri = nw / nh, crop = rc > ri ? [1, ri / rc] : [rc / ri, 1];
    const x0 = Math.floor(w * (1 - crop[0]) / 2), y0 = Math.floor(h * (1 - crop[1]) / 2), seen = [];
    for (let y = y0; y < h - y0; y += 2) for (let a = x0; a < w - x0; a += 2) seen.push(y * w + a);
    seen.sort((a, b) => tone[a] - tone[b]);
    // k means on the tones: every mass finds its own middle, and masses that are nearly the same tone are one.
    const N = seen.length, v = seen.map((i) => tone[i]), sum = new Float64Array(N + 1); for (let i = 0; i < N; i++) sum[i + 1] = sum[i] + v[i];
    const cut = (t) => { let a = 0, b = N; while (a < b) { const m = (a + b) >> 1; if (v[m] < t) a = m + 1; else b = m; } return a; }, lo = v[Math.round(N * 0.01)], hi = v[Math.round(N * 0.99)];
    let mid = Array.from({ length: n }, (_, i) => lo + (hi - lo) * ((i + 0.5) / n));
    for (let r = 0; r < 24; r++) { const e = [0, ...mid.slice(1).map((m, i) => cut((m + mid[i]) / 2)), N]; mid = mid.map((m, i) => (e[i + 1] > e[i] ? (sum[e[i + 1]] - sum[e[i]]) / (e[i + 1] - e[i]) : m)); }
    if (!given) mid = mid.filter((m, i) => !i || m - mid[i - 1] > (hi - lo) * 0.075);
    mid.reverse(); n = mid.length;
    const level = [2], paper = [], share = [1]; for (let i = 1; i < n; i++) { level.push((mid[i] + mid[i - 1]) / 2); share.push(cut(level[i]) / N); }
    for (let i = 0; i < n; i++) {
      if (given) { paper.push(rgb(given[i])); continue; }
      const a = Math.floor((share[i + 1] ?? 0) * seen.length), b = Math.max(a + 1, Math.floor(share[i] * seen.length)), s = [0, 0, 0]; let c2 = 0;
      for (let q = a; q < b; q += 5) { const j = seen[q] * 4; for (let m = 0; m < 3; m++) s[m] += d[j + m]; c2++; }
      const mean = s.map((v) => v / c2 / 255), grey = mean[0] * 0.3 + mean[1] * 0.59 + mean[2] * 0.11;
      paper.push(mean.map((v) => Math.min(1, Math.max(0, grey + (v - grey) * 1.35))));             // paper is dyed more plainly than air
    }
    const pad = (a, v) => [...a, ...Array(MAX - a.length).fill(v)];
    return { data: tone, w, h, crop, level: pad(level, -1), paper: pad(paper, [0, 0, 0]) };
  };
  let f = read(), tex = null, laid = still || !o.lay && o.lay !== undefined ? 1 : 0, run = null, dead = false;
  const lamp = { x: -0.55, y: 0.83 }, lean = { x: 0, y: 0 };
  const s = createSurface(el, {
    animate: false, still: false, pointer: !still && o.hand !== false, frag: FRAG, uniforms: { uHigh: o.high ?? 1, uCrop: f.crop },
    setup({ gl }) {
      tex = field(gl, f);
      return {
        step(st) {
          const k = st.on, x = -(st.sx - 0.5) * 2, y = (0.5 - st.sy) * 2;                                        // the lamp is where the hand is, so shadows fall away from it
          lamp.x = -0.55 + (-x - -0.55) * k * 0.85; lamp.y = 0.83 + (-y - 0.83) * k * 0.85; lean.x = x * k * -0.0011; lean.y = y * k * -0.0011;
        },
        draw({ uni, unit, state }) {
          gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(uni('uTone'), unit);
          gl.uniform3fv(uni('uPaper[0]'), f.paper.flat()); gl.uniform1fv(uni('uLevel[0]'), f.level); gl.uniform2f(uni('uCrop'), ...f.crop); gl.uniform1f(uni('uSheets'), n);
          gl.uniform1fv(uni('uLaid[0]'), Array.from({ length: MAX }, (_, i) => { const t = Math.min(1, Math.max(0, laid * (1 + (n - 1) * 0.55) - (i - 1) * 0.55)); return 1 - (1 - t) ** 3; }));
          gl.uniform2f(uni('uLight'), lamp.x, lamp.y); gl.uniform2f(uni('uLean'), lean.x, lean.y); gl.uniform1f(uni('uK'), state.k || 1);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        dispose() { gl.deleteTexture(tex); },
      };
    },
  });
  const lay = (v) => { v = Math.min(1, Math.max(0, v)); if (v === laid) return; laid = v; s.invalidate(); };
  let onScroll = null, io = null;
  if (!still && laid < 1) {
    if (o.lay === 'seen') { io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); run = tween(0, 1, tokens.scene * 2.2, lay, (t) => t); } }, { threshold: 0.35 }); io.observe(el); }
    else if (o.lay !== 'held') {
      // Whole when the frame stands in the middle, or when a frame as high as the screen has arrived. What is on the first screen comes by itself.
      const first = el.getBoundingClientRect().top + scrollY < innerHeight * 0.5;
      if (first) run = tween(0, 1, tokens.scene * 2.4, lay, (t) => t);
      else { onScroll = () => { const r = el.getBoundingClientRect(), a = innerHeight * 0.92, b = Math.max(0, (innerHeight - r.height) / 2) + innerHeight * 0.04; lay(Math.max(laid, (a - r.top) / (a - b))); }; addEventListener('scroll', onScroll, { passive: true }); onScroll(); }
    }
  }
  let shape = el.clientWidth / Math.max(1, el.clientHeight), later = 0;
  const ro = new ResizeObserver(() => { const now = el.clientWidth / Math.max(1, el.clientHeight); if (Math.abs(now - shape) < 0.02) return; shape = now; clearTimeout(later); later = setTimeout(() => { if (dead) return; f = read(); s.invalidate(); }, 160); });
  ro.observe(el);
  return {
    get surface() { return s; }, progress: lay,
    probe() { const was = laid; laid = 1; return () => { laid = was; }; },
    destroy() { dead = true; run && run.cancel(); io && io.disconnect(); ro.disconnect(); clearTimeout(later); onScroll && removeEventListener('scroll', onScroll); s.destroy(); },
  };
}
