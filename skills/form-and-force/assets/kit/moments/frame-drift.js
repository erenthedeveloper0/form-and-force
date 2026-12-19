// SPDX-License-Identifier: MIT
// frame-drift: pictures move a little inside fixed frames as the page scrolls,
// so the frames stay on the grid while the pictures feel deep. Text never drifts.
//   <div data-ff="frame-drift"> <figure><img …></figure> … </div>
// opts: amount (percent of the frame, 10), items (selector for frames, "figure, [data-ff-frame]").
export const meta = { gsap: ['ScrollTrigger'] };

export default function mount(el, o, { gsap }) {
  const frames = [...el.querySelectorAll(o.items || 'figure, [data-ff-frame]')];
  if (el.matches('figure, [data-ff-frame]')) frames.unshift(el);
  const a = o.amount ?? 10;
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    el.classList.add('is-live');
    frames.forEach((f) => {
      const img = f.querySelector('img, video, picture');
      if (!img) return;
      gsap.fromTo(img, { yPercent: -a / 2, scale: 1 + a / 50 }, { yPercent: a / 2, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    return () => el.classList.remove('is-live');
  });
  return { destroy() { mm.revert(); } };
}
