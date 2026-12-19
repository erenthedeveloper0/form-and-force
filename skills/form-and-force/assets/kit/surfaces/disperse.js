// SPDX-License-Identifier: MIT
// disperse: a picture or a word comes apart into its own particles, which cross
// the space and settle as the next picture. Every particle is a real piece of
// the pictures (it carries its own pixels, so at rest the canvas is exactly the
// image it replaces, and the image itself is what stands there). What the
// pieces are is the material of the story: dust for what is lost, shards for
// what is broken, blocks for what is built.
//   <section data-ff="disperse" data-ff-opts='{"as":"shard","drive":"scroll"}'>
//     <img src="from.jpg" alt="…">            or <p data-ff-word>Nineteen forty-three</p>
//     <img src="to.jpg" alt="…" data-ff-to>    optional: without it the pieces leave, or (gather) arrive
//     <button type="button" data-ff-play>…</button>      for drive "press"
//   </section>
// The pieces live on the graphics card: position, turn and colour are worked out
// in the shader from one number, so scrubbing back is as exact as playing on.
// Without motion or WebGL both pictures stand side by side (ff-kit.css).
// opts: as ("dust" | "shard" | "block"), drive ("enter": once, when it is seen | "scroll": pinned,
//       tied to the scroll | "press": the [data-ff-play] button), from (the side that goes first: "left",
//       "right", "top", "bottom", "centre"), spread (how far pieces travel, share of the height, 0.34),
//       cell (px, by kind), seconds (for enter and press, 2.6), length (screens of scroll, 1.4),
//       gather (true with no second picture: the pieces arrive instead of leaving).
import { DPR, NOISE, createSurface, drawText, imageReady, makeTexture, program, rgb, tween } from './gl.js';
export const meta = { gsap: ['ScrollTrigger'] };

const VERT = `
precision highp float;
attribute vec2 aPos;
uniform vec2 uGrid, uRes; uniform float uP, uKind, uSpread, uSeed, uTime, uPointerOn; uniform vec3 uDir; uniform vec2 uPointer;
varying vec2 vCell; varying float vT, vFly, vTurn, vLit;
` + NOISE + `
void main(){
  vec2 cell = (aPos + 0.5) / uGrid; vCell = cell;
  float h1 = hash(aPos + uSeed), h2 = hash(aPos.yx + uSeed * 1.7 + 3.1), h3 = hash(aPos * 1.3 + uSeed + 9.7);
  float lead = uDir.z > 0.5 ? length((cell - 0.5) * vec2(uRes.x / uRes.y, 1.0)) / (0.5 * length(vec2(uRes.x / uRes.y, 1.0))) : dot(cell - 0.5, uDir.xy) + 0.5;
  float n = noise(cell * vec2(uRes.x / uRes.y, 1.0) * 5.0 + uSeed);
  float wait = clamp(lead * 0.62 + (n - 0.5) * 0.34 + (h1 - 0.5) * 0.1, 0.0, 1.0) * 0.52;
  float t = clamp((uP - wait) / 0.48, 0.0, 1.0);
  float e = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  float fly = 4.0 * e * (1.0 - e); vT = e; vFly = fly;
  // A current made of two slow swirls, so neighbours travel together and the cloud has streams in it.
  vec2 q = cell * 3.0 + uSeed * 0.13;
  vec2 flow = vec2(noise(q + vec2(0.0, 7.0) + e * 0.8) - 0.5, noise(q + vec2(11.0, 2.0) - e * 0.6) - 0.5) * 2.0;
  vec2 wind = (uDir.z > 0.5 ? normalize(cell - 0.5 + 1e-4) : uDir.xy) * 0.55;
  float kindDrift = uKind < 0.5 ? 1.0 : (uKind < 1.5 ? 0.8 : 0.5);
  vec2 off = (flow * (0.55 + 0.9 * h2) + wind * (0.4 + 0.9 * h3)) * uSpread * kindDrift * fly;
  if (uKind > 1.5) off = floor(off * 26.0 + 0.5) / 26.0;                                     // blocks move on a lattice
  else off.y += (uKind < 0.5 ? 0.22 : -0.16 * h1) * uSpread * fly;                          // dust rises, shards fall
  vec2 p = cell + off * vec2(uRes.y / uRes.x, 1.0);
  vec2 away = (p - uPointer) * vec2(uRes.x / uRes.y, 1.0); float near = length(away);
  p += away / (near + 1e-3) * vec2(uRes.y / uRes.x, 1.0) * 0.09 * smoothstep(0.24, 0.0, near) * uPointerOn * fly;
  float depth = (h2 - 0.4) * fly;
  float scale = uKind < 0.5 ? mix(1.0, 0.34 + 0.5 * h3, min(1.0, fly * 1.6)) : 1.0 + depth * (uKind < 1.5 ? 0.9 : 1.5);
  vTurn = uKind > 0.5 && uKind < 1.5 ? (h1 - 0.5) * 7.0 * fly : 0.0;
  vLit = 1.0 + depth * 0.45;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = max(1.0, (uRes.x / uGrid.x) * scale * (1.0 + step(0.001, fly) * 0.02) + 0.5);
}`;
const FRAG = `
precision highp float;
uniform sampler2D uA, uB; uniform vec2 uASize, uBSize, uGrid, uRes; uniform float uKind, uHasB, uWordA; uniform vec3 uInk;
varying vec2 vCell; varying float vT, vFly, vTurn, vLit;
vec2 cover(vec2 uv, vec2 img, vec2 box){ float rc = box.x / box.y, ri = img.x / max(img.y, 1.0); vec2 s = rc > ri ? vec2(1.0, ri / rc) : vec2(rc / ri, 1.0); return (uv - 0.5) * s + 0.5; }
void main(){
  vec2 g = vec2(gl_PointCoord.x - 0.5, 0.5 - gl_PointCoord.y), r = g;
  if (uKind < 0.5) { if (vFly > 0.02 && length(g) > mix(0.71, 0.5, min(1.0, vFly * 8.0))) discard; }
  else if (uKind < 1.5 && vFly > 0.004) {
    float c = cos(vTurn), s = sin(vTurn); r = vec2(c * g.x - s * g.y, s * g.x + c * g.y);
    float k = min(1.0, vFly * 5.0);                                                         // a square piece whose corners break off as it leaves
    if (abs(r.x) > 0.5 || abs(r.y) > 0.5 || r.x + r.y * 0.7 > mix(1.0, 0.24, k) || r.y - r.x * 0.45 < mix(-1.0, -0.42, k)) discard;
  }
  vec2 uv = clamp(vCell + r / uGrid * vec2(1.0, (uGrid.y / uGrid.x) * (uRes.x / uRes.y)), 0.0, 1.0);
  vec4 a = texture2D(uA, uWordA > 0.5 ? uv : cover(uv, uASize, uRes)); if (uWordA > 0.5) a.rgb = uInk;
  vec4 b = uHasB > 0.5 ? texture2D(uB, cover(uv, uBSize, uRes)) : vec4(a.rgb, 0.0);
  vec4 c = mix(vec4(a.rgb, a.a), b, smoothstep(0.3, 0.7, vT));
  if (uWordA > 0.5 && a.a < 0.02) c.rgb = b.rgb;                                             // pieces the word does not own become the picture as they land
  c.rgb *= vLit;
  if (c.a < 0.01) discard;
  gl_FragColor = vec4(c.rgb * c.a, c.a);
}`;
const KIND = { dust: 0, shard: 1, block: 2 };
const SIDE = { left: [1, 0, 0], right: [-1, 0, 0], top: [0, -1, 0], bottom: [0, 1, 0], centre: [0, 0, 1], center: [0, 0, 1] };

