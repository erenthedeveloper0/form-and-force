// SPDX-License-Identifier: MIT
// Probes that run inside a rendered page, shared by audit_page.mjs and
// interaction_check.mjs. Each is a plain function passed to page.evaluate or
// installed with addInitScript, so it must not close over anything here.
//
//   UNREVEALED   content still invisible while it is on screen, after the page was
//                scrolled through: a reveal that never fired, or one reduced motion left hidden
//   revealPass   drives UNREVEALED from Node: scroll through, then re-check each suspect in view
//   IMAGE_FACTS  images stretched out of their proportions, or shown larger than
//                their files (soft), with the element and the sizes
//   LIFECYCLE    installed before page scripts: counts listeners, observers,
//                intervals and animation frames, so a second initialisation or a
//                leak after navigation can be seen instead of guessed
//   LIFECYCLE_READ  what LIFECYCLE counted, plus GSAP's tweens and ScrollTriggers when present
//   SETTLED      whether anything finite is still animating (CSS, Web Animations, GSAP)
//   ASSERT       checks such as visible:, hidden:, attr:, focus: against the page now
//   waitSettled  from Node: wait for SETTLED instead of a fixed time
//
// Facts, not verdicts: an element can be hidden on purpose. The exclusions below
// leave out what is hidden by design (closed menus, dialogs, tabs, slides, absolutely
// placed hover previews and trails, pictures a canvas draws in their place). Text
// revealed word by word inside a visible heading is not seen.

/* eslint-disable no-undef */

