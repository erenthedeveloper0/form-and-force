// SPDX-License-Identifier: MIT
// grid-entrance: the page shows its construction, then puts it away. The lines
// of the grid the layout really uses (read from the host's own CSS grid) are
// ruled down the page; every block slides out from behind one of those lines
// and stops dead on another; then the lines that hold nothing are withdrawn.
// No fades, no bounce: order, interval and one hard stop do the work, which is
// why it needs a layout that already stands on its grid.
//   <section data-ff="grid-entrance">          display: grid, with its columns in CSS
//     <h1 data-ff-cell>…</h1>  <figure data-ff-cell="up">…</figure>  <p data-ff-cell="left">…</p>
//   </section>
// data-ff-cell: the side the block comes from: "left" (default), "right", "up" (from below), "down".
// Without motion the layout stands complete.
// opts: beat (s between blocks, from the tokens), keep (lines left standing at the end: "used" | "all" | "none", "none"),
//       cols (draw this many equal columns when the host is not a CSS grid, 12), line (CSS colour, currentColor),
//       wait (an event on document to start after, for instance "ff:loaded").
export const meta = { gsap: ['ScrollTrigger'] };

export default function mount(el, o, { gsap, ScrollTrigger, tokens, late }) {
  const cells = [...el.querySelectorAll('[data-ff-cell]')];
  if (!cells.length) throw new Error('needs [data-ff-cell] children');
  if (late) return {};
  const layer = document.createElement('div');
  layer.className = 'ff-grid-lines'; layer.setAttribute('aria-hidden', 'true');
  if (o.line) layer.style.color = o.line;
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.append(layer);
  // The edges of every column, gutters included, in the host's own box.
  const edges = () => {
    const cs = getComputedStyle(el), left = parseFloat(cs.paddingLeft) || 0, gap = parseFloat(cs.columnGap) || 0;
    let w = cs.display.includes('grid') ? cs.gridTemplateColumns.split(' ').map(parseFloat).filter((n) => n > 0) : [];
    if (w.length < 2) { const n = o.cols ?? 12, inner = el.clientWidth - left - (parseFloat(cs.paddingRight) || 0); w = Array(n).fill((inner - gap * (n - 1)) / n); }
    const out = []; let x = left;
    w.forEach((v, i) => { out.push(x); x += v; if (gap > 2 || i === w.length - 1) out.push(x); x += gap; });
    return out;
  };
  let lines = [];
  const rule = () => {
    layer.textContent = '';
    lines = edges().map((x) => { const i = document.createElement('i'); i.style.left = `${x}px`; i.dataset.x = x; layer.append(i); return i; });
  };
  rule();
  const host = () => el.getBoundingClientRect();
  const used = () => { const h = host(); const xs = cells.flatMap((c) => { const r = c.getBoundingClientRect(); return [r.left - h.left, r.right - h.left]; }); return (i) => xs.some((x) => Math.abs(x - i.dataset.x) < 2); };
  const inUse = used();

  const ruled = () => gsap.timeline().fromTo(lines, { scaleY: 0 }, { scaleY: 1, transformOrigin: '50% 0%', duration: tokens.scene * 0.75, ease: tokens.travel, stagger: { amount: 0.28, from: 'start' } });
  // A block and its mask move by the same amount in opposite directions, so it appears from behind a fixed line.
  const placed = () => {
    const tl = gsap.timeline();
    cells.forEach((c, i) => {
      const r = c.getBoundingClientRect(), from = c.dataset.ffCell || 'left';
      const d = from === 'up' || from === 'down' ? r.height : r.width;
      const m = { v: 1 };
      const put = () => {
        const k = m.v * d;
        gsap.set(c, { x: from === 'left' ? -k : from === 'right' ? k : 0, y: from === 'up' ? k : from === 'down' ? -k : 0,
          clipPath: from === 'left' ? `inset(-15% 0px -15% ${k}px)` : from === 'right' ? `inset(-15% ${k}px -15% 0px)` : from === 'up' ? `inset(0px 0px ${k}px 0px)` : `inset(${k}px 0px 0px 0px)` });
      };
      put();
      tl.to(m, { v: 0, duration: tokens.scene * (0.75 + Math.min(0.5, (r.width * r.height) / 900000)), ease: tokens.enter, onUpdate: put, onComplete: () => gsap.set(c, { clearProps: 'transform,clipPath' }) }, o.beat != null ? i * o.beat : tokens.delays(i) * 1.5);
    });
    return tl;
  };
  const cleared = () => {
    const keep = o.keep || 'none';
    const going = lines.filter((l) => keep !== 'all' && !(keep === 'used' && inUse(l)));
    return gsap.timeline().to(going, { scaleY: 0, transformOrigin: '50% 100%', duration: tokens.scene * 0.7, ease: tokens.travel, stagger: { amount: 0.22, from: 'end' } });
  };
  const master = gsap.timeline({ paused: true, onComplete: () => { if ((o.keep || 'none') === 'none') layer.remove(); } });
  master.add(ruled(), 0).add(placed(), tokens.scene * 0.34).add(cleared(), '>-0.35');
  const onSize = () => { if (master.progress() === 1 && layer.isConnected) rule(); };
  addEventListener('resize', onSize);
  let st = null;
  const arm = () => { st = ScrollTrigger.create({ trigger: el, start: 'top 70%', once: true, onEnter: () => master.play() }); };
  if (o.wait) document.addEventListener(o.wait, arm, { once: true }); else arm();
  return {
    timeline: master,
    destroy() { if (o.wait) document.removeEventListener(o.wait, arm); removeEventListener('resize', onSize); st && st.kill(); master.progress(1).kill(); gsap.set(cells, { clearProps: 'transform,clipPath' }); layer.remove(); },
  };
}
