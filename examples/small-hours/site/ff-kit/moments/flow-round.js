// SPDX-License-Identifier: MIT
// flow-round: a text that makes room. A cut-out thing falls, turns and can be pushed
// through a block of running text, and in every frame the lines are set again round
// its real outline, left and right of it. The words are the material, the thing is
// what happens to them.
//   <div data-ff="flow-round">
//     <figure data-ff-thing><img src="cut-out.webp" alt="…"></figure>
//     <p data-ff-text>Sixty words or more …</p>
//   </div>
// The picture has a transparent ground (an SVG, a cut-out photograph); its outline is read from it, turned as it turns.
// opts: path ([[x, y, degrees], …] in shares of the block, followed by the scroll), gap (px between outline and words, 0.5em),
//       hand (true: it can be taken and pushed), fit (true: the type grows until the text fills the block).
// Under reduced motion the thing rests halfway along its path and the lines are set round it once, at the full size; without
// script it floats and the text runs round its box. Plain text only:
// links inside it would be lost, so put them after it. A screen reader and a search hear the paragraph, not the lines.
import { imageOutline, setLines } from './outline.js';
import { canvasFont } from './stage.js';
export const meta = { gsap: ['ScrollTrigger'], near: true, runsStill: true };

export default async function mount(el, o, { gsap, ScrollTrigger, gone, still }) {
  const thing = el.querySelector('[data-ff-thing]'), img = thing && thing.querySelector('img'), text = el.querySelector('[data-ff-text]');
  if (!img || !text) throw new Error('needs a [data-ff-thing] holding an <img> and a [data-ff-text]');
  const outline = await imageOutline(img);
  if (document.fonts) await document.fonts.ready;
  if (gone()) return { destroy() {} };
  const layer = Object.assign(document.createElement('div'), { className: 'ff-flow' }); layer.setAttribute('aria-hidden', 'true');
  const words = text.textContent.trim().split(/\s+/), path = o.path || [[0.76, 0.06, -14], [0.34, 0.5, 9], [0.68, 0.96, 24]];
  el.classList.add('is-live'); text.after(layer);
  let W = 0, H = 0, tw = 0, th = 0, face = null, dirty = true, grabbed = null, raf = 0, seen = false;
  const pose = { x: 0, y: 0, a: 0 }, push = { x: 0, y: 0, vx: 0, vy: 0 }, at = { p: still ? 0.5 : 0 };
  const on = (p) => {                                         // along the path, slow at every point it names
    const n = path.length - 1, i = Math.min(n - 1, Math.floor(p * n)), t = p * n - i, e = t * t * (3 - 2 * t), a = path[i], b = path[i + 1] || a;
    return [0, 1, 2].map((k) => (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * e);
  };
  const place = () => { const [x, y, a] = path.length > 1 ? on(at.p) : path[0]; pose.x = x * W + push.x; pose.y = y * H + push.y; pose.a = a + push.x * 0.03; thing.style.transform = `translate(${(pose.x - tw / 2).toFixed(1)}px,${(pose.y - th / 2).toFixed(1)}px) rotate(${pose.a.toFixed(2)}deg)`; };
  const setAt = () => setLines(layer, words, face, W, H, outline(tw, th, pose.a), pose, o.gap ?? face.size * 0.5);
  const measure = () => {
    // It may swing past the text as far as the edge of the screen, and no further: beyond that it would widen a phone's page.
    const r = el.getBoundingClientRect(); el.style.overflowClipMargin = `${Math.max(0, Math.min(r.left, document.documentElement.clientWidth - r.right)).toFixed(1)}px`;
    W = el.clientWidth; H = el.clientHeight; tw = thing.offsetWidth; th = thing.offsetHeight;
    const cs = getComputedStyle(text), size = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) || size * 1.3;
    const of = (px) => ({ size: px, line: (lh / size) * px, spacing: ((parseFloat(cs.letterSpacing) || 0) / size) * px, css: canvasFont(cs, px) });
    face = of(size); layer.style.fontFamily = cs.fontFamily; place();
    if (o.fit !== false) { let lo = 12, hi = 160; for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2; face = of(mid); if (setAt() <= H) lo = mid; else hi = mid; } face = of(lo); }
    dirty = true;
  };
  // Pushed aside it comes back to its path, a little heavier than it left.
  const tick = () => {
    raf = 0;
    if (!grabbed && (push.x || push.y || push.vx || push.vy)) {
      for (const k of ['x', 'y']) { push['v' + k] = (push['v' + k] - push[k] * 0.012) * 0.93; push[k] += push['v' + k]; }
      if (Math.abs(push.x) + Math.abs(push.y) < 0.3 && Math.abs(push.vx) + Math.abs(push.vy) < 0.05) push.x = push.y = push.vx = push.vy = 0;
      dirty = true;
    }
    if (dirty) { dirty = false; place(); setAt(); }
    if (seen && (grabbed || push.x || push.y)) ask();
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const down = (e) => { if (e.button) return; grabbed = { id: e.pointerId, x: e.clientX - push.x, y: e.clientY - push.y }; thing.setPointerCapture(e.pointerId); e.preventDefault(); ask(); };
  const move = (e) => { if (!grabbed || e.pointerId !== grabbed.id) return; const x = e.clientX - grabbed.x, y = e.clientY - grabbed.y; push.vx = x - push.x; push.vy = y - push.y; push.x = x; push.y = y; dirty = true; ask(); };
  const up = () => { grabbed = null; ask(); };
  if (o.hand !== false && !still) { thing.classList.add('ff-held-thing'); thing.addEventListener('pointerdown', down); thing.addEventListener('pointermove', move); thing.addEventListener('pointerup', up); thing.addEventListener('pointercancel', up); }
  measure(); tick();
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) ask(); }); io.observe(el);
  const ro = new ResizeObserver(() => { if (el.clientWidth !== W || el.clientHeight !== H) { measure(); ask(); } }); ro.observe(el);
  const tw1 = still ? null : gsap.to(at, { p: 1, ease: 'none', onUpdate: () => { dirty = true; ask(); }, scrollTrigger: { trigger: el, start: 'top 85%', end: 'bottom 15%', scrub: 0.8 } });
  return {
    destroy() {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); if (tw1) { tw1.scrollTrigger && tw1.scrollTrigger.kill(); tw1.kill(); } layer.remove(); el.classList.remove('is-live'); thing.classList.remove('ff-held-thing'); thing.style.transform = el.style.overflowClipMargin = '';
      thing.removeEventListener('pointerdown', down); thing.removeEventListener('pointermove', move); thing.removeEventListener('pointerup', up); thing.removeEventListener('pointercancel', up);
    },
  };
}
