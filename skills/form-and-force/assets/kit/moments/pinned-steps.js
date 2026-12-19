// SPDX-License-Identifier: MIT
// pinned-steps: one section holds while its steps take turns; the visual on
// the stage changes to each step's picture with a short wipe. The page still
// scrolls natively. Wide screens with motion only; otherwise each step stands
// as a row with its own visual, in reading order.
//   <section data-ff="pinned-steps">
//     <div data-ff-visuals></div>                         the stage (empty, or a poster)
//     <ol><li data-ff-step><h3>…</h3><p>…</p>
//           <figure data-ff-step-visual><img …></figure></li> … </ol>
//   </section>
// opts: per (screens of scroll per step, 0.8), dim (opacity of the steps not in view, 0.42),
//       snap (false: a snap that waits for the scroll to stop can pull a reader who
//       scrolls slowly back to the step they left; true snaps to the nearest step), minWidth (900).
export const meta = { gsap: ['ScrollTrigger'], minWidth: 900 };

export default function mount(el, o, { gsap, ScrollTrigger, tokens }) {
  const steps = [...el.querySelectorAll('[data-ff-step]')];
  const stage = el.querySelector('[data-ff-visuals]');
  const visuals = steps.map((s) => s.querySelector('[data-ff-step-visual]'));
  if (steps.length < 2 || !stage || visuals.some((v) => !v)) throw new Error('needs 2+ [data-ff-step], each with a [data-ff-step-visual], and a [data-ff-visuals] stage');
  const homes = visuals.map((v) => v.parentElement);
  const per = o.per ?? 0.8, dim = o.dim ?? 0.42;
  const mm = gsap.matchMedia();
  mm.add(`(min-width: ${o.minWidth || 900}px) and (prefers-reduced-motion: no-preference)`, () => {
    el.classList.add('is-live');
    visuals.forEach((v) => stage.append(v));
    const undo = () => { el.classList.remove('is-live'); visuals.forEach((v, i) => homes[i].append(v)); steps.forEach((s) => s.removeAttribute('aria-current')); };
    if (el.offsetHeight > innerHeight + 4 || steps[steps.length - 1].getBoundingClientRect().bottom - el.getBoundingClientRect().top > innerHeight) { undo(); return undefined; }   // held, the last step would sit below the screen
    gsap.set(visuals, { clipPath: 'inset(100% 0% 0% 0%)' });
    gsap.set(visuals[0], { clipPath: 'inset(0% 0% 0% 0%)' });
    gsap.set(steps, { opacity: dim });
    gsap.set(steps[0], { opacity: 1 });
    steps[0].setAttribute('aria-current', 'step');
    const tl = gsap.timeline({ defaults: { duration: 1, ease: tokens.travel } });
    steps.forEach((s, i) => {
      if (i === 0) { tl.addLabel('s0'); return; }
      tl.addLabel(`s${i}`)
        .to(visuals[i], { clipPath: 'inset(0% 0% 0% 0%)' }, `s${i}`)
        .to(visuals[i].querySelector('img, video') || visuals[i], { scale: 1, startAt: { scale: 1.12 } }, `s${i}`)
        .to(steps[i - 1], { opacity: dim }, `s${i}`)
        .to(s, { opacity: 1 }, `s${i}`);
    });
    tl.to({}, { duration: 0.4 });
    ScrollTrigger.create({
      trigger: el, start: 'top top', end: () => `+=${innerHeight * per * steps.length}`,
      pin: true, scrub: 0.5, animation: tl, invalidateOnRefresh: true, anticipatePin: 1,
      snap: o.snap === true ? { snapTo: 'labels', delay: 0.25, duration: { min: 0.2, max: 0.5 }, ease: 'power1.inOut', inertia: false } : undefined,
      onUpdate(self) {
        const k = Math.min(steps.length - 1, Math.round(self.progress * (steps.length - 1 + 0.4)));
        steps.forEach((s, i) => (i === k ? s.setAttribute('aria-current', 'step') : s.removeAttribute('aria-current')));
      },
    });
    return undo;
  });
  return { destroy() { mm.revert(); } };
}
