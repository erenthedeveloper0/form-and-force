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
import { COVER, HEAD, NOISE, createSurface, drawing, imageReady, rgb, textLines, tween } from './gl.js';
export const meta = { near: true };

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

export default async function mount(el, o, { tokens, whileSeen, narrow }) {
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
