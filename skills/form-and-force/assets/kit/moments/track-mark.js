// SPDX-License-Identifier: MIT
// track-mark: the name is drawn on tracks, columns and rows with weights, so it can take any proportion without being
// stretched: a strip across the top, a rail down the side while one reads, and on the last screen the whole wall.
//   <header data-ff="track-mark"><a href="/">Silo</a></header>                        three to seven letters, first in <body>
//   <footer data-ff-mark-end> what belongs at the end: address, links, small print </footer>      last in <body>
// The mark takes all of the last screen but the strip this footer needs at its foot. The footer gets half a screen of bare ground
// above it, over which the wall opens, so that it never covers what one is reading. Without a footer it stays a rail.
// The page leaves room for it, with the same two lengths the mark takes its measure from (set them on :root to change them):
//   main { padding-top: var(--ff-mark-high); padding-left: calc(var(--ff-mark-rail) + 2vw) }     on a phone the rail is 0
// Colours: --ff-mark-ink and --ff-mark-ground, else the page's own.
// opts: start ("strip"; "wait": it is the loader too, a wall that rises from the foot as the page arrives and then goes up to
//       be the header. Then put the one line of `opening` in <head>: kit.mjs show opening), least and most (s, for the wait, 0.9 and 6),
//       open (the space inside letters, 1), gap (between them, 1), hand (letters make room under the pointer, true),
//       letters ({"R": ["#####.", …seven rows]}: a letter of your own; # is ink, 2, 4, 6 or 10 columns).
// Nothing else on the page may be as heavy as this. No libraries. Still, it is a header, and a second drawing stands as the wall.
import { follow, needs, skip } from './loading.js';
export const meta = { runsStill: true, holds: true };

// Seven rows. A stem is two columns, and so is the space inside; what ends in a dot has its corner cut.
const A = {
  A: '.####. ###### ##..## ###### ##..## ##..## ##..##', B: '#####. ###### ##..## #####. ##..## ###### #####.', C: '.##### ###### ##.... ##.... ##.... ###### .#####', D: '#####. ###### ##..## ##..## ##..## ###### #####.',
  E: '###### ###### ##.... #####. ##.... ###### ######', F: '###### ###### ##.... #####. ##.... ##.... ##....', G: '.##### ###### ##.... ##.### ##..## ###### .#####', H: '##..## ##..## ##..## ###### ##..## ##..## ##..##',
  I: '## ## ## ## ## ## ##', J: '....## ....## ....## ....## ##..## ###### .####.', K: '##..## ##..## ##..## #####. ##..## ##..## ##..##', L: '##.... ##.... ##.... ##.... ##.... ###### ######',
  M: '#########. ########## ##..##..## ##..##..## ##..##..## ##..##..## ##..##..##', N: '#####. ###### ##..## ##..## ##..## ##..## ##..##', O: '.####. ###### ##..## ##..## ##..## ###### .####.', P: '#####. ###### ##..## ###### #####. ##.... ##....',
  Q: '.####. ###### ##..## ##..## ##.### ###### .#####', R: '#####. ###### ##..## #####. ##..## ##..## ##..##', S: '.##### ###### ##.... .####. ....## ###### #####.', T: '###### ###### ..##.. ..##.. ..##.. ..##.. ..##..',
  U: '##..## ##..## ##..## ##..## ##..## ###### .####.', V: '##..## ##..## ##..## ##..## ##..## #####. ####..', W: '##..##..## ##..##..## ##..##..## ##..##..## ##..##..## ########## .########.', X: '##..## ##..## ##..## .####. ##..## ##..## ##..##',
  Y: '##..## ##..## ##..## .##### ....## ###### #####.', Z: '###### ###### ....## .####. ##.... ###### ######', 0: '###### ###### ##..## ##..## ##..## ###### ######', 1: '#### #### ..## ..## ..## ..## ..##',
  2: '#####. ###### ....## .####. ##.... ###### ######', 3: '#####. ###### ....## .##### ....## ###### #####.', 4: '##..## ##..## ##..## ###### ....## ....## ....##', 5: '###### ###### ##.... #####. ....## ###### #####.',
  6: '.##### ###### ##.... #####. ##..## ###### .####.', 7: '###### ###### ....## ....## ....## ....## ....##', 8: '.####. ###### ##..## .####. ##..## ###### .####.', 9: '.####. ###### ##..## .##### ....## ###### #####.',
  '&': '.####... ##..##.. ##..##.. .####.## ##..##.. ######## .####.##', '.': '.. .. .. .. .. ## ##', '-': '.... .... .... #### .... .... ....', '+': '...... ..##.. ..##.. ###### ..##.. ..##.. ......',
};
const STRIP = [1.25, 1.5, 0.7, 0.75, 0.7, 1.5, 1.25], WALL = [0.75, 2.95, 0.33, 0.36, 0.33, 2.95, 0.75];     // the rows of a strip, and of a wall: the bars take the height, a cut corner stays a corner

