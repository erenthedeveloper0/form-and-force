// Sill. A room of raw concrete, one wall between it and the day, and an opening the visitor cuts. The light is reckoned as it would
// fall: the sun through the hole, soft the further it goes; the sky by how much of it a point can see; and what the floor throws back.
const $ = (s) => document.querySelector(s), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, still = matchMedia('(prefers-reduced-motion: reduce)');
// width, height, sill in metres; the colour of the room; what it is for
const WORKS = [
  { id: 'Ward 4', r: [3.1, .72, .55], wall: '#c9bfa8', p: 'A hospice above Morvah. The sill is at 55 centimetres, so that somebody lying down has the sea.' },
  { id: 'The quiet room', r: [.34, 3.3, .25], wall: '#c98f86', p: 'Between bays 9 and 10 of a bus station. It is as wide as a hand, and nobody has ever climbed out.' },
  { id: 'Paper archive', r: [4.6, .3, 3.0], wall: '#7f93ad', p: 'In Ghent. The sun may cross the ceiling. It may not touch a letter.' },
  { id: 'Kitchen for twelve', r: [1.5, 1.2, 1.05], wall: '#d9b24c', p: 'In Malmö. Whoever washes up sees who is coming, and puts on more potatoes.' },
  { id: 'Infants, north side', r: [.62, .62, .32], wall: '#8fae8b', p: 'A nursery in Tromsø. At this height there are boots, and dogs.' },
  { id: 'The way out', r: [1.02, 2.14, 0], wall: '#b9b3a9', p: 'A house on Fårö with one opening. It is the door, and it is mostly open.' },
  { id: 'Boat shed', r: [5.6, 2.7, 0], wall: '#a8614a', p: 'In Falmouth, and ours. The wall is the door. When a boat goes out, so does the wall.' }];
const DAY = [[6, 'The openings come first. We draw them on the real wall, and the building afterwards.'], [9, 'Before we build, we hang up cardboard with a hole in it, and stand in front of it for a day. That is £900, and it has stopped four houses.'], [12, 'We take on five things a year. This year has room for one.'], [15, 'A window takes us eleven weeks, a house two years. We have never been early.'], [17.5, 'We are paid by the hour, and tell you every Friday how many it was.']];

