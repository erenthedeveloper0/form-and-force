// SPDX-License-Identifier: MIT
// lens: a ground-glass disc lies on a picture and shows it closer: real pixels,
// magnified flat in the middle and bent at the rim, where the colours part as
// they do in a loupe. With a second picture the glass looks through instead: the
// X-ray under the painting, the board under the casing, the plan under the room.
// The glass follows the hand, can be dragged by a finger and moved with the arrow
// keys, and rests somewhere worth looking at, so the picture is composed before
// anybody touches it.
//   <figure data-ff="lens">
//     <img src="large.jpg" width="3000" height="2000" alt="…">
//     <img src="xray.jpg" alt="…" data-ff-under>        optional, the same framing
//   </figure>
// Give it a picture with at least zoom times the pixels it is shown at, or the
// glass only shows blur. Draws only while the glass moves. Without motion or
// WebGL the picture stands as it is.
// opts: size (of the glass, share of the shorter side, 0.34), zoom (2.2; 1 with a second
//       picture), rest ([x, y] 0..1 from the top left, [0.64, 0.42]), label (for the handle).
import { COVER, HEAD, createSurface, imageReady } from './gl.js';
export const meta = { near: true };

const FRAG = HEAD + COVER + `
uniform sampler2D uTop, uUnder; uniform vec2 uTopSize, uUnderSize, uAt; uniform float uTwo, uZoom, uR, uLift;
vec3 under(vec2 uv){ return uTwo > 0.5 ? texture2D(uUnder, cover(uv, uUnderSize, uRes)).rgb : texture2D(uTop, cover(uv, uTopSize, uRes)).rgb; }
void main(){
  float s = min(uRes.x, uRes.y), R = uR * s * (1.0 + 0.04 * uLift), px = 1.0 / s;
  vec2 d = (vUv - uAt) * uRes; float r = length(d) / R;
  vec3 base = texture2D(uTop, cover(vUv, uTopSize, uRes)).rgb;
  float fall = length((vUv - uAt) * uRes + vec2(0.0, R * (0.05 + 0.05 * uLift))) / R;
  base *= 1.0 - 0.34 * (1.0 - smoothstep(0.9, 1.16 + 0.06 * uLift, fall));                // the glass throws a soft shadow
  if (r > 1.02) { gl_FragColor = vec4(base, 1.0); return; }
  float edge = smoothstep(0.62, 1.0, r);
  float pull = mix(1.0 / uZoom, 1.0 / uZoom + 0.85, edge * edge);                          // flat in the middle, squeezed at the rim
  vec2 at = uAt + (vUv - uAt) * pull, split = (vUv - uAt) * edge * edge * 0.045;
  vec3 c = vec3(under(at + split).r, under(at).g, under(at - split).b);
  vec2 n = d / (length(d) + 1e-4);
  float rim = smoothstep(0.955, 0.985, r) * (1.0 - smoothstep(0.985, 1.0, r));
  c += rim * (0.2 + 0.5 * max(0.0, dot(n, normalize(vec2(-0.5, 0.85)))));                   // the ground edge catches the light
  c += 0.07 * smoothstep(0.55, 1.0, r) * max(0.0, dot(n, normalize(vec2(0.5, -0.85))));
  gl_FragColor = vec4(mix(base, c, 1.0 - smoothstep(1.0 - 2.0 / R, 1.0, r)), 1.0);
}`;

export default async function mount(el, o, { narrow }) {
  const under = el.querySelector('img[data-ff-under]');
  const top = [...el.querySelectorAll('img')].find((i) => i !== under);
  if (!top) throw new Error('needs an <img>');
  await Promise.all([imageReady(top), under && imageReady(under)]);
  const rest = o.rest || [0.64, 0.42];
  const size = (o.size ?? (narrow() ? 0.46 : 0.34)) / 2;
  let want = [rest[0], 1 - rest[1]], at = want.slice(), lift = 0, held = 0;
  // The handle: what the keyboard and a finger take hold of. It sits on the glass.
  const handle = Object.assign(document.createElement('button'), { type: 'button', className: 'ff-lens-handle' });
  handle.setAttribute('aria-label', o.label || 'Magnifier. Move it with the arrow keys.');
  const place = () => { handle.style.left = `${at[0] * 100}%`; handle.style.top = `${(1 - at[1]) * 100}%`; };
  const surface = createSurface(el, {
    frag: FRAG, animate: false, dpr: 2,
    textures: under ? { uTop: top, uUnder: under } : { uTop: top },
    uniforms: { uTwo: under ? 1 : 0, uZoom: o.zoom ?? (under ? 1 : 2.2), uR: size, uAt: at, uLift: 0 },
    onFrame({ dt, set }) {
      const k = 1 - Math.exp(-dt * 11);
      at = at.map((v, i) => v + (want[i] - v) * k);
      lift += (held - lift) * (1 - Math.exp(-dt * 8));
      set('uAt', at); set('uLift', lift);
      place();
    },
  });
  const box = () => { const r = el.getBoundingClientRect(), d = Math.min(r.width, r.height) * size * 2; handle.style.width = handle.style.height = `${Math.round(d)}px`; };
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const go = (x, y) => { want = [clamp(x), clamp(y)]; surface.wake(0.9); };
  const point = (e) => { const r = el.getBoundingClientRect(); go((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height); };
  let dragging = false;
  const onMove = (e) => { if (e.pointerType === 'mouse' || dragging) { held = 1; point(e); } };
  const onLeave = () => { held = 0; if (!dragging) go(rest[0], 1 - rest[1]); };
  const onDown = (e) => { if (e.pointerType === 'mouse') return; dragging = true; held = 1; handle.setPointerCapture(e.pointerId); };
  const onUp = () => { dragging = false; held = 0; surface.wake(0.6); };
  const onKey = (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!d) return;
    e.preventDefault();
    const s = e.shiftKey ? 0.12 : 0.04;
    go(want[0] + d[0] * s, want[1] + d[1] * s);
  };
  el.append(handle); box(); place();
  const ro = new ResizeObserver(box); ro.observe(el);
  el.addEventListener('pointermove', onMove, { passive: true }); el.addEventListener('pointerleave', onLeave);
  handle.addEventListener('pointerdown', onDown); handle.addEventListener('pointerup', onUp); handle.addEventListener('pointercancel', onUp); handle.addEventListener('keydown', onKey);
  return {
    surface,
    destroy() { ro.disconnect(); el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave); handle.remove(); surface.destroy(); },
  };
}
