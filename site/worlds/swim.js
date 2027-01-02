// BRRR: two layers of the same five words, one in the air and one under water, where they have melted. The scroll lets the water up
// between them; its edge runs across the letters as a wave.
show.site('swim', async (root, { $, $$, still, seen, clamp }) => {
  const sec = $('.sw-in', root), air = $('.sw-air', sec), water = $('.sw-water', sec), paths = $$('.sw-line path', sec), out = $('output', sec), pen = document.createElement('canvas').getContext('2d');
  await document.fonts.load('400 100px "Climate Crisis"');
  const rows = [0.27, 0.16, 0.155, 0.195, 0.22], M = 46; let W, H, on = false, raf = 0, at = 0, time = 0, last = 0;
  // every row as wide as the screen and as high as its share: this type may be pulled, it is going to melt anyway
  function fit() {
    sec.classList.add('is-fit'); W = sec.clientWidth; H = $('.sw-hold', sec).clientHeight; pen.font = '400 100px "Climate Crisis"'; const pad = W * 0.014, foot = 92, room = H - foot - pad * 2, cap = pen.measureText('H').actualBoundingBoxAscent, base = 50 + (pen.measureText('H').fontBoundingBoxAscent - pen.measureText('H').fontBoundingBoxDescent) / 2;
    for (const layer of [air, water]) { let y = pad; $$('li', layer).forEach((li, i) => { li.style.transform = 'none'; const h = rows[i] * room - pad * 0.7, sx = (W - pad * 2) / li.offsetWidth, sy = h / cap; li.dataset.y = y; li._t = [pad, y - (base - cap) * sy, sx, sy]; li.style.transform = `translate(${li._t[0]}px,${li._t[1]}px) scale(${sx},${sy})`; y += rows[i] * room; }); }
  }
  function draw() {
    const level = H * (1.06 - at * 1.2), swell = (still ? 0.6 : 1) * H * (0.012 + 0.03 * Math.sin(Math.PI * clamp(at))), pts = [];
    for (let i = 0; i <= M; i++) { const x = (i / M) * W, u = i / M; pts.push([x, level + Math.sin(u * 7 + time * 1.9) * swell + Math.sin(u * 17 - time * 2.7) * swell * 0.42 + Math.sin(u * 3.1 - time) * swell * 0.8]); }
    water.style.clipPath = `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')},${W}px ${H}px,0 ${H}px)`;
    const line = (o) => 'M' + pts.map(([x, y], i) => `${x.toFixed(1)} ${(y + o + (o ? Math.sin(i * 0.9 + time * 3) * 4 : 0)).toFixed(1)}`).join('L'); paths[0].setAttribute('d', line(0)); paths[1].setAttribute('d', line(15));
    $$('li', water).forEach((li, i) => { const [x, y, sx, sy] = li._t, s = Math.sin(time * 1.3 + i * 1.7); li.style.transform = `translate(${x + s * 7 - W * 0.006}px,${y + s * 3}px) skewX(${s * 1.3}deg) scale(${sx * 1.012},${sy})`; });
    out.textContent = Math.round(clamp(at * 1.05) ** 1.6 * 94);
  }
  const loop = (now) => { raf = 0; if (!on) return; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; time += dt; const r = sec.getBoundingClientRect(), goal = clamp(-r.top / Math.max(1, r.height - innerHeight) * 1.06); at += (goal - at) * (1 - Math.exp(-dt * 7)); draw(); raf = requestAnimationFrame(loop); };
  fit(); if (still) { at = 0.48; sec.style.height = '100svh'; } draw(); addEventListener('resize', () => { fit(); draw(); }); if (!still) seen(sec, (v) => { on = v; if (v && !raf) { last = 0; raf = requestAnimationFrame(loop); } });
  // nothing is sent anywhere: the club is made up
  $('form', root).addEventListener('ff:send', (e) => { e.preventDefault(); setTimeout(() => e.detail.done(), 500); });
});
