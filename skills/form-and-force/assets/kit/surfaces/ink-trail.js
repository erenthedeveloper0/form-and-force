// SPDX-License-Identifier: MIT
// ink-trail: the pointer leaves a trail of ink that spreads, drifts and fades
// across the screen, as if drawn on wet paper. Put the host on <body> for the
// whole page, or on one section to ink only while the pointer is over it; one per page. Fine pointers with motion only. It sleeps once
// the ink has faded and the pointer is still, so an idle page costs nothing.
//   <body data-ff="ink-trail" style="--ff-c2:<ink colour>"> … </body>
// opts: radius (0.035), decay (0.965), drift (0.0015), blend (CSS mix-blend-mode, multiply), scale (resolution, 0.5).
import { HEAD, NOISE, context, program, triangle, pingPong, palette } from './gl.js';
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
  const canvas = document.createElement('canvas');
  canvas.className = 'ff-ink-layer'; canvas.setAttribute('aria-hidden', 'true');
  if (o.blend) canvas.style.setProperty('--ff-ink-blend', o.blend);
  document.body.append(canvas);
  const gl = context(canvas, { premultipliedAlpha: true });
  const pStep = program(gl, STEP), pShow = program(gl, SHOW);
  const buf = triangle(gl);
  const scale = o.scale ?? 0.5;
  let w = 0, h = 0, pp = null, raf = 0, last = null, a = [0, 0], b = [0, 0], moving = 0, idle = 0;
  const ink = palette(host)[1];
  const alloc = () => {
    w = canvas.width = Math.max(2, Math.round(innerWidth * scale)); h = canvas.height = Math.max(2, Math.round(innerHeight * scale));
    canvas.style.width = '100%'; canvas.style.height = '100%';
    pp ? pp.resize(w, h) : (pp = pingPong(gl, w, h));
  };
  const u = (p, n) => gl.getUniformLocation(p, n);
  const frame = (t) => {
    raf = 0;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(pStep);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u(pStep, 'uPrev'), 0); gl.uniform2f(u(pStep, 'uRes'), w, h); gl.uniform1f(u(pStep, 'uTime'), t / 1000);
    gl.uniform2f(u(pStep, 'uA'), a[0], a[1]); gl.uniform2f(u(pStep, 'uB'), b[0], b[1]);
    gl.uniform1f(u(pStep, 'uRadius'), o.radius ?? 0.035); gl.uniform1f(u(pStep, 'uDecay'), o.decay ?? 0.965);
    gl.uniform1f(u(pStep, 'uDrift'), o.drift ?? 0.0015); gl.uniform1f(u(pStep, 'uMoving'), moving);
    pp.write((prev) => { gl.bindTexture(gl.TEXTURE_2D, prev); gl.drawArrays(gl.TRIANGLES, 0, 3); });
    gl.useProgram(pShow);
    gl.viewport(0, 0, w, h);
    gl.bindTexture(gl.TEXTURE_2D, pp.read);
    gl.uniform1i(u(pShow, 'uPrev'), 0); gl.uniform3f(u(pShow, 'uInk'), ink[0], ink[1], ink[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    a = b.slice(); moving *= 0.5;
    idle = moving < 0.01 ? idle + 1 : 0;
    if (idle < 180 && !document.hidden) raf = requestAnimationFrame(frame);   // ~3 s for the ink to fade, then sleep
  };
  const onMove = (e) => {
    const p = [e.clientX / innerWidth, 1 - e.clientY / innerHeight];
    if (!last) a = p.slice();
    last = p; b = p; moving = 1; idle = 0;
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const onLeave = () => { last = null; moving = 0; };
  const onResize = () => alloc();
  alloc();
  // On <body> the whole page inks; on a section only the pointer over it does.
  const target = host === document.body || host === document.documentElement ? window : host;
  target.addEventListener('pointermove', onMove, { passive: true });
  if (target !== window) host.addEventListener('pointerleave', onLeave);
  addEventListener('resize', onResize);
  return {
    destroy() {
      cancelAnimationFrame(raf); target.removeEventListener('pointermove', onMove); host.removeEventListener('pointerleave', onLeave); removeEventListener('resize', onResize);
      pp && pp.dispose();
      gl.deleteProgram(pStep); gl.deleteProgram(pShow); gl.deleteBuffer(buf);
      const lose = gl.getExtension('WEBGL_lose_context'); lose && lose.loseContext();
      canvas.remove();
    },
  };
}
