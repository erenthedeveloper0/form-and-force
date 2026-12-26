// SPDX-License-Identifier: MIT
// coil: a set of pictures on a band that turns in the room. The band is a real
// one: near pictures are large and curve away to the sides, and between them
// one sees through to the backs of the ones on the far side. The hand turns
// it, throws it, and it comes to rest with a picture square in front.
//   <section data-ff="coil" data-ff-opts='{"way":"coil"}'>
//     <ul><li><a href="…"><img src="a.webp" alt="…"><span>Title, year</span></a></li> … </ul>
//   </section>
// way: coil     the band goes round and down without an end, a spiral of pictures
//      ring     one turn of it, seen a little from above
//      hollow   the visitor stands inside, the pictures all round
// The list stays the content. While the band is live the caption of the picture in front shows (li.is-front), a click on a
// picture follows its link, and a link that gets the focus turns its picture to the front. Without WebGL or motion the
// list is a row that scrolls sideways.
// Five to sixteen pictures, all shown in one shape (ratio), from your own origin or one that allows CORS.
// opts: way ("coil" | "ring" | "hollow"), ratio (width / height of a picture, 0.8), size (1), round (corner, share of the width, 0.03),
//       turn (pictures in one turn, 8; ring 7; hollow 10), open (room between two turns of the coil, share of a picture's height, 0.42), drift (pictures a second it turns by itself, 0), by ("hand" | "scroll": the
//       page's scroll turns it as it passes, and the hand still can), passes (how many pictures one pass of the scroll turns, 6), tilt (rad).
import { HEAD, createSurface, imageReady, rgb } from './gl.js';
export const meta = { near: true };

const FRAG = HEAD + `
uniform sampler2D uAtlas; uniform vec4 uGrid; uniform vec3 uGround; uniform vec4 uTile; uniform float uD, uF, uTilt, uAt, uPitch, uInside, uPull, uOver, uOverOn, uCount;
vec4 look(vec3 p, vec3 rd, float t, float back){
  float th = uInside > 0.5 ? atan(p.x, -p.z) : atan(p.x, p.z), A = uTile.x, k = 0.0, y = p.y;
  if (uPitch > 0.0) { k = floor(-p.y / uPitch - th / 6.2831853 + 0.5); y = p.y + uPitch * (th / 6.2831853 + k); }
  float s = (th + 6.2831853 * k) / A + uAt, i = floor(s), x = (s - i - 0.5) * A;
  float hw = uTile.y, hh = uTile.z * (1.0 - 0.16 * uPull), r = uTile.w, face = abs(dot(normalize(vec3(p.x, 0.0, p.z)), rd)), px = t / uF;
  vec2 q = abs(vec2(x, y)) - vec2(hw, hh) + r;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r, aa = px / max(face, 0.12), a = smoothstep(aa * 0.6, -aa * 0.6, d);
  if (a <= 0.0) return vec4(0.0);
  float n = mod(i, uCount), col_ = mod(n, uGrid.x), row = floor(n / uGrid.x);
  vec2 uv = vec2(x / hw, y / (uTile.z * (1.0 - 0.16 * uPull))) * 0.5 + 0.5;
  uv = (vec2(col_, uGrid.y - 1.0 - row) + clamp(uv, 0.004, 0.996)) * uGrid.zw;
  vec3 c = texture2D(uAtlas, uv).rgb;
  float lit = uInside > 0.5 ? smoothstep(-0.35, 0.75, cos(th)) : smoothstep(0.0, 0.85, face);
  float me = 1.0 - step(0.5, abs(n - uOver));
  c = mix(uGround, c, mix(0.3, 1.0, lit) * (1.0 - 0.45 * uOverOn * (1.0 - me)));
  if (back > 0.5) c = mix(uGround, vec3(dot(c, vec3(0.3, 0.6, 0.1))), 0.2 + 0.14 * lit);
  return vec4(c * a, a);
}
void main(){
  vec2 f = (gl_FragCoord.xy - 0.5 * uRes) / uF;
  float D = uD * (1.0 + 0.12 * uPull), c = cos(uTilt), s = sin(uTilt);
  vec3 ro = vec3(0.0, 0.0, D), rd = normalize(vec3(f, -1.0));
  ro.yz = vec2(c * ro.y + s * ro.z, -s * ro.y + c * ro.z); rd.yz = vec2(c * rd.y + s * rd.z, -s * rd.y + c * rd.z);
  float a = dot(rd.xz, rd.xz), b = dot(ro.xz, rd.xz), q = b * b - a * (dot(ro.xz, ro.xz) - 1.0);
  if (q < 0.0) { gl_FragColor = vec4(0.0); return; }
  q = sqrt(q); float t0 = (-b - q) / a, t1 = (-b + q) / a;
  vec4 near = uInside > 0.5 || t0 < 0.0 ? vec4(0.0) : look(ro + rd * t0, rd, t0, 0.0);
  vec4 far = near.a > 0.995 || t1 < 0.0 ? vec4(0.0) : look(ro + rd * t1, rd, t1, 1.0 - uInside);
  gl_FragColor = near + far * (1.0 - near.a);
}`;
const TAU = Math.PI * 2, mod = (a, n) => ((a % n) + n) % n;

