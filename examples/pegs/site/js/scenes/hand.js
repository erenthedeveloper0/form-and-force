// A hand laid on the back of the bed: capsules melted together, read as depth.
import { raster, sample } from '../raster.js';
const BONES = [ // x1 y1 x2 y2 radius1 radius2, in a square of 1
  [.35, .56, .235, .235, .060, .043], [.455, .52, .415, .125, .063, .046], [.56, .53, .585, .15, .061, .044],
  [.65, .58, .745, .275, .054, .037], [.37, .80, .115, .565, .080, .050], [.41, .66, .60, .66, .105, .105],
  [.45, .78, .57, .78, .12, .11], [.50, .84, .51, 1.12, .105, .10],
];
export function hand() {
  let r;
  return {
    layout(env) {
      const b = env.box('.hand'), s = Math.min(b.w, b.h), ox = b.x + (b.w - s) / 2, oy = b.y + (b.h - s) / 2;
      r = raster(env.w, env.h, env.p, (px, py) => {
        const x = (px - ox) / s, y = (py - oy) / s; if (y > 1.02) return 0;
        let sum = 0;
        for (const [ax, ay, bx, by, ra, rb] of BONES) {
          const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
          const d = Math.hypot(x - ax - dx * t, y - ay - dy * t) - (ra + (rb - ra) * t);
          sum += Math.exp(-d * 85);
        }
        const d = -Math.log(sum + 1e-9) / 85;
        return d > 0 ? 0 : 2.4 + 8 * Math.sqrt(Math.min(1, -d / .125));
      });
    },
    height: (x, y) => sample(r, x, y),
  };
}
