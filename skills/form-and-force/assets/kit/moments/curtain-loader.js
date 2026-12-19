// SPDX-License-Identifier: MIT
// curtain-loader: a first-visit opening that waits for what the first screen
// really needs (the fonts, and the pictures named in "wait"), then lifts.
// It never shows a made-up percentage, never holds longer than "max", plays
// once per visit, and does not exist without script or under reduced motion.
// When it lifts it fires "ff:loaded" on document, so the hero can arrive after it.
//   <div data-ff="curtain-loader" data-ff-opts='{"wait":".hero img"}'><span>Studio name</span></div>
// A [data-ff-count] inside it counts between two figures of the subject (a year
// back to the founding, metres down to the sea bed) by what has really loaded:
//   <div data-ff="curtain-loader" data-ff-opts='{"wait":".hero img"}'><span data-ff-count='{"from":2026,"to":1943}'>2026</span></div>
// opts: wait (selector of images to decode), min (s, 0.6), max (s, 2.5), lift up|down|iris, once (true).
export const meta = { gsap: [] };

export default function mount(el, o, { gsap, tokens }) {
  const done = () => { el.dataset.ffDone = '1'; document.dispatchEvent(new CustomEvent('ff:loaded')); };
  const seen = { get() { try { return sessionStorage.getItem('ff-loaded'); } catch { return null; } }, set() { try { sessionStorage.setItem('ff-loaded', '1'); } catch { /* private mode: it plays again */ } } };
  if (o.once !== false && seen.get()) { done(); return {}; }
  const t0 = performance.now();
  const imgs = o.wait ? [...document.querySelectorAll(o.wait)].filter((i) => i.decode) : [];
  const jobs = [document.fonts ? document.fonts.ready : Promise.resolve(), ...imgs.map((i) => i.decode().catch(() => null))];
  const ready = Promise.all(jobs);
  const num = el.querySelector('[data-ff-count]');
  let count = null, counted = Promise.resolve();
  if (num) {
    let c = {}; try { c = JSON.parse(num.dataset.ffCount || '{}'); } catch { /* it keeps its own words */ }
    const from = c.from ?? new Date().getFullYear(), to = c.to ?? from, at = { v: from };
    const figure = () => { num.textContent = String(Math.round(at.v)); };
    let n = 0, landed; counted = new Promise((r) => { landed = r; });
    const on = () => { n += 1; count && count.kill(); const last = n >= jobs.length; count = gsap.to(at, { v: from + (to - from) * (n / jobs.length), duration: Math.max(0.35, (o.min ?? 0.6) * 0.8), ease: 'power2.out', onUpdate: figure, onComplete: () => last && landed() }); };
    figure(); jobs.forEach((j) => j.then(on));
  }
  const cap = new Promise((r) => setTimeout(r, (o.max ?? 2.5) * 1000));
  let tl;
  Promise.race([ready.then(() => counted), cap]).then(() => {
    if (num && count) { count.progress(1); }
    const wait = Math.max(0, (o.min ?? 0.6) * 1000 - (performance.now() - t0)) / 1000;
    const shut = o.lift === 'down' ? 'inset(100% 0% 0% 0%)' : o.lift === 'iris' ? 'circle(0% at 50% 50%)' : 'inset(0% 0% 100% 0%)';
    const open = o.lift === 'iris' ? 'circle(150% at 50% 50%)' : 'inset(0% 0% 0% 0%)';
    tl = gsap.timeline({ delay: wait, onComplete: () => { seen.set(); done(); } });
    tl.to(el.children, { yPercent: -40, autoAlpha: 0, duration: tokens.moveOut, ease: tokens.leave })
      .fromTo(el, { clipPath: open }, { clipPath: shut, duration: tokens.scene, ease: tokens.travel }, '-=0.1');
  });
  return { destroy() { count && count.kill(); tl && tl.kill(); done(); } };
}
