// SPDX-License-Identifier: MIT
// ink-trail: the pointer leaves a trail of ink that spreads, drifts and fades
// across the screen, as if drawn on wet paper. Put the host on <body> for the
// whole page, or on one section to ink only while the pointer is over it; one per page. Fine pointers with motion only.
// It sleeps once the ink has faded and the pointer is still, so an idle page costs nothing.
//   <body data-ff="ink-trail" style="--ff-c2:<ink colour>"> … </body>
// opts: radius (0.035), decay (0.965), drift (0.0015), blend (CSS mix-blend-mode, multiply), scale (resolution, 0.5).
import { HEAD, NOISE, createSurface, palette, pingPong, program } from './gl.js';
export const meta = { pointer: true };

const STEP = HEAD + NOISE + `
uniform sampler2D uPrev; uniform vec2 uA, uB; uniform float uRadius, uDecay, uDrift, uMoving;
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0); return length(pa - ba * h); }
void main(){
  vec2 asp = vec2(uRes.x / uRes.y, 1.0);
  vec2 flow = (vec2(noise(vUv * 3.0 + uTime * 0.1), noise(vUv * 3.0 - uTime * 0.1 + 9.0)) - 0.5) * uDrift;
  float prev = texture2D(uPrev, vUv - flow).r * uDecay;
  float d = seg(vUv * asp, uA * asp, uB * asp);
  float splat = uMoving * smoothstep(uRadius, 0.0, d);
  gl_FragColor = vec4(min(1.0, prev + splat * 0.6), 0.0, 0.0, 1.0);
}`;
const SHOW = HEAD + `
uniform sampler2D uPrev; uniform vec3 uInk;
void main(){ float a = smoothstep(0.02, 0.9, texture2D(uPrev, vUv).r); gl_FragColor = vec4(uInk * a, a); }`;

export default function mount(host, o) {
  const layer = document.createElement('div');
  layer.className = 'ff-ink-layer'; layer.setAttribute('aria-hidden', 'true');
  if (o.blend) layer.style.setProperty('--ff-ink-blend', o.blend);
  document.body.append(layer);
  const decay = o.decay ?? 0.965;
  const fade = decay > 0 && decay < 1 ? Math.min(20, Math.log(0.02) / Math.log(decay) / 60) : 20;   // s until a full stroke is below what SHOW draws
  let last = null, a = [0, 0], b = [0, 0], moving = 0, surface;
  try {
    surface = createSurface(layer, {
      frag: SHOW, animate: false, pointer: false, dpr: o.scale ?? 0.5, uniforms: { uInk: palette(host)[1] },
      setup({ gl }) {
        const p = program(gl, STEP), at = {}, u = (n) => (at[n] ??= gl.getUniformLocation(p, n)), pp = pingPong(gl, 2, 2);
        return {
          resize(w, h) { pp.resize(Math.max(2, w), Math.max(2, h)); },
          step(s) {
            gl.useProgram(p);
            gl.activeTexture(gl.TEXTURE0);
            gl.uniform1i(u('uPrev'), 0); gl.uniform2f(u('uRes'), pp.w, pp.h); gl.uniform1f(u('uTime'), s.t);
            gl.uniform2f(u('uA'), a[0], a[1]); gl.uniform2f(u('uB'), b[0], b[1]);
            gl.uniform1f(u('uRadius'), o.radius ?? 0.035); gl.uniform1f(u('uDecay'), decay);
            gl.uniform1f(u('uDrift'), o.drift ?? 0.0015); gl.uniform1f(u('uMoving'), moving);
            pp.write((prev) => { gl.bindTexture(gl.TEXTURE_2D, prev); gl.drawArrays(gl.TRIANGLES, 0, 3); });
            a = b.slice(); moving *= 0.5;
          },
          draw({ uni, unit }) {
            gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, pp.read); gl.uniform1i(uni('uPrev'), unit);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
          },
          dispose() { pp.dispose(); gl.deleteProgram(p); },
        };
      },
    });
  } catch (e) { layer.remove(); throw e; }
  const onMove = (e) => {
    const p = [e.clientX / innerWidth, 1 - e.clientY / innerHeight];
    if (!last) a = p.slice();
    last = p; b = p; moving = 1;
    surface.wake(fade + 0.3);      // until the ink has gone, then it sleeps
  };
  const onLeave = () => { last = null; moving = 0; };
  // On <body> the whole page inks; on a section only the pointer over it does, and once the section has left the
  // screen its layer goes too: an undisplayed layer draws nothing and keeps no buffers.
  const whole = host === document.body || host === document.documentElement, target = whole ? window : host;
  const io = whole ? null : new IntersectionObserver((es) => { layer.hidden = !es[es.length - 1].isIntersecting; });
  io && io.observe(host);
  target.addEventListener('pointermove', onMove, { passive: true });
  if (!whole) host.addEventListener('pointerleave', onLeave);
  return {
    surface,
    // It is transparent until a hand moves, so a check asks for one stroke across the middle.
    probe() { const was = layer.hidden; layer.hidden = false; surface.size(); a = [0.3, 0.5]; b = [0.7, 0.5]; moving = 1; return () => { onLeave(); layer.hidden = was; surface.wake(fade + 0.3); }; },
    destroy() {
      io && io.disconnect(); target.removeEventListener('pointermove', onMove); host.removeEventListener('pointerleave', onLeave);
      surface.destroy(); layer.remove();
    },
  };
}
