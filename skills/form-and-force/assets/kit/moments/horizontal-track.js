// SPDX-License-Identifier: MIT
// horizontal-track: a row of projects that the vertical scroll moves sideways
// while the section holds. Pictures inside can drift against the movement
// (data-ff-drift on an img). Without motion, on narrow screens and without
// script it is a native row that scrolls and snaps, reachable by keyboard.
//   <section data-ff="horizontal-track" aria-label="Selected work">
//     <div data-ff-track> <article>…<img data-ff-drift …></article> … </div>
//   </section>
// opts: minWidth (900), scrub (0.8), drift (percent, 8).
export const meta = { gsap: ['ScrollTrigger'], minWidth: 900 };

export default function mount(el, o, { gsap, ScrollTrigger }) {
  const track = el.querySelector('[data-ff-track]');
  if (!track) throw new Error('needs a [data-ff-track] child');
  if (!track.hasAttribute('tabindex')) track.tabIndex = 0;
  const mm = gsap.matchMedia();
  mm.add(`(min-width: ${o.minWidth || 900}px) and (prefers-reduced-motion: no-preference)`, () => {
    el.classList.add('is-live');
    const distance = () => Math.max(0, track.scrollWidth - el.clientWidth);
    const move = gsap.to(track, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: o.scrub ?? 0.8, invalidateOnRefresh: true, anticipatePin: 1 },
    });
    // Focus in a panel off to the side: the browser would scroll this clipped box sideways and leave it there.
    // Put the box back and move the page to the place where the track shows that panel.
    const home = () => { el.scrollLeft = 0; };
    const onFocus = (e) => {
      const panel = [...track.children].find((c) => c.contains(e.target));
      home(); requestAnimationFrame(home);
      if (!panel || !move.scrollTrigger) return;
      const st = move.scrollTrigger, d = distance(), r = e.target.getBoundingClientRect();
      if (r.left >= 0 && r.right <= innerWidth) return;
      const want = Math.min(d, Math.max(0, panel.offsetLeft - (el.clientWidth - panel.offsetWidth) / 2));
      scrollTo({ top: st.start + (st.end - st.start) * (d ? want / d : 0), behavior: 'instant' });
    };
    el.addEventListener('focusin', onFocus);
    el.addEventListener('scroll', home);
    const drift = o.drift ?? 8;
    track.querySelectorAll('[data-ff-drift]').forEach((img) => {
      gsap.fromTo(img, { xPercent: -drift, scale: 1 + drift / 50 }, {
        xPercent: drift, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, containerAnimation: move, start: 'left right', end: 'right left', scrub: true },
      });
    });
    return () => { el.removeEventListener('focusin', onFocus); el.removeEventListener('scroll', home); el.classList.remove('is-live'); };
  });
  return { destroy() { mm.revert(); } };
}
