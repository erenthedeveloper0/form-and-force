/* Form & Force kit, bundled by kit.mjs for: live-covers, ghost-answer-form, page-hours. SPDX-License-Identifier: MIT */
(function () {
'use strict';
const __ffSrc = (document.currentScript && document.currentScript.src) || location.href;
const __ffParts = (globalThis.__ffParts = globalThis.__ffParts || {});
__ffParts["live-covers"] = (function () {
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
const meta = { gsap: [], runsStill: true };

const px = (v) => `${v.toFixed(2)}px`;
function mount(el, o, { gsap, tokens, still }) {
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

return { meta, default: mount };
})();
__ffParts["ghost-answer-form"] = (function () {
// SPDX-License-Identifier: MIT
// ghost-answer-form: a form in which somebody seems to have answered already. In every field an example answer lies out of focus,
// as large as the headline; write, and your own words stand sharp in the same place while the ghost goes like breath. Sent, the
// answers leave their lines and come together in one sentence of thanks.
//   <form data-ff="ghost-answer-form" action="/apply" method="post" data-ff-thanks="Thank you, {name}. We write to {email} before the ice goes.">
//     <p data-ff-field><label for="name">Full name</label> <input id="name" name="name" autocomplete="name" required data-ff-ghost="Ines Aurell"></p>
//     <p data-ff-field><label for="why">What would you do here?</label> <textarea id="why" name="why" rows="2" data-ff-ghost="Work slowly, by a north window"></textarea></p>
//     <button>Send it</button></form>
// The page sets the layout and the type. Give the inputs the size of a headline and step the fields in pairs, not one column.
// What is wrong is said on leaving a field or on sending, never while one writes: data-ff-say="…" on the field, else the browser's own
// words in the reader's language. A long answer gets smaller in steps and is never cut.
// Sending: with data-ff-thanks the form is posted to its action and the thanks come when the server says yes; without it the form is
// sent as any form. Listen for "ff:send" and call event.preventDefault() to send it yourself, then event.detail.done() or .failed("…").
// WITHOUT an action and without a listener nothing is sent: the page only shows what it would look like, and the console says so.
// opts: failed (what is said when it did not get through; nothing written is lost). Colours: --ff-ghost (how much ink the ghost has, 20%),
//       --ff-ghost-blur (0.046em), --ff-wrong. The line under each field is the text's own colour; --ff-rule: 0px takes it away.
// An example answer must be an answer, not an instruction. Up to eight fields, with room for two small lines between them. No libraries. Still, the ghost simply is or is not there.
const meta = { runsStill: true };

const STEPS = [1, 0.78, 0.6, 0.46], TYPE = ['fontFamily', 'fontWeight', 'fontStyle', 'fontStretch', 'letterSpacing', 'textAlign', 'textTransform', 'fontFeatureSettings', 'fontVariationSettings', 'paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom', 'textIndent'];
let made = 0;

function mount(el, o, { tokens, still, whileSeen }) {
  // A field may be called "before" or "action", and then form.before is that field: such names are read as attributes here.
  if (!el.matches('form')) throw new Error('has to stand on a <form>');
  const ids = ++made, had = el.noValidate, undo = []; el.noValidate = true; el.classList.add('is-live');
  const fields = [...el.querySelectorAll('input[name], textarea[name], select[name]')].filter((n) => !['hidden', 'submit', 'button', 'reset'].includes(n.type)).map((n, i) => {
    const box = n.closest('[data-ff-field]') || n.parentElement, words = n.dataset.ffGhost, f = { n, box, ghost: null, size: 0 }; box.style.setProperty('--ff-i', i);
    f.say = Object.assign(document.createElement('span'), { className: 'ff-gf-say', id: `ff-gf-${ids}-${i}` }); f.say.setAttribute('aria-live', 'polite');
    if (words) {      // the input keeps its place in the page; ghost and input share one cell
      const cell = Object.assign(document.createElement('span'), { className: 'ff-gf-cell' }), before = document.activeElement === n; f.ghost = Object.assign(document.createElement('span'), { className: 'ff-gf-ghost', textContent: words }); f.ghost.setAttribute('aria-hidden', 'true');
      n.before(cell); cell.append(f.ghost, n); f.cell = cell; const hint = n.getAttribute('placeholder'); n.setAttribute('placeholder', ' '); if (before) n.focus({ preventScroll: true });
      undo.push(() => { cell.replaceWith(n); if (hint === null) n.removeAttribute('placeholder'); else n.setAttribute('placeholder', hint); });
    }
    box.append(f.say); const by = n.getAttribute('aria-describedby'); n.setAttribute('aria-describedby', `${by ? `${by} ` : ''}${f.say.id}`);
    undo.push(() => { f.say.remove(); box.classList.remove('is-written', 'is-wrong'); box.style.removeProperty('--ff-i'); n.style.fontSize = n.style.height = ''; n.removeAttribute('aria-invalid'); if (by) n.setAttribute('aria-describedby', by); else n.removeAttribute('aria-describedby'); });
    return f;
  });
  const full = (f) => (f.n.type === 'checkbox' || f.n.type === 'radio' ? f.n.checked : !!f.n.value);
  // Too long for its line: smaller, in steps, so the lines of a form still look like one family.
  const fit = (n, base) => {
    n.style.fontSize = '';
    if (n.tagName === 'TEXTAREA') { n.style.height = 'auto'; n.style.height = `${n.scrollHeight}px`; return; }
    if (n.tagName === 'SELECT') return;
    for (const k of STEPS) { n.style.fontSize = k === 1 ? '' : `${(base * k).toFixed(2)}px`; if (n.scrollWidth <= n.clientWidth + 1) break; }
  };
  // The ghost stands in the writing's own face, size and line, so that one's own words appear exactly where it was.
  const dress = (f) => {
    f.n.style.fontSize = ''; const cs = getComputedStyle(f.n); f.size = parseFloat(cs.fontSize);
    if (f.ghost) { for (const k of TYPE) f.ghost.style[k] = cs[k]; const area = f.n.tagName === 'TEXTAREA'; f.ghost.style.lineHeight = area ? cs.lineHeight : `${f.n.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)}px`; f.ghost.style.whiteSpace = area ? 'pre-wrap' : 'nowrap'; for (const k of STEPS) { f.ghost.style.fontSize = `${(f.size * k).toFixed(2)}px`; if (area || f.ghost.scrollWidth <= f.cell.clientWidth + 1) break; } if (area && !f.n.value) { f.n.style.height = 'auto'; f.n.style.minHeight = `${f.ghost.scrollHeight}px`; } }
    fit(f.n, f.size);
  };
  const wrong = (f, text) => { f.box.classList.toggle('is-wrong', !!text); f.n.setAttribute('aria-invalid', String(!!text)); if (f.say.textContent !== text) f.say.textContent = text; return !text; };
  const check = (f) => { const blank = f.n.required && !['checkbox', 'radio'].includes(f.n.type) && !f.n.value.trim(); return wrong(f, blank || !f.n.checkValidity() ? f.n.dataset.ffSay || f.n.validationMessage || o.empty || 'Please fill this in.' : ''); };
  const written = (f) => f.box.classList.toggle('is-written', full(f)), of = (n) => fields.find((f) => f.n === n);
  const input = (e) => { const f = of(e.target); if (!f) return; written(f); fit(f.n, f.size); if (f.box.classList.contains('is-wrong')) check(f); }, blur = (e) => { const f = of(e.target); if (f && full(f)) check(f); };
  const dressAll = () => fields.forEach(dress); let wide = 0; const ro = new ResizeObserver(() => { if (Math.abs(el.clientWidth - wide) > 1) { wide = el.clientWidth; dressAll(); } }); ro.observe(el); document.fonts && document.fonts.ready.then(() => el.classList.contains('is-live') && dressAll());

  // --- sent: every answer named in the sentence goes from its line to its place among the words
  let thanks = null, flying = [];
  const thank = () => {
    const say = el.dataset.ffThanks || 'Thank you.', from = new Map(); thanks = Object.assign(document.createElement('p'), { className: 'ff-gf-thanks', tabIndex: -1 }); thanks.setAttribute('role', 'status');
    // It is set as the answers were, on the same margins, unless the page has its own wish for .ff-gf-thanks.
    const big = fields.filter((f) => f.ghost || f.n.type === 'text').sort((a, b) => b.size - a.size)[0] || fields[0], t = getComputedStyle(big.n); thanks.style.setProperty('--ff-gf-type', `${t.fontStyle} ${t.fontWeight} ${big.size || parseFloat(t.fontSize)}px/1.16 ${t.fontFamily}`); thanks.style.setProperty('--ff-gf-space', t.letterSpacing); thanks.style.setProperty('--ff-gf-pad', getComputedStyle(el).padding);
    for (const bit of say.split(/(\{[\w-]+\})/)) {
      const name = /^\{([\w-]+)\}$/.exec(bit), f = name && fields.find((x) => x.n.name === name[1]);
      if (!name) { for (const w of bit.split(/(\s+)/)) if (w.trim()) thanks.append(Object.assign(document.createElement('span'), { textContent: w })); else if (w) thanks.append(' '); continue; }
      const b = Object.assign(document.createElement('b'), { textContent: (f && (f.n.tagName === 'SELECT' ? f.n.selectedOptions[0]?.textContent : f.n.value) || '').trim() }); thanks.append(b); if (f) from.set(b, { r: f.n.getBoundingClientRect(), size: parseFloat(getComputedStyle(f.n).fontSize) });
    }
    const seen = el.getBoundingClientRect(), top = seen.top; Element.prototype.before.call(el, thanks); const high = el.offsetHeight; el.setAttribute('hidden', ''); thanks.style.minHeight = `${high}px`;
    if (top < 0 || top > innerHeight * 0.6) { thanks.scrollIntoView({ block: 'start', behavior: 'instant' }); }
    if (!still) {
      const shift = thanks.getBoundingClientRect().top - top, s = tokens.scene * 1000;
      thanks.querySelectorAll('span').forEach((w, i) => flying.push(w.animate([{ opacity: 0, filter: 'blur(0.18em)' }, { opacity: 1, filter: 'blur(0)' }], { duration: s * 0.8, delay: s * 0.55 + i * 26, easing: 'ease-out', fill: 'backwards' })));
      [...from].forEach(([b, a], i) => { const r = b.getBoundingClientRect(), size = parseFloat(getComputedStyle(b).fontSize); b.style.display = 'inline-block'; b.style.transformOrigin = '0 0'; flying.push(b.animate([{ transform: `translate(${a.r.left - r.left}px,${a.r.top + shift - r.top}px) scale(${a.size / size})` }, { transform: 'none' }], { duration: s * 1.15, delay: i * 70, easing: 'cubic-bezier(0.76, 0, 0.18, 1)', fill: 'backwards' })); });
      Promise.all(flying.map((a) => a.finished)).then(() => thanks && thanks.querySelectorAll('b').forEach((b) => { b.style.display = ''; }), () => null);
    }
    thanks.focus({ preventScroll: true }); el.dispatchEvent(new CustomEvent('ff:sent', { bubbles: true }));
  };
  let busy = false, note = null; const failed = (text) => { busy = false; el.classList.remove('is-sending'); note ||= el.appendChild(Object.assign(document.createElement('p'), { className: 'ff-gf-note' })); note.setAttribute('role', 'alert'); note.textContent = text || o.failed || 'That did not get through. Nothing you wrote is lost: please try again.'; };
  const send = async (e) => {
    const bad = fields.filter((f) => !check(f)); if (bad.length) { e.preventDefault(); return bad[0].n.focus(); }
    if (!('ffThanks' in el.dataset)) return; e.preventDefault(); if (busy) return; busy = true; note && (note.textContent = ''); el.classList.add('is-sending');
    const done = () => { busy = false; el.classList.remove('is-sending'); thank(); }, data = new FormData(el, e.submitter || undefined), own = new CustomEvent('ff:send', { bubbles: true, cancelable: true, detail: { data, done, failed } });
    if (!el.dispatchEvent(own)) return;
    if (!el.getAttribute('action')) { console.warn('ff-kit: ghost-answer-form has no action and nobody listens for "ff:send": nothing was sent'); return done(); }
    try { const as = (k) => (el.getAttribute(k) || '').toLowerCase(), get = as('method') !== 'post', url = new URL(el.getAttribute('action'), document.baseURI); if (get) for (const [k, v] of data) if (typeof v === 'string') url.searchParams.append(k, v); const res = await fetch(url, get ? {} : { method: 'POST', body: as('enctype') === 'multipart/form-data' ? data : new URLSearchParams([...data].filter(([, v]) => typeof v === 'string')) }); if (!res.ok) throw new Error(String(res.status)); done(); } catch { failed(); }
  };
  el.addEventListener('input', input); el.addEventListener('change', input); el.addEventListener('focusout', blur); el.addEventListener('submit', send);
  dressAll(); fields.forEach(written); wide = el.clientWidth;
  // It arrives once: the lines are drawn, and the answers come into focus, but only so far.
  let stop = null; if (!still) { el.classList.add('is-coming'); stop = whileSeen(el, (v) => { if (v) { el.classList.add('is-here'); setTimeout(() => el.classList.remove('is-coming', 'is-here'), 2600); } }); }
  return { get sent() { return !!thanks; }, destroy() {
    stop && stop(); ro.disconnect(); flying.forEach((a) => a.cancel()); el.removeEventListener('input', input); el.removeEventListener('change', input); el.removeEventListener('focusout', blur); el.removeEventListener('submit', send);
    thanks && thanks.remove(); thanks = null; note && note.remove(); el.removeAttribute('hidden'); el.noValidate = had; undo.reverse().forEach((f) => f()); fields.forEach((f) => { f.n.style.minHeight = ''; }); el.classList.remove('is-live', 'is-coming', 'is-here', 'is-sending');
  } };
}

return { meta, default: mount };
})();
__ffParts["page-hours"] = (function () {
// SPDX-License-Identifier: MIT
// page-hours: the page has a time of day. Its ground and its ink follow the clock, and a small dial lets one turn it: another
// answer to "light or dark". The photographs do not change, so they begin to glow in the evening.
//   <div data-ff="page-hours"><div data-ff-dial aria-label="Time of day"></div> <output data-ff-time></output> <button type="button" data-ff-now>Back to now</button></div>
// The day is yours: a few moods as [time, ground, ink], mixed by eye out of the subject's own colours, four to six of them.
//   opts: hours ([["05:30","#…","#…"], ["12:00","#…","#…"], ["19:30","#…","#…"], ["23:00","#…","#…"]]), or the same list in window.ffHours.
// Without them a day is made from the page's own ground, ink and accent, which is a beginning and not a design.
//   place ("Europe/Oslo": it is the hour there, not where the visitor sits), step (minutes for one press of a key, 15).
// It writes --ff-ground and --ff-ink on <html> (colour everything from these two, and lines from the ink with color-mix), data-ff-light
// ("day" | "night") beside them, and says "ff:hour" on document with { minute, time, ground, ink }: a word or a price can follow.
// No flash before it runs: this in <head>, after the moods, sets the nearest one at once.
//   <script>(h=>{var d=new Date,m=sessionStorage.ffHour??d.getHours()*60+d.getMinutes(),t=x=>{var p=x[0].split(':');return p[0]*60+ +p[1]},s=h.filter(x=>t(x)<=m).pop()||h[h.length-1],r=document.documentElement.style;r.setProperty('--ff-ground',s[1]);r.setProperty('--ff-ink',s[2])})(window.ffHours=[["05:30","#…","#…"], …])</script>
// The dial is a range input: arrow keys, and spoken as a time. What is set holds for the visit, on every page. No libraries.
// Still, the colours jump. Without script the page keeps the colours of its stylesheet.
const meta = { runsStill: true };

const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055), unit = (v) => Math.min(1, Math.max(0, v)), DAY = 1440, wrap = (m) => ((m % DAY) + DAY) % DAY;
const hex3 = (h) => { const s = h.replace('#', ''), f = s.length < 6 ? [...s].map((c) => c + c).join('') : s; return [0, 2, 4].map((i) => lin(parseInt(f.slice(i, i + 2), 16) / 255)); };
const lab = ([r, g, b]) => { const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
const rgb = ([L, a, b]) => { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(unit); };
const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], css = (c) => `#${c.map((v) => Math.round(255 * unit(gam(v))).toString(16).padStart(2, '0')).join('')}`, between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const contrast = (a, b) => { const x = lum(typeof a === 'string' ? hex3(a) : a), y = lum(typeof b === 'string' ? hex3(b) : b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const minutes = (t) => { const [h, m] = String(t).split(':'); return +h * 60 + (+m || 0); };
// The moods as a ring of { at, ground, ink } in OKLab.
function ring(hours) { return hours.map(([t, g, i]) => ({ at: wrap(minutes(t)), g: lab(hex3(g)), i: lab(hex3(i)), dark: lum(hex3(g)) < lum(hex3(i)) })).sort((a, b) => a.at - b.at); }
// Ground and ink at a minute of the day. Between two moods of one kind both are mixed. Where day meets night the ground would pass
// a grey on which neither ink can be read: there the first ink stays as long as it holds 4.6 to 1, then ground and ink step over it.
function hour(moods, minute) {
  const m = wrap(minute), k = moods.findLastIndex((s) => s.at <= m), a = moods[k < 0 ? moods.length - 1 : k], b = moods[(k + 1) % moods.length], long = wrap(b.at - a.at) || DAY, t = wrap(m - a.at) / long;
  if (a.dark === b.dark) return { ground: css(rgb(between(a.g, b.g, t))), ink: css(rgb(between(a.i, b.i, t))), dark: a.dark };
  const holds = (v, ink) => contrast(rgb(between(a.g, b.g, v)), rgb(ink)) >= 4.6; let lo = 0, hi = 1; while (lo < 0.98 && holds(lo + 0.02, a.i)) lo += 0.02; while (hi > 0.02 && holds(hi - 0.02, b.i)) hi -= 0.02;
  return t < 0.5 ? { ground: css(rgb(between(a.g, b.g, t * 2 * lo))), ink: css(rgb(a.i)), dark: a.dark } : { ground: css(rgb(between(a.g, b.g, hi + (1 - hi) * (t * 2 - 1)))), ink: css(rgb(b.i)), dark: b.dark };
}
// A day out of two or three colours: noon is the page as it is, the evening leans to the accent, the night to the ink.
function dayOf(ground, ink, accent = ink) {
  const G = lab(hex3(ground)), I = lab(hex3(ink)), C = lab(hex3(accent)), turn = (c, L, chroma) => { const n = Math.hypot(c[1], c[2]); return css(rgb([L, ...(n > 0.012 ? [(c[1] / n) * chroma, (c[2] / n) * chroma] : [0, 0])])); }, day = G[0] > I[0], light = day ? css(rgb(G)) : turn(C, 0.95, 0.012), dark = day ? css(rgb(I)) : turn(G, 0.2, 0.02), warm = Math.min(0.09, Math.hypot(C[1], C[2]));
  return [['05:30', turn(I, 0.74, 0.02), dark], ['08:00', turn(C, 0.93, 0.02), dark], ['12:00', light, dark], ['17:30', turn(C, 0.86, warm * 0.7), dark], ['19:30', turn(C, 0.37, warm * 0.6), turn(C, 0.9, warm * 0.8)], ['23:00', day ? turn(I, 0.25, 0.025) : css(rgb(G)), day ? turn(I, 0.86, 0.02) : css(rgb(I))]];
}

const KEY = 'ffHour', SVG = '<svg viewBox="-50 -50 100 100" aria-hidden="true"><circle r="48.5" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"/><path d="M0-48V-41M48 0H41M0 48V41M-48 0H-41" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"/><circle class="ff-ph-dot" r="5.5" fill="currentColor"/></svg>';
function mount(el, o, { still }) {
  const root = document.documentElement, dial = el.querySelector('[data-ff-dial]'), out = el.querySelector('[data-ff-time]'), back = el.querySelector('[data-ff-now]'), page = getComputedStyle(root), plain = (v, d) => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = d; c.fillStyle = (v || '').trim() || d; return /^#/.test(c.fillStyle) ? c.fillStyle : d; };
  const had = ['--ff-ground', '--ff-ink'].map((k) => [k, root.style.getPropertyValue(k)]), hours = o.hours || window.ffHours || dayOf(plain(page.getPropertyValue('--ff-ground'), '#f6f5f2'), plain(page.getPropertyValue('--ff-ink'), '#141414'), plain(page.getPropertyValue('--ff-accent') || page.getPropertyValue('--ff-ink'), '#141414'));
  if (hours.length < 2) throw new Error('needs at least two moods in "hours"'); const moods = ring(hours); for (const [t, g, i] of hours) if (contrast(g, i) < 4.5) console.warn(`ff-kit: page-hours: at ${t} the ink is ${contrast(g, i).toFixed(1)} to 1 on its ground, below 4.5`);
  const clock = () => { if (o.place) try { return minutes(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: o.place }).format()); } catch { /* an unknown place: the visitor's clock */ } const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  let m = clock(), held = false, shown = null, raf = 0, turn = 0; try { const s = sessionStorage.getItem(KEY); if (s !== null && s !== '') { m = +s; held = true; } } catch { /* no storage: it is now */ }
  let input = null, dot = null; if (dial) { dial.insertAdjacentHTML('afterbegin', SVG); dot = dial.querySelector('.ff-ph-dot'); input = Object.assign(document.createElement('input'), { type: 'range', min: 0, max: DAY - 1, step: 1 }); input.setAttribute('aria-label', dial.getAttribute('aria-label') || 'Time of day'); dial.append(input); }
  // The ground goes after the hour quickly; the ink is always the one that can be read better on the ground as it is this moment.
  const paint = () => {
    raf = 0; const h = hour(moods, m), g = lab(hex3(h.ground)); shown = !shown || still ? { g, i: h.ink } : { g: between(shown.g, g, 0.24), i: shown.i }; const near = Math.hypot(...shown.g.map((v, k) => v - g[k])) < 0.003; if (near) shown.g = g;
    const now = rgb(shown.g); if (near || contrast(now, h.ink) >= contrast(now, shown.i)) shown.i = h.ink; root.style.setProperty('--ff-ground', near ? h.ground : css(now)); root.style.setProperty('--ff-ink', shown.i); if (!near) raf = requestAnimationFrame(paint);
  };
  const show = () => {
    const v = wrap(m), h = hour(moods, v), t = `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(Math.floor(v % 60)).padStart(2, '0')}`, a = (v / DAY) * Math.PI * 2 + Math.PI / 2;
    if (dot) { dot.setAttribute('cx', (Math.cos(a) * 34).toFixed(2)); dot.setAttribute('cy', (Math.sin(a) * 34).toFixed(2)); input.value = Math.round(v); input.setAttribute('aria-valuetext', t); }
    if (out) out.textContent = t; if (back) back.hidden = !held; el.classList.toggle('is-turned', held); root.dataset.ffLight = h.dark ? 'night' : 'day'; root.style.colorScheme = h.dark ? 'dark' : 'light';
    document.dispatchEvent(new CustomEvent('ff:hour', { detail: { minute: Math.floor(v), time: t, ground: h.ground, ink: h.ink } })); if (!raf) paint();
  };
  const keep = () => { cancelAnimationFrame(turn); held = true; try { sessionStorage.setItem(KEY, String(Math.round(wrap(m)))); } catch { /* for this page only */ } show(); };
  // Midnight at the foot, noon at the top, as the sun goes.
  let hand = null; const by = (e) => { const b = dial.getBoundingClientRect(); m = wrap(((Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) - Math.PI / 2) / (2 * Math.PI)) * DAY); keep(); };
  const down = (e) => { hand = e.pointerId; dial.setPointerCapture(hand); by(e); input.focus({ preventScroll: true }); e.preventDefault(); }, move = (e) => { if (hand === e.pointerId) by(e); }, up = () => { hand = null; };
  const key = (e) => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 4, PageDown: -4 }[e.key]; if (!d) return; e.preventDefault(); m = wrap(m + d * (o.step ?? 15)); keep(); }, slide = () => { m = +input.value; keep(); };
  const now = () => { const a = wrap(m), d = wrap(clock() - a + DAY / 2) - DAY / 2, t0 = performance.now(); held = false; try { sessionStorage.removeItem(KEY); } catch { /* nothing was kept */ } if (dial && document.activeElement === back) input.focus({ preventScroll: true }); const go = (n) => { const t = still ? 1 : Math.min(1, (n - t0) / 1300); m = a + d * (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2); show(); if (t < 1) turn = requestAnimationFrame(go); }; go(t0); };
  if (dial) { dial.addEventListener('pointerdown', down); dial.addEventListener('pointermove', move); dial.addEventListener('pointerup', up); dial.addEventListener('pointercancel', up); input.addEventListener('keydown', key); input.addEventListener('input', slide); } back && back.addEventListener('click', now);
  const tick = setInterval(() => { if (!held && !document.hidden) { m = clock(); show(); } }, 20000); el.classList.add('is-live'); show();
  return { set(t) { m = typeof t === 'number' ? t : minutes(t); keep(); }, now, get minute() { return wrap(m); }, destroy() {
    clearInterval(tick); cancelAnimationFrame(raf); cancelAnimationFrame(turn); if (dial) { dial.removeEventListener('pointerdown', down); dial.removeEventListener('pointermove', move); dial.removeEventListener('pointerup', up); dial.removeEventListener('pointercancel', up); dial.querySelector('svg').remove(); input.remove(); } back && (back.removeEventListener('click', now), (back.hidden = false));
    el.classList.remove('is-live', 'is-turned'); delete root.dataset.ffLight; root.style.colorScheme = ''; had.forEach(([k, v]) => (v ? root.style.setProperty(k, v) : root.style.removeProperty(k)));
  } };
}

return { meta, default: mount };
})();
// SPDX-License-Identifier: MIT
// Form & Force kit: the loader. Mounts every [data-ff="<part>"] on the page,
// gives each part GSAP (and the plugins it needs), the project's motion tokens
// and the reduced-motion answer, and keeps a destroy for every route change.
//
//   <link rel="stylesheet" href="ff-kit/ff-kit.css">
//   <script type="module" src="ff-kit/ff-kit.js"></script>          mounts on load
//   <script src="ff-kit/ff-kit.bundle.js" defer></script>            the same as one classic script
//                                                                    (kit.mjs add writes it); works from file://
//
//   import { configure, scope } from './ff-kit/ff-kit.js';           imported, it does nothing until it is called,
//   import * as waterline from './ff-kit/moments/waterline.js';      on a server as in a browser
//   configure({ gsap, ScrollTrigger, SplitText, Lenis,               bundler projects hand in GSAP
//     parts: { waterline } });                                       and the parts
//   const stop = scope(rootElement);  ...  stop();                   per route / component
//   autoStart();                                                     or what the script tag does: the whole page
//
// GSAP comes from, in order: configure(), window.gsap (script tags), then the
// versioned files under <meta name="ff-gsap" content="/vendor/gsap/">, else
// jsDelivr (gsap@3.15.1, with its integrity hash). All GSAP plugins are free since 3.13.
// Lenis, for <html data-ff-smooth>, the same way: configure({ Lenis }), window.Lenis,
// <meta name="ff-lenis" content="/vendor/lenis/">, else jsDelivr.
//
// Marks: <html class="ff-js"> once it starts, "ff-ready" while no part is still
// being mounted, "ff-safe" at most 2.5 s after the page's own start. A root
// mounted later gets the same 2.5 s through data-ff-held on its parts. Either
// way nothing a part hides can stay hidden.
// Each part host gets data-ff-mounted, data-ff-still="reduced|coarse|narrow"
// when it shows its finished state instead of moving, or data-ff-failed="<why>".
// Parts never run under prefers-reduced-motion or <html data-motion="reduce">:
// the settled page is the base CSS. pause() and resume() hold and release what
// moves by itself (<html class="ff-paused">).