const canvas = $('#light'), gl = canvas.getContext('webgl', { antialias: false, alpha: false });
const FRAG = `precision highp float; uniform vec2 u_res; uniform vec4 u_hole, u_calmA, u_calmB; uniform vec3 u_eye, u_sun, u_wall, u_patch, u_patchN; uniform float u_tan, u_shift, u_half, u_power, u_day, u_expose, u_out, u_lift;
const float H = 4.2, D = 7.0, T = 0.46, PI = 3.14159;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * 0.5 + noise(p * 2.1 + 7.0) * 0.27 + noise(p * 4.3 + 3.0) * 0.15 + noise(p * 9.0) * 0.08; }
float band(float a, float lo, float hi, float e) { return smoothstep(lo - e, lo + e, a) - smoothstep(hi - e, hi + e, a); }
float through(vec2 q, float e) { return band(q.x, u_hole.x, u_hole.y, e) * band(q.y, u_hole.z, u_hole.w, e); }
// Does the light that comes from L reach p through the thickness of the wall, and how sharp is its edge there?
float lit(vec3 p, vec3 L) { float a = -p.z / L.z, b = -(p.z + T) / L.z, e = 0.004 + 0.011 * a; return through((p + L * a).xy, e) * through((p + L * b).xy, e); }
float edge(vec3 a, vec3 b, vec3 n) { return acos(clamp(dot(a, b), -0.9999, 0.9999)) * dot(normalize(cross(a, b) + 1e-6), n); }
// The share of the sky that a point can see through the hole (Lambert's polygon).
float sky(vec3 p, vec3 n) { if (n.z > 0.5) return 0.0; vec3 a = normalize(vec3(u_hole.x, u_hole.z, 0) - p), b = normalize(vec3(u_hole.y, u_hole.z, 0) - p), c = normalize(vec3(u_hole.y, u_hole.w, 0) - p), d = normalize(vec3(u_hole.x, u_hole.w, 0) - p); return abs(edge(a, b, n) + edge(b, c, n) + edge(c, d, n) + edge(d, a, n)) / (2.0 * PI); }
// As the kit's lights do: the light keeps quiet under the words.
float quiet(vec4 b) { vec2 q = abs(gl_FragCoord.xy / u_res - b.xy) - b.zw; return smoothstep(0.2, -0.05, length(max(q, 0.0))); }
vec3 warm() { return mix(vec3(1.0, 0.58, 0.28), vec3(1.0, 0.95, 0.86), smoothstep(0.05, 0.6, u_sun.y)) * mix(0.55, 1.0, smoothstep(0.0, 0.4, u_sun.y)); }
vec3 air() { return mix(vec3(0.75, 0.72, 0.78), vec3(0.62, 0.8, 1.0), smoothstep(0.1, 0.6, u_sun.y)); }
vec3 outside(vec3 d) {
  float y = d.y, hill = 0.035 * fbm(vec2(d.x / abs(d.z) * 3.0 + 4.0, 1.0)) + 0.01; vec3 c = mix(mix(warm(), air(), 0.45) * 1.5, air() * 1.05, smoothstep(0.0, 0.45, y)) * 3.2;
  c += warm() * 14.0 * pow(max(dot(d, u_sun), 0.0), 60.0); if (y < hill) c = mix(vec3(0.42, 0.5, 0.46), air(), 0.4) * 1.7; if (y < -0.004) c = mix(vec3(0.5, 0.55, 0.42), vec3(0.8), smoothstep(-0.25, 0.0, y)) * 1.7; return c * u_day + vec3(0.012, 0.016, 0.03) * (1.0 - u_day) * (y > hill ? 1.0 : 0.3);
}
// Poured concrete: boards, the seams between the panels, the holes the ties have left.
vec3 poured(vec3 p, vec3 n, vec3 tint) {
  vec2 q = abs(n.x) > 0.5 ? p.zy : abs(n.y) > 0.5 ? p.xz : p.xy; float g = 0.86 + 0.2 * fbm(q * 1.7) + 0.07 * (fbm(q * vec2(26.0, 9.0)) - 0.5); vec2 m = vec2(1.8, 1.4), k = abs(fract(q / m) - 0.5) * m;
  if (abs(n.y) < 0.5) { float seam = min(m.x * 0.5 - k.x, m.y * 0.5 - k.y); g *= 1.0 - 0.3 * smoothstep(0.012, 0.0, seam); vec2 h = abs(abs(fract(q / m) - 0.5) * m - vec2(0.55, 0.38)); g *= 1.0 - 0.5 * smoothstep(0.034, 0.022, length(h)); } else if (n.y > 0.5) { g = 0.72 + 0.26 * fbm(q * 1.1) + 0.05 * (fbm(q * 30.0) - 0.5); tint = mix(tint, vec3(0.5, 0.48, 0.45), 0.55); }
  return tint * g;
}
vec3 light(vec3 p, vec3 n) {
  float s = lit(p, u_sun) * max(dot(n, u_sun), 0.0); vec3 d = u_patch - p; float r = dot(d, d); d /= sqrt(r + 1e-4);
  float back = u_power * (0.25 + max(dot(n, d), 0.0)) * max(dot(u_patchN, -d) * 0.8 + 0.2, 0.0) / (r + 2.2), area = (u_hole.y - u_hole.x) * (u_hole.w - u_hole.z);
  float corner = 0.55 + 0.45 * smoothstep(0.0, 1.6, min(min(p.y, H - p.y) + step(0.5, abs(n.y)) * 9.0, u_half - abs(p.x) + step(0.5, abs(n.x)) * 9.0));
  return ((warm() * s * 7.0 + warm() * u_wall * back * 1.9) + air() * (sky(p, n) * 5.5 + 0.022 * sqrt(area) * corner)) * u_day;
}
// The lamp that is on when the day is over.
vec3 lamp() { return vec3(0.0, 2.9, 2.6); }
vec3 lampLight(vec3 p, vec3 n) { vec3 d = lamp() - p; float r = dot(d, d); d /= sqrt(r); return vec3(1.0, 0.66, 0.34) * (max(dot(n, d), 0.0) * 9.0 / (r + 0.5) + 0.35); }
// From inside: where does the ray end? xyz, and which face.
vec4 box(vec3 o, vec3 d, out vec3 n) { float tx = (sign(d.x) * u_half - o.x) / d.x, ty = ((d.y > 0.0 ? H : 0.0) - o.y) / d.y, tz = ((d.z > 0.0 ? D : 0.0) - o.z) / d.z, t = min(tx, min(ty, tz)); n = t == tx ? vec3(-sign(d.x), 0, 0) : t == ty ? vec3(0, -sign(d.y), 0) : vec3(0, 0, -sign(d.z)); return vec4(o + d * t, t); }
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / u_res.x * 2.0; vec3 col, n, tint = u_wall; float grain = hash(gl_FragCoord.xy);
  if (u_out < 0.5) {
    vec3 d = normalize(vec3(uv.x * u_tan, uv.y * u_tan + u_shift, -1.0)), o = u_eye; float far = 9.0;
    if (o.z > 0.0) {
      vec4 h = box(o, d, n); vec3 p = h.xyz; far = h.w; float hush = 1.0 - 0.72 * max(quiet(u_calmA), quiet(u_calmB));
      if (n.z > 0.5 && p.x > u_hole.x && p.x < u_hole.y && p.y > u_hole.z && p.y < u_hole.w) {
        vec3 b = p + d * (T / -d.z); if (b.x > u_hole.x && b.x < u_hole.y && b.y > u_hole.z && b.y < u_hole.w) col = outside(d);
        else { vec2 k = vec2(d.x > 0.0 ? (u_hole.y - p.x) / d.x : (u_hole.x - p.x) / d.x, d.y > 0.0 ? (u_hole.w - p.y) / d.y : (u_hole.z - p.y) / d.y); float t = min(k.x, k.y); vec3 m = k.x < k.y ? vec3(-sign(d.x), 0, 0) : vec3(0, -sign(d.y), 0), q = p + d * t; float deep = clamp(-q.z / T, 0.0, 1.0), e = through((q - u_sun * ((q.z + T) / u_sun.z)).xy, 0.01); col = poured(q, m, tint) * (air() * (0.7 + 1.5 * deep) + warm() * 6.0 * e * max(dot(m, u_sun), 0.0)) * u_day; }
      } else {
        col = poured(p, n, tint) * light(p, n) * hush;
        if (n.y > 0.5) { vec3 r = vec3(d.x, -d.y, d.z); float a = -p.z / r.z, f = 0.03 + 0.5 * pow(1.0 - abs(d.y), 5.0); vec2 q = (p + r * a).xy; f *= 0.75 + 0.5 * fbm(p.xz * 2.0); col += f * through(q, 0.015 + 0.05 * a) * outside(r) * 0.6 * hush; }
      }
      float t = far / 40.0, sum = 0.0; grain = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))); for (int i = 0; i < 40; i++) { vec3 q = o + d * t * (float(i) + grain); sum += lit(q, u_sun); } col += warm() * sum * t * 0.085 * u_day;
    } else col = outside(d);
  } else {
    // Outside, at night: the same wall from the other side, and the light that you let out.
    vec3 d = normalize(vec3(uv.x * u_tan, uv.y * u_tan + u_shift, 1.0)), o = u_eye; float tw = (-T - o.z) / d.z, tg = -o.y / d.y; bool ground = d.y < 0.0 && tg < tw; vec3 p = o + d * (ground ? tg : tw);
    if (!ground && p.x > u_hole.x && p.x < u_hole.y && p.y > u_hole.z && p.y < u_hole.w) {
      vec3 b = p + d * (T / d.z); if (b.x > u_hole.x && b.x < u_hole.y && b.y > u_hole.z && b.y < u_hole.w) { vec4 h = box(b, d, n); col = poured(h.xyz, n, tint) * lampLight(h.xyz, n); vec3 l = lamp() - o; float near = length(cross(l, d)); col += vec3(1.0, 0.8, 0.5) * smoothstep(0.15, 0.13, near) * 6.0; }
      else col = tint * vec3(1.0, 0.66, 0.34) * 0.9;
    } else {
      n = ground ? vec3(0, 1, 0) : vec3(0, 0, -1); vec3 c = poured(p, n, ground ? vec3(0.3) : vec3(0.55)); vec3 m = normalize(vec3(-0.5, 0.7, -0.5)); col = c * vec3(0.035, 0.045, 0.07) * (ground ? 0.8 : 0.5 + 0.5 * noise(p.xy));
      if (ground) { vec3 L = lamp() - p; float a = -p.z / L.z, b = -(p.z + T) / L.z; vec2 qa = (p + L * a).xy, qb = (p + L * b).xy; float e = 0.02 + 0.03 * -p.z; col += c * vec3(1.0, 0.62, 0.3) * through(qa, e) * through(qb, e) * 22.0 / dot(L, L); }
      if (!ground && p.y > 5.2) col = vec3(0.006, 0.009, 0.02) + vec3(0.5) * step(0.9985, hash(floor(gl_FragCoord.xy / 2.0)));
    }
    col *= u_lift;
  }
  col = 1.0 - exp(-col * u_expose); gl_FragColor = vec4(pow(col, vec3(1.0 / 2.2)) + (grain - 0.5) / 160.0, 1.0);
}`;
const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
const prog = gl.createProgram(); gl.attachShader(prog, make(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){gl_Position=vec4(a,0,1);}')); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); gl.useProgram(prog);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
const at = {}, set = (n, ...v) => gl[`uniform${v.length}f`](at[n] ??= gl.getUniformLocation(prog, n), ...v);

const rgb = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2)), EYE = [0, 1.62, 6.5];
let W, H, half, tan, shift, hole = [0, 0, 0, 0], goal = null, wall = rgb('#b9b3a9'), paint = wall, seen = 1.2, hour = 6.6, chosen = null, night = 0, drag = null, asked = false, then = 0;
function size() { W = innerWidth; H = innerHeight; const d = Math.min(W * H > 1.4e6 ? 1 : 1.35, devicePixelRatio || 1); canvas.width = W * d; canvas.height = H * d; gl.viewport(0, 0, canvas.width, canvas.height); const slim = W < 760; half = slim ? 2.35 : Math.max(4.4, Math.min(6, 3.05 * W / H)); tan = half / EYE[2] * (slim ? .98 : .97); shift = slim ? -.24 : -.125; }
// The wall, from screen to metres and back.
const toWall = (x, y) => [((x / W) * 2 - 1) * tan * EYE[2] + EYE[0], ((H / 2 - y) / W * 2 * tan + shift) * EYE[2] + EYE[1]], toScreen = (x, y) => [((x - EYE[0]) / EYE[2] / tan + 1) / 2 * W, H / 2 - ((y - EYE[1]) / EYE[2] - shift) / tan / 2 * W];
const fits = ([w, h, s], cx = W < 760 ? 0 : .5) => { const m = half * 2 - .5, ww = Math.min(w, m), c = clamp(cx, -half + ww / 2 + .2, half - ww / 2 - .2); return [c - ww / 2, c + ww / 2, s, Math.min(s + h, 3.55)]; };
const near = ([a, b, c, d]) => { const f = (w, h, s) => [Math.log(w + .1), Math.log(h + .1), s * .55], me = f(b - a, d - c, c); return WORKS.map((w) => [w, Math.hypot(...f(...fits(w.r).reduce((o, v, i, r) => (i ? o : [r[1] - r[0], r[3] - r[2], r[2]]), 0)).map((v, i) => v - me[i]))]).sort((p, q) => p[1] - q[1])[0]; };

