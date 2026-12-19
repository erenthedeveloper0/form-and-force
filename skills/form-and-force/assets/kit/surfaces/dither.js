// SPDX-License-Identifier: MIT
// dither: a photograph printed as an ordered dither in two inks (8x8 Bayer),
// that develops as it scrolls into view and shows the true photograph in a
// circle under the pointer. A treatment that makes stand-in or archive
// photographs one family. The <img> stays in the page for its alt text.
//   <figure data-ff="dither" style="--ff-c1:<paper>;--ff-c2:<ink>"><img src="…" alt="…"></figure>
// opts: cell (px per dot, 2), contrast (1.25), develop (0.6: how much the scroll changes exposure),
//       reveal (px radius under the pointer, 140; 0 turns it off).
// The image must be same-origin or served with CORS.
import { createSurface, COVER, HEAD, imageReady } from './gl.js';
export const meta = { runsStill: true, near: true };

const FRAG = HEAD + COVER + `
uniform sampler2D uImg; uniform vec2 uImgSize;
uniform float uCell, uContrast, uDevelop, uReveal, uDpr;
float b2(vec2 p){ return abs(p.x - p.y) * 2.0 + p.y; }
float bayer8(vec2 p){
  vec2 a = mod(p, 2.0), b = mod(floor(p / 2.0), 2.0), c = mod(floor(p / 4.0), 2.0);
  return (16.0 * b2(a) + 4.0 * b2(b) + b2(c) + 0.5) / 64.0;
}
void main(){
  vec2 frag = gl_FragCoord.xy;
  vec2 cellUv = (floor(frag / (uCell * uDpr)) + 0.5) * (uCell * uDpr) / uRes;
  vec3 src = texture2D(uImg, cover(cellUv, uImgSize, uRes)).rgb;
  float l = dot(src, vec3(0.2126, 0.7152, 0.0722));
  l = clamp((l - 0.5) * uContrast + 0.5 + (uScroll - 0.5) * uDevelop, 0.0, 1.0);
  float d = step(bayer8(floor(frag / (uCell * uDpr))), l);
  vec3 col = mix(uC2, uC1, d);
  vec2 pp = uPointer * uRes;
  float inR = (1.0 - smoothstep(uReveal * uDpr - 2.0, uReveal * uDpr, length(frag - pp))) * uPointerOn * step(0.5, uReveal);
  vec3 photo = texture2D(uImg, cover(vUv, uImgSize, uRes)).rgb;
  gl_FragColor = vec4(mix(col, photo, inR), 1.0);
}`;

export default async function mount(el, o, { still }) {
  const img = await imageReady(el.querySelector('img'));
  const s = createSurface(el, { frag: FRAG, still: !!still, animate: false, textures: { uImg: img }, uniforms: { uCell: o.cell ?? 2, uContrast: o.contrast ?? 1.25, uDevelop: still ? 0 : (o.develop ?? 0.6), uReveal: still ? 0 : (o.reveal ?? 140), uDpr: Math.min(devicePixelRatio || 1, 1.5) } });
  const onScroll = () => s.invalidate();
  if (!still) addEventListener('scroll', onScroll, { passive: true });
  return { destroy() { removeEventListener('scroll', onScroll); s.destroy(); }, surface: s };
}
