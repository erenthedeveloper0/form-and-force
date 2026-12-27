// SPDX-License-Identifier: MIT
// The field: straight lines, and what pushes them. Nothing in it is drawn. A word is there because it presses on the
// lines from behind: they bend over its edges and swell on it. The hand presses too, in the colour of force, and what
// it pushed comes to rest again.
//
//   const field = Field(canvas, { words: ['Form &', 'Force'], area: () => ({ x, y, w, h }), ink, ground, force });
//   field.arrive()        a force crosses the straight lines, and the words are what it leaves standing
//   field.words([...])    other words, pressed in the same way
//   field.zoom(0..1)      into one line, until it is the ground (the way into the next section)
//   field.stand()         finished, without moving (reduced motion)
//
// One triangle and one small texture. It draws only while something moves and while it is on screen. Field() returns
// null without WebGL 2, and the page's own words stand in its place.
(() => {
  const FRAGMENT = `#version 300 es
  precision highp float;
  uniform sampler2D form;
  uniform vec2 size, focus;
  uniform float ratio, pitch, lift, zoom, front, level;
  uniform vec4 hand;                 // x, y, how hard, how wide
  uniform vec2 drag;                 // the way the hand is going
  uniform vec4 rings[4];             // x, y, age in s, strength
  uniform vec3 ink, ground, force;
  out vec4 colour;
  void main() {
    vec2 at = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y) / ratio;
    vec2 p = focus + (at - focus) / zoom;
    vec2 shape = texture(form, p / size).rg;

    // What has passed: behind the front the words stand, in front of it the lines are still straight.
    float lean = p.x + (p.y - size.y * 0.5) * 0.22, wide = size.x * 0.11, run = front * (size.x + wide * 5.0) - wide * 2.5;
    float passed = smoothstep(run + wide * 0.35, run - wide * 0.9, lean);
    float wave = exp(-pow((lean - run) / (wide * 0.62), 2.0));
    float height = shape.r * passed, body = shape.g * passed;

    vec2 d = p - hand.xy;
    float along = dot(d, drag), r2 = max(dot(d, d) - along * along * 0.55, 0.0);
    float press = hand.z * exp(-r2 / (hand.w * hand.w));
    float push = height * lift + press * 46.0 + wave * pitch * 3.6, heat = abs(press) * 1.25 + wave;
    for (int i = 0; i < 4; i++) {
      if (rings[i].w <= 0.0) continue;
      float r = distance(p, rings[i].xy), far = r - rings[i].z * 620.0;
      float ring = rings[i].w * exp(-far * far / 5200.0) * exp(-rings[i].z * 2.3);
      push += ring * 26.0; heat += ring * 0.9;
    }
    push = mix(push, level * lift, smoothstep(6.0, 40.0, zoom));

    // The lines are the levels of the pushed field. They swell on the form, and on the side the light does not reach.
    float phase = (p.y + push) / pitch;
    float shade = dot(vec2(dFdx(height), -dFdy(height)), vec2(-0.55, 0.85)) * ratio * zoom;
    float thick = clamp(mix(0.13, 0.66, body) + shade * 5.0 * (1.0 - smoothstep(1.0, 3.0, zoom)) + min(heat, 1.0) * 0.16, 0.05, 0.86);
    float edge = max(fwidth(phase), 1e-5), off = abs(fract(phase) - 0.5);
    float line = 1.0 - smoothstep(thick * 0.5 - edge * 0.6, thick * 0.5 + edge * 0.6, off);
    colour = vec4(mix(ground, mix(ink, force, smoothstep(0.16, 0.5, heat)), line), 1.0);
  }`;
  const VERTEX = '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.0-1.0,0.0,1.0);}';
  // The font-stretch keywords a canvas understands, as the face's own widths.
  const WIDTHS = [['ultra-condensed', 50], ['extra-condensed', 62.5], ['condensed', 75], ['semi-condensed', 87.5], ['normal', 100], ['semi-expanded', 112.5], ['expanded', 125], ['extra-expanded', 150]];
  const rgb = (c) => { const m = /^#(..)(..)(..)$/.exec(c.trim()); return m ? m.slice(1).map((h) => parseInt(h, 16) / 255) : [0, 0, 0]; };
  const press = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - ((-2 * t + 2) ** 4) / 2);

  function blur(src, w, h, radius) {            // three passes of a running mean: close to a Gaussian, and the same in every browser
    let a = Float32Array.from(src), b = new Float32Array(a.length);
    const r = Math.max(1, Math.round(radius)), n = 2 * r + 1;
    for (let pass = 0; pass < 3; pass++) {
      for (let y = 0; y < h; y++) { let sum = 0; const o = y * w; for (let x = -r; x <= r; x++) sum += a[o + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { b[o + x] = sum / n; sum += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
      for (let x = 0; x < w; x++) { let sum = 0; for (let y = -r; y <= r; y++) sum += b[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { a[y * w + x] = sum / n; sum += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x]; } }
    }
    return a;
  }

  window.Field = function Field(canvas, options) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return null;
    const make = (type, source) => { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); return s; };
    const program = gl.createProgram();
    gl.attachShader(program, make(gl.VERTEX_SHADER, VERTEX)); gl.attachShader(program, make(gl.FRAGMENT_SHADER, FRAGMENT)); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const at = {}; for (const n of ['size', 'focus', 'ratio', 'pitch', 'lift', 'zoom', 'front', 'level', 'hand', 'drag', 'rings', 'ink', 'ground', 'force']) at[n] = gl.getUniformLocation(program, n);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

    const o = { pitch: 11, weight: 760, family: 'Anybody', ...options };
    let W = 1, H = 1, ratio = 1, pitch = o.pitch, lift = 1, words = null, plate = null, focus = [0, 0], level = 1, zoom = 1, front = -0.2;
    let raf = 0, last = 0, seen = false, dead = false, arriving = null;
    const hand = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, hard: 0, want: 0, down: false, dx: 0, dy: 0 }, rings = [];

    // The words, pressed into a plate: how far each point is pushed (soft), and where the form is (firm).
    function press_in() {
      const scale = W < 700 ? 1.4 : Math.min(0.75, 1000 / W), w = Math.max(2, Math.round(W * scale)), h = Math.max(2, Math.round(H * scale)), k = w / W;
      const sheet = document.createElement('canvas'); sheet.width = w; sheet.height = h;
      const x = sheet.getContext('2d', { willReadFrequently: true }), area = o.area ? o.area(W, H) : { x: 0, y: 0, w: W, h: H };
      const rows = (words || (typeof o.words === 'function' ? o.words(W, H) : o.words)).filter((t) => t.trim()), gap = rows.length > 1 ? area.h * 0.055 : 0, tall = (area.h - gap * (rows.length - 1)) / Math.max(1, rows.length);
      x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
      rows.forEach((text, i) => {
        const caps = text.toUpperCase(); let best = null;
        for (const [name, width] of WIDTHS) { x.font = `${o.weight} ${name} 200px ${o.family}`; const m = x.measureText(caps), inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, inkH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, squeeze = (area.w / inkW) / (tall / inkH), off = Math.abs(Math.log(squeeze)); if (inkW && (!best || off < best.off)) best = { name, m, inkW, inkH, off, width }; }
        if (!best) return;
        const sy = tall / best.inkH, sx = Math.min(area.w / best.inkW, sy * (o.stretch || 1.7));      // a short word stays a word: it is not pulled wider than the face can bear
        x.font = `${o.weight} ${best.name} 200px ${o.family}`;
        x.setTransform(k * sx, 0, 0, k * sy, k * (area.x + best.m.actualBoundingBoxLeft * sx), k * (area.y + i * (tall + gap) + best.m.actualBoundingBoxAscent * sy));
        x.fillText(caps, 0, 0);
      });
      const px = x.getImageData(0, 0, w, h).data, mask = new Float32Array(w * h); for (let i = 0; i < mask.length; i++) mask[i] = px[i * 4 + 3];
      const softness = Math.max(2, Math.round(Math.min(pitch * 0.62, tall * 0.036, (area.w / Math.max(1, ...rows.map((t) => t.length))) * 0.05) * k)), soft = blur(mask, w, h, softness), firm = blur(mask, w, h, 1), out = new Uint8Array(w * h * 2);
      for (let i = 0; i < mask.length; i++) { out[i * 2] = soft[i]; out[i * 2 + 1] = firm[i]; }
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, w, h, 0, gl.RG, gl.UNSIGNED_BYTE, out);
      lift = 0.86 * 2.5 * (softness / k) * 1.0 * Math.sqrt(1 + 1 / softness);      // an edge this soft bears this much push: any more and a line would fold over itself
      plate = { w, h, k, soft };
      aim();
    }
    // The line one goes into: the middle of the broadest piece of form near the middle of the screen.
    function aim() {
      const { w, h, k, soft } = plate; let best = -1, bx = w / 2, by = h / 2;
      const deep = blur(soft, w, h, Math.min(w, h) * 0.03);
      for (let y = Math.round(h * 0.25); y < h * 0.8; y += 3) for (let x = Math.round(w * 0.25); x < w * 0.75; x += 3) { const v = deep[y * w + x] - Math.hypot(x / w - 0.5, y / h - 0.5) * 60; if (v > best) { best = v; bx = x; by = y; } }
      level = soft[by * w + bx] / 255;
      const y = by / k; focus = [bx / k, (Math.floor((y + level * lift) / pitch) + 0.5) * pitch - level * lift];
    }
    function draw() {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at.size, W, H); gl.uniform2f(at.focus, focus[0], focus[1]); gl.uniform1f(at.ratio, ratio); gl.uniform1f(at.pitch, pitch); gl.uniform1f(at.lift, lift);
      gl.uniform1f(at.zoom, zoom); gl.uniform1f(at.front, front); gl.uniform1f(at.level, level);
      gl.uniform4f(at.hand, hand.x, hand.y, hand.hard, Math.min(140, W * 0.22)); gl.uniform2f(at.drag, hand.dx, hand.dy);
      const r = new Float32Array(16); rings.forEach((g, i) => r.set([g.x, g.y, g.age, g.hard], i * 4)); gl.uniform4fv(at.rings, r);
      gl.uniform3fv(at.ink, rgb(o.ink)); gl.uniform3fv(at.ground, rgb(o.ground)); gl.uniform3fv(at.force, rgb(o.force));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function step(now) {
      raf = 0; if (dead) return;
      const dt = Math.min(0.033, last ? (now - last) / 1000 : 0.016); last = now;
      let moving = false;
      if (arriving) { arriving.t += dt / arriving.seconds; const t = Math.min(1, arriving.t); front = arriving.from + (1.12 - arriving.from) * (0.35 * t + 0.65 * press(t)); if (t < 1) moving = true; else { arriving.done(); arriving = null; } }
      hand.vx += ((hand.tx - hand.x) * 150 - hand.vx * 19) * dt; hand.vy += ((hand.ty - hand.y) * 150 - hand.vy * 19) * dt; hand.x += hand.vx * dt; hand.y += hand.vy * dt;
      hand.hard += (hand.want * (hand.down ? -1.5 : 1) - hand.hard) * Math.min(1, dt * (hand.want ? 9 : 4.5));
      const speed = Math.hypot(hand.vx, hand.vy), pull = Math.min(1, speed / 900); hand.dx = speed > 1 ? (hand.vx / speed) * pull : 0; hand.dy = speed > 1 ? (hand.vy / speed) * pull : 0;
      if (Math.abs(hand.want * (hand.down ? -1.5 : 1) - hand.hard) > 0.004 || speed > 2) moving = true;
      for (const g of rings) g.age += dt; while (rings.length && rings[0].age > 2.2) rings.shift(); if (rings.length) moving = true;
      draw(); if (moving && seen) go(); else last = 0;
    }
    const go = () => { if (!raf && !dead) raf = requestAnimationFrame(step); };
    const size = () => {
      const box = canvas.getBoundingClientRect(), w = Math.round(box.width), h = Math.round(box.height); if (!w || !h || (w === W && h === H)) return;
      W = w; H = h; ratio = Math.min(devicePixelRatio || 1, 2); pitch = Math.max(5.5, Math.min(o.pitch, 5.5 + (W - 390) * 0.0075)); canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); press_in(); go();
    };
    const place = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const ring = (x, y, hard = 1) => { rings.push({ x, y, age: 0, hard }); if (rings.length > 4) rings.shift(); go(); };
    const host = o.host || canvas, still = matchMedia('(prefers-reduced-motion: reduce)');
    const onMove = (e) => { if (still.matches) return; const [x, y] = place(e); if (!hand.want && Math.abs(hand.hard) < 0.05) { hand.x = x; hand.y = y; hand.vx = hand.vy = 0; } hand.tx = x; hand.ty = y; hand.want = 1; go(); };
    const onOut = () => { hand.want = 0; hand.down = false; go(); };
    const onDown = (e) => { if (still.matches) return; onMove(e); hand.down = true; };
    const onUp = (e) => { if (!hand.down) return; hand.down = false; const [x, y] = place(e); ring(x, y); if (e.pointerType !== 'mouse') hand.want = 0; go(); };
    for (const [type, f] of [['pointermove', onMove], ['pointerleave', onOut], ['pointercancel', onOut], ['pointerdown', onDown], ['pointerup', onUp]]) host.addEventListener(type, f, { passive: true });
    const watch = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen) go(); }); watch.observe(canvas);
    const resize = new ResizeObserver(size); resize.observe(canvas); size();
    canvas.addEventListener('webglcontextlost', () => { dead = true; o.lost?.(); });
    return {
      arrive(seconds = 2.1) { return new Promise((done) => { arriving = { t: 0, seconds, from: -0.1, done }; front = -0.1; go(); }); },
      stand() { arriving = null; front = 1.2; go(); },
      words(next) { words = next; press_in(); go(); },
      colours(next) { Object.assign(o, next); go(); },
      zoom(t) { const z = Math.exp(Math.min(1, Math.max(0, t)) * Math.log(H / (pitch * 0.66) * 2.6)); if (z !== zoom) { zoom = z; if (z > 1.02) { hand.want = 0; } go(); } },
      ring, draw: go,
      destroy() { dead = true; cancelAnimationFrame(raf); watch.disconnect(); resize.disconnect(); for (const [type, f] of [['pointermove', onMove], ['pointerleave', onOut], ['pointercancel', onOut], ['pointerdown', onDown], ['pointerup', onUp]]) host.removeEventListener(type, f); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
    };
  };
})();
