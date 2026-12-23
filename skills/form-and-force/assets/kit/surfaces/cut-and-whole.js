// SPDX-License-Identifier: MIT
// cut-and-whole: a turned thing (a bowl, a bottle, a spun lamp, a stool's leg) drawn from its own section, the half outline
// a maker already has, in centimetres. It stands lit on the page. As it reaches the reading line a slice opens, the way an
// archaeologist draws a pot: outside, inside and the thickness of the wall in one look. The hand turns it, and what the
// caption says of it (how high, how wide, how much it holds) is worked out from the same drawing, so it cannot be wrong.
//   <figure data-ff="cut-and-whole" data-ff-opts='{"profile":[[0,0.6],[3.4,0.6,1],[3.4,0,1],[4,0,1],[4.2,0.8],[7.2,2.6],[9.7,6],[10.4,8.4],[10,8.5],[9.3,6.3],[6.8,3.2],[3.8,1.5],[0,1.3]]}'>
//     <figcaption>Bowl no. 4. <span data-ff-measure="across">20.8 cm</span> across, holds <span data-ff-measure="holds">1.2 l</span>.</figcaption></figure>
// profile: [from the axis, height] points: from the middle of the foot, up the outside, over the rim, down the inside to the
//   middle again; for a thing that opens downward, a lamp or a bell, from the middle down the inside and up the outside. A third value 1 makes that corner sharp. Six to forty points; a solid thing ends on the axis at the top.
// opts: is ("glazed" | "bare" | "wood" | "metal"), glaze (the height in cm where the glaze stops above the foot, 2), open (how wide the slice
//       opens, degrees, 95; 0: never), turn (how it stands at rest, degrees, -34), tilt (how far it is looked down on, 17), fill (share of the
//       box, 0.78), narrowFill (the same in a box under 620 px wide), at ([x, y] where it stands in the box, [0.5, 0.52]), wrap ([from, to] in cm: a label from <img data-ff-wrap> goes round it),
//       arc (how far round the label goes, degrees, 200), speckle (0..1, 0.5), seed (7), says ("Turn it").
// It is drawn in the figure's own box, or in a <div data-ff-face> inside it when words and choices need room of their own.
// Colours: --ff-c3 the material itself, --ff-c4 its glaze (or its light grain), --ff-c2 the shadow. A <button data-ff-cut> in the
// figure closes and opens it. Radio buttons in the figure with data-ff-skin="#7a1f2e" choose the glaze: it climbs from the foot to
// the rim, as it does in the bucket (on wood and metal the colour changes as a whole). Draws only while something moves. Under
// reduced motion it stands cut open, and still turns when it is told to. Without WebGL the same drawing appears as a drawing: half
// in section, half from outside.
import { NOISE, createSurface, imageReady, program } from './gl.js';
export const meta = { near: true, runsStill: true };

const AROUND = 160, TAU = Math.PI * 2, rad = (d) => (d * Math.PI) / 180;

const VERT = `attribute vec4 aShape; attribute vec4 aWay; uniform vec4 uCam; uniform vec2 uTurn, uBox, uAt; uniform float uOpen, uMid, uFlat; varying vec3 vP, vN, vS; varying vec4 vWay; varying float vAngle;
// aShape: round 0..1, radius, height, 1 = a face of the cut. aWay: the outline's normal (out, up), 1 = inside, how near a sharp turn.
vec3 look(vec3 p){ p.xz = mat2(uTurn.x, uTurn.y, -uTurn.y, uTurn.x) * p.xz; float c = cos(uCam.x), s = sin(uCam.x); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); }
void main(){ vec3 p, n; float a = uOpen * 0.5 + aShape.x * (6.28318531 - uOpen); vec2 d = vec2(sin(a), cos(a));
  if (uFlat > 0.5) { p = vec3(aShape.x, 0.0, aShape.y); n = vec3(0.0, 1.0, 0.0); }
  else { p = vec3(d.x * aShape.y, aShape.z, d.y * aShape.y); n = aShape.w > 0.5 ? vec3(-d.y, 0.0, d.x) * (aShape.x > 0.5 ? -1.0 : 1.0) : vec3(d.x * aWay.x, aWay.y, d.y * aWay.x); }
  vP = p; vN = look(n); vWay = aWay; vWay.w = aShape.w > 0.5 ? -1.0 : aWay.w; vAngle = a; vec3 v = look(p - vec3(0.0, uMid, 0.0)); vS = v; float w = 1.0 - v.z / uCam.z;
  gl_Position = vec4((uAt * 2.0 - 1.0) * w + v.xy * uCam.y * 2.0 / uBox, -v.z / uCam.w * 0.5 * w, w); }`;

