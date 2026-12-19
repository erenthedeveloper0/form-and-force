// SPDX-License-Identifier: MIT
// contour: a drawn map of a terrain that does not exist: isolines of a slow
// noise field, a few heavier index lines, the pointer raising a hill under it.
// For architecture, landscape, place and survey subjects; quiet enough to
// carry type. Lines are drawn with a measured width, so they stay crisp.
//   <section data-ff="contour" style="--ff-c1:<ground>;--ff-c2:<line>;--ff-c4:<index line>"> … </section>
// opts: lines (14), scale (1.6), speed (0.02), width (px, 1), index (every n lines, 5), seed.
import { createSurface, HEAD, NOISE } from './gl.js';
export const meta = { runsStill: true };

const FRAG = HEAD + NOISE + `
uniform float uLines, uScale, uSpeed, uWidth, uIndex, uDpr;
float height(vec2 p, float t){
  vec2 m = (uPointer - 0.5) * vec2(uRes.x / uRes.y, 1.0) * uScale;
  float hill = uPointerOn * 0.22 * exp(-dot(p - m, p - m) * 2.5);
  return fbm(p * 0.9 + vec2(t, -t * 0.6)) + hill;
}
void main(){
  vec2 asp = vec2(uRes.x / uRes.y, 1.0);
  vec2 p = (vUv - 0.5) * asp * uScale;
  float t = uTime * uSpeed + uSeed;
  float e = uScale / uRes.y;
  float h = height(p, t);
  vec2 g = vec2(height(p + vec2(e, 0.0), t) - h, height(p + vec2(0.0, e), t) - h) / e;
  float k = h * uLines;
  float px = abs(fract(k) - 0.5) / max(length(g) * uLines * e, 1e-4);
  float n = floor(k);   // the line at k = n + 0.5 belongs to n on both of its sides
  float isIndex = step(0.5, 1.0 - step(0.01, abs(mod(n, uIndex))));
  float w = uWidth * uDpr * (1.0 + isIndex);
  float line = 1.0 - smoothstep(w * 0.5, w * 0.5 + 1.0, px);
  vec3 ink = mix(uC2, uC4, isIndex);
  gl_FragColor = vec4(mix(uC1, ink, line * (0.55 + 0.45 * isIndex)), 1.0);
}`;

export default function mount(el, o, { still }) {
  const s = createSurface(el, { frag: FRAG, still: !!still, uniforms: { uLines: o.lines ?? 14, uScale: o.scale ?? 1.6, uSpeed: o.speed ?? 0.02, uWidth: o.width ?? 1, uIndex: o.index ?? 5, uDpr: Math.min(devicePixelRatio || 1, 1.5), ...(o.seed != null ? { uSeed: o.seed } : {}) } });
  return { destroy: s.destroy, surface: s };
}
