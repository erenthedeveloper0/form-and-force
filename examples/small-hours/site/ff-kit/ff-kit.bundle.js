/* Form & Force kit, bundled by kit.mjs for: flow-round. SPDX-License-Identifier: MIT */
(function () {
'use strict';
const __ffSrc = (document.currentScript && document.currentScript.src) || location.href;
const __ffParts = (globalThis.__ffParts = globalThis.__ffParts || {});
const __stage = (function () {
// SPDX-License-Identifier: MIT
// stage.js: what every held scene shares. Not a part: parts import it, and
// kit.mjs copies and bundles it with them.
//
// hold(el, lib, { length, minWidth, minHeight, scrub, enter, measure, update, leave })
// pins the host for `length` screens of scroll and calls update(p, ctx) with
// p from 0 to 1. ctx is { el, W, H }, the host's own size.
// - enter(ctx)   once, before the first measure: build what only the live scene has.
// - measure(ctx) after enter, on every refresh and once the fonts are in: read
//   boxes here and nowhere else. Coordinates are the host's (box(ctx, node)),
//   because the host may be far below the fold when this runs.
// - update(p)    writes transforms, opacity and clip-path; it reads no layout.
// - leave(ctx)   puts every inline style back. The host at rest is the finished
//   composition: the page's own CSS, which is also what reduced motion, a small
//   screen and a page without script show.
// The host has the class is-live while it is held.
//
// Adapted from Taste Skill 2.6 (MIT, Copyright (c) 2026 Leonxlnx), assets/scenes/lib.js at
// bada7b70eb0c: the measure/update/rest contract, seg() and the ease set. The pin, the
// scrub and the clean-up are ScrollTrigger's here, so a scene keeps to the loader's
// order, its pause and its destroy. catalog.json ("origins") has the record; the licence is licenses/taste-skill.txt.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = {
  linear: (t) => t,
  in2: (t) => t * t,
  out2: (t) => 1 - (1 - t) * (1 - t),
  out: (t) => 1 - Math.pow(1 - t, 3),
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
};
// The part of the scene from a to b, as 0..1.
const seg = (p, a, b, e = ease.linear) => e(clamp((p - a) / (b - a)));
// A node's box in the host's coordinates.
function box(ctx, node) {
  const h = ctx.el.getBoundingClientRect(), r = node.getBoundingClientRect();
  return { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height, cx: r.left - h.left + r.width / 2, cy: r.top - h.top + r.height / 2 };
}
// The font of an element as a canvas takes it. A canvas knows a width only by its name, so the nearest one is written down.
const WIDTHS = [['ultra-condensed', 50], ['extra-condensed', 62.5], ['condensed', 75], ['semi-condensed', 87.5], ['normal', 100], ['semi-expanded', 112.5], ['expanded', 125], ['extra-expanded', 150], ['ultra-expanded', 200]];
const canvasFont = (cs, px = parseFloat(cs.fontSize)) => { const w = parseFloat(cs.fontStretch) || 100, name = WIDTHS.reduce((a, b) => (Math.abs(b[1] - w) < Math.abs(a[1] - w) ? b : a))[0]; return `${cs.fontStyle} ${cs.fontWeight} ${name} ${px}px ${cs.fontFamily}`; };
// Opacity that also leaves the accessibility tree and the pointer's way at nothing.
function show(node, k) {
  if (!node) return;
  node.style.opacity = k.toFixed(3);
  node.style.visibility = k <= 0.001 ? 'hidden' : 'visible';
}
const wipe = (...nodes) => { for (const n of nodes.flat()) if (n) n.style.cssText = ''; };
// The words of a heading as spans; the sentence stays whole for a screen reader. Returns the way back.
function words(node, { chars = false } = {}) {
  const html = node.innerHTML, label = node.getAttribute('aria-label');
  const text = node.textContent.replace(/\s+/g, ' ').trim(), out = [];
  node.setAttribute('aria-label', text);
  node.replaceChildren(...text.split(' ').flatMap((w, i) => {
    const s = document.createElement('span');
    s.className = 'ff-word'; s.setAttribute('aria-hidden', 'true');
    if (chars) for (const ch of w) { const c = document.createElement('span'); c.className = 'ff-char'; c.textContent = ch; s.append(c); out.push(c); }
    else { s.textContent = w; out.push(s); }
    return i ? [' ', s] : [s];
  }));
  return { parts: out, undo() { node.innerHTML = html; if (label === null) node.removeAttribute('aria-label'); else node.setAttribute('aria-label', label); } };
}
// The largest size at which a line keeps to a width, in px.
function fit(node, width, min, max) {
  node.style.whiteSpace = 'nowrap'; node.style.width = 'max-content'; node.style.fontSize = `${max}px`;
  const size = clamp(Math.floor((max * width) / Math.max(1, node.getBoundingClientRect().width)), min, max);
  node.style.fontSize = `${size}px`; node.style.width = '';
  return size;
}

function hold(el, { gsap }, spec) {
  const mm = gsap.matchMedia();
  const q = `(min-width: ${spec.minWidth || 0}px) and (min-height: ${spec.minHeight ?? 420}px) and (prefers-reduced-motion: no-preference)`;
  mm.add(q, () => {
    const ctx = { el, W: 0, H: 0 }, at = { p: 0 };
    let gone = false;
    el.classList.add('is-live');
    spec.enter && spec.enter(ctx);
    const measure = () => {
      if (gone) return;
      ctx.W = el.clientWidth; ctx.H = el.clientHeight;
      spec.measure && spec.measure(ctx);
      spec.update(at.p, ctx);
    };
    gsap.timeline({
      scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${innerHeight * (spec.length ?? 1.6)}`, pin: true, scrub: spec.scrub ?? 0.45, anticipatePin: 1, invalidateOnRefresh: true, onRefresh: measure },
    }).to(at, { p: 1, duration: 1, ease: 'none', onUpdate: () => spec.update(at.p, ctx) });
    measure();
    document.fonts && document.fonts.status !== 'loaded' && document.fonts.ready.then(measure);
    return () => { gone = true; spec.leave && spec.leave(ctx); el.classList.remove('is-live'); };
  });
  return { destroy() { mm.revert(); } };
}

return { clamp, lerp, ease, seg, box, canvasFont, show, wipe, words, fit, hold };
})();
const __outline = (function () {
// SPDX-License-Identifier: MIT
// outline.js: reads the outline of a cut-out picture at any angle, and sets words round it. Not a part: flow-round uses it,
// and it is here to be taken by a scene of your own.

// outline(w, h, degrees) answers for a picture w by h, turned round its middle: row(y0, y1) gives how far it reaches left and
// right of that middle between two heights, or null where it is not. Read from a small drawing, so it costs a fraction of a ms.
async function imageOutline(img, n = 128) {
  if (!img.complete) await new Promise((r, no) => { img.loading = 'eager'; img.addEventListener('load', r, { once: true }); img.addEventListener('error', () => no(new Error('the cut-out did not load')), { once: true }); });
  if (img.decode) await img.decode().catch(() => null);
  const c = Object.assign(document.createElement('canvas'), { width: n, height: n }).getContext('2d', { willReadFrequently: true }), lo = new Float32Array(n), hi = new Float32Array(n);
  let key = '', q = 1;
  return (w, h, degrees) => {
    const now = `${w}|${h}|${Math.round(degrees * 2)}`;
    if (now !== key) {
      key = now; q = n / Math.max(1, Math.hypot(w, h));
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, n); c.translate(n / 2, n / 2); c.rotate((degrees * Math.PI) / 180); c.scale(q, q); c.drawImage(img, -w / 2, -h / 2, w, h);
      let d; try { d = c.getImageData(0, 0, n, n).data; } catch { throw new Error('the cut-out is on another origin that does not allow its pixels to be read'); }
      for (let y = 0; y < n; y++) { let a = -1, b = -1; for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 90) { if (a < 0) a = x; b = x; } lo[y] = a; hi[y] = b; }
    }
    return (y0, y1) => {
      let a = Infinity, b = -Infinity;
      for (let y = Math.max(0, Math.floor(y0 * q + n / 2)); y <= Math.min(n - 1, Math.ceil(y1 * q + n / 2)); y++) if (lo[y] >= 0) { a = Math.min(a, lo[y]); b = Math.max(b, hi[y]); }
      return b < 0 ? null : [(a - n / 2) / q, (b + 1 - n / 2) / q];
    };
  };
}

// Sets the words in a block W wide round what row() says is in the way; at is its middle. Lines are pooled spans in layer.
// Returns the height it took. Both sides are set flush, so that the outline is drawn by the edges of the lines.
function setLines(layer, words, face, W, H, row, at, gap) {
  const c = (setLines.c ||= document.createElement('canvas').getContext('2d')); c.font = face.css; if ('letterSpacing' in c) c.letterSpacing = `${face.spacing}px`;
  const key = `${face.css}|${face.spacing}`; if (layer.__key !== key) { layer.__key = key; layer.__w = words.map((w) => c.measureText(w).width); layer.__sp = c.measureText(' ').width; layer.style.font = face.css; layer.style.lineHeight = `${face.line}px`; layer.style.letterSpacing = `${face.spacing}px`; }
  const w = layer.__w, sp = layer.__sp, pool = (layer.__pool ||= []), least = Math.max(face.size * 4.4, W * 0.2);
  let i = 0, y = 0, used = 0;
  while (i < words.length && y < H * 3) {
    const r = row(y - at.y - gap * 0.4, y + face.line - at.y + gap * 0.4), l = r ? at.x + r[0] - gap : 0, e = r ? at.x + r[1] + gap : 0;
    for (const [x0, x1] of r && e > 0 && l < W ? [[0, l], [e, W]] : [[0, W]]) {
      const room = x1 - x0; if (room < least || i >= words.length) continue;
      let from = i, long = 0;
      while (i < words.length && long + w[i] + (i > from ? sp : 0) <= room) { long += w[i] + (i > from ? sp : 0); i++; }
      if (i === from) { if (room < W * 0.98) continue; i++; }                     // a word longer than the whole block still has to stand somewhere
      const n = i - from, loose = (room - long) / Math.max(1, n - 1), flush = i < words.length && n > 1 && loose < face.size * 0.8;
      let s = pool[used]; if (!s) { s = pool[used] = document.createElement('span'); layer.append(s); }
      const said = words.slice(from, i).join(' '); if (s.textContent !== said) s.textContent = said;
      s.style.cssText = `transform:translate(${(flush || x0 === 0 && !r ? x0 : x0 ? x0 : Math.max(0, x1 - long)).toFixed(1)}px,${y.toFixed(1)}px);word-spacing:${flush ? loose.toFixed(2) : 0}px`;
      used++;
    }
    y += face.line;
  }
  for (let k = used; k < pool.length; k++) pool[k].style.display = 'none';
  return y;
}

return { imageOutline, setLines };
})();
__ffParts["flow-round"] = (function () {
// SPDX-License-Identifier: MIT
// flow-round: a text that makes room. A cut-out thing falls, turns and can be pushed
// through a block of running text, and in every frame the lines are set again round
// its real outline, left and right of it. The words are the material, the thing is
// what happens to them.
//   <div data-ff="flow-round">
//     <figure data-ff-thing><img src="cut-out.webp" alt="…"></figure>
//     <p data-ff-text>Sixty words or more …</p>
//   </div>
// The picture has a transparent ground (an SVG, a cut-out photograph); its outline is read from it, turned as it turns.
// opts: path ([[x, y, degrees], …] in shares of the block, followed by the scroll), gap (px between outline and words, 0.5em),
//       hand (true: it can be taken and pushed), fit (true: the type grows until the text fills the block).
// Under reduced motion the thing rests halfway along its path and the lines are set round it once, at the full size; without
// script it floats and the text runs round its box. Plain text only:
// links inside it would be lost, so put them after it. A screen reader and a search hear the paragraph, not the lines.
const { imageOutline, setLines } = __outline;
const { canvasFont } = __stage;
const meta = { gsap: ['ScrollTrigger'], near: true, runsStill: true };

async function mount(el, o, { gsap, ScrollTrigger, gone, still }) {
  const thing = el.querySelector('[data-ff-thing]'), img = thing && thing.querySelector('img'), text = el.querySelector('[data-ff-text]');
  if (!img || !text) throw new Error('needs a [data-ff-thing] holding an <img> and a [data-ff-text]');
  const outline = await imageOutline(img);
  if (document.fonts) await document.fonts.ready;
  if (gone()) return { destroy() {} };
  const layer = Object.assign(document.createElement('div'), { className: 'ff-flow' }); layer.setAttribute('aria-hidden', 'true');
  const words = text.textContent.trim().split(/\s+/), path = o.path || [[0.76, 0.06, -14], [0.34, 0.5, 9], [0.68, 0.96, 24]];
  el.classList.add('is-live'); text.after(layer);
  let W = 0, H = 0, tw = 0, th = 0, face = null, dirty = true, grabbed = null, raf = 0, seen = false;
  const pose = { x: 0, y: 0, a: 0 }, push = { x: 0, y: 0, vx: 0, vy: 0 }, at = { p: still ? 0.5 : 0 };
  const on = (p) => {                                         // along the path, slow at every point it names
    const n = path.length - 1, i = Math.min(n - 1, Math.floor(p * n)), t = p * n - i, e = t * t * (3 - 2 * t), a = path[i], b = path[i + 1] || a;
    return [0, 1, 2].map((k) => (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * e);
  };
  const place = () => { const [x, y, a] = path.length > 1 ? on(at.p) : path[0]; pose.x = x * W + push.x; pose.y = y * H + push.y; pose.a = a + push.x * 0.03; thing.style.transform = `translate(${(pose.x - tw / 2).toFixed(1)}px,${(pose.y - th / 2).toFixed(1)}px) rotate(${pose.a.toFixed(2)}deg)`; };
  const setAt = () => setLines(layer, words, face, W, H, outline(tw, th, pose.a), pose, o.gap ?? face.size * 0.5);
  const measure = () => {
    // It may swing past the text as far as the edge of the screen, and no further: beyond that it would widen a phone's page.
    const r = el.getBoundingClientRect(); el.style.overflowClipMargin = `${Math.max(0, Math.min(r.left, document.documentElement.clientWidth - r.right)).toFixed(1)}px`;
    W = el.clientWidth; H = el.clientHeight; tw = thing.offsetWidth; th = thing.offsetHeight;
    const cs = getComputedStyle(text), size = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) || size * 1.3;
    const of = (px) => ({ size: px, line: (lh / size) * px, spacing: ((parseFloat(cs.letterSpacing) || 0) / size) * px, css: canvasFont(cs, px) });
    face = of(size); layer.style.fontFamily = cs.fontFamily; place();
    if (o.fit !== false) { let lo = 12, hi = 160; for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2; face = of(mid); if (setAt() <= H) lo = mid; else hi = mid; } face = of(lo); }
    dirty = true;
  };
  // Pushed aside it comes back to its path, a little heavier than it left.
  const tick = () => {
    raf = 0;
    if (!grabbed && (push.x || push.y || push.vx || push.vy)) {
      for (const k of ['x', 'y']) { push['v' + k] = (push['v' + k] - push[k] * 0.012) * 0.93; push[k] += push['v' + k]; }
      if (Math.abs(push.x) + Math.abs(push.y) < 0.3 && Math.abs(push.vx) + Math.abs(push.vy) < 0.05) push.x = push.y = push.vx = push.vy = 0;
      dirty = true;
    }
    if (dirty) { dirty = false; place(); setAt(); }
    if (seen && (grabbed || push.x || push.y)) ask();
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const down = (e) => { if (e.button) return; grabbed = { id: e.pointerId, x: e.clientX - push.x, y: e.clientY - push.y }; thing.setPointerCapture(e.pointerId); e.preventDefault(); ask(); };
  const move = (e) => { if (!grabbed || e.pointerId !== grabbed.id) return; const x = e.clientX - grabbed.x, y = e.clientY - grabbed.y; push.vx = x - push.x; push.vy = y - push.y; push.x = x; push.y = y; dirty = true; ask(); };
  const up = () => { grabbed = null; ask(); };
  if (o.hand !== false && !still) { thing.classList.add('ff-held-thing'); thing.addEventListener('pointerdown', down); thing.addEventListener('pointermove', move); thing.addEventListener('pointerup', up); thing.addEventListener('pointercancel', up); }
  measure(); tick();
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) ask(); }); io.observe(el);
  const ro = new ResizeObserver(() => { if (el.clientWidth !== W || el.clientHeight !== H) { measure(); ask(); } }); ro.observe(el);
  const tw1 = still ? null : gsap.to(at, { p: 1, ease: 'none', onUpdate: () => { dirty = true; ask(); }, scrollTrigger: { trigger: el, start: 'top 85%', end: 'bottom 15%', scrub: 0.8 } });
  return {
    destroy() {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); if (tw1) { tw1.scrollTrigger && tw1.scrollTrigger.kill(); tw1.kill(); } layer.remove(); el.classList.remove('is-live'); thing.classList.remove('ff-held-thing'); thing.style.transform = el.style.overflowClipMargin = '';
      thing.removeEventListener('pointerdown', down); thing.removeEventListener('pointermove', move); thing.removeEventListener('pointerup', up); thing.removeEventListener('pointercancel', up);
    },
  };
}

return { meta, default: mount };
})();
// SPDX-License-Identifier: MIT
// Form & Force kit: the loader. Mounts every [data-ff="<part>"] on the page,
// gives each part GSAP (and the plugins it needs), the project's motion tokens
// and the reduced-motion answer, and keeps a destroy for every route change.
//
//   <link rel="stylesheet" href="ff-kit/ff-kit.css">
//   <script type="module" src="ff-kit/ff-kit.js"></script>          mounts on load
//   <script src="ff-kit/ff-kit.bundle.js" defer></script>            the same as one classic script
//                                                                    (kit.mjs add writes it); works from file://
//
//   import { configure, scope } from './ff-kit/ff-kit.js';           imported, it does nothing until it is called,
//   import * as waterline from './ff-kit/moments/waterline.js';      on a server as in a browser
//   configure({ gsap, ScrollTrigger, SplitText, Lenis,               bundler projects hand in GSAP
//     parts: { waterline } });                                       and the parts
//   const stop = scope(rootElement);  ...  stop();                   per route / component
//   autoStart();                                                     or what the script tag does: the whole page
//
// GSAP comes from, in order: configure(), window.gsap (script tags), then the
// versioned files under <meta name="ff-gsap" content="/vendor/gsap/">, else
// jsDelivr (gsap@3.15.1, with its integrity hash). All GSAP plugins are free since 3.13.
// Lenis, for <html data-ff-smooth>, the same way: configure({ Lenis }), window.Lenis,
// <meta name="ff-lenis" content="/vendor/lenis/">, else jsDelivr.
//
// Marks: <html class="ff-js"> once it starts, "ff-ready" while no part is still
// being mounted, "ff-safe" at most 2.5 s after the page's own start. A root
// mounted later gets the same 2.5 s through data-ff-held on its parts. Either
// way nothing a part hides can stay hidden.
// Each part host gets data-ff-mounted, data-ff-still="reduced|coarse|narrow"
// when it shows its finished state instead of moving, or data-ff-failed="<why>".
// Parts never run under prefers-reduced-motion or <html data-motion="reduce">:
// the settled page is the base CSS. pause() and resume() hold and release what
// moves by itself (<html class="ff-paused">).

const HERE = __ffSrc;   // kit.mjs bundle puts the classic script's own address here
const BASE = HERE ? new URL('./', HERE).href : '';   // none in a server's CommonJS bundle: the parts come from configure() there
const CDN = { gsap: 'https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/', lenis: 'https://cdn.jsdelivr.net/npm/lenis@1.3.31/dist/' };
const THREE_AT = 'https://cdn.jsdelivr.net/npm/three@0.188.0/';   // its module files are built on request, so they carry no hash: hand in your own copy with configure() to serve it yourself
const HOLD = 2500;           // ms a part may keep its content hidden while it loads
const html = () => document.documentElement;
const injected = {}, parts = {}, bases = {};
const known = new Set();     // every host a mount has taken on, until it is destroyed

function configure(libs = {}) {
  for (const [k, v] of Object.entries(libs)) {
    if (k === 'gsapBase' || k === 'lenisBase') bases[k.slice(0, -4)] = String(v).replace(/\/?$/, '/');
    else if (k === 'parts') Object.assign(parts, v);
    else injected[k] = v;
  }
}

// ---- motion tokens -------------------------------------------------------
// The project's character (motion_tokens.mjs) as GSAP values: durations in
// seconds and the CSS cubic-bezier curves as ease functions.
function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t, sy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) { const e = sx(t) - x, d = dx(t); if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break; t -= e / d; }
    let lo = 0, hi = 1;
    if (Math.abs(sx(t) - x) > 1e-4) { t = x; for (let i = 0; i < 20; i++) { const v = sx(t); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; } }
    return sy(t);
  };
}
const curve = (v, fallback) => {
  const m = /cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/.exec(v || '');
  return m ? bezier(+m[1], +m[2], +m[3], +m[4]) : fallback;
};
const seconds = (v, fallback) => {
  const m = /([\d.]+)\s*(ms|s)?/.exec(v || '');
  return m ? (m[2] === 's' ? +m[1] : +m[1] / 1000) : fallback;
};
// CSS linear(0, 0.5 20%, 1) as an ease function: how motion_tokens.mjs writes a spring. Null when it is not one.
function linear(v) {
  const m = /linear\(([^)]*)\)/.exec(v || '');
  if (!m) return null;
  const pts = [];
  for (const stop of m[1].split(',')) {
    const bits = stop.trim().split(/\s+/), at = bits.filter((b) => b.endsWith('%')), y = bits.filter((b) => !b.endsWith('%'));
    if (y.length !== 1 || y[0] === '' || !Number.isFinite(+y[0]) || at.length > 2) return null;
    for (const a of at.length ? at : [null]) pts.push({ x: a === null ? null : parseFloat(a) / 100, y: +y[0] });
  }
  if (pts.length < 2) return null;
  pts[0].x ??= 0; pts[pts.length - 1].x ??= 1;
  let far = -Infinity;
  for (const p of pts) if (p.x !== null) far = p.x = Math.max(far, p.x);   // a stop never lies before the one it follows
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].x !== null) continue;
    let j = i; while (pts[j].x === null) j++;
    const a = pts[i - 1].x, step = (pts[j].x - a) / (j - i + 1);      // stops without a place share the gap evenly
    for (let k = i; k < j; k++) pts[k].x = a + step * (k - i + 1);
  }
  return (x) => {
    let i = 1; while (i < pts.length - 1 && pts[i].x <= x) i++;
    const a = pts[i - 1], b = pts[i];
    if (x <= a.x) return a.y; if (x >= b.x) return b.y;
    return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
  };
}
// enter, exit: arriving, and fading where it stands; leave: going out of the frame for good; spring, springDur: what a
// hand let go of. delays(i) is when item i of a set starts: each gap is decay times the one before it.
function tokens(el = html()) {
  const cs = getComputedStyle(el);
  const get = (n) => cs.getPropertyValue(n).trim();
  const move = seconds(get('--dur-move'), 0.45), enter = curve(get('--ease-enter'), 'expo.out');
  const step = seconds(get('--stagger-step'), 0.06), d = parseFloat(get('--stagger-decay')), decay = d >= 0 && d < 1 ? d : 1;
  return {
    scene: seconds(get('--dur-scene'), 0.9),
    move,
    moveOut: seconds(get('--dur-move-out'), move * 0.7),
    quick: seconds(get('--dur-quick'), 0.22),
    enter,
    exit: curve(get('--ease-exit'), 'power2.out'),
    leave: curve(get('--ease-leave'), 'power2.in'),
    travel: curve(get('--ease-move'), 'power3.inOut'),
    spring: linear(get('--spring')) || curve(get('--spring'), enter),
    springDur: seconds(get('--spring-dur'), 0.6),
    stagger: step,
    decay,
    delays: (i) => (decay < 1 ? (step * (1 - decay ** i)) / (1 - decay) : step * i),
    distance: parseFloat(get('--travel-lg')) || 40,
  };
}

// ---- environment ---------------------------------------------------------
const mq = (q) => matchMedia(q);
const reduced = () => html().dataset.motion === 'reduce' || mq('(prefers-reduced-motion: reduce)').matches;
const coarse = () => mq('(pointer: coarse)').matches || !mq('(hover: hover)').matches;
const narrow = (w = 900) => innerWidth < w;

const PLUGIN_FILES = { ScrollTrigger: 'ScrollTrigger', SplitText: 'SplitText', Flip: 'Flip', Observer: 'Observer', ScrambleTextPlugin: 'ScrambleTextPlugin', DrawSVGPlugin: 'DrawSVGPlugin', MotionPathPlugin: 'MotionPathPlugin', MorphSVGPlugin: 'MorphSVGPlugin', Draggable: 'Draggable', InertiaPlugin: 'InertiaPlugin', CustomEase: 'CustomEase' };
// The pinned jsDelivr files, by hash: a file that has changed does not run. Change these with the versions in CDN.
const SRI = {
  gsap: '3vCAhD+a3BOliP3QqjQINn6ZWiZxoqu0WFxX5ZQZgqekDZuSb1mJBrrLMmu94H8f',
  ScrollTrigger: 'H2WL1iy/jKQQ7MTHU2hskZKNHTYWWD/KgKE1vCNnaWY8An2ESTh23KN/fTp8XS3j',
  SplitText: 'e98MX/fxZrUXA/6T+aCptryLfHgR2FpEmWxDbbPloHT0Qg79dEXKdLJ/iwD2lzxs',
  Flip: 'xR88kf2b8M3o5d6ggk7esxOrWIOpcbo46xvxry4lyanM4R2V7ZMwCgrEwNOfsQt0',
  Observer: 'UtVTjqTKchB107q18OsU9WAYyzAL7xSZtyd6olQxZOEz4umUzrJAOggk+9gA6xrT',
  ScrambleTextPlugin: 'UHVs9mYuuHHEbb0uaj7lbTD4NacAS/SojrIA22Suvx/scxF+a/RqCKE6+N5y7KV7',
  DrawSVGPlugin: 'fynVx3iMchteqKcx/rkUAX8fWugxllTPhisYGTDw03tf1trspBGOvlurai60MD4A',
  MotionPathPlugin: '0PduWGnsKRJBzpu9A/sXL5KEIA1ukwvw/hQ0ygysO756Lfz8NyWKvPuWuwVjdJFX',
  MorphSVGPlugin: 'D/iaHaqUikMvdBo5eXXSbjpM4dcKQQvKZ+2tSVwkkHtuGBMGF0NbCY0I2vHTMWSo',
  Draggable: 'qbuvwkxnIs50zDsDvk2xdRVJ8sxUoiykmhVL5h63Gxat7wSF2PWtJMdLLUXHYIe0',
  InertiaPlugin: 'Mp2wh0438T8F9sCJwvwEKnZYhLf5KoH2pqqeAbQHsVh8YMPGm2xcniRhHU7CIzDA',
  CustomEase: '++5sT9DVSABtc1XZtcb93Mq1PG0sp9qyiFZKq393rPM85QHjGHCtFM3Yr2f1QOk0',
  lenis: 'Gfv1kMCtbNe3yzRcJh/dznZv3jIZVOzOBkjIX1ZBUfwaeHv4sKshMgw4Ag774CNv',
};
const loading = {};
// One library file, asked for once: from where the page says it lives, else from jsDelivr with its hash.
function library(lib, file) {
  const meta = document.querySelector(`meta[name="ff-${lib}"]`);
  const base = bases[lib] || (meta ? new URL(meta.content.replace(/\/?$/, '/'), document.baseURI).href : CDN[lib]), src = `${base}${file}.min.js`;
  loading[src] ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    if (base === CDN[lib]) { s.integrity = `sha384-${SRI[file]}`; s.crossOrigin = 'anonymous'; }
    s.src = src; s.async = false;
    s.onload = resolve; s.onerror = () => { delete loading[src]; s.remove(); reject(new Error(`could not load ${src}`)); };   // a later mount may ask again
    document.head.appendChild(s);
  });
  return loading[src];
}
async function loadGsap(needs = []) {
  if (!injected.gsap && !window.gsap) await library('gsap', 'gsap');
  const gsap = injected.gsap || window.gsap;
  const out = { gsap };
  for (const name of needs) {
    let plugin = injected[name] || window[name];
    if (!plugin) {
      if (!PLUGIN_FILES[name]) throw new Error(`unknown GSAP plugin ${name}`);
      await library('gsap', PLUGIN_FILES[name]);
      plugin = window[name];
    }
    if (!plugin) throw new Error(`${name} did not load`);
    gsap.registerPlugin(plugin);
    out[name] = plugin;
  }
  return out;
}

// Three.js, for the parts that are places or things. One copy for the page: configure({ THREE, GLTFLoader }) from the
// project's own packages, else the versioned module files.
async function three(addons = []) {
  const out = { THREE: injected.THREE || await import(/* webpackIgnore: true */ /* @vite-ignore */ `${THREE_AT}+esm`) };
  for (const a of addons) out[a] = injected[a] || (await import(/* webpackIgnore: true */ /* @vite-ignore */ `${THREE_AT}examples/jsm/loaders/${a}.js/+esm`))[a];
  return out;
}

// ---- pausing ---------------------------------------------------------------
const paused = () => html().classList.contains('ff-paused');
const said = () => document.dispatchEvent(new CustomEvent('ff:motion'));   // the parts and surfaces that run by themselves listen for it
let stopped = [];            // endless tweens no part holds itself (a part the project has rewritten)
const endless = (t) => t.repeat() === -1 && !t.paused() && (t.getChildren ? t.getChildren(true, true, false) : [t]).some((c) => c.targets().some((n) => n && n.closest && n.closest('[data-ff]')));
// For a pause button (WCAG 2.2.2): holds what moves by itself, the loops, intervals and living surfaces. An entrance
// under way finishes, so nothing is frozen half hidden; what the reader's own scroll or hand moves still follows it;
// ScrollTrigger is not touched, so every pin and position is where it was.
function pause() {
  if (paused()) return;
  html().classList.add('ff-paused'); said();
  const gsap = injected.gsap || window.gsap;
  stopped = gsap ? gsap.globalTimeline.getChildren(true, true, true).filter(endless) : [];
  stopped.forEach((t) => t.pause());
}
function resume() {
  if (!paused()) return;
  html().classList.remove('ff-paused'); said();
  stopped.forEach((t) => t.parent && t.resume());   // no parent: killed meanwhile
  stopped = [];
}
// For a part that runs by itself: fn(true) while its host is on screen and nothing is paused, fn(false) when not.
function whileSeen(el, fn) {
  let seen = !('IntersectionObserver' in window), on = null;
  const tell = () => { const v = seen && !paused(); if (v !== on) { on = v; fn(v); } };
  const io = seen ? null : new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; tell(); });
  io && io.observe(boxOf(el));
  document.addEventListener('ff:motion', tell);
  tell();
  return () => { io && io.disconnect(); document.removeEventListener('ff:motion', tell); };
}

// ---- mounting --------------------------------------------------------------
function opts(el) {
  try { return JSON.parse(el.dataset.ffOpts || '{}'); } catch { console.warn(`ff-kit: bad data-ff-opts on ${el.dataset.ff}`); return {}; }
}
// Which folder a part lives in (scripts/catalog.json is the catalogue; this list only routes the import).
const SURFACES = new Set(['liquid-mark', 'written', 'coil', 'image-dissolve', 'liquid-reveal', 'disperse', 'lens', 'material-seam', 'hung-prints', 'raking-light', 'cut-and-whole', 'set-in-words', 'unfold', 'growth-rings', 'woven-name',
  'studio', 'engraving', 'halftone', 'reeded-glass', 'pool-light', 'window-light', 'cut-paper', 'cast-glass', 'darkroom', 'held-to-light', 'marbled', 'slit-sheet', 'wood-type', 'hanging-threads', 'carved-bar']);
const importPart = (id) => {
  if (!/^[a-z0-9-]+$/.test(id || '')) return Promise.reject(new Error(`bad part id "${id}"`));
  const bundled = parts[id] || (globalThis.__ffParts && globalThis.__ffParts[id]);   // handed to configure(), or inline in ff-kit.bundle.js
  if (bundled) return Promise.resolve(bundled);
  if (globalThis.__ffParts) return Promise.reject(new Error(`"${id}" is not in ff-kit.bundle.js: run node kit.mjs add ${id}`));
  return import(/* webpackIgnore: true */ /* @vite-ignore */ new URL(`${SURFACES.has(id) ? 'surfaces' : 'moments'}/${id}.js`, BASE).href);
};

// Loading a part (its module and the GSAP plugins it names) can run in parallel;
// mounting cannot. ScrollTrigger works out each trigger's position when it is
// made, so pinned parts have to be made top to bottom or the ones further down
// measure a page that their pins have not lengthened yet.
async function prepare(el) {
  const mod = await importPart(el.dataset.ff);
  const meta = mod.meta || {};
  return { mod, meta, libs: meta.gsap ? await loadGsap(meta.gsap) : {} };
}

// Why a part shows its finished state instead of moving, or '' when it moves.
const stillReason = (meta) => (reduced() ? 'reduced' : (meta.pointer && coarse()) ? 'coarse' : (meta.minWidth && innerWidth < meta.minWidth) ? 'narrow' : '');
// A part that has to load a picture (meta.near) waits until the reader is a screen away from it, so a lazy
// picture far down the page neither loads early nor holds up the parts after it. A part that also pins must not
// wait to do it (everything below would be measured without its pin): it pins at once and calls near() itself.
const near = (el) => new Promise((resolve) => {
  if (!('IntersectionObserver' in window)) return resolve();
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting) || !el.isConnected) { io.disconnect(); resolve(); } }, { rootMargin: '100% 0px' });
  io.observe(boxOf(el));
});
// A host that is display: contents has no box of its own: what is on screen is its first child that has one.
const boxOf = (el) => (el.getClientRects().length ? el : [...el.querySelectorAll('*')].find((n) => n.getClientRects().length) || el);

// One call to mountAll(), scope() or mount(): its root, the hosts it has taken on and its own clock. Until its part has
// mounted a host is held (data-ff-held: ff-kit.css hides what is about to arrive), and after HOLD it is shown whatever
// happens; a part that arrives later than that is late, and an entrance would take away what is already being read.
const calls = new Set();
function begin(root, page = false) {
  if (!root) throw new Error('ff-kit: no root to mount in');
  window.ffKit ||= kit;
  const c = html().classList, call = { root, page, els: new Set(), over: false, late: false };
  if (page) c.add('ff-js');                                      // the whole page is held from now, before its parts are even counted
  else if (!c.contains('ff-js')) c.add('ff-js', 'ff-safe');      // only this root's parts are, one by one
  c.remove('ff-ready');
  arm(call);
  calls.add(call);
  return call;
}
function arm(call) {
  call.timer = setTimeout(() => { call.late = true; if (call.page) html().classList.add('ff-safe'); call.els.forEach(letGo); }, HOLD);
}
function end(call) {
  if (call.over) return;
  call.over = true;
  clearTimeout(call.timer); calls.delete(call);
  call.els.forEach(letGo);
  if (call.page) html().classList.add('ff-safe');
  if (!calls.size) html().classList.add('ff-ready');
}
const letGo = (el) => { delete el.dataset.ffHeld; };
const take = (call, el) => { known.add(el); call.els.add(el); if (!el.__ff && !call.late && !reduced()) el.dataset.ffHeld = '1'; };

function start(el, ready, late) {
  if (el.__ff) return el.__ff;
  const id = el.dataset.ff, run = (el.__ffRun = {});
  known.add(el);
  const gone = () => el.__ffRun !== run;       // destroyed, or mounted again, while this one was still loading
  el.__ff = (async () => {
    try {
      const { mod, meta, libs } = await (ready || prepare(el));
      if (gone()) return { destroy() {} };
      el.__ffMeta = meta;
      const why = stillReason(meta);
      const lib = { ...libs, tokens: tokens(el), reduced, coarse, narrow, near, whileSeen, three, gone, still: why, late: late(), kitBase: BASE };
      if (why) el.dataset.ffStill = why;
      if (why && !meta.runsStill) { el.dataset.ffMounted = '1'; return { destroy() {} }; }
      if (meta.near) { el.dataset.ffWaiting = '1'; await near(el); delete el.dataset.ffWaiting; if (gone()) return { destroy() {} }; }
      const api = (await mod.default(el, opts(el), lib)) || {};
      if (gone()) { try { api.destroy && api.destroy(); } catch { /* it never showed */ } return { destroy() {} }; }
      el.dataset.ffMounted = '1';
      el.ffPart = api;
      if (el.getClientRects().length && !el.offsetHeight && el.offsetHeight !== undefined) console.warn(`ff-kit: ${id} runs in a host with no height, so nothing of it can be seen: give the host one`);
      return api;
    } catch (e) {
      if (gone()) return { destroy() {} };
      el.dataset.ffFailed = String(e && e.message || e).slice(0, 160);
      console.warn(`ff-kit: ${id} failed: ${el.dataset.ffFailed}`);
      return { destroy() {} };
    } finally { if (!gone()) letGo(el); }
  })();
  return el.__ff;
}

async function mount(el) {
  const call = begin(el);
  take(call, el);
  try { return await start(el, null, () => call.late); } finally { end(call); }
}

function destroy(el) {
  const api = el.ffPart;
  try { api && api.destroy && api.destroy(); } catch (e) { console.warn(`ff-kit: ${el.dataset.ff} destroy failed: ${e.message}`); }
  delete el.ffPart; delete el.__ff; delete el.__ffRun; delete el.__ffMeta;
  for (const k of ['ffMounted', 'ffStill', 'ffWaiting', 'ffFailed', 'ffHeld']) delete el.dataset[k];
  known.delete(el);
  calls.forEach((c) => c.els.delete(el));
}

function destroyAll(root = document) {
  const inside = (n) => root === document || (n !== document && root.contains(n));
  for (const c of [...calls]) if (inside(c.root)) end(c);      // a mount still under way stops here
  for (const el of [...known]) if (inside(el)) destroy(el);
  if (root !== document) return;
  html().classList.remove('ff-ready', 'ff-opening');            // an opening that was still loading would hold its cover
  smooth(false);
  started = null;
}

// GSAP may be the page's own (script tags) or the project's (configure): either way its ScrollTrigger is told
// when the page's height is final.
const trigger = () => injected.ScrollTrigger || window.ScrollTrigger;
const refresh = () => { const st = trigger(); if (st) { st.sort(); st.refresh(); } };

async function run(call) {
  const { root } = call;
  if (call.over) return;
  const els = [...(root.matches && root.matches('[data-ff]') ? [root] : []), ...root.querySelectorAll('[data-ff]')];
  els.forEach((el) => take(call, el));
  if (html().hasAttribute('data-ff-smooth')) smooth();
  const ready = els.map((el) => { const p = prepare(el); p.catch(() => {}); return p; });
  for (let i = 0; i < els.length; i++) {
    const meta = await ready[i].then((r) => r.meta, () => ({}));
    if (call.over) return;                        // stopped: whoever stopped it has cleaned up, and may have begun again
    if (!call.els.has(els[i])) continue;          // destroyed while it waited its turn
    const m = start(els[i], ready[i], () => call.late);
    if (meta.holds) clearTimeout(call.timer);     // an opening: the page's own parts wait for it, so their clock starts when it leaves
    if (!meta.near) await m;
    if (meta.holds && !call.over) arm(call);
  }
  if (call.over) return;
  refresh();
  document.fonts && document.fonts.ready.then(refresh);
  if (document.readyState !== 'complete') addEventListener('load', refresh, { once: true });
  watch();
  html().dataset.ffParts = String(known.size);
  end(call);
}

async function mountAll(root = document) {
  await run(begin(root));
  return () => destroyAll(root);
}

// For a component or a route: holds and mounts everything inside root and returns its stop function at once, so
// leaving before the parts have finished loading leaves nothing behind.
function scope(root) {
  const call = begin(root);
  run(call);
  return () => { end(call); destroyAll(root); };
}

// The whole page, as the script tag does it: everything that will arrive is held from this moment, and the parts
// mount once the document is there.
let started = null;
function autoStart() {
  if (started || typeof document === 'undefined') return started;
  const call = begin(document, true);
  started = new Promise((r) => { document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r, { once: true }) : r(); }).then(() => run(call));
  return started;
}

// Turning a tablet, widening a window or changing the reduced-motion setting changes which parts may move.
let watching = false, again = 0;
function watch() {
  if (watching) return;
  watching = true;
  const reconsider = () => {
    clearTimeout(again);
    again = setTimeout(async () => {
      let changed = false;
      if (reduced()) unglide(); else if (wanted) smooth();
      for (const el of [...known]) {
        if (!el.__ffMeta || !el.isConnected) continue;
        if ((el.dataset.ffStill || '') === stillReason(el.__ffMeta)) continue;
        changed = true;
        destroy(el);
        await start(el, null, () => false);
      }
      if (changed) refresh();
    }, 250);
  };
  addEventListener('resize', reconsider);
  mq('(prefers-reduced-motion: reduce)').addEventListener('change', reconsider);
  new MutationObserver(reconsider).observe(html(), { attributes: true, attributeFilter: ['data-motion'] });   // the page's own motion switch
}

// Smooth scrolling is opt-in (<html data-ff-smooth>, or smooth()) and never runs under reduced motion: it stops when
// that is asked for and comes back when it is not. destroyAll() or smooth(false) ends it.
let wanted = false, asked = 0, glide = null;
const unglide = () => { asked++; glide && glide(); glide = null; };
async function smooth(on = true) {
  wanted = on;
  if (on) watch();
  if (!on || reduced()) return unglide();
  if (glide) return;
  const mine = ++asked;
  try {
    const { gsap, ScrollTrigger } = await loadGsap(['ScrollTrigger']);
    if (!injected.Lenis && !window.Lenis) await library('lenis', 'lenis');
    if (mine !== asked) return;       // ended, or asked for again, while it was loading
    const lenis = new (injected.Lenis || window.Lenis)({ autoRaf: false, anchors: true });
    const tick = (t) => lenis.raf(t * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    window.ffLenis = lenis;
    glide = () => { gsap.ticker.remove(tick); gsap.ticker.lagSmoothing(500, 33); lenis.destroy(); if (window.ffLenis === lenis) delete window.ffLenis; };
  } catch (e) { console.warn(`ff-kit: smooth scrolling off: ${e.message}`); }
}

const kit = { mount, mountAll, scope, destroy, destroyAll, configure, tokens, autoStart, smooth, pause, resume };
// The page's own script tag starts the kit; an app that imports this module calls it. The tag is what tells them apart:
// a module script of the page whose address is this file's. Its name has to match as well, because a bundler folds the
// module into a script that is the page's own too. ff-kit.bundle.js starts itself (kit.mjs writes its last lines).
const tagged = () => typeof document !== 'undefined' && HERE && new URL(HERE).pathname.endsWith('/ff-kit.js') && [...document.querySelectorAll('script[type="module"][src]')].some((s) => s.src === HERE);
if (tagged()) { window.ffKit = kit; if (!window.ffKitManual) autoStart(); }

window.ffKit = kit;
if (!window.ffKitManual) autoStart();
})();
