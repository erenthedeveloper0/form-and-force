// SPDX-License-Identifier: MIT
// hand-over: a sentence with real things standing among its words. As the reader goes on they leave the sentence, each on its
// own arc, and are what the tool below holds: the claim fills the product, and its empty places stay to show from where.
//   <section data-ff="hand-over"><h2>Three crates of <span data-ff-from="leek"><img src="…" alt="leeks"></span>, one <span data-ff-from="hake">…</span></h2>
//     <div class="board"> … <div data-ff-to="leek"><img src="…" alt="leeks"></div> … </div></section>
// The same picture is written in both places, so both read whole without the part; the flight is a copy, and nothing is
// moved in the document (React may render it all). opts: at (where the board's top has to be, as a share of the screen, for them to
//       go, 0.72), dur (s, 0.95), each (s between two, 0.08), spin (degrees at the start of the fall, 14), keep (how much of a thing
//       stays in the sentence, 0.14).
// For 3 to 7 things people know by sight, and a tool that holds what they already have. Still, they are in both places.
export const meta = { gsap: ['ScrollTrigger'] };

export default function mount(el, o, { gsap, ScrollTrigger }) {
  const pairs = [...el.querySelectorAll('[data-ff-from]')].map((a) => ({ a, b: el.querySelector(`[data-ff-to="${CSS.escape(a.dataset.ffFrom)}"]`) })).filter((p) => p.b), board = pairs.length ? pairs.map((p) => p.b).reduce((m, n) => (n.getBoundingClientRect().top < m.getBoundingClientRect().top ? n : m)) : el;
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  const air = document.createElement('div'); air.className = 'ff-ho-air'; air.setAttribute('aria-hidden', 'true'); el.append(air); el.classList.add('is-live');
  let tl = null, there = false, dead = false;
  const place = (n) => { const h = el.getBoundingClientRect(), r = n.getBoundingClientRect(); return { x: r.left - h.left + r.width / 2, y: r.top - h.top + r.height / 2, w: r.width, h: r.height }; };
  const rest = () => { air.replaceChildren(); pairs.forEach(({ a, b }) => { a.style.opacity = there ? (o.keep ?? 0.14) : ''; b.style.visibility = there ? '' : 'hidden'; }); };
  function fly(to) {
    if (dead || to === there) return; if (tl && tl.isActive()) { there = to; tl.reversed(!tl.reversed()); return; }
    there = to; const dur = o.dur ?? 0.95, turn = o.spin ?? 14; air.replaceChildren();
    tl = gsap.timeline({ onComplete: rest, onReverseComplete: rest }); if (!to) tl.timeScale(1.4);
    // In reading order there, and the last one first on the way back.
    (to ? pairs : [...pairs].reverse()).forEach(({ a, b }, i) => {
      const [s, e] = to ? [a, b] : [b, a], from = place(s), end = place(e), pic = (b.querySelector('img, svg, picture, video') || b).cloneNode(true), c = document.createElement('div'); pic.removeAttribute && pic.removeAttribute('id'); c.append(pic); air.append(c);
      const big = place(b); c.style.cssText = `width:${big.w}px;height:${big.h}px;margin:${-big.h / 2}px 0 0 ${-big.w / 2}px`; const fit = (p) => Math.max(p.w / big.w, p.h / big.h), side = i % 2 ? 1 : -1, t = i * (o.each ?? 0.08);
      gsap.set(c, { x: from.x, y: from.y, scale: fit(from) }); s.style.opacity = ''; if (to) b.style.visibility = 'hidden';
      // Two eases, one for each direction, bend the way without a path: across evenly, down like something let go.
      tl.set(s, to ? { opacity: o.keep ?? 0.14 } : { visibility: 'hidden' }, t).to(c, { x: end.x, duration: dur, ease: 'sine.inOut' }, t).to(c, { y: end.y, duration: dur, ease: to ? 'power2.in' : 'power2.out' }, t).to(c, { scale: fit(end), duration: dur, ease: 'power2.inOut' }, t)
        .to(c, { rotation: side * turn, duration: dur * 0.45, ease: 'sine.out' }, t).to(c, { rotation: 0, duration: dur * 0.55, ease: 'power2.in' }, t + dur * 0.45);
      if (to) tl.fromTo(c, { scaleY: () => fit(end), scaleX: () => fit(end) }, { scaleY: fit(end) * 0.95, scaleX: fit(end) * 1.03, duration: 0.07, ease: 'power1.out', immediateRender: false }, t + dur).to(c, { scaleX: fit(end), scaleY: fit(end), duration: 0.34, ease: 'back.out(3)' }, t + dur + 0.07);
      else tl.to(a, { opacity: 1, duration: 0.01 }, t + dur);
    });
  }
  rest(); const st = ScrollTrigger.create({ trigger: board, start: () => `top ${(o.at ?? 0.72) * 100}%`, onEnter: () => fly(true), onLeaveBack: () => fly(false) });
  const onSize = () => { if (tl && tl.isActive()) tl.progress(tl.reversed() ? 0 : 1); }; addEventListener('resize', onSize);
  return { hand: () => fly(true), back: () => fly(false), destroy() { dead = true; tl && tl.kill(); st.kill(); removeEventListener('resize', onSize); air.remove(); el.classList.remove('is-live'); el.style.position = ''; pairs.forEach(({ a, b }) => { a.style.opacity = a.style.visibility = b.style.opacity = b.style.visibility = ''; }); } };
}
