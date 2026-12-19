// SPDX-License-Identifier: MIT
// time-rail: a history the reader can move through. The years are set out at
// their true distances, so a quiet decade is a long stretch of rail and a busy
// year is a cluster; the hand drags along it and the page shows how things stood
// at that moment: the last thing that had happened by then. Pictures change in
// the direction of travel and the year counts as it is dragged.
//   <section data-ff="time-rail" aria-label="1941 to 2011">
//     <output data-ff-year>1941</output>                        optional: the year, set as large as you like
//     <ol data-ff-entries> <li data-ff-at="1943"><figure><img …></figure><div><h3>…</h3><p>…</p></div></li> … </ol>
//   </section>
// data-ff-at is a year (1943) or a date as a decimal (1943.5). The rail is a
// native range input: arrow keys go from event to event, Home and End to the
// ends, and a screen reader hears the year and the heading. Without motion the
// rail still works and entries change without moving; without script the whole
// history is an ordinary list.
// opts: start, end (years at the rail's ends; default the first and last entry), at (the entry shown first, 0), label.
export const meta = { gsap: [], runsStill: true };

export default function mount(el, o, { gsap, tokens, still }) {
  const list = el.querySelector('[data-ff-entries]') || el, year = el.querySelector('[data-ff-year]');
  const items = [...el.querySelectorAll('[data-ff-at]')].map((n) => ({ n, at: parseFloat(n.dataset.ffAt), pic: n.querySelector('figure, picture, img, video'), words: [...n.children].filter((c) => !c.matches('figure, picture, img, video')) })).filter((i) => Number.isFinite(i.at)).sort((a, b) => a.at - b.at);
  if (items.length < 3) throw new Error('needs 3+ [data-ff-at] entries with a year');
  const from = o.start ?? items[0].at, to = o.end ?? items[items.length - 1].at, span = Math.max(0.001, to - from);
  const rail = document.createElement('div');
  rail.className = 'ff-rail';
  const input = Object.assign(document.createElement('input'), { type: 'range', min: from, max: to, step: 'any' });
  input.setAttribute('aria-label', o.label || el.getAttribute('aria-label') || 'Year');
  const ticks = document.createElement('div');
  ticks.className = 'ff-rail-ticks'; ticks.setAttribute('aria-hidden', 'true');
  let lastLabel = -1;
  const marks = items.map((it) => {
    const x = (it.at - from) / span, t = document.createElement('i');
    t.style.left = `${x * 100}%`;
    if (x - lastLabel > 0.075) { t.textContent = Math.floor(it.at); lastLabel = x; }      // years that would collide keep the tick, not the number
    if (x > 0.9) t.className = 'is-last';      // its number stays inside the rail
    ticks.append(t); return t;
  });
  const hand = document.createElement('b'); hand.className = 'ff-rail-hand'; ticks.append(hand);
  rail.append(ticks, input);
  list.after(rail);
  el.classList.add('is-live');
  let k = -1, tl = null, glide = null;
  const value = { y: items[Math.min(items.length - 1, o.at ?? 0)].at };
  const indexAt = (y) => { let i = 0; items.forEach((it, j) => { if (it.at <= y + 1e-6) i = j; }); return i; };
  const show = (i) => {
    if (i === k) return;
    const dir = i > k ? 1 : -1, old = items[k], now = items[i], first = k < 0;
    k = i;
    items.forEach((it, j) => { const on = j === i; it.n.classList.toggle('is-on', on); it.n.inert = !on; on ? it.n.removeAttribute('aria-hidden') : it.n.setAttribute('aria-hidden', 'true'); marks[j].classList.toggle('is-past', j <= i); });
    tl && tl.progress(1).kill();
    if (first || still) { items.forEach((it, j) => gsap.set(it.n, { autoAlpha: j === i ? 1 : 0, zIndex: j === i ? 2 : 0 })); return; }
    items.forEach((it) => { if (it !== old && it !== now) gsap.set(it.n, { autoAlpha: 0, zIndex: 0 }); });
    const shut = dir > 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)', d = tokens.scene * 0.8;
    gsap.set(old.n, { autoAlpha: 1, zIndex: 1 }); gsap.set(now.n, { autoAlpha: 1, zIndex: 2 });
    tl = gsap.timeline({ onComplete: () => { gsap.set(old.n, { autoAlpha: 0, zIndex: 0 }); gsap.set([old.pic, ...old.words, now.pic, ...now.words].filter(Boolean), { clearProps: 'transform,clipPath,opacity' }); } });
    tl.to(old.words, { opacity: 0, x: -tokens.distance * 0.6 * dir, duration: tokens.quick, ease: tokens.exit }, 0);
    if (old.pic) tl.to(old.pic, { x: `${-7 * dir}%`, duration: d, ease: tokens.travel }, 0);
    if (now.pic) tl.fromTo(now.pic, { clipPath: shut, x: `${5 * dir}%` }, { clipPath: 'inset(0% 0% 0% 0%)', x: '0%', duration: d, ease: tokens.travel }, 0);
    tl.fromTo(now.words, { opacity: 0, x: tokens.distance * dir }, { opacity: 1, x: 0, duration: tokens.move, ease: tokens.enter, stagger: tokens.stagger }, d * 0.4);
  };
  const paint = () => {
    const x = (value.y - from) / span;
    hand.style.left = `${x * 100}%`; input.value = value.y;
    if (year) year.textContent = Math.floor(value.y + 1e-6);
    const i = indexAt(value.y), head = items[i].n.querySelector('h1, h2, h3, h4, strong');
    input.setAttribute('aria-valuetext', `${Math.floor(value.y)}${head ? `: ${head.textContent.trim()}` : ''}`);
    show(i);
  };
  const go = (y) => { glide && glide.kill(); if (still) { value.y = y; paint(); return; } glide = gsap.to(value, { y, duration: Math.min(tokens.scene, 0.25 + Math.abs(y - value.y) / span), ease: tokens.travel, onUpdate: paint }); };
  const onInput = () => { glide && glide.kill(); value.y = +input.value; paint(); };
  // Let go near an event and it settles on it; in an empty stretch it stays where the hand left it.
  const onChange = () => { const near = items.reduce((a, b) => (Math.abs(b.at - value.y) < Math.abs(a.at - value.y) ? b : a)); if (Math.abs(near.at - value.y) / span < 0.035) go(near.at); };
  const onKey = (e) => {
    const i = indexAt(value.y), exact = Math.abs(items[i].at - value.y) < 1e-6;
    const to2 = { ArrowRight: i + 1, ArrowUp: i + 1, PageUp: i + 1, ArrowLeft: exact ? i - 1 : i, ArrowDown: exact ? i - 1 : i, PageDown: exact ? i - 1 : i, Home: 0, End: items.length - 1 }[e.key];
    if (to2 === undefined) return;
    e.preventDefault(); go(items[Math.max(0, Math.min(items.length - 1, to2))].at);
  };
  const onTick = (e) => { const r = rail.getBoundingClientRect(), y = from + ((e.clientX - r.left) / r.width) * span; input.focus({ preventScroll: true }); go(Math.min(to, Math.max(from, y))); };
  input.addEventListener('input', onInput); input.addEventListener('change', onChange); input.addEventListener('keydown', onKey);
  ticks.addEventListener('click', onTick);
  paint();
  return {
    go: (i) => go(items[i].at),
    destroy() {
      tl && tl.kill(); glide && glide.kill(); rail.remove(); el.classList.remove('is-live');
      items.forEach((it) => { it.n.inert = false; it.n.removeAttribute('aria-hidden'); it.n.classList.remove('is-on'); gsap.set([it.n, it.pic, ...it.words].filter(Boolean), { clearProps: 'all' }); });
    },
  };
}