const HERE = __ffSrc;   // kit.mjs bundle puts the classic script's own address here
const BASE = HERE ? new URL('./', HERE).href : '';   // none in a server's CommonJS bundle: the parts come from configure() there
const CDN = { gsap: 'https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/', lenis: 'https://cdn.jsdelivr.net/npm/lenis@1.3.31/dist/' };
const THREE_AT = 'https://cdn.jsdelivr.net/npm/three@0.188.0/';   // its module files are built on request, so they carry no hash: hand in your own copy with configure() to serve it yourself
const HOLD = 2500;           // ms a part may keep its content hidden while it loads
const html = () => document.documentElement;
const injected = {}, parts = {}, bases = {};
const known = new Set();     // every host a mount has taken on, until it is destroyed

function configure(libs = {}) {
  for (const [k, v] of Object.entries(libs)) {
    if (k === 'gsapBase' || k === 'lenisBase') bases[k.slice(0, -4)] = String(v).replace(/\/?$/, '/');
    else if (k === 'parts') Object.assign(parts, v);
    else injected[k] = v;
  }
}

// ---- motion tokens -------------------------------------------------------
// The project's character (motion_tokens.mjs) as GSAP values: durations in
// seconds and the CSS cubic-bezier curves as ease functions.
function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t, sy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) { const e = sx(t) - x, d = dx(t); if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break; t -= e / d; }
    let lo = 0, hi = 1;
    if (Math.abs(sx(t) - x) > 1e-4) { t = x; for (let i = 0; i < 20; i++) { const v = sx(t); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; } }
    return sy(t);
  };
}
const curve = (v, fallback) => {
  const m = /cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/.exec(v || '');
  return m ? bezier(+m[1], +m[2], +m[3], +m[4]) : fallback;
};
const seconds = (v, fallback) => {
  const m = /([\d.]+)\s*(ms|s)?/.exec(v || '');
  return m ? (m[2] === 's' ? +m[1] : +m[1] / 1000) : fallback;
};
// CSS linear(0, 0.5 20%, 1) as an ease function: how motion_tokens.mjs writes a spring. Null when it is not one.
function linear(v) {
  const m = /linear\(([^)]*)\)/.exec(v || '');
  if (!m) return null;
  const pts = [];
  for (const stop of m[1].split(',')) {
    const bits = stop.trim().split(/\s+/), at = bits.filter((b) => b.endsWith('%')), y = bits.filter((b) => !b.endsWith('%'));
    if (y.length !== 1 || y[0] === '' || !Number.isFinite(+y[0]) || at.length > 2) return null;
    for (const a of at.length ? at : [null]) pts.push({ x: a === null ? null : parseFloat(a) / 100, y: +y[0] });
  }
  if (pts.length < 2) return null;
  pts[0].x ??= 0; pts[pts.length - 1].x ??= 1;
  let far = -Infinity;
  for (const p of pts) if (p.x !== null) far = p.x = Math.max(far, p.x);   // a stop never lies before the one it follows
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].x !== null) continue;
    let j = i; while (pts[j].x === null) j++;
    const a = pts[i - 1].x, step = (pts[j].x - a) / (j - i + 1);      // stops without a place share the gap evenly
    for (let k = i; k < j; k++) pts[k].x = a + step * (k - i + 1);
  }
  return (x) => {
    let i = 1; while (i < pts.length - 1 && pts[i].x <= x) i++;
    const a = pts[i - 1], b = pts[i];
    if (x <= a.x) return a.y; if (x >= b.x) return b.y;
    return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
  };
}
// enter, exit: arriving, and fading where it stands; leave: going out of the frame for good; spring, springDur: what a
// hand let go of. delays(i) is when item i of a set starts: each gap is decay times the one before it.
function tokens(el = html()) {
  const cs = getComputedStyle(el);
  const get = (n) => cs.getPropertyValue(n).trim();
  const move = seconds(get('--dur-move'), 0.45), enter = curve(get('--ease-enter'), 'expo.out');
  const step = seconds(get('--stagger-step'), 0.06), d = parseFloat(get('--stagger-decay')), decay = d >= 0 && d < 1 ? d : 1;
  return {
    scene: seconds(get('--dur-scene'), 0.9),
    move,
    moveOut: seconds(get('--dur-move-out'), move * 0.7),
    quick: seconds(get('--dur-quick'), 0.22),
    enter,
    exit: curve(get('--ease-exit'), 'power2.out'),
    leave: curve(get('--ease-leave'), 'power2.in'),
    travel: curve(get('--ease-move'), 'power3.inOut'),
    spring: linear(get('--spring')) || curve(get('--spring'), enter),
    springDur: seconds(get('--spring-dur'), 0.6),
    stagger: step,
    decay,
    delays: (i) => (decay < 1 ? (step * (1 - decay ** i)) / (1 - decay) : step * i),
    distance: parseFloat(get('--travel-lg')) || 40,
  };
}

