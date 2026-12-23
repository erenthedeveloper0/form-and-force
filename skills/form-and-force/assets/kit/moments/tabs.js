// SPDX-License-Identifier: MIT
// tabs: several panels in one place, and the names that change them (press quotes, views of a product, frames of a
// morning). The names are links to their panels, so without script they jump; with it they become a tab list, every
// panel shares one cell and the section never changes height. Arrows follow the direction the names really run in.
//   <div data-ff="tabs">
//     <nav data-ff-choices aria-label="Who said it"><a href="#one">Name</a> <a href="#two">Name</a></nav>
//     <div data-ff-panels><section id="one">…</section><section id="two">…</section></div>
//   </div>
// opts: open (which one stands first, 0). It never moves by itself: a reader who is reading does not lose the panel.
// Sends "ff:tab" ({ index, panel }) so that a drawing or a surface can answer.
// Ported from taste-skill (https://github.com/Leonxlnx/taste-skill @ bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb,
// skills/taste-skill/assets/motion/parts/feature-tabs/part.js), Copyright (c) 2026 Leonxlnx, MIT: licenses/taste-skill.txt.
// Changed: links instead of buttons, the timer and its progress bar taken out, any panel and not only figures,
// arrows by direction, addresses that open a panel, a destroy.
export const meta = { gsap: [], runsStill: true };

export default function mount(el, o) {
  const list = el.querySelector('[data-ff-choices]'), names = list ? [...list.querySelectorAll('a[href^="#"]')] : [];
  const panels = names.map((a) => el.querySelector(`#${CSS.escape(decodeURIComponent(a.hash.slice(1)))}`));
  if (names.length < 2 || panels.some((p) => !p)) throw new Error('needs [data-ff-choices] with a link to each panel');
  const kept = [list, ...names, ...panels].map((n) => [n, ['role', 'aria-selected', 'aria-controls', 'aria-labelledby', 'aria-orientation', 'tabindex', 'id'].map((k) => [k, n.getAttribute(k)])]);
  let at = -1;
  const show = (i, focus) => {
    if (i !== at) {
      at = i;
      names.forEach((a, k) => { a.setAttribute('aria-selected', String(k === i)); a.tabIndex = k === i ? 0 : -1; });
      panels.forEach((p, k) => { p.classList.toggle('is-open', k === i); p.inert = k !== i; });
      el.style.setProperty('--ff-tab', i);
      el.dispatchEvent(new CustomEvent('ff:tab', { bubbles: true, detail: { index: i, panel: panels[i] } }));
    }
    if (focus) names[i].focus({ preventScroll: true });
  };
  list.setAttribute('role', 'tablist');
  names.forEach((a, i) => {
    a.id ||= `${panels[i].id}-tab`;
    a.setAttribute('role', 'tab'); a.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('role', 'tabpanel'); panels[i].setAttribute('aria-labelledby', a.id);
  });
  const upright = () => { const [a, b] = names.map((n) => n.getBoundingClientRect()); return b.top >= a.bottom - 2 && Math.abs(b.left - a.left) < a.width; };
  const turn = () => list.setAttribute('aria-orientation', upright() ? 'vertical' : 'horizontal');
  const click = (e) => { const i = names.indexOf(e.target.closest('a')); if (i < 0 || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); show(i); };
  const key = (e) => {
    const i = names.indexOf(e.target.closest('a')), n = names.length, rtl = getComputedStyle(list).direction === 'rtl' ? -1 : 1; if (i < 0) return;
    const step = (upright() ? { ArrowDown: 1, ArrowUp: -1 } : { ArrowRight: rtl, ArrowLeft: -rtl })[e.key], next = step ? (i + step + n) % n : { Home: 0, End: n - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault(); show(next, true);
  };
  const address = () => { const i = panels.findIndex((p) => `#${p.id}` === decodeURIComponent(location.hash)); if (i >= 0) show(i); };
  list.addEventListener('click', click); list.addEventListener('keydown', key); addEventListener('hashchange', address);
  const ro = new ResizeObserver(turn); ro.observe(list);
  el.classList.add('is-setting', 'is-live'); show(Math.max(0, Math.min(names.length - 1, o.open || 0))); address();
  void el.offsetWidth; el.classList.remove('is-setting');   // the panels take their one cell at once; only a change fades
  return {
    show,
    destroy() {
      ro.disconnect(); list.removeEventListener('click', click); list.removeEventListener('keydown', key); removeEventListener('hashchange', address);
      panels.forEach((p) => { p.inert = false; p.classList.remove('is-open'); });
      for (const [n, attrs] of kept) for (const [k, v] of attrs) if (v === null) n.removeAttribute(k); else n.setAttribute(k, v);
      el.classList.remove('is-live'); el.style.removeProperty('--ff-tab');
    },
  };
}
