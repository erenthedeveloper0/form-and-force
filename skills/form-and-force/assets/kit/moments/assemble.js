// SPDX-License-Identifier: MIT
// assemble: the first screen is put together in front of the visitor. Two or
// three small makers cross the page at once; each marks out the real box of one
// piece, then pulls the piece open with its own hand and goes on to the next.
// What they build is the page itself, in its final place, so nothing jumps when
// they leave. Give the makers the subject's own tool (a plumb line, a stylus, a
// shuttle, a pointer) with [data-ff-maker], and it fits a mason or a tailor as
// well as a software team.
//   <header data-ff="assemble">
//     <template data-ff-maker><svg …></svg></template>     optional: what does the work
//     <h1 data-ff-piece>…</h1> <p data-ff-piece>…</p> <figure data-ff-piece>…</figure> <hr data-ff-piece>
//   </header>
// It claims nothing: no percentage, no "thinking", no list of finished tasks.
// It lasts about 2.4 s, plays once per visit, and a Skip button, a key, a click
// or the first scroll runs it out at once. The text is in the page and readable
// by a screen reader all along. Without motion the page is simply there.
// opts: makers (1-4, 3), seconds (2.4, at most 4), once (true), home (selector the makers leave into),
//       skip ("Skip", the button's word), order ("page" | "far": largest pieces first).
export const meta = { gsap: [] };

const NS = 'http://www.w3.org/2000/svg';
const kindOf = (p) => (p.dataset.ffPiece || (p.matches('hr, svg, [role="separator"]') ? 'rule' : p.matches('img, picture, video, figure') || (p.querySelector('img, video') && !p.textContent.trim()) ? 'picture' : 'words'));