const m = (v) => v.toFixed(2);
function tell(own) {
  const [w, far] = near(goal), [a, b, c, d] = goal; chosen = w; paint = rgb(w.wall); $('#name').textContent = w.id;
  $('#what').textContent = own && far > .12 ? `You have cut ${m(b - a)} by ${m(d - c)}. The nearest we have built: ${w.p[0].toLowerCase()}${w.p.slice(1)}` : w.p;
  document.querySelectorAll('#works button').forEach((x, i) => x.setAttribute('aria-pressed', WORKS[i] === w));
}
let hand = false;                                                     // until somebody cuts, every hour of the day cuts the next of the seven
function cut(rect, own, byDay) { if (!byDay) hand = true; goal = rect; tell(own); ask(); }
function lines() {
  const [a, b, c, d] = hole, [x0, y1] = toScreen(a, c), [x1, y0] = toScreen(b, d), fl = toScreen(0, 0)[1], s = $('#lines');
  const under = c > .3, y = y0 < 64 ? y1 + 20 : y0 - 16, x = x1 + 16, side = x1 + 80 > W;
  s.innerHTML = `<path d="M${x0} ${y - 6}v12M${x1} ${y - 6}v12M${x0} ${y}H${x1}M${x - 6} ${y0}h12M${x - 6} ${y1}h12M${x} ${y0}V${under ? fl : y1}${under ? `M${x - 6} ${fl}h12` : ''}"/><text x="${(x0 + x1) / 2}" y="${y0 < 64 ? y + 20 : y - 9}">${m(b - a)}</text>${side ? '' : `<text class="v" x="${x + 9}" y="${(y0 + y1) / 2 + 5}">${m(d - c)}</text>${under ? `<text class="v" x="${x + 9}" y="${(y1 + fl) / 2 + 5}">${m(c)}</text>` : ''}`}`;
}

