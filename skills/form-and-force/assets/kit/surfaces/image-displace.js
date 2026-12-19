// SPDX-License-Identifier: MIT
// image-displace: a picture that ripples and splits its colour where the
// pointer passes and settles back when it leaves, as if seen through water or
// a lens. For project images in a portfolio or a lookbook; one family of
// pictures per page. The <img> stays for its alt text and as the fallback.
//   <a data-ff="image-displace" href="…"><img src="…" alt="…"></a>
// opts: strength (0.035), split (0.008), scale (3: noise size).
// The image must be same-origin or served with CORS.
import { createSurface, COVER, HEAD, NOISE, imageReady } from './gl.js';
export const meta = { pointer: true, near: true };

const FRAG = HEAD + NOISE + COVER + `
uniform sampler2D uImg; uniform vec2 uImgSize; uniform float uStrength, uSplit, uNoise;
void main(){
  vec2 uv = vUv;
  float d = distance(uv * vec2(uRes.x / uRes.y, 1.0), uPointer * vec2(uRes.x / uRes.y, 1.0));
  float k = uPointerOn * smoothstep(0.6, 0.0, d);
  vec2 n = vec2(noise(uv * uNoise + uTime * 0.4), noise(uv * uNoise - uTime * 0.35 + 7.0)) - 0.5;
  vec2 off = n * uStrength * k;
  vec2 dir = normalize(uv - uPointer + 1e-4) * uSplit * k;
  float r = texture2D(uImg, cover(uv + off + dir, uImgSize, uRes)).r;
  float g = texture2D(uImg, cover(uv + off, uImgSize, uRes)).g;
  float b = texture2D(uImg, cover(uv + off - dir, uImgSize, uRes)).b;
  gl_FragColor = vec4(r, g, b, 1.0);
}`;

export default async function mount(el, o) {
  const img = await imageReady(el.querySelector('img'));
  const s = createSurface(el, { frag: FRAG, animate: false, textures: { uImg: img }, uniforms: { uStrength: o.strength ?? 0.035, uSplit: o.split ?? 0.008, uNoise: o.scale ?? 3 } });
  return { destroy: s.destroy, surface: s };
}
