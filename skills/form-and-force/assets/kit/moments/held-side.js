// SPDX-License-Identifier: MIT
// held-side: one side stays and says the claim, the other runs past with what supports it, and the held side changes one
// thing as each part goes by: a word, a figure, a picture. The page scrolls at its own speed; nothing is pinned by script.
//   <section data-ff="held-side">
//     <div data-ff-held><h2>We were wrong about <span data-ff-turn>the roof</span></h2></div>
//     <div data-ff-runs><article data-ff-says="the roof">…</article><article data-ff-says="the light">…</article></div>
//   </section>
// Anything in the held side with [data-ff-shown] children shows the child that belongs to the part being read.
// opts: line (where on the screen a part counts as being read, 0.5). Sets --ff-at (0 to 1 through all parts) on the host.
// The words before the change are the first article's, so without script the claim is whole.
// Reimplemented from the method of taste-skill (https://github.com/Leonxlnx/taste-skill @ bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb,
// skills/taste-skill/assets/motion/parts/step-rail/part.js), Copyright (c) 2026 Leonxlnx, MIT: licenses/taste-skill.txt.
// Changed: written again for words, figures and drawings as well as pictures; no pin and no library.
export const meta = { gsap: [], runsStill: true };

export default function mount(el, o) {
  const held = el.querySelector('[data-ff-held]'), parts = [...el.querySelectorAll('[data-ff-runs] > *')];
  if (!held || parts.length < 2) throw new Error('needs [data-ff-held] and at least two parts in [data-ff-runs]');
  const turn = held.querySelector('[data-ff-turn]'), sets = [...held.querySelectorAll('[data-ff-shown]')], was = turn && turn.innerHTML, says = parts.map((p) => p.dataset.ffSays || '');
  let words = [];
  if (turn) {   // every word stands in the same cell, so the line keeps its length and nothing beside it moves
    const read = document.createElement('span'); read.className = 'ff-said'; read.textContent = says[0]; turn.replaceChildren(read);
    words = says.map((t) => { const s = document.createElement('span'); s.textContent = t; s.setAttribute('aria-hidden', 'true'); turn.append(s); return s; });
  }
  let at = -1, due = 0;
  const show = (i) => {
    if (i === at) return; at = i;
    words.forEach((w, k) => { w.classList.toggle('is-on', k === i); w.classList.toggle('is-past', k < i); });
    sets.forEach((s) => [...s.children].forEach((c, k) => c.classList.toggle('is-on', k === Math.min(i, s.children.length - 1))));
    parts.forEach((p, k) => { p.classList.toggle('is-read', k === i); });
    el.dispatchEvent(new CustomEvent('ff:part', { detail: { index: i } }));
  };
  const read = () => {
    due = 0; const y = innerHeight * (o.line ?? 0.5), r = parts.map((p) => p.getBoundingClientRect());
    let i = 0; r.forEach((b, k) => { if (b.top <= y) i = k; }); show(i);
    el.style.setProperty('--ff-at', Math.max(0, Math.min(1, (y - r[0].top) / Math.max(1, r[r.length - 1].bottom - r[0].top))).toFixed(4));
  };
  const ask = () => { due ||= requestAnimationFrame(read); };
  let on = false; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting === on) return; on = e.isIntersecting; if (on) { addEventListener('scroll', ask, { passive: true }); ask(); } else removeEventListener('scroll', ask); }, { rootMargin: '20%' });
  io.observe(el); addEventListener('resize', ask); el.classList.add('is-live'); read();
  return { destroy() { io.disconnect(); cancelAnimationFrame(due); removeEventListener('scroll', ask); removeEventListener('resize', ask); if (turn) turn.innerHTML = was; [...parts, ...sets.flatMap((s) => [...s.children])].forEach((n) => n.classList.remove('is-read', 'is-on')); el.classList.remove('is-live'); el.style.removeProperty('--ff-at'); } };
}
