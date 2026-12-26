import { eyes } from './eyes.js';
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches, sw = document.querySelector('.switch'), moth = document.querySelector('.guest');
const away = () => root.classList.toggle('away', scrollY > innerHeight * .55); addEventListener('scroll', away, { passive: true }); away(); // past the cover the switch waits in the margin
const E = eyes([...document.querySelectorAll('.pic')]); let fly = null;
sw.addEventListener('click', () => {
  const on = sw.getAttribute('aria-checked') !== 'true'; sw.setAttribute('aria-checked', on); root.classList.toggle('lit', on); E.light(on); fly && fly.cancel(); moth.hidden = !on; if (!on || still) return;
  // The light is on, so the moth comes. It never flies straight.
  const r = moth.getBoundingClientRect(), W = innerWidth, H = innerHeight, from = [W * .32 - r.left, H * 1.12 - r.top], n = 46, keys = [];
  for (let i = 0; i <= n; i++) { const p = i / n, q = 1 - p, wob = Math.sin(p * 21) * 120 * q + Math.sin(p * 9 + 1) * 90 * q, x = from[0] * q * q + Math.cos(p * 7) * 150 * q * p * 2, y = from[1] * Math.pow(q, 1.5) + wob, beat = i === n ? 1 : i > n - 4 ? .82 : i % 2 ? .24 : 1; keys.push({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(-24 + Math.sin(p * 15) * 38 * q - 40 * q).toFixed(1)}deg) scaleX(${beat}) scale(${(1 + q * .7).toFixed(2)})` }); }
  fly = moth.animate(keys, { duration: 2600, delay: 700, easing: 'linear', fill: 'backwards' });
});
