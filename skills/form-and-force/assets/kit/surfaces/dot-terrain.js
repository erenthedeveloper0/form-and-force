// SPDX-License-Identifier: MIT
// dot-terrain: land drawn as a cloud of points, like a laser scan, seen from low
// over it and heaving slowly. Points are larger on the side the light falls on, the
// crests take the accent, and the land goes quiet behind the words. For a subject
// that is ground, survey, sea or measurement.
//   <section data-ff="dot-terrain" style="--ff-c1:<ground>;--ff-c2:<points>;--ff-c4:<crests>"><div data-ff-calm>…</div></section>
// opts: spacing (px between points at the foot, 14), dot (px, 3.6), amplitude (0.2), waveScale (0.8), speed (0.06),
//       horizon (0.24 of the height from the top), fog (0.4), calm (1), seed.
// Ported from Taste Skill 2.6 (MIT, Copyright (c) 2026 Leonxlnx), assets/effects/dot-terrain at bada7b70eb0c; see
// licenses/taste-skill.txt. Changed: our surface and palette, the quiet place measured from the words.
import { ground, mixLab } from './ground.js';
export const meta = { runsStill: true };

const FRAG = `
uniform float u_spacing, u_dot, u_amplitude, u_waveScale, u_speed, u_horizon, u_fog, u_dark;
uniform vec3 u_kGround, u_kInk, u_kAcc, u_kHaze;
uniform vec2 u_dir, u_off;
float wave(vec2 w, float t) { return fx_noise(w + vec2(0.23 * t, -t) + u_off) * 1.3 + 0.38 * sin(dot(w, u_dir) * 2.1 + t * 1.7); }
float att(float z, float z0) { return 1.0 / (1.0 + 0.6 * max(z / z0 - 1.0, 0.0)); }
void main() {
  float H = u_res.y, hy = u_horizon * H, sp = u_spacing * u_dpr, F = 0.62 * H, z0 = F / sp, cam = (H - hy) * 1.02 / sp;
  float A = u_amplitude * (0.42 * cam + 16.5), k = u_waveScale / 13.0, t = u_time * u_speed * 1.5;
  float sx = gl_FragCoord.x - 0.5 * u_res.x, sy = (H - gl_FragCoord.y) - hy;
  vec3 col = u_kGround;
  float hz = exp(-abs(sy) / ((sy < 0.0 ? 0.16 : 0.07) * H));
  col = mix(col, u_kHaze, hz * hz * 0.35);
  if (sy > 0.5) {
    float z = F * cam / sy;                                  // where this pixel's ray meets the moving ground
    for (int i = 0; i < 3; i++) z = max(F * (cam - A * att(z, z0) * wave(vec2(sx * z / F, z) * k, t)) / sy, 1.0);
    float xw = sx * z / F, a = A * att(z, z0), h0 = wave(vec2(xw, z) * k, t);
    vec3 n = normalize(vec3(-(wave(vec2(xw + 0.7, z) * k, t) - h0) * a / 0.7, 1.0, -(wave(vec2(xw, z + 0.7) * k, t) - h0) * a / 0.7));
    float lit = clamp(dot(n, vec3(-0.46, 0.5, -0.73)) * 1.5 - 0.05, 0.0, 1.0), tone = mix(1.0 - lit, lit, u_dark), size = mix(0.7, 1.35, tone);
    float cov = 0.0;
    for (int m = -1; m <= 1; m++) {
      float zr = max(floor(z + 0.5) + float(m), 1.0), xr = sx * zr / F, hr = A * att(zr, z0) * wave(vec2(xr, zr) * k, t);
      float r = max(0.5 * u_dot * u_dpr * z0 / zr * size, 0.42 * u_dpr), rr = max(r, 0.6);
      for (int j = 0; j < 2; j++) {
        float i = floor(xr) + float(j);
        vec2 jit = fx_hash2(vec2(i, zr) + 71.0) - 0.5;       // every point a little off the grid, so nothing lines up into stripes
        float zi = max(zr + jit.y * 0.5, 0.6);
        float d = length(vec2(sx, sy) - vec2(F * (i + jit.x * 0.62) / zi, F * (cam - hr) / zi));
        cov = max(cov, clamp(rr + 0.5 - d, 0.0, 1.0) * (r * r) / (rr * rr));
      }
    }
    float gy = F * cam / (z * z), gx = F / z, r = 0.5 * u_dot * u_dpr * z0 / z * size, avg = min(1.0, 5.34 * r * r / (gx * gy));
    cov = mix(cov, mix(avg, step(fx_hash(gl_FragCoord.xy + 13.0), avg * 1.6) * 0.8, mix(0.6, 0.3, u_dark)), smoothstep(2.6 * u_dpr, 1.0 * u_dpr, min(gx, gy)));
    float cr = smoothstep(0.1, 0.85, h0 / 1.3);
    float ink = min(1.0, cov * pow(clamp(sy / (H - hy), 0.0, 1.0), 0.3 + 1.05 * u_fog) * 1.25 * mix(0.45, 1.6, smoothstep(0.05, 0.75, tone)) * (0.85 + 0.6 * cr)) * (1.0 - 0.94 * quiet(fx_uv()));
    col = mix(col, mix(u_kInk, u_kAcc, cr * 0.85 * smoothstep(0.05 * H, 0.2 * H, sy)), ink);
  }
  gl_FragColor = fx_out(col);
}`;

export default function mount(el, o, lib) {
  const a = ((o.seed ?? 7) * 2.399) % 6.283;
  return ground(el, o, lib, {
    frag: FRAG, params: { spacing: 14, dot: 3.6, amplitude: 0.2, waveScale: 0.8, speed: 0.06, horizon: 0.24, fog: 0.4 },
    colours: ({ ground: g, ink, accent, dark }) => ({ u_kGround: g, u_kInk: ink, u_kAcc: accent, u_kHaze: mixLab(g, dark ? ink : [1, 0, 0], dark ? 0.1 : 0.35), u_dark: dark ? 1 : 0, u_dir: [Math.cos(a) * 0.4, Math.sin(a) * 0.4 + 0.92], u_off: [((o.seed ?? 7) * 0.173) % 31, ((o.seed ?? 7) * 0.291) % 29] }),
  });
}
