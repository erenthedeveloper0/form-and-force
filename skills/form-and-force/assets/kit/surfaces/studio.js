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
export const meta = { near: true, runsStill: true };

const RAD = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const LIGHTS = {   // room: what the walls give back; the first panel is the main light and casts the shadow
  softbox: { room: '#1b1c1f', panels: [{ turn: -48, up: 46, w: 3.4, h: 2.6, power: 15 }, { turn: 84, up: 12, w: 0.7, h: 4.2, power: 9 }, { turn: 180, up: 58, w: 5, h: 1.2, power: 3.5 }] },
  window: { room: '#6d675e', panels: [{ turn: -76, up: 22, w: 1.5, h: 3.4, power: 24, color: '#fff3e2' }, { turn: -50, up: 22, w: 1.1, h: 3.4, power: 20, color: '#fff3e2' }, { turn: 100, up: 30, w: 6, h: 5, power: 0.9, color: '#dfe8f5' }] },
  overcast: { room: '#8f979f', panels: [{ turn: -20, up: 82, w: 9, h: 9, power: 3.4, color: '#f1f6ff' }, { turn: 160, up: 20, w: 9, h: 2, power: 1.2 }] },
  dusk: { room: '#1d2436', panels: [{ turn: -96, up: 7, w: 5, h: 0.9, power: 26, color: '#ff9a55' }, { turn: 60, up: 70, w: 9, h: 7, power: 1.5, color: '#6f8fd6' }] },
  rim: { room: '#050506', panels: [{ turn: 152, up: 26, w: 1.1, h: 4.4, power: 26 }, { turn: -146, up: 18, w: 0.8, h: 4.4, power: 18 }, { turn: -30, up: 78, w: 3, h: 1.2, power: 2.4 }] },
};
const FIRST = { turn: -24, up: 9, away: 3.1, at: [0, 0.5, 0], lens: 50, put: [0, 0], key: 0, glow: 1 };

export default async function mount(el, o, { still, whileSeen, three }) {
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