const FRAG = `precision highp float; varying vec3 vP, vN, vS; varying vec4 vWay; varying float vAngle; uniform vec3 uBody, uSkin, uNext, uInk, uSun, uSunIn; uniform vec4 uWhat, uRim, uWrapAt, uCam; uniform vec2 uFoot, uTurn; uniform float uOpen, uFlat, uSeed, uSpeck, uLine, uHas, uDown, uDip; uniform sampler2D uWrap;` + NOISE + `
// uWhat: glazed, bare, wood, metal. uRim: its height, its radius inside, the widest radius, the height of the thing.
vec3 wood(vec3 p){ float d = length(vec2(p.y + uRim.z * 1.5, p.z * 0.9 + 0.12 * uRim.z)) + 0.05 * uRim.z * noise(vec2(p.x / uRim.z * 1.7, p.z / uRim.z * 2.0) + uSeed), k = d * 17.0 / uRim.z, r = fract(k), late = smoothstep(0.25, 0.92, r) * (1.0 - smoothstep(0.92, 1.0, r));
  float fibre = noise(vec2(p.x * 0.9, d * 34.0 / uRim.z * 4.0) + uSeed) * 0.6 + noise(vec2(p.x * 3.0, (p.y + p.z) * 22.0)) * 0.4, wide = 0.75 + 0.5 * hash(vec2(floor(k), uSeed)); return mix(uSkin, uBody, clamp(late * 0.72 * wide + (fibre - 0.5) * 0.5 + 0.12, 0.0, 1.0)); }
float room(vec3 r, float soft){ float up = smoothstep(-0.25, 0.9, r.y), box = smoothstep(0.6 + soft, 0.46 - soft * 0.6, abs(r.x + 0.5)) * smoothstep(0.62 + soft, 0.46 - soft * 0.6, abs(r.y - 0.4)) * smoothstep(-0.5, -0.1, r.z), side = smoothstep(0.1 + soft * 0.5, 0.0, abs(r.x - 0.84)) * smoothstep(0.75, 0.2, abs(r.y)); return 0.16 + 0.3 * up + 1.5 * box + 0.32 * side; }
void main(){
  if (uFlat > 0.5) { float d = length(vP.xz), touch = exp(-pow(max(d - uFoot.x * 0.96, 0.0) / (uFoot.x * 0.16 + 0.02), 1.0)) * 0.62; vec2 off = vP.xz + uSunIn.xz * uRim.w * 0.42; float thrown = (1.0 - smoothstep(uFoot.x * 0.5, uRim.z * 1.34, length(off))) * 0.4; float a = clamp(max(touch, thrown), 0.0, 0.8); gl_FragColor = vec4(uInk * a, a); return; }
  vec3 n = normalize(vN), v = vec3(0.0, 0.0, 1.0), base; float inside = vWay.z, cut = step(vWay.w, -0.5), gloss = 0.0, rough = 1.0, y = vP.y; if (!gl_FrontFacing && cut < 0.5) n = -n;
  vec2 round_ = vec2(sin(vAngle), cos(vAngle));   // noise by direction and not by angle: it closes where the ring closes
  float turn = noise(vec2(y * 16.0 / max(uRim.w, 1.0) + round_.x * 0.5, round_.y * 0.5) + uSeed) - 0.5;
  vec3 body = uWhat.z > 0.5 ? wood(vP) : uBody * (0.93 + 0.14 * noise(vP.xy * 9.0 + vP.z * 7.0));
  if (cut > 0.5) { base = uWhat.z > 0.5 ? body * 1.04 : body * (uWhat.w > 0.5 ? 0.55 : 0.98); if (uWhat.z < 0.5 && uWhat.w < 0.5) base *= 1.0 - 0.3 * step(0.93, hash(floor(vP.xy * 14.0) + floor(vP.z * 14.0))) ; }
  else if (uWhat.x > 0.5) {
    n = normalize(n + vec3(0.0, turn * 0.16, 0.0));
    float edge = uLine + (noise(round_ * 2.6 + uSeed) - 0.5) * uRim.w * 0.06, m = inside > 0.5 ? 1.0 : smoothstep(edge - 0.02 * uRim.w * 0.2, edge + 0.02 * uRim.w * 0.2, y), thick = clamp(1.0 - vWay.w * 0.9, 0.0, 1.0);
    float pool = exp(-max(y - edge, 0.0) / (uRim.w * 0.05)) * (1.0 - inside) + inside * exp(-max(y - uFoot.y, 0.0) / (uRim.w * 0.16)) * 0.8, cloud = noise(round_ * 1.7 + vec2(y * 0.35, uSeed)) * 0.6 + noise(round_ * 5.0 + vec2(uSeed, y * 1.4)) * 0.4;
    float to = uDip * uRim.w * 1.12 + (noise(round_ * 2.2 + uSeed * 2.0) - 0.5) * uRim.w * 0.1; vec3 now_ = mix(uSkin, uNext, step(0.001, uDip) * smoothstep(to + 0.012 * uRim.w, to - 0.012 * uRim.w, y)), skin = mix(now_, now_ * now_ * 0.92, clamp(pool * 0.75 + (cloud - 0.5) * 0.34, 0.0, 1.0)); skin = mix(mix(body, skin, 0.42), skin, thick);
    vec2 g = vec2(vAngle * uRim.z, y) * 3.4, c = floor(g), f = fract(g) - 0.5 - (vec2(hash(c + 3.1), hash(c + 7.7)) - 0.5) * 0.7; float dot_ = smoothstep(0.17, 0.06, length(f) / (0.4 + hash(c + 1.3))) * step(1.0 - uSpeck * 0.42, hash(c + uSeed)); skin = mix(skin, uInk, dot_ * 0.6);
    base = mix(body, skin, m); gloss = m; rough = 0.0;
  } else if (uWhat.w > 0.5) { base = body; base *= 0.94 + 0.12 * noise(vec2(length(vP) * 26.0, 1.0)); gloss = 1.0; }
  else { n = normalize(n + vec3(0.0, turn * (uWhat.z > 0.5 ? 0.03 : 0.2), 0.0)); base = body; gloss = uWhat.z > 0.5 ? 0.1 : 0.0; }
  if (uHas > 0.5 && inside < 0.5 && cut < 0.5) { float a = mod(vAngle - uWrapAt.z + 3.14159265, 6.28318531) - 3.14159265; vec2 q = vec2(a / uWrapAt.w + 0.5, (y - uWrapAt.x) / (uWrapAt.y - uWrapAt.x)); if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) { vec4 t = texture2D(uWrap, q); base = mix(base, t.rgb, t.a); gloss *= 1.0 - t.a * 0.9; } }
  // What the wall keeps from the light: a line from here to the lamp has to leave through the mouth, or through the slice.
  float lit = 1.0, deep = 0.0;
  if (inside > 0.5 && cut < 0.5) { vec3 q = vP + uSunIn * max(uRim.x - y, 0.0) / max(uSunIn.y, 0.2); float out_ = smoothstep(uRim.y * 0.86, uRim.y * 1.1, length(q.xz)), a = abs(atan(q.x, q.z)); float gate = 1.0 - smoothstep(uOpen * 0.5 - 0.14, uOpen * 0.5 + 0.02, a); lit = 1.0 - mix(out_, 1.0, uDown) * (1.0 - gate); deep = clamp(abs(uRim.x - y) / max(uRim.y * 2.0, 0.1), 0.0, 1.0) * (1.0 - 0.45 * smoothstep(0.2, 1.8, uOpen)); }
  float d = dot(n, uSun), key = max(mix(d, d * 0.8 + 0.2, 0.5), 0.0) * lit, sky = 0.5 + 0.5 * n.y, foot = mix(0.55, 1.0, smoothstep(0.0, uRim.w * 0.16, y)) , air = (0.34 + 0.24 * sky) * mix(1.0, 0.42, deep) * mix(foot, 1.0, inside);
  vec3 c = base * (key * 0.86 * vec3(1.04, 1.0, 0.94) + air * mix(vec3(1.12, 1.0, 0.88), vec3(0.95, 0.98, 1.05), sky) * 1.1);
  vec3 r = reflect(-v, n); float nv = max(n.z, 0.0), fres = 0.045 + 0.7 * pow(1.0 - nv, 5.0), see = room(r, uWhat.w > 0.5 ? 0.42 : 0.14) * mix(1.0, 0.3, deep) * mix(0.45, 1.0, lit);
  if (uWhat.w > 0.5 && cut < 0.5) {   // spun metal: the tool's lines run round, so each lamp draws a band across them and not a spot
    vec3 up = vec3(0.0, cos(uCam.x), sin(uCam.x)), t = normalize(cross(up, n) + 1e-4), h1 = normalize(uSun + v), h2 = normalize(vec3(0.86, 0.1, 0.3) + v); float k1 = dot(t, h1), k2 = dot(t, h2), line_ = 0.8 + 0.4 * noise(vec2(length(vP) * 34.0, 2.0));
    float band = pow(max(1.0 - k1 * k1, 0.0), 26.0) * 1.35 + pow(max(1.0 - k2 * k2, 0.0), 60.0) * 0.5; c = base * (0.1 + 0.32 * see + 0.22 * key + band * line_ * mix(1.0, 0.35, deep) * lit) + vec3(1.0, 0.96, 0.9) * band * band * 0.1 * lit; } else c += gloss * fres * see * (uWhat.z > 0.5 ? 0.7 : 1.5);
  c = c / (1.0 + max(max(c.r, max(c.g, c.b)) - 0.94, 0.0)); gl_FragColor = vec4(c, 1.0); }`;

