// SPDX-License-Identifier: MIT
// engraving: tone made only of parallel lines, as on a banknote or an etched plate:
// they swell in the shadow, thin to hairlines in the light and bend over the form.
// One ink on paper. A still plate, drawn once, unless drift is set. For print,
// money, maps, spirits, botany, anything that was ever engraved.
// It engraves the host's own picture when it has one, and then a loupe under the
// pointer shows the photograph the plate was cut from. Without one it cuts a form.
//   <section data-ff="engraving" style="--ff-c1:<paper>;--ff-c2:<ink>"><img data-ff-behind src="…" alt="…"><div data-ff-calm>…</div></section>
// opts: pitch (px between lines, 6), angle (degrees, 20), bend (0.6), source ("hills" | "sphere", without a picture),
//       cross (crossing lines in the deepest shadow, 0.5), drift (0 still; 0.02 lets the light wander),
//       depth (contrast of a picture, 1.25), glass (radius of the loupe in px, 110; 0 none), calm (1), seed.
// Ported from Taste Skill 2.6 (MIT, Copyright (c) 2026 Leonxlnx), assets/effects/line-engraving at bada7b70eb0c; see
// licenses/taste-skill.txt. Changed: our surface and palette, the quiet place measured from the words, the rosette left out, a picture as the plate.
import { ground, mixLab, PICTURE, pictured } from './ground.js';
export const meta = { runsStill: true, near: true };

const FRAG = `${PICTURE}
uniform float u_depth, u_pitch, u_bend, u_cross, u_drift, u_mode, u_sub, u_lightA, u_angR, u_span;
uniform vec3 u_kPaper, u_kInk, u_form; uniform vec2 u_calmP, u_dir;
float hatch(float s, float gs, float w) { float v = abs(fract(s) - 0.5) * 2.0, aa = max(2.0 * gs / u_dpr, 1e-4); return clamp((min(w, v + aa) - max(-w, v - aa)) / (2.0 * aa), 0.0, 1.0); }
float hill(vec2 p, float t) { return fx_fbm(p * 1.15 + vec2(t, 0.3 * t) + u_seed * 0.31); }
void main() {
  vec2 q = gl_FragCoord.xy / u_dpr, p = fx_p();
  float Hpx = u_res.y / u_dpr, t = u_time * u_drift, ph = u_lightA + 0.5 * sin(t * 5.0), bend = u_bend * 0.4;
  vec3 L = normalize(vec3(cos(ph), sin(ph), 0.85));
  float h = 0.0, a = 0.0, pres = 0.0; vec2 gh = vec2(0.0);      // the height the lines ride over, the ink, where there are lines at all
  if (uHas > 0.5) {                                              // the plate is cut from a picture: its tone is the width of the line, its forms bend it
    vec2 uv = gl_FragCoord.xy / u_res; float r = 7.0 * u_dpr, e = 5.0 * u_dpr, l = toneNear(uv, u_pitch * 0.35 * u_dpr);
    h = toneNear(uv, r); gh = vec2(toneNear(uv + vec2(e / u_res.x, 0.0), r) - h, toneNear(uv + vec2(0.0, e / u_res.y), r) - h) / 5.0;
    l = clamp((l - 0.5) * u_depth + 0.5, 0.0, 1.0); a = u_sub > 0.5 ? 1.0 - l : l; a *= a * (3.0 - 2.0 * a) * 0.35 + 0.65; pres = 1.0; bend = u_bend * u_pitch * 5.0; gh = clamp(gh, -0.06, 0.06);
  } else if (u_mode < 0.5) {
    float R = u_form.z, Rpx = R * Hpx; vec2 r = (p - u_form.xy) / R; float rr = dot(r, r);
    if (rr < 1.0) {
      h = 1.0 - rr; gh = -2.0 * r / Rpx;
      vec3 n = vec3(r, sqrt(1.0 - rr));
      float lam = max(dot(n, L), 0.0), rim = pow(1.0 - n.z, 2.5), lit = 0.06 + 0.66 * lam + 0.3 * pow(max(reflect(-L, n).z, 0.0), 8.0) + (u_sub > 0.5 ? 0.12 : 0.02) * rim * (1.0 - lam);
      a = clamp(u_sub > 0.5 ? 1.0 - lit + 0.4 * rim * lam : lit, 0.0, 1.0); pres = 1.0;
    } else if (u_sub > 0.5) {
      vec2 e = (p - u_form.xy - vec2(-L.x * 0.55 * R, -0.97 * R)) / (R * vec2(1.35, 0.25));
      float sh = exp(-dot(e, e) * 1.1); a = 0.85 * sh; pres = smoothstep(0.04, 0.3, sh);
    }
    bend *= Rpx;
  } else {
    float e = 1.5 / Hpx, h0 = hill(p, t);
    gh = vec2(hill(p + vec2(e, 0.0), t) - h0, hill(p + vec2(0.0, e), t) - h0) / 1.5; h = h0;
    float lit = clamp(0.5 + 1.4 * dot(normalize(vec3(-gh * Hpx * 0.35, 1.0)).xy, L.xy) + 0.25 * h0, 0.0, 1.0);
    pres = smoothstep(0.02, 0.5, dot(p - u_calmP, u_dir) / u_span + 0.15 * h0);
    a = (u_sub > 0.5 ? 1.0 - lit : lit) * pres; bend *= Hpx * 0.5;
  }
  pres *= 1.0 - quiet(fx_uv());
  vec2 d1 = vec2(cos(u_angR), sin(u_angR));
  float cov = hatch((dot(q, d1) + bend * h) / u_pitch, length(d1 + bend * gh) / u_pitch, mix(0.1, 0.9, a) * pres);
  if (u_cross > 0.0 && u_sub > 0.5) {                            // only on paper: on a dark plate the ink is the light
    vec2 d2 = vec2(cos(u_angR + 1.05), sin(u_angR + 1.05));
    cov = 1.0 - (1.0 - cov) * (1.0 - hatch((dot(q, d2) + 0.6 * bend * h) / u_pitch, length(d2 + 0.6 * bend * gh) / u_pitch, 0.68 * u_cross * smoothstep(0.62, 1.0, a) * pres));
  }
  vec3 col = mix(u_kPaper, u_kInk, cov);
  if (uHas > 0.5) col = mix(col, toLab(seenAt(gl_FragCoord.xy / u_res)), glass(gl_FragCoord.xy / u_res));
  gl_FragColor = fx_out(col);
}`;

