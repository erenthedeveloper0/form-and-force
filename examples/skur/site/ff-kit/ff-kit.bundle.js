/* Form & Force kit, bundled by kit.mjs for: opening, procession, waterline, hand-label, liquid-mark. SPDX-License-Identifier: MIT */
(function () {
'use strict';
const __ffSrc = (document.currentScript && document.currentScript.src) || location.href;
const __ffParts = (globalThis.__ffParts = globalThis.__ffParts || {});
const __gl = (function () {
// SPDX-License-Identifier: MIT
// gl.js: what every coded surface shares, so none of them leaks, blocks the
// main thread off screen, ignores reduced motion or leaves an empty box.
//
// createSurface(host, { frag, uniforms, textures, animate, dpr, still, pointer, setup, onFrame })
// draws one fragment shader over a triangle that covers the host and returns
// { gl, canvas, set, texture, size, render, invalidate, wake, state, destroy }.
// - The canvas sits behind the host's content and is aria-hidden; the host's
//   own CSS background (or <img>) is the fallback and stays the design when
//   WebGL is missing, is lost, the shader fails, or a picture may not be read.
//   Pictures are uploaded before the first frame: nothing is hidden for a
//   canvas that turns out to be empty.
// - It draws only while the host is on screen and the tab is visible, at most
//   at dpr (DPR, below) device pixels per CSS pixel, and lowers its own
//   resolution in two steps when frames run long. still: true draws one frame.
// - animate: false draws on demand: invalidate() for one frame, wake(s) to keep
//   drawing for that long. A surface that waits for a hand costs nothing idle,
//   and one that draws by itself stands still while ffKit.pause() holds the page.
// - pointer: false when the part follows the hand itself: no listener here, and
//   a move over the host draws nothing until the part asks for it.
// - Uniforms it keeps up to date: uTime (s), uDt, uRes (px), uPointer (0..1, y
//   up, eased), uPointerVel (per second), uPointerOn (0..1, eased), uScroll (0
//   as the host enters, 1 as it leaves), uC1..uC4 (the palette: --ff-c1..--ff-c4
//   on the host, else its background, text and their mix), uSeed.
// - setup(ctx) builds what a part needs beyond that (buffers, programs, geometry)
//   and may return { step, draw, resize, dispose }. It runs again if the browser
//   gives a lost context back, so it must not assume it runs once.
// Also here: pixelRatio (the cap, for a part with a canvas of its own), COVER
// (object-fit: cover in GLSL), pingPong (a buffer that reads its own last frame),
// imageReady, textLines, rgb, palette, tween.
// GLSL ES 1.00, so the same shader runs in WebGL 2 and WebGL 1.

// The one rule for resolution: 1.5 device pixels per CSS pixel, where a photograph or a field looks the same as at 2
// or 3 for half the work or less. FINE is for a surface that sets small type: at 1.5 its letters blur.
const DPR = 1.5;
const FINE = 2;       // set-in-words and written, and nothing else
const pixelRatio = (cap = DPR) => Math.min(devicePixelRatio || 1, cap);

const NOISE = `
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = r * p * 2.02 + 17.0; a *= 0.5; } return v; }
`;

// object-fit: cover for a texture: the part of the picture that fills a box of this size.
const COVER = `
vec2 cover(vec2 uv, vec2 img, vec2 box){ float rc = box.x / box.y, ri = img.x / max(img.y, 1.0); vec2 s = rc > ri ? vec2(1.0, ri / rc) : vec2(rc / ri, 1.0); return (uv - 0.5) * s + 0.5; }
`;

const VERT = 'attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }';
const HEAD = 'precision highp float;\nvarying vec2 vUv;\nuniform float uTime, uDt, uPointerOn, uScroll, uSeed;\nuniform vec2 uRes, uPointer, uPointerVel;\nuniform vec3 uC1, uC2, uC3, uC4;\n';

let probe = null;
// Any CSS colour (hex, rgb, hsl, oklch, a named colour) as linear 0..1 sRGB components.
function rgb(css) {
  probe ||= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = '#000';
  probe.fillStyle = css;
  probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  return [d[0] / 255, d[1] / 255, d[2] / 255];
}
const opaque = (c) => c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c);
function palette(host) {
  const cs = getComputedStyle(host);
  const v = (n) => cs.getPropertyValue(n).trim();
  let bg = cs.backgroundColor;
  for (let n = host; !opaque(bg) && n; n = n.parentElement) bg = getComputedStyle(n).backgroundColor;
  if (!opaque(bg)) bg = getComputedStyle(document.body).backgroundColor || '#fff';
  const fg = cs.color;
  const c1 = rgb(v('--ff-c1') || bg), c2 = rgb(v('--ff-c2') || fg);
  const mix = c1.map((x, i) => (x + c2[i]) / 2);
  return [c1, c2, v('--ff-c3') ? rgb(v('--ff-c3')) : mix, v('--ff-c4') ? rgb(v('--ff-c4')) : c2];
}

function context(canvas, attrs = {}) {
  const a = { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power', ...attrs };
  const gl = canvas.getContext('webgl2', a) || canvas.getContext('webgl', a);
  if (!gl) throw new Error('no WebGL');
  return gl;
}

function program(gl, frag, vert = VERT) {
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(s); gl.deleteShader(s); throw new Error('shader: ' + log); }
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, vert));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, frag));
  gl.bindAttribLocation(p, 0, 'aPos');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
  return p;
}

function triangle(gl) {
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return b;
}

function makeTexture(gl, source = null, w = 1, h = 1, half = false) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (source) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); }
  else if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  return t;
}

// Two textures that take turns: read last frame's, write this one's. The base of trails, fluids and feedback.
// Half-float where the browser can draw to it (8-bit decay stalls above zero and leaves a ghost), else 8-bit.
function pingPong(gl, w, h) {
  const half = !!(window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')));
  let tex = [], fbo = [], cur = 0;
  const make = () => {
    tex = [0, 1].map(() => makeTexture(gl, null, w, h, half));
    fbo = tex.map((t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return f; });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  const drop = () => { tex.forEach((t) => gl.deleteTexture(t)); fbo.forEach((f) => gl.deleteFramebuffer(f)); };
  make();
  return {
    half,
    get w() { return w; }, get h() { return h; },
    get read() { return tex[cur]; },
    // Draws into the other texture, then makes it the one to read.
    write(draw) { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[1 - cur]); gl.viewport(0, 0, w, h); draw(tex[cur]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); cur = 1 - cur; },
    resize(nw, nh) { if (nw === w && nh === h) return; drop(); w = nw; h = nh; cur = 0; make(); },
    dispose: drop,
  };
}

// An image's pixels, once it has decoded; refuses images from origins that do not allow it.
async function imageReady(img) {
  if (!img) throw new Error('no image');
  if (!img.complete && img.loading === 'lazy') img.loading = 'eager';   // a lazy picture that only the canvas shows is never on screen itself, so it would never load
  if (!img.complete || !img.naturalWidth) await new Promise((res, rej) => { img.addEventListener('load', res, { once: true }); img.addEventListener('error', () => rej(new Error('image failed to load')), { once: true }); });
  if (img.decode) await img.decode().catch(() => null);
  return img;
}

// The lines of text an element really shows, with where each one sits in it: what a canvas has to draw to match
// the page. Read from the rendered ranges, so wrapping, hyphenation, letter case and alignment are the browser's.
function textLines(el) {
  const cs = getComputedStyle(el), host = el.getBoundingClientRect();
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange(), lines = [];
  const lang = el.closest('[lang]')?.lang || undefined;
  const shown = (t) => (cs.textTransform === 'uppercase' ? t.toLocaleUpperCase(lang) : cs.textTransform === 'lowercase' ? t.toLocaleLowerCase(lang) : cs.textTransform === 'capitalize' ? t.replace(/(^|\s)\S/g, (m) => m.toLocaleUpperCase(lang)) : t);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    let at = 0;
    for (const ch of n.data) {
      range.setStart(n, at); at += ch.length; range.setEnd(n, at);
      const r = range.getClientRects()[0];
      if (!r || (!r.width && !ch.trim())) continue;
      const last = lines[lines.length - 1];
      if (last && Math.abs(last.top - r.top) < r.height * 0.5) { last.text += ch; last.right = Math.max(last.right, r.right); last.left = Math.min(last.left, r.left); }
      else lines.push({ text: ch, top: r.top, left: r.left, right: r.right, height: r.height });
    }
  }
  const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const m = document.createElement('canvas').getContext('2d'); m.font = font;
  const f = m.measureText('Hg'), asc = f.fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.8, desc = f.fontBoundingBoxDescent || parseFloat(cs.fontSize) * 0.2;
  return { font, spacing: parseFloat(cs.letterSpacing) || 0, size: parseFloat(cs.fontSize), colour: cs.color,
    lines: lines.map((l) => ({ text: shown(l.text).replace(/\s+$/, ''), x: l.left - host.left, baseline: l.top - host.top + l.height * (asc / (asc + desc)) })).filter((l) => l.text.trim()) };
}

// An <svg> or <img> of the page as something a canvas can draw, w by h pixels.
async function drawing(node, w, h) {
  let img = node;
  if (node.tagName.toLowerCase() === 'svg') {
    const s = node.cloneNode(true); s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); s.setAttribute('width', w); s.setAttribute('height', h); s.style.cssText = 'color:#000';
    img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(s));
  }
  return imageReady(img);
}

// The same lines drawn on a canvas of the element's size, at k device pixels per CSS pixel.
function drawText(el, k = 1, colour = '#000') {
  const r = el.getBoundingClientRect(), t = textLines(el);
  const c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(r.width * k)), height: Math.max(1, Math.round(r.height * k)) });
  const x = c.getContext('2d', { willReadFrequently: true });
  x.scale(k, k); x.font = t.font; x.fillStyle = colour; x.textBaseline = 'alphabetic';
  if (t.spacing && 'letterSpacing' in x) x.letterSpacing = `${t.spacing}px`;
  for (const l of t.lines) x.fillText(l.text, l.x, l.baseline);
  return c;
}

const MAX_TEX = 2048;
function fitTexture(source) {
  const w = source.naturalWidth || source.videoWidth || source.width, h = source.naturalHeight || source.videoHeight || source.height;
  const k = MAX_TEX / Math.max(w, h);
  if (k >= 1 || source.videoWidth) return { source, w, h };
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(w * k), height: Math.round(h * k) });
  c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
  return { source: c, w, h };
}

