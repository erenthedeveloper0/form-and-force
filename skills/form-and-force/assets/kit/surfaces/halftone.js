// SPDX-License-Identifier: MIT
// halftone: a soft form printed as a screen of round dots whose size is the tone,
// as in a magazine under a glass. One ink on paper. For print, press, music, comics
// and posters; at a large cell it is a graphic, at a small one a grey.
//   <section data-ff="halftone" style="--ff-c1:<paper>;--ff-c2:<ink>"><div data-ff-calm>…</div></section>
// opts: cell (px, 11), angle (degrees, 30), source ("sphere" | "slope" | "cloud"), contrast (1.4), drift (0.02),
//       calm (1), seed.
// Ported from Taste Skill 2.6 (MIT, Copyright (c) 2026 Leonxlnx), assets/effects/halftone-screen at bada7b70eb0c; see
// licenses/taste-skill.txt. Changed: one ink, our surface and palette, the quiet place measured from the words.
import { ground, mixLab } from './ground.js';
export const meta = { runsStill: true };

const FRAG = `
uniform float u_cell, u_contrast, u_drift, u_mode, u_sub, u_lightA, u_ang, u_span;
uniform vec3 u_kPaper, u_kInk, u_form; uniform vec2 u_calmP, u_dir;
vec2 turn(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
float amount(vec2 p) {                                         // the share of a cell its dot covers
  float t = u_time * u_drift, a = 0.0;
  if (u_mode < 0.5) {
    vec2 r = (p - u_form.xy - 0.012 * vec2(sin(t * 3.0), cos(t * 2.3))) / u_form.z; float l = length(r);
    if (l > 1.0) return 0.0;
    float ph = u_lightA + 0.5 * sin(t * 5.0); vec3 L = normalize(vec3(cos(ph), sin(ph), 0.9)), n = vec3(r, sqrt(1.0 - l * l));
    float lam = max(dot(n, L), 0.0), lit = 0.05 + 0.72 * lam + 0.18 * pow(max(reflect(-L, n).z, 0.0), 4.0);
    a = u_sub > 0.5 ? 1.0 - lit + 0.25 * pow(1.0 - n.z, 2.5) * lam : lit;
  } else {
    float s = dot(p - u_calmP, u_dir) / u_span;
    a = u_mode < 1.5 ? smoothstep(0.08, 1.0, s + 0.18 * fx_noise(p * 1.3 + vec2(t * 2.0, 2.0))) : smoothstep(0.1, 0.75, fx_fbm(p * 1.25 + vec2(t * 2.0, -t * 1.4) + u_seed) * 0.75 + s * 0.85 - 0.12);
  }
  a *= 1.0 - quiet(vec2(p.x * u_res.y / u_res.x + 0.5, 0.5 - p.y));
  return clamp((a - 0.42) * u_contrast + 0.42, 0.0, 1.0) * (u_sub > 0.5 ? 0.9 : 0.6) * step(0.003, a);
}
void main() {
  vec2 g = turn(gl_FragCoord.xy / u_dpr, u_ang) / u_cell, cell = floor(g);
  float a = amount((turn((cell + 0.5) * u_cell, -u_ang) * u_dpr - 0.5 * u_res) / u_res.y);
  float r = a <= 0.002 ? -1.0 : a < 0.785 ? sqrt(a * 0.31831) : 0.5 + (a - 0.785) * 0.963, aa = 0.7 / (u_cell * u_dpr);      // area-true until the dots touch
  gl_FragColor = fx_out(mix(u_kPaper, u_kInk, smoothstep(aa, -aa, length(g - cell - 0.5) - r)));
}`;

export default function mount(el, o, lib) {
  return ground(el, o, lib, {
    frag: FRAG, moves: (o.drift ?? 0.02) > 0, params: { cell: 11, contrast: 1.4, drift: 0.02 },
    colours: ({ ground: g, ink, dark }) => ({ u_kPaper: g, u_kInk: dark ? mixLab(g, ink, 0.8) : ink, u_sub: dark ? 0 : 1, u_mode: { sphere: 0, slope: 1, cloud: 2 }[o.source] ?? 1, u_ang: ((o.angle ?? 30) * Math.PI) / 180 }),
    place: ({ asp, calm }) => {
      const C = [(calm[0] - 0.5) * asp, 0.5 - calm[1]], sx = C[0] > 0.08 * asp ? -1 : 1, R = 0.5, f = [sx * (asp / 2 - R * 0.62), 0.02];
      const far = [sx * asp / 2, C[1] < 0 ? 0.5 : -0.5], span = Math.max(0.3, Math.hypot(far[0] - C[0], far[1] - C[1]));
      return { u_form: [...f, R], u_lightA: Math.atan2(C[1] - f[1] + 0.35, C[0] - f[0]), u_calmP: C, u_dir: [(far[0] - C[0]) / span, (far[1] - C[1]) / span], u_span: span };
    },
  });
}
