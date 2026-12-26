// Halden Row. Five rooms stand inside each other, each seen through the door of the one before; scrolling walks.
const SIZE = { wall: [2048, 1280, 0.2861, 0.45, 0.4917, 0.9836], pillars: [2048, 1280, 0.2183, 0.0406, 0.7319, 0.9992], corridor: [2048, 1280, 0.3809, 0.25, 0.5396, 0.8961], arcade: [2400, 1500, 0.5171, 0.2127, 0.6408, 0.5893], garden: [2048, 1280],
  'wall-tall': [770, 1542, 0.1974, 0.4682, 0.7442, 0.9112], 'pillars-tall': [1147, 2294, 0.0331, 0.4647, 0.9503, 0.9996], 'corridor-tall': [1024, 2048, 0.3525, 0.3608, 0.6699, 0.7646], 'arcade-tall': [1300, 2600, 0.4162, 0.3335, 0.5808, 0.4904], 'garden-tall': [768, 1536] };
const $ = (s, e = document) => e.querySelector(s), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const still = matchMedia('(prefers-reduced-motion: reduce)'), upright = matchMedia('(max-aspect-ratio: 1/1)');

// ---- the walk
const walk = $('#walk'), stage = $('.stage', walk), way = $('.way', walk), rooms = [...walk.querySelectorAll('.room')].map(el => ({ el, name: el.dataset.room, words: $('.words', el), img: $('img', el) }));
const STAND = 0.8, GO = 1.6, FAR = 0.74;                                                   // screens of scroll standing in a room, and walking to the next; how large the next room is seen from the last
let W = 1, H = 1;

