// The ground under a street, drawn as one wall that the page goes down: a wet road seen from above, the edge where it was cut,
// and below it asphalt, gravel, sand and clay, with an iron pipe in the clay. One lamp lights all of it. How the low light finds
// the form of a surface is taken from the kit's raking-light; the layers, the wet road and the pipe are made for this page.
const FRAG = `precision highp float;
uniform vec2 size; uniform float top, now, aspect, thick, found, mark, near; uniform vec3 lamp; uniform vec4 quiet; uniform vec3 at;   // at: leak, guess, ear
uniform sampler2D road, roadF, gravel, gravelF, sand, sandF, clay, clayF, rust, rustF, words, cross_;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 3.) * .3 + noise(p * 4.3 + 9.) * .15; }
vec3 lin(vec3 c) { return c * c; }
const float PIPE = 4.25, FAR = 1.34, CLOSE = .27;

vec3 street(vec2 p) {                                                    // the road: x across, y up the screen from the cut edge
  float t = p.y / (1.15 - p.y * .62), w = 1. + t * .30; vec2 r = vec2(p.x * w, t), uv = r * vec2(1.15, 1.5);
  vec3 c = lin(texture2D(road, uv).rgb), f = texture2D(roadF, uv).rgb, chips = texture2D(gravel, uv * 2.6).rgb, cf = texture2D(gravelF, uv * 2.6).rgb; float chip = smoothstep(.56, .80, cf.z); c = c * c * .95 * (.55 + .9 * f.z) + lin(chips) * chip * .10; vec3 n = vec3((f.xy - .5) * 3.6 + (cf.xy - .5) * .95, 1.);
  float pool = smoothstep(.50, .64, fbm(r * vec2(1.5, 2.3) + 4.2) - f.z * .10), damp = .55 + .45 * fbm(r * 3. + 11.);
  n.xy = mix(n.xy, (vec2(noise(r * 60. + now * .25), noise(r * 60. - now * .2 + 7.)) - .5) * .05, pool); n = normalize(n);
  vec2 sheet = vec2(r.x / (aspect * .98) + .5, (t - CLOSE) / (FAR - CLOSE)); vec4 ink = mix(texture2D(words, sheet), texture2D(cross_, sheet), mark);
  float in_ = step(0., sheet.x) * step(sheet.x, 1.) * step(0., sheet.y) * step(sheet.y, 1.), worn = 1. - smoothstep(.50, .80, f.z * .62 + fbm(r * 9.) * .42), paint = ink.a * in_ * mix(.16, 1., worn) * (1. - pool * .55);
  c = mix(c, lin(ink.rgb / max(ink.a, .01)) * mix(.72, 1.05, mark), paint); n = normalize(mix(n, vec3(0, 0, 1), paint * .55));
  // The lamp in the hand, close over the road, and the street's own lamps far off, which only the water shows.
  float lt = max(lamp.y, .0) / (1.15 - max(lamp.y, .0) * .62); vec3 l = vec3(lamp.x * (1. + lt * .30) - r.x, lt - r.y, .26), v = normalize(vec3(-p.x * .35, -.85, .70)); float d = length(l); l /= d;
  float fall = 1. / (1. + d * d * 3.4), spec = pow(max(dot(n, normalize(l + v)), 0.), mix(26., 90., damp));
  vec3 o = c * (vec3(.10, .125, .17) * (1. + 2.4 * paint) + vec3(1., .95, .86) * 2.5 * fall * max(dot(n, l), 0.)); o += vec3(1., .95, .86) * spec * fall * (.10 + .55 * pool) * (1. - paint * .7);
  float a = p.x / aspect + n.x * mix(.30, .10, pool) + (noise(vec2(p.x * 3., p.y * 26.)) - .5) * .012, up = (.35 + .65 * smoothstep(-.35, .25, n.y + noise(vec2(p.x * 7., p.y * 40.)) - .5)) * smoothstep(.0, .34, p.y), wet = mix(.16 * damp * damp, .85, pool) * (1. - paint * .8);
  #define BULB(X, W) exp(-pow((a - (X)) / (W), 2.))
  o += wet * up * (vec3(1., .50, .15) * (1.2 * BULB(.31, .020) + .35 * BULB(.31, .07)) + vec3(1., .54, .18) * .8 * (BULB(-.40, .016) + .3 * BULB(-.40, .06)) + vec3(.55, .76, 1.) * .55 * BULB(.44, .022) + vec3(1., .08, .05) * .7 * BULB(.12, .010) + vec3(.045, .06, .09));
  return o * mix(1., .35, smoothstep(.55, 1.05, p.y));
}

vec3 wall(vec2 p) {                                                      // the cut: x across, y down from the road
  float bend = fbm(vec2(p.x * 1.7, 2.)) - .5, fine = noise(vec2(p.x * 9., p.y * 9.)) - .5; vec3 c, f, c2, f2; float wet = .15, k;
  vec2 u = p * vec2(1., -1.);
  c = lin(texture2D(road, u * 1.9 + .3).rgb) * .42; f = texture2D(roadF, u * 1.9 + .3).rgb; c *= .82 + .3 * step(.24 + bend * .02, p.y);
  vec2 turned = mat2(.80, .60, -.60, .80) * u * 1.7 + bend * .05; c2 = lin(texture2D(gravel, turned).rgb); f2 = texture2D(gravelF, turned).rgb; k = smoothstep(.40, .62, f2.z); c = mix(c * .55, c2 * .62 + .012, k); f = mix(f, f2, .75);                     // stones in tar
  c2 = lin(texture2D(gravel, u * .86).rgb); f2 = texture2D(gravelF, u * .86).rgb; k = smoothstep(-.012, .012, p.y - .50 - bend * .05 + (f2.z - .5) * .07); c = mix(c, c2 * .92, k); f = mix(f, f2, k); float gravelly = k;
  c2 = lin(texture2D(sand, u * vec2(.7, .9) + .2).rgb) * vec3(.92, .84, .74); f2 = texture2D(sandF, u * vec2(.7, .9) + .2).rgb; k = smoothstep(-.02, .02, p.y - 2.38 - bend * .16 + (f2.z - f.z) * .10); c = mix(c, c2 * .72, k); f = mix(f, f2, k); wet = mix(.10, .22, k);
  c2 = lin(texture2D(clay, u * vec2(.62, .8) + .4).rgb) * vec3(1.05, .86, .76); f2 = texture2D(clayF, u * vec2(.62, .8) + .4).rgb; k = smoothstep(-.03, .03, p.y - 3.04 - bend * .22 + fine * .03); c = mix(c, c2 * 1.15, k); f = mix(f, f2, k); wet = mix(wet, .42, k);
  vec3 n = vec3((f.xy - .5) * 2.7, 1.); float hide = .45 + .75 * f.z, gloss = 34.;
  c *= mix(.30, 1., smoothstep(.0, .05, p.y)); c += vec3(.10, .11, .12) * smoothstep(.016, .0, p.y) * (.4 + noise(vec2(p.x * 60., 1.)));   // the lip of the road

  // The pipe lies half out of the clay.
  float joint = min(abs(p.x + aspect * .235), abs(p.x - aspect * .19)), collar = smoothstep(thick * .34, thick * .30, joint), R = thick * (1. + .24 * collar), y = (p.y - PIPE) / R, soil = 1. - smoothstep(1., 2.6, abs((p.y - PIPE - thick * .55) / R));
  float seep = found * smoothstep(.75, .0, length((p - vec2(at.x, PIPE + .12)) * vec2(1., .8)) - .18 * fbm(p * 5.)); wet = mix(wet, 1., seep * .8); c *= 1. - .5 * seep; c *= 1. - .78 * soil; float iron = step(abs(y), 1.);
  if (iron > .5) {
    vec2 q = vec2(p.x * 1.1, asin(clamp(y, -1., 1.)) * .22); f = texture2D(rustF, q).rgb; c = lin(texture2D(rust, q).rgb); float old = smoothstep(.42, .7, fbm(p * vec2(3., 12.))); c = mix(c * 1.25, vec3(.035, .036, .040) + c * .22, old * .75);
    float bolt = collar * smoothstep(.10, .06, length(vec2(joint / R, fract(y * 1.6 + .5) - .5))); n = normalize(vec3((f.xy - .5) * 1.7 + vec2(0, -y), sqrt(max(0., 1. - y * y)) + .05)); c *= 1. - .5 * smoothstep(thick * .30, thick * .34, joint) * smoothstep(thick * .50, thick * .34, joint); c = mix(c, c * 1.5, bolt); hide = mix(1., .35, smoothstep(.2, 1., y)); wet = .5 + .5 * seep; gloss = 60.;
  }
  // The two ears stand on it.
  float g = thick / .155, ex = min(abs(p.x - at.z), abs(p.x + at.z)), side = p.x > 0. ? p.x - at.z : p.x + at.z, foot = PIPE - thick * .93, h = (foot - p.y) / g, half_ = .040 * g * (h > .165 ? .72 : 1.); float ear = step(ex, half_) * step(-.012, h) * step(h, .200);
  c *= 1. - .6 * (1. - ear) * smoothstep(.09 * g, .0, ex) * step(h, .21) * step(-.02, h);
  if (ear > .5) { float s = side / half_; n = vec3(s * .98, 0., sqrt(max(0., 1. - s * s)) + .04); c = h < .022 ? vec3(.02) : h > .165 ? vec3(.05, .055, .06) : (h > .118 && h < .136) ? vec3(.03, .22, .85) : vec3(.70, .69, .65); hide = h > .16 && h < .168 ? .3 : 1.; wet = .8; gloss = 46.; }

  n = normalize(n); vec3 l = vec3(lamp.x - p.x, (p.y - (-lamp.y)), .25); l.y = p.y + lamp.y; float d = length(l); l /= d; float fall = 1. / (1. + d * d * 3.0);
  vec3 o = c * hide * (vec3(.085, .10, .13) + vec3(1., .93, .82) * 3.0 * fall * max(dot(n, l), 0.)); float s = pow(max(dot(n, normalize(l + vec3(0, 0, 1))), 0.), gloss); o += vec3(1., .95, .88) * s * wet * fall * .55 * hide;

  // What is guessed, and what is heard.
  float glow = exp(-pow((p.x - at.y) / (.012 * g), 2.)) * iron + .35 * exp(-length((p - vec2(at.y, PIPE)) * vec2(1., .7)) / (.07 * g)); o += vec3(.05, .28, 1.) * glow * near * mix(1., .35, found) * (1. - ear);
  float run = abs(p.x - at.x); o += vec3(.25, .50, 1.) * iron * (1. - ear) * found * near * .35 * exp(-run * 1.1) * pow(.5 + .5 * sin(run * 46. / g - now * 9.), 6.) * sqrt(max(0., 1. - y * y));
  vec2 j = (p - vec2(at.x, PIPE - thick * .82)) / g; float far_ = length(j), an = atan(j.x, -j.y), fan = smoothstep(.62, .05, abs(an + .10)) * step(j.y, .03), stream = pow(noise(vec2(an * 34., far_ * 5. - now * 9.)), 2.) + .5 * pow(noise(vec2(an * 90., far_ * 13. - now * 15.)), 3.);
  o += vec3(.62, .78, 1.) * found * fan * stream * smoothstep(.46, .0, far_) * 1.15 * (.4 + fall); o += vec3(.7, .85, 1.) * found * .5 * exp(-far_ * 26.);
  return o;
}

void main() {
  vec2 q = vec2((gl_FragCoord.x - .5 * size.x) / size.y, top + 1. - gl_FragCoord.y / size.y);
  vec3 c = q.y < 0. ? street(vec2(q.x, -q.y)) : wall(q);
  vec2 s = abs(gl_FragCoord.xy / size - quiet.xy) - quiet.zw; c *= mix(.24, 1., smoothstep(.0, .22, length(max(s, 0.) * vec2(aspect, 1.))));                // darker where words stand
  c = c / (1. + max(c.r, max(c.g, c.b)) * .55); gl_FragColor = vec4(sqrt(c) + (hash(gl_FragCoord.xy) - .5) * .010, 1.);
}`;

