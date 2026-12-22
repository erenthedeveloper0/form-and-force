// SPDX-License-Identifier: MIT
// ff-stage: the one stage every act of a scored page (references/flow.md) plays on. It owns time, scroll, the shared
// WebGL canvas, reduced motion, visibility and what crosses a seam, so that acts built by different hands still read
// as one page. The builders' contract is written from the comments on the lines of `stage` below: what is not there
// does not exist.
//
//   import { FFStage } from './ff-stage.js';
//   FFStage.init({ gsap, ScrollTrigger, Lenis, THREE });      // once, by the lead; all but gsap are optional
//   FFStage.act('A3', { mount(el, stage) { ...; return () => { /* clean up */ }; } });
//   FFStage.start();                                          // after every act has registered
//
// An act's section is <section data-act="A3">. mount(el, stage) runs once; el is the section. The canvas is fixed behind
// the page (z-index 0, no pointer events), so a section that draws into it keeps a poster as its background: nothing is
// blank before the first frame, without WebGL, or after a lost context. Pixel ratio: 2 at most, 1.5 under 768 px.

const acts = new Map();
let L = null, started = false;

function makeCanvas() {
  const c = document.createElement('canvas');
  c.setAttribute('aria-hidden', 'true');
  c.className = 'ff-stage-canvas';
  Object.assign(c.style, { position: 'fixed', inset: '0', width: '100vw', height: '100vh', zIndex: '0', pointerEvents: 'none' });
  document.body.prepend(c);
  return c;
}

export const FFStage = {
  init({ gsap, ScrollTrigger = null, Lenis = null, THREE = null } = {}) {
    if (!gsap) throw new Error('ff-stage: init needs gsap');
    if (ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    L = { gsap, ScrollTrigger, THREE, views: new Set(), frames: new Set(), scrubs: new Set(), onReduced: new Set(), shared: new Map(), waiting: new Map(), mq, renderer: null, canvas: null, lenis: null, visible: !document.hidden };
    if (Lenis && !mq.matches) {
      L.lenis = new Lenis({ lerp: 0.12, smoothWheel: true });
      if (ScrollTrigger) L.lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => L.lenis && L.lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
    // `ff-live` on <html>: scripts run and motion is welcome. assemble.mjs sets it before the first paint, so that an act
    // written still first is not seen still for a moment.
    const live = () => document.documentElement.classList[mq.matches ? 'remove' : 'add']('ff-live'); live();
    mq.addEventListener('change', () => { live(); if (mq.matches && L.lenis) { L.lenis.destroy(); L.lenis = null; } for (const fn of L.onReduced) fn(mq.matches); });
    document.addEventListener('visibilitychange', () => { L.visible = !document.hidden; });
    let last = performance.now() / 1000;
    gsap.ticker.add(() => {
      const t = performance.now() / 1000, dt = Math.min(0.05, t - last); last = t;
      if (!L.visible) return;
      for (const s of L.scrubs) s();
      for (const fn of L.frames) fn(dt, t);
      drawViews(dt, t);
    });
    addEventListener('resize', () => resize(), { passive: true });
    return FFStage;
  },
  act(id, def) {
    if (acts.has(id)) throw new Error(`ff-stage: act ${id} is registered twice`);
    acts.set(id, def);
    if (started) mountAct(id, def);
    return FFStage;
  },
  start() {
    if (!L) throw new Error('ff-stage: init first');
    started = true;
    // In the order of the page, so that what one act shares is there for the next.
    const order = [...document.querySelectorAll('[data-act]')].map((el) => el.dataset.act);
    for (const [id, def] of [...acts].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))) mountAct(id, def);
    resize();
    if (L.ScrollTrigger) L.ScrollTrigger.refresh();
    return FFStage;
  },
  get lenis() { return L && L.lenis; },
};

function ensureRenderer() {
  if (L.renderer !== null || !L.THREE) return L.renderer || null;
  try {
    L.canvas = makeCanvas();
    L.renderer = new L.THREE.WebGLRenderer({ canvas: L.canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    L.renderer.setScissorTest(true);
    L.renderer.setClearColor(0x000000, 0);
    L.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); L.lost = true; document.documentElement.classList.add('ff-no-gl'); });
    resize();
  } catch {
    if (L.canvas) L.canvas.remove();
    L.renderer = undefined; document.documentElement.classList.add('ff-no-gl');
  }
  return L.renderer || null;
}

const dpr = () => Math.min(devicePixelRatio || 1, innerWidth < 768 ? 1.5 : 2);
function resize() {
  if (!L) return;
  if (L.renderer) { L.renderer.setPixelRatio(dpr()); L.renderer.setSize(innerWidth, innerHeight, false); }
  for (const v of L.views) if (v.resize) v.resize(v.el.getBoundingClientRect());
}