// ---- environment ---------------------------------------------------------
const mq = (q) => matchMedia(q);
const reduced = () => html().dataset.motion === 'reduce' || mq('(prefers-reduced-motion: reduce)').matches;
const coarse = () => mq('(pointer: coarse)').matches || !mq('(hover: hover)').matches;
const narrow = (w = 900) => innerWidth < w;

const PLUGIN_FILES = { ScrollTrigger: 'ScrollTrigger', SplitText: 'SplitText', Flip: 'Flip', Observer: 'Observer', ScrambleTextPlugin: 'ScrambleTextPlugin', DrawSVGPlugin: 'DrawSVGPlugin', MotionPathPlugin: 'MotionPathPlugin', MorphSVGPlugin: 'MorphSVGPlugin', Draggable: 'Draggable', InertiaPlugin: 'InertiaPlugin', CustomEase: 'CustomEase' };
// The pinned jsDelivr files, by hash: a file that has changed does not run. Change these with the versions in CDN.
const SRI = {
  gsap: '3vCAhD+a3BOliP3QqjQINn6ZWiZxoqu0WFxX5ZQZgqekDZuSb1mJBrrLMmu94H8f',
  ScrollTrigger: 'H2WL1iy/jKQQ7MTHU2hskZKNHTYWWD/KgKE1vCNnaWY8An2ESTh23KN/fTp8XS3j',
  SplitText: 'e98MX/fxZrUXA/6T+aCptryLfHgR2FpEmWxDbbPloHT0Qg79dEXKdLJ/iwD2lzxs',
  Flip: 'xR88kf2b8M3o5d6ggk7esxOrWIOpcbo46xvxry4lyanM4R2V7ZMwCgrEwNOfsQt0',
  Observer: 'UtVTjqTKchB107q18OsU9WAYyzAL7xSZtyd6olQxZOEz4umUzrJAOggk+9gA6xrT',
  ScrambleTextPlugin: 'UHVs9mYuuHHEbb0uaj7lbTD4NacAS/SojrIA22Suvx/scxF+a/RqCKE6+N5y7KV7',
  DrawSVGPlugin: 'fynVx3iMchteqKcx/rkUAX8fWugxllTPhisYGTDw03tf1trspBGOvlurai60MD4A',
  MotionPathPlugin: '0PduWGnsKRJBzpu9A/sXL5KEIA1ukwvw/hQ0ygysO756Lfz8NyWKvPuWuwVjdJFX',
  MorphSVGPlugin: 'D/iaHaqUikMvdBo5eXXSbjpM4dcKQQvKZ+2tSVwkkHtuGBMGF0NbCY0I2vHTMWSo',
  Draggable: 'qbuvwkxnIs50zDsDvk2xdRVJ8sxUoiykmhVL5h63Gxat7wSF2PWtJMdLLUXHYIe0',
  InertiaPlugin: 'Mp2wh0438T8F9sCJwvwEKnZYhLf5KoH2pqqeAbQHsVh8YMPGm2xcniRhHU7CIzDA',
  CustomEase: '++5sT9DVSABtc1XZtcb93Mq1PG0sp9qyiFZKq393rPM85QHjGHCtFM3Yr2f1QOk0',
  lenis: 'Gfv1kMCtbNe3yzRcJh/dznZv3jIZVOzOBkjIX1ZBUfwaeHv4sKshMgw4Ag774CNv',
};
const loading = {};
// One library file, asked for once: from where the page says it lives, else from jsDelivr with its hash.
function library(lib, file) {
  const meta = document.querySelector(`meta[name="ff-${lib}"]`);
  const base = bases[lib] || (meta ? new URL(meta.content.replace(/\/?$/, '/'), document.baseURI).href : CDN[lib]), src = `${base}${file}.min.js`;
  loading[src] ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    if (base === CDN[lib]) { s.integrity = `sha384-${SRI[file]}`; s.crossOrigin = 'anonymous'; }
    s.src = src; s.async = false;
    s.onload = resolve; s.onerror = () => { delete loading[src]; s.remove(); reject(new Error(`could not load ${src}`)); };   // a later mount may ask again
    document.head.appendChild(s);
  });
  return loading[src];
}
async function loadGsap(needs = []) {
  if (!injected.gsap && !window.gsap) await library('gsap', 'gsap');
  const gsap = injected.gsap || window.gsap;
  const out = { gsap };
  for (const name of needs) {
    let plugin = injected[name] || window[name];
    if (!plugin) {
      if (!PLUGIN_FILES[name]) throw new Error(`unknown GSAP plugin ${name}`);
      await library('gsap', PLUGIN_FILES[name]);
      plugin = window[name];
    }
    if (!plugin) throw new Error(`${name} did not load`);
    gsap.registerPlugin(plugin);
    out[name] = plugin;
  }
  return out;
}

