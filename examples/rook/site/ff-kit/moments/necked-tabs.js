// SPDX-License-Identifier: MIT
// necked-tabs: a row of links or buttons that is one shape. The one that is chosen stands a little apart and is held by a
// neck; the one under the hand makes the same room for itself. The state is a distance, not a colour.
//   <nav data-ff="necked-tabs" aria-label="Main"><ul><li><a href="/" aria-current="page">Baskets</a></li><li><a href="/beds">Willow beds</a></li> … </ul></nav>
//   <div data-ff="necked-tabs" role="group" aria-label="Nights"><ul><li><button type="button" aria-pressed="true">2</button></li> … </ul></div>
//   a choice in a form: <li><label><input type="radio" name="nights" value="2" checked> 2</label></li>
//   a field that grows out of its button: <li><button type="button" aria-expanded="false" data-ff-word="Close">Search</button></li><li data-ff-grows><input type="search" …></li>
// Which one is chosen is the page's own state: aria-current, aria-pressed, aria-selected or a checked radio. The part watches it.
// The page sets type, height (--ff-tab-high, 2.5em) and room (--ff-tab-pad, 1.4em); colours: --ff-tab (the shape), --ff-tab-ink, --ff-tab-glow
// (the light under the hand; none unless set), --ff-dot (the mark on the chosen one, 4px; 0 for none).
// opts: hold ("start" | "end": the side that stays where it is while the others give way; by where it stands on the page), gap (how far apart,
//       as a share of the height, 0.55), corner (share of the height, 0.33: at a half it looks like bubbles), neck ([shut, open], [0.58, 0.35]).
// Two to seven, each one short line. The outline is worked out, not filtered: two round corners and the hollow that touches both.
// No libraries. Still, the gaps jump. Without script it is a row of tabs side by side.
export const meta = { runsStill: true };

const mix = (a, b, t) => a + (b - a) * t;
// The outline of boxes [[x0, x1], …] of height h, joined by necks. r corner, G the open gap, neck its height shut and open (shares of h).
export function outline(boxes, h, { r = h / 3, G = h * 0.55, neck = [0.58, 0.35] } = {}) {
  const n = (v) => +v.toFixed(2), up = [], down = [], arc = (R, sweep, x, y) => `A${n(R)} ${n(R)} 0 0 ${sweep} ${n(x)} ${n(y)}`;
  for (let i = 0; i < boxes.length - 1; i++) {
    const right = boxes[i][1], left = boxes[i + 1][0], gap = Math.max(0, left - right), dx = gap / 2 + r, y = (h - h * mix(neck[0], neck[1], Math.min(1.15, gap / G))) / 2;
    // The hollow's circle has its middle over the joint and touches both corners from outside: distance between the middles = r + R.
    const R = (dx * dx + y * y) / (2 * y) - r, k = r / (r + R), tx = dx * k, ty = r + (y - R - r) * k, a = right - r + tx, c = left + r - tx;
    up.push(`H${n(right - r)}${arc(r, 1, a, ty)}${arc(R, 0, c, ty)}${arc(r, 1, left + r, 0)}`);
    down.unshift(`H${n(left + r)}${arc(r, 1, c, h - ty)}${arc(R, 0, a, h - ty)}${arc(r, 1, right - r, h)}`);
  }
  const A = boxes[0][0], Z = boxes[boxes.length - 1][1];
  return `M${n(A + r)} 0${up.join('')}H${n(Z - r)}${arc(r, 1, Z, r)}V${n(h - r)}${arc(r, 1, Z - r, h)}${down.join('')}H${n(A + r)}${arc(r, 1, A, h - r)}V${n(r)}${arc(r, 1, A + r, 0)}z`;
}

const SVG = 'http://www.w3.org/2000/svg', make = (tag, attrs, into) => { const n = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); into && into.append(n); return n; };
const CHOSEN = '[aria-current]:not([aria-current="false"]), [aria-pressed="true"], [aria-selected="true"], input:checked';
let made = 0;

