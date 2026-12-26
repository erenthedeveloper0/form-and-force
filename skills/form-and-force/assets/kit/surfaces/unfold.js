// SPDX-License-Identifier: MIT
// unfold: a picture printed on a folded sheet opens as the reader comes to it: a map, a plan, a programme, a route. First
// the long folds, then the cross folds; every panel takes the light at its own angle, the sheet throws a shadow that comes
// closer as it lies down, and the creases stay in it afterwards, as they do in paper. Scrolling back folds it again.
//   <figure data-ff="unfold" data-ff-opts='{"cols":6,"rows":3}'><img src="map.svg" alt="…"><figcaption>…</figcaption></figure>
// opts: cols (panels across, 6), rows (panels down, 2), shut (degrees each panel stands at when it is folded, 74), rest (degrees left
//       in it when it is open, 5), from / to (where on the screen the opening starts and ends, 0.95 and 0.42 of its height),
//       paper (the back of the sheet, #f3efe6), light ([x, y], [-0.5, 0.55]).
// The sheet lies on the exact box of the <img>, which stays in the page for everybody who does not see the canvas. Under
// reduced motion it is one still frame, open, with its creases. A flat print shows nothing of this: use it for something that is folded.
import { createSurface, imageReady, program } from './gl.js';
export const meta = { runsStill: true, near: true };

const VERT = `attribute vec3 aPos; attribute vec2 aUv; attribute vec3 aNormal; uniform vec2 uBox; uniform vec4 uCast; varying vec2 vUv; varying vec3 vN;
void main(){ vUv = aUv; vN = aNormal; vec2 p = aPos.xy + uCast.xy * (aPos.z + uCast.z) * uCast.w;
  p += (p - uBox * 0.5) * aPos.z / uBox.x * 0.55 * (1.0 - uCast.w);
  gl_Position = vec4(p.x / uBox.x * 2.0 - 1.0, 1.0 - p.y / uBox.y * 2.0, -aPos.z / uBox.x * 0.5 + uCast.w * 0.6, 1.0); }`;
const FRAG = `precision highp float; varying vec2 vUv; varying vec3 vN; uniform sampler2D uTex; uniform vec3 uLight, uPaper; uniform vec2 uGrid; uniform vec4 uTint; uniform vec2 uPx;
float crease(float x, float n, float px){ float d = abs(fract(x * n + 0.5) - 0.5) / n / px, inside = step(0.5 / n, x) * step(x, 1.0 - 0.5 / n); return inside * exp(-d * d * 0.5); }
void main(){ if (uTint.a > 0.0) { gl_FragColor = vec4(uTint.rgb * uTint.a, uTint.a); return; }
  vec3 n = normalize(vN); n *= sign(n.z + 1e-4); vec3 c = texture2D(uTex, vUv).rgb; float flat_ = uLight.z, d = dot(n, uLight);
  float shade = d > flat_ ? 1.0 + (d - flat_) * 0.5 : 1.0 - 0.52 * (1.0 - exp((d - flat_) * 1.9));   // paper lights itself: a face turned away is dim, never black
  float worn = max(crease(vUv.x, uGrid.x, uPx.x), crease(vUv.y, uGrid.y, uPx.y));   // the ink is rubbed off where it was folded
  c = mix(c, uPaper, worn * 0.5); gl_FragColor = vec4(clamp(c * shade, 0.0, 1.0), 1.0); }`;
const ease = (t) => t * t * (3 - 2 * t), clamp = (v) => Math.max(0, Math.min(1, v));

