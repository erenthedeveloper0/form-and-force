// Torso: an essay with holes in it. Three things happen here.
//  1. The cover is a marble head set in the words of the essay itself; its nose comes off, and a restorer makes a new one.
//  2. Some words of the text are a restorer's. They can be out (as found) or in (restored), all together or one at a time.
//  3. What is out stands in the case at the end.
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)');
const cover = $('.cover'), canvas = $('.cover canvas'), ctx = canvas.getContext('2d');
const STONE = '244,234,214', PLASTER = '#ff9f97';

/* ---- 1. the head ------------------------------------------------------------------------------------------------ */
const { w: HW, h: HH, tone } = window.HEAD, CODE = '.-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const level = Object.fromEntries([...CODE].map((c, i) => [c, i / 63]));
// The neck goes into the dark, for what falls lies there.
const dusk = (v) => { const k = Math.min(1, Math.max(0, (v - .8) / .12)); return 1 - k * k * (3 - 2 * k); };
const at = (u, v) => { const x = Math.floor(u * HW), y = Math.floor(v * HH); return x < 0 || y < 0 || x >= HW || y >= HH ? 0 : level[tone[y * HW + x]] * dusk(v); };
// The place where the nose was, in shares of the head, and the nose the restorer makes: longer, straighter and surer than it can have been.
const GONE = [[.43, .385], [.505, .375], [.535, .44], [.575, .52], [.575, .575], [.5, .605], [.42, .6], [.36, .57], [.365, .525], [.41, .46]];
const NEW = [[.428, .33], [.52, .33], [.545, .43], [.585, .52], [.61, .565], [.585, .612], [.485, .632], [.385, .612], [.355, .57], [.385, .52], [.42, .43]];
// Marble is lit from one side: dark parts nearly vanish, light ones carry their full weight.
const lit = (t) => { const k = Math.min(1, Math.max(0, (t - .1) / .86)); return k * k * (3 - 2 * k); };
const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const words = $$('article section p, article h2').map((p) => p.textContent).join(' ').split(/\s+/);

