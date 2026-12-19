// SPDX-License-Identifier: MIT
// drag-strip: a row of work that a mouse can throw. The row is a native
// horizontal scroller (touch swipes it, the keyboard scrolls it, it snaps to
// each item); on a fine pointer the part adds grabbing: drag it and let go, and
// InertiaPlugin carries the scroll on with the hand's speed and lands it on the
// nearest item. It moves the real scroll position, never a transform, so focus,
// find-in-page and the scrollbar stay true. A drag never fires the link under it.
//   <section data-ff="drag-strip" aria-label="Selected work">
//     <div data-ff-track> <a href="…"><img …><span>…</span></a> … </div>
//   </section>
// opts: snap (true: land on an item), resistance (inertia, 1400).
export const meta = { gsap: ['InertiaPlugin'], pointer: true };

export default function mount(el, o, { gsap, InertiaPlugin }) {
  const track = el.querySelector('[data-ff-track]');
  if (!track) throw new Error('needs a [data-ff-track] child');
  if (!track.hasAttribute('tabindex')) track.tabIndex = 0;
  el.classList.add('is-live');
  // InertiaPlugin tracks the speed of a plain number; the scroll position follows it.
  const pos = { x: track.scrollLeft };
  InertiaPlugin.track(pos, 'x');
  let drag = null, dragged = false;
  // The track is position: relative (ff-kit.css), so each item's offsetLeft is measured from it.
  const stops = () => { const p = parseFloat(getComputedStyle(track).paddingLeft) || 0; return [...track.children].map((c) => c.offsetLeft - p); };
  const max = () => track.scrollWidth - track.clientWidth;
  const nearest = (v) => {
    if (o.snap === false) return v;
    let best = v, d = Infinity;
    for (const s of [...stops(), max()]) if (Math.abs(s - v) < d) { d = Math.abs(s - v); best = s; }
    return Math.max(0, Math.min(max(), best));
  };
  const down = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    gsap.killTweensOf(pos);
    drag = { x: e.clientX, left: track.scrollLeft, id: e.pointerId };
    dragged = false;
  };
  const move = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!dragged && Math.abs(dx) < 6) return;
    if (!dragged) { dragged = true; track.setPointerCapture(e.pointerId); el.classList.add('is-dragging'); }
    pos.x = drag.left - dx;
    track.scrollLeft = pos.x;
  };
  const up = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    if (!dragged) return;
    gsap.to(pos, {
      inertia: { x: { velocity: 'auto', min: 0, max: max(), end: nearest, resistance: o.resistance ?? 1400 } },
      onUpdate: () => { track.scrollLeft = pos.x; },
      onComplete: () => el.classList.remove('is-dragging'),
      onInterrupt: () => el.classList.remove('is-dragging'),
    });
  };
  const click = (e) => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } };
  const noGhost = (e) => e.preventDefault();
  track.addEventListener('pointerdown', down);
  track.addEventListener('pointermove', move);
  track.addEventListener('pointerup', up);
  track.addEventListener('pointercancel', up);
  track.addEventListener('click', click, true);
  track.addEventListener('dragstart', noGhost);
  return {
    destroy() {
      gsap.killTweensOf(pos);
      InertiaPlugin.untrack(pos, 'x');
      track.removeEventListener('pointerdown', down);
      track.removeEventListener('pointermove', move);
      track.removeEventListener('pointerup', up);
      track.removeEventListener('pointercancel', up);
      track.removeEventListener('click', click, true);
      track.removeEventListener('dragstart', noGhost);
      el.classList.remove('is-live', 'is-dragging');
    },
  };
}
