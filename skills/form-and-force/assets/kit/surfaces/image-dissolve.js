// SPDX-License-Identifier: MIT
// image-dissolve: one frame that passes between pictures through a material
// instead of a cross-fade. The change has a grain of its own:
//   noise   one picture is eaten by the next along a torn, uneven edge
//   melt    columns of the picture run down at their own speeds
//   blades  the picture turns over in slats, like a departure board
//   ripple  a ring spreads from the pointer (or the middle) and leaves the next picture behind it
//   warp    the two pictures bend into each other by their own light and dark
//   tone    the picture cuts its own mask: its shadows change first, its highlights last
// Controlled from the page: any element with data-ff-show="<n>" shows picture n
// while hovered or focused (a project list beside the frame), or el.ffPart.show(n).
// With opts.interval it advances by itself and carries a pause button. With
// opts.scroll the reader's scroll moves through the whole set, one into the next.
//   <figure data-ff="image-dissolve" id="work-frame"><img src="a.webp" alt="…"><img src="b.webp" alt="…">…</figure>
//   <a data-ff-show="1" data-ff-for="work-frame" href="…">Project B</a>
// opts: mode (noise), duration (s, 0.9), edge (0.12), scale (noise size, 2.5), interval (s, off),
//       scroll (a selector of the section whose scroll drives it, or true for the frame's own pass).
// Without WebGL the images cross-fade with CSS (ff-kit.css). Same-origin or CORS images.
import { createSurface, COVER, HEAD, NOISE, imageReady, tween } from './gl.js';
export const meta = { runsStill: true, near: true };

