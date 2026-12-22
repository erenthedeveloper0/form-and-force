// SPDX-License-Identifier: MIT
// hung-prints: pictures hang on the wall as sheets of paper, held at their two top corners. Scrolling past them moves the
// air: the free edge lifts, the sheet bends in one broad curve, the light runs over it, and it swings back and settles.
// A hand that passes close does the same to the sheet it passes. Pointing at a print, or reaching it with the keyboard,
// lifts its lower edge toward the reader. Each sheet is a small simulation (Verlet, stiff like paper and not like cloth),
// drawn over the real pictures, so the links, the captions, the layout and the alt texts are the page's own.
//   <div data-ff="hung-prints"><ul><li><a href="/work/tide"><img src="tide.webp" alt="…"><span>Tide, 2024</span></a></li> … </ul></div>
// opts: air (how much a scroll moves them, 1), curl (px the free edge stands off the wall at rest, 14), lift (px, 54),
//       paper (the back of a sheet, #f4f1ea), light ([x, y] where it comes from, [-0.45, 0.6]), shadow (0..1, 0.55).
// Lay the list out as you like and leave the paper room: 40 px around it. It rests on the exact boxes of the <img>s, costs
// nothing while nothing moves, and draws one still frame, curl and light included, under reduced motion. Without WebGL, or
// with pictures from an origin that forbids it, the pictures stay as they are.
import { createSurface, imageReady, pixelRatio, program, rgb } from './gl.js';
export const meta = { runsStill: true, near: true };

const NX = 9, NY = 12, N = NX * NY;           // points across and down one sheet
const VERT = `attribute vec3 aPos; attribute vec2 aUv; attribute vec3 aNormal; uniform vec2 uBox; uniform vec4 uCast; varying vec2 vUv; varying vec3 vN; varying float vZ;
void main(){ vUv = aUv; vN = aNormal; vZ = aPos.z;
  vec2 p = aPos.xy * (1.0 - uCast.w) + (aPos.xy + uCast.xy * (aPos.z + uCast.z)) * uCast.w;   // uCast.w 1: the sheet's shadow, thrown further the further it stands off
  p += (p - uBox * vec2(0.5, 0.42)) * aPos.z * 0.00042 * (1.0 - uCast.w);                      // a little perspective
  gl_Position = vec4(p.x / uBox.x * 2.0 - 1.0, 1.0 - p.y / uBox.y * 2.0, -aPos.z * 0.0008, 1.0); }`;
const FRAG = `precision highp float; varying vec2 vUv; varying vec3 vN; varying float vZ; uniform sampler2D uTex; uniform vec3 uLight, uPaper; uniform vec4 uTint;
void main(){
  if (uTint.a > 0.0) { gl_FragColor = vec4(uTint.rgb * uTint.a, uTint.a); return; }
  vec3 n = normalize(vN); float front = step(0.0, n.z); n *= sign(n.z + 1e-4);
  float d = dot(n, uLight), flat_ = uLight.z;                                   // light against what a flat sheet gets: flat paper keeps the picture's own tones
  vec3 c = mix(uPaper * 0.92, texture2D(uTex, vUv).rgb, front);
  float shade = 1.0 + (d - flat_) * (d > flat_ ? 0.55 : 0.95);
  float gloss = pow(max(dot(reflect(-uLight, n), vec3(0.0, 0.0, 1.0)), 0.0), 26.0) - pow(max(2.0 * flat_ * flat_ - 1.0, 0.0), 26.0);
  gl_FragColor = vec4(clamp(c * shade + max(gloss, 0.0) * 0.16, 0.0, 1.0), 1.0);
}`;

// One picture at the size it is shown, cut the way object-fit cuts it: no shimmer from a file four times too large.
function printOf(img, w, h, k) {
  const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w * k)); c.height = Math.max(2, Math.round(h * k));
  const s = Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight), iw = img.naturalWidth * s, ih = img.naturalHeight * s, g = c.getContext('2d');
  const at = getComputedStyle(img).objectPosition.split(' ').map((v) => (/%$/.test(v) ? parseFloat(v) / 100 : 0.5));
  g.imageSmoothingQuality = 'high'; g.drawImage(img, (c.width - iw) * (at[0] ?? 0.5), (c.height - ih) * (at[1] ?? 0.5), iw, ih);
  return c;
}