function drawViews(dt, t) {
  const r = L.renderer; if (!r || L.lost) return;
  const H = innerHeight;
  let any = false;
  const seen = [];
  for (const v of L.views) { const rect = v.el.getBoundingClientRect(); if (rect.bottom > 0 && rect.top < H && rect.width > 0) seen.push([v, rect]); }
  // A canvas keeps its picture until it is drawn again: when every view says that nothing changed, and none has moved,
  // the frame is left out. A page that stands still costs nothing.
  const where = [innerWidth, H, r.getPixelRatio(), ...seen.flatMap(([, b]) => [b.left, b.top, b.width, b.height])].join();
  if (seen.length && where === L.where && seen.every(([v]) => v.still && v.still())) return;
  L.where = where;
  for (const [v, rect] of seen) {
    if (!any) { r.setScissor(0, 0, innerWidth, H); r.setViewport(0, 0, innerWidth, H); r.clear(); any = true; }
    const x = rect.left, y = H - rect.bottom;
    r.setViewport(x, y, rect.width, rect.height); r.setScissor(x, y, rect.width, rect.height);
    v.render(r, rect, dt, t);
  }
  if (!any && L.drew) { r.setScissor(0, 0, innerWidth, H); r.clear(); }
  L.drew = any;
}

const clamp = (n) => Math.min(1, Math.max(0, n));
// A number from 0 to 1 that follows the scroll, called only when it changed.
function follow(read, fn) {
  let was = -1;
  const tick = () => { const p = clamp(read()); if (Math.abs(p - was) > 1e-4) { was = p; fn(p); } };
  L.scrubs.add(tick); tick();
  return () => L.scrubs.delete(tick);
}

function mountAct(id, def) {
  const el = document.querySelector(`[data-act="${id}"]`);
  if (!el) { console.warn(`ff-stage: no section for act ${id}`); return; }
  const owned = { views: [], frames: [], reduced: [], ctx: [], offs: [], shared: [] };
  // What an act gives the stage runs inside other acts and inside the one clock. When it fails, this act has failed, and no other.
  let told = '';
  const safe = (fn) => (...a) => { try { return fn(...a); } catch (e) { el.classList.add('ff-act-failed'); if (told !== String(e)) { told = String(e); console.error(`ff-stage: act ${id} failed`, e); } return undefined; } };
  const box = () => (el.parentElement && el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el).getBoundingClientRect();
  const stage = {
    gsap: L.gsap, // GSAP, with ScrollTrigger registered when the lead passed it
    ScrollTrigger: L.ScrollTrigger, // for pins and scrubs of this act; null when the page has none
    THREE: L.THREE, // three.js, or null
    get reduced() { return L.mq.matches; }, // true under prefers-reduced-motion
    onReduced(fn) { const f = safe(fn); L.onReduced.add(f); owned.reduced.push(f); }, // fn(on) when the visitor changes the setting
    narrow: () => innerWidth < 768, // true on a phone's width
    context(fn) { const c = L.gsap.context(fn, el); owned.ctx.push(c); return c; }, // put every tween and trigger in here: it is reverted on clean-up
    progress(fn) { const off = follow(() => { const b = box(); return -b.top / Math.max(1, b.height - innerHeight); }, safe(fn)); owned.offs.push(off); return off; }, // fn(p): 0 when the act's top meets the top of the screen, 1 when its end meets the bottom
    enter(fn) { const off = follow(() => 1 - box().top / innerHeight, safe(fn)); owned.offs.push(off); return off; }, // fn(p): the seam in. 0 when the act shows at the bottom edge, 1 when it fills the screen
    leave(fn) { const off = follow(() => 1 - box().bottom / innerHeight, safe(fn)); owned.offs.push(off); return off; }, // fn(p): the seam out. 0 when its end shows at the bottom edge, 1 when it is gone
    share(name, value) { L.shared.set(name, value); owned.shared.push(name); for (const f of L.waiting.get(name) || []) f(value); }, // hand something over the seam under a name: an element, a place, a colour, a uniform
    shared(name, fn) { const f = safe(fn); if (L.shared.has(name)) f(L.shared.get(name)); L.waiting.set(name, [...(L.waiting.get(name) || []), f]); }, // fn(value) with what another act shared, now or when it does
    get renderer() { return ensureRenderer(); }, // the page's one WebGLRenderer, for render targets; null without WebGL
    view(target, api) { if (!ensureRenderer()) return null; const v = { el: target, ...api }; for (const k of ['render', 'resize', 'still']) if (v[k]) v[k] = safe(v[k].bind(v)); L.views.add(v); owned.views.push(v); return v; }, // draw over target's box in the shared canvas: { render(renderer, rect, dt, t), resize(rect), still() }. Runs only on screen; still() returns true when the picture has not changed, and then no frame is drawn. Null without WebGL
    frame(fn) { const run = safe(fn), f = (dt, t) => { const b = box(); if (b.bottom > 0 && b.top < innerHeight) run(dt, t); }; L.frames.add(f); owned.frames.push(f); return () => L.frames.delete(f); }, // fn(dt, t) on the page's one clock, only while the act is on screen; returns a stop
    get lenis() { return L.lenis; }, // the smooth scroller, or null; use it to scroll to a place
  };
  let cleanup = null;
  try { cleanup = def.mount(el, stage); } catch (e) { console.error(`ff-stage: act ${id} failed to mount`, e); el.classList.add('ff-act-failed'); }
  el.ffDispose = () => {
    try { if (typeof cleanup === 'function') cleanup(); } catch { /* keep disposing */ }
    for (const v of owned.views) L.views.delete(v);
    for (const f of owned.frames) L.frames.delete(f);
    for (const f of owned.reduced) L.onReduced.delete(f);
    for (const off of owned.offs) off();
    for (const c of owned.ctx) c.revert();
    for (const n of owned.shared) L.shared.delete(n);
  };
}
