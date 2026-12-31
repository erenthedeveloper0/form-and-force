// And Then. Every stone on the page is one of these: two plates glued together, the front in the colour of the floor, the back
// in a colour of its own. So whatever stands is only there, and whatever has fallen can be seen.
(async () => {
  const $ = (s, at = document) => at.querySelector(s), $$ = (s, at = document) => [...at.querySelectorAll(s)];
  const canvas = $('canvas'), still = matchMedia('(prefers-reduced-motion:reduce)').matches, narrow = innerWidth <= 760, told = $('#told');
  let T; try { T = await import('https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js'); if (!document.createElement('canvas').getContext('webgl2')) throw 0; } catch { document.documentElement.className = 'plain'; return; }   // the page is complete without them
  await Promise.all([document.fonts.load('40px Paytone'), document.fonts.load('500 20px Golos')]);

  const FLOOR = '#d42e10', OX = '#4d0805', STANDS = '#ee3f1a', PINK = '#ffd0dc', GREEN = '#0c5638', CREAM = '#fff4ea', YELLOW = '#ffc02e', ROSE = '#ff8fae';
  const H = 1.9, W = 0.88, D = 0.26, P = 1, UP = 47 * Math.PI / 180, FOV = 22, FIT = narrow ? 48 : 62;   // a stone; the eye; how many columns the screen is wide
  const R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = T.NoToneMapping;
  const scene = new T.Scene(), eye = new T.PerspectiveCamera(FOV, 1, 1, 900);

  // ---- light: a low sun from the left and a big soft window above it
  { const room = new T.Scene(), sheet = (x, y, z, w, h, v) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v, v), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    room.background = new T.Color(0.74, 0.72, 0.72); sheet(-6, 9, 3, 7, 5, 5); sheet(9, 4, -4, 3, 9, 2); sheet(0, 3, 10, 12, 2, 1.4);
    const under = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshBasicMaterial({ color: new T.Color(FLOOR).multiplyScalar(0.7) })); under.rotation.x = -Math.PI / 2; under.position.y = -2; room.add(under);
    scene.environment = new T.PMREMGenerator(R).fromScene(room, 0.03).texture; scene.environmentIntensity = 0.72; }
  const sun = new T.DirectionalLight('#fff3e2', 2.75), from = new T.Vector3(-42, 40, 21); sun.castShadow = true;
  { const s = sun.shadow, c = s.camera; s.mapSize.setScalar(narrow ? 2048 : 4096); c.left = -46; c.right = 46; c.top = 40; c.bottom = -40; c.near = 1; c.far = 170; s.bias = -0.0004; s.normalBias = 0.03; s.radius = 2.5; } scene.add(sun, sun.target);
  const floor = new T.Mesh(new T.PlaneGeometry(260, 200), new T.ShadowMaterial({ color: '#3c0504', opacity: 0.55 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // ---- a stone. Its origin is the edge it falls over; it falls towards +z.
  const shape = (w, h, d, b = 0.035) => { const s = new T.Shape(), x = w / 2 - b; s.moveTo(-x, b); s.lineTo(x, b); s.lineTo(x, h - b); s.lineTo(-x, h - b); return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: narrow ? 1 : 2 }).translate(0, 0, b - d); };
  function paint({ w = W, h = H, d = D, p = P, front = null, back = null, turned = false } = {}) {
    const m = new T.MeshStandardMaterial({ roughness: 0.52 }), f = (v) => v.toFixed(4);
    m.onBeforeCompile = (s) => {
      if (back) { s.uniforms.tF = { value: front }; s.uniforms.tB = { value: back }; }
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aF, aB; attribute float aT, aD; varying vec3 vF, vB, vP; varying float vT, vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = aF; vB = aB; vT = aT; vD = aD; vP = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vF, vB, vP; varying float vT, vD;${back ? 'uniform sampler2D tF, tB;' : ''}`).replace('#include <color_fragment>', `
        float deep = -vP.z / ${f(d)}, y = vP.y / ${f(h)}, x = vP.x / ${f(w)} + 0.5; vec3 c = mix(vF, vB, step(0.5, deep));
        ${back ? `if (deep < 0.1) c = texture2D(tF, vec2(x, y)).rgb; else if (deep > 0.9) c = texture2D(tB, ${turned ? 'vec2(1.0 - x, y)' : 'vec2(x, 1.0 - y)'}).rgb;` : ''}
        // between many stones little light comes down: dark at the foot of those that stand, and under the edge of the next one that lies
        float seen = ${f(Math.min(1, p / h))}, up = smoothstep(0.08, 0.9, y), lie = smoothstep(1.0 - seen - 0.06, 1.0 - seen + 0.24, y);
        diffuseColor.rgb = c * mix(1.0, mix(mix(0.5, 1.0, up), mix(0.5, 1.0, lie), smoothstep(0.5, 1.2, vT)), vD);`);
    }; m.customProgramCacheKey = () => [w, h, d, p, !!back, turned].join(); return m;
  }
  const shapes = shape(W, H, D), one = paint(), hue = (h) => new T.Color(h);
  class Stones {   // n of them in one drawing
    constructor(n, geo = shapes, mat = one) {
      const g = geo.clone(), a = (k, size) => { const v = new T.InstancedBufferAttribute(new Float32Array(n * size), size); g.setAttribute(k, v); return v; };
      this.n = n; this.F = a('aF', 3); this.B = a('aB', 3); this.T = a('aT', 1); this.D = a('aD', 1); this.D.array.fill(1);
      this.mesh = new T.InstancedMesh(g, mat, n); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; scene.add(this.mesh);
    }
    color(i, front, back) { const v = 0.97 + chance() * 0.06; for (const [A, c] of [[this.F, front], [this.B, back]]) if (c) { A.array[i * 3] = c.r * v; A.array[i * 3 + 1] = c.g * v; A.array[i * 3 + 2] = c.b * v; A.needsUpdate = true; } }
    put(i, x, z, yaw, tilt, s = 1, y = 0) { e.set(tilt, yaw, 0, 'YXZ'); q.setFromEuler(e); at.set(x, y, z); big.setScalar(s); this.mesh.setMatrixAt(i, m4.compose(at, q, big)); this.T.array[i] = tilt; }
    done() { this.mesh.instanceMatrix.needsUpdate = true; this.T.needsUpdate = true; }
  }
  const m4 = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion(), at = new T.Vector3(), big = new T.Vector3(); let seed = 11; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), FLAT = Math.PI / 2;

  // How far a stone can lean over when the next one leans by a: its upper edge lies against that one's back, or, if it is the
  // taller of the two, its front lies on that one's upper edge.
  const lean = (a, h = H, p = P, d = D, next = h) => {
    const s = (p * Math.cos(a) - d) / h, tip = s >= 1 ? FLAT : a + Math.asin(s);
    if (next >= h || (h * Math.sin(tip) - p) * Math.sin(a) + h * Math.cos(tip) * Math.cos(a) <= next) return Math.min(FLAT, tip);
    return Math.min(FLAT, Math.atan2(p + next * Math.sin(a) - d * Math.cos(a), next * Math.cos(a) + d * Math.sin(a)));
  };

  // ---- where the page is on the floor
  let vw, vh, k, dist, page = 0; const look = new T.Vector3(), ray = new T.Raycaster(), v2 = new T.Vector2(), v3 = new T.Vector3(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const zOf = (y) => y / (k * Math.sin(UP));                    // a height on the page, as a place on the floor
  const aim = (y) => { look.set(0, 0, zOf(y + vh / 2)); eye.position.set(0, Math.sin(UP) * dist, look.z + Math.cos(UP) * dist); eye.lookAt(look); eye.updateMatrixWorld(); };
  const floorAt = (x, y) => { ray.setFromCamera(v2.set((x / vw) * 2 - 1, 1 - (y / vh) * 2), eye); return ray.ray.intersectPlane(plane, new T.Vector3()); };
  const topOf = (n) => n.getBoundingClientRect().top + scrollY;
  function frame() { vw = document.documentElement.clientWidth; vh = canvas.clientHeight; k = vw / FIT; dist = vh / (2 * k * Math.tan(FOV * Math.PI / 360)); eye.aspect = vw / vh; eye.updateProjectionMatrix(); R.setPixelRatio(Math.min(devicePixelRatio, fine)); R.setSize(vw, vh, false); aim(scrollY); }
  let fine = 2;

  // ---- a word in stones
  const slim = { I: 0.5, J: 0.8, L: 0.86, '1': 0.6, '!': 0.45, M: 1.3, W: 1.35, '-': 0.6 };
  function letters(word, cols, rows, mx, top, foot) {
    const K = 8, c = Object.assign(document.createElement('canvas'), { width: cols * K, height: rows * K }), x = c.getContext('2d', { willReadFrequently: true }), L = [...word], gap = L.length > 5 && narrow ? 1 : 2, all = L.reduce((n, l) => n + (slim[l] || 1), 0), unit = (cols - 2 * mx - gap * (L.length - 1)) / all; x.font = '400px Paytone'; let left = mx;
    for (const l of L) { const w = unit * (slim[l] || 1), m = x.measureText(l), mw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, mh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent; if (mw > 0) { x.save(); x.translate(Math.round(left) * K, top * K); x.scale((Math.round(left + w) - Math.round(left)) * K / mw, ((rows - top - foot) * K) / mh); x.fillText(l, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent); x.restore(); } left += w + gap; }
    const px = x.getImageData(0, 0, c.width, c.height).data, on = new Uint8Array(cols * rows);
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { let s = 0; for (let j = 1; j < K; j += 2) for (let i = 1; i < K; i += 2) s += px[((r * K + j) * c.width + q * K + i) * 4 + 3]; on[r * cols + q] = s > 2040 ? 1 : 0; } return on;
  }

  // ---- a field: columns of stones that fall towards the eye, each a little after its neighbour
  const cF = hue(STANDS), cO = hue('#3d0503');
  class Field {
    constructor(rows, { stands, lies, ground = PINK, ink = GREEN, fan = 0.017, start = 1, step = 0.036, mx = narrow ? 6 : 11, top = 4, foot = 4 }) {
      Object.assign(this, { rows, cols: FIT + (narrow ? 6 : 16), step, mx, top, foot, t: 0, v: 0, z: 0, start, fan }); this.set = new Stones(this.cols * rows); this.ground = hue(ground); this.ink = hue(ink);
      this.wob = Array.from({ length: this.cols * rows }, () => (chance() - 0.5) * 0.05); this.a = new Float32Array(rows); this.write(stands, lies);
      this.last = Math.max(this.wait(0), this.wait(this.cols - 1)) + rows * step + 6 * step; this.first = lean(0);
    }
    wait(c) { return Math.abs(c - this.start * (this.cols - 1)) * this.fan; }
    write(stands, lies) { for (const [w, side] of [[stands, 0], [lies, 1]]) if (w) { const on = letters(w, this.cols, this.rows, this.mx, this.top, this.foot); for (let i = 0; i < on.length; i++) if (side) this.set.color(i, null, on[i] ? this.ink : this.ground); else this.set.color(i, on[i] ? cO : cF, null); } }
    fall(t) { const { a, rows, step } = this, L = Math.floor(t / step); a.fill(0); if (t <= 0) return; let i;
      if (L < rows - 1) { const u = t / step - L; a[L] = this.first * (u + u * u) / 2; i = L - 1; } else { const u = Math.min(1, (t - (rows - 1) * step) / (step * 5)); a[rows - 1] = FLAT * u * u; i = rows - 2; }
      for (; i >= 0; i--) a[i] = lean(a[i + 1]); }
    pose() { const { cols, rows } = this; for (let c = 0; c < cols; c++) { this.fall(this.t - this.wait(c)); for (let r = 0; r < rows; r++) { const i = r * cols + c; this.set.put(i, (c - (cols - 1) / 2) * P, this.z + r * P, this.wob[i] * (1 - this.a[r] / 1.6), this.a[r]); } } this.set.done(); }
    go(v) { return new Promise((ok) => { this.v = v; this.ok = ok; if (still) this.t = v > 0 ? this.last : 0; wake(); }); }
    tick(dt) { if (!this.v) return false; this.t = clamp(this.t + dt * this.v, 0, this.last); if (this.t === (this.v > 0 ? this.last : 0)) { this.v = 0; this.ok?.(); } return true; }
  }

  // ---- a line: stones one after the other along a way, of any size. It is given how far the run has come, in stones.
  class Line {
    constructor(stones, set = new Stones(stones.length)) { this.s = stones; this.set = set; this.a = new Float32Array(stones.length); stones.forEach((s, i) => { s.h = H * (s.size || 1); s.d = D * (s.size || 1); s.p = i + 1 < stones.length ? Math.hypot(stones[i + 1].x - s.x, stones[i + 1].z - s.z) : 9; set.color(i, hue(s.front || STANDS), hue(s.back)); set.D.array[i] = s.close ?? 0.5; }); this.pose(0); }
    pose(f, tip = 0) { const { s, a } = this, n = s.length, L = Math.min(n - 1, Math.floor(f)); a.fill(0); let i = -1;
      if (f > 0) { const u = f - L; a[L] = L < n - 1 ? this.touch(L, 0) * (u + u * u) / 2 : FLAT * Math.min(1, u / 4) ** 2; i = L - 1; } for (; i >= 0; i--) a[i] = this.touch(i, a[i + 1]); if (tip) a[0] = Math.max(a[0], tip);
      s.forEach((o, i) => { if (!o.drawn) this.set.put(i, o.x, o.away ? -999 : o.z, o.yaw, a[i], o.size || 1, o.y || 0); else { o.drawn.put(0, o.x, o.z, o.yaw, a[i], o.size); o.drawn.done(); this.set.put(i, 0, -999, 0, 0, 0.001); } }); this.set.done(); }
    touch(i, a) { const o = this.s[i], n = this.s[i + 1]; return o.gone || n.gone ? FLAT : lean(a, o.h, o.p, n.d, n.h); }
  }
  const lettered = (w, h, ground, draw) => { const c = document.createElement('canvas'), s = 2048 / Math.max(w, h); c.width = w * s; c.height = h * s; const x = c.getContext('2d'); x.fillStyle = ground; x.fillRect(0, 0, c.width, c.height); draw(x, c.width, c.height, s); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = R.capabilities.getMaxAnisotropy(); return t; };

  document.documentElement.classList.add('live'); { const g = $('#gap .ground'); g.style.height = `${g.offsetHeight}px`; } frame();   // what is said there later must not move what lies below
  const list = [], add = (x) => (list.push(x), x); let awake = false, before = 0, moved = true;
  const wake = () => { if (!awake) { awake = true; before = performance.now(); requestAnimationFrame(tick); } };

  // ==== 1. You push once
  const open = $('#top'), push = $('#push'), say = $('#say'), saidFirst = say.textContent; push.setAttribute('aria-label', push.textContent); push.textContent = '';   // the word is on the stone
  const LIFT = H / Math.tan(UP), under = 92;   // the top of a stone is seen further up than its foot
  aim(0); const edge = floorAt(vw / 2, open.offsetHeight * (narrow ? 0.5 : vh > vw ? 0.74 : 0.655)).z, beyond = floorAt(vw / 2, 0).z - 1, rowsA = Math.ceil(edge - beyond);
  const first = add(new Field(rowsA, { stands: 'TODO', lies: 'DONE', start: 1, top: Math.round(floorAt(vw / 2, under).z + LIFT - beyond), foot: 4 })); first.z = edge - rowsA * P; first.pose(); first.from = -9; first.to = zOf(open.offsetHeight);
  const lane = (() => {   // from as large as a book down to the size of the others, and out at the right
    const at = narrow ? floorAt(vw * 0.15, $('#top .ground').offsetTop - 26) : floorAt(vw * 0.69, open.offsetHeight * 0.93), out = []; let x = at.x, z = at.z, s = narrow ? 9.6 : 5.6, turn = narrow ? 2.5 : 2.42; const calm = Math.PI / 2 + 0.02;
    while (x < FIT / 2 + 5 && out.length < 60) { out.push({ x, z, yaw: turn, size: s, back: PINK, front: FLOOR, close: 0.25 }); const next = Math.max(1, s * (narrow ? 0.8 : 0.84)), gap = (s + next) / 2 * 0.98; turn += (calm - turn) * 0.3; x += Math.sin(turn) * gap; z += Math.cos(turn) * gap; s = next; }
    const face = lettered(W, H, PINK, (c, w, h) => { c.fillStyle = GREEN; c.textAlign = 'center'; c.font = `${w * 0.37}px Paytone`; c.save(); c.scale(1, 1.3); c.fillText('Push', w / 2, h * 0.3); c.restore(); c.lineWidth = w * 0.07; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = GREEN; c.beginPath(); c.moveTo(w / 2, h * 0.78); c.lineTo(w / 2, h * 0.5); c.moveTo(w * 0.32, h * 0.62); c.lineTo(w / 2, h * 0.49); c.lineTo(w * 0.68, h * 0.62); c.stroke(); }), red = lettered(W, H, FLOOR, () => {});
    const it = new Stones(1, shapes, paint({ front: red, back: face, turned: true })); it.color(0, hue(FLOOR), hue(PINK)); it.D.array[0] = 0.25; out[0].drawn = it; return new Line(out);
  })();
  const start = add({ f: 0, v: 0, tip: 0, lean: 0, from: -9, to: first.to, pose() { lane.pose(this.f, this.tip); },
    tick(dt) { const was = this.tip; this.tip += (this.lean - this.tip) * Math.min(1, dt * 14); if (this.v) { const i = Math.min(lane.s.length - 1, Math.floor(this.f)); this.f = clamp(this.f + this.v * dt * (i < 1 ? 3.4 : (13 + 30 * Math.min(1, i / 9)) * (narrow ? 1.7 : 1)), 0, lane.s.length + 4); if (this.v > 0 && !this.passed && this.f > lane.s.length - 8) { this.passed = true; first.go(1).then(finished); } if (this.f === (this.v > 0 ? lane.s.length + 4 : 0)) this.v = 0; return true; } return Math.abs(was - this.tip) > 0.0005; } });
  let began = 0, state = 'up';
  function shove() { if (state !== 'up') return; state = 'falling'; began = performance.now(); start.lean = 0; start.passed = false; start.v = 1; if (still) { start.f = lane.s.length + 4; start.v = 0; start.passed = true; first.go(1).then(finished); start.pose(); moved = true; } push.disabled = true; wake(); }
  function finished() { state = 'down'; const n = first.set.n + lane.s.length, hours = Math.round((n * 6) / 3600); told.textContent = 'To do has become done.';
    say.innerHTML = `${n.toLocaleString('en')} stones${still ? '' : `, ${((performance.now() - began) / 1000).toFixed(1)} seconds`}. To set them up by hand, one every six seconds, takes ${hours} hours. That part is our work. <button type="button" class="link">Set them up again</button>`; $('.link', say).onclick = async () => { state = 'rising'; await first.go(-1.5); start.v = -2; wake(); setTimeout(() => { state = 'up'; push.disabled = false; say.textContent = saidFirst; push.focus({ preventScroll: true }); }, still ? 0 : 900); if (still) { start.f = 0; start.v = 0; } }; }
  push.addEventListener('click', (ev) => { ev.stopPropagation(); shove(); }); open.addEventListener('click', (ev) => { if (!ev.target.closest('.ground')) shove(); });
  for (const [on, v] of [['pointerenter', 0.09], ['focus', 0.09], ['pointerleave', 0], ['blur', 0]]) push.addEventListener(on, () => { if (state === 'up') { start.lean = v; wake(); } });

  // ==== 2. One order: the run winds down the page, as far as one has read
  const items = $$('#order li'), ol = $('#order ol'), gapAt = $('#gap .ground'), stage = $('#gap .stage');
  const rowsW = narrow ? 44 : 30; stage.style.height = `${(rowsW + 3) * k * Math.sin(UP)}px`;
  const z0 = zOf(topOf(ol)), step = zOf(items[0].offsetHeight), n = items.length, wide = FIT * (narrow ? 0.3 : 0.235), zGap = zOf(topOf(gapAt) + gapAt.offsetHeight * (narrow ? 0.5 : 0.6)), zWait = zOf(topOf(stage)), xGap = narrow ? FIT * 0.385 : 0;
  const GROWN = narrow ? 3 : 3.6, zGrow = z0 + step * (n + 0.3);
  const mid = (z) => { const u = (z - z0) / step; if (u < 0) return wide * Math.PI * u; if (u <= n) return wide * Math.sin(Math.PI * u); const w = clamp((u - n) / 0.75, 0, 1), s = w * w * (3 - 2 * w); return wide * Math.sin(Math.PI * Math.min(u, n + 0.5)) * (1 - s) + xGap * s; };
  const HUES = narrow ? [PINK, YELLOW, GREEN, CREAM] : [PINK, YELLOW, CREAM, GREEN, ROSE, CREAM], lanes = HUES.map((back, l) => {
    const off = (l - (HUES.length - 1) / 2) * 1.12, keep = l === (narrow ? 1 : 2), to = keep ? zGap : z0 + step * (n + 0.12), out = []; let gone = 0, px, pz, size = 1;
    for (let z = z0 - step * 0.85; z < to; z += 0.02) { const dx = (mid(z + 0.05) - mid(z - 0.05)) / 0.1, len = Math.hypot(dx, 1), x = mid(z) - off / len, zz = z + (off * dx) / len; if (px !== undefined) gone += Math.hypot(x - px, zz - pz); const big = z > zGrow ? Math.min(GROWN, size * 1.13) : 1, pitch = P * (size + big) / 2; if (px === undefined || gone >= pitch) { gone = px === undefined ? 0 : gone - pitch; size = big; if (Math.abs(x) < FIT / 2 + 8) out.push({ x, z: zz, yaw: Math.atan2(dx, 1), back, along: z, size }); } px = x; pz = zz; }
    return new Line(out); });
  const single = lanes[narrow ? 1 : 2], order = add({ z: -1e9, from: z0 - step, to: zGap + 4, pose() { for (const l of lanes) { const s = l.s; let a = 0, b = s.length; while (a < b) { const m = (a + b) >> 1; if (s[m].along <= this.z) a = m + 1; else b = m; } const f = a === 0 ? 0 : a >= s.length ? s.length + clamp((this.z - s.at(-1).along) * 2, 0, 4) : a - 1 + (this.z - s[a - 1].along) / (s[a].along - s[a - 1].along); l.pose(f <= 0 ? 0 : f + 0.001); } },
    tick(dt) { const want = hole.v > 0 || zOf(scrollY + vh * 0.86) > zGap ? zGap + 6 : clamp(zOf(scrollY + vh * 0.62), z0 - step, zGap + 6), way = want - this.z; if (this.z < -1e8) { this.z = still ? zGap + 6 : z0 - step; return true; } if (still || Math.abs(way) < 0.01) return false; this.z += clamp(way * 5, -46 + Math.min(0, way), 34 + Math.max(0, way) * 0.8) * dt; return true; } });

  // ==== 3. The gap: nothing goes on until somebody has put the stone there
  const wait = add(new Field(rowsW, { stands: 'WAIT', lies: 'PAID', start: clamp(xGap / FIT + 0.5, 0, 1), fan: 0.026, ground: CREAM, ink: FLOOR })); wait.z = zWait; wait.pose();
  const zLast = single.s.at(-1).z, tall = single.s.at(-1).size, after = []; for (let z = zLast + tall * 2.3, size = tall; z < zWait - 0.3; z += size * 0.98) { after.push({ x: xGap, z, yaw: 0, back: CREAM, size, away: !after.length }); size = after.length > 1 ? 1 : 1.5; } const rest = new Line(after);   // the last one lies down in the gap and reaches nobody
  { const w = tall * W, d = tall * D, g = new T.Shape(), b = 0.16; g.moveTo(-w / 2 - b, -b); g.lineTo(w / 2 + b, -b); g.lineTo(w / 2 + b, d + b); g.lineTo(-w / 2 - b, d + b); const o = new T.Path(); o.moveTo(-w / 2, 0); o.lineTo(-w / 2, d); o.lineTo(w / 2, d); o.lineTo(w / 2, 0); g.holes.push(o); const mark = new T.Mesh(new T.ShapeGeometry(g), new T.MeshBasicMaterial({ color: hue(CREAM) })); mark.rotation.x = -Math.PI / 2; mark.position.set(xGap, 0.02, after[0].z); scene.add(mark); }   // where it is missing, somebody has drawn round its foot
  const hole = add({ up: 0, f: 0, v: 0, from: zGap - 8, to: zWait, pose() { rest.s[0].away = !this.up; rest.s[0].y = (1 - this.up) ** 2 * 12; rest.pose(this.f); },
    tick(dt) { if (!this.v) return false; const end = rest.s.length + 4; if (this.v > 0) { if (this.up < 1) this.up = Math.min(1, this.up + dt * 2.2); else if (order.z >= zGap + 0.4) { this.f = Math.min(end, this.f + dt * (this.f < 1 ? 4 : 8 + this.f * 1.6)); if (this.f >= rest.s.length - 2 && !this.passed) { this.passed = true; wait.go(1).then(decided); } if (this.f >= end) this.v = 0; } } else { this.f = Math.max(0, this.f - dt * 40); if (this.f === 0) { this.up = Math.max(0, this.up - dt * 2.4); if (!this.up) this.v = 0; } } return true; } });
  const owed = $('#owed'), owe = owed.innerHTML, puts = $$('[data-put]'), undo = $('#undo'), text = $('#case'), asked = text.textContent; let chosen = null;
  puts.forEach((b) => b.addEventListener('click', () => { chosen = b.dataset.put; wait.write(null, chosen); puts.forEach((x) => (x.hidden = true)); hole.v = 1; hole.passed = false; if (still) { hole.up = 1; hole.f = rest.s.length + 4; hole.v = 0; hole.pose(); moved = true; wait.go(1).then(decided); } wake(); }));
  function decided() { const now = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); text.textContent = chosen === 'PAID' ? `Paid back at ${now}, because you said so. The next one like it still stops here. After twenty of them it will ask you whether it may do it alone.` : `Her number has been on your desk since ${now}, with everything she ever ordered beside it. What you say to her is up to you. That was never going to be a machine.`; owed.textContent = chosen === 'PAID' ? 'The €4,200 are paid back. You did that yourself.' : 'You still have somebody to ring, about €4,200.'; told.textContent = text.textContent; undo.hidden = false; undo.focus({ preventScroll: true }); }
  undo.addEventListener('click', async () => { undo.hidden = true; text.textContent = asked; owed.innerHTML = owe; await wait.go(-1.6); hole.v = -1; if (still) { hole.up = hole.f = hole.v = 0; hole.pose(); moved = true; } wake(); puts.forEach((x) => (x.hidden = false)); puts[0].focus({ preventScroll: true }); });

  // ==== 4. Five questions on five long stones. Whichever is pushed takes the ones in front of it with it.
  const dl = $('dl'), rowsQ = $$('dl > div'), pw = (dl.clientWidth / k) * (narrow ? 0.98 : 0.86), ph = narrow ? 11 : 7.2, pp = ph * 0.955, pd = 0.9; dl.style.marginTop = `${ph * k * Math.cos(UP) + 26}px`; dl.style.setProperty('--planks', `${(pp * rowsQ.length + ph * 0.5) * k * Math.sin(UP)}px`);
  const inks = [[PINK, GREEN], [YELLOW, OX], [CREAM, FLOOR], [GREEN, PINK], [ROSE, OX]], plankShape = shape(pw, ph, pd, 0.07);
  const written = (words, ground, ink, mid = 0.5) => lettered(pw, ph, ground, (c, w, h, s) => { c.fillStyle = ink; c.textBaseline = 'middle'; let size = (narrow ? 2.95 : 3) * s; const lines = [], stretch = 1.36; if (!narrow) { c.font = `${size}px Paytone`; size *= Math.min(1, (w - 3.2 * s) / c.measureText(words).width); } c.font = `${size}px Paytone`; let l = ''; for (const word of words.split(' ')) { if (narrow && l && c.measureText(`${l} ${word}`).width > w - 3 * s) { lines.push(l); l = word; } else l = l ? `${l} ${word}` : word; } lines.push(l); c.scale(1, stretch); lines.forEach((t, i) => c.fillText(t, 1.6 * s, (h * mid) / stretch + (i - (lines.length - 1) / 2) * size * 1.02 + size * 0.04, w - 3.2 * s)); });
  const planks = rowsQ.map((row, i) => { const [ground, ink] = inks[i], q = $('dt', row).textContent, a = $('dd', row).textContent, it = new Stones(1, plankShape, paint({ w: pw, h: ph, d: pd, p: pp, front: written(q, i % 2 ? '#dd3614' : STANDS, '#fffaf5', narrow ? 0.41 : 0.47), back: written(a, ground, ink) })); it.color(0, cF, hue(ground)); it.D.array[0] = 0.12;
    const b = Object.assign(document.createElement('button'), { type: 'button', ariaLabel: q }); b.setAttribute('aria-expanded', 'false'); $('dt', row).replaceChildren(b); const o = { it, row, b, q, a, t: -1, down: 0 }; b.addEventListener('click', () => ask.push(i)); for (const [on, v] of [['pointerenter', 0.07], ['pointerleave', 0], ['focus', 0.07], ['blur', 0]]) b.addEventListener(on, () => { o.hint = v; wake(); }); return o; });
  const ask = add({ z: zOf(topOf(dl)) + pd + 1, rising: 0, from: zOf(topOf(dl)) - 4, to: zOf(topOf(dl)) + pp * 6,
    push(i) { const o = planks[i]; if (o.t < 0) o.t = 0; else { this.rising = 1; this.clock = 0; planks.forEach((p) => (p.was = p.down)); } wake(); },
    tick(dt) { let live = false; if (this.rising) { this.clock += dt * (still ? 99 : 1); planks.forEach((o, i) => { const u = clamp((this.clock - i * 0.12) / 0.5, 0, 1); o.down = o.was * (1 - u * u * (3 - 2 * u)); }); if (this.clock > 1.1) { this.rising = 0; planks.forEach((o) => { o.t = -1; o.down = 0; o.hint = 0; this.tell(o, false); }); } return true; }
      for (let i = planks.length - 1; i >= 0; i--) { const o = planks[i], n = planks[i + 1]; if (o.t < 0) { const w = o.hint || 0; if (Math.abs(w - o.down) > 0.001) { o.down += (w - o.down) * Math.min(1, dt * 14); live = true; } continue; } o.t += dt * (still ? 99 : 1); const own = FLAT * Math.min(1, (o.t / 0.62) ** 1.8); let most = n ? lean(n.down, ph, pp, pd) : FLAT; if (n && own >= most && n.t < 0) { n.t = 0.12; } const was = o.down; o.down = Math.min(own, most); if (Math.abs(was - o.down) > 0.0004 || own < FLAT) live = true; if (own >= FLAT && !o.told) this.tell(o, true); } return live; },
    tell(o, down) { o.told = down; o.b.setAttribute('aria-expanded', String(down)); o.b.ariaLabel = down ? `${o.q} ${o.a}` : o.q; },
    pose() { planks.forEach((o, i) => { o.it.put(0, 0, this.z + i * pp, 0, o.down); o.it.done(); }); } }); ask.pose();

  // ==== 5. It stands up again, and then it is yours
  const yours = $('#you .stage'), foot = $('#you .ground'), ends = () => aim(document.documentElement.scrollHeight - vh), near = () => floorAt(vw / 2, vh - foot.offsetHeight + 8).z; ends();
  const high = floorAt(vw / 2, under).z + LIFT, back = floorAt(vw / 2, 0).z - 1, rowsE = Math.ceil(near() - back), last = add(new Field(rowsE, { stands: 'NEXT', lies: 'DONE', start: 0, top: Math.round(high - back), foot: 3 })); yours.style.height = `${rowsE * k * Math.sin(UP)}px`; ends(); last.z = near() - rowsE * P; aim(scrollY); last.t = last.last; last.pose(); let stood = false, work = Promise.resolve();
  const chore = $('#chore'), mail = $('#mail');
  $('#yours').addEventListener('submit', (ev) => { ev.preventDefault(); const w = (chore.value.trim() || chore.placeholder).toUpperCase().replace(/[^A-Z0-9!-]/g, ''); if (!w) return; stood = true; const low = w.toLowerCase();
    mail.href = `mailto:hello@andthen.example?subject=${encodeURIComponent(`Every Monday: ${low}`)}`; mail.textContent = `Send us “${low}”`;
    work = work.then(async () => { if (last.t < last.last) await last.go(1.25); last.write(w, null); await last.go(-1.25); told.textContent = `${low} stands there in stones.`; }); });

  // ==== the round
  const header = $('header'), names = ['top', 'order', 'gap', 'ask', 'you'].map((id) => $(`#${id}`)), marks = $$('nav a'), light = new T.Vector3(), right = new T.Vector3(), upw = new T.Vector3();
  function shine() { // the sun goes with the eye, in whole steps of its own grain, so that no shadow swims
    light.copy(from).normalize(); right.crossVectors(new T.Vector3(0, 1, 0), light).normalize(); upw.crossVectors(light, right); const g = 92 / sun.shadow.mapSize.x, a = Math.round(look.dot(right) / g) * g, b = Math.round(look.dot(upw) / g) * g, c = look.dot(light); v3.set(0, 0, 0).addScaledVector(right, a).addScaledVector(upw, b).addScaledVector(light, c); sun.target.position.copy(v3); sun.position.copy(v3).addScaledVector(light, 80); sun.target.updateMatrixWorld(); floor.position.z = look.z; }
  const cover = (node, corners) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const c of corners) { c.project(eye); const x = (c.x + 1) / 2 * vw, y = (1 - c.y) / 2 * vh; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const box = node.offsetParent.getBoundingClientRect(), w = Math.ceil((x1 - x0) / 8) * 8, h = Math.ceil((y1 - y0) / 8) * 8; if (node.w !== w || node.h !== h) { node.w = w; node.h = h; node.style.width = `${w}px`; node.style.height = `${h}px`; } node.style.transform = `translate(${(x0 - box.left).toFixed(1)}px,${(y0 - box.top).toFixed(1)}px)`; };
  const cornersOf = (w, h, d, matrix) => [-1, 1].flatMap((x) => [0, h].flatMap((y) => [0, -d].map((z) => new T.Vector3((x * w) / 2, y, z).applyMatrix4(matrix))));
  let slow = 0;
  function tick(now) {
    const took = now - before, dt = clamp(took / 1000, 0, 0.08);   // the first frame can carry a time from before the push
    before = now; let live = false;
    const y = scrollY; if (y !== page) { header.classList.toggle('away', y > page && y > vh * 0.3 && y + vh < document.documentElement.scrollHeight - 60); page = y; moved = true; if (state === 'up' && y > vh * 0.16) shove(); if (!stood && y + vh > topOf(yours) + yours.offsetHeight * 0.95) { stood = true; work = new Promise((ok) => setTimeout(ok, still ? 0 : 650)).then(() => last.go(-0.95)); } }
    for (const a of list) if (a.tick(dt)) { a.pose(); live = true; moved = true; }
    if (moved) { aim(y); shine(); const near = look.z + 34, far = look.z - 40; for (const a of list) if (a.set) a.set.mesh.visible = a.z < near && a.z + a.rows > far; R.shadowMap.needsUpdate = true; R.render(scene, eye);
      lane.s[0].drawn.mesh.getMatrixAt(0, m4); cover(push, cornersOf(W, H, D, m4)); planks.forEach((o, i) => { if (o.t < 0 && !ask.rising) m4.makeTranslation(0, 0, ask.z + i * pp); else o.it.mesh.getMatrixAt(0, m4); cover(o.row, cornersOf(pw, ph, pd, m4)); });   // a stone that only leans keeps its place under the hand, or it would slip away from it and come back for ever
      const seen = y + vh * 0.5; names.forEach((s, i) => marks[i].classList.toggle('gone', i === 0 ? state !== 'up' : i === 4 ? y + vh > document.documentElement.scrollHeight - 80 : topOf(s) + s.offsetHeight * 0.55 < seen)); moved = false; }
    if (live) { slow = took > 30 ? slow + 1 : Math.max(0, slow - 1); if (slow > 14 && fine > 1) { fine = fine > 1.5 ? 1.5 : 1; slow = 0; R.setPixelRatio(Math.min(devicePixelRatio, fine)); R.setSize(vw, vh, false); moved = true; } requestAnimationFrame(tick); } else awake = false;
  }
  addEventListener('scroll', wake, { passive: true }); let w0 = innerWidth; addEventListener('resize', () => { if (innerWidth !== w0) { w0 = innerWidth; clearTimeout(resize); resize = setTimeout(() => location.reload(), 300); } }); let resize;
  moved = true; order.pose(); wake();
})();
