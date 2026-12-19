// SPDX-License-Identifier: MIT
// type-weight: a display line set in a variable font whose letters thicken
// (and widen, if the face has a width axis) near the pointer, or across the
// line as the section scrolls. The text stays one readable string.
//   <h2 data-ff="type-weight" data-ff-opts='{"min":200,"max":900,"radius":220}'>Fieldwork</h2>
// opts: mode pointer|scroll (default pointer; scroll on touch screens),
//       min/max weight, width:[min,max] for a wdth axis, radius (px).
// Needs a variable font with a wght axis (and wdth for width).
export const meta = { gsap: ['SplitText', 'ScrollTrigger'] };

export default function mount(el, o, { gsap, SplitText, coarse }) {
  const min = o.min ?? 250, max = o.max ?? 850, radius = o.radius ?? 240;
  const width = Array.isArray(o.width) ? o.width : null;
  const split = SplitText.create(el, { type: 'chars', charsClass: 'ff-char', aria: 'auto' });
  const chars = split.chars;
  const set = chars.map((c) => ({ w: gsap.quickTo(c, '--w', { duration: 0.5, ease: 'power3.out' }), d: width ? gsap.quickTo(c, '--wd', { duration: 0.5, ease: 'power3.out' }) : null }));
  gsap.set(chars, { '--w': min, '--wd': width ? width[0] : 100 });
  const mode = o.mode || (coarse() ? 'scroll' : 'pointer');
  let rects = [], off = () => {};
  let at = -1;
  const measure = () => { at = scrollY; rects = chars.map((c) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY }; }); };
  if (mode === 'pointer') {
    measure();
    const onMove = (e) => {
      if (at !== scrollY) measure();
      const px = e.pageX, py = e.pageY;
      rects.forEach((r, i) => {
        const k = Math.max(0, 1 - Math.hypot(px - r.x, py - r.y) / radius);
        const t = k * k * (3 - 2 * k);
        set[i].w(min + (max - min) * t);
        if (set[i].d) set[i].d(width[0] + (width[1] - width[0]) * t);
      });
    };
    const onLeave = () => set.forEach((s) => { s.w(min); s.d && s.d(width[0]); });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave);
    off = () => { ro.disconnect(); removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave); };
  } else {
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 90%', end: 'bottom 20%', scrub: 0.6 } });
    tl.to(chars, { '--w': max, '--wd': width ? width[1] : 100, ease: 'sine.inOut', stagger: { each: 0.08, yoyo: true, repeat: 1 }, duration: 0.5 });
    off = () => { tl.scrollTrigger && tl.scrollTrigger.kill(); tl.kill(); };
  }
  return { destroy() { off(); split.revert(); } };
}
