// SPDX-License-Identifier: MIT
// liquid-reveal: the hand paints an opening in one picture and the other one
// shows through it, like a thumb drawn across a fogged window. The opening is a
// small fluid buffer (it keeps the hand's speed, spreads, then closes), its edge
// is drawn as liquid (it swells, merges with itself and bends both pictures),
// and everything outside it stays still. Two pictures that share a framing say
// the most: before and after, outside and inside, drawing and building, day and
// night. One picture works too: the surface is then its duotone and the opening
// gives its colour back.
//   <figure data-ff="liquid-reveal">
//     <img src="now.jpg" alt="The hall today">
//     <img src="then.jpg" alt="The same hall in 1931" data-ff-under>   optional
//     <button type="button" data-ff-flood>Show 1931</button>           optional; one is made if missing
//   </figure>
// The button opens the whole picture, so nothing depends on a pointer, and on a
// touch screen a sideways drag paints while an upward one still scrolls. It
// draws only while the liquid moves. Without motion or WebGL the two pictures
// stand split down the middle (ff-kit.css).
// opts: radius (of the opening, share of the shorter side, 0.17), hold (s before it
//       closes, 1.9), bend (refraction at the edge, 0.045), intro (true: one slow stroke
//       when it first comes into view), label / labelBack (the made button's words).
import { COVER, NOISE, HEAD, createSurface, imageReady, pingPong, program, tween } from './gl.js';
export const meta = { near: true };

// r: how open, gb: the hand's speed, kept and carried. Without half-floats the speed is packed around 0.5.
const STEP = HEAD + NOISE + `
uniform sampler2D uPrev; uniform vec2 uA, uB, uVel, uBox; uniform float uRadius, uHold, uInk, uHalf;
vec2 unpackV(vec4 c){ return uHalf > 0.5 ? c.gb : (c.a < 0.5 ? vec2(0.0) : (c.gb - 0.5) * 4.0); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-7), 0.0, 1.0); return length(pa - ba * h); }
void main(){
  vec2 asp = uBox / min(uBox.x, uBox.y), px = 1.0 / uRes;
  vec2 v = unpackV(texture2D(uPrev, vUv));
  vec4 c = texture2D(uPrev, vUv - v * uDt * 0.35);
  float near = (texture2D(uPrev, vUv + vec2(px.x, 0.0)).r + texture2D(uPrev, vUv - vec2(px.x, 0.0)).r + texture2D(uPrev, vUv + vec2(0.0, px.y)).r + texture2D(uPrev, vUv - vec2(0.0, px.y)).r) * 0.25;
  float m = mix(c.r, near, min(0.5, uDt * 9.0));
  m = max(0.0, m - uDt / uHold * (0.55 + 0.9 * noise(vUv * asp * 3.0 + 4.0)));
  vec2 vel = unpackV(c) * exp(-uDt * 2.6);
  float n = noise(vUv * asp * 5.0 + uTime * 0.7);
  float s = uInk * smoothstep(uRadius * (0.8 + 0.55 * n), uRadius * 0.12, seg(vUv * asp, uA * asp, uB * asp));
  m = min(1.0, max(m, s)); vel = mix(vel, uVel, s * 0.4);
  gl_FragColor = vec4(m, uHalf > 0.5 ? vel : clamp(vel * 0.25 + 0.5, 0.0, 1.0), 1.0);
}`;

const SHOW = HEAD + NOISE + COVER + `
uniform sampler2D uTop, uUnder, uTrail; uniform vec2 uTopSize, uUnderSize, uFrom; uniform float uTwo, uBend, uFlood;
float field(vec2 uv){
  vec2 asp = uRes / min(uRes.x, uRes.y);
  float far = length(asp) * 1.15, d = length((uv - uFrom) * asp);
  float m = max(texture2D(uTrail, uv).r, smoothstep(0.0, 0.5, uFlood * far - d));
  float live = smoothstep(0.02, 0.3, m) * (1.0 - smoothstep(0.75, 1.0, m));
  return m + (noise(uv * asp * 5.0 + uTime * 0.25) - 0.5) * 0.3 * live;
}
vec3 duo(vec3 c){ float l = dot(c, vec3(0.299, 0.587, 0.114)); return mix(uC2, uC1, smoothstep(0.04, 0.92, l)); }
void main(){
  vec2 e = vec2(3.0) / uRes;
  float m = field(vUv);
  vec2 g = vec2(field(vUv + vec2(e.x, 0.0)) - field(vUv - vec2(e.x, 0.0)), field(vUv + vec2(0.0, e.y)) - field(vUv - vec2(0.0, e.y)));
  vec2 n = g / (length(g) + 1e-4);
  float rim = smoothstep(0.17, 0.33, m) * (1.0 - smoothstep(0.35, 0.52, m)), open = smoothstep(0.31, 0.35, m);
  vec2 bend = n * rim * uBend * vec2(uRes.y / uRes.x, 1.0);
  vec2 ut = cover(vUv - bend * 0.5, uTopSize, uRes);
  vec3 top = texture2D(uTop, ut).rgb, under;
  if (uTwo > 0.5) under = texture2D(uUnder, cover((vUv - 0.5) * (1.0 - 0.03 * (1.0 - m)) + 0.5 + bend, uUnderSize, uRes)).rgb;
  else { under = texture2D(uTop, cover(vUv + bend, uTopSize, uRes)).rgb; top = duo(top); }
  vec3 col = mix(top, under, open);
  float light = dot(n, normalize(vec2(0.45, -0.9)));
  col += rim * (max(light, 0.0) * 0.28 * open - max(-light, 0.0) * 0.16 * (1.0 - open));   // a thin meniscus, lit from above
  gl_FragColor = vec4(col, 1.0);
}`;

