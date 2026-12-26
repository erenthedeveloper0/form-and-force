// SPDX-License-Identifier: MIT
// cast-glass: a word of solid glass lies on a photograph. The picture is bent and
// split into its colours at every rounded edge, a window is mirrored in the top
// of the letters, light gathers in the shadow under them. As the page moves the
// photograph passes beneath, so the glass is never the same twice.
//   <section data-ff="cast-glass"><img src="…" alt="…" data-ff-behind><h1 data-ff-word>Brine</h1></section>
//   an <svg data-ff-word> or <img data-ff-word> of solid shapes does as well: a mark in glass
// opts: thick (in em, 0.16), bend (how strongly it refracts, 1), split (of the colours, 1), tint ("#…", none: clear glass),
//       drift (how far the picture passes under it, share of its height, 0.12), frost (0..1, ground glass, 0),
//       light ([x, y] where the window is, [-0.55, 0.75]; it leans toward the hand).
// Round, heavy faces; a picture with detail in it, because glass over nothing shows nothing. The word stays in the page
// as text. Without WebGL 2 it stands on the picture in its own colour. Still, it is drawn once and does not move.
import { COVER, HEAD, createSurface, distanceField, drawing, field, imageReady, rgb, soften, textLines } from './gl.js';
export const meta = { near: true, runsStill: true };

const FRAG = HEAD + COVER + `
uniform sampler2D uPic, uEdge, uThick; uniform vec2 uPicSize, uWin, uShift, uFar; uniform vec3 uTint; uniform float uE, uBend, uSplit, uFrost, uK;
float edge(vec2 q){ return texture2D(uEdge, q).r; }
float high(vec2 q){ return texture2D(uThick, q).r; }
vec3 pic(vec2 q){ vec2 t = cover(q, uPicSize, uRes); return texture2D(uPic, (t - 0.5) * uFar.x + 0.5 + uShift).rgb; }
vec3 soft(vec2 q, float r){ vec2 e = r / uRes; return (pic(q) * 2.0 + pic(q + e * vec2(1.0, 0.4)) + pic(q + e * vec2(-0.4, 1.0)) + pic(q + e * vec2(-1.0, -0.4)) + pic(q + e * vec2(0.4, -1.0))) / 6.0; }
void main(){
  vec2 px = 1.0 / uRes; float d = edge(vUv), on = smoothstep(0.8, -0.8, d * uK); vec3 bg = pic(vUv);
  // Under it: a shadow, and in the shadow the light the letters have gathered.
  vec2 sun = -normalize(uWin); float a = edge(vUv - sun * uE * 0.55 * uK * px);
  bg *= 1.0 - 0.62 * smoothstep(uE * 0.9, -uE * 0.5, a);
  float c = edge(vUv - sun * uE * 0.9 * uK * px) + uE * 0.42; bg += bg * smoothstep(uE * 0.3, 0.0, abs(c)) * 0.55;
  if (on <= 0.0) { gl_FragColor = vec4(bg, 1.0); return; }
  vec2 e = 2.0 * uK * px; vec2 g = vec2(high(vUv + vec2(e.x, 0.0)) - high(vUv - vec2(e.x, 0.0)), high(vUv + vec2(0.0, e.y)) - high(vUv - vec2(0.0, e.y))) / 4.0;
  vec3 n = normalize(vec3(-g * uE, 1.0)); float h = high(vUv); vec3 col;
  for (int i = 0; i < 3; i++) {
    vec3 r = refract(vec3(0.0, 0.0, -1.0), n, 1.0 / (1.46 + 0.035 * uSplit * float(i)));
    vec2 q = vUv + r.xy / max(0.25, -r.z) * uE * uK * (0.9 * h + 0.4) * 2.6 * uBend * px; vec3 s = soft(q, uK * (0.8 + uFrost * 26.0));
    if (i == 0) col.r = s.r; else if (i == 1) col.g = s.g; else col.b = s.b;
  }
  vec3 m = reflect(vec3(0.0, 0.0, -1.0), n); float graze = 0.04 + 0.96 * pow(1.0 - n.z, 4.0), sheen = 1.0 - 0.75 * uFrost;
  vec3 win = normalize(vec3(uWin, 0.45)); float pane = smoothstep(0.42, 0.72, dot(m, win)), sky = smoothstep(-0.5, 0.9, m.y);
  col *= mix(vec3(1.0), uTint, h) * (1.0 - 0.2 * (1.0 - n.z));
  col += graze * (0.1 + sky * vec3(0.6, 0.68, 0.72)) * 0.8 + pane * vec3(1.0, 0.99, 0.965) * 0.42 * sheen;
  col += smoothstep(0.97, 0.995, dot(n, normalize(vec3(uWin * 0.75, 0.68)))) * 0.85 * sheen;
  col += smoothstep(0.5, 0.95, dot(normalize(n.xy + 1e-5), sun)) * smoothstep(0.62, 0.12, n.z) * 0.42 * mix(vec3(1.0), uTint, 0.6);      // the far edge, lit from within
  gl_FragColor = vec4(mix(bg, col, on), 1.0);
}`;

