// SPDX-License-Identifier: MIT
// written: words in any script face, or a signature as a picture, written by a
// pen. The part finds the middle line of every stroke in the page's own
// letters, puts the strokes in the order a hand would (left to right, straight
// on through a crossing, dots and bars after the word), and lets a pen as wide
// as the stroke is at each point run along them: slower in the bends, lifted
// between strokes. What appears is the face itself, thick and thin, and when
// the pen has gone the page's own text stands there.
//   <p data-ff="written">with love, Ada</p>                         in the script face the page has chosen
//   <figure data-ff="written"><img src="signature.png" alt="Ada Brandt"></figure>    dark on transparent; or an <svg>
// It is for words that somebody would have written by hand: a name, a note, a
// correction. A whole sentence of it is slow to read.
// el.ffPart.progress(0..1) writes from outside (scroll, a loader: start "held"); el.ffPart.play() writes it again.
// Under reduced motion, and without script, the words stand.
// opts: start ("seen" | "held"), seconds (in all; from the length of the line, at a hand's pace), pace (faster or slower than that, 1),
//       delay (s, 0), shake (how unsteady the pen's speed is, 0..1, 0.35).
import { FINE, drawing, pixelRatio, textLines } from './gl.js';
export const meta = {};

// Zhang and Suen's thinning: what is left of a filled shape is the line down its middle.
function thin(m, W, H) {
  const at = []; for (let i = 0; i < m.length; i++) if (m[i]) at.push(i);
  let live = at, changed = true;
  while (changed) {
    changed = false;
    for (let pass = 0; pass < 2; pass++) {
      const off = [];
      for (const i of live) {
        if (!m[i]) continue;
        const a = m[i - W], b = m[i - W + 1], c = m[i + 1], d = m[i + W + 1], e = m[i + W], f = m[i + W - 1], g = m[i - 1], h = m[i - W - 1], n = a + b + c + d + e + f + g + h;
        if (n < 2 || n > 6) continue;
        if ((!a && b) + (!b && c) + (!c && d) + (!d && e) + (!e && f) + (!f && g) + (!g && h) + (!h && a) !== 1) continue;
        if (pass ? (a && c && g) || (a && e && g) : (a && c && e) || (c && e && g)) continue;
        off.push(i);
      }
      for (const i of off) m[i] = 0;
      if (off.length) { changed = true; live = live.filter((i) => m[i]); }
    }
  }
  return live;
}
// Half the width of the stroke at every pixel (3-4 chamfer distance, near enough for a pen).
function widths(m, W, H) {
  const d = new Float32Array(W * H); for (let i = 0; i < d.length; i++) d[i] = m[i] ? 1e6 : 0;
  for (let i = W + 1; i < d.length - W - 1; i++) if (d[i]) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - W] + 1, d[i - W - 1] + 1.4, d[i - W + 1] + 1.4);
  for (let i = d.length - W - 2; i > W; i--) if (d[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + W] + 1, d[i + W + 1] + 1.4, d[i + W - 1] + 1.4);
  return d;
}

