// SPDX-License-Identifier: MIT
// ground.js: what the drawn grounds share, on top of gl.js. Not a part.
//
// ground(el, o, lib, { frag, params, colours, place, moves }) draws one shader behind
// the host's content and keeps the place where the words stand quiet.
// - The quiet place is measured, not guessed: the lines set inside [data-ff-calm]
//   (else in the first heading), read again whenever the host changes size. The
//   shader asks quiet(uv), 1 in the box and 0 well outside it.
//   opts.calm: 0 turns it off, 1 (default) clears it.
// - params: { name: default } become uniforms u_name; data-ff-opts may set any of them.
// - colours(c) gets the four palette colours in OKLab as c.ground, c.ink, c.second,
//   c.accent, and c.dark, and returns the shader's own colours in OKLab.
// - place({ asp, calm, seed }) returns uniforms that depend on where the quiet place is.
// - moves: false for a still plate, which is drawn once.
// - picture: an <img> of the host's own ([data-ff-behind], see pictured()): PICTURE gives the shader
//   uHas, seenAt(uv), toneAt(uv) and glass(uv), the disc under the pointer where the picture itself shows.
// Colours: --ff-c1 ground, --ff-c2 ink, --ff-c3 second, --ff-c4 accent, as in gl.js.
//
// The noise, OKLab and dither functions are adapted from Taste Skill 2.6 (MIT, Copyright (c) 2026
// Leonxlnx), assets/effects/fx.js at bada7b70eb0c; see licenses/taste-skill.txt.
import { createSurface, palette, pixelRatio, COVER, imageReady } from './gl.js';

const LIB = `
precision highp float;
varying vec2 vUv;
uniform float uTime, uSeed, u_dpr, u_calm;
uniform vec2 uRes, uPointer; uniform float uPointerOn;
uniform vec4 u_box;
#define u_time uTime
#define u_res uRes
#define u_seed uSeed
const float FX_TAU = 6.28318530718;
float fx_hash(vec2 p) { p = mod(floor(p), 1024.0); vec3 q = fract(vec3(p.x, p.y, p.x + p.y) * vec3(0.1031, 0.11369, 0.13787) + fract(u_seed * 0.00731)); q += dot(q, q.yzx + 31.32); return fract((q.x + q.y) * q.z); }
vec2 fx_hash2(vec2 p) { return vec2(fx_hash(p), fx_hash(p + vec2(37.0, 91.0))); }
vec2 fx_grad(vec2 i) { float a = fx_hash(i) * FX_TAU; return vec2(cos(a), sin(a)); }
float fx_vnoise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(fx_hash(i), fx_hash(i + vec2(1.0, 0.0)), u.x), mix(fx_hash(i + vec2(0.0, 1.0)), fx_hash(i + vec2(1.0, 1.0)), u.x), u.y); }
float fx_noise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(fx_grad(i), f), b = dot(fx_grad(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), c = dot(fx_grad(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)), d = dot(fx_grad(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y); }
float fx_fbm(vec2 p) { float s = fx_noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 11.3; s += 0.5 * fx_noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.7; s += 0.25 * fx_noise(p); return s / 1.2; }
vec3 fx_rgb(vec3 k) { vec3 l = vec3(k.x + 0.3963377774 * k.y + 0.2158037573 * k.z, k.x - 0.1055613458 * k.y - 0.0638541728 * k.z, k.x - 0.0894841775 * k.y - 1.2914855480 * k.z); l = l * l * l;
  vec3 c = clamp(vec3(dot(l, vec3(4.0767416621, -3.3077115913, 0.2309699292)), dot(l, vec3(-1.2684380046, 2.6097574011, -0.3413193965)), dot(l, vec3(-0.0041960863, -0.7034186147, 1.7076147010))), 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec4 fx_out(vec3 k) { float n = fx_hash(gl_FragCoord.xy + 3.0) + fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 1.0; return vec4(fx_rgb(k) + n / 255.0, 1.0); }
vec2 fx_uv() { return vec2(gl_FragCoord.x / u_res.x, 1.0 - gl_FragCoord.y / u_res.y); }
vec2 fx_p() { return (gl_FragCoord.xy - 0.5 * u_res) / u_res.y; }
// 1 on the words, falling to 0 over a fifth of the ground's height
float quiet(vec2 uv) { if (u_calm <= 0.0) return 0.0; vec2 asp = vec2(u_res.x / u_res.y, 1.0), d = max(abs(uv - u_box.xy) - u_box.zw, 0.0) * asp; return u_calm * (1.0 - smoothstep(0.02, 0.2, length(d))); }
`;

