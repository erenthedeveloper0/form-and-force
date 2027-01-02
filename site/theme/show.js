// SPDX-License-Identifier: MIT
// The landing page: one sentence, and seven sites it turns into. Needs the kit (assets/kit-*/), which it mounts itself:
// what pins the page in the page's own order, and every surface only while the reader is near it, because a browser
// keeps about sixteen WebGL contexts and this page has more surfaces than that.
//
//   show.site(slug, fn)   a site's own script: fn(root, tools) runs once the kit is there
//   tools                 { gsap, ScrollTrigger, still, seen(el, fn), $, $$ }
//
// Without it the page is complete: the sentence stands written out between the sites, and the end is a list of links.
window.show = (() => {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const doc = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sites = {};
  const seen = (el, fn) => { new IntersectionObserver((es) => fn(es[es.length - 1].isIntersecting)).observe(el); };
  const site = (slug, fn) => { sites[slug] = fn; };

  // ------------------------------------------------------------ type that fills its box
  // The largest size at which the words stay inside their box, and no word is broken.
  function fill(node, width, height, most = 900) {
    let lo = 16, hi = most;
    for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; node.style.fontSize = `${m}px`; if (node.scrollWidth <= width + 1 && node.offsetHeight <= height) lo = m; else hi = m; }
    node.style.fontSize = `${Math.floor(lo)}px`;
  }

  // ------------------------------------------------------------ the doors: two rows of letters, each exactly as wide as the screen
  const rows = $$('.door-row');
  function doors() {
    const hero = $('.hero'); if (!hero) return;
    // The box is exactly as high as the letters in it: their own measure, with room for what is round and stands over.
    const pen = document.createElement('canvas').getContext('2d'); pen.font = `850 100px ${getComputedStyle(rows[0].querySelector('b')).fontFamily}`; const m = pen.measureText('O'), cap = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) / 100 + 0.01;
    const low = cap / 2 - (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 200 - m.actualBoundingBoxDescent / 100; hero.style.setProperty('--cap', cap.toFixed(4)); hero.style.setProperty('--low', Math.max(0, low).toFixed(4));
    const box = hero.getBoundingClientRect(), high = rows[0].clientHeight - parseFloat(getComputedStyle(rows[0]).paddingBottom);
    for (const row of rows) {
      const cs = getComputedStyle(row), W = row.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), letters = $$('b', row);
      const width = () => letters.reduce((a, b) => a + b.offsetWidth, 0);
      let size = high / 0.7, axis = 50; row.style.setProperty('--size', `${size}px`); row.style.setProperty('--tall', 1);
      if (!still) letters.forEach((b) => { b.style.transition = 'none'; });
      row.style.setProperty('--wdth', '50%');
      if (width() > W) { size *= W / width(); row.style.setProperty('--size', `${size}px`); row.style.setProperty('--tall', (high / cap / size).toFixed(3)); }
      else { let lo = 50, hi = 150; for (let i = 0; i < 9; i++) { axis = (lo + hi) / 2; row.style.setProperty('--wdth', `${axis}%`); if (width() > W) hi = axis; else lo = axis; } row.style.setProperty('--wdth', `${lo.toFixed(1)}%`); }
      letters.forEach((b) => { b.style.transition = ''; });
    }
    // Where each letter stands, so that its picture opens from there.
    for (const a of $$('.door')) { const r = $('b', a).getBoundingClientRect(), i = $('img', a).style; $('span', a).style.maxWidth = `${Math.ceil(r.width) - 2}px`; i.setProperty('--t', `${r.top - box.top}px`); i.setProperty('--l', `${r.left - box.left}px`); i.setProperty('--r', `${box.right - r.right}px`); i.setProperty('--b', `${box.bottom - r.bottom}px`); }
    hero.classList.add('is-set');
  }

  // ------------------------------------------------------------ the sentence: its last words go, and others come
  const asks = $$('.ask').map((el) => ({ el }));
  const split = (node) => {
    const text = node.textContent; node.setAttribute('aria-label', text); node.textContent = '';
    for (const word of text.split(' ')) { const w = document.createElement('span'); w.className = 'ask-w'; w.setAttribute('aria-hidden', 'true'); for (const ch of word) { const c = document.createElement('i'); c.textContent = ch; w.append(c); } node.append(w, ' '); }
    return $$('i', node);
  };
  function prepare(a) {
    const { el } = a; a.hold = $('.ask-hold', el); a.top = $('.ask-line:not(.ask-under)', el); a.under = $('.ask-under', el);
    a.caret = document.createElement('span'); a.caret.className = 'ask-caret'; a.hold.append(a.caret);
    a.next = split($('.ask-new', a.top)); a.was = split($('.ask-old', a.under)); el.classList.add('is-live');
  }
  function measure(a) {
    const W = a.hold.clientWidth, H = innerHeight, room = W - 2 * parseFloat(getComputedStyle(a.top).paddingLeft), box = a.hold.getBoundingClientRect();
    for (const b of [$('.ask-new', a.top), $('.ask-old', a.under)]) fill(b, room, H * (W < 700 ? 0.56 : 0.72));
    const at = (c) => { const r = c.getBoundingClientRect(); return { l: r.left - box.left, r: r.right - box.left, t: r.top - box.top, b: r.bottom - box.top }; };
    a.nextAt = a.next.map(at); a.wasAt = a.was.map(at); a.W = W; a.key = '';
    // How far the ground has come when so many letters stand: never behind the widest line, and whole at the end.
    const first = a.nextAt.filter((p) => Math.abs(p.t - a.nextAt[0].t) < 4).length; let far = 0;
    a.edge = a.nextAt.map((p, i) => (far = Math.max(far, p.r + W * 0.012, (W * (i + 1)) / first)));
  }
  function write(a) {
    const r = a.el.getBoundingClientRect(), run = r.height - innerHeight, p = clamp(-r.top / Math.max(1, run));
    const gone = Math.round(clamp((p - 0.04) / 0.34) * a.was.length), here = Math.round(clamp((p - 0.46) / 0.42) * a.next.length), key = `${gone}/${here}`;
    if (key === a.key) return; a.key = key;
    a.was.forEach((c, i) => { c.style.visibility = i < a.was.length - gone ? '' : 'hidden'; }); a.next.forEach((c, i) => { c.style.visibility = i < here ? '' : 'hidden'; });
    const left = a.was.length - gone, at = here ? a.nextAt[here - 1] : left ? a.wasAt[left - 1] : { ...a.nextAt[0], r: a.nextAt[0].l };
    a.caret.style.cssText = `transform:translate(${at.r + 4}px,${at.t}px);height:${at.b - at.t}px`; a.caret.classList.toggle('is-new', here > 0); a.caret.hidden = here === a.next.length;
    const x = here ? Math.min(a.W, a.edge[here - 1]) : 0; a.hold.style.setProperty('--x', `${here === a.next.length ? a.W : x}px`);
  }

  // ------------------------------------------------------------ the bar at the foot: the sentence as it stands now
  const word = $('#your-word'), bands = $$('.band b'), names = Object.fromEntries($$('[data-ask]').map((a) => [a.dataset.ask, $('.ask-new', a).textContent]));
  let now = '', own = '';
  function say(slug) { if (slug === now) return; now = slug; doc.dataset.now = slug; if (word && !own && document.activeElement !== word) word.value = names[slug] || 'whoever you are'; }
  function type() {
    own = word.value.trim(); bands.forEach((b) => { b.textContent = own || names[b.closest('[data-face]').dataset.face]; });
    fitBands();
  }
  function fitBands() { for (const b of bands) { const a = b.parentElement; fill(b, a.clientWidth - 2 * parseFloat(getComputedStyle(a).paddingLeft), a.clientHeight * 0.96, a.clientHeight); } }

  let queued = false; const worlds = $$('.world');
  const after = $('#what');
  function look() {
    queued = false; const mid = innerHeight * 0.6; let asking = false;
    for (const a of asks) { const r = a.el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) { if (!still) write(a); if (r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.55) asking = true; } }
    doc.classList.toggle('is-asking', asking);
    const w = worlds.find((n) => { const r = n.getBoundingClientRect(); return r.top < mid && r.bottom > mid; }); if (w) say(w.dataset.world); else if (scrollY < innerHeight || (after && after.getBoundingClientRect().top < mid)) say('');
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(look); } };
  function size() { doors(); if (!still) asks.forEach(measure); fitBands(); queue(); }

  // ------------------------------------------------------------ the kit
  // Surfaces neither pin nor change the height of the page: they come and go with the reader.
  const SURFACES = new Set('image-dissolve liquid-reveal lens material-seam hung-prints raking-light cut-and-whole set-in-words unfold growth-rings woven-name engraving halftone reeded-glass pool-light window-light cut-paper cast-glass darkroom held-to-light marbled slit-sheet wood-type hanging-threads carved-bar blind-relief liquid-mark written coil'.split(' '));
  const WAITS = new Set(['flow-round']);        // it waits for the reader itself, and nothing below it may wait for it
  // The opening's own part: the sentence tries its seven endings while their typefaces arrive. What it shows is what is there.
  const endings = { meta: { runsStill: true }, default(el) { const all = [...el.children]; let on = -1; return { progress(v) { const i = Math.min(all.length - 1, Math.floor(v * all.length)); if (i !== on) { on = i; all.forEach((n, k) => { n.style.visibility = k === i ? 'visible' : 'hidden'; }); } }, destroy() { all.forEach((n) => { n.style.visibility = ''; }); } }; } };

  async function start() {
    const kit = await import(new URL(document.body.dataset.kit + 'ff-kit.js', document.baseURI).href); window.ffKit = kit; kit.configure({ parts: { 'site-endings': endings } });
    const all = $$('[data-ff]').filter((n) => !n.parentElement.closest('[data-ff="opening"]')), bar = $('[data-ff="bar-to-end"]'), cover = $('[data-ff="opening"]');
    const near = all.filter((n) => SURFACES.has(n.dataset.ff)), own = all.filter((n) => !SURFACES.has(n.dataset.ff) && n !== bar && n !== cover);
    // On a phone or a small tablet the bar has room for the ending alone; the rest of the sentence waits in the panel.
    if (bar && innerWidth < 1000) { const l = $('label', bar); l.removeAttribute('data-ff-bar'); l.setAttribute('data-ff-end', ''); }
    if (bar) await kit.mount(bar);
    if (cover) await kit.mount(cover);
    const tools = () => ({ gsap: window.gsap, ScrollTrigger: window.ScrollTrigger, still, seen, clamp, $, $$ });
    for (const [slug, fn] of Object.entries(sites)) { const root = document.getElementById(slug) || document; try { await fn(root, tools()); } catch (e) { console.warn(`show: ${slug}: ${e.message}`); } }
    for (const n of own) { const m = kit.mount(n); if (!WAITS.has(n.dataset.ff)) await m; }
    await kit.mountAll(document.createElement('div'));      // nothing in it: it refreshes what pins, and watches the window from now on
    // One at a time, and none while the last is still being made.
    let chain = Promise.resolve(); const wants = new Map();
    const turn = (n) => { chain = chain.then(async () => { const on = wants.get(n); if (on && !n.dataset.ffMounted && !n.dataset.ffFailed) { await Promise.race([kit.mount(n), new Promise((r) => setTimeout(r, 400))]); } else if (!on && n.ffPart) kit.destroy(n); }); };
    const io = (margin, on) => new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting === on) { wants.set(e.target, on); turn(e.target); } }), { rootMargin: margin });
    const come = io('110% 0px', true), go = io('260% 0px', false); near.forEach((n) => { come.observe(n); go.observe(n); });
    window.ScrollTrigger?.addEventListener('refresh', () => { if (!still) asks.forEach(measure); queue(); });
    doc.classList.add('is-shown');
  }

  addEventListener('DOMContentLoaded', () => {
    if (!still) asks.forEach(prepare); else asks.forEach((a) => a.el.classList.add('is-still'));
    size(); document.fonts.ready.then(size); let t = 0; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(size, 120); }); addEventListener('scroll', queue, { passive: true });
    for (const a of $$('.door[data-face]')) { a.addEventListener('pointerenter', () => say(a.dataset.face)); a.addEventListener('focus', () => say(a.dataset.face)); a.addEventListener('pointerleave', () => say('')); }
    if (word) {
      word.addEventListener('focus', () => { if (!own) word.value = ''; const bar = $('[data-ff="bar-to-end"]'); bar.ffPart && !bar.classList.contains('is-last') && bar.ffPart.open && bar.ffPart.open(); });
      word.addEventListener('input', type); word.addEventListener('blur', () => { if (!own) { const k = now; now = null; say(k || ''); } });
      word.form.addEventListener('submit', async (e) => {
        e.preventDefault(); const b = $('button[type="submit"]', word.form), text = `Make me a website for ${own || word.value || 'whoever you are'}`; let ok = true;
        try { await navigator.clipboard.writeText(text); } catch { ok = false; }
        const said = b.textContent; b.textContent = ok ? 'Copied. Now say it to Claude' : 'Select the sentence to copy it'; setTimeout(() => { b.textContent = said; }, 2600);
      });
    }
    start().catch((e) => { console.warn(`show: ${e.message}`); doc.classList.remove('ff-opening'); });
  });
  return { site, $, $$, clamp, seen, still, fill };
})();