// Content that stays invisible while it is on screen: a reveal that never fired, or one that
// reduced motion left hidden. Called repeatedly during a scroll pass ({ action: 'scan' } looks at
// what is in the viewport now), then { action: 'report' } lists what was never seen visible, and
// { action: 'focus', id } / { action: 'check', id } bring one suspect into view and look again.
// State lives on window between calls; the page's DOM is never written to.
export const UNREVEALED = ({ action = 'scan', id = null, limit = 12 } = {}) => {
  const de = document.documentElement;
  const st = window.__ffReveal || (window.__ffReveal = { ids: new WeakMap(), els: [], next: 1, hidden: new Map(), visible: new Set() });
  const idOf = (el) => { let i = st.ids.get(el); if (!i) { i = st.next++; st.ids.set(el, i); st.els[i] = el; } return i; };
  const sel = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) return s + '#' + el.id;
    const c = (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
    return c.length ? s + '.' + c.join('.') : s;
  };
  // Hidden by design: closed or off-screen interface, alternative slides, assistive-only text.
  const BY_DESIGN = 'nav,[role=navigation],dialog:not([open]),[role=dialog],[role=menu],[role=listbox],[role=tooltip],[role=tabpanel],[aria-hidden=true],[inert],[hidden],details:not([open]),[aria-roledescription=slide],[aria-roledescription=carousel],template,noscript,.sr-only,.visually-hidden';
  const fixedAncestor = (el) => { for (let e = el; e && e !== de; e = e.parentElement) if (getComputedStyle(e).position === 'fixed') return true; return false; };
  // null: not rendered at all (display none), so not a reveal. false: visible. Otherwise what hides it.
  const hiddenBy = (el) => {
    for (let e = el; e && e !== document.body && e !== de; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none') return null;
      if (Number(cs.opacity) < 0.05) return { by: e, how: `opacity ${Number(cs.opacity).toFixed(2)}` };
      const inset = /^inset\(([^)]*)\)/.exec(cs.clipPath || '');
      if (inset) {
        const v = inset[1].replace(/round.*$/, '').trim().split(/\s+/).map((x) => (x.endsWith('%') ? parseFloat(x) : null));
        const [t, r = t, b = t, l = r] = v;
        if ((t !== null && b !== null && t + b >= 99.5) || (l !== null && r !== null && l + r >= 99.5)) return { by: e, how: `clip-path ${cs.clipPath.slice(0, 40)}` };
      }
      if (e === el && cs.visibility === 'hidden') return { by: e, how: 'visibility hidden' };
    }
    return false;
  };
  const describe = (el, h) => {
    const text = (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ');
    return `${sel(el)}${text ? ` "${text.slice(0, 32)}"` : ''}: ${h.how}${h.by !== el ? ` (on ${sel(h.by)})` : ''}`;
  };
  if (action === 'focus') { const el = st.els[id]; if (el) el.scrollIntoView({ block: 'center' }); return !!el; }
  if (action === 'check') { const el = st.els[id]; if (!el || !el.isConnected) return false; const h = hiddenBy(el); return h ? describe(el, h) : false; }
  if (action === 'report') {
    const byRoot = new Map();   // one entry per hiding ancestor: twenty words under one hidden block are one defect
    for (const [i, x] of st.hidden) if (!st.visible.has(i) && !byRoot.has(x.root)) byRoot.set(x.root, { id: i, desc: x.desc });
    return [...byRoot.values()].slice(0, limit);
  }
  const root = document.querySelector('main,[role=main]') || document.body;
  for (const el of root.querySelectorAll('h1,h2,h3,h4,p,li,img,picture,video,figure,blockquote,a[href],button')) {
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || r.bottom <= 0 || r.top >= window.innerHeight) continue;   // only what is on screen now
    if (r.right <= 0 || r.left >= window.innerWidth) continue;                                 // parked off the side, or in a scroller
    if (el.closest(BY_DESIGN) || fixedAncestor(el)) continue;
    const isMedia = /^(IMG|PICTURE|VIDEO|FIGURE)$/.test(el.tagName);
    if (!isMedia && (el.innerText || el.textContent || '').trim().length < 2) continue;
    const h = hiddenBy(el);
    if (h === null) continue;
    if (h) {
      // Hidden on purpose, and not a reveal: absolutely placed previews and trails that appear on hover,
      // and pictures a canvas draws in their place (their DOM copies are hidden).
      let placed = false;
      for (let e = el; e && !placed; e = e === h.by ? null : e.parentElement) placed = /absolute|fixed/.test(getComputedStyle(e).position);
      if (placed) continue;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      if ([...document.querySelectorAll('canvas')].some((c) => { const b = c.getBoundingClientRect(); return b.width > 40 && cx >= b.left && cx <= b.right && cy >= b.top && cy <= b.bottom; })) continue;
    }
    const i = idOf(el);
    if (!h) st.visible.add(i);
    else if (!st.hidden.has(i)) st.hidden.set(i, { desc: describe(el, h), root: idOf(h.by) });
  }
  return st.hidden.size;
};

// How images are presented: proportions kept, and files large enough for the size they are shown at.
export const IMAGE_FACTS = () => {
  const sel = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) return s + '#' + el.id;
    const c = (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
    return c.length ? s + '.' + c.join('.') : s;
  };
  const name = (i) => { const src = i.currentSrc || i.getAttribute('src') || ''; return src.startsWith('data:') ? '(inline)' : src.split('/').pop().split('?')[0].slice(0, 40); };
  const dpr = window.devicePixelRatio || 1;
  const distorted = [], soft = [];
  let shown = 0;
  for (const i of document.images) {
    const r = i.getBoundingClientRect();
    if (!i.complete || !i.naturalWidth || r.width * r.height < 2500) continue;
    const cs = getComputedStyle(i);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    shown++;
    if (/\.svg(\?|$)/i.test(i.currentSrc || i.src)) continue;          // vectors scale without loss
    // object-fit fill (the default) stretches a picture into a box of another shape.
    const natural = i.naturalWidth / i.naturalHeight, box = r.width / r.height;
    if (cs.objectFit === 'fill' && Math.abs(box / natural - 1) > 0.04) distorted.push(`${sel(i)} ${name(i)}: ${i.naturalWidth}x${i.naturalHeight} shown at ${Math.round(r.width)}x${Math.round(r.height)} (${Math.round((box / natural - 1) * 100)}% out of proportion)`);
    // The file must cover the box: cover crops scale by the larger ratio.
    const sx = r.width / i.naturalWidth, sy = r.height / i.naturalHeight;
    const scale = cs.objectFit === 'none' ? 1 : /contain|scale-down/.test(cs.objectFit) ? Math.min(sx, sy) : Math.max(sx, sy);
    if (r.width >= 200 && scale * dpr > 1.25) soft.push(`${sel(i)} ${name(i)}: ${i.naturalWidth}px wide file shown ${scale.toFixed(1)}x larger at ${Math.round(r.width)}px (device pixel ratio ${dpr})`);
  }
  return { shown, distorted: distorted.slice(0, 8), soft: soft.slice(0, 8) };
};