export default async function mount(el, o, { still }) {
  if (/^(?:UL|OL|DL)$/.test(el.tagName)) throw new Error('put it on an element around the list: a canvas is no list item');
  const imgs = [...el.querySelectorAll('img')];
  if (!imgs.length) throw new Error('needs pictures: <li><a><img></a></li>');
  imgs.forEach((i) => { i.loading = 'eager'; });
  await Promise.all(imgs.map(imageReady));
  const air = o.air ?? 1, curl = o.curl ?? 14, lift = o.lift ?? 54, l = Array.isArray(o.light) ? o.light : [-0.45, 0.6], len = Math.hypot(l[0], l[1], 1);
  const light = [l[0] / len, l[1] / len, 1 / len], paper = rgb(o.paper || '#f4f1ea') || [0.96, 0.95, 0.92];
  const sheets = imgs.map((img, i) => ({ img, seed: (i * 2.399) % 6.283, p: new Float32Array(N * 3), q: new Float32Array(N * 3), rest: new Float32Array(N * 3), n: new Float32Array(N * 3), up: 0, upTo: 0, tex: null, w: 0, h: 0 }));
  const uv = new Float32Array(N * 2), idx = [];
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { uv.set([x / (NX - 1), 1 - y / (NY - 1)], (y * NX + x) * 2); if (x < NX - 1 && y < NY - 1) { const a = y * NX + x; idx.push(a, a + 1, a + NX, a + 1, a + NX + 1, a + NX); } }

  // Paper hardly stretches and hardly bends: neighbours hold their distance, and so do neighbours two and four steps apart.
  const links = [];
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) for (const [dx, dy, k] of [[1, 0, 1], [0, 1, 1], [1, 1, 0.7], [-1, 1, 0.7], [2, 0, 0.5], [0, 2, 0.35], [4, 0, 0.4], [0, 4, 0.12]]) if (x + dx >= 0 && x + dx < NX && y + dy < NY) links.push([y * NX + x, (y + dy) * NX + x + dx, k]);
  const pinned = (i) => i === 0 || i === NX - 1;

  const seat = (s, box) => {
    const r = s.img.getBoundingClientRect(), w = r.width, h = r.height, moved = Math.abs(w - s.w) > 0.5 || Math.abs(h - s.h) > 0.5; s.w = w; s.h = h;
    const ox = r.left - box.left, oy = r.top - box.top;
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const u = x / (NX - 1), v = y / (NY - 1), i = (y * NX + x) * 3;
      // At rest: flat at the nails, standing a little off the wall below, one lower corner more than the other.
      const z = curl * v * v * (0.55 + 0.45 * Math.cos(u * 3.1416 + (Math.sin(s.seed) > 0 ? 0 : 3.1416))) + curl * 0.3 * Math.sin(u * 3.1416) * v;
      s.rest.set([ox + u * w, oy + v * h, z], i);
    }
    s.p.set(s.rest); s.q.set(s.rest);
    s.len = links.map(([a, b]) => Math.hypot(s.rest[a * 3] - s.rest[b * 3], s.rest[a * 3 + 1] - s.rest[b * 3 + 1], s.rest[a * 3 + 2] - s.rest[b * 3 + 2]));
    return moved;
  };
  const step = (s, dt, wind, hand) => {
    const { p, q, rest } = s, f = (dt * 60) ** 2; let most = 0;
    s.up += (s.upTo - s.up) * (1 - Math.exp(-dt * 7));
    for (let i = 0; i < N; i++) {
      if (pinned(i)) continue;
      const j = i * 3, u = (i % NX) / (NX - 1), v = Math.floor(i / NX) / (NY - 1), hold = 0.0035 + 0.05 * (1 - v) ** 4;   // the free edge remembers its place least
      const drag = 0.95 - 0.012 * v;
      let ax = (rest[j] - p[j]) * hold * 2, ay = (rest[j + 1] - p[j + 1]) * hold * 2, az = (rest[j + 2] + s.up * v ** 1.6 * (0.7 + 0.3 * u) - p[j + 2]) * hold;
      az += wind * v * (0.62 + 0.38 * Math.sin(u * 3.1416 + s.seed + v)); ax += wind * 0.06 * v * Math.sin(s.seed);
      if (hand) { const dx = p[j] - hand.x, dy = p[j + 1] - hand.y, near = Math.exp(-(dx * dx + dy * dy) / 16000) * v; az += near * hand.speed; ax += near * hand.vx; }
      for (const [c, a] of [[j, ax], [j + 1, ay], [j + 2, az]]) { const vel = (p[c] - q[c]) * drag; q[c] = p[c]; p[c] += vel + a * f; most = Math.max(most, Math.abs(vel)); }
    }
    for (let n = 0; n < 5; n++) for (let m = 0; m < links.length; m++) {
      const [a, b, k] = links[m], i = a * 3, j = b * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.hypot(dx, dy, dz) || 1, wa = pinned(a) ? 0 : 1, wb = pinned(b) ? 0 : 1;
      if (!(wa + wb)) continue;
      const e = ((d - s.len[m]) / d) * k / (wa + wb);
      p[i] += dx * e * wa; p[i + 1] += dy * e * wa; p[i + 2] += dz * e * wa; p[j] -= dx * e * wb; p[j + 1] -= dy * e * wb; p[j + 2] -= dz * e * wb;
    }
    for (let i = 0; i < N; i++) if (p[i * 3 + 2] < 0) p[i * 3 + 2] *= 0.4;      // the wall is behind them
    return most;
  };
  const normals = ({ p, n }) => {
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const a = (y * NX + Math.max(0, x - 1)) * 3, b = (y * NX + Math.min(NX - 1, x + 1)) * 3, c = (Math.max(0, y - 1) * NX + x) * 3, d = (Math.min(NY - 1, y + 1) * NX + x) * 3;
      const ux = p[b] - p[a], uy = p[a + 1] - p[b + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[d], vy = p[d + 1] - p[c + 1], vz = p[c + 2] - p[d + 2];   // y up, as the light has it
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, k = Math.hypot(nx, ny, nz) || 1;
      n.set([nx / k, ny / k, nz / k], (y * NX + x) * 3);
    }
  };

  let wind = 0, hand = null, s = null;
  try {
    s = createSurface(el, { animate: false, still, pointer: false, attrs: { antialias: true, depth: true }, setup({ gl, state }) {
      const prog = program(gl, FRAG, VERT), at = (n) => gl.getUniformLocation(prog, n), loc = { box: at('uBox'), cast: at('uCast'), light: at('uLight'), paper: at('uPaper'), tint: at('uTint'), tex: at('uTex') };
      const aUv = gl.getAttribLocation(prog, 'aUv'), aN = gl.getAttribLocation(prog, 'aNormal'), bPos = gl.createBuffer(), bUv = gl.createBuffer(), bN = gl.createBuffer(), bIdx = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, bUv); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
      let box = null;
      const hang = () => {
        box = el.getBoundingClientRect();
        for (const sh of sheets) {
          const changed = seat(sh, box); if (!changed && sh.tex && gl.isTexture(sh.tex)) continue;
          if (sh.tex && gl.isTexture(sh.tex)) gl.deleteTexture(sh.tex);
          sh.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, sh.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, printOf(sh.img, sh.w, sh.h, pixelRatio()));
          for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        }
      };
      return {
        resize: hang,
        step({ dt }) {
          if (still) return;
          let most = 0; for (const sh of sheets) most = Math.max(most, step(sh, Math.min(dt, 0.033), wind, hand));
          wind *= Math.exp(-dt * 9); if (hand) { hand.speed *= Math.exp(-dt * 10); hand.vx *= Math.exp(-dt * 10); if (hand.speed < 0.01) hand = null; }
          if (most > 0.03 || Math.abs(wind) > 0.02) s && s.wake(0.2);     // goes on until the last sheet has settled, then costs nothing
        },
        draw() {
          gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          gl.useProgram(prog); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.uniform2f(loc.box, state.w / state.k, state.h / state.k); gl.uniform3f(loc.light, ...light); gl.uniform3f(loc.paper, ...paper); gl.uniform1i(loc.tex, 0); gl.activeTexture(gl.TEXTURE0);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx);
          const attr = (b, i, n, data) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); };
          for (const sh of sheets) {
            normals(sh); attr(bPos, 0, 3, sh.p); attr(bN, aN, 3, sh.n); attr(bUv, aUv, 2, null); gl.bindTexture(gl.TEXTURE_2D, sh.tex);
            // The shadow: the same sheet, thrown on the wall away from the light in a few faint layers, wider the further off it stands.
            gl.disable(gl.DEPTH_TEST);
            const dark = (o.shadow ?? 0.55) * 0.034;
            for (let i = 0; i < 20; i++) { const g = 0.4 + i * 0.07; gl.uniform4f(loc.cast, -l[0] * g, l[1] * g, 5, 1); gl.uniform4f(loc.tint, 0.03, 0.035, 0.05, dark); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); }
            gl.enable(gl.DEPTH_TEST); gl.uniform4f(loc.cast, 0, 0, 0, 0); gl.uniform4f(loc.tint, 0, 0, 0, 0); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
          }
          gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disableVertexAttribArray(aN); gl.disableVertexAttribArray(aUv);
        },
        dispose() { for (const b of [bPos, bUv, bN, bIdx]) gl.deleteBuffer(b); for (const sh of sheets) { gl.deleteTexture(sh.tex); sh.tex = null; } gl.deleteProgram(prog); },
      };
    } });
  } catch (e) { console.warn('hung-prints: the pictures stay flat, ' + e.message); return { destroy() {} }; }
  if (still) return { surface: s, destroy() { s.destroy(); } };

  let lastY = scrollY, lastT = 0, px = 0, py = 0;
  const held = () => document.documentElement.classList.contains('ff-paused');
  const onScroll = () => { const d = Math.max(-90, Math.min(90, scrollY - lastY)); lastY = scrollY; if (!s.state.visible || held()) return; wind = Math.max(-2.6, Math.min(2.6, wind + d * 0.03 * air)); s.wake(0.4); };
  const onMove = (e) => {
    if (e.pointerType !== 'mouse' || held()) return;
    const r = el.getBoundingClientRect(), t = performance.now(), dt = Math.max(8, t - lastT), vx = (e.clientX - px) / dt, vy = (e.clientY - py) / dt; lastT = t; px = e.clientX; py = e.clientY;
    if (dt > 120) return;
    hand = { x: e.clientX - r.left, y: e.clientY - r.top, speed: Math.min(3.2, Math.hypot(vx, vy) * 1.1) * air, vx: Math.max(-0.5, Math.min(0.5, vx * 0.12)) * air }; s.wake(0.4);
  };
  const raise = (v) => (e) => { const li = e.target.closest('li, a, figure'), sh = li && sheets.find((x) => li.contains(x.img)); if (!sh || (v && e.type === 'focusin' && !e.target.matches(':focus-visible'))) return; if (!v && e.relatedTarget && li.contains(e.relatedTarget)) return; sh.upTo = v; s.wake(1.4); };
  const on = raise(lift), off = raise(0);
  addEventListener('scroll', onScroll, { passive: true }); el.addEventListener('pointermove', onMove, { passive: true });
  for (const [t, f] of [['pointerover', on], ['focusin', on], ['pointerout', off], ['focusout', off]]) el.addEventListener(t, f);
  return {
    get surface() { return s; },
    destroy() {
      removeEventListener('scroll', onScroll); el.removeEventListener('pointermove', onMove);
      for (const [t, f] of [['pointerover', on], ['focusin', on], ['pointerout', off], ['focusout', off]]) el.removeEventListener(t, f);
      s.destroy();
    },
  };
}
