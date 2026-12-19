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
    const pics = seats.map((s) => { const p = s.querySelector('img, video').cloneNode(true); p.removeAttribute('id'); p.removeAttribute('loading'); p.alt = ''; if (p.play) { p.muted = true; p.play().catch(() => {}); } frame.append(p); return p; });
    el.append(frame);
    const seat = (i) => { const h = el.getBoundingClientRect(), r = seats[i].getBoundingClientRect(); return { x: r.left - h.left, y: r.top - h.top, width: r.width, height: r.height }; };
    const words = scenes.map((s) => [...(s.querySelector('[data-ff-words]') || s).children].filter((c) => !c.matches('[data-ff-seat]')));
    const hold = o.hold ?? 0.7, cut = o.cut ?? 0.8;

    const change = (i) => {             // scene i to scene i + 1, one unit long
      const tl = gsap.timeline();
      const way = () => { const a = seat(i), b = seat(i + 1), dx = b.x + b.width / 2 - a.x - a.width / 2, dy = b.y + b.height / 2 - a.y - a.height / 2;
        if (o.wipe === 'up') return 'inset(100% 0% 0% 0%)';
        return Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)') : (dy >= 0 ? 'inset(0% 0% 100% 0%)' : 'inset(100% 0% 0% 0%)'); };
      tl.to(words[i], { y: -tokens.distance, opacity: 0, duration: 0.34, ease: 'power2.in', stagger: 0.04 }, 0)
        .fromTo(frame, { x: () => seat(i).x, y: () => seat(i).y, width: () => seat(i).width, height: () => seat(i).height },
          { x: () => seat(i + 1).x, y: () => seat(i + 1).y, width: () => seat(i + 1).width, height: () => seat(i + 1).height, duration: 0.8, ease: 'power2.inOut', immediateRender: i === 0 }, 0.12);
      if (o.wipe === 'fade') tl.fromTo(pics[i + 1], { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'none' }, 0.3);
      else tl.fromTo(pics[i + 1], { clipPath: way }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.56, ease: 'power2.inOut' }, 0.24).fromTo(pics[i + 1], { scale: 1.16 }, { scale: 1, duration: 0.62, ease: 'power2.out' }, 0.3);
      tl.fromTo(words[i + 1], { y: tokens.distance, opacity: 0 }, { y: 0, opacity: 1, duration: 0.34, ease: 'power2.out', stagger: 0.05 }, 0.66);
      return tl;
    };
    const span = scenes.length * hold + (scenes.length - 1) * cut;
    const master = gsap.timeline({ scrollTrigger: {
      trigger: el, start: 'top top', end: () => `+=${innerHeight * span}`, pin: true, scrub: o.scrub ?? 0.5, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: () => mark(),
    } });
    words.slice(1).forEach((w) => gsap.set(w, { opacity: 0 }));
    const marks = [];
    let at = 0;
    scenes.forEach((s, i) => {
      marks.push(at + hold / 2);
      master.addLabel(`scene-${i + 1}`, at); master.to({}, { duration: hold }, at); at += hold;
      if (i < scenes.length - 1) { const c = change(i); c.timeScale(c.duration() / cut); master.add(c, at); at += cut; }
    });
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
