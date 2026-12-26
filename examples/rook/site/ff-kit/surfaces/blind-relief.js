// SPDX-License-Identifier: MIT
// blind-relief: something is pressed into the wall, with no ink and no outline: one sees it only by the light on its edges.
// Three uses that belong together, under one lamp at the upper left:
//   mark   <span class="wordmark" data-ff="blind-relief">HB <img data-ff-sheet src="stone.webp" alt=""> <img data-ff-sheet src="walnut.webp" alt=""></span>
//          the letters are a recess in a raised frame. The sheets are the business's own materials: each opens from the middle line, the next
//          as a hand comes. Without sheets it is a blind stamp. Inside data-ff="opening" the sheets go by as the page loads.
//   frame  <figure data-ff="blind-relief" data-ff-opts='{"as":"frame"}'><img src="…" alt="…"></figure>      a moulding round what the host holds, as wide as its padding
//   wall   <footer data-ff="blind-relief" data-ff-opts='{"as":"wall"}'><b data-ff-mark aria-hidden="true">HB</b> …what stands on the wall… </footer>
//          rows of the mark over the whole ground, every second one shifted. data-ff-mark sets the face; an <svg> of solid shapes does as well.
// The ground is the page's own colour under it; the relief only adds light and takes some away, never more than a tenth, so words on it stay readable.
// opts: as ("mark" | "wall" | "frame"), edge (width of the moulding in px; a share of the letters for a mark, of the row for a wall), depth (1), lamp (degrees, -128: upper
//       left), round (the lamp comes round by this many degrees as a wall rises into view, 40), hand (the lamp leans to the pointer, true),
//       row (height of a wall's row as a share of the width, 0.12; twice that on a phone), start ("seen"; "held" inside an opening; "done": the last sheet is in).
// Bold, wide letters, two or three of them; thin ones leave no room for a frame. One material that the subject really uses.
// Still, the lamp stands and the last sheet is in. Without WebGL 2 the mark is a word and the wall is plain.
import { FINE, HEAD, NOISE, createSurface, distanceField, drawing, field, imageReady, palette, textLines, tween } from './gl.js';
export const meta = { runsStill: true };

