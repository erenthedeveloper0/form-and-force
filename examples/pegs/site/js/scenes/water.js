// Low Water: the two-dimensional wave equation, one cell per peg.
// The hand and the button both do the same thing: push the surface down and let go.
export function water() {
  let now, old, C, R, t = 0, lively = true, bed, wait;
  const swell = (x, y) => Math.sin(x * .011 + y * .006 + t * .8) * 1.5 + Math.sin(y * .019 - x * .004 + t * 1.1) * 1.0;
  const scene = {
    live: true,
    layout(env) {
      bed = env.bed; lively = !env.still; C = bed.cols; R = bed.rows; wait = 2.5; now = new Float32Array(C * R); old = new Float32Array(C * R);
      if (env.still) t = 2;
      scene.drop(C * .68, R * .6, 6, 11); for (let i = 0; i < 44; i++) scene.step();
    },
    drop(cx, cy, rad = 4, force = 1.2) {
      for (let y = Math.max(1, cy - rad * 2 | 0); y < Math.min(R - 1, cy + rad * 2); y++)
        for (let x = Math.max(1, cx - rad * 2 | 0); x < Math.min(C - 1, cx + rad * 2); x++)
          now[y * C + x] -= force * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (rad * rad));
    },
    step() {
      for (let y = 1; y < R - 1; y++) for (let x = 1, k = y * C + 1; x < C - 1; x++, k++)
        old[k] = (2 * now[k] - old[k] + .24 * (now[k - 1] + now[k + 1] + now[k - C] + now[k + C] - 4 * now[k])) * .991;
      [now, old] = [old, now];
    },
    update(dt, env) {
      if (env.pointer) scene.drop(env.pointer.c, env.pointer.r, 3.5, Math.min(1.4, .15 + env.pointer.speed * .05));
      if (lively) { t += dt; wait -= dt; if (wait < 0) { wait = 3.5; scene.drop(C * (.3 + Math.random() * .6), R * (.35 + Math.random() * .5), 6, 8); } }
      scene.step(); scene.step();
    },
    height: (x, y, k) => swell(x, y) + Math.max(-7, Math.min(8, now[k] * 2.2)),
    press: 0,
  };
  return scene;
}
