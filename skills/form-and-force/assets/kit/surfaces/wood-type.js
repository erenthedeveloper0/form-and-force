// SPDX-License-Identifier: MIT
// wood-type: the page's own words, inked and pressed. The grain of the block
// runs through whole lines, the ink breaks up where the packing is low, and
// every letter has the dark unbroken rim where it was squeezed out. A cylinder
// goes over the lines when they are first seen, and the proof is there.
//   <h1 data-ff="wood-type">Saturday</h1>                          one line, or one block in its own colour, or
//   <div data-ff="wood-type"><h1 data-ff-type>…</h1><p data-ff-type>…</p></div>     several, each in its own colour, under one press
// opts: ink (how much there is: 1 a good proof, 0.4 the last of thirty, 1.6 a heavy one), worn (how old the letters are, 1),
//       pull ("seen" | "scroll": the cylinder follows the reader | "held" | false, "seen"), seed (another block, another grain).
// The paper is what lies behind it: nothing but ink is drawn. The words stay in the page, to be read, found and selected.
// Heavy, broad faces from about 60 px up; smaller it is dirt. Still, it is the finished print. Without WebGL it is the type in its colour.
import { HEAD, NOISE, createSurface, textLines, tween } from './gl.js';
export const meta = { runsStill: true };

const FRAG = HEAD + NOISE + `
uniform sampler2D uType; uniform float uK, uInk, uWorn, uPull, uSeedy;
// Not turned between its layers, as fbm is: grain runs one way.
float plank(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.07 + 3.1; a *= 0.5; } return s; }
vec4 soft(vec2 p, float r){ vec4 s = vec4(0.0); for (int i = 0; i < 14; i++) { float a = float(i) * 2.4, d = sqrt((float(i) + 0.5) / 14.0) * r; s += texture2D(uType, (p + vec2(cos(a), sin(a)) * d) / uRes); } return s / 14.0; }
void main(){
  vec2 p = vUv * uRes, u = p / uK + uSeedy;
  vec2 wob = (vec2(fbm(u * 0.045), fbm(u * 0.045 + 40.0)) - 0.48) * 5.0 * uK * uWorn;         // edges that have been dropped, and corners that are no longer sharp
  vec4 near = soft(p + wob, 2.2 * uK); if (near.a < 0.02) { gl_FragColor = vec4(0.0); return; }
  float body = smoothstep(0.40, 0.56, near.a), rim = body * (1.0 - smoothstep(0.62, 0.95, soft(p + wob, 7.0 * uK).a)); vec3 col = near.rgb / max(near.a, 0.001);
  float grain = plank(vec2(u.x * 0.0045, u.y * 0.33) + 17.0) + (noise(vec2(u.x * 0.02, u.y * 1.4)) - 0.5) * 0.10, fibre = smoothstep(0.300, 0.350, grain + (uInk - 1.0) * 0.09);
  float press = plank(u * 0.0065 + 5.0), low = smoothstep(0.54, 0.24, press) * clamp(1.7 - uInk * 0.85, 0.0, 1.5);
  // Under the cylinder: behind it the ink is on the paper, at its edge it is only just taking.
  float roll = uPull * 1.3 - (1.0 - vUv.y) - (noise(vec2(u.x * 0.02, 3.0)) - 0.5) * 0.03, took = smoothstep(0.0, 0.16, roll); low += (1.0 - took) * 1.6; if (roll <= 0.0) { gl_FragColor = vec4(0.0); return; }
  float salt = smoothstep(0.20 + 0.30 * low, 0.27 + 0.30 * low, plank(u * 0.85)), ink = body * mix(fibre * salt, 1.0, rim * 0.92 * took);
  gl_FragColor = vec4(col * mix(1.0, 0.72, rim) * (0.94 + 0.14 * press), 1.0) * ink;
}`;

export default async function mount(el, o, { still, tokens }) {
  if (document.fonts) await document.fonts.ready;
  const lines = [...el.querySelectorAll('[data-ff-type]')], all = lines.length ? lines : [el]; let dead = false, seed = 0, small = 1; for (const ch of String(o.seed ?? all.map((n) => n.textContent).join(''))) seed = (seed * 31 + ch.codePointAt(0)) % 997;
  const read = () => {
    const r = el.getBoundingClientRect(), k = Math.min(2, 2400 / Math.max(r.width, r.height)), c = Object.assign(document.createElement('canvas'), { width: Math.max(2, Math.round(r.width * k)), height: Math.max(2, Math.round(r.height * k)) }), x = c.getContext('2d'); x.scale(k, k);
    for (const n of all) { const b = n.getBoundingClientRect(), t = textLines(n); x.fillStyle = t.colour; x.font = t.font; if ('letterSpacing' in x) x.letterSpacing = `${t.spacing}px`; for (const l of t.lines) x.fillText(l.text, b.left - r.left + l.x, b.top - r.top + l.baseline); }
    small = Math.min(1, Math.max(0.4, Math.min(...all.map((n) => parseFloat(getComputedStyle(n).fontSize))) / 170));                  // grain and wear are as large as the block, not as the screen
    return c;
  };
  let pulled = still || o.pull === false ? 1 : 0, run = null, io = null;
  const make = () => createSurface(el, { frag: FRAG, animate: false, pointer: false, textures: { uType: read() }, uniforms: { uInk: o.ink ?? 1, uWorn: o.worn ?? 1, uSeedy: seed * 7.3, uPull: pulled }, onFrame: ({ state, set }) => { set('uK', (state.k || 1) * small); set('uPull', pulled); } });
  let s = make();
  const pull = (v) => { v = Math.min(1, Math.max(0, v)); if (v === pulled) return; pulled = v; s.invalidate(); };
  const onScroll = () => { const r = el.getBoundingClientRect(); pull((innerHeight * 0.86 - r.top) / (r.height + innerHeight * 0.22)); };
  if (pulled < 1) {
    if (o.pull === 'scroll') { addEventListener('scroll', onScroll, { passive: true }); onScroll(); }
    else if (o.pull !== 'held') { io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); run = tween(0, 1, tokens.scene * 1.3, pull, (t) => t * t * (3 - 2 * t)); } }, { threshold: 0.25 }); io.observe(el); }
  }
  let wide = el.clientWidth, tall = el.clientHeight, later = 0;
  const ro = new ResizeObserver(() => { if (Math.abs(el.clientWidth - wide) < 2 && Math.abs(el.clientHeight - tall) < 2) return; wide = el.clientWidth; tall = el.clientHeight; clearTimeout(later); later = setTimeout(() => { if (dead) return; s.destroy(); s = make(); }, 180); }); ro.observe(el);
  return { get surface() { return s; }, progress: pull, probe() { const was = pulled; pulled = 1; return () => { pulled = was; }; }, destroy() { dead = true; run && run.cancel(); io && io.disconnect(); ro.disconnect(); clearTimeout(later); removeEventListener('scroll', onScroll); s.destroy(); } };
}
