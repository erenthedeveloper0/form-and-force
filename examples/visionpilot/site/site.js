(() => {
  const $ = (s, r = document) => r.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), out = (t) => 1 - (1 - t) ** 3;
  const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

  // ---- the road, drawn from wherever the camera is ------------------------------------------
  const scene = $('#scene'), stage = $('.stage', scene), name = $('#name');
  const strokeOf = (c) => (c.phone ? 28 : c.W * 0.052);
  const rowsOf = (c) => (c.phone ? [[18, 28], [10.2, 16.5], [5.2, 9.2]] : [[20, 31], [11, 18.5], [4.4, 10]]);
  function painter(el) {
    const svg = $('.plan', el), seen = $('.seen', el), cut = $('clipPath polygon', el), lanes = el.querySelectorAll('.lane polygon'), vee = $('.vee', el), road = $('.road', el);
    let c, words;
    return {
      size() { c = Road.setup(el.clientWidth, el.clientHeight); c.stroke = strokeOf(c); svg.setAttribute('viewBox', `0 0 ${c.W} ${c.H}`); words = [...road.children].map((w, i) => Road.lay(c, w, ...rowsOf(c)[i])); return c; },
      // e: from above (0) to the seat (1). grow: how far the V has opened. lane: how much of the road is there.
      draw(e, grow = 1, lane = 1) {
        const full = strokeOf(c), cap = c.letter * 0.865, D0 = cap / c.px, D = grow >= 1 ? 600 : D0 + (c.foot / c.px * 1.15 - D0) * grow, m = Road.camera(c, e), v = Road.sight(m, D);
        const pts = Road.points(v.seen);
        seen.setAttribute('points', pts); cut.setAttribute('points', pts); seen.style.opacity = span(grow, 0, 0.4);
        vee.setAttribute('points', v.stroke); vee.setAttribute('stroke-width', (c.letter * 0.2 + (full - c.letter * 0.2) * Math.min(1, grow * 1.6)).toFixed(1));
        const reach = lane >= 1 ? 9000 : 0.2 + lane * 22;
        lanes[0].setAttribute('points', Road.edge(m, -1, 0.2, reach)); lanes[1].setAttribute('points', Road.edge(m, 1, 0.2, reach));
        road.style.clipPath = `polygon(${v.seen.map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})`;
        words.forEach((w, i) => { const k = out(span(lane, 0.1 + (2 - i) * 0.12, 0.65 + (2 - i) * 0.12)); w.ahead = (1 - k) * 9; w.el.style.opacity = span(k, 0, 0.5); w.el.style.transform = Road.matrix(m, w); });
      },
    };
  }
  // The name stands beside the point of the V, so the giant letter is still its first one.
  function letter(c) { const T = strokeOf(c), x = c.cx + T * 0.95; c.letter = (c.phone ? c.W - x - 16 : c.W * 0.96 - x) / 4.05; return { x, y: c.foot + T * 0.6 - c.letter * 0.93, size: c.letter }; }
  const main = painter(stage);
  let c, e = 0, grow = 0, lane = 0, seatPaint = null;
  const setScene = () => {
    c = main.size(); const at = letter(c);
    name.style.fontSize = `${at.size}px`; name.style.left = `${at.x}px`; name.style.top = `${at.y}px`;
    // The sentence beside the V begins where its stroke has gone by, at the height of the first line.
    const more = $('.above-more', stage); more.style.cssText = '';
    if (innerWidth > 800 && !still.matches) { const right = parseFloat(getComputedStyle(more).right); for (let i = 0; i < 4; i++) { const edge = c.cx + (c.foot - more.offsetTop + 12) * Math.tan(c.hf) + strokeOf(c) / 2 / Math.cos(c.hf) + 28; more.style.width = 'auto'; more.style.left = `${Math.max(edge, c.W - right - 384).toFixed(0)}px`; } }
    stage.classList.add('is-set');
  };
  const above = $('#above'), seat = $('#seat'), show = (el, k, y) => { el.style.opacity = k; el.style.transform = k < 1 ? `translateY(${((1 - k) * y).toFixed(1)}px)` : ''; el.style.pointerEvents = k > 0.5 ? '' : 'none'; };
  const paint = () => { main.draw(ease(e), grow, lane); show(above, 1 - span(e, 0.06, 0.24), 30); show(name, 1 - span(e, 0.04, 0.26), 60); show(seat, span(e, 0.8, 0.97), -24); $('#take').tabIndex = e < 0.5 ? 0 : -1; $('#leave').tabIndex = e < 0.5 ? -1 : 0; };
  const wanted = () => { const r = scene.getBoundingClientRect(), run = r.height - innerHeight; return run > 0 ? span(-r.top / run, 0.08, 0.8) : 0; };
  const goTo = (p) => { const r = scene.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * p, behavior: still.matches ? 'auto' : 'smooth' }); };

  // ---- one clock for everything that moves; it stops when nothing does ----------------------
  const jobs = new Set(); let raf = 0, last = 0;
  const tick = (t) => { const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t; for (const j of [...jobs]) if (!j(dt)) jobs.delete(j); raf = jobs.size && !document.hidden ? requestAnimationFrame(tick) : 0; };
  const run = (j) => { jobs.add(j); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && jobs.size && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } });

  let opened = 0;
  const opening = (dt) => { opened += dt; grow = ease(span(opened, 0.45, 1.65)); lane = span(opened, 1.45, 2.5); if (opened > 1.1) stage.classList.add('is-told'); paint(); return opened < 2.5; };
  const skipOpening = () => { jobs.delete(opening); grow = lane = 1; stage.classList.add('is-told'); };
  // The view is heavy: it follows the scroll with a little delay and stops where the scroll stops.
  const follow = (dt) => { const w = wanted(); if (opened < 2.5 && w > 0.01) { skipOpening(); opened = 9; } e += (w - e) * (1 - Math.exp(-dt * 9)); const done = Math.abs(w - e) < 0.0005; if (done) e = w; if (!jobs.has(opening)) paint(); return !done; };

  // ---- the point ---------------------------------------------------------------------------
  const pic = $('#picture'), psvg = $('svg', pic), point = $('#point'), edges = pic.querySelectorAll('.edge'), deg = $('#deg'), wheel = $('#wheel'), state = $('#state');
  let pc, pm, psi = 0, held = false, speed = 0, wait = 0, saidAt = '', RAD = Math.PI / 180, MAX = 14 * RAD;
  const sizePic = () => { pc = Road.setup(pic.clientWidth, pic.clientHeight); pc.horizon = pc.H * 0.38; pc.hf = 28 * RAD; pc.f = pc.W / 2 / Math.tan(pc.hf); pc.a1 = Math.atan((pc.cy - pc.horizon) / pc.f); pc.seat = 1.3; pc.lane = pc.phone || pc.W < 620 ? 2.6 : 3; pc.px = 1; pc.h0 = pc.f; pm = Road.camera(pc, 1); psvg.setAttribute('viewBox', `0 0 ${pc.W} ${pc.H}`); const l = $('.ahead', pic); l.setAttribute('x1', pc.cx); l.setAttribute('x2', pc.cx); l.setAttribute('y2', pc.H); };
  const look = () => {
    edges[0].setAttribute('points', Road.turned(pm, -1, psi)); edges[1].setAttribute('points', Road.turned(pm, 1, psi));
    const x = pc.cx - pc.f * Math.tan(psi), d = Math.round(psi / RAD), side = d > 0 ? ['right', 'left'] : ['left', 'right'];
    point.style.left = `${x}px`; point.style.top = `${pc.horizon}px`; deg.textContent = Math.abs(d); wheel.setAttribute('transform', `rotate(${(-psi / RAD * 9 * Math.min(1, Math.abs(psi / RAD))).toFixed(1)})`);
    const text = d ? `The vehicle points ${Math.abs(d)}° to the ${side[0]} of its lane. ${held ? 'Let go, and it steers' : 'It steers'} ${side[1]}.` : 'The point is straight ahead. Nothing to correct.';
    if (text !== saidAt) { saidAt = text; state.textContent = text; point.setAttribute('aria-valuenow', -d); point.setAttribute('aria-valuetext', d ? `${Math.abs(d)} degrees to the ${side[1]} of straight ahead` : 'straight ahead'); }
  };
  // Let go, and it is steered back: no overshoot.
  const steer = (dt) => { if (held) return false; if (wait > 0) { wait -= dt; return true; } if (still.matches) { psi = 0; speed = 0; look(); return false; } const k = 12, a = -k * psi - 2 * Math.sqrt(k) * speed; speed += a * dt; psi += speed * dt; const done = Math.abs(psi) < 0.002 && Math.abs(speed) < 0.004; if (done) { psi = 0; speed = 0; } look(); return !done; };
  const pull = (x) => { psi = clamp(Math.atan((pc.cx - (x - pic.getBoundingClientRect().left)) / pc.f), -MAX, MAX); speed = 0; look(); };
  pic.addEventListener('pointerdown', (ev) => { if (ev.button) return; held = true; wait = 0; pic.setPointerCapture(ev.pointerId); pull(ev.clientX); });
  pic.addEventListener('pointermove', (ev) => { if (held) pull(ev.clientX); });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) pic.addEventListener(k, () => { if (!held) return; held = false; wait = still.matches ? 1.4 : 0; look(); run(steer); });
  point.addEventListener('keydown', (ev) => { const step = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1, Home: 28, End: -28 }[ev.key]; if (!step) return; ev.preventDefault(); psi = clamp(psi + step * RAD, -MAX, MAX); speed = 0; wait = 1.4; look(); run(steer); });

  // ---- low sun -------------------------------------------------------------------------------
  const blind = $('#blind'), bstage = $('.blind-stage'), bsvg = $('.plan', bstage), sun = $('#sun'), hand = $('#hand'), bl = bstage.querySelectorAll('.lane polygon'); let bc, glare = 0, clear = 0;
  const sizeBlind = () => { bc = Road.setup(bstage.clientWidth, bsvg.clientHeight || bstage.clientHeight); const m = Road.camera(bc, 1); bsvg.setAttribute('viewBox', `0 0 ${bc.W} ${bc.H}`); const r = $('.seen', bstage); r.setAttribute('width', bc.W); r.setAttribute('height', bc.H); bl[0].setAttribute('points', Road.edge(m, -1)); bl[1].setAttribute('points', Road.edge(m, 1)); sun.setAttribute('cx', bc.cx); sun.setAttribute('cy', bc.horizon); clear = stillSun(); };
  // The still: where the words stand on the road, the sun has to cover the lines under them.
  const stillSun = () => { const was = hand.style.transform; hand.style.transform = ''; const b = bstage.getBoundingClientRect(), words = [...hand.querySelectorAll('li, p')].map((n) => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); }).filter((r) => r.top - b.top < bc.H); const r = Math.round(Math.max(bc.W * 0.3, ...words.map((r) => Math.hypot(r.right - b.left - bc.cx, r.bottom - b.top - bc.horizon) + 24))); hand.style.transform = was; return r; };
  const shine = () => { const far = Math.hypot(bc.W / 2, bc.H - bc.horizon) + 10, r0 = Math.min(bc.W, bc.H) * 0.07;
    if (still.matches) { sun.setAttribute('r', clear); show(hand, 1); return; } const r = r0 + (Math.max(far, clear + 90) - r0) * glare * glare; sun.setAttribute('r', r.toFixed(1)); show(hand, span(r, clear, clear + 70), 0); };
  const glareAt = () => { const r = blind.getBoundingClientRect(), run = r.height - innerHeight; return run > 0 ? span(-r.top / run, 0.05, 0.75) : 1; };
  const dazzle = (dt) => { const w = glareAt(); glare += (w - glare) * (1 - Math.exp(-dt * 9)); const done = Math.abs(w - glare) < 0.001; if (done) glare = w; shine(); return !done; };

  // ---- putting it together ---------------------------------------------------------------------
  const near = new Set(), bar = $('#bar');
  const io = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) near.add(x.target); else near.delete(x.target); if (x.target === pic && x.isIntersecting && !pic.dataset.shown && !still.matches) { pic.dataset.shown = 1; psi = -9 * RAD; wait = 0.7; look(); run(steer); } if (x.isIntersecting && x.target !== pic) onScroll(); }), { threshold: [0, 0.4] });   // a jump scrolls before this is told
  const onScroll = () => { if (!bc) return; /* not measured yet: arrange() calls this again */ bar.classList.toggle('is-on', scene.getBoundingClientRect().bottom < 60); if (still.matches) return; if (near.has(scene)) run(follow); if (near.has(blind)) run(dazzle); };
  function arrange() {
    setScene(); sizePic(); sizeBlind();
    let two = $('.stage.is-seat', scene);
    if (still.matches) {
      scene.classList.add('is-still'); blind.classList.add('is-still'); skipOpening(); setScene();
      if (!two) { two = stage.cloneNode(true); two.classList.add('is-seat'); two.removeAttribute('data-beat'); two.querySelectorAll('[id]').forEach((n) => { if (n.id !== 'sight') n.removeAttribute('id'); }); two.querySelector('clipPath').id = 'sight2'; two.querySelector('.lane').setAttribute('clip-path', 'url(#sight2)'); for (const s of ['.name', '.above']) $(s, two).remove(); $('.seat', two).removeAttribute('style'); $('.seat', two).append($('.what', stage).cloneNode(true)); scene.append(two); seatPaint = painter(two); }
      const c2 = seatPaint.size(); c2.letter = 10; seatPaint.draw(1);
      e = 0; paint(); seat.style.display = 'none'; shine(); psi = -6 * RAD; look();
    } else {
      scene.classList.remove('is-still'); blind.classList.remove('is-still'); seat.style.display = ''; if (two) { two.remove(); seatPaint = null; }
      setScene(); e = wanted(); glare = glareAt(); paint(); look(); shine();
    }
    onScroll();
  }
  $('#take').addEventListener('click', () => { goTo(0.86); }); $('#leave').addEventListener('click', () => { goTo(0); });
  addEventListener('scroll', onScroll, { passive: true });
  let late = 0; addEventListener('resize', () => { clearTimeout(late); late = setTimeout(arrange, 80); }); still.addEventListener('change', arrange);
  for (const el of [scene, blind, pic]) io.observe(el);
  Promise.race([document.fonts.load('400 200px Anton').then(() => document.fonts.ready), new Promise((r) => setTimeout(r, 1200))]).then(() => {
    arrange();
    if (still.matches) return;
    if (wanted() > 0.01 || sessionStorage.getItem('vp-seen')) { skipOpening(); opened = 9; paint(); } else run(opening);
    try { sessionStorage.setItem('vp-seen', '1'); } catch { /* private window */ }
  });

  // ---- the form -------------------------------------------------------------------------------
  const form = $('#form'), need = { from: 'Say where the route starts.', to: 'Say where the route ends.', name: 'Tell us your name.', email: 'Give an email address we can answer, like name@company.com.' };
  const check = (f) => { const bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value)); f.toggleAttribute('aria-invalid', bad); if (bad) f.setAttribute('aria-invalid', 'true'); $(`#${f.getAttribute('aria-describedby')}`).textContent = bad ? need[f.name] : ''; return !bad; };
  form.addEventListener('input', (ev) => { if (ev.target.getAttribute('aria-invalid')) check(ev.target); });
  form.addEventListener('submit', (ev) => { ev.preventDefault(); const bad = [...form.querySelectorAll('input')].filter((f) => !check(f)); if (bad.length) { bad[0].focus(); $('#sent').textContent = ''; return; } $('#sent').textContent = 'This is a sample page, so nothing was sent. The form is ready to be connected to VisionPilot.'; });
})();