export default function mount(el, o, lib) {
  return pictured(el, (img) => ground(el, o, lib, {
    frag: FRAG, picture: img, moves: !img && (o.drift ?? 0) > 0, params: { pitch: img ? 5 : 6, bend: 0.6, cross: 0.5, drift: 0, depth: 1.25, glass: img ? 110 : 0 },
    colours: ({ ground: g, ink, dark }) => ({ u_kPaper: g, u_kInk: dark ? mixLab(g, ink, 0.9) : ink, u_sub: dark ? 0 : 1, u_mode: o.source === 'sphere' ? 0 : 1, u_angR: (((o.angle ?? 20) + 90) * Math.PI) / 180 }),
    place: ({ asp, calm }) => {                                // the form stands across from the words and runs off the far edge
      const C = [(calm[0] - 0.5) * asp, 0.5 - calm[1]], sx = C[0] > 0.08 * asp ? -1 : 1, R = 0.48, f = [sx * (asp / 2 - R * 0.62), Math.abs(C[1]) > 0.12 ? -Math.sign(C[1]) * 0.12 : 0.04];
      const far = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => [(x * asp) / 2, y / 2]).sort((a, b) => Math.hypot(b[0] - C[0], b[1] - C[1]) - Math.hypot(a[0] - C[0], a[1] - C[1]))[0], span = Math.max(0.3, Math.hypot(far[0] - C[0], far[1] - C[1]));
      return { u_form: [...f, R], u_lightA: Math.atan2(C[1] - f[1] + 0.35, C[0] - f[0]), u_calmP: C, u_dir: [(far[0] - C[0]) / span, (far[1] - C[1]) / span], u_span: span };
    },
  }));
}
