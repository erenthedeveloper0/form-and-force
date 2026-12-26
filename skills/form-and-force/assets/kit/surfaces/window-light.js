// SPDX-License-Identifier: MIT
// window-light: the sun comes in at the side and a window lies on the wall. It is built the way such light falls: the glass
// stands in the wall beside this one, so its uprights stay upright, its crossbars slant, and every edge is sharp near the
// window and softer the further it has come. Something grows outside, and its shadow moves when the air does.
//   <section data-ff="window-light" style="--ff-c1:<wall>;--ff-c2:<words>;--ff-c4:<light>"><div data-ff-calm>…</div></section>
// The light takes the largest place the words leave free and slants away from them. The wall wants a colour with some
// depth: on white there is nothing for the sun to add.
// opts: panes ([across, down], [2, 3]), slats (a blind of so many, 0), leaves (0..1, 0.7), sun (how steeply it falls, 0.1..1, 0.42),
//       soft (1), strength (0..1, 0.85), speed (1), calm (1), seed.
import { ground, mixLab } from './ground.js';
export const meta = { runsStill: true };

const FRAG = `
uniform float u_soft, u_strength, u_speed, u_sun, u_leaves, u_slats; uniform vec2 u_panes; uniform vec3 u_kWall, u_kLight; uniform vec4 u_glassAt; uniform float u_side;
float band(float a, float lo, float hi, float e) { return smoothstep(lo - e, lo + e, a) - smoothstep(hi - e, hi + e, a); }
// The shade of leaves: pointed ovals set along a twig, thick where a slow noise says there is a branch, each turning a little in the air.
float leaves(vec2 q, float size, float e, float t) {
  vec2 f = q / size, cell = floor(f); float s = 0.0, twig = fx_noise(q * 2.1 + 7.0) * 2.4 + 0.5;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = cell + vec2(float(x), float(y)), h = fx_hash2(c + 40.0); float grows = step(0.0, fx_noise(c * size * 2.6 + 3.1) + 0.1 + (h.x - 0.5) * 0.3);
    float a = twig + (h.y > 0.5 ? 0.75 : -0.75) + (h.x - 0.5) * 0.7 + 0.16 * sin(t * (0.8 + h.x) + h.y * 40.0); vec2 d = f - c - 0.25 - 0.5 * h; d = vec2(d.x * cos(a) + d.y * sin(a), -d.x * sin(a) + d.y * cos(a)) / (0.72 + 0.4 * h.y);
    s = max(s, grows * (1.0 - smoothstep(-e / size, e / size, (abs(d.y) - 0.27 * (1.0 - d.x * d.x)) * 0.9)) * step(abs(d.x), 1.3));
  }
  return s;
}
void main() {
  vec2 uv = fx_uv(), p = fx_p(); float t = u_time * u_speed + u_seed;
  float x = (p.x - u_glassAt.x) * u_side, W = u_glassAt.z, H = u_glassAt.w, far = clamp(x / W, 0.0, 1.0);      // how far along the wall, away from the window
  float y = u_glassAt.y - (p.y + u_sun * x), e = u_soft * (0.0035 + 0.02 * far);                                // the crossbars slant, the uprights do not
  float lit = band(x, 0.0, W, e) * band(y, 0.0, H, e);
  for (int i = 1; i < 6; i++) { if (float(i) < u_panes.x) lit *= 1.0 - band(x, W * float(i) / u_panes.x - 0.011, W * float(i) / u_panes.x + 0.011, e); if (float(i) < u_panes.y) lit *= 1.0 - band(y, H * float(i) / u_panes.y - 0.008, H * float(i) / u_panes.y + 0.008, e); }
  if (u_slats > 0.5) { float each = H / u_slats; lit *= smoothstep(-1.0, 1.0, (cos(y / each * 6.28318) + 0.12) * each / (e * 5.0 + 0.002)); }
  if (u_leaves > 0.0) {
    vec2 air = vec2(fx_noise(vec2(t * 0.21, 1.0)), fx_noise(vec2(t * 0.17, 9.0))) * 0.03 * (0.4 + far), q = vec2(x, y) + air;
    float near = leaves(q, 0.052, e * 1.3 + 0.003, t), back = leaves(q + air * 1.6 + 5.3, 0.085, e * 2.4 + 0.014, t * 0.8);
    lit *= 1.0 - min(1.0, u_leaves * 1.25) * max(near * 0.95, back * 0.62);
  }
  float plaster = fx_noise(p * vec2(34.0, 22.0)) * 0.5 + fx_vnoise(gl_FragCoord.xy / u_dpr * 0.8) - 0.5;         // light along a wall finds what the trowel left
  float cloud = 0.9 + 0.16 * fx_noise(vec2(t * 0.06, 4.0)), glow = exp(-3.2 * length(vec2(max(abs(x - W * 0.5) - W * 0.5, 0.0), max(abs(y - H * 0.5) - H * 0.5, 0.0)))) * 0.07;
  float v = clamp((lit * (0.94 + 0.1 * plaster) * (1.04 - 0.2 * far) * (1.0 - quiet(uv)) + glow) * cloud * u_strength, 0.0, 1.0);
  vec3 wall = pow(fx_rgb(u_kWall), vec3(2.2)) * (1.0 + 0.012 * plaster), sun = pow(fx_rgb(u_kLight), vec3(2.2));
  gl_FragColor = vec4(pow(mix(wall, sun, v), vec3(1.0 / 2.2)) + (fx_hash(gl_FragCoord.xy + 3.0) - 0.5) / 255.0, 1.0);
}`;

