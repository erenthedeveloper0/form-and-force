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
//   import { configure, mountAll, destroyAll } from './ff-kit/ff-kit.js';
//   configure({ gsap, ScrollTrigger, SplitText, Flip });             bundler projects: hand GSAP in
//   const stop = scope(rootElement);  ...  stop();                   per route / component
//
// GSAP comes from, in order: configure(), window.gsap (script tags), then the
// versioned files under <meta name="ff-gsap" content="/vendor/gsap/">, else
// jsDelivr (gsap@3.15.1). All GSAP plugins are free since 3.13.
//
// Marks: <html class="ff-js"> at once, "ff-ready" when every part is mounted,
// "ff-safe" after 2.5 s whatever happens, so nothing a part hides can stay hidden.
// Each part host gets data-ff-mounted, data-ff-still="reduced|coarse|narrow"
// when it shows its finished state instead of moving, or data-ff-failed="<why>".
// Parts never run under prefers-reduced-motion: the settled page is the base CSS.

const VERSION = '3.15.1';
const html = document.documentElement;
html.classList.add('ff-js');
const safeTimer = setTimeout(() => html.classList.add('ff-safe'), 2500);

const BASE = new URL('./', import.meta.url);   // kit.mjs bundle rewrites this line for the classic script
const injected = {};
let gsapBase = null;
const known = new Set();   // every host mounting or mounted

export function configure(libs = {}) {
  for (const [k, v] of Object.entries(libs)) {
    if (k === 'gsapBase') gsapBase = String(v).replace(/\/?$/, '/');
    else injected[k] = v;
  }
}

// ---- motion tokens -------------------------------------------------------
// The project's character (motion_tokens.mjs) as GSAP values: durations in
// seconds and the CSS cubic-bezier curves as ease functions.
export function bezier(x1, y1, x2, y2) {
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
export function tokens(el = html) {
  const cs = getComputedStyle(el);
  const get = (n) => cs.getPropertyValue(n).trim();
  return {
    scene: seconds(get('--dur-scene'), 0.9),
    move: seconds(get('--dur-move'), 0.45),
    quick: seconds(get('--dur-quick'), 0.22),
    enter: curve(get('--ease-enter'), 'expo.out'),
    exit: curve(get('--ease-exit'), 'power2.out'),
    travel: curve(get('--ease-move'), 'power3.inOut'),
    stagger: seconds(get('--stagger-step'), 0.06),
    distance: parseFloat(get('--travel-lg')) || 40,
  };
}

// ---- environment ---------------------------------------------------------
const mq = (q) => matchMedia(q);
export const reduced = () => mq('(prefers-reduced-motion: reduce)').matches;
export const coarse = () => mq('(pointer: coarse)').matches || !mq('(hover: hover)').matches;
export const narrow = (w = 900) => innerWidth < w;

function script(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.async = false;
    s.onload = resolve; s.onerror = () => reject(new Error(`could not load ${src}`));
    document.head.appendChild(s);
  });
}
const PLUGIN_FILES = { ScrollTrigger: 'ScrollTrigger', SplitText: 'SplitText', Flip: 'Flip', Observer: 'Observer', ScrambleTextPlugin: 'ScrambleTextPlugin', DrawSVGPlugin: 'DrawSVGPlugin', MotionPathPlugin: 'MotionPathPlugin', MorphSVGPlugin: 'MorphSVGPlugin', Draggable: 'Draggable', InertiaPlugin: 'InertiaPlugin', CustomEase: 'CustomEase' };
let gsapP = null;
const pluginP = {};
function gsapRoot() {
  if (gsapBase) return gsapBase;
  const meta = document.querySelector('meta[name="ff-gsap"]');
  return meta ? new URL(meta.content.replace(/\/?$/, '/'), document.baseURI).href : `https://cdn.jsdelivr.net/npm/gsap@${VERSION}/dist/`;
}
async function loadGsap(needs = []) {
  if (!injected.gsap && !window.gsap) {
    gsapP ||= script(gsapRoot() + 'gsap.min.js');
    await gsapP;
  }
  const gsap = injected.gsap || window.gsap;
  const out = { gsap };
  for (const name of needs) {
    let plugin = injected[name] || window[name];
    if (!plugin) {
      if (!PLUGIN_FILES[name]) throw new Error(`unknown GSAP plugin ${name}`);
      pluginP[name] ||= script(gsapRoot() + PLUGIN_FILES[name] + '.min.js');
      await pluginP[name];
      plugin = window[name];
    }
    if (!plugin) throw new Error(`${name} did not load`);
    gsap.registerPlugin(plugin);
    out[name] = plugin;
  }
  return out;
}

// ---- mounting --------------------------------------------------------------
function opts(el) {
  try { return JSON.parse(el.dataset.ffOpts || '{}'); } catch { console.warn(`ff-kit: bad data-ff-opts on ${el.dataset.ff}`); return {}; }
}
// Which folder a part lives in (scripts/catalog.json is the catalogue; this list only routes the import).
const SURFACES = new Set(['noise-field', 'contour', 'dither', 'image-displace', 'image-dissolve', 'point-field', 'ink-trail', 'liquid-reveal', 'disperse', 'lens', 'material-seam', 'set-in-words']);
const importPart = (id) => {
  if (!/^[a-z0-9-]+$/.test(id || '')) return Promise.reject(new Error(`bad part id "${id}"`));
  const bundled = globalThis.__ffParts && globalThis.__ffParts[id];   // ff-kit.bundle.js carries its parts inline
  if (bundled) return Promise.resolve(bundled);
  if (globalThis.__ffParts) return Promise.reject(new Error(`"${id}" is not in ff-kit.bundle.js: run node kit.mjs add ${id}`));
  return import(new URL(`${SURFACES.has(id) ? 'surfaces' : 'moments'}/${id}.js`, BASE).href);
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
  io.observe(el);
});