const FRAG = HEAD + NOISE + `
uniform sampler2D uEdgeMap, uA, uB; uniform vec2 uASize, uBSize, uAt, uSpan, uCell, uHand; uniform vec4 uBox, uWord; uniform float uAs, uE, uK, uShift, uLampA, uUp, uDown, uOnA, uOnB, uOpen, uRise, uHandOn;
float dist(vec2 p){
  if (uAs > 1.5) { vec2 q = abs(p - uBox.xy) - uBox.zw; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
  vec2 q = p - uAt;
  if (uAs > 0.5) { float r = floor(p.y / uCell.y); q = vec2(mod(p.x + mod(r, 2.0) * uShift, uCell.x), p.y - r * uCell.y); }
  else if (q.x < 0.0 || q.y < 0.0 || q.x > uSpan.x || q.y > uSpan.y) return uE * 4.0;
  return texture2D(uEdgeMap, vec2(q.x / uSpan.x, 1.0 - q.y / uSpan.y)).r;
}
// The section through the moulding, from the flat wall to the floor of the recess: a round shoulder, a flat, a small sharp step, the wall going down.
float high(vec2 p){
  float t = dist(p) / uE;
  float mould = smoothstep(1.0, 0.68, t) - 0.42 * smoothstep(0.42, 0.33, t) - 1.25 * smoothstep(0.05, -0.09, t);
  float stamp = 0.34 * smoothstep(1.0, 0.55, t) - 0.34 * smoothstep(0.5, 0.2, t) - smoothstep(0.24, -0.3, t);
  return mix(mould, stamp, step(0.5, uAs) * step(uAs, 1.5));
}
vec4 sheet(sampler2D s, vec2 size, vec2 p){ vec2 q = (p - uWord.xy) / uWord.zw, a = uWord.zw, f = size * max(a.x / size.x, a.y / size.y); q = (q - 0.5) * a / f + 0.5; return texture2D(s, vec2(q.x, 1.0 - q.y)); }
void main(){
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uRes / uK, L = vec2(cos(uLampA), sin(uLampA));
  // Near the hand the lamp is where the hand is. Its light comes over the edge at a slant, so it turns every shadow round it.
  vec2 to = uHand - p; float reach = min(uRes.x, uRes.y) / uK * 0.42, near = uHandOn * exp(-dot(to, to) / (reach * reach)); L = normalize(mix(L, to / (length(to) + 24.0), near) + 1e-4);
  float d = dist(p), e = 0.75, s = (high(p - L * e) - high(p + L * e)) / (2.0 * e) * uE * 0.115 * uRise;
  float lit = clamp(s, 0.0, 1.0) * uUp * (1.0 + near * 0.35), dim = clamp(-s, 0.0, 1.0) * uDown * (1.0 + near * 0.25);
  float in1 = smoothstep(0.35, -0.35, d), wall = step(0.5, uAs) * step(uAs, 1.5), fall = uE * mix(0.62, 0.42, wall);
  float shade = in1 * (smoothstep(-fall * 0.55, fall * 0.5, dist(p + L * fall)) * 0.65 + smoothstep(-fall * 0.5, fall * 0.4, dist(p + L * fall * 0.4)) * 0.35) * uRise;
  // A wall is not perfectly flat: the plaster has been drawn with a board.
  dim += wall * (fbm(p * vec2(0.004, 0.011)) - 0.5) * 0.05 * uDown + (noise(p * 0.9) - 0.5) * 0.045 * uDown * wall;
  vec3 dark = uC1 * vec3(0.30, 0.25, 0.21); vec4 col = vec4(0.0);
  float mid = abs((p.y - uWord.y) / uWord.w - 0.5) * 2.0, isB = step(mid, uOpen * 1.04) * uOnB, any = max(isB, uOnA) * in1 * step(uAs, 0.5);
  if (any > 0.0) { vec3 m = isB > 0.5 ? sheet(uB, uBSize, p).rgb : sheet(uA, uASize, p).rgb; float lip = smoothstep(1.4, 0.0, abs(mid - uOpen) * uWord.w * 0.5) * uOnB * step(0.002, uOpen) * step(uOpen, 0.998); m *= 1.0 - 0.45 * lip; m *= 1.0 - 0.62 * shade; m += 0.05 * smoothstep(fall * 0.8, 0.0, -d) * (1.0 - shade); col = vec4(m, 1.0) * any; }
  float under = shade * mix(0.9, 0.55, wall) * uDown * (1.0 - any); dim = clamp(dim + under, 0.0, 1.0);
  col = mix(col, vec4(dark, 1.0), dim * (1.0 - any * 0.75)); col = mix(col, vec4(1.0, 0.992, 0.97, 1.0), clamp(lit, 0.0, 1.0) * (1.0 - any * 0.5));
  gl_FragColor = col;
}`;