// The roomiest of the four places beside the words (a strip is not room), in heights from the middle: [left, right, bottom, top].
function free(asp, [cx, cy, hw, hh]) {
  const l = (cx - hw - 0.5) * asp, r = (cx + hw - 0.5) * asp, t = 0.5 - cy + hh, b = 0.5 - cy - hh, a = asp / 2;
  const size = ([x0, x1, y0, y1]) => (x1 - x0) * (y1 - y0) * Math.min(x1 - x0, y1 - y0);
  return [[r, a, -0.5, 0.5], [-a, l, -0.5, 0.5], [-a, a, t, 0.5], [-a, a, -0.5, b]].reduce((best, one) => (size(one) > size(best) ? one : best));
}

export default function mount(el, o, lib) {
  const sun = Math.min(1, Math.max(0.1, o.sun ?? 0.42)), panes = o.panes || [2, 3];
  return ground(el, o, lib, {
    frag: FRAG, params: { soft: 1, strength: 0.85, speed: 1, leaves: 0.7, slats: 0 },
    colours: ({ ground: g, accent }) => ({ u_kWall: g, u_kLight: mixLab(g, accent[0] > g[0] + 0.08 ? accent : [0.985, 0.006, 0.045], 0.86), u_sun: sun, u_panes: panes }),
    place: ({ asp, calm }) => {
      const [x0, x1, y0, y1] = free(asp, calm), tall = y1 - y0 > 0.9, out = tall ? 0.03 : 0.04 * asp, right = (x0 + x1) / 2 >= (calm[0] - 0.5) * asp, low = calm[1] > 0.5;
      const side = tall ? (right === low ? 1 : -1) : calm[0] > 0.5 ? -1 : 1, from = x0 + (tall && !right ? -out : 0.05), to = x1 + (tall && right ? out : -0.05), W = Math.max(0.2, Math.min(to - from, 1.25));   // never wider than a wall would let it be
      const start = tall ? (right ? to - W : from) : (from + to - W) / 2, top = y1 + 0.02, H = Math.max(0.22, (y1 - y0) * 0.96 - sun * W);
      return { u_side: side, u_glassAt: [side > 0 ? start : start + W, top, W, H] };
    },
  });
}
