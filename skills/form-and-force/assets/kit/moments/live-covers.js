// SPDX-License-Identifier: MIT
// live-covers: the menu is made of the pages themselves. The page one is on steps back and is a tall cover; the other pages come in
// beside it, each with its own first screen, at reading size and cropped. The one under the hand gets wider, and pressed it grows until it is the page.
//   <nav data-ff="live-covers" aria-label="Main"><button type="button" data-ff-menu-toggle>Menu</button>
//     <ul><li><a href="/" aria-current="page">Places</a></li><li><a href="/rooms.html">Rooms</a></li><li><a href="#letter">Write</a></li></ul></nav>
// Nothing has to be drawn for it. A link to a place on this page shows that place, copied as it stands. A link to another page of the
// site fetches that page and shows it without its scripts, in this page's custom properties and data attributes (a dark page has dark covers),
// so give the pages a first screen that stands without script. Where a page cannot be fetched, an <img> inside the link is its cover.
// data-ff-at="0.4" on a link: which part of the page's width the crop begins at (0 is its left edge, where titles usually stand); not on a phone, where nearly the whole width is seen.
// opts: close (the button's word while open, "Close"), wide (a cover's width as a share of the screen, 0.28), high (0.72),
//       scale (how far the page itself steps back, 0.75: less, and its type gets too small to read). Colours: --ff-room (the room behind; else the
//       page's own ground, a step darker), --ff-room-ink. Two to five pages.
// A real menu: aria-expanded, Escape and the page is where it was, arrows go from cover to cover, the page behind is inert. Still, the covers
// are there at once and a press is a plain link. Without script it is a list of links.
export const meta = { gsap: [], runsStill: true };

