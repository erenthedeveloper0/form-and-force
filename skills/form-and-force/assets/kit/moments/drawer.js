// SPDX-License-Identifier: MIT
// drawer: an archive is a drawer of folders. One is chosen and the rest go; it turns a quarter, its front falls away, and it is
// the page one reads. Its tab, on top in the drawer, is now at the side, with the tabs of the others under it as the index.
//   <section data-ff="drawer"><header data-ff-head><h1>…</h1></header>
//     <ol><li data-ff-folder style="--c:#c9b68d;--k:#20302f"><a href="#halcyon">Halcyon</a><p>…</p></li> … </ol>
//     <article id="halcyon"><h2 data-ff-name>…</h2><div data-ff-paper> … </div></article> … </section>
// --c is a folder's colour, --k what is written on it. The kit sets the geometry, because the turn depends on it: --ff-side (the
// margin at both sides), --ff-top (where the first folder begins), --ff-step (how much of each shows), --ff-tab (how high a tab is).
// The paper, the type and all the rest are the page's. Each folder keeps its address: a link opens it, the way back closes it.
// opts: turn (s, 1.05), alone (s it stands there before it turns, 0.1), low (where, as a share of the screen, 0.62).
// api: show(i), close(). For 3 to 10 files with real text in them. On a phone the folder rises and its front falls. Still, or without
// script, it is a list of links with the articles under it.
export const meta = { gsap: [] };

