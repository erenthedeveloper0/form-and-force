// A hanging sheet of steel: a surface that is almost flat, and a dark room with three long windows for it to reflect. All one
// sees of steel is how it bends its room, so that is all that is worked out here.
const FRAG = `precision highp float; uniform vec2 size; uniform float t, shake, down;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float lie(vec2 p) { float a = .045 + shake * .10; return a * (sin(p.y * 1.9 - t * 1.3 + p.x * .6) + .5 * sin(p.y * 4.7 - t * 3.9 - p.x * 1.2) * (.2 + shake) + .45 * sin(p.x * 2.7 + p.y * 1.3 + t * .8)); }
float lamp(float x, float at, float w, float soft) { return smoothstep(w + soft, w, abs(x - at)); }
void main() {
  vec2 p = (gl_FragCoord.xy - .5 * size) / size.y; p.y += down * .12; float e = .004;
  vec2 g = vec2(lie(p + vec2(e, 0)) - lie(p - vec2(e, 0)), lie(p + vec2(0, e)) - lie(p - vec2(0, e))) / (2. * e);
  float grain = noise(vec2(p.x * 700., p.y * 7.)) - .5 , wide = noise(vec2(p.x * 160., p.y * 1.6)) - .5; vec3 n = normalize(vec3(-g * 1.35, 1.)), r = reflect(normalize(vec3(p * .5, -1.6)), n);
  float x = r.x / r.z + grain * .012, y = r.y / r.z; vec3 c = mix(vec3(.030, .040, .056), vec3(.17, .21, .27), smoothstep(-.55, .75, y));
  c += vec3(.80, .90, 1.) * 1.10 * lamp(x, .10, .035, .13); c += vec3(.55, .70, .92) * .50 * lamp(x, .62, .16, .22); c += vec3(1., .80, .58) * .34 * lamp(x, -.52, .05, .20);
  c *= 1. + grain * .16 + wide * .10; float worn = smoothstep(.60, .86, noise(p * vec2(1.7, 3.1) + 7.) * .62 + noise(p * 13. + 3.) * .38); c = mix(c, c * vec3(.80, .79, .78) + vec3(.012, .009, .006), worn * .6);
  float scratch = smoothstep(.985, 1., noise(vec2(p.x * 9. + p.y * 31., p.y * 1.3 + p.x * .4)) ) * .10; c += scratch; c *= mix(.30, 1., smoothstep(-.62, .12, p.y - down * .12)); if (size.y > size.x) c *= mix(.42, 1., smoothstep(-.12, .12, p.y - down * .12)); c *= mix(.12, 1., 1. - smoothstep(.24, .54, p.y - down * .12)); c += (hash(gl_FragCoord.xy) - .5) * .012;
  gl_FragColor = vec4(pow(c / (1. + c * .35), vec3(.72)), 1.);
}`;
export function steel(canvas) {
  const gl = canvas?.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return { draw() {} };
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s; }, p = gl.createProgram();
  gl.attachShader(p, make(gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0, 1); }')); gl.attachShader(p, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['size', 't', 'shake', 'down'].map((k) => [k, gl.getUniformLocation(p, k)])); let swing = 0, clock = 0, last = 0;
  return { draw(now, push, down) {
    const k = Math.min(1.5, devicePixelRatio || 1) * 0.8, w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k); if (!w || !h) return; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    swing += (push - swing) * 0.06; clock += Math.min(0.05, now - last || 0.016) * (0.35 + swing * 2.4); last = now;
    gl.uniform2f(u.size, w, h); gl.uniform1f(u.t, clock); gl.uniform1f(u.shake, swing); gl.uniform1f(u.down, down); gl.drawArrays(gl.TRIANGLES, 0, 3);
  } };
}