export default async function mount(el, o, { tokens, narrow }) {
  const under = el.querySelector('img[data-ff-under]');
  const top = [...el.querySelectorAll('img')].find((i) => i !== under);
  if (!top) throw new Error('needs an <img>');
  await Promise.all([imageReady(top), under && imageReady(under)]);
  const radius = o.radius ?? (narrow() ? 0.24 : 0.17), hold = o.hold ?? 1.9;
  let a = null, b = null, ink = 0, flood = 0, open = false, run = null, intro = null, dead = false;
  const surface = createSurface(el, {
    frag: SHOW, animate: false,
    textures: under ? { uTop: top, uUnder: under } : { uTop: top },
    uniforms: { uTwo: under ? 1 : 0, uBend: o.bend ?? 0.045, uFlood: 0, uFrom: [0.5, 0.5] },
    setup({ gl, state }) {
      const p = program(gl, STEP), at = (n) => gl.getUniformLocation(p, n);
      const pp = pingPong(gl, 2, 2);
      return {
        resize(w, h) { const k = Math.min(1, 300 / Math.max(w, h)); pp.resize(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k))); },
        step(s) {
          if (s.onTarget && !intro) { const q = [s.sx, s.sy]; a = b || q; b = q; ink = Math.min(1, Math.hypot(s.vx, s.vy) * 6); }
          else if (!intro) { b = null; ink = 0; }
          const A = a || [0.5, 0.5], B = b || A;
          gl.useProgram(p);
          gl.activeTexture(gl.TEXTURE0);
          gl.uniform1i(at('uPrev'), 0); gl.uniform2f(at('uRes'), pp.w, pp.h); gl.uniform2f(at('uBox'), state.w, state.h);
          gl.uniform1f(at('uDt'), s.dt); gl.uniform1f(at('uTime'), s.t); gl.uniform1f(at('uHalf'), pp.half ? 1 : 0);
          gl.uniform2f(at('uA'), A[0], A[1]); gl.uniform2f(at('uB'), B[0], B[1]);
          gl.uniform2f(at('uVel'), Math.max(-2, Math.min(2, (B[0] - A[0]) / s.dt)), Math.max(-2, Math.min(2, (B[1] - A[1]) / s.dt)));
          gl.uniform1f(at('uRadius'), radius); gl.uniform1f(at('uHold'), hold); gl.uniform1f(at('uInk'), ink);
          pp.write((prev) => { gl.bindTexture(gl.TEXTURE_2D, prev); gl.drawArrays(gl.TRIANGLES, 0, 3); });
        },
        draw({ uni, unit }) {
          gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, pp.read);
          gl.uniform1i(uni('uTrail'), unit);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        dispose() { pp.dispose(); gl.deleteProgram(p); },
      };
    },
  });
  const awake = () => surface.wake(hold + 1.6);
  const onMove = (e) => { intro && intro.stop(); const r = el.getBoundingClientRect(); if (e.clientY >= r.top && e.clientY <= r.bottom && e.clientX >= r.left && e.clientX <= r.right) awake(); };
  el.addEventListener('pointermove', onMove, { passive: true });

  // The same opening for a key, a tap or a switch: it grows from the button until the other picture is the whole.
  let button = el.querySelector('[data-ff-flood]');
  const made = !button;
  const words = [o.label || (under ? 'Show the other picture' : 'Show in colour'), o.labelBack || 'Back'];
  if (made) { button = Object.assign(document.createElement('button'), { type: 'button', className: 'ff-lr-button', textContent: words[0] }); el.append(button); }
  button.setAttribute('aria-pressed', 'false');
  const toggle = () => {
    open = !open;
    button.setAttribute('aria-pressed', String(open));
    if (made) button.textContent = words[open ? 1 : 0];
    intro && intro.stop();
    const r = el.getBoundingClientRect(), q = button.getBoundingClientRect();
    surface.set('uFrom', [(q.left + q.width / 2 - r.left) / r.width, 1 - (q.top + q.height / 2 - r.top) / r.height]);
    run && run.cancel();
    const d = tokens.scene * 1.5;
    surface.wake(d + 0.3);
    run = tween(flood, open ? 1.5 : 0, d, (v) => { flood = v; surface.set('uFlood', v); }, typeof tokens.travel === 'function' ? tokens.travel : undefined);
  };
  button.addEventListener('click', toggle);

  // One slow stroke the first time it is seen says what the surface does; any move of the hand takes over.
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting || dead) return;
    io.disconnect();
    const t0 = performance.now(), span = 1500;
    let raf = 0;
    intro = { stop() { cancelAnimationFrame(raf); intro = null; b = null; ink = 0; } };
    const go = () => {
      const k = Math.min(1, (performance.now() - t0) / span), s = k * k * (3 - 2 * k);
      a = b; b = [0.16 + 0.66 * s, 0.4 + 0.2 * Math.sin(s * Math.PI * 1.5)]; a ||= b; ink = Math.sin(Math.PI * Math.min(1, k * 1.04));
      if (k < 1) raf = requestAnimationFrame(go); else intro.stop();
    };
    surface.wake(span / 1000 + hold + 1.4);
    go();
  }, { threshold: 0.45 });
  if (o.intro !== false) io.observe(el);
  return {
    surface,
    destroy() {
      dead = true; io.disconnect(); intro && intro.stop(); run && run.cancel();
      el.removeEventListener('pointermove', onMove); button.removeEventListener('click', toggle);
      if (made) button.remove(); else button.removeAttribute('aria-pressed');
      surface.destroy();
    },
  };
}
