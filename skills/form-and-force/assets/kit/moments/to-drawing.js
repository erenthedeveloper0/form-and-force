// SPDX-License-Identifier: MIT
// to-drawing: the photograph turns into its own working drawing. The outline is
// traced over the thing itself while its colour drains, a straight edge passes
// across and takes the photograph with it, and what is left is the drawing, to
// scale, with its measurements. It convinces because the two fit exactly.
//   <figure data-ff="to-drawing">
//     <div data-ff-sheet> <img src="…" alt="…">
//       <svg viewBox="0 0 1600 1200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
//         <g data-ff-outline>…paths traced over the photograph…</g> <g data-ff-detail>…hatching, centre lines…</g>
//         <g data-ff-dim>…a line, its ticks and <text>12.2 m</text>…</g> … </svg> </div>
//     <dl>…the same measurements as text…</dl>
//   </figure>
// Draw the SVG over this photograph, in the photograph's own pixels as view box.
// Measurements must be real. Without motion the drawing lies over the photograph
// and the measurements are listed.
// opts: length (screens of scroll, 2.2), edge ("x" | "y": the way the straight edge travels, "x").
export const meta = { gsap: ['ScrollTrigger'] };

export default function mount(el, o, { gsap, tokens }) {
  const sheet = el.querySelector('[data-ff-sheet]') || el, img = sheet.querySelector('img'), svg = sheet.querySelector('svg');
  const lines = [...el.querySelectorAll('[data-ff-outline] :is(path, line, circle, ellipse, rect, polyline, polygon)')];
  if (!img || !svg || !lines.length) throw new Error('needs an <img> and an <svg> with a [data-ff-outline] group');
  const detail = el.querySelector('[data-ff-detail]'), dims = [...el.querySelectorAll('[data-ff-dim]')], x = o.edge !== 'y';
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    el.classList.add('is-live');
    const rule = document.createElement('div'); rule.className = 'ff-edge'; rule.dataset.way = x ? 'x' : 'y'; rule.setAttribute('aria-hidden', 'true'); sheet.append(rule);
    lines.forEach((l) => l.setAttribute('pathLength', '1'));
    gsap.set(lines, { strokeDasharray: '1 1', strokeDashoffset: 1 });
    const pass = { v: 0 };
    const cut = () => { const p = pass.v * 100, shut = x ? `inset(0% 0% 0% ${p}%)` : `inset(${p}% 0% 0% 0%)`; img.style.clipPath = shut; if (detail) detail.style.clipPath = ''; rule.style[x ? 'left' : 'top'] = `${p}%`; rule.style.opacity = pass.v > 0.002 && pass.v < 0.998 ? 1 : 0; };
    const trace = () => gsap.timeline().to(lines, { strokeDashoffset: 0, duration: 0.8, ease: 'power1.inOut', stagger: { amount: 0.5 } }, 0).fromTo(img, { filter: 'saturate(1) contrast(1)' }, { filter: 'saturate(0) contrast(0.72)', duration: 1.1, ease: 'none' }, 0.15);
    const wipe = () => { const t = gsap.timeline().to(pass, { v: 1, duration: 1.1, ease: 'sine.inOut', onUpdate: cut }, 0); if (detail) t.fromTo(detail, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'none' }, 0.45); return t; };
    const measure = () => { const t = gsap.timeline(); dims.forEach((d, i) => { const ls = d.querySelectorAll('line, path'), tx = d.querySelectorAll('text'); ls.forEach((l) => l.setAttribute('pathLength', '1')); t.fromTo(ls, { strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.35, ease: 'power2.out' }, i * 0.16).fromTo(tx, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'none' }, i * 0.16 + 0.2); }); return t; };
    const master = gsap.timeline({ scrollTrigger: { trigger: el, start: 'center center', end: () => `+=${innerHeight * (o.length ?? 2.2)}`, pin: true, scrub: 0.4, anticipatePin: 1, invalidateOnRefresh: true } });
    master.add(trace(), 0.1).add(wipe(), '>-0.1').add(measure(), '>-0.25').to({}, { duration: 0.5 });
    cut();
    return () => { rule.remove(); img.style.clipPath = img.style.filter = ''; [...lines, ...dims.flatMap((d) => [...d.querySelectorAll('line, path')])].forEach((l) => { l.removeAttribute('pathLength'); l.style.strokeDasharray = l.style.strokeDashoffset = ''; }); el.classList.remove('is-live'); };
  });
  return { destroy() { mm.revert(); } };
}
