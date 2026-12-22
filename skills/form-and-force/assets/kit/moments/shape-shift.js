// SPDX-License-Identifier: MIT
// shape-shift: one drawn outline becomes the next: plan into section, seed into
// tree, the first version of a mark into the one in use. The same line does the
// whole history, so what changed and what stayed is seen, not told.
//   <figure data-ff="shape-shift">
//     <svg viewBox="0 0 600 600" role="img" aria-label="…"> <path data-ff-shape d="…"/> <path data-ff-shape d="…"/> … </svg>
//     <ol> <li data-ff-stage>…</li> <li data-ff-stage>…</li> … </ol>          one line for each shape, optional
//   </figure>
// Draw the shapes in the same view box and to the same scale. Without motion
// they are all there, laid over each other, with their list.
// opts: length (screens of scroll, 0.8 for each change), drive ("scroll": pinned | "time": on its own while seen, with
//       the stages as buttons), hold (s, for time, 1.6).
export const meta = { gsap: ['ScrollTrigger', 'MorphSVGPlugin'] };

export default function mount(el, o, { gsap, ScrollTrigger, tokens, whileSeen }) {
  const shapes = [...el.querySelectorAll('[data-ff-shape]')], stages = [...el.querySelectorAll('[data-ff-stage]')];
  if (shapes.length < 2) throw new Error('needs 2+ [data-ff-shape] paths');
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    el.classList.add('is-live');
    const line = shapes[0], d0 = line.getAttribute('d');
    shapes.slice(1).forEach((s) => { s.style.visibility = 'hidden'; });
    let now = -1;
    const mark = (k) => { if (k === now) return; now = k; stages.forEach((s, i) => { s.classList.toggle('is-here', i === k); i === k ? s.setAttribute('aria-current', 'step') : s.removeAttribute('aria-current'); }); };
    const scroll = o.drive !== 'time';
    const tl = gsap.timeline(scroll
      ? { scrollTrigger: { trigger: el, start: 'center center', end: () => `+=${innerHeight * (o.length ?? 0.8) * (shapes.length - 1)}`, pin: true, scrub: 0.4, anticipatePin: 1, invalidateOnRefresh: true } }
      : { paused: true, repeat: -1 });
    const one = scroll ? 1 : tokens.scene * 1.2, rest = scroll ? 0.35 : (o.hold ?? 1.6);
    shapes.slice(1).forEach((s, i) => {
      tl.to({}, { duration: rest }).to(line, { morphSVG: { shape: s, type: 'rotational' }, duration: one, ease: scroll ? 'power1.inOut' : tokens.travel });
    });
    tl.to({}, { duration: rest });
    tl.eventCallback('onUpdate', () => mark(Math.min(shapes.length - 1, Math.floor((tl.time() + one / 2) / (one + rest)))));
    mark(0);
    let st = null, unwatch = null;
    if (!scroll) {
      let here = false, may = false;
      const turn = () => tl.paused(!(here && may));
      st = ScrollTrigger.create({ trigger: el, start: 'top 80%', end: 'bottom 20%', onToggle: (s) => { here = s.isActive; turn(); } });
      unwatch = whileSeen(el, (v) => { may = v; turn(); });
    }
    return () => { unwatch && unwatch(); st && st.kill(); shapes.forEach((s) => { s.style.visibility = ''; }); line.setAttribute('d', d0); stages.forEach((s) => { s.classList.remove('is-here'); s.removeAttribute('aria-current'); }); el.classList.remove('is-live'); };
  });
  return { destroy() { mm.revert(); } };
}