// Three.js, for the parts that are places or things. One copy for the page: configure({ THREE, GLTFLoader }) from the
// project's own packages, else the versioned module files.
async function three(addons = []) {
  const out = { THREE: injected.THREE || await import(/* webpackIgnore: true */ /* @vite-ignore */ `${THREE_AT}+esm`) };
  for (const a of addons) out[a] = injected[a] || (await import(/* webpackIgnore: true */ /* @vite-ignore */ `${THREE_AT}examples/jsm/loaders/${a}.js/+esm`))[a];
  return out;
}

// ---- pausing ---------------------------------------------------------------
const paused = () => html().classList.contains('ff-paused');
const said = () => document.dispatchEvent(new CustomEvent('ff:motion'));   // the parts and surfaces that run by themselves listen for it
let stopped = [];            // endless tweens no part holds itself (a part the project has rewritten)
const endless = (t) => t.repeat() === -1 && !t.paused() && (t.getChildren ? t.getChildren(true, true, false) : [t]).some((c) => c.targets().some((n) => n && n.closest && n.closest('[data-ff]')));
// For a pause button (WCAG 2.2.2): holds what moves by itself, the loops, intervals and living surfaces. An entrance
// under way finishes, so nothing is frozen half hidden; what the reader's own scroll or hand moves still follows it;
// ScrollTrigger is not touched, so every pin and position is where it was.
function pause() {
  if (paused()) return;
  html().classList.add('ff-paused'); said();
  const gsap = injected.gsap || window.gsap;
  stopped = gsap ? gsap.globalTimeline.getChildren(true, true, true).filter(endless) : [];
  stopped.forEach((t) => t.pause());
}
function resume() {
  if (!paused()) return;
  html().classList.remove('ff-paused'); said();
  stopped.forEach((t) => t.parent && t.resume());   // no parent: killed meanwhile
  stopped = [];
}
// For a part that runs by itself: fn(true) while its host is on screen and nothing is paused, fn(false) when not.
function whileSeen(el, fn) {
  let seen = !('IntersectionObserver' in window), on = null;
  const tell = () => { const v = seen && !paused(); if (v !== on) { on = v; fn(v); } };
  const io = seen ? null : new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; tell(); });
  io && io.observe(boxOf(el));
  document.addEventListener('ff:motion', tell);
  tell();
  return () => { io && io.disconnect(); document.removeEventListener('ff:motion', tell); };
}

