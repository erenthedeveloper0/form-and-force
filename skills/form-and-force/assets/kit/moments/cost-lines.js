// SPDX-License-Identifier: MIT
// cost-lines: what each plan costs at your size. Every plan is a line on one
// graph, how much is used across and what it costs up; the reader sets their own
// size and the lowest line there is named, with its sum and the point at which
// another plan would cost less. The figures are read from the page's own table,
// so the table and the graph cannot disagree, and without script the table is there.
//   <section data-ff="cost-lines" data-ff-opts='{"max":60,"start":12,"unit":"seats","currency":"EUR","locale":"en-IE"}'>
//     <div data-ff-graph></div>
//     <table> … <tr data-ff-plan data-base="0" data-per="12" data-included="0" data-cap="20"><th scope="row">Open</th> … </tr> … </table>
//   </section>
// A plan costs its base, and per for each one above those included; past its cap it cannot be had, and its line ends. The graph ends where no plan is left. The
// control is a native range input laid under the graph (arrow keys, Page Up and Down, Home, End); the graph can be dragged too.
// opts: max (the most that is shown), start, unit, currency, locale, label ("How many {unit}?"), say { answer: "{plan} costs least: {sum} a month",
//       next: "From {n} {unit} on, {plan} costs less.", last: "It stays the lowest from here on." }.
export const meta = { gsap: [], runsStill: true };

