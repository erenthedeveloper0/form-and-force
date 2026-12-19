// SPDX-License-Identifier: MIT
// magnetic: a control leans toward the pointer as it comes near and settles
// back when it leaves; its label leans further, so the control feels held.
// Fine pointers with motion only. Put it on the one or two controls that matter.
//   <a data-ff="magnetic" href="/contact"><span data-ff-label>Write to me</span></a>
// opts: strength (0.35), radius (px beyond the box, 60).
export const meta = { gsap: [], pointer: true };

export default function mount(el, o, { gsap }) {
  const label = el.querySelector('[data-ff-label]');
  const s = o.strength ?? 0.35, pad = o.radius ?? 60;
  const ex = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.5)' }), ey = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.5)' });
  const lx = label && gsap.quickTo(label, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.5)' }), ly = label && gsap.quickTo(label, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.5)' });
  const onMove = (e) => {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const dx = e.clientX - cx, dy = e.clientY - cy;
    const near = Math.abs(dx) < r.width / 2 + pad && Math.abs(dy) < r.height / 2 + pad;
    ex(near ? dx * s : 0); ey(near ? dy * s : 0);
    if (label) { lx(near ? dx * s * 0.5 : 0); ly(near ? dy * s * 0.5 : 0); }
  };
  addEventListener('pointermove', onMove, { passive: true });
  return { destroy() { removeEventListener('pointermove', onMove); gsap.set([el, label].filter(Boolean), { clearProps: 'transform' }); } };
}
