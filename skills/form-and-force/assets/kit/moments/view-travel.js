// SPDX-License-Identifier: MIT
// view-travel: one large picture and a list of its parts. Choosing a part moves
// the view to it, at the scale where it can be judged; from one part to a distant
// one the view first draws back and then goes in, the way a camera would, so the
// reader never loses where they are. A small whole in the corner shows the place.
//   <section data-ff="view-travel">
//     <figure data-ff-view><img src="lamp-3200.webp" alt="…"></figure>
//     <ol data-ff-places>
//       <li><button type="button" data-ff-to="62 38 3">The hinge</button> <span>4 mm brass pin</span></li> …
//     </ol>
//   </section>
// data-ff-to is where the part is in the picture (% from the left, % from the top) and how many times larger to show it. The
// picture needs the pixels: zoom times the width of the frame, or it is a drawing. A drawing is drawn again
// for every step of the way: keep it plain (no blur, few gradients), or export it as a picture of that size. The button that is pressed says so
// (aria-pressed); pressing it again, or Escape, shows the whole. A resting pointer, or the focus of the keyboard, looks without choosing.
// opts: start (a part shown first, by index; none), rest ([x, y] in %, the middle of the whole when the frame cuts it, [50, 50]), fit ("cover", or "contain"),
//       map (the small whole, true), marks (numbers in the picture, true), whole ("Show the whole").
export const meta = { gsap: [], runsStill: true };