// ---- mounting --------------------------------------------------------------
function opts(el) {
  try { return JSON.parse(el.dataset.ffOpts || '{}'); } catch { console.warn(`ff-kit: bad data-ff-opts on ${el.dataset.ff}`); return {}; }
}
// Which folder a part lives in (scripts/catalog.json is the catalogue; this list only routes the import).
const SURFACES = new Set(['liquid-mark', 'written', 'coil', 'image-dissolve', 'liquid-reveal', 'disperse', 'lens', 'material-seam', 'hung-prints', 'raking-light', 'cut-and-whole', 'set-in-words', 'unfold', 'growth-rings', 'woven-name',
  'studio', 'engraving', 'halftone', 'reeded-glass', 'pool-light', 'window-light', 'cut-paper', 'cast-glass', 'darkroom', 'held-to-light', 'marbled', 'slit-sheet', 'wood-type', 'hanging-threads', 'carved-bar', 'blind-relief']);
const importPart = (id) => {
  if (!/^[a-z0-9-]+$/.test(id || '')) return Promise.reject(new Error(`bad part id "${id}"`));
  const bundled = parts[id] || (globalThis.__ffParts && globalThis.__ffParts[id]);   // handed to configure(), or inline in ff-kit.bundle.js
  if (bundled) return Promise.resolve(bundled);
  if (globalThis.__ffParts) return Promise.reject(new Error(`"${id}" is not in ff-kit.bundle.js: run node kit.mjs add ${id}`));
  return import(/* webpackIgnore: true */ /* @vite-ignore */ new URL(`${SURFACES.has(id) ? 'surfaces' : 'moments'}/${id}.js`, BASE).href);
};

