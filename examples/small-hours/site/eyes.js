// Eyes in the dark. Every picture starts as what an eye sees that has just come out of a lit room: the lamps, no shadows, no colour,
// not sharp. While the reader keeps still it opens. A lit room undoes that, and leaves the negative of the last picture behind.
const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D u; uniform vec2 uRes, uPic, uAt; uniform float uE, uAfter, uT;
float hash(vec2 q){ q = fract(q * vec2(123.34, 456.21)); q += dot(q, q + 45.32); return fract(q.x * q.y); }
void main(){
  float a = uRes.x / uRes.y, b = uPic.x / uPic.y; vec2 s = a > b ? vec2(1., b / a) : vec2(a / b, 1.), q = v * s + (1. - s) * vec2(uAt.x, 1. - uAt.y);
  float e = min(uE, 1.), d = 1. - e; vec3 c = texture(u, q, d * 3.2).rgb; float l = dot(c, vec3(.3, .54, .16));
  float gain = pow(max(l, .002), d * 1.7) * mix(.8, 1., e); vec3 rods = vec3(.66, .84, 1.) * l, col = mix(rods, c, smoothstep(.12, .8, e + l * .42)) * gain;
  col += (hash(floor(gl_FragCoord.xy / 1.6) + floor(uT * 14.)) - .5) * .085 * d * (1. - l);
  float over = max(uE - 1., 0.); col = 1. - pow(1. - clamp(col, 0., 1.), vec3(1. + over * 9.));
  col += (1. - texture(u, q, 2.6).rgb) * vec3(.2, .33, .32) * uAfter * uAfter * .8;
  o = vec4(col, 1.);
}`;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function eye(box) {
  const img = box.querySelector('img'), canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'low-power' }); if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['uRes', 'uPic', 'uAt', 'uE', 'uAfter', 'uT'].map((n) => [n, gl.getUniformLocation(pr, n)]));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const pos = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100); gl.uniform2f(U.uPic, img.naturalWidth, img.naturalHeight); gl.uniform2f(U.uAt, pos[0], pos[1]);
  const E = { box, e: 0, after: 0, seen: false, dirty: true, draw(t) { gl.uniform1f(U.uE, ease(E.e)); gl.uniform1f(U.uAfter, E.after); gl.uniform1f(U.uT, t); gl.drawArrays(gl.TRIANGLES, 0, 3); E.dirty = false; } };
  const ease = (e) => e >= 1 ? e : e * e * (3 - 2 * e);
  const size = () => { const r = box.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 1.5); if (!r.width) return; canvas.width = r.width * k; canvas.height = r.height * k; gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(U.uRes, canvas.width, canvas.height); E.draw(0); };
  box.append(canvas); new ResizeObserver(size).observe(box); size(); return E;
}
export function eyes(boxes, { seconds = 5.5 } = {}) {
  const all = []; let lit = false, moved = 0, y = scrollY, raf = 0, last = 0;
  const ready = new IntersectionObserver((es) => es.forEach(async (s) => { if (!s.isIntersecting) return; ready.unobserve(s.target); const img = s.target.querySelector('img'); try { await img.decode(); const E = eye(s.target); if (!E) return; if (lit || still) E.e = 1; all.push(E); s.target.classList.add('has-eye'); seen.observe(s.target); wake(); } catch { /* the picture itself is there */ } }), { rootMargin: '70% 0px' });
  const seen = new IntersectionObserver((es) => { es.forEach((s) => { const E = all.find((x) => x.box === s.target); if (E) { E.seen = s.isIntersecting; E.dirty = true; } }); wake(); }, { rootMargin: '4% 0px' });
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
  const step = (now) => {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000); last = now; let more = false; if (scrollY !== y) { y = scrollY; moved = now; } const calm = now - moved > 160 ? 1 : 0.22;
    for (const E of all) {
      if (!E.seen) continue; const r = E.box.getBoundingClientRect(), mid = r.top < innerHeight * .82 && r.bottom > innerHeight * .18, was = E.e;
      if (E.e > 1) E.e = Math.max(1, E.e - dt * 1.1); else if (still || lit) E.e = 1; else if (E.e < 1 && mid && E.after < .55) E.e = Math.min(1, E.e + dt / seconds * (E.e < .42 ? 3.4 : calm)); if (E.after > 0) E.after = Math.max(0, E.after - dt / 2.6);
      if (E.e !== was || E.e < 1 || E.after || E.dirty) E.draw(now / 1000); if (E.e !== 1 || E.after) more = true;
    }
    if (more) raf = requestAnimationFrame(step);
  };
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake); boxes.forEach((b) => ready.observe(b));
  return { light(on) { lit = on; for (const E of all) { E.dirty = true; if (still) E.e = 1; else if (on) E.e = 1.75; else { E.e = 0; E.after = 1; } } wake(); } };
}
