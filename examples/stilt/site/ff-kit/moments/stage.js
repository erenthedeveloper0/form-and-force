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

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = {
  linear: (t) => t,
  in2: (t) => t * t,
  out2: (t) => 1 - (1 - t) * (1 - t),
  out: (t) => 1 - Math.pow(1 - t, 3),
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
};
// The part of the scene from a to b, as 0..1.
export const seg = (p, a, b, e = ease.linear) => e(clamp((p - a) / (b - a)));
// A node's box in the host's coordinates.
export function box(ctx, node) {
  const h = ctx.el.getBoundingClientRect(), r = node.getBoundingClientRect();
  return { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height, cx: r.left - h.left + r.width / 2, cy: r.top - h.top + r.height / 2 };
}
// The font of an element as a canvas takes it. A canvas knows a width only by its name, so the nearest one is written down.
const WIDTHS = [['ultra-condensed', 50], ['extra-condensed', 62.5], ['condensed', 75], ['semi-condensed', 87.5], ['normal', 100], ['semi-expanded', 112.5], ['expanded', 125], ['extra-expanded', 150], ['ultra-expanded', 200]];
export const canvasFont = (cs, px = parseFloat(cs.fontSize)) => { const w = parseFloat(cs.fontStretch) || 100, name = WIDTHS.reduce((a, b) => (Math.abs(b[1] - w) < Math.abs(a[1] - w) ? b : a))[0]; return `${cs.fontStyle} ${cs.fontWeight} ${name} ${px}px ${cs.fontFamily}`; };
// Opacity that also leaves the accessibility tree and the pointer's way at nothing.
export function show(node, k) {
  if (!node) return;
  node.style.opacity = k.toFixed(3);
  node.style.visibility = k <= 0.001 ? 'hidden' : 'visible';
}
export const wipe = (...nodes) => { for (const n of nodes.flat()) if (n) n.style.cssText = ''; };
// The words of a heading as spans; the sentence stays whole for a screen reader. Returns the way back.
export function words(node, { chars = false } = {}) {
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
export function fit(node, width, min, max) {
  node.style.whiteSpace = 'nowrap'; node.style.width = 'max-content'; node.style.fontSize = `${max}px`;
  const size = clamp(Math.floor((max * width) / Math.max(1, node.getBoundingClientRect().width)), min, max);
  node.style.fontSize = `${size}px`; node.style.width = '';
  return size;
}

export function hold(el, { gsap }, spec) {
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
