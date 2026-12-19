// SPDX-License-Identifier: MIT
// compare: two pictures of the same thing (before and after, plan and built,
// raw and graded) in one frame, divided by a line the reader moves. A real
// range input carries the value, so arrows, Home and End work and a screen
// reader hears the position; pointer and touch drag anywhere on the frame,
// and vertical swipes still scroll the page. Without script both pictures
// stand side by side with their captions.
//   <figure data-ff="compare" data-ff-opts='{"before":"Survey, 2019","after":"Restored, 2025"}'>
//     <img src="before.jpg" alt="…"> <img src="after.jpg" alt="…">
//     <figcaption>…</figcaption>
//   </figure>
// opts: start (percent, 50), before / after (the two labels), label (the input's
//       name, "Compare the two pictures"), hint (true: on first view the line
//       moves a little once, so the frame reads as something to move).
export const meta = { gsap: ['ScrollTrigger'], runsStill: true };

export default function mount(el, o, { gsap, ScrollTrigger, tokens, still }) {
  const imgs = [...el.querySelectorAll(':scope > img, :scope > picture')];
  if (imgs.length !== 2) throw new Error('needs exactly two pictures as direct children');
  const made = [];
  const add = (tag, cls, parent = el) => { const n = document.createElement(tag); n.className = cls; parent.append(n); made.push(n); return n; };
  el.classList.add('is-live');
  const stage = add('div', 'ff-compare-stage');
  el.insertBefore(stage, imgs[0]);
  imgs.forEach((i) => stage.append(i));
  const line = add('div', 'ff-compare-line', stage);
  line.setAttribute('aria-hidden', 'true');
  for (const [k, text] of [['before', o.before], ['after', o.after]]) if (text) {
    const tag = add('span', `ff-compare-tag ff-compare-${k}`, stage);
    tag.textContent = text;
    tag.setAttribute('aria-hidden', 'true');
  }
  const range = add('input', 'ff-compare-range', stage);
  Object.assign(range, { type: 'range', min: 0, max: 100, step: 0.5 });
  range.setAttribute('aria-label', o.label || 'Compare the two pictures');
  const set = (v) => {
    const p = Math.max(0, Math.min(100, +v));
    el.style.setProperty('--ff-cut', `${p}%`);
    range.value = String(p);
    range.setAttribute('aria-valuetext', `${Math.round(p)}% ${o.before || 'before'}, ${Math.round(100 - p)}% ${o.after || 'after'}`);
  };
  set(o.start ?? 50);
  const onInput = () => set(range.value);
  range.addEventListener('input', onInput);
  let drag = null;
  const at = (e) => { const r = stage.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 100; };
  const down = (e) => { if (e.button > 0) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, on: e.pointerType === 'mouse' }; if (drag.on) { stage.setPointerCapture(e.pointerId); set(at(e)); } };
  const move = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.on) {   // touch and pen: only a sideways drag takes the line; an upward one scrolls the page
      if (Math.abs(e.clientX - drag.x) < 8) return;
      if (Math.abs(e.clientY - drag.y) > Math.abs(e.clientX - drag.x)) { drag = null; return; }
      drag.on = true; stage.setPointerCapture(e.pointerId);
    }
    set(at(e));
  };
  const up = () => { drag = null; };
  const noGhost = (e) => e.preventDefault();   // a native image drag would cancel the pointer
  stage.addEventListener('dragstart', noGhost);
  stage.addEventListener('pointerdown', down);
  stage.addEventListener('pointermove', move);
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
  let hint = null;
  if (!still && o.hint !== false) {
    const start = +range.value, v = { p: start };
    hint = ScrollTrigger.create({
      trigger: el, start: 'clamp(top 70%)', once: true,
      onEnter: () => gsap.timeline({ onUpdate: () => set(v.p) })
        .to(v, { p: start - 14, duration: tokens.move * 1.4, ease: tokens.travel })
        .to(v, { p: start, duration: tokens.move * 1.6, ease: tokens.travel }),
    });
  }
  return {
    destroy() {
      if (hint) hint.kill();
      range.removeEventListener('input', onInput);
      stage.removeEventListener('pointerdown', down);
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerup', up);
      stage.removeEventListener('pointercancel', up);
      stage.removeEventListener('dragstart', noGhost);
      imgs.forEach((i) => el.insertBefore(i, stage));
      made.forEach((n) => n.remove());
      el.classList.remove('is-live');
      el.style.removeProperty('--ff-cut');
    },
  };
}
