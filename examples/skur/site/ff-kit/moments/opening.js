// SPDX-License-Identifier: MIT
// opening: what is there while the page gets ready, and how it becomes the
// page. It is not a screen before the site: what the visitor watches is the
// first form of something that stays, the mark, the headline, the picture, and
// when the page is ready that thing goes to its place and the cover leaves.
//   <div data-ff="opening" data-ff-opts='{"leave":"bow"}'>
//     <span class="wordmark" data-ff-into=".site-head .wordmark" data-ff-load="fill">Mareel</span>
//   </div>                                                  first in <body>; its background and colour are the cover's
// and one line in <head>, before any stylesheet, so nothing flashes before it:
//   <script>try{sessionStorage.ffOpened||matchMedia('(prefers-reduced-motion:reduce)').matches||document.documentElement.classList.add('ff-opening')}catch(e){}</script>
//
// What is in it:
//   data-ff-into="<selector>"   goes from here to that element's place and size, and becomes it (a word, a mark, a picture)
//   data-ff-copy="<selector>"   (an empty element) that element itself, already at its place and in its size, before the page is
//   anything else               leaves with the cover
// How a piece shows the loading, data-ff-load:
//   fill    it fills from its foot       words   its words light up one after another
//   stack   the pictures in it follow each other, as many as have loaded
//   none, and your own: --ff-loaded (0 to 1) is on the host, and every kit part inside that has progress() is given it
//   (a liquid-mark or a written line with "start": "held"). No number is shown unless you write one.
//
// It waits for what the first screen needs and for nothing else: its pictures, the page's faces, whatever is marked
// data-ff-wait, and the promises in window.ffWaits (a scene, a film). What fails counts as done. It never takes longer than
// `most`; a key, a click or the wheel ends it; it comes once in a session, not after a jump down the page, and not under
// reduced motion. The page is there underneath all the time, for a reader that does not see.
// document hears "ff:open" when the cover starts to leave and "ff:opened" when it has gone.
// opts: leave (lift | bow | tide | blades | iris | slit | fade, "lift"), from (the side the edge starts at, "bottom"), count (blades, 7),
//       least (s the gesture takes even if all is ready, 0.9), most (s, 6), once (per session, true).
import { WAYS, cover } from './shapes.js';
export const meta = { gsap: [], holds: true };

const KEY = 'ffOpened';
const seen = () => { try { return !!sessionStorage[KEY]; } catch { return false; } };
const mark = () => { try { sessionStorage[KEY] = '1'; } catch { /* private mode: it comes again */ } };
const frame = () => new Promise((r) => requestAnimationFrame(r));

// Everything the first screen needs, as promises that always settle.
function needs(host) {
  const list = [], add = (p) => list.push(Promise.resolve(p).catch(() => null));
  const inView = (n) => { const r = n.getBoundingClientRect(); return r.width > 1 && r.top < innerHeight * 1.1 && r.bottom > 0; };
  for (const i of document.images) if (host.contains(i) || i.matches('[data-ff-wait]') || inView(i)) {
    if (host.contains(i)) i.loading = 'eager';
    add(i.complete ? null : new Promise((r) => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); }));
  }
  for (const v of document.querySelectorAll('video[data-ff-wait]')) add(v.readyState >= 3 || v.error ? null : new Promise((r) => { for (const e of ['canplay', 'error', 'abort']) v.addEventListener(e, r, { once: true }); }));
  if (document.fonts) add(document.fonts.ready);
  for (const p of [].concat(window.ffWaits || [])) add(p);
  return list;
}

