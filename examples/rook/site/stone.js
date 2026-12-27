// Hester Rook. One slab behind the whole page, and every word marked data-cut is cut into it.
// Taken from Form & Force's blind-relief: the distance of every point from the edge of a letter, from which a slope can be read. Changed here:
// a V instead of a stamp, a real stone instead of the page's colour, a shadow that is walked and not guessed, and the depth comes with the chisel.
import { distanceField, field, textLines, imageReady } from './ff-kit/surfaces/gl.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// size: how wide the scan lies on the page. calm: how much of its own pattern it gives up. fresh: the stone inside, where no weather has been. bump: how rough the face is. dim: how dark it gets far from the lamp.
const STONES = {
  slate: { size: 1500, calm: 0.1, fresh: [0.72, 0.76, 0.74], take: 0.62, bump: 1.6, dim: 0.62, ink: '#e9ece8', price: 18, minutes: 40 },
  limestone: { size: 1350, calm: 0.12, fresh: [0.99, 0.94, 0.83], take: 0.3, bump: 0.6, dim: 0.86, ink: '#2b2015', price: 14, minutes: 30 },
  marble: { size: 1500, calm: 0.2, fresh: [0.97, 0.98, 1.0], take: 0.45, bump: 0.32, dim: 0.88, ink: '#171b22', price: 26, minutes: 50 },
  granite: { size: 900, calm: 0.66, fresh: [0.93, 0.86, 0.8], take: 0.5, bump: 0.42, dim: 0.9, ink: '#1f1712', price: 34, minutes: 95 },
};