// The outline as many small steps: smooth from one sharp corner to the next (a cubic through every point; a long straight side stays straight beside a tight curve).
function outline(points) {
  const runs = [[]]; points.forEach((p, i) => { runs[runs.length - 1].push(p); if (p[2] && i && i < points.length - 1) runs.push([p]); });
  const out = [];
  for (const run of runs) {
    if (run.length < 2) continue;
    // The direction at a point is that of its two sides, each counted by its length: the curve happens in the short one.
    const sides = run.slice(1).map((q, i) => [q[0] - run[i][0], q[1] - run[i][1]]), long = sides.map((d) => Math.hypot(...d) || 1e-4), line = [];
    const way = (i) => { const d = [0, 1].map((c) => (i ? sides[i - 1][c] * long[i - 1] : 0) + (i < sides.length ? sides[i][c] * long[i] : 0)), l = Math.hypot(...d) || 1; return d.map((c) => c / l); };
    for (let i = 0; i < sides.length; i++) for (let k = 0, n = run.length === 2 ? 1 : 12, m = way(i), w = way(i + 1); k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t; line.push([0, 1].map((c) => (2 * t3 - 3 * t2 + 1) * run[i][c] + (t3 - 2 * t2 + t) * m[c] * long[i] + (3 * t2 - 2 * t3) * run[i + 1][c] + (t3 - t2) * w[c] * long[i]));
    }
    line.push(run[run.length - 1].slice(0, 2)); line.forEach((p) => { p[0] = Math.max(0, p[0]); });
    line.forEach((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; out.push({ r: p[0], y: p[1], nr: (b[1] - a[1]) / l, ny: -(b[0] - a[0]) / l }); });
  }
  // A vessel opens upward and its drawing starts low; a lamp or a bell opens downward, and its drawing starts high, inside.
  const high = Math.max(...out.map((p) => p.y)), down = out[0].y > high * 0.4, top = out.reduce((m, p, i) => ((down ? p.y < out[m].y - 1e-6 : p.y > out[m].y + 1e-6) ? i : m), 0);
  out.forEach((p, i) => { p.in = (down ? i < top : i > top) ? 1 : 0; const w = Math.min(Math.abs(i - top), 1e3); p.turn = Math.max(0, 1 - w / 7); });
  return { line: out, top, down };
}
// Where a drawing crosses itself, there is no wall: a thin side needs one more point. Returns that place, or null.
function crossing(p) {
  const side = (a, b, c) => (b.r - a.r) * (c.y - a.y) - (b.y - a.y) * (c.r - a.r), n = p.length;
  for (let i = 0; i < n - 1; i++) for (let j = i + 2; j < n - 1; j++) if (side(p[i], p[i + 1], p[j]) * side(p[i], p[i + 1], p[j + 1]) < 0 && side(p[j], p[j + 1], p[i]) * side(p[j], p[j + 1], p[i + 1]) < 0) return p[i];
  return null;
}
// The cut face: the outline closed along the axis, in triangles.
function triangles(p) {
  const left = p.map((_, i) => i).filter((i) => { const q = p[(i + 1) % p.length]; return Math.hypot(p[i].r - q.r, p[i].y - q.y) > 1e-5; }), out = [];
  const cross = (a, b, c) => (p[b].r - p[a].r) * (p[c].y - p[a].y) - (p[b].y - p[a].y) * (p[c].r - p[a].r);
  const area = left.reduce((s, i, k) => { const j = left[(k + 1) % left.length]; return s + p[i].r * p[j].y - p[j].r * p[i].y; }, 0), way = Math.sign(area) || 1;
  for (let guard = left.length * left.length; left.length > 3 && guard > 0; guard--) {
    let done = false;
    for (let k = 0; k < left.length; k++) {
      const a = left[(k + left.length - 1) % left.length], b = left[k], c = left[(k + 1) % left.length]; if (cross(a, b, c) * way <= 1e-9) continue;
      if (left.some((q) => q !== a && q !== b && q !== c && cross(a, b, q) * way > 0 && cross(b, c, q) * way > 0 && cross(c, a, q) * way > 0)) continue;
      out.push(a, b, c); left.splice(k, 1); done = true; break;
    }
    if (!done) left.splice(0, 1);
  }
  return left.length === 3 ? out.concat(left) : out;
}
// What it holds, filled to the brim: the room inside, slice by slice.
const holds = ({ line, top, down }) => { let v = 0; if (down) return 0; for (let i = top; i < line.length - 1; i++) { const a = line[i], b = line[i + 1]; v += (Math.PI / 3) * (a.y - b.y) * (a.r * a.r + a.r * b.r + b.r * b.r); } return Math.max(0, v) / 1000; };

