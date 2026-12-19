// SPDX-License-Identifier: MIT
// depth-type: the reader moves forward through the sentence. Its lines hang in
// depth like signs along a corridor; scrolling walks between them, the near ones
// pass to either side, and at the far end stands the picture they were about,
// which fills the screen on arrival. One line of approach, one destination.
//   <section data-ff="depth-type">
//     <p data-ff-deep>Wind</p> <p data-ff-deep>made to stand still</p> … three to seven short lines
//     <figure data-ff-end><img src="…" alt="…"></figure>      optional
//   </section>
// data-ff-deep may carry "left", "right", "high", "low" or "centre": where the line hangs.
// Without motion the lines are a column of large type with the picture under it.
// opts: step (screens of scroll per line, 0.55), gap (px of depth between lines, 900), lens (px, 900: lower is wider).
export const meta = { gsap: ['ScrollTrigger'] };

const HANG = { left: [-0.2, -0.04], right: [0.2, 0.05], high: [0.06, -0.22], low: [-0.08, 0.22], centre: [0, 0], center: [0, 0] };
const TURN = ['left', 'right', 'high', 'low'];

export default function mount(el, o, { gsap, ScrollTrigger }) {
  const lines = [...el.querySelectorAll('[data-ff-deep]')], end = el.querySelector('[data-ff-end]');
  if (lines.length < 2) throw new Error('needs 2+ [data-ff-deep] lines');
  const lens = o.lens ?? 900, gap = o.gap ?? 900;
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    el.classList.add('is-live');
    el.style.setProperty('--ff-lens', `${lens}px`);
    const cam = { z: 0 };
    const far = lines.length * gap + (end ? gap * 0.9 : 0), total = end ? far : far - gap * 0.35;
    const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    const put = () => {
      const W = el.clientWidth, H = el.clientHeight;
      lines.forEach((l, i) => {
        const z = cam.z - (i + 0.62) * gap, [hx, hy] = HANG[l.dataset.ffDeep] || HANG[i === lines.length - 1 && !end ? 'centre' : TURN[i % 4]];
        const a = smooth(-gap * 3.4, -gap * 1.1, z) * (1 - smooth(lens * 0.42, lens * 0.78, z));
        l.style.opacity = a.toFixed(3);
        l.style.visibility = a < 0.004 ? 'hidden' : 'visible';
        if (a >= 0.004) l.style.transform = `translate(-50%, -50%) translate3d(${(hx * W * 1.5).toFixed(1)}px, ${(hy * H * 1.5).toFixed(1)}px, ${Math.min(z, lens * 0.94).toFixed(1)}px)`;
      });
      if (end) { const z = Math.min(0, cam.z - far); end.style.transform = `translate3d(0, 0, ${z.toFixed(1)}px)`; end.style.opacity = smooth(-gap * 1.28 + lens * 0.5, -gap * 0.8 + lens * 0.5, z).toFixed(3); }   // it waits until the last line has gone past
    };
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${innerHeight * (o.step ?? 0.55) * (lines.length + (end ? 1.4 : 0.6))}`, pin: true, scrub: 0.4, anticipatePin: 1, invalidateOnRefresh: true, onRefresh: put } });
    tl.to(cam, { z: total, duration: 1, ease: 'sine.inOut', onUpdate: put }).to({}, { duration: end ? 0.14 : 0.04 });
    put();
    return () => { el.classList.remove('is-live'); el.style.removeProperty('--ff-lens'); [...lines, end].filter(Boolean).forEach((n) => { n.style.transform = n.style.opacity = n.style.visibility = ''; }); };
  });
  return { destroy() { mm.revert(); } };
}
