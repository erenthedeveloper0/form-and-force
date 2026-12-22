// SPDX-License-Identifier: MIT
// title-river: the title opens and the collection comes out of it. The words
// part, a thin stream of pictures appears in the gap, and as the reader scrolls
// the stream widens, carries its pictures along a drawn course past the edges
// of the screen, and leaves one of them standing at the end. Give it a course
// that means something: the line of a river, a route, a coast, a melody.
//   <section data-ff="title-river">
//     <svg viewBox="0 0 100 100" hidden><path data-ff-course d="M-20 70 C 20 20, …"/></svg>      optional; screen = 100 by 100
//     <h1> <span data-ff-bank>Forty</span> <span data-ff-bank>by eighty</span> </h1>
//     <ul data-ff-stream> <li><img …></li> … eight to thirty … </ul>
//   </section>
// Without motion the title stands over the pictures in an ordinary grid.
// opts: length (screens of scroll, 2.4), run (how far the stream flows, in its own lengths, 0.55),
//       size ([small, large] width of a picture in vw, [3, 22]).
export const meta = { gsap: ['ScrollTrigger'] };

export default function mount(el, o, { gsap, narrow }) {
  const banks = [...el.querySelectorAll('[data-ff-bank]')], stream = el.querySelector('[data-ff-stream]'), items = stream ? [...stream.children] : [];
  if (banks.length !== 2 || items.length < 6) throw new Error('needs two [data-ff-bank] words and a [data-ff-stream] of 6+ pictures');
  const drawn = el.querySelector('[data-ff-course]'), NS = 'http://www.w3.org/2000/svg';
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    el.classList.add('is-live');
    const path = drawn || Object.assign(document.createElementNS(NS, 'path'));
    if (!drawn) path.setAttribute('d', 'M -16 78 C 12 96, 24 30, 46 46 S 78 78, 116 14');
    const N = 160, len = path.getTotalLength(), wide = [...Array(N + 1)].map((_, i) => { const p = path.getPointAtLength((len * i) / N); return [p.x / 100, p.y / 100]; });
    const [small, large] = (o.size || (narrow() ? [7, 46] : [3, 22])).map((v) => v / 100);
    const state = { open: 0, part: 0 };
    let W = 0, H = 0, gap = { x0: 0, x1: 1, y: 0.5 }, shift = [];
    const grown = (i) => large * (0.72 + 0.56 * ((i * 37) % 11) / 10);      // the width picture i ends at, in screens
    const measure = () => {
      gsap.set(banks, { x: 0, y: 0 });
      W = el.clientWidth; H = el.clientHeight;
      const h = el.getBoundingClientRect(), [a, b] = banks.map((n) => n.getBoundingClientRect());
      const stacked = b.top > a.top + a.height * 0.5;
      const y = stacked ? (a.bottom + b.top) / 2 - h.top : (a.top + a.bottom) / 2 - h.top;
      gap = stacked ? { x0: (Math.min(a.left, b.left) - h.left) / W, x1: (Math.max(a.right, b.right) - h.left) / W, y: y / H } : { x0: (a.right - h.left) / W, x1: (b.left - h.left) / W + 0.0001, y: y / H };
      shift = stacked ? [[0, -(a.bottom - h.top) - a.height * 0.1], [0, H - (b.top - h.top) + b.height * 0.1]] : [[-(a.right - h.left) - 20, 0], [W - (b.left - h.left) + 20, 0]];
      items.forEach((n, i) => { n.style.width = `${(grown(i) * W).toFixed(1)}px`; });      // laid out once at full size; the stream scales it down
      put();
    };
    const mix = (a, b, t) => a + (b - a) * t;
    const put = () => {
      const t = state.open, e = t * t * (3 - 2 * t), flow = t * (o.run ?? 0.55);
      banks.forEach((n, i) => { const k = Math.min(1, 0.1 * state.part + Math.max(0, t - 0.04) * 1.25); gsap.set(n, { x: shift[i][0] * k, y: shift[i][1] * k }); });
      items.forEach((n, i) => {
        const u = (i / items.length + flow) % 1, f = u * N, a = wide[Math.floor(f)], b = wide[Math.min(N, Math.floor(f) + 1)], q = f - Math.floor(f);
        const x = mix(mix(gap.x0, gap.x1, u), mix(a[0], b[0], q), e), y = mix(gap.y, mix(a[1], b[1], q), e);
        const size = mix(small, grown(i), e) / grown(i), edge = Math.min(1, Math.min(u, 1 - u) * 14);
        n.style.transform = `translate(-50%, -50%) translate3d(${(x * W).toFixed(1)}px, ${(y * H).toFixed(1)}px, 0) scale(${size.toFixed(4)})`;
        n.style.opacity = (edge * Math.min(1, state.part * 2)).toFixed(3);
        n.style.zIndex = String(i % 7);
      });
    };
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${innerHeight * (o.length ?? 2.4)}`, pin: true, scrub: 0.5, anticipatePin: 1, invalidateOnRefresh: true, onRefresh: measure } });
    tl.to(state, { open: 1, duration: 1, ease: 'power1.inOut', onUpdate: put }).to({}, { duration: 0.06 });
    const intro = gsap.to(state, { part: 1, duration: 0.9, delay: 0.25, ease: 'power2.out', onUpdate: put });
    measure();
    return () => { intro.kill(); items.forEach((n) => { n.style.width = n.style.transform = n.style.opacity = n.style.zIndex = ''; }); gsap.set(banks, { clearProps: 'transform' }); el.classList.remove('is-live'); };
  });
  return { destroy() { mm.revert(); } };
}