function drawn(el, shape, width, height) {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), add = (d, css) => { const n = document.createElementNS(NS, 'path'); n.setAttribute('d', d); n.setAttribute('style', css); n.setAttribute('vector-effect', 'non-scaling-stroke'); svg.append(n); }, { line, top, down } = shape, pt = (p, s) => `${(p.r * s).toFixed(2)} ${(height - p.y).toFixed(2)}`;
  svg.setAttribute('viewBox', `${-width * 0.56} ${-height * 0.06} ${width * 1.12} ${height * 1.12}`); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'ff-section'); const pen = 'fill:none;stroke:var(--ff-c2,currentColor);stroke-width:1.5';
  add(`M${line.map((p) => pt(p, -1)).join('L')}Z`, 'fill:var(--ff-c2,currentColor)'); add(`M${(down ? line.slice(top) : line.slice(0, top + 1)).map((p) => pt(p, 1)).join('L')}`, pen); add(`M0 0V${height}M${pt(line[top], -1)}H${line[top].r}`, pen); el.prepend(svg); return svg;
}

export default async function mount(el, o, { still }) {
  const points = o.profile; if (!Array.isArray(points) || points.length < 4 || points.flat().some((n) => !Number.isFinite(n))) throw new Error('needs opts.profile: at least four [from the axis, height] points in cm');
  const shape = outline(points), bad = crossing(shape.line); if (bad) throw new Error(`the wall crosses itself about ${bad.r.toFixed(1)} cm out and ${bad.y.toFixed(1)} cm up: give the drawing one more point on each side there`);
  const { line, top, down: opensDown } = shape, height = Math.max(...line.map((p) => p.y)), radius = Math.max(...line.map((p) => p.r)), foot = Math.max(...line.filter((p) => p.y < height * 0.06 + 0.05 && !p.in).map((p) => p.r), radius * 0.2), litres = holds(shape), mouth = line[top].r;
  const say = new Intl.NumberFormat(document.documentElement.lang || undefined, { maximumFractionDigits: 1 }), words = { height: `${say.format(height)} cm`, across: `${say.format(radius * 2)} cm`, holds: !litres ? '' : litres < 0.95 ? `${Math.round((litres * 1000) / 5) * 5} ml` : `${say.format(litres)} l` };
  for (const n of el.querySelectorAll('[data-ff-measure]')) if (words[n.dataset.ffMeasure]) n.textContent = words[n.dataset.ffMeasure];
  const label = el.querySelector('img[data-ff-wrap]'); if (label) { await imageReady(label); label.classList.add('ff-wrapped'); }
  const face = el.querySelector('[data-ff-face]') || el, what = ['glazed', 'bare', 'wood', 'metal'].map((k) => (k === (o.is || 'glazed') ? 1 : 0)), wide = rad(Math.min(300, Math.max(0, o.open ?? 95))), sun = [-0.52, 0.66, 0.54], tilt = rad(o.tilt ?? 17), at = o.at || [0.5, 0.52], wrap = o.wrap || [height * 0.2, height * 0.7], arc = rad(o.arc ?? 200);
  let yaw = rad(o.turn ?? -34), want = yaw, speed = 0, open = still ? wide : 0, openTo = open, hand = null, by = false; const picked = { from: null, to: null, t: 0 };

  const room = (s) => (s.w / (s.k || 1) < 620 ? o.narrowFill ?? o.fill ?? 0.78 : o.fill ?? 0.78);
  const setup = ({ gl, textureOf }) => {
    const p = program(gl, FRAG, VERT), u = (n) => gl.getUniformLocation(p, n), M = line.length, data = [], idx = [];
    for (let k = 0; k <= AROUND; k++) for (const q of line) data.push(k / AROUND, q.r, q.y, 0, q.nr, q.ny, q.in, q.turn);
    for (let k = 0; k < AROUND; k++) for (let i = 0; i < M - 1; i++) { const a = k * M + i, b = a + M; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const shell = idx.length, faces = triangles(line), base = data.length / 8; for (const side of [0, 1]) for (const q of line) data.push(side, q.r, q.y, 1, 0, 0, 0, 0); faces.forEach((i) => idx.push(base + i)); faces.forEach((i) => idx.push(base + M + i));
    const ground = data.length / 8, g = radius * 3.2; for (const [x, z] of [[-g, -g], [g, -g], [g, g], [-g, g]]) data.push(x, z, 0, 0, 0, 0, 0, 0); idx.push(ground, ground + 1, ground + 2, ground, ground + 2, ground + 3);
    const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    const L = Object.fromEntries(['uCam', 'uTurn', 'uBox', 'uAt', 'uOpen', 'uMid', 'uFlat', 'uBody', 'uSkin', 'uNext', 'uDip', 'uInk', 'uSun', 'uSunIn', 'uWhat', 'uRim', 'uWrapAt', 'uFoot', 'uSeed', 'uSpeck', 'uLine', 'uHas', 'uDown', 'uWrap'].map((n) => [n, u(n)])), way = gl.getAttribLocation(p, 'aWay'), tex = label ? textureOf(label).tex : null;
    return { draw({ state: s }) {
      const w = s.w, h = s.h, seen = height * Math.cos(tilt) + 2 * radius * Math.sin(tilt), k = Math.min((w * room(s)) / (2 * radius), (h * room(s)) / seen), size = Math.hypot(height, radius * 2), c = Math.cos(yaw), n = Math.sin(yaw), far = size * 5;
      const ct = Math.cos(tilt), st = Math.sin(tilt), lx = sun[0], ly = sun[1] * ct + sun[2] * st, lz = -sun[1] * st + sun[2] * ct;   // the lamp stays in the room, so in the thing's own terms it moves
      gl.useProgram(p); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(way); gl.vertexAttribPointer(way, 4, gl.FLOAT, false, 32, 16);
      gl.uniform4f(L.uCam, tilt, k, far, size); gl.uniform2f(L.uTurn, c, n); gl.uniform2f(L.uBox, w, h); gl.uniform2f(L.uAt, at[0], 1 - at[1]); gl.uniform1f(L.uOpen, open); gl.uniform1f(L.uMid, height / 2);
      gl.uniform3fv(L.uBody, s.body); gl.uniform3fv(L.uSkin, s.skin); gl.uniform3fv(L.uNext, s.next || s.skin); gl.uniform1f(L.uDip, s.dip || 0); gl.uniform3fv(L.uInk, s.ink); const sl = Math.hypot(...sun); gl.uniform3f(L.uSun, sun[0] / sl, sun[1] / sl, sun[2] / sl); gl.uniform3f(L.uSunIn, (lx * c + lz * n) / sl, ly / sl, (lz * c - lx * n) / sl);
      gl.uniform4f(L.uWhat, ...what); gl.uniform4f(L.uRim, line[top].y, mouth, radius, height); gl.uniform4f(L.uWrapAt, wrap[0], wrap[1], Math.PI + rad(o.face ?? 0), arc); gl.uniform2f(L.uFoot, foot, line[line.length - 1].y); gl.uniform1f(L.uSeed, o.seed ?? 7); gl.uniform1f(L.uSpeck, o.speckle ?? 0.5); gl.uniform1f(L.uLine, o.glaze ?? Math.min(2, height * 0.2)); gl.uniform1f(L.uHas, tex ? 1 : 0); gl.uniform1f(L.uDown, opensDown ? 1 : 0);
      if (tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(L.uWrap, 0); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.uniform1f(L.uFlat, 1); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, (idx.length - 6) * 2);
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.uniform1f(L.uFlat, 0); gl.drawElements(gl.TRIANGLES, open > 0.002 ? idx.length - 6 : shell, gl.UNSIGNED_SHORT, 0); gl.disable(gl.DEPTH_TEST); gl.disableVertexAttribArray(way);
    } };
  };
  let surface, sketch = null;
  try {
    surface = createSurface(face, { animate: false, pointer: false, still: false, attrs: { depth: true, antialias: true }, setup,
      onFrame({ dt, state }) {
        const v = surfaceValues(); state.body = v[0]; state.skin = v[1]; state.ink = v[2]; dipping(state, dt);
        if (still) { yaw = want; open = openTo; return; }
        if (!by) { want += speed * dt; speed *= Math.exp(-dt * 2.6); }
        yaw += (want - yaw) * (1 - Math.exp(-dt * 12)); open += (openTo - open) * (1 - Math.exp(-dt * 3.4)); if (Math.abs(openTo - open) < 0.02) open = openTo;   // shut is shut: no hairline stays
        if (Math.abs(want - yaw) > 0.002 || open !== openTo || Math.abs(speed) > 0.01 || (picked.to && picked.t < 1)) surface.wake(0.2);
      } });
  } catch (e) { sketch = drawn(face, shape, radius * 2, height); if (!/no WebGL|context was lost/.test(e.message)) throw e; return { measures: words, destroy() { sketch.remove(); label && label.classList.remove('ff-wrapped'); } }; }
  const colour = (css) => { surfaceValues(); return surfaceValues.read(css); };
  function surfaceValues() {   // the page's own colours, read again whenever it draws: a theme may have changed
    const cs = getComputedStyle(el), get = (n, d) => cs.getPropertyValue(n).trim() || d, probe = (surfaceValues.c ||= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }));
    const key = ['--ff-c3', '--ff-c4', '--ff-c2'].map((n) => get(n, '')).join(); if (key === surfaceValues.key) return surfaceValues.out;
    const read = surfaceValues.read = (css) => { probe.fillStyle = '#000'; probe.fillStyle = css; probe.fillRect(0, 0, 1, 1); const d = probe.getImageData(0, 0, 1, 1).data; return [d[0] / 255, d[1] / 255, d[2] / 255]; };
    surfaceValues.key = key; return (surfaceValues.out = [read(get('--ff-c3', '#b98a62')), read(get('--ff-c4', '#cfd6c4')), read(get('--ff-c2', '#1d1a17'))]);
  }
  // The chosen colour, over the page's own: glaze climbs, a stain or another metal changes as a whole.
  function dipping(state, dt) {
    const p = picked, main = what[2] || what[0] ? 'skin' : 'body'; if (p.from) state[main] = p.from; if (!p.to) { state.next = null; state.dip = 0; return; }
    p.t = still ? 1 : Math.min(1, p.t + dt / 1.5); const k = p.t * p.t * (3 - 2 * p.t); if (what[0]) { state.next = p.to; state.dip = k; } else state[main] = state[main].map((c, i) => c + (p.to[i] - c) * k);
    if (p.t >= 1) { p.from = p.to; p.to = null; }
  }
  const choose = (e) => { const i = e.target.closest('input[data-ff-skin]'); if (!i || !i.checked) return; const to = colour(i.dataset.ffSkin); if (picked.to) picked.from = picked.t > 0.5 ? picked.to : picked.from; picked.to = to; picked.t = 0; go(); };
  const go = () => (still ? surface.invalidate() : surface.wake(0.4)), turned = () => ((Math.round((want * 180) / Math.PI) % 360) + 360) % 360;
  const dial = Object.assign(document.createElement('input'), { type: 'range', min: 0, max: 359, step: 5, className: 'ff-lamp ff-dial' }); dial.value = turned(); dial.setAttribute('aria-label', o.says || 'Turn it'); dial.setAttribute('aria-valuetext', `${turned()}°`);
  const onDial = () => { speed = 0; const now = turned(), to = +dial.value; want += rad(((to - now + 540) % 360) - 180); dial.setAttribute('aria-valuetext', `${to}°`); go(); };
  const cut = el.querySelector('[data-ff-cut]'), setOpen = (on) => { openTo = on ? wide : 0; if (cut) cut.setAttribute('aria-pressed', String(on)); go(); }, onCut = () => { told = true; setOpen(openTo === 0); };
  let told = false;
  const down = (e) => { if (e.button || e.target.closest('a, button, input, label, figcaption')) return; hand = { id: e.pointerId, x: e.clientX, t: e.timeStamp, y: e.clientY, sure: e.pointerType === 'mouse' }; speed = 0; };
  const move = (e) => { if (!hand || e.pointerId !== hand.id) return; const dx = e.clientX - hand.x; if (!hand.sure) { if (Math.abs(e.clientY - hand.y) > Math.abs(dx)) { if (Math.abs(e.clientY - hand.y) > 8) hand = null; return; } if (Math.abs(dx) < 6) return; hand.sure = true; } if (!by) { by = true; face.setPointerCapture && face.setPointerCapture(hand.id); el.classList.add('is-turning'); } const add = (dx / Math.max(face.clientWidth, 1)) * 5.4, dt = Math.max(0.008, (e.timeStamp - hand.t) / 1000); want += add; speed = speed * 0.6 + (add / dt) * 0.4; hand.x = e.clientX; hand.t = e.timeStamp; go(); };
  const up = (e) => { if (!hand || e.pointerId !== hand.id) return; hand = null; by = false; el.classList.remove('is-turning'); speed = still || Math.abs(speed) < 0.4 ? 0 : Math.max(-7, Math.min(7, speed)); dial.value = turned(); dial.setAttribute('aria-valuetext', `${turned()}°`); go(); };
  face.addEventListener('pointerdown', down); face.addEventListener('pointermove', move); for (const n of ['pointerup', 'pointercancel']) face.addEventListener(n, up); dial.addEventListener('input', onDial); el.append(dial); el.addEventListener('change', choose); if (cut) { cut.addEventListener('click', onCut); cut.setAttribute('aria-pressed', String(still)); }
  const io = still || !wide ? null : new IntersectionObserver(([e]) => { if (e.isIntersecting && !told) { setOpen(true); io.disconnect(); } }, { rootMargin: '0px 0px -38% 0px', threshold: 0.25 }); if (io) io.observe(face);
  go();
  return { surface, measures: words, open: setOpen, destroy() {
    io && io.disconnect(); face.removeEventListener('pointerdown', down); face.removeEventListener('pointermove', move); for (const n of ['pointerup', 'pointercancel']) face.removeEventListener(n, up); dial.removeEventListener('input', onDial); dial.remove(); el.removeEventListener('change', choose); if (cut) { cut.removeEventListener('click', onCut); cut.removeAttribute('aria-pressed'); } el.classList.remove('is-turning'); label && label.classList.remove('ff-wrapped'); surface.destroy();
  } };
}
