/* Form & Force kit, bundled by kit.mjs for: studio. SPDX-License-Identifier: MIT */
(function () {
'use strict';
const __ffSrc = (document.currentScript && document.currentScript.src) || location.href;
const __ffParts = (globalThis.__ffParts = globalThis.__ffParts || {});
__ffParts["studio"] = (function () {
// SPDX-License-Identifier: MIT
// studio: a real object, lit the way a photographer lights one, standing on the page's own ground. Soft boxes that the
// material reflects, a shadow gathered from a light with a size, a tone curve, and a camera that goes from shot to shot
// as the texts beside it are read. Bring the thing; the light and the camera are here.
//   <section data-ff="studio" data-ff-opts='{"scene":"jug","light":"window"}'>
//     <img src="jug.jpg" alt="A tall ash-glazed jug">                                        stands until the first frame, and without WebGL
//     <article data-ff-shot='{"turn":-30,"up":8,"away":3.2,"put":[0.22,0]}'>…</article>     one text, one shot
//     <article data-ff-shot='{"turn":40,"up":34,"away":1.4,"at":[0,0.9,0],"lens":85}'>…</article>
//   </section>
// The thing is a model ("src":"chair/chair.gltf"; assets.mjs material brings CC0 ones) or a function of yours, before the kit starts:
//   window.ffScenes = { jug({ THREE, lathe, slab, pbr, load }) { const m = new THREE.Mesh(lathe([[0,0],[.3,0],[.36,.4],[.2,.9],[.24,1]]), pbr({ color: '#cdbfa6', rough: 0.55 })); return m; } };
// It returns an object, or { object, update(k, { t, dt, shot, THREE }) } with k from 0 (first shot) to 1 (last). It is also handed wake(): call it
// when something moves now and then (a hand bends it, a flame burns in one shot), and frames come until it has been quiet for a moment. lathe(profile) turns a
// profile of [radius, height]; slab(w, h, d, edge) is a box whose edges catch light; pbr({ map, normal, rough, metal, ao, repeat, …}) takes
// numbers or files. The whole is set on the ground and scaled to a height of 1 ("fit":false leaves it), so shots are in heights of the thing.
// A shot: turn and up (degrees round it and above it), away (heights), at (what it looks at, [0,0.5,0]), lens (mm, 50), put (where the thing stands
// in the picture, -0.5..0.5 from the middle), key (degrees the main light has moved), glow (exposure, 1), narrow (what differs on a phone).
// The phone moves the thing up and out of the text by itself. No shots inside: a still picture that fills its host, with the options as its shot.
// opts: scene or src, light (softbox | window | overcast | dusk | rim, or a list of panels {turn, up, w, h, power, color}), shadow (0..1, 0.55),
//       tone (neutral | film), moves (true while something in the scene moves by itself), sway (how far the pointer shifts the view, degrees, 0), fit.
// Reduced motion: each text cuts to its shot. Three.js comes from configure({ THREE, GLTFLoader }) or jsDelivr, when the reader is near.
const meta = { near: true, runsStill: true };

const RAD = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const LIGHTS = {   // room: what the walls give back; the first panel is the main light and casts the shadow
  softbox: { room: '#1b1c1f', panels: [{ turn: -48, up: 46, w: 3.4, h: 2.6, power: 15 }, { turn: 84, up: 12, w: 0.7, h: 4.2, power: 9 }, { turn: 180, up: 58, w: 5, h: 1.2, power: 3.5 }] },
  window: { room: '#6d675e', panels: [{ turn: -76, up: 22, w: 1.5, h: 3.4, power: 24, color: '#fff3e2' }, { turn: -50, up: 22, w: 1.1, h: 3.4, power: 20, color: '#fff3e2' }, { turn: 100, up: 30, w: 6, h: 5, power: 0.9, color: '#dfe8f5' }] },
  overcast: { room: '#8f979f', panels: [{ turn: -20, up: 82, w: 9, h: 9, power: 3.4, color: '#f1f6ff' }, { turn: 160, up: 20, w: 9, h: 2, power: 1.2 }] },
  dusk: { room: '#1d2436', panels: [{ turn: -96, up: 7, w: 5, h: 0.9, power: 26, color: '#ff9a55' }, { turn: 60, up: 70, w: 9, h: 7, power: 1.5, color: '#6f8fd6' }] },
  rim: { room: '#050506', panels: [{ turn: 152, up: 26, w: 1.1, h: 4.4, power: 26 }, { turn: -146, up: 18, w: 0.8, h: 4.4, power: 18 }, { turn: -30, up: 78, w: 3, h: 1.2, power: 2.4 }] },
};
const FIRST = { turn: -24, up: 9, away: 3.1, at: [0, 0.5, 0], lens: 50, put: [0, 0], key: 0, glow: 1 };

async function mount(el, o, { still, whileSeen, three }) {
  const poster = el.querySelector(':scope > img, :scope > picture img'), shotEls = [...el.querySelectorAll('[data-ff-shot]')];
  const probe = document.createElement('canvas').getContext('webgl2'); if (!probe) return { destroy() {} };
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  const wantsModel = !!o.src, { THREE, GLTFLoader } = await three(wantsModel ? ['GLTFLoader'] : []);
  const own = [], keep = (x) => (own.push(x), x);                                        // everything that has to be given back

  const view = document.createElement('div'); view.className = 'ff-studio-view';
  const canvas = document.createElement('canvas'); canvas.className = 'ff-canvas';
  if (poster && poster.alt) { canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', poster.alt); } else canvas.setAttribute('aria-hidden', 'true');
  view.append(canvas); el.prepend(view);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = o.tone === 'film' ? THREE.ACESFilmicToneMapping : THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true; renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.02, 200);

  // ---- light: panels in a dark room, seen by every material, and one lamp that stands where the first panel is
  const set = Array.isArray(o.light) ? { room: o.room || '#202124', panels: o.light } : LIGHTS[o.light] || LIGHTS.softbox;
  const at = (turn, up, r) => new THREE.Vector3(Math.sin(turn * RAD) * Math.cos(up * RAD) * r, Math.sin(up * RAD) * r, Math.cos(turn * RAD) * Math.cos(up * RAD) * r);
  const main = set.panels[0], R = 5;
  function surroundings() {
    const room = new THREE.Scene(), dome = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: set.room, side: THREE.BackSide })); room.add(dome);
    for (const p of set.panels) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), new THREE.MeshBasicMaterial({ color: new THREE.Color(p.color || '#ffffff').multiplyScalar(p.power ?? 8), side: THREE.DoubleSide }));
      m.position.copy(at(p.turn, p.up, R)); m.lookAt(0, 0, 0); room.add(m);
    }
    const gen = new THREE.PMREMGenerator(renderer), rt = gen.fromScene(room, 0.012, 0.1, 60); gen.dispose();
    room.traverse((n) => { n.geometry?.dispose(); n.material?.dispose(); }); return rt;
  }
  const env = keep(surroundings()); scene.environment = env.texture;
  const lamp = new THREE.DirectionalLight(main.color || '#ffffff', clamp((main.power ?? 8) / 9, 0.4, 2.4)); lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.radius = 5; lamp.shadow.bias = -0.0004; lamp.shadow.normalBias = 0.012; scene.add(lamp, lamp.target);

  // ---- the thing
  const loader = new THREE.TextureLoader(), wait = [];
  const picture = (url, colour, repeat) => { const p = loader.loadAsync(new URL(url, document.baseURI).href), t = { value: null }; wait.push(p.then((x) => { x.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; if (repeat) x.repeat.set(...[repeat, repeat].flat().slice(0, 2)); t.value = keep(x); })); return t; };
  function pbr({ color = '#ffffff', map, normal, rough = 0.5, metal = 0, ao, bump, repeat, ...rest } = {}) {
    const m = keep(new THREE.MeshPhysicalMaterial({ color, roughness: typeof rough === 'number' ? rough : 1, metalness: typeof metal === 'number' ? metal : 1, ...rest }));
    for (const [slot, src, colour] of [['map', map, true], ['normalMap', normal], ['roughnessMap', typeof rough === 'number' ? null : rough], ['metalnessMap', typeof metal === 'number' ? null : metal], ['aoMap', ao], ['bumpMap', bump]]) {
      if (!src) continue; if (src.isTexture) { m[slot] = src; continue; }
      const t = picture(src, colour, repeat); wait.push(wait[wait.length - 1].then(() => { m[slot] = t.value; m.needsUpdate = true; }));
    }
    return m;
  }
  function lathe(profile, { round = true, segments = 160 } = {}) {
    const pts = profile.map(([x, y]) => new THREE.Vector2(Math.max(x, 1e-4), y));
    return keep(new THREE.LatheGeometry(round && pts.length > 2 ? new THREE.SplineCurve(pts).getPoints(Math.max(48, pts.length * 14)).map((p) => (p.x = Math.max(p.x, 1e-4), p)) : pts, segments));
  }
  function slab(w, h, d, edge = Math.min(w, h, d) * 0.04) {
    const e = Math.min(edge, w / 2.01, h / 2.01, d / 2.01), a = w / 2 - e, b = h / 2 - e, s = new THREE.Shape([[-a, -b], [a, -b], [a, b], [-a, b]].map((p) => new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(d - 2 * e, 1e-4), bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelSegments: 5 }); g.translate(0, 0, -(d - 2 * e) / 2); return keep(g);
  }
  const load = (url) => new GLTFLoader().loadAsync(new URL(url, document.baseURI).href).then((g) => g.scene);
  let woke = -1e4, now = 0, raf = 0, before = 0, seen = false, over = false, dirty = true, time = 0;
  const recipe = !wantsModel && (o.scene ? (window.ffScenes || {})[o.scene] : null);
  if (!wantsModel && !recipe) throw new Error(`no scene "${o.scene || ''}": give opts.src, or window.ffScenes.${o.scene || 'name'} before the kit starts`);
  const made = wantsModel ? await load(o.src) : await recipe({ THREE, lathe, slab, pbr, load, scene, renderer, el, wake: () => { woke = performance.now(); if (seen) ask(); } });
  const thing = made.isObject3D ? made : made.object, update = made.isObject3D ? null : made.update;
  await Promise.all(wait).catch((e) => console.warn(`ff-kit: studio: a texture did not load (${e.message || e.type || 'error'})`));
  thing.traverse((n) => { if (n.isMesh) { n.castShadow = n.receiveShadow = true; } });
  const holder = new THREE.Group(); holder.add(thing); scene.add(holder);
  const size = new THREE.Box3().setFromObject(thing);
  if (o.fit !== false) { const c = size.getCenter(new THREE.Vector3()), k = 1 / Math.max(size.max.y - size.min.y, 1e-3); holder.scale.setScalar(k); holder.position.set(-c.x * k, -size.min.y * k, -c.z * k); }
  scene.updateMatrixWorld(true); size.setFromObject(holder);
  const reach = Math.max(size.max.x - size.min.x, size.max.z - size.min.z, 1), wide = reach * 4.5;
  Object.assign(lamp.shadow.camera, { left: -reach * 1.3, right: reach * 1.3, top: reach * 1.3, bottom: -reach * 1.3, near: Math.max(0.1, 8 - reach * 2.2), far: 8 + reach * 3 }); lamp.shadow.camera.updateProjectionMatrix();

  // ---- the shadow on the ground: many weak lamps, spread over the panel and a few over the sky, summed on a sheet seen from above
  const N = 512, sheet = [0, 1].map(() => keep(new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, depthBuffer: true })));
  const above = new THREE.OrthographicCamera(-wide / 2, wide / 2, wide / 2, -wide / 2, 0.01, 40); above.position.y = 20; above.up.set(0, 0, -1); above.lookAt(0, 0, 0);
  const plane = keep(new THREE.PlaneGeometry(wide, wide)), catcher = new THREE.Mesh(plane, keep(new THREE.ShadowMaterial({ opacity: 1 }))); catcher.rotation.x = -Math.PI / 2; catcher.receiveShadow = true;
  const ground = new THREE.Mesh(plane, keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uSum: { value: sheet[0].texture }, uMuch: { value: o.shadow ?? 0.55 }, uTint: { value: new THREE.Color(o.shadowColor || '#000000') } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform sampler2D uSum; uniform float uMuch; uniform vec3 uTint; void main(){ float d = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(uTint, clamp(texture2D(uSum, vUv).a, 0.0, 1.0) * uMuch * (1.0 - smoothstep(0.55, 1.0, d))); }' })));
  ground.rotation.x = -Math.PI / 2; ground.position.y = 0.0006; ground.renderOrder = -1; scene.add(ground);
  const flat = new THREE.Scene(), blend = keep(new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, toneMapped: false, uniforms: { uOne: { value: sheet[1].texture }, uPart: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform sampler2D uOne; uniform float uPart; void main(){ gl_FragColor = texture2D(uOne, vUv) * uPart; }' }));
  const quad = keep(new THREE.PlaneGeometry(2, 2)); flat.add(new THREE.Mesh(quad, blend)); const lens2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const unseen = keep(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); let keyTurn = 0;
  const lampAt = (turn, up) => { lamp.position.copy(at(turn, up, 8)); lamp.target.position.set(0, 0.35, 0); lamp.target.updateMatrixWorld(); lamp.updateMatrixWorld(); };
  const golden = 2.39996, FULL = 128;
  function gather(n) {
    if ((o.shadow ?? 0.55) <= 0) return;
    const worn = []; thing.traverse((x) => { if (x.isMesh) { worn.push([x, x.material]); x.material = unseen; } });
    const envWas = scene.environment, tone = renderer.toneMapping; scene.environment = null; renderer.toneMapping = THREE.NoToneMapping; ground.visible = false; scene.add(catcher);
    const spread = Math.max(main.w, main.h) / R / 2 / RAD * 0.8, high = Math.max(main.up, 14), auto = renderer.autoClear;
    renderer.setRenderTarget(sheet[0]); renderer.clear(); lamp.shadow.radius = 9; lamp.shadow.bias = -0.0002; lamp.shadow.normalBias = 0;
    for (let i = 0; i < n; i++) {
      const sky = i % 2 === 1, r = Math.sqrt((i + 0.5) / n), a = i * golden;
      if (sky) lampAt((a / RAD) % 360, mix(84, 24, r)); else lampAt(main.turn + keyTurn + Math.cos(a) * r * spread, clamp(high + Math.sin(a) * r * spread, 12, 88));
      renderer.autoClear = true; renderer.setRenderTarget(sheet[1]); renderer.render(scene, above);
      renderer.autoClear = false; renderer.setRenderTarget(sheet[0]); blend.uniforms.uPart.value = 1 / n; renderer.render(flat, lens2);
    }
    renderer.setRenderTarget(null); renderer.autoClear = auto; renderer.toneMapping = tone; scene.remove(catcher); ground.visible = true; scene.environment = envWas; worn.forEach(([x, m]) => { x.material = m; });
    Object.assign(lamp.shadow, { radius: 5, bias: -0.0004, normalBias: 0.012 }); lampAt(main.turn + keyTurn, high);
  }

  // ---- the camera
  const base = { ...FIRST, ...Object.fromEntries(Object.keys(FIRST).filter((k) => k in o).map((k) => [k, o[k]])) };
  const read = (s) => { let v = {}; try { v = JSON.parse(s); } catch { console.warn('ff-kit: studio: a data-ff-shot is not JSON'); } return v; };
  const said = shotEls.map((s) => read(s.dataset.ffShot)); let shots = [], W = 1, H = 1, tall = false;
  function frame() {
    const r = canvas.getBoundingClientRect(); W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height)); tall = W / H < 0.85;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.6e6 / (W * H)))); renderer.setSize(W, H, false); camera.aspect = W / H;
    let last = base; shots = (said.length ? said : [{}]).map((s) => { const full = { ...last, ...s }; last = full; const x = { ...full, ...(tall ? s.narrow || {} : {}) }; if (tall && !(s.narrow && s.narrow.put) && said.length) x.put = [0, 0.17]; return x; });
  }
  // Between two texts the camera travels; while one is in the middle of the screen it rests.
  function place() {
    if (shotEls.length < 2) return 0;
    const mid = innerHeight / 2, c = shotEls.map((s) => { const r = s.getBoundingClientRect(); return r.top + r.height / 2 - mid; });
    if (c[0] >= 0) return 0; const n = c.findIndex((v) => v > 0); if (n < 0) return c.length - 1;
    const t = -c[n - 1] / (c[n] - c[n - 1]); return n - 1 + (still ? Math.round(t) : (() => { const x = clamp((t - 0.16) / 0.68); return x * x * (3 - 2 * x); })());
  }
  const at3 = new THREE.Vector3(), nod = { x: 0, y: 0, wx: 0, wy: 0 };
  function aim(k) {
    const i = Math.min(Math.floor(k), shots.length - 1), a = shots[i], b = shots[Math.min(i + 1, shots.length - 1)], t = k - i, m = (n) => mix(a[n], b[n], t);
    const lens = m('lens'), fov = 2 * Math.atan(12 / lens) / RAD, away = m('away') * (lens / 50);               // a longer lens stands further back: the thing keeps its size, the space gets flatter
    const half = Math.tan((fov / 2) * RAD), want = Math.min(half * 1.15, Math.max(half * camera.aspect, (reach * 0.66) / away));      // a frame that stands upright sees the whole width of the thing, and no more than that
    camera.fov = Math.min(70, camera.aspect < 1.15 ? 2 * Math.atan(want / camera.aspect) / RAD : fov);
    at3.set(...[0, 1, 2].map((n) => mix(a.at[n], b.at[n], t))); camera.position.copy(at(m('turn') + nod.x, clamp(m('up') + nod.y, -80, 88), away)).add(at3); camera.lookAt(at3);
    camera.setViewOffset(W, H, -mix(a.put[0], b.put[0], t) * W, mix(a.put[1], b.put[1], t) * H, W, H); camera.updateProjectionMatrix();
    renderer.toneMappingExposure = m('glow'); const key = m('key'); if (Math.abs(key - keyTurn) > 0.4) { keyTurn = key; scene.environmentRotation.y = key * RAD; return true; } return false;
  }

  const draw = () => renderer.render(scene, camera);
  function tick(ms) {
    raf = 0; if (over) return;
    const dt = clamp((ms - before) / 1000, 0.001, 0.05); before = ms; const to = place(), k = still ? 1 : 1 - Math.exp(-dt * 6.5);
    now = Math.abs(to - now) < 0.0006 ? to : mix(now, to, k); nod.x = mix(nod.x, nod.wx, k * 0.6); nod.y = mix(nod.y, nod.wy, k * 0.6);
    const turned = aim(now), lively = o.moves || ms - woke < 160, alive = !!update && (lively || dirty || now !== to); if (!still) time += dt;
    if (update) update(shots.length > 1 ? now / (shots.length - 1) : 0, { t: time, dt, shot: Math.round(now), THREE });
    if (turned || alive) gather(lively || now !== to ? 16 : FULL); draw(); dirty = false;
    if (seen && (now !== to || Math.abs(nod.x - nod.wx) + Math.abs(nod.y - nod.wy) > 0.02 || ms - woke < 160 || (o.moves && !still && !document.documentElement.classList.contains('ff-paused')))) ask();
    else if (update && !o.moves) { gather(FULL); draw(); }
  }
  const ask = () => { if (!raf && !over) raf = requestAnimationFrame(tick); };
  const size2 = new ResizeObserver(() => { frame(); dirty = true; ask(); });
  const point = (e) => { if (still || !o.sway || e.pointerType === 'touch') return; nod.wx = (e.clientX / innerWidth - 0.5) * 2 * o.sway; nod.wy = (e.clientY / innerHeight - 0.5) * o.sway; ask(); };
  const scrolled = () => seen && ask(), lost = (e) => { e.preventDefault(); el.classList.remove('is-lit'); };
  frame(); lampAt(main.turn, Math.max(main.up, 14)); now = place(); aim(now); if (update) update(shots.length > 1 ? now / (shots.length - 1) : 0, { t: 0, dt: 0, shot: Math.round(now), THREE });
  gather(FULL); await renderer.compileAsync?.(scene, camera); draw(); el.classList.add('is-lit'); size2.observe(view);
  const unsee = whileSeen(view, (on) => { seen = on; if (on) { before = performance.now(); ask(); } });
  addEventListener('scroll', scrolled, { passive: true }); addEventListener('pointermove', point, { passive: true }); canvas.addEventListener('webglcontextlost', lost);

  return {
    THREE, scene, camera, thing, surface: { render: draw }, refresh() { gather(FULL); draw(); },
    destroy() {
      over = true; cancelAnimationFrame(raf); size2.disconnect(); unsee(); removeEventListener('scroll', scrolled); removeEventListener('pointermove', point); canvas.removeEventListener('webglcontextlost', lost);
      scene.traverse((n) => { if (n.isMesh) { n.geometry?.dispose(); for (const m of [n.material].flat()) { for (const v of Object.values(m || {})) if (v && v.isTexture) v.dispose(); m?.dispose?.(); } } });
      own.forEach((x) => x.dispose?.()); lamp.dispose(); renderer.dispose(); renderer.forceContextLoss(); view.remove(); el.classList.remove('is-lit');
    },
  };
}