const MAPS = ['road', 'gravel', 'sand', 'clay', 'rust'];
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export async function ground(canvas, sheets) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl || gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) < 12) throw new Error('no WebGL');
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0, 1); }')); gl.attachShader(p, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
  const texture = (unit, name, img, wrap) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, wrap); const ext = gl.getExtension('EXT_texture_filter_anisotropic'); if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8); gl.uniform1i(u[name], unit); };
  const images = await Promise.all(MAPS.flatMap((n) => [load(`img/${n}.webp`), load(`img/${n}-form.webp`)])); images.forEach((img, i) => texture(i, MAPS[i >> 1] + (i % 2 ? 'F' : ''), img, gl.REPEAT));
  const paint = () => { texture(10, 'words', sheets.words(), gl.CLAMP_TO_EDGE); texture(11, 'cross_', sheets.cross(), gl.CLAMP_TO_EDGE); }; paint();
  // Fine where the machine can, coarser where it cannot: what counts is that the ground follows the hand.
  let share = 1, slow = 0, was = 0; const pace = () => { const t = performance.now(), d = t - was; was = t; if (d > 200) return; slow += (d - slow) * 0.08; if (slow > 26 && share > 0.4) { share *= 0.82; slow = 17; } };
  return { paint, get share() { return share; }, draw(v) {
    pace(); const k = Math.min(1.5, devicePixelRatio || 1) * share, w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(u.size, w, h); gl.uniform1f(u.aspect, w / h); for (const n of ['top', 'now', 'thick', 'found', 'mark', 'near']) gl.uniform1f(u[n], v[n]); gl.uniform3f(u.lamp, ...v.lamp); gl.uniform4f(u.quiet, ...v.quiet); gl.uniform3f(u.at, ...v.at); gl.drawArrays(gl.TRIANGLES, 0, 3);
  } };
}
