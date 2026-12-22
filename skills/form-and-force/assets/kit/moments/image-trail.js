// SPDX-License-Identifier: MIT
// image-trail: moving the pointer across a section lays a trail of pictures
// from a set, each one arriving where the pointer is and fading after it.
// Fine pointers with motion only; elsewhere the section shows its own content.
//   <section data-ff="image-trail"> … <template data-ff-images><img src="…" alt=""> …</template></section>
// opts: gap (px of travel between pictures, 90), life (s, 0.9), pool (12), width (CSS length).
export const meta = { gsap: [], pointer: true };

export default function mount(el, o, { gsap, tokens }) {
  const tpl = el.querySelector('template[data-ff-images]');
  const srcs = tpl ? [...tpl.content.querySelectorAll('img')].map((i) => i.getAttribute('src')) : (o.images || []);
  if (!srcs.length) throw new Error('needs <template data-ff-images> with <img> elements');
  const layer = document.createElement('div');
  layer.className = 'ff-trail-layer'; layer.setAttribute('aria-hidden', 'true');
  if (o.width) layer.style.setProperty('--ff-trail-w', o.width);
  el.prepend(layer);
  const pool = Array.from({ length: o.pool ?? 12 }, () => { const i = new Image(); i.alt = ''; i.decoding = 'async'; layer.append(i); return i; });
  let n = 0, last = null;
  const gap = o.gap ?? 90, life = o.life ?? 0.9;
  const onMove = (e) => {
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (last && Math.hypot(x - last.x, y - last.y) < gap) return;
    const dx = last ? x - last.x : 0, dy = last ? y - last.y : 0;
    last = { x, y };
    const img = pool[n % pool.length];
    img.src = srcs[n % srcs.length];
    n++;
    gsap.killTweensOf(img);
    gsap.set(img, { x, y, xPercent: -50, yPercent: -50, zIndex: n, opacity: 1, scale: 0.6, rotate: gsap.utils.clamp(-8, 8, dx * 0.06) });
    gsap.timeline()
      .to(img, { scale: 1, x: x + dx * 0.3, y: y + dy * 0.3, duration: tokens.move, ease: tokens.enter })
      .to(img, { opacity: 0, scale: 0.9, duration: tokens.moveOut, ease: tokens.exit }, life);
  };
  const onLeave = () => { last = null; };
  el.addEventListener('pointermove', onMove, { passive: true });
  el.addEventListener('pointerleave', onLeave);
  return { destroy() { el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave); gsap.killTweensOf(pool); layer.remove(); } };
}