export const PICTURE = `
uniform sampler2D uBehind; uniform vec2 uBehindSize; uniform float uHas, u_glass;
${COVER}
vec3 toLab(vec3 s) { vec3 c = mix(s / 12.92, pow((s + 0.055) / 1.055, vec3(2.4)), step(0.04045, s)); vec3 l = pow(max(vec3(dot(c, vec3(0.4122214708, 0.5363325363, 0.0514459929)), dot(c, vec3(0.2119034982, 0.6806995451, 0.1073969566)), dot(c, vec3(0.0883024619, 0.2817188376, 0.6299787005))), 0.0), vec3(1.0 / 3.0));
  return vec3(dot(l, vec3(0.2104542553, 0.7936177850, -0.0040720468)), dot(l, vec3(1.9779984951, -2.4285922050, 0.4505937099)), dot(l, vec3(0.0259040371, 0.7827717662, -0.8086757660))); }
vec3 seenAt(vec2 uv) { return texture2D(uBehind, clamp(cover(uv, uBehindSize, u_res), 0.001, 0.999)).rgb; }
float toneAt(vec2 uv) { return dot(seenAt(uv), vec3(0.2126, 0.7152, 0.0722)); }
float toneNear(vec2 uv, float r) { vec2 q = vec2(r) / u_res; return (toneAt(uv) * 2.0 + toneAt(uv + q) + toneAt(uv - q) + toneAt(uv + vec2(q.x, -q.y)) + toneAt(uv + vec2(-q.x, q.y))) / 6.0; }
float glass(vec2 uv) { vec2 d = (uv - uPointer) * u_res / u_dpr; return u_glass <= 0.0 ? 0.0 : uPointerOn * (1.0 - smoothstep(u_glass - 1.5, u_glass, length(d))); }
`;
// The host's own picture, once it has loaded: it stays in the page for a screen reader and is not drawn twice.
export async function pictured(el, make) {
  const img = el.querySelector('[data-ff-behind]');
  if (img) await imageReady(img);
  const api = make(img), was = img ? img.style.opacity : '';
  if (img) img.style.opacity = '0';
  return { surface: api.surface, destroy() { api.destroy(); if (img) img.style.opacity = was; } };
}

// sRGB 0..1 as OKLab: colours are mixed where a mix looks like one.
export function lab([r, g, b]) {
  const [x, y, z] = [r, g, b].map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * x + 0.5363325363 * y + 0.0514459929 * z), m = Math.cbrt(0.2119034982 * x + 0.6806995451 * y + 0.1073969566 * z), s = Math.cbrt(0.0883024619 * x + 0.2817188376 * y + 0.6299787005 * z);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export const mixLab = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const lift = (c, by) => [Math.min(1, Math.max(0, c[0] + by)), c[1], c[2]];

// Where the words really are: a heading's box is as wide as its column, its lines seldom are.
function setBox(words) {
  const walk = document.createTreeWalker(words, NodeFilter.SHOW_TEXT), range = document.createRange(), box = [1e9, 1e9, -1e9, -1e9];
  for (let n = walk.nextNode(), i = 0; n && i < 400; n = walk.nextNode(), i++) if (n.data.trim()) { range.selectNodeContents(n); for (const q of range.getClientRects()) if (q.width) { box[0] = Math.min(box[0], q.left); box[1] = Math.min(box[1], q.top); box[2] = Math.max(box[2], q.right); box[3] = Math.max(box[3], q.bottom); } }
  return box[2] > box[0] ? { left: box[0], top: box[1], width: box[2] - box[0], height: box[3] - box[1] } : words.getBoundingClientRect();
}

export function ground(el, o, { still }, { frag, params = {}, colours, place = null, moves = true, picture = null }) {
  const [c1, c2, c3, c4] = palette(el).map(lab), dark = c2[0] > c1[0];
  const seed = o.seed ?? 7, uniforms = { uSeed: seed, u_dpr: 1, u_calm: o.calm ?? 1, u_box: [0.5, 0.5, 0, 0], uHas: picture ? 1 : 0, ...colours({ ground: c1, ink: c2, second: c3, accent: c4, dark }) };
  for (const [k, v] of Object.entries(params)) uniforms[`u_${k}`] = o[k] ?? v;
  const words = el.querySelector('[data-ff-calm]') || el.querySelector('h1, h2, h3');
  const measured = () => {
    const h = el.getBoundingClientRect(), r = words ? setBox(words) : null;
    const b = r && h.width ? [(r.left + r.width / 2 - h.left) / h.width, (r.top + r.height / 2 - h.top) / h.height, r.width / 2 / h.width, r.height / 2 / h.height] : [0.5, 0.5, 0, 0];
    return { u_box: b, ...(place ? place({ asp: Math.max(0.2, h.width / Math.max(1, h.height)), calm: b, seed, dark }) : {}) };
  };
  if (!words) uniforms.u_calm = 0;
  let s = null;
  const again = () => { if (s) for (const [k, v] of Object.entries(measured())) s.set(k, v); };
  s = createSurface(el, {
    frag: LIB + frag, still: !!still, animate: moves, pointer: moves || (picture && uniforms.u_glass > 0), textures: picture ? { uBehind: picture } : {}, uniforms: { ...uniforms, ...measured() },
    setup: ({ values }) => ({ resize(w, h, k) { values.u_dpr = k; s && s.set('u_dpr', k); again(); } }),
  });
  s.set('u_dpr', s.state.k || pixelRatio());
  again(); s.render();
  document.fonts && document.fonts.status !== 'loaded' && document.fonts.ready.then(() => { if (!s.state.dead) { again(); s.invalidate(); } });   // the words' box is known once they are set
  return { destroy: s.destroy, surface: s };
}