const inOut = (t) => (t < 0.5 ? 2 ** (20 * t - 10) / 2 : (2 - 2 ** (10 - 20 * t)) / 2), LAMP = -128;
export default async function mount(el, o, { still, tokens, gone }) {
  if (!window.WebGL2RenderingContext) throw new Error('no WebGL 2');
  const as = o.as || 'mark', kind = { mark: 0, wall: 1, frame: 2 }[as]; if (kind === undefined) throw new Error('"as" is mark, wall or frame');
  el.classList.add('ff-br', `ff-br-${as}`); const mark = el.querySelector('[data-ff-mark]') || el, sheets = kind ? [] : [...el.querySelectorAll('img[data-ff-sheet]')];
  await Promise.all(sheets.map((i) => imageReady(i).catch(() => null))); if (document.fonts) { const cs = getComputedStyle(mark); await document.fonts.load(`${cs.fontStyle} ${cs.fontWeight} 60px ${cs.fontFamily}`, mark.textContent || 'A').catch(() => null); await document.fonts.ready; } if (gone()) return { destroy() {} };
  const good = sheets.filter((i) => i.naturalWidth), svg = kind === 2 ? null : mark.matches('svg') ? mark : mark.querySelector('svg'), canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(2, Math.ceil(w)), height: Math.max(2, Math.ceil(h)) });
  let F = null, s = null, dead = false, run = null, seen = null, at = -1, tex = null;
  // How far every point is from the edge of the shape, in the page's pixels. From this one field the shader knows every slope.
  const read = async () => {
    const r = el.getBoundingClientRect(), wide = r.width;
    if (kind === 2) { const pad = getComputedStyle(el), l = parseFloat(pad.paddingLeft), t = parseFloat(pad.paddingTop), w = (wide - l - parseFloat(pad.paddingRight)) / 2, h = (r.height - t - parseFloat(pad.paddingBottom)) / 2; return { E: o.edge || Math.max(6, Math.min(l, t) * 0.86), box: [l + w, t + h, w, h], cell: [1, 1], span: [1, 1], at: [0, 0], word: [0, 0, 1, 1], shift: 0 }; }
    if (kind === 1) {
      const row = wide * (o.row ?? 0.12) * (wide < 700 ? 2 : 1), tall = row * 0.8, E = o.edge || Math.max(2.4, row * 0.05), k = Math.min(3, 420 / tall), cs = getComputedStyle(mark), gap = Math.max(E * 3, row * 0.1); let w, draw;
      if (svg) { const b = svg.viewBox.baseVal, ratio = b && b.height ? b.width / b.height : 2, img = await drawing(svg, tall * ratio * k, tall * k); w = tall * ratio; draw = (x) => x.drawImage(img, gap / 2, (row - tall) / 2, w, tall); }
      else { const t = mark.textContent.trim(), m = canvas(4, 4).getContext('2d'), name = textLines(mark).font || `${cs.fontWeight} 100px ${cs.fontFamily}`, set = (x, px) => { x.font = name.replace(/[\d.]+px/, `${px}px`); if ('letterSpacing' in x) x.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : `${(parseFloat(cs.letterSpacing) / parseFloat(cs.fontSize)) * px}px`; }; set(m, 100); const b = m.measureText(t), px = (tall / (b.actualBoundingBoxAscent + b.actualBoundingBoxDescent)) * 100, left = (b.actualBoundingBoxLeft * px) / 100; w = ((b.actualBoundingBoxLeft + b.actualBoundingBoxRight) * px) / 100; draw = (x) => { set(x, px); x.fillText(t, gap / 2 + left, (row - tall) / 2 + (b.actualBoundingBoxAscent * px) / 100); }; }
      const c = canvas((w + gap) * k, row * k), x = c.getContext('2d', { willReadFrequently: true }); x.scale(k, k); draw(x); const f = distanceField(c); for (let i = 0; i < f.data.length; i++) f.data[i] /= k; return { E, map: f, cell: [w + gap, row], span: [w + gap, row], at: [0, 0], shift: (w + gap) / 2, word: [0, 0, 1, 1], box: [0, 0, 1, 1] };
    }
    const k = Math.min(FINE, 1500 / Math.max(wide, r.height)), c = canvas(wide * k, r.height * k), x = c.getContext('2d', { willReadFrequently: true }); x.scale(k, k); let tall, word;
    if (svg) { const b = svg.getBoundingClientRect(); x.drawImage(await drawing(svg, b.width, b.height), b.left - r.left, b.top - r.top, b.width, b.height); tall = b.height; word = [b.left - r.left, b.top - r.top, b.width, b.height]; }
    else { const t = textLines(el); x.font = t.font; if (t.spacing && 'letterSpacing' in x) x.letterSpacing = `${t.spacing}px`; let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; for (const l of t.lines) { x.fillText(l.text, l.x, l.baseline); const b = x.measureText(l.text); x0 = Math.min(x0, l.x - b.actualBoundingBoxLeft); x1 = Math.max(x1, l.x + b.actualBoundingBoxRight); y0 = Math.min(y0, l.baseline - b.actualBoundingBoxAscent); y1 = Math.max(y1, l.baseline + b.actualBoundingBoxDescent); } tall = (y1 - y0) / Math.max(1, t.lines.length); word = [x0, y0, x1 - x0, y1 - y0]; }
    const f = distanceField(c); for (let i = 0; i < f.data.length; i++) f.data[i] /= k; return { E: (o.edge ?? 0.1) * tall, map: f, cell: [1, 1], span: [c.width / k, c.height / k], at: [0, 0], shift: 0, word, box: [0, 0, 1, 1] };
  };
  const hand = o.hand !== false && kind < 2 && !still, lamp = ((o.lamp ?? LAMP) * Math.PI) / 180;
  // What has no room yet (an opening that is over, a closed tab) gets no context: the observer below calls again when it has.
  const make = async () => {
    if (!el.clientWidth && !el.getClientRects().length) return; F = await read(); if (dead || gone()) return;
    // As much light as the ground can take: a tenth of the way to white and back, whatever colour it has.
    const g = palette(el)[0], lum = 0.3 * g[0] + 0.59 * g[1] + 0.11 * g[2], deep = o.depth ?? 1, up = Math.min(0.96, (0.078 * deep) / Math.max(0.05, 1 - lum)), down = Math.min(0.9, (0.115 * deep) / Math.max(0.06, lum * 0.74)), blank = canvas(2, 2), last = good[good.length - 1];
    s = createSurface(el, {
      frag: FRAG, animate: false, pointer: hand, dpr: kind === 0 ? FINE : undefined, textures: { uA: blank, uB: at >= 0 ? good[at] : blank }, uniforms: { uAs: kind, uE: F.E, uCell: F.cell, uSpan: F.span, uAt: F.at, uShift: F.shift, uWord: F.word, uBox: F.box, uUp: up, uDown: down, uOnA: 0, uOnB: at >= 0 ? 1 : 0, uOpen: at >= 0 ? 1 : 0, uRise: 1, uLampA: lamp, uHand: [0, 0], uHandOn: 0 },
      onFrame({ state, set }) { set('uK', state.k || 1); set('uLampA', lamp + (kind === 1 && !still ? ((state.scroll * 2 - 1) * (o.round ?? 40) * Math.PI) / 180 : 0)); set('uHand', [(state.sx * state.w) / (state.k || 1), ((1 - state.sy) * state.h) / (state.k || 1)]); set('uHandOn', hand && kind === 1 ? state.on : 0); },
      setup({ gl, values }) { if (!F.map) return null; tex = field(gl, F.map); return { draw({ uni, unit }) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(uni('uEdgeMap'), unit); gl.drawArrays(gl.TRIANGLES, 0, 3); }, dispose() { gl.deleteTexture(tex); } }; },
    });
    if ((still || start === 'done') && last && at < 0) lay(good.length - 1, true);
  };
  // One sheet over the one before it, from the middle line.
  const lay = (i, now) => {
    if (!s || !good.length || i === at) return null; const before = at; at = (i + good.length) % good.length; if (before >= 0) { s.texture('uA', good[before]); s.set('uOnA', 1); } s.texture('uB', good[at]); s.set('uOnB', 1); s.set('uOpen', now ? 1 : 0); s.invalidate(); run && run.cancel(); if (now) return null;
    run = tween(0, 1, tokens.scene * 0.85, (v) => { if (!dead) { s.set('uOpen', v); s.invalidate(); } }, inOut); return run;
  };
  const start = still ? 'done' : o.start || (el.closest('[data-ff="opening"]') ? 'held' : 'seen'); await make(); if (gone()) { dead = true; s && s.destroy(); return { destroy() {} }; }
  if (!s || start === 'done') { /* it stands as it is */ }
  else if (start === 'held') { s.set('uRise', 0); tween(0, 1, tokens.scene, (v) => { if (!dead) { s.set('uRise', v); s.invalidate(); } }); }
  else if (kind === 0) { s.set('uRise', 0); seen = new IntersectionObserver((es) => { if (!es.some((e) => e.isIntersecting)) return; seen.disconnect(); tween(0, 1, tokens.scene, (v) => { if (!dead) { s.set('uRise', v); s.invalidate(); } }); if (good.length) lay(0); }, { threshold: 0.4 }); seen.observe(el); }
  const onScroll = () => { if (s && kind === 1) s.invalidate(); }, next = (e) => { if (e.pointerType === 'mouse' && start !== 'held' && good.length > 1) lay(at + 1); }; if (!still && kind === 1) addEventListener('scroll', onScroll, { passive: true }); if (!still && kind === 0) el.addEventListener('pointerenter', next);
  let w = el.clientWidth, h = el.clientHeight, later = 0; const ro = new ResizeObserver(() => { if (Math.abs(el.clientWidth - w) < 2 && Math.abs(el.clientHeight - h) < 2) return; w = el.clientWidth; h = el.clientHeight; clearTimeout(later); later = setTimeout(async () => { const old = s; s = null; old && old.destroy(); await make(); }, 160); }); ro.observe(el);
  return {
    get surface() { return s; },
    // From outside, as the page loads: as many sheets go by as have a share in the waiting; the last is laid when everything is there.
    progress(v) { if (start !== 'held' || !good.length) return; const i = Math.min(good.length - 1, Math.floor(v * good.length)); if (i > at && (at < 0 || !run || run.done)) { const r = lay(i > at + 1 ? at + 1 : i); if (r) { run.done = false; r.then(() => { r.done = true; }); } } },
    async ready() { if (!good.length) return; if (run && !run.done) await run; if (at < good.length - 1) await lay(good.length - 1); },
    destroy() { dead = true; run && run.cancel(); seen && seen.disconnect(); ro.disconnect(); clearTimeout(later); removeEventListener('scroll', onScroll); el.removeEventListener('pointerenter', next); s && s.destroy(); el.classList.remove('ff-br', `ff-br-${as}`); },
  };
}
