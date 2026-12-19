// SPDX-License-Identifier: MIT
// zoom-through: the section holds while a small window on a picture or film
// opens until it is the whole screen; then the words that belong to it arrive.
// The scale of the move is the point: a detail becomes the world.
//   <section data-ff="zoom-through">
//     <div data-ff-window><img …></div>
//     <div data-ff-after><h2>…</h2><p>…</p></div>
//   </section>
// opts: window [width%, height%] of the screen at the start ([34, 46]),
//       length (screens of scroll, 1.6), minWidth (700).
export const meta = { gsap: ['ScrollTrigger'], minWidth: 700 };

export default function mount(el, o, { gsap, tokens }) {
  const win = el.querySelector('[data-ff-window]');
  const after = el.querySelector('[data-ff-after]');
  if (!win) throw new Error('needs a [data-ff-window] child');
  const [w, h] = Array.isArray(o.window) ? o.window : [34, 46];
  const mm = gsap.matchMedia();
  mm.add(`(min-width: ${o.minWidth || 700}px) and (prefers-reduced-motion: no-preference)`, () => {
    el.classList.add('is-live');
    const ix = (100 - w) / 2, iy = (100 - h) / 2;
    const media = win.querySelector('img, video, canvas');
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${innerHeight * (o.length ?? 1.6)}`, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 },
    });
    tl.fromTo(win, { clipPath: `inset(${iy}% ${ix}% ${iy}% ${ix}%)` }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: tokens.travel });
    if (media) tl.fromTo(media, { scale: 1.35 }, { scale: 1, duration: 1, ease: tokens.travel }, 0);
    if (after) tl.fromTo(after, { autoAlpha: 0, y: tokens.distance }, { autoAlpha: 1, y: 0, duration: 0.35, ease: tokens.enter }, 0.75);
    return () => el.classList.remove('is-live');
  });
  return { destroy() { mm.revert(); } };
}
