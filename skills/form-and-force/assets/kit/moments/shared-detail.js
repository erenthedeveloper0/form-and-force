// SPDX-License-Identifier: MIT
// shared-detail: a picture in an index opens into its detail view by
// travelling there: the same picture grows from where it sat into the large
// frame, the words arrive beside it, and closing sends it back to its place.
// The detail is a real modal <dialog> (focus moves in, Escape and the close
// button work, focus returns to the link). Every item is an ordinary link to
// its own page, so without script, or with a modifier key, it simply navigates.
//   <ul data-ff="shared-detail">
//     <li><a href="work/atlas.html" data-ff-detail-item>
//       <img src="atlas-thumb.jpg" data-ff-full="atlas-large.jpg" alt="…"><span>Atlas</span>
//       <template data-ff-detail><h2>Atlas</h2><p>Two lines on what it was.</p></template>
//     </a></li> …
//   </ul>
// opts: close ("Close"), more ("Open the project", the link to the item's page; false
//       for none), label ("Project detail", the dialog's name).
export const meta = { gsap: ['Flip'], runsStill: true };

export default function mount(el, o, { gsap, Flip, tokens, still }) {
  const items = [...el.querySelectorAll('[data-ff-detail-item]')].filter((a) => a.querySelector('img'));
  if (!items.length) throw new Error('needs [data-ff-detail-item] links, each with an img');
  const dlg = document.createElement('dialog');
  dlg.className = 'ff-detail';
  dlg.setAttribute('aria-label', o.label || 'Project detail');
  dlg.innerHTML = '<div class="ff-detail-ground"></div><button type="button" class="ff-detail-close"></button><figure class="ff-detail-figure"><img alt=""></figure><div class="ff-detail-body"></div>';
  document.body.append(dlg);
  const ground = dlg.querySelector('.ff-detail-ground'), btn = dlg.querySelector('.ff-detail-close');
  const frame = dlg.querySelector('.ff-detail-figure'), big = frame.querySelector('img'), body = dlg.querySelector('.ff-detail-body');
  btn.textContent = o.close || 'Close';
  btn.autofocus = true;   // focus lands on the way out, whatever the browser's dialog focusing rule
  let current = null, busy = false;
  const thumbOf = (item) => item && item.querySelector('img');
  // The large picture keeps the thumbnail's proportion, so the move is one uniform scale and nothing stretches.
  const size = () => {
    const t = thumbOf(current);
    if (!t) return;
    const r = t.offsetWidth / Math.max(1, t.offsetHeight), W = frame.clientWidth, H = frame.clientHeight;
    const w = Math.min(W, H * r);
    Object.assign(big.style, { width: `${Math.round(w)}px`, height: `${Math.round(w / r)}px` });
  };
  const open = (item) => {
    const thumb = thumbOf(item);
    current = item;
    big.src = thumb.dataset.ffFull || thumb.currentSrc || thumb.src;
    big.alt = thumb.alt;
    body.replaceChildren();
    const tpl = item.querySelector('template[data-ff-detail]');
    if (tpl) body.append(tpl.content.cloneNode(true));
    else { const h = document.createElement('h2'); h.textContent = (item.textContent || '').trim(); body.append(h); }
    if (o.more !== false && item.getAttribute('href')) {
      const a = document.createElement('a');
      a.href = item.getAttribute('href'); a.className = 'ff-detail-more'; a.textContent = o.more || 'Open the project';
      body.append(a);
    }
    dlg.showModal();
    size();
    if (still) return;
    busy = true;
    gsap.set(thumb, { visibility: 'hidden' });
    gsap.from(big, { ...Flip.fit(big, thumb, { scale: true, getVars: true }), duration: tokens.move * 1.6, ease: tokens.travel, onComplete: () => { busy = false; } });
    gsap.fromTo(ground, { opacity: 0 }, { opacity: 1, duration: tokens.move, ease: tokens.exit });
    // Opacity only: hiding the focused close button with visibility would drop focus to the page behind.
    gsap.fromTo([btn, ...body.children], { opacity: 0, y: tokens.distance / 2 }, { opacity: 1, y: 0, duration: tokens.move, ease: tokens.enter, stagger: tokens.stagger, delay: tokens.move * 0.7 });
  };
  const settle = () => {
    const thumb = thumbOf(current);
    gsap.set([big, ground, btn, ...body.children], { clearProps: 'transform,opacity,visibility' });
    if (thumb) gsap.set(thumb, { clearProps: 'visibility' });
    busy = false;
  };
  const close = () => {
    if (busy || !dlg.open) return;
    const thumb = thumbOf(current);
    if (still || !thumb || !thumb.offsetWidth) { dlg.close(); settle(); return; }
    busy = true;
    gsap.to([btn, ...body.children], { opacity: 0, duration: tokens.quick, ease: tokens.exit });
    gsap.to(ground, { opacity: 0, duration: tokens.move * 1.3, ease: tokens.exit });
    gsap.to(big, { ...Flip.fit(big, thumb, { scale: true, getVars: true }), duration: tokens.move * 1.3, ease: tokens.travel, onComplete: () => { dlg.close(); settle(); } });
  };
  const onClick = (e) => {
    const item = e.target.closest('[data-ff-detail-item]');
    if (!item || !items.includes(item) || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return;
    e.preventDefault();
    if (!busy) open(item);
  };
  const onCancel = (e) => { e.preventDefault(); close(); };
  // A second Escape closes a dialog natively, whatever was still travelling: stop it and put the thumbnail back.
  const onClosed = () => { if (!busy) return; gsap.killTweensOf([big, ground, btn, ...body.children]); settle(); };
  const onBackdrop = (e) => { if (e.target === dlg || e.target === ground) close(); };
  const onResize = () => dlg.open && size();
  el.addEventListener('click', onClick);
  dlg.addEventListener('cancel', onCancel);
  dlg.addEventListener('close', onClosed);
  dlg.addEventListener('click', onBackdrop);
  btn.addEventListener('click', close);
  addEventListener('resize', onResize);
  return {
    destroy() {
      el.removeEventListener('click', onClick);
      removeEventListener('resize', onResize);
      gsap.killTweensOf([big, ground, btn, ...body.children]);
      if (dlg.open) dlg.close();
      items.forEach((i) => gsap.set(thumbOf(i), { clearProps: 'visibility' }));
      dlg.remove();
    },
  };
}
