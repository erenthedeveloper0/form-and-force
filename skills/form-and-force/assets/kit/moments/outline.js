// SPDX-License-Identifier: MIT
// outline.js: reads the outline of a cut-out picture at any angle, and sets words round it. Not a part: flow-round uses it,
// and it is here to be taken by a scene of your own.

// outline(w, h, degrees) answers for a picture w by h, turned round its middle: row(y0, y1) gives how far it reaches left and
// right of that middle between two heights, or null where it is not. Read from a small drawing, so it costs a fraction of a ms.
export async function imageOutline(img, n = 128) {
  if (!img.complete) await new Promise((r, no) => { img.loading = 'eager'; img.addEventListener('load', r, { once: true }); img.addEventListener('error', () => no(new Error('the cut-out did not load')), { once: true }); });
  if (img.decode) await img.decode().catch(() => null);
  const c = Object.assign(document.createElement('canvas'), { width: n, height: n }).getContext('2d', { willReadFrequently: true }), lo = new Float32Array(n), hi = new Float32Array(n);
  let key = '', q = 1;
  return (w, h, degrees) => {
    const now = `${w}|${h}|${Math.round(degrees * 2)}`;
    if (now !== key) {
      key = now; q = n / Math.max(1, Math.hypot(w, h));
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, n); c.translate(n / 2, n / 2); c.rotate((degrees * Math.PI) / 180); c.scale(q, q); c.drawImage(img, -w / 2, -h / 2, w, h);
      let d; try { d = c.getImageData(0, 0, n, n).data; } catch { throw new Error('the cut-out is on another origin that does not allow its pixels to be read'); }
      for (let y = 0; y < n; y++) { let a = -1, b = -1; for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 90) { if (a < 0) a = x; b = x; } lo[y] = a; hi[y] = b; }
    }
    return (y0, y1) => {
      let a = Infinity, b = -Infinity;
      for (let y = Math.max(0, Math.floor(y0 * q + n / 2)); y <= Math.min(n - 1, Math.ceil(y1 * q + n / 2)); y++) if (lo[y] >= 0) { a = Math.min(a, lo[y]); b = Math.max(b, hi[y]); }
      return b < 0 ? null : [(a - n / 2) / q, (b + 1 - n / 2) / q];
    };
  };
}

// Sets the words in a block W wide round what row() says is in the way; at is its middle. Lines are pooled spans in layer.
// Returns the height it took. Both sides are set flush, so that the outline is drawn by the edges of the lines.
export function setLines(layer, words, face, W, H, row, at, gap) {
  const c = (setLines.c ||= document.createElement('canvas').getContext('2d')); c.font = face.css; if ('letterSpacing' in c) c.letterSpacing = `${face.spacing}px`;
  const key = `${face.css}|${face.spacing}`; if (layer.__key !== key) { layer.__key = key; layer.__w = words.map((w) => c.measureText(w).width); layer.__sp = c.measureText(' ').width; layer.style.font = face.css; layer.style.lineHeight = `${face.line}px`; layer.style.letterSpacing = `${face.spacing}px`; }
  const w = layer.__w, sp = layer.__sp, pool = (layer.__pool ||= []), least = Math.max(face.size * 4.4, W * 0.2);
  let i = 0, y = 0, used = 0;
  while (i < words.length && y < H * 3) {
    const r = row(y - at.y - gap * 0.4, y + face.line - at.y + gap * 0.4), l = r ? at.x + r[0] - gap : 0, e = r ? at.x + r[1] + gap : 0;
    for (const [x0, x1] of r && e > 0 && l < W ? [[0, l], [e, W]] : [[0, W]]) {
      const room = x1 - x0; if (room < least || i >= words.length) continue;
      let from = i, long = 0;
      while (i < words.length && long + w[i] + (i > from ? sp : 0) <= room) { long += w[i] + (i > from ? sp : 0); i++; }
      if (i === from) { if (room < W * 0.98) continue; i++; }                     // a word longer than the whole block still has to stand somewhere
      const n = i - from, loose = (room - long) / Math.max(1, n - 1), flush = i < words.length && n > 1 && loose < face.size * 0.8;
      let s = pool[used]; if (!s) { s = pool[used] = document.createElement('span'); layer.append(s); }
      const said = words.slice(from, i).join(' '); if (s.textContent !== said) s.textContent = said;
      s.style.cssText = `transform:translate(${(flush || x0 === 0 && !r ? x0 : x0 ? x0 : Math.max(0, x1 - long)).toFixed(1)}px,${y.toFixed(1)}px);word-spacing:${flush ? loose.toFixed(2) : 0}px`;
      used++;
    }
    y += face.line;
  }
  for (let k = used; k < pool.length; k++) pool[k].style.display = 'none';
  return y;
}