const VERT = `#version 300 es
in vec2 aAt; uniform vec4 uQuad; uniform vec2 uRes; out vec2 vP;
void main(){ vP = uQuad.xy + aAt * uQuad.zw; vec2 q = vP / uRes * 2.0 - 1.0; gl_Position = vec4(q.x, -q.y, 0.0, 1.0); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 vP; out vec4 oC;
uniform sampler2D uOld, uNew, uField; uniform vec2 uRes, uScroll, uOffOld, uOffNew, uLamp, uMapAt, uMapSize; uniform vec4 uFreshOld, uFreshNew, uWayOld, uWayNew; uniform float uEdge, uHigh, uCut, uFront, uM, uLine, uLeft, uWide, uGold;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec3 face(sampler2D s, vec2 p, vec4 way){ vec3 c = texture(s, p / way.x).rgb; return mix(c, textureLod(s, p / way.x, 7.0).rgb, way.y); }
float dist(vec2 p){ vec2 q = (p - uMapAt) / uMapSize; if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return 40.0; return texture(uField, vec2(q.x, 1.0 - q.y)).r; }
// How far the chisel has come at this place, 0 to 1: it goes along the lines as one reads.
float done(vec2 p){ float row = floor((p.y - uMapAt.y) / uLine); return clamp((uFront - (row * uWide + p.x - uLeft)) / (uM * 9.0 + 60.0), 0.0, 1.0); }
const float S = 1.15;
float high(vec2 p){ float d = dist(p); return d > 0.0 ? 0.0 : -S * min(-d, uM * 1.4 * done(p)); }
void main(){
  bool fresh = vP.x > uEdge; vec2 page = vP + uScroll, at = fresh ? page - vec2(uEdge, 0.0) + uOffNew : page + uOffOld; vec4 way = fresh ? uWayNew : uWayOld, inner = fresh ? uFreshNew : uFreshOld;
  vec3 c = fresh ? face(uNew, at, way) : face(uOld, at, way);
  // The face is not flat: its own pattern is read as height.
  float e = 1.6; vec3 W = vec3(0.3, 0.59, 0.11); float l0 = dot(c, W), lx = dot(fresh ? face(uNew, at + vec2(e, 0), way) : face(uOld, at + vec2(e, 0), way), W), ly = dot(fresh ? face(uNew, at + vec2(0, e), way) : face(uOld, at + vec2(0, e), way), W);
  vec3 n = normalize(vec3(-(lx - l0) * way.z, -(ly - l0) * way.z, 1.0)), ray = vec3(uLamp - vP, uHigh); float far = length(ray); vec3 L = ray / far; float shade = 1.0, deep = 0.0, gold = 0.0;
  if (uCut > 0.5 && !fresh) {
    vec2 p = page; float chip = (noise(p * 0.32) - 0.5) * 1.3 + (noise(p * 1.1) - 0.5) * 0.7, d = dist(p) + chip * smoothstep(5.0, 0.0, abs(dist(p)));
    if (d > 3.0) discard;      // two words may stand in each other's box
    float how = done(p), floorAt = uM * 1.4 * how;
    if (d < 0.0 && how > 0.001) {
      vec2 g = vec2(dist(p + vec2(1.0, 0.0)) - dist(p - vec2(1.0, 0.0)), dist(p + vec2(0.0, 1.0)) - dist(p - vec2(0.0, 1.0))) * 0.5; float slope = -d < floorAt ? S : 0.12; vec2 t = vec2(-g.y, g.x) / (length(g) + 1e-4);
      float bite = noise(vec2(dot(p, t) * 0.19, -d * 0.05) + 7.0) - 0.5; g += t * bite * 0.3;      // where the chisel was set anew
      vec3 cut = normalize(vec3(-g * slope, 1.0)); float over = smoothstep(0.0, 1.2, -d); n = normalize(mix(n, cut, over)); deep = clamp(-d / uM, 0.0, 1.0) * how;
      c = mix(c, inner.rgb * (0.9 + 0.2 * noise(p * 0.9)), inner.a * over); gold = uGold * over * smoothstep(0.75, 1.0, how);
      float h0 = high(p) + 0.4, dark = 0.0; vec2 dir = normalize(L.xy + 1e-4); float rise = L.z / max(0.05, length(L.xy)); for (int i = 1; i <= 14; i++) { float t2 = float(i) * uM * 0.2; dark = max(dark, clamp((high(p + dir * t2) - h0 - rise * t2) / (1.0 + t2 * 0.22), 0.0, 1.0)); if (h0 + rise * t2 > 0.0) break; } shade = 1.0 - 0.8 * dark;
    } else if (d < 2.2 && how > 0.3) { shade = 1.0 + 0.16 * smoothstep(2.2, 0.0, d); }      // the arris takes a little light
  }
  float lit = max(0.0, dot(n, L)), pool = mix(way.w, 1.0 + (1.0 - way.w) * 0.42, smoothstep(1500.0, 120.0, length(ray.xy))); float light = (0.24 + 0.98 * lit * shade) * pool * (1.0 - 0.22 * deep);
  vec3 col = c * light / (0.24 + 0.98 * max(0.35, L.z)) ;
  if (gold > 0.0) { vec3 H = normalize(L + vec3(0.0, 0.0, 1.0)); float hot = pow(max(0.0, dot(n, H)), 22.0); vec3 leaf = mix(vec3(0.42, 0.23, 0.04), vec3(1.0, 0.8, 0.34), smoothstep(0.08, 0.86, lit * shade)) * pool + vec3(1.0, 0.86, 0.5) * hot * 0.75 * shade; leaf *= 0.92 + 0.16 * noise(page * 0.5); col = mix(col, leaf, gold * 0.96); }
  // A new slab is pushed in from the right: it has a thickness and throws a shadow on the one before it.
  if (uEdge < uRes.x) { float k = vP.x - uEdge; if (k < 0.0) col *= mix(0.32, 1.0, smoothstep(0.0, 70.0, -k)) * mix(0.55, 1.0, smoothstep(0.0, 9.0, -k)); else col = mix(col * 1.35, col, smoothstep(0.0, 5.0, k)); }
  oC = vec4(col, 1.0);
}`;

const canvas = $('.slab'), gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); let api = null;
if (gl) try { api = await start(); } catch (e) { console.error(e); }

