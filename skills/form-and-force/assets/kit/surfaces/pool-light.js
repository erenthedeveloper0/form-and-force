// SPDX-License-Identifier: MIT
// pool-light: sunlight on the floor of a pool: one net of bright curved lines that
// gather and spread with the water. It takes the page's own colour for the water.
// For baths, sea, water, glass, a summer; never as a neutral "tech" ground.
//   <section data-ff="pool-light" style="--ff-c1:<water>;--ff-c4:<light>"><div data-ff-calm>…</div></section>
// opts: scale (cells in the height, 5), speed (0.15), strength (0.75), waver (0.62), calm (1), seed.
// Ported from Taste Skill 2.6 (MIT, Copyright (c) 2026 Leonxlnx), assets/effects/caustics at bada7b70eb0c; see
// licenses/taste-skill.txt. Changed: our surface and palette, the quiet place measured from the words.
import { ground, mixLab, lift } from './ground.js';
export const meta = { runsStill: true };

const FRAG = `
uniform float u_scale, u_speed, u_strength, u_waver; uniform vec3 u_kDeep, u_kShallow, u_kLight;
vec2 point(vec2 id, float t) { vec2 h = fx_hash2(id); return 0.5 + 0.36 * vec2(sin(t * (0.7 + 0.6 * h.x) + FX_TAU * h.y), cos(t * (0.6 + 0.6 * h.y) + FX_TAU * h.x)); }
vec2 edges(vec2 p, float t) {                                    // to the nearest border between two cells, and to the nearest knot of three
  vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0, c = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = g + point(i + g, t) - f; float d = dot(o, o); if (d < a) { c = b; b = a; a = d; } else if (d < b) { c = b; b = d; } else if (d < c) c = d; }
  return vec2(sqrt(b), sqrt(c)) - sqrt(a);
}
void main() {
  vec2 uv = fx_uv(), P = vec2(uv.x * u_res.x / u_res.y, uv.y), q = P * u_scale + u_seed; float t = u_time * u_speed + u_seed;
  q += (vec2(fx_noise(q * 0.33 + vec2(t * 0.2, 1.7)), fx_noise(q * 0.33 + vec2(4.1, -t * 0.18))) + 0.75 * vec2(fx_noise(q * 0.8 + vec2(-t * 0.27, 8.3)), fx_noise(q * 0.8 + vec2(2.9, t * 0.25)))) * u_waver * 1.4;
  vec2 e = edges(q, t * 1.2);
  float F = smoothstep(-0.35, 0.4, fx_fbm(P * 1.25 + vec2(t * 0.05, -t * 0.04) + 7.0)), knot = 1.0 - smoothstep(0.0, 0.32, e.y), w = max(mix(0.004, 0.03, F) * (1.0 + 1.2 * knot * F), 1.2 * u_scale / u_res.y);
  float s = mix(0.06, 0.025, F), I = pow(1.0 - smoothstep(0.0, w, e.x), 1.6) * smoothstep(0.15, 0.7, F) + exp(-e.x * e.x / (s * s)) * mix(0.2, 0.42, F) + pow(w / (e.x + w), 1.5) * 0.3 * F + exp(-e.x * 3.5) * 0.08;
  float patchy = smoothstep(-0.5, 0.5, fx_fbm(P * 0.55 + vec2(-t * 0.03, t * 0.022) + 3.0)), m = quiet(uv);
  I *= (1.0 + 0.8 * knot * F) * mix(0.5, 1.0, patchy) * (1.0 - 0.95 * m) * u_strength;
  gl_FragColor = fx_out(mix(mix(mix(u_kDeep, u_kShallow, patchy), u_kShallow, m * 0.8), u_kLight, clamp(I, 0.0, 1.0)));
}`;

export default function mount(el, o, lib) {
  return ground(el, o, lib, {
    frag: FRAG, params: { scale: 5, speed: 0.15, strength: 0.75, waver: 0.62 },
    colours: ({ ground: g, ink, accent, dark }) => ({ u_kDeep: lift(g, dark ? -0.025 : -0.07), u_kShallow: lift(g, dark ? 0.045 : -0.012), u_kLight: dark ? mixLab([0.93, g[1] * 0.5, g[2] * 0.5], accent[0] > 0.6 ? accent : ink, 0.3) : [Math.min(0.998, g[0] + 0.12), g[1] * 0.45, g[2] * 0.45] }),
  });
}