// Loading a part (its module and the GSAP plugins it names) can run in parallel;
// mounting cannot. ScrollTrigger works out each trigger's position when it is
// made, so pinned parts have to be made top to bottom or the ones further down
// measure a page that their pins have not lengthened yet.
async function prepare(el) {
  const mod = await importPart(el.dataset.ff);
  const meta = mod.meta || {};
  return { mod, meta, libs: meta.gsap ? await loadGsap(meta.gsap) : {} };
}

// Why a part shows its finished state instead of moving, or '' when it moves.
const stillReason = (meta) => (reduced() ? 'reduced' : (meta.pointer && coarse()) ? 'coarse' : (meta.minWidth && innerWidth < meta.minWidth) ? 'narrow' : '');
// A part that has to load a picture (meta.near) waits until the reader is a screen away from it, so a lazy
// picture far down the page neither loads early nor holds up the parts after it. A part that also pins must not
// wait to do it (everything below would be measured without its pin): it pins at once and calls near() itself.
const near = (el) => new Promise((resolve) => {
  if (!('IntersectionObserver' in window)) return resolve();
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting) || !el.isConnected) { io.disconnect(); resolve(); } }, { rootMargin: '100% 0px' });
  io.observe(boxOf(el));
});
// A host that is display: contents has no box of its own: what is on screen is its first child that has one.
const boxOf = (el) => (el.getClientRects().length ? el : [...el.querySelectorAll('*')].find((n) => n.getClientRects().length) || el);

