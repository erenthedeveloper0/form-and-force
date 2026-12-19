// SPDX-License-Identifier: MIT
// one-of-many: the whole collection, then one thing from it. A wall of pictures
// fills the screen; scrolling walks straight up to one of them until it is the
// whole view and the rest have gone past the edges. Run the other way it starts
// inside one picture and steps back until the size of the collection is clear.
// The approach is an even walk (the scale grows by the same factor at every
// step), not a zoom that rushes at the end.
//   <section data-ff="one-of-many">
//     <div data-ff-wall> <figure><img …></figure> … <figure data-ff-one><img …></figure> … </div>
//     <div data-ff-after>…what there is to say about the one…</div>       optional
//   </section>
// The wall is laid out by its own CSS grid. Give the one a picture large enough
// for the full screen. Without motion the wall and the words stand as laid out.
// opts: way ("in" | "out"), length (screens of scroll, 1.7), pin (true).
export const meta = { gsap: ['ScrollTrigger'] };

export default function mount(el, o, { gsap, tokens }) {
  const wall = el.querySelector('[data-ff-wall]'), one = el.querySelector('[data-ff-one]'), after = el.querySelector('[data-ff-after]');
  if (!wall || !one) throw new Error('needs a [data-ff-wall] holding a [data-ff-one]');
  const out = o.way === 'out';
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    el.classList.add('is-live');
    let S = 1, fx = 0, fy = 0;
    const step = { p: out ? 1 : 0 };
    const others = [...wall.children].filter((c) => c !== one && !c.contains(one));
    // The zoom has one still point, found so that the picture's middle ends in the middle of the screen.
    const measure = () => {
      wall.style.transform = 'none';
      const h = el.getBoundingClientRect(), r = one.getBoundingClientRect(), cx = r.left - h.left + r.width / 2, cy = r.top - h.top + r.height / 2;
      S = Math.max(h.width / r.width, h.height / r.height) * 1.004;
      fx = (S * cx - h.width / 2) / (S - 1); fy = (S * cy - h.height / 2) / (S - 1);
      const w = wall.getBoundingClientRect();
      wall.style.transformOrigin = `${fx - (w.left - h.left)}px ${fy - (w.top - h.top)}px`;
      put();
    };
    const put = () => { wall.style.transform = `scale(${Math.pow(S, step.p).toFixed(5)})`; const a = 1 - Math.min(1, Math.max(0, (step.p - 0.55) / 0.4)) * 0.85; others.forEach((f) => { f.style.opacity = a.toFixed(3); }); };
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${innerHeight * (o.length ?? 1.7)}`, pin: o.pin !== false, scrub: 0.45, anticipatePin: 1, invalidateOnRefresh: true, onRefresh: measure } });
    measure();
    if (out && after) tl.to(after, { opacity: 0, y: -tokens.distance, duration: 0.16, ease: 'power1.in' }, 0);
    tl.to(step, { p: out ? 0 : 1, duration: 1, ease: 'sine.inOut', onUpdate: put }, out ? 0.06 : 0.04);
    if (!out && after) tl.fromTo(after, { opacity: 0, y: tokens.distance }, { opacity: 1, y: 0, duration: 0.2, ease: 'power2.out' }, 0.94);
    tl.to({}, { duration: 0.12 });
    return () => { wall.style.transform = wall.style.transformOrigin = ''; others.forEach((f) => { f.style.opacity = ''; }); el.classList.remove('is-live'); };
  });
  return { destroy() { mm.revert(); } };
}
