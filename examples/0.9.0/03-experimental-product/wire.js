// One metre. There is one wire on this page. It is kept as a row of directions, not as a row of points: to turn one
// shape into the next only the directions turn, and the wire is laid again from its end. So it can never grow or shrink.
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)'), TAU = Math.PI * 2;
const N = 360, L = 5, STEP = L / N, THICK = .0105;                    // one unit is 20 cm: the wire is 5 units long, and 4 mm thick (a little less)
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);

/* ---- the shapes: each drawn in one go, then measured and cut to one metre ---------------------------------------- */
// ring(): goes on from where the wire is, round a middle, while radius and height change
const pen = () => { const p = []; const o = { p, to: (x, y, z) => (p.push([x, y, z]), o), ring: (r0, r1, y0, y1, a0, turns, cx = 0, cz = 0, bend = (t) => t) => { const n = Math.ceil(Math.abs(turns) * 90); for (let i = p.length ? 1 : 0; i <= n; i++) { const t = i / n, r = mix(r0, r1, bend(t)), a = a0 + turns * TAU * t; p.push([cx + Math.cos(a) * r, mix(y0, y1, t), cz + Math.sin(a) * r]); } return o; }, curve: (...c) => { const s = p[p.length - 1], q = [s, ...c], n = 60; for (let i = 1; i <= n; i++) { const t = i / n; let w = q.map((v) => [...v]); while (w.length > 1) w = w.slice(1).map((b, k) => b.map((v, d) => mix(w[k][d], v, t))); p.push(w[0]); } return o; } }; return o; };
const long = (p) => p.slice(1).reduce((s, b, i) => s + Math.hypot(...b.map((v, k) => v - p[i][k])), 0);
function cut(make) {                                                   // make(k): k is what can give (more or fewer turns); found by halving until the length is right
  let a = .2, b = 3; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (long(make(m)) < L) a = m; else b = m; } const p = make((a + b) / 2), out = [p[0]]; let i = 1, at = p[0], left = STEP;
  while (out.length <= N && i < p.length) { const d = Math.hypot(...p[i].map((v, k) => v - at[k])); if (d < left) { left -= d; at = p[i++]; } else { at = at.map((v, k) => v + (p[i][k] - v) * left / d); out.push(at); left = STEP; } }
  while (out.length <= N) out.push(out[out.length - 1].map((v, k) => v + (v - out[out.length - 2][k])));
  return lay(out);
}
function lay(p) { const u = new Float32Array(N * 3), c = [0, 0, 0]; for (let i = 0; i < N; i++) { const d = p[i + 1].map((v, k) => v - p[i][k]), l = Math.hypot(...d) || 1; for (let k = 0; k < 3; k++) { u[i * 3 + k] = d[k] / l; } } for (const q of p) for (let k = 0; k < 3; k++) c[k] += q[k] / p.length; return { u, c }; }
const R = THICK;
const SHAPES = {
  metre: cut((k) => [[-2.5 * k, .62, 0], [2.5 * k, .62, 0]]),
  egg: cut((k) => pen().ring(.215, .2, R, R * 1.2, 2.2, 1.45).ring(.2, .062, R * 1.2, .13, 2.2 + 1.45 * TAU, .8).ring(.062, .122, .13, .27, 2.2 + 2.25 * TAU, 1.35 * k).ring(.122, .126, .27, .3, 2.2 + (2.25 + 1.35 * k) * TAU, 1).p.concat((() => { const a = 2.2 + (3.25 + 1.35 * k) * TAU, c = Math.cos(a), s = Math.sin(a), at = (r, y, t = 0) => [c * r - s * t, y, s * r + c * t]; return pen().to(...at(.126, .3)).curve(at(.14, .3, .16), at(.42, .42, .1), at(.44, .2, 0), at(.4, .06, 0), at(.27, .1, 0), at(.27, .2, .0)).p.slice(1); })())),
  candle: cut((k) => pen().ring(.03, .36, R, R, 0, 2.3 * k, 0, 0, (t) => Math.sqrt(t * .985 + .015)).p.concat((() => { const a = 2.3 * k * TAU, c = Math.cos(a), s = Math.sin(a), at = (r, y, t = 0) => [c * r - s * t, y, s * r + c * t]; return pen().to(...at(.36, R)).curve(at(.37, R, .1), at(.5, .02, .12), at(.56, .2, .0), at(.4, .42, -.06), at(.2, .34, -.1), at(.062, .3, -.02)).ring(.064, .064, .3, .46, a - .3, 4).p.slice(1); })())),
  note: cut((k) => pen().ring(.34, .34, R, R * 1.4, .4, 1.28 * k).p.concat((() => { const a = .4 + 1.28 * k * TAU, x = Math.cos(a) * .34, z = Math.sin(a) * .34, tx = -Math.sin(a), tz = Math.cos(a); return pen().to(x, R * 1.4, z).curve([x + tx * .2, R, z + tz * .2], [-.02, 0, .02], [0, .1, 0], [0, .5, 0], [0, .84, 0]).p.slice(1).concat(Array.from({ length: 300 }, (_, i) => { const t = i / 299, r = mix(.15, .036, t), b = Math.PI + t * TAU * 3; return [.15 + Math.cos(b) * r, .86 - Math.sin(b) * r * -1, t * .012]; })); })())),
  pear: cut((k) => { const p = [], n = 700; for (let i = 0; i <= n; i++) { const t = i / n, r = mix(.1, .47, Math.pow(t, .78)), a = t * TAU * 2.75 * k; const y = R + .3 * Math.pow(r / .47, 2.4); p.push([Math.cos(a) * r, y, Math.sin(a) * r]); } return p; }),
};
// The tangle that it is when the page opens
{ const p = [[0, 0, 0]]; let a = .4, b = .2; for (let i = 1; i <= N; i++) { const t = i / N * TAU; a += .034 + .052 * Math.sin(t * 2.3 + 1) + .03 * Math.sin(t * 5.1); b = .55 * Math.sin(t * 1.7) + .3 * Math.sin(t * 4.3 + 2); p.push([p[i - 1][0] + Math.cos(a) * Math.cos(b) * STEP, p[i - 1][1] + Math.sin(a) * Math.cos(b) * STEP, p[i - 1][2] + Math.sin(b) * STEP]); } SHAPES.tangle = lay(p); SHAPES.tangle.c = [0, .62, 0]; }
SHAPES.order = { u: SHAPES.metre.u, c: [0, .5, 0] };
const ORDER = ['metre', 'egg', 'candle', 'note', 'pear', 'yours', 'order'];