return { meta, default: mount };
})();
// SPDX-License-Identifier: MIT
// Form & Force kit: the loader. Mounts every [data-ff="<part>"] on the page,
// gives each part GSAP (and the plugins it needs), the project's motion tokens
// and the reduced-motion answer, and keeps a destroy for every route change.
//
//   <link rel="stylesheet" href="ff-kit/ff-kit.css">
//   <script type="module" src="ff-kit/ff-kit.js"></script>          mounts on load
//   <script src="ff-kit/ff-kit.bundle.js" defer></script>            the same as one classic script
//                                                                    (kit.mjs add writes it); works from file://
//
//   import { configure, scope } from './ff-kit/ff-kit.js';           imported, it does nothing until it is called,
//   import * as waterline from './ff-kit/moments/waterline.js';      on a server as in a browser
//   configure({ gsap, ScrollTrigger, SplitText, Lenis,               bundler projects hand in GSAP
//     parts: { waterline } });                                       and the parts
//   const stop = scope(rootElement);  ...  stop();                   per route / component
//   autoStart();                                                     or what the script tag does: the whole page
//
// GSAP comes from, in order: configure(), window.gsap (script tags), then the
// versioned files under <meta name="ff-gsap" content="/vendor/gsap/">, else
// jsDelivr (gsap@3.15.1, with its integrity hash). All GSAP plugins are free since 3.13.
// Lenis, for <html data-ff-smooth>, the same way: configure({ Lenis }), window.Lenis,
// <meta name="ff-lenis" content="/vendor/lenis/">, else jsDelivr.
//
// Marks: <html class="ff-js"> once it starts, "ff-ready" while no part is still
// being mounted, "ff-safe" at most 2.5 s after the page's own start. A root
// mounted later gets the same 2.5 s through data-ff-held on its parts. Either
// way nothing a part hides can stay hidden.
// Each part host gets data-ff-mounted, data-ff-still="reduced|coarse|narrow"
// when it shows its finished state instead of moving, or data-ff-failed="<why>".
// Parts never run under prefers-reduced-motion or <html data-motion="reduce">:
// the settled page is the base CSS. pause() and resume() hold and release what
// moves by itself (<html class="ff-paused">).

