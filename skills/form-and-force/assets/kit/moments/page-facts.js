// SPDX-License-Identifier: MIT
// page-facts: a page that says what it is made of, measured in this browser on this visit: how heavy it was, how many
// files, how long it took, the typefaces that are really drawn, how many words stand on it and how long the reader has been here.
//   <p data-ff="page-facts">This page weighs <span data-ff-fact="weight">very little</span> in <span data-ff-fact="files">a few</span> files, …</p>
// Facts: weight (KB sent over the network this time), files, ready (seconds until it could be read), words, faces (the names),
//        here (minutes and seconds on the page, once a second while it is seen), depth (percent of the page scrolled past), size (the window).
// opts: locale, say { cached: "nothing at all, it was still here" }. What the browser will not tell stays as it is written in the page; nothing is sent anywhere.
export const meta = { gsap: [], runsStill: true };

export default function mount(el, o) {
  const slots = [...el.querySelectorAll('[data-ff-fact]')]; if (!slots.length) throw new Error('needs [data-ff-fact]');
  const lang = o.locale || document.documentElement.lang || undefined, n = (v, d = 0) => new Intl.NumberFormat(lang, { maximumFractionDigits: d }).format(v), was = slots.map((s) => s.innerHTML), say = { cached: 'nothing at all, it was still here', ...(o.say || {}) };
  const put = (k, v) => { if (v !== null && v !== undefined && v !== '') slots.forEach((s) => { if (s.dataset.ffFact === k && s.textContent !== v) s.textContent = v; }); };
  let seen = 0, last = performance.now(), timer = 0, far = 0;
  const load = () => {
    const nav = performance.getEntriesByType('navigation')[0], res = performance.getEntriesByType('resource'), known = res.filter((r) => r.transferSize > 0 || r.decodedBodySize > 0 || r.duration === 0), sent = [nav, ...res].reduce((s, r) => s + (r?.transferSize || 0), 0);
    put('files', n(res.length + 1)); if (known.length >= res.length * 0.8) put('weight', sent > 0 ? `${n(sent / 1024)} KB` : say.cached);   // files from elsewhere may hide their size: then the page does not guess
    if (nav && nav.domContentLoadedEventEnd > 0) put('ready', new Intl.NumberFormat(lang, { style: 'unit', unit: 'second', unitDisplay: 'long', maximumFractionDigits: 1 }).format(nav.domContentLoadedEventEnd / 1000));
    put('words', n((document.querySelector('main') || document.body).innerText.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length));
    const faces = [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, '')))]; if (faces.length) put('faces', new Intl.ListFormat(lang, { type: 'conjunction' }).format(faces));
  };
  const tick = () => { const t = performance.now(); if (!document.hidden) seen += t - last; last = t; const s = Math.round(seen / 1000); put('here', `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); };
  const deep = () => { const h = document.documentElement.scrollHeight - innerHeight; far = Math.max(far, h > 0 ? scrollY / h : 1); put('depth', new Intl.NumberFormat(lang, { style: 'percent' }).format(Math.min(1, far))); }, size = () => put('size', `${innerWidth} × ${innerHeight}`);
  const go = () => document.fonts.ready.then(load); if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
  seen = performance.now(); if (slots.some((s) => s.dataset.ffFact === 'here')) { tick(); timer = setInterval(tick, 1000); } addEventListener('scroll', deep, { passive: true }); addEventListener('resize', size); deep(); size(); el.classList.add('is-live');
  return { destroy() { clearInterval(timer); removeEventListener('load', go); removeEventListener('scroll', deep); removeEventListener('resize', size); slots.forEach((s, i) => { s.innerHTML = was[i]; }); el.classList.remove('is-live'); } };
}