const ask = () => { if (!asked) { asked = true; requestAnimationFrame(frame); } };
function frame(now) {
  asked = false; const dt = Math.min(.05, (now - then) / 1000 || .016); then = now; const k = still.matches ? 1 : 1 - Math.exp(-dt * 9); let busy = false;
  if (goal) hole = hole.map((v, i) => { const n = mix(v, goal[i], drag ? 1 : k); if (Math.abs(n - goal[i]) > .002) busy = true; return busy ? n : goal[i]; });
  wall = wall.map((v, i) => { const n = mix(v, paint[i], still.matches ? 1 : k * .35); if (Math.abs(n - paint[i]) > .003) busy = true; return n; });
  const room = $('.day').offsetHeight - H, p = clamp(scrollY / room), day = clamp(p / .7), h = mix(6.7, 19.3, day); if (Math.abs(h - hour) > .004) busy = true; hour = mix(hour, h, still.matches ? 1 : 1 - Math.exp(-dt * 7));
  const a = (hour - 6) / 14 * Math.PI, sun = [Math.cos(a) * .95, Math.sin(a) * .8 + .03, -.62], l = Math.hypot(...sun), S = sun.map((v) => v / l), out = clamp((p - .72) / .1), dark = 1 - clamp((p - .69) / .05); night = p;
  if (!hand && !drag && begun && p < .7) { const w = WORKS[Math.min(6, Math.floor(day * 7))]; if (w !== chosen) cut(fits(w.r), false, true); }
  const area = (hole[1] - hole[0]) * (hole[3] - hole[2]), c = [(hole[0] + hole[1]) / 2, (hole[2] + hole[3]) / 2, 0];
  // Where the middle of the light lands, for what it throws back.
  const ts = [[-(c[1]) / -S[1], [0, 1, 0]], [(c[0] - Math.sign(-S[0]) * half) / S[0], [Math.sign(S[0]), 0, 0]], [7 / -S[2], [0, 0, -1]]].filter((q) => q[0] > 0).sort((q, r) => q[0] - r[0])[0], land = c.map((v, i) => v - S[i] * ts[0]);
  const want = 1.15 / (.16 + .3 * Math.sqrt(area)); if (Math.abs(want - seen) > .02) busy = true; seen = mix(seen, want, still.matches ? 1 : 1 - Math.exp(-dt * 2.6));   // eyes get used to it
  const e = out * out * (3 - 2 * out), outNow = p > .835; set('u_res', canvas.width, canvas.height); set('u_hole', ...hole); set('u_eye', ...(outNow ? [0, 1.62, -8.4] : [mix(EYE[0], c[0], Math.min(1, e * 1.5)), mix(EYE[1], c[1], Math.min(1, e * 1.5)), mix(EYE[2], -1.2, e)]));
  set('u_sun', ...S); set('u_wall', ...wall); set('u_patch', ...land); set('u_patchN', ...ts[1]); set('u_tan', outNow ? tan * 1.05 : tan); set('u_shift', outNow ? (W < 760 ? -.2 : -.07) : mix(shift, 0, e)); set('u_half', half); set('u_power', area * Math.abs(S[2]) * 3.2); set('u_day', dark); set('u_expose', outNow ? .8 : seen); set('u_out', outNow ? 1 : 0); set('u_lift', clamp((p - .84) / .06));
  for (const [n, q] of [['u_calmA', '.said'], ['u_calmB', '#hour']]) { const b = $(q).getBoundingClientRect(); set(n, (b.left + b.width / 2) / W, 1 - (b.top + b.height / 2) / H, b.width / 2 / W, b.height / 2 / H); }
  gl.drawArrays(gl.TRIANGLES, 0, 3); document.body.classList.toggle('dark', p > .7); $('.night').style.opacity = p > .7 ? clamp((p - .87) / .06) : ''; if (p < .7) lines();
  const line = DAY.filter((q) => q[0] <= hour).at(-1)[1], hh = Math.floor(hour), text = `<b>${hh}:${String(Math.floor((hour - hh) * 6) * 10).padStart(2, '0')}</b>${line}`; if ($('#hour').innerHTML !== text) $('#hour').innerHTML = text;
  if (busy) ask();
}

