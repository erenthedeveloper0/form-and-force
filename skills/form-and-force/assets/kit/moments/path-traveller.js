// SPDX-License-Identifier: MIT
// path-traveller: one thing goes the whole way. It moves along a drawn route as
// the page is scrolled, the route inks in behind it, and each place it reaches
// says what happens there. With the camera on, the drawing is seen close and
// the view travels with it, then draws back to show the whole way at the end.
// The route has to be the real one (a river, a supply line, a commute, the path
// of air through a building), drawn from its map or plan.
//   <section data-ff="path-traveller" data-ff-opts='{"camera":2.6}'>
//     <svg viewBox="0 0 1200 700" role="img" aria-label="…">
//       <path data-ff-route d="M…"/> <g data-ff-mover>…drawn around 0,0…</g>
//     </svg>
//     <ol> <li data-ff-stop="0.12">…</li> <li data-ff-stop="0.55">…</li> </ol>
//   </section>
// data-ff-stop is how far along the route (0 to 1) the place is. Without motion
// the whole route is drawn, the traveller stands at its end and every place is listed.
// opts: length (screens of scroll, 2.6), camera (0 off; else how close, for instance 2.4), turn (true: it
//       faces the way it goes), trail (true: a faint copy of the route stays ahead).
export const meta = { gsap: ['ScrollTrigger', 'MotionPathPlugin'] };

export default function mount(el, o, { gsap, narrow }) {
  const svg = el.querySelector('svg'), route = el.querySelector('[data-ff-route]'), mover = el.querySelector('[data-ff-mover]');
  if (!svg || !route || !mover) throw new Error('needs an <svg> with a [data-ff-route] path and a [data-ff-mover]');
  const stops = [...el.querySelectorAll('[data-ff-stop]')].map((n) => ({ n, at: Math.min(1, Math.max(0, parseFloat(n.dataset.ffStop) || 0)) })).sort((a, b) => a.at - b.at);
  const full = svg.viewBox.baseVal, whole = [full.x, full.y, full.width, full.height], was = svg.getAttribute('viewBox');
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    el.classList.add('is-live');
    const len = route.getTotalLength(), ghost = o.trail === false ? null : route.cloneNode();
    if (ghost) { ghost.removeAttribute('data-ff-route'); ghost.removeAttribute('id'); ghost.setAttribute('class', `${route.getAttribute('class') || ''} ff-route-ahead`.trim()); route.before(ghost); }
    const dots = stops.map((s) => { const p = route.getPointAtLength(len * s.at); const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', whole[2] / 220); c.setAttribute('class', 'ff-route-stop'); route.after(c); return c; });
    gsap.set(route, { strokeDasharray: `${len} ${len}`, strokeDashoffset: len });
    const close = (o.camera || 0) * (narrow() ? 1.25 : 1);
    const ease = (t) => t * t * (3 - 2 * t);
    const trip = { p: 0 };
    let here = -2;
    const view = () => {
      if (close <= 1) return;
      const p = route.getPointAtLength(len * trip.p);
      const k = ease(Math.min(1, trip.p / 0.08)) * (1 - ease(Math.max(0, (trip.p - 0.9) / 0.1))), z = 1 + (close - 1) * k;
      const w = whole[2] / z, h = whole[3] / z, cx = whole[0] + whole[2] / 2, cy = whole[1] + whole[3] / 2;
      const x = cx + (p.x - cx) * k, y = cy + (p.y - cy) * k;
      svg.setAttribute('viewBox', `${(x - w / 2).toFixed(2)} ${(y - h / 2).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`);
    };
    const mark = () => {
      let k = -1; stops.forEach((s, i) => { if (trip.p >= s.at - 0.012) k = i; });
      if (k === here) return; here = k;
      stops.forEach((s, i) => { s.n.classList.toggle('is-here', i === k); s.n.classList.toggle('is-passed', i < k); dots[i].classList.toggle('is-passed', i <= k); });
    };
    const tl = gsap.timeline({ defaults: { ease: 'none', duration: 1 }, scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${innerHeight * (o.length ?? 2.6)}`, pin: true, scrub: 0.5, anticipatePin: 1, invalidateOnRefresh: true } });
    tl.to(mover, { motionPath: { path: route, align: route, alignOrigin: [0.5, 0.5], autoRotate: o.turn !== false }, immediateRender: true }, 0)
      .to(route, { strokeDashoffset: 0 }, 0)
      .to(trip, { p: 1, onUpdate: () => { view(); mark(); } }, 0)
      .to({}, { duration: 0.08 });
    view(); mark();
    return () => {
      ghost && ghost.remove(); dots.forEach((d) => d.remove()); svg.setAttribute('viewBox', was);
      stops.forEach((s) => s.n.classList.remove('is-here', 'is-passed')); el.classList.remove('is-live');
    };
  });
  return { destroy() { mm.revert(); } };
}
