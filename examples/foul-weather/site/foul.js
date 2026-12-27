// Foul Weather. The films cross by themselves (crossing-names, from Form & Force's kit). This file is the waiting:
// the sun goes over once for every day, the letters melt a little more each time, and on the twenty-third day the weather comes.
const wait = document.querySelector('.wait'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (wait && !still) {
  const days = [...wait.querySelectorAll('.diary li')].map((li) => [li.querySelector('b').textContent, li.querySelector('span').textContent]), N = days.length, stage = wait.querySelector('.stage'), day = stage.querySelector('b'), said = stage.querySelector('p'), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)); let now = -1, queued = false; wait.classList.add('on');
  // The first days take their time and the later ones hardly any, as it is when one waits. The last one stays.
  const LAST = 0.8, when = (i) => LAST * (1 - (1 - i / (N - 1)) ** 1.55);
  const draw = () => {
    queued = false; const r = wait.getBoundingClientRect(), far = r.height - innerHeight; if (r.top > innerHeight || r.bottom < 0) return; const s = clamp(-r.top / far); let i = 0; while (i < N - 1 && s >= when(i + 1)) i++;
    if (i !== now) { now = i; day.textContent = days[i][0]; said.textContent = days[i][1]; stage.classList.toggle('wet', i === N - 1); }
    const k = i < N - 1 ? clamp((s - when(i)) / (when(i + 1) - when(i))) : 1, W = innerWidth, H = innerHeight, d = W * (W < 760 ? 0.44 : 0.23), set = (n, v) => stage.style.setProperty(n, v);
    set('--sx', `${(-d + (W + d) * k).toFixed(1)}px`); set('--sy', `${(H * 0.62 - Math.sin(k * Math.PI) * H * 0.5).toFixed(1)}px`); set('--year', Math.round(1979 + 68 * clamp((i + k) / (N - 2)))); set('--dull', clamp((i + k - 18.4) / 3.2).toFixed(3)); set('--in', clamp((s - LAST) / (1 - LAST)).toFixed(3));
  }, ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); draw(); new IntersectionObserver(ask).observe(wait);
}
if (still) document.documentElement.classList.add('still');