export default async function mount(el, o, { whileSeen }) {
  const list = el.querySelector('ul, ol'), items = list ? [...list.children].filter((li) => li.querySelector('img')) : [];
  if (items.length < 3) throw new Error('needs a list of at least three pictures');
  const imgs = await Promise.all(items.map((li) => imageReady(li.querySelector('img')))), N = imgs.length;
  const way = ['ring', 'hollow'].includes(o.way) ? o.way : 'coil', inside = way === 'hollow', ratio = o.ratio ?? 0.8, turn = Math.max(3, o.turn ?? (inside ? 10 : way === 'ring' ? 7 : 8));
  // Every picture cut to the one shape, side by side on one sheet.
  const cols = Math.ceil(Math.sqrt(N / ratio * 0.8)), rows = Math.ceil(N / cols), cell = Math.min(640, Math.floor(2048 / Math.max(cols * ratio, rows)));
  const atlas = Object.assign(document.createElement('canvas'), { width: Math.round(cols * cell * ratio), height: rows * cell }), x = atlas.getContext('2d'), cw = atlas.width / cols;
  imgs.forEach((im, i) => { const k = Math.max(cw / im.naturalWidth, cell / im.naturalHeight), w = cw / k, h = cell / k; x.drawImage(im, (im.naturalWidth - w) / 2, (im.naturalHeight - h) / 2, w, h, (i % cols) * cw, Math.floor(i / cols) * cell, cw, cell); });

  const A = TAU / turn, gap = (way === 'coil' ? 0.1 : 0.06) * A, hw = (A - gap) / 2, hh = hw / ratio, pitch = way === 'coil' ? 2 * hh * (1 + (o.open ?? 0.42)) : 0, D = inside ? 0.25 : 3.1, tilt = o.tilt ?? (way === 'ring' ? 0.3 : way === 'coil' ? 0.12 : 0);
  const layer = Object.assign(document.createElement('div'), { className: 'ff-coil-layer' }); el.prepend(layer);
  const ground = (() => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/, 0\)|transparent/.test(c)) return rgb(c); } return [1, 1, 1]; })();
  const focal = (w, h) => (inside ? 0.6 * h * (1 + D) / (2 * hh) : Math.min(w * 0.42, h * (way === 'coil' ? 0.5 : 0.52)) * Math.sqrt(D * D - 1)) * (o.size ?? 1);
  let surface = null, dead = false;
  surface = createSurface(layer, {
    frag: FRAG, animate: false, pointer: false, textures: { uAtlas: atlas },
    uniforms: { uGrid: [cols, rows, 1 / cols, 1 / rows], uGround: ground, uTile: [A, hw, hh, (o.round ?? 0.03) * hw * 2], uD: D, uTilt: tilt, uF: 500, uAt: 0.5, uPitch: pitch, uInside: inside ? 1 : 0, uPull: 0, uOver: -9, uOverOn: 0, uCount: N },
    setup({ gl, textureOf }) { gl.bindTexture(gl.TEXTURE_2D, textureOf(atlas).tex); if (gl.texImage3D) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } return {}; },
    onFrame: (f) => frame(f),
  });
  el.classList.add('is-live', `is-${way}`);

  // Where it is, where it is going, how fast: in pictures. 0.5 is the first picture square in front.
  const S = { at: 0.5, to: 0.5, v: 0, free: false, held: false, scroll: 0, pull: 0, over: -9, on: 0, seen: false, front: -1 };
  const perPx = () => 1 / (hw * 2 * focal(layer.clientWidth, layer.clientHeight) / (inside ? 1 + D : D - 1));
  const rest = (v) => Math.round(v - 0.5) + 0.5;
  const front = () => { const i = mod(Math.floor(S.at + S.scroll), N); if (i === S.front) return; S.front = i; items.forEach((li, k) => li.classList.toggle('is-front', k === i)); };
  function frame({ dt, set, state }) {
    if (!surface) { set('uF', focal(state.w, state.h)); return; }
    const before = S.at + S.scroll;
    if (o.by === 'scroll') S.scroll = (state.scroll - 0.5) * (o.passes ?? 6);
    if (S.held) S.at += (S.to - S.at) * (1 - Math.exp(-dt * 22));
    else if (S.free) {                      // thrown: it runs down, and the last of its way takes it to the nearest picture
      S.v *= Math.exp(-dt * 2.1); S.at += S.v * dt;
      if (Math.abs(S.v) < 0.55) { S.free = false; S.to = rest(S.at + S.v * 0.35 + (o.by === 'scroll' ? S.scroll : 0)) - (o.by === 'scroll' ? S.scroll : 0); }
    } else { if (o.drift && S.seen && S.over < 0 && !el.contains(document.activeElement)) { S.to += o.drift * dt; } S.at += (S.to - S.at) * (1 - Math.exp(-dt * 5.2)); }
    const speed = Math.abs(S.at + S.scroll - before) / Math.max(dt, 0.004);
    S.pull += (Math.min(1, speed / 7) - S.pull) * (1 - Math.exp(-dt * 7)); S.on += ((S.over >= 0 && !S.held ? 1 : 0) - S.on) * (1 - Math.exp(-dt * 9));
    set('uAt', mod(S.at + S.scroll, N * turn)); set('uPull', S.pull); set('uOverOn', S.on); set('uF', focal(state.w, state.h)); if (S.over >= 0) set('uOver', S.over);
    front();
    if (S.free || S.held || S.pull > 0.002 || Math.abs(S.to - S.at) > 0.0008 || (S.on > 0.002 && S.on < 0.998) || (o.drift && S.seen)) surface.wake(0.1);
  }
  // Which picture is under a point: the same ray the shader sends.
  const pick = (e) => {
    const r = layer.getBoundingClientRect(), F = focal(r.width, r.height), fx = (e.clientX - r.left - r.width / 2) / F, fy = -(e.clientY - r.top - r.height / 2) / F, l = Math.hypot(fx, fy, 1), c = Math.cos(tilt), s = Math.sin(tilt);
    const rd = [fx / l, (c * fy - s) / l, (-s * fy - c) / l], ro = [0, s * D, c * D], a = rd[0] ** 2 + rd[2] ** 2, b = ro[2] * rd[2], q = b * b - a * (ro[2] ** 2 - 1); if (q < 0) return -1;
    const t = (-b + (inside ? 1 : -1) * Math.sqrt(q)) / a, p = ro.map((v, i) => v + rd[i] * t), th = inside ? Math.atan2(p[0], -p[2]) : Math.atan2(p[0], p[2]);
    const k = pitch ? Math.floor(-p[1] / pitch - th / TAU + 0.5) : 0, y = pitch ? p[1] + pitch * (th / TAU + k) : p[1], u = (th + TAU * k) / A + S.at + S.scroll, X = (u - Math.floor(u) - 0.5) * A;
    return Math.abs(X) < hw && Math.abs(y) < hh ? mod(Math.floor(u), N) : -1;
  };
  let from = null;
  const down = (e) => { if (e.button) return; S.held = true; S.free = false; S.to = S.at; from = { x: e.clientX, to: S.to, far: 0, t: performance.now(), lx: e.clientX, v: 0, id: e.pointerId }; surface.wake(0.2); };
  const move = (e) => {
    if (!from) { if (e.pointerType === 'mouse') { const i = pick(e); if (i !== S.over) { S.over = i; layer.style.cursor = i < 0 ? '' : 'pointer'; surface.wake(0.6); } } return; }
    const now = performance.now(), d = (e.clientX - from.x) * perPx(); from.far = Math.max(from.far, Math.abs(e.clientX - from.x));
    if (from.far > 5 && !layer.hasPointerCapture(from.id)) { try { layer.setPointerCapture(from.id); } catch { /* the finger has gone */ } layer.classList.add('is-held'); }
    const dt = Math.max(8, now - from.t) / 1000; from.v += ((-(e.clientX - from.lx) * perPx()) / dt - from.v) * 0.45; from.t = now; from.lx = e.clientX;
    S.to = from.to - d; surface.wake(0.2);
  };
  const up = (e) => {
    if (!from) return; const f = from; from = null; S.held = false; layer.classList.remove('is-held');
    if (f.far <= 5 && e.type === 'pointerup') { const i = pick(e), a = i >= 0 && items[i].querySelector('a[href]'); S.to = S.at; if (a) a.click(); else go(i); return; }
    S.v = performance.now() - f.t > 90 ? 0 : Math.max(-14, Math.min(14, f.v)); S.free = true; surface.wake(0.3);
  };
  const out = () => { if (!from) { S.over = -9; surface.wake(0.6); } };
  const go = (i) => { if (i < 0) return; const base = S.at + S.scroll, off = mod(i + 0.5 - base + N / 2, N) - N / 2; S.free = false; S.to = S.at + off; surface.wake(1); };
  const onFocus = (e) => { const i = items.findIndex((li) => li.contains(e.target)); if (i >= 0) go(i); };
  const onKey = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = mod(S.front + d, N), a = items[i].querySelector('a, button'); if (a) a.focus({ preventScroll: true }); go(i); };
  layer.addEventListener('pointerdown', down); layer.addEventListener('pointermove', move); layer.addEventListener('pointerup', up); layer.addEventListener('pointercancel', up); layer.addEventListener('pointerleave', out);
  list.addEventListener('focusin', onFocus); list.addEventListener('keydown', onKey);
  const onScroll = () => surface.wake(0.25); if (o.by === 'scroll') addEventListener('scroll', onScroll, { passive: true });
  const unwatch = whileSeen(el, (v) => { S.seen = v; if (v) surface.wake(0.2); });
  let btn = null, kept = o.drift;
  if (o.drift) { btn = Object.assign(document.createElement('button'), { type: 'button', className: 'ff-pause', textContent: 'Pause' }); btn.addEventListener('click', () => { o.drift = o.drift ? 0 : kept; btn.textContent = o.drift ? 'Pause' : 'Play'; surface.wake(0.2); }); el.append(btn); }
  surface.wake(0.3);
  return {
    surface, go, get front() { return S.front; },
    destroy() {
      if (dead) return; dead = true; unwatch(); removeEventListener('scroll', onScroll); list.removeEventListener('focusin', onFocus); list.removeEventListener('keydown', onKey);
      btn && btn.remove(); surface.destroy(); layer.remove(); el.classList.remove('is-live', `is-${way}`); items.forEach((li) => li.classList.remove('is-front')); o.drift = kept;
    },
  };
}
