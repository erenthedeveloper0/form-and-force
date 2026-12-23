// SPDX-License-Identifier: MIT
// window-light: daylight through slats on a wall. A few upright bars of light of
// uneven width stand together on the side away from the words; a pool of light goes
// slowly along them and each breathes in its own time. For rooms, blinds, mornings,
// photography, hotels: a ground that says there is a window, without a picture.
//   <section data-ff="window-light" style="--ff-c1:<wall>;--ff-c4:<light, on a dark wall>"><div data-ff-calm>…</div></section>
// opts: bars (5), lean (degrees, 7), soft (0.5), strength (0.8), speed (0.5), calm (1), seed.
// Adapted from Taste Skill 2.6 (MIT, Copyright (c) 2026 Leonxlnx), assets/effects/soft-light-bars at bada7b70eb0c; see
// licenses/taste-skill.txt. Changed: the light is computed from the wall's colour in one rule, fewer options, our surface.
import { ground, mixLab, lift } from './ground.js';
export const meta = { runsStill: true };

const FRAG = `
uniform float u_soft, u_strength, u_speed; uniform vec3 u_kWall, u_kShade, u_kLight; uniform vec2 u_rot, u_pool, u_win; uniform vec4 u_c0, u_c1, u_w0, u_w1;
float bar(float x, float c, float w, float k, float t, float e) { if (w <= 0.0) return 0.0; float d = abs(x - c), core = 1.0 - smoothstep(w - 0.5 * e, w + e, d); return core * (0.82 + 0.18 * cos(t * (0.39 + 0.24 * fract(k * 0.731)) + k * 2.1)); }
void main() {
  vec2 uv = fx_uv(), p = fx_p(), q = vec2(p.x * u_rot.x - p.y * u_rot.y, p.x * u_rot.y + p.y * u_rot.x); float t = u_time * u_speed * 2.0 + u_seed;
  vec2 d = (q - u_pool - vec2(0.012 * sin(t * 0.29), 0.16 * sin(t * 0.3))) / vec2(0.62, 0.5);
  float pool = exp(-dot(d, d)), e = 0.012 + 0.05 * u_soft, m = 1.0;
  float x = q.x + (fx_vnoise(gl_FragCoord.xy / u_dpr * 1.7) - 0.5) * 0.008;      // a fine grain in the edge, as on plaster
  for (int i = 0; i < 4; i++) { m *= 1.0 - bar(x, i == 0 ? u_c0.x : i == 1 ? u_c0.y : i == 2 ? u_c0.z : u_c0.w, i == 0 ? u_w0.x : i == 1 ? u_w0.y : i == 2 ? u_w0.z : u_w0.w, float(i), t, e);
    m *= 1.0 - bar(x, i == 0 ? u_c1.x : i == 1 ? u_c1.y : i == 2 ? u_c1.z : u_c1.w, i == 0 ? u_w1.x : i == 1 ? u_w1.y : i == 2 ? u_w1.z : u_w1.w, float(i) + 4.0, t, e); }
  float edge = smoothstep(-0.04, 0.3, uv.y) * smoothstep(-0.04, 0.3, 1.0 - uv.y), still = 1.0 - quiet(uv);
  float v = (1.0 - m) * (0.12 + 0.88 * pool) * (1.0 + 0.3 * fx_noise(q * vec2(1.1, 1.4) - vec2(0.0, t * 0.03))) * edge * still * u_strength;
  float win = smoothstep(u_win.x - 0.12, u_win.x, q.x) * (1.0 - smoothstep(u_win.y, u_win.y + 0.12, q.x));
  vec3 col = mix(u_kWall, u_kShade, pool * win * edge * still * (1.0 - smoothstep(0.0, 0.45, v)));                          // the slats' shadow lies only inside the window
  col = mix(col, u_kLight, clamp(v, 0.0, 1.0)); col.x += (fx_vnoise(gl_FragCoord.xy / u_dpr * 0.9 + 17.0) - 0.5) * 0.008;
  gl_FragColor = fx_out(col);
}`;

export default function mount(el, o, lib) {
  const lean = ((o.lean ?? 7) * Math.PI) / 180, n = Math.min(8, Math.max(2, o.bars ?? 5)), rnd = (i) => { const s = Math.sin(((o.seed ?? 7) + i * 3.7) * 12.9898) * 43758.5453; return s - Math.floor(s); };
  return ground(el, o, lib, {
    frag: FRAG, params: { soft: 0.5, strength: 0.9, speed: 0.5 },
    colours: ({ ground: g, accent, dark }) => (dark ? { u_kWall: g, u_kShade: lift(g, 0.035), u_kLight: mixLab(accent, [0.96, accent[1] * 0.3, accent[2] * 0.3], 0.35) } : { u_kWall: g, u_kShade: [Math.max(0, g[0] - 0.09), g[1] - 0.003, g[2] - 0.016], u_kLight: [Math.min(0.995, g[0] + 0.09), g[1] * 0.6, g[2] * 0.6 + 0.008] }),
    place: ({ asp, calm }) => {
      const side = calm[0] <= 0.5 ? 1 : -1, free = asp * (side > 0 ? 1 - calm[0] - calm[2] : calm[0] - calm[2]), W = Math.min(0.95, Math.max(asp * 0.24, free * 0.8)), mid = side * (asp / 2 - W / 2 - 0.05);
      let x = mid - W / 2; const c = Array(8).fill(9), w = Array(8).fill(0), size = Array.from({ length: n }, (_, i) => 0.5 + rnd(i)), sum = size.reduce((a, b) => a + b, 0);
      size.forEach((s, i) => { const room = (s / sum) * W; w[i] = room * (0.24 + 0.1 * rnd(i + 20)); c[i] = x + room / 2; x += room; });     // uneven, as slats are when someone has pulled the cord
      return { u_rot: [Math.cos(lean), -side * Math.sin(lean)], u_pool: [mid, 0.04], u_win: [mid - W / 2, mid + W / 2], u_c0: c.slice(0, 4), u_c1: c.slice(4), u_w0: w.slice(0, 4), u_w1: w.slice(4) };
    },
  });
}