function createSurface(host, { frag = null, uniforms = {}, textures: first = {}, dpr = DPR, still = false, animate = true, pointer = true, setup = null, onFrame = null, attrs = {} } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'ff-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const state = { w: 0, h: 0, px: 0.5, py: 0.5, sx: 0.5, sy: 0.5, vx: 0, vy: 0, on: 0, onTarget: 0, visible: true, raf: 0, t0: performance.now(), rest: 0, last: 0, lost: false, drawn: false, until: 0, quality: 1, slow: 0, dead: false };
  const values = { uSeed: uniforms.uSeed ?? Math.random() * 100, ...uniforms };
  const sources = {};          // name -> { source, w, h }: kept, so a lost context can be rebuilt
  let gl, prog, buf, loc, cache, units, unit, own = null;

  const uni = (n) => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(prog, n)));
  const send = (l, v) => {
    if (l === null) return;
    if (typeof v === 'number') gl.uniform1f(l, v);
    else if (v.length === 2) gl.uniform2f(l, v[0], v[1]);
    else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]);
    else if (v.length === 4) gl.uniform4f(l, v[0], v[1], v[2], v[3]);
  };
  const set = (name, v) => { values[name] = v; if (prog && !state.lost) { gl.useProgram(prog); send(uni(name), v); } };
  // A picture as a texture, uploaded once however often it is shown. Throws when the browser may not read its pixels.
  const textureOf = (source) => {
    let t = cache.get(source);
    if (!t) {
      const f = fitTexture(source);
      t = { tex: makeTexture(gl, f.source), w: f.w, h: f.h };
      if (gl.getError() === gl.INVALID_OPERATION) throw new Error('the picture could not be uploaded');
      cache.set(source, t);
    }
    return t;
  };
  const texture = (name, source, { fresh = false } = {}) => {
    if (fresh && cache.has(source)) { gl.deleteTexture(cache.get(source).tex); cache.delete(source); }
    const t = textureOf(source);
    sources[name] = source;
    if (!(name in units)) units[name] = unit++;
    if (prog) { gl.useProgram(prog); gl.uniform1i(uni(name), units[name]); }
    set(name + 'Size', [t.w, t.h]);
    return t;
  };
  const build = () => {
    loc = {}; cache = new Map(); units = {}; unit = 0;
    prog = frag ? program(gl, frag) : null;
    buf = triangle(gl);
    const pal = palette(host);
    ['uC1', 'uC2', 'uC3', 'uC4'].forEach((n, i) => { values[n] = pal[i]; });
    for (const [k, v] of Object.entries(values)) set(k, v);
    for (const [k, v] of Object.entries({ ...first, ...sources })) texture(k, v);
    own = setup ? setup({ gl, canvas, state, values, textureOf, cover: [state.w, state.h] }) || null : null;
  };

  const size = () => {
    const r = host.getBoundingClientRect();
    const k = pixelRatio(dpr) * state.quality;
    const w = Math.max(1, Math.round(r.width * k)), h = Math.max(1, Math.round(r.height * k));
    if (w === state.w && h === state.h) return false;
    state.w = canvas.width = w; state.h = canvas.height = h; state.k = k;
    set('uRes', [w, h]);
    own && own.resize && own.resize(w, h, k);
    return true;
  };
  const render = (now = performance.now()) => {
    if (state.lost || state.dead) return;
    const t = still ? 7.0 : ((state.rest || now) - state.t0) / 1000;
    const dt = Math.min(0.05, Math.max(0.001, state.last ? (now - state.last) / 1000 : 0.016));
    state.last = now;
    const ease = 1 - Math.exp(-dt * 14);
    const nx = state.sx + (state.px - state.sx) * ease, ny = state.sy + (state.py - state.sy) * ease;
    state.vx = (nx - state.sx) / dt; state.vy = (ny - state.sy) / dt; state.sx = nx; state.sy = ny;
    state.on += (state.onTarget - state.on) * (1 - Math.exp(-dt * 5));
    state.t = t; state.dt = dt;
    const r = host.getBoundingClientRect();
    state.scroll = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
    if (onFrame) onFrame({ t, dt, set, gl, state });
    if (own && own.step) own.step(state);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, state.w, state.h);
    if (prog) {
      gl.useProgram(prog);
      for (const [n, v] of [['uTime', t], ['uDt', dt], ['uPointer', [state.sx, state.sy]], ['uPointerVel', [state.vx, state.vy]], ['uPointerOn', state.on], ['uScroll', state.scroll]]) send(uni(n), v);
      for (const [n, u] of Object.entries(units)) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, cache.get(sources[n]).tex); }
    }
    if (own && own.draw) own.draw({ set, send, uni, unit, state });
    if (prog && !(own && own.draw)) cover();
    if (!state.drawn) { state.drawn = true; host.classList.add('is-live'); }
  };
  // The triangle that covers the host, with the buffer state another draw may have changed.
  const cover = () => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  // Long frames, for half a second, lower the resolution one step (twice at most). A slow first frame does not count.
  const pace = (ms) => {
    if (state.quality <= 0.5 || ms > 400) return;
    state.slow = ms > 30 ? state.slow + ms : Math.max(0, state.slow - ms);
    if (state.slow > 500) { state.slow = 0; state.quality = state.quality > 0.75 ? 0.75 : 0.5; size(); }
  };
  const held = () => document.documentElement.classList.contains('ff-paused');
  const busy = () => (animate && !held()) || performance.now() < state.until;
  const loop = (now) => {
    state.raf = 0;
    if (!state.visible || document.hidden || state.lost || state.dead) { state.last = 0; return; }
    if (state.last) pace(now - state.last);
    render(now);
    // A part may have asked for the next frame while it drew this one: one frame is asked for once, or they double.
    if (busy()) start(); else if (!state.raf) state.last = 0;
  };
  const start = () => { if (!still && !state.raf && !state.dead) state.raf = requestAnimationFrame(loop); };
  const invalidate = () => { if (still) render(); else start(); };
  const wake = (s = 1) => { state.until = Math.max(state.until, performance.now() + s * 1000); start(); };

  const ro = new ResizeObserver(() => { if (size()) render(); });   // drawn in the same frame, so a resize never shows an empty canvas
  const io = new IntersectionObserver(([e]) => { state.visible = e.isIntersecting; if (state.visible) start(); }, { rootMargin: '10% 0px' });
  const onMove = (e) => {
    const r = host.getBoundingClientRect();
    state.px = (e.clientX - r.left) / r.width; state.py = 1 - (e.clientY - r.top) / r.height;
    const inside = state.px >= 0 && state.px <= 1 && state.py >= 0 && state.py <= 1;
    if (inside && !state.onTarget) { state.sx = state.px; state.sy = state.py; }   // enters where the hand is, not from where it last left
    state.onTarget = inside ? 1 : 0;
    if (!animate && (inside || state.on > 0.01)) wake(1.2);
  };
  const onUp = (e) => { if (e.pointerType !== 'mouse') { state.onTarget = 0; if (!animate) wake(1.2); } };   // a finger that has left is not hovering
  const onVis = () => { if (!document.hidden) start(); };
  // While the page is paused a living surface's time stands too, so it goes on from the frame it stopped at.
  const onMotion = () => {
    if (held()) { state.rest ||= performance.now(); return; }
    if (state.rest) { state.t0 += performance.now() - state.rest; state.rest = 0; }
    start();
  };
  const onLost = (e) => { e.preventDefault(); state.lost = true; host.classList.remove('is-live'); host.dataset.ffGl = 'lost'; canvas.style.display = 'none'; };
  const onBack = () => { try { state.lost = false; state.drawn = false; build(); delete host.dataset.ffGl; canvas.style.display = ''; state.w = 0; size(); render(); start(); } catch { state.lost = true; } };

  host.prepend(canvas);
  try {
    gl = context(canvas, attrs);
    build();
    size();
    render();
    if (gl.isContextLost()) throw new Error('the context was lost');
  } catch (e) { canvas.remove(); host.classList.remove('is-live'); state.dead = true; const l = gl && gl.getExtension('WEBGL_lose_context'); l && l.loseContext(); throw e; }
  ro.observe(host); io.observe(host);
  if (!still && pointer) { addEventListener('pointermove', onMove, { passive: true }); addEventListener('pointerup', onUp, { passive: true }); addEventListener('pointercancel', onUp, { passive: true }); }
  document.addEventListener('visibilitychange', onVis);
  if (animate && !still) { document.addEventListener('ff:motion', onMotion); if (held()) state.rest = performance.now(); }
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onBack);
  if (animate) start();
  return {
    gl, canvas, set, texture, size, render, invalidate, wake, state,
    get program() { return prog; },
    destroy() {
      state.dead = true;
      cancelAnimationFrame(state.raf); state.raf = 0;
      ro.disconnect(); io.disconnect();
      removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onUp);
      document.removeEventListener('visibilitychange', onVis); document.removeEventListener('ff:motion', onMotion);
      canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onBack);
      own && own.dispose && own.dispose();
      for (const t of cache.values()) gl.deleteTexture(t.tex);
      gl.deleteBuffer(buf); prog && gl.deleteProgram(prog);
      const lose = gl.getExtension('WEBGL_lose_context'); lose && lose.loseContext();
      canvas.remove(); host.classList.remove('is-live'); delete host.dataset.ffGl;
    },
  };
}

const easeOut = (t) => 1 - Math.pow(1 - t, 3);
function tween(from, to, seconds, onUpdate, ease = easeOut) {
  const t0 = performance.now(); let raf = 0;
  const p = new Promise((res) => {
    const step = () => { const k = Math.min(1, (performance.now() - t0) / (seconds * 1000)); onUpdate(from + (to - from) * ease(k)); if (k < 1) raf = requestAnimationFrame(step); else res(); };
    raf = requestAnimationFrame(step);
  });
  p.cancel = () => cancelAnimationFrame(raf);
  return p;
}

return { DPR, FINE, pixelRatio, NOISE, COVER, HEAD, rgb, palette, context, program, triangle, makeTexture, pingPong, imageReady, textLines, drawing, drawText, createSurface, easeOut, tween };
})();
const __shapes = (function () {
// SPDX-License-Identifier: MIT
// shapes.js: the shapes a cover leaves in. Not a part: opening and
// page-transition import it, kit.mjs copies and bundles it with them, and a
// scene of the page's own may use it too.
//
// cover(way, t, { from, x, y, count, w, h }) is the clip-path of what is left
// of a full cover: whole at t = 0, gone at t = 1. A cover that arrives is the
// same call with 1 - t. Every step is one polygon, so any browser can draw it.
//   lift    a straight edge
//   bow     the edge hangs in the middle, like cloth let go at its sides
//   tide    the edge is a wave that runs along itself while it goes
//   blades  upright strips, each a little after the one before (count)
//   iris    a round hole grows from a point (x, y, as fractions)
//   slit    it opens along a line through the point and both halves go
// from: the side the free edge starts at (bottom | top | left | right).
// Easing belongs to the caller; the waves need none of their own.
const pct = (v) => `${(v * 100).toFixed(2)}%`;
const clamp = (v) => Math.min(1, Math.max(0, v));
const WAYS = ['lift', 'bow', 'tide', 'blades', 'iris', 'slit'];

function cover(way, t, { from = 'bottom', x = 0.5, y = 0.5, count = 7, w = innerWidth, h = innerHeight } = {}) {
  t = clamp(t);
  if (t >= 1) return 'polygon(0 0, 0 0, 0 0)';
  if (t <= 0) return 'none';
  const across = from === 'left' || from === 'right';
  // (u along the edge, v from the side that is left last) to the box's own x, y
  const at = (u, v) => { const [a, b] = from === 'top' ? [u, 1 - v] : from === 'left' ? [1 - v, u] : from === 'right' ? [v, u] : [u, v]; return `${pct(a)} ${pct(b)}`; };
  const RECT = '0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%';
  if (way === 'iris') {
    const far = Math.hypot(Math.max(x, 1 - x) * w, Math.max(y, 1 - y) * h) * 1.02 * t, ring = [];
    for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2; ring.push(`${pct(x + (Math.cos(a) * far) / w)} ${pct(y + (Math.sin(a) * far) / h)}`); }
    return `polygon(evenodd, ${RECT}, ${ring.join(', ')}, 0% 0%)`;
  }
  if (way === 'slit') {
    const c = across ? x : y, a = c * (1 - t), b = c + (1 - c) * t;
    const hole = across ? [[a, 0], [b, 0], [b, 1], [a, 1], [a, 0]] : [[0, a], [1, a], [1, b], [0, b], [0, a]];
    return `polygon(evenodd, ${RECT}, ${hole.map(([p, q]) => `${pct(p)} ${pct(q)}`).join(', ')}, 0% 0%)`;
  }
  const edge = [];
  if (way === 'blades') {
    for (let i = 0; i < count; i++) { const v = 1 - clamp(t * 1.55 - (i / Math.max(1, count - 1)) * 0.55), e = v * v * (3 - 2 * v); edge.push([i / count, e], [(i + 1) / count, e]); }
  } else if (way === 'bow') {
    const hang = 0.2 * Math.sin(Math.PI * Math.pow(t, 0.8)); for (let i = 0; i <= 32; i++) { const u = i / 32; edge.push([u, 1 - t + hang * (1 - (2 * u - 1) ** 2) * (1 - t * 0.2) - hang * 0.12]); }
  } else if (way === 'tide') {
    const swell = Math.sin(Math.PI * t), base = 1 - t; for (let i = 0; i <= 48; i++) { const u = i / 48; edge.push([u, base + swell * (0.055 * Math.sin(u * 7.2 + t * 6) + 0.03 * Math.sin(u * 15.4 - t * 9.5))]); }
  } else edge.push([0, 1 - t], [1, 1 - t]);
  return `polygon(${at(0, 0)}, ${at(1, 0)}, ${edge.reverse().map(([u, v]) => at(u, v)).join(', ')})`;
}

return { WAYS, cover };
})();
__ffParts["opening"] = (function () {
// SPDX-License-Identifier: MIT
// opening: what is there while the page gets ready, and how it becomes the
// page. It is not a screen before the site: what the visitor watches is the
// first form of something that stays, the mark, the headline, the picture, and
// when the page is ready that thing goes to its place and the cover leaves.
//   <div data-ff="opening" data-ff-opts='{"leave":"bow"}'>
//     <span class="wordmark" data-ff-into=".site-head .wordmark" data-ff-load="fill">Mareel</span>
//   </div>                                                  first in <body>; its background and colour are the cover's
// and one line in <head>, before any stylesheet, so nothing flashes before it:
//   <script>try{sessionStorage.ffOpened||matchMedia('(prefers-reduced-motion:reduce)').matches||document.documentElement.classList.add('ff-opening')}catch(e){}</script>
//
// What is in it:
//   data-ff-into="<selector>"   goes from here to that element's place and size, and becomes it (a word, a mark, a picture)
//   data-ff-copy="<selector>"   (an empty element) that element itself, already at its place and in its size, before the page is
//   anything else               leaves with the cover
// How a piece shows the loading, data-ff-load:
//   fill    it fills from its foot       words   its words light up one after another
//   stack   the pictures in it follow each other, as many as have loaded
//   none, and your own: --ff-loaded (0 to 1) is on the host, and every kit part inside that has progress() is given it
//   (a liquid-mark or a written line with "start": "held"). No number is shown unless you write one.
//
// It waits for what the first screen needs and for nothing else: its pictures, the page's faces, whatever is marked
// data-ff-wait, and the promises in window.ffWaits (a scene, a film). What fails counts as done. It never takes longer than
// `most`; a key, a click or the wheel ends it; it comes once in a session, not after a jump down the page, and not under
// reduced motion. The page is there underneath all the time, for a reader that does not see.
// document hears "ff:open" when the cover starts to leave and "ff:opened" when it has gone.
// opts: leave (lift | bow | tide | blades | iris | slit | fade, "lift"), from (the side the edge starts at, "bottom"), count (blades, 7),
//       least (s the gesture takes even if all is ready, 0.9), most (s, 6), once (per session, true).
const { WAYS, cover } = __shapes;
const meta = { gsap: [], holds: true };

const KEY = 'ffOpened';
const seen = () => { try { return !!sessionStorage[KEY]; } catch { return false; } };
const mark = () => { try { sessionStorage[KEY] = '1'; } catch { /* private mode: it comes again */ } };
const frame = () => new Promise((r) => requestAnimationFrame(r));

// Everything the first screen needs, as promises that always settle.
function needs(host) {
  const list = [], add = (p) => list.push(Promise.resolve(p).catch(() => null));
  const inView = (n) => { const r = n.getBoundingClientRect(); return r.width > 1 && r.top < innerHeight * 1.1 && r.bottom > 0; };
  for (const i of document.images) if (host.contains(i) || i.matches('[data-ff-wait]') || inView(i)) {
    if (host.contains(i)) i.loading = 'eager';
    add(i.complete ? null : new Promise((r) => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); }));
  }
  for (const v of document.querySelectorAll('video[data-ff-wait]')) add(v.readyState >= 3 || v.error ? null : new Promise((r) => { for (const e of ['canplay', 'error', 'abort']) v.addEventListener(e, r, { once: true }); }));
  if (document.fonts) add(document.fonts.ready);
  for (const p of [].concat(window.ffWaits || [])) add(p);
  return list;
}