function measure() {
  W = stage.clientWidth; H = stage.clientHeight;
  for (const r of rooms) {
    const [w, h, l, t, right, b] = SIZE[r.name + (upright.matches ? '-tall' : '')], k = Math.max(W / w, H / h), x = (W - w * k) / 2, y = (H - h * k) * (parseFloat(getComputedStyle(r.img).objectPosition.split(' ')[1]) / 100);
    const x0 = Math.max(0, x + l * w * k), x1 = Math.min(W, x + right * w * k), y0 = Math.max(0, y + t * h * k), y1 = Math.min(H, y + b * h * k);         // only what the screen shows of the opening
    r.hole = l === undefined ? null : { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
    r.eye = r.hole ? [r.hole.x, r.hole.y] : [W / 2, H / 2];
  }
}

// Where a wall stands when one has gone k of the way to its door, and where the room behind it stands then. Both as [scale, x, y].
function step(wall, behind, k) {
  const o = wall.hole, reach = Math.max(W / o.w, H / o.h) * 1.1, z = reach ** k;
  const px = o.x + (W / 2 - o.x) * clamp((z - 1) / Math.max(0.05, W / o.w - 1)), py = o.y + (H / 2 - o.y) * clamp((z - 1) / Math.max(0.05, H / o.h - 1));
  const l = Math.max(0, px - o.w * z / 2 - 2), r = Math.min(W, px + o.w * z / 2 + 2), t = Math.max(0, py - o.h * z / 2 - 2), b = Math.min(H, py + o.h * z / 2 + 2);   // what can be seen of the opening
  const s = Math.max(mix(FAR, 1, k), (r - l) / W, (b - t) / H), ex = mix(behind.eye[0], W / 2, k), ey = mix(behind.eye[1], H / 2, k);
  return [[z, px - o.x * z, py - o.y * z], [s, clamp(px - ex * s, r - W * s, l), clamp(py - ey * s, b - H * s, t)]];
}
const within = (a, b) => [a[0] * b[0], a[1] + a[0] * b[1], a[2] + a[0] * b[2]];

// The eye takes time. From the sunny yard the rooms are black; from the dark room the white one blinds. How bright each room is, seen from each.
const SEEN = [[1, 0.3, 0.42, 0.55, 1.1], [1, 1, 1.3, 1.22, 1.3], [1, 1, 1, 0.92, 1.25], [1, 1, 1, 1, 1.32], [1, 1, 1, 1, 1]];

function draw(p) {
  let i = 0, k = 0;
  for (; i < rooms.length - 1; i++) {
    if (p < STAND) { k = 0.05 * p / STAND; break; }
    p -= STAND;
    if (p < GO) { const u = p / GO; k = 0.05 + 0.95 * mix(u, u * u * (3 - 2 * u), 0.7); break; }
    p -= GO;
  }
  let at = [1, 0, 0];
  rooms.forEach((r, n) => {
    const d = n - i;
    if (d < 0 || d > 4) { r.el.hidden = true; return; }
    r.el.hidden = false;
    let own = at;
    if (rooms[n + 1]) { const [wall, behind] = step(r, rooms[n + 1], d ? 0 : k); own = within(at, wall); at = within(at, behind); }
    r.el.style.transform = `translate(${own[1].toFixed(2)}px, ${own[2].toFixed(2)}px) scale(${own[0].toFixed(5)})`;
    r.el.style.zIndex = 9 - d;
    const come = d === 0 ? 1 : d === 1 ? k : 0;
    r.words.style.opacity = clamp((come - 0.84) / 0.13);
    r.words.style.visibility = come > 0.84 ? 'visible' : 'hidden';
    const bright = mix(SEEN[i][n], (SEEN[i + 1] || SEEN[i])[n], clamp((k - 0.25) / 0.75) ** 1.4);
    r.img.style.filter = Math.abs(bright - 1) < 0.004 ? '' : `brightness(${bright.toFixed(3)})`;
  });
}

let queued = false;
const visit = $('.visit'), last = $('.foot');                                                // the last words come when the wall is out of their way
const now = () => { queued = false; visit.classList.toggle('in', last.getBoundingClientRect().bottom < innerHeight * 0.42); if (walk.classList.contains('on')) draw(clamp(-walk.getBoundingClientRect().top / H, 0, way.offsetHeight / H)); };
const soon = () => { if (!queued) { queued = true; requestAnimationFrame(now); } };
function set() {
  const on = !still.matches;
  walk.classList.toggle('on', on); document.documentElement.classList.toggle('walks', on);
  if (on) { measure(); now(); return; }
  for (const r of rooms) { r.el.hidden = false; r.el.removeAttribute('style'); r.words.removeAttribute('style'); r.img.removeAttribute('style'); }
}
set(); addEventListener('scroll', soon, { passive: true }); addEventListener('resize', set); still.addEventListener('change', set);
for (const r of rooms) $('img', r.el).loading = 'eager';                                      // each is seen through the door of the one before, long before it is entered

// ---- the plan: three doors to move
const svg = $('.plan svg'), plan = $('.plan'), so = $('.so'), make = (tag, at, into) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) e.setAttribute(k, at[k]); into?.append(e); return e; };
const WALLS = [0, 205, 415, 610, 800], WIDE = [92, 84, 78, 74, 104], SAID = ['the first wall', 'the second wall', 'the third wall', 'the garden wall'];
let tallness = 560, line = 330, doors = [330, 132, 452, 226, 330];
const floor = make('path', { class: 'floor' }, svg), light = make('path', { class: 'light' }, svg), walls = make('path', { class: 'wall' }, svg), grips = [1, 2, 3].map(n => {
  const g = make('g', { class: 'door', tabindex: 0, role: 'slider', 'aria-orientation': 'vertical', 'aria-label': 'Door in ' + SAID[n - 1] }, svg);
  g.hold = make('rect', { class: 'hold', width: 130, x: -65 }, g); g.leaf = make('path', { class: 'leaf' }, g); g.grip = make('path', { class: 'grip' }, g);
  const move = y => { const free = clamp(y, WIDE[n] / 2 + 24, tallness - WIDE[n] / 2 - 24); doors[n] = Math.abs(free - line) < 9 ? line : free; drawPlan(); };
  let from = 0;
  g.addEventListener('pointerdown', e => { g.setPointerCapture(e.pointerId); from = doors[n] - e.clientY * scale(); e.preventDefault(); g.focus({ preventScroll: true }); });
  g.addEventListener('pointermove', e => { if (g.hasPointerCapture(e.pointerId)) move(from + e.clientY * scale()); });
  g.addEventListener('keydown', e => { const d = { ArrowUp: -12, ArrowLeft: -12, ArrowDown: 12, ArrowRight: 12, PageUp: -70, PageDown: 70 }[e.key]; if (d) { e.preventDefault(); move(doors[n] + d); } });
  return g;
});
const scale = () => 1000 / svg.getBoundingClientRect().width;

