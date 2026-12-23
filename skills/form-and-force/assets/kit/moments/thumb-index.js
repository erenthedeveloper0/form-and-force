// SPDX-License-Identifier: MIT
// thumb-index: the page's own edge as its navigation, cut like the thumb index of a dictionary. Every chapter has a tab
// as tall as the chapter is long, so the edge shows how much there is, how much of it lies behind, and where the reader
// stands; a tab under the hand says its name; a finger laid on the edge runs through the page and reads the names off.
//   <nav data-ff="thumb-index" aria-label="On this page"><a href="#house">The house</a> <a href="#garden">The garden</a> …</nav>
// Three to twelve chapters with real ids. Without script it is a plain list of links where it stands in the page.
// opts: side ("right" | "left"), from (px under which it stays a list in the page, 0: never).
export const meta = { gsap: [], runsStill: true };

export default function mount(el, o, { still }) {
  const links = [...el.querySelectorAll('a[href^="#"]')], to = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  if (links.length < 2 || to.some((t) => !t)) throw new Error('needs links to at least two parts of this page');
  if (o.from && innerWidth < o.from) return { destroy() {} };
  const mark = document.createElement('i'), names = links.map((a) => { const s = document.createElement('span'); s.append(...a.childNodes); a.append(s); return s; }), had = el.getAttribute('style');
  mark.className = 'ff-here'; mark.setAttribute('aria-hidden', 'true'); el.append(mark); el.classList.add('is-live'); el.dataset.side = o.side === 'left' ? 'left' : 'right';
  let tops = [], ends = [], due = 0, at = -1;
  const measure = () => {
    const y = to.map((t) => t.getBoundingClientRect().top + scrollY), page = document.documentElement.scrollHeight;
    tops = y; ends = y.map((_, i) => y[i + 1] ?? Math.max(y[i] + 1, to[i].getBoundingClientRect().bottom + scrollY, i === y.length - 1 ? Math.min(page, y[i] + to[i].offsetHeight) : 0));
    links.forEach((a, i) => { a.style.flexGrow = Math.max(1, ends[i] - tops[i]).toFixed(0); }); place();
  };
  const place = () => {
    due = 0; const line = scrollY + innerHeight * 0.4, last = scrollY + innerHeight >= document.documentElement.scrollHeight - 2; let i = 0; tops.forEach((t, k) => { if (t <= line) i = k; }); if (last) i = links.length - 1;
    const r = links[i].getBoundingClientRect(), box = el.getBoundingClientRect(), p = Math.max(0, Math.min(1, (line - tops[i]) / (ends[i] - tops[i])));
    mark.style.transform = `translateY(${(r.top - box.top + (last ? 1 : p) * r.height).toFixed(1)}px)`;
    if (i !== at) { at = i; links.forEach((a, k) => { if (k === i) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); a.classList.toggle('is-behind', k < i); }); }
  };
  const ask = () => { due ||= requestAnimationFrame(place); };
  // a finger or a pressed mouse runs through the page: the place on the edge is the place in the chapter
  let run = null; const go = (y) => { const i = links.findIndex((a) => y < a.getBoundingClientRect().bottom), k = i < 0 ? links.length - 1 : i, r = links[k].getBoundingClientRect(), p = Math.max(0, Math.min(1, (y - r.top) / r.height)); links.forEach((a, n) => a.classList.toggle('is-under', n === k)); scrollTo({ top: tops[k] + p * (ends[k] - tops[k]) - innerHeight * 0.4 * Math.min(1, p * 4), behavior: 'instant' }); };
  const down = (e) => { if (e.button > 0) return; run = { id: e.pointerId, y: e.clientY, on: false }; };
  const move = (e) => { if (!run || e.pointerId !== run.id) return; if (!run.on && Math.abs(e.clientY - run.y) < 6) return; if (!run.on) { run.on = true; el.setPointerCapture(e.pointerId); el.classList.add('is-running'); } go(e.clientY); };
  const up = () => { const ran = run && run.on; run = null; if (ran) { el.classList.remove('is-running'); links.forEach((a) => a.classList.remove('is-under')); el.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => el.removeEventListener('click', stop, { capture: true }), 60); } };
  const stop = (e) => { e.preventDefault(); e.stopPropagation(); }, noDrag = (e) => e.preventDefault();
  const click = (e) => { const a = e.target.closest('a'), i = links.indexOf(a); if (i < 0 || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); history.pushState(null, '', a.hash); to[i].scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); if (!to[i].hasAttribute('tabindex')) to[i].tabIndex = -1; to[i].focus({ preventScroll: true }); };
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('dragstart', noDrag); el.addEventListener('click', click); addEventListener('scroll', ask, { passive: true });
  const ro = new ResizeObserver(measure); ro.observe(document.body); addEventListener('resize', measure); measure();
  return { destroy() { ro.disconnect(); cancelAnimationFrame(due); removeEventListener('scroll', ask); removeEventListener('resize', measure); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('dragstart', noDrag); el.removeEventListener('click', click); mark.remove(); links.forEach((a, i) => { a.replaceChildren(...names[i].childNodes); a.style.flexGrow = ''; a.removeAttribute('aria-current'); a.classList.remove('is-behind', 'is-under'); }); if (had === null) el.removeAttribute('style'); el.classList.remove('is-live', 'is-running'); delete el.dataset.side; } };
}