// The strokes of a filled shape, in writing order: [{ pts: [{ x, y, r }], x0, x1, y }], in the shape's own pixels.
export function strokes(alpha, W, H) {
  const m = new Uint8Array(W * H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) m[y * W + x] = alpha[(y * W + x) * 4 + 3] > 96 ? 1 : 0;
  const wide = widths(m, W, H), left = thin(m, W, H), AROUND = [-W, 1, W, -1, -W + 1, W + 1, W - 1, -W - 1];
  // A diagonal step that a straight one already makes is not a second way.
  const next = (i) => { const s = AROUND.slice(0, 4).filter((d) => m[i + d]), out = s.map((d) => i + d); for (const d of AROUND.slice(4)) if (m[i + d] && !s.some((k) => m[i + k] && AROUND.slice(0, 4).includes(d - k))) out.push(i + d); return out; };
  const deg = new Map(left.map((i) => [i, next(i).length]));
  // Places where ways meet, those that touch taken as one.
  const node = new Map(), nodes = [];
  for (const i of left) if (deg.get(i) !== 2 && !node.has(i)) {
    const all = [i]; node.set(i, nodes.length);
    if (deg.get(i) > 2) for (let k = 0; k < all.length; k++) for (const j of next(all[k])) if (deg.get(j) > 2 && !node.has(j)) { node.set(j, nodes.length); all.push(j); }
    nodes.push({ px: all, x: all.reduce((s, j) => s + (j % W), 0) / all.length, y: all.reduce((s, j) => s + Math.floor(j / W), 0) / all.length, r: Math.max(...all.map((j) => wide[j])), ends: [] });
  }
  const used = new Set(), edges = [], P = (i) => ({ x: i % W, y: Math.floor(i / W), r: wide[i] });
  const link = (a, b, px) => {
    const pts = [a !== null && nodes[a], ...px.map(P), b !== null && nodes[b]].filter(Boolean).map(({ x, y, r }) => ({ x, y, r })), e = { a, b, pts, len: 0 };
    for (let k = 1; k < pts.length; k++) e.len += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y);
    edges.push(e); if (a !== null) nodes[a].ends.push([e, 0]); if (b !== null) nodes[b].ends.push([e, 1]);
  };
  nodes.forEach((n, a) => { for (const s of n.px) for (const f of next(s)) {
    if (node.get(f) === a || used.has(f)) continue;
    if (node.has(f)) { if (node.get(f) > a) link(a, node.get(f), []); continue; }
    const px = [f]; used.add(f); let prev = s, at = f, b = null;
    for (;;) { const on = next(at).filter((j) => j !== prev && !used.has(j)), hit = on.find((j) => node.has(j)); if (hit !== undefined && (px.length > 1 || node.get(hit) !== a)) { b = node.get(hit); break; } const j = on.find((q) => !node.has(q)); if (j === undefined) { const back = next(at).find((q) => node.has(q) && q !== prev); b = back === undefined ? null : node.get(back); break; } prev = at; at = j; used.add(j); px.push(j); }
    link(a, b, px);
  } });
  for (const i of left) if (!used.has(i) && !node.has(i)) {      // a ring with no ends: begun at the top right and written against the clock, as an o is
    const px = []; for (let at = i; at !== undefined; at = next(at).find((j) => !used.has(j))) { used.add(at); px.push(at); }
    let from = 0; px.forEach((j, k) => { const a = P(j), b = P(px[from]); if (a.x * 0.6 - a.y < b.x * 0.6 - b.y) return; from = k; });
    const ring = [...px.slice(from), ...px.slice(0, from + 1)].map(P), turn = ring.reduce((s, q, k) => { const w = ring[(k + 1) % ring.length]; return s + q.x * w.y - w.x * q.y; }, 0);
    if (turn > 0) ring.reverse();
    edges.push({ a: null, b: null, pts: ring.length > 6 ? ring : ring.slice(0, 1), len: ring.length, ring: true });   // four points in a square are a dot
  }
  // Thinning leaves whiskers at corners and the ends of thick strokes: an end no longer than the stroke is wide is not a stroke.
  const gone = new Set();
  for (const e of edges) { if (e.ring || e.a === null || e.b === null) continue; const A = nodes[e.a], B = nodes[e.b], tip = A.ends.length === 1 ? B : B.ends.length === 1 ? A : null; if (tip && tip.ends.length > 2 && e.len < tip.r * 1.35) gone.add(e); }
  // Two meetings closer than the stroke is wide are one crossing.
  const into = nodes.map((_, i) => i), root = (i) => (into[i] === i ? i : (into[i] = root(into[i])));
  for (const e of edges) if (!gone.has(e) && !e.ring && e.a !== null && e.b !== null && nodes[e.a].ends.length > 2 && nodes[e.b].ends.length > 2 && e.a !== e.b && e.len < Math.max(nodes[e.a].r, nodes[e.b].r) * 1.5) { gone.add(e); into[root(e.a)] = root(e.b); }
  const meet = new Map();
  for (const e of edges) { if (gone.has(e) || e.ring) continue; for (const [n, end] of [[e.a, 0], [e.b, 1]]) if (n !== null) { const k = root(n); (meet.get(k) || meet.set(k, []).get(k)).push([e, end]); } }
  const way = ([e, end]) => { const p = end ? [...e.pts].reverse() : e.pts, r = Math.max(6, p[0].r * 2.4), k = p.findIndex((q) => Math.hypot(q.x - p[0].x, q.y - p[0].y) > r), q = p[k < 0 ? p.length - 1 : k], s = p[Math.min(p.length - 1, Math.max(1, Math.floor((k < 0 ? p.length : k) / 3)))]; return Math.atan2(q.y - s.y || q.y - p[0].y, q.x - s.x || q.x - p[0].x); };
  // At a crossing the pen goes on in the direction it came from.
  const on = new Map(), key = (e, end) => `${edges.indexOf(e)}:${end}`;
  for (const ends of meet.values()) {
    const pairs = []; ends.forEach((p, i) => ends.forEach((q, j) => { if (j <= i) return; let t = Math.abs(way(p) - way(q)); t = Math.abs(Math.PI - Math.min(t, 2 * Math.PI - t)); pairs.push([t, p, q]); }));
    for (const [t, p, q] of pairs.sort((x, y) => x[0] - y[0])) { const a = key(...p), b = key(...q); if (t > 1.25 || on.has(a) || on.has(b)) continue; on.set(a, q); on.set(b, p); }
  }
  const done = new Set(), out = [];
  const walk = (e, end) => { let pts = []; for (let at = [e, end]; at && !done.has(at[0]);) { const [x, from] = at; done.add(x); pts = pts.concat(from ? [...x.pts].reverse() : x.pts); at = on.get(key(x, 1 - from)); } return pts; };
  const free = []; for (const e of edges) { if (gone.has(e)) continue; if (e.ring) { done.add(e); out.push(e.pts); } else for (const end of [0, 1]) if (!on.has(key(e, end))) free.push([e, end, e.pts[end ? e.pts.length - 1 : 0]]); }
  free.sort((p, q) => p[2].x - q[2].x || p[2].y - q[2].y);
  for (const [e, end] of free) if (!done.has(e)) out.push(walk(e, end));
  for (const e of edges) if (!gone.has(e) && !done.has(e)) out.push(walk(e, 0));
  // Written left to right and downwards.
  for (const n of nodes) if (!n.ends.length) out.push([{ x: n.x, y: n.y, r: n.r }]);      // a dot thins to one point
  const lines = out.filter((p) => p.length).map((pts) => { const a = pts[0], b = pts[pts.length - 1]; if (Math.abs(b.x - a.x) > Math.abs(b.y - a.y) * 0.5 ? b.x < a.x - 2 : b.y < a.y) pts.reverse(); const xs = pts.map((p) => p.x); return { pts, x0: Math.min(...xs), x1: Math.max(...xs), y: pts.reduce((s, p) => s + p.y, 0) / pts.length }; });
  return lines;
}