const HERE = __ffSrc;   // kit.mjs bundle puts the classic script's own address here
const BASE = HERE ? new URL('./', HERE).href : '';   // none in a server's CommonJS bundle: the parts come from configure() there
const CDN = { gsap: 'https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/', lenis: 'https://cdn.jsdelivr.net/npm/lenis@1.3.31/dist/' };
const THREE_AT = 'https://cdn.jsdelivr.net/npm/three@0.188.0/';   // its module files are built on request, so they carry no hash: hand in your own copy with configure() to serve it yourself
const HOLD = 2500;           // ms a part may keep its content hidden while it loads
const html = () => document.documentElement;
const injected = {}, parts = {}, bases = {};
const known = new Set();     // every host a mount has taken on, until it is destroyed

function configure(libs = {}) {
  for (const [k, v] of Object.entries(libs)) {
    if (k === 'gsapBase' || k === 'lenisBase') bases[k.slice(0, -4)] = String(v).replace(/\/?$/, '/');
    else if (k === 'parts') Object.assign(parts, v);
    else injected[k] = v;
  }
}

// ---- motion tokens -------------------------------------------------------
// The project's character (motion_tokens.mjs) as GSAP values: durations in
// seconds and the CSS cubic-bezier curves as ease functions.
function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t, sy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) { const e = sx(t) - x, d = dx(t); if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break; t -= e / d; }
    let lo = 0, hi = 1;
    if (Math.abs(sx(t) - x) > 1e-4) { t = x; for (let i = 0; i < 20; i++) { const v = sx(t); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; } }
    return sy(t);
  };
}
const curve = (v, fallback) => {
  const m = /cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/.exec(v || '');
  return m ? bezier(+m[1], +m[2], +m[3], +m[4]) : fallback;
};
const seconds = (v, fallback) => {
  const m = /([\d.]+)\s*(ms|s)?/.exec(v || '');
  return m ? (m[2] === 's' ? +m[1] : +m[1] / 1000) : fallback;
};
// CSS linear(0, 0.5 20%, 1) as an ease function: how motion_tokens.mjs writes a spring. Null when it is not one.
function linear(v) {
  const m = /linear\(([^)]*)\)/.exec(v || '');
  if (!m) return null;
  const pts = [];
  for (const stop of m[1].split(',')) {
    const bits = stop.trim().split(/\s+/), at = bits.filter((b) => b.endsWith('%')), y = bits.filter((b) => !b.endsWith('%'));
    if (y.length !== 1 || y[0] === '' || !Number.isFinite(+y[0]) || at.length > 2) return null;
    for (const a of at.length ? at : [null]) pts.push({ x: a === null ? null : parseFloat(a) / 100, y: +y[0] });
  }
  if (pts.length < 2) return null;
  pts[0].x ??= 0; pts[pts.length - 1].x ??= 1;
  let far = -Infinity;
  for (const p of pts) if (p.x !== null) far = p.x = Math.max(far, p.x);   // a stop never lies before the one it follows
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].x !== null) continue;
    let j = i; while (pts[j].x === null) j++;
    const a = pts[i - 1].x, step = (pts[j].x - a) / (j - i + 1);      // stops without a place share the gap evenly
    for (let k = i; k < j; k++) pts[k].x = a + step * (k - i + 1);
  }
  return (x) => {
    let i = 1; while (i < pts.length - 1 && pts[i].x <= x) i++;
    const a = pts[i - 1], b = pts[i];
    if (x <= a.x) return a.y; if (x >= b.x) return b.y;
    return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
  };
}
// enter, exit: arriving, and fading where it stands; leave: going out of the frame for good; spring, springDur: what a
// hand let go of. delays(i) is when item i of a set starts: each gap is decay times the one before it.
function tokens(el = html()) {
  const cs = getComputedStyle(el);
  const get = (n) => cs.getPropertyValue(n).trim();
  const move = seconds(get('--dur-move'), 0.45), enter = curve(get('--ease-enter'), 'expo.out');
  const step = seconds(get('--stagger-step'), 0.06), d = parseFloat(get('--stagger-decay')), decay = d >= 0 && d < 1 ? d : 1;
  return {
    scene: seconds(get('--dur-scene'), 0.9),
    move,
    moveOut: seconds(get('--dur-move-out'), move * 0.7),
    quick: seconds(get('--dur-quick'), 0.22),
    enter,
    exit: curve(get('--ease-exit'), 'power2.out'),
    leave: curve(get('--ease-leave'), 'power2.in'),
    travel: curve(get('--ease-move'), 'power3.inOut'),
    spring: linear(get('--spring')) || curve(get('--spring'), enter),
    springDur: seconds(get('--spring-dur'), 0.6),
    stagger: step,
    decay,
    delays: (i) => (decay < 1 ? (step * (1 - decay ** i)) / (1 - decay) : step * i),
    distance: parseFloat(get('--travel-lg')) || 40,
  };
}

