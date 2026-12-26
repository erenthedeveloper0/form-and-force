// SPDX-License-Identifier: MIT
// long-take: a row of work seen in one camera move. The camera travels sideways past
// pictures that stand at different distances: what is near goes by quickly and in
// front, what is far drifts behind it, and a line of type can stand between them.
// Every piece has its own height, its own place and its own moment in the middle.
//   <section data-ff="long-take" aria-label="Work"><ol data-ff-take>
//     <li data-ff-depth="0"   style="--h:78;--y:11"><a href="…"><img src="…" alt="…"><span>Title, year</span></a></li>
//     <li data-ff-depth="1.1" style="--h:34;--y:9">…</li>
//     <li data-ff-depth="0.5" style="--y:38"><h2>A line between them</h2></li> …
//   </ol></section>
// data-ff-depth: 0 the plane the camera follows, 1 twice as far, -0.35 so near that it crosses in front. --h: height,
// --y: from the top, both in hundredths of the screen. Left out, a score of seven different seats is used.
// opts: tight (how closely one follows another, 0.86; lower lets them overlap), scrub (0.7), minWidth (900).
// It is a strip one scrolls by hand on a phone, with reduced motion and without script. Tab goes to a piece and brings
// it to the middle.
export const meta = { gsap: ['ScrollTrigger'], minWidth: 900 };

const SCORE = [[0, 74, 13], [0.9, 36, 10], [-0.3, 46, 50], [0.35, 62, 8], [1.3, 30, 52], [0.1, 84, 8], [0.7, 42, 44]];   // depth, height, top

export default function mount(el, o, { gsap, ScrollTrigger }) {
  const take = el.querySelector('[data-ff-take]') || el, items = [...take.children].filter((n) => !n.matches('.ff-canvas'));
  if (items.length < 3) throw new Error('a long take needs three or more pieces in [data-ff-take]');
  const mm = gsap.matchMedia();
  mm.add(`(min-width: ${o.minWidth ?? 900}px) and (prefers-reduced-motion: no-preference)`, () => {
    el.classList.add('is-live');
    const own = items.map((n) => n.style.cssText), set = items.map((n, i) => {
      const s = SCORE[i % SCORE.length], d = parseFloat(n.dataset.ffDepth ?? s[0]);
      if (!n.style.getPropertyValue('--h')) n.style.setProperty('--h', s[1]);
      if (!n.style.getPropertyValue('--y')) n.style.setProperty('--y', s[2]);
      n.style.zIndex = String(Math.round(500 - d * 100));
      return { n, k: 1 / (1 + Math.max(-0.6, d)), room: n.querySelector('img, video, canvas, svg') ? 1 : 0.6, x: 0, w: 0 };
    });
    let from = 0, to = 1, W = 0;
    const at = { p: 0 };
    const draw = () => { const cam = from + (to - from) * at.p; for (const s of set) s.n.style.transform = `translate3d(${(W / 2 + (s.x - cam) * s.k - s.w / 2).toFixed(1)}px,0,0)`; };
    // Each piece is given the camera position at which it stands in the middle; its distance then decides how long before
    // and after that it can be seen. So the order is the order of the markup, whatever the depths are. A line of type is
    // given little more than half of its length, so that the pictures cross it instead of waiting for it.
    const measure = () => {
      W = el.clientWidth; let x = 0;
      set.forEach((s, i) => { s.w = s.n.offsetWidth; const half = s.w / 2 / s.k * s.room; if (i) x += (set[i - 1].w / 2 / set[i - 1].k * set[i - 1].room + half) * (o.tight ?? 0.86); s.x = x; });
      const first = set[0], last = set[set.length - 1];
      from = first.x + (W / 2 - first.w / 2 - W * 0.06) / first.k; to = Math.max(from + W, last.x - (W / 2 - last.w / 2 - W * 0.06) / last.k);
      draw();
    };
    measure();
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${Math.round(to - from)}`, pin: true, scrub: o.scrub ?? 0.7, anticipatePin: 1, invalidateOnRefresh: true, onRefreshInit: measure, onRefresh: draw } })
      .to(at, { p: 1, duration: 1, ease: 'none', onUpdate: draw });
    const onFocus = (e) => {
      const s = set.find((v) => v.n.contains(e.target)); if (!s || !e.target.matches(':focus-visible')) return;
      const t = tl.scrollTrigger, p = Math.min(1, Math.max(0, (s.x - from) / (to - from)));
      el.scrollLeft = take.scrollLeft = 0;                       // the browser may have moved the box to show the link
      scrollTo({ top: t.start + (t.end - t.start) * p, behavior: 'smooth' });
    };
    el.addEventListener('focusin', onFocus);
    ScrollTrigger.addEventListener('refresh', draw);
    return () => { el.removeEventListener('focusin', onFocus); ScrollTrigger.removeEventListener('refresh', draw); items.forEach((n, i) => { n.style.cssText = own[i]; }); el.classList.remove('is-live'); };
  });
  return { destroy() { mm.revert(); } };
}
