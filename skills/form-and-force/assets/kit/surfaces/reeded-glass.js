// SPDX-License-Identifier: MIT
// reeded-glass: a pane of ribbed glass; every rib is a small lens that bends its own
// slice of what is behind it. Behind it stands the host's own picture when it has
// one ([data-ff-behind]), else a few firm shapes in the page's colours. A clear
// strip can be left on the side where the words are.
//   <section data-ff="reeded-glass"><img data-ff-behind src="…" alt="…"><div data-ff-calm>…</div></section>
// opts: rib (px, 34), bend (0.5), frost (0.15), clear (share of the width left without glass, 0), speed (0.03), calm (0.9), seed.
// Ported from Taste Skill 2.6 (MIT, Copyright (c) 2026 Leonxlnx), assets/effects/fluted-glass at bada7b70eb0c; see
// licenses/taste-skill.txt. Changed: a picture may stand behind the glass, our surface and palette, no tilt.
import { ground, mixLab, lift } from './ground.js';
import { COVER, imageReady } from './gl.js';
export const meta = { runsStill: true, near: true };

const FRAG = `
uniform float u_rib, u_bend, u_frost, u_clear, u_speed, u_right, u_has;
uniform vec3 u_kNear, u_kFar, u_k0, u_k1, u_k2; uniform vec4 u_b0, u_b1, u_b2;
uniform sampler2D uBehind; uniform vec2 uBehindSize;
${COVER}
float shape(vec2 p, vec4 b, float t, float firm) { vec2 c = b.xy + 0.14 * vec2(sin(t + b.w), cos(t * 0.8 + b.w * 1.7)); return 1.0 - smoothstep(firm, 1.0, length(p - c) / b.z); }
vec3 field(vec2 q, float t) { vec3 c = mix(u_kNear, u_kFar, smoothstep(-0.6, 0.6, q.x * u_right)); c = mix(c, u_k0, shape(q, u_b0, t, 0.8)); c = mix(c, u_k1, shape(q, u_b1, t * 1.1, 0.7) * 0.92); return mix(c, u_k2, shape(q, u_b2, t * 0.9, 0.5) * 0.85); }
vec3 toLab(vec3 s) { vec3 c = mix(s / 12.92, pow((s + 0.055) / 1.055, vec3(2.4)), step(0.04045, s)); vec3 l = pow(max(vec3(dot(c, vec3(0.4122214708, 0.5363325363, 0.0514459929)), dot(c, vec3(0.2119034982, 0.6806995451, 0.1073969566)), dot(c, vec3(0.0883024619, 0.2817188376, 0.6299787005))), 0.0), vec3(1.0 / 3.0));
  return vec3(dot(l, vec3(0.2104542553, 0.7936177850, -0.0040720468)), dot(l, vec3(1.9779984951, -2.4285922050, 0.4505937099)), dot(l, vec3(0.0259040371, 0.7827717662, -0.8086757660))); }
vec3 behind(vec2 css, float t) { vec2 res = u_res / u_dpr; if (u_has > 0.5) return toLab(texture2D(uBehind, clamp(cover(css / res, uBehindSize, res), 0.001, 0.999)).rgb); return field((css - 0.5 * res) / res.y, t); }
void main() {
  vec2 css = gl_FragCoord.xy / u_dpr, res = u_res / u_dpr;
  float t = u_time * u_speed * 1.6 + u_seed * 0.21, W = max(6.0, u_rib), u = fract(css.x / W), cu = u - 0.5;
  float side = u_right > 0.0 ? css.x - res.x * u_clear : res.x * (1.0 - u_clear) - css.x, glass = u_clear > 0.001 ? smoothstep(-0.5, 0.5, side) : 1.0;
  float slope = cu / sqrt(0.3 - cu * cu), dx = -u_bend * 4.2 * slope * W * glass, o = u_frost * W * 0.6 * glass;       // a cylinder: the bend grows toward the rib's edges
  vec3 col = 0.5 * (behind(css + vec2(dx + o, 0.0), t) + behind(css + vec2(dx - o, 0.0), t));
  col = mix(col, u_kNear, 0.94 * quiet(fx_uv()));
  float line = exp(-pow((u - 0.16) / 0.055, 2.0)), seam = exp(-pow((1.0 - u) / 0.075, 2.0)) + 0.5 * exp(-pow(u / 0.04, 2.0));
  col.x += (line * 0.045 - seam * 0.028 - slope * 0.006) * glass;
  if (u_clear > 0.001) col.x += exp(-pow(side / 1.2, 2.0)) * 0.06 - exp(-max(0.0, -side) / 10.0) * step(side, 0.0) * 0.02;   // the pane's own edge
  gl_FragColor = fx_out(col);
}`;

export default async function mount(el, o, lib) {
  const img = el.querySelector('[data-ff-behind]');
  if (img) await imageReady(img);
  const api = ground(el, { calm: 0.9, ...o }, lib, {
    frag: FRAG, moves: !img, params: { rib: 34, bend: 0.5, frost: 0.15, clear: 0, speed: 0.03 },
    colours: ({ ground: g, ink, second, accent }) => ({ u_has: 0, u_kNear: g, u_kFar: mixLab(g, accent, 0.1), u_k0: accent, u_k1: second, u_k2: lift(mixLab(g, ink, 0.08), 0.06) }),
    place: ({ asp, calm }) => {
      const s = calm[0] <= 0.5 ? 1 : -1, x = Math.min(asp / 2 - 0.12, asp * 0.24);
      return { u_right: s, u_b0: [s * x, 0.06, 0.42, 1.1], u_b1: [s * (x - 0.26), -0.2, 0.24, 3.7], u_b2: [s * Math.min(asp / 2, x + 0.28), -0.28, 0.24, 5.2] };
    },
  });
  if (img) {
    try { api.surface.texture('uBehind', img); api.surface.set('u_has', 1); api.surface.render(); } catch (e) { api.destroy(); throw e; }
    img.style.visibility = 'hidden';
  }
  return { surface: api.surface, destroy() { api.destroy(); if (img) img.style.visibility = ''; } };
}