// One call to mountAll(), scope() or mount(): its root, the hosts it has taken on and its own clock. Until its part has
// mounted a host is held (data-ff-held: ff-kit.css hides what is about to arrive), and after HOLD it is shown whatever
// happens; a part that arrives later than that is late, and an entrance would take away what is already being read.
const calls = new Set();
function begin(root, page = false) {
  if (!root) throw new Error('ff-kit: no root to mount in');
  window.ffKit ||= kit;
  const c = html().classList, call = { root, page, els: new Set(), over: false, late: false };
  if (page) c.add('ff-js');                                      // the whole page is held from now, before its parts are even counted
  else if (!c.contains('ff-js')) c.add('ff-js', 'ff-safe');      // only this root's parts are, one by one
  c.remove('ff-ready');
  arm(call);
  calls.add(call);
  return call;
}
function arm(call) {
  call.timer = setTimeout(() => { call.late = true; if (call.page) html().classList.add('ff-safe'); call.els.forEach(letGo); }, HOLD);
}
function end(call) {
  if (call.over) return;
  call.over = true;
  clearTimeout(call.timer); calls.delete(call);
  call.els.forEach(letGo);
  if (call.page) html().classList.add('ff-safe');
  if (!calls.size) html().classList.add('ff-ready');
}
const letGo = (el) => { delete el.dataset.ffHeld; };
const take = (call, el) => { known.add(el); call.els.add(el); if (!el.__ff && !call.late && !reduced()) el.dataset.ffHeld = '1'; };

function start(el, ready, late) {
  if (el.__ff) return el.__ff;
  const id = el.dataset.ff, run = (el.__ffRun = {});
  known.add(el);
  const gone = () => el.__ffRun !== run;       // destroyed, or mounted again, while this one was still loading
  el.__ff = (async () => {
    try {
      const { mod, meta, libs } = await (ready || prepare(el));
      if (gone()) return { destroy() {} };
      el.__ffMeta = meta;
      const why = stillReason(meta);
      const lib = { ...libs, tokens: tokens(el), reduced, coarse, narrow, near, whileSeen, three, gone, still: why, late: late(), kitBase: BASE };
      if (why) el.dataset.ffStill = why;
      if (why && !meta.runsStill) { el.dataset.ffMounted = '1'; return { destroy() {} }; }
      if (meta.near) { el.dataset.ffWaiting = '1'; await near(el); delete el.dataset.ffWaiting; if (gone()) return { destroy() {} }; }
      const api = (await mod.default(el, opts(el), lib)) || {};
      if (gone()) { try { api.destroy && api.destroy(); } catch { /* it never showed */ } return { destroy() {} }; }
      el.dataset.ffMounted = '1';
      el.ffPart = api;
      if (el.getClientRects().length && !el.offsetHeight && el.offsetHeight !== undefined) console.warn(`ff-kit: ${id} runs in a host with no height, so nothing of it can be seen: give the host one`);
      return api;
    } catch (e) {
      if (gone()) return { destroy() {} };
      el.dataset.ffFailed = String(e && e.message || e).slice(0, 160);
      console.warn(`ff-kit: ${id} failed: ${el.dataset.ffFailed}`);
      return { destroy() {} };
    } finally { if (!gone()) letGo(el); }
  })();
  return el.__ff;
}