// ---- environment ---------------------------------------------------------
const mq = (q) => matchMedia(q);
const reduced = () => html().dataset.motion === 'reduce' || mq('(prefers-reduced-motion: reduce)').matches;
const coarse = () => mq('(pointer: coarse)').matches || !mq('(hover: hover)').matches;
const narrow = (w = 900) => innerWidth < w;

const PLUGIN_FILES = { ScrollTrigger: 'ScrollTrigger', SplitText: 'SplitText', Flip: 'Flip', Observer: 'Observer', ScrambleTextPlugin: 'ScrambleTextPlugin', DrawSVGPlugin: 'DrawSVGPlugin', MotionPathPlugin: 'MotionPathPlugin', MorphSVGPlugin: 'MorphSVGPlugin', Draggable: 'Draggable', InertiaPlugin: 'InertiaPlugin', CustomEase: 'CustomEase' };
// The pinned jsDelivr files, by hash: a file that has changed does not run. Change these with the versions in CDN.
const SRI = {
  gsap: '3vCAhD+a3BOliP3QqjQINn6ZWiZxoqu0WFxX5ZQZgqekDZuSb1mJBrrLMmu94H8f',
  ScrollTrigger: 'H2WL1iy/jKQQ7MTHU2hskZKNHTYWWD/KgKE1vCNnaWY8An2ESTh23KN/fTp8XS3j',
  SplitText: 'e98MX/fxZrUXA/6T+aCptryLfHgR2FpEmWxDbbPloHT0Qg79dEXKdLJ/iwD2lzxs',
  Flip: 'xR88kf2b8M3o5d6ggk7esxOrWIOpcbo46xvxry4lyanM4R2V7ZMwCgrEwNOfsQt0',
  Observer: 'UtVTjqTKchB107q18OsU9WAYyzAL7xSZtyd6olQxZOEz4umUzrJAOggk+9gA6xrT',
  ScrambleTextPlugin: 'UHVs9mYuuHHEbb0uaj7lbTD4NacAS/SojrIA22Suvx/scxF+a/RqCKE6+N5y7KV7',
  DrawSVGPlugin: 'fynVx3iMchteqKcx/rkUAX8fWugxllTPhisYGTDw03tf1trspBGOvlurai60MD4A',
  MotionPathPlugin: '0PduWGnsKRJBzpu9A/sXL5KEIA1ukwvw/hQ0ygysO756Lfz8NyWKvPuWuwVjdJFX',
  MorphSVGPlugin: 'D/iaHaqUikMvdBo5eXXSbjpM4dcKQQvKZ+2tSVwkkHtuGBMGF0NbCY0I2vHTMWSo',
  Draggable: 'qbuvwkxnIs50zDsDvk2xdRVJ8sxUoiykmhVL5h63Gxat7wSF2PWtJMdLLUXHYIe0',
  InertiaPlugin: 'Mp2wh0438T8F9sCJwvwEKnZYhLf5KoH2pqqeAbQHsVh8YMPGm2xcniRhHU7CIzDA',
  CustomEase: '++5sT9DVSABtc1XZtcb93Mq1PG0sp9qyiFZKq393rPM85QHjGHCtFM3Yr2f1QOk0',
  lenis: 'Gfv1kMCtbNe3yzRcJh/dznZv3jIZVOzOBkjIX1ZBUfwaeHv4sKshMgw4Ag774CNv',
};
const loading = {};
// One library file, asked for once: from where the page says it lives, else from jsDelivr with its hash.
function library(lib, file) {
  const meta = document.querySelector(`meta[name="ff-${lib}"]`);
  const base = bases[lib] || (meta ? new URL(meta.content.replace(/\/?$/, '/'), document.baseURI).href : CDN[lib]), src = `${base}${file}.min.js`;
  loading[src] ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    if (base === CDN[lib]) { s.integrity = `sha384-${SRI[file]}`; s.crossOrigin = 'anonymous'; }
    s.src = src; s.async = false;
    s.onload = resolve; s.onerror = () => { delete loading[src]; s.remove(); reject(new Error(`could not load ${src}`)); };   // a later mount may ask again
    document.head.appendChild(s);
  });
  return loading[src];
}
async function loadGsap(needs = []) {
  if (!injected.gsap && !window.gsap) await library('gsap', 'gsap');
  const gsap = injected.gsap || window.gsap;
  const out = { gsap };
  for (const name of needs) {
    let plugin = injected[name] || window[name];
    if (!plugin) {
      if (!PLUGIN_FILES[name]) throw new Error(`unknown GSAP plugin ${name}`);
      await library('gsap', PLUGIN_FILES[name]);
      plugin = window[name];
    }
    if (!plugin) throw new Error(`${name} did not load`);
    gsap.registerPlugin(plugin);
    out[name] = plugin;
  }
  return out;
}

