// The name, pushed out of the bed at the top of the page and pressed into it at the end.
import { drawn, sample, setWords } from '../raster.js';
export function name(sign) {
  let r;
  return {
    layout(env) {
      const words = document.querySelector('h1').textContent.trim().toUpperCase().split(/\s+/);
      const box = env.box('.relief');
      r = drawn(env.w, env.h, env.p, g => setWords(g, box.w / box.h > 3.4 ? [words.join(' ')] : words, box));
    },
    height: (x, y) => sample(r, x, y) * sign,
  };
}
