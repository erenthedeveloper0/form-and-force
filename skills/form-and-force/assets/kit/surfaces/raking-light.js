// SPDX-License-Identifier: MIT
// raking-light: a picture is lit from the side, low, the way a conservator looks at a canvas or a carver at a stone. The
// surface that the photograph holds comes forward: weave, chisel marks, glaze, print, brushwork. The hand carries the lamp;
// at the edge of the picture it lies almost flat and the shadows are long, over the middle it stands high and the surface
// goes quiet again.
//   <figure data-ff="raking-light"><img src="linen-2400.webp" width="2400" height="1600" alt="…"></figure>
//   <figure data-ff="raking-light"><img src="relief.webp" alt="…"><img src="relief-height.png" alt="" data-ff-height></figure>
// The height is read from the picture's own tones, which is right for surfaces of one material in even light and wrong for
// scenes and faces; a height map, scanned or drawn (assets.mjs material brings one with its surfaces), is always better.
// A slider goes round the picture with the lamp, so the keyboard has it too. Draws only while the lamp moves. Under reduced
// motion there is one lit frame, and the lamp still goes where it is put. Without WebGL the picture stands as it is.
// opts: from (where the light comes from at rest, degrees clockwise from the top, 300), low (how low it lies at rest, 0..1, 0.72),
//       depth (how deep the surface is, 1), bare (0..1: how much of the picture's own colour is taken away to see the form alone, 0), tone (the colour
//       of the bare surface, --ff-c1), label ("Direction of the light").
import { COVER, HEAD, createSurface, imageReady, rgb } from './gl.js';
export const meta = { near: true, runsStill: true };

const FRAG = HEAD + COVER + `
uniform sampler2D uPic, uHigh; uniform vec2 uPicSize, uHighSize, uLamp; uniform float uTwo, uDepth, uBare; uniform vec3 uTone;
float tone(vec2 p){ return dot(texture2D(uPic, cover(p, uPicSize, uRes)).rgb, vec3(0.299, 0.587, 0.114)); }
float high(vec2 p){ return uTwo > 0.5 ? texture2D(uHigh, cover(p, uHighSize, uRes)).r : tone(p); }
// Two readings of the surface, fine and broad, so that grain and form both catch the light.
vec2 slope(vec2 p, float s){ vec2 e = s / uRes; return vec2(high(p + vec2(e.x, 0.0)) - high(p - vec2(e.x, 0.0)), high(p + vec2(0.0, e.y)) - high(p - vec2(0.0, e.y))); }
void main(){
  vec3 pic = texture2D(uPic, cover(vUv, uPicSize, uRes)).rgb;
  float k = max(uRes.y / 900.0, 0.5), low = clamp(length(uLamp), 0.0, 1.0), up = mix(1.35, 0.2, low); vec2 dir = uLamp / max(length(uLamp), 1e-3);
  vec2 g = slope(vUv, 1.2 * k) * 1.25 + slope(vUv, 3.5 * k) * 0.9 + slope(vUv, 10.0 * k) * 0.55;
  vec3 n = normalize(vec3(-g * 3.4 * uDepth, 1.0)), l = normalize(vec3(dir, up));
  float flat_ = l.z, d = max(dot(n, l), 0.0);
  // what stands between this point and the lamp: a short walk toward it
  float h0 = high(vUv), shade = 0.0; for (int i = 1; i <= 9; i++) { float t = float(i) / 9.0, reach = t * t * 46.0 * k; float over = high(vUv + dir * reach / uRes) - h0 - t * t * up * 0.62; shade = max(shade, over * (1.0 - t * 0.55)); }
  float lit = d / max(flat_, 0.12), dark = 1.0 - clamp(shade * 2.6 * uDepth, 0.0, 0.72) * low;
  float fall = mix(1.0, 0.62 + 0.62 * smoothstep(-0.75, 0.75, dot((vUv - 0.5) * 2.0, dir)), low);                  // nearer the lamp is brighter
  float light = mix(1.0, clamp(lit, 0.0, 2.1), 0.34 + 0.52 * low) * dark * fall;
  vec3 base = mix(pic, uTone * (0.72 + 0.28 * h0), uBare);
  vec3 warm = mix(vec3(1.0), vec3(1.05, 1.0, 0.93), low), cool = mix(vec3(1.0), vec3(0.9, 0.95, 1.06), low);
  vec3 c = base * light * mix(cool, warm, clamp(light, 0.0, 1.0));
  gl_FragColor = vec4(c / (1.0 + max(max(c.r, max(c.g, c.b)) - 0.92, 0.0)), 1.0);
}`;

export default async function mount(el, o, { still }) {
  const map = el.querySelector('img[data-ff-height]'), img = [...el.querySelectorAll('img')].find((i) => i !== map);
  if (!img) throw new Error('needs an <img>');
  await Promise.all([imageReady(img), map && imageReady(map)]);
  const rest = [o.from ?? 300, Math.min(1, Math.max(0, o.low ?? 0.72))], vec = (deg, r) => [Math.sin((deg * Math.PI) / 180) * r, Math.cos((deg * Math.PI) / 180) * r];
  let home = vec(...rest), want = home.slice(), at = want.slice();
  const lamp = Object.assign(document.createElement('input'), { type: 'range', min: 0, max: 359, step: 5, value: rest[0], className: 'ff-lamp' });
  lamp.setAttribute('aria-label', o.label || 'Direction of the light'); lamp.setAttribute('aria-valuetext', `${rest[0]}°`);
  const surface = createSurface(el, { frag: FRAG, animate: false, pointer: false, still: false, textures: map ? { uPic: img, uHigh: map } : { uPic: img },
    uniforms: { uTwo: map ? 1 : 0, uDepth: o.depth ?? 1, uBare: o.bare ?? 0, uTone: rgb(o.tone || getComputedStyle(el).getPropertyValue('--ff-c1').trim() || '#d8d2c6') || [0.85, 0.82, 0.78], uLamp: at },
    onFrame({ dt, set }) { const k = still ? 1 : 1 - Math.exp(-dt * 7); at = at.map((v, i) => v + (want[i] - v) * k); set('uLamp', at); } });
  const move = (to) => { want = to; if (still) { at = want.slice(); surface.invalidate(); } else surface.wake(1.1); };
  const onMove = (e) => { if (e.pointerType === 'touch' && !e.isPrimary) return; const r = el.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 2 - 1, y = 1 - ((e.clientY - r.top) / r.height) * 2, d = Math.hypot(x, y), k = Math.min(1, Math.max(0.12, d)) / Math.max(d, 1e-3); move([x * k, y * k]); };
  const onLeave = () => move(home), onInput = () => { lamp.setAttribute('aria-valuetext', `${lamp.value}°`); home = vec(+lamp.value, Math.max(rest[1], 0.6)); move(home); };
  el.addEventListener('pointermove', onMove, { passive: true }); el.addEventListener('pointerleave', onLeave); lamp.addEventListener('input', onInput); el.append(lamp);
  return { surface, destroy() { el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave); lamp.removeEventListener('input', onInput); lamp.remove(); surface.destroy(); } };
}