export default async function mount(el, o, { gsap, tokens, gone }) {
  const root = document.documentElement, close = () => { root.classList.remove('ff-opening'); el.hidden = true; };
  if ((o.once !== false && seen()) || scrollY > innerHeight * 0.4) { close(); return { destroy() { el.hidden = false; } }; }
  mark();
  root.classList.add('ff-opening', 'ff-opening-live');
  el.hidden = false; el.setAttribute('aria-hidden', 'true');
  const born = performance.now(), least = (o.least ?? 0.9) * 1000, most = (o.most ?? 6) * 1000;
  // The cover's ground is its own element, so what stays can stand above it while it goes.
  const ground = Object.assign(document.createElement('span'), { className: 'ff-op-ground' });
  ground.style.background = getComputedStyle(el).background; el.prepend(ground); el.style.setProperty('background', 'none', 'important');
  const undo = [], hidden = new Map();
  const hide = (n) => { if (!hidden.has(n)) { hidden.set(n, n.style.opacity); n.style.opacity = '0'; } };
  const find = (s) => { try { return s ? document.querySelector(s) : null; } catch { return null; } };

  // A copy stands exactly where the page's own element stands.
  for (const slot of el.querySelectorAll('[data-ff-copy]')) {
    const to = find(slot.dataset.ffCopy); if (!to || slot.firstChild) continue;
    const r = to.getBoundingClientRect(), twin = to.cloneNode(true), cs = getComputedStyle(to);
    twin.removeAttribute('id'); twin.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    for (const n of [twin, ...twin.querySelectorAll('[data-ff]')]) n.removeAttribute('data-ff');
    for (const k of ['font', 'letterSpacing', 'textTransform', 'textAlign', 'fontVariationSettings', 'fontFeatureSettings', 'textWrap', 'lineHeight']) twin.style[k] = cs[k];
    twin.style.margin = '0'; twin.style.maxWidth = 'none'; twin.style.width = '100%'; twin.style.color = 'inherit';
    slot.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px`;
    slot.append(twin); undo.push(() => { slot.replaceChildren(); slot.style.cssText = ''; });
  }
  const pieces = [...el.querySelectorAll('[data-ff-into], [data-ff-copy]')].map((n) => ({ n, to: find(n.dataset.ffInto || n.dataset.ffCopy), stays: 'ffCopy' in n.dataset })).filter((p) => p.to);
  pieces.forEach((p) => hide(p.to));

  const shows = [];
  for (const n of el.querySelectorAll('[data-ff-load]')) {
    const kind = n.dataset.ffLoad;
    if (kind === 'fill') {
      const pale = document.createElement('span'), full = document.createElement('span'); pale.className = 'ff-op-pale'; full.className = 'ff-op-full';
      pale.append(...[...n.childNodes].map((c) => c.cloneNode(true))); full.append(...n.childNodes); n.append(pale, full); n.classList.add('ff-op-fill');
      shows.push((v) => { full.style.clipPath = `inset(${((1 - v) * 100).toFixed(2)}% -10% -10% -10%)`; });
      undo.push(() => { pale.remove(); full.replaceWith(...full.childNodes); n.classList.remove('ff-op-fill'); });
    } else if (kind === 'words') {
      const walk = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), texts = []; while (walk.nextNode()) if (walk.currentNode.data.trim()) texts.push(walk.currentNode);
      const words = texts.flatMap((t) => { const bits = t.data.split(/(\s+)/).map((b) => (b.trim() ? Object.assign(document.createElement('span'), { className: 'ff-op-word', textContent: b }) : document.createTextNode(b))); t.replaceWith(...bits); undo.push(() => { if (bits[0].parentNode) { bits[0].before(t); bits.forEach((b) => b.remove()); } }); return bits.filter((b) => b.nodeType === 1); });
      shows.push((v) => words.forEach((w, i) => { const k = Math.min(1, Math.max(0, v * (words.length + 0.6) - i)); w.style.opacity = (0.16 + 0.84 * k).toFixed(3); }));
    } else if (kind === 'stack') {
      const imgs = [...n.querySelectorAll('img')]; n.classList.add('ff-op-stack');
      shows.push((v) => { const last = Math.min(imgs.length - 1, Math.floor(v * imgs.length)); let k = last; while (k > 0 && !(imgs[k].complete && imgs[k].naturalWidth)) k--; imgs.forEach((im, i) => { im.style.visibility = i === k ? 'visible' : 'hidden'; }); });
    }
  }
  // Kit parts inside: mounted here, because the rest of the page waits for this one.
  const inner = [...el.querySelectorAll('[data-ff]')];
  await Promise.race([Promise.all(inner.map((n) => window.ffKit.mount(n))), new Promise((r) => setTimeout(r, 1500))]);
  const tell = (v) => { el.style.setProperty('--ff-loaded', v.toFixed(4)); shows.forEach((f) => f(v)); inner.forEach((n) => n.ffPart && n.ffPart.progress && n.ffPart.progress(v)); };
  tell(0); el.classList.add('is-open');

  // The truth, and what is shown of it: it follows what has really arrived, never runs back, and never jumps.
  const list = needs(el); let done = 0, hurry = false, over = false; list.forEach((p) => p.then(() => { done++; }));
  const rush = (e) => { if (e.type !== 'keydown' || !['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) hurry = true; };
  const EV = ['pointerdown', 'keydown', 'wheel', 'touchmove']; EV.forEach((k) => addEventListener(k, rush, { passive: true }));
  let shown = 0, then = performance.now();
  while (!over) {
    await frame(); if (over || gone()) break;                       // taken away while it was still loading: the loader calls destroy
    const now = performance.now(), dt = Math.min(0.05, (now - then) / 1000); then = now;
    const real = now - born > most || hurry ? 1 : list.length ? done / list.length : 1;
    const pace = hurry ? 6 : 1000 / Math.max(120, least);          // in full, no quicker than the gesture takes
    shown = Math.min(1, shown + Math.min(pace * dt, Math.max(0, real - shown)));
    tell(shown);
    if (shown >= 1) break;
  }
  EV.forEach((k) => removeEventListener(k, rush));

  let tl = null;
  const finish = () => {
    if (over) return; over = true; tl && tl.kill(); hidden.forEach((v, n) => { n.style.opacity = v; }); hidden.clear(); pieces.forEach((p) => { p.n.style.visibility = ''; });
    inner.forEach((n) => window.ffKit.destroy(n)); undo.reverse().forEach((f) => f()); ground.remove(); el.querySelectorAll('.ff-op-fly').forEach((n) => n.remove());
    el.classList.remove('is-open'); el.style.background = ''; el.style.removeProperty('--ff-loaded'); root.classList.remove('ff-opening-live'); close();
    document.dispatchEvent(new CustomEvent('ff:opened'));
  };

  const leave = async () => {
    // The parts of the first screen get their moment to be made, so the first frames of the leaving are not spent on them.
    const first = [...document.querySelectorAll('[data-ff]')].filter((n) => !el.contains(n) && n.getBoundingClientRect().top < innerHeight), by = performance.now() + 500;
    while (!over && performance.now() < by && first.some((n) => !n.dataset.ffMounted && !n.dataset.ffFailed && !n.dataset.ffWaiting)) await frame();
    if (over) return;
    document.dispatchEvent(new CustomEvent('ff:open'));
    const D = tokens.scene, W = innerWidth, H = innerHeight, way = WAYS.includes(o.leave) ? o.leave : o.leave === 'fade' ? 'fade' : 'lift';
    tl = gsap.timeline({ onComplete: finish });
    const flying = new Set(pieces.map((p) => p.n)), rest = [...el.children].filter((n) => n !== ground && ![...flying].some((f) => n === f || n.contains(f)));
    if (rest.length) tl.to(rest, { autoAlpha: 0, duration: tokens.quick, ease: tokens.exit }, 0);
    let ox = 0.5, oy = 0.5;
    // A piece that is where it belongs hands over as soon as the cover has passed it, so what the page puts over it is over it.
    const landed = []; const bare = (r) => [[0.02, 0.5], [0.5, 0.05], [0.98, 0.5], [0.5, 0.95], [0.5, 0.5]].every(([u, v]) => !document.elementsFromPoint(r.left + r.width * u, r.top + r.height * v).includes(ground));
    const handOver = () => { for (const l of landed) if (!l.done && l.there() && bare(l.box)) { l.done = true; l.to.style.opacity = hidden.get(l.to) ?? ''; hidden.delete(l.to); l.n.style.visibility = 'hidden'; } };
    for (const { n, to, stays } of pieces) {
      const b = to.getBoundingClientRect(), a = n.getBoundingClientRect(), cs = getComputedStyle(to);
      if (b.bottom < 0 || b.top > H || !b.width || !a.width) { tl.to(n, { autoAlpha: 0, duration: tokens.quick }, 0); continue; }
      ox = (a.left + a.width / 2) / W; oy = (a.top + a.height / 2) / H;
      if (stays) { const k = tl.to(n, { color: cs.color, duration: D * 0.5, ease: 'none' }, 0).recent(); landed.push({ n, to, box: b, there: () => k.progress() === 1 }); continue; }
      const picture = to.matches('img') ? to : to.matches('picture') ? to.querySelector('img') : null;
      if (picture || n.matches('img, .ff-op-stack')) {
        // One picture in the place it will have, moved and cut so that it fills the box on the way: only transform and clip-path.
        const fly = picture ? Object.assign(new Image(), { src: picture.currentSrc || picture.src, alt: '' }) : n.matches('img') ? n.cloneNode() : [...n.querySelectorAll('img')].pop().cloneNode();
        fly.className = 'ff-op-fly'; const c2 = getComputedStyle(picture || to), rad = parseFloat(getComputedStyle(n).borderTopLeftRadius) || 0, rad2 = parseFloat(cs.borderTopLeftRadius) || 0;
        fly.style.cssText = `left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px;object-fit:${c2.objectFit === 'fill' ? 'cover' : c2.objectFit};object-position:${c2.objectPosition}`;
        el.append(fly); n.style.opacity = '0'; undo.push(() => { n.style.opacity = ''; });
        const put = (t) => { const w = a.width + (b.width - a.width) * t, h = a.height + (b.height - a.height) * t, x = a.left + (b.left - a.left) * t, y = a.top + (b.top - a.top) * t, s = Math.max(w / b.width, h / b.height), ix = (b.width - w / s) / 2, iy = (b.height - h / s) / 2; fly.style.transform = `translate(${x - b.left - ix * s}px, ${y - b.top - iy * s}px) scale(${s})`; fly.style.clipPath = `inset(${iy}px ${ix}px round ${(rad + (rad2 - rad) * t) / s}px)`; };
        fly.style.transformOrigin = '0 0'; put(0);
        const st = { t: 0 }; tl.to(st, { t: 1, duration: D * 1.15, ease: tokens.travel, onUpdate: () => put(st.t) }, 0);
      } else {
        const s = b.height / a.height;
        const drawn = [n, ...n.querySelectorAll('[data-ff]')].filter((m) => m.ffPart && m.ffPart.tint);      // a part that draws its own letters takes the colour along
        tl.to(n, { x: `+=${b.left - a.left}`, y: `+=${b.top - a.top}`, scale: s, color: cs.color, transformOrigin: '0 0', duration: D * 1.1, ease: tokens.travel, onUpdate: () => drawn.forEach((m) => m.ffPart.tint()) }, 0);
        const k = tl.recent(), near = Math.hypot(b.left - a.left, b.top - a.top) < 3 && Math.abs(s - 1) < 0.01; landed.push({ n, to, box: b, there: () => near || k.progress() === 1 });
      }
    }
    const c = { t: 0 }, at = pieces.length ? D * 0.18 : 0;
    if (way === 'fade') tl.to(ground, { opacity: 0, duration: D * 0.8, ease: tokens.exit }, at);
    else tl.to(c, { t: 1, duration: D * (way === 'blades' ? 1.2 : 1.05), ease: tokens.travel, onUpdate: () => { ground.style.clipPath = cover(way, c.t, { from: o.from, count: o.count, x: ox, y: oy, w: W, h: H }); handOver(); } }, at);
  };
  if (!gone()) leave();
  return { get open() { return over; }, finish, destroy() { finish(); el.hidden = false; el.removeAttribute('aria-hidden'); } };
}
