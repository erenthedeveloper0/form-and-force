// SPDX-License-Identifier: MIT
// part-lines: names set as one running paragraph at display size. Pressing a
// name parts the paragraph under the line it stands in, and what the name stands
// for is set in the gap; the lines below move down for it and come back after.
// The paragraph never re-flows: a name keeps its line, open or closed.
//   <div data-ff="part-lines"><ul>
//     <li><h3><button type="button" aria-expanded="false" aria-controls="roofs">Roofs</button></h3>
//         <div id="roofs">…a sentence, a picture, a link…</div></li> …
//   </ul></div>
// Names of one to three words, four to fourteen of them. The reading order is
// the page's own: each gap follows its button, so Tab goes from the name into
// what it opened. Escape closes and gives the focus back. Without script the
// list stands open, a name over its text.
// opts: open (the one open at the start, by index; none), one (true: opening one closes the other), join (what stands between two names, ",").
export const meta = { gsap: [], runsStill: true };

export default function mount(el, o, { gsap, tokens, still }) {
  const items = [...el.querySelectorAll('li')].map((li) => { const b = li.querySelector('button[aria-controls]'); return { li, b, gap: b && document.getElementById(b.getAttribute('aria-controls')) }; }).filter((i) => i.b && i.gap);
  if (items.length < 2) throw new Error('needs <li>s with a <button aria-controls> and the element it names');
  const run = items[0].li.parentElement, one = o.one !== false, open = new Set();
  el.style.setProperty('--ff-join', JSON.stringify(o.join ?? ','));
  el.classList.add('is-live');
  // Names and gaps share one wrapping row. A gap is a full row wide and stands, by its order, after the last name of the line.
  const place = () => {
    const tops = items.map((i) => i.b.getBoundingClientRect().top);
    items.forEach((it, i) => { it.b.closest('[data-ff-name]').style.order = i * 2; if (!open.has(it)) return; let last = i; while (last + 1 < items.length && Math.abs(tops[last + 1] - tops[i]) < 4) last++; it.gap.style.order = last * 2 + 1; });
  };
  items.forEach((it, i) => { const n = it.b.parentElement === it.li ? it.b : it.b.parentElement; n.dataset.ffName = ''; if (i === items.length - 1) n.dataset.ffName = 'last'; it.gap.dataset.ffGap = ''; it.gap.hidden = true; });
  const set = (it, on, move = !still) => {
    if (open.has(it) === on) return;
    gsap.killTweensOf(it.gap);
    const from = it.gap.hidden ? 0 : it.gap.offsetHeight;
    if (on) { open.add(it); it.gap.hidden = false; place(); } else open.delete(it);
    it.b.setAttribute('aria-expanded', String(on)); it.li.classList.toggle('is-open', on); el.classList.toggle('has-open', open.size > 0);
    const done = () => { it.gap.style.height = it.gap.style.overflow = ''; if (!on) { it.gap.hidden = true; it.gap.style.order = ''; } };
    if (!move) { done(); return; }
    it.gap.style.height = 'auto'; const full = it.gap.offsetHeight;
    it.gap.style.overflow = 'clip';
    gsap.fromTo(it.gap, { height: from }, { height: on ? full : 0, duration: on ? tokens.move * 1.35 : tokens.moveOut, ease: on ? tokens.travel : tokens.leave, onComplete: done });
    if (on) gsap.fromTo([...it.gap.children], { opacity: 0, y: tokens.distance * 0.35 }, { opacity: 1, y: 0, duration: tokens.move, ease: tokens.enter, delay: tokens.move * 0.35, stagger: tokens.stagger, clearProps: 'opacity,transform' });
  };
  const press = (it) => { const on = !open.has(it); if (one && on) for (const x of [...open]) set(x, false); set(it, on); };
  const onClick = (e) => { const it = items.find((i) => i.b.contains(e.target)); if (it) press(it); };
  const onKey = (e) => { if (e.key !== 'Escape') return; const it = [...open].find((i) => i.li.contains(document.activeElement)); if (it) { e.stopPropagation(); it.b.focus(); set(it, false); } };
  el.addEventListener('click', onClick); el.addEventListener('keydown', onKey);
  let w = 0; const ro = new ResizeObserver(() => { const n = Math.round(run.clientWidth); if (n !== w) { w = n; place(); } }); ro.observe(run);
  document.fonts?.ready.then(place);
  place(); if (Number.isInteger(o.open) && items[o.open]) set(items[o.open], true, false);
  return { destroy() {
    ro.disconnect(); el.removeEventListener('click', onClick); el.removeEventListener('keydown', onKey);
    for (const it of items) { gsap.killTweensOf([it.gap, ...it.gap.children]); gsap.set([...it.gap.children], { clearProps: 'opacity,transform' }); it.gap.hidden = false; for (const p of ['height', 'overflow', 'order']) it.gap.style[p] = ''; delete it.gap.dataset.ffGap; const n = it.li.querySelector('[data-ff-name]'); if (n) { n.style.order = ''; delete n.dataset.ffName; } it.b.setAttribute('aria-expanded', 'false'); it.li.classList.remove('is-open'); }
    el.classList.remove('is-live', 'has-open'); el.style.removeProperty('--ff-join');
  } };
}
