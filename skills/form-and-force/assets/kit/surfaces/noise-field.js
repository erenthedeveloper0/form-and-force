// SPDX-License-Identifier: MIT
// noise-field: a slow field of colour folded on itself (domain-warped noise),
// in the page's own palette, bending away from the pointer. For a ground that
// is a material, not a gradient: smoke, silk, a tide, heat. One per page.
//   <section data-ff="noise-field" style="--ff-c1:…;--ff-c2:…;--ff-c3:…;--ff-c4:…"> … </section>
// opts: scale (2.2), speed (0.05), warp (3.5), grain (0.06), pointer (true), seed.
// Fallback: the section's CSS background (ff-kit.css paints the palette).
import { createSurface, HEAD, NOISE } from './gl.js';
export const meta = { runsStill: true };

const FRAG = HEAD + NOISE + `
uniform float uScale, uSpeed, uWarp, uGrain, uPointerK;
void main(){
  vec2 asp = vec2(uRes.x / uRes.y, 1.0);
  vec2 p = (vUv - 0.5) * asp * uScale;
  float t = uTime * uSpeed + uSeed;
  vec2 m = (uPointer - 0.5) * asp * uScale;
  vec2 away = p - m;
  p += uPointerK * uPointerOn * 0.45 * exp(-dot(away, away) * 1.2) * normalize(away + 1e-4);
  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3) - t * 0.8));
  vec2 r = vec2(fbm(p + uWarp * q + vec2(1.7, 9.2) + 0.15 * t), fbm(p + uWarp * q + vec2(8.3, 2.8) + 0.126 * t));
  float f = fbm(p + uWarp * r);
  vec3 col = mix(uC1, uC2, clamp(f * f * 2.4, 0.0, 1.0));
  col = mix(col, uC3, clamp(length(q) * 0.75, 0.0, 1.0));
  col = mix(col, uC4, clamp(pow(r.x, 3.0) * 1.4, 0.0, 1.0));
  col += (hash(vUv * uRes + fract(t)) - 0.5) * uGrain;
  gl_FragColor = vec4(col, 1.0);
}`;

export default function mount(el, o, { still }) {
  const s = createSurface(el, { frag: FRAG, still: !!still, uniforms: { uScale: o.scale ?? 2.2, uSpeed: o.speed ?? 0.05, uWarp: o.warp ?? 3.5, uGrain: o.grain ?? 0.06, uPointerK: o.pointer === false ? 0 : 1, ...(o.seed != null ? { uSeed: o.seed } : {}) } });
  return { destroy: s.destroy, surface: s };
}