export async function mount(el, ready) {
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
      // late: the page showed its settled state (ff-safe) before this part arrived; an entrance would hide what is being read.
      const late = html.classList.contains('ff-safe') && !html.classList.contains('ff-ready');
      const lib = { ...libs, tokens: tokens(el), reduced, coarse, narrow, near, still: why, late, kitBase: BASE.href };
      if (why) el.dataset.ffStill = why;
      if (why && !meta.runsStill) { el.dataset.ffMounted = '1'; return { destroy() {} }; }
      if (meta.near) { el.dataset.ffWaiting = '1'; await near(el); delete el.dataset.ffWaiting; if (gone()) return { destroy() {} }; }
      const api = (await mod.default(el, opts(el), lib)) || {};
      if (gone()) { try { api.destroy && api.destroy(); } catch { /* it never showed */ } return { destroy() {} }; }
      el.dataset.ffMounted = '1';
      el.ffPart = api;
      return api;
    } catch (e) {
      if (gone()) return { destroy() {} };
      el.dataset.ffFailed = String(e && e.message || e).slice(0, 160);
      console.warn(`ff-kit: ${id} failed: ${el.dataset.ffFailed}`);
      return { destroy() {} };
    }
  })();
  return el.__ff;
}

export function destroy(el) {
  const api = el.ffPart;
  try { api && api.destroy && api.destroy(); } catch (e) { console.warn(`ff-kit: ${el.dataset.ff} destroy failed: ${e.message}`); }
  delete el.ffPart; delete el.__ff; delete el.__ffRun; delete el.__ffMeta;
  for (const k of ['ffMounted', 'ffStill', 'ffWaiting', 'ffFailed']) delete el.dataset[k];
  known.delete(el);
}

export function destroyAll(root = document) {
  for (const el of [...known]) if (root === document || root.contains(el)) destroy(el);
  if (root === document) html.classList.remove('ff-ready');
}

// GSAP may be the page's own (script tags) or the project's (configure): either way its ScrollTrigger is told
// when the page's height is final.
const trigger = () => injected.ScrollTrigger || window.ScrollTrigger;
const refresh = () => { const st = trigger(); if (st) { st.sort(); st.refresh(); } };

export async function mountAll(root = document, gone = () => false) {
  const els = [...(root.matches && root.matches('[data-ff]') ? [root] : []), ...root.querySelectorAll('[data-ff]')];
  const ready = els.map((el) => { const p = prepare(el); p.catch(() => {}); return p; });
  for (let i = 0; i < els.length; i++) {
    const meta = await ready[i].then((r) => r.meta, () => ({}));
    if (gone()) break;
    const m = mount(els[i], ready[i]);
    if (!meta.near) await m;
  }
  if (gone()) { destroyAll(root); return () => {}; }
  refresh();
  document.fonts && document.fonts.ready.then(refresh);
  if (document.readyState !== 'complete') addEventListener('load', refresh, { once: true });
  watch();
  if (root === document) {
    html.classList.add('ff-ready');
    html.dataset.ffParts = String(els.length);
    clearTimeout(safeTimer);
    html.classList.add('ff-safe');
  }
  return () => destroyAll(root);
}

// For a component or a route: mounts everything inside root and returns its stop function at once, so leaving
// before the parts have finished loading leaves nothing behind.
export function scope(root) {
  let off = false;
  mountAll(root, () => off);
  return () => { off = true; destroyAll(root); };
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
      for (const el of [...known]) {
        if (!el.__ffMeta || !el.isConnected) continue;
        if ((el.dataset.ffStill || '') === stillReason(el.__ffMeta)) continue;
        changed = true;
        destroy(el);
        await mount(el);
      }
      if (changed) refresh();
    }, 250);
  };
  addEventListener('resize', reconsider);
  mq('(prefers-reduced-motion: reduce)').addEventListener('change', reconsider);
}

// Smooth scrolling is opt-in (<html data-ff-smooth>) and never under reduced motion.
async function smooth() {
  if (!html.hasAttribute('data-ff-smooth') || reduced()) return;
  try {
    const { gsap, ScrollTrigger } = await loadGsap(['ScrollTrigger']);
    if (!window.Lenis) await script('https://cdn.jsdelivr.net/npm/lenis@1.3.31/dist/lenis.min.js');
    const lenis = new window.Lenis({ autoRaf: false, anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    window.ffLenis = lenis;
  } catch (e) { console.warn(`ff-kit: smooth scrolling off: ${e.message}`); }
}

window.ffKit = { mount, mountAll, scope, destroy, destroyAll, configure, tokens };
if (!window.ffKitManual) {
  const go = () => smooth().then(() => mountAll(document));
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go, { once: true }) : go();
}
