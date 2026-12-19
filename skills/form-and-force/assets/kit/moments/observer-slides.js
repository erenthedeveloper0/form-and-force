// SPDX-License-Identifier: MIT
// observer-slides: full-screen chapters that change by intent: one wheel flick,
// one swipe or one key is one chapter, and each change is a whole, timed move
// (the next chapter slides over while the last one sinks back), never a scrub.
// The page still really scrolls: the section is pinned for one screen per
// chapter and ScrollTrigger.observe() only turns a gesture into "go to the next
// chapter's place", so the keyboard, the scrollbar and anchors keep working. Past the last chapter the page simply
// goes on. Without motion, without script, and when a chapter is taller than
// the screen, the chapters are ordinary sections in reading order. While they
// are live only the chapter on screen is in the accessibility tree and found by
// find-in-page: keep each one's words reachable elsewhere if they must be searched.
//   <section data-ff="observer-slides" aria-label="Chapters">
//     <article data-ff-slide>…</article> <article data-ff-slide>…</article> …
//     <p data-ff-slides-count></p>                         optional "02 / 05"
//   </section>
// opts: per (screens of scroll per chapter, 1), minWidth (0), step (true: a
//       gesture moves one chapter; false: free scroll that still changes
//       chapters by whole moves).
export const meta = { gsap: ['ScrollTrigger'] };

export default function mount(el, o, { gsap, ScrollTrigger, tokens }) {
  const slides = [...el.querySelectorAll('[data-ff-slide]')];
  if (slides.length < 2) throw new Error('needs 2+ [data-ff-slide] children');
  const count = el.querySelector('[data-ff-slides-count]');
  const pad = (n) => String(n).padStart(2, '0');
  const mm = gsap.matchMedia();
  mm.add(`(min-width: ${o.minWidth || 0}px) and (prefers-reduced-motion: no-preference)`, () => {
    el.classList.add('is-live');
    if (slides.some((s) => s.scrollHeight > el.clientHeight + 4)) { el.classList.remove('is-live'); return undefined; }   // a chapter would be cut off
    let index = 0, moving = false, quietUntil = 0;
    const media = (s) => s.querySelector('img, video, canvas');
    const mark = () => {
      slides.forEach((s, i) => { s.inert = i !== index; i === index ? s.setAttribute('aria-current', 'true') : s.removeAttribute('aria-current'); });
      if (count) count.textContent = `${pad(index + 1)} / ${pad(slides.length)}`;
    };
    gsap.set(slides, { autoAlpha: 0, zIndex: 0 });
    gsap.set(slides[0], { autoAlpha: 1, zIndex: 1 });
    mark();
    const show = (k) => {
      if (k === index) return;
      const dir = k > index ? 1 : -1, from = slides[index], to = slides[k];
      index = k;
      mark();
      slides.forEach((s) => { if (s !== from && s !== to) { gsap.killTweensOf(s); gsap.set(s, { autoAlpha: 0, zIndex: 0, yPercent: 0, scale: 1 }); } });
      gsap.killTweensOf([from, to]);
      gsap.set(from, { zIndex: 1 });
      gsap.set(to, { zIndex: 2, autoAlpha: 1 });
      const d = tokens.scene;
      gsap.fromTo(to, { yPercent: 100 * dir }, { yPercent: 0, duration: d, ease: tokens.travel });
      if (media(to)) gsap.fromTo(media(to), { yPercent: -30 * dir, scale: 1.08 }, { yPercent: 0, scale: 1, duration: d * 1.15, ease: tokens.travel });
      gsap.fromTo(from, { scale: 1, yPercent: 0 }, { scale: 0.92, yPercent: -12 * dir, duration: d, ease: tokens.travel,
        onComplete: () => gsap.set(from, { autoAlpha: 0, zIndex: 0, scale: 1, yPercent: 0 }) });
    };
    // Made before the pin: the pin's onToggle can fire while it is being created (a page reloaded mid-way).
    const intent = ScrollTrigger.observe({
      type: 'wheel,touch', wheelSpeed: -1, tolerance: 12, preventDefault: true,
      onUp: () => step(1), onDown: () => step(-1),
    });
    intent.disable();
    const span = () => innerHeight * (o.per ?? 1) * (slides.length - 1);
    const st = ScrollTrigger.create({
      trigger: el, start: 'top top', end: () => `+=${span()}`, pin: true, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: (self) => show(Math.round(self.progress * (slides.length - 1))),
      onToggle: (self) => {
        if (o.step === false) return;
        if (self.isActive) { quietUntil = performance.now() + 350; intent.enable(); } else intent.disable();
      },
    });
    const place = (k) => st.start + (st.end - st.start) * (k / (slides.length - 1));
    const go = (target) => {
      moving = true;
      const v = { y: scrollY };
      const lenis = window.ffLenis;
      const done = () => setTimeout(() => { moving = false; }, 120);
      if (lenis) { lenis.scrollTo(target, { duration: tokens.scene, onComplete: done }); return; }
      gsap.to(v, { y: target, duration: tokens.scene * 0.8, ease: tokens.travel, onUpdate: () => scrollTo(0, v.y), onComplete: done });
    };
    const step = (d) => {
      if (moving || performance.now() < quietUntil) return;
      const k = index + d;
      if (k < 0) go(st.start - 2);
      else if (k >= slides.length) go(st.end + 2);
      else go(place(k));
    };
    const keys = (e) => {
      if (!st.isActive || e.altKey || e.ctrlKey || e.metaKey) return;
      const next = ['ArrowDown', 'PageDown', ' '].includes(e.key) && !e.shiftKey;
      const prev = ['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey);
      if (!next && !prev) return;
      if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
      e.preventDefault();
      step(next ? 1 : -1);
    };
    addEventListener('keydown', keys);
    return () => {
      intent.kill();
      st.kill();
      removeEventListener('keydown', keys);
      // show() made its tweens after this context ran, so matchMedia cannot revert them: clear them here.
      const moved = [...slides, ...slides.map(media).filter(Boolean)];
      gsap.killTweensOf(moved);
      gsap.set(moved, { clearProps: 'transform,opacity,visibility,zIndex' });
      slides.forEach((s) => { s.inert = false; s.removeAttribute('aria-current'); });
      if (count) count.textContent = '';
      el.classList.remove('is-live');
    };
  });
  return { destroy() { mm.revert(); } };
}
