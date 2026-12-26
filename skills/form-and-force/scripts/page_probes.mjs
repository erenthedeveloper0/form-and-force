// SPDX-License-Identifier: MIT
// Probes that run inside a rendered page, shared by audit_page.mjs and
// interaction_check.mjs. Each is a plain function passed to page.evaluate or
// installed with addInitScript, so it must not close over anything here.
//
//   UNREVEALED   content still invisible while it is on screen, after the page was
//                scrolled through: a reveal that never fired, or one reduced motion left hidden
//   revealPass   drives UNREVEALED from Node: scroll through, then re-check each suspect in view
//   CLIPPED_TEXT headings whose letters are cut by a box around them
//   PICTURES_AND_WEIGHT  how many pictures a visitor can see, and what the page weighs
//   IMAGE_FACTS  images stretched out of their proportions, or shown larger than
//                their files (soft), with the element and the sizes
//   LIFECYCLE    installed before page scripts: counts listeners, observers,
//                intervals and animation frames, so a second initialisation or a
//                leak after navigation can be seen instead of guessed
//   LIFECYCLE_READ  what LIFECYCLE counted, plus GSAP's tweens and ScrollTriggers when present
//   SETTLED      whether anything finite is still animating (CSS, Web Animations, GSAP)
//   ASSERT       checks such as visible:, hidden:, attr:, focus: against the page now
//   waitSettled  from Node: wait for SETTLED instead of a fixed time
//   REVEALS      what an element does as it scrolls into view: fades, rises, opens a clip,
//                scales, slides or unblurs, measured from its computed style before and after
//   revealVocabulary  drives REVEALS from Node and counts each kind of entrance: "every
//                section fades up" becomes a number instead of an impression
//   PACE         how evenly the page scrolls at a steady speed, and the section where it stumbles.
//                The method is reimplemented from taste-skill (https://github.com/Leonxlnx/taste-skill
//                @ bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb, skills/taste-skill/scripts/perf.mjs),
//                Copyright (c) 2026 Leonxlnx, MIT: assets/kit/licenses/taste-skill.txt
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
  const shownElsewhere = (el) => {
    const own = /^(IMG|VIDEO)$/.test(el.tagName) ? el : el.querySelector('img, video'), file = own && (own.currentSrc || own.src);
    return !!file && [...document.querySelectorAll('img, video')].some((m) => {
      if (m === own || (m.currentSrc || m.src) !== file) return false;
      const b = m.getBoundingClientRect();
      return b.width > 40 && b.height > 40 && b.bottom > 0 && b.top < innerHeight && !hiddenBy(m);
    });
  };
  if (action === 'focus') { const el = st.els[id]; if (el) el.scrollIntoView({ block: 'center' }); return !!el; }
  if (action === 'check') { const el = st.els[id]; if (!el || !el.isConnected) return false; const h = hiddenBy(el); return h && !(/^(IMG|PICTURE|VIDEO|FIGURE)$/.test(el.tagName) && shownElsewhere(el)) ? describe(el, h) : false; }
  // Where in the scroll a pinned scene holds this element: scrolling to the element itself only reaches the scene's start.
  if (action === 'pins') {
    const el = st.els[id], T = window.ScrollTrigger, held = [];
    if (!el) return held;
    if (T && T.getAll) held.push(...T.getAll().filter((t) => t.pin && t.pin.contains(el) && t.end > t.start).map((t) => [t.start, t.end]));
    // A scene may also be held by position: sticky, for as long as the box around it is taller than it is.
    for (let a = el; a.parentElement && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a); if (cs.position !== 'sticky' || cs.top === 'auto') continue;
      const box = a.parentElement.getBoundingClientRect(), from = box.top + scrollY - (parseFloat(cs.top) || 0), to = from + box.height - a.offsetHeight;
      if (to > from + 1) held.push([from, to]);
    }
    return held.slice(0, 2);
  }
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
      // A picture that another element is showing right now (the travelling copy of a staged scene) is seen.
      if (isMedia && shownElsewhere(el)) { st.visible.add(idOf(el)); continue; }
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
  // The size a picture is drawn at. The rectangle around a turned picture has another shape than the picture, so for
  // those the size is the layout box times the scale of every transform above it.
  const drawnAt = (el) => {
    const r = el.getBoundingClientRect();
    let m = new DOMMatrix(), turned = false;
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const cs = getComputedStyle(e), own = new DOMMatrix();
      if (cs.rotate && cs.rotate !== 'none') {
        const [angle, ...axis] = cs.rotate.split(' ').reverse(), deg = parseFloat(angle) * (/rad$/.test(angle) ? 180 / Math.PI : 1);
        const [x, y, z] = axis.length === 3 ? axis.reverse().map(Number) : ({ x: [1, 0, 0], y: [0, 1, 0] })[axis[0]] || [0, 0, 1];
        own.rotateAxisAngleSelf(x, y, z, deg);
      }
      if (cs.scale && cs.scale !== 'none') { const [x, y = x] = cs.scale.split(' ').map(Number); own.scaleSelf(x, y); }
      if (cs.transform !== 'none') own.multiplySelf(new DOMMatrix(cs.transform));
      if (Math.abs(own.m12) + Math.abs(own.m21) + Math.abs(own.m13) + Math.abs(own.m23) > 0.001) turned = true;
      m = own.multiply(m);
    }
    return turned ? { width: el.offsetWidth * Math.hypot(m.m11, m.m12, m.m13), height: el.offsetHeight * Math.hypot(m.m21, m.m22, m.m23) } : r;
  };
  for (const i of document.images) {
    const r = drawnAt(i);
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

// Display text whose ink is cut by a box around it: a mask left behind after a reveal, a descender under a
// section's edge, a first letter lost to a hanging indent. The ink is measured from the glyphs (a line box is
// taller than what it draws), each line against every ancestor that clips it. Text in a moving or scrolling row,
// and text that leaves the side of the whole screen, is cut on purpose and is left out.
export const CLIPPED_TEXT = async () => {
  const frames = (n) => new Promise((r) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); });
  const pen = document.createElement('canvas').getContext('2d');
  const name = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '');
  const clipBox = (a) => {
    const cs = getComputedStyle(a), r = a.getBoundingClientRect();
    const box = { left: -1e9, right: 1e9, top: -1e9, bottom: 1e9 };
    const hides = (v) => v === 'hidden' || v === 'clip';
    if (hides(cs.overflowX) && r.width < innerWidth - 2) { box.left = r.left; box.right = r.right; }
    if (hides(cs.overflowY)) { box.top = r.top; box.bottom = r.bottom; }
    const m = /^inset\(([^)]*?)(?:\s+round.*)?\)$/.exec(cs.clipPath);
    if (m) {
      const v = m[1].trim().split(/\s+/), q = [v[0], v[1] ?? v[0], v[2] ?? v[0], v[3] ?? v[1] ?? v[0]];
      const px = (t, side) => (/%$/.test(t) ? (parseFloat(t) / 100) * side : parseFloat(t) || 0);
      box.top = Math.max(box.top, r.top + px(q[0], r.height)); box.right = Math.min(box.right, r.right - px(q[1], r.width));
      box.bottom = Math.min(box.bottom, r.bottom - px(q[2], r.height)); box.left = Math.max(box.left, r.left + px(q[3], r.width));
    }
    return box;
  };
  const out = [], was = scrollY;
  for (const el of [...document.querySelectorAll('h1, h2, h3')].slice(0, 40)) {
    if (el.closest('[aria-hidden="true"], [inert], dialog:not([open])')) continue;
    // Bringing a line into view also scrolls the mask around it, which no visitor can do: put the masks back.
    const masks = [];
    for (let m = el.parentElement; m && m !== document.body && m !== document.documentElement; m = m.parentElement) if (/hidden/.test(getComputedStyle(m).overflow)) masks.push([m, m.scrollTop, m.scrollLeft]);
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    for (const [m, top, left] of masks) m.scrollTo({ top, left, behavior: 'instant' });
    await frames(8);
    const cs = getComputedStyle(el), size = parseFloat(cs.fontSize);
    if (!(size >= 20) || cs.visibility === 'hidden' || !el.getClientRects().length) continue;
    const measure = () => {
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange(), lines = [];
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (!n.data.trim()) continue;
        let host = n.parentElement, hidden = false;
        for (let a = host; a; a = a.parentElement) { const c = getComputedStyle(a); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05 || (a.getBoundingClientRect().width <= 2 && a.getBoundingClientRect().height <= 2)) { hidden = true; break; } if (a === el) break; }
        // One slice of a letter that a part draws out of several (heads, stems and feet): its own cut is how it is made.
        if (hidden || (getComputedStyle(host).clipPath !== 'none' && host.closest('[aria-hidden="true"]'))) continue;
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) if (r.width > 2) lines.push({ r, host, text: n.data });
      }
      let worst = null;
      for (const { r, host, text } of lines) {
        const c = getComputedStyle(host), fs = parseFloat(c.fontSize);
        pen.font = `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
        const m = pen.measureText(c.textTransform === 'uppercase' ? text.toUpperCase() : text), k = r.height / ((m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) || r.height);
        const base = r.top + m.fontBoundingBoxAscent * k, ink = { left: r.left, right: r.right, top: base - m.actualBoundingBoxAscent * k, bottom: base + m.actualBoundingBoxDescent * k };
        for (let a = host; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
          const b = clipBox(a);
          if (b.right - b.left <= 2 || b.bottom - b.top <= 2) break;   // kept for a screen reader only
          // Wholly off a stage as tall as the screen: a held scene has not brought it in yet. A mask as high as its line is no stage.
          if (b.bottom - b.top > innerHeight * 0.6 && (ink.top >= b.bottom || ink.bottom <= b.top || ink.left >= b.right || ink.right <= b.left)) break;
          const side = Math.max(b.left - ink.left, ink.right - b.right), end = Math.max(b.top - ink.top, ink.bottom - b.bottom);
          if (side > Math.max(3, fs * 0.08) || end > Math.max(2, fs * 0.05)) { const cut = Math.round(Math.max(side, end)); if (!worst || cut > worst.cut) worst = { el: name(el), by: name(a), cut, text: text.trim().slice(0, 40), way: side > end ? 'at the side' : 'above or below' }; }
        }
      }
      return worst;
    };
    // A line that is still coming in is not cut off: it gets the time of an entrance to arrive.
    let worst = measure();
    for (let k = 0; worst && k < 7; k++) { await new Promise((r) => setTimeout(r, 200)); worst = measure(); }
    if (worst) out.push(worst);
  }
  scrollTo({ top: was, behavior: 'instant' });
  return out;
};

// What the page shows, and what it costs to show. Pictures are the distinct raster images, films and coded
// surfaces a visitor can see at a size worth looking at (200 x 140 CSS px), wherever they come from: <img>,
// <video>, <canvas> or a CSS background. Weight is read after the whole page has been scrolled, so lazy images
// count; a cross-origin file that hides its size is counted in `unsized`, never guessed.
export const PICTURES_AND_WEIGHT = () => {
  const big = (r) => r.width >= 200 && r.height >= 140;
  const shown = (e) => { const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden'; };
  const raster = new Set(), oversized = [];
  const dpr = window.devicePixelRatio || 1;
  for (const i of document.images) {
    const r = i.getBoundingClientRect(), src = i.currentSrc || i.src;
    if (!src || !i.naturalWidth || !big(r) || !shown(i) || /\.svg(\?|$)|^data:image\/svg/i.test(src)) continue;
    raster.add(src);
    const need = Math.max(r.width / i.naturalWidth, r.height / i.naturalHeight) * Math.max(dpr, 2);   // a sharp file for a 2x screen
    if (need < 1 / 2.2) oversized.push(`${src.startsWith('data:') ? '(inline)' : src.split('/').pop().split('?')[0].slice(0, 40)}: ${i.naturalWidth}px wide, shown at ${Math.round(r.width)}px`);
  }
  for (const e of document.querySelectorAll('body, body *')) {
    const cs = getComputedStyle(e);
    if (!/url\(/.test(cs.backgroundImage) || cs.display === 'none' || !big(e.getBoundingClientRect())) continue;
    for (const m of cs.backgroundImage.matchAll(/url\(["']?(.*?)["']?\)/g)) if (!/\.svg(\?|$)|^data:image\/svg/i.test(m[1])) raster.add(m[1]);
  }
  const boxes = (q) => [...document.querySelectorAll(q)].filter((e) => big(e.getBoundingClientRect()) && shown(e)).length;
  const kb = { image: 0, script: 0, font: 0, style: 0, media: 0, other: 0 };
  let unsized = 0, heaviest = null;
  for (const e of performance.getEntriesByType('resource')) {
    const size = e.encodedBodySize || e.transferSize || 0;
    const file = e.name.split(/[?#]/)[0];
    const kind = /\.(?:jpe?g|png|webp|avif|gif)$/i.test(file) || e.initiatorType === 'img' ? 'image' : /\.(?:woff2?|ttf|otf)$/i.test(file) ? 'font' : /\.(?:mp4|webm|mov|m4v|mp3)$/i.test(file) || /^(?:video|audio)$/.test(e.initiatorType) ? 'media' : /\.m?js$/i.test(file) || e.initiatorType === 'script' ? 'script' : /\.css$/i.test(file) ? 'style' : 'other';
    if (!size && !file.startsWith('data:') && !file.startsWith('blob:')) unsized++;
    kb[kind] += size / 1024;
    if (kind === 'image' && (!heaviest || size / 1024 > heaviest.kb)) heaviest = { file: file.split('/').pop().slice(0, 50), kb: Math.round(size / 1024) };
  }
  for (const k in kb) kb[k] = Math.round(kb[k]);
  return { pictures: { raster: raster.size, video: boxes('video'), canvas: boxes('canvas') },
    weight: { kb, totalKb: Object.values(kb).reduce((a, b) => a + b, 0), heaviest, oversized: oversized.slice(0, 8), oversizedCount: oversized.length, unsized } };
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
  // A page that is still behind its opening (the kit's, html.ff-opening) is not the page yet. The kit ends it by itself.
  await page.waitForFunction(() => !document.documentElement.classList.contains('ff-opening'), null, { timeout: 12000, polling: 100 }).catch(() => null);
  const end = Date.now() + max;
  while (Date.now() < end) {
    if (await page.evaluate(SETTLED).catch(() => true)) return true;
    await new Promise((r) => setTimeout(r, 60));
  }
  return false;
}

// From Node: wait until the screen has looked the same for `still` ms, up to `max` ms. A scene may start by itself a moment
// after one has arrived, and take a second to end: a fixed wait photographs it half way, and whoever judges the picture
// judges a ghost. Returns whether anything moved meanwhile, and whether it came to rest.
export async function waitStill(page, { still = 700, max = 3500 } = {}) {
  const look = () => page.screenshot({ type: 'jpeg', quality: 30, scale: 'css' }).catch(() => null);
  const end = Date.now() + max; let last = await look(), since = Date.now(), moved = false;
  while (Date.now() - since < still) {
    if (Date.now() > end) return { moved, rest: false };
    await new Promise((r) => setTimeout(r, 160));
    const now = await look();
    if (!last || !now || !now.equals(last)) { moved = true; since = Date.now(); last = now; }
  }
  return { moved, rest: true };
}

// Put the page at y and see that it stays there. A smooth-scroll library that still glides from the last wheel takes a jump
// back in the next frame, and whatever is photographed then is another screen. True when it stayed. A page that holds a place
// of its own (scroll-snap, a locked body) is left where it is once it has stood there for a second: the last pixels of a glide
// look the same for a moment.
export async function holdAt(page, y, { max = 6000, own = 1100, wait = 140 } = {}) {
  const end = Date.now() + max; let was = null, since = Date.now();
  do {
    await page.evaluate((to) => window.scrollTo({ top: to, behavior: 'instant' }), y);
    await new Promise((r) => setTimeout(r, wait));
    const { at, want } = await page.evaluate((to) => ({ at: window.scrollY, want: Math.min(to, Math.max(0, document.documentElement.scrollHeight - window.innerHeight)) }), y);
    if (Math.abs(at - want) <= 2) return true;
    if (was === null || Math.abs(at - was) >= 1) { was = at; since = Date.now(); } else if (Date.now() - since > own) return false;
  } while (Date.now() < end);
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
    let h = await page.evaluate(UNREVEALED, { action: 'check', id: s.id });
    // Inside a pinned scene its moment comes further down the same screen: play the scene before calling it hidden.
    if (h) for (const [from, to] of await page.evaluate(UNREVEALED, { action: 'pins', id: s.id })) {
      for (let k = 1; h && k <= 8; k++) {
        await page.evaluate((y) => window.scrollTo(0, y), from + ((to - from) * k) / 8 - 2);
        await new Promise((r) => setTimeout(r, 450));
        h = await page.evaluate(UNREVEALED, { action: 'check', id: s.id });
      }
      if (!h) break;
    }
    // A busy machine plays an entrance late. What is still not there after three more seconds in view is hidden.
    if (h) { await page.evaluate(UNREVEALED, { action: 'focus', id: s.id }); for (let k = 0; h && k < 10; k++) { await new Promise((r) => setTimeout(r, 300)); h = await page.evaluate(UNREVEALED, { action: 'check', id: s.id }); } }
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

// What each element below the first screen does on its way into view. { action: 'snap' } records
// every candidate's computed opacity, transform, clip-path and filter while it is still off screen;
// { action: 'check' } compares the candidates that are now inside the viewport and have had time to
// settle; { action: 'report' } counts the entrances by kind. Only an element's own style is read, so
// a child that merely inherits its parent's fade is not counted twice.
export const REVEALS = ({ action = 'snap' } = {}) => {
  const W = window;
  const st = (W.__ffReveals = W.__ffReveals || { items: [], seen: 0 });
  const vh = innerHeight;
  const read = (el) => {
    const cs = getComputedStyle(el);
    let ty = 0, tx = 0, sc = 1;
    const m = cs.transform && cs.transform !== 'none' ? new DOMMatrixReadOnly(cs.transform) : null;
    if (m) { tx = m.m41; ty = m.m42; sc = Math.hypot(m.m11, m.m12); }
    const blur = /blur\(([\d.]+)px\)/.exec(cs.filter || '');
    return { o: Number(cs.opacity), tx, ty, sc, clip: cs.clipPath && cs.clipPath !== 'none' ? cs.clipPath : '', blur: blur ? Number(blur[1]) : 0 };
  };
  if (action === 'snap') {
    st.items = [];
    const all = document.body.querySelectorAll('section, article, header, footer, div, figure, img, picture, video, canvas, h1, h2, h3, h4, p, li, a, blockquote, ul, ol, span');
    for (const el of all) {
      if (st.items.length >= 700) break;
      if (el.closest('svg, [aria-hidden="true"], dialog, [role="dialog"], nav')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 40 || r.height < 14 || r.top + scrollY < vh * 1.05) continue;   // below the first screen only
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.position === 'fixed') continue;
      st.items.push({ el, pre: read(el), post: null });
    }
    return st.items.length;
  }
  if (action === 'check') {
    for (const it of st.items) {
      if (it.post) continue;
      const r = it.el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh * 0.85) {
        if (!it.inView) { it.inView = Date.now(); continue; }    // seen in view: read it on a later step, once it has had time
        if (Date.now() - it.inView >= 800) it.post = read(it.el);
      }
    }
    return st.items.filter((i) => i.post).length;
  }
  // report
  const kinds = {};
  let revealed = 0;
  const samples = [];
  for (const it of st.items) {
    if (!it.post) continue;
    const a = it.pre, b = it.post, k = [];
    const fade = b.o - a.o > 0.35;
    const rise = a.ty - b.ty > 8, fall = b.ty - a.ty > 8, slide = Math.abs(a.tx - b.tx) > 8;
    if (a.clip !== b.clip && (a.clip || b.clip)) k.push('clip');
    if (Math.abs(a.sc - b.sc) > 0.03) k.push('scale');
    if (a.blur - b.blur > 1) k.push('unblur');
    if (slide) k.push('slide');
    if (fade && rise && !k.length) k.push('fade-up');
    else { if (fade) k.push('fade'); if (rise) k.push('rise'); if (fall) k.push('drop'); }
    if (!k.length) continue;
    revealed++;
    const kind = k.join('+');
    kinds[kind] = (kinds[kind] || 0) + 1;
    if (samples.length < 6) { const el = it.el; samples.push(`${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : ''}: ${kind}`); }
  }
  const sorted = Object.entries(kinds).sort((x, y) => y[1] - x[1]);
  const fadeish = Object.entries(kinds).filter(([k]) => /^(fade-up|fade|rise|fade\+rise)$/.test(k)).reduce((a, [, n]) => a + n, 0);
  return { candidates: st.items.length, checked: st.items.filter((i) => i.post).length, revealed, kinds: Object.fromEntries(sorted),
    dominant: sorted[0] ? sorted[0][0] : null, dominantShare: revealed ? Number((sorted[0][1] / revealed).toFixed(2)) : 0,
    fadeShare: revealed ? Number((fadeish / revealed).toFixed(2)) : 0, samples };
};

// Scroll from the top in steps of about half a screen, reading what entered on the previous step.
// A step of 0.4 screens inside a band of 0.85 screens means every element is seen on two steps in a row.
export async function revealVocabulary(page, viewportHeight, { maxSteps = 45, pause = 850 } = {}) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await new Promise((r) => setTimeout(r, 300));
  const n = await page.evaluate(REVEALS, { action: 'snap' });
  if (!n) return { candidates: 0, checked: 0, revealed: 0, kinds: {}, dominant: null, dominantShare: 0, fadeShare: 0, samples: [] };
  const height = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));
  const step = Math.max(200, Math.round(viewportHeight * 0.4));
  let steps = 0, atEnd = 0;
  await page.evaluate(REVEALS, { action: 'check' });
  for (; steps < maxSteps; steps++) {
    await page.mouse.wheel(0, step).catch(() => {});        // a wheel, so smooth-scroll libraries move too
    await new Promise((r) => setTimeout(r, pause));
    await page.evaluate(REVEALS, { action: 'check' });
    const at = await page.evaluate(() => scrollY + innerHeight);
    if (at >= height - 4 && ++atEnd >= 2) break;            // one more step at the bottom, so the last elements are read too
  }
  const out = await page.evaluate(REVEALS, { action: 'report' });
  await page.evaluate(() => window.scrollTo(0, 0));
  return { ...out, steps: steps + 1 };
}

// How evenly the page scrolls: a steady 1500 px a second through it, after everything was loaded once, with the time between
// frames kept beside the section that filled the middle of the screen. The method is taste-skill's (see the head of this file). Changed: one short run inside the audit, a fact that names the place and never a failure, because a
// frame drawn without a graphics card is slower than any visitor's.
export const PACE = ({ speed = 1500, most = 5000 } = {}) => new Promise((done) => {
  const end = document.documentElement.scrollHeight - innerHeight; if (end < innerHeight) return done(null);
  const rate = Math.max(speed, (end / most) * 1000), at = {}, all = []; let y = 0, last = 0; scrollTo({ top: 0, behavior: 'instant' });
  const place = () => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('section, header, footer, article, [data-ff-section], [data-ff-composition]'); return e ? e.id ? `#${e.id}` : e.dataset.ffSection || e.dataset.ffComposition || (e.getAttribute('class') || '').split(' ')[0] || e.tagName.toLowerCase() : 'between sections'; };
  const step = (t) => {
    if (last) { const d = t - last; all.push(d); const p = place(); (at[p] ||= []).push(d); y += (rate * Math.min(d, 100)) / 1000; scrollTo({ top: y, behavior: 'instant' }); } last = t;
    if (y < end && all.length < 1200) return requestAnimationFrame(step);
    const s = [...all].sort((a, b) => a - b), beat = Math.max(8, s[Math.floor(s.length / 2)] || 16.7), late = (v) => v.filter((d) => d > beat * 2.2 && d > 34).length / v.length, worst = Object.entries(at).filter(([, v]) => v.length >= 12).map(([p, v]) => [p, late(v)]).sort((a, b) => b[1] - a[1])[0];
    scrollTo({ top: 0, behavior: 'instant' }); done({ frames: all.length, median: +beat.toFixed(1), p95: +(s[Math.floor(s.length * 0.95)] || 0).toFixed(1), late: +late(all).toFixed(3), worst: worst && worst[1] > 0 ? { at: worst[0], late: +worst[1].toFixed(3) } : null });
  };
  requestAnimationFrame(step);
});