async function mount(el, o, { gsap, tokens, gone }) {
  const root = document.documentElement, close = () => { root.classList.remove('ff-opening'); el.hidden = true; };
  if ((o.once !== false && seen()) || scrollY > innerHeight * 0.4) { close(); return { destroy() { el.hidden = false; } }; }
  mark();
  root.classList.add('ff-opening', 'ff-opening-live');
  el.hidden = false; el.setAttribute('aria-hidden', 'true');
  const born = performance.now(), least = (o.least ?? 0.9) * 1000, most = (o.most ?? 6) * 1000;
  // The cover's ground is its own element, so what stays can stand above it while it goes.
  const ground = Object.assign(document.createElement('span'), { className: 'ff-op-ground' });
  ground.style.background = getComputedStyle(el).background; el.prepend(ground); el.style.setProperty('background', 'none', 'important');
  const undo = [], hidden = new Map();
  const hide = (n) => { if (!hidden.has(n)) { hidden.set(n, n.style.opacity); n.style.opacity = '0'; } };
  const find = (s) => { try { return s ? document.querySelector(s) : null; } catch { return null; } };

  // A copy stands exactly where the page's own element stands.
  for (const slot of el.querySelectorAll('[data-ff-copy]')) {
    const to = find(slot.dataset.ffCopy); if (!to || slot.firstChild) continue;
    const r = to.getBoundingClientRect(), twin = to.cloneNode(true), cs = getComputedStyle(to);
    twin.removeAttribute('id'); twin.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    for (const n of [twin, ...twin.querySelectorAll('[data-ff]')]) n.removeAttribute('data-ff');
    for (const k of ['font', 'letterSpacing', 'textTransform', 'textAlign', 'fontVariationSettings', 'fontFeatureSettings', 'textWrap', 'lineHeight']) twin.style[k] = cs[k];
    twin.style.margin = '0'; twin.style.maxWidth = 'none'; twin.style.width = '100%'; twin.style.color = 'inherit';
    slot.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px`;
    slot.append(twin); undo.push(() => { slot.replaceChildren(); slot.style.cssText = ''; });
  }
  const pieces = [...el.querySelectorAll('[data-ff-into], [data-ff-copy]')].map((n) => ({ n, to: find(n.dataset.ffInto || n.dataset.ffCopy), stays: 'ffCopy' in n.dataset })).filter((p) => p.to);
  pieces.forEach((p) => hide(p.to));

  const shows = [];
  for (const n of el.querySelectorAll('[data-ff-load]')) {
    const kind = n.dataset.ffLoad;
    if (kind === 'fill') {
      const pale = document.createElement('span'), full = document.createElement('span'); pale.className = 'ff-op-pale'; full.className = 'ff-op-full';
      pale.append(...[...n.childNodes].map((c) => c.cloneNode(true))); full.append(...n.childNodes); n.append(pale, full); n.classList.add('ff-op-fill');
      shows.push((v) => { full.style.clipPath = `inset(${((1 - v) * 100).toFixed(2)}% -10% -10% -10%)`; });
      undo.push(() => { pale.remove(); full.replaceWith(...full.childNodes); n.classList.remove('ff-op-fill'); });
    } else if (kind === 'words') {
      const walk = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), texts = []; while (walk.nextNode()) if (walk.currentNode.data.trim()) texts.push(walk.currentNode);
      const words = texts.flatMap((t) => { const bits = t.data.split(/(\s+)/).map((b) => (b.trim() ? Object.assign(document.createElement('span'), { className: 'ff-op-word', textContent: b }) : document.createTextNode(b))); t.replaceWith(...bits); undo.push(() => { if (bits[0].parentNode) { bits[0].before(t); bits.forEach((b) => b.remove()); } }); return bits.filter((b) => b.nodeType === 1); });
      shows.push((v) => words.forEach((w, i) => { const k = Math.min(1, Math.max(0, v * (words.length + 0.6) - i)); w.style.opacity = (0.16 + 0.84 * k).toFixed(3); }));
    } else if (kind === 'stack') {
      const imgs = [...n.querySelectorAll('img')]; n.classList.add('ff-op-stack');
      shows.push((v) => { const last = Math.min(imgs.length - 1, Math.floor(v * imgs.length)); let k = last; while (k > 0 && !(imgs[k].complete && imgs[k].naturalWidth)) k--; imgs.forEach((im, i) => { im.style.visibility = i === k ? 'visible' : 'hidden'; }); });
    }
  }
  // Kit parts inside: mounted here, because the rest of the page waits for this one.
  const inner = [...el.querySelectorAll('[data-ff]')];
  await Promise.race([Promise.all(inner.map((n) => window.ffKit.mount(n))), new Promise((r) => setTimeout(r, 1500))]);
  const tell = (v) => { el.style.setProperty('--ff-loaded', v.toFixed(4)); shows.forEach((f) => f(v)); inner.forEach((n) => n.ffPart && n.ffPart.progress && n.ffPart.progress(v)); };
  tell(0); el.classList.add('is-open');

  // The truth, and what is shown of it: it follows what has really arrived, never runs back, and never jumps.
  const list = needs(el); let done = 0, hurry = false, over = false; list.forEach((p) => p.then(() => { done++; }));
  const rush = (e) => { if (e.type !== 'keydown' || !['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) hurry = true; };
  const EV = ['pointerdown', 'keydown', 'wheel', 'touchmove']; EV.forEach((k) => addEventListener(k, rush, { passive: true }));
  let shown = 0, then = performance.now();
  while (!over) {
    await frame(); if (over || gone()) break;                       // taken away while it was still loading: the loader calls destroy
    const now = performance.now(), dt = Math.min(0.05, (now - then) / 1000); then = now;
    const real = now - born > most || hurry ? 1 : list.length ? done / list.length : 1;
    const pace = hurry ? 6 : 1000 / Math.max(120, least);          // in full, no quicker than the gesture takes
    shown = Math.min(1, shown + Math.min(pace * dt, Math.max(0, real - shown)));
    tell(shown);
    if (shown >= 1) break;
  }
  EV.forEach((k) => removeEventListener(k, rush));

  let tl = null;
  const finish = () => {
    if (over) return; over = true; tl && tl.kill(); hidden.forEach((v, n) => { n.style.opacity = v; }); hidden.clear(); pieces.forEach((p) => { p.n.style.visibility = ''; });
    inner.forEach((n) => window.ffKit.destroy(n)); undo.reverse().forEach((f) => f()); ground.remove(); el.querySelectorAll('.ff-op-fly').forEach((n) => n.remove());
    el.classList.remove('is-open'); el.style.background = ''; el.style.removeProperty('--ff-loaded'); root.classList.remove('ff-opening-live'); close();
    document.dispatchEvent(new CustomEvent('ff:opened'));
  };

  const leave = async () => {
    // The parts of the first screen get their moment to be made, so the first frames of the leaving are not spent on them.
    const first = [...document.querySelectorAll('[data-ff]')].filter((n) => !el.contains(n) && n.getBoundingClientRect().top < innerHeight), by = performance.now() + 500;
    while (!over && performance.now() < by && first.some((n) => !n.dataset.ffMounted && !n.dataset.ffFailed && !n.dataset.ffWaiting)) await frame();
    if (over) return;
    document.dispatchEvent(new CustomEvent('ff:open'));
    const D = tokens.scene, W = innerWidth, H = innerHeight, way = WAYS.includes(o.leave) ? o.leave : o.leave === 'fade' ? 'fade' : 'lift';
    tl = gsap.timeline({ onComplete: finish });
    const flying = new Set(pieces.map((p) => p.n)), rest = [...el.children].filter((n) => n !== ground && ![...flying].some((f) => n === f || n.contains(f)));
    if (rest.length) tl.to(rest, { autoAlpha: 0, duration: tokens.quick, ease: tokens.exit }, 0);
    let ox = 0.5, oy = 0.5;
    // A piece that is where it belongs hands over as soon as the cover has passed it, so what the page puts over it is over it.
    const landed = []; const bare = (r) => [[0.02, 0.5], [0.5, 0.05], [0.98, 0.5], [0.5, 0.95], [0.5, 0.5]].every(([u, v]) => !document.elementsFromPoint(r.left + r.width * u, r.top + r.height * v).includes(ground));
    const handOver = () => { for (const l of landed) if (!l.done && l.there() && bare(l.box)) { l.done = true; l.to.style.opacity = hidden.get(l.to) ?? ''; hidden.delete(l.to); l.n.style.visibility = 'hidden'; } };
    for (const { n, to, stays } of pieces) {
      const b = to.getBoundingClientRect(), a = n.getBoundingClientRect(), cs = getComputedStyle(to);
      if (b.bottom < 0 || b.top > H || !b.width || !a.width) { tl.to(n, { autoAlpha: 0, duration: tokens.quick }, 0); continue; }
      ox = (a.left + a.width / 2) / W; oy = (a.top + a.height / 2) / H;
      if (stays) { const k = tl.to(n, { color: cs.color, duration: D * 0.5, ease: 'none' }, 0).recent(); landed.push({ n, to, box: b, there: () => k.progress() === 1 }); continue; }
      const picture = to.matches('img') ? to : to.matches('picture') ? to.querySelector('img') : null;
      if (picture || n.matches('img, .ff-op-stack')) {
        // One picture in the place it will have, moved and cut so that it fills the box on the way: only transform and clip-path.
        const fly = picture ? Object.assign(new Image(), { src: picture.currentSrc || picture.src, alt: '' }) : n.matches('img') ? n.cloneNode() : [...n.querySelectorAll('img')].pop().cloneNode();
        fly.className = 'ff-op-fly'; const c2 = getComputedStyle(picture || to), rad = parseFloat(getComputedStyle(n).borderTopLeftRadius) || 0, rad2 = parseFloat(cs.borderTopLeftRadius) || 0;
        fly.style.cssText = `left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px;object-fit:${c2.objectFit === 'fill' ? 'cover' : c2.objectFit};object-position:${c2.objectPosition}`;
        el.append(fly); n.style.opacity = '0'; undo.push(() => { n.style.opacity = ''; });
        const put = (t) => { const w = a.width + (b.width - a.width) * t, h = a.height + (b.height - a.height) * t, x = a.left + (b.left - a.left) * t, y = a.top + (b.top - a.top) * t, s = Math.max(w / b.width, h / b.height), ix = (b.width - w / s) / 2, iy = (b.height - h / s) / 2; fly.style.transform = `translate(${x - b.left - ix * s}px, ${y - b.top - iy * s}px) scale(${s})`; fly.style.clipPath = `inset(${iy}px ${ix}px round ${(rad + (rad2 - rad) * t) / s}px)`; };
        fly.style.transformOrigin = '0 0'; put(0);
        const st = { t: 0 }; tl.to(st, { t: 1, duration: D * 1.15, ease: tokens.travel, onUpdate: () => put(st.t) }, 0);
      } else {
        const s = b.height / a.height;
        const drawn = [n, ...n.querySelectorAll('[data-ff]')].filter((m) => m.ffPart && m.ffPart.tint);      // a part that draws its own letters takes the colour along
        tl.to(n, { x: `+=${b.left - a.left}`, y: `+=${b.top - a.top}`, scale: s, color: cs.color, transformOrigin: '0 0', duration: D * 1.1, ease: tokens.travel, onUpdate: () => drawn.forEach((m) => m.ffPart.tint()) }, 0);
        const k = tl.recent(), near = Math.hypot(b.left - a.left, b.top - a.top) < 3 && Math.abs(s - 1) < 0.01; landed.push({ n, to, box: b, there: () => near || k.progress() === 1 });
      }
    }
    const c = { t: 0 }, at = pieces.length ? D * 0.18 : 0;
    if (way === 'fade') tl.to(ground, { opacity: 0, duration: D * 0.8, ease: tokens.exit }, at);
    else tl.to(c, { t: 1, duration: D * (way === 'blades' ? 1.2 : 1.05), ease: tokens.travel, onUpdate: () => { ground.style.clipPath = cover(way, c.t, { from: o.from, count: o.count, x: ox, y: oy, w: W, h: H }); handOver(); } }, at);
  };
  if (!gone()) leave();
  return { get open() { return over; }, finish, destroy() { finish(); el.hidden = false; el.removeAttribute('aria-hidden'); } };
}

return { meta, default: mount };
})();
__ffParts["procession"] = (function () {
// SPDX-License-Identifier: MIT
// procession: things cut out of their pictures walk one behind the other along
// a path the page has drawn, over the name they belong to. They go a place at
// a time and rest; each follows the one before it a little late, leans into
// the slope and swings when it stops. The hand can pull the line along.
//   <section data-ff="procession" data-ff-opts='{"path":"M-10,18 C25,5 45,45 60,55 S95,90 112,70"}'>
//     <h1>…</h1>                                   whatever stands behind, as the page sets it
//     <ul data-ff-things><li><a href="…"><img src="book.webp" alt="Harbour almanac"></a></li> … </ul>
//   </section>
// The path is SVG path data in percent of the section (0 0 is its top left), and it should begin and end outside it.
// Five to twelve pictures with a transparent ground, lit from one side. Their widths are the page's (li { width }).
// It pauses under the hand, for the focus, off screen and with its button. Under reduced motion, or without script, the
// things stand in a row that scrolls sideways.
// opts: path, gap (between two things, as a share of the path; from their number), step (s for one place, 1.5), rest (s, 0.9; 0 never
//       stops), lean (how much of the slope they take, 0.55), swing (0..1, 0.6), grow (size at the end of the path against its beginning, 1.25),
//       back (true: it walks the other way)
const meta = { gsap: [] };

function mount(el, o, { tokens, whileSeen, narrow }) {
  const list = el.querySelector('[data-ff-things]'), items = list ? [...list.children] : [];
  if (items.length < 3) throw new Error('needs [data-ff-things] with at least three things');
  const N = items.length, d = o.path || 'M-12,16 C18,-2 38,26 50,48 S84,96 112,78', step = o.step ?? 1.5, rest = o.rest ?? 0.9, lean = o.lean ?? 0.55, swing = o.swing ?? 0.6, grow = o.grow ?? 1.25, dir = o.back ? -1 : 1;
  const way = document.createElementNS('http://www.w3.org/2000/svg', 'path'); way.setAttribute('d', d);
  const PTS = 240, raw = [], total = way.getTotalLength(); for (let i = 0; i <= PTS; i++) { const p = way.getPointAtLength((total * i) / PTS); raw.push([p.x / 100, p.y / 100]); }
  let W = 1, H = 1, lens = [0], L = 1, gap = 1, loop = 1;
  const measure = () => {
    W = el.clientWidth; H = el.clientHeight; lens = [0]; for (let i = 1; i <= PTS; i++) lens.push(lens[i - 1] + Math.hypot((raw[i][0] - raw[i - 1][0]) * W, (raw[i][1] - raw[i - 1][1]) * H)); L = lens[PTS];
    // On a small screen fewer things fit on the way: they keep their distance, and the line is longer than the path.
    const widest = Math.max(...items.map((n) => n.offsetWidth)); gap = Math.max(L / N, o.gap ? o.gap * L : 0, widest * 1.02); loop = gap * N;
  };
  const at = (s) => { let a = 0, b = PTS; while (b - a > 1) { const m = (a + b) >> 1; lens[m] <= s ? (a = m) : (b = m); } const f = Math.min(1, Math.max(0, (s - lens[a]) / Math.max(1e-6, lens[b] - lens[a]))), p = raw[a], q = raw[b]; return { x: (p[0] + (q[0] - p[0]) * f) * W, y: (p[1] + (q[1] - p[1]) * f) * H, a: Math.atan2((q[1] - p[1]) * H, (q[0] - p[0]) * W) }; };
  const mod = (v, n) => ((v % n) + n) % n;
  el.classList.add('is-live'); measure();

  // head: how many places the line has gone. Each thing has its own place, speed, lean and swing, and chases the head's.
  const S = { head: 0, from: 0, to: 0, t: 0, wait: 0.2, held: false, throwV: 0, run: false, stop: false, over: false, raf: 0, last: 0 };
  const body = items.map((n, i) => ({ n, i, at: 0, v: 0, ang: 0, va: 0, on: null, z: null }));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const draw = (dt) => {
    for (const b of body) {
      const place = mod(b.i * gap + b.at * gap, loop), p = at(Math.min(L, place)), k = place / L, vis = place < L;
      const want = dt ? (S.head - b.at) : 0;
      if (dt) {
        // The first in the line answers at once, the last is the latest: a spring for each, softer down the line.
        const order = mod(-b.i - Math.floor(b.at) * dir, N) / N, w = 13 - order * 6.5, acc = w * w * want - 2 * w * 0.86 * b.v; b.v += acc * dt; b.at += b.v * dt;
        const pull = -acc * gap * 0.00022 * swing * Math.cos(p.a), g = 52; b.va += (pull * g - g * b.ang - 5.2 * b.va) * dt; b.ang += b.va * dt; b.ang = Math.max(-0.5, Math.min(0.5, b.ang));
      }
      if (vis !== b.on) { b.on = vis; b.n.style.visibility = vis ? '' : 'hidden'; }
      const z = Math.round(k * 100); if (z !== b.z) { b.z = z; b.n.style.zIndex = z; }
      if (vis) b.n.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(p.a * lean + b.ang).toFixed(4)}rad) scale(${(1 + (grow - 1) * k).toFixed(4)})`;
    }
  };
  const tick = (now) => {
    S.raf = 0; const dt = Math.min(0.032, S.last ? (now - S.last) / 1000 : 0.016); S.last = now;
    if (S.held) { /* the hand moves the head */ }
    else if (Math.abs(S.throwV) > 0.05) { S.throwV *= Math.exp(-dt * 2.6); S.head += S.throwV * dt; if (Math.abs(S.throwV) <= 0.05) { S.from = S.head; S.to = Math.round(S.head); S.t = 0.35; S.throwV = 0; } }
    else if (S.t < 1 && S.from !== S.to) { S.t = Math.min(1, S.t + dt / step); S.head = S.from + (S.to - S.from) * ease(S.t); if (S.t >= 1) { S.head = S.from = S.to; S.wait = rest; } }
    else if (S.run && !S.stop && !S.over) { S.wait -= dt; if (S.wait <= 0) { S.from = S.head; S.to = Math.round(S.head) + dir; S.t = 0; } }
    draw(dt); draw(0);
    const still = !S.held && S.from === S.to && !S.throwV && body.every((b) => Math.abs(b.v) < 0.002 && Math.abs(b.ang) + Math.abs(b.va) < 0.002);
    if (S.seen && (!still || (S.run && !S.stop && !S.over))) go(); else S.last = 0;
  };
  const go = () => { if (!S.raf) S.raf = requestAnimationFrame(tick); };
  draw(0);
  const unwatch = whileSeen(el, (v) => { S.seen = v; S.run = v; if (v) go(); });
  const seat = (i) => { const mid = Math.round(((L * 0.5) / gap)), now = Math.round(S.head), off = mod(mid - i - now + N / 2, N) - N / 2; S.from = S.head; S.to = now + off; S.t = 0; S.throwV = 0; S.seen = true; go(); };

  // The hand: along the path's own direction where it was taken hold of.
  let hold = null;
  const down = (e) => { if (e.button) return; const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = 1e9, a = 0; for (let i = 0; i < PTS; i += 4) { const q = Math.hypot(raw[i][0] * W - x, raw[i][1] * H - y); if (q < best) { best = q; a = i; } } const n = raw[Math.min(PTS, a + 4)], m = raw[a], tx = (n[0] - m[0]) * W, ty = (n[1] - m[1]) * H, l = Math.hypot(tx, ty) || 1; hold = { x: e.clientX, y: e.clientY, tx: tx / l, ty: ty / l, head: S.head, far: 0, v: 0, lp: 0, t: performance.now(), id: e.pointerId }; };
  const move = (e) => { if (!hold) return; const dx = e.clientX - hold.x, dy = e.clientY - hold.y; hold.far = Math.max(hold.far, Math.hypot(dx, dy)); if (hold.far < 6) return; if (!S.held) { S.held = true; try { list.setPointerCapture(hold.id); } catch { /* the finger has gone */ } el.classList.add('is-held'); } const p = (dx * hold.tx + (e.pointerType === 'mouse' ? dy * hold.ty : 0)) / gap, now = performance.now(); hold.v += (((p - hold.lp) / Math.max(8, now - hold.t)) * 1000 - hold.v) * 0.4; hold.lp = p; hold.t = now; S.head = hold.head + p; S.throwV = 0; go(); };
  const up = () => { if (!hold) return; const h = hold; hold = null; if (!S.held) return; S.held = false; el.classList.remove('is-held'); S.throwV = performance.now() - h.t > 90 ? 0 : Math.max(-6, Math.min(6, h.v)); if (!S.throwV) { S.from = S.head; S.to = Math.round(S.head); S.t = 0.3; } S.moved = true; setTimeout(() => { S.moved = false; }, 0); go(); };
  const click = (e) => { if (S.moved) { e.preventDefault(); e.stopPropagation(); } };
  const focus = (e) => { const i = items.findIndex((n) => n.contains(e.target)); S.over = true; if (i >= 0 && e.target.matches(':focus-visible')) seat(i); }, blur = () => { S.over = false; S.wait = rest; go(); };
  const enter = (e) => { if (e.pointerType === 'mouse' && e.target.closest('[data-ff-things] > *')) S.over = true; }, leave = (e) => { if (e.pointerType === 'mouse') { S.over = false; go(); } };
  const nodrag = (e) => e.preventDefault();
  for (const [k, f] of [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['focusin', focus], ['focusout', blur], ['pointerover', enter], ['pointerout', leave], ['dragstart', nodrag]]) list.addEventListener(k, f);
  list.addEventListener('click', click, true);
  const btn = Object.assign(document.createElement('button'), { type: 'button', className: 'ff-pause', textContent: 'Pause' }), press = () => { S.stop = !S.stop; btn.textContent = S.stop ? 'Play' : 'Pause'; go(); };
  btn.addEventListener('click', press); el.append(btn);
  const ro = new ResizeObserver(() => { measure(); draw(0); }); ro.observe(el);
  return {
    seat, step: (n = 1) => { S.from = S.head; S.to = Math.round(S.head) + n; S.t = 0; go(); },
    destroy() {
      cancelAnimationFrame(S.raf); S.raf = 1; unwatch(); ro.disconnect(); btn.remove(); el.classList.remove('is-live', 'is-held');
      for (const [k, f] of [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['focusin', focus], ['focusout', blur], ['pointerover', enter], ['pointerout', leave], ['dragstart', nodrag]]) list.removeEventListener(k, f);
      list.removeEventListener('click', click, true); items.forEach((n) => { n.style.transform = n.style.visibility = n.style.zIndex = ''; });
    },
  };
}

