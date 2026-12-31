/* Form & Force kit, bundled by kit.mjs for: raking-light. SPDX-License-Identifier: MIT */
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
// imageReady, textLines, distanceField, field and soften (numbers as a texture), rgb, palette, tween.
// GLSL ES 1.00, so the same shader runs in WebGL 2 and WebGL 1.

// The one rule for resolution: 1.5 device pixels per CSS pixel, where a photograph or a field looks the same as at 2
// or 3 for half the work or less. FINE is for a surface that sets small type: at 1.5 its letters blur.
const DPR = 1.5;
const FINE = 2;       // for letters and hairlines, and nothing else; the catalogue says why (`dpr`)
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

// The font of an element as a canvas takes it. A canvas knows a width only by its name, so the nearest one is written down.
const WIDTHS = [['ultra-condensed', 50], ['extra-condensed', 62.5], ['condensed', 75], ['semi-condensed', 87.5], ['normal', 100], ['semi-expanded', 112.5], ['expanded', 125], ['extra-expanded', 150], ['ultra-expanded', 200]];
const canvasFont = (cs, px = parseFloat(cs.fontSize)) => { const w = parseFloat(cs.fontStretch) || 100, name = WIDTHS.reduce((a, b) => (Math.abs(b[1] - w) < Math.abs(a[1] - w) ? b : a))[0]; return `${cs.fontStyle} ${cs.fontWeight} ${name} ${px}px ${cs.fontFamily}`; };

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
  const font = canvasFont(cs);
  const m = document.createElement('canvas').getContext('2d'); m.font = font;
  const f = m.measureText('Hg'), asc = f.fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.8, desc = f.fontBoundingBoxDescent || parseFloat(cs.fontSize) * 0.2;
  // What is still between the canvas and the page (a width between two names, an axis, optical sizing) goes into the spacing.
  let spacing = parseFloat(cs.letterSpacing) || 0; const long = lines.reduce((a, b) => (a && a.text.length >= b.text.length ? a : b), null);
  if (long && 'letterSpacing' in m) { m.letterSpacing = `${spacing}px`; const t = shown(long.text).replace(/\s+$/, ''), n = [...t].length, off = t === shown(long.text) ? (long.right - long.left - m.measureText(t).width) / n : 0; if (Math.abs(off) < parseFloat(cs.fontSize) * 0.06) spacing += off; }
  return { font, spacing, size: parseFloat(cs.fontSize), colour: cs.color,
    lines: lines.map((l) => ({ text: shown(l.text).replace(/\s+$/, ''), x: l.left - host.left, baseline: l.top - host.top + l.height * (asc / (asc + desc)) })).filter((l) => l.text.trim()) };
}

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

// Numbers as a texture that is read smoothly between its points (WebGL 2): a distance, a tone, a thickness. The first row is the top.
function field(gl, { data, w, h }) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, data);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return t;
}
// The same numbers with their neighbours in them: r points each way, twice, which is close to a Gaussian.
function soften(a, w, h, r, times = 2) {
  r = Math.max(1, Math.round(r)); const t = new Float32Array(a.length), n = 2 * r + 1;
  for (let p = 0; p < times; p++) {
    for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let i = -r; i <= r; i++) s += a[o + Math.min(w - 1, Math.max(0, i))]; for (let x = 0; x < w; x++) { t[o + x] = s / n; s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let i = -r; i <= r; i++) s += t[Math.min(h - 1, Math.max(0, i)) * w + x]; for (let y = 0; y < h; y++) { a[y * w + x] = s / n; s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
  }
  return a;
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

return { DPR, FINE, pixelRatio, NOISE, COVER, HEAD, rgb, palette, context, program, triangle, makeTexture, pingPong, imageReady, canvasFont, textLines, distanceField, field, soften, drawing, drawText, createSurface, easeOut, tween };
})();
__ffParts["raking-light"] = (function () {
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
const { COVER, HEAD, createSurface, imageReady, rgb } = __gl;
const meta = { near: true, runsStill: true };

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

async function mount(el, o, { still }) {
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
//   import * as waterline from './ff-kit/moments/waterline.js';      on a server as in a browser
//   configure({ gsap, ScrollTrigger, SplitText, Lenis,               bundler projects hand in GSAP
//     parts: { waterline } });                                       and the parts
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
  io && io.observe(boxOf(el));
  document.addEventListener('ff:motion', tell);
  tell();
  return () => { io && io.disconnect(); document.removeEventListener('ff:motion', tell); };
}

// ---- mounting --------------------------------------------------------------
function opts(el) {
  try { return JSON.parse(el.dataset.ffOpts || '{}'); } catch { console.warn(`ff-kit: bad data-ff-opts on ${el.dataset.ff}`); return {}; }
}
// Which folder a part lives in (scripts/catalog.json is the catalogue; this list only routes the import).
const SURFACES = new Set(['liquid-mark', 'written', 'coil', 'image-dissolve', 'liquid-reveal', 'disperse', 'lens', 'material-seam', 'hung-prints', 'raking-light', 'cut-and-whole', 'set-in-words', 'unfold', 'growth-rings', 'woven-name',
  'studio', 'engraving', 'halftone', 'reeded-glass', 'pool-light', 'window-light', 'cut-paper', 'cast-glass', 'darkroom', 'held-to-light', 'marbled', 'slit-sheet', 'wood-type', 'hanging-threads', 'carved-bar', 'blind-relief']);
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
  io.observe(boxOf(el));
});
// A host that is display: contents has no box of its own: what is on screen is its first child that has one.
const boxOf = (el) => (el.getClientRects().length ? el : [...el.querySelectorAll('*')].find((n) => n.getClientRects().length) || el);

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
      if (el.getClientRects().length && !el.offsetHeight && el.offsetHeight !== undefined) console.warn(`ff-kit: ${id} runs in a host with no height, so nothing of it can be seen: give the host one`);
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
  html().classList.remove('ff-ready', 'ff-opening');            // an opening that was still loading would hold its cover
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