export default async function mount(el, o, { still }) {
  const img = el.querySelector('img'); if (!img) throw new Error('needs an <img>'); await imageReady(img);
  const cols = Math.max(2, Math.min(12, Math.round(o.cols || 6))), rows = Math.max(1, Math.min(8, Math.round(o.rows || 2))), rad = Math.PI / 180, shut = (o.shut ?? 74) * rad, rest = (o.rest ?? 5) * rad;
  const [lx, ly] = o.light || [-0.5, 0.55], len = Math.hypot(lx, ly, 1), light = [lx / len, ly / len, 1 / len], paper = [0, 2, 4].map((i) => parseInt((o.paper || '#f3efe6').slice(1 + i, 3 + i), 16) / 255);
  const holder = img.closest('picture') || img, stage = document.createElement('div'); stage.className = 'ff-sheet'; holder.before(stage); stage.append(holder);
  let open = still ? 1 : 0, want = open, box = [1, 1], pr = null, buf = null, tex = null, count = 0, loc = {};
  const data = new Float32Array(cols * rows * 6 * 8);
  // one line of panels seen from its edge: where every fold lies, along and off the table
  const folds = (n, size, a) => { const p = size / n, out = [[0, 0]]; for (let i = 0; i < n; i++) { const [x, z] = out[i]; out.push([x + Math.cos(a) * p, z + (i % 2 ? -1 : 1) * Math.sin(a) * p]); } const all = out[n][0]; return out.map(([x, z]) => [x + (size - all) / 2, z]); };
  const shape = () => {
    const [w, h] = box, across = shut + (rest - shut) * ease(clamp(open / 0.78)), down = rows > 1 ? shut * 0.86 + (rest - shut * 0.86) * ease(clamp((open - 0.3) / 0.7)) : 0, X = folds(cols, w, across), Y = folds(rows, h, down); let k = 0;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const [x0, z0] = X[i], [x1, z1] = X[i + 1], [y0, v0] = Y[j], [y1, v1] = Y[j + 1], sx = (z1 - z0) / (x1 - x0 || 1), sy = (v1 - v0) / (y1 - y0 || 1), n = [-sx, sy, 1], m = Math.hypot(...n);
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) { data.set([a ? x1 : x0, b ? y1 : y0, (a ? z1 : z0) + (b ? v1 : v0), (i + a) / cols, 1 - (j + b) / rows, n[0] / m, n[1] / m, n[2] / m], k); k += 8; }
    }
    count = k / 8;
  };
  const s = createSurface(stage, {
    animate: false, pointer: false, still, attrs: { antialias: true, depth: true },
    setup({ gl, textureOf }) {
      pr = program(gl, FRAG, VERT); buf = gl.createBuffer(); tex = textureOf(img); loc = {}; for (const n of ['uBox', 'uCast', 'uTex', 'uLight', 'uPaper', 'uGrid', 'uTint', 'uPx']) loc[n] = gl.getUniformLocation(pr, n);
      const at = ['aPos', 'aUv', 'aNormal'].map((n) => gl.getAttribLocation(pr, n));
      return {
        step(state) { const d = want - open; if (Math.abs(d) < 0.0004) open = want; else { open += d * (1 - Math.exp(-state.dt * 9)); s.invalidate(); } },
        draw({ state }) {
          box = [stage.clientWidth || 1, stage.clientHeight || 1]; shape(); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
          [[at[0], 3, 0], [at[1], 2, 12], [at[2], 3, 20]].forEach(([a, n, off]) => { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 32, off); });
          gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.uniform2f(loc.uBox, box[0], box[1]); gl.uniform3f(loc.uLight, ...light); gl.uniform3f(loc.uPaper, ...paper); gl.uniform2f(loc.uGrid, cols, rows); gl.uniform2f(loc.uPx, 0.9 / (box[0] * (state.k || 1)) * 1.4, 0.9 / (box[1] * (state.k || 1)) * 1.4);
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.tex); gl.uniform1i(loc.uTex, 0);
          gl.depthMask(false); for (let i = 1; i <= 5; i++) { gl.uniform4f(loc.uTint, 0.05, 0.05, 0.06, 0.035); gl.uniform4f(loc.uCast, -light[0] * 0.24 * i, light[1] * 0.24 * i, box[0] * 0.028, 1); gl.drawArrays(gl.TRIANGLES, 0, count); }
          gl.depthMask(true); gl.uniform4f(loc.uTint, 0, 0, 0, 0); gl.uniform4f(loc.uCast, 0, 0, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, count); gl.disable(gl.DEPTH_TEST);
        },
        dispose() { gl.deleteBuffer(buf); gl.deleteProgram(pr); },
      };
    },
  });
  el.classList.add('is-live');
  const read = () => { const r = stage.getBoundingClientRect(), y = (r.top + r.height * 0.3) / innerHeight, a = o.from ?? 0.95, b = o.to ?? 0.42; want = clamp((a - y) / (a - b)); s.invalidate(); };
  if (!still) { addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); read(); open = want; s.invalidate(); }
  return { surface: s, destroy() { removeEventListener('scroll', read); removeEventListener('resize', read); s.destroy(); stage.replaceWith(holder); el.classList.remove('is-live'); } };
}
