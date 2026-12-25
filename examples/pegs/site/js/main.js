import { createBed } from './pins.js';
import { drawn, sample } from './raster.js';
import { name } from './scenes/name.js';
import { water } from './scenes/water.js';
import { type } from './scenes/type.js';
import { beat } from './scenes/beat.js';
import { hills } from './scenes/hills.js';
import { hand } from './scenes/hand.js';

const $ = s => document.querySelector(s), root = document.documentElement;
const calmQuery = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = $('#bed');
let awake = 0; const wake = (s = 1.2) => { awake = Math.max(awake, s); if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
let raf = 0, last = 0;

// Lacquer, sun, shade, where the sun stands, and the colour of a lit peg. Linear RGB.
const lin = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const LOOK = {
  name:  { alb: '#ff7d62', sun: [1.0, .84, .66], amb: [.30, .16, .30], dir: [-.8, .5, .52] },
  water: { alb: '#2560cf', sun: [.92, 1.0, 1.0], amb: [.20, .24, .42], dir: [-.75, .6, .36] },
  type:  { alb: '#ffc21f', sun: [1.0, .96, .82], amb: [.30, .20, .22], dir: [.8, .5, .55] },
  beat:  { alb: '#3a2749', sun: [.62, .56, .80], amb: [.26, .22, .34], dir: [-.5, .8, .7], glow: '#ff7a45' },
  hills: { alb: '#7fc08a', sun: [1, .9, .7], amb: [.22, .26, .36], dir: [.8, .4, .5] },
  hand:  { alb: '#e2d9ea', sun: [.98, .90, .84], amb: [.24, .22, .36], dir: [-.85, .4, .46] },
  end:   { alb: '#8c2337', sun: [.95, .62, .52], amb: [.24, .17, .30], dir: [.85, .42, .42] },
};
const beatScene = beat($('.pegs'), $('#play'), wake), waterScene = water(), typeScene = type($('#say'));
const hillScene = hills($('#hour'), $('#clock'), wake);
const SCENES = { name: name(6), water: waterScene, type: typeScene, beat: beatScene, hills: hillScene, hand: hand(), end: name(-6) };
const secs = [...document.querySelectorAll('[data-scene]')].map(el => ({ el, key: el.dataset.scene, scene: SCENES[el.dataset.scene], look: LOOK[el.dataset.scene] }));

const bed = createBed(canvas);
if (bed) root.classList.add('pins'); else root.classList.add('no-pins');

let vel, dpr = Math.min(devicePixelRatio || 1, 2), pointer = null, seen = 0, rise = 0, rnd, size = '';
const L = Object.fromEntries(['Alb', 'Sun', 'Amb', 'Dir', 'Glow'].map(k => [k, new Float32Array(24)]));
secs.forEach((s, i) => { L.Alb.set(lin(s.look.alb), i * 3); L.Sun.set(s.look.sun, i * 3); L.Amb.set(s.look.amb, i * 3); L.Dir.set(s.look.dir, i * 3); L.Glow.set(s.look.glow ? lin(s.look.glow) : [0, 0, 0], i * 3); });

function measure() {
  const w = canvas.clientWidth, h = canvas.clientHeight, p = Math.max(4.4, Math.min(9, w / 172 + (w < 700 ? 2.3 : 0)));
  const key = `${w}x${h}`;
  if (key !== size) { size = key; bed.resize(w, h, p, dpr); vel = new Float32Array(bed.cols * bed.rows); rnd = vel.map(() => (Math.random() - .5) * .14); }
  for (const s of secs) {
    const o = s.el.getBoundingClientRect();
    s.top = o.top + scrollY; s.h = o.height;
    const box = q => { const o = s.el.getBoundingClientRect(), b = s.el.querySelector(q).getBoundingClientRect(); return { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height }; };
    const env = { w: o.width, h: o.height, p, box, bed, still: calmQuery.matches };
    s.scene.layout(env);
    // pegs lie level under every block of words
    s.calm = drawn(o.width, o.height, p, g => {
      g.filter = `blur(${p * 1.1 * 3 / p}px)`;
      for (const el of s.el.querySelectorAll('[data-calm]')) {
        const b = el.getBoundingClientRect(); if (!b.width) continue;
        g.beginPath(); g.roundRect(b.left - o.left - p * 3, b.top - o.top - p * 3, b.width + p * 6, b.height + p * 6, p * 3); g.fill();
      }
    });
  }
  wake();
}

function frame(ms) {
  raf = 0; const dt = last ? Math.min(.034, (ms - last) / 1000) : .016; slow(last ? ms - last : 0); last = ms;
  const still = calmQuery.matches, { cols, rows, data } = bed, y0 = scrollY;
  awake -= dt; rise = still ? 9 : rise + dt;
  let live = false;
  if (pointer && ms - pointer.at > 900) pointer.speed = 0;
  secs.forEach((s, i) => {
    s.on = s.top - y0 < bed.h && s.top + s.h - y0 > 0; if (!s.on) return;
    if (s.scene.live && !(still && awake <= 0)) live = true;
    const inside = pointer && pointer.y >= s.top - y0 && pointer.y < s.top + s.h - y0;
    s.scene.progress?.((y0 + bed.h - s.top) / (bed.h + s.h) * 1.5 - .3, still);
    s.scene.update?.(dt, { pointer: inside && pointer.speed > .2 ? pointer : null });
    const l = s.scene.light?.();
    if (l) { L.Dir.set(l.dir, i * 3); L.Sun.set(l.sun, i * 3); L.Amb.set(l.amb, i * 3); }
    else if ((s.key === 'name' || s.key === 'end') && !still) { // the lamp leans after the hand
      const to = s.look.dir[0] + (pointer ? (pointer.x / bed.w - .5) * .7 : 0), k = i * 3;
      const d = to - L.Dir[k]; L.Dir[k] += d * Math.min(1, dt * 3); if (Math.abs(d) > .004) live = true;
    }
  });
  const steps = still ? 0 : 2, h2 = dt / 2; let move = 0;
  for (let r = 0; r < rows; r++) {
    const sy = bed.rowY[r] + y0; let i = 0;
    while (i < secs.length - 1 && sy >= secs[i + 1].top) i++;
    const s = secs[i], sc = s.scene, ly = sy - s.top, x0 = bed.rowX[r], dx = bed.rowS[r];
    const edge = Math.min(i ? ly : 1e4, i < secs.length - 1 ? s.top + s.h - sy : 1e4) / bed.pitch;
    const roll = edge < 9 ? 2.6 * Math.exp(-edge * edge / 9) : 0; // the roller between two scenes
    const press = sc.press === 0 ? 0 : 1, pr = pointer && press ? r - pointer.r : 99;
    for (let c = 0, k = r * cols; c < cols; c++, k++) {
      const lx = x0 + c * dx, calm = sample(s.calm, lx, ly);
      let t = sc.height(lx, ly, k);
      if (rise < 2.2) t *= rise * 1.7 > c / cols + (rows - r) / rows * .5 ? 1 : 0;
      if (Math.abs(pr) < 15) { const q = c - pointer.c, d = (q * q + pr * pr) / 34; if (d < 7) { const e = Math.exp(-d); t = t * (1 - e) - 4.2 * e; } }
      t = (t + roll) * (1 - calm) + rnd[k] * (1 - calm);
      const j = k * 4; let h = data[j], v = vel[k];
      if (!steps) { h = t; v = 0; }
      else for (let n = 0; n < steps; n++) { v += ((t - h) * 260 - v * 21) * h2; h += v * h2; }
      const a = Math.abs(v); if (a > move) move = a;
      data[j] = h; vel[k] = v; data[j + 1] = i; data[j + 2] = sc.glow ? sc.glow(lx, ly, k) * (1 - calm) : 0; data[j + 3] = calm;
    }
  }
  bed.light(L); bed.draw();
  if (live || awake > 0 || move > .05 || rise < 2.4) raf = requestAnimationFrame(frame); else last = 0;
}

// Give up pixels before giving up smoothness.
let late = 0, seenFrames = 0;
function slow(ms) {
  if (!ms || ++seenFrames < 30 || dpr <= 1) return;
  late = late * .95 + (ms > 26 ? .05 : 0);
  if (late > .6) { dpr = Math.max(1, dpr * .75); late = 0; seenFrames = 0; size = ''; setTimeout(measure); }
}

if (bed) {
  const at = e => {
    const [c, r] = bed.pick(e.clientX, e.clientY), sp = pointer ? Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) : 0;
    pointer = { x: e.clientX, y: e.clientY, c, r, speed: Math.min(30, sp), at: performance.now() }; wake();
  };
  const off = () => { pointer = null; wake(); };
  addEventListener('pointermove', at, { passive: true });
  addEventListener('pointerdown', e => { at(e); const s = secs.find(s => s.key === 'water'), y = e.clientY + scrollY; if (y > s.top && y < s.top + s.h && !e.target.closest('a,button')) waterScene.drop(pointer.c, pointer.r, 5, 4); }, { passive: true });
  addEventListener('pointerup', e => e.pointerType !== 'mouse' && off()); addEventListener('pointercancel', off);
  root.addEventListener('pointerleave', off);
  addEventListener('scroll', () => wake(), { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) beatScene.stop(); else wake(); });
  calmQuery.addEventListener('change', measure);
  canvas.addEventListener('webglcontextlost', () => { root.classList.replace('pins', 'no-pins'); cancelAnimationFrame(raf); raf = 1; });
  $('#stone').onclick = () => { const s = secs.find(s => s.key === 'water'), [c, r] = bed.pick(bed.w * (.45 + Math.random() * .4), s.top - scrollY + s.h * (.25 + Math.random() * .3)); waterScene.drop(c, r, 7, 6); wake(4); };
  $('#say').oninput = () => { typeScene.set(); wake(); };
  let due; new ResizeObserver(() => { clearTimeout(due); due = setTimeout(measure, 120); }).observe(document.body);
  addEventListener('resize', () => { clearTimeout(due); due = setTimeout(measure, 120); });
  Promise.all([document.fonts.load('900 40px Anybody', 'Aü'), document.fonts.load('400 16px "Albert Sans"')]).finally(measure);
}
$('#louder').onsubmit = e => { e.preventDefault(); $('#say').select(); };
