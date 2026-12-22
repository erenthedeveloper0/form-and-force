// One ground plan and one camera. Ground: X to the right, Z ahead, in metres; the vehicle's camera stands over 0, 0.
// e = 0 looks straight down from above, e = 1 looks out from the driver's seat. Everything on the page is projected by this.
(function () {
  const lerp = (a, b, t) => a + (b - a) * t, RAD = Math.PI / 180;
  const R = window.Road = {};
  R.setup = (W, H) => {
    const phone = W / H < 0.8, hf = (phone ? 14 : 28) * RAD;
    const c = { W, H, phone, hf, cx: W / 2, cy: H / 2, horizon: H * (phone ? 0.42 : 0.4), seat: phone ? 1.9 : 1.3, lane: phone ? 2.6 : 3.5, foot: H * (phone ? 0.56 : 0.925), see: phone ? 15 : 19 };
    c.f = W / 2 / Math.tan(hf); c.px = c.foot / c.see; c.a1 = Math.atan((c.cy - c.horizon) / c.f); c.h0 = c.f / c.px;
    return c;
  };
  // The camera at e. Its height falls evenly in proportion, and the foot of the V leaves by the bottom of the screen.
  R.camera = (c, e) => {
    const a = lerp(90 * RAD, c.a1, e), h = Math.exp(lerp(Math.log(c.h0), Math.log(c.seat), e));
    const k0 = (c.foot - c.cy) / c.f, k1 = 1 / Math.tan(c.a1), k = -Math.exp(lerp(Math.log(k0), Math.log(k1), e * e));
    const s = Math.sin(a), o = Math.cos(a), z = e >= 1 ? 0 : h * (o + k * s) / (k * o - s);
    return { ...c, s, o, h, z };
  };
  R.depth = (m, Z) => m.h * m.s + (Z - m.z) * m.o;
  R.at = (m, X, Z) => { const d = R.depth(m, Z), u = -m.h * m.o + (Z - m.z) * m.s; return [m.cx + (m.f * X) / d, m.cy - (m.f * u) / d]; };
  // A ground line from Z0 to Z1, cut where it would pass behind the camera.
  R.line = (m, x0, z0, x1, z1) => {
    const near = 0.12, d0 = R.depth(m, z0), d1 = R.depth(m, z1); let t = 0;
    if (d0 < near) t = (near - d0) / (d1 - d0);
    return [R.at(m, lerp(x0, x1, t), lerp(z0, z1, t)), R.at(m, x1, z1)];
  };
  const P = (l) => l.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  // The two strokes of the V, as far as D metres, and the part of the world between them.
  R.sight = (m, D) => {
    const t = Math.tan(m.hf), L = R.line(m, 0, 0, -t * D, D), Q = R.line(m, 0, 0, t * D, D), far = D > 60;
    const up = (p) => [p[0], Math.min(-80, p[1])];
    return { stroke: P([...(far ? [up(L[1])] : []), L[1], L[0], Q[0], Q[1], ...(far ? [up(Q[1])] : [])]), seen: [...(far ? [up(L[1])] : []), L[1], L[0], Q[0], Q[1], ...(far ? [up(Q[1])] : [])] };
  };
  R.points = P;
  R.edge = (m, side, w = 0.2, to = 9000) => { const x = (side * m.lane) / 2, a = R.line(m, x - w / 2, 0, x - w / 2, to), b = R.line(m, x + w / 2, 0, x + w / 2, to); return P([a[0], a[1], b[1], b[0]]); };
  // The lane when the vehicle points psi radians to the right of it: the same two edges, turned under the camera.
  R.turned = (m, side, psi, w = 0.2) => {
    const c = Math.cos(psi), s = Math.sin(psi), t = (x, z) => [x * c - z * s, x * s + z * c], x = (side * m.lane) / 2;
    const a = R.line(m, ...t(x - w / 2, -3), ...t(x - w / 2, 9000)), b = R.line(m, ...t(x + w / 2, -3), ...t(x + w / 2, 9000));
    return P([a[0], a[1], b[1], b[0]]);
  };
  // A line of real text lying on the road between Z1 and Z2, as wide as makes it right from the seat.
  R.lay = (c, el, Z1, Z2) => {
    const w = el.offsetWidth, size = parseFloat(getComputedStyle(el).fontSize), cap = size * 0.865, base = el.offsetHeight / 2 + cap / 2;
    const tall = c.f * c.seat * (1 / Z1 - 1 / Z2), mid = Math.sqrt(Z1 * Z2), wide = Math.min((w / cap) * tall * (mid / c.f), c.lane * 0.86, (c.W * 0.9 * Z1) / c.f, 1.94 * (Z1 * Math.tan(c.hf) - (c.stroke || 0) / 2 / Math.cos(c.hf) / c.px)); // inside the V from above, inside the lane from the seat
    return { el, w, base, mx: wide / w, mz: (Z2 - Z1) / cap, Z1 };
  };
  R.matrix = (m, t) => {
    // screen = H · ground, ground = local · (x, y, 1)
    const gx = [t.mx, 0, -t.w / 2 * t.mx], gz = [0, -t.mz, t.Z1 + (t.ahead || 0) + t.base * t.mz];
    const d = [m.o * gz[0], m.o * gz[1], m.h * m.s + (gz[2] - m.z) * m.o], u = [m.s * gz[0], m.s * gz[1], -m.h * m.o + (gz[2] - m.z) * m.s];
    const sx = [0, 1, 2].map((i) => m.cx * d[i] + m.f * gx[i]), sy = [0, 1, 2].map((i) => m.cy * d[i] - m.f * u[i]);
    return `matrix3d(${[sx[0], sy[0], 0, d[0], sx[1], sy[1], 0, d[1], 0, 0, 1, 0, sx[2], sy[2], 0, d[2]].map((v) => +v.toFixed(7)).join(',')})`;
  };
})();