export default function mount(el, o, { gsap, tokens, narrow, near }) {
  const to = el.querySelector('img[data-ff-to]');
  const word = el.querySelector('[data-ff-word]');
  const from = word || [...el.querySelectorAll('img')].find((i) => i !== to);
  if (!from) throw new Error('needs an <img> or a [data-ff-word]');
  const button = o.drive === 'press' ? el.querySelector('[data-ff-play]') : null;
  if (o.drive === 'press' && !button) throw new Error('drive "press" needs a [data-ff-play] button');
  const kind = KIND[o.as] ?? 0, dir = SIDE[o.from] || SIDE.left;
  const drive = o.drive || 'enter';
  const cell = Math.max(2, (o.cell ?? [3.2, 15, 18][kind]) * (narrow() ? 0.8 : 1));
  const start = o.gather && !to ? 1 : 0;
  el.classList.add('is-live');   // the layout it will have while it runs, before the word is measured in it
  el.dataset.ffAt = 'from';
  let p = start, run = null, ink = [0, 0, 0], surface = null, gone = false;
  const state = { p };
  // The pictures and the drawing wait until the reader is near; the section's place in the scroll does not.
  const build = async () => {
    el.dataset.ffWaiting = '1';
    await near(el);
    if (document.fonts) await document.fonts.ready;
    await Promise.all([word ? null : imageReady(from), to && imageReady(to)]);
    if (gone) return;
    surface = createSurface(el, {
    still: false, animate: false, dpr: narrow() ? 1.25 : DPR,
    setup({ gl, state: s, textureOf }) {
      const prog = program(gl, FRAG, VERT), at = {};
      const u = (n) => (at[n] ??= gl.getUniformLocation(prog, n));
      const buf = gl.createBuffer();
      let cols = 0, rows = 0, a = null, wordTex = null;
      const b = to ? textureOf(to) : null;
      if (!word) a = textureOf(from);
      return {
        resize(w, h, k) {
          const max = narrow() ? 26000 : 64000;
          let c = cell * k;
          if ((w / c) * (h / c) > max) c = Math.sqrt((w * h) / max);
          cols = Math.max(2, Math.round(w / c)); rows = Math.max(2, Math.round(h / (w / cols)));
          const pts = new Float32Array(cols * rows * 2);
          for (let i = 0, y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { pts[i++] = x; pts[i++] = y; }
          gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
          if (word) {   // the word where the page set it, on a sheet the size of the host
            const r = el.getBoundingClientRect(), q = word.getBoundingClientRect(), sheet = Object.assign(document.createElement('canvas'), { width: w, height: h });
            sheet.getContext('2d').drawImage(drawText(word, k), (q.left - r.left) * k, (q.top - r.top) * k);
            if (wordTex) gl.deleteTexture(wordTex);
            wordTex = makeTexture(gl, sheet); a = { tex: wordTex, w, h }; ink = rgb(getComputedStyle(word).color);
          }
        },
        draw() {
          gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
          if (state.p <= 0.0005 || state.p >= 0.9995) return;   // at rest the page's own picture stands there
          gl.useProgram(prog); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.tex); gl.uniform1i(u('uA'), 0);
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b ? b.tex : a.tex); gl.uniform1i(u('uB'), 1);
          gl.uniform2f(u('uASize'), a.w, a.h); gl.uniform2f(u('uBSize'), b ? b.w : 1, b ? b.h : 1);
          gl.uniform2f(u('uGrid'), cols, rows); gl.uniform2f(u('uRes'), s.w, s.h);
          gl.uniform1f(u('uP'), state.p); gl.uniform1f(u('uKind'), kind); gl.uniform1f(u('uSpread'), o.spread ?? 0.34); gl.uniform1f(u('uSeed'), o.seed ?? 4);
          gl.uniform1f(u('uTime'), s.t); gl.uniform1f(u('uHasB'), b ? 1 : 0); gl.uniform1f(u('uWordA'), word ? 1 : 0); gl.uniform3f(u('uInk'), ...ink);
          gl.uniform3f(u('uDir'), ...dir); gl.uniform2f(u('uPointer'), s.sx, s.sy); gl.uniform1f(u('uPointerOn'), s.on);
          gl.drawArrays(gl.POINTS, 0, cols * rows);
          gl.disable(gl.BLEND);
        },
        dispose() { gl.deleteBuffer(buf); gl.deleteProgram(prog); wordTex && gl.deleteTexture(wordTex); },
      };
    },
    });
  };
  // Which of the page's own pictures stands: the first at rest, none in flight, the second once everything has landed.
  const show = (v) => {
    p = state.p = Math.min(1, Math.max(0, v));
    el.dataset.ffAt = p <= 0.0005 || (!surface && p < 0.5) ? 'from' : p >= 0.9995 || !surface ? 'to' : 'between';   // never neither
    surface && surface.render();
  };
  show(start);
  let off = () => {};
  const ready = build().then(() => show(p), (e) => {       // no WebGL, or a picture it may not read: the two pictures, as without the part
    off(); el.classList.remove('is-live'); delete el.dataset.ffAt; el.dataset.ffFailed = String(e.message || e).slice(0, 160); console.warn(`ff-kit: disperse failed: ${el.dataset.ffFailed}`);
  }).finally(() => { delete el.dataset.ffWaiting; });
  if (drive === 'scroll') {
    const proxy = { v: 0 };
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'center center', end: () => `+=${innerHeight * (o.length ?? 1.4)}`, pin: o.pin !== false, scrub: 0.35, anticipatePin: 1, invalidateOnRefresh: true } });
    tl.to(proxy, { v: 1, duration: 0.84, ease: 'none', onUpdate: () => show(start ? 1 - proxy.v : proxy.v) }, 0.06).to({}, { duration: 0.1 });
    off = () => { tl.scrollTrigger.kill(true); tl.kill(); };
  } else {
    const seconds = o.seconds ?? Math.max(1.8, tokens.scene * 2.6);
    const play = (end) => { run && run.cancel(); surface && surface.wake(seconds + 0.1); run = tween(p, end, seconds * Math.max(0.35, Math.abs(end - p)), show, (t) => t); return run; };
    if (drive === 'press') {
      let there = start === 1;
      const press = () => { there = !there; button.setAttribute('aria-pressed', String(there !== (start === 1))); play(there ? 1 : 0); };
      button.setAttribute('aria-pressed', 'false'); button.addEventListener('click', press);
      off = () => { button.removeEventListener('click', press); button.removeAttribute('aria-pressed'); };
    } else {
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setTimeout(() => gone || play(start ? 0 : 1), o.hold ?? 500); } }, { threshold: 0.5 });
      ready.then(() => gone || io.observe(el));
      off = () => io.disconnect();
    }
  }
  // Nothing is drawn while a picture stands at rest, so a check asks for the middle of the flight.
  const probe = () => { const keep = p; show(0.5); return () => show(keep); };
  return { ready, get surface() { return surface; }, show, probe, destroy() { gone = true; off(); run && run.cancel(); surface && surface.destroy(); el.classList.remove('is-live'); delete el.dataset.ffAt; delete el.dataset.ffWaiting; } };
}
