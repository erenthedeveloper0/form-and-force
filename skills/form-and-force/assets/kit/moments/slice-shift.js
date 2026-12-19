// SPDX-License-Identifier: MIT
// slice-shift: a picture cut into strips, like a page through a shredder put
// back in order. The strips arrive out of register and slide until they agree;
// or, with a second picture, each strip carries both and passes from one to the
// other in its own time, so for a moment the two are read through each other.
// For things that are made of parts, sections, layers, frames or scans.
//   <figure data-ff="slice-shift" data-ff-opts='{"slices":9,"drive":"scroll"}'>
//     <img src="a.jpg" alt="…"> <img src="b.jpg" alt="…" data-ff-next>       the second is optional
//   </figure>
// Without motion both pictures stand side by side.
// opts: slices (3-24, 9), cut ("x": upright strips | "y": level ones), drive ("enter": once, when seen | "scroll":
//       tied to the scroll), order ("along" | "centre" | "alternate"), pin (scroll drive: hold the section, true), length (screens, 1.2).
export const meta = { gsap: ['ScrollTrigger'] };

export default function mount(el, o, { gsap, ScrollTrigger, tokens }) {
  const next = el.querySelector('img[data-ff-next]'), first = [...el.querySelectorAll('img')].find((i) => i !== next);
  if (!first) throw new Error('needs an <img>');
  const n = Math.max(3, Math.min(24, Math.round(o.slices ?? 9))), up = o.cut !== 'y';
  const layer = document.createElement('div');
  layer.className = 'ff-slices'; layer.setAttribute('aria-hidden', 'true'); layer.dataset.cut = up ? 'x' : 'y';
  const strips = [...Array(n)].map((_, i) => {
    const s = document.createElement('div'), run = document.createElement('div');
    s.append(run);
    const a = i / n, b = (i + 1) / n, over = 0.5;                 // half a pixel of overlap hides the seams
    s.style.cssText = up ? `left:calc(${a * 100}% - ${i ? over : 0}px);right:calc(${(1 - b) * 100}% - ${over}px);top:0;bottom:0` : `top:calc(${a * 100}% - ${i ? over : 0}px);bottom:calc(${(1 - b) * 100}% - ${over}px);left:0;right:0`;
    for (const [k, img] of [first, next].entries()) {
      if (!img) continue;
      const c = document.createElement('div'); c.className = 'ff-slice-face'; c.style[up ? 'top' : 'left'] = `${(k ? (i % 2 ? -100 : 100) : 0)}%`;
      const p = img.cloneNode(); ['id', 'data-ff-next', 'class'].forEach((x) => p.removeAttribute(x)); p.alt = '';
      p.style.cssText = up ? `left:${-a * n * 100}%;width:${n * 100}%;height:100%;top:0` : `top:${-a * n * 100}%;height:${n * 100}%;width:100%;left:0`;
      p.style.objectPosition = getComputedStyle(img).objectPosition;
      c.append(p); run.append(c);
    }
    layer.append(s);
    return { s, run, i };
  });
  el.append(layer); el.classList.add('is-live');
  const rank = strips.map(({ i }) => (o.order === 'centre' ? Math.abs(i - (n - 1) / 2) : o.order === 'alternate' ? (i % 2) * n / 2 + i / 2 : i)), most = Math.max(...rank, 1);
  const P = up ? 'yPercent' : 'xPercent';
  const build = (tl) => {
    strips.forEach(({ run, i }) => {
      const at = (rank[i] / most) * 0.5, dir = i % 2 ? 1 : -1;
      if (next) tl.fromTo(run, { [P]: 0 }, { [P]: dir * 100, duration: 0.5, ease: 'power3.inOut' }, at);
      else tl.fromTo(run, { [P]: dir * (34 + 46 * ((i * 7) % 5) / 4) }, { [P]: 0, duration: 0.5, ease: 'power3.out' }, at * 0.7);
    });
    return tl;
  };
  let tl;
  if (o.drive === 'scroll') {
    const pin = o.pin !== false;
    tl = build(gsap.timeline({ scrollTrigger: { trigger: el, start: pin ? 'center center' : 'top 80%', end: pin ? () => `+=${innerHeight * (o.length ?? 1.2)}` : 'center 45%', pin, scrub: 0.4, anticipatePin: pin ? 1 : 0, invalidateOnRefresh: true } }));
    if (next) tl.to({}, { duration: 0.14 });
  } else {
    tl = build(gsap.timeline({ paused: true }));
    tl.timeScale(tl.duration() / (tokens.scene * (next ? 2.1 : 1.6)));
    tl.eventCallback('onComplete', () => { el.dataset.ffAt = next ? 'next' : 'whole'; });
    ScrollTrigger.create({ trigger: el, start: 'top 62%', once: true, onEnter: () => tl.play() });
  }
  const sts = ScrollTrigger.getAll().filter((s) => s.trigger === el);
  return { timeline: tl, destroy() { sts.forEach((s) => s.kill(true)); tl.kill(); layer.remove(); el.classList.remove('is-live'); delete el.dataset.ffAt; } };
}