// Lines of text one after another. In a line, a small stroke that lies over a longer one (a dot, a bar) waits until that
// one is written, and the pen never runs on through a join while a letter behind it is unfinished: it goes back first.
function order(list, rows, em) {
  const row = (s) => { let k = 0; rows.forEach((y, i) => { if (s.y > y) k = i + 1; }); return k; };
  const out = [];
  for (let k = 0; k <= rows.length; k++) {
    const mine = list.filter((s) => row(s) === k).sort((a, b) => a.pts[0].x - b.pts[0].x), left = new Set(mine), small = new Set();
    for (const s of mine) if (s.x1 - s.x0 < em * 0.3 && mine.some((b) => b !== s && b.x1 - b.x0 > (s.x1 - s.x0) * 1.6 && s.x0 >= b.x0 && s.x1 <= b.x1)) small.add(s);
    const put = (s) => {
      if (!left.delete(s)) return;
      let from = 0;
      for (let i = 0; i < s.pts.length; i += 4) {
        const behind = [...left].filter((b) => b.x1 < s.pts[i].x - em * (small.has(b) ? 0.55 : 0.12));
        if (!behind.length) continue;
        if (i > from) out.push(s.pts.slice(from, i + 1)); from = i;
        behind.forEach(put);
      }
      out.push(s.pts.slice(from));
    };
    mine.filter((s) => !small.has(s)).forEach(put);
    mine.forEach(put);
  }
  return out;
}

