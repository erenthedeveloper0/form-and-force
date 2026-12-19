// SPDX-License-Identifier: MIT
// telegram-type: the sentence arrives the way it was thought: first the three
// or four words that carry it, set close together like a telegram, then they
// move apart to their places and the rest of the sentence rises into the gaps.
// The reader has the gist before the grammar.
//   <h2 data-ff="telegram-type">The <span data-ff-key>tide</span> goes <span data-ff-key>out</span> and the <span data-ff-key>boats</span> settle on the mud.</h2>
// Choose the key words so that they already make sense on their own. Screen
// readers get the sentence once, whole. Without motion it is the sentence.
// opts: hold (s the short version stands, 0.55), drive ("enter" | "scroll"), start ("top 72%").
export const meta = { gsap: ['ScrollTrigger'] };

export default function mount(el, o, { gsap, ScrollTrigger, tokens, late }) {
  const keys = [...el.querySelectorAll('[data-ff-key]')];
  if (keys.length < 2) throw new Error('needs 2+ [data-ff-key] words');
  if (late && el.getBoundingClientRect().top < innerHeight) return {};
  const html = el.innerHTML;
  // Every other word in a box of its own; the sentence's own spaces and line breaks stay where they are.
  const rest = [];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), texts = [];
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (!n.parentElement.closest('[data-ff-key]')) texts.push(n);
  for (const n of texts) {
    const f = document.createDocumentFragment();
    for (const part of n.data.split(/(\s+)/)) { if (!part) continue; if (/^\s+$/.test(part)) { f.append(part); continue; } const s = document.createElement('span'); s.className = 'ff-rest'; s.textContent = part; f.append(s); rest.push(s); }
    n.replaceWith(f);
  }
  keys.forEach((k) => k.classList.add('ff-key'));
  // Where the key words stand when they stand alone: side by side from the first line's start.
  const short = () => {
    gsap.set(keys, { x: 0, y: 0 });
    const h = el.getBoundingClientRect(), gap = parseFloat(getComputedStyle(el).fontSize) * 0.26, line = keys[0].getBoundingClientRect().height, first = Math.min(...[...keys, ...rest].map((n) => n.getBoundingClientRect().top));
    let x = h.left + (parseFloat(getComputedStyle(el).paddingLeft) || 0), y = first;
    return keys.map((k) => { const r = k.getBoundingClientRect(); if (x + r.width > h.right && x > h.left + 1) { x = h.left; y += line; } const to = { x: x - r.left, y: y - r.top }; x += r.width + gap; return to; });
  };
  let at = short();
  const scroll = o.drive === 'scroll';
  // Said outright: GSAP does not apply a later fromTo's start while its timeline waits, and the gist would stand among the words it leaves out.
  gsap.set(rest, { opacity: 0, y: '0.5em' });
  if (!scroll) gsap.set(keys, { opacity: 0 });
  const tl = gsap.timeline(scroll ? { scrollTrigger: { trigger: el, start: o.start || 'top 78%', end: 'top 32%', scrub: 0.4, invalidateOnRefresh: true, onRefreshInit: () => { at = short(); } } } : { paused: true, onComplete: () => finish() });
  if (!scroll) tl.fromTo(keys, { opacity: 0, x: (i) => at[i].x, y: (i) => at[i].y + tokens.distance * 0.4 }, { opacity: 1, y: (i) => at[i].y, duration: tokens.move, ease: tokens.enter, stagger: tokens.stagger });
  tl.fromTo(keys, { x: (i) => at[i].x, y: (i) => at[i].y }, { x: 0, y: 0, duration: tokens.scene, ease: tokens.travel, immediateRender: scroll }, scroll ? 0 : `>+${o.hold ?? 0.55}`);
  tl.fromTo(rest, { opacity: 0, y: '0.5em' }, { opacity: 1, y: 0, duration: tokens.move, ease: tokens.enter, stagger: { amount: Math.min(0.5, rest.length * 0.03) } }, scroll ? 0.4 : `<+${tokens.scene * 0.45}`);
  let st = null;
  const finish = () => { if (!scroll) el.innerHTML = html; };      // settled: the page's own sentence again
  if (!scroll) st = ScrollTrigger.create({ trigger: el, start: o.start || 'clamp(top 72%)', once: true, onEnter: () => { at = short(); tl.invalidate().restart(); } });
  return { destroy() { st && st.kill(); tl.scrollTrigger && tl.scrollTrigger.kill(); tl.kill(); el.innerHTML = html; } };
}