// Three.js, for the parts that are places or things. One copy for the page: configure({ THREE, GLTFLoader }) from the
// project's own packages, else the versioned module files.
async function three(addons = []) {
  const out = { THREE: injected.THREE || await import(/* webpackIgnore: true */ /* @vite-ignore */ `${THREE_AT}+esm`) };
  for (const a of addons) out[a] = injected[a] || (await import(/* webpackIgnore: true */ /* @vite-ignore */ `${THREE_AT}examples/jsm/loaders/${a}.js/+esm`))[a];
  return out;
}

// ---- pausing ---------------------------------------------------------------
const paused = () => html().classList.contains('ff-paused');
const said = () => document.dispatchEvent(new CustomEvent('ff:motion'));   // the parts and surfaces that run by themselves listen for it
let stopped = [];            // endless tweens no part holds itself (a part the project has rewritten)
const endless = (t) => t.repeat() === -1 && !t.paused() && (t.getChildren ? t.getChildren(true, true, false) : [t]).some((c) => c.targets().some((n) => n && n.closest && n.closest('[data-ff]')));
// For a pause button (WCAG 2.2.2): holds what moves by itself, the loops, intervals and living surfaces. An entrance
// under way finishes, so nothing is frozen half hidden; what the reader's own scroll or hand moves still follows it;
// ScrollTrigger is not touched, so every pin and position is where it was.
function pause() {
  if (paused()) return;
  html().classList.add('ff-paused'); said();
  const gsap = injected.gsap || window.gsap;
  stopped = gsap ? gsap.globalTimeline.getChildren(true, true, true).filter(endless) : [];
  stopped.forEach((t) => t.pause());
}
function resume() {
  if (!paused()) return;
  html().classList.remove('ff-paused'); said();
  stopped.forEach((t) => t.parent && t.resume());   // no parent: killed meanwhile
  stopped = [];
}
// For a part that runs by itself: fn(true) while its host is on screen and nothing is paused, fn(false) when not.
function whileSeen(el, fn) {
  let seen = !('IntersectionObserver' in window), on = null;
  const tell = () => { const v = seen && !paused(); if (v !== on) { on = v; fn(v); } };
  const io = seen ? null : new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; tell(); });
  io && io.observe(boxOf(el));
  document.addEventListener('ff:motion', tell);
  tell();
  return () => { io && io.disconnect(); document.removeEventListener('ff:motion', tell); };
}

