// SPDX-License-Identifier: MIT
// One sentence as nine bands. A band is a word: it begins where the German puts it and ends where the English does. The same
// bands are the drafts (moved by the scroll), the visitor's own sentence (moved by a hand), the titles and the end of the page.
(() => {
  const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)'), $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const NS = 'http://www.w3.org/2000/svg', clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), mix = (a, b, t) => a + (b - a) * t;
  // Hers are warm, his are cool, the letter between them is yellow, and "trotzdem" is black.
  const BANDS = [
    { de: 'Sie', c: '#ff4a2e', say: ['she', 'the woman'] },
    { de: 'hat', c: '#ffa8bd', say: ['has', 'had', ''] },
    { de: 'den Brief,', c: '#ffd326', say: ['the letter', 'the note', 'the bill'] },
    { de: 'den', c: '#ffec9c', say: ['that', 'which', 'it', ''] },
    { de: 'er', c: '#1f55ff', ink: '#fff', say: ['he', 'the man'] },
    { de: 'nie', c: '#8ed6ff', say: ['never', 'not once', 'didn’t'] },
    { de: 'geschrieben hat,', c: '#14b38a', say: ['written has', 'wrote', 'had written', 'sent'] },
    { de: 'trotzdem', c: '#14120f', ink: '#fff', say: ['nevertheless', 'anyway', 'still', 'all the same', '.'] },
    { de: 'beantwortet.', c: '#ff7d9c', say: ['answered', 'replied to', 'wrote back to', 'has answered'] },
  ];
  const row = (t, ...b) => ({ t, b });
  const DRAFTS = [
    { rows: [row('She', 0), row('has', 1), row('the letter,', 2), row('that', 3), row('he', 4), row('never', 5), row('written has,', 6), row('nevertheless', 7), row('answered.', 8)], n: 'Hedda Amsel translates German into English. This is the first draft, word for word. Every word is right, and nobody has ever said it.' },
    { rows: [row('She', 0), row('has answered', 8, 1), row('the letter', 2), row('that', 3), row('he', 4), row('has never written', 6, 5), row('nevertheless.', 7)], n: 'Second draft. Now it is English. It is also a letter from the tax office.' },
    { rows: [row('She', 0), row('answered', 8, 1), row('the letter', 2), row('', 3), row('he', 4), row('never', 5), row('wrote', 6), row('all the same.', 7)], n: 'Third draft. It flows. But listen again: now it is he who did something all the same.' },
    { rows: [row('All the same,', 7), row('she', 0), row('answered', 8, 1), row('the letter', 2), row('', 3), row('he', 4), row('never', 5), row('wrote.', 6)], n: 'Fourth draft. Nothing wrong with it. But the German keeps what she did for the very last word, and here it comes third.' },
    { rows: [row('He', 4), row('never', 5), row('wrote', 6), row('the letter', 2), row('.', 7), row('She', 0), row('answered', 8, 1), row('it.', 3)], n: 'Fifth draft, four days later. And <i lang="de">trotzdem</i>? It is still there. It is the full stop.' },
    { yours: true, n: 'Your turn. Drag the words into order, and press one to change it.' },
  ];
  const NOTES = { '0:1': 'A woman we have not met yet. That is another first page.', '1:1': 'Further back. Something has happened since.', '1:2': 'Gone, and nobody misses it. German needs it, English does not.', '2:1': 'Then it was never important.', '2:2': 'Another book, and I would read it.', '3:1': 'Which? A lawyer has come in.', '3:2': 'A second sentence begins. Now we are getting somewhere.', '3:3': 'English may leave it out. The hole does not show.', '4:1': 'Colder. She has stopped using his name.', '5:1': 'She has counted.', '5:2': 'Weaker than never. Never has a door in it that shuts.', '6:1': 'Simple past. Over.', '6:2': 'Then he may still have posted it.', '6:3': 'Sent is worse than wrote: it means that there is a letter.', '7:1': 'A shrug.', '7:2': 'Still: soft, and it can stand nearly anywhere.', '7:3': 'She has thought about it.', '7:4': 'Oh. You did that by yourself?', '8:1': 'Office hours.', '8:2': 'Kinder than answered. Is she kind?', '8:3': 'The perfect says: just now. Look, the ink is wet.' };

  const stage = $('.stage'), svg = $('.stage .bands'), deList = $('.de'), enBox = $('.stage .en'), foot = $('.foot'), noteText = $('.note .text'), noteNo = $('.note .n');
  if (!stage) return; root.classList.add('is-live'); stage.hidden = false;
  const paths = BANDS.map((b) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('fill', b.c); svg.append(p); return p; });
  const de = BANDS.map((b) => { const li = document.createElement('li'); li.textContent = b.de; li.style.color = b.ink || ''; deList.append(li); return li; });
  const en = BANDS.map((b, k) => { const e = document.createElement('button'); e.type = 'button'; e.innerHTML = '<span></span>'; e.style.color = b.ink || ''; e.dataset.k = k; enBox.append(e); return e; });
  const mine = { order: BANDS.map((_, k) => k), at: BANDS.map(() => 0) }, own = new Map();          // own: a word pressed in one of her drafts
  let W, H, rh, xa, xb, pad, narrow, now = null, grip = null, shown = -1, opened = still.matches ? 1 : 0, last = 0, began = 0, awake = true;

  const size = () => { W = stage.clientWidth; H = stage.clientHeight - parseFloat(getComputedStyle(root).getPropertyValue('--foot-px') || foot.offsetHeight); narrow = W < 760; rh = H / 9; xa = W * (narrow ? 0.45 : 0.37); xb = W * (narrow ? 0.62 : 0.58); pad = narrow ? 8 : W * 0.014; };
  // The visitor's sentence: a capital at the beginning, and after a full stop.
  const yourRows = () => { let first = true; return mine.order.map((k) => { const w = BANDS[k].say[mine.at[k]], t = first && /^[a-z]/.test(w) ? w[0].toUpperCase() + w.slice(1) : w; if (w) first = w === '.'; return { t, b: [k] }; }); };
  // Where every band ends in one draft: y, height, the word on it, how far it runs (1 = to the edge).
  function seats(i) {
    const d = DRAFTS[i], rows = d.yours ? yourRows() : d.rows, w = rows.map((r) => (r.t === '' ? 0.16 : r.t === '.' ? 0.62 : 1)), all = w.reduce((a, b) => a + b, 0), out = []; let y = 0;
    rows.forEach((r, n) => { const h = (w[n] / all) * H; r.b.forEach((k, j) => { const dot = r.t === '.'; out[k] = { y: dot ? y + h * 0.3 : r.t === '' ? y + h * 0.35 : y, h: dot ? h * 0.4 : r.t === '' ? h * 0.3 : h, end: dot ? (xb + h * 0.4) / W : 1, t: j ? '' : own.get(`${i}:${k}`) ?? r.t, dot, row: n }; }); y += h; });
    return out;
  }
  function band(p, y0, h0, y1, h1, end, dot) {
    const m = (xa + xb) / 2, xe = Math.max(0, end * W);
    if (xe < xa) return p.setAttribute('d', `M0 ${y0}H${xe}V${y0 + h0}H0Z`);
    const tip = dot ? `A${h1 / 2} ${h1 / 2} 0 0 1 ${xe} ${y1 + h1}` : `V${y1 + h1}`;
    p.setAttribute('d', `M0 ${y0}H${xa}C${m} ${y0} ${m} ${y1} ${xb} ${y1}H${xe}${tip}H${xb}C${m} ${y1 + h1} ${m} ${y0 + h0} ${xa} ${y0 + h0}H0Z`);
  }
  // Each draft is held for a while, and the way to the next is shorter than the reading.
  const progress = () => { const r = $('.drafts').getBoundingClientRect(), all = r.height - innerHeight, s = clamp(-r.top / all) * (DRAFTS.length - 0.45), i = Math.min(DRAFTS.length - 1, Math.floor(s)), f = i === DRAFTS.length - 1 ? 0 : clamp((s - i - 0.56) / 0.44); return { i, f: still.matches ? 0 : f }; };
  const pen = document.createElement('canvas').getContext('2d'), widths = new Map(), wide = (t) => { if (!widths.has(t)) { pen.font = '780 100px Literata'; widths.set(t, pen.measureText(t).width / 100); } return widths.get(t); };   // how wide a word is at 1 px
  const text = (e, t) => { const s = e.firstElementChild; if (s.textContent !== t) s.textContent = t; };

  function frame(time) {
    const dt = clamp((time - last) / 1000, 0.001, 0.05); last = time;
    if (opened < 1) { began ||= time; opened = scrollY > 40 ? 1 : Math.min(1, 0.3 + (time - began) / 1300); }   // by the clock, so that a slow machine does not wait longer
    const { i, f } = progress(), a = seats(i), b = f ? seats(i + 1) : a, yours = !!DRAFTS[i].yours; root.classList.toggle('is-yours', yours);
    const goal = BANDS.map((_, k) => { const t = ease(clamp(f * 1.36 - (k / 8) * 0.36)), p = a[k], q = b[k]; return { y: mix(p.y, q.y, t), h: mix(p.h, q.h, t), end: mix(p.end, q.end, t), t: t < 0.5 ? p.t : q.t, fade: p.t === q.t && Math.abs(q.y - p.y) < rh * 0.12 ? 1 : clamp(Math.abs(t * 2 - 1) * 2.6 - 1.6), dot: (t < 0.5 ? p : q).dot }; });
    now ||= goal.map((g) => ({ ...g })); const pull = still.matches ? 1 : 1 - Math.exp(-dt * 15);
    let busy = opened < 1 || !!grip;
    BANDS.forEach((_, k) => {
      const n = now[k], g = goal[k]; if (grip?.k === k && grip.moved) g.y = grip.y;
      for (const v of ['y', 'h', 'end']) { const by = (g[v] - n[v]) * (grip?.k === k ? 1 : pull); if (Math.abs(by) > (v === 'end' ? 1e-4 : 0.05)) busy = true; n[v] += by; }
      const run = opened < 1 ? n.end * ease(clamp(opened * 1.5 - (k / 8) * 0.5)) : n.end, fs = Math.min(n.h * 0.6, W * (narrow ? 0.054 : 0.046), (W - xb - pad * 2) / Math.max(1, wide(g.t))), seen = clamp((run * W - xb) / (W * 0.2));
      band(paths[k], k * rh, rh, n.y, n.h, run, g.dot && f < 0.01 ? true : g.dot);
      de[k].style.cssText = `color:${BANDS[k].ink || 'inherit'};height:${rh}px;font-size:${Math.min(rh * 0.6, W * (narrow ? 0.054 : 0.046))}px;transform:translateY(${k * rh}px);opacity:${clamp((run * W) / (W * 0.24) - 0.2)}`;
      const word = g.dot ? '' : g.t; text(en[k], word); const e = en[k]; e.hidden = !word && !g.dot && !yours; e.setAttribute('aria-label', g.dot ? 'full stop' : word || `${BANDS[k].de}: left out`);
      e.style.cssText = `color:${BANDS[k].ink || 'inherit'};height:${Math.max(n.h, 24)}px;width:${W - xb}px;padding-left:${pad}px;font-size:${fs}px;transform:translate(${xb}px,${n.y}px);opacity:${g.fade * seen};z-index:${grip?.k === k ? 3 : 1}`;
    });
    if (shown !== i + (f > 0.5 ? 0.5 : 0)) { shown = i + (f > 0.5 ? 0.5 : 0); const at = f > 0.5 ? i + 1 : i; if (at !== noteAt) { noteAt = at; if (!below) say(DRAFTS[at].n, at + 1); if (own.size) own.clear(); } }
    if (busy) requestAnimationFrame(frame); else awake = false;
  }
  let noteAt = 0, below = false;
  const wake = () => { if (!awake) { awake = true; last = performance.now(); requestAnimationFrame(frame); } };
  function say(html, no) { if (noteText.innerHTML === html) return; noteText.innerHTML = html; if (no) noteNo.textContent = no; if (!still.matches) noteText.animate([{ opacity: 0, transform: 'translateY(.4em)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' }); }

  // ---- a hand on a word: press to change it, drag to move it
  const sentence = () => { let s = ''; for (const k of mine.order) { const w = BANDS[k].say[mine.at[k]]; if (!w) continue; s += w === '.' ? '.' : (s ? ' ' : '') + (!s || s.endsWith('.') ? w[0].toUpperCase() + w.slice(1) : w); } return s.replace(/\.?$/, '.'); };
  const WORTH = [[/^He never wrote the (letter|note|bill)\. She answered( it)?\.$/, 'That is mine, word for word. We should talk.'], [/^(Anyway|Still|All the same|Nevertheless) she answered the \w+ (that |which )?he never (wrote|sent)\.$/, 'Good. She has gone quiet for a moment, and then she does it.'], [/^She answered the \w+ (that |which )?he never (wrote|sent) (anyway|all the same|nevertheless|still)\.$/, 'Careful. Now it may be he who did it.'], [/^The (letter|note|bill) (that |which )?he never (wrote|sent) she (still )?answered( anyway| all the same)?\.$/, 'Bold. The last word is where the German has it.'], [/^She (still|nevertheless) answered the \w+ (that |which )?he never (wrote|sent)\.$/, 'Right, and safe. I had this on the second day.']];
  function changed(note) {
    const s = sentence(), hit = WORTH.find(([r]) => r.test(s)); say(`${hit ? hit[1] : note} <b>${s}</b>`, 6);
    const y = $('.yours'); y.hidden = false; y.textContent = `Subject: ${s}`; $('.mail').href = `mailto:hedda@amsel.example?subject=${encodeURIComponent(s)}`; wake();
  }
  function press(k) {
    const { i } = progress(), say2 = BANDS[k].say;
    if (DRAFTS[i].yours) { mine.at[k] = (mine.at[k] + 1) % say2.length; return changed(NOTES[`${k}:${mine.at[k]}`] || 'Back to where it was.'); }
    const was = en[k].textContent.replace(/[.,]$/, ''), tail = /[.,]$/.exec(en[k].textContent)?.[0] || '', opts = say2.filter((w) => w && w !== '.'), next = opts[(opts.findIndex((w) => w.toLowerCase() === was.toLowerCase()) + 1) % opts.length], up = /^[A-Z]/.test(was);
    own.set(`${i}:${k}`, (up ? next[0].toUpperCase() + next.slice(1) : next) + tail); say(NOTES[`${k}:${say2.indexOf(next)}`] || 'Back to where it was.', i + 1); wake();
  }
  function shift(k, to) { const o = mine.order, from = o.indexOf(k); to = clamp(to, 0, o.length - 1); if (from === to) return false; o.splice(from, 1); o.splice(to, 0, k); return true; }
  en.forEach((e, k) => {
    e.addEventListener('pointerdown', (ev) => { if (ev.button) return; grip = { k, y0: ev.clientY, from: now[k].y, y: now[k].y, moved: false, free: !!DRAFTS[progress().i].yours }; if (grip.free) e.setPointerCapture(ev.pointerId); });
    e.addEventListener('pointermove', (ev) => {
      if (grip?.k !== k || !grip.free) return; const d = ev.clientY - grip.y0; if (Math.abs(d) > 6) grip.moved = true; if (!grip.moved) return; grip.y = clamp(grip.from + d, 0, H - now[k].h);
      // The edge that leads decides: the upper one on the way up, the lower one on the way down. So both ends can be reached.
      const s = seats(DRAFTS.length - 1), o = mine.order, half = (j) => s[j].y + s[j].h / 2, at = o.indexOf(k), foot = grip.y + now[k].h, over = o.findIndex((j) => grip.y < half(j)), to = over >= 0 && over < at ? over : Math.max(at, o.findLastIndex((j) => foot > half(j))); if (shift(k, to)) say(`<b>${sentence()}</b>`, 6); wake();
    });
    const up = () => { if (grip?.k !== k) return; const g = grip; grip = null; if (g.moved) { e.dataset.held = '1'; changed('You read down the right side.'); } wake(); };
    e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
    e.addEventListener('click', () => { if (e.dataset.held) { delete e.dataset.held; return; } press(k); });
    e.addEventListener('keydown', (ev) => { const by = { ArrowUp: -1, ArrowDown: 1 }[ev.key]; if (!by || !DRAFTS[progress().i].yours) return; ev.preventDefault(); if (shift(k, mine.order.indexOf(k) + by)) changed('Moved.'); });
  });

  // ---- titles: every word of the German goes to its place in the English
  const books = $$('.book').map((el) => { const h = $('h3', el), s = document.createElementNS(NS, 'svg'); s.setAttribute('aria-hidden', 'true'); h.prepend(s); const from = $$('.t.de i', h), to = $$('.t.en i', h), links = []; from.forEach((f) => { const k = f.dataset.k, g = document.createElementNS(NS, 'g'), ts = to.filter((t) => t.dataset.k === k); (ts.length ? ts : [null]).forEach((t, n) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('fill', BANDS[k].c); if (ts.length > 1) { p.setAttribute('stroke', BANDS[k].c); p.setAttribute('stroke-width', '1'); } g.append(p); links.push({ f, t, p, n, of: Math.max(1, ts.length), k }); }); s.append(g); f.style.color = BANDS[k].ink || ''; }); to.forEach((t) => (t.style.color = BANDS[t.dataset.k].ink || '')); return { el, h, links }; });
  function drawBook({ h, links }, p) {
    const o = h.getBoundingClientRect(), box = (e) => { const r = e.getBoundingClientRect(); return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }; };
    links.forEach(({ f, t, p: path, n, of }, i) => {
      const q = still.matches ? 1 : ease(clamp(p * 1.4 - (i / Math.max(1, links.length - 1)) * 0.4)), a = box(f), x0 = a.x + (a.w / of) * n, w0 = a.w / of, y0 = a.y, y1 = a.y + a.h;
      const b = t ? box(t) : { x: a.x + a.w / 2, y: y1 + a.h * 1.25, w: 0, h: 0 }, yb = mix(y1, b.y, q), m = (y1 + yb) / 2, xe = mix(x0, b.x, q), we = mix(w0, b.w, q), foot = q > 0.98 ? b.h : 0;
      path.setAttribute('d', `M${x0} ${y0}H${x0 + w0}V${y1}C${x0 + w0} ${m} ${xe + we} ${m} ${xe + we} ${yb}V${yb + foot}H${xe}V${yb}C${xe} ${m} ${x0} ${m} ${x0} ${y1}Z`); if (t) t.style.setProperty('--in', clamp((q - 0.86) / 0.14));
    });
  }

  // ---- the end: all of them run into one full stop
  const endSvg = $('.end .bands'), endPaths = BANDS.map((b) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('fill', b.c); endSvg.append(p); return p; });
  function drawEnd() {
    const s = $('.end').getBoundingClientRect(), d = $('.stop').getBoundingClientRect(), cx = d.left + d.width / 2, cy = d.top - s.top + d.height / 2, r = d.width / 2, top = 0, hh = innerHeight * 0.105;
    endPaths.forEach((p, k) => {
      const a = (k - 4) / 4.6, h1 = r * 0.2;
      if (W < 760) { const w0 = W / 9, x0 = k * w0, x1 = cx + Math.sin(a * 1.2) * r * 0.8 - h1 / 2, y1 = cy - Math.cos(a * 1.2) * r * 0.8, m = y1 * 0.55; p.setAttribute('d', `M${x0} 0C${x0} ${m} ${x1} ${m} ${x1} ${y1}V${cy}H${x1 + h1}V${y1}C${x1 + h1} ${m} ${x0 + w0} ${m} ${x0 + w0} 0Z`); return; }
      const y0 = top + k * hh, y1 = cy + Math.sin(a * 1.2) * r * 0.86, x1 = cx - Math.cos(a * 1.2) * r * 0.8, m = x1 * 0.52; p.setAttribute('d', `M0 ${y0}C${m} ${y0} ${m} ${y1 - h1 / 2} ${x1} ${y1 - h1 / 2}H${cx}V${y1 + h1 / 2}H${x1}C${m} ${y1 + h1 / 2} ${m} ${y0 + hh} 0 ${y0 + hh}Z`);
    });
  }

  // ---- one standard page: thirty lines of sixty characters, and it really is one
  { const lines = ['']; for (const w of $('#norm').textContent.trim().split(/\s+/)) { const l = lines.at(-1); if ((l + ' ' + w).trim().length > 60) lines.push(w); else lines[lines.length - 1] = (l + ' ' + w).trim(); } $('#norm').textContent = lines.join('\n'); $('#norm').dataset.lines = lines.length; }

  // ---- everything that follows the scroll
  const noted = [...$$('.book'), ...$$('section[data-note]')], links = $$('.foot nav a');
  function scrolled() {
    const y = $('.drafts').getBoundingClientRect().bottom; below = y < innerHeight * 0.55; root.classList.toggle('is-below', below); if (y > 0) wake();
    for (const b of books) { const r = b.el.getBoundingClientRect(); if (r.bottom > -200 && r.top < innerHeight + 200) drawBook(b, clamp((innerHeight * 0.86 - r.top) / (innerHeight * 0.52))); }
    if (below) { const at = noted.filter((e) => e.getBoundingClientRect().top < innerHeight * 0.62).at(-1); if (at) say(at.dataset.note, 6 + noted.indexOf(at) + 1); else say('Four of the last books. One of them has no English title, and I am proud of that one.', 6); } else if (noteNo.textContent > 6) { noteAt = -1; shown = -1; wake(); }
    if ($('.end').getBoundingClientRect().top < innerHeight * 1.1) drawEnd();
    const here = ['write', 'rates', 'books', 'sentence'].find((id) => document.getElementById(id).getBoundingClientRect().top < innerHeight * 0.5); links.forEach((a) => (a.hash === `#${here}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  }
  // A title is one line, whatever its length: its size follows from the room there is.
  const fit = () => books.forEach(({ el, h }) => { h.style.fontSize = ''; const c = getComputedStyle(el), room = el.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight), most = Math.max(...$$('.t', h).map((t) => t.scrollWidth)); if (most > room) h.style.fontSize = `${(parseFloat(getComputedStyle(h).fontSize) * room) / most - 0.2}px`; });
  const all = () => { const was = root.classList.contains('is-below'); root.classList.remove('is-below'); foot.style.transition = 'none'; root.style.setProperty('--foot-px', foot.offsetHeight); size(); root.classList.toggle('is-below', was); void foot.offsetHeight; foot.style.transition = ''; now = null; widths.clear(); fit(); books.forEach((b) => drawBook(b, 1)); drawEnd(); scrolled(); wake(); };
  addEventListener('scroll', scrolled, { passive: true }); addEventListener('resize', all); still.addEventListener('change', all);
  (document.fonts?.ready || Promise.resolve()).then(() => { all(); requestAnimationFrame((t) => { last = t; frame(t); }); });
})();
