// SPDX-License-Identifier: MIT
// magnetic: a control leans toward the pointer as it comes near and settles
// back, on the project's spring, when it leaves; its label leans further, so
// the control feels held.
// Fine pointers with motion only. Put it on the one or two controls that matter.
//   <a data-ff="magnetic" href="/contact"><span data-ff-label>Write to me</span></a>
// opts: strength (0.35), radius (px beyond the box, 60).
export const meta = { gsap: [], pointer: true };

export default function mount(el, o, { gsap, tokens }) {
  const label = el.querySelector('[data-ff-label]');
  const s = o.strength ?? 0.35, pad = o.radius ?? 60;
  const held = [[el, s], ...(label ? [[label, s * 0.5]] : [])];
  let lean = null;      // while the pointer is near: what moves each piece after it
  // Following is a short ease-out, not the spring: a spring starts from rest, and one started again at every move of the
  // pointer would never get going.
  const follow = () => held.map(([n, k]) => {
    gsap.killTweensOf(n, 'x,y');
    const at = { duration: tokens.move, ease: 'power3.out' };
    return { x: gsap.quickTo(n, 'x', at), y: gsap.quickTo(n, 'y', at), k };
  });
  const settle = () => { lean = null; for (const [n] of held) { gsap.killTweensOf(n, 'x,y'); gsap.to(n, { x: 0, y: 0, duration: tokens.springDur, ease: tokens.spring }); } };
  const onMove = (e) => {
    const r = el.getBoundingClientRect();
    const dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
    if (Math.abs(dx) >= r.width / 2 + pad || Math.abs(dy) >= r.height / 2 + pad) { if (lean) settle(); return; }
    lean ||= follow();
    for (const t of lean) { t.x(dx * t.k); t.y(dy * t.k); }
  };
  addEventListener('pointermove', onMove, { passive: true });
  return { destroy() { removeEventListener('pointermove', onMove); const all = held.map(([n]) => n); gsap.killTweensOf(all); gsap.set(all, { clearProps: 'transform' }); } };
}
