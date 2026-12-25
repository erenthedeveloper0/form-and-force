// Louder: whatever is in the field below is set in pegs, as large as the space allows.
import { drawn, sample, setWords } from '../raster.js';
export function type(input) {
  let r, env;
  const set = () => {
    const t = input.value.trim().toUpperCase(), box = env.box('.stage');
    let lines = t.split(/\s+/);
    if (box.w / box.h > 3 && t.length < 9) lines = [t];
    if (lines.length === 1 && t.length > 6 && box.w < 600) lines = t.match(/.{1,5}/g);
    r = drawn(env.w, env.h, env.p, g => t && setWords(g, lines, box));
  };
  return {
    layout(e) { env = e; set(); }, set,
    height: (x, y) => sample(r, x, y) * 7,
  };
}
