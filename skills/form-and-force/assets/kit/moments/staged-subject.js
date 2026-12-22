// SPDX-License-Identifier: MIT
// staged-subject: one picture stays with the reader through the whole story.
// Each scene gives it another seat on the screen (a column, the full width, a
// small plate in a corner) and something else to show; between scenes the same
// frame travels to its next seat, changes what it shows on the way, and the
// words change around it. The cuts are nested timelines in one master timeline,
// so a scene can be added, moved or retimed without touching the others.
//   <section data-ff="staged-subject" aria-label="How it was built">
//     <div data-ff-scene> <figure data-ff-seat><img …></figure> <div data-ff-words><h3>…</h3><p>…</p></div> </div>
//     … two to six scenes, each laid out with its own CSS grid
//   </section>
// Every scene is complete in the markup, with its own picture in its own seat:
// without motion, without script, or when a scene is taller than the screen they
// are ordinary sections one after the other.
// opts: hold (screens a scene stands still, 0.7), cut (screens a change takes, 0.8), scrub (0.5),
//       wipe ("way": the new picture opens in the direction of travel | "up" | "fade").
export const meta = { gsap: ['ScrollTrigger'] };

export default function mount(el, o, { gsap, ScrollTrigger, tokens }) {
  const scenes = [...el.querySelectorAll('[data-ff-scene]')];
  const seats = scenes.map((s) => s.querySelector('[data-ff-seat]'));
  if (scenes.length < 2 || seats.some((s) => !s || !s.querySelector('img, video'))) throw new Error('needs 2+ [data-ff-scene], each with a [data-ff-seat] holding a picture');
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    el.classList.add('is-live');
    const tall = scenes.some((s) => s.scrollHeight > el.clientHeight + 4);
    if (tall) { el.classList.remove('is-live'); return undefined; }
    const frame = document.createElement('div');
    frame.className = 'ff-subject'; frame.setAttribute('aria-hidden', 'true');
    // A picture for each scene, each in a sheet over the whole stage. The sheet is clipped to the travelling window and the
    // picture inside is moved and scaled evenly to cover it, as object-fit: cover would: nothing is stretched, and
    // nothing is laid out while the reader scrolls.
    const sheets = seats.map((s, i) => {
      const from = s.querySelector('img, video'), pic = from.cloneNode(true), sheet = document.createElement('div');
      pic.removeAttribute('id'); pic.removeAttribute('loading'); pic.alt = ''; if (pic.play) { pic.muted = true; pic.play().catch(() => {}); }
      const [px, py] = getComputedStyle(from).objectPosition.split(' ').map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5));
      sheet.append(pic); frame.append(sheet);
      return { sheet, pic, px, py: py ?? 0.5, w: 1, h: 1, shut: i && o.wipe !== 'fade' ? 1 : 0, alpha: i && o.wipe === 'fade' ? 0 : 1, zoom: 1, side: 'top' };
    });
    el.append(frame);
    const trip = { seat: 0 };      // 1.4: four tenths of the way from the second seat to the third
    let places = [], stage = { w: 1, h: 1 };
    const measure = () => {
      const h = el.getBoundingClientRect();
      stage = { w: h.width, h: h.height };
      places = seats.map((s) => { const r = s.getBoundingClientRect(); return { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height }; });
      const W = Math.max(...places.map((p) => p.w)), H = Math.max(...places.map((p) => p.h));
      sheets.forEach((s, i) => {
        const p = s.pic, w = p.naturalWidth || p.videoWidth || +p.getAttribute('width') || 3, h2 = p.naturalHeight || p.videoHeight || +p.getAttribute('height') || 2;
        const k = Math.max(W / w, H / h2);      // laid out once, as large as it will ever be shown
        s.w = w * k; s.h = h2 * k;
        p.style.width = `${s.w}px`; p.style.height = `${s.h}px`;
        if (!i || o.wipe === 'up') return;
        const a = places[i - 1], b = places[i], dx = b.x + b.w / 2 - a.x - a.w / 2, dy = b.y + b.h / 2 - a.y - a.h / 2;
        s.side = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'bottom' : 'top');      // the edge it opens towards
      });
      draw();
    };
    const draw = () => {
      const i = Math.min(places.length - 2, Math.floor(trip.seat)), f = trip.seat - i, a = places[i], b = places[i + 1];
      const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, w = a.w + (b.w - a.w) * f, h = a.h + (b.h - a.h) * f;
      sheets.forEach((s) => {
        const on = s.shut < 1 && s.alpha > 0;
        s.sheet.style.visibility = on ? '' : 'hidden';
        if (!on) return;
        const cut = { top: 0, right: 0, bottom: 0, left: 0 }; cut[s.side] = s.shut * (s.side === 'left' || s.side === 'right' ? w : h);
        const k = Math.max(w / s.w, h / s.h) * s.zoom;
        s.sheet.style.clipPath = `inset(${y + cut.top}px ${stage.w - x - w + cut.right}px ${stage.h - y - h + cut.bottom}px ${x + cut.left}px)`;
        s.sheet.style.opacity = s.alpha;
        s.pic.style.transform = `translate(${x + (w - s.w * k) * s.px}px, ${y + (h - s.h * k) * s.py}px) scale(${k})`;
      });
    };
    sheets.forEach((s) => { s.pic.addEventListener(s.pic.play ? 'loadedmetadata' : 'load', measure); });      // its true proportions, when they come late
    const words = scenes.map((s) => [...(s.querySelector('[data-ff-words]') || s).children].filter((c) => !c.matches('[data-ff-seat]')));
    const hold = o.hold ?? 0.7, cut = o.cut ?? 0.8;

    const change = (i) => {             // scene i to scene i + 1, one unit long
      const tl = gsap.timeline();
      tl.to(words[i], { y: -tokens.distance, opacity: 0, duration: 0.34, ease: 'power2.in', stagger: 0.04 }, 0)
        .fromTo(trip, { seat: i }, { seat: i + 1, duration: 0.8, ease: 'power2.inOut', immediateRender: false }, 0.12);
      if (o.wipe === 'fade') tl.fromTo(sheets[i + 1], { alpha: 0 }, { alpha: 1, duration: 0.4, ease: 'none' }, 0.3);
      else tl.fromTo(sheets[i + 1], { shut: 1 }, { shut: 0, duration: 0.56, ease: 'power2.inOut' }, 0.24).fromTo(sheets[i + 1], { zoom: 1.16 }, { zoom: 1, duration: 0.62, ease: 'power2.out' }, 0.3);
      tl.fromTo(words[i + 1], { y: tokens.distance, opacity: 0 }, { y: 0, opacity: 1, duration: 0.34, ease: 'power2.out', stagger: 0.05 }, 0.66);
      return tl;
    };
    const span = scenes.length * hold + (scenes.length - 1) * cut;
    const master = gsap.timeline({ onUpdate: draw, scrollTrigger: {
      trigger: el, start: 'top top', end: () => `+=${innerHeight * span}`, pin: true, scrub: o.scrub ?? 0.5, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: () => mark(), onRefresh: measure,
    } });
    words.slice(1).forEach((w) => gsap.set(w, { opacity: 0 }));
    const marks = [];
    let at = 0;
    scenes.forEach((s, i) => {
      marks.push(at + hold / 2);
      master.addLabel(`scene-${i + 1}`, at); master.to({}, { duration: hold }, at); at += hold;
      if (i < scenes.length - 1) { const c = change(i); c.timeScale(c.duration() / cut); master.add(c, at); at += cut; }
    });
    measure();
    let now = -1;
    const mark = () => {
      const t = master.time(); let k = 0;
      marks.forEach((m, i) => { if (t >= m - (hold + cut) / 2) k = i; });
      if (k === now) return; now = k;
      scenes.forEach((s, i) => { s.toggleAttribute('data-ff-now', i === k); });
    };
    mark();
    // Focus that lands in a scene off stage brings the page to that scene.
    const onFocus = (e) => { const i = scenes.findIndex((s) => s.contains(e.target)); const st = master.scrollTrigger; if (i >= 0 && i !== now && st) scrollTo({ top: st.start + (st.end - st.start) * (marks[i] / master.duration()), behavior: 'instant' }); };
    el.addEventListener('focusin', onFocus);
    return () => { el.removeEventListener('focusin', onFocus); frame.remove(); scenes.forEach((s) => s.removeAttribute('data-ff-now')); el.classList.remove('is-live'); };
  });
  return { destroy() { mm.revert(); } };
}
