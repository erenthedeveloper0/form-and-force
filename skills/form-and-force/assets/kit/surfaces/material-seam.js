// SPDX-License-Identifier: MIT
// material-seam: the line where the picture ends and the page begins behaves
// like what the subject is made of. Ink wicks down into the paper; a woven edge
// frays into threads; dry earth crumbles into grains; a torn sheet shows its
// fibre. It is drawn from the picture's own pixels along the join, opens as the
// picture leaves the screen and closes again on the way back.
//   <header data-ff="material-seam" data-ff-opts='{"as":"ink"}'><img src="…" alt="…"></header>
//   <main>…the page, in its own background…</main>
// Only the join is drawn: the picture stays an <img>, and nothing reaches
// further into the page than "reach", so leave that much room above the first
// words. Pick the material for a reason. Without motion or WebGL it is a straight edge.
// opts: as ("ink" | "thread" | "earth" | "paper"), reach (px into the page, 22vh, at most 220),
//       ground (CSS colour of the page below; read from the next element).
import { COVER, HEAD, NOISE, createSurface, imageReady, rgb } from './gl.js';
export const meta = { near: true };

const FRAG = HEAD + NOISE + COVER + `
uniform sampler2D uTop; uniform vec2 uTopSize, uHero; uniform vec3 uGround; uniform float uEdge, uKind, uOpen, uK;
vec3 pic(vec2 p){ p.y = p.y < 0.0 ? -p.y : p.y; return texture2D(uTop, cover(clamp(p / uHero, 0.0, 1.0), uTopSize, uHero)).rgb; }   // past the edge the picture folds back on itself
void main(){
  vec2 p = vec2(vUv.x * uRes.x, vUv.y * uRes.y - uEdge) / uK;      // css px; y is 0 on the join, up into the picture
  float below = uEdge / uK, o = uOpen;
  vec3 col = uGround; float a = 0.0;
  if (uKind < 0.5) {                                               // ink: wicks down in fingers, thins as it goes
    vec2 w = p / 150.0; w += (vec2(fbm(w * 1.7 + 3.0), fbm(w * 1.7 + 9.0)) - 0.5) * 0.9;
    float run = (pow(fbm(vec2(w.x * 1.5, 2.0 + uSeed)), 1.4) * 1.7 + (fbm(w * 3.1) - 0.5) * 0.55);
    run = (1.0 - exp(-max(run, 0.0) * 1.5)) * below * 0.96 * o;                          // it nears the end of its reach and never hits it
    float d = p.y + run;
    float m = smoothstep(-5.0, 7.0, d + (noise(p * 0.5) - 0.5) * 8.0 * o);
    float thin = mix(1.0, 0.55 + 0.45 * smoothstep(-below * 0.9, 0.0, p.y), o);
    float rim = smoothstep(16.0, 2.0, d) * smoothstep(-4.0, 3.0, d) * o * step(p.y, 2.0);
    float under = smoothstep(0.0, -below * 0.5, p.y);                                      // nothing is moved at the join itself, so no line shows there
    vec3 c = pic(vec2(p.x + ((fbm(w * 4.0) - 0.5) * 90.0 + (noise(vec2(p.x / 9.0, 2.0)) - 0.5) * 14.0) * under * o, max(1.0, -p.y * 0.22 + 10.0 * under * noise(p / 14.0))));   // the last strip of the picture, drawn down
    col = mix(uGround, mix(uGround, c, thin) * (1.0 - 0.28 * rim), m); a = p.y < 0.0 ? 1.0 : 1.0 - m;
    if (p.y >= 0.0) { col = pic(p); a = step(p.y, 2.0); }                                  // two pixels over the join, so no hairline shows
  } else if (uKind < 1.5) {                                        // thread: the weft lets go, the warp hangs
    float wide = 3.4, i = floor(p.x / wide), h = hash(vec2(i, uSeed)), g = hash(vec2(i, uSeed + 5.0));
    float len = (0.22 + 0.78 * h * h) * below * o;
    float sway = (noise(vec2(p.x * 0.012, uTime * 0.25)) - 0.5) * 16.0 * o * smoothstep(0.0, -below, p.y) + (g - 0.5) * 12.0 * smoothstep(0.0, -below, p.y);
    float x = p.x + sway, f = abs(fract(x / wide) - 0.5) * 2.0; i = floor(x / wide); h = hash(vec2(i, uSeed)); len = (0.22 + 0.78 * h * h) * below * o;
    float loose = (14.0 + 34.0 * hash(vec2(floor(p.x / 21.0), uSeed + 2.0))) * o;
    float body = 1.0 - smoothstep(0.5, 0.82, f);
    vec3 c = pic(vec2((i + 0.5) * wide, 2.0 + max(p.y, 0.0))) * (0.78 + 0.34 * (1.0 - f) + 0.1 * sin(p.y * 0.9 + h * 20.0));
    if (p.y < 0.0) { float m = body * smoothstep(-len, -len + 10.0, p.y); col = mix(uGround, c, m); a = 1.0; }
    else { float m = mix(1.0, body, smoothstep(loose, loose * 0.35, p.y) * o); col = uGround; a = 1.0 - m; }
  } else if (uKind < 2.5) {                                        // earth: grains leave the edge and gather below it
    float size = 3.2; vec2 cell = floor(p / size); float h = hash(cell + floor(uSeed));
    float lump = fbm(vec2(p.x / 90.0, 4.0 + uSeed)) * 0.9 + noise(vec2(p.x / 17.0, 1.0)) * 0.25;
    float deep = lump * below * o, gone = deep * 0.42;
    float keep = p.y < 0.0 ? step(h, 0.72 * pow(clamp(1.0 + p.y / max(deep, 1.0), 0.0, 1.0), 1.5)) : 0.0;
    float lost = p.y >= 0.0 ? step(h, 0.3 * pow(clamp(1.0 - p.y / max(gone, 1.0), 0.0, 1.0), 1.3)) * step(0.001, o) : 0.0;
    vec3 c = pic(vec2((cell.x + 0.5) * size, abs((cell.y + 0.5) * size) * 0.6 + h * 24.0));
    if (p.y < 0.0) { col = mix(uGround, c * (0.72 + 0.4 * h), keep); a = 1.0; } else { col = uGround; a = lost; }
  } else {                                                         // paper: a torn edge, its white core showing
    float t = (noise(vec2(p.x / 120.0, uSeed)) - 0.4) * 1.5 + (noise(vec2(p.x / 31.0, uSeed + 3.0)) - 0.5) * 0.5 + (noise(vec2(p.x / 6.0, uSeed + 7.0)) - 0.5) * 0.12;
    float line = -t * below * 0.75 * o, core = (7.0 + 13.0 * noise(vec2(p.x / 24.0, uSeed + 11.0)) + 4.0 * noise(p / 3.0)) * o;
    float d = p.y - line;
    float sheet = smoothstep(-0.7, 0.7, d), face = smoothstep(core - 0.8, core + 0.8, d);
    vec3 fibre = vec3(0.95, 0.94, 0.91) - (noise(p / 2.2) - 0.5) * 0.1;
    float shade = smoothstep(-26.0, 0.0, d) * 0.22 * o;
    vec3 under = uGround * (1.0 - shade);
    col = mix(under, mix(fibre, pic(p), face), sheet);
    a = p.y < 0.0 ? 1.0 : max(1.0 - sheet, (1.0 - face) * sheet); if (p.y >= 0.0 && sheet < 0.5) col = under;
  }
  a *= step(0.002, o);
  gl_FragColor = vec4(col * a, a);
}`;
const KIND = { ink: 0, thread: 1, earth: 2, paper: 3 };

