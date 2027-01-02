// SPDX-License-Identifier: MIT
// The documentation's pages: the part of the kit that heads each of them, the thumb index at the page's edge, the
// taut line over the way on, and on the kit's own page the projector, which plays any of its entries as it ships.
// Without it a page is its title, its text and its links; the table of the kit is then a list of links to its rows.
(() => {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)], base = new URL(document.body.dataset.kit, document.baseURI).href;
  let kit = null; const load = () => (kit ||= import(`${base}ff-kit.js`));
  const near = (el, fn, margin) => { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: margin }); io.observe(el); };
  const mount = async (el) => { try { await (await load()).mount(el); } catch (e) { console.warn(`heads: ${e.message}`); } };

  const head = $('.head');
  if (head) (async () => {
    await document.fonts.ready;                            // most of these read the letters as they are set
    for (const el of $$('[data-ff]', head)) await mount(el);
  })();
  for (const el of $$('.edge')) mount(el);                // hidden until it runs, so nothing would ever see it come near
  for (const el of $$('.pager')) near(el, () => mount(el), '100% 0px');

  // ------------------------------------------------------------ the projector
  const dialog = $('.projector'); if (!dialog) return;
  const all = $$('[data-play]'), stage = $('.projector-stage', dialog), ask = $('.projector-ask', dialog); let at = 0, allowed = false, frame = null;
  const play = () => {
    const a = all[at], { play: id, page } = a.dataset; allowed = true; ask.remove(); frame?.remove();
    frame = Object.assign(document.createElement('iframe'), { src: `${base}${page}`, title: `${id}, running on the kit's own page` }); stage.append(frame); dialog.classList.add('is-loading');
    frame.addEventListener('load', async () => {
      const w = frame.contentWindow, d = w.document, mine = frame; dialog.classList.remove('is-loading');
      // A part stands somewhere on a long page: go to it as soon as what pins has found its height.
      if (all[at].dataset.kind === 'moment' || all[at].dataset.kind === 'surface') { const seek = (n = 0) => { if (mine !== frame) return; const all = [...d.querySelectorAll(`[data-ff="${id}"]`)].filter((e) => !e.closest('[data-ff="opening"]')), el = all.find((e) => e.getClientRects().length) || all[0]; if (el && (d.documentElement.classList.contains('ff-ready') || n > 40)) { const host = el.closest('.pin-spacer') || el, r = host.getBoundingClientRect(); w.scrollTo({ top: Math.max(0, r.top + w.scrollY - (r.height > w.innerHeight ? 0 : (w.innerHeight - r.height) / 2)), behavior: 'instant' }); } else if (n < 60) setTimeout(() => seek(n + 1), 120); }; seek(); }
      d.addEventListener('keydown', (e) => { if (e.key === 'Escape') dialog.close(); });
    });
  };
  const show = (i) => {
    at = (i + all.length) % all.length; const { play: id, does, kind } = all[at].dataset;
    $('h2', dialog).textContent = id; $('.projector-does', dialog).textContent = `${does}.`; $('code', dialog).textContent = `node kit.mjs ${kind === 'moment' || kind === 'surface' ? 'add' : 'show'} ${id}`;
    if (allowed) play();
  };
  for (const [i, a] of all.entries()) a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); show(i); dialog.showModal(); });
  for (const b of $$('[data-step]', dialog)) b.addEventListener('click', () => show(at + Number(b.dataset.step)));
  $('button', ask).addEventListener('click', play); $('[data-close]', dialog).addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { frame?.remove(); frame = null; all[at].focus({ preventScroll: true }); });
  // Every row of the tables can be played too.
  const rows = new Map(all.map((a, i) => [a.dataset.play, i]));
  for (const tr of $$('tr[id^="row-"]')) { const i = rows.get(tr.id.slice(4)); if (i === undefined) continue; const b = Object.assign(document.createElement('button'), { type: 'button', className: 'row-play', textContent: 'Play' }); b.setAttribute('aria-label', `Play ${tr.id.slice(4)}`); b.addEventListener('click', () => { show(i); dialog.showModal(); }); tr.cells[0].append(b); }
})();
