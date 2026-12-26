// SPDX-License-Identifier: MIT
// held-to-light: a sheet of paper that knows something. On the table it is a
// quiet ground with print on it. When a lamp comes on behind it the room goes
// dark, the fibres show, the wires of the mould it was made on, a mark that no
// ink made, and what is written on the back.
//   <section data-ff="held-to-light">
//     <svg data-ff-mark viewBox="…">…lines…</svg>          the watermark: line art, or a word in a light face
//     <p data-ff-back>…</p>                                 optional: what the other side says; it is real text, shown mirrored
//     …words…                                               the front, as the page sets it
//   </section>
// The colour of the paper is the section's own background. The mark and the back stand where the page puts them.
// The lamp comes on as the section takes the middle of the screen and rests on the mark; a hand carries it.
// opts: on ("scroll" | "hand": only under the hand | "held": from outside, "scroll"), reach (of the lamp, in screen heights, 0.38),
//       room (how much light stays in the room, 0..1, 0.28; less, and small print on it is lost), laid (the wires, 1; 0 for wove paper), rest ([x, y], else the mark).
// el.ffPart.progress(0..1) turns the lamp up from outside: as a loader, the sheet is held up and the name is in it.
// Draw the mark in strokes of 3 to 5 px: a filled shape looks like a stain. Still, the lamp stands on the mark at half strength.
import { HEAD, NOISE, createSurface, drawing, textLines, tween } from './gl.js';
export const meta = { runsStill: true };

const FRAG = HEAD + NOISE + `
uniform sampler2D uMark, uBack; uniform vec2 uLamp; uniform float uOnLamp, uK, uReach, uRoom, uLaid;
float back(vec2 q){ float s = 0.0; vec2 e = 2.0 * uK / uRes; for (int i = 0; i < 9; i++) { float a = float(i) * 2.4, r = sqrt((float(i) + 0.5) / 9.0); s += texture2D(uBack, q + vec2(cos(a), sin(a)) * r * e).a; } return s / 9.0; }
void main(){
  vec2 p = vUv * uRes / uK, e = 1.4 * uK / uRes;                                     // in the page's own pixels, so the wires keep their distance
  // How much sheet there is: fibres in flocks, thinner over the wires and over the mark.
  float cloud = fbm(p * 0.026) * 0.62 + fbm(p * 0.09 + 40.0) * 0.38, wire = pow(0.5 + 0.5 * cos(p.y * 6.28318 / 4.2), 2.0);
  float c = 46.0 - abs(fract(p.x / 92.0) - 0.5) * 92.0, chain = exp(-c * c / 2.2), bank = exp(-c * c / 170.0);
  float mark = (texture2D(uMark, vUv).a * 2.0 + texture2D(uMark, vUv + e).a + texture2D(uMark, vUv - e).a) / 4.0;
  float dens = 1.0 + (cloud - 0.5) * 0.72 - (wire * 0.085 + chain * 0.17 - bank * 0.10) * uLaid - mark * 0.42, b = back(vUv);
  vec3 paper = uC1 * (1.0 + (noise(p * 0.8) - 0.5) * 0.03 + (wire - 0.4) * 0.012 * uLaid) * (1.0 - b * 0.045) * (1.0 + mark * 0.012);
  // Light through it: each colour is lost at its own rate, blue first, so a white sheet glows warm.
  float d = distance(p, uLamp * uRes / uK) / (uReach * uRes.y / uK), L = uOnLamp * (exp(-d * d) + exp(-d * 0.8) * 0.35);
  vec3 through = exp(-dens * (vec3(0.95, 1.32, 2.0) + (1.0 - uC1) * 0.9)) * 4.6 * L * (1.0 - b * 0.46) * vec3(1.0, 0.93, 0.8);
  vec3 col = pow(paper, vec3(2.2)) * mix(1.0, uRoom, uOnLamp) + through; col /= 1.0 + max(max(col.r, col.g), col.b) * 0.28 * uOnLamp;
  gl_FragColor = vec4(pow(col, vec3(1.0 / 2.2)), 1.0);
}`;