export default async function mount(el, o, { still }) {
  if (!window.WebGL2RenderingContext) throw new Error('no WebGL 2');
  const word = el.querySelector('[data-ff-word]'), img = [...el.querySelectorAll('img')].find((n) => n !== word);
  if (!word || !img) throw new Error('needs an <img> and a [data-ff-word]');
  await imageReady(img);
  if (document.fonts) { const cs = getComputedStyle(word); await document.fonts.load(`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, word.textContent || 'A').catch(() => null); await document.fonts.ready; }
  const drawn = word.matches('svg, img') ? word : word.querySelector('svg, img');
  let f = null, E = 20, dead = false;

  // Two fields of the word where it stands in the host: how far it is to its edge, and how thick the glass is there. The
  // thickness rises in a quarter circle and is softened, so that the middle line of a letter does not show as a crease.
  const read = async () => {
    const r = el.getBoundingClientRect(), w = word.getBoundingClientRect(), k = Math.min(1, 1500 / Math.max(r.width, r.height)), W = Math.max(2, Math.round(r.width * k)), H = Math.max(2, Math.round(r.height * k));
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d', { willReadFrequently: true }); x.scale(k, k); x.translate(w.left - r.left, w.top - r.top);
    if (drawn) { const b = drawn.getBoundingClientRect(); x.drawImage(await drawing(drawn, b.width, b.height), b.left - w.left, b.top - w.top, b.width, b.height); }
    else { const t = textLines(word); x.font = t.font; x.textBaseline = 'alphabetic'; if (t.spacing && 'letterSpacing' in x) x.letterSpacing = `${t.spacing}px`; for (const l of t.lines) x.fillText(l.text, l.x, l.baseline); }
    const em = drawn ? drawn.getBoundingClientRect().height / 1.4 : parseFloat(getComputedStyle(word).fontSize), d = distanceField(c), t = new Float32Array(W * H); E = em * (o.thick ?? 0.16);
    for (let i = 0; i < t.length; i++) { d.data[i] /= k; const q = Math.max(0, -d.data[i]) / E; t[i] = q >= 1 ? 1 : Math.sqrt(1 - (1 - q) * (1 - q)); }
    soften(t, W, H, Math.max(1, em * k * 0.016));
    f = { edge: d, thick: { data: t, w: W, h: H } };
  };
  await read();
  if (dead) return { destroy() {} };
  const [lx, ly] = o.light || [-0.55, 0.75], drift = still ? 0 : o.drift ?? 0.12; let tex = [];
  const make = () => createSurface(el, {
    frag: FRAG, animate: false, pointer: !still, textures: { uPic: img }, uniforms: { uBend: o.bend ?? 1, uSplit: o.split ?? 1, uFrost: o.frost ?? 0, uTint: o.tint ? rgb(o.tint) : [0.955, 0.99, 0.98], uFar: [1 - drift, 0], uE: E },
    setup({ gl }) {
      tex = [field(gl, f.edge), field(gl, f.thick)];
      return {
        draw({ uni, unit, state }) {
          tex.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + unit + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(uni(i ? 'uThick' : 'uEdge'), unit + i); });
          const on = state.on * 0.8; gl.uniform2f(uni('uWin'), lx + ((state.sx - 0.5) * 1.8 - lx) * on, ly + ((state.sy - 0.35) * 1.8 - ly) * on);
          gl.uniform2f(uni('uShift'), 0, (state.scroll - 0.5) * drift); gl.uniform1f(uni('uK'), state.k || 1); gl.uniform1f(uni('uE'), E);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        dispose() { tex.forEach((t) => gl.deleteTexture(t)); },
      };
    },
  });
  let s = make();
  const onScroll = () => s.invalidate(); if (drift) addEventListener('scroll', onScroll, { passive: true });
  let wide = el.clientWidth, tall = el.clientHeight, later = 0;
  const ro = new ResizeObserver(() => { if (Math.abs(el.clientWidth - wide) < 2 && Math.abs(el.clientHeight - tall) < 2) return; wide = el.clientWidth; tall = el.clientHeight; clearTimeout(later); later = setTimeout(async () => { await read(); if (dead) return; s.destroy(); s = make(); }, 180); });
  ro.observe(el);
  return { get surface() { return s; }, destroy() { dead = true; ro.disconnect(); clearTimeout(later); removeEventListener('scroll', onScroll); s.destroy(); } };
}
