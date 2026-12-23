// SPDX-License-Identifier: MIT
// plate-register: a photograph is printed in front of the reader. Its yellow,
// magenta and cyan plates are laid down one after the other, each a little out
// of place, then pulled into register until the colours close up and the
// picture is whole. When they lock, the plates go and the photograph itself is
// standing there: nothing stays fringed, so it is a process and not a glitch.
//   <figure data-ff="plate-register"><img src="…" alt="…"></figure>
// Needs no canvas and no permission from the picture's server: the plates are
// the same image through blend modes. For print, photography, posters, labels
// and packaging, and colour pictures above all.
// opts: on ("paper": inks on white | "light": red, green and blue on black), spread (px, 46), turn (degrees, 3),
//       marks (true: registration marks at the corners while it runs).
export const meta = { gsap: ['ScrollTrigger'] };

export default function mount(el, o, { gsap, ScrollTrigger, tokens, narrow }) {
  const img = el.querySelector('img');
  if (!img) throw new Error('needs an <img>');
  const light = o.on === 'light', inks = light ? ['#f00', '#0f0', '#00f'] : ['#ff0', '#f0f', '#0ff'];
  const spread = (o.spread ?? 46) * (narrow() ? 0.55 : 1), turn = o.turn ?? 3;
  let layer = null, tl = null, st = null, over = false, latest = 0;
  const end = () => { if (over) return; over = true; clearTimeout(latest); layer && layer.remove(); gsap.set(img, { clearProps: 'opacity' }); el.classList.remove('is-live'); el.dataset.ffPrinted = '1'; };
  gsap.set(img, { opacity: 0 });
  const build = () => {
    if (over) return;
    layer = document.createElement('div');
    layer.className = 'ff-plates'; layer.setAttribute('aria-hidden', 'true'); layer.dataset.on = light ? 'light' : 'paper';
    const h = el.getBoundingClientRect(), r = img.getBoundingClientRect(), cs = getComputedStyle(img);
    layer.style.cssText = `left:${r.left - h.left}px;top:${r.top - h.top}px;width:${r.width}px;height:${r.height}px`;
    const plates = inks.map((c) => { const p = document.createElement('div'); p.style.cssText = `background-image:url("${(img.currentSrc || img.src).replace(/"/g, '%22')}");background-color:${c};background-blend-mode:${light ? 'multiply' : 'lighten'};background-size:${cs.objectFit === 'contain' ? 'contain' : 'cover'};background-position:${cs.objectPosition};mix-blend-mode:${light ? 'screen' : 'multiply'}`; layer.append(p); return p; });
    const marks = o.marks === false ? [] : [0, 1, 2, 3].map((i) => { const m = document.createElement('i'); m.style.cssText = `${i % 2 ? 'right' : 'left'}:10px;${i > 1 ? 'bottom' : 'top'}:10px`; layer.append(m); return m; });
    el.classList.add('is-live'); el.append(layer);
    const off = [[-0.9, 0.5, -1], [0.7, 0.75, 0.8], [0.35, -0.9, -0.55]];
    tl = gsap.timeline({ onComplete: end });
    plates.forEach((p, i) => {
      gsap.set(p, { x: off[i][0] * spread, y: off[i][1] * spread, rotation: off[i][2] * turn });
      tl.fromTo(p, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: tokens.scene * 0.7, ease: 'power1.inOut' }, i * tokens.scene * 0.32);   // the roller
    });
    plates.forEach((p, i) => tl.to(p, { x: 0, y: 0, rotation: 0, duration: tokens.scene * 1.15, ease: tokens.travel }, tokens.scene * (1.25 + 0.14 * i)));
    if (marks.length) tl.from(marks, { opacity: 0, duration: 0.2 }, 0).to(marks, { opacity: 0, duration: 0.25 }, '>-0.1');
    // GSAP counts a very slow frame as a short one, so on a slow machine this could play for a minute: the photograph does not wait that long
    latest = setTimeout(() => { if (!over) tl.progress(1); }, tl.duration() * 1500 + 500);
  };
  img.decode().catch(() => null).then(() => { if (!over) st = ScrollTrigger.create({ trigger: el, start: 'top 70%', once: true, onEnter: build }); });
  return { destroy() { st && st.kill(); tl && tl.kill(); end(); } };
}