/* ---- the visitor's wire: sixty-four joints that keep their distance ------------------------------------------------ */
const M = 72, SEG = L / M, mine = Array.from({ length: M + 1 }, (_, i) => [0, 0]), bends = new Float32Array(M);     // bends: how much the wire turns at each joint
const GREET = (i) => { const t = (i / M - .5) / .27, w = Math.exp(-t * t * 2.1); return Math.abs(t) < 1.25 ? .062 + .092 * w : 0; };        // what it looks like until somebody touches it: a fish
const lift = () => { let low = 1e9, cx = 0; for (const p of mine) { low = Math.min(low, p[1]); cx += p[0] / (M + 1); } return [cx, low]; };
function fromBends(first) { let a = first; mine[0] = [0, 0]; for (let i = 0; i < M; i++) { a += bends[i]; mine[i + 1] = [mine[i][0] + Math.cos(a) * SEG, mine[i][1] + Math.sin(a) * SEG]; } const [cx, low] = lift(), up = Math.max(R * 2 - low, .7 - mine.reduce((s, p) => s + p[1], 0) / (M + 1)); for (const p of mine) { p[0] -= cx; p[1] += up; } }
const angle = (i) => Math.atan2(mine[i + 1][1] - mine[i][1], mine[i + 1][0] - mine[i][0]);
function toBends() { let last = angle(0); bends[0] = 0; const first = last; for (let i = 1; i < M; i++) { const a = angle(i); bends[i] = Math.atan2(Math.sin(a - last), Math.cos(a - last)); last = a; } return first; }
function pull(g, x, y) {                                               // the grabbed joint goes along with the hand; its neighbours follow as far as soft metal does
  const dx = x - mine[g][0], dy = y - mine[g][1]; for (let i = 0; i <= M; i++) { const w = Math.exp(-Math.pow((i - g) / 5.5, 2)); mine[i][0] += dx * w; mine[i][1] += dy * w; }
  mine[g] = [x, Math.max(R * 2, y)];
  for (const d of [1, -1]) for (let i = g + d; i >= 0 && i <= M; i += d) { const a = mine[i - d], b = mine[i], q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; b[0] = a[0] + (b[0] - a[0]) * SEG / q; b[1] = a[1] + (b[1] - a[1]) * SEG / q;
    if (i - 2 * d >= 0 && i - 2 * d <= M) { const o = mine[i - 2 * d], a0 = Math.atan2(a[1] - o[1], a[0] - o[0]), a1 = Math.atan2(b[1] - a[1], b[0] - a[0]); let t = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)); const max = .62; if (Math.abs(t) > max) { t = a0 + Math.sign(t) * max; b[0] = a[0] + Math.cos(t) * SEG; b[1] = a[1] + Math.sin(t) * SEG; } }
    if (b[1] < R * 2) b[1] = R * 2, b[0] = a[0] + (Math.sign(b[0] - a[0]) || 1) * Math.sqrt(Math.max(0, SEG * SEG - (b[1] - a[1]) ** 2)); }
}
const yours = { u: new Float32Array(N * 3), c: [0, 0, 0] };
function readMine() {                                                  // from the joints to the same row of directions, round at every joint
  const p = Array.from({ length: N + 1 }, (_, i) => { const t = i / N * M, k = Math.min(M - 1, Math.floor(t)), f = t - k, g = (j) => mine[clamp(j, 0, M)], [a, b, c, d] = [g(k - 1), g(k), g(k + 1), g(k + 2)]; return [0, 1].map((n) => .5 * (2 * b[n] + (c[n] - a[n]) * f + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * f * f + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * f * f * f)).concat(0); });
  const l = lay(p); yours.u.set(l.u); yours.c = l.c;
}
const SIGNS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const write = () => { const first = toBends(); return SIGNS[Math.round((first / TAU + 1) % 1 * 63)] + [...bends].slice(1).map((b) => SIGNS[Math.round(clamp(b / 1.3 + .5) * 62)]).join(''); };
function readLink(s) { if (!s || s.length !== M || [...s].some((c) => !SIGNS.includes(c))) return false; bends[0] = 0; [...s].slice(1).forEach((c, i) => { bends[i + 1] = (SIGNS.indexOf(c) / 62 - .5) * 1.3; }); fromBends(SIGNS.indexOf(s[0]) / 63 * TAU); return true; }
const link = new URLSearchParams(location.search).get('wire'); if (!readLink(link)) { for (let i = 0; i < M; i++) bends[i] = GREET(i); fromBends(-(bends.reduce((a, b) => a + b, 0) - Math.PI) / 2); } readMine(); SHAPES.yours = yours;

