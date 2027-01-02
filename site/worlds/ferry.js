// The Midwatch: her searchlight reads the name off the dark. Scroll drives her along the horizon; each letter she has passed stays
// lit, and the sea holds all of it upside down. After the kit's experiment "lamp-reads-the-name": light is painted, then kept only
// where the letters are; the sea is the finished picture drawn again in strips that slip sideways.
show.site('ferry', async (root, { $, still, seen, clamp }) => {
  const run = $('.fe-run', root), cv = $('canvas', run), c = cv.getContext('2d'), sail = $('.fe-sail', root), face = '"Sofia Sans Extra Condensed"';
  const make = () => { const k = document.createElement('canvas'); return [k, k.getContext('2d')]; }, [S, s] = make(), [L, l] = make(), [M, m] = make(), [Q, q] = make();
  let W, H, d, phone, size, line, ship, letters = [], at = 0, on = false, raf = 0, last = 0;
  await document.fonts.load(`900 100px ${face}`);
  const stars = Array.from({ length: 190 }, (_, i) => [((i * 0.6180339) % 1), ((i * 0.7548776) % 1) ** 1.6, 0.25 + ((i * 7) % 10) / 14, 0.6 + ((i * 3) % 7) / 6]);

  function fit() {
    d = Math.min(1.5, devicePixelRatio); W = cv.clientWidth; H = cv.clientHeight; phone = W < 700; for (const k of [cv, S, L, M]) { k.width = W * d; k.height = H * d; } Q.width = Math.ceil(W / 9); Q.height = Math.ceil(H / 9);
    line = H * (phone ? 0.66 : 0.71); ship = phone ? W * 0.62 : Math.min(W * 0.4, H * 0.86); const rows = phone ? ['MID', 'WATCH'] : ['MIDWATCH'], room = W * 0.965, most = (line - H * 0.1) / rows.length;
    c.font = `900 100px ${face}`; letters = [];
    rows.forEach((row, j) => { const w = [...row].reduce((a, ch) => a + c.measureText(ch).width, 0); size = (room / w) * 100; const cap = size * 0.7, sy = clamp((most * (phone ? 0.94 : 0.9)) / cap, 0.6, phone ? 1.35 : 1.5), base = line - H * 0.012 - (rows.length - 1 - j) * most; let x = (W - room) / 2; const k = room / w; for (const ch of row) { const cw = c.measureText(ch).width * k; letters.push({ ch, x, w: cw, y: base, size, sy, on: 0 }); x += cw; } });
    m.setTransform(d, 0, 0, d, 0, 0); m.clearRect(0, 0, W, H); put(m, '#000');
  }
  function put(g, fill, stroke) { for (const o of letters) { g.save(); g.translate(o.x, o.y); g.scale(1, o.sy); g.font = `900 ${o.size}px ${face}`; if (fill) { g.fillStyle = fill; g.fillText(o.ch, 0, 0); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.3; g.strokeText(o.ch, 0, 0); } g.restore(); } }

  // The ship, drawn in a box 1000 wide with her waterline at 0 and her bow at the right.
  function hull(x, t) {
    const u = ship / 1000, bob = still ? 0 : Math.sin(t / 1100) * 3; s.save(); s.translate(x - ship, line + 3 + bob * u); s.rotate(still ? 0 : Math.sin(t / 1700) * 0.0035); s.scale(u, u);
    const poly = (col, ...p) => { s.fillStyle = col; s.beginPath(); p.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b))); s.closePath(); s.fill(); };
    poly('#f0eadb', [70, -228], [330, -228], [330, -274], [742, -274], [790, -196], [860, -140], [60, -140]);                  // decks
    poly('#f7f3e8', [470, -322], [700, -322], [738, -274], [470, -274]);                                                     // the bridge
    poly('#c94a24', [250, -228], [262, -338], [352, -338], [352, -228]); poly('#081029', [261, -318], [352, -318], [352, -298], [258.6, -298]);   // funnel
    s.fillStyle = '#0b1a44'; s.beginPath(); s.moveTo(18, -140); s.lineTo(985, -150); s.quadraticCurveTo(940, -40, 884, 8); s.lineTo(64, 8); s.quadraticCurveTo(24, -50, 18, -140); s.fill();
    s.fillStyle = '#b3341c'; s.fillRect(52, -12, 850, 20); s.fillStyle = '#e9e2cf'; s.fillRect(22, -134, 938, 5);
    const warm = (X, Y, w, h, r, i) => { const v = (i * 37) % 11; s.fillStyle = v < 2 ? '#3b3a46' : v < 8 ? '#ffc765' : '#fff1c4'; s.beginPath(); s.roundRect(X, Y, w, h, r); s.fill(); };
    for (let i = 0; i < 21; i++) warm(92 + i * 34, -176, 20, 17, 3, i); for (let i = 0; i < 17; i++) warm(104 + i * 34 + (i > 4 ? 30 : 0), -212, 20, 17, 3, i + 5); for (let i = 0; i < 9; i++) warm(372 + i * 38, -258, 24, 18, 3, i + 2);
    for (let i = 0; i < 24; i++) { const v = (i * 29) % 7; s.fillStyle = v < 2 ? '#1c2c5e' : '#ffcf7a'; s.beginPath(); s.arc(120 + i * 32, -84, 6.5, 0, 7); s.fill(); } for (let i = 0; i < 18; i++) { s.fillStyle = (i * 13) % 5 ? '#ffcf7a' : '#1c2c5e'; s.beginPath(); s.arc(170 + i * 36, -52, 5.5, 0, 7); s.fill(); }
    for (let i = 0; i < 6; i++) { s.fillStyle = '#bfe3ff'; s.fillRect(566 + i * 25, -312, 20, 17); }
    s.strokeStyle = '#d7d0bf'; s.lineWidth = 5; s.beginPath(); s.moveTo(620, -322); s.lineTo(620, -410); s.moveTo(592, -372); s.lineTo(648, -372); s.moveTo(120, -228); s.lineTo(120, -300); s.stroke(); s.lineWidth = 1.5; s.beginPath(); s.moveTo(620, -410); s.lineTo(302, -338); s.moveTo(620, -410); s.lineTo(965, -152); s.stroke();
    s.fillStyle = '#ff5a3c'; s.beginPath(); s.arc(620, -412, 6, 0, 7); s.fill(); s.fillStyle = '#fffbe8'; s.beginPath(); s.roundRect(694, -346, 26, 20, 6); s.fill(); s.restore();
  }
  function frame(t) {
    const nose = ship * 0.16 + at * (W * 1.02 + ship * 0.1), X = still ? W * 0.98 : nose, lx = X - ship * 0.29, ly = line - ship * 0.336, up = -0.95, down = 0.12, reach = W * (phone ? 1.2 : 0.74);
    s.setTransform(d, 0, 0, d, 0, 0); const sky = s.createLinearGradient(0, 0, 0, line); sky.addColorStop(0, '#050a1c'); sky.addColorStop(0.72, '#0d1b46'); sky.addColorStop(1, '#223a78'); s.fillStyle = sky; s.fillRect(0, 0, W, line);
    for (const [a, b, k, r] of stars) { s.globalAlpha = k * (still ? 1 : 0.75 + 0.25 * Math.sin(t / 700 + a * 90)); s.fillStyle = '#dfe8ff'; s.fillRect(a * W, b * line * 0.9, r * 1.5, r * 1.5); } s.globalAlpha = 1;
    s.fillStyle = '#0a1433'; s.beginPath(); s.moveTo(0, line); for (let i = 0; i <= 40; i++) s.lineTo((i / 40) * W, line - H * (0.018 + 0.02 * Math.sin(i * 0.7) * Math.sin(i * 0.23 + 1) + 0.012 * Math.sin(i * 1.9))); s.lineTo(W, line); s.fill();
    put(s, '#13225a', '#31478f');
    // the light, kept only where the letters are
    l.setTransform(d, 0, 0, d, 0, 0); l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, W, H); const beam = l.createRadialGradient(lx, ly, 0, lx, ly, reach); beam.addColorStop(0, '#fffdf2'); beam.addColorStop(0.3, '#ffe7ab'); beam.addColorStop(0.75, '#ffb64a66'); beam.addColorStop(1, '#ffb64a00');
    l.fillStyle = beam; l.beginPath(); l.moveTo(lx, ly); l.arc(lx, ly, reach, up, down); l.closePath(); l.fill();
    for (const o of letters) { const hit = still || X > o.x + o.w * 0.55; o.on += ((hit ? 1 : 0) - o.on) * (still ? 1 : 0.085); if (o.on < 0.01) continue; l.globalAlpha = Math.min(1, o.on); const top = o.y - o.size * 0.72 * o.sy, g = l.createLinearGradient(0, top, 0, o.y); g.addColorStop(0, '#ffe6b0'); g.addColorStop(0.55, '#ffb14a'); g.addColorStop(1, '#ff7a2a'); l.fillStyle = g; l.fillRect(o.x - 1, top - 10, o.w + 2, o.y - top + 20); } l.globalAlpha = 1;
    l.globalCompositeOperation = 'destination-in'; l.setTransform(1, 0, 0, 1, 0, 0); l.drawImage(M, 0, 0);
    s.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, Q.width, Q.height); q.drawImage(L, 0, 0, Q.width, Q.height); s.globalCompositeOperation = 'lighter'; s.globalAlpha = 0.17; for (const [a, b] of [[0, 0], [-15, 0], [15, 0], [0, -15], [0, 15]]) s.drawImage(Q, a * d, b * d, W * d, H * d); s.globalCompositeOperation = 'source-over'; s.globalAlpha = 1; s.drawImage(L, 0, 0); s.setTransform(d, 0, 0, d, 0, 0);
    s.globalCompositeOperation = 'lighter'; const air = s.createRadialGradient(lx, ly, 0, lx, ly, reach); air.addColorStop(0, '#fff0c8aa'); air.addColorStop(0.25, '#ffe1a040'); air.addColorStop(1, '#ffcf7a00'); s.fillStyle = air; s.beginPath(); s.moveTo(lx, ly); s.arc(lx, ly, reach, up, down * 0.4); s.closePath(); s.fill();
    const glow = s.createRadialGradient(X - ship * 0.52, line - ship * 0.16, ship * 0.06, X - ship * 0.52, line - ship * 0.16, ship * 0.62); glow.addColorStop(0, '#ffb85a55'); glow.addColorStop(1, '#ffb85a00'); s.fillStyle = glow; s.fillRect(X - ship * 1.3, 0, ship * 1.6, line); s.globalCompositeOperation = 'source-over';
    hull(X, t);
    s.globalCompositeOperation = 'lighter'; const flare = s.createRadialGradient(lx, ly, 0, lx, ly, ship * 0.17); flare.addColorStop(0, '#ffffff'); flare.addColorStop(0.16, '#fff1c8cc'); flare.addColorStop(0.4, '#ffdc8e44'); flare.addColorStop(1, '#ffdc8e00'); s.fillStyle = flare; s.fillRect(lx - ship * 0.2, ly - ship * 0.2, ship * 0.4, ship * 0.4); s.globalCompositeOperation = 'source-over';
    // the sea: the same picture, upside down, in strips that slip
    s.fillStyle = '#060c20'; s.fillRect(0, line, W, H - line); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(S, 0, 0); const N = 46, deep = H - line; c.save(); c.beginPath(); c.rect(0, line * d, W * d, deep * d); c.clip();
    for (let i = 0; i < N; i++) { const k = i / N, h = deep / N + 1, from = (line * 0.9) / N, sway = still ? Math.sin(i * 1.9) * (1 + i * 0.16) : Math.sin(i * 1.25 + t / 520) * (1 + i * 0.42) + Math.sin(i * 0.41 - t / 900) * (2 + i * 0.3); c.globalAlpha = 0.78 * (1 - k * 0.72); c.drawImage(S, 0, (line - (i + 1) * from) * d, W * d, from * d, sway * d, (line + k * deep) * d, W * d, h * d); }
    c.restore(); c.setTransform(d, 0, 0, d, 0, 0); c.globalAlpha = 1;
    // foam at the bow and behind her
    c.strokeStyle = '#cfe0ff'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.globalAlpha = 0.5 - i * 0.09; c.beginPath(); c.moveTo(X - ship * 0.1 - i * 9, line + 5 + i * 5); c.quadraticCurveTo(X - ship * (0.5 + i * 0.05), line + 11 + i * 6, X - ship * (1.02 + i * 0.16), line + 7 + i * 7); c.stroke(); } c.globalAlpha = 1;
    sail.classList.toggle('is-on', still || at > 0.86);
  }
  const step = (t) => { raf = 0; if (!on) return; const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t; const r = run.getBoundingClientRect(), goal = clamp(-r.top / Math.max(1, r.height - innerHeight)); at += (goal - at) * (1 - Math.exp(-dt * 5)); frame(t); raf = requestAnimationFrame(step); };
  fit(); run.classList.add('is-drawn'); addEventListener('resize', () => { fit(); still && frame(0); });
  if (still) { frame(0); frame(0); return; }
  seen(run, (v) => { on = v; if (v && !raf) { last = 0; raf = requestAnimationFrame(step); } });
});