export default function mount(el, o, { gsap, narrow }) {
  const folders = [...el.querySelectorAll('[data-ff-folder]')], links = folders.map((f) => f.querySelector('a[href^="#"]')), sheets = links.map((a) => el.querySelector(`#${CSS.escape(a.hash.slice(1))}`)), head = el.querySelector('[data-ff-head]'), n = folders.length, made = [];
  if (sheets.some((s) => !s)) throw new Error('every folder needs its article in the drawer');
  const low = o.low ?? 0.62, turn = o.turn ?? 1.05, base = document.title; let open = -1, tl = null, closing = false;
  const make = (tag, cls, to, text) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; to.append(e); return e; };
  el.style.setProperty('--n', n); folders.forEach((f, i) => { f.style.setProperty('--i', i); if (!f.style.getPropertyValue('--s')) f.style.setProperty('--s', [0, 2, 1][i % 3]); });
  // The sheet is put together from the article: name, body in the folder's colour, its own tab, the front, the other tabs.
  const parts = sheets.map((s, i) => {
    const f = folders[i], paper = s.querySelector('[data-ff-paper]'), body = document.createElement('div'); for (const k of ['--c', '--k', '--s']) s.style.setProperty(k, f.style.getPropertyValue(k)); body.className = 'ff-dr-body'; paper.before(body); body.append(paper);
    const own = make('span', 'ff-dr-own', body, links[i].textContent); own.setAttribute('aria-hidden', 'true'); const front = make('div', 'ff-dr-front', body); front.setAttribute('aria-hidden', 'true');
    const side = make('nav', 'ff-dr-side', body); side.setAttribute('aria-label', 'The other folders'); const back = make('a', 'ff-dr-back', side, o.back || 'Back'); back.href = '#'; back.dataset.ffClose = '';
    const taken = new Set([+f.style.getPropertyValue('--s')]); for (let k = 1; k < n && taken.size < 3; k++) { const j = (i + k) % n, a = make('a', '', side, links[j].textContent); let at = 0; while (taken.has(at)) at++; taken.add(at); a.href = links[j].hash; for (const v of ['--c', '--k']) a.style.setProperty(v, folders[j].style.getPropertyValue(v)); a.style.setProperty('--s', at); }
    made.push(() => { body.before(paper); body.remove(); for (const k of ['--c', '--k', '--s']) s.style.removeProperty(k); s.hidden = false; s.removeAttribute('tabindex'); }); s.hidden = true; s.tabIndex = -1; return { s, body, front, side, name: s.querySelector('[data-ff-name]') };
  });
  el.classList.add('is-live');
  const settle = (p) => gsap.set([p.body, p.name, p.side].filter(Boolean), { clearProps: 'transform,clipPath,visibility,opacity,willChange,zIndex' });
  const tidy = () => { tl && tl.kill(); tl = null; gsap.set([head, ...folders].filter(Boolean), { clearProps: 'transform,visibility,opacity' }); };
  const shown = (i) => { sheets.forEach((s, j) => { s.hidden = j !== i; }); el.classList.toggle('is-open', i >= 0); open = i; const t = i >= 0 && (parts[i].name || links[i]).textContent.trim(); document.title = t ? `${t} – ${base}` : base; };
  function show(i, now) {
    if (i === open || (tl && tl.isActive())) return; const was = open, p = parts[i], f = folders[i], V = innerHeight;
    if (now) { tidy(); shown(i); settle(p); gsap.set(p.front, { autoAlpha: 0 }); return; }
    if (was >= 0) {                                             // from one file to the next: it is pulled in by its tab, from the side
      const q = parts[was]; shown(i); q.s.hidden = false; q.s.classList.add('is-under'); settle(p); gsap.set(p.front, { autoAlpha: 0 }); scrollTo({ top: el.getBoundingClientRect().top + scrollY, behavior: 'instant' });
      tl = gsap.timeline({ onComplete() { q.s.hidden = true; q.s.classList.remove('is-under'); settle(q); settle(p); p.s.focus({ preventScroll: true }); } }).fromTo(p.body, { x: innerWidth }, { x: 0, duration: 0.7, ease: 'power3.out' }, 0); if (q.name) tl.to(q.name, { autoAlpha: 0, duration: 0.2 }, 0); if (p.name) tl.fromTo(p.name, { clipPath: 'inset(-10% 100% -10% 0)' }, { clipPath: 'inset(-10% 0% -10% 0)', duration: 0.5, ease: 'power3.out' }, 0.3); return;
    }
    tidy(); const top = el.getBoundingClientRect().top; if (Math.abs(top) > 2) scrollTo({ top: top + scrollY, behavior: 'instant' }); const r0 = f.getBoundingClientRect(); shown(i); settle(p);
    const b = p.body.getBoundingClientRect(), small = narrow(760), at = { x: r0.left - b.right, y: low * V - b.top }, cut = `inset(-8px -80px ${Math.max(-8, b.height - r0.width)}px -8px)`;
    tl = gsap.timeline({ onComplete() { settle(p); p.s.focus({ preventScroll: true }); } });
    if (head) tl.to(head, { autoAlpha: 0, duration: 0.35, ease: 'power1.in' }, 0);
    folders.forEach((g, j) => { if (j < i) tl.to(g, { y: `+=${low * V + 60 - g.getBoundingClientRect().top}`, duration: 0.5, ease: 'power2.inOut' }, 0.04 * (i - j)).set(g, { autoAlpha: 0 }, 0.6); else if (j > i) tl.to(g, { y: `+=${V}`, duration: 0.6, ease: 'power2.in' }, 0.05 * (n - 1 - j)); });
    tl.to(f, { y: `+=${(small ? b.top : low * V) - r0.top}`, duration: 0.6, ease: 'power3.inOut' }, 0.08); const t = 0.68 + (small ? 0.06 : o.alone ?? 0.1); tl.set(f, { autoAlpha: 0 }, t); gsap.set(p.side, { autoAlpha: 0, x: -60 }); if (p.name) gsap.set(p.name, { clipPath: 'inset(-10% 100% -10% 0)' });
    gsap.set(p.front, { autoAlpha: 1, x: 0, y: 0, rotation: 0, transformOrigin: '0 100%', height: small ? '100%' : r0.width }); gsap.set(p.body, { autoAlpha: 0 }); tl.set(p.body, { autoAlpha: 1 }, t);
    let done = t + 0.3;
    if (small) tl.to(p.front, { y: V, duration: 0.5, ease: 'power2.in' }, t);
    else {
      // The sheet is the folder: laid on its side its right edge is the folder's top edge. Same corner, a quarter turn apart. It
      // is longer than the folder is wide, so it is cut to that while it lies.
      gsap.set(p.body, { transformOrigin: '100% 0', rotation: -90, ...at, clipPath: cut, willChange: 'transform' }); done = t + turn;
      tl.to(p.body, { rotation: 0, x: 0, duration: turn, ease: 'power3.inOut' }, t).to(p.body, { y: 0, duration: turn * 0.96, ease: 'power2.inOut' }, t).to(p.front, { x: -r0.width * 0.9, y: V * 0.5, rotation: -26, duration: 0.42, ease: 'power2.in' }, t + turn * 0.36).set(p.front, { autoAlpha: 0 }, t + turn * 0.36 + 0.42);
    }
    if (p.name) tl.to(p.name, { clipPath: 'inset(-10% 0% -10% 0)', duration: 0.5, ease: 'power3.out' }, done - 0.28); tl.set(p.side, { autoAlpha: 1 }, done - 0.14).to(p.side, { x: 0, duration: 0.45, ease: 'back.out(1.3)' }, done - 0.14); tl.data = { i, cut };
  }
  function close() {
    if (open < 0 || closing) return; const i = open, p = parts[i], back = () => { closing = false; tidy(); shown(-1); settle(p); links[i].focus({ preventScroll: true }); };
    if (tl && tl.data && tl.data.i === i && el.getBoundingClientRect().top > -4) { closing = true; if (!narrow(760)) gsap.set(p.body, { clipPath: tl.data.cut }); tl.eventCallback('onReverseComplete', back).timeScale(1.4).reverse(0); }
    else { closing = true; scrollTo({ top: el.getBoundingClientRect().top + scrollY, behavior: 'instant' }); tidy(); gsap.set(head, { autoAlpha: 0 }); el.classList.add('is-going'); tl = gsap.timeline({ onComplete() { el.classList.remove('is-going'); gsap.set(p.s, { clearProps: 'transform' }); back(); } }).to([p.name, p.side].filter(Boolean), { autoAlpha: 0, duration: 0.18 }, 0).to(p.s, { y: () => innerHeight * 1.05, duration: 0.55, ease: 'power2.in' }, 0.04); if (head) tl.to(head, { autoAlpha: 1, duration: 0.3 }, 0.36); }
  }
  const at = () => sheets.findIndex((s) => location.hash === `#${s.id}`), leave = () => { if (history.state && history.state.ffDrawer) history.back(); else { history.replaceState(null, '', location.pathname + location.search); close(); } };
  const click = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; if (e.target.closest('[data-ff-close]')) { e.preventDefault(); leave(); return; }
    const a = e.target.closest('a[href^="#"]') || (open < 0 && e.target.closest('[data-ff-folder]')?.querySelector('a[href^="#"]')), i = a ? sheets.findIndex((s) => a.hash === `#${s.id}`) : -1; if (i < 0) return; e.preventDefault(); if (tl && tl.isActive()) return;
    if (open >= 0) history.replaceState({ ffDrawer: i }, '', a.hash); else history.pushState({ ffDrawer: i }, '', a.hash); show(i);
  };
  const pop = () => { const i = at(); if (i < 0) close(); else if (i !== open) show(i, true); }, key = (e) => { if (e.key === 'Escape' && open >= 0) leave(); };
  el.addEventListener('click', click); addEventListener('popstate', pop); el.addEventListener('keydown', key); if (at() >= 0) show(at(), true);
  return { show, close, destroy() { tidy(); el.removeEventListener('click', click); removeEventListener('popstate', pop); el.removeEventListener('keydown', key); parts.forEach(settle); made.forEach((f) => f()); el.classList.remove('is-live', 'is-open'); document.title = base; } };
}