export default async function mount(el, o, { still, tokens }) {
  const mark = el.querySelector('[data-ff-mark]'), back = el.querySelector('[data-ff-back]');
  if (!mark) throw new Error('needs a [data-ff-mark]: what the light finds in the sheet');
  if (document.fonts) await document.fonts.ready;
  let dead = false, at = [0.5, 0.5];
  // Both are drawn where they stand, the back the other way round.
  const sheet = async (node, mirror) => {
    const r = el.getBoundingClientRect(), k = Math.min(2, 2000 / Math.max(r.width, r.height)), c = Object.assign(document.createElement('canvas'), { width: Math.max(2, Math.round(r.width * k)), height: Math.max(2, Math.round(r.height * k)) });
    if (!node) return c;
    const b = node.getBoundingClientRect(), x = c.getContext('2d'); x.scale(k, k); x.translate(b.left - r.left, b.top - r.top); if (mirror) { x.translate(b.width, 0); x.scale(-1, 1); }
    if (node.matches('svg, img')) x.drawImage(await drawing(node, b.width, b.height), 0, 0, b.width, b.height);
    else { const t = textLines(node); x.font = t.font; if (t.spacing && 'letterSpacing' in x) x.letterSpacing = `${t.spacing}px`; for (const l of t.lines) x.fillText(l.text, l.x, l.baseline); }
    if (!mirror) at = o.rest ? [o.rest[0], 1 - o.rest[1]] : [(b.left + b.width / 2 - r.left) / r.width, 1 - (b.top + b.height / 2 - r.top) / r.height];
    return c;
  };
  const read = async () => ({ uMark: await sheet(mark), uBack: await sheet(back, true) });
  let on = still ? 0.55 : 0, run = null; const way = o.on || 'scroll', lamp = { x: null, y: null };
  const make = async () => {
    const textures = await read(); if (dead) return null; lamp.x ??= at[0]; lamp.y ??= at[1];
    return createSurface(el, {
      frag: FRAG, animate: false, still: false, pointer: !still, textures, uniforms: { uReach: o.reach ?? 0.38, uRoom: o.room ?? 0.28, uLaid: o.laid ?? 1 },
      onFrame({ state, set }) {
        const h = state.on; lamp.x = at[0] + (state.sx - at[0]) * h; lamp.y = at[1] + (state.sy - at[1]) * h;
        const v = way === 'hand' ? h : on; set('uLamp', [lamp.x, lamp.y]); set('uOnLamp', v); set('uK', state.k || 1); el.style.setProperty('--ff-lamp', v.toFixed(3));
      },
    });
  };
  let s = await make(); if (!s) return { destroy() {} };
  const lit = (v) => { v = Math.min(1, Math.max(0, v)); if (Math.abs(v - on) < 0.002) return; on = v; s && s.invalidate(); };
  const onScroll = () => { const r = el.getBoundingClientRect(), mid = r.top + r.height / 2, far = Math.abs(mid - innerHeight / 2) / innerHeight; lit(1 - Math.min(1, Math.max(0, (far - 0.12) / 0.42)) ** 1.4); };
  if (!still && way === 'scroll') {
    addEventListener('scroll', onScroll, { passive: true });
    if (el.getBoundingClientRect().top < innerHeight * 0.4) run = tween(0, 1, tokens.scene * 1.6, lit); else onScroll();       // on the first screen the lamp is switched on
  }
  let wide = el.clientWidth, tall = el.clientHeight, later = 0;
  const ro = new ResizeObserver(() => { if (Math.abs(el.clientWidth - wide) < 2 && Math.abs(el.clientHeight - tall) < 2) return; wide = el.clientWidth; tall = el.clientHeight; clearTimeout(later); later = setTimeout(async () => { s && s.destroy(); lamp.x = lamp.y = null; s = await make(); }, 180); });
  ro.observe(el);
  return { get surface() { return s; }, progress: lit, probe() { const was = on; on = 1; return () => { on = was; }; }, destroy() { dead = true; run && run.cancel(); ro.disconnect(); clearTimeout(later); removeEventListener('scroll', onScroll); s && s.destroy(); el.style.removeProperty('--ff-lamp'); } };
}
