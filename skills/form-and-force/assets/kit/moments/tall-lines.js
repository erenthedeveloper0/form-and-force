// SPDX-License-Identifier: MIT
// tall-lines: a few short lines, each as wide as the page, share one height
// between them. The one that is being said stands tall and the others are
// pressed flat under it; the scroll, or the hand, passes the height on.
//   <h2 data-ff="tall-lines"><span data-ff-line>Cut</span> <span data-ff-line>Sew</span> <span data-ff-line>Wear</span></h2>
// The host's height is the page's (say 90svh). Two to five lines of one to three words, in a heavy, narrow face without fine
// strokes: the letters are truly stretched, which a poster may do and a paragraph may not.
// Under reduced motion all lines have the same share. opts: by ("scroll" | "hand" | "both", "both"), tall (share of the height the
//       tall one takes, 0.68), gap (px between lines, 8), first (which line begins, 0)
import { canvasFont } from './stage.js';
export const meta = { gsap: ['ScrollTrigger'], runsStill: true };

export default async function mount(el, o, { gsap, ScrollTrigger, tokens, still, coarse }) {
  const lines = [...el.querySelectorAll('[data-ff-line]')]; if (lines.length < 2) throw new Error('needs two or more [data-ff-line]');
  if (document.fonts) await document.fonts.ready;
  const n = lines.length, gap = o.gap ?? 8, tall = Math.min(0.9, Math.max(1 / n, o.tall ?? 0.68)), by = o.by || 'both';
  el.classList.add('is-live');
  const inner = lines.map((l) => { const s = document.createElement('span'); s.className = 'ff-tl-ink'; s.append(...l.childNodes); l.append(s); return s; });
  const S = { at: o.first ?? 0 }; let box = [], W = 1, H = 1;
  const measure = () => {
    W = el.clientWidth; H = el.clientHeight; const cs = getComputedStyle(el), x = document.createElement('canvas').getContext('2d'); x.font = canvasFont(cs, 200); if ('letterSpacing' in x) x.letterSpacing = `${(parseFloat(cs.letterSpacing) || 0) / parseFloat(cs.fontSize) * 200}px`;
    box = inner.map((s) => { const up = getComputedStyle(s).textTransform === 'uppercase', t = s.textContent.trim(), m = x.measureText(up ? t.toLocaleUpperCase(el.closest('[lang]')?.lang || undefined) : t); return { l: m.actualBoundingBoxLeft / 200, w: (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / 200, a: m.actualBoundingBoxAscent / 200, h: (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) / 200, f: m.fontBoundingBoxAscent / 200, g: m.fontBoundingBoxDescent / 200 }; });
    // Set at the size that is right for the width, so only the height is stretched and the raster stays fine.
    inner.forEach((s, i) => { s.style.fontSize = `${W / box[i].w}px`; }); draw();
  };
  const share = (i) => { const d = Math.max(0, 1 - Math.abs(i - S.at)), k = d * d * (3 - 2 * d); return k; };
  function draw() {
    const free = H - gap * (n - 1), k = lines.map((_, i) => share(i)), sum = k.reduce((a, b) => a + b, 0) || 1, low = (free * (1 - tall)) / (n - 1), room = free - low * n; let top = 0;
    inner.forEach((s, i) => { const h = still ? free / n : low + (room * k[i]) / sum, b = box[i], size = W / b.w, sy = h / (b.h * size), lh = 1; s.style.transform = `translate(${(b.l * size).toFixed(2)}px, ${(top - (((lh - b.f - b.g) / 2 + b.f - b.a) * size) * sy).toFixed(2)}px) scaleY(${sy.toFixed(4)})`; top += h + gap; });
  }
  measure();
  const ro = new ResizeObserver(measure); ro.observe(el);
  if (still) return { destroy() { undo(); } };
  let st = null, hand = false;
  const to = (v, d = tokens.move * 1.3) => gsap.to(S, { at: v, duration: d, ease: tokens.enter, overwrite: true, onUpdate: draw });
  if (by !== 'hand') st = ScrollTrigger.create({ trigger: el, start: 'top 60%', end: 'bottom 40%', onUpdate: (s) => { if (!hand) to((o.first ?? 0) + s.progress * (n - 1 - (o.first ?? 0)), 0.35); } });
  const over = (e) => { if (by === 'scroll' || e.pointerType !== 'mouse') return; hand = true; const r = el.getBoundingClientRect(), y = (e.clientY - r.top) / r.height; let best = 0; lines.forEach((l, i) => { const t = inner[i].getBoundingClientRect(); if (e.clientY >= t.top - gap / 2) best = i; }); if (best !== S.goal && y >= 0 && y <= 1) { S.goal = best; to(best); } };
  const out = () => { hand = false; S.goal = -1; };
  el.addEventListener('pointermove', over); el.addEventListener('pointerleave', out);
  function undo() { ro.disconnect(); st && st.kill(); gsap.killTweensOf(S); el.removeEventListener('pointermove', over); el.removeEventListener('pointerleave', out); inner.forEach((s) => s.replaceWith(...s.childNodes)); el.classList.remove('is-live'); }
  return { show: to, destroy: undo };
}