export default function mount(el, o, { still }) {
  const list = el.querySelector('ul, ol') || el, items = [...list.children].filter((n) => n.matches('li, a, button, label')), n = items.length;
  if (n < 2) throw new Error('needs a list of at least two links or buttons');
  const grows = items.findIndex((li) => li.hasAttribute('data-ff-grows')), opener = grows > 0 ? items[grows - 1].querySelector('button') : null, field = grows > 0 ? items[grows] : null, said = opener && opener.textContent;
  const id = `ff-neck-${++made}`, svg = make('svg', { 'aria-hidden': 'true', width: 1, height: 1 }), clip = make('path', {}, make('clipPath', { id }, svg)), shape = make('path', { class: 'ff-nt-shape' }, svg), glow = make('circle', { class: 'ff-nt-glow', cx: 0 }, make('g', { 'clip-path': `url(#${id})` }, svg));
  list.prepend(svg); el.classList.add('is-live');
  const w = Array(n).fill(0), g = Array(n - 1).fill(0), v = Array(n - 1).fill(0), F = { w: 0, to: 0 }; let on = -1, raf = 0, then = 0, hx = 0, lx = 0, H = 0, G = 0, end = false, room = 0, shut = false;
  const chosen = () => items.findIndex((li) => li.matches(CHOSEN) || li.querySelector(CHOSEN)), open = () => !!opener && opener.getAttribute('aria-expanded') === 'true';
  const place = () => {
    let x = 0; const box = items.map((_, i) => { const b = [x, x + w[i]]; x += w[i] + (g[i] || 0); return b; }), off = end ? room - x : 0;
    box.forEach((b, i) => { b[0] += off; b[1] += off; items[i].style.transform = `translateX(${b[0].toFixed(2)}px)`; });
    const d = outline(field && F.w < H * 0.67 ? box.filter((_, i) => i !== grows) : box, H, { r: H * (o.corner ?? 0.33), G, neck: o.neck }); shape.setAttribute('d', d); clip.setAttribute('d', d); glow.setAttribute('cx', lx.toFixed(1));
  };
  // Each gap is a spring, a little under its critical damping: it goes past by a hair and comes to rest. Steps of a fixed length,
  // so it moves the same at 60 and at 144 pictures a second.
  const step = (now) => {
    raf = 0; const c = chosen(); let live = false, left = Math.min(48, then ? now - then : 8); then = now;
    const want = g.map((_, i) => (field && i === grows - 1 ? (open() ? G : 0) : [i, i + 1].some((k) => k === c || k === on) ? G : 0));
    if (still) { want.forEach((t, i) => { g[i] = t; }); F.w = F.to; lx = hx; } else for (; left > 0; left -= 4) {
      const dt = Math.min(4, left) / 1000; want.forEach((t, i) => { v[i] += ((t - g[i]) * 300 - v[i] * 25) * dt; g[i] += v[i] * dt; }); F.w += (F.to - F.w) * (1 - Math.exp(-dt * 9)); lx += (hx - lx) * (1 - Math.exp(-dt * 13));
    }
    want.forEach((t, i) => { if (Math.abs(t - g[i]) > 0.04 || Math.abs(v[i]) > 0.6) live = true; else { g[i] = t; v[i] = 0; } });
    if (Math.abs(F.to - F.w) > 0.3) live = true; else F.w = F.to; if (Math.abs(hx - lx) > 0.4) live = true;
    if (field) w[grows] = F.w; place(); if (live) go(); else { then = 0; if (field && !F.w && shut) { shut = false; measure(); } }
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(step); };
  const measure = () => {
    el.classList.add('is-measured'); items.forEach((li) => { li.style.transform = ''; }); H = list.offsetHeight; G = H * (o.gap ?? 0.55); items.forEach((li, i) => { w[i] = li === field ? F.w : li.getBoundingClientRect().width; }); el.classList.remove('is-measured');
    const r = el.getBoundingClientRect(), wide = document.documentElement.clientWidth, all = w.reduce((a, b) => a + b, 0) - (field ? F.w : 0) + G * Math.min(n - 1 - (field ? 1 : 0), 4);
    end = o.hold ? o.hold === 'end' : r.left + r.width / 2 > wide / 2; if (field) { const most = parseFloat(getComputedStyle(field).maxWidth) || 420, free = el.parentElement.getBoundingClientRect().width - all - G; field.style.width = `${Math.max(H * 3, Math.min(most, free))}px`; F.to = open() ? field.offsetWidth : 0; }
    room = all + (field && (open() || F.w > 0.3) ? field.offsetWidth + G : 0); list.style.width = `${room}px`; if (el.scrollWidth > el.clientWidth + 2) end = false; svg.setAttribute('height', H); glow.setAttribute('r', H * 1.1); glow.setAttribute('cy', H / 2); glow.style.filter = `blur(${H * 0.3}px)`; go();
  };
  const at = (e) => items.findIndex((li) => li.contains(e.target)), enter = (e) => { if (e.pointerType === 'touch') return; const i = at(e); if (i !== on) { on = i; go(); } hx = e.clientX - list.getBoundingClientRect().left; if (!el.classList.contains('is-under')) { lx = hx; el.classList.add('is-under'); } go(); };
  const leave = () => { on = -1; el.classList.remove('is-under'); go(); }, focus = (e) => { if (e.target.matches(':focus-visible')) { on = at(e); go(); items[on] && items[on].scrollIntoView({ block: 'nearest', inline: 'nearest' }); } }, blur = () => { on = -1; go(); };
  // The field on the far side of the joint: hidden from everybody until it is there.
  const say = () => { if (!field) return; const v = open(); shut = !v; field.inert = !v; field.classList.toggle('is-out', v); F.to = v ? field.offsetWidth : 0; if (opener.dataset.ffWord) opener.textContent = v ? opener.dataset.ffWord : said; measure(); };
  const press = () => { const v = !open(); opener.setAttribute('aria-expanded', String(v)); if (v) requestAnimationFrame(() => { const q = field.querySelector('input'); q && q.focus({ preventScroll: true }); }); }, key = (e) => { if (e.key === 'Escape' && open()) { opener.setAttribute('aria-expanded', 'false'); opener.focus(); } };
  if (field) { opener.addEventListener('click', press); el.addEventListener('keydown', key); }
  const mo = new MutationObserver((all) => { if (all.some((m) => m.attributeName === 'aria-expanded')) say(); go(); }); mo.observe(list, { subtree: true, attributes: true, attributeFilter: ['aria-current', 'aria-pressed', 'aria-selected', 'aria-expanded'] });
  list.addEventListener('pointermove', enter); list.addEventListener('pointerleave', leave); list.addEventListener('focusin', focus); list.addEventListener('focusout', blur); list.addEventListener('change', go); addEventListener('resize', measure);
  say(); measure(); const c = chosen(); g.forEach((_, i) => { g[i] = i === c || i + 1 === c ? G : 0; }); place();
  if (c > 0 && items[c].getBoundingClientRect().right > el.getBoundingClientRect().right) el.scrollLeft = items[c].getBoundingClientRect().left - el.getBoundingClientRect().left - 24;
  document.fonts && document.fonts.ready.then(() => { if (el.classList.contains('is-live')) measure(); });
  return { measure, destroy() {
    cancelAnimationFrame(raf); mo.disconnect(); removeEventListener('resize', measure); list.removeEventListener('pointermove', enter); list.removeEventListener('pointerleave', leave); list.removeEventListener('focusin', focus); list.removeEventListener('focusout', blur); list.removeEventListener('change', go);
    if (field) { opener.removeEventListener('click', press); el.removeEventListener('keydown', key); opener.setAttribute('aria-expanded', 'false'); opener.textContent = said; field.inert = false; field.style.width = ''; field.classList.remove('is-out'); }
    svg.remove(); list.style.width = ''; items.forEach((li) => { li.style.transform = ''; }); el.classList.remove('is-live', 'is-under');
  } };
}
