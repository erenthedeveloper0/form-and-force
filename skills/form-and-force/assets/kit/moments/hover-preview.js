// SPDX-License-Identifier: MIT
// hover-preview: a list of projects where the pointer carries a picture of
// the project it is over, the picture changing with a short wipe between items.
// Keyboard focus shows the picture beside the focused item. On touch screens,
// and under reduced motion, each item gets its picture inline instead.
//   <ul data-ff="hover-preview"> <li><a href="/work/tide" data-ff-src="img/tide.webp" data-ff-alt="…">Tide</a></li> … </ul>
// opts: width (CSS length, 22vw), ratio ("4 / 5"), lag (s, 0.45).
export const meta = { gsap: [], pointer: true, runsStill: true };

export default function mount(el, o, { gsap, tokens, still }) {
  const links = [...el.querySelectorAll('[data-ff-src]')];
  if (!links.length) throw new Error('needs items with data-ff-src');
  if (still) {
    const added = links.map((a) => { const i = new Image(); i.src = a.dataset.ffSrc; i.alt = a.dataset.ffAlt || ''; i.loading = 'lazy'; i.decoding = 'async'; i.className = 'ff-hp-thumb'; a.append(i); return i; });
    return { destroy() { added.forEach((i) => i.remove()); } };
  }
  const float = document.createElement('div');
  float.className = 'ff-hp-float';
  float.setAttribute('aria-hidden', 'true');
  if (o.width) float.style.setProperty('--ff-hp-w', o.width);
  if (o.ratio) float.style.setProperty('--ff-hp-ratio', o.ratio);
  document.body.append(float);
  links.forEach((a) => { const i = new Image(); i.src = a.dataset.ffSrc; i.decoding = 'async'; }); // warm the cache
  const lag = o.lag ?? 0.45;
  const xTo = gsap.quickTo(float, 'x', { duration: lag, ease: 'power3.out' });
  const yTo = gsap.quickTo(float, 'y', { duration: lag, ease: 'power3.out' });
  let current = null, shown = false;
  const show = (a) => {
    if (a === current) return;
    current = a;
    const img = new Image(); img.src = a.dataset.ffSrc; img.alt = '';
    float.append(img);
    gsap.fromTo(img, { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.1 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: tokens.move, ease: tokens.enter, onComplete: () => { while (float.children.length > 1) float.firstElementChild.remove(); } });
    if (!shown) { shown = true; gsap.to(float, { autoAlpha: 1, scale: 1, startAt: { scale: 0.9 }, duration: tokens.quick, ease: tokens.enter, overwrite: 'auto' }); }
  };
  const hide = () => { shown = false; current = null; gsap.to(float, { autoAlpha: 0, scale: 0.94, duration: tokens.quick, ease: tokens.exit, overwrite: 'auto' }); };
  const place = (x, y) => { const r = float.getBoundingClientRect(); xTo(x - r.width / 2); yTo(y - r.height / 2); };
  const onMove = (e) => place(e.clientX, e.clientY);
  const onOver = (e) => { const a = e.target.closest('[data-ff-src]'); if (a && el.contains(a)) show(a); };
  const onFocus = (e) => { const a = e.target.closest('[data-ff-src]'); if (!a || !a.matches(':focus-visible')) return; const r = a.getBoundingClientRect(); gsap.set(float, { x: Math.min(innerWidth - r.height * 4, r.right + 24), y: r.top - 40 }); show(a); };
  el.addEventListener('pointermove', onMove, { passive: true });
  el.addEventListener('pointerover', onOver);
  el.addEventListener('pointerleave', hide);
  el.addEventListener('focusin', onFocus);
  el.addEventListener('focusout', hide);
  return {
    destroy() {
      el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerover', onOver);
      el.removeEventListener('pointerleave', hide); el.removeEventListener('focusin', onFocus); el.removeEventListener('focusout', hide);
      gsap.killTweensOf(float); float.remove();
    },
  };
}