async function start() {
  const make = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); return h; }, prog = gl.createProgram(); gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); const a = gl.getAttribLocation(prog, 'aAt'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const where = {}, u = (n) => (where[n] ??= gl.getUniformLocation(prog, n)), aniso = gl.getExtension('EXT_texture_filter_anisotropic'), kept = {};
  const load = (name) => (kept[name] ??= (async () => { const i = new Image(); i.src = `img/${name}.webp`; await imageReady(i); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; })());
  let W = 0, H = 0, K = 1, id = 0, old = { name: root.dataset.stone, off: [0, 0], tex: await load(root.dataset.stone) }, next = old, edge = 1e6, gold = 0; const lamp = { x: 0, y: 0, tx: 0, ty: 0, hand: 0 }, cuts = [];
  await document.fonts.load('60px Marcellus'); await document.fonts.ready;
  const home = () => { const s = scrollY / Math.max(1, root.scrollHeight - innerHeight); return [W * (0.16 + 0.62 * s), -H * 0.1]; };

  // Every cut word: its own field, in page pixels. The field is drawn where the DOM has the letters.
  const measure = (c) => {
    const r = c.el.getBoundingClientRect(), pad = 14, isField = c.el.matches('input'), t = isField ? null : textLines(c.el), cs = getComputedStyle(c.el), size = parseFloat(cs.fontSize), k = Math.min(1.5, 1500 / Math.max(r.width, r.height)), cv = document.createElement('canvas'); cv.width = Math.max(4, (r.width + pad * 2) * k); cv.height = Math.max(4, (r.height + pad * 2) * k); const x = cv.getContext('2d', { willReadFrequently: true }); x.scale(k, k); x.translate(pad, pad); const spacing = cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing);
    x.lineWidth = Math.max(0, Math.min(size * 0.042, 4.4 - size * 0.015)); x.lineJoin = 'miter'; const put = (w, at, y) => { x.fillText(w, at, y); if (x.lineWidth && size < 280) x.strokeText(w, at, y); };
    let wide = 0, left = 1e9, line = r.height;
    if (isField) { x.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`; if ('letterSpacing' in x) x.letterSpacing = `${spacing}px`; const m = x.measureText('H'), w = c.el.value.toUpperCase(); x.textBaseline = 'alphabetic'; c.base = (r.height + m.actualBoundingBoxAscent) / 2; put(w, 0, c.base); left = 0; wide = x.measureText(w).width; c.text = w; }
    else { x.font = t.font; if ('letterSpacing' in x && t.spacing) x.letterSpacing = `${t.spacing}px`; for (const l of t.lines) { put(l.text, l.x, l.baseline); left = Math.min(left, l.x); wide = Math.max(wide, x.measureText(l.text).width); } line = r.height / t.lines.length; }
    const f = distanceField(cv); let m = 0; for (let i = 0; i < f.data.length; i++) { f.data[i] /= k; if (-f.data[i] > m) m = -f.data[i]; }
    if (c.tex) gl.deleteTexture(c.tex); c.tex = field(gl, f); Object.assign(c, { x: r.left + scrollX - pad, y: r.top + scrollY - pad, w: cv.width / k, h: cv.height / k, m: Math.max(2, m), line, left: left - 4 + r.left + scrollX, wide: wide + 24, lines: t ? t.lines.length : 1 }); c.full = c.lines * c.wide + c.m * 9 + 90;
  };
  const size = () => { K = Math.min(1.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight; canvas.width = W * K; canvas.height = H * K; gl.viewport(0, 0, canvas.width, canvas.height); cuts.forEach((c) => { const done = c.front >= c.full; measure(c); if (done) c.front = c.full; }); draw(); };

  const paint = () => {
    id = 0; const [hx, hy] = home(), g = lamp.hand, tx = hx + (lamp.tx - hx) * g, ty = hy + (lamp.ty - hy) * g; lamp.x += (tx - lamp.x) * (still ? 1 : 0.12); lamp.y += (ty - lamp.y) * (still ? 1 : 0.12); const O = STONES[old.name], N = STONES[next.name];
    gl.useProgram(prog); gl.uniform2f(u('uRes'), W, H); gl.uniform2f(u('uScroll'), scrollX, scrollY); gl.uniform2f(u('uLamp'), lamp.x, lamp.y); gl.uniform1f(u('uHigh'), Math.min(W, H) * 0.42); gl.uniform1f(u('uEdge'), edge); gl.uniform1f(u('uGold'), gold);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, old.tex); gl.uniform1i(u('uOld'), 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, next.tex); gl.uniform1i(u('uNew'), 1); gl.uniform1i(u('uField'), 2);
    gl.uniform2f(u('uOffOld'), ...old.off); gl.uniform2f(u('uOffNew'), ...next.off); const small = W < 700 ? 0.62 : 1; gl.uniform4f(u('uWayOld'), O.size * small, O.calm, O.bump * 4, O.dim); gl.uniform4f(u('uWayNew'), N.size * small, N.calm, N.bump * 4, N.dim); gl.uniform4f(u('uFreshOld'), ...O.fresh, O.take); gl.uniform4f(u('uFreshNew'), ...N.fresh, N.take);
    gl.uniform1f(u('uCut'), 0); gl.uniform4f(u('uQuad'), 0, 0, W, H); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.uniform1f(u('uCut'), 1); let busy = false;
    for (const c of cuts) {
      if (c.go) { const k = clamp((performance.now() - c.t0) / c.for); c.front = c.from + (c.to - c.from) * k; if (k < 1) busy = true; else c.go = false; }
      const y = c.y - scrollY; if (y > H || y + c.h < 0 || c.front <= 0) continue; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, c.tex); gl.uniform2f(u('uMapAt'), c.x, c.y); gl.uniform2f(u('uMapSize'), c.w, c.h); gl.uniform1f(u('uM'), c.m); gl.uniform1f(u('uLine'), c.line + 28 / c.lines); gl.uniform1f(u('uLeft'), c.left); gl.uniform1f(u('uWide'), c.wide); gl.uniform1f(u('uFront'), c.front); gl.uniform4f(u('uQuad'), c.x, y, c.w, c.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (busy || sliding || Math.abs(tx - lamp.x) + Math.abs(ty - lamp.y) > 0.5) draw();
  }, draw = () => { if (!id) id = requestAnimationFrame(paint); };
  const cut = (c, to = c.full, ms = null) => { if (still) { c.front = to; return draw(); } c.from = Math.min(c.front, to); c.to = to; c.t0 = performance.now(); c.for = ms ?? 700 + (to - c.from) * 0.62; c.go = true; draw(); };
  let sliding = false;
  // Another slab: pushed in from the right, uncut. Then she begins again.
  const change = async (name, off) => {
    const tex = await load(name); if (sliding) return; next = { name, tex, off: off || [Math.random() * 900, Math.random() * 900] }; const s = getComputedStyle(root); root.dataset.stone = name; root.style.setProperty('--ink', STONES[name].ink);
    const after = () => { sliding = false; old = next; edge = 1e6; cuts.forEach((c) => { c.go = false; c.front = 0; const r = c.el.getBoundingClientRect(); if (r.top < H && r.bottom > 0) cut(c); else c.seen = false; }); draw(); };
    if (still) return after(); sliding = true; const t0 = performance.now(), D = 1050, step = (t) => { const k = clamp((t - t0) / D), v = 1 - (1 - k) ** 4; edge = W * (1 - v); if (k < 1) requestAnimationFrame(step); else after(); }; edge = W; requestAnimationFrame(step); draw();
  };
  $$('[data-cut]').forEach((el) => { const c = { el, front: 0, full: 1, seen: false }; cuts.push(c); });
  size(); [lamp.x, lamp.y] = home(); root.classList.add('is-stone'); const see = new IntersectionObserver((es) => es.forEach((e) => { const c = cuts.find((k) => k.el === e.target); if (e.isIntersecting && !c.seen && !sliding) { c.seen = true; cut(c); } }), { threshold: 0.3 }); cuts.forEach((c) => see.observe(c.el));
  addEventListener('scroll', () => { draw(); cuts.forEach((c) => { if (!c.seen && !sliding) { const r = c.el.getBoundingClientRect(); if (r.top < H * 0.8 && r.bottom > H * 0.2) { c.seen = true; cut(c); } } }); }, { passive: true });
  let w = innerWidth, h = innerHeight, later = 0; addEventListener('resize', () => { if (innerWidth === w && Math.abs(innerHeight - h) < 120) return; w = innerWidth; h = innerHeight; clearTimeout(later); later = setTimeout(size, 120); }); new ResizeObserver(() => { clearTimeout(later); later = setTimeout(size, 200); }).observe(document.body);
  if (!still) { addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; lamp.tx = e.clientX; lamp.ty = e.clientY; lamp.hand = 1; draw(); }, { passive: true }); root.addEventListener('pointerleave', () => { lamp.hand = 0; draw(); }); }
  canvas.addEventListener('webglcontextlost', () => root.classList.remove('is-stone'));
  return { change, load, cut, measure, draw, cuts, gild(v) { const from = gold, t0 = performance.now(), step = (t) => { const k = still ? 1 : clamp((t - t0) / 900); gold = from + (v - from) * k; draw(); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); } };
}

// --- the visitor's word, the stone, the leaf -----------------------------
const word = $('#word'), sum = $('.sum'), slabs = $('.slabs'), ask = $('.ask'), leaf = $('#leaf'); let used = 1, had = '';
const few = (n) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen'][n] || n, up = (s) => s[0].toUpperCase() + s.slice(1);
const count = () => {
  const s = STONES[root.dataset.stone], n = word.value.replace(/[^\p{L}\p{N}]/gu, '').length, hours = Math.max(1, Math.round((n * s.minutes) / 60)), cost = n * (s.price + (leaf.checked ? 9 : 0));
  sum.textContent = n ? `${up(few(n))} letter${n > 1 ? 's' : ''} in ${root.dataset.stone}${leaf.checked ? ', gilded' : ''}: about ${hours === 1 ? 'an hour' : `${few(hours)} hours`}, £${cost}.` : 'Nothing yet. That costs nothing.';
  ask.href = `mailto:hester@example.com?subject=${encodeURIComponent(word.value ? `Please cut ${word.value.toUpperCase()}` : 'A word in stone')}`; ask.hidden = !n;
};
// A long word is set smaller, as she would.
const fit = () => { word.style.fontSize = ''; const cs = getComputedStyle(word), x = document.createElement('canvas').getContext('2d'); x.font = `${cs.fontSize} ${cs.fontFamily}`; const w = x.measureText(word.value.toUpperCase()).width; if (w > word.clientWidth * 0.99) word.style.fontSize = `${(parseFloat(cs.fontSize) * word.clientWidth * 0.98) / w}px`; };
word.addEventListener('input', () => {
  fit(); const now = word.value.toUpperCase(), c = api && api.cuts.find((k) => k.el === word); count(); if (!api) return;
  if (now.startsWith(had)) { api.measure(c); api.cut(c, c.full, 520); }
  else { used++; slabs.textContent = `That was a mistake, and stone does not give one back. This is slab number ${few(used)}.`; api.measure(c); c.front = 0; c.go = false; api.change(root.dataset.stone); }
  had = now;
});
$$('input[name="stone"]').forEach((r) => { r.addEventListener('change', () => { if (api) api.change(r.value, [0, 0]).then(count); else root.dataset.stone = r.value; root.dataset.stone = r.value; count(); }); r.closest('li').addEventListener('pointerenter', () => api && api.load(r.value)); });
leaf.addEventListener('change', () => { api && api.gild(leaf.checked ? 1 : 0); count(); }); count();

// The name in the corner stands on bare stone. Once words pass under it, it leaves; the stones to choose from stay.
const down = () => document.documentElement.classList.toggle('is-down', scrollY > innerHeight * 0.12);
addEventListener('scroll', down, { passive: true }); down();
