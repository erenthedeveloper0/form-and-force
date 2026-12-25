// Small height pictures, one pixel per peg, that scenes draw once and sample while scrolling.
export function raster(w, h, p, fill) {
  const W = Math.ceil(w / p) + 1, H = Math.ceil(h / p) + 1, a = new Float32Array(W * H);
  if (fill) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) a[y * W + x] = fill(x * p, y * p);
  return { a, W, H, p };
}
export function drawn(w, h, p, draw) {
  const r = raster(w, h, p), k = 3, c = document.createElement('canvas');
  c.width = r.W * k; c.height = r.H * k;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.scale(k / p, k / p); g.fillStyle = '#fff'; draw(g);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  for (let y = 0; y < r.H; y++) for (let x = 0; x < r.W; x++) {
    let s = 0;
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) s += d[((y * k + j) * c.width + x * k + i) * 4 + 3];
    r.a[y * r.W + x] = s / (255 * k * k);
  }
  return r;
}
export function sample(r, x, y) {
  x = x / r.p - .5; y = y / r.p - .5;
  if (x < 0 || y < 0 || x >= r.W - 1 || y >= r.H - 1) return 0;
  const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * r.W + i, a = r.a;
  return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + r.W] * (1 - u) + a[k + r.W + 1] * u) * v;
}
// Set words as large as a box allows, using the width axis of the typeface first.
export function setWords(g, lines, box) {
  const lh = box.h / lines.length, size = Math.min(lh * 1.16, box.w * .9), cap = size * .7;
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  const set = lines.map(t => {
    let m = 1, sx = 1;
    for (const wide of ['normal', 'condensed']) {
      g.fontStretch = wide; g.font = `900 ${size}px Anybody`;
      m = g.measureText(t).width || 1; sx = box.w / m;
      if (sx > .85) return { t, wide, sx: Math.min(sx, 1.7), sy: 1 };
    }
    return { t, wide: 'condensed', sx, sy: Math.min(1, sx * 1.9) };
  });
  const step = Math.min(lh, cap * Math.max(...set.map(l => l.sy)) * 1.24), top = box.y + (box.h - step * lines.length) / 2;
  set.forEach((l, i) => {
    g.fontStretch = l.wide; g.font = `900 ${size}px Anybody`;
    g.save(); g.translate(box.x, top + step * i + (step + cap * l.sy) / 2); g.scale(l.sx, l.sy); g.fillText(l.t, 0, 0); g.restore();
  });
}
