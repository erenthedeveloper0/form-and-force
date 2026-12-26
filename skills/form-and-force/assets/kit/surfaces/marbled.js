// SPDX-License-Identifier: MIT
// marbled: paper as bookbinders marble it, by the steps they take. Drops of ink
// fall on the bath and push each other aside; a wide comb is drawn down and up
// and the drops become flames; a second goes across and they become chevrons; a
// fine comb goes down once and the sheet is a thousand small scallops.
//   <section data-ff="marbled"><div class="label"><h1>…</h1></div></section>
// Every sheet is another one and the same seed is the same sheet: seed it with a customer's name and it is theirs.
// opts: inks (["#…", …], 2 to 6; else --ff-c2 to --ff-c4 of the section on --ff-c1 as the ground), seed (a number, or any text),
//       drops (how many, 240), size (of the drops, 1), combs (["down", "across", "fine"], in this order; "wave" for bouquets; [] leaves the drops),
//       play ("scroll": the drops fall when it is seen, the combs follow the scroll | "seen": all of it by itself | "held", "scroll"), seconds (4.5, for "seen").
// el.ffPart.progress(0..1) makes the sheet from outside: as a loader, drops are what has arrived and the combs finish the page's first ground.
// Words need a label: nothing can be read on this. Still, it is the finished sheet. Without WebGL 2 it is the section's own background.
// The steps are A. Jaffer's closed forms (people.csail.mit.edu/jaffer/Marbling; Lu et al., Mathematical Marbling, 2012), run backwards from each pixel.
import { createSurface, palette, program, rgb } from './gl.js';
export const meta = { runsStill: true };

const VERT = '#version 300 es\nin vec4 aPos; void main(){ gl_Position = vec4(aPos.xy, 0.0, 1.0); }', TOP = '#version 300 es\nprecision highp float; out vec4 o;\n';
const MARGIN = 0.36, LIVE = 8, COMB = { down: 0, across: 1, fine: 2, wave: 3 };
// Outside a drop the older ink has been pushed away; walk back to where it lay before.
const DROP = 'if (d2 < r2) return pal[int(a.w + 0.5)]; p = a.xy + q * sqrt(1.0 - r2 / d2);';
const BATH = (n) => `${TOP}uniform sampler2D uDrops; uniform vec3 pal[7]; uniform vec2 uSize, uBath;
vec3 at(vec2 p){ for (int i = ${n - 1}; i >= 0; i--) { vec4 a = texelFetch(uDrops, ivec2(i, 0), 0); vec2 q = p - a.xy; float d2 = dot(q, q), r2 = a.z * a.z; ${DROP} } return pal[0]; }
void main(){ vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec2 k = (vec2(i % 2, i / 2) + 0.5) / 2.0 - 0.5; vec3 v = at((gl_FragCoord.xy + k) / uSize * uBath - ${MARGIN}); c += v * v; } o = vec4(sqrt(c / 4.0), 1.0); }`;
// The drops that are still spreading are worked out; the ones before them are read from the bath.
const LOOK = `uniform sampler2D uTex; uniform vec3 pal[7]; uniform vec2 uBath; uniform vec4 uLive[${LIVE}]; uniform int uN;
vec3 bath(vec2 p){ for (int i = ${LIVE - 1}; i >= 0; i--) { if (i >= uN) continue; vec4 a = uLive[i]; if (a.z <= 0.0) continue; vec2 q = p - a.xy; float d2 = dot(q, q), r2 = a.z * a.z; ${DROP} } return texture(uTex, (p + ${MARGIN}) / uBath).rgb; }`;
const FALL = `${TOP}${LOOK} uniform vec2 uSize; void main(){ o = vec4(bath(gl_FragCoord.xy / uSize * uBath - ${MARGIN}), 1.0); }`;
const SHOW = `${TOP}${LOOK} uniform vec2 uRes; uniform float uK, uStep[6]; uniform int uComb[6];
float comb(float s, float sp, float z, float l, float alt){ float k = floor(s / sp + 0.5), d = abs(s - k * sp), sg = alt > 0.5 ? (mod(k, 2.0) < 0.5 ? 1.0 : -1.0) : 1.0; return z * (sg * exp(-d / l) + (alt > 0.5 ? -sg : 1.0) * exp((d - sp) / l)); }
// The comb is on its way over the sheet: behind it the ink has been drawn, before it lies as it was.
float gone(float at, float t, float len){ return clamp((t * (len + 0.6) - at) / 0.6, 0.0, 1.0); }
vec3 at(vec2 p){ float A = uRes.x / uRes.y;
  for (int i = 5; i >= 0; i--) { float t = uStep[i]; if (t <= 0.0) continue; int c = uComb[i];
    if (c == 0) p.y += comb(p.x, 0.11, 0.30, 0.028, 1.0) * gone(1.0 - p.y, t, 1.0);
    else if (c == 1) p.x -= comb(p.y - 0.03, 0.11, 0.22, 0.028, 1.0) * gone(p.x, t, A);
    else if (c == 2) p.y += comb(p.x, 0.022, 0.055, 0.0075, 0.0) * gone(1.0 - p.y, t, 1.0);
    else p.y += comb(p.x + 0.032 * sin(p.y * 6.28318 / 0.30), 0.15, 0.07, 0.02, 0.0) * gone(1.0 - p.y, t, 1.0); }
  return bath(p); }
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){ vec2 p = gl_FragCoord.xy / uRes.y; vec3 c = vec3(0.0);
  for (int i = 0; i < 4; i++) { vec2 k = vec2(float(i % 2) * 0.5 - 0.25 + float(i / 2) * 0.12 - 0.06, float(i / 2) * 0.5 - 0.25); vec3 v = at(p + k / uRes.y); c += v * v; }
  o = vec4(sqrt(c / 4.0) * (0.985 + 0.03 * hash(floor(gl_FragCoord.xy / uK * 0.8))), 1.0); }`;