export default async function mount(el, o) {
  const img = el.querySelector('img');
  if (!img) throw new Error('needs an <img>');
  await imageReady(img);
  const next = el.nextElementSibling;
  const solid = (n) => { for (; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (c && c !== 'transparent' && !/, 0\)$/.test(c)) return c; } return '#fff'; };
  const ground = rgb(o.ground || solid(next || el.parentElement));
  const reach = Math.round(Math.min(220, o.reach ?? innerHeight * 0.22)), up = Math.round(Math.min(el.clientHeight * 0.3, reach * 0.9));
  const strip = document.createElement('div');
  strip.className = 'ff-seam'; strip.setAttribute('aria-hidden', 'true');
  strip.style.cssText = `height:${reach + up}px;bottom:${-reach}px`;
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.append(strip);
  const open = () => { const y = el.getBoundingClientRect().bottom / innerHeight; const t = Math.min(1, Math.max(0, (0.98 - y) / 0.5)); return t * t * (3 - 2 * t); };
  let now = -1, held = null;   // held: the opening the kit's check asks to see, whatever the scroll says
  const aim = () => held ?? open();
  let surface;
  try {
    surface = createSurface(strip, {
      frag: FRAG, animate: false, textures: { uTop: img },
      uniforms: { uGround: ground, uKind: KIND[o.as] ?? 0, uOpen: 0, uSeed: o.seed ?? 7 },
      onFrame({ set, state }) { set('uHero', [el.clientWidth, el.clientHeight]); set('uEdge', reach * state.k); set('uK', state.k); now += (aim() - now) * 0.2; if (Math.abs(aim() - now) < 0.002) now = aim(); set('uOpen', now); },
    });
  } catch (e) { strip.remove(); throw e; }
  now = open(); surface.render();
  const onScroll = () => { const r = el.getBoundingClientRect(); if (r.bottom > -reach && r.bottom < innerHeight * 1.2) surface.wake(0.7); };   // settles, then costs nothing
  addEventListener('scroll', onScroll, { passive: true });
  // Closed, the seam draws nothing at all: the check looks at it open.
  const probe = () => { const keep = now; held = now = 1; return () => { held = null; now = keep; surface.render(); }; };
  return { surface, probe, destroy() { removeEventListener('scroll', onScroll); surface.destroy(); strip.remove(); } };
}