let W, H, dpr, wall, crumbs = [], added = [], began = 0, size;
function set() {
  W = canvas.clientWidth; H = canvas.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); const phone = W < 760;
  canvas.width = W * dpr; canvas.height = H * dpr;
  size = phone ? 6.4 : Math.max(8, Math.min(12, H / 104)); const lead = size * .86;
  const hh = phone ? W * 1.03 * HH / HW : H * 1.08, hw = hh * HW / HH, hx = phone ? W * .5 - hw / 2 : W * .676 - hw / 2, hy = phone ? 50 : -H * .03;
  // The wall runs round the title as it is set: line by line, not round a box.
  const top0 = $('.held').getBoundingClientRect().top, pad = phone ? 8 : 16, clear = [];
  for (const el of $$('.title h1, .title p')) { const g = document.createRange(); g.selectNodeContents(el); const f = parseFloat(getComputedStyle(el).fontSize), big = el.tagName === 'H1';
    for (const q of g.getClientRects()) { const base = q.top - top0 + q.height * (big ? .735 : .76); clear.push([q.left - pad, base - f * (big ? .74 : .8) - pad * .5, q.right + pad, base + f * (big ? .24 : .3) + pad * .6]); } }
  const taken = (a, b, y) => clear.some((q) => y > q[1] && y - size * .7 < q[3] && b > q[0] && a < q[2]);
  wall = document.createElement('canvas'); wall.width = canvas.width; wall.height = canvas.height;
  const c = wall.getContext('2d'); c.scale(dpr, dpr); c.textBaseline = 'alphabetic';
  // Under the words lies a breath of the stone itself, or the letters would float.
  const body = document.createElement('canvas'); body.width = HW; body.height = HH; const b2 = body.getContext('2d'), px = b2.createImageData(HW, HH);
  for (let i = 0; i < HW * HH; i++) { const l = level[tone[i]], u = (i % HW + .5) / HW, v = (Math.floor(i / HW) + .5) / HH; px.data.set([244, 234, 214, l && !inside(GONE, u, v) ? 88 * lit(l * dusk(v)) : 0], i * 4); }
  b2.putImageData(px, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(body, hx, hy, hw, hh);
  const wide = {}, width = (ch, k) => (wide[ch + k] ??= (c.font = `${k}00 ${size}px Piazzolla`, c.measureText(ch).width));
  crumbs = []; added = []; let n = 0, last = '';
  for (let y = lead * .8, row = 0; y < H + lead; y += lead, row++) {
    let x = -((row * 37) % 60);
    while (x < W) {
      const word = words[n++ % words.length], v = (y - size * .3 - hy) / hh;
      let x1 = x; const run = [];
      for (const ch of word) { const u = (x1 - hx) / hw, a = at(u, v), t = a && .001 + lit(a), k = a ? Math.max(2, Math.min(9, Math.round(2 + t * 7))) : 3; run.push([ch, x1, t, k]); x1 += width(ch, k); }
      const mid = (x + x1) / 2, u = (mid - hx) / hw, lost = inside(GONE, u, v);
      const hidden = taken(x, x1, y);
      if (lost) crumbs.push({ word, x, y, w: x1 - x, t: .5 + .5 * lit(at(u, v)) });
      else if (!hidden) for (const [ch, cx, t, k] of run) { const f = `${k}00 ${size}px Piazzolla`; if (f !== last) { c.font = f; last = f; } c.fillStyle = `rgba(${STONE},${t ? .1 + .9 * t : .11})`; c.fillText(ch, cx, y); }
      x = x1 + width(' ', 3);
    }
  }
  // The heap: each word falls until it meets what lies there already.
  // The letters of the title are ground too: each is drawn once, unseen, to find its upper edge.
  const heap = new Float32Array(Math.ceil(W / 4) + 2), top = (a, b) => { let m = 0; for (let i = Math.max(0, a >> 2); i <= Math.min(heap.length - 1, b >> 2); i++) m = Math.max(m, heap[i]); return m; };
  { const t = document.createElement('canvas'), h1 = $('h1'), cs = getComputedStyle(h1), node = h1.firstChild, g = document.createRange(); t.width = Math.ceil(W / 4) + 2; t.height = Math.ceil(H / 2);
    const k = t.getContext('2d', { willReadFrequently: true }); k.scale(.25, .5); k.font = `${cs.fontWeight} ${cs.fontSize} Piazzolla`;
    for (let i = 0; i < node.length; i++) { g.setStart(node, i); g.setEnd(node, i + 1); const q = g.getBoundingClientRect(); if (q.width) k.fillText(node.data[i], q.left, q.top - top0 + q.height * .735); }
    const d = k.getImageData(0, 0, t.width, t.height).data; for (let x = 0; x < t.width; x++) for (let y = 0; y < t.height; y++) if (d[(y * t.width + x) * 4 + 3] > 90) { heap[x] = H - 3 - y * 2; break; } }
  const spread = phone ? .9 : 1.7, cx0 = hx + hw * .47;
  crumbs.sort((a, b) => b.y - a.y).forEach((p, i) => {
    const s = Math.sin(i * 12.9898) * 43758.5453, r = s - Math.floor(s), q = Math.sin(i * 78.233) * 12543.123, r2 = q - Math.floor(q);
    p.fx = Math.min(W - p.w - 6, Math.max(6, cx0 + (p.x - cx0) * spread + (r - .5) * hw * .42)); p.rot = (r2 - .5) * 1.5;
    const lean = Math.abs(Math.sin(p.rot)) * p.w, floor = top(p.fx, p.fx + p.w * Math.cos(p.rot));
    p.fy = H - 5 - floor - lean * .5; for (let j = Math.max(0, p.fx >> 2); j <= Math.min(heap.length - 1, (p.fx + p.w * .9) >> 2); j++) heap[j] = floor + size * .74 + lean * .34;
    p.delay = .1 + r * .34 + (1 - (p.y - hy) / hh) * .5; p.time = Math.sqrt(2 * Math.max(10, p.fy - p.y) / 2600);
  });
  // The restorer's nose: other words, another face, one size larger.
  const big = size * 1.32; c.font = `600 ${big}px Fredoka`; let m = 0; const his = 'a nose for an emperor, long and straight, as noses were in the best days of Rome, made from no picture and in good faith,'.split(' ');
  for (let y = hy + hh * .33; y < hy + hh * .64; y += big * .9) {
    const v = (y - big * .3 - hy) / hh; let a = -1, b = -1; for (let u = .3; u < .7; u += .004) if (inside(NEW, u, v)) { if (a < 0) a = u; b = u; }
    if (a < 0) continue; let x = hx + a * hw; const end = hx + b * hw;
    while (x < end - big * .5) { const word = his[m++ % his.length], w = c.measureText(word).width; if (x + w > end + big * 1.1) { m--; break; } added.push({ word, x, y, big, w, u: (x + w / 2 - hx) / hw }); x += w + big * .24; }
  }
  added.forEach((p, i) => { p.from = { x: W * (phone ? 1.05 : 1.02) + (i % 7) * 26, y: p.y - 40 - (i % 5) * 34 }; p.at = i / added.length; });
}
let nose = 0, whole = 0, switched = false, then = 0;
const ease = (t) => 1 - Math.pow(1 - t, 3), clamp = (v) => Math.min(1, Math.max(0, v));
function paint(now) {
  const t = still.matches ? 99 : (now - began) / 1000 - 1.5, room = cover.offsetHeight - innerHeight, p = still.matches ? 0 : clamp(scrollY / (room || 1));
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(wall, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  let moving = t < 2.2;
  ctx.font = `500 ${size}px Piazzolla`;
  for (const c of crumbs) {
    const k = t - c.delay; let x = c.x, y = c.y, r = 0, a = .2 + .8 * c.t;
    if (k > 0) { const q = Math.min(1, k / c.time); y = c.y + (c.fy - c.y) * q * q; x = c.x + (c.fx - c.x) * q; r = c.rot * q; a += (.95 - a) * q; if (q === 1) { const b = k - c.time; if (b < .22) y -= Math.sin(b / .22 * Math.PI) * 7 * (1 - c.w / 90); } }
    ctx.fillStyle = `rgba(${STONE},${a})`; ctx.save(); ctx.translate(x + c.w / 2, y); ctx.rotate(r); ctx.fillText(c.word, -c.w / 2, 0); ctx.restore();
  }
  // The nose comes with the scroll, until the reader has used the switch: then the head does what the words do.
  if (switched) { const step = Math.min(.05, (now - then) / 1000) / 1.1; nose = still.matches || Math.abs(whole - nose) <= step ? whole : nose + Math.sign(whole - nose) * step; moving ||= nose !== whole; } else nose = Math.max(0, (p - .06) / .62);
  then = now;
  if (nose > 0) { const q = nose; ctx.fillStyle = PLASTER; for (const a of added) { const e = ease(clamp((q - a.at * .7) / .3)); if (e <= 0) continue; ctx.font = `600 ${a.big}px Fredoka`; const x = a.from.x + (a.x - a.from.x) * e, y = a.from.y + (a.y - a.from.y) * e + Math.sin(e * Math.PI) * -46; ctx.save(); ctx.translate(x, y); ctx.rotate((1 - e) * .9); if (e > .9) { ctx.globalAlpha = (e - .9) * 10; ctx.fillStyle = '#47584d'; ctx.fillRect(-a.big * .14, -a.big * .74, a.w + a.big * .28, a.big * .96); ctx.globalAlpha = 1; ctx.fillStyle = PLASTER; } ctx.fillText(a.word, 0, 0); ctx.restore(); } }
  return moving;
}
let asked = false; const ask = () => { if (!asked) { asked = true; requestAnimationFrame(frame); } };
function frame(now) { asked = false; if (scrollY < cover.offsetHeight && paint(now)) ask(); }

/* ---- 2. the words ------------------------------------------------------------------------------------------------- */
const W_ = $$('.w'), list = $('.kept ol'), say = $('.say'), radios = $$('input[name=state]');
let hand = false;                                                    // once the reader has touched the switch, the chapters leave it alone
W_.forEach((w, i) => {
  w.id = `w${i + 1}`; const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = w.textContent; b.style.setProperty('--r', `${((i * 47) % 11 - 5) * .7}deg`); li.append(b); list.append(li);
  w.item = b; b.word = w;
  b.onclick = () => { hand = true; const back = w.classList.contains('out'); if (back) { const p = w.getBoundingClientRect(); put(w, true); const y = scrollY + p.top - innerHeight * .4; scrollTo({ top: y, behavior: still.matches ? 'auto' : 'smooth' }); pulse(w); } else put(w, false); sync(); say.textContent = back ? `“${w.textContent}” is back in the text` : `“${w.textContent}” is out again`; };
  w.onclick = () => { hand = true; put(w, w.classList.contains('out')); sync(); };
});
const near = (w) => { const r = w.getBoundingClientRect(); return r.bottom > -40 && r.top < innerHeight + 40 ? r : null; };
function piece(w, r) { const s = document.createElement('span'); s.className = 'piece'; s.textContent = w.textContent; s.style.fontSize = getComputedStyle(w).fontSize; s.style.lineHeight = `${r.height}px`; document.body.append(s); return s; }
function put(w, inn, wait = 0) {
  if (inn !== w.classList.contains('out')) return; const r = !still.matches && near(w);
  w.item.setAttribute('aria-pressed', inn);
  if (!r) return void w.classList.toggle('out', !inn);
  const s = piece(w, r), turn = (w.textContent.length % 2 ? 1 : -1) * (14 + w.textContent.length * 3), here = `translate(${r.left}px,${r.top}px)`;
  if (inn) { const a = s.animate([{ transform: `translate(${r.left + turn * 3}px,${innerHeight + 60}px) rotate(${turn}deg)` }, { transform: `translate(${r.left}px,${r.top - 9}px)`, offset: .78, easing: 'ease-in' }, { transform: here }], { duration: 640, delay: wait, fill: 'both', easing: 'cubic-bezier(.16,1,.3,1)' }); a.finished.then(() => { s.remove(); if (w.item.getAttribute('aria-pressed') === 'true') w.classList.remove('out'); }); }
  else { const a = s.animate([{ transform: here, easing: 'ease-in-out' }, { transform: `translate(${r.left}px,${r.top + 5}px) rotate(${turn * .3}deg)`, offset: .18, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(${r.left + turn}px,${innerHeight + 80}px) rotate(${turn * 3}deg)` }], { duration: 760, delay: wait, fill: 'both' }); setTimeout(() => { if (w.item.getAttribute('aria-pressed') === 'false') w.classList.add('out'); }, wait); a.finished.then(() => s.remove()); }
}
const pulse = (w) => !still.matches && w.animate([{ scale: 1 }, { scale: 1.3 }, { scale: 1 }], { duration: 700, delay: 500, easing: 'ease-in-out' });
const sync = () => { const out = W_.filter((w) => w.item.getAttribute('aria-pressed') !== 'true').length; radios[0].checked = out === W_.length; radios[1].checked = out === 0; };
const all = (inn) => { let k = 0; W_.forEach((w) => put(w, inn, near(w) ? 45 * k++ : 0)); sync(); };
W_.forEach((w) => { w.classList.add('out'); w.item.setAttribute('aria-pressed', false); });
radios.forEach((r) => (r.onchange = () => { hand = switched = true; whole = +(r.value === 'restored'); then = performance.now(); ask(); all(r.value === 'restored'); say.textContent = r.value === 'restored' ? 'All words are in' : 'The words are out; they stand in the case'; }));

// The chapters tell the story once: what was lost, put in, and taken out again.
const chapters = () => {
  if (hand) return; const line = innerHeight * .55, here = ['removal', 'repair'].find((id) => $(`#${id}`).getBoundingClientRect().top < (id === 'removal' ? innerHeight * .1 : line));
  const last = $('#removal h2').getBoundingClientRect().top;
  if (!here) W_.forEach((w) => put(w, false));
  else if (here === 'repair' || last > line) { let k = 0; W_.forEach((w) => { if (w.classList.contains('out') && w.item.getAttribute('aria-pressed') !== 'true') put(w, true, near(w) ? 90 * k++ : 0); }); }
  else W_.forEach((w) => { const r = w.getBoundingClientRect(); if (r.top < innerHeight * .5) put(w, false); });      // each falls as one comes to it
  sync();
};

/* ---- 3. the last hole --------------------------------------------------------------------------------------------- */
const last = $('#last'); last.placeholder = ' ';
try { last.value = localStorage.getItem('torso-word') || ''; } catch { /* no memory, no harm */ }
const grow = () => { if (!CSS.supports('field-sizing', 'content')) last.style.width = `${Math.max(3.2, last.value.length * .62 + .4)}em`; }; grow();
last.oninput = () => { grow(); try { localStorage.setItem('torso-word', last.value); } catch { /* the same */ } };
$('.yours form').onsubmit = (e) => { e.preventDefault(); last.blur(); say.textContent = last.value ? `You put in “${last.value}”` : ''; };

/* ---- begin -------------------------------------------------------------------------------------------------------- */
Promise.all([document.fonts.load('500 10px Piazzolla'), document.fonts.load('600 10px Fredoka')]).then(() => {
  set(); cover.classList.add('set'); began = performance.now(); ask(); chapters();
  let wide = innerWidth, tall = innerHeight; addEventListener('resize', () => { if (innerWidth === wide && Math.abs(innerHeight - tall) < 120) return; wide = innerWidth; tall = innerHeight; set(); ask(); });
  const bar = $('header'), over = () => bar.classList.toggle('on', scrollY > cover.offsetHeight - 70); over();
  addEventListener('scroll', () => { ask(); chapters(); over(); }, { passive: true }); still.onchange = () => { set(); ask(); };
});
}
