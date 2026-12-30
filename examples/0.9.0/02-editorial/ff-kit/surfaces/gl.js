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
export const DPR = 1.5;
export const FINE = 2;       // for letters and hairlines, and nothing else; the catalogue says why (`dpr`)
export const pixelRatio = (cap = DPR) => Math.min(devicePixelRatio || 1, cap);

export const NOISE = `
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = r * p * 2.02 + 17.0; a *= 0.5; } return v; }
`;

// object-fit: cover for a texture: the part of the picture that fills a box of this size.
export const COVER = `
vec2 cover(vec2 uv, vec2 img, vec2 box){ float rc = box.x / box.y, ri = img.x / max(img.y, 1.0); vec2 s = rc > ri ? vec2(1.0, ri / rc) : vec2(rc / ri, 1.0); return (uv - 0.5) * s + 0.5; }
`;

const VERT = 'attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }';
export const HEAD = 'precision highp float;\nvarying vec2 vUv;\nuniform float uTime, uDt, uPointerOn, uScroll, uSeed;\nuniform vec2 uRes, uPointer, uPointerVel;\nuniform vec3 uC1, uC2, uC3, uC4;\n';

let probe = null;
// Any CSS colour (hex, rgb, hsl, oklch, a named colour) as linear 0..1 sRGB components.
export function rgb(css) {
  probe ||= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = '#000';
  probe.fillStyle = css;
  probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  return [d[0] / 255, d[1] / 255, d[2] / 255];
}
const opaque = (c) => c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c);
export function palette(host) {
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

export function context(canvas, attrs = {}) {
  const a = { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power', ...attrs };
  const gl = canvas.getContext('webgl2', a) || canvas.getContext('webgl', a);
  if (!gl) throw new Error('no WebGL');
  return gl;
}

export function program(gl, frag, vert = VERT) {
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

export function triangle(gl) {
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return b;
}

export function makeTexture(gl, source = null, w = 1, h = 1, half = false) {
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
export function pingPong(gl, w, h) {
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
export async function imageReady(img) {
  if (!img) throw new Error('no image');
  if (!img.complete && img.loading === 'lazy') img.loading = 'eager';   // a lazy picture that only the canvas shows is never on screen itself, so it would never load
  if (!img.complete || !img.naturalWidth) await new Promise((res, rej) => { img.addEventListener('load', res, { once: true }); img.addEventListener('error', () => rej(new Error('image failed to load')), { once: true }); });
  if (img.decode) await img.decode().catch(() => null);
  return img;
}

// The font of an element as a canvas takes it. A canvas knows a width only by its name, so the nearest one is written down.
const WIDTHS = [['ultra-condensed', 50], ['extra-condensed', 62.5], ['condensed', 75], ['semi-condensed', 87.5], ['normal', 100], ['semi-expanded', 112.5], ['expanded', 125], ['extra-expanded', 150], ['ultra-expanded', 200]];
export const canvasFont = (cs, px = parseFloat(cs.fontSize)) => { const w = parseFloat(cs.fontStretch) || 100, name = WIDTHS.reduce((a, b) => (Math.abs(b[1] - w) < Math.abs(a[1] - w) ? b : a))[0]; return `${cs.fontStyle} ${cs.fontWeight} ${name} ${px}px ${cs.fontFamily}`; };

// The lines of text an element really shows, with where each one sits in it: what a canvas has to draw to match
// the page. Read from the rendered ranges, so wrapping, hyphenation, letter case and alignment are the browser's.
export function textLines(el) {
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
export function distanceField(canvas) {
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
export function field(gl, { data, w, h }) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, data);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return t;
}
// The same numbers with their neighbours in them: r points each way, twice, which is close to a Gaussian.
export function soften(a, w, h, r, times = 2) {
  r = Math.max(1, Math.round(r)); const t = new Float32Array(a.length), n = 2 * r + 1;
  for (let p = 0; p < times; p++) {
    for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let i = -r; i <= r; i++) s += a[o + Math.min(w - 1, Math.max(0, i))]; for (let x = 0; x < w; x++) { t[o + x] = s / n; s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let i = -r; i <= r; i++) s += t[Math.min(h - 1, Math.max(0, i)) * w + x]; for (let y = 0; y < h; y++) { a[y * w + x] = s / n; s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
  }
  return a;
}

// An <svg> or <img> of the page as something a canvas can draw, w by h pixels.
export async function drawing(node, w, h) {
  let img = node;
  if (node.tagName.toLowerCase() === 'svg') {
    const s = node.cloneNode(true); s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); s.setAttribute('width', w); s.setAttribute('height', h); s.style.cssText = 'color:#000';
    img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(s));
  }
  return imageReady(img);
}

// The same lines drawn on a canvas of the element's size, at k device pixels per CSS pixel.
export function drawText(el, k = 1, colour = '#000') {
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

export function createSurface(host, { frag = null, uniforms = {}, textures: first = {}, dpr = DPR, still = false, animate = true, pointer = true, setup = null, onFrame = null, attrs = {} } = {}) {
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

export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export function tween(from, to, seconds, onUpdate, ease = easeOut) {
  const t0 = performance.now(); let raf = 0;
  const p = new Promise((res) => {
    const step = () => { const k = Math.min(1, (performance.now() - t0) / (seconds * 1000)); onUpdate(from + (to - from) * ease(k)); if (k < 1) raf = requestAnimationFrame(step); else res(); };
    raf = requestAnimationFrame(step);
  });
  p.cancel = () => cancelAnimationFrame(raf);
  return p;
}