// ---- mounting --------------------------------------------------------------
function opts(el) {
  try { return JSON.parse(el.dataset.ffOpts || '{}'); } catch { console.warn(`ff-kit: bad data-ff-opts on ${el.dataset.ff}`); return {}; }
}
// Which folder a part lives in (scripts/catalog.json is the catalogue; this list only routes the import).
const SURFACES = new Set(['liquid-mark', 'written', 'coil', 'image-dissolve', 'liquid-reveal', 'disperse', 'lens', 'material-seam', 'hung-prints', 'raking-light', 'cut-and-whole', 'set-in-words', 'unfold', 'growth-rings', 'woven-name',
  'studio', 'engraving', 'halftone', 'reeded-glass', 'pool-light', 'window-light', 'cut-paper', 'cast-glass', 'darkroom', 'held-to-light', 'marbled', 'slit-sheet', 'wood-type', 'hanging-threads', 'carved-bar', 'blind-relief']);
const importPart = (id) => {
  if (!/^[a-z0-9-]+$/.test(id || '')) return Promise.reject(new Error(`bad part id "${id}"`));
  const bundled = parts[id] || (globalThis.__ffParts && globalThis.__ffParts[id]);   // handed to configure(), or inline in ff-kit.bundle.js
  if (bundled) return Promise.resolve(bundled);
  if (globalThis.__ffParts) return Promise.reject(new Error(`"${id}" is not in ff-kit.bundle.js: run node kit.mjs add ${id}`));
  return import(/* webpackIgnore: true */ /* @vite-ignore */ new URL(`${SURFACES.has(id) ? 'surfaces' : 'moments'}/${id}.js`, BASE).href);
};