const px = (v) => `${v.toFixed(2)}px`;
export default function mount(el, o, { gsap, tokens, still }) {
  const toggle = el.querySelector('[data-ff-menu-toggle]'), links = [...el.querySelectorAll('li a[href]')], N = links.length, root = document.documentElement;
  if (!toggle || N < 2) throw new Error('needs [data-ff-menu-toggle] and a list of at least two links');
  const here = (a) => { const u = new URL(a.href); return u.origin === location.origin && u.pathname === location.pathname && u.search === location.search; }, spot = (a) => { const id = decodeURIComponent(new URL(a.href).hash.slice(1)); return id ? document.getElementById(id) : null; };
  let room = null, covers = [], open = false, busy = false, now = 0, over = -1, tl = null, asleep = [], close = null, W = 0, H = 0;
  el.classList.add('is-live'); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-haspopup', 'true');

  // --- what is on a cover ------------------------------------------------
  // This page, seen from a place in it: copied node by node with what its canvases show, scrolled inside a box of the screen's size.
  // The box has a transform, so what is fixed to the screen is fixed to the box; it is moved down by what the box has been scrolled.
  const copy = (y, asis) => {
    const box = Object.assign(document.createElement('div'), { className: 'ff-lc-view' }), body = Object.assign(document.createElement('div'), { className: `ff-lc-body ${document.body.className}` }), cs = getComputedStyle(document.body);
    for (const k of ['display', 'padding', 'margin', 'gridTemplateColumns', 'gridTemplateRows', 'gridTemplateAreas', 'gap', 'flexDirection', 'alignItems', 'justifyItems', 'alignContent', 'justifyContent']) body.style[k] = cs[k];
    const pairs = [];
    for (const n of document.body.children) {
      if (n === room || n.matches('script, style, link, template, noscript, dialog:not([open]), [data-ff="opening"]')) continue; const c = n.cloneNode(true); body.append(c);
      const a = [n, ...n.querySelectorAll('*')], b = [c, ...c.querySelectorAll('*')]; a.forEach((x, i) => pairs.push([x, b[i]]));
    }
    for (const [from, to] of pairs) {
      if (to.matches('script, iframe, object, embed')) { to.replaceWith(Object.assign(document.createElement('span'), { hidden: true })); continue; }
      if (from.tagName === 'CANVAS' || from.tagName === 'VIDEO') {
        const r = from.getBoundingClientRect(); if (r.top + scrollY > y + H || r.bottom + scrollY < y || !r.width) continue;
        const flat = from.tagName === 'CANVAS' ? to : Object.assign(document.createElement('canvas'), { className: from.className }), k = Math.min(1, 1400 / Math.max(1, from.width || from.videoWidth)); flat.width = Math.max(1, (from.width || from.videoWidth) * k); flat.height = Math.max(1, (from.height || from.videoHeight) * k);
        const part = from.closest('[data-ff]')?.ffPart; try { part && part.surface && part.surface.render && part.surface.render(); flat.getContext('2d').drawImage(from, 0, 0, flat.width, flat.height); } catch { /* what may not be read stays empty */ }
        if (flat !== to) { const v = getComputedStyle(from); for (const p of ['position', 'inset', 'width', 'height', 'objectFit', 'objectPosition']) flat.style[p] = v[p]; to.replaceWith(flat); }
      } else if (!asis && to.style && (to.style.opacity === '0' || to.style.visibility === 'hidden')) { to.style.opacity = to.style.visibility = to.style.transform = to.style.translate = to.style.clipPath = ''; }      // what waits for its entrance is there on its cover
      if (from.scrollTop || from.scrollLeft) to.ffAt = [from.scrollLeft, from.scrollTop]; if ('value' in from && from.value !== to.value) to.value = from.value;
    }
    box.append(body); box.ffPut = () => { box.scrollTop = y; for (const [from, to] of pairs) { if (to.ffAt) { to.scrollLeft = to.ffAt[0]; to.scrollTop = to.ffAt[1]; } if (getComputedStyle(from).position === 'fixed') to.style.translate = `0 ${box.scrollTop}px`; } };
    return box;
  };
  const plain = (a) => { const box = Object.assign(document.createElement('div'), { className: 'ff-lc-view ff-lc-plain' }), i = a.querySelector('img'); box.append(i ? i.cloneNode() : Object.assign(document.createElement('strong'), { textContent: a.textContent.trim() })); return box; };
  // Another page is fetched and shown without its scripts. It takes this page's custom properties and data attributes with it: if it is night here, it is night there.
  const dress = (f) => { const d = f.contentDocument; if (!d || !d.body) return; for (const k of root.style) if (k.startsWith('--')) d.documentElement.style.setProperty(k, root.style.getPropertyValue(k)); for (const t of root.attributes) if (t.name.startsWith('data-') && t.name !== 'data-ff-parts') d.documentElement.setAttribute(t.name, t.value); };
  const frame = (c, a) => {
    const box = Object.assign(document.createElement('div'), { className: 'ff-lc-view' }), f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-same-origin'); f.tabIndex = -1; f.title = ''; f.setAttribute('scrolling', 'no'); f.style.opacity = 0; box.append(f); box.ffDress = () => { try { dress(f); } catch { /* opened from disk: it stands as it is */ } };
    const none = () => { const p = plain(a); c.win.replaceChildren(p); c.view = p; if (c.s) put(c); };
    const loaded = () => { let ok = false; try { const d = f.contentDocument; ok = !!d && !!d.body && (d.body.innerText.trim().length > 1 || !!d.images.length); if (ok) dress(f); } catch { ok = location.protocol === 'file:'; } if (ok) f.style.opacity = ''; else none(); };
    fetch(a.href).then((r) => { if (!r.ok || !/html/.test(r.headers.get('content-type') || '')) throw new Error(String(r.status)); return r.text(); }).then((t) => {
      const d = new DOMParser().parseFromString(t, 'text/html'); d.querySelectorAll('script, link[as="script"], link[rel="modulepreload"], meta[http-equiv="refresh"]').forEach((n) => n.remove()); d.querySelectorAll('*').forEach((n) => [...n.attributes].forEach((k) => k.name.startsWith('on') && n.removeAttribute(k.name)));
      if (!d.querySelector('base[href]')) d.head.prepend(Object.assign(d.createElement('base'), { href: a.href })); f.onload = loaded; f.srcdoc = `<!doctype html>${d.documentElement.outerHTML}`;
    }).catch(() => { if (location.protocol === 'file:') { f.onload = loaded; f.src = a.href; } else none(); });
    return box;
  };
  // Which page one is on: the one that says so; on a page of chapters the last one that has been reached.
  const current = () => { const mark = links.findIndex((a) => here(a) && !spot(a)), reached = links.map((a, i) => [i, here(a) && spot(a)]).filter(([, s]) => s && s.getBoundingClientRect().top <= innerHeight * 0.45).pop(); return reached && (mark < 0 || scrollY > innerHeight * 0.5) ? reached[0] : mark >= 0 ? mark : Math.max(0, links.findIndex((a) => a.getAttribute('aria-current'))); };

  // --- where the covers stand --------------------------------------------
  const put = (c) => { const s = c.s; c.li.style.transform = `translate(${px(s.x)},${px(s.y)})`; c.win.style.width = px(s.w); c.win.style.height = px(s.h); c.view.style.transform = `translate(${px(-s.at * W * s.k)},0) scale(${s.k.toFixed(4)})`; c.name.style.opacity = s.n; };
  const phone = () => W < 700, place = (i) => {
    const k = o.scale ?? 0.75, high = H * (phone() ? 0.68 : o.high ?? 0.72), at = parseFloat(links[i].dataset.ffAt) || 0, y = (H - high) / 2 + H * 0.02;
    if (phone()) { const w = W * 0.64, gap = W * 0.05; return { x: W * 0.08 + i * (w + gap), y, w, h: high, k: 0.7, at: 0, n: 1 }; }
    const gap = W * 0.032, w = Math.min(W * (o.wide ?? 0.28), (W * 0.93 - (N - 1) * gap) / N), more = Math.min(w * 1.3, W * k), rest = (w * N - more) / (N - 1), size = (j) => (over < 0 ? w : j === over ? more : rest); let x = (W - w * N - gap * (N - 1)) / 2; for (let j = 0; j < i; j++) x += size(j) + gap;
    return { x, y, w: size(i), h: high, k, at: Math.max(0, Math.min(at, 1 - size(i) / (W * k))), n: 1 };
  }, full = () => ({ x: room ? list.scrollLeft : 0, y: 0, w: W, h: H, k: 1, at: 0, n: 0 });
  let list = null;
  const to = (c, state, s, ease, delay = 0) => (still ? (Object.assign(c.s, state), put(c), null) : gsap.to(c.s, { ...state, duration: s, ease, delay, overwrite: 'auto', onUpdate: () => put(c) }));
  const ground = () => { for (const n of [document.body, root]) { const c = getComputedStyle(n).backgroundColor; if (c && !/^(transparent|rgba\(.*, 0\))$/.test(c)) return c; } return 'Canvas'; };

  // The room is made when a hand comes near the button, so that the pages are there when it is pressed.
  const build = () => {
    if (room) return; W = root.clientWidth; H = innerHeight; room = Object.assign(document.createElement('div'), { className: 'ff-lc-room' }); room.setAttribute('role', 'navigation'); room.setAttribute('aria-label', el.getAttribute('aria-label') || 'Main'); room.dataset.lenisPrevent = ''; room.hidden = true; room.id = 'ff-lc-room';
    list = document.createElement('ul'); close = Object.assign(toggle.cloneNode(false), { textContent: o.close || 'Close', type: 'button' }); ['data-ff-menu-toggle', 'aria-expanded', 'aria-haspopup', 'id'].forEach((k) => close.removeAttribute(k)); close.classList.add('ff-lc-close');
    covers = links.map((a, i) => {
      const li = document.createElement('li'), b = document.createElement('a'), win = Object.assign(document.createElement('div'), { className: 'ff-lc-win' }), name = Object.assign(document.createElement('span'), { className: 'ff-lc-name', textContent: [...a.childNodes].filter((n) => !(n.matches && n.matches('img, picture'))).map((n) => n.textContent).join('').trim() }); b.href = a.href; b.append(name); win.inert = true; win.setAttribute('aria-hidden', 'true'); li.append(b, win); list.append(li);
      const c = { li, a: b, win, name, view: null, s: null }; if (!here(a) && new URL(a.href).origin === location.origin) { c.view = frame(c, a); c.kept = true; } else if (!here(a)) { c.view = plain(a); c.kept = true; } if (c.view) win.append(c.view);
      b.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); choose(i); });
      li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') widen(i); }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { widen(i); if (phone()) list.scrollTo({ left: place(i).x - W * 0.08, behavior: still ? 'auto' : 'smooth' }); } }); return c;
    });
    list.addEventListener('pointerleave', () => widen(-1)); close.addEventListener('click', () => shut()); room.addEventListener('wheel', stay, { passive: false }); room.addEventListener('touchmove', stay, { passive: false }); room.append(list, close); document.body.append(room);
  };
  const stay = (e) => { if (!phone() || !open) e.preventDefault(); };
  const widen = (i) => { if (!open || busy || phone() || i === over) return; over = i; covers.forEach((c, j) => to(c, place(j), tokens.move * 1.2, tokens.enter)); };

  const show = () => {
    if (open || busy) return; build(); W = root.clientWidth; H = innerHeight; now = current(); over = -1; open = busy = true; room.style.transition = 'none'; room.style.setProperty('--ff-lc-ground', ground());
    covers.forEach((c, i) => {      // this page is copied each time: it may have changed, and one is somewhere else in it
      const a = links[i]; if (i === now || !c.kept) { const s = spot(a); c.old = c.view; c.view = here(a) || i === now ? copy(i === now ? scrollY : s ? s.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(s).scrollMarginTop) || 0) : 0, i === now) : c.view; c.win.replaceChildren(c.view); }
      const p = place(i); c.s = i === now ? { ...full() } : { ...p, x: p.x + (i < now ? -1 : 1) * W * 0.6, n: 0 }; c.li.style.zIndex = i === now ? 2 : 1; c.li.classList.toggle('is-here', i === now); if (i === now) c.a.setAttribute('aria-current', 'page'); else c.a.removeAttribute('aria-current'); c.view.style.width = px(W); c.view.style.height = px(H); put(c);
    });
    const b = toggle.getBoundingClientRect(); Object.assign(close.style, { left: px(b.left), top: px(b.top), minWidth: px(b.width), minHeight: px(b.height) }); list.style.setProperty('--ff-lc-end', px(place(N - 1).x + place(N - 1).w + W * 0.08));
    room.hidden = false; list.scrollLeft = 0; covers.forEach((c) => { if (c.view.ffPut) c.view.ffPut(); if (c.view.ffDress) c.view.ffDress(); }); toggle.setAttribute('aria-expanded', 'true');
    asleep = [...document.body.children].filter((n) => n !== room && !n.inert && !n.matches('script, style, link, template')); asleep.forEach((n) => { n.inert = true; }); if (room.offsetWidth) room.style.transition = ''; room.classList.add('is-open');
    if (phone()) { list.scrollLeft = Math.max(0, place(now).x - W * 0.08); covers[now].s.x = list.scrollLeft; put(covers[now]); }
    const s = tokens.scene; covers.forEach((c, i) => to(c, place(i), i === now ? s * 1.05 : s, i === now ? tokens.travel : tokens.enter, i === now ? 0 : s * 0.3 + Math.abs(i - now) * tokens.stagger));
    const ready = () => { busy = false; covers[now].li.style.zIndex = ''; }; if (still) ready(); else tl = gsap.delayedCall(s * 1.35, ready); covers[now].a.focus({ preventScroll: true });
  };
  const away = () => { if (!room) return; tl && tl.kill(); covers.forEach((c) => gsap && c.s && gsap.killTweensOf(c.s)); room.hidden = true; room.classList.remove('is-open', 'is-leaving'); covers.forEach((c) => { if (!c.kept) c.win.replaceChildren(); }); asleep.forEach((n) => { n.inert = false; }); asleep = []; open = busy = false; toggle.setAttribute('aria-expanded', 'false'); };
  // The chosen cover grows to the edges, the others leave at once; then the page under it is the page it showed.
  const grow = (i, then) => {
    if (busy && i !== now) return; busy = true; room.classList.add('is-leaving'); covers.forEach((c, j) => { c.li.style.zIndex = j === i ? 3 : 1; if (j !== i) to(c, { x: c.s.x + (j < i ? -1 : 1) * W * 0.8, n: 0 }, tokens.scene * 0.8, tokens.travel); }); to(covers[i], full(), tokens.scene * 0.95, tokens.travel); if (still) then(); else { tl && tl.kill(); tl = gsap.delayedCall(tokens.scene * 0.97, then); }
  };
  const shut = () => { if (!open) return; grow(now, () => { away(); toggle.focus({ preventScroll: true }); }); };
  const choose = (i) => {
    const a = links[i]; if (!open) return; if (i === now && (!spot(a) || Math.abs(spot(a).getBoundingClientRect().top) < innerHeight)) return shut();
    grow(i, () => { if (!here(a)) { location.href = a.href; return; } const s = spot(a); history.pushState(null, '', a.href); if (s) { s.scrollIntoView({ block: 'start', behavior: 'instant' }); if (!s.hasAttribute('tabindex')) s.tabIndex = -1; } else scrollTo({ top: 0, behavior: 'instant' }); requestAnimationFrame(() => requestAnimationFrame(() => { away(); (s || toggle).focus({ preventScroll: true }); })); });
  };
  const key = (e) => {
    if (!open) return; if (e.key === 'Escape') { e.preventDefault(); return shut(); } const ring = [...covers.map((c) => c.a), close], at = ring.indexOf(document.activeElement);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const i = Math.min(at, N - 1); covers[(i + (e.key === 'ArrowRight' ? 1 : -1) + N) % N].a.focus(); } else if (e.key === 'Tab') { e.preventDefault(); ring[(at + (e.shiftKey ? -1 : 1) + ring.length) % ring.length].focus(); }
  };
  const turned = () => { if (!open || busy) return; W = root.clientWidth; H = innerHeight; covers.forEach((c, i) => { c.view.style.width = px(W); c.view.style.height = px(H); Object.assign(c.s, place(i)); put(c); }); }, back = (e) => { if (e.persisted) away(); };
  const near = () => build(); toggle.addEventListener('pointerenter', near); toggle.addEventListener('focus', near); toggle.addEventListener('click', show); addEventListener('keydown', key); addEventListener('resize', turned); addEventListener('pageshow', back);
  return { get open() { return open; }, show, shut, destroy() { away(); toggle.removeEventListener('pointerenter', near); toggle.removeEventListener('focus', near); toggle.removeEventListener('click', show); removeEventListener('keydown', key); removeEventListener('resize', turned); removeEventListener('pageshow', back); room && room.remove(); room = null; covers = []; el.classList.remove('is-live'); toggle.removeAttribute('aria-expanded'); toggle.removeAttribute('aria-haspopup'); } };
}
