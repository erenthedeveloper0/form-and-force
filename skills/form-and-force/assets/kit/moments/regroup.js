// SPDX-License-Identifier: MIT
// regroup: one collection, sorted by the question that is asked of it. The works
// stand along an axis that means something (the year, the size, the place), piled
// up where several share a value and with the gaps left as gaps. Asking another
// question sends the same pictures to their new places, so the eye can follow one
// work from "when" to "how large".
//   <section data-ff="regroup">
//     <div data-ff-questions role="group" aria-label="Sort the works by">
//       <button type="button" data-ff-by="year">When</button>
//       <button type="button" data-ff-by="area" data-ff-unit=" m²" data-ff-scale="log">How large</button>
//       <button type="button" data-ff-by="town">Where</button>
//     </div>
//     <ul data-ff-field> <li data-year="2014" data-area="120" data-town="Leiria"><a href="…"><img …><span>…</span></a></li> … </ul>
//   </section>
// A value that is a number stands at its true distance (or on a log scale, for sizes that differ by a hundred times); words
// become places side by side, in the order they first appear. The list is put in the same order, so a screen reader and the
// keyboard go along the axis too. On a narrow screen the axis runs down. Without script it is a grid of links.
// opts: start (the first question, 0), size (the widest a picture may be, px, 190), tall (how much of the screen the piles may take, 0.62), say ("Sorted by {question}, {from} to {to}").
export const meta = { gsap: [], runsStill: true };

