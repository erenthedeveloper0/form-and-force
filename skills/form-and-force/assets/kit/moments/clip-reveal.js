// SPDX-License-Identifier: MIT
// clip-reveal: pictures open from an edge (or the centre) as they enter, the
// image inside settling from a slight scale. Many pictures share one batch, so
// a gallery costs one observer, not one per image.
//   <div data-ff="clip-reveal" data-ff-opts='{"from":"bottom"}'> <figure><img …></figure> … </div>
// opts: from bottom|top|left|right|centre, start ("top 88%"), each (s between
//       pictures in a batch), items (selector, default the host's children).
export const meta = { gsap: ['ScrollTrigger'] };

const SHUT = { bottom: 'inset(100% 0% 0% 0%)', top: 'inset(0% 0% 100% 0%)', left: 'inset(0% 100% 0% 0%)', right: 'inset(0% 0% 0% 100%)', centre: 'inset(50% 50% 50% 50%)' };

export default function mount(el, o, { gsap, ScrollTrigger, tokens }) {
  const items = o.items ? [...el.querySelectorAll(o.items)] : [...el.children];
  if (!items.length) throw new Error('nothing to reveal');
  const shut = SHUT[o.from] || SHUT.bottom;
  gsap.set(items, { clipPath: shut, visibility: 'visible' });
  const inner = items.map((i) => i.querySelector('img, video, picture, canvas, svg')).filter(Boolean);
  if (inner.length) gsap.set(inner, { scale: 1.14, transformOrigin: '50% 50%' });
  const triggers = ScrollTrigger.batch(items, {
    start: o.start || 'clamp(top 88%)', once: true,
    onEnter: (batch) => {
      gsap.to(batch, { clipPath: 'inset(0% 0% 0% 0%)', duration: tokens.scene * 1.1, ease: tokens.enter, stagger: o.each ?? tokens.stagger * 1.5, overwrite: true });
      const seen = batch.map((b) => b.querySelector('img, video, picture, canvas, svg')).filter(Boolean);
      if (seen.length) gsap.to(seen, { scale: 1, duration: tokens.scene * 1.5, ease: tokens.enter, stagger: o.each ?? tokens.stagger * 1.5 });
    },
  });
  return { destroy() { triggers.forEach((t) => t.kill()); gsap.set([...items, ...inner], { clearProps: 'clipPath,transform,scale,visibility' }); } };
}