// Installed before any page script. Counts what initialisation adds and cleanup removes.
export const LIFECYCLE = () => {
  if (window.__ffLife) return;
  const life = (window.__ffLife = { doc: Math.random().toString(36).slice(2, 10), listeners: new Map(), observers: { created: 0, live: new Set() }, intervals: new Set(), raf: 0 });
  const label = (t) => {
    if (t === window) return 'window';
    if (t === document) return 'document';
    if (!t || !t.tagName) return (t && t.constructor && t.constructor.name) || 'object';
    let s = t.tagName.toLowerCase();
    if (t.id) return s + '#' + t.id;
    const c = (typeof t.className === 'string' ? t.className : '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
    return c.length ? s + '.' + c.join('.') : s;
  };
  // One record per target and type: the live handlers, each with the text of its code.
  const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener;
  const capture = (o) => (typeof o === 'boolean' ? o : !!(o && o.capture));
  EventTarget.prototype.addEventListener = function (type, fn, opts) {
    try {
      if (fn && (typeof fn === 'function' || typeof fn.handleEvent === 'function')) {
        let byType = life.listeners.get(this);
        if (!byType) { byType = new Map(); life.listeners.set(this, byType); }
        const list = byType.get(type) || [];
        if (!list.some((x) => x.fn === fn && x.capture === capture(opts))) {
          list.push({ fn, capture: capture(opts), code: String(typeof fn === 'function' ? fn : fn.handleEvent).slice(0, 400), once: !!(opts && opts.once) });
          byType.set(type, list);
        }
        if (opts && opts.signal && typeof opts.signal.addEventListener === 'function') {
          add.call(opts.signal, 'abort', () => { const l = byType.get(type) || []; byType.set(type, l.filter((x) => x.fn !== fn)); }, { once: true });
        }
      }
    } catch { /* never break the page */ }
    return add.call(this, type, fn, opts);
  };
  EventTarget.prototype.removeEventListener = function (type, fn, opts) {
    try {
      const byType = life.listeners.get(this);
      if (byType && byType.has(type)) byType.set(type, byType.get(type).filter((x) => !(x.fn === fn && x.capture === capture(opts))));
    } catch { /* never break the page */ }
    return remove.call(this, type, fn, opts);
  };
  life.label = label;
  for (const name of ['IntersectionObserver', 'ResizeObserver', 'MutationObserver']) {
    const Real = window[name];
    if (!Real) continue;
    window[name] = class extends Real {
      constructor(...a) { super(...a); life.observers.created++; this.__ffName = name; }
      observe(...a) { life.observers.live.add(this); return super.observe(...a); }
      disconnect() { life.observers.live.delete(this); return super.disconnect(); }
    };
  }
  const si = window.setInterval, ci = window.clearInterval;
  window.setInterval = function (...a) { const id = si.apply(this, a); life.intervals.add(id); return id; };
  window.clearInterval = function (id) { life.intervals.delete(id); return ci.call(this, id); };
  const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = function (cb) { life.raf++; return raf.call(this, cb); };
};

// Read what LIFECYCLE counted. Optionally measure animation frames requested over `idleMs`.
export const LIFECYCLE_READ = async ({ idleMs = 0 } = {}) => {
  const life = window.__ffLife;
  if (!life) return null;
  let listeners = 0;
  const duplicates = [];
  for (const [target, byType] of life.listeners) {
    if (target !== window && target !== document && target.isConnected === false) continue;   // detached: unreachable, though not freed
    for (const [type, list] of byType) {
      const live = list.filter((x) => !x.once);
      listeners += live.length;
      // The same code attached twice to one element for one event: almost always a second initialisation.
      // Not on window or document, where several instances of one component legitimately share a handler's code.
      if (target === window || target === document || !target.tagName) continue;
      const byCode = new Map();
      for (const x of live) if (!/\[native code\]/.test(x.code)) byCode.set(x.code, (byCode.get(x.code) || 0) + 1);
      for (const [code, n] of byCode) if (n > 1 && code.length > 12) duplicates.push(`${life.label(target)} "${type}" ×${n}`);
    }
  }
  let rafPerSecond = null;
  if (idleMs > 0) {
    const before = life.raf;
    await new Promise((r) => setTimeout(r, idleMs));
    rafPerSecond = Math.round(((life.raf - before) * 1000) / idleMs);
  }
  const g = window.gsap;
  const st = window.ScrollTrigger || (g && g.core && g.core.globals && g.core.globals().ScrollTrigger);
  return {
    doc: life.doc, listeners, duplicates: duplicates.slice(0, 10), observers: life.observers.live.size, intervals: life.intervals.size, rafPerSecond,
    gsapTweens: g && g.globalTimeline ? g.globalTimeline.getChildren(true, true, true).length : null,
    scrollTriggers: st && typeof st.getAll === 'function' ? st.getAll().length : null,
  };
};

// True when no finite animation is still running: CSS animations and transitions, Web Animations, GSAP tweens.
export const SETTLED = () => {
  const running = (document.getAnimations ? document.getAnimations() : []).filter((a) => {
    if (a.playState !== 'running') return false;
    const t = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : null;
    return !(t && t.endTime === Infinity);
  }).length;
  const g = window.gsap;
  const tweens = g && g.globalTimeline ? g.globalTimeline.getChildren(true, true, false).filter((t) => t.isActive() && t.repeat() !== -1).length : 0;
  return running + tweens === 0;
};

// From Node, with a Playwright page: wait until nothing finite is animating, up to `max` ms.
export async function waitSettled(page, max = 2000) {
  const end = Date.now() + max;
  while (Date.now() < end) {
    if (await page.evaluate(SETTLED).catch(() => true)) return true;
    await new Promise((r) => setTimeout(r, 60));
  }
  return false;
}

// Scroll the page through at the viewport's height, noting what is hidden while on screen; then bring
// each suspect into view, let it settle, and keep only what is still hidden. Returns the facts.
export async function revealPass(page, viewportHeight, { maxSteps = 80, recheck = 12 } = {}) {
  const height = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));
  const step = Math.max(200, Math.round(viewportHeight * 0.6));
  let steps = 0;
  for (let y = 0; steps < maxSteps; y += step, steps++) {
    await page.evaluate((v) => window.scrollTo(0, v), Math.min(y, Math.max(0, height - viewportHeight)));
    await new Promise((r) => setTimeout(r, 160));
    await page.evaluate(UNREVEALED, { action: 'scan' });
    if (y >= height - viewportHeight) break;
  }
  const suspects = await page.evaluate(UNREVEALED, { action: 'report', limit: recheck });
  const still = [];
  for (const s of suspects) {
    await page.evaluate(UNREVEALED, { action: 'focus', id: s.id });
    await waitSettled(page, 1500);
    await new Promise((r) => setTimeout(r, 250));
    const h = await page.evaluate(UNREVEALED, { action: 'check', id: s.id });
    if (h) still.push(h);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  return { count: still.length, samples: still.slice(0, 8), rechecked: suspects.length, steps: steps + 1, sampledToEnd: steps < maxSteps };
}

