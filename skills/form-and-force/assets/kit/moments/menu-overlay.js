// SPDX-License-Identifier: MIT
// menu-overlay: navigation that opens as a panel over the whole screen, its
// links arriving one after another, and closes back into its button. It is a
// real disclosure: aria-expanded on the button, focus moves into the panel and
// stays there, Escape closes and returns focus, the page behind is inert.
// Without the script the list is an ordinary visible list of links.
//   <nav data-ff="menu-overlay" aria-label="Main">
//     <button type="button" data-ff-menu-toggle>Menu</button>
//     <div data-ff-menu-panel><ul><li><a href="#work">Work</a></li> … </ul> <p>…</p></div>
//   </nav>
// opts: from (top|right|circle, "top"), close (text for the button while open, unchanged if absent).
// Under reduced motion it opens and closes at once; it works the same on touch.
export const meta = { gsap: [], runsStill: true };

const SHUT = { top: 'inset(0% 0% 100% 0%)', right: 'inset(0% 0% 0% 100%)' };
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

export default function mount(el, o, { gsap, tokens, still }) {
  const toggle = el.querySelector('[data-ff-menu-toggle]');
  const panel = el.querySelector('[data-ff-menu-panel]');
  if (!toggle || !panel) throw new Error('needs [data-ff-menu-toggle] and [data-ff-menu-panel]');
  if (!panel.id) panel.id = `ff-menu-${Math.random().toString(36).slice(2, 8)}`;
  const openText = toggle.textContent;
  toggle.setAttribute('aria-controls', panel.id);
  toggle.setAttribute('aria-expanded', 'false');
  el.classList.add('ff-menu');
  panel.classList.add('ff-menu-panel');
  panel.hidden = true;
  const items = [...panel.querySelectorAll('li, [data-ff-menu-item]')];
  const root = document.documentElement;
  let open = false, tl = null, outside = [];

  // Everything beside the nav, at every level up to the body, goes inert while the panel is open
  // (an app keeps its whole page in one root element, so the body's own children are not enough).
  const others = () => { const list = []; for (let n = el; n && n !== document.body; n = n.parentElement) for (const s of n.parentElement ? n.parentElement.children : []) if (s !== n && !s.matches('script, style, link, template') && !s.inert) list.push(s); return list; };
  const shape = (openState) => {
    if (o.from === 'circle') {
      const r = toggle.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      return `circle(${openState ? reach : 0}px at ${x}px ${y}px)`;
    }
    return openState ? 'inset(0% 0% 0% 0%)' : SHUT[o.from] || SHUT.top;
  };
  const setOpen = (v, { focus = true } = {}) => {
    if (v === open) return;
    open = v;
    toggle.setAttribute('aria-expanded', String(v));
    if (o.close) toggle.textContent = v ? o.close : openText;
    root.classList.toggle('ff-menu-open', v);
    if (v) {
      outside = others();
      outside.forEach((n) => { n.inert = true; });
      panel.hidden = false;
      if (!still) {
        tl && tl.kill();
        tl = gsap.timeline();
        tl.fromTo(panel, { clipPath: shape(false) }, { clipPath: shape(true), duration: tokens.scene, ease: tokens.enter });
        // opacity, not autoAlpha: a link under visibility:hidden cannot take the focus moved to it below.
        if (items.length) tl.fromTo(items, { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: tokens.move, ease: tokens.enter, stagger: tokens.delays }, tokens.scene * 0.35);
      }
      if (focus) { const first = panel.querySelector(FOCUSABLE); (first || panel).focus({ preventScroll: true }); }
    } else {
      outside.forEach((n) => { n.inert = false; });
      outside = [];
      const done = () => { panel.hidden = true; if (gsap) gsap.set([panel, ...items], { clearProps: 'clipPath,transform,opacity,visibility' }); };
      if (!still) {
        tl && tl.kill();
        tl = gsap.timeline({ onComplete: done });
        if (items.length) tl.to(items, { opacity: 0, duration: tokens.quick, ease: tokens.exit });
        tl.to(panel, { clipPath: shape(false), duration: tokens.moveOut, ease: tokens.leave }, 0);
      } else done();
      if (focus) toggle.focus({ preventScroll: true });
    }
  };
  const onToggle = () => setOpen(!open);
  const onKey = (e) => {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); setOpen(false); return; }
    if (e.key !== 'Tab') return;
    const ring = [toggle, ...panel.querySelectorAll(FOCUSABLE)];
    const i = ring.indexOf(document.activeElement);
    const next = e.shiftKey ? (i <= 0 ? ring.length - 1 : i - 1) : (i === ring.length - 1 ? 0 : i + 1);
    e.preventDefault();
    ring[next].focus();
  };
  // A link in the panel closes it: a hash link scrolls to its section, any other navigates anyway.
  const onClick = (e) => { if (e.target.closest('a[href]')) setOpen(false, { focus: false }); };
  toggle.addEventListener('click', onToggle);
  document.addEventListener('keydown', onKey);
  panel.addEventListener('click', onClick);
  return {
    get open() { return open; },
    setOpen,
    destroy() {
      if (open) setOpen(false, { focus: false });
      tl && tl.kill();
      toggle.removeEventListener('click', onToggle);
      document.removeEventListener('keydown', onKey);
      panel.removeEventListener('click', onClick);
      toggle.removeAttribute('aria-expanded');
      if (o.close) toggle.textContent = openText;
      el.classList.remove('ff-menu');
      panel.classList.remove('ff-menu-panel');
      panel.hidden = false;
      root.classList.remove('ff-menu-open');
    },
  };
}