// The columns of a word with their weights, and its ink as runs [from column, to column, row].
export function tracks(word, { letters = {}, open = 1, gap = 1 } = {}) {
  const cols = [], cells = [], chars = [...word.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()];
  chars.forEach((ch, k) => {
    if (/\s/.test(ch)) { cols.push(1.1); return; }
    const rows = letters[ch] || (A[ch] || '').split(' ');
    if (rows.length !== 7) throw new Error(`no letter for "${ch}": hand it in with "letters"`);
    const wide = rows[0].length, first = cols.length;
    // A column that is ink at the top or at the foot of most rows belongs to a stem, one that is mostly empty to a counter.
    for (let c = 0; c < wide; c++) { const pair = c >> 1, inside = wide > 4 && pair % 2 === 1; cols.push(inside ? 0.5 * open : wide === 2 ? 0.5 : (c % 2) === (pair ? 1 : 0) ? 0.46 : 0.54); }
    rows.forEach((row, r) => { for (const m of row.matchAll(/#+/g)) cells.push([first + m.index, first + m.index + m[0].length, r]); });
    if (k < chars.length - 1 && !/\s/.test(chars[k + 1])) cols.push(0.3 * gap);
  });
  return { cols, cells };
}
// Where the tracks end, in whole pixels: two letters that share an edge share it exactly, and no seam is grey.
export const edges = (weights, size) => { const all = weights.reduce((a, b) => a + b, 0); let o = 0; return [0, ...weights.map((v) => Math.round(((o += v) / all) * size))]; };

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, sine = (t) => 0.5 - Math.cos(Math.PI * t) / 2, expo = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 2 ** (20 * t - 10) / 2 : (2 - 2 ** (10 - 20 * t)) / 2);
const SVG = 'http://www.w3.org/2000/svg';

export default async function mount(el, o, { tokens, still, gone }) {
  const link = el.querySelector('a') || el, word = (o.word || link.textContent).trim(), { cols, cells } = tracks(word, o), root = document.documentElement, end = document.querySelector('[data-ff-mark-end]');
  const svg = document.createElementNS(SVG, 'svg'), path = svg.appendChild(document.createElementNS(SVG, 'path')); svg.setAttribute('aria-hidden', 'true'); path.setAttribute('fill', 'currentColor'); link.append(svg); el.classList.add('is-live');
  const ink = (w, h, wall, { bump = null, rise = 1 } = {}) => {
    const rows = STRIP.map((v, i) => mix(v, WALL[i], wall)), tall = h * rise, X = edges(bump ? cols.map(bump) : cols, w), Y = edges(rows, tall).map((v) => v + Math.round(h - tall));
    return cells.map(([a, b, r]) => (X[b] > X[a] && Y[r + 1] > Y[r] ? `M${X[a]} ${Y[r]}H${X[b]}V${Y[r + 1]}H${X[a]}z` : '')).join('');
  };
  let twin = null, raf = 0, then = 0, last = '', G = null;
  // What the page set aside for it, read from the host's own resting style; and how much of the last screen its footer needs.
  const measure = () => {
    el.style.width = el.style.height = ''; const W = root.clientWidth, H = innerHeight, bar = el.offsetHeight, rail = parseFloat(getComputedStyle(el).minWidth) || 0; let foot = 0;
    if (end) { const kids = [...end.children].filter((n) => n !== twin && n.getClientRects().length).map((n) => n.getBoundingClientRect()), cs = getComputedStyle(end); if (kids.length) foot = Math.max(...kids.map((r) => r.bottom)) - Math.min(...kids.map((r) => r.top)) + parseFloat(cs.paddingBottom) + parseFloat(cs.paddingTop); }
    G = { W, H, bar, rail, foot: Math.min(foot, H * 0.6), from: rail ? H * 0.25 : bar }; last = '';
  };
  if (still) {      // a header that scrolls away with the page, and a wall that stands where it ends
    el.classList.add('is-still'); const draw = () => { measure(); path.setAttribute('d', ink(G.W, G.bar, 0)); if (twin) twin.firstChild.setAttribute('d', ink(G.W, twin.getBoundingClientRect().height, 1)); };
    if (end) { twin = svg.cloneNode(true); twin.classList.add('ff-tm-wall'); end.prepend(twin); }
    draw(); addEventListener('resize', draw);
    return { destroy() { removeEventListener('resize', draw); svg.remove(); twin && twin.remove(); el.classList.remove('is-live', 'is-still'); } };
  }

  const S = { w: 0, h: 0, e: 0, cover: 0, rise: 1, amt: 0, want: 0, px: 0 };
  // The box for any place in the page. It gives up its width first, to the rail's; then it grows down. So it is always either
  // inside the strip or inside the rail, and never over something one is reading.
  const target = () => {
    const y = scrollY, top = end ? end.getBoundingClientRect().top : Infinity, open = end ? clamp((G.from - top) / Math.max(1, G.from + end.offsetHeight - G.H)) : 0, a = G.rail ? clamp(y / (G.H * 0.8)) : 0, b = G.rail ? clamp((y - G.H * 0.8) / (G.H * 0.4)) : 0, free = Math.min(G.H, top + Math.max(end ? end.offsetHeight : 0, G.H) - G.foot);
    const w = mix(G.W, G.rail || G.W, a), h = mix(G.bar, G.H, b);
    return open > 0 ? { w: mix(w, G.W, sine(open)), h: mix(G.rail ? G.H : G.bar, G.H, G.rail ? 1 : sine(open)) - Math.max(0, G.H - free), e: sine(open) } : { w, h, e: 0 };
  };
  const paint = (now) => {
    raf = 0; const t = target(), k = then ? 1 - Math.exp(-Math.min(50, now - then) / 34) : 1; then = now;
    for (const n of ['w', 'h', 'e']) S[n] = Math.abs(t[n] - S[n]) < (n === 'e' ? 0.002 : 0.6) ? t[n] : mix(S[n], t[n], k);
    S.amt = Math.abs(S.want - S.amt) < 0.004 ? S.want : mix(S.amt, S.want, 1 - Math.exp(-Math.min(50, now - (S.then || now)) / 110)); S.then = now;
    const c = S.cover, w = Math.round(mix(S.w, G.W, c)), h = Math.round(mix(S.h, G.H, c)), at = edges(cols, w), bump = S.amt > 0.01 && w > G.W * 0.4 ? (v, i) => v * (1 + 1.4 * S.amt * Math.exp(-((((at[i] + at[i + 1]) / 2 - S.px) / (0.14 * w)) ** 2))) : null, d = ink(w, h, Math.max(S.e, c), { bump, rise: S.rise });
    if (d !== last) { last = d; el.style.width = `${w}px`; el.style.height = `${h}px`; path.setAttribute('d', d); }
    el.classList.toggle('is-wall', S.e > 0.98); el.classList.toggle('is-rail', !!G.rail && S.w < G.W * 0.5 && S.e < 0.5);
    if (S.w !== t.w || S.h !== t.h || S.e !== t.e || S.amt !== S.want || S.busy) go(); else { then = 0; S.then = 0; }
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(paint); };
  const again = () => { measure(); then = 0; go(); }, over = (e) => { if (e.pointerType !== 'mouse') return; S.px = e.clientX - el.getBoundingClientRect().left; S.want = 1; go(); }, out = () => { S.want = 0; go(); };
  if (end) end.style.minHeight = '155svh'; measure(); const ro = end && new ResizeObserver(again); ro && ro.observe(end);
  addEventListener('scroll', go, { passive: true }); addEventListener('resize', again); if (o.hand !== false) { el.addEventListener('pointermove', over); el.addEventListener('pointerleave', out); }
  const run = (from, to, s, fn) => new Promise((done) => { const t0 = performance.now(), step = (now) => { const k = clamp((now - t0) / (s * 1000)); fn(mix(from, to, expo(k))); go(); if (k < 1 && !gone()) requestAnimationFrame(step); else done(); }; requestAnimationFrame(step); });
  const drop = () => root.classList.remove('ff-opening');
  if (o.start === 'wait' && !skip(o)) {
    S.cover = 1; S.rise = 0.004; S.busy = true; paint(performance.now()); root.classList.add('ff-opening', 'ff-opening-live');
    let shown = 0;
    const hurry = await follow(needs(el), { least: o.least ?? 0.9, most: o.most ?? 6, stop: gone, tell: (v) => { shown = v; S.rise = Math.max(0.004, sine(v)); } });
    if (!gone()) { S.rise = shown ? 1 : S.rise; drop(); document.dispatchEvent(new CustomEvent('ff:open')); run(1, 0, tokens.scene * (hurry ? 0.7 : 1.15), (v) => { S.cover = v; }).then(() => { S.busy = false; root.classList.remove('ff-opening-live'); document.dispatchEvent(new CustomEvent('ff:opened')); }); }
  } else { drop(); then = 0; paint(performance.now()); }
  return { destroy() { cancelAnimationFrame(raf); ro && ro.disconnect(); removeEventListener('scroll', go); removeEventListener('resize', again); el.removeEventListener('pointermove', over); el.removeEventListener('pointerleave', out); svg.remove(); if (end) end.style.minHeight = ''; el.classList.remove('is-live', 'is-wall', 'is-rail'); el.style.width = el.style.height = ''; root.classList.remove('ff-opening', 'ff-opening-live'); } };
}
