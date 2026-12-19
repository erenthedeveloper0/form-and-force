// SPDX-License-Identifier: MIT
// aperture-pass: one word is a window. A plate in the page's ground colour
// covers the picture with the word cut out of it, so the picture is seen
// through the letters; as the section is scrolled the word grows around a
// point inside one of its letters until the reader has passed through it and
// the picture is the whole screen, then the words that belong to it arrive.
// The plate is inline SVG redrawn at screen resolution, so the letters stay
// sharp at any size. Without motion the heading and the picture stand as they
// are written.
//   <section data-ff="aperture-pass">
//     <h2 data-ff-aperture-word>Atlas</h2>
//     <figure data-ff-aperture-media><img src="…" alt="…"></figure>
//     <div data-ff-after><p>…</p></div>                 optional
//   </section>
// opts: length (screens of scroll, 1.8), fill (share of the screen's width the word
//       spans at the start, 0.86), letter (index of the letter to pass through;
//       default the one nearest the middle), minWidth (0).
export const meta = { gsap: ['ScrollTrigger'] };

const NS = 'http://www.w3.org/2000/svg';
let uid = 0;

// The deepest point in the ink of one letter: SVG gives each letter's box exactly
// (letter-spacing and kerning included), and drawing that letter on a canvas in
// the same face shows where its ink is. The point furthest from any edge is the
// one to pass through: a point that is merely inside the ink can sit on an edge,
// and the screen would then end half in the stroke and half behind it.
function inkPoint(t, text, font, size, baseline, W, letter) {
  const chars = [...text];
  let k = Number.isInteger(letter) && letter >= 0 && letter < chars.length ? letter : -1;
  if (k < 0) {
    let bestD = Infinity;
    chars.forEach((ch, i) => { if (!ch.trim()) return; const b = t.getExtentOfChar(i); const d = Math.abs(b.x + b.width / 2 - W / 2); if (d < bestD) { bestD = d; k = i; } });
  }
  const box = t.getExtentOfChar(k), q = Math.max(0.05, Math.min(1, 220 / Math.max(box.width, box.height)));
  const c = document.createElement('canvas'), w = c.width = Math.max(2, Math.ceil(box.width * q)), h = c.height = Math.max(2, Math.ceil(box.height * q));
  const x = c.getContext('2d', { willReadFrequently: true });
  x.scale(q, q);
  x.font = `${font.style} ${font.weight} ${size}px ${font.family}`;
  x.fillText(chars[k], 0, baseline - box.y);
  const px = x.getImageData(0, 0, w, h).data, far = new Float32Array(w * h);
  const at = (i, y) => (i < 0 || y < 0 || i >= w || y >= h ? 0 : far[y * w + i]);
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) far[y * w + i] = px[(y * w + i) * 4 + 3] < 250 ? 0 : 1 + Math.min(at(i - 1, y), at(i, y - 1), at(i - 1, y - 1) + 0.41, at(i + 1, y - 1) + 0.41);
  let best = 0, hit = null;
  for (let y = h - 1; y >= 0; y--) for (let i = w - 1; i >= 0; i--) {
    const n = y * w + i;
    if (far[n]) far[n] = Math.min(far[n], 1 + Math.min(at(i + 1, y), at(i, y + 1), at(i + 1, y + 1) + 0.41, at(i - 1, y + 1) + 0.41));
    if (far[n] > best) { best = far[n]; hit = [i / q, y / q]; }
  }
  return hit ? { at: [box.x + hit[0], box.y + hit[1]], room: best / q } : { at: [box.x + box.width / 2, box.y + box.height / 2], room: size / 40 };
}

export default async function mount(el, o, { gsap, tokens }) {
  const word = el.querySelector('[data-ff-aperture-word]');
  const media = el.querySelector('[data-ff-aperture-media]');
  const after = el.querySelector('[data-ff-after]');
  if (!word || !media) throw new Error('needs a [data-ff-aperture-word] heading and a [data-ff-aperture-media] picture');
  const text = word.textContent.trim();
  if (!text || text.length > 14) throw new Error('the window is one short word (1 to 14 characters)');
  if (document.fonts) await document.fonts.ready;
  const id = `ff-aperture-${++uid}`;
  const mm = gsap.matchMedia();
  mm.add(`(min-width: ${o.minWidth || 0}px) and (prefers-reduced-motion: no-preference)`, () => {
    el.classList.add('is-live');
    const cs = getComputedStyle(word);
    const font = { family: cs.fontFamily, weight: cs.fontWeight, style: cs.fontStyle };
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'ff-aperture-plate');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<defs><mask id="${id}" maskUnits="userSpaceOnUse"><rect fill="#fff"/><text fill="#000" text-anchor="middle"></text></mask></defs><rect class="ff-aperture-fill" mask="url(#${id})"/>`;
    el.append(svg);
    const t = svg.querySelector('text'), rects = svg.querySelectorAll('rect');
    Object.assign(t.style, { fontFamily: font.family, fontWeight: font.weight, fontStyle: font.style, letterSpacing: cs.letterSpacing });
    t.textContent = text;
    const state = { s: 1 };
    let origin = [0, 0], full = 90;
    const layout = () => {
      const W = el.clientWidth, H = el.clientHeight;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      rects.forEach((r) => { r.setAttribute('width', W); r.setAttribute('height', H); });
      t.setAttribute('font-size', 100);
      const at100 = Math.max(1, t.getComputedTextLength());
      const size = Math.min((W * (o.fill ?? 0.86) / at100) * 100, H * 0.7);
      const c = document.createElement('canvas').getContext('2d');
      c.font = `${font.style} ${font.weight} ${size}px ${font.family}`;
      const m = c.measureText(text), asc = m.actualBoundingBoxAscent || size * 0.75, desc = m.actualBoundingBoxDescent || 0;
      const baseline = H / 2 + (asc - desc) / 2;
      t.setAttribute('font-size', size);
      t.setAttribute('x', W / 2);
      t.setAttribute('y', baseline);
      const ink = inkPoint(t, text, font, size, baseline, W, o.letter);
      origin = ink.at;
      // As far as the stroke needs to cover the furthest corner, and no further: a longer zoom spends its last third inside plain ink.
      full = Math.min(120, Math.max(8, (Math.hypot(Math.max(origin[0], W - origin[0]), Math.max(origin[1], H - origin[1])) / ink.room) * 1.5));
      draw();
    };
    const draw = () => {
      const [ox, oy] = origin;
      t.setAttribute('transform', `translate(${ox} ${oy}) scale(${state.s}) translate(${-ox} ${-oy})`);
    };
    layout();
    const img = media.querySelector('img, video, canvas');
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${innerHeight * (o.length ?? 1.8)}`, pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true, onRefresh: layout },
    });
    tl.to(state, { s: () => full, duration: 1, ease: 'expo.in', onUpdate: draw }, 0);
    if (img) tl.fromTo(img, { scale: 1.18 }, { scale: 1, duration: 1, ease: tokens.travel }, 0);
    tl.to(svg, { opacity: 0, duration: 0.08 }, 0.9);
    if (after) tl.fromTo(after, { autoAlpha: 0, y: tokens.distance }, { autoAlpha: 1, y: 0, duration: 0.25, ease: tokens.enter }, 0.85);
    return () => { svg.remove(); el.classList.remove('is-live'); };
  });
  return { destroy() { mm.revert(); } };
}