export default async function mount(el, o, { late }) {
  const drawn = el.querySelector('svg, img');
  if (!drawn && !el.textContent.trim()) throw new Error('needs words, an <svg> or an <img>');
  if (document.fonts) { const cs = getComputedStyle(el); await document.fonts.load(`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, el.textContent).catch(() => null); await document.fonts.ready; }
  const page = Object.assign(document.createElement('canvas'), { className: 'ff-wr-layer' }); page.setAttribute('aria-hidden', 'true');
  const trim = Object.assign(document.createElement('span'), { className: 'ff-wr-trim' }); trim.append(page);
  const ink = document.createElement('canvas'), wet = document.createElement('canvas');   // the letters whole, and where the pen has been
  let line = [], all = 0, room = 0, k = 1, wrote = 0, value = 0, dead = false, raf = 0, timer = 0, io = null;

  const read = async () => {
    const r = el.getBoundingClientRect(), t = drawn ? null : textLines(el), size = drawn ? drawn.getBoundingClientRect().height * 0.6 : t.size;
    room = Math.ceil(size * 0.6); k = pixelRatio(FINE);
    const W = r.width + room * 2, H = r.height + room * 2;
    const b = drawn && drawn.getBoundingClientRect(), img = drawn && await drawing(drawn, b.width * k, b.height * k);
    const paint = (c, s) => {
      c.width = Math.ceil(W * s); c.height = Math.ceil(H * s); const x = c.getContext('2d', { willReadFrequently: s !== k });
      if (drawn) x.drawImage(img, (b.left - r.left + room) * s, (b.top - r.top + room) * s, b.width * s, b.height * s);
      else { x.scale(s, s); x.translate(room, room); x.font = t.font; x.fillStyle = t.colour; if (t.spacing && 'letterSpacing' in x) x.letterSpacing = `${t.spacing}px`; for (const l of t.lines) x.fillText(l.text, l.x, l.baseline); }
      return x;
    };
    paint(ink, k);
    // The strokes are read at a size where a hairline is still a line and a wide word is not a million pixels.
    const s = Math.min(150 / size, Math.sqrt(900000 / (W * H))), small = document.createElement('canvas'), x = paint(small, s);
    const rows = t ? t.lines.slice(1).map((l, i) => ((l.baseline + t.lines[i].baseline) / 2 - size * 0.12 + room) * s) : [];
    const list = order(strokes(x.getImageData(0, 0, small.width, small.height).data, small.width, small.height), rows, size * s);
    // Time along the line: a hand is slow in a bend (speed goes with the cube root of its radius), a little unsteady, and lifts between strokes.
    const u = 1 / s, em = size * s; line = []; let clock = 0, last = null, wobble = 0; const shake = o.shake ?? 0.35;
    for (const pts of list) {
      const n = Math.max(2, Math.round(em / 40)), way = []; for (let i = 0; i < pts.length; i += n) way.push(i); if (way[way.length - 1] !== pts.length - 1) way.push(pts.length - 1);
      const soft = way.map((i) => { let X = 0, Y = 0, R = 0, c = 0; for (let j = Math.max(0, i - n); j <= Math.min(pts.length - 1, i + n); j++) { X += pts[j].x; Y += pts[j].y; R += pts[j].r; c++; } return i === 0 || i === pts.length - 1 ? { ...pts[i] } : { x: X / c, y: Y / c, r: R / c }; });
      const first = soft[0], hop = last ? Math.hypot(first.x - last.x, first.y - last.y) / em : 0;
      if (hop > 0.05) clock += 0.12 + Math.min(hop, 2) * 0.22;
      soft.forEach((p, i) => {
        const a = soft[i - 1], b2 = soft[i + 1], q = { x: p.x * u, y: p.y * u, r: p.r * u + Math.max(0.8, size * 0.012), t: clock, up: !i };
        if (a) {
          const ds = Math.hypot(p.x - a.x, p.y - a.y) / em; let bend = 0;
          if (b2) { let da = Math.abs(Math.atan2(b2.y - p.y, b2.x - p.x) - Math.atan2(p.y - a.y, p.x - a.x)); da = Math.min(da, 2 * Math.PI - da); bend = da / Math.max(ds, 0.01); }
          wobble += (Math.sin(clock * 9.1 + 1.7) * Math.sin(clock * 5.3) - wobble) * 0.3;
          const ends = Math.min(1, 0.35 + Math.min(i, soft.length - 1 - i) * 0.18);
          clock += ds / (ends * Math.pow(Math.max(0.8, bend) / 4, -1 / 3) * (1 + wobble * shake)); q.t = clock;
        } else if (soft.length === 1 || pts.length < em * 0.12) clock += 0.1;
        line.push(q); last = p;
      });
    }
    all = clock || 1;
    page.width = wet.width = ink.width; page.height = wet.height = ink.height;
    page.style.cssText = `width:${W}px;height:${H}px`; trim.style.inset = `${-room}px ${Math.max(0, r.right + room - document.documentElement.clientWidth) - room}px ${-room}px ${-room}px`;   // no wider than the screen, or a phone zooms out
    wrote = 0;
  };
  const pen = (to) => {                    // the pen's way since the last frame, added to what it has already covered
    const x = wet.getContext('2d'); x.lineCap = 'round'; x.lineJoin = 'round';
    for (; wrote < line.length && line[wrote].t <= to; wrote++) {
      const q = line[wrote], p = line[wrote - 1];
      if (q.up || !p) { x.beginPath(); x.arc(q.x * k, q.y * k, q.r * k, 0, 7); x.fill(); continue; }
      x.lineWidth = (q.r + p.r) * k; x.beginPath(); x.moveTo(p.x * k, p.y * k); x.lineTo(q.x * k, q.y * k); x.stroke();
    }
    const q = line[wrote], p = line[wrote - 1];
    if (q && p && !q.up) { const f = (to - p.t) / Math.max(1e-6, q.t - p.t); x.lineWidth = (p.r + (q.r - p.r) * f) * 2 * k; x.beginPath(); x.moveTo(p.x * k, p.y * k); x.lineTo((p.x + (q.x - p.x) * f) * k, (p.y + (q.y - p.y) * f) * k); x.stroke(); }
  };
  const progress = (v) => {
    v = Math.min(1, Math.max(0, v));
    if (v < value) { wrote = 0; wet.getContext('2d').clearRect(0, 0, wet.width, wet.height); }
    value = v; el.classList.toggle('is-live', v < 1); page.style.display = v < 1 ? '' : 'none';
    if (v >= 1) return;
    if (v > 0) pen(v * all);
    const x = page.getContext('2d');
    x.globalCompositeOperation = 'copy'; x.drawImage(wet, 0, 0); x.globalCompositeOperation = 'source-in'; x.drawImage(ink, 0, 0);
  };
  await read();
  const time = o.seconds ?? Math.min(6, Math.max(0.7, all * 0.42 / (o.pace || 1)));
  const play = () => { cancelAnimationFrame(raf); progress(0); const t0 = performance.now(); return new Promise((done) => { const go = (now) => { if (dead) return; const v = Math.min(1, (now - t0) / 1000 / time); progress(v); if (v < 1) raf = requestAnimationFrame(go); else done(); }; raf = requestAnimationFrame(go); }); };
  el.append(trim);
  if (late && o.start !== 'held') progress(1);
  else {
    progress(0);
    if (o.start !== 'held') { io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); timer = setTimeout(play, (o.delay ?? 0) * 1000); } }, { threshold: 0.6 }); io.observe(el); }
  }
  let wide = el.clientWidth;
  const ro = new ResizeObserver(async () => { if (Math.abs(el.clientWidth - wide) < 2 || value >= 1) return; wide = el.clientWidth; const v = value; await read(); if (!dead) { value = 0; progress(v); } });
  ro.observe(el);
  return {
    progress, play, get seconds() { return time; },
    probe() { const v = value; progress(1); return () => progress(v); },
    destroy() { dead = true; cancelAnimationFrame(raf); clearTimeout(timer); io && io.disconnect(); ro.disconnect(); trim.remove(); el.classList.remove('is-live'); },
  };
}
