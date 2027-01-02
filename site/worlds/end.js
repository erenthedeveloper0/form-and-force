// Behind the stage: the loupe on the light table, and the two pictures of a pair.
show.site('box', async (root, { $, $$, still, seen }) => {
  // What is under the glass is the table itself, once more and larger; it is never read out or reached.
  const s = $('[data-ff-section="light-table"]', root), table = $('.lt-table', s), say = $('.lt-say', s), loupe = document.createElement('div'), inside = document.createElement('div'), copy = table.cloneNode(true), Z = 2.1;
  loupe.className = 'lt-loupe'; loupe.setAttribute('aria-hidden', 'true'); $$('i', copy).forEach((i) => i.removeAttribute('role')); inside.append(copy); loupe.append(inside); s.append(loupe);
  const at = { x: 0, y: 0 }, to = { x: 0, y: 0 }; let on = false, raf = 0, last = null;
  const size = () => { copy.style.cssText = `width:${table.clientWidth}px;height:${table.clientHeight}px`; }, rest = () => { to.x = s.clientWidth * 0.66; to.y = s.clientHeight * 0.36; };
  // Strips move under the glass while the page is scrolled, so what it shows is asked again and again, not only when the hand moves.
  const draw = () => {
    raf = 0; if (!on) return; at.x += (to.x - at.x) * 0.16; at.y += (to.y - at.y) * 0.16; const r = loupe.offsetWidth / 2, box = table.getBoundingClientRect(), top = s.getBoundingClientRect();
    loupe.style.transform = `translate(${at.x}px, ${at.y}px)`; inside.style.transform = `translate(${r - at.x * Z}px, ${r - (at.y - (box.top - top.top)) * Z}px) scale(${Z})`;
    const li = document.elementsFromPoint(top.left + at.x, top.top + at.y).map((n) => n.closest('.lt-table > ul > li')).find(Boolean); if (li && li !== last) { last = li; $('b', say).textContent = li.dataset.n; $('span', say).textContent = `${li.dataset.say}.`; } raf = requestAnimationFrame(draw);
  };
  size(); rest(); Object.assign(at, to); addEventListener('resize', () => { size(); rest(); });
  s.addEventListener('pointermove', (e) => { const b = s.getBoundingClientRect(); to.x = e.clientX - b.left; to.y = Math.min(e.clientY - b.top, table.offsetTop + table.offsetHeight); }); s.addEventListener('pointerleave', rest); seen(s, (v) => { on = v; if (v && !raf) raf = requestAnimationFrame(draw); }); if (still) s.classList.add('is-still');
});
show.site('proof', async (root, { $, $$, still }) => {
  for (const pair of $$('.pair', root)) {
    const fig = $('figure', pair), all = $$('button', pair), mark = (n) => all.forEach((b, k) => { b.classList.toggle('is-on', k === n); b.setAttribute('aria-pressed', k === n); }); let touched = false;
    all.forEach((b, n) => { for (const e of ['pointerenter', 'focus', 'click']) b.addEventListener(e, () => { touched = true; mark(n); fig.ffPart?.show?.(n); }); }); mark(0);
    // first the page without it; then, once one has looked at that, the other
    if (!still) { let t = 0; new IntersectionObserver(([e]) => { clearTimeout(t); if (e.isIntersecting && !touched) t = setTimeout(() => { if (!touched && fig.ffPart?.show) { mark(1); fig.ffPart.show(1); } }, 1500); }, { threshold: 0.6 }).observe(fig); } else mark(0);
  }
});