function drawPlan() {
  const T = tallness, thick = 13;
  floor.setAttribute('d', `M0 0H800V${T}H0Z`);
  let d = `M-7 -7H807V6H-7ZM-7 ${T - 6}H807V${T + 7}H-7Z`;
  WALLS.forEach((x, n) => { const a = doors[n] - WIDE[n] / 2, b = doors[n] + WIDE[n] / 2; d += `M${x - thick / 2} 0H${x + thick / 2}V${a}H${x - thick / 2}ZM${x - thick / 2} ${b}H${x + thick / 2}V${T}H${x - thick / 2}Z`; });
  walls.setAttribute('d', d);
  // What the light of the street door reaches: a fan of sight, cut down by every opening it passes.
  const ex = -90, ey = doors[0]; let lo = -9, hi = 9, seen = 0, p = '';
  for (let n = 0; n < WALLS.length; n++) {
    const x = WALLS[n], a = (doors[n] - WIDE[n] / 2 - ey) / (x - ex), b = (doors[n] + WIDE[n] / 2 - ey) / (x - ex);
    lo = Math.max(lo, a); hi = Math.min(hi, b);
    if (hi <= lo) break;
    seen = n + 1;
    const to = WALLS[n + 1] ?? 1000, y = (s, at) => clamp(ey + s * (at - ex), 0, T).toFixed(1);
    if (n < WALLS.length - 1) p += `M${x} ${y(lo, x)}L${to} ${y(lo, to)}V${y(hi, to)}L${x} ${y(hi, x)}Z`;
  }
  light.setAttribute('d', p);
  const through = seen === WALLS.length;
  plan.classList.toggle('through', through);
  const text = through ? 'There it is. Nineteen metres, and the garden at the end of them.' : ['', 'From the street one sees one room.', 'From the street one sees two rooms.', 'From the street one sees three rooms.', 'Four rooms now, and still no garden.'][seen];
  if (so.textContent !== text) so.textContent = text;
  grips.forEach((g, i) => {
    const n = i + 1, h = WIDE[n];
    g.setAttribute('transform', `translate(${WALLS[n]} ${doors[n]})`);
    g.setAttribute('aria-valuemin', 0); g.setAttribute('aria-valuemax', 100); g.setAttribute('aria-valuenow', Math.round(doors[n] / T * 100));
    g.setAttribute('aria-valuetext', `${(doors[n] / T * 5.6).toFixed(1)} metres along${doors[n] === line ? ', in line with the street door' : ''}`);
    for (const [k, v] of [['y', -h / 2 - 34], ['height', h + 68]]) g.hold.setAttribute(k, v);
    g.leaf.setAttribute('d', `M0 ${-h / 2}H${h}A${h} ${h} 0 0 1 0 ${h / 2}`);
    const s = upright.matches ? 2 : 1;
    g.grip.setAttribute('d', `M0 ${-22 * s}L${13 * s} ${-5 * s}H${-13 * s}ZM0 ${22 * s}L${13 * s} ${5 * s}H${-13 * s}Z`);
  });
}
function sizePlan() {
  const T = upright.matches ? 900 : 560, k = T / tallness;
  doors = doors.map(y => y * k); line *= k; tallness = T;
  svg.setAttribute('viewBox', `0 0 1000 ${T}`); drawPlan();
}
sizePlan(); upright.addEventListener('change', sizePlan);

// ---- the houses
const OURS = [[112, 246], [86, 212], [90, 226], [74, 188], [124, 252]];
const row = (list, foot) => { const gap = (1000 - list.reduce((s, d) => s + d[0] * 0.92, 0)) / (list.length - 1); let x = 0; return list.map(([w, h, how]) => { const at = { x, y: foot - h * 0.92, w: w * 0.92, h: h * 0.92, how, cm: `${w} × ${h}` }; x += w * 0.92 + gap; return at; }); };

// The last house is their own: its five doors are openings in the foot of this wall, and the next room is behind it.
const foot = $('.foot svg');
function sizeFoot() {
  const w = foot.parentNode.clientWidth, edge = parseFloat(getComputedStyle($('#houses .brick')).paddingLeft), col = upright.matches ? 0 : (w - 2 * edge - w * 0.05) * 0.82 / 2.82 + w * 0.05, from = edge + col, k = (w - edge - from) / 1000, h = Math.round(264 * k);
  foot.setAttribute('viewBox', `0 0 ${w} ${h}`); foot.style.height = h + 'px';
  $('path', foot).setAttribute('d', `M0 -1H${w}V${h}H0Z` + row(OURS, 264).map(d => `M${(from + d.x * k).toFixed(1)} ${(d.y * k).toFixed(1)}h${(d.w * k).toFixed(1)}V${h + 1}h${(-d.w * k).toFixed(1)}Z`).join(''));
}
new ResizeObserver(sizeFoot).observe(foot.parentNode);
const seen = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.classList.add('open'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -22% 0px' });
for (const h of document.querySelectorAll('.house')) seen.observe(h);