export default function mount(el, o, { gsap, tokens, still, late }) {
  const field = el.querySelector('[data-ff-field]'), asks = [...el.querySelectorAll('[data-ff-by]')], items = field ? [...field.children] : [];
  if (!asks.length || items.length < 4) throw new Error('needs [data-ff-by] buttons and a [data-ff-field] list of four works or more');
  const first = [...items], axis = document.createElement('div'), told = document.createElement('p');
  axis.className = 'ff-axis'; axis.setAttribute('aria-hidden', 'true'); told.className = 'ff-said'; told.setAttribute('role', 'status');
  field.after(axis, told); el.classList.add('is-live');
  const raw = (li, by) => li.getAttribute(`data-${by}`) ?? '', num = (v) => (/^-?\d+(?:\.\d+)?$/.test(v) ? Number(v) : NaN);
  let now = Math.min(asks.length - 1, Math.max(0, o.start ?? 0)), width = 0;

  // Round numbers from below the least to the most, about n of them; on a log scale 1, 2, 5, 10.
  const steps = (lo, hi, log, n) => { const out = []; if (log) { for (let p = 10 ** Math.floor(Math.log10(Math.max(lo, 1e-6))); p <= hi; p *= 10) for (const k of [1, 2, 5]) out.push(k * p); while (out.length > 1 && out[1] <= lo) out.shift(); while (out.length > n + 2) out.splice(0, out.length, ...out.filter((_, i) => i % 2 === 0)); return out.filter((v) => v <= hi); } const s0 = (hi - lo) / n || 1, m = 10 ** Math.floor(Math.log10(s0)), s = [1, 2, 5, 10].map((k) => k * m).find((k) => k >= s0); for (let v = Math.floor(lo / s) * s; v <= hi; v += s) out.push(v); return out; };

  // Where everything stands for one question, at this width.
  const plan = (q) => {
    const by = q.dataset.ffBy, unit = q.dataset.ffUnit || '', vals = first.map((li) => raw(li, by)), isNum = vals.every((v) => Number.isFinite(num(v))), log = q.dataset.ffScale === 'log', W = field.clientWidth, down = W < 640;
    const at = (v) => (log ? Math.log(Math.max(v, 1e-6)) : v), ns = vals.map(num), lo = Math.min(...ns), hi = Math.max(...ns), names = [...new Set(vals)];
    const share = (v) => (isNum ? (hi === lo ? 0.5 : (at(num(v)) - at(lo)) / (at(hi) - at(lo))) : names.length < 2 ? 0.5 : names.indexOf(v) / (names.length - 1));
    const say = (v) => `${v}${isNum ? unit : ''}`, order = [...first].sort((a, b) => share(raw(a, by)) - share(raw(b, by)));
    const put = new Map(), marks = [];
    if (down) {
      // steps down the page, each as long as the last in what it stands for: a step with nothing in it is a thin line, so a gap stays a gap
      const lead = 66, n = W > 480 ? 4 : 3, gap = 8, w = Math.floor((W - lead - gap * (n - 1)) / n), h = Math.round(w * 1.25), from = isNum ? steps(lo, hi, log, 6) : names;
      let y = 0; from.forEach((v, i) => { const inside = order.filter((li) => { const x = raw(li, by); return isNum ? num(x) >= v && (i === from.length - 1 || num(x) < from[i + 1]) : x === v; }); marks.push({ x: 0, y, text: say(v) }); inside.forEach((li, k) => put.set(li, { x: lead + (k % n) * (w + gap), y: y + 10 + Math.floor(k / n) * (h + gap), w, h })); y += inside.length ? Math.ceil(inside.length / n) * (h + gap) + 14 : 30; });
      return { put, marks, order, height: y - 14, down, from: say(raw(order[0], by)), to: say(raw(order[order.length - 1], by)) };
    }
    const room = innerHeight * (o.tall ?? 0.62); let w = Math.min(o.size ?? 190, W / 5), cols, piles, h;
    for (;; w *= 0.94) { // as large as the highest pile allows
      cols = Math.max(2, Math.floor(W / (w + 6))); if (!isNum) cols = Math.max(cols, names.length); h = w * 1.25; piles = new Map();
      for (const li of order) { const c = Math.round(share(raw(li, by)) * (cols - 1)); piles.set(c, [...(piles.get(c) || []), li]); }
      if (w < 44 || Math.max(...[...piles.values()].map((p) => p.length)) * (h + 6) <= room) break;
    }
    const step = (W - w) / Math.max(1, cols - 1), high = Math.max(...[...piles.values()].map((p) => p.length)) * (h + 6);
    for (const [c, pile] of piles) pile.forEach((li, i) => put.set(li, { x: c * step, y: high - (i + 1) * (h + 6) + 6, w, h }));
    // The axis: the two ends always, and between them what has room. A number stands under its true place.
    const want = isNum ? (() => { const n = [lo]; if (log) for (let p = 10 ** Math.ceil(Math.log10(Math.max(lo, 1e-6))); p < hi; p *= 10) n.push(p); else { const s0 = (hi - lo) / Math.max(1, Math.min(6, Math.floor(W / 170))), m = 10 ** Math.floor(Math.log10(s0 || 1)), s = [1, 2, 5, 10].map((k) => k * m).find((k) => k >= s0) || 1; for (let v = Math.ceil(lo / s) * s; v < hi; v += s) n.push(v); } n.push(hi); return n.map(String); })() : names;
    let edge = -Infinity; want.forEach((v, i) => { const x = share(v) * (cols - 1) * step + w / 2, last = i === want.length - 1; if (last) while (marks.length > 1 && marks[marks.length - 1].x > x - 84) marks.pop(); if (last || i === 0 || (x > edge + 84 && x > 60)) { marks.push({ x, text: say(v) }); edge = x; } });
    return { put, marks, order, height: high, down, w, from: say(raw(order[0], by)), to: say(raw(order[order.length - 1], by)) };
  };
  const draw = (move, speak) => {
    const q = asks[now], p = plan(q), held = document.activeElement;
    asks.forEach((b) => b.setAttribute('aria-pressed', String(b === q)));
    field.append(...p.order); if (held && field.contains(held) && document.activeElement !== held) held.focus({ preventScroll: true });
    el.classList.toggle('is-down', p.down); field.style.height = `${p.height}px`;
    axis.replaceChildren(...p.marks.map((m) => { const s = document.createElement('span'); s.textContent = m.text; if (p.down) s.style.top = `${m.y}px`; else s.style.left = `${m.x}px`; return s; }));
    p.order.forEach((li, i) => { const b = p.put.get(li); li.style.width = `${b.w}px`; li.style.height = `${b.h}px`; li.style.zIndex = '';
      if (move) gsap.to(li, { x: b.x, y: b.y, opacity: 1, duration: tokens.scene, ease: tokens.travel, delay: Math.min(0.35, i * tokens.stagger * 0.22), overwrite: true }); else { gsap.killTweensOf(li); gsap.set(li, { x: b.x, y: b.y, opacity: 1 }); } });
    if (move) gsap.fromTo(axis.children, { opacity: 0 }, { opacity: 1, duration: tokens.move, ease: tokens.exit, delay: tokens.scene * 0.6 });
    if (speak) told.textContent = (o.say || 'Sorted by {question}, {from} to {to}').replace('{question}', q.textContent.trim().toLowerCase()).replace('{from}', p.from).replace('{to}', p.to);
  };
  const onClick = (e) => { const i = asks.findIndex((b) => b.contains(e.target)); if (i >= 0 && i !== now) { now = i; draw(!still, true); } };
  el.addEventListener('click', onClick);
  const ro = new ResizeObserver(() => { const w = field.clientWidth; if (w && w !== width) { width = w; draw(false, false); } }); ro.observe(field);
  width = field.clientWidth; draw(false, false);
  if (!still && !late) gsap.from(items, { opacity: 0, duration: tokens.move, ease: tokens.exit, stagger: tokens.stagger * 0.4, clearProps: 'opacity' });
  return { destroy() {
    ro.disconnect(); el.removeEventListener('click', onClick); gsap.killTweensOf([...items, ...axis.children]);
    items.forEach((li) => { gsap.set(li, { clearProps: 'transform,opacity' }); li.style.width = li.style.height = li.style.zIndex = ''; }); field.append(...first); field.style.height = '';
    asks.forEach((b) => b.removeAttribute('aria-pressed')); axis.remove(); told.remove(); el.classList.remove('is-live', 'is-down');
  } };
}