/* The saw */
let begun = false; const plate = $('#wall'), snap = (v) => Math.round(v * 20) / 20;
const rectOf = (p, q) => { const lim = half - .15, xs = [p[0], q[0]].map((v) => clamp(v, -lim, lim)).sort((a, b) => a - b), ys = [p[1], q[1]].map((v) => clamp(v, 0, 3.55)).sort((a, b) => a - b); return [snap(xs[0]), Math.max(snap(xs[1]), snap(xs[0]) + .1), snap(ys[0]) < .12 ? 0 : snap(ys[0]), Math.max(snap(ys[1]), snap(ys[0]) + .1)]; };
plate.addEventListener('pointerdown', (e) => { drag = toWall(e.clientX, e.clientY); plate.setPointerCapture(e.pointerId); });
plate.addEventListener('pointermove', (e) => { if (!drag) return; const q = toWall(e.clientX, e.clientY); if (Math.hypot(q[0] - drag[0], q[1] - drag[1]) < .1) return; goal = rectOf(drag, q); ask(); });
const done = (e) => { if (!drag) return; const q = toWall(e.clientX, e.clientY), big = Math.hypot(q[0] - drag[0], q[1] - drag[1]) >= .1; const g = big ? rectOf(drag, q) : null; drag = null; if (g) cut(g, true); }; plate.addEventListener('pointerup', done); plate.addEventListener('pointercancel', () => { drag = null; tell(true); });
plate.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (!d) return; e.preventDefault(); const [a, b, c, f] = goal; cut(e.shiftKey ? rectOf([a, c], [Math.max(a + .1, b + d[0]), Math.max(c + .1, f + d[1])]) : rectOf([a + d[0], c + d[1]], [b + d[0], f + d[1]]), true); });
$('#works').innerHTML = WORKS.map(({ id, r: [w, h, s] }) => `<button type="button" style="--w:${w * 10};--h:${h * 10};--s:${s * 10}"><i></i>${id}</button>`).join(''); [...$('#works').children].forEach((b, i) => { b.setAttribute('aria-label', WORKS[i].id); b.onclick = () => cut(fits(WORKS[i].r)); });

size(); addEventListener('resize', () => { size(); cut(fits(chosen.r), false, !hand); }); addEventListener('scroll', ask, { passive: true });
// It begins with a wall and nothing else. Then the first cut is made.
hole = fits([.02, .02, 1.6]); goal = hole; chosen = WORKS[0]; paint = wall = rgb(WORKS[0].wall); tell(); ask(); setTimeout(() => { begun = true; cut(fits(WORKS[0].r), false, true); }, still.matches ? 0 : 700);
