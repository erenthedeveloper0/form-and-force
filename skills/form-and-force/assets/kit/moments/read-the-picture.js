// SPDX-License-Identifier: MIT
// read-the-picture: a text that points. A phrase and the place in the picture it speaks of belong together: the phrase
// under the hand, the focus or the reading line outlines its place, everything else in the picture steps back, and one
// line runs from the words to it. It works the other way too: a place under the hand finds its phrase in the text.
//   <figure data-ff="read-the-picture">
//     <div data-ff-picture><img src="…" alt="…"></div>
//     <figcaption><p>The wall is older than <a href="#p" data-ff-region="12,30 40,28 41,62 13,64">the lintel</a>…</p></figcaption>
//   </figure>
// data-ff-region: the corners of the place, in percent of the whole picture, however it is cropped. Three to thirty of them.
// opts: line (false: no line between the two), follow (true: on a phone the phrase nearest the reading line is the one shown).
export const meta = { gsap: [], runsStill: true };
const NS = 'http://www.w3.org/2000/svg';

export default function mount(el, o, { tokens, still, coarse, narrow }) {
  const frame = el.querySelector('[data-ff-picture]'), img = frame && frame.querySelector('img'), words = [...el.querySelectorAll('[data-ff-region]')];
  if (!img || !words.length) throw new Error('needs [data-ff-picture] with an img, and phrases with data-ff-region');
  const shapes = words.map((w) => { const p = w.dataset.ffRegion.trim().split(/\s+/).map((c) => c.split(',').map(Number)); if (p.length < 3 || p.flat().some((n) => !Number.isFinite(n))) throw new Error(`data-ff-region of "${w.textContent.trim()}" needs at least three "x,y" corners in percent`); return p; });
  const make = (tag, cls, parent) => { const n = document.createElementNS(NS, tag); n.setAttribute('class', cls); parent.append(n); return n; };
  const over = document.createElementNS(NS, 'svg'), lead = document.createElementNS(NS, 'svg'); over.setAttribute('class', 'ff-places'); lead.setAttribute('class', 'ff-lead');
  for (const s of [over, lead]) s.setAttribute('aria-hidden', 'true'); frame.append(over); el.append(lead);
  const veil = make('path', 'ff-dim', over), rim = make('path', 'ff-rim', over), line = make('path', 'ff-line', lead), hits = shapes.map(() => make('path', 'ff-hit', over));
  veil.setAttribute('fill-rule', 'evenodd'); rim.setAttribute('pathLength', '1'); line.setAttribute('pathLength', '1');
  let at = -1, held = -1, size = [0, 0], put = (p) => p;
  const d = (p) => `M${p.map((c) => put(c).map((n) => n.toFixed(1)).join(' ')).join('L')}Z`;
  const measure = () => {   // object-fit: cover crops the picture; the corners belong to the whole of it
    const w = frame.clientWidth, h = frame.clientHeight, nw = img.naturalWidth || w, nh = img.naturalHeight || h, fit = getComputedStyle(img).objectFit, k = fit === 'contain' ? Math.min(w / nw, h / nh) : Math.max(w / nw, h / nh);
    const [px, py] = getComputedStyle(img).objectPosition.split(' ').map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5)); size = [w, h];
    put = ([x, y]) => [(w - nw * k) * px + (x / 100) * nw * k, (h - nh * k) * py + (y / 100) * nh * k];
    over.setAttribute('viewBox', `0 0 ${w} ${h}`); hits.forEach((n, i) => n.setAttribute('d', d(shapes[i]))); if (at >= 0) draw(at, true);
  };
  const run = (n, ms) => { if (!still) n.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: ms, easing: 'cubic-bezier(.3,0,.1,1)' }); };
  const draw = (i, quiet) => {
    const [w, h] = size, path = d(shapes[i]); veil.setAttribute('d', `M0 0H${w}V${h}H0Z${path}`); rim.setAttribute('d', path);
    const host = el.getBoundingClientRect(), pic = frame.getBoundingClientRect(), word = [...words[i].getClientRects()], pts = shapes[i].map(put).map(([x, y]) => [Math.min(w, Math.max(0, x)) + pic.x - host.x, Math.min(h, Math.max(0, y)) + pic.y - host.y]);
    lead.setAttribute('viewBox', `0 0 ${host.width} ${host.height}`);
    const beside = word.length && (word[0].left > pic.right - 4 || word[0].right < pic.left + 4);
    if (o.line === false || !beside) line.setAttribute('d', ''); else {
      const left = word[0].left > pic.right - 4, r = left ? word[0] : word[word.length - 1], x = (left ? r.left - 6 : r.right + 6) - host.x, y = r.bottom - host.y - 3;   // along the foot of the words, then straight to the nearest corner
      const to = pts.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a)), knee = left ? pic.right - host.x + 14 : pic.left - host.x - 14;
      line.setAttribute('d', `M${x} ${y}H${knee}L${to[0]} ${to[1]}`);
    }
    if (!quiet) { run(rim, tokens.scene * 900); run(line, tokens.move * 900); }
  };
  const show = (i) => { if (i === at) return; at = i; el.classList.toggle('is-reading', i >= 0); words.forEach((w, k) => w.classList.toggle('is-on', k === i)); if (i >= 0) draw(i); };
  const enter = words.map((_, i) => () => show(i)), leave = () => show(held);
  const press = words.map((_, i) => (e) => { e.preventDefault(); held = held === i ? -1 : i; show(held < 0 && !coarse() ? i : held); });   // a press keeps it, so that the hand can go to the picture
  const find = hits.map((_, i) => () => { held = held === i ? -1 : i; show(i); words[i].scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); });
  words.forEach((w, i) => { if (!coarse()) { w.addEventListener('pointerenter', enter[i]); w.addEventListener('pointerleave', leave); hits[i].addEventListener('pointerenter', enter[i]); hits[i].addEventListener('pointerleave', leave); } w.addEventListener('focus', enter[i]); w.addEventListener('blur', leave); w.addEventListener('click', press[i]); hits[i].addEventListener('click', find[i]); });
  const out = (e) => { if (e.key === 'Escape') { held = -1; show(-1); } }; el.addEventListener('keydown', out);
  let due = 0; const follow = (coarse() || narrow()) && o.follow !== false;
  const read = () => { due = 0; const mid = innerHeight * 0.66, r = words.map((w) => w.getBoundingClientRect()), box = el.getBoundingClientRect(); if (box.bottom < 0 || box.top > innerHeight) return show(-1); let best = -1, far = innerHeight * 0.3; r.forEach((b, i) => { const v = Math.abs((b.top + b.bottom) / 2 - mid); if (v < far) { far = v; best = i; } }); if (held < 0) show(best); return undefined; };
  const ask = () => { due ||= requestAnimationFrame(read); }; if (follow) { addEventListener('scroll', ask, { passive: true }); ask(); }
  const ro = new ResizeObserver(measure); ro.observe(el); ro.observe(frame); if (!img.complete) img.addEventListener('load', measure, { once: true });
  el.classList.add('is-live'); measure();
  return { show, destroy() { ro.disconnect(); cancelAnimationFrame(due); removeEventListener('scroll', ask); el.removeEventListener('keydown', out); words.forEach((w, i) => { w.removeEventListener('pointerenter', enter[i]); w.removeEventListener('pointerleave', leave); w.removeEventListener('focus', enter[i]); w.removeEventListener('blur', leave); w.removeEventListener('click', press[i]); w.classList.remove('is-on'); }); over.remove(); lead.remove(); el.classList.remove('is-live', 'is-reading'); } };
}
