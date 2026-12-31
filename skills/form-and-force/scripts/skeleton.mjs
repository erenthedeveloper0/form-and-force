// SPDX-License-Identifier: MIT
// How the screens of a page are built, with everything taken away that makes them look different: no colour, no subject, no
// words. Two pages with other pictures and the same skeleton are the same page to a visitor who has seen many. look.mjs prints
// it, so that a page is not only checked for what is broken in it, but read for what is usual in it. No command of its own.

const near = (a, b, d) => Math.abs(a - b) <= d;
// What is on the screen of a picture that is larger than it, in percent of the screen.
// A picture that is only just coming in at the foot of the screen, or has all but left at its head, belongs to the next one.
const passing = (m) => m.sh < 18 && (m.y < 0 || m.y + m.h > 100);
const seen = (m) => { const l = Math.max(0, m.x), r = Math.min(100, m.x + m.w), t = Math.max(0, m.y), b = Math.min(100, m.y + m.h); return { ...m, l, t, sw: Math.max(0, r - l), sh: Math.max(0, b - t) }; };

// Equal pictures are a row when they stand beside each other: layers of one thing have the same size and the same place.
// One frame of capture.mjs (type and media in shares of the screen) as { ground, words, side, key }.
export function skeletonOf(frame) {
  const media = frame.media.map(seen).filter((m) => m.sw > 4 && m.sh > 4 && !passing(m)), big = media[0] && media.reduce((a, m) => (m.sw * m.sh > a.sw * a.sh ? m : a)), rows = media.map((m) => media.filter((k) => near(k.w, m.w, 1.5) && near(k.y, m.y, 2) && k.w > 10 && k.w < 45).filter((k, i, a) => a.findIndex((o) => near(o.x, k.x, k.w / 2)) === i)).sort((a, b) => b.length - a.length)[0] || [];
  const what = big && /canvas|svg/.test(big.what) ? 'a drawing' : 'a picture', ground = !big ? 'no picture' : big.sw >= 90 && big.sh >= 80 ? `${what} to the edges` : rows.length > 2 ? `${rows.length} equal pictures in a row` : big.sw >= 90 ? `${what} across` : big.sw >= 28 && big.sw <= 70 && big.sh > 35 ? `${what} beside` : media.length > 3 ? 'pictures scattered' : 'a small picture';
  const line = frame.type.filter((t) => t.text.length > 1)[0], size = !line ? '' : line.vw >= 9 ? 'giant words' : line.vw >= 3 ? 'large words' : 'small words';
  const side = !line || !size || size === 'small words' ? '' : line.align === 'center' || (near(line.x + line.w / 2, 50, 4) && line.x > 12) ? 'in the middle' : line.x > 42 ? 'at the right' : 'at the left';
  return { ground, words: size, side, key: [ground.replace(/^\d+ /, ''), size, side].join('|') };
}
export const inWords = (s) => [s.ground, [s.words, s.side].filter(Boolean).join(' ')].filter(Boolean).join(', ');

// Read once at the top of the page: is the way round it a name at the left and a few plain links at the right? Runs in the page.
export const WAY_ROUND = () => {
  const W = innerWidth, on = [...document.querySelectorAll('a,button')].map((e) => ({ e, r: e.getBoundingClientRect(), c: getComputedStyle(e) })).filter(({ r, c }) => r.width > 4 && r.height > 4 && r.top >= 0 && r.bottom < 130 && r.left >= 0 && r.right <= W + 1 && c.visibility !== 'hidden' && +c.opacity > 0.1);
  const links = on.filter(({ r, e }) => r.left > W * 0.5 && (e.innerText || '').trim()), name = [...document.querySelectorAll('body *')].some((e) => { const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || /^(svg|img)$/i.test(e.tagName), r = e.getBoundingClientRect(); return own && r.top >= 0 && r.top < 90 && r.height < 90 && r.width > 8 && r.left < W * 0.2 && r.width < W * 0.3; });
  const level = links.length > 1 && links.every(({ r }) => Math.abs(r.top + r.height / 2 - links[0].r.top - links[0].r.height / 2) < 12);
  return name && level && links.length < 9 ? links.length : 0;
};

// Four screens or more that are one stamp: the same ground, the same frame, and only the words or one small thing in it change.
// Blind judges marked a page down for it ("the composition hardly changes over six screens"). The line was drawn on thirteen pages:
// it finds such a stretch in two, and in none of the five that were liked best. Three screens are not asked about, because a page
// that is being cut open looks like that on the way.
const ALIKE = 22, SCREENS = 4;
const apart = (a, b) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;
export function sameAgain(stamps, frames = []) {
  const runs = [], n = (i) => frames[i]?.n ?? i + 1;
  for (let i = 0; i < stamps.length; i++) { let j = i; while (j + 1 < stamps.length && apart(stamps[i], stamps[j + 1]) < ALIKE) j++; if (j - i + 1 >= SCREENS) { runs.push(`${n(i)} to ${n(j)}`); i = j; } }
  return runs.length ? [`screens ${runs.join(' and ')} are one picture to somebody who scrolls past: the same ground, the same frame, and only the words or a small thing in it change. What is there to *see* on the last of them that was not on the first? Let what changes take the whole screen, give each its own event, or make one screen of them.`] : [];
}

// The page as a list of skeletons, and what is usual in it. `way` is what WAY_ROUND found.
export function readSkeleton(frames, way = 0) {
  const all = frames.map(skeletonOf), asks = [], first = all[0];
  if (first && way && /to the edges/.test(first.ground) && first.words && first.words !== 'small words') asks.push(`the first screen has the commonest form there is: the name at the left, ${way} plain links at the right, ${first.words} over ${first.ground.replace(' to the edges', '')}. Its subject may be new, its form is not. What about the way this page *works* belongs only to it: how one gets round, what the scroll does, what answers the first touch?`);
  // Orders, questions, prices, terms: the facts a visitor needs, in columns on a plain ground, on a page that has a world everywhere
  // else. Judges who marked two shops blind named that screen among the weakest in five comments of eight.
  const plain = frames.map((f, i) => ({ n: f.n ?? i + 1, bare: i > 0 && all[i].ground === 'no picture' && all[i].words !== 'giant words' && f.type.filter((t) => t.vw < 1.9 && t.text.length > 24).length > 1 })).filter((x) => x.bare).map((x) => x.n);
  if (plain.length && plain.length <= frames.length * 0.4) asks.push(`screen${plain.length > 1 ? 's' : ''} ${plain.join(', ')}: words in small type on a plain ground, on a page that shows something everywhere else. Here the facts are told outside the idea, and here a jury marks such a page down first. What would the idea do with exactly these facts: order them, weigh them, answer them one by one? Or can they be three lines beside something that is there already?`);
  return { list: all.map(inWords), asks };
}