export default function mount(el, o, { gsap, tokens, still, late }) {
  const box = el.querySelector('[data-ff-graph]'), rows = [...el.querySelectorAll('[data-ff-plan]')];
  if (!box || rows.length < 2) throw new Error('needs [data-ff-graph] and two [data-ff-plan] rows or more');
  const plans = rows.map((r) => ({ r, name: (r.querySelector('th') || r).textContent.trim(), base: +r.dataset.base || 0, per: +r.dataset.per || 0, inc: +r.dataset.included || 0, cap: r.dataset.cap ? +r.dataset.cap : Infinity }));
  const max = Math.min(o.max || 50, Math.max(...plans.map((p) => p.cap))), unit = o.unit || 'units', cost = (p, n) => (n > p.cap ? Infinity : p.base + p.per * Math.max(0, n - p.inc)), money = new Intl.NumberFormat(o.locale || document.documentElement.lang || undefined, { style: 'currency', currency: o.currency || 'EUR', maximumFractionDigits: 0 });
  const say = { answer: '{plan} costs least: {sum} a month', next: 'From {n} {unit} on, {plan} costs less.', last: 'It stays the lowest from here on.', ...(o.say || {}) }, fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
  const best = (n) => plans.reduce((a, p) => (cost(p, n) < cost(a, n) ? p : a), plans[0]), turn = (n) => { const b = best(n); for (let k = n + 1; k <= max; k++) if (best(k) !== b) return k; return null; };
  const NS = 'http://www.w3.org/2000/svg', make = (n, a = {}, t = '') => { const e = document.createElementNS(NS, n); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); if (t) e.textContent = t; return e; };
  const svg = make('svg', { 'aria-hidden': 'true' }), id = `ff-cost-${Math.random().toString(36).slice(2, 8)}`;
  const foot = document.createElement('div'); foot.className = 'ff-cost-foot'; foot.innerHTML = `<label for="${id}"></label><input type="range" id="${id}" min="1" step="1">`;
  const range = foot.querySelector('input'); foot.querySelector('label').textContent = fill(o.label || 'How many {unit}?', { unit }); range.max = max; range.value = Math.min(max, Math.max(1, o.start || Math.round(max / 4)));
  const out = document.createElement('output'); out.className = 'ff-cost-answer'; out.setAttribute('for', id); out.innerHTML = '<b></b> <span></span> <small></small>';
  box.append(svg, foot); const seat = el.querySelector('[data-ff-answer]') || box; if (seat === box) box.prepend(out); else seat.append(out); el.classList.add('is-live');
  let W = 0, H = 0, X, Y, mark, dots, near; const pad = { l: 4, r: 0, t: 26, b: 26 }, seen = { n: +range.value };
  const drawGraph = () => {
    W = box.clientWidth; H = Math.max(220, svg.getBoundingClientRect().height); const top = Math.max(...plans.map((p) => cost(p, Math.min(max, p.cap)))) || 1, names = Math.min(150, W * 0.26);
    pad.r = names; X = (n) => pad.l + ((n - 0) / max) * (W - pad.l - pad.r); Y = (c) => H - pad.b - (c / top) * (H - pad.t - pad.b);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.replaceChildren();
    const raw = top / 3, m = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map((k) => k * m).find((k) => k >= raw);
    for (let c = step; c < top * 0.98; c += step) svg.append(make('line', { class: 'ff-cost-rule', x1: 0, x2: W - pad.r, y1: Y(c), y2: Y(c) }), make('text', { class: 'ff-cost-scale', x: 4, y: Y(c) - 6 }, money.format(c)));
    svg.append(make('line', { class: 'ff-cost-floor', x1: 0, x2: W - pad.r, y1: Y(0), y2: Y(0) }));
    const u = Math.max(1, Math.round(max / (W < 560 ? 3 : 6))); for (let n = u; n <= max; n += u) svg.append(make('text', { class: 'ff-cost-scale', x: X(n), y: H - 6, 'text-anchor': n === max ? 'end' : 'middle' }, String(n)));
    // each plan, and over it the part of it that is the lowest there is
    const ends = [], corners = new Set([1, max]); for (const p of plans) { if (p.inc) corners.add(p.inc); if (p.cap <= max) corners.add(p.cap); } for (let n = 1; n < max; n++) if (best(n) !== best(n + 1)) { corners.add(n); corners.add(n + 1); }
    const path = (p, a, b) => { const at = [...corners, a, b].filter((n) => n >= a && n <= b).sort((x, y) => x - y); return at.map((n, i) => `${i ? 'L' : 'M'}${X(n).toFixed(1)} ${Y(cost(p, n)).toFixed(1)}`).join(''); };
    for (const p of plans) { const end = Math.min(max, p.cap); p.line = make('path', { class: 'ff-cost-line', d: path(p, 1, end) }); svg.append(p.line); if (p.cap < max) svg.append(make('circle', { class: 'ff-cost-stop', cx: X(end), cy: Y(cost(p, end)), r: 3.5 })); ends.push(p.cap < max ? { p, x: X(end) - 4, y: Y(cost(p, end)) - 14, anchor: 'end' } : { p, x: X(end) + 10, y: Y(cost(p, end)) + 5, anchor: 'start' }); }
    let from = 1; for (let a = 1; a <= max;) { const p = best(a); let b = a; while (b < max && best(b + 1) === p) b++;
      const q = b < max ? best(b + 1) : null, up = q ? cost(p, b + 1) - cost(q, b + 1) : 0, meet = q && Number.isFinite(up) ? b + (cost(q, b) - cost(p, b)) / (cost(q, b) - cost(p, b) + up || 1) : b;   // where the two lines cross
      svg.append(make('path', { class: 'ff-cost-low', d: path(p, from, meet) })); from = meet > b ? meet : b + 1; a = b + 1; }
    ends.sort((a, b) => a.y - b.y); for (let i = 1; i < ends.length; i++) if (Math.abs(ends[i].x - ends[i - 1].x) < names && ends[i].y - ends[i - 1].y < 19) ends[i].y = ends[i - 1].y + 19;
    for (const e of ends) { const t = make('text', { class: 'ff-cost-name', x: e.x, y: e.y, 'text-anchor': e.anchor }, e.p.name); e.p.label = t; svg.append(t); }
    near = make('line', { class: 'ff-cost-here', y1: pad.t - 18, y2: Y(0) }); dots = plans.map(() => make('circle', { class: 'ff-cost-dot', r: 4 })); mark = make('text', { class: 'ff-cost-n', y: pad.t - 8 }); svg.append(near, ...dots, mark);
    range.style.marginInline = `${X(1) - 11}px ${W - X(max) - 11}px`; range.style.width = `${X(max) - X(1) + 22}px`; show();
  };
  const show = () => {
    const n = seen.n, x = X(n), k = Math.round(n), b = best(k); near.setAttribute('x1', x); near.setAttribute('x2', x); const left = x > W - pad.r - 90; mark.setAttribute('x', x + (left ? -7 : 7)); mark.setAttribute('text-anchor', left ? 'end' : 'start'); mark.textContent = `${k} ${unit}`;
    plans.forEach((p, i) => { const c = cost(p, n), on = p === b; dots[i].style.display = Number.isFinite(c) ? '' : 'none'; if (Number.isFinite(c)) { dots[i].setAttribute('cx', x); dots[i].setAttribute('cy', Y(c)); } dots[i].setAttribute('r', on ? 7 : 3.5); for (const e of [dots[i], p.label, p.r]) e.classList.toggle('is-low', on); });
  };
  const tell = () => { const n = +range.value, b = best(n), t = turn(n); const [name, sum, more] = out.children, line = fill(say.answer, { plan: '\u0001', sum: '\u0002', n, unit }).split(/[\u0001\u0002]/); name.textContent = b.name; sum.textContent = `${line[1] || ''}${money.format(cost(b, n))}${line[2] || ''}`; more.textContent = t ? fill(say.next, { n: t, unit, plan: best(t).name }) : say.last; range.setAttribute('aria-valuetext', `${n} ${unit}: ${b.name}, ${money.format(cost(b, n))}`); };
  const to = (n, soft) => { gsap.killTweensOf(seen); if (soft && !still) gsap.to(seen, { n, duration: tokens.quick, ease: tokens.exit, onUpdate: show }); else { seen.n = n; show(); } tell(); };
  const onInput = () => to(+range.value, true), drag = (e) => { if (e.type === 'pointerdown') { if (e.button) return; svg.setPointerCapture(e.pointerId); } else if (!svg.hasPointerCapture(e.pointerId)) return; const r = svg.getBoundingClientRect(), n = Math.round(((e.clientX - r.left - pad.l) / (W - pad.l - pad.r)) * max); range.value = Math.min(max, Math.max(1, n)); to(+range.value, false); };
  range.addEventListener('input', onInput); svg.addEventListener('pointerdown', drag); svg.addEventListener('pointermove', drag);
  const ro = new ResizeObserver(() => { if (Math.abs(box.clientWidth - W) > 1) drawGraph(); }); ro.observe(box); drawGraph(); tell();
  // The lines are drawn once, when the graph is first seen.
  let io = null; if (!still && !late) { const low = () => [...svg.querySelectorAll('.ff-cost-line, .ff-cost-low')]; const hold = (v) => low().forEach((l) => { l.setAttribute('pathLength', 1); l.style.strokeDasharray = 1; l.style.strokeDashoffset = v; }); hold(1);
    io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); gsap.to(low(), { strokeDashoffset: 0, duration: tokens.scene * 1.2, ease: tokens.travel, stagger: tokens.stagger, onComplete: () => low().forEach((l) => { l.style.strokeDasharray = l.style.strokeDashoffset = ''; l.removeAttribute('pathLength'); }) }); }, { threshold: 0.35 }); io.observe(svg); }
  return { destroy() { io?.disconnect(); ro.disconnect(); gsap.killTweensOf([seen, ...svg.querySelectorAll('path')]); range.removeEventListener('input', onInput); svg.remove(); foot.remove(); out.remove(); rows.forEach((r) => r.classList.remove('is-low')); el.classList.remove('is-live'); } };
}
