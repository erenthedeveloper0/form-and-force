// SPDX-License-Identifier: MIT
// Runs one loader scenario in Node and prints what happened as JSON: node loader.mjs <scenario> <kit folder>
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { El, env, fakeGsap, fakeScrollTrigger, page, tick } from './dom.mjs';

const [scenario, kitDir] = process.argv.slice(2);
const url = (rel) => pathToFileURL(path.join(kitDir, rel)).href;
const load = (rel = 'ff-kit.js') => import(url(rel));
const part = (id, opts) => new El('section', { 'data-ff': id, ...(opts ? { 'data-ff-opts': JSON.stringify(opts) } : {}) });
// A part that counts its lives and keeps what the loader gave it.
const counting = (meta = {}) => { const log = { made: 0, live: 0, libs: [], meta, default: (el, o, lib) => { log.made++; log.live++; log.libs.push(lib); return { destroy() { log.live--; } }; } }; return log; };
const classes = () => [...document.documentElement.classList.list].sort();
const quiet = () => { console.warn = () => {}; };

const SCENARIOS = {
  // Imported by an app: nothing happens until it is called.
  async imported() {
    const body = page({ scripts: ['http://site.test/app.js'] });
    const k = await load(); await tick(20);
    const before = { classes: classes(), global: 'ffKit' in globalThis, scripts: document.scripts.length };
    const log = counting({ gsap: [] }), gsap = fakeGsap();
    k.configure({ gsap, parts: { thing: log } });
    const root = new El('main', {}, [part('thing')]); body.append(root);
    const stop = k.scope(root); await tick(20);
    const during = { made: log.made, ownGsap: log.libs[0].gsap === gsap, global: globalThis.ffKit && typeof globalThis.ffKit.mountAll, scripts: document.scripts.length, classes: classes() };
    stop();
    return { before, during, live: log.live, left: root.children[0].attrs.size };
  },
  // The page's own script tag: it starts by itself, unless told not to.
  async tagged() {
    page({ scripts: [url('ff-kit.js')] });
    if (process.env.MANUAL) globalThis.ffKitManual = true;
    await load(); await tick(20);
    return { global: typeof globalThis.ffKit, classes: classes() };
  },
  // A bundler folds the module into a script that is the page's own as well: that is still an app.
  async folded() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-folded-')), file = path.join(dir, 'index-4f2a.mjs');
    fs.copyFileSync(path.join(kitDir, 'ff-kit.js'), file);
    page({ scripts: [pathToFileURL(file).href] });
    await import(pathToFileURL(file).href); await tick(20);
    fs.rmSync(dir, { recursive: true });
    return { classes: classes(), global: 'ffKit' in globalThis };
  },
  // Leave a route, enter the next: its parts are held from the first moment and are not late.
  async route() {
    const body = page({}), k = await load(), log = counting();
    k.configure({ parts: { hello: log } });
    const one = new El('main', {}, [part('hello')]); body.append(one);
    await k.mountAll(); const first = { late: log.libs[0].late, classes: classes() };
    k.destroyAll(); one.remove();
    const two = new El('main', {}, [part('hello')]), el = two.children[0]; body.append(two);
    const going = k.mountAll(two), held = 'ffHeld' in el.dataset;
    await going;
    return { first, held, late: log.libs[1].late, released: !('ffHeld' in el.dataset), mounted: el.dataset.ffMounted, live: log.live, classes: classes() };
  },
  // A part that never arrives keeps nothing hidden for longer than 2.5 s, in a root mounted late as on the first page;
  // what arrives after that is late. A second root begun meanwhile has its own clock.
  async stuck() {
    const body = page({}), k = await load(), log = counting(); let arrive;
    k.configure({ parts: { never: new Promise((r) => { arrive = r; }), hello: log } });
    await k.mountAll();
    const a = new El('main', {}, [part('never'), part('hello')]), b = new El('main', {}, [part('hello')]); body.append(a, b);
    k.scope(a);
    const held = a.children.map((e) => 'ffHeld' in e.dataset);
    await tick(2600);
    const after = a.children.map((e) => 'ffHeld' in e.dataset);
    k.scope(b); await tick(20);
    const other = log.libs[0].late;
    arrive(counting()); await tick(20);
    return { held, after, other, late: log.libs[1].late };
  },
  // What React does in Strict Mode: in, out before anything has loaded, in again; then out for good.
  async strict() {
    const body = page({}), k = await load(), log = counting(); let arrive;
    k.configure({ parts: { hello: new Promise((r) => { arrive = r; }) } });
    const root = new El('div', {}, [part('hello'), part('hello')]); body.append(root);
    const first = k.scope(root); first();
    const empty = root.children.map((e) => e.attrs.size);
    const second = k.scope(root);
    arrive(log); await tick(20);
    const mounted = { made: log.made, live: log.live };
    second(); await tick(20);
    const third = k.scope(root); third(); await tick(20);
    return { empty, mounted, after: log.live, made: log.made, left: root.children.map((e) => e.attrs.size) };
  },
  // Every library from jsDelivr carries its hash; a page's own copy carries none.
  async libraries() {
    const out = {};
    for (const [name, metas, conf] of [['cdn', {}, {}], ['meta', { 'ff-gsap': '/vendor/gsap', 'ff-lenis': '/vendor/lenis/' }, {}], ['base', {}, { gsapBase: 'https://cdn.example/gsap', lenisBase: 'https://cdn.example/lenis/' }]]) {
      page({ metas });
      document.onscript = (s) => { document.scripts.push(s); const f = s.src.split('/').pop().replace('.min.js', ''); globalThis[f === 'lenis' ? 'Lenis' : f] = f === 'gsap' ? fakeGsap() : f === 'lenis' ? class { on() {} destroy() {} raf() {} } : fakeScrollTrigger(); queueMicrotask(() => s.onload()); };
      const k = await import(`${url('ff-kit.js')}?${name}`);
      quiet();
      k.configure({ ...conf, parts: { x: counting({ gsap: ['ScrollTrigger', 'SplitText', 'Flip', 'Observer', 'ScrambleTextPlugin', 'DrawSVGPlugin', 'MotionPathPlugin', 'MorphSVGPlugin', 'Draggable', 'InertiaPlugin', 'CustomEase'] }) } });
      document.body.append(part('x')); document.documentElement.setAttribute('data-ff-smooth', '');
      await k.mountAll(); await tick(20);
      out[name] = document.scripts.map((s) => ({ src: s.src, integrity: s.integrity || '', crossOrigin: s.crossOrigin || '' }));
      for (const g of ['gsap', 'Lenis', 'ScrollTrigger', 'SplitText', 'Flip', 'Observer', 'ScrambleTextPlugin', 'DrawSVGPlugin', 'MotionPathPlugin', 'MorphSVGPlugin', 'Draggable', 'InertiaPlugin', 'CustomEase']) delete globalThis[g];
    }
    return out;
  },
  // Smooth scrolling: the app's own Lenis, one at a time, gone when the page is and whenever motion is turned off.
  async lenis() {
    page({ attrs: { 'data-ff-smooth': '' } }); globalThis.ffKitManual = true;
    const k = await load(), gsap = fakeGsap(), made = [];
    class Lenis { constructor(o) { this.o = o; made.push(this); } on() {} raf() {} destroy() { this.dead = true; } }
    k.configure({ gsap, ScrollTrigger: fakeScrollTrigger(), Lenis });
    const now = () => ({ made: made.length, alive: made.filter((l) => !l.dead).length, ticking: gsap.tickers.size, global: !!globalThis.ffLenis });
    const out = { scripts: 0 };
    await k.mountAll(); await tick(10); out.started = now();
    await k.mountAll(); await tick(10); out.again = now();
    document.documentElement.dataset.motion = 'reduce'; await tick(300); out.reduced = now();
    document.documentElement.dataset.motion = 'full'; await tick(300); out.back = now();
    k.destroyAll(); out.destroyed = now();
    k.smooth(); k.destroyAll(); await tick(10); out.cancelled = now();
    await k.smooth(); out.restarted = now();
    await k.smooth(false); out.ended = now();
    out.lag = gsap.ticker.lag; out.scripts = document.scripts.length;
    return out;
  },
  // <html data-motion="reduce"> answers as the system setting does, and is followed when it changes.
  async motionOff() {
    const body = page({}), k = await load(), log = counting();
    k.configure({ parts: { hello: log } });
    body.append(part('hello')); const el = body.children[0];
    await k.mountAll(); const on = { live: log.live, still: el.dataset.ffStill || '' };
    document.documentElement.dataset.motion = 'reduce'; await tick(300); const off = { reduced: k.reduced(), live: log.live, still: el.dataset.ffStill, mounted: el.dataset.ffMounted };
    document.documentElement.dataset.motion = 'full'; await tick(300); const back = { reduced: k.reduced(), live: log.live, still: el.dataset.ffStill || '' };
    return { on, off, back };
  },
  // pause() holds what runs by itself, leaves the rest alone, and resume() gives back only what it took.
  async pause() {
    const body = page({}), k = await load(), gsap = fakeGsap(), seen = [];
    k.configure({ gsap, parts: { looped: { meta: { gsap: [] }, default: (el, o, lib) => ({ destroy: lib.whileSeen(el, (v) => seen.push(v)) }) } } });
    body.append(part('looped')); const el = body.children[0];
    await k.mountAll();
    const loop = gsap.to(el, { repeat: -1 }), done = gsap.to(el, { repeat: -1, paused: true }), once = gsap.to(el, {}), foreign = gsap.to(new El('p'), { repeat: -1 });
    env.seen.get(el)(true);
    k.pause(); const held = { cls: classes().includes('ff-paused'), loop: loop.held, once: once.held, foreign: foreign.held };
    env.seen.get(el)(false); env.seen.get(el)(true);                       // scrolled away and back while paused
    k.resume(); const after = { cls: classes().includes('ff-paused'), loop: loop.held, done: done.held };
    k.destroyAll(); document.dispatchEvent(new CustomEvent('ff:motion'));
    return { held, after, seen };
  },
  async tokens() {
    page({});
    const k = await load();
    const bare = k.tokens();
    env.css = { '--dur-move': '400ms', '--dur-move-out': '220ms', '--ease-leave': 'cubic-bezier(0.561, 0, 0.763, 0)', '--stagger-step': '80ms', '--stagger-decay': '0.75', '--spring': 'linear(0, 0.5 25%, 1.1 50%, 1)', '--spring-dur': '440ms' };
    const t = k.tokens();
    env.css = { '--spring': 'ease', '--ease-enter': 'cubic-bezier(0, 0, 1, 1)' };
    const fallback = k.tokens();
    const ease = (s, ...xs) => { const f = k.linear(s); return f && xs.map((x) => +f(x).toFixed(4)); };
    return {
      bare: { moveOut: bare.moveOut, leave: bare.leave, decay: bare.decay, spring: bare.spring, springDur: bare.springDur, delays: [0, 1, 2].map(bare.delays) },
      set: { moveOut: t.moveOut, leave: +t.leave(0.5).toFixed(3), decay: t.decay, springDur: t.springDur, spring: [0, 0.125, 0.5, 1].map((x) => +t.spring(x).toFixed(4)), delays: [0, 1, 2, 3].map((i) => +t.delays(i).toFixed(4)) },
      fallback: +fallback.spring(0.5).toFixed(4),
      even: ease('linear(0, 0.2, 0.8, 1)', 0, 1 / 3, 0.5, 2 / 3, 1),          // no places: shared evenly
      mixed: ease('linear(0, 0.25 10%, 0.5, 0.75 50%, 1)', 0.1, 0.3, 0.5, 0.75),
      flat: ease('linear(0, 0.5 20% 60%, 1)', 0.2, 0.4, 0.6, 0.8),             // two places: it stays there between them
      order: ease('linear(0, 0.5 60%, 0.6 40%, 1)', 0.6, 0.8),                 // never earlier than the stop before
      first: ease('linear(0, 30% 0.5, 1)', 0.3),                               // the place may come first
      bad: ['ease', '', 'linear()', 'linear(1)', 'linear(0, x, 1)', 'cubic-bezier(0, 0, 1, 1)'].map((s) => k.linear(s)),
    };
  },
  // Parts with a page and a GSAP that only write down what they are asked.
  async parts() {
    const body = page({}), out = {}, move = (x, y) => { const e = new Event('pointermove'); Object.assign(e, { clientX: x, clientY: y }); globalThis.dispatchEvent(e); };
    const tokens = { scene: 0.9, move: 0.4, moveOut: 0.22, quick: 0.2, enter: 'enter', exit: 'exit', leave: 'leave', travel: 'travel', spring: 'spring', springDur: 0.44, stagger: 0.08, decay: 0.75, delays: (i) => [0, 0.08, 0.14, 0.185][i], distance: 40 };
    { // magnetic: follows without the spring, settles on it, once
      const gsap = fakeGsap(), el = new El('a', {}, [new El('span', { 'data-ff-label': '' })]); body.append(el);
      const api = (await load('moments/magnetic.js')).default(el, {}, { gsap, tokens });
      move(60, 20); move(70, 22); const follow = gsap.calls.filter((c) => c.kind === 'quickTo');
      move(900, 700); move(901, 700);
      const settle = gsap.calls.filter((c) => c.kind === 'to');
      out.magnetic = { follow: follow.length, followEase: follow[0].vars.ease, settle: settle.map((c) => [c.vars.ease, c.vars.duration, c.vars.x]), followKilled: follow.every((c) => c.killed) };
      api.destroy(); out.magnetic.clean = gsap.calls.filter((c) => c.kill).every((c) => c.killed);
    }
    { // clip-reveal: shrinking gaps, and nothing left running after destroy, not even a batch handed over late
      const gsap = fakeGsap(), ScrollTrigger = fakeScrollTrigger(), el = new El('div', {}, [new El('figure', {}, [new El('img')]), new El('figure', {}, [new El('img')])]); body.append(el);
      const api = (await load('moments/clip-reveal.js')).default(el, {}, { gsap, ScrollTrigger, tokens });
      const enter = ScrollTrigger.batches[0].vars.onEnter; enter(el.children);
      const tweens = gsap.calls.filter((c) => c.kind === 'to'), s = tweens[0].vars.stagger;
      out.clip = { tweens: tweens.length, gaps: typeof s === 'function' ? [1, 2, 3].map((i) => +(s(i) - s(i - 1)).toFixed(4)) : s };
      api.destroy(); enter(el.children);
      out.clip.killed = tweens.every((t) => t.killed); out.clip.after = gsap.calls.filter((c) => c.kind === 'to').length;
    }
    { // disperse: a press without its button is refused before anything is built
      const el = new El('section', {}, [new El('img', { src: 'a.jpg' }), new El('img', { src: 'b.jpg', 'data-ff-to': '' })]); body.append(el);
      let said = '';
      try { (await load('surfaces/disperse.js')).default(el, { drive: 'press' }, { gsap: fakeGsap(), tokens, narrow: () => false, near: () => new Promise(() => {}) }); } catch (e) { said = e.message; }
      out.disperse = { said, classes: [...el.classList.list], attrs: [...el.attrs.keys()] };
    }
    return out;
  },
  async dpr() {
    page({});
    const gl = await load('surfaces/gl.js');
    const at3 = [gl.pixelRatio(), gl.pixelRatio(gl.FINE), gl.pixelRatio(0.5)]; globalThis.devicePixelRatio = 1;
    return { at3, at1: gl.pixelRatio() };
  },
};

console.log(JSON.stringify(await SCENARIOS[scenario]()));
process.exit(0);