// Loading a part (its module and the GSAP plugins it names) can run in parallel;
// mounting cannot. ScrollTrigger works out each trigger's position when it is
// made, so pinned parts have to be made top to bottom or the ones further down
// measure a page that their pins have not lengthened yet.
async function prepare(el) {
  const mod = await importPart(el.dataset.ff);
  const meta = mod.meta || {};
  return { mod, meta, libs: meta.gsap ? await loadGsap(meta.gsap) : {} };
}

// Why a part shows its finished state instead of moving, or '' when it moves.
const stillReason = (meta) => (reduced() ? 'reduced' : (meta.pointer && coarse()) ? 'coarse' : (meta.minWidth && innerWidth < meta.minWidth) ? 'narrow' : '');
// A part that has to load a picture (meta.near) waits until the reader is a screen away from it, so a lazy
// picture far down the page neither loads early nor holds up the parts after it. A part that also pins must not
// wait to do it (everything below would be measured without its pin): it pins at once and calls near() itself.
const near = (el) => new Promise((resolve) => {
  if (!('IntersectionObserver' in window)) return resolve();
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting) || !el.isConnected) { io.disconnect(); resolve(); } }, { rootMargin: '100% 0px' });
  io.observe(boxOf(el));
});
// A host that is display: contents has no box of its own: what is on screen is its first child that has one.
const boxOf = (el) => (el.getClientRects().length ? el : [...el.querySelectorAll('*')].find((n) => n.getClientRects().length) || el);

// One call to mountAll(), scope() or mount(): its root, the hosts it has taken on and its own clock. Until its part has
// mounted a host is held (data-ff-held: ff-kit.css hides what is about to arrive), and after HOLD it is shown whatever
// happens; a part that arrives later than that is late, and an entrance would take away what is already being read.
const calls = new Set();
function begin(root, page = false) {
  if (!root) throw new Error('ff-kit: no root to mount in');
  window.ffKit ||= kit;
  const c = html().classList, call = { root, page, els: new Set(), over: false, late: false };
  if (page) c.add('ff-js');                                      // the whole page is held from now, before its parts are even counted
  else if (!c.contains('ff-js')) c.add('ff-js', 'ff-safe');      // only this root's parts are, one by one
  c.remove('ff-ready');
  arm(call);
  calls.add(call);
  return call;
}
function arm(call) {
  call.timer = setTimeout(() => { call.late = true; if (call.page) html().classList.add('ff-safe'); call.els.forEach(letGo); }, HOLD);
}
function end(call) {
  if (call.over) return;
  call.over = true;
  clearTimeout(call.timer); calls.delete(call);
  call.els.forEach(letGo);
  if (call.page) html().classList.add('ff-safe');
  if (!calls.size) html().classList.add('ff-ready');
}
const letGo = (el) => { delete el.dataset.ffHeld; };
const take = (call, el) => { known.add(el); call.els.add(el); if (!el.__ff && !call.late && !reduced()) el.dataset.ffHeld = '1'; };

function start(el, ready, late) {
  if (el.__ff) return el.__ff;
  const id = el.dataset.ff, run = (el.__ffRun = {});
  known.add(el);
  const gone = () => el.__ffRun !== run;       // destroyed, or mounted again, while this one was still loading
  el.__ff = (async () => {
    try {
      const { mod, meta, libs } = await (ready || prepare(el));
      if (gone()) return { destroy() {} };
      el.__ffMeta = meta;
      const why = stillReason(meta);
      const lib = { ...libs, tokens: tokens(el), reduced, coarse, narrow, near, whileSeen, three, gone, still: why, late: late(), kitBase: BASE };
      if (why) el.dataset.ffStill = why;
      if (why && !meta.runsStill) { el.dataset.ffMounted = '1'; return { destroy() {} }; }
      if (meta.near) { el.dataset.ffWaiting = '1'; await near(el); delete el.dataset.ffWaiting; if (gone()) return { destroy() {} }; }
      const api = (await mod.default(el, opts(el), lib)) || {};
      if (gone()) { try { api.destroy && api.destroy(); } catch { /* it never showed */ } return { destroy() {} }; }
      el.dataset.ffMounted = '1';
      el.ffPart = api;
      if (el.getClientRects().length && !el.offsetHeight && el.offsetHeight !== undefined) console.warn(`ff-kit: ${id} runs in a host with no height, so nothing of it can be seen: give the host one`);
      return api;
    } catch (e) {
      if (gone()) return { destroy() {} };
      el.dataset.ffFailed = String(e && e.message || e).slice(0, 160);
      console.warn(`ff-kit: ${id} failed: ${el.dataset.ffFailed}`);
      return { destroy() {} };
    } finally { if (!gone()) letGo(el); }
  })();
  return el.__ff;
}

async function mount(el) {
  const call = begin(el);
  take(call, el);
  try { return await start(el, null, () => call.late); } finally { end(call); }
}

