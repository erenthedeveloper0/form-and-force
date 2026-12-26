// SPDX-License-Identifier: MIT
// halftone: a soft form printed as a screen of round dots whose size is the tone,
// as in a magazine under a glass. One ink on paper. For print, press, music, comics
// and posters; at a large cell it is a graphic, at a small one a grey.
// It prints the host's own picture when it has one, in one ink or in two: the second
// (--ff-c4) takes the warm tones at its own angle, as a duotone plate does.
//   <section data-ff="halftone" style="--ff-c1:<paper>;--ff-c2:<ink>;--ff-c4:<second ink>"><img data-ff-behind src="…" alt="…"><div data-ff-calm>…</div></section>
// opts: cell (px, 11), angle (degrees, 30), source ("sphere" | "slope" | "cloud", without a picture), contrast (1.4), drift (0.02),
//       inks (with a picture: 2; 1 for black alone), glass (radius in px of a loupe that shows the picture itself, 0), calm (1), seed.
// Ported from Taste Skill 2.6 (MIT, Copyright (c) 2026 Leonxlnx), assets/effects/halftone-screen at bada7b70eb0c; see
// licenses/taste-skill.txt. Changed: a picture as the plate, a second ink for it, our surface and palette, the quiet place measured from the words.
import { ground, mixLab, PICTURE, pictured } from './ground.js';
export const meta = { runsStill: true, near: true };

const FRAG = `${PICTURE}
uniform float u_inks, u_cell, u_contrast, u_drift, u_mode, u_sub, u_lightA, u_ang, u_span;
uniform vec3 u_kPaper, u_kInk, u_kSecond, u_form; uniform vec2 u_calmP, u_dir;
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
float screen(float a, vec2 g, vec2 cell) { float r = a <= 0.002 ? -1.0 : a < 0.785 ? sqrt(a * 0.31831) : 0.5 + (a - 0.785) * 0.963, aa = 0.7 / (u_cell * u_dpr); return smoothstep(aa, -aa, length(g - cell - 0.5) - r); }      // area-true until the dots touch
vec2 centre(vec2 cell, float ang) { return turn((cell + 0.5) * u_cell, -ang) * u_dpr / u_res; }
void main() {
  vec2 q = gl_FragCoord.xy / u_dpr, g = turn(q, u_ang) / u_cell, cell = floor(g);
  if (uHas < 0.5) { gl_FragColor = fx_out(mix(u_kPaper, u_kInk, screen(amount((centre(cell, u_ang) - 0.5) * u_res / u_res.y), g, cell))); return; }
  float ang2 = u_ang + 0.52; vec2 g2 = turn(q, ang2) / u_cell, cell2 = floor(g2), at = centre(cell, u_ang), at2 = centre(cell2, ang2);
  float r = u_cell * 0.3 * u_dpr, l = clamp((toneNear(at, r) - 0.5) * u_contrast + 0.5, 0.0, 1.0), k = u_sub > 0.5 ? 1.0 - l : l;
  vec3 c = seenAt(at2); float warm = clamp((c.r - c.b) * 1.5 + 0.05, 0.0, 1.0) * step(1.5, u_inks);
  vec3 c1 = seenAt(at); k = clamp(k - 0.42 * clamp((c1.r - c1.b) * 1.5, 0.0, 1.0) * step(1.5, u_inks), 0.0, 1.0);
  vec2 uv = gl_FragCoord.xy / u_res; float hush = 1.0 - quiet(vec2(uv.x, 1.0 - uv.y));
  vec3 col = mix(u_kPaper, u_kSecond, screen(warm * hush, g2, cell2));
  col = mix(col, u_kInk, screen(k * hush * 0.96, g, cell));
  gl_FragColor = fx_out(mix(col, toLab(seenAt(uv)), glass(uv)));
}`;

export default function mount(el, o, lib) {
  return pictured(el, (img) => ground(el, o, lib, {
    frag: FRAG, picture: img, moves: !img && (o.drift ?? 0.02) > 0, params: { cell: img ? 7 : 11, contrast: img ? 1.25 : 1.4, drift: 0.02, inks: 2, glass: 0 },
    colours: ({ ground: g, ink, accent, dark }) => ({ u_kSecond: accent, u_kPaper: g, u_kInk: dark ? mixLab(g, ink, 0.8) : ink, u_sub: dark ? 0 : 1, u_mode: { sphere: 0, slope: 1, cloud: 2 }[o.source] ?? 1, u_ang: ((o.angle ?? 30) * Math.PI) / 180 }),
    place: ({ asp, calm }) => {
      const C = [(calm[0] - 0.5) * asp, 0.5 - calm[1]], sx = C[0] > 0.08 * asp ? -1 : 1, R = 0.5, f = [sx * (asp / 2 - R * 0.62), 0.02];
      const far = [sx * asp / 2, C[1] < 0 ? 0.5 : -0.5], span = Math.max(0.3, Math.hypot(far[0] - C[0], far[1] - C[1]));
      return { u_form: [...f, R], u_lightA: Math.atan2(C[1] - f[1] + 0.35, C[0] - f[0]), u_calmP: C, u_dir: [(far[0] - C[0]) / span, (far[1] - C[1]) / span], u_span: span };
    },
  }));
}
