// SPDX-License-Identifier: MIT
// set-in-words: a photograph becomes the text that belongs to it. As it passes
// up the screen the picture is replaced, line by line, by the words of a real
// passage in reading order, each letter in the colour of what it covers and
// heavier where the picture is dark: a building in its planning text, a portrait
// in the interview, a voyage in its log. From across the room it is still the
// photograph; up close it can be read.
//   <figure data-ff="set-in-words">
//     <img src="…" alt="…">
//     <figcaption data-ff-passage>The passage, two sentences or a page…</figcaption>
//   </figure>
// The passage stands on the page as ordinary text as well: that is the version
// to read, search and translate. Without motion or WebGL, the photograph and its passage.
// It draws at 2 device pixels per CSS pixel, where the other surfaces stop at 1.5:
// its letters are 8 to 10 px, and at 1.5 they cannot be read.
// opts: size (px of a letter, 10; 8 on phones: the passage below is the one to read), drive ("scroll" | "enter"), paper (CSS colour behind the
//       letters; the page's), weight ([light, bold], [400, 800]).
import { COVER, FINE, HEAD, NOISE, createSurface, imageReady, makeTexture, rgb, tween } from './gl.js';
export const meta = { near: true };

const FRAG = HEAD + NOISE + COVER + `
uniform sampler2D uTop, uAtlas, uText; uniform vec2 uTopSize, uGrid, uSheet; uniform vec3 uPaper; uniform float uOpen, uDark;
float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 pic(vec2 uv){ return texture2D(uTop, cover(uv, uTopSize, uRes)).rgb; }
void main(){
  vec2 g = vec2(vUv.x, 1.0 - vUv.y) * uGrid, cell = floor(g), f = g - cell;
  vec2 mid = (cell + 0.5) / uGrid; mid.y = 1.0 - mid.y;
  vec2 q = 0.3 / uGrid;
  vec3 c = (pic(mid) * 2.0 + pic(mid + q) + pic(mid - q) + pic(mid + vec2(q.x, -q.y)) + pic(mid + vec2(-q.x, q.y))) / 6.0;
  float l = lum(c);
  float row = cell.y / uGrid.y + (cell.x / uGrid.x) / uGrid.y * 3.0, n = hash(cell + 3.0);
  float t = clamp((uOpen * 1.34 - row * 0.8 - n * 0.2) / 0.14, 0.0, 1.0);          // the setting runs down the page, with a ragged front
  float code = floor(texture2D(uText, (cell + 0.5) / uGrid).r * 255.0 + 0.5);
  float tone = uDark > 0.5 ? l : 1.0 - l;                                            // more ink where the picture is heavier than the paper
  vec2 at = vec2((mod(code, uSheet.x) + f.x) / uSheet.x, (floor(code / uSheet.x) + f.y) / uSheet.y * 0.5 + (tone > 0.6 ? 0.5 : 0.0));
  float ink = code < 0.5 ? 0.0 : texture2D(uAtlas, vec2(at.x, 1.0 - at.y)).a;
  float heavy = smoothstep(0.1, 0.86, tone);                                        // the picture's whole range, from bare paper to full ink
  vec3 type = uDark > 0.5 ? c / max(l, 0.12) * 0.92 : c * (0.62 / max(l, 0.62)) * 0.55;
  vec3 set = mix(uPaper, clamp(type, 0.0, 1.0), ink * (0.06 + 0.94 * heavy * heavy));
  float flip = step(0.5, t);
  vec3 col = mix(pic(vUv), set, flip);
  col = mix(col, uPaper, (1.0 - abs(t - 0.5) * 2.0) * 0.5 * step(0.001, t) * step(t, 0.999));
  gl_FragColor = vec4(col, 1.0);
}`;

