// Up at Four: the shutter. Its slats are painted once, the name squeezed where the steel turns away, and the scroll lifts it.
// After the kit's experiment "pull-the-shutter", which is pulled down by hand at the end of a page; here it goes up at the start of one.
show.site('bakery', async (root, { $, still, clamp }) => {
  const front = $('.ba-front', root), hold = $('.ba-hold', root), shut = $('.ba-shut', root), cv = $('canvas', shut), c = cv.getContext('2d'); if (still) return;
  await document.fonts.load('400 100px "Bagel Fat One"');
  const rnd = (i) => { const s = Math.sin(i * 91.7) * 43758.5453; return s - Math.floor(s); };
  function paint() {
    const d = Math.min(2, devicePixelRatio), w = hold.clientWidth, h = hold.clientHeight, phone = w < 700; cv.width = w * d; cv.height = h * d;
    const flat = document.createElement('canvas'); flat.width = w * d; flat.height = h * d; const p = flat.getContext('2d'); p.scale(d, d); p.fillStyle = '#5b0f1b'; p.textAlign = 'center';
    // two words, each as wide as the steel and half as high
    const rows = ['UP AT', 'FOUR'], low = phone ? 150 : 128, each = (h - low - h * 0.035) / 2; p.textBaseline = 'alphabetic'; p.font = '400 200px "Bagel Fat One"';
    rows.forEach((r, i) => { const m = p.measureText(r), high = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight; p.save(); p.translate(w * 0.025, h * 0.035 + (i + 1) * each - h * 0.02); p.scale((w * 0.95) / wide, (each - h * 0.02) / high); p.textAlign = 'left'; p.fillText(r, p.measureText(r).actualBoundingBoxLeft, -m.actualBoundingBoxDescent); p.restore(); });
    p.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 520; i++) { p.globalAlpha = 0.3 + rnd(i) * 0.6; p.fillRect(rnd(i + 7) * w, rnd(i + 90) * h, 2 + rnd(i + 3) * 15, 0.7 + rnd(i + 5) * 1.7); }
    c.scale(d, d); const n = Math.round(h / (phone ? 24 : 31)), s = h / n;
    for (let i = 0; i < n; i++) {
      const y = i * s, g = c.createLinearGradient(0, y, 0, y + s); [[0, '#a8690a'], [0.07, '#ffe28a'], [0.28, '#ffd055'], [0.7, '#f9bf2e'], [0.92, '#cf8f14'], [1, '#6b3f06']].forEach(([a, b]) => g.addColorStop(a, b)); c.fillStyle = g; c.fillRect(0, y, w, s + 0.5);
      const dx = (rnd(i + 11) - 0.5) * 2.6, K = 6; for (let k = 0; k < K; k++) { const f = (u) => 0.5 + Math.sin((u - 0.5) * Math.PI) * 0.5, a = y + s * f(k / K), b = y + s * f((k + 1) / K); c.drawImage(flat, 0, a * d, w * d, Math.max(1, (b - a) * d), dx, y + s * (0.04 + (0.92 * k) / K), w, (s * 0.92) / K + 0.4); }
      const e = c.createLinearGradient(0, y, 0, y + s); [[0, '#3a1c0099'], [0.1, '#ffffff55'], [0.34, '#ffffff00'], [0.72, '#3a1c0018'], [1, '#3a1c0099']].forEach(([a, b]) => e.addColorStop(a, b)); c.fillStyle = e; c.fillRect(0, y, w, s + 0.5);
    }
    c.fillStyle = '#4b0b15'; c.fillRect(0, h - 24, w, 24); c.fillStyle = '#ffc93c'; c.beginPath(); c.roundRect(w / 2 - 80, h - 18, 160, 11, 6); c.fill();
  }
  let was = -1; const go = () => { const r = front.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const p = clamp(-r.top / Math.max(1, r.height - innerHeight)), q = clamp((p - 0.1) / 0.66), lift = q * q * (3 - 2 * q); if (p === was) return; was = p;
    // it goes up by jerks, as they do
    const jerk = Math.sin(lift * 34) * 0.011 * (1 - lift) * (lift > 0 ? 1 : 0); shut.style.transform = `translate(${(Math.sin(lift * 90) * 1.4).toFixed(2)}px, ${(-(lift + jerk) * 103).toFixed(2)}%)`; hold.style.setProperty('--p', clamp((p - 0.15) / 0.85).toFixed(4)); };
  front.classList.add('is-drawn'); paint(); go(); let t = 0; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { paint(); was = -1; go(); }, 150); }); addEventListener('scroll', () => requestAnimationFrame(go), { passive: true });
});