/* ---- the scene ------------------------------------------------------------------------------------------------------- */
let grab = -1, back = 1, cam = null, redraw = () => {}, mark = null, hot = -1;
window.ffScenes = {
  wire({ THREE, lathe, slab, pbr, wake }) {
    redraw = () => { readMine(); wake(); if (grab > -1) $('#was').textContent = 'This was a fish.'; };
    const thing = new THREE.Group(), around = 12, g = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * around * 3), nor = new Float32Array(pos.length), idx = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < around; j++) { const a = i * around + j, b = i * around + (j + 1) % around; idx.push(a, b, a + around, b, b + around, a + around); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
    const metal = pbr({ color: '#e9ebf0', rough: .27, metal: 1 }), wire = new THREE.Mesh(g, metal); wire.frustumCulled = false; thing.add(wire);
    const caps = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(THICK, 14, 10), metal); thing.add(m); return m; });
    mark = new THREE.Mesh(new THREE.TorusGeometry(THICK * 2.6, THICK * .7, 10, 28), pbr({ color: '#ff5a36', rough: .4 })); mark.visible = false; thing.add(mark);

    // what the wire holds
    const stand = {}, put = (name, ...m) => { const o = new THREE.Group(); o.add(...m); o.visible = false; thing.add(o); stand[name] = o; return o; };
    const eggy = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI; eggy.push([Math.sin(a) * .113 * (1 + .09 * Math.cos(a) * -1 * -1 * (a > 1.57 ? -1 : -1)), .147 - Math.cos(a) * .147]); }
    const egg = new THREE.Mesh(lathe(eggy, { round: false }), pbr({ color: '#e9b48c', rough: .62, sheen: .3 })); put('egg', egg).userData.at = [0, .205, 0];
    const wax = new THREE.Mesh(lathe([[0, 0], [.052, 0], [.053, .02], [.052, .6], [.045, .618], [.02, .61], [0, .608]], { round: false }), pbr({ color: '#fff3df', rough: .5, emissive: '#ff8a35', emissiveIntensity: .0, emissiveMap: new THREE.CanvasTexture(paper(4, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff'); g.addColorStop(.4, '#ddd'); g.addColorStop(.62, '#333'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, h); })) }));
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .05, 6), pbr({ color: '#221812', rough: 1 })); wick.position.y = .63;
    const flame = new THREE.Mesh(lathe([[0, 0], [.018, .014], [.024, .04], [.016, .085], [.006, .118], [0, .135]]), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(1.5), transparent: true, map: fire(THREE) })); flame.position.y = .638; flame.castShadow = false;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(THREE), color: '#ffb45e', transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: .8 })); halo.scale.setScalar(1.5); halo.position.y = .7;
    const light = new THREE.PointLight('#ffb060', 0, 6, 1.8); light.position.y = .72;
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: glow(THREE), color: '#ff9d4a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5 })); pool.rotation.x = -Math.PI / 2; pool.position.y = -.29; put('candle', wax, wick, flame, halo, light, pool).userData.at = [0, .292, 0];
    const card = new THREE.Mesh(slab(.62, .82, .006, .002), [pbr({ color: '#f6f1e4', rough: .8, map: list(THREE) }), pbr({ color: '#efe8d6', rough: .8 })]); { const uv = card.geometry.attributes.uv, q = card.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, q.getX(i) / .62 + .5, q.getY(i) / .82 + .5); } card.rotation.z = -.045; put('note', card).userData.at = [.15, 1.19, .006];
    const fruit = new THREE.Mesh(lathe([[0, .012], [.05, 0], [.13, .03], [.185, .12], [.19, .2], [.155, .3], [.105, .38], [.085, .45], [.07, .5], [.035, .53], [0, .522]]), pbr({ color: '#ffffff', rough: .42, map: skin(THREE), clearcoat: .12, clearcoatRoughness: .5 })); { const p = fruit.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + Math.pow(y / .53, 2) * .035); } fruit.geometry.computeVertexNormals(); }
    const stem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.034, .515, 0], [.036, .57, .004], [.05, .62, .012], [.078, .655, .016]].map((v) => new THREE.Vector3(...v))), 20, .0085, 8), pbr({ color: '#4a3420', rough: .9 })); const p = put('pear', fruit, stem); p.userData.at = [0, .1, 0]; p.rotation.set(.1, .5, -.13);

    const P = new Float32Array((N + 1) * 3), a3 = new THREE.Vector3(), n3 = new THREE.Vector3(), b3 = new THREE.Vector3(), t3 = new THREE.Vector3(), t0 = new THREE.Vector3(), q3 = new THREE.Quaternion();
    let open = still.matches || scrollY > innerHeight * .3 ? 1 : 0;
    function bend(s) {
      if (s > .02) open = 1; const i = Math.min(ORDER.length - 2, Math.floor(s)), f = open < 1 ? open : s - i, A = SHAPES[open < 1 ? 'tangle' : ORDER[i]], B = SHAPES[open < 1 ? 'metre' : ORDER[i + 1]]; let x = 0, y = 0, z = 0, cx = 0, cy = 0, cz = 0, low = 1e9;
      for (let k = 0; k <= N; k++) { P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z; cx += x; cy += y; cz += z; if (k === N) break; const j = k * 3, w = ease(clamp(f * 1.7 - .7 * k / N)); let ux = mix(A.u[j], B.u[j], w), uy = mix(A.u[j + 1], B.u[j + 1], w), uz = mix(A.u[j + 2], B.u[j + 2], w) + (w > 0 && w < 1 ? Math.sin(w * Math.PI) * .22 : 0); const l = Math.hypot(ux, uy, uz) || 1; x += ux / l * STEP; y += uy / l * STEP; z += uz / l * STEP; }
      const e = ease(f), ox = mix(A.c[0], B.c[0], e) - cx / (N + 1), oy0 = mix(A.c[1], B.c[1], e) - cy / (N + 1), oz = mix(A.c[2], B.c[2], e) - cz / (N + 1); for (let k = 0; k <= N; k++) low = Math.min(low, P[k * 3 + 1] + oy0); const oy = oy0 + Math.max(0, R - low);
      n3.set(0, 1, 0); let sum = 0;
      for (let k = 0; k <= N; k++) {
        const j = k * 3; P[j] += ox; P[j + 1] += oy; P[j + 2] += oz; const a = Math.max(0, k - 1), b = Math.min(N, k + 1); t3.set(P[b * 3] + (b > k ? ox : 0) - P[a * 3], P[b * 3 + 1] + (b > k ? oy : 0) - P[a * 3 + 1], P[b * 3 + 2] + (b > k ? oz : 0) - P[a * 3 + 2]).normalize(); if (k) sum += Math.hypot(P[j] - P[j - 3], P[j + 1] - P[j - 2], P[j + 2] - P[j - 1]);
        if (!k) { if (Math.abs(t3.y) > .9) n3.set(1, 0, 0); } else { q3.setFromUnitVectors(t0, t3); n3.applyQuaternion(q3); } n3.addScaledVector(t3, -n3.dot(t3)).normalize(); b3.crossVectors(t3, n3); t0.copy(t3);
        for (let c = 0; c < around; c++) { const w = c / around * TAU, m = (k * around + c) * 3, co = Math.cos(w), si = Math.sin(w); for (let d = 0; d < 3; d++) { const v = n3.getComponent(d) * co + b3.getComponent(d) * si; nor[m + d] = v; pos[m + d] = P[j + d] + v * THICK; } }
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; caps[0].position.set(P[0], P[1], P[2]); caps[1].position.set(P[N * 3], P[N * 3 + 1], P[N * 3 + 2]);
      if (mark) { mark.visible = hot >= 0 && Math.abs(s - 5) < .4; if (mark.visible) { const k = Math.min(N - 1, Math.round(hot / M * N)); mark.position.set(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]); mark.quaternion.setFromUnitVectors(a3.set(0, 0, 1), t3.set(P[k * 3 + 3] - P[k * 3], P[k * 3 + 4] - P[k * 3 + 1], P[k * 3 + 5] - P[k * 3 + 2]).normalize()); } }
      return sum * 20;
    }
    let said = '';
    const update = (k, { t, dt }) => {
      if (open < 1) { open = Math.min(1, open + (t > .35 ? dt / 1.9 : 0)); wake(); }
      const s = k * (ORDER.length - 1), cm = bend(s).toFixed(1); if (cm !== said) { said = cm; const o = $('#length'); if (o) o.textContent = `${cm} cm`; }
      // Straight, it is longer than this close view is wide: one steps back until both its ends are to be seen.
      if (cam && grab < 0) { const at = (x) => { const v = a3.set(x, 0, .5).unproject(cam).sub(cam.position); return cam.position.x - cam.position.z / v.z * v.x; }, reach = Math.max(...[P[0], P[N * 3]].map(Math.abs)), want = Math.abs(s - 5) < .4 ? Math.min(1, Math.min(-at(-1), at(1)) * .95 / reach) : 1; back = still.matches ? want : back + (want - back) * Math.min(1, dt * 7); if (Math.abs(want - back) > .001) wake(); else back = want; thing.scale.setScalar(back); }
      for (const [name, o] of Object.entries(stand)) { const near = 1 - Math.abs(s - ORDER.indexOf(name)), on = clamp((near - .62) / .3), at = o.userData.at; o.visible = on > 0; if (o.visible) o.position.set(at[0], at[1] + Math.pow(1 - on, 2) * 2.4, at[2]); }
      const c = stand.candle; if (c.visible) { flame.castShadow = pool.castShadow = false; if (!still.matches && Math.abs(s - 2) < .1) wake(); const lit = clamp((1 - Math.abs(s - 2) - .86) / .1), f = still.matches ? 1 : 1 + .09 * Math.sin(t * 9.1) * Math.sin(t * 5.3) + .05 * Math.sin(t * 17.7); light.intensity = 1.5 * lit * f; flame.scale.set(lit * (1.04 - .04 * f), lit * f, lit); flame.rotation.z = still.matches ? 0 : Math.sin(t * 2.3) * .06; halo.material.opacity = .62 * lit * f; pool.material.opacity = .5 * lit * f; wax.material.emissiveIntensity = .95 * lit * f; }
    };
    wire.onBeforeRender = (r, sc, camera) => { if (camera.isPerspectiveCamera) cam = camera; };
    // The first bounding box decides how far the shadows reach: a shape of about 45 cm, wide enough for the straight wire's shadow too.
    const size = new THREE.Mesh(new THREE.BoxGeometry(2.3, .01, 1), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); size.position.y = -.2; thing.add(size); requestAnimationFrame(() => { thing.remove(size); size.geometry.dispose(); });
    bend(0); return { object: thing, update };
  },
};
function paper(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function fire(THREE) { const t = new THREE.CanvasTexture(paper(4, 128, (c, w, h) => { const g = c.createLinearGradient(0, h, 0, 0); g.addColorStop(0, '#5a7dff33'); g.addColorStop(.16, '#ff9a3ccc'); g.addColorStop(.34, '#fff1c4'); g.addColorStop(.62, '#ffd873'); g.addColorStop(1, '#ff8f2e'); c.fillStyle = g; c.fillRect(0, 0, w, h); })); t.colorSpace = THREE.SRGBColorSpace; return t; }
function glow(THREE) { return new THREE.CanvasTexture(paper(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fffa'); g.addColorStop(.18, '#fff4'); g.addColorStop(.5, '#fff1'); g.addColorStop(1, '#fff0'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); })); }
function list(THREE) { const t = new THREE.CanvasTexture(paper(620, 820, (c, w, h) => { c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8fa3ff'; c.lineWidth = 2; for (let y = 250; y < h; y += 92) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.fillStyle = '#10185c'; c.font = '600 74px Archivo, Arial'; ['Eggs', 'Candles', 'A pear', 'One more', 'metre'].forEach((s, i) => c.fillText(s, 60, 230 + i * 92)); })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function skin(THREE) { const t = new THREE.CanvasTexture(paper(512, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#a9b23a'); g.addColorStop(.35, '#c9cb46'); g.addColorStop(1, '#b7bf3c'); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = c.createRadialGradient(256, 330, 10, 256, 330, 210); r.addColorStop(0, '#d0572dcc'); r.addColorStop(1, '#d0572d00'); c.fillStyle = r; c.fillRect(0, 0, w, h); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 2600; i++) { c.fillStyle = rnd() > .5 ? '#6d6a2255' : '#e9e39055'; c.beginPath(); c.arc(rnd() * w, rnd() * h, .5 + rnd() * 1.3, 0, 7); c.fill(); } })); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; }

/* ---- the page -------------------------------------------------------------------------------------------------------- */
addEventListener('DOMContentLoaded', () => {
  // every title is as long as every other: the letters take what width it needs
  const fit = () => { const w = document.documentElement.clientWidth - 2 * parseFloat(getComputedStyle($('article')).paddingLeft); for (const t of $$('.full')) { t.style.setProperty('--fs', 10); let best = 125; for (const wd of [125, 112, 100, 88, 75, 62]) { t.style.setProperty('--wd', `${wd}%`); best = wd; const fs = 10 * w / t.offsetWidth * innerWidth / 100; if (fs > innerHeight * (innerWidth < 760 ? .17 : .27) || wd === 62) break; } t.style.setProperty('--fs', (10 * w / t.offsetWidth).toFixed(3)); } };
  document.fonts.load('850 40px Archivo').then(fit); addEventListener('resize', fit);

  // the index: the same metre seven times, at one scale
  const links = $$('nav a'); ORDER.slice(0, 6).forEach((id, i) => { const s = SHAPES[id], a = links[i], pts = []; let x = 0, y = 0, z = 0; const tilt = .34; for (let k = 0; k <= N; k++) { if (k % 3 === 0) pts.push([x + z * .25, -(y * Math.cos(tilt) - z * Math.sin(tilt) * .9)]); if (k < N) { x += s.u[k * 3] * STEP; y += s.u[k * 3 + 1] * STEP; z += s.u[k * 3 + 2] * STEP; } }
    const bx = [0, 1].map((d) => [Math.min(...pts.map((p) => p[d])), Math.max(...pts.map((p) => p[d]))]), k = Math.min((innerWidth < 760 ? 38 : 64) / (bx[0][1] - bx[0][0]), (innerWidth < 760 ? 30 : 40) / Math.max(.05, bx[1][1] - bx[1][0])), w = (bx[0][1] - bx[0][0]) * k, h = Math.max(2, (bx[1][1] - bx[1][0]) * k); a.innerHTML = `<svg width="${w.toFixed(1)}" height="${h.toFixed(1)}" viewBox="0 0 ${w.toFixed(1)} ${h.toFixed(1)}" aria-hidden="true"><path d="M${pts.map((p) => `${((p[0] - bx[0][0]) * k).toFixed(1)} ${((p[1] - bx[1][0]) * k).toFixed(1)}`).join('L')}"/></svg><span class="sr">${a.textContent}</span>`; });
  const arts = $$('article'), where = () => { const i = arts.findLastIndex((a) => a.getBoundingClientRect().top < innerHeight * .5); links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); document.documentElement.classList.toggle('night', arts[Math.max(0, i)].id === 'candle'); }; where(); addEventListener('scroll', where, { passive: true });

  // the hand
  if (new URLSearchParams(location.search).has('wire')) $('#was').textContent = 'This was a fish.';
  const hands = $('.hands'), spoken = $('#spoken'); let dx = 0, dy = 0;
  const ground = (e) => { if (!cam) return null; const r = $('.ff-studio-view canvas').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = 1 - (e.clientY - r.top) / r.height * 2, v = cam.position.clone().set(x, y, .5).unproject(cam).sub(cam.position), t = -cam.position.z / v.z; return [(cam.position.x + v.x * t) / back, (cam.position.y + v.y * t) / back]; };
  const nearest = (p) => { let b = 0, d = 1e9; mine.forEach((q, i) => { const e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < d) { d = e; b = i; } }); return [b, d]; };
  hands.addEventListener('pointerdown', (e) => { const p = ground(e); if (!p) return; const [i, d] = nearest(p); if (d > (e.pointerType === 'touch' ? .34 : .22)) return; grab = i; hot = i; dx = mine[i][0] - p[0]; dy = mine[i][1] - p[1]; hands.setPointerCapture(e.pointerId); e.preventDefault(); redraw(); });
  hands.addEventListener('touchstart', (e) => { const t = e.touches[0], p = ground(t); if (p && nearest(p)[1] < .34) e.preventDefault(); }, { passive: false });
  hands.addEventListener('pointermove', (e) => { const p = ground(e); if (!p) return; if (grab < 0) { const [i, d] = nearest(p), was = hot; hot = d < .22 ? i : -1; if (hot !== was) redraw(); return; } let x = p[0] + dx, y = p[1] + dy; const steps = Math.ceil(Math.hypot(x - mine[grab][0], y - mine[grab][1]) / .05), [x0, y0] = mine[grab]; for (let k = 1; k <= steps; k++) pull(grab, mix(x0, x, k / steps), mix(y0, y, k / steps)); redraw(); });
  const off = () => { grab = -1; hot = -1; redraw(); }; for (const n of ['pointerup', 'pointercancel']) hands.addEventListener(n, off); hands.addEventListener('pointerleave', () => { if (grab < 0) off(); });
  let place = 36; hands.addEventListener('focus', () => { if (hands.matches(':focus-visible')) { hot = place; redraw(); } }); hands.addEventListener('blur', off);
  hands.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!d) return; e.preventDefault(); place = clamp(place + d[0], 3, M - 3); hot = place; if (d[1]) { const first = toBends(); for (let i = -2; i <= 2; i++) bends[place + i] = clamp(bends[place + i] + d[1] * .035, -.62, .62); fromBends(first); } spoken.textContent = `${Math.round(place / M * 100)} cm from the left${d[1] ? ', bent' : ''}`; redraw(); });
  $('#straight').onclick = () => { bends.fill(0); const from = mine.map((p) => [...p]), first = toBends(), b0 = [...bends]; if (still.matches) { bends.fill(0); fromBends(0); redraw(); return; } const t0 = performance.now(), a0 = Math.atan2(Math.sin(first), Math.cos(first)); const go = (t) => { const k = 1 - Math.pow(1 - clamp((t - t0) / 700), 3); for (let i = 0; i < M; i++) bends[i] = b0[i] * (1 - k); fromBends(a0 * (1 - k)); redraw(); if (k < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); spoken.textContent = ''; };
  $('#keep').onclick = async () => { const u = new URL(location.href); u.searchParams.set('wire', write()); u.hash = 'yours'; history.replaceState(null, '', u); try { await navigator.clipboard.writeText(u.href); spoken.textContent = 'Copied. Whoever opens it sees your wire.'; } catch { spoken.textContent = 'Your shape is now in the address of this page.'; } };

  // the order
  const many = $('#many'), sum = () => { const n = clamp(Math.round(+many.value || 1), 1, 50); $('#sum').textContent = `£${n * 6}`; return n; }; many.oninput = sum; $('form').onsubmit = (e) => { e.preventDefault(); const n = sum(); $('#done').textContent = `${n === 1 ? 'One metre' : `${n} metres`} it would be, if this were a shop.`; };
});
}