async function mount(el) {
  const call = begin(el);
  take(call, el);
  try { return await start(el, null, () => call.late); } finally { end(call); }
}

function destroy(el) {
  const api = el.ffPart;
  try { api && api.destroy && api.destroy(); } catch (e) { console.warn(`ff-kit: ${el.dataset.ff} destroy failed: ${e.message}`); }
  delete el.ffPart; delete el.__ff; delete el.__ffRun; delete el.__ffMeta;
  for (const k of ['ffMounted', 'ffStill', 'ffWaiting', 'ffFailed', 'ffHeld']) delete el.dataset[k];
  known.delete(el);
  calls.forEach((c) => c.els.delete(el));
}

function destroyAll(root = document) {
  const inside = (n) => root === document || (n !== document && root.contains(n));
  for (const c of [...calls]) if (inside(c.root)) end(c);      // a mount still under way stops here
  for (const el of [...known]) if (inside(el)) destroy(el);
  if (root !== document) return;
  html().classList.remove('ff-ready', 'ff-opening');            // an opening that was still loading would hold its cover
  smooth(false);
  started = null;
}

// GSAP may be the page's own (script tags) or the project's (configure): either way its ScrollTrigger is told
// when the page's height is final.
const trigger = () => injected.ScrollTrigger || window.ScrollTrigger;
const refresh = () => { const st = trigger(); if (st) { st.sort(); st.refresh(); } };

async function run(call) {
  const { root } = call;
  if (call.over) return;
  const els = [...(root.matches && root.matches('[data-ff]') ? [root] : []), ...root.querySelectorAll('[data-ff]')];
  els.forEach((el) => take(call, el));
  if (html().hasAttribute('data-ff-smooth')) smooth();
  const ready = els.map((el) => { const p = prepare(el); p.catch(() => {}); return p; });
  for (let i = 0; i < els.length; i++) {
    const meta = await ready[i].then((r) => r.meta, () => ({}));
    if (call.over) return;                        // stopped: whoever stopped it has cleaned up, and may have begun again
    if (!call.els.has(els[i])) continue;          // destroyed while it waited its turn
    const m = start(els[i], ready[i], () => call.late);
    if (meta.holds) clearTimeout(call.timer);     // an opening: the page's own parts wait for it, so their clock starts when it leaves
    if (!meta.near) await m;
    if (meta.holds && !call.over) arm(call);
  }
  if (call.over) return;
  refresh();
  document.fonts && document.fonts.ready.then(refresh);
  if (document.readyState !== 'complete') addEventListener('load', refresh, { once: true });
  watch();
  html().dataset.ffParts = String(known.size);
  end(call);
}

async function mountAll(root = document) {
  await run(begin(root));
  return () => destroyAll(root);
}

// For a component or a route: holds and mounts everything inside root and returns its stop function at once, so
// leaving before the parts have finished loading leaves nothing behind.
function scope(root) {
  const call = begin(root);
  run(call);
  return () => { end(call); destroyAll(root); };
}

// The whole page, as the script tag does it: everything that will arrive is held from this moment, and the parts
// mount once the document is there.
let started = null;
function autoStart() {
  if (started || typeof document === 'undefined') return started;
  const call = begin(document, true);
  started = new Promise((r) => { document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r, { once: true }) : r(); }).then(() => run(call));
  return started;
}

// Turning a tablet, widening a window or changing the reduced-motion setting changes which parts may move.
let watching = false, again = 0;
function watch() {
  if (watching) return;
  watching = true;
  const reconsider = () => {
    clearTimeout(again);
    again = setTimeout(async () => {
      let changed = false;
      if (reduced()) unglide(); else if (wanted) smooth();
      for (const el of [...known]) {
        if (!el.__ffMeta || !el.isConnected) continue;
        if ((el.dataset.ffStill || '') === stillReason(el.__ffMeta)) continue;
        changed = true;
        destroy(el);
        await start(el, null, () => false);
      }
      if (changed) refresh();
    }, 250);
  };
  addEventListener('resize', reconsider);
  mq('(prefers-reduced-motion: reduce)').addEventListener('change', reconsider);
  new MutationObserver(reconsider).observe(html(), { attributes: true, attributeFilter: ['data-motion'] });   // the page's own motion switch
}

// Smooth scrolling is opt-in (<html data-ff-smooth>, or smooth()) and never runs under reduced motion: it stops when
// that is asked for and comes back when it is not. destroyAll() or smooth(false) ends it.
let wanted = false, asked = 0, glide = null;
const unglide = () => { asked++; glide && glide(); glide = null; };
async function smooth(on = true) {
  wanted = on;
  if (on) watch();
  if (!on || reduced()) return unglide();
  if (glide) return;
  const mine = ++asked;
  try {
    const { gsap, ScrollTrigger } = await loadGsap(['ScrollTrigger']);
    if (!injected.Lenis && !window.Lenis) await library('lenis', 'lenis');
    if (mine !== asked) return;       // ended, or asked for again, while it was loading
    const lenis = new (injected.Lenis || window.Lenis)({ autoRaf: false, anchors: true });
    const tick = (t) => lenis.raf(t * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    window.ffLenis = lenis;
    glide = () => { gsap.ticker.remove(tick); gsap.ticker.lagSmoothing(500, 33); lenis.destroy(); if (window.ffLenis === lenis) delete window.ffLenis; };
  } catch (e) { console.warn(`ff-kit: smooth scrolling off: ${e.message}`); }
}

const kit = { mount, mountAll, scope, destroy, destroyAll, configure, tokens, autoStart, smooth, pause, resume };
// The page's own script tag starts the kit; an app that imports this module calls it. The tag is what tells them apart:
// a module script of the page whose address is this file's. Its name has to match as well, because a bundler folds the
// module into a script that is the page's own too. ff-kit.bundle.js starts itself (kit.mjs writes its last lines).
const tagged = () => typeof document !== 'undefined' && HERE && new URL(HERE).pathname.endsWith('/ff-kit.js') && [...document.querySelectorAll('script[type="module"][src]')].some((s) => s.src === HERE);
if (tagged()) { window.ffKit = kit; if (!window.ffKitManual) autoStart(); }

window.ffKit = kit;
if (!window.ffKitManual) autoStart();
})();
