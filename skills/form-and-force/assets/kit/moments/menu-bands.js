// SPDX-License-Identifier: MIT
// menu-bands: the menu divides the whole screen among the chapters. Each is a band
// from edge to edge; the one under the hand or the focus takes height from the
// others, and its picture opens along it. The bands are drawn across the page one
// after another from the side the button is on, and go back into it.
//   <nav data-ff="menu-bands" aria-label="Main">
//     <button type="button" data-ff-menu-toggle>Menu</button>
//     <div data-ff-menu-panel><ul>
//       <li><a href="/houses"><span>Houses</span> <small>Eleven, one unbuilt</small><img src="…" alt=""></a></li> … </ul></div>
//   </nav>
// Three to seven chapters, each with the one fact that would make somebody go there. The picture may be left out.
// opts: close (the button's word while it is open, "Close"), grow (how much taller the chosen band is, 3.4).
// A real disclosure: aria-expanded, Escape, the page behind is inert, focus goes in and comes back. Up and down go from
// band to band. Without script the list is a plain list of links; under reduced motion it opens at once.
export const meta = { gsap: [], runsStill: true };

export default function mount(el, o, { gsap, tokens, still }) {
  const toggle = el.querySelector('[data-ff-menu-toggle]'), panel = el.querySelector('[data-ff-menu-panel]'), rows = panel ? [...panel.querySelectorAll('li')] : [];
  if (!toggle || !rows.length) throw new Error('needs [data-ff-menu-toggle] and a [data-ff-menu-panel] with a list of links');
  panel.id ||= `ff-menu-${Math.random().toString(36).slice(2, 8)}`;
  const word = toggle.textContent, root = document.documentElement, links = rows.map((r) => r.querySelector('a[href]')).filter(Boolean);
  toggle.setAttribute('aria-controls', panel.id); toggle.setAttribute('aria-expanded', 'false');
  el.classList.add('is-live'); panel.hidden = true; panel.style.setProperty('--ff-grow', o.grow ?? 3.4);
  let open = false, tl = null, inert = [];
  const choose = (row) => rows.forEach((r) => r.classList.toggle('is-on', r === row));
  // Everything beside the nav, at every level up to the body, is inert while it is open.
  const others = () => { const list = []; for (let n = el; n && n !== document.body; n = n.parentElement) for (const s of n.parentElement ? n.parentElement.children : []) if (s !== n && !s.matches('script, style, link, template') && !s.inert) list.push(s); return list; };
  const setOpen = (v, { focus = true } = {}) => {
    if (v === open) return;
    open = v; toggle.setAttribute('aria-expanded', String(v)); toggle.textContent = v ? o.close || 'Close' : word; root.classList.toggle('ff-menu-open', v);
    const b = toggle.getBoundingClientRect(), right = b.left + b.width / 2 > innerWidth / 2, shut = right ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)', shown = 'inset(0 0 0 0%)', all = right ? 'inset(0 0% 0 0%)' : shown;
    tl && tl.kill();
    if (v) {
      inert = others(); inert.forEach((n) => { n.inert = true; });
      panel.hidden = false; choose(rows.find((r) => r.querySelector('[aria-current]')) || null);
      if (!still) {
        tl = gsap.timeline({ onComplete: () => gsap.set([rows, links.map((a) => [...a.children]).flat()], { clearProps: 'clipPath,transform,opacity' }) });
        tl.fromTo(rows, { clipPath: shut }, { clipPath: all, duration: tokens.scene, ease: tokens.travel, stagger: tokens.stagger });
        links.forEach((a, i) => tl.fromTo([...a.children].filter((n) => !n.matches('img, picture, small')), { x: (right ? 1 : -1) * tokens.distance * 2.4, opacity: 0 }, { x: 0, opacity: 1, duration: tokens.scene, ease: tokens.enter }, tokens.scene * 0.42 + i * tokens.stagger));
      }
      if (focus) (links.find((a) => a.getAttribute('aria-current')) || links[0] || panel).focus({ preventScroll: true });
    } else {
      inert.forEach((n) => { n.inert = false; }); inert = [];
      const done = () => { panel.hidden = true; choose(null); if (gsap) gsap.set([rows, links.map((a) => [...a.children]).flat()], { clearProps: 'clipPath,transform,opacity' }); };
      if (still) done(); else tl = gsap.timeline({ onComplete: done }).to(rows, { clipPath: shut, duration: tokens.moveOut, ease: tokens.leave, stagger: { each: tokens.stagger * 0.5, from: 'end' } });
      if (focus) toggle.focus({ preventScroll: true });
    }
  };
  const onToggle = () => setOpen(!open);
  const onKey = (e) => {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); return setOpen(false); }
    const ring = [toggle, ...links, ...[...panel.querySelectorAll('a[href], button')].filter((n) => !links.includes(n))], at = ring.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const i = links.indexOf(document.activeElement); links[(i + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length].focus(); } else if (e.key === 'Tab') { e.preventDefault(); ring[(at + (e.shiftKey ? -1 : 1) + ring.length) % ring.length].focus(); }
  };
  const onOver = (e) => { const r = e.target.closest('li'); if (r && e.pointerType !== 'touch') choose(r); };
  const onFocus = (e) => { if (e.target.matches(':focus-visible')) choose(e.target.closest('li')); };
  const onClick = (e) => { if (e.target.closest('a[href]')) setOpen(false, { focus: false }); };
  toggle.addEventListener('click', onToggle); document.addEventListener('keydown', onKey); panel.addEventListener('pointerover', onOver); panel.addEventListener('focusin', onFocus); panel.addEventListener('click', onClick);
  return {
    get open() { return open; }, setOpen,
    destroy() {
      if (open) setOpen(false, { focus: false }); tl && tl.progress(1).kill();
      toggle.removeEventListener('click', onToggle); document.removeEventListener('keydown', onKey); panel.removeEventListener('pointerover', onOver); panel.removeEventListener('focusin', onFocus); panel.removeEventListener('click', onClick);
      toggle.removeAttribute('aria-expanded'); toggle.removeAttribute('aria-controls'); toggle.textContent = word; el.classList.remove('is-live'); panel.hidden = false; panel.style.removeProperty('--ff-grow'); root.classList.remove('ff-menu-open');
    },
  };
}
