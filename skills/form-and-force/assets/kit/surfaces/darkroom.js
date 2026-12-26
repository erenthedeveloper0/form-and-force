// SPDX-License-Identifier: MIT
// darkroom: a photograph comes up in the tray. Under a red lamp the paper is
// blank; the developer runs over it from one corner, the shadows come first, the
// greys follow, the lights last, while the liquid moves over it. Then the light
// goes on and it is the photograph, in its own colours, at its own place.
//   As a loader (it follows what has really arrived, and ends as the first picture of the page):
//   <div data-ff="opening" data-ff-opts='{"leave":"cut","least":2.6}'>
//     <div data-ff="darkroom" data-ff-opts='{"of":".hero img","start":"held"}'></div></div>
//   In the page, as the reader comes to it:   <figure data-ff="darkroom"><img src="…" alt="…"></figure>
// opts: of (a selector: the page's own <img>; it is developed where it stands, at the size it has), start ("seen" | "held"),
//       seconds (3.2), lamp ("#…", the red of a safelight), from ([x, y] where the developer is poured in, [0.1, 0.9]),
//       light (false: it stays under the lamp).
// el.ffPart.progress(0..1) develops it from outside. Still, and without WebGL, it is the photograph.
import { COVER, HEAD, NOISE, createSurface, imageReady, rgb, tween } from './gl.js';
export const meta = { near: true };

const FRAG = HEAD + NOISE + COVER + `
uniform sampler2D uPic; uniform vec2 uPicSize, uFrom, uAt; uniform vec4 uBox; uniform vec3 uLamp; uniform float uP, uOn;
void main(){
  vec2 asp = vec2(uRes.x / uRes.y, 1.0), w = vUv * asp;
  // Every place has been wet for its own time: the pour spreads from one corner and swirls on the way.
  float swirl = fbm(w * 1.6 + vec2(uTime * 0.03, -uTime * 0.02) + 1.6 * vec2(fbm(w * 1.1 + 3.0), fbm(w * 1.1 + 9.0)));
  float wet = clamp(uP * 1.9 - (0.42 * length(vUv - uFrom) + 0.55 * swirl) * 0.9, 0.0, 1.0), calm = 1.0 - uOn;
  vec2 sway = (vec2(noise(w * 5.0 + uTime * 0.6), noise(w * 5.0 - uTime * 0.5 + 40.0)) - 0.5) * 0.010 * calm * smoothstep(0.0, 0.15, uP + 0.05);
  vec2 q = (vUv + sway - uBox.xy) / uBox.zw, box = uBox.zw * uRes, t = cover(q, uPicSize, box);
  // object-position, as the page has it: where the part that is cut away lies
  float rc = box.x / box.y, ri = uPicSize.x / uPicSize.y; vec2 cut = rc > ri ? vec2(0.0, 1.0 - ri / rc) : vec2(1.0 - rc / ri, 0.0); t += (uAt - 0.5) * cut;
  float sheet = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
  vec3 full = texture2D(uPic, t).rgb; float L = dot(full, vec3(0.3, 0.59, 0.11)), ex = pow(1.0 - L, 1.35);
  float dens = 1.0 - exp(-ex * wet * wet * 7.0), grain = (hash(floor(vUv * uRes / 1.6)) - 0.5) * 0.6 * dens * (1.0 - dens);
  float grey = mix(1.0 - clamp(dens + grain, 0.0, 1.0), L, smoothstep(0.72, 1.0, uP));
  float lamp = 0.1 + 0.82 * pow(smoothstep(1.2, 0.05, length((vUv - vec2(0.5, 0.7)) * asp * 0.86)), 1.3); vec3 safe = uLamp * (0.08 + 0.92 * mix(0.05, grey, sheet)) * lamp;
  // Lines of light where the liquid folds: the ridge of a slow noise, thin as the lamp's mirror image is.
  float s1 = noise(w * vec2(2.4, 5.2) + vec2(uTime * 0.22, uTime * 0.11) + 1.3 * noise(w * 1.7 - uTime * 0.1)), s2 = 1.0 - abs(s1 * 2.0 - 1.0);
  safe += mix(uLamp, vec3(1.0), 0.3) * smoothstep(0.86, 1.0, s2) * smoothstep(0.5, 0.95, noise(w * 1.9 + uTime * 0.16 + 5.0)) * 0.2 * calm * sheet;
  // The light goes on as a tube does: twice a flicker, then day.
  float on = clamp(uOn, 0.0, 1.0), flick = on < 0.12 ? on * 4.0 : on < 0.2 ? 0.12 : on < 0.3 ? 0.62 : on < 0.38 ? 0.4 : smoothstep(0.3, 1.0, on);
  vec3 day = mix(uC1, full, sheet); gl_FragColor = vec4(mix(safe, day, uOn >= 1.0 ? 1.0 : flick), 1.0);
}`;

export default async function mount(el, o, { gone }) {
  const own = el.querySelector(':scope > img, :scope > picture > img'), img = own || (o.of ? document.querySelector(o.of) : null);
  if (!img) throw new Error('needs an <img> inside, or opts.of: the picture of the page to develop');
  let v = 0, on = 0, run = null, s = null, dead = false;
  // The picture may still be loading when it is a loader: the red room is there at once, the sheet when it has come.
  const at = () => { const cs = getComputedStyle(img).objectPosition.split(' ').map((p) => (p.endsWith('%') ? parseFloat(p) / 100 : 0.5)); return [cs[0], 1 - cs[1]]; };
  const place = () => { const a = el.getBoundingClientRect(), b = img.getBoundingClientRect(); return own || !b.width ? [0, 0, 1, 1] : [(b.left - a.left) / a.width, 1 - (b.bottom - a.top) / a.height, b.width / a.width, b.height / a.height]; };
  const blank = Object.assign(document.createElement('canvas'), { width: 2, height: 2 }), x = blank.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 2, 2);
  const put = () => { s.set('uP', v); s.set('uOn', on); s.invalidate(); };
  s = createSurface(el, { frag: FRAG, animate: true, pointer: false, textures: { uPic: img.complete && img.naturalWidth ? img : blank }, uniforms: { uP: 0, uOn: 0, uFrom: o.from || [0.1, 0.9], uLamp: rgb(o.lamp || '#d3170c'), uBox: place(), uAt: at() } });
  const ready = imageReady(img).then(() => { if (dead || gone()) return; s.texture('uPic', img); s.set('uBox', place()); s.set('uAt', at()); }, () => null);
  const ro = new ResizeObserver(() => { s.set('uBox', place()); s.set('uAt', at()); }); ro.observe(el); if (!own) ro.observe(img);
  // The last tenth is the lamp being switched off: until then nothing has its own colours.
  const progress = (t) => { t = Math.min(1, Math.max(0, t)); v = Math.min(1, t / 0.88); on = o.light === false ? 0 : Math.max(0, (t - 0.88) / 0.12); put(); };
  const develop = (seconds = o.seconds ?? 3.2) => { run && run.cancel(); run = tween(0, 1, seconds, progress, (t) => t); run.then(() => { if (!dead && own && o.light !== false) { s.destroy(); done = true; } }); return run; };
  let done = false, io = null;
  if (o.start !== 'held') { io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); ready.then(() => !dead && develop()); } }, { threshold: 0.35 }); io.observe(el); }
  return {
    get surface() { return done ? null : s; }, progress, develop,
    probe() { const was = [v, on]; v = 0.7; on = 0; put(); return () => { [v, on] = was; put(); }; },
    destroy() { dead = true; io && io.disconnect(); ro.disconnect(); run && run.cancel(); done || s.destroy(); },
  };
}