export default function mount(el, o, { gsap, tokens, late }) {
  const pieces = [...el.querySelectorAll('[data-ff-piece]')];
  if (!pieces.length) throw new Error('needs [data-ff-piece] children');
  const key = `ff-built:${location.pathname}`;
  const seen = () => { try { return sessionStorage.getItem(key); } catch { return null; } };
  const keep = () => { try { sessionStorage.setItem(key, '1'); } catch { /* it plays again */ } };
  if (late || (o.once !== false && seen())) return {};
  const host = el.getBoundingClientRect();
  const layer = document.createElement('div');
  layer.className = 'ff-build'; layer.setAttribute('aria-hidden', 'true');
  const svg = document.createElementNS(NS, 'svg');
  layer.append(svg);
  const skip = Object.assign(document.createElement('button'), { type: 'button', className: 'ff-build-skip', textContent: o.skip || 'Skip' });
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.append(layer, skip);

  // Where everything will stand: measured once, before anything is hidden.
  const jobs = pieces.map((p) => { const r = p.getBoundingClientRect(); return { p, kind: kindOf(p), x: r.left - host.left, y: r.top - host.top, w: r.width, h: r.height }; }).filter((j) => j.w > 1);
  if (o.order === 'far') jobs.sort((a, b) => b.w * b.h - a.w * a.h);
  const crew = Math.min(4, Math.max(1, o.makers ?? (host.width < 700 ? 2 : 3)), jobs.length);
  const tool = el.querySelector('template[data-ff-maker]');
  const makers = [...Array(crew)].map((_, i) => {
    const m = document.createElement('div');
    m.className = 'ff-maker';
    if (tool) m.append(tool.content.cloneNode(true)); else m.classList.add('is-plain');
    layer.append(m);
    gsap.set(m, { x: host.width * (0.2 + 0.3 * i), y: -40, autoAlpha: 0 });
    return { m, at: [host.width * (0.2 + 0.3 * i), -40], free: 0, tl: gsap.timeline() };
  });
  const shut = { words: 'inset(-12% 100% -12% 0%)', picture: 'inset(0% 100% 100% 0%)', rule: 'inset(0% 100% 0% 0%)' };
  const open = { words: 'inset(-12% -2% -12% -2%)', picture: 'inset(0% 0% 0% 0%)', rule: 'inset(0% 0% 0% 0%)' };
  const master = gsap.timeline({ paused: true });
  for (const j of jobs) {
    // The maker that is free first takes the piece; of two, the nearer one.
    const w = makers.reduce((a, b) => (b.free < a.free - 0.05 || (Math.abs(b.free - a.free) <= 0.05 && Math.hypot(b.at[0] - j.x, b.at[1] - j.y) < Math.hypot(a.at[0] - j.x, a.at[1] - j.y)) ? b : a));
    const start = [j.x, j.kind === 'picture' ? j.y : j.y + j.h], end = [j.x + j.w, j.y + j.h];
    const go = 0.26 + 0.3 * Math.min(1, Math.hypot(w.at[0] - start[0], w.at[1] - start[1]) / Math.max(host.width, 1));
    const pull = 0.3 + 0.36 * Math.min(1, (j.w * j.h) / (host.width * host.height * 0.3));
    const box = document.createElementNS(NS, 'rect');
    for (const [k, v] of Object.entries({ x: j.x, y: j.y, width: j.w, height: Math.max(1, j.h), pathLength: 1 })) box.setAttribute(k, v);
    svg.append(box);
    gsap.set(box, { strokeDasharray: '1 1', strokeDashoffset: 1 });
    gsap.set(j.p, { clipPath: shut[j.kind] || shut.words });
    const t = w.tl, at = w.free;
    t.to(w.m, { autoAlpha: 1, duration: 0.1 }, at)
      .to(w.m, { x: start[0], duration: go, ease: 'power2.inOut' }, at).to(w.m, { y: start[1], duration: go, ease: 'sine.inOut' }, at)     // two eases, one curved path
      .to(box, { strokeDashoffset: 0, duration: 0.26, ease: 'power1.inOut' }, at + go - 0.06)
      .to(w.m, { x: end[0], y: end[1], duration: pull, ease: tokens.travel }, at + go + 0.06)
      .to(j.p, { clipPath: open[j.kind] || open.words, duration: pull, ease: tokens.travel }, '<')
      .to(box, { autoAlpha: 0, duration: 0.25 }, '>-0.05');
    if (j.kind === 'picture') { const im = j.p.matches('img, video') ? null : j.p.querySelector('img, video'); if (im) t.from(im, { scale: 1.12, duration: pull + 0.3, ease: tokens.enter }, `<-${pull * 0.9}`); }
    w.free = at + go + pull + 0.06; w.at = end;
  }
  const home = o.home && document.querySelector(o.home), hr = home && home.getBoundingClientRect();
  makers.forEach((w, i) => {
    w.tl.to(w.m, hr ? { x: hr.left - host.left + hr.width / 2, y: hr.top - host.top + hr.height / 2, scale: 0.2, duration: 0.4, ease: 'power2.in' } : { y: `-=${18 + 8 * i}`, duration: 0.25, ease: 'power1.in' }, w.free + 0.02)
      .to(w.m, { autoAlpha: 0, duration: 0.16 }, '>-0.12');
    master.add(w.tl, tokens.delays(i) * 2.4);
  });
  let over = false;
  const end = () => {
    if (over) return; over = true;
    keep(); layer.remove(); skip.remove(); off();
    gsap.set(pieces, { clearProps: 'clipPath,visibility' });
    gsap.set(el.querySelectorAll('[data-ff-piece] :is(img, video)'), { clearProps: 'transform' });
    el.dataset.ffBuilt = '1';
    document.dispatchEvent(new CustomEvent('ff:built', { detail: { el } }));
  };
  master.eventCallback('onComplete', end);
  const hurry = () => gsap.to(master, { timeScale: Math.max(6, master.timeScale() * 5), duration: 0.12 });
  const now = () => master.progress(1);
  const onKey = (e) => { if (['Escape', 'Enter', ' ', 'PageDown', 'ArrowDown', 'Tab'].includes(e.key) && e.target !== skip) hurry(); };
  const off = () => { removeEventListener('keydown', onKey); removeEventListener('wheel', hurry); removeEventListener('touchmove', hurry); el.removeEventListener('click', hurry); skip.removeEventListener('click', now); };
  addEventListener('keydown', onKey); addEventListener('wheel', hurry, { passive: true }); addEventListener('touchmove', hurry, { passive: true });
  el.addEventListener('click', hurry); skip.addEventListener('click', now);
  master.timeScale(Math.max(1, master.duration() / Math.min(4, o.seconds ?? 2.4)));
  (document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 400))]) : Promise.resolve()).then(() => over || master.play());
  return { timeline: master, destroy() { master.kill(); end(); } };
}
