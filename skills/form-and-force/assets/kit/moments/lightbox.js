// SPDX-License-Identifier: MIT
// lightbox: a picture opens large out of its own place in the page and goes back there. The links go to the large files,
// so without script they simply open; with it the next and the last are one key away, and the words under a picture come
// along. A native dialog keeps the focus.
//   <div data-ff="lightbox"><a href="one-2400.jpg"><img src="one-800.jpg" alt="…"></a> <a href="two-2400.jpg">…</a></div>
// The words come from the figure's figcaption, else from data-ff-words on the link. opts: say { close: "Close",
//       next: "Next picture", last: "Previous picture", of: "{i} of {n}" }.
// Ported from taste-skill (https://github.com/Leonxlnx/taste-skill @ bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb,
// skills/taste-skill/assets/motion/parts/lightbox/part.js), Copyright (c) 2026 Leonxlnx, MIT: licenses/taste-skill.txt.
// Changed: a set and not one picture, keys and swipes, captions, the large file loads behind the small one, the kit's own
// durations, the way back goes to whichever picture is open, a destroy.
export const meta = { gsap: [], runsStill: true };

export default function mount(el, o, { tokens, still }) {
  const links = [...el.querySelectorAll('a[href]')].filter((a) => a.querySelector('img'));
  if (!links.length) throw new Error('needs links around pictures');
  const say = { close: 'Close', next: 'Next picture', last: 'Previous picture', of: '{i} of {n}', ...(o.say || {}) };
  const box = document.createElement('dialog'), pic = document.createElement('img'), words = document.createElement('p'), bar = document.createElement('div'), count = document.createElement('span');
  const button = (t, cls) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = t; bar.append(b); return b; };
  box.className = 'ff-lightbox'; words.className = 'ff-lightbox-words'; bar.className = 'ff-lightbox-bar'; count.setAttribute('aria-live', 'polite');
  const last = button(say.last, 'ff-last'), next = button(say.next, 'ff-next'), shut = button(say.close, 'ff-shut');
  bar.prepend(count); box.append(pic, words, bar); document.body.append(box);
  if (links.length < 2) { last.remove(); next.remove(); count.remove(); }
  let at = 0, busy = false, anim = null, x0 = null;
  const small = () => links[at].querySelector('img');
  const fill = (i) => {
    at = (i + links.length) % links.length;
    const s = small(), a = links[at], fig = a.closest('figure'), cap = fig && fig.querySelector('figcaption');
    pic.src = s.currentSrc || s.src; pic.alt = s.alt; pic.width = s.naturalWidth || 1600; pic.height = s.naturalHeight || 1000;
    words.textContent = a.dataset.ffWords || (cap ? cap.textContent.trim() : ''); count.textContent = say.of.replace('{i}', at + 1).replace('{n}', links.length);
    box.setAttribute('aria-label', s.alt || words.textContent || say.of);
    const big = new Image(), mine = at; big.src = a.href; big.decode().then(() => { if (mine === at) pic.src = big.src; }, () => {});
  };
  const fly = (back) => {
    if (still) return Promise.resolve();
    const a = small().getBoundingClientRect(), b = pic.getBoundingClientRect(); if (!a.width || !b.width) return Promise.resolve();
    const s = Math.max(a.width / b.width, a.height / b.height), cx = Math.max(0, (b.width * s - a.width) / 2 / s), cy = Math.max(0, (b.height * s - a.height) / 2 / s);   // the crop travels with it: nothing is squeezed
    const from = { transform: `translate(${a.x + a.width / 2 - b.x - b.width / 2}px, ${a.y + a.height / 2 - b.y - b.height / 2}px) scale(${s})`, clipPath: `inset(${cy}px ${cx}px)` };
    anim = pic.animate([from, { transform: 'none', clipPath: 'inset(0px 0px)' }], { duration: tokens.move * (back ? 700 : 1000), easing: 'cubic-bezier(.3,0,.1,1)', direction: back ? 'reverse' : 'normal' });
    return anim.finished.catch(() => {});
  };
  const open = (e) => {
    const i = links.indexOf(e.target.closest('a')); if (i < 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); fill(i); box.showModal(); box.classList.add('is-open'); small().style.visibility = 'hidden'; fly(false);
  };
  const close = async () => {
    if (busy || !box.open) return; busy = true;
    links.forEach((a) => { a.querySelector('img').style.visibility = ''; });
    const r = small().getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) small().scrollIntoView({ block: 'center', behavior: 'instant' });
    box.classList.remove('is-open'); small().style.visibility = 'hidden'; await fly(true); small().style.visibility = ''; box.close(); links[at].focus({ preventScroll: true }); busy = false;
  };
  const go = (d) => { if (links.length < 2 || busy) return; small().style.visibility = ''; fill(at + d); small().style.visibility = 'hidden'; if (!still) pic.animate([{ opacity: 0, transform: `translateX(${d * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: tokens.quick * 1000, easing: 'ease-out' }); };
  const key = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); go(d); } };
  const cancel = (e) => { e.preventDefault(); close(); }, outside = (e) => { if (e.target === box) close(); };
  const down = (e) => { x0 = e.pointerType === 'mouse' ? null : e.clientX; }, up = (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 48) go(e.clientX < x0 ? 1 : -1); x0 = null; };
  const forth = () => go(1), back = () => go(-1);
  el.addEventListener('click', open); box.addEventListener('keydown', key); box.addEventListener('cancel', cancel); box.addEventListener('click', outside);
  next.addEventListener('click', forth); last.addEventListener('click', back); shut.addEventListener('click', close); pic.addEventListener('pointerdown', down); pic.addEventListener('pointerup', up);
  return { destroy() { anim?.cancel(); el.removeEventListener('click', open); if (box.open) box.close(); box.remove(); links.forEach((a) => { a.querySelector('img').style.visibility = ''; }); } };
}
