// SPDX-License-Identifier: MIT
// split-flap: a board whose figures turn over once, the way departures do, and stop at what is true now. The figure is
// plain text in the page; the board is drawn over it. For things that are counted, and counted again: arrivals, stock, places left.
//   <dl data-ff="split-flap"><div><dt>Tables free tonight</dt><dd data-ff-flaps>14</dd></div> …</dl>
// opts: width (tiles in every row: short figures stand at the right of it; by default the longest one), each (seconds a
//       flap takes, 0.07), at (where it starts, "top 78%"). A changed text (a live count) turns only the tiles that differ.
// Ported from taste-skill (https://github.com/Leonxlnx/taste-skill @ bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb,
// skills/taste-skill/assets/sections/sec-figures-split-flap-board.html), Copyright (c) 2026 Leonxlnx, MIT: licenses/taste-skill.txt.
// Changed: the tiles are made from the text instead of written by hand, two real halves with letters as well as digits,
// it follows a text that changes, a destroy.
export const meta = { gsap: ['ScrollTrigger'], runsStill: true };
const WHEEL = ' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export default function mount(el, o, { ScrollTrigger, still, late }) {
  const rows = [...el.querySelectorAll('[data-ff-flaps]')]; if (!rows.length) throw new Error('needs [data-ff-flaps]');
  const each = (o.each || 0.07) * 1000, reads = (n) => (n.dataset.ffReads ?? n.textContent).trim(), wide = Math.max(o.width || 0, ...rows.map((n) => [...reads(n)].length)), timers = new Set();
  const face = (t, c) => { t.querySelectorAll('i').forEach((i) => { i.textContent = c; }); t.dataset.c = c; };
  const boards = rows.map((n) => {
    const text = reads(n), said = document.createElement('span'), board = document.createElement('span');
    said.className = 'ff-said'; said.textContent = text; board.className = 'ff-flaps'; board.setAttribute('aria-hidden', 'true');
    const kept = [...n.childNodes]; n.dataset.ffReads = text; n.replaceChildren(said, board); n.setAttribute('data-live', '');
    const tiles = [...text.padStart(wide)].map((c) => { const t = document.createElement('span'); t.className = /[\w ]/.test(c) ? 'ff-flap' : 'ff-flap is-mark'; t.innerHTML = '<i></i><i></i>'; face(t, still || late ? c : /[\w ]/.test(c) ? ' ' : c); board.append(t); return t; });
    return { n, kept, said, tiles, text };
  });
  const turn = (b, text) => {
    b.text = text; b.said.textContent = text;
    [...text.toUpperCase() === text ? text.padStart(wide) : text.toUpperCase().padStart(wide)].forEach((c, i) => {
      const t = b.tiles[i]; if (!t || t.dataset.c === c) return;
      const end = WHEEL.indexOf(c); if (still || end < 0) { face(t, c); return; }
      let k = Math.max(0, WHEEL.indexOf(t.dataset.c)), left = (end - k + WHEEL.length) % WHEEL.length; if (left > 11) { k = (end - 11 + WHEEL.length) % WHEEL.length; left = 11; }   // never a long wait for a letter far round the wheel
      const flip = () => { if (!left) return; k = (k + 1) % WHEEL.length; left--; face(t, WHEEL[k]); t.firstChild.animate([{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(-88deg)', offset: 0.5 }, { transform: 'rotateX(0deg)' }], { duration: each, easing: 'linear' }); const id = setTimeout(() => { timers.delete(id); flip(); }, each); timers.add(id); };
      const id = setTimeout(() => { timers.delete(id); flip(); }, i * 70); timers.add(id);
    });
  };
  el.classList.add('is-live');
  // A row longer than the screen would leave its last figures outside: the whole board gets smaller together.
  const boxes = rows.map((n) => n.querySelector('.ff-flaps'));
  const fit = () => {
    boxes.forEach((b) => { b.style.fontSize = ''; });
    const edge = el.getBoundingClientRect().right, k = Math.min(1, ...boxes.map((b) => { const r = b.getBoundingClientRect(); return r.width ? (Math.min(edge, innerWidth) - r.left) / r.width : 1; }));
    if (k < 1) boxes.forEach((b) => { b.style.fontSize = `calc(var(--ff-flap, 1em) * ${(k * 0.99).toFixed(3)})`; });
  };
  fit(); let was = el.clientWidth; const ro = new ResizeObserver(() => { if (el.clientWidth !== was) { was = el.clientWidth; fit(); } }); ro.observe(el);
  const st = still || late ? null : ScrollTrigger.create({ trigger: el, start: o.at || 'top 78%', once: true, onEnter: () => boards.forEach((b) => turn(b, b.text)) });
  const mo = new MutationObserver((list) => { for (const m of list) { const b = boards.find((x) => x.n === m.target); if (b && b.n.dataset.ffReads !== b.text) turn(b, b.n.dataset.ffReads); } });   // set data-ff-reads to give it a new figure
  rows.forEach((n) => mo.observe(n, { attributes: true, attributeFilter: ['data-ff-reads'] }));
  return { destroy() { mo.disconnect(); ro.disconnect(); st?.kill(); timers.forEach(clearTimeout); boards.forEach((b) => { b.n.replaceChildren(...b.kept); if (b.n.textContent.trim() !== b.text) b.n.textContent = b.text; delete b.n.dataset.ffReads; b.n.removeAttribute('data-live'); }); el.classList.remove('is-live'); } };
}