return { meta, default: mount };
})();
__ffParts["waterline"] = (function () {
// SPDX-License-Identifier: MIT
// waterline: the edge between two sections is a line under tension. The page's
// own scrolling sets it swinging, a hand that crosses it plucks it, and it
// comes to rest straight. The section keeps its place and its size: only the
// two colours change places along the seam.
//   <section data-ff="waterline"> … </section>          a section on a plain ground, after one on another ground
// opts: edge ("top" | "bottom"), reach (px the edge can move, 90), slack (how long it swings, 0..1, 0.5), hang (px it hangs at rest, 0),
//       colour (the section's own background), other (the ground on the other side of the seam; read from the neighbour)
const meta = {};

function mount(el, o, { whileSeen, narrow }) {
  const bottom = o.edge === 'bottom', reach = (o.reach ?? 90) * (narrow() ? 0.6 : 1), slack = o.slack ?? 0.5, hang = o.hang ?? 0, NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path'), dip = document.createElementNS(NS, 'path'), P = 48, y = new Float32Array(P + 1), v = new Float32Array(P + 1);
  svg.setAttribute('class', `ff-wl${bottom ? ' ff-wl-bottom' : ''}`); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('preserveAspectRatio', 'none'); svg.append(path, dip); el.prepend(svg);
  const groundOf = (n) => { for (; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/, 0\)|transparent/.test(c)) return c; } return 'Canvas'; }; el.classList.add('is-live');
  let W = 1, seen = false, raf = 0, last = 0, sy = scrollY, px = null, kick = 0, dead = false;
  const size = () => { W = el.clientWidth || 1; svg.setAttribute('viewBox', `0 ${-reach} ${W} ${reach * 2}`); svg.style.height = `${reach * 2}px`; svg.style[bottom ? 'bottom' : 'top'] = `${-reach}px`; path.style.fill = o.colour || groundOf(el); dip.style.fill = o.other || groundOf((bottom ? el.nextElementSibling : el.previousElementSibling) || el.parentElement); path.style.clipPath = bottom ? `inset(${reach}px 0 0 0)` : `inset(0 0 ${reach}px 0)`; dip.style.clipPath = bottom ? `inset(0 0 ${reach}px 0)` : `inset(${reach}px 0 0 0)`; draw(); };
  const rest = (i) => hang * (1 - (2 * i / P - 1) ** 2);
  const lim = (n) => reach * 0.94 * Math.tanh(n / (reach * 0.94));
  function draw() {
    const at = (i) => [(i / P) * W, lim(y[i] + rest(i))]; let d = `M0 ${at(0)[1].toFixed(1)}`;
    for (let i = 1; i < P; i++) { const a = at(i), b = at(i + 1); d += `Q${a[0].toFixed(1)} ${a[1].toFixed(1)} ${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`; }
    d += `L${W} ${at(P)[1].toFixed(1)}`; path.setAttribute('d', `${d}V${bottom ? -reach : reach}H0Z`); dip.setAttribute('d', `${d}V${bottom ? reach : -reach}H0Z`);
  }
  const step = (now) => {
    raf = 0; const dt = Math.min(0.033, last ? (now - last) / 1000 : 0.016); last = now;
    const moved = scrollY - sy; sy = scrollY; kick += (moved / Math.max(dt, 0.008) - kick) * 0.3;
    const T = 380, K = 14, damp = 0.8 + (1 - slack) * 3, n = 4, h = dt / n, t = now / 1000;
    for (let s = 0; s < n; s++) {
      for (let i = 0; i <= P; i++) {
        const l = y[Math.max(0, i - 1)], r = y[Math.min(P, i + 1)], u = i / P;
        const push = -kick * (0.55 * Math.sin(Math.PI * u) + 0.4 * Math.sin(u * 8.3 + t * 2.1) * Math.sin(u * 3.1 - t));
        v[i] += ((l + r - 2 * y[i]) * T - y[i] * K + push * 5 - v[i] * damp) * h;
      }
      for (let i = 0; i <= P; i++) y[i] += v[i] * h;
    }
    draw();
    let e = Math.abs(kick) * 0.01; for (let i = 0; i <= P; i++) e = Math.max(e, Math.abs(y[i]), Math.abs(v[i]) * 0.05);
    if (seen && !dead && e > 0.15) go(); else last = 0;
  };
  const go = () => { if (!raf && !dead) raf = requestAnimationFrame(step); };
  const onScroll = () => { if (seen) go(); else sy = scrollY; };
  const onMove = (e) => {
    if (!seen) return; const r = el.getBoundingClientRect(), at = (bottom ? r.bottom : r.top), yy = e.clientY - at, xx = (e.clientX - r.left) / W, i = Math.round(Math.min(1, Math.max(0, xx)) * P);
    if (px !== null && Math.abs(yy) < reach) { const vel = Math.max(-60, Math.min(60, e.clientY - px)); for (let k = -5; k <= 5; k++) { const j = i + k; if (j >= 0 && j <= P) v[j] += vel * 9 * Math.exp(-(k * k) / 7) * (1 - Math.abs(yy) / reach); } go(); }
    px = e.clientY;
  };
  const unwatch = whileSeen(svg, (on) => { seen = on; sy = scrollY; if (on) go(); });
  size(); const ro = new ResizeObserver(size); ro.observe(el);
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('pointermove', onMove, { passive: true });
  return { pluck(at = 0.5, by = 60) { const i = Math.round(at * P); for (let k = -6; k <= 6; k++) if (i + k >= 0 && i + k <= P) v[i + k] += by * 9 * Math.exp(-(k * k) / 9); go(); }, destroy() { dead = true; cancelAnimationFrame(raf); unwatch(); ro.disconnect(); removeEventListener('scroll', onScroll); removeEventListener('pointermove', onMove); svg.remove(); el.classList.remove('is-live'); } };
}