function destroy(el) {
  const api = el.ffPart;
  try { api && api.destroy && api.destroy(); } catch (e) { console.warn(`ff-kit: ${el.dataset.ff} destroy failed: ${e.message}`); }
  delete el.ffPart; delete el.__ff; delete el.__ffRun; delete el.__ffMeta;
  for (const k of ['ffMounted', 'ffStill', 'ffWaiting', 'ffFailed', 'ffHeld']) delete el.dataset[k];
  known.delete(el);
  calls.forEach((c) => c.els.delete(el));
}

function destroyAll(root = document) {
  const inside = (n) => root === document || (n !== document && root.contains(n));
  for (const c of [...calls]) if (inside(c.root)) end(c);      // a mount still under way stops here
  for (const el of [...known]) if (inside(el)) destroy(el);
  if (root !== document) return;
  html().classList.remove('ff-ready', 'ff-opening');            // an opening that was still loading would hold its cover
  smooth(false);
  started = null;
}

// GSAP may be the page's own (script tags) or the project's (configure): either way its ScrollTrigger is told
// when the page's height is final.
const trigger = () => injected.ScrollTrigger || window.ScrollTrigger;
const refresh = () => { const st = trigger(); if (st) { st.sort(); st.refresh(); } };

async function run(call) {
  const { root } = call;
  if (call.over) return;
  const els = [...(root.matches && root.matches('[data-ff]') ? [root] : []), ...root.querySelectorAll('[data-ff]')];
  els.forEach((el) => take(call, el));
  if (html().hasAttribute('data-ff-smooth')) smooth();
  const ready = els.map((el) => { const p = prepare(el); p.catch(() => {}); return p; });
  for (let i = 0; i < els.length; i++) {
    const meta = await ready[i].then((r) => r.meta, () => ({}));
    if (call.over) return;                        // stopped: whoever stopped it has cleaned up, and may have begun again
    if (!call.els.has(els[i])) continue;          // destroyed while it waited its turn
    const m = start(els[i], ready[i], () => call.late);
    if (meta.holds) clearTimeout(call.timer);     // an opening: the page's own parts wait for it, so their clock starts when it leaves
    if (!meta.near) await m;
    if (meta.holds && !call.over) arm(call);
  }
  if (call.over) return;
  refresh();
  document.fonts && document.fonts.ready.then(refresh);
  if (document.readyState !== 'complete') addEventListener('load', refresh, { once: true });
  watch();
  html().dataset.ffParts = String(known.size);
  end(call);
}

async function mountAll(root = document) {
  await run(begin(root));
  return () => destroyAll(root);
}

// For a component or a route: holds and mounts everything inside root and returns its stop function at once, so
// leaving before the parts have finished loading leaves nothing behind.
function scope(root) {
  const call = begin(root);
  run(call);
  return () => { end(call); destroyAll(root); };
}

// The whole page, as the script tag does it: everything that will arrive is held from this moment, and the parts
// mount once the document is there.
let started = null;
function autoStart() {
  if (started || typeof document === 'undefined') return started;
  const call = begin(document, true);
  started = new Promise((r) => { document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r, { once: true }) : r(); }).then(() => run(call));
  return started;
}

// Turning a tablet, widening a window or changing the reduced-motion setting changes which parts may move.
let watching = false, again = 0;
function watch() {
  if (watching) return;
  watching = true;
  const reconsider = () => {
    clearTimeout(again);
    again = setTimeout(async () => {
      let changed = false;
      if (reduced()) unglide(); else if (wanted) smooth();
      for (const el of [...known]) {
        if (!el.__ffMeta || !el.isConnected) continue;
        if ((el.dataset.ffStill || '') === stillReason(el.__ffMeta)) continue;
        changed = true;
        destroy(el);
        await start(el, null, () => false);
      }
      if (changed) refresh();
    }, 250);
  };
  addEventListener('resize', reconsider);
  mq('(prefers-reduced-motion: reduce)').addEventListener('change', reconsider);
  new MutationObserver(reconsider).observe(html(), { attributes: true, attributeFilter: ['data-motion'] });   // the page's own motion switch
}

// Smooth scrolling is opt-in (<html data-ff-smooth>, or smooth()) and never runs under reduced motion: it stops when
// that is asked for and comes back when it is not. destroyAll() or smooth(false) ends it.
let wanted = false, asked = 0, glide = null;
const unglide = () => { asked++; glide && glide(); glide = null; };
async function smooth(on = true) {
  wanted = on;
  if (on) watch();
  if (!on || reduced()) return unglide();
  if (glide) return;
  const mine = ++asked;
  try {
    const { gsap, ScrollTrigger } = await loadGsap(['ScrollTrigger']);
    if (!injected.Lenis && !window.Lenis) await library('lenis', 'lenis');
    if (mine !== asked) return;       // ended, or asked for again, while it was loading
    const lenis = new (injected.Lenis || window.Lenis)({ autoRaf: false, anchors: true });
    const tick = (t) => lenis.raf(t * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    window.ffLenis = lenis;
    glide = () => { gsap.ticker.remove(tick); gsap.ticker.lagSmoothing(500, 33); lenis.destroy(); if (window.ffLenis === lenis) delete window.ffLenis; };
  } catch (e) { console.warn(`ff-kit: smooth scrolling off: ${e.message}`); }
}

const kit = { mount, mountAll, scope, destroy, destroyAll, configure, tokens, autoStart, smooth, pause, resume };
// The page's own script tag starts the kit; an app that imports this module calls it. The tag is what tells them apart:
// a module script of the page whose address is this file's. Its name has to match as well, because a bundler folds the
// module into a script that is the page's own too. ff-kit.bundle.js starts itself (kit.mjs writes its last lines).
const tagged = () => typeof document !== 'undefined' && HERE && new URL(HERE).pathname.endsWith('/ff-kit.js') && [...document.querySelectorAll('script[type="module"][src]')].some((s) => s.src === HERE);
if (tagged()) { window.ffKit = kit; if (!window.ffKitManual) autoStart(); }

window.ffKit = kit;
if (!window.ffKitManual) autoStart();
})();