const MODES = ['noise', 'melt', 'blades', 'ripple', 'warp', 'tone'];
const FRAG = HEAD + NOISE + COVER + `
uniform sampler2D uA, uB; uniform vec2 uASize, uBSize, uFrom; uniform float uP, uEdge, uNoise, uMode;
vec3 A(vec2 uv){ return texture2D(uA, cover(uv, uASize, uRes)).rgb; }
vec3 B(vec2 uv){ return texture2D(uB, cover(uv, uBSize, uRes)).rgb; }
float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
void main(){
  vec3 col;
  if (uMode < 0.5) {
    float n = fbm(vUv * uNoise + uSeed);
    float p = uP * (1.0 + 2.0 * uEdge) - uEdge;
    float m = smoothstep(p - uEdge, p + uEdge, n);
    vec2 push = (vUv - 0.5) * 0.06;
    col = mix(B(vUv - push * m * (1.0 - uP)), A(vUv + push * (1.0 - m) * uP), m);
  } else if (uMode < 1.5) {
    float lane = noise(vec2(vUv.x * uNoise * 9.0, uSeed)) * 0.65 + noise(vec2(vUv.x * uNoise * 31.0, uSeed + 4.0)) * 0.35;
    float run = clamp(uP * 1.9 - lane * 0.9, 0.0, 1.0);
    run *= run;
    float y = vUv.y + run;                                   // the old picture's column, fallen by run
    float lit = smoothstep(0.0, 0.06, y - 1.0);
    vec3 a = A(vec2(vUv.x + (noise(vec2(vUv.x * 60.0, vUv.y * 4.0)) - 0.5) * 0.01 * run, min(y, 1.0)));
    col = mix(a * (1.0 - 0.25 * smoothstep(0.9, 1.0, y) * step(0.001, run)), B(vUv), lit);
  } else if (uMode < 2.5) {
    float n = 9.0, i = floor(vUv.x * n), f = fract(vUv.x * n);
    float t = clamp(uP * 1.7 - (i / n) * 0.7, 0.0, 1.0);
    float turn = cos(t * 3.14159265);                        // 1 facing, 0 edge on, -1 turned
    float x = (f - 0.5) / max(abs(turn), 0.001) + 0.5;
    vec2 uv = vec2((i + clamp(x, 0.0, 1.0)) / n, (vUv.y - 0.5) * (1.0 + 0.06 * (1.0 - abs(turn)) * (f - 0.5)) + 0.5);
    float on = step(0.0, x) * step(x, 1.0);
    col = (turn > 0.0 ? A(uv) : B(uv)) * (0.45 + 0.55 * abs(turn));
    col = mix(uC1, col, on);
  } else if (uMode < 3.5) {
    vec2 asp = vec2(uRes.x / uRes.y, 1.0);
    vec2 d = (vUv - uFrom) * asp; float r = length(d), far = length(max(uFrom, 1.0 - uFrom) * asp) + 0.2;
    float front = uP * far * 1.15, w = r - front;
    float ring = exp(-w * w * 90.0) * (1.0 - uP) * smoothstep(0.0, 0.08, uP);
    vec2 off = normalize(d + 1e-4) * sin(w * 42.0) * ring * 0.045;
    col = mix(B(vUv - off), A(vUv + off), smoothstep(-0.015, 0.015, w)) + ring * 0.05;
  } else if (uMode > 4.5) {
    vec2 q = vec2(0.012, 0.012 * uRes.x / uRes.y);          // the tone of the place, not of the pixel
    float t = (lum(A(vUv)) + lum(A(vUv + vec2(q.x, 0.0))) + lum(A(vUv - vec2(q.x, 0.0))) + lum(A(vUv + vec2(0.0, q.y))) + lum(A(vUv - vec2(0.0, q.y)))) * 0.2;
    float order = smoothstep(0.03, 0.85, t) * 0.74 + mix(vUv.x, 1.0 - vUv.x, step(0.5, uFrom.x)) * 0.26;
    float e = uEdge * 0.5, p = uP * (1.0 + 2.0 * e) - e, m = smoothstep(p - e, p + e, order);
    col = mix(B((vUv - 0.5) * (1.0 - 0.04 * (1.0 - uP)) + 0.5), A(vUv), m) + exp(-pow((order - p) / (e * 0.5), 2.0)) * 0.16 * step(0.002, uP) * step(uP, 0.998);
  } else {
    vec3 a0 = A(vUv), b0 = B(vUv);
    vec2 da = (vec2(lum(b0), lum(b0.gbr)) - 0.5) * uP * 0.35, db = (vec2(lum(a0), lum(a0.gbr)) - 0.5) * (1.0 - uP) * 0.35;
    col = mix(A(vUv + da), B(vUv + db), smoothstep(0.25, 0.75, uP));
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export default async function mount(el, o, { still, whileSeen }) {
  const imgs = [...el.querySelectorAll(':scope > img')];
  if (imgs.length < 2) throw new Error('needs two or more <img> children');
  let cur = 0, run = null, timer = 0, paused = false, seen = false, unwatch = null;
  const cssShow = (i) => imgs.forEach((im, k) => im.classList.toggle('is-on', k === i));
  cssShow(0);
  let s = null;
  if (!still) {
    imgs.forEach((i) => { i.loading = 'eager'; });
    await Promise.all(imgs.map(imageReady));
    try {
      s = createSurface(el, { frag: FRAG, animate: false, textures: { uA: imgs[0], uB: imgs[1] }, uniforms: { uP: 0, uEdge: o.edge ?? 0.12, uNoise: o.scale ?? 2.5, uMode: Math.max(0, MODES.indexOf(o.mode)), uFrom: [0.5, 0.5] } });
    } catch (e) { s = null; console.warn('image-dissolve: CSS cross-fade, ' + e.message); }
  }
  const put = (a, b, p) => { s.set('uP', p); s.texture('uA', imgs[a]); s.texture('uB', imgs[b]); s.invalidate(); };
  const show = (i) => {
    i = ((i % imgs.length) + imgs.length) % imgs.length;
    if (i === cur) return;
    const from = cur; cur = i;
    cssShow(i);
    if (!s) return;
    run && run.cancel();
    if (s.state.onTarget) s.set('uFrom', [s.state.px, s.state.py]);
    put(from, i, 0);      // progress goes back to 0 before the new picture is bound, so it never flashes whole
    run = tween(0, 1, o.duration ?? 0.9, (p) => { s.set('uP', p); s.invalidate(); });
  };
  // Scrubbed: the whole set is one long change, and the reader's scroll is where it stands.
  let onScroll = null;
  if (o.scroll) {
    const track = typeof o.scroll === 'string' ? document.querySelector(o.scroll) || el : el;
    onScroll = () => {
      const r = track.getBoundingClientRect(), tall = r.height > innerHeight * 1.2;
      const p = Math.min(1, Math.max(0, tall ? -r.top / (r.height - innerHeight) : (innerHeight * 0.8 - r.top) / (innerHeight * 0.6 + r.height)));
      const at = p * (imgs.length - 1), i = Math.min(imgs.length - 2, Math.floor(at)), k = at - i;
      const near = k < 0.5 ? i : i + 1;
      if (near !== cur) { cur = near; cssShow(near); }
      if (s) put(i, i + 1, k * k * (3 - 2 * k));    // rests on each picture
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  const links = el.id ? [...document.querySelectorAll(`[data-ff-show][data-ff-for="${CSS.escape(el.id)}"]`)] : [];
  const onShow = (e) => show(+e.currentTarget.dataset.ffShow);
  links.forEach((a) => { a.addEventListener('pointerenter', onShow); a.addEventListener('focus', onShow); });
  let btn = null;
  if (o.interval && !still && !o.scroll) {
    // Counts only while the frame is on screen, the reader has not pressed Pause and the page's motion is not paused.
    const plan = () => { clearTimeout(timer); timer = seen && !paused ? setTimeout(() => { if (!document.hidden) show(cur + 1); plan(); }, o.interval * 1000) : 0; };
    unwatch = whileSeen(el, (v) => { seen = v; plan(); });
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'ff-marquee-pause'; btn.textContent = 'Pause';
    btn.addEventListener('click', () => { paused = !paused; btn.textContent = paused ? 'Play' : 'Pause'; plan(); });
    el.append(btn);
  }
  return {
    show,
    get surface() { return s; },
    destroy() {
      unwatch && unwatch(); clearTimeout(timer); run && run.cancel(); s && s.destroy(); btn && btn.remove();
      if (onScroll) removeEventListener('scroll', onScroll);
      links.forEach((a) => { a.removeEventListener('pointerenter', onShow); a.removeEventListener('focus', onShow); });
      imgs.forEach((im) => im.classList.remove('is-on'));
    },
  };
}