return { meta, default: mount };
})();
__ffParts["hand-label"] = (function () {
// SPDX-License-Identifier: MIT
// hand-label: inside one region the pointer carries a word that says what a
// press will do here: open, drag, listen. The system's own pointer stays, so
// nothing about pointing is slower or less exact; the label hangs behind it,
// leans with the speed, and changes its word with a small stretch.
//   <section data-ff="hand-label"> … <a href="…" data-ff-say="Read">…</a> <div data-ff-say="Drag">…</div> </section>
// It adds nothing that only a pointer can learn: each thing must be what its label says without it. No label on touch,
// for the keyboard, or under reduced motion. Style .ff-hl as the page's own (a sticker, a tab, a pill, a mark).
// opts: side ("right" | "left" | "under": where it hangs from the pointer, "right"), lean (0..1, 0.6)
const meta = { gsap: [], pointer: true };

function mount(el, o, { gsap, tokens }) {
  const tag = Object.assign(document.createElement('div'), { className: 'ff-hl' }), word = document.createElement('span'); tag.setAttribute('aria-hidden', 'true'); tag.append(word); document.body.append(tag);
  const cs = getComputedStyle(el); for (const k of ['--ff-ink', '--ff-ground', '--ff-accent']) { const v = cs.getPropertyValue(k); if (v) tag.style.setProperty(k, v); }
  const S = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, on: 0, raf: 0, last: 0, said: '', want: false }, lean = o.lean ?? 0.6;
  const tick = (now) => {
    S.raf = 0; const dt = Math.min(0.032, S.last ? (now - S.last) / 1000 : 0.016), w = 21, z = 0.78; S.last = now;
    for (const a of ['x', 'y']) { const v = 'v' + a; S[v] += (w * w * (S['t' + a] - S[a]) - 2 * w * z * S[v]) * dt; S[a] += S[v] * dt; }
    S.on += ((S.want ? 1 : 0) - S.on) * (1 - Math.exp(-dt * (S.want ? 16 : 22)));
    const g = o.side === 'left' ? [-100, -50, -18, 0] : o.side === 'under' ? [-50, 0, 0, 26] : [0, -50, 20, 6], r = Math.max(-0.32, Math.min(0.32, S.vx * 0.00022)) * lean, s = Math.min(0.14, Math.hypot(S.vx, S.vy) * 0.00006) * lean;
    tag.style.transform = `translate3d(${(S.x + g[2]).toFixed(1)}px, ${(S.y + g[3]).toFixed(1)}px, 0) translate(${g[0]}%, ${g[1]}%) rotate(${r.toFixed(4)}rad) scale(${(S.on * (1 + s)).toFixed(4)}, ${(S.on * (1 - s)).toFixed(4)})`;
    tag.style.visibility = S.on < 0.02 ? 'hidden' : 'visible';
    if (S.want || S.on > 0.004) S.raf = requestAnimationFrame(tick); else S.last = 0;
  };
  const move = (e) => {
    if (e.pointerType !== 'mouse') return; const t = e.target.closest && e.target.closest('[data-ff-say]'), say = t && el.contains(t) ? t.dataset.ffSay : '';
    S.tx = e.clientX; S.ty = e.clientY; if (say && S.on < 0.03) { S.x = S.tx; S.y = S.ty; S.vx = S.vy = 0; } S.want = !!say;
    if (say && say !== S.said) { const w0 = tag.offsetWidth, first = !S.said || S.on < 0.1; S.said = say; word.textContent = say; if (!first) { const w1 = tag.offsetWidth; gsap.fromTo(word, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: tokens.quick, ease: tokens.enter }); gsap.fromTo(tag, { width: w0 }, { width: w1, duration: tokens.quick * 1.4, ease: tokens.enter, clearProps: 'width' }); } }
    if (!S.raf && (S.want || S.on > 0.004)) S.raf = requestAnimationFrame(tick);
  };
  const out = () => { S.want = false; if (!S.raf && S.on > 0.004) S.raf = requestAnimationFrame(tick); };
  el.addEventListener('pointermove', move); el.addEventListener('pointerleave', out); el.addEventListener('pointerdown', move);
  return { destroy() { cancelAnimationFrame(S.raf); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', out); el.removeEventListener('pointerdown', move); gsap.killTweensOf([tag, word]); tag.remove(); } };
}

return { meta, default: mount };
})();
__ffParts["liquid-mark"] = (function () {
// SPDX-License-Identifier: MIT
// liquid-mark: a word or a mark made of liquid. It grows out of one drop, its
// counters open, its letters come apart, and it stands; the hand pulls it like
// something wet. The shape is a true distance field of the page's own text or
// drawing, so two shapes pass into each other through every shape between them,
// and at rest the edge is as sharp as the type.
//   <h1 data-ff="liquid-mark">Mareel</h1>
//   <a href="/" data-ff="liquid-mark"><svg viewBox="…" role="img" aria-label="Mareel">…</svg></a>
//   <p data-ff="liquid-mark" data-ff-opts='{"words":["tide","salt","mareel"]}'>tide</p>
//   <h1 data-ff="liquid-mark"><img src="water.jpg" alt="" data-ff-fill>Mareel</h1>    filled with a picture
// It is drawn in the host's own colour, or with the picture marked data-ff-fill.
// It costs nothing while it stands: it draws while it grows, changes, or is touched.
// el.ffPart.progress(0..1) grows it from outside (a loader: "start": "held"),
// el.ffPart.show(n) goes to a word, and [data-ff-show="n"][data-ff-for="<id>"] does so on hover and focus.
// Heavy, round or wide faces make the best liquid; hairlines break into drops.
// Without WebGL 2 or motion the page's own text or drawing stands.
// opts: start ("seen" | "held" | "whole"), seconds (to grow, 2.2), hand ("pull" | "push" | false), reach (of the hand, in em, 0.3),
//       goo (how readily it runs together, 1), breath (a slow swell that never stops, 0), wet (light on the surface, 0..1, 0),
//       words (what it turns into, one after another), interval (s between words, 2.6; 0 waits for show()).
const { COVER, HEAD, NOISE, createSurface, drawing, imageReady, rgb, textLines, tween } = __gl;
const meta = { near: true };

// Lengths are in em of the mark (its type size, or a quarter of a drawing's height), so one set of numbers fits any size.
const FRAG = HEAD + NOISE + COVER + `
uniform sampler2D uA, uB, uFill; uniform vec2 uBox, uFillSize; uniform vec4 uMark; uniform vec3 uDrops[6]; uniform vec3 uInk;
uniform float uGrow, uTurn, uGoo, uBreath, uWet, uHand, uPicture, uPx;
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float bar(vec2 p, vec2 half_, float r){ vec2 q = abs(p) - half_ + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
// Between two shapes the field is read softer, so what is between them is round and not a scribble of both.
float soft(sampler2D f, vec2 q, float r){ float d = texture2D(f, q).r; if (r < 0.002) return d; vec2 e = vec2(r) / uBox; return (d * 2.0 + texture2D(f, q + e * vec2(1.0, 0.35)).r + texture2D(f, q + e * vec2(-0.35, 1.0)).r + texture2D(f, q + e * vec2(-1.0, -0.35)).r + texture2D(f, q + e * vec2(0.35, -1.0)).r) / 6.0; }
float shape(vec2 uv){
  vec2 p = uv * uBox, c = uMark.xy, h = uMark.zw;
  float born = 1.0 - uGrow, busy = max(born, sin(uTurn * 3.14159265)), t = uTime;
  vec2 w = vec2(noise(p * 1.5 + vec2(0.0, t * 0.5)), noise(p * 1.5 + vec2(9.0, -t * 0.42))) - 0.5;
  w += (vec2(noise(p * 3.4 + vec2(t * 0.6, 4.0)), noise(p * 3.4 + vec2(2.0, t * 0.55))) - 0.5) * 0.28;
  p += w * (0.34 * busy * busy * smoothstep(-0.12, 0.3, uGrow) + 0.05 * uBreath);
  vec2 q = clamp(p / uBox, 0.0, 1.0);
  float r = 0.15 * uGoo * busy; float d = soft(uA, q, r);
  if (uTurn > 0.0) d = mix(d, soft(uB, q, r), uTurn) - 0.05 * uGoo * sin(uTurn * 3.14159265);
  if (born > 0.0) {
    float wide = smoothstep(0.0, 0.42, uGrow), sharp = smoothstep(0.22, 1.0, uGrow);
    float fat = mix(0.12, min(h.y * 0.62, 0.34), smoothstep(0.0, 0.3, uGrow));
    float drop = bar(p - c - vec2(0.0, sin((p.x - c.x) * 2.3 + t * 1.6) * 0.09 * wide), vec2(mix(0.12, h.x, wide), fat), fat);
    d = mix(drop, d, sharp) - 0.05 * uGoo * sin(sharp * 3.14159265);
  }
  if (uHand != 0.0) {
    float hand = 1e3;
    for (int i = 0; i < 6; i++) if (uDrops[i].z > 0.004) hand = smin(hand, length(uv * uBox - uDrops[i].xy) - uDrops[i].z, 0.16);
    float k = 0.2 * uGoo;
    d = uHand > 0.0 ? smin(d, hand, k) : -smin(-d, hand - 0.02, k * 0.5);
  }
  return d;
}
void main(){
  float d = shape(vUv), a = smoothstep(0.75, -0.75, d / uPx);
  if (a <= 0.0) { gl_FragColor = vec4(0.0); return; }
  vec3 col = uInk; vec2 bend = vec2(0.0);
  if (uWet > 0.0 || uPicture > 0.5) {
    vec2 e = vec2(max(uPx * 1.5, 0.045)) / uBox;
    vec2 g = vec2(shape(vUv + vec2(e.x, 0.0)) - shape(vUv - vec2(e.x, 0.0)), shape(vUv + vec2(0.0, e.y)) - shape(vUv - vec2(0.0, e.y))) / (2.0 * e * uBox);
    float rim = 1.0 - smoothstep(0.0, 0.17, -d), up = sqrt(max(1.0 - rim * rim, 0.0));
    vec3 n = normalize(vec3(g * rim, up + 0.05));
    bend = g * rim * rim * -0.03;
    if (uPicture > 0.5) col = texture2D(uFill, cover(vUv + bend, uFillSize, uRes)).rgb;
    float key = max(dot(n, normalize(vec3(-0.45, 0.75, 0.55))), 0.0);
    float glint = pow(max(dot(n, normalize(vec3(-0.3, 0.62, 0.9))), 0.0), 42.0), under = max(dot(n, normalize(vec3(0.35, -0.9, 0.25))), 0.0);
    col = mix(col, col * (0.62 + 0.62 * key) + glint * 0.55 + col * under * 0.28, uWet);
  }
  gl_FragColor = vec4(col * a, a);
}`;

// The distance to the edge of whatever is drawn on a canvas, in its pixels, negative inside. Exact (Felzenszwalb and
// Huttenlocher), with the edge placed between pixels by their coverage, as TinySDF does.
function distanceField(canvas) {
  const W = canvas.width, H = canvas.height, a = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data, FAR = 1e12;
  const out = new Float64Array(W * H).fill(FAR), into = new Float64Array(W * H);
  for (let i = 0; i < W * H; i++) { const v = a[i * 4 + 3] / 255; if (!v) continue; if (v >= 1) { out[i] = 0; into[i] = FAR; } else { const d = 0.5 - v; out[i] = d > 0 ? d * d : 0; into[i] = d < 0 ? d * d : 0; } }
  const n = Math.max(W, H), f = new Float64Array(n), z = new Float64Array(n + 1), v = new Uint32Array(n);
  const line = (g, at, step, len) => {
    v[0] = 0; z[0] = -FAR; z[1] = FAR; f[0] = g[at];
    for (let q = 1, k = 0, s = 0; q < len; q++) { f[q] = g[at + q * step]; do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = FAR; }
    for (let q = 0, k = 0; q < len; q++) { while (z[k + 1] < q) k++; const r = v[k]; g[at + q * step] = f[r] + (q - r) * (q - r); }
  };
  for (const g of [out, into]) { for (let x = 0; x < W; x++) line(g, x, W, H); for (let y = 0; y < H; y++) line(g, y * W, 1, W); }
  const d = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) d[i] = Math.sqrt(out[i]) - Math.sqrt(into[i]);
  return { data: d, w: W, h: H };
}

async function mount(el, o, { tokens, whileSeen, narrow }) {
  if (!window.WebGL2RenderingContext) throw new Error('no WebGL 2');
  const fill = el.querySelector('img[data-ff-fill]'), drawn = [...el.querySelectorAll('svg, img')].find((n) => n !== fill && !n.closest('svg svg'));
  if (!drawn && !el.textContent.trim()) throw new Error('needs a word, an <svg> or an <img>');
  if (document.fonts) { const cs = getComputedStyle(el); await document.fonts.load(`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, el.textContent).catch(() => null); await document.fonts.ready; }
  if (fill) await imageReady(fill);
  const words = !drawn && Array.isArray(o.words) && o.words.length ? o.words.map(String) : null;
  const goo = o.goo ?? 1, layer = document.createElement('span');
  const trim = Object.assign(document.createElement('span'), { className: 'ff-lm-trim' }); layer.className = 'ff-lm-layer'; trim.setAttribute('aria-hidden', 'true');
  trim.append(layer); el.append(trim);
  let em = 16, room = 0, box = null, fields = [], surface = null, dead = false;

  // The canvas is larger than the mark by `room` on every side, for what swells and for the hand's drop.
  const read = async () => {
    const r = el.getBoundingClientRect();
    em = drawn ? drawn.getBoundingClientRect().height / 1.6 : parseFloat(getComputedStyle(el).fontSize);
    room = Math.round(em * 0.5);
    const W = r.width + room * 2, H = r.height + room * 2, past = Math.max(0, r.right + room - document.documentElement.clientWidth);   // a sheet past the edge would make a phone zoom out
    trim.style.inset = `${-room}px ${past - room}px ${-room}px ${-room}px`; layer.style.width = `${W}px`; layer.style.height = `${H}px`;
    const k = Math.min(narrow() ? 1 : 1.5, 1300 / Math.max(W, H));
    const sheet = () => Object.assign(document.createElement('canvas'), { width: Math.max(2, Math.round(W * k)), height: Math.max(2, Math.round(H * k)) });
    const put = async (paint) => { const c = sheet(), x = c.getContext('2d', { willReadFrequently: true }); await paint(x); const f = distanceField(c); for (let i = 0; i < f.data.length; i++) f.data[i] /= em * k; return f; };
    if (drawn) { const d = drawn.getBoundingClientRect(), img = await drawing(drawn, d.width * k, d.height * k); fields = [await put((x) => x.drawImage(img, (d.left - r.left + room) * k, (d.top - r.top + room) * k, d.width * k, d.height * k))]; }
    else {
      const node = [...el.childNodes].find((n) => n.nodeType === 3 && n.data.trim()), said = node && node.data;
      const text = () => put((x) => { const t = textLines(el); x.scale(k, k); x.translate(room, room); x.font = t.font; x.textBaseline = 'alphabetic'; if (t.spacing && 'letterSpacing' in x) x.letterSpacing = `${t.spacing}px`; for (const l of t.lines) x.fillText(l.text, l.x, l.baseline); });
      if (words && node) { fields = []; const w = el.style.width, hgt = el.style.height; el.style.width = `${r.width}px`; el.style.height = `${r.height}px`; for (const word of words) { node.data = word; fields.push(await text()); } node.data = said; el.style.width = w; el.style.height = hgt; }
      else fields = [await text()];
    }
    // Where the mark itself lies: the drop it comes from is as long as it is.
    const f = fields[0]; let x0 = f.w, x1 = 0, y0 = f.h, y1 = 0;
    for (let y = 0; y < f.h; y += 2) for (let x = 0; x < f.w; x += 2) if (f.data[y * f.w + x] < 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 <= x0) throw new Error('the word or drawing is empty');
    const u = 1 / (em * k);
    box = { size: [W / em, H / em], mark: [((x0 + x1) / 2) * u, (f.h - (y0 + y1) / 2) * u, ((x1 - x0) / 2) * u, ((y1 - y0) / 2) * u] };
  };
  await read();
  if (dead) return { destroy() {} };

  const S = { grow: o.start === 'whole' ? 1 : 0, turn: 0, at: 0, to: 0 }, drops = Array.from({ length: 6 }, () => ({ x: 0, y: 0, r: 0 }));
  const hand = o.hand === false ? 0 : o.hand === 'push' ? -1 : 1, reach = o.reach ?? 0.3;
  let tex = [], on = false;
  const make = () => createSurface(layer, {
    frag: FRAG, animate: (o.breath ?? 0) > 0, textures: fill ? { uFill: fill } : {}, pointer: hand !== 0,
    uniforms: { uGrow: S.grow, uTurn: 0, uGoo: goo, uBreath: o.breath ?? 0, uWet: o.wet ?? 0, uHand: hand, uPicture: fill ? 1 : 0, uBox: box.size, uMark: box.mark, uInk: rgb(getComputedStyle(el).color), uPx: 0.01 },
    setup({ gl }) {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      tex = fields.map((f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, f.w, f.h, 0, gl.RED, gl.FLOAT, f.data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; });
      return {
        // The hand's drops: the first follows it, each next one follows the one before, and all of them dry up when it has gone.
        step(s) {
          const k = 1 - Math.exp(-s.dt * 16);
          drops.forEach((d, i) => {
            const lead = i ? drops[i - 1] : { x: s.sx * box.size[0], y: s.sy * box.size[1] }, want = s.on > 0.02 ? reach * s.on * (0.62 - i * 0.075) : 0;
            if (d.r < 0.01) { d.x = lead.x; d.y = lead.y; }
            d.x += (lead.x - d.x) * (i ? k * 0.72 : 1); d.y += (lead.y - d.y) * (i ? k * 0.72 : 1); d.r += (want - d.r) * k * 0.6;
          });
        },
        draw({ uni, unit, state }) {
          gl.uniform3fv(uni('uDrops[0]'), drops.flatMap((d) => [d.x, d.y, d.r]));
          gl.uniform1f(uni('uPx'), box.size[0] / state.w);
          gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex[S.at]); gl.uniform1i(uni('uA'), unit);
          gl.activeTexture(gl.TEXTURE0 + unit + 1); gl.bindTexture(gl.TEXTURE_2D, tex[S.to]); gl.uniform1i(uni('uB'), unit + 1);
          gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
          gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
        },
        dispose() { tex.forEach((t) => gl.deleteTexture(t)); },
      };
    },
  });
  surface = make();
  el.classList.add('is-live');
  // While it stands untouched the page's own letters are shown again, so at rest it is type: sharp, and it can be selected.
  const rests = () => S.grow >= 1 && !S.turn && S.at === 0 && !(o.breath > 0) && !(o.wet > 0) && !fill && drops.every((d) => d.r < 0.012);
  const swap = () => { const r = rests(); if (r !== on) { on = r; el.classList.toggle('is-still', r); } };
  let watch = 0;
  const look = () => { cancelAnimationFrame(watch); const go = () => { swap(); watch = !dead && (!on || surface.state.onTarget) ? requestAnimationFrame(go) : 0; }; go(); };
  const near = () => { if (hand && !watch) look(); };
  layer.style.pointerEvents = 'none';
  addEventListener('pointermove', near, { passive: true });

  let run = null, turning = null, timer = 0, paused = false, seen = false, unwatch = null;
  const progress = (v) => { S.grow = Math.min(1, Math.max(0, v)); surface.set('uGrow', S.grow); surface.wake(0.4); look(); };
  const grow = (seconds = o.seconds ?? 2.2) => { run && run.cancel(); surface.wake(seconds + 0.3); run = tween(S.grow, 1, seconds, progress, (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2.4) / 2)); return run; };
  const show = (i) => {
    if (!words) return;
    i = ((i % fields.length) + fields.length) % fields.length;
    if (turning) { turning.cancel(); if (S.turn > 0.5) S.at = S.to; }
    if (i === S.at) { S.turn = 0; S.to = i; surface.set('uTurn', 0); surface.wake(0.2); return; }
    S.to = i;
    const d = tokens.scene * 1.15; surface.wake(d + 0.3); look();
    turning = tween(0, 1, d, (v) => { S.turn = v; surface.set('uTurn', v); }, (t) => t * t * (3 - 2 * t));
    turning.then(() => { S.at = S.to; S.turn = 0; turning = null; surface.set('uTurn', 0); surface.wake(0.1); look(); });
  };
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); grow(); } }, { threshold: 0.3 });
  if (o.start !== 'held' && o.start !== 'whole') io.observe(el);
  look();

  const links = el.id ? [...document.querySelectorAll(`[data-ff-show][data-ff-for="${CSS.escape(el.id)}"]`)] : [], onShow = (e) => show(+e.currentTarget.dataset.ffShow);
  links.forEach((a) => { a.addEventListener('pointerenter', onShow); a.addEventListener('focus', onShow); });
  let btn = null;
  if (words && words.length > 1 && (o.interval ?? 2.6) > 0) {
    const plan = () => { clearTimeout(timer); timer = seen && !paused ? setTimeout(() => { if (!document.hidden && S.grow >= 1) show(S.at + 1); plan(); }, (o.interval ?? 2.6) * 1000 + tokens.scene * 1150) : 0; };
    unwatch = whileSeen(el, (v) => { seen = v; plan(); });
    btn = Object.assign(document.createElement('button'), { type: 'button', className: 'ff-pause ff-pause-after', textContent: 'Pause' }); btn.style.color = getComputedStyle(el).color;
    btn.addEventListener('click', () => { paused = !paused; btn.textContent = paused ? 'Play' : 'Pause'; plan(); });
    el.after(btn);
  }
  // Another width, or another type size, is another shape.
  let wide = el.clientWidth, later = 0;
  const ro = new ResizeObserver(() => { if (Math.abs(el.clientWidth - wide) < 2) return; wide = el.clientWidth; clearTimeout(later); later = setTimeout(async () => { await read(); if (dead) return; surface.destroy(); surface = make(); el.classList.add('is-live'); surface.set('uGrow', S.grow); surface.render(); look(); }, 180); });
  ro.observe(el);
  return {
    get surface() { return surface; },
    progress, grow, show, tint() { surface.set('uInk', rgb(getComputedStyle(el).color)); surface.wake(0.1); },
    probe() { el.classList.remove('is-still'); const g = S.grow; surface.set('uGrow', 1); return () => { surface.set('uGrow', g); on = false; look(); }; },
    destroy() {
      dead = true; io.disconnect(); ro.disconnect(); clearTimeout(later); clearTimeout(timer); cancelAnimationFrame(watch); run && run.cancel(); turning && turning.cancel(); unwatch && unwatch();
      removeEventListener('pointermove', near); links.forEach((a) => { a.removeEventListener('pointerenter', onShow); a.removeEventListener('focus', onShow); });
      btn && btn.remove(); surface.destroy(); trim.remove(); el.classList.remove('is-live', 'is-still');
    },
  };
}

return { meta, default: mount };
})();
// SPDX-License-Identifier: MIT
// Form & Force kit: the loader. Mounts every [data-ff="<part>"] on the page,
// gives each part GSAP (and the plugins it needs), the project's motion tokens
// and the reduced-motion answer, and keeps a destroy for every route change.
//
//   <link rel="stylesheet" href="ff-kit/ff-kit.css">
//   <script type="module" src="ff-kit/ff-kit.js"></script>          mounts on load
//   <script src="ff-kit/ff-kit.bundle.js" defer></script>            the same as one classic script
//                                                                    (kit.mjs add writes it); works from file://
//
//   import { configure, scope } from './ff-kit/ff-kit.js';           imported, it does nothing until it is called,
//   import * as linesMask from './ff-kit/moments/lines-mask.js';     on a server as in a browser
//   configure({ gsap, ScrollTrigger, SplitText, Lenis,               bundler projects hand in GSAP
//     parts: { 'lines-mask': linesMask } });                         and the parts
//   const stop = scope(rootElement);  ...  stop();                   per route / component
//   autoStart();                                                     or what the script tag does: the whole page
//
// GSAP comes from, in order: configure(), window.gsap (script tags), then the
// versioned files under <meta name="ff-gsap" content="/vendor/gsap/">, else
// jsDelivr (gsap@3.15.1, with its integrity hash). All GSAP plugins are free since 3.13.
// Lenis, for <html data-ff-smooth>, the same way: configure({ Lenis }), window.Lenis,
// <meta name="ff-lenis" content="/vendor/lenis/">, else jsDelivr.
//
// Marks: <html class="ff-js"> once it starts, "ff-ready" while no part is still
// being mounted, "ff-safe" at most 2.5 s after the page's own start. A root
// mounted later gets the same 2.5 s through data-ff-held on its parts. Either
// way nothing a part hides can stay hidden.
// Each part host gets data-ff-mounted, data-ff-still="reduced|coarse|narrow"
// when it shows its finished state instead of moving, or data-ff-failed="<why>".
// Parts never run under prefers-reduced-motion or <html data-motion="reduce">:
// the settled page is the base CSS. pause() and resume() hold and release what
// moves by itself (<html class="ff-paused">).

const HERE = __ffSrc;   // kit.mjs bundle puts the classic script's own address here
const BASE = HERE ? new URL('./', HERE).href : '';   // none in a server's CommonJS bundle: the parts come from configure() there
const CDN = { gsap: 'https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/', lenis: 'https://cdn.jsdelivr.net/npm/lenis@1.3.31/dist/' };
const THREE_AT = 'https://cdn.jsdelivr.net/npm/three@0.188.0/';   // its module files are built on request, so they carry no hash: hand in your own copy with configure() to serve it yourself
const HOLD = 2500;           // ms a part may keep its content hidden while it loads
const html = () => document.documentElement;
const injected = {}, parts = {}, bases = {};
const known = new Set();     // every host a mount has taken on, until it is destroyed

function configure(libs = {}) {
  for (const [k, v] of Object.entries(libs)) {
    if (k === 'gsapBase' || k === 'lenisBase') bases[k.slice(0, -4)] = String(v).replace(/\/?$/, '/');
    else if (k === 'parts') Object.assign(parts, v);
    else injected[k] = v;
  }
}

// ---- motion tokens -------------------------------------------------------
// The project's character (motion_tokens.mjs) as GSAP values: durations in
// seconds and the CSS cubic-bezier curves as ease functions.
function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t, sy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) { const e = sx(t) - x, d = dx(t); if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break; t -= e / d; }
    let lo = 0, hi = 1;
    if (Math.abs(sx(t) - x) > 1e-4) { t = x; for (let i = 0; i < 20; i++) { const v = sx(t); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; } }
    return sy(t);
  };
}
const curve = (v, fallback) => {
  const m = /cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/.exec(v || '');
  return m ? bezier(+m[1], +m[2], +m[3], +m[4]) : fallback;
};
const seconds = (v, fallback) => {
  const m = /([\d.]+)\s*(ms|s)?/.exec(v || '');
  return m ? (m[2] === 's' ? +m[1] : +m[1] / 1000) : fallback;
};
// CSS linear(0, 0.5 20%, 1) as an ease function: how motion_tokens.mjs writes a spring. Null when it is not one.
function linear(v) {
  const m = /linear\(([^)]*)\)/.exec(v || '');
  if (!m) return null;
  const pts = [];
  for (const stop of m[1].split(',')) {
    const bits = stop.trim().split(/\s+/), at = bits.filter((b) => b.endsWith('%')), y = bits.filter((b) => !b.endsWith('%'));
    if (y.length !== 1 || y[0] === '' || !Number.isFinite(+y[0]) || at.length > 2) return null;
    for (const a of at.length ? at : [null]) pts.push({ x: a === null ? null : parseFloat(a) / 100, y: +y[0] });
  }
  if (pts.length < 2) return null;
  pts[0].x ??= 0; pts[pts.length - 1].x ??= 1;
  let far = -Infinity;
  for (const p of pts) if (p.x !== null) far = p.x = Math.max(far, p.x);   // a stop never lies before the one it follows
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].x !== null) continue;
    let j = i; while (pts[j].x === null) j++;
    const a = pts[i - 1].x, step = (pts[j].x - a) / (j - i + 1);      // stops without a place share the gap evenly
    for (let k = i; k < j; k++) pts[k].x = a + step * (k - i + 1);
  }
  return (x) => {
    let i = 1; while (i < pts.length - 1 && pts[i].x <= x) i++;
    const a = pts[i - 1], b = pts[i];
    if (x <= a.x) return a.y; if (x >= b.x) return b.y;
    return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
  };
}
// enter, exit: arriving, and fading where it stands; leave: going out of the frame for good; spring, springDur: what a
// hand let go of. delays(i) is when item i of a set starts: each gap is decay times the one before it.
function tokens(el = html()) {
  const cs = getComputedStyle(el);
  const get = (n) => cs.getPropertyValue(n).trim();
  const move = seconds(get('--dur-move'), 0.45), enter = curve(get('--ease-enter'), 'expo.out');
  const step = seconds(get('--stagger-step'), 0.06), d = parseFloat(get('--stagger-decay')), decay = d >= 0 && d < 1 ? d : 1;
  return {
    scene: seconds(get('--dur-scene'), 0.9),
    move,
    moveOut: seconds(get('--dur-move-out'), move * 0.7),
    quick: seconds(get('--dur-quick'), 0.22),
    enter,
    exit: curve(get('--ease-exit'), 'power2.out'),
    leave: curve(get('--ease-leave'), 'power2.in'),
    travel: curve(get('--ease-move'), 'power3.inOut'),
    spring: linear(get('--spring')) || curve(get('--spring'), enter),
    springDur: seconds(get('--spring-dur'), 0.6),
    stagger: step,
    decay,
    delays: (i) => (decay < 1 ? (step * (1 - decay ** i)) / (1 - decay) : step * i),
    distance: parseFloat(get('--travel-lg')) || 40,
  };
}

// ---- environment ---------------------------------------------------------
const mq = (q) => matchMedia(q);
const reduced = () => html().dataset.motion === 'reduce' || mq('(prefers-reduced-motion: reduce)').matches;
const coarse = () => mq('(pointer: coarse)').matches || !mq('(hover: hover)').matches;
const narrow = (w = 900) => innerWidth < w;

const PLUGIN_FILES = { ScrollTrigger: 'ScrollTrigger', SplitText: 'SplitText', Flip: 'Flip', Observer: 'Observer', ScrambleTextPlugin: 'ScrambleTextPlugin', DrawSVGPlugin: 'DrawSVGPlugin', MotionPathPlugin: 'MotionPathPlugin', MorphSVGPlugin: 'MorphSVGPlugin', Draggable: 'Draggable', InertiaPlugin: 'InertiaPlugin', CustomEase: 'CustomEase' };
// The pinned jsDelivr files, by hash: a file that has changed does not run. Change these with the versions in CDN.
const SRI = {
  gsap: '3vCAhD+a3BOliP3QqjQINn6ZWiZxoqu0WFxX5ZQZgqekDZuSb1mJBrrLMmu94H8f',
  ScrollTrigger: 'H2WL1iy/jKQQ7MTHU2hskZKNHTYWWD/KgKE1vCNnaWY8An2ESTh23KN/fTp8XS3j',
  SplitText: 'e98MX/fxZrUXA/6T+aCptryLfHgR2FpEmWxDbbPloHT0Qg79dEXKdLJ/iwD2lzxs',
  Flip: 'xR88kf2b8M3o5d6ggk7esxOrWIOpcbo46xvxry4lyanM4R2V7ZMwCgrEwNOfsQt0',
  Observer: 'UtVTjqTKchB107q18OsU9WAYyzAL7xSZtyd6olQxZOEz4umUzrJAOggk+9gA6xrT',
  ScrambleTextPlugin: 'UHVs9mYuuHHEbb0uaj7lbTD4NacAS/SojrIA22Suvx/scxF+a/RqCKE6+N5y7KV7',
  DrawSVGPlugin: 'fynVx3iMchteqKcx/rkUAX8fWugxllTPhisYGTDw03tf1trspBGOvlurai60MD4A',
  MotionPathPlugin: '0PduWGnsKRJBzpu9A/sXL5KEIA1ukwvw/hQ0ygysO756Lfz8NyWKvPuWuwVjdJFX',
  MorphSVGPlugin: 'D/iaHaqUikMvdBo5eXXSbjpM4dcKQQvKZ+2tSVwkkHtuGBMGF0NbCY0I2vHTMWSo',
  Draggable: 'qbuvwkxnIs50zDsDvk2xdRVJ8sxUoiykmhVL5h63Gxat7wSF2PWtJMdLLUXHYIe0',
  InertiaPlugin: 'Mp2wh0438T8F9sCJwvwEKnZYhLf5KoH2pqqeAbQHsVh8YMPGm2xcniRhHU7CIzDA',
  CustomEase: '++5sT9DVSABtc1XZtcb93Mq1PG0sp9qyiFZKq393rPM85QHjGHCtFM3Yr2f1QOk0',
  lenis: 'Gfv1kMCtbNe3yzRcJh/dznZv3jIZVOzOBkjIX1ZBUfwaeHv4sKshMgw4Ag774CNv',
};
const loading = {};
// One library file, asked for once: from where the page says it lives, else from jsDelivr with its hash.
function library(lib, file) {
  const meta = document.querySelector(`meta[name="ff-${lib}"]`);
  const base = bases[lib] || (meta ? new URL(meta.content.replace(/\/?$/, '/'), document.baseURI).href : CDN[lib]), src = `${base}${file}.min.js`;
  loading[src] ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    if (base === CDN[lib]) { s.integrity = `sha384-${SRI[file]}`; s.crossOrigin = 'anonymous'; }
    s.src = src; s.async = false;
    s.onload = resolve; s.onerror = () => { delete loading[src]; s.remove(); reject(new Error(`could not load ${src}`)); };   // a later mount may ask again
    document.head.appendChild(s);
  });
  return loading[src];
}
async function loadGsap(needs = []) {
  if (!injected.gsap && !window.gsap) await library('gsap', 'gsap');
  const gsap = injected.gsap || window.gsap;
  const out = { gsap };
  for (const name of needs) {
    let plugin = injected[name] || window[name];
    if (!plugin) {
      if (!PLUGIN_FILES[name]) throw new Error(`unknown GSAP plugin ${name}`);
      await library('gsap', PLUGIN_FILES[name]);
      plugin = window[name];
    }
    if (!plugin) throw new Error(`${name} did not load`);
    gsap.registerPlugin(plugin);
    out[name] = plugin;
  }
  return out;
}

// Three.js, for the parts that are places or things. One copy for the page: configure({ THREE, GLTFLoader }) from the
// project's own packages, else the versioned module files.
async function three(addons = []) {
  const out = { THREE: injected.THREE || await import(/* webpackIgnore: true */ /* @vite-ignore */ `${THREE_AT}+esm`) };
  for (const a of addons) out[a] = injected[a] || (await import(/* webpackIgnore: true */ /* @vite-ignore */ `${THREE_AT}examples/jsm/loaders/${a}.js/+esm`))[a];
  return out;
}

// ---- pausing ---------------------------------------------------------------
const paused = () => html().classList.contains('ff-paused');
const said = () => document.dispatchEvent(new CustomEvent('ff:motion'));   // the parts and surfaces that run by themselves listen for it
let stopped = [];            // endless tweens no part holds itself (a part the project has rewritten)
const endless = (t) => t.repeat() === -1 && !t.paused() && (t.getChildren ? t.getChildren(true, true, false) : [t]).some((c) => c.targets().some((n) => n && n.closest && n.closest('[data-ff]')));
// For a pause button (WCAG 2.2.2): holds what moves by itself, the loops, intervals and living surfaces. An entrance
// under way finishes, so nothing is frozen half hidden; what the reader's own scroll or hand moves still follows it;
// ScrollTrigger is not touched, so every pin and position is where it was.
function pause() {
  if (paused()) return;
  html().classList.add('ff-paused'); said();
  const gsap = injected.gsap || window.gsap;
  stopped = gsap ? gsap.globalTimeline.getChildren(true, true, true).filter(endless) : [];
  stopped.forEach((t) => t.pause());
}
function resume() {
  if (!paused()) return;
  html().classList.remove('ff-paused'); said();
  stopped.forEach((t) => t.parent && t.resume());   // no parent: killed meanwhile
  stopped = [];
}
// For a part that runs by itself: fn(true) while its host is on screen and nothing is paused, fn(false) when not.
function whileSeen(el, fn) {
  let seen = !('IntersectionObserver' in window), on = null;
  const tell = () => { const v = seen && !paused(); if (v !== on) { on = v; fn(v); } };
  const io = seen ? null : new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; tell(); });
  io && io.observe(el);
  document.addEventListener('ff:motion', tell);
  tell();
  return () => { io && io.disconnect(); document.removeEventListener('ff:motion', tell); };
}

// ---- mounting --------------------------------------------------------------
function opts(el) {
  try { return JSON.parse(el.dataset.ffOpts || '{}'); } catch { console.warn(`ff-kit: bad data-ff-opts on ${el.dataset.ff}`); return {}; }
}
// Which folder a part lives in (scripts/catalog.json is the catalogue; this list only routes the import).
const SURFACES = new Set(['liquid-mark', 'written', 'coil', 'contour', 'dither', 'image-displace', 'image-dissolve', 'point-field', 'ink-trail', 'liquid-reveal', 'disperse', 'lens', 'material-seam', 'hung-prints', 'raking-light', 'cut-and-whole', 'set-in-words', 'unfold', 'growth-rings', 'woven-name',
  'studio', 'dot-terrain', 'engraving', 'halftone', 'reeded-glass', 'pool-light', 'window-light']);
const importPart = (id) => {
  if (!/^[a-z0-9-]+$/.test(id || '')) return Promise.reject(new Error(`bad part id "${id}"`));
  const bundled = parts[id] || (globalThis.__ffParts && globalThis.__ffParts[id]);   // handed to configure(), or inline in ff-kit.bundle.js
  if (bundled) return Promise.resolve(bundled);
  if (globalThis.__ffParts) return Promise.reject(new Error(`"${id}" is not in ff-kit.bundle.js: run node kit.mjs add ${id}`));
  return import(/* webpackIgnore: true */ /* @vite-ignore */ new URL(`${SURFACES.has(id) ? 'surfaces' : 'moments'}/${id}.js`, BASE).href);
};

// Loading a part (its module and the GSAP plugins it names) can run in parallel;
// mounting cannot. ScrollTrigger works out each trigger's position when it is
// made, so pinned parts have to be made top to bottom or the ones further down
// measure a page that their pins have not lengthened yet.
async function prepare(el) {
  const mod = await importPart(el.dataset.ff);
  const meta = mod.meta || {};
  return { mod, meta, libs: meta.gsap ? await loadGsap(meta.gsap) : {} };
}

// Why a part shows its finished state instead of moving, or '' when it moves.
const stillReason = (meta) => (reduced() ? 'reduced' : (meta.pointer && coarse()) ? 'coarse' : (meta.minWidth && innerWidth < meta.minWidth) ? 'narrow' : '');
// A part that has to load a picture (meta.near) waits until the reader is a screen away from it, so a lazy
// picture far down the page neither loads early nor holds up the parts after it. A part that also pins must not
// wait to do it (everything below would be measured without its pin): it pins at once and calls near() itself.
const near = (el) => new Promise((resolve) => {
  if (!('IntersectionObserver' in window)) return resolve();
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting) || !el.isConnected) { io.disconnect(); resolve(); } }, { rootMargin: '100% 0px' });
  io.observe(el);
});

// One call to mountAll(), scope() or mount(): its root, the hosts it has taken on and its own clock. Until its part has
// mounted a host is held (data-ff-held: ff-kit.css hides what is about to arrive), and after HOLD it is shown whatever
// happens; a part that arrives later than that is late, and an entrance would take away what is already being read.
const calls = new Set();
function begin(root, page = false) {
  if (!root) throw new Error('ff-kit: no root to mount in');
  window.ffKit ||= kit;
  const c = html().classList, call = { root, page, els: new Set(), over: false, late: false };
  if (page) c.add('ff-js');                                      // the whole page is held from now, before its parts are even counted
  else if (!c.contains('ff-js')) c.add('ff-js', 'ff-safe');      // only this root's parts are, one by one
  c.remove('ff-ready');
  arm(call);
  calls.add(call);
  return call;
}
function arm(call) {
  call.timer = setTimeout(() => { call.late = true; if (call.page) html().classList.add('ff-safe'); call.els.forEach(letGo); }, HOLD);
}
function end(call) {
  if (call.over) return;
  call.over = true;
  clearTimeout(call.timer); calls.delete(call);
  call.els.forEach(letGo);
  if (call.page) html().classList.add('ff-safe');
  if (!calls.size) html().classList.add('ff-ready');
}
const letGo = (el) => { delete el.dataset.ffHeld; };
const take = (call, el) => { known.add(el); call.els.add(el); if (!el.__ff && !call.late && !reduced()) el.dataset.ffHeld = '1'; };

function start(el, ready, late) {
  if (el.__ff) return el.__ff;
  const id = el.dataset.ff, run = (el.__ffRun = {});
  known.add(el);
  const gone = () => el.__ffRun !== run;       // destroyed, or mounted again, while this one was still loading
  el.__ff = (async () => {
    try {
      const { mod, meta, libs } = await (ready || prepare(el));
      if (gone()) return { destroy() {} };
      el.__ffMeta = meta;
      const why = stillReason(meta);
      const lib = { ...libs, tokens: tokens(el), reduced, coarse, narrow, near, whileSeen, three, gone, still: why, late: late(), kitBase: BASE };
      if (why) el.dataset.ffStill = why;
      if (why && !meta.runsStill) { el.dataset.ffMounted = '1'; return { destroy() {} }; }
      if (meta.near) { el.dataset.ffWaiting = '1'; await near(el); delete el.dataset.ffWaiting; if (gone()) return { destroy() {} }; }
      const api = (await mod.default(el, opts(el), lib)) || {};
      if (gone()) { try { api.destroy && api.destroy(); } catch { /* it never showed */ } return { destroy() {} }; }
      el.dataset.ffMounted = '1';
      el.ffPart = api;
      return api;
    } catch (e) {
      if (gone()) return { destroy() {} };
      el.dataset.ffFailed = String(e && e.message || e).slice(0, 160);
      console.warn(`ff-kit: ${id} failed: ${el.dataset.ffFailed}`);
      return { destroy() {} };
    } finally { if (!gone()) letGo(el); }
  })();
  return el.__ff;
}

async function mount(el) {
  const call = begin(el);
  take(call, el);
  try { return await start(el, null, () => call.late); } finally { end(call); }
}

function destroy(el) {
  const api = el.ffPart;
  try { api && api.destroy && api.destroy(); } catch (e) { console.warn(`ff-kit: ${el.dataset.ff} destroy failed: ${e.message}`); }
  delete el.ffPart; delete el.__ff; delete el.__ffRun; delete el.__ffMeta;
  for (const k of ['ffMounted', 'ffStill', 'ffWaiting', 'ffFailed', 'ffHeld']) delete el.dataset[k];
  known.delete(el);
  calls.forEach((c) => c.els.delete(el));
}

function destroyAll(root = document) {
  const inside = (n) => root === document || (n !== document && root.contains(n));
  for (const c of [...calls]) if (inside(c.root)) end(c);      // a mount still under way stops here
  for (const el of [...known]) if (inside(el)) destroy(el);
  if (root !== document) return;
  html().classList.remove('ff-ready');
  smooth(false);
  started = null;
}

// GSAP may be the page's own (script tags) or the project's (configure): either way its ScrollTrigger is told
// when the page's height is final.
const trigger = () => injected.ScrollTrigger || window.ScrollTrigger;
const refresh = () => { const st = trigger(); if (st) { st.sort(); st.refresh(); } };

async function run(call) {
  const { root } = call;
  if (call.over) return;
  const els = [...(root.matches && root.matches('[data-ff]') ? [root] : []), ...root.querySelectorAll('[data-ff]')];
  els.forEach((el) => take(call, el));
  if (html().hasAttribute('data-ff-smooth')) smooth();
  const ready = els.map((el) => { const p = prepare(el); p.catch(() => {}); return p; });
  for (let i = 0; i < els.length; i++) {
    const meta = await ready[i].then((r) => r.meta, () => ({}));
    if (call.over) return;                        // stopped: whoever stopped it has cleaned up, and may have begun again
    if (!call.els.has(els[i])) continue;          // destroyed while it waited its turn
    const m = start(els[i], ready[i], () => call.late);
    if (meta.holds) clearTimeout(call.timer);     // an opening: the page's own parts wait for it, so their clock starts when it leaves
    if (!meta.near) await m;
    if (meta.holds && !call.over) arm(call);
  }
  if (call.over) return;
  refresh();
  document.fonts && document.fonts.ready.then(refresh);
  if (document.readyState !== 'complete') addEventListener('load', refresh, { once: true });
  watch();
  html().dataset.ffParts = String(known.size);
  end(call);
}

async function mountAll(root = document) {
  await run(begin(root));
  return () => destroyAll(root);
}

// For a component or a route: holds and mounts everything inside root and returns its stop function at once, so
// leaving before the parts have finished loading leaves nothing behind.
function scope(root) {
  const call = begin(root);
  run(call);
  return () => { end(call); destroyAll(root); };
}

// The whole page, as the script tag does it: everything that will arrive is held from this moment, and the parts
// mount once the document is there.
let started = null;
function autoStart() {
  if (started || typeof document === 'undefined') return started;
  const call = begin(document, true);
  started = new Promise((r) => { document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r, { once: true }) : r(); }).then(() => run(call));
  return started;
}

// Turning a tablet, widening a window or changing the reduced-motion setting changes which parts may move.
let watching = false, again = 0;
function watch() {
  if (watching) return;
  watching = true;
  const reconsider = () => {
    clearTimeout(again);
    again = setTimeout(async () => {
      let changed = false;
      if (reduced()) unglide(); else if (wanted) smooth();
      for (const el of [...known]) {
        if (!el.__ffMeta || !el.isConnected) continue;
        if ((el.dataset.ffStill || '') === stillReason(el.__ffMeta)) continue;
        changed = true;
        destroy(el);
        await start(el, null, () => false);
      }
      if (changed) refresh();
    }, 250);
  };
  addEventListener('resize', reconsider);
  mq('(prefers-reduced-motion: reduce)').addEventListener('change', reconsider);
  new MutationObserver(reconsider).observe(html(), { attributes: true, attributeFilter: ['data-motion'] });   // the page's own motion switch
}

// Smooth scrolling is opt-in (<html data-ff-smooth>, or smooth()) and never runs under reduced motion: it stops when
// that is asked for and comes back when it is not. destroyAll() or smooth(false) ends it.
let wanted = false, asked = 0, glide = null;
const unglide = () => { asked++; glide && glide(); glide = null; };
async function smooth(on = true) {
  wanted = on;
  if (on) watch();
  if (!on || reduced()) return unglide();
  if (glide) return;
  const mine = ++asked;
  try {
    const { gsap, ScrollTrigger } = await loadGsap(['ScrollTrigger']);
    if (!injected.Lenis && !window.Lenis) await library('lenis', 'lenis');
    if (mine !== asked) return;       // ended, or asked for again, while it was loading
    const lenis = new (injected.Lenis || window.Lenis)({ autoRaf: false, anchors: true });
    const tick = (t) => lenis.raf(t * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    window.ffLenis = lenis;
    glide = () => { gsap.ticker.remove(tick); gsap.ticker.lagSmoothing(500, 33); lenis.destroy(); if (window.ffLenis === lenis) delete window.ffLenis; };
  } catch (e) { console.warn(`ff-kit: smooth scrolling off: ${e.message}`); }
}

const kit = { mount, mountAll, scope, destroy, destroyAll, configure, tokens, autoStart, smooth, pause, resume };
// The page's own script tag starts the kit; an app that imports this module calls it. The tag is what tells them apart:
// a module script of the page whose address is this file's. Its name has to match as well, because a bundler folds the
// module into a script that is the page's own too. ff-kit.bundle.js starts itself (kit.mjs writes its last lines).
const tagged = () => typeof document !== 'undefined' && HERE && new URL(HERE).pathname.endsWith('/ff-kit.js') && [...document.querySelectorAll('script[type="module"][src]')].some((s) => s.src === HERE);
if (tagged()) { window.ffKit = kit; if (!window.ffKitManual) autoStart(); }

window.ffKit = kit;
if (!window.ffKitManual) autoStart();
})();
