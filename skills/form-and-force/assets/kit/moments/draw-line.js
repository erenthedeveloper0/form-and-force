// SPDX-License-Identifier: MIT
// draw-line: the strokes of an SVG drawing (a plan, a route, a timeline, a
// diagram of a mechanism) draw themselves as the section scrolls past, in the
// order they appear, so the drawing is built in front of the reader.
//   <figure data-ff="draw-line"><svg …><path …/><line …/></svg></figure>
// opts: scrub (true; false draws once on entering), start ("top 75%"), end ("bottom 40%"),
//       select (which elements draw, "path, line, polyline, polygon, circle, rect, ellipse").
export const meta = { gsap: ['ScrollTrigger'] };

export default function mount(el, o, { gsap, tokens }) {
  const strokes = [...el.querySelectorAll(o.select || 'path, line, polyline, polygon, circle, rect, ellipse')].filter((s) => typeof s.getTotalLength === 'function' && getComputedStyle(s).stroke !== 'none');
  if (!strokes.length) throw new Error('no stroked SVG elements to draw');
  const lens = strokes.map((s) => { try { return s.getTotalLength(); } catch { return 0; } });
  strokes.forEach((s, i) => { s.style.strokeDasharray = `${lens[i]} ${lens[i]}`; s.style.strokeDashoffset = String(lens[i]); });
  const scrub = o.scrub !== false;
  const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: o.start || 'top 75%', end: o.end || 'bottom 40%', scrub: scrub ? 0.6 : false, once: !scrub } });
  tl.to(strokes, { strokeDashoffset: 0, ease: scrub ? 'none' : tokens.enter, duration: scrub ? 1 : tokens.scene * 1.6, stagger: scrub ? 0.15 : tokens.stagger });
  return { destroy() { tl.scrollTrigger && tl.scrollTrigger.kill(); tl.kill(); strokes.forEach((s) => { s.style.strokeDasharray = ''; s.style.strokeDashoffset = ''; }); } };
}