const seedOf = (s) => { if (typeof s === 'number') return Math.max(1, Math.floor(s)); let h = 7; for (const ch of String(s ?? 'ff')) h = (h * 31 + ch.codePointAt(0)) % 2147483646; return h + 1; };

export default async function mount(el, o, { still }) {
  if (!window.WebGL2RenderingContext) throw new Error('no WebGL 2');
  const own = palette(el), inks = (Array.isArray(o.inks) && o.inks.length > 1 ? o.inks.slice(0, 6).map(rgb) : own.slice(1)), pal = [own[0], ...inks]; while (pal.length < 7) pal.push(inks[pal.length % inks.length]);
  const combs = (Array.isArray(o.combs) ? o.combs : ['down', 'across', 'fine']).filter((c) => c in COMB).slice(0, 6), N = Math.max(20, Math.min(400, Math.round(o.drops ?? 240)));
  let shape = Math.max(0.4, el.clientWidth / Math.max(1, el.clientHeight)), drops, fell = 0, fall = still ? 1 : 0, rake = still ? 1 : 0, dead = false, raf = 0;
  const deal = () => {
    let x = seedOf(o.seed); const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) rnd();
    const k = (o.size ?? 1) * Math.min(1, 0.55 + shape * 0.28); drops = new Float32Array(N * 4); let last = -1;
    for (let i = 0; i < N; i++) { let c = Math.floor(rnd() * (inks.length + 0.35)); if (c === last) c = (c + 1) % inks.length; last = c; drops.set([-MARGIN + rnd() * (shape + 2 * MARGIN), -MARGIN + rnd() * (1 + 2 * MARGIN), (i < N * 0.6 ? 0.092 : 0.04) * (0.62 + 0.7 * rnd()) * k, c >= inks.length ? 0 : c + 1], i * 4); }
  };
  deal();
  const make = () => createSurface(el, {
    animate: false, pointer: false, still: false,
    setup({ gl, state }) {
      const p = { bath: program(gl, BATH(N), VERT), fall: program(gl, FALL, VERT), show: program(gl, SHOW, VERT) }, u = (q, n) => gl.getUniformLocation(q, n), flat = pal.flat();
      const B = [shape + 2 * MARGIN, 1 + 2 * MARGIN], small = Math.min(innerWidth, innerHeight) < 700, W = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), small ? 2048 : 4096), S = B[0] > B[1] ? [W, Math.round(W * B[1] / B[0])] : [Math.round(W * B[0] / B[1]), W];
      const tex = [0, 1, 2].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, ...S); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; });
      const fb = tex.map((t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(...pal[0], 1); gl.clear(gl.COLOR_BUFFER_BIT); return f; });
      const list = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, list); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 1, 0, gl.RGBA, gl.FLOAT, drops); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      let cur = 0, strip = 0; const STRIPS = small ? 40 : 24; fell = 0;
      const live = (q, from, n, r) => { gl.uniform3fv(u(q, 'pal[0]'), flat); gl.uniform2f(u(q, 'uBath'), ...B); const v = new Float32Array(LIVE * 4); for (let i = 0; i < n; i++) v.set([drops[(from + i) * 4], drops[(from + i) * 4 + 1], drops[(from + i) * 4 + 2] * r(from + i), drops[(from + i) * 4 + 3]], i * 4); gl.uniform4fv(u(q, 'uLive[0]'), v); gl.uniform1i(u(q, 'uN'), n); };
      const bind = (q, t) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u(q, 'uTex'), 0); };
      // The whole bath once more, exactly, a strip to a frame: what the falling drops leave has been copied too often to be sharp.
      const exact = (all) => {
        gl.useProgram(p.bath); gl.bindFramebuffer(gl.FRAMEBUFFER, fb[2]); gl.viewport(0, 0, ...S); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, list); gl.uniform1i(u(p.bath, 'uDrops'), 0); gl.uniform3fv(u(p.bath, 'pal[0]'), flat); gl.uniform2f(u(p.bath, 'uSize'), ...S); gl.uniform2f(u(p.bath, 'uBath'), ...B);
        gl.enable(gl.SCISSOR_TEST); do { gl.scissor(0, Math.floor(S[1] * strip / STRIPS), S[0], Math.ceil(S[1] / STRIPS) + 1); gl.drawArrays(gl.TRIANGLES, 0, 3); strip++; } while (all && strip < STRIPS); gl.disable(gl.SCISSOR_TEST);
      };
      return {
        draw() {
          if (strip < STRIPS) { exact(still); if (strip < STRIPS) requestAnimationFrame(() => dead || s.invalidate()); }
          // How far each drop has spread; the ones that have done so go into the bath, in their order.
          const t = fall * (N + LIVE), r = (i) => 1 - (1 - Math.min(1, Math.max(0, (t - i) / LIVE))) ** 3, whole = Math.min(N, Math.max(0, Math.floor(t - LIVE + 1)));
          while (fell < whole) { const n = Math.min(LIVE, whole - fell); gl.useProgram(p.fall); gl.bindFramebuffer(gl.FRAMEBUFFER, fb[1 - cur]); gl.viewport(0, 0, ...S); bind(p.fall, tex[cur]); gl.uniform2f(u(p.fall, 'uSize'), ...S); live(p.fall, fell, n, () => 1); gl.drawArrays(gl.TRIANGLES, 0, 3); cur = 1 - cur; fell += n; }
          const done = fall >= 1 && strip >= STRIPS; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, state.w, state.h); gl.useProgram(p.show); bind(p.show, done ? tex[2] : tex[cur]);
          live(p.show, fell, done ? 0 : Math.max(0, Math.min(LIVE, N - fell)), r); gl.uniform2f(u(p.show, 'uRes'), state.w, state.h); gl.uniform1f(u(p.show, 'uK'), state.k || 1);
          const c = Array(6).fill(0), a = Array(6).fill(0); combs.forEach((n, i) => { c[i] = COMB[n]; const q = Math.min(1, Math.max(0, rake * combs.length - i)); a[i] = q * q * (3 - 2 * q); });
          gl.uniform1fv(u(p.show, 'uStep[0]'), a); gl.uniform1iv(u(p.show, 'uComb[0]'), c); gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        dispose() { [...tex, list].forEach((t) => gl.deleteTexture(t)); fb.forEach((f) => gl.deleteFramebuffer(f)); Object.values(p).forEach((q) => gl.deleteProgram(q)); },
      };
    },
  });
  let s = make();
  const put = (f, r) => { f = Math.max(fall, Math.min(1, f)); r = Math.min(1, Math.max(0, r)); if (f === fall && Math.abs(r - rake) < 0.0005) return; fall = f; rake = r; s.invalidate(); };
  const progress = (v) => put(v / 0.45, (v - 0.45) / 0.55);
  let io = null; const play = o.play || 'scroll', first = el.getBoundingClientRect().top + scrollY < innerHeight * 0.3;
  const go = (to, seconds, then) => { const t0 = performance.now(), step = (now) => { if (dead) return; const t = Math.min(1, (now - t0) / 1000 / seconds); to(t); if (t < 1) raf = requestAnimationFrame(step); else then && then(); }; raf = requestAnimationFrame(step); };
  // The combs are drawn while the section stands in the way of the reader: from its arrival at the top, over its own height or a screen.
  const onScroll = () => { const r = el.getBoundingClientRect(), pin = el.parentElement && getComputedStyle(el).position === 'sticky' ? el.parentElement.getBoundingClientRect() : null; put(fall, pin ? -pin.top / Math.max(1, pin.height - r.height) : (innerHeight * (first ? 0 : 0.72) - r.top) / (innerHeight * (first ? 0.6 : 0.72))); };
  if (!still && play !== 'held') {
    io = new IntersectionObserver((es) => { if (!es.some((e) => e.isIntersecting)) return; io.disconnect(); if (play === 'seen') go(progress, o.seconds ?? 4.5); else go((t) => put(t, rake), 1.7); }, { threshold: 0.2 }); io.observe(el);
    if (play === 'scroll') { addEventListener('scroll', onScroll, { passive: true }); onScroll(); }
  }
  let later = 0; const ro = new ResizeObserver(() => { const now = Math.max(0.4, el.clientWidth / Math.max(1, el.clientHeight)); if (Math.abs(now - shape) < 0.02 * shape) return; shape = now; clearTimeout(later); later = setTimeout(() => { if (dead) return; s.destroy(); deal(); s = make(); }, 200); }); ro.observe(el);
  return { get surface() { return s; }, progress, probe() { const was = [fall, rake]; fall = rake = 1; return () => { [fall, rake] = was; }; }, destroy() { dead = true; cancelAnimationFrame(raf); io && io.disconnect(); ro.disconnect(); clearTimeout(later); removeEventListener('scroll', onScroll); s.destroy(); } };
}