export default function mount(el, o, { gsap, tokens, still, coarse }) {
  const view = el.querySelector('[data-ff-view]'), img = view && view.querySelector('img, svg, picture'), list = el.querySelector('[data-ff-places]');
  const parts = [...el.querySelectorAll('[data-ff-to]')].map((b) => { const [x, y, z] = b.dataset.ffTo.split(/[\s,]+/).map(Number); return { b, x: x / 100, y: y / 100, z: z || 2.5, li: b.closest('li') || b }; });
  if (!img || !list || !parts.length || parts.some((p) => !Number.isFinite(p.x + p.y + p.z))) throw new Error('needs [data-ff-view] with a picture, and [data-ff-places] with buttons that say data-ff-to="x y zoom"');
  const plate = document.createElement('div'); plate.className = 'ff-plate'; img.before(plate); plate.append(img);
  const marks = o.marks === false ? [] : parts.map((p, i) => { const m = document.createElement('i'); m.className = 'ff-plate-mark'; m.textContent = i + 1; m.setAttribute('aria-hidden', 'true'); m.style.left = `${p.x * 100}%`; m.style.top = `${p.y * 100}%`; plate.append(m); return m; });
  let map = null, frame = null; if (o.map !== false) { map = document.createElement('div'); map.className = 'ff-plate-map'; map.setAttribute('aria-hidden', 'true'); const c = img.cloneNode(true); c.removeAttribute('id'); c.removeAttribute('alt'); c.setAttribute('alt', ''); frame = document.createElement('i'); map.append(c, frame); view.append(map); }
  const back = document.createElement('button'); back.type = 'button'; back.className = 'ff-plate-whole'; back.textContent = o.whole || 'Show the whole'; back.hidden = true; list.after(back);
  el.classList.add('is-live');
  const cam = { x: (o.rest?.[0] ?? 50) / 100, y: (o.rest?.[1] ?? 50) / 100, z: 1 }; let kept = null, tween = null, timer = 0;
  // The camera works in the picture's own measures, whatever the frame cuts off it. The point asked for goes to the middle, as
  // far as the picture reaches: the frame never shows past its edge.
  const box = img.matches('svg') ? img.viewBox.baseVal : null, pic = img.matches('picture') ? img.querySelector('img') : img, rest = Array.isArray(o.rest) ? o.rest.map((v) => v / 100) : [0.5, 0.5];
  let vw = 1, vh = 1, pw = 1, ph = 1;
  const fit = () => { const w = (box && box.width) || pic.naturalWidth || +pic.getAttribute('width') || 3, h = (box && box.height) || pic.naturalHeight || +pic.getAttribute('height') || 2; vw = view.clientWidth; vh = view.clientHeight; const k = Math[o.fit === 'contain' ? 'min' : 'max'](vw / w, vh / h); pw = w * k; ph = h * k; plate.style.width = `${pw}px`; plate.style.height = `${ph}px`; view.style.setProperty('--ff-map-ratio', `${w} / ${h}`); };
  const put = () => {
    const hx = vw / (2 * pw * cam.z), hy = vh / (2 * ph * cam.z), hold = (v, h) => (h >= 0.5 ? 0.5 : Math.min(1 - h, Math.max(h, v))), cx = hold(cam.x, hx), cy = hold(cam.y, hy);
    plate.style.transform = `translate(${(vw / 2 - cx * pw * cam.z).toFixed(2)}px, ${(vh / 2 - cy * ph * cam.z).toFixed(2)}px) scale(${cam.z.toFixed(4)})`; plate.style.setProperty('--ff-z', cam.z.toFixed(3));
    if (frame) { frame.style.cssText = `left:${(cx - hx) * 100}%;top:${(cy - hy) * 100}%;width:${hx * 200}%;height:${hy * 200}%`; map.classList.toggle('is-on', cam.z > 1.05); }
  };
  const go = (p, move = !still) => {
    const to = p ? { x: p.x, y: p.y, z: p.z } : { x: rest[0], y: rest[1], z: 1 }, from = { ...cam };
    parts.forEach((q, i) => { q.li.classList.toggle('is-shown', q === p); marks[i]?.classList.toggle('is-shown', q === p); });
    tween?.kill(); if (!move) { Object.assign(cam, to); put(); return; }
    // How far in terms of what is seen now: a long way at close range asks for a step back on the way.
    const far = Math.hypot(to.x - from.x, to.y - from.y) * Math.min(from.z, to.z), dip = Math.min(0.62, Math.max(0, far - 0.5) * 0.42), s = { t: 0 };
    tween = gsap.to(s, { t: 1, duration: tokens.scene * (0.75 + Math.min(1, far * 0.4)), ease: tokens.travel, onUpdate: () => { const t = s.t; cam.x = from.x + (to.x - from.x) * t; cam.y = from.y + (to.y - from.y) * t; cam.z = Math.max(1, Math.exp(Math.log(from.z) + (Math.log(to.z) - Math.log(from.z)) * t) * (1 - dip * Math.sin(Math.PI * t))); put(); } });
  };
  const choose = (p, move) => { kept = p; parts.forEach((q) => q.b.setAttribute('aria-pressed', String(q === p))); back.hidden = !p; go(p, move); };
  const at = (e) => parts.find((p) => p.li.contains(e.target));
  let quiet = false; const home = () => { const was = kept; choose(null); quiet = true; was?.b.focus(); quiet = false; };
  const onFocus = (e) => { const p = !quiet && e.target.matches(':focus-visible') && parts.find((q) => q.b === e.target); if (p) { clearTimeout(timer); go(p); } }, onBlur = (e) => { if (!list.contains(e.relatedTarget)) onOut(); };
  const onClick = (e) => { clearTimeout(timer); if (e.target === back) { home(); return; } const p = parts.find((q) => q.b.contains(e.target)); if (p) choose(p === kept ? null : p); };
  const onOver = (e) => { const p = at(e); clearTimeout(timer); if (p && !p.li.classList.contains('is-shown')) timer = setTimeout(() => go(p), 140); };
  const onOut = () => { clearTimeout(timer); timer = setTimeout(() => go(kept), 220); };
  const onKey = (e) => { if (e.key === 'Escape' && kept) home(); };
  el.addEventListener('click', onClick); el.addEventListener('keydown', onKey); list.addEventListener('focusin', onFocus); list.addEventListener('focusout', onBlur); const hover = !coarse(); if (hover) { list.addEventListener('pointerover', onOver); list.addEventListener('pointerleave', onOut); }
  const ro = new ResizeObserver(() => { fit(); put(); }); ro.observe(view); if (pic.decode && !pic.complete) pic.addEventListener('load', () => { fit(); put(); }, { once: true });
  parts.forEach((p) => p.b.setAttribute('aria-pressed', 'false')); fit(); put(); if (Number.isInteger(o.start) && parts[o.start]) choose(parts[o.start], false);
  return { destroy() {
    clearTimeout(timer); tween?.kill(); ro.disconnect(); view.style.removeProperty('--ff-map-ratio'); el.removeEventListener('click', onClick); el.removeEventListener('keydown', onKey); list.removeEventListener('focusin', onFocus); list.removeEventListener('focusout', onBlur); list.removeEventListener('pointerover', onOver); list.removeEventListener('pointerleave', onOut);
    plate.before(img); plate.remove(); map?.remove(); back.remove(); parts.forEach((p) => { p.b.removeAttribute('aria-pressed'); p.li.classList.remove('is-shown'); }); el.classList.remove('is-live');
  } };
}
