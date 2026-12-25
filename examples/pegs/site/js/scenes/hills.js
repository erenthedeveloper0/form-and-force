// Long Shadow: a computed valley and a sun that obeys the slider. The shadows are worked out, not painted.
import { raster, sample } from '../raster.js';
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
};
export function hills(slider, out, onWake) {
  let r, touched = false, hour = 8;
  const show = () => {
    const all = Math.round(hour * 12) * 5, h = Math.floor(all / 60), m = all % 60, s = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    out.textContent = s; slider.setAttribute('aria-valuetext', s);
  };
  slider.oninput = () => { touched = true; hour = +slider.value; show(); onWake(); };
  return {
    layout(env) {
      const k = 1 / (env.p * 36);
      r = raster(env.w, env.h, env.p, (x, y) => {
        const u = x * k + 3.7, v = y * k * 1.15 + 1.2; let s = 0, a = 1, f = 1;
        for (let o = 0; o < 4; o++) { const n = 1 - Math.abs(noise(u * f + o * 7, v * f) * 2 - 1); s += n * n * a; a *= .42; f *= 2.1; }
        return Math.round(Math.max(0, s * 17 - 6) * 1.3) / 1.3;
      });
      show();
    },
    // the sun follows the scroll until somebody takes the slider
    progress(p, still) { if (touched) return; hour = still ? 8 : 6.6 + Math.max(0, Math.min(1, p)) * 4.2; slider.value = hour; show(); },
    light() {
      const a = (hour - 6) / 12 * Math.PI, up = Math.sin(a), low = 1 - up;
      return { dir: [Math.cos(a), .38, .2 + up * .95], sun: [1.0, .92 - low * .3, .78 - low * .5], amb: [.17 + up * .07, .2 + up * .08, .34 + up * .03] };
    },
    height: (x, y) => sample(r, x, y),
  };
}
