// SPDX-License-Identifier: MIT
// marquee: a row that runs continuously and answers the scroll: it speeds up
// with the scroll's velocity and turns when the scroll turns. It carries a
// pause button (WCAG 2.2.2), stops while hovered or focused, and is a still,
// wrapping row under reduced motion.
//   <div data-ff="marquee" aria-label="Clients"> <div data-ff-row> <span>…</span> … </div> </div>
// opts: speed (seconds per loop, 24), react (true: follow scroll velocity), label ("Pause").
// The row is copied as often as it takes to fill the band, and the loop moves
// by the measured distance between two copies, so the join never shows.
export const meta = { gsap: ['ScrollTrigger'] };

export default function mount(el, o, { gsap, ScrollTrigger }) {
  const row = el.querySelector('[data-ff-row]');
  if (!row) throw new Error('needs a [data-ff-row] child');
  el.classList.add('is-live');
  const originals = [...row.children];
  let clones = [], loop = null, paused = false, held = false, rate = 1, period = 0;
  const copy = () => originals.map((c) => { const k = c.cloneNode(true); k.removeAttribute('id'); k.setAttribute('aria-hidden', 'true'); [k, ...k.querySelectorAll('a, button, [tabindex]')].forEach((f) => f.matches('a, button, [tabindex]') && f.setAttribute('tabindex', '-1')); row.append(k); return k; });
  const build = () => {
    const at = loop ? loop.progress() : 0;
    loop && loop.kill();
    clones.forEach((c) => c.remove());
    clones = copy();
    period = clones[0].offsetLeft - originals[0].offsetLeft;
    if (!(period > 0)) { clones.forEach((c) => c.remove()); clones = []; return; }
    for (let n = Math.ceil(el.clientWidth / period); n > 1; n--) clones.push(...copy());
    // Started far along, so the row can turn back without reaching the beginning of time.
    loop = gsap.fromTo(row, { x: 0 }, { x: -period, ease: 'none', duration: o.speed ?? 24, repeat: -1 });
    loop.totalTime(loop.duration() * (1000 + at));
    loop.timeScale(rate);
    if (paused || held) loop.pause();
  };
  build();
  const speed = { v: 1 };
  const st = o.react === false ? null : ScrollTrigger.create({
    trigger: el, start: 'top bottom', end: 'bottom top',
    onUpdate(self) {
      if (paused || !loop) return;
      const v = gsap.utils.clamp(1, 5, 1 + Math.abs(self.getVelocity()) / 600);
      const apply = () => { rate = speed.v; loop && loop.timeScale(rate); };
      gsap.timeline({ overwrite: true }).to(speed, { v: v * self.direction, duration: 0.2, overwrite: true, onUpdate: apply }).to(speed, { v: self.direction, duration: 1.2, ease: 'power2.out', onUpdate: apply });
    },
  });
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'ff-marquee-pause';
  const label = () => { btn.textContent = paused ? (o.playLabel || 'Play') : (o.label || 'Pause'); };
  const onPause = () => { paused = !paused; if (loop) paused ? loop.pause() : loop.play(); label(); };
  btn.addEventListener('click', onPause);
  label();
  el.append(btn);
  const hold = () => { held = true; loop && loop.pause(); };
  const go = () => { held = false; if (!paused && loop) loop.play(); };
  el.addEventListener('pointerenter', hold); el.addEventListener('pointerleave', go);
  el.addEventListener('focusin', hold); el.addEventListener('focusout', go);
  let w = el.clientWidth;
  const ro = new ResizeObserver(() => { if (el.clientWidth !== w) { w = el.clientWidth; build(); } });
  ro.observe(el);
  let dead = false;
  document.fonts && document.fonts.ready.then(() => { if (!dead) build(); });
  return {
    destroy() {
      dead = true;
      st && st.kill(); gsap.killTweensOf(speed); loop && loop.kill(); ro.disconnect(); gsap.set(row, { clearProps: 'transform' });
      clones.forEach((c) => c.remove()); btn.remove(); el.classList.remove('is-live');
      el.removeEventListener('pointerenter', hold); el.removeEventListener('pointerleave', go);
      el.removeEventListener('focusin', hold); el.removeEventListener('focusout', go);
    },
  };
}