export default async function mount(el, o, { narrow, tokens }) {
  const img = el.querySelector('img'), passage = el.querySelector('[data-ff-passage]');
  const words = passage ? passage.textContent.trim().split(/\s+/) : [];
  if (!img || words.length < 8) throw new Error('needs an <img> and a [data-ff-passage] of eight words or more');
  await Promise.all([imageReady(img), document.fonts ? document.fonts.ready : null]);
  const stage = document.createElement('div');
  stage.className = 'ff-words'; stage.setAttribute('aria-hidden', 'true');
  const cs = getComputedStyle(passage), size = o.size ?? (narrow() ? 8 : 10), chars = [' ', ...new Set(words.join(''))].slice(0, 255);
  const SX = 16, SY = Math.ceil(chars.length / SX), [light, bold] = o.weight || [400, 800];
  let paper = o.paper; for (let n = el; !paper && n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (c && c !== 'transparent' && !/, 0\)$/.test(c)) paper = c; }
  const ground = rgb(paper || '#fff'), dark = ground[0] * 0.21 + ground[1] * 0.72 + ground[2] * 0.07 < 0.4;
  // One cell is as wide as the face's average letter, so the lines read as text and not as a grid of symbols.
  const pen = document.createElement('canvas').getContext('2d'); pen.font = `${bold} 100px ${cs.fontFamily}`;
  const cw = Math.max(size * 0.5, (pen.measureText('etaoinshrdlucmf').width / 15 / 100) * size * 1.12), ch = size * 1.22;
  // The img sits in the flow; the stage lies exactly over it.
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  const place = () => { const h = el.getBoundingClientRect(), r = img.getBoundingClientRect(); stage.style.cssText = `position:absolute;left:${r.left - h.left}px;top:${r.top - h.top}px;width:${r.width}px;height:${r.height}px;pointer-events:none`; };
  el.append(stage); place();
  let openness = 0, run = null;
  let surface;
  const sheet = (k) => {
    const c = Object.assign(document.createElement('canvas'), { width: Math.ceil(cw * k) * SX, height: Math.ceil(ch * k) * SY * 2 }), x = c.getContext('2d');
    const W = c.width / SX, H = c.height / SY / 2;
    x.fillStyle = '#000'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    [light, bold].forEach((w, b) => { x.font = `${w} ${size * k}px ${cs.fontFamily}`; chars.forEach((s, i) => { x.save(); x.beginPath(); const cx = (i % SX) * W, cy = (Math.floor(i / SX) + b * SY) * H; x.rect(cx, cy, W, H); x.clip(); const m = x.measureText(s).width, fit = Math.min(1, (W * 0.98) / Math.max(1, m)); x.translate(cx + W / 2, cy + H * 0.76); x.scale(fit, 1); x.fillText(s, 0, 0); x.restore(); }); });
    return c;
  };
  const lines = (cols, rows) => {   // whole words only, over and over until the picture is full
    const c = Object.assign(document.createElement('canvas'), { width: cols, height: rows }), x = c.getContext('2d'), d = x.createImageData(cols, rows);
    let i = 0;
    for (let r = 0; r < rows; r++) {
      let col = 0;
      while (col < cols) { const w = words[i % words.length]; if (col + w.length > cols) { if (col) break; } for (const s of w) { if (col < cols) { d.data[(r * cols + col) * 4] = Math.max(0, chars.indexOf(s)); col++; } } i++; col++; }
    }
    for (let p = 3; p < d.data.length; p += 4) d.data[p] = 255;
    return d;
  };
  try {
    surface = createSurface(stage, {
      frag: FRAG, animate: false, dpr: FINE, textures: { uTop: img },
      uniforms: { uPaper: ground, uOpen: 0, uDark: dark ? 1 : 0, uSheet: [SX, SY] },
      setup({ gl, values, state }) {
        let atlas = null, text = null, at = 0;
        return {
          resize(w, h, k) {
            if (at !== k) { if (atlas) gl.deleteTexture(atlas); atlas = makeTexture(gl, sheet(Math.min(2, k * 1.5))); at = k; }
            const cols = Math.max(8, Math.round(w / (cw * k))), rows = Math.max(6, Math.round(h / (ch * k)));
            values.uGrid = [cols, rows];
            if (text) gl.deleteTexture(text);
            text = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, text);
            for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lines(cols, rows));
          },
          draw({ uni, unit }) {
            gl.uniform2f(uni('uGrid'), values.uGrid[0], values.uGrid[1]); gl.uniform1f(uni('uOpen'), openness);
            gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(uni('uAtlas'), unit);
            gl.activeTexture(gl.TEXTURE0 + unit + 1); gl.bindTexture(gl.TEXTURE_2D, text); gl.uniform1i(uni('uText'), unit + 1);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
          },
          dispose() { atlas && gl.deleteTexture(atlas); text && gl.deleteTexture(text); },
        };
      },
    });
  } catch (e) { stage.remove(); throw e; }
  const ro = new ResizeObserver(place); ro.observe(img);
  const follow = () => { const r = img.getBoundingClientRect(), mid = (r.top + r.height / 2) / innerHeight; const v = Math.min(1, Math.max(0, (0.62 - mid) / 0.4)); if (v === openness) return; openness = v; surface.invalidate(); };
  let io = null;
  if (o.drive === 'enter') { io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); surface.wake(tokens.scene * 3 + 0.2); run = tween(0, 1, tokens.scene * 3, (v) => { openness = v; }, (t) => t); } }, { threshold: 0.6 }); io.observe(img); }
  else { addEventListener('scroll', follow, { passive: true }); follow(); }
  return { surface, open(v) { openness = v; surface.render(); }, destroy() { removeEventListener('scroll', follow); io && io.disconnect(); run && run.cancel(); ro.disconnect(); surface.destroy(); stage.remove(); } };
}
