// Peg Beat: a step sequencer. The buttons are ordinary HTML; the pegs underneath follow them.
const NOTES = [659.25, 523.25, 440, 329.63, 220];
const START = ['...x..x....x..x.', '..x...x...x...x.', 'x.....x..x......', '....x.......x..x', 'x...x...x...x...'];
export function beat(grid, play, onWake) {
  const on = START.map(r => [...r].map(c => c === 'x')), hit = new Float32Array(80);
  let steps = 16, col = -1, box, bed, timer = 0, ctx, next = 0;
  const cells = [];
  let cur = [0, 0];
  const label = (r, c) => { cells[r * 16 + c].setAttribute('aria-pressed', on[r][c]); };
  on.forEach((row, r) => {
    const line = document.createElement('div'); line.setAttribute('role', 'group'); line.setAttribute('aria-label', `Note ${r + 1}`);
    row.forEach((_, c) => {
      const b = document.createElement('button'); b.type = 'button'; b.tabIndex = r + c ? -1 : 0;
      b.setAttribute('aria-label', `Step ${c + 1}`);
      b.onclick = () => { on[r][c] = !on[r][c]; label(r, c); if (on[r][c]) { hit[r * 16 + c] = 1; if (ctx) note(r, ctx.currentTime); } onWake(); };
      b.onfocus = () => { cells[cur[0] * 16 + cur[1]].tabIndex = -1; cur = [r, c]; b.tabIndex = 0; };
      cells.push(b); line.append(b); label(r, c);
    });
    grid.append(line);
  });
  grid.addEventListener('keydown', e => {
    const d = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key];
    if (!d) return; e.preventDefault();
    cells[((cur[0] + d[0] + 5) % 5) * 16 + (cur[1] + d[1] + steps) % steps].focus();
  });
  function note(r, at) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = r === 4 ? 'triangle' : 'sine'; o.frequency.value = NOTES[r];
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.16, at + .006); g.gain.exponentialRampToValueAtTime(.0006, at + (r === 4 ? .5 : .75));
    o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + .8);
  }
  function tick() {
    while (next < ctx.currentTime + .1) {
      col = (col + 1) % steps;
      for (let r = 0; r < 5; r++) if (on[r][col]) { note(r, next); hit[r * 16 + col] = 1; }
      next += .16;
    }
  }
  const stop = () => { clearInterval(timer); timer = 0; col = -1; play.textContent = 'Play the pegs'; play.setAttribute('aria-pressed', false); onWake(); };
  play.onclick = () => {
    if (timer) return stop();
    ctx ||= new AudioContext(); ctx.resume(); next = ctx.currentTime + .06; timer = setInterval(tick, 30);
    play.textContent = 'Stop'; play.setAttribute('aria-pressed', true); onWake();
  };
  const scene = {
    get live() { return !!timer; }, press: 0, stop,
    layout(env) { steps = matchMedia('(max-width: 720px)').matches ? 8 : 16; box = env.box('.pegs'); bed = env.bed; },
    update(dt) { for (let i = 0; i < 80; i++) hit[i] = Math.max(0, hit[i] - dt * 4); },
    cell(x, y, k) {
      const v = (y - box.y) / box.h * 5, r = k / bed.cols | 0;
      // measure across at the middle of the block, so its edges follow the pegs
      const mid = Math.round(((v | 0) + .5 - v) * box.h / 5 / bed.pitch), m = Math.max(0, Math.min(bed.rows - 1, r - mid));
      const u = (bed.w / 2 + (x - bed.w / 2) * bed.rowS[m] / bed.rowS[r] - box.x) / box.w * steps;
      if (u < 0 || v < 0 || u >= steps || v >= 5) return -1;
      const fu = u % 1, fv = v % 1; if (fu < .1 || fu > .9 || fv < .1 || fv > .9) return -1;
      return (v | 0) * 16 + (u | 0);
    },
    height(x, y, k) {
      const c = scene.cell(x, y, k); if (c < 0) return 0;
      const a = on[c >> 4][c & 15];
      return (a ? 5 : 1.1) - hit[c] * 3.6 + ((c & 15) === col && !a ? .9 : 0);
    },
    glow(x, y, k) {
      const c = scene.cell(x, y, k); if (c < 0) return 0;
      return on[c >> 4][c & 15] ? .75 + hit[c] * .6 : (c & 15) === col ? .1 : 0;
    },
  };
  return scene;
}