// Check parsed assertions against the page now. Each assertion is { kind, sel, name, value, n, text }.
// Returns [{ ok, said }], where `said` describes what was actually found.
export const ASSERT = (list) => {
  const de = document.documentElement;
  const sel = (el) => {
    if (!el || !el.tagName) return String(el);
    let s = el.tagName.toLowerCase();
    if (el.id) return s + '#' + el.id;
    const c = (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
    return c.length ? s + '.' + c.join('.') : s;
  };
  const hiddenBy = (el) => {
    if (el.hidden || el.closest('[hidden]')) return 'the hidden attribute';
    for (let e = el; e && e !== de; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none') return `display none${e !== el ? ` on ${sel(e)}` : ''}`;
      if (Number(cs.opacity) < 0.05) return `opacity ${Number(cs.opacity).toFixed(2)}${e !== el ? ` on ${sel(e)}` : ''}`;
      if (e === el && cs.visibility === 'hidden') return 'visibility hidden';
      const inset = /^inset\(([^)]*)\)/.exec(cs.clipPath || '');
      if (inset) {
        const v = inset[1].replace(/round.*$/, '').trim().split(/\s+/).map((x) => (x.endsWith('%') ? parseFloat(x) : null));
        const [t, r = t, b = t, l = r] = v;
        if ((t !== null && b !== null && t + b >= 99.5) || (l !== null && r !== null && l + r >= 99.5)) return `clip-path${e !== el ? ` on ${sel(e)}` : ''}`;
      }
    }
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return 'no size';
    return null;
  };
  const one = (q) => { try { return document.querySelector(q); } catch { return undefined; } };
  return list.map((a) => {
    const el = a.sel ? one(a.sel) : null;
    if (el === undefined) return { ok: false, said: `"${a.sel}" is not a valid selector` };
    switch (a.kind) {
      case 'visible': {
        if (!el) return { ok: false, said: 'it is not in the page' };
        const h = hiddenBy(el);
        return h ? { ok: false, said: `it is hidden by ${h}` } : { ok: true, said: 'visible' };
      }
      case 'hidden': {
        if (!el) return { ok: true, said: 'not in the page' };
        const h = hiddenBy(el);
        return h ? { ok: true, said: `hidden by ${h}` } : { ok: false, said: 'it is visible' };
      }
      case 'attr': {
        if (!el) return { ok: false, said: 'it is not in the page' };
        const has = el.hasAttribute(a.name), v = el.getAttribute(a.name);
        if (a.value === null) return a.absent ? { ok: !has, said: has ? `${a.name}="${v}"` : `no ${a.name}` } : { ok: has, said: has ? `${a.name}="${v}"` : `no ${a.name}` };
        return { ok: v === a.value, said: has ? `${a.name}="${v}"` : `no ${a.name}` };
      }
      case 'focus': case 'focus-in': {
        const f = document.activeElement;
        const ok = !!(f && f !== document.body && (a.kind === 'focus' ? f.matches(a.sel) : !!f.closest(a.sel)));
        return { ok, said: f && f !== document.body ? `focus is on ${sel(f)}` : 'nothing has focus' };
      }
      case 'text': {
        if (!el) return { ok: false, said: 'it is not in the page' };
        const t = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
        return { ok: t.includes(a.text), said: `its text is "${t.slice(0, 60)}"` };
      }
      case 'count': {
        let n;
        try { n = document.querySelectorAll(a.sel).length; } catch { return { ok: false, said: `"${a.sel}" is not a valid selector` }; }
        return { ok: n === a.n, said: `${n} found` };
      }
      case 'url': return { ok: location.href.includes(a.text), said: `the address is ${location.pathname}${location.search}${location.hash}` };
      case 'in-view': {
        if (!el) return { ok: false, said: 'it is not in the page' };
        const r = el.getBoundingClientRect();
        const ok = r.bottom > 0 && r.top < window.innerHeight * 0.9;
        return { ok, said: `its top is at ${Math.round(r.top)}px` };
      }
      default: return { ok: false, said: `unknown check ${a.kind}` };
    }
  });
};
