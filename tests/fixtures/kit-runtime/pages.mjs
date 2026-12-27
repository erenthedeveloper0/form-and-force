// SPDX-License-Identifier: MIT
// Plays one kit scenario in a browser and prints what happened as JSON:
//   node pages.mjs <scenario> <browser.mjs> <site folder with ff-kit/ and pictures/>
// The kit is the site's own copy (kit.mjs add); GSAP and Lenis come from jsDelivr, as on a page that names no other place.
import fs from 'node:fs';
import path from 'node:path';

const [scenario, browserMjs, site] = process.argv.slice(2);
const { launch, serve, sleep } = await import(browserMjs);
const CSS = `*{box-sizing:border-box}body{margin:0;font:20px/1.4 system-ui}img{display:block;max-width:100%}.gap{height:180vh}
:root{--dur-scene:900ms;--dur-move:400ms;--ease-enter:cubic-bezier(0.16,1,0.3,1);--stagger-step:80ms;--stagger-decay:0.8}`;
const html = (name, body, { script = '<script type="module" src="ff-kit/ff-kit.js"></script>', attrs = '', css = '' } = {}) =>
  fs.writeFileSync(path.join(site, name), `<!doctype html><html lang="en"${attrs}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>t</title><link rel="stylesheet" href="ff-kit/ff-kit.css"><style>${CSS}${css}</style>${script}</head><body>${body}</body></html>`);

const srv = await serve(path.join(site, 'index.html'));
const browser = await launch('test');
const errors = [];
const open = async (name, { init = null, ready = true, ...ctx } = {}) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...ctx }), page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  if (init) await page.addInitScript(init);
  await page.goto(`${srv.origin}/${name}`, { waitUntil: 'load' });
  if (ready) await page.waitForFunction(() => document.documentElement.classList.contains('ff-ready'), null, { timeout: 20000 });
  return page;
};
const classes = (page) => page.evaluate(() => [...document.documentElement.classList].sort());
const until = (page, fn, arg = null, timeout = 8000) => page.waitForFunction(fn, arg, { timeout, polling: 30 }).then(() => true, () => false);
const PICTURES = ['glass-vase', 'jagged', 'crest', 'ember', 'spiral', 'rock'].map((n) => `pictures/${n}.webp`);
// Wait for that much played animation, not for the clock: without a GPU the first paint of a new drawing can hold the frames for over a second, and GSAP counts such a gap as one frame.
const played = (page, ms) => page.evaluate((ms) => new Promise((done) => { let left = ms, last = 0; const step = (t) => { if (last) left -= Math.min(t - last, 34); last = t; left > 0 ? requestAnimationFrame(step) : done(); }; requestAnimationFrame(step); }), ms);
const H1 = '<h1 data-ff="tall-lines" style="height:300px;margin:0"><span data-ff-line>Every piece</span> <span data-ff-line>is fired once</span></h1>';
const HAND = '<h1 data-ff="written" data-ff-opts=\'{"seconds":0.8}\' style="font:italic 90px cursive">Ada Brandt</h1>';

const SCENARIOS = {
  // The script tag starts the kit; the same file imported by the page's own module does nothing until it is called.
  async start() {
    html('tag.html', H1);
    html('app.html', `<main>${H1}</main>`, { script: '<script type="module">import * as k from "./ff-kit/ff-kit.js"; window.k = k;</script>' });
    html('manual.html', `<main>${H1}</main>`, { script: '<script>window.ffKitManual = true</script><script src="ff-kit/ff-kit.bundle.js"></script>' });
    const out = {};
    let page = await open('tag.html'); out.tag = { classes: await classes(page), mounted: await page.$eval('h1', (h) => h.dataset.ffMounted), global: await page.evaluate(() => typeof window.ffKit) };
    page = await open('app.html', { ready: false }); await sleep(700);
    out.app = { classes: await classes(page), global: await page.evaluate(() => typeof window.ffKit), mounted: await page.$eval('h1', (h) => h.dataset.ffMounted || '') };
    await page.evaluate(() => { window.stop = window.k.scope(document.querySelector('main')); });
    out.called = { mounted: await until(page, () => document.querySelector('h1').dataset.ffMounted === '1' && document.documentElement.classList.contains('ff-ready')), global: await page.evaluate(() => typeof window.ffKit) };
    await page.evaluate(() => window.stop()); out.stopped = await page.evaluate(() => ({ attrs: document.querySelector('h1').getAttributeNames(), triggers: window.ScrollTrigger.getAll().length }));
    page = await open('manual.html', { ready: false }); await sleep(300);
    out.manual = { classes: await classes(page), global: await page.evaluate(() => typeof window.ffKit.mountAll) };
    return out;
  },
  // Client-side navigation: the next view's heading is held, then makes its entrance; a part that never comes shows its content.
  async route() {
    html('route.html', `<main>${HAND}</main>`);
    const page = await open('route.html');
    await page.route('**/surfaces/liquid-mark.js', () => {});       // asked for, and never answered
    await sleep(1500);
    const go = (view) => page.evaluate((v) => { const m = document.querySelector('main'); window.ffKit.destroyAll(); m.innerHTML = v; window.ffKit.mountAll(m); return getComputedStyle(m.firstElementChild).visibility; }, view);
    const out = { heldAtOnce: await go(HAND.replace('Ada Brandt', 'The next view')) };
    out.entered = await until(page, () => document.querySelector('h1').classList.contains('is-live'), null, 4000);
    out.settled = await until(page, () => !document.querySelector('h1').classList.contains('is-live') && getComputedStyle(document.querySelector('h1')).visibility === 'visible');
    out.heldWaiting = await go('<p data-ff="liquid-mark">Words that must be read</p>');
    await sleep(2800);
    out.shownAnyway = await page.$eval('[data-ff]', (n) => getComputedStyle(n).visibility);
    return out;
  },
  // What runs by itself stops off screen, and while the page is paused; the reader's own button still wins.
  async idle() {
    html('idle.html', `${H1}<div class="gap"></div>
<figure id="set" data-ff="image-dissolve" data-ff-opts='{"interval":0.25,"duration":0.1}' style="width:400px;height:260px;margin:0">${PICTURES.slice(0, 3).map((p) => `<img src="${p}" alt="">`).join('')}</figure>
<div id="field" data-ff="pool-light" style="height:200px;--ff-c1:#0b3a4a;--ff-c2:#fff"></div><div class="gap"></div>`);
    const page = await open('idle.html');
    await until(page, () => ['image-dissolve', 'pool-light'].every((id) => document.querySelector(`[data-ff="${id}"]`).dataset.ffMounted === '1'));
    const turns = () => page.evaluate(() => new Promise((res) => { let n = 0; const ob = new MutationObserver(() => { n++; }); ob.observe(document.querySelector('#set'), { subtree: true, attributes: true, attributeFilter: ['class'] }); setTimeout(() => { ob.disconnect(); res(n > 0); }, 900); }));
    const draws = () => page.evaluate(async () => { const s = document.querySelector('#field').ffPart.surface.state, a = s.t; await new Promise((r) => setTimeout(r, 300)); return s.t - a > 0.05; });
    const look = async () => ({ dissolve: await turns(), field: await draws() });
    const to = async (y) => { await page.evaluate((v) => scrollTo(0, v), y); await sleep(250); };
    const place = await page.$eval('#set', (m) => m.getBoundingClientRect().top + scrollY - 200);
    const out = { away: await look() };
    await to(place); out.here = await look();
    const starts = await page.evaluate(() => ScrollTrigger.getAll().map((t) => [t.start, t.end]));
    await page.evaluate(() => window.ffKit.pause()); await sleep(100); out.paused = await look();
    const t = await page.evaluate(() => document.querySelector('#field').ffPart.surface.state.t);
    await page.evaluate(() => window.ffKit.resume());
    out.goesOn = await page.evaluate(async (was) => { await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const now = document.querySelector('#field').ffPart.surface.state.t; return now >= was && now - was < 0.4; }, t);
    out.resumed = await look();
    out.samePlaces = JSON.stringify(starts) === JSON.stringify(await page.evaluate(() => ScrollTrigger.getAll().map((x) => [x.start, x.end])));
    await page.evaluate(() => document.querySelector('#set .ff-pause').click());
    await to(0); await to(place); out.ownButton = await turns();
    return out;
  },
  // A surface whose drawing context is taken away: the page's own ground shows, then it draws again; without WebGL nothing is left behind.
  async lost() {
    html('lost.html', '<section data-ff="pool-light" style="height:90vh;--ff-c1:#0b3a4a;--ff-c2:#fff"><h1>Pool</h1></section>');
    const page = await open('lost.html'); await until(page, () => document.querySelector('[data-ff]').ffPart?.surface);
    const spread = () => page.evaluate(() => { const s = document.querySelector('[data-ff]').ffPart.surface; s.render(); const c = document.createElement('canvas'); c.width = 64; c.height = 40; const x = c.getContext('2d'); x.drawImage(s.canvas, 0, 0, 64, 40); const v = [...x.getImageData(0, 0, 64, 40).data].filter((_, i) => i % 4 === 1); return Math.max(...v) - Math.min(...v); });
    const now = () => page.evaluate(() => { const s = document.querySelector('[data-ff]').ffPart.surface; return { lost: s.state.lost, shown: getComputedStyle(s.canvas).display }; });
    const out = { drawn: await spread() };
    await page.evaluate(async () => { const s = document.querySelector('[data-ff]').ffPart.surface; window.ext = s.gl.getExtension('WEBGL_lose_context'); window.ext.loseContext(); await new Promise((r) => setTimeout(r, 200)); }); out.lost = await now();
    await page.evaluate(async () => { window.ext.restoreContext(); await new Promise((r) => setTimeout(r, 300)); }); out.back = await now(); out.again = await spread();
    await page.evaluate(() => window.ffKit.destroyAll()); out.left = await page.$$eval('canvas', (l) => l.length);
    const bare = await open('lost.html', { init: () => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : get.call(this, k, ...a); }; } });
    out.noWebgl = await bare.evaluate(() => ({ failed: document.querySelector('[data-ff]').dataset.ffFailed, left: document.querySelectorAll('canvas').length }));
    return out;
  },
  // A host that is display: contents has no box, one that nothing gives a height has no room: the first runs, the second is named.
  async boxless() {
    html('boxless.html', `<div data-ff="flow-round" style="display:contents"><figure data-ff-thing style="margin:0;width:200px"><img src="${PICTURES[0]}" alt=""></figure><p data-ff-text>${'Words that run round the thing. '.repeat(20)}</p></div><div data-ff="pool-light"></div>`);
    const said = [], context = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await context.newPage(); page.on('console', (m) => { if (m.type() === 'warning') said.push(m.text()); });
    await page.goto(`${srv.origin}/boxless.html`, { waitUntil: 'load' }); await until(page, () => document.querySelector('[data-ff="flow-round"]').dataset.ffMounted === '1'); await sleep(400);
    return { contents: await page.$eval('[data-ff="flow-round"]', (n) => n.dataset.ffMounted || n.dataset.ffFailed || ''), said };
  },
  // Grounds on plain sections, which give them no position: each drawing stays under its own section's words.
  async grounds() {
    const ids = ['engraving', 'halftone', 'reeded-glass', 'pool-light', 'window-light'];
    html('grounds.html', ids.map((id) => `<section data-ff="${id}" style="height:70vh;padding:2rem;--ff-c1:#23404a;--ff-c2:#fff;--ff-c4:#ffd9a0">${/light/.test(id) ? '' : `<img data-ff-behind src="${PICTURES[0]}" alt="">`}<div data-ff-calm><h2>Words</h2></div></section>`).join(''));
    const page = await open('grounds.html'), out = {};
    for (const id of ids) { const host = `[data-ff="${id}"]`; await page.$eval(host, (n) => n.scrollIntoView()); await until(page, (q) => document.querySelector(q).ffPart?.surface || document.querySelector(q).dataset.ffFailed, host);
      out[id] = await page.$eval(host, (n) => { const h = n.getBoundingClientRect(), c = n.querySelector('canvas').getBoundingClientRect(), w = n.querySelector('h2').getBoundingClientRect(); n.querySelector('canvas').style.pointerEvents = 'auto'; return { off: Math.max(...['left', 'top', 'right', 'bottom'].map((k) => Math.abs(h[k] - c[k]))), onTop: document.elementFromPoint(w.left + 8, w.top + w.height / 2).tagName }; }); }
    return out;
  },
  // The travelling picture: no width or height is written while the reader scrolls, and nothing is stretched.
  async travel() {
    const seats = ['left:5%;top:10%;width:38%;height:70%', 'left:52%;top:30%;width:42%;height:34%', 'left:0;top:0;width:100%;height:100%'];
    html('travel.html', `<div style="height:50vh"></div><section id="stage" data-ff="staged-subject">${seats.map((s, i) => `<div data-ff-scene><figure data-ff-seat style="position:absolute;${s}"><img src="${PICTURES[i]}" alt="" style="object-position:${i === 1 ? '20% 80%' : '50% 50%'}"></figure><div data-ff-words><h3>Scene ${i}</h3></div></div>`).join('')}</section><div class="gap"></div>`);
    const page = await open('travel.html');
    await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => 0))));
    await sleep(1400);
    await page.evaluate(() => {
      window.sizes = 0; window.frames = 0;
      const was = new WeakMap(), size = (n) => `${n.style.width}|${n.style.height}`;
      const all = [...document.querySelectorAll('.ff-subject, .ff-subject *')]; all.forEach((n) => was.set(n, size(n)));
      new MutationObserver((ms) => { for (const m of ms) { if (!was.has(m.target)) continue; window.frames++; if (size(m.target) !== was.get(m.target)) { window.sizes++; was.set(m.target, size(m.target)); } } }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['style'] });
    });
    const [a, b] = await page.evaluate(() => { const t = ScrollTrigger.getAll().find((x) => x.pin && x.pin.id === 'stage'); return [t.start, t.end]; });
    const total = 3 * 0.7 + 2 * 0.8;       // three scenes held, two changes, in the part's own units
    const look = async (at) => {
      await page.evaluate((y) => scrollTo(0, y), a + ((b - a) * at) / total); await played(page, 1100);
      return page.evaluate(() => {
        const h = document.querySelector('#stage').getBoundingClientRect();
        const shown = [...document.querySelectorAll('.ff-subject > div')].filter((s) => getComputedStyle(s).visibility !== 'hidden'), top = shown[shown.length - 1];
        const i = [...top.parentElement.children].indexOf(top), img = top.querySelector('img'), r = img.getBoundingClientRect(), [t, rt = t, bt = t, l = rt] = /inset\(([^)]*)\)/.exec(top.style.clipPath)[1].split(' ').map(parseFloat);
        const seat = document.querySelectorAll('#stage [data-ff-seat]')[i].getBoundingClientRect(), win = { x: l, y: t, w: h.width - l - rt, h: h.height - t - bt };
        // Where object-fit: cover would put the seat's own picture.
        const k = Math.max(seat.width / img.naturalWidth, seat.height / img.naturalHeight), [px, py] = getComputedStyle(document.querySelectorAll('#stage [data-ff-seat] img')[i]).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
        const want = { x: seat.left + (seat.width - img.naturalWidth * k) * px, y: seat.top + (seat.height - img.naturalHeight * k) * py, w: img.naturalWidth * k };
        return { i, offSeat: Math.max(Math.abs(win.x - (seat.left - h.left)), Math.abs(win.y - (seat.top - h.top)), Math.abs(win.w - seat.width), Math.abs(win.h - seat.height)),
          stretched: Math.abs(r.width / r.height / (img.naturalWidth / img.naturalHeight) - 1), offCover: Math.max(Math.abs(r.left - want.x), Math.abs(r.top - want.y), Math.abs(r.width - want.w)), covers: r.left <= h.left + win.x + 1 && r.right >= h.left + win.x + win.w - 1 && r.top <= h.top + win.y + 1 && r.bottom >= h.top + win.y + win.h - 1 };
      });
    };
    const out = { rest: [await look(0.35), await look(1.85), await look(3.35)], between: await look(1.12) };
    Object.assign(out, await page.evaluate(() => ({ frames: window.frames, sizes: window.sizes })));
    await page.evaluate(() => window.ffKit.destroyAll()); out.left = await page.$$eval('.ff-subject, .pin-spacer', (l) => l.length);
    return out;
  },
  // Every pinned file is the one its hash names: the browser runs all of them, Lenis with its CSS included.
  async libraries() {
    html('libraries.html', '<main data-ff="all" style="height:300vh"></main>', { attrs: ' data-ff-smooth', script: `<script type="module">import { configure, mountAll, destroyAll } from "./ff-kit/ff-kit.js";
configure({ parts: { all: { meta: { gsap: ['ScrollTrigger', 'SplitText', 'Flip', 'Observer', 'ScrambleTextPlugin', 'DrawSVGPlugin', 'MotionPathPlugin', 'MorphSVGPlugin', 'Draggable', 'InertiaPlugin', 'CustomEase'] }, default: (el, o, lib) => { window.got = Object.keys(lib); return {}; } } } });
window.destroyAll = destroyAll; mountAll();</script>` });
    const page = await open('libraries.html');
    const out = { failed: await page.$eval('main', (m) => m.dataset.ffFailed || ''), got: await page.evaluate(() => window.got), lenis: await until(page, () => !!window.ffLenis && document.documentElement.classList.contains('lenis')) };
    out.bare = await page.evaluate(() => [...document.scripts].filter((s) => s.src.includes('jsdelivr') && !(s.integrity.startsWith('sha384-') && s.crossOrigin === 'anonymous')).length);
    out.css = await page.evaluate(() => { const l = document.createElement('div'); l.setAttribute('data-lenis-prevent', ''); document.body.append(l); document.documentElement.classList.add('lenis-stopped'); return [getComputedStyle(document.documentElement).overflowY, getComputedStyle(l).overscrollBehaviorY]; });
    out.after = await page.evaluate(() => { window.destroyAll(); return { lenis: !!window.ffLenis, cls: document.documentElement.classList.contains('lenis') }; });
    return out;
  },
  // An opening tells the truth about what has arrived, never holds the page, hands its piece over, and comes once.
  async opening() {
    const HEAD = `<script>try{sessionStorage.ffOpened||matchMedia('(prefers-reduced-motion:reduce)').matches||document.documentElement.classList.add('ff-opening')}catch(e){}</script>`;
    const make = (name, opts, wait, more = '') => html(name, `<style>[data-ff="opening"]{background:#102030;color:#fff}</style><div data-ff="opening" data-ff-opts='${JSON.stringify(opts)}'><span id="piece" style="font-size:120px" data-ff-into="#name" data-ff-load="fill">Mareel</span></div>
<header><a id="name" href="#x" style="font-size:30px">Mareel</a></header>${H1}<img src="pictures/none-such.webp" alt="" width="40" height="40" style="opacity:0">${more}<div class="gap"></div>`, { script: `${HEAD}<script>window.t0=performance.now();window.ffWaits=[${wait}];document.addEventListener('ff:open',()=>{window.left=performance.now()-window.t0});document.addEventListener('ff:opened',()=>{window.gone=performance.now()-window.t0})</script><script type="module" src="ff-kit/ff-kit.js"></script>` });
    const gone = (page, ms = 9000) => until(page, () => window.gone > 0, null, ms), state = (page) => page.evaluate(() => { const h = document.querySelector('[data-ff="opening"]'); return { shown: getComputedStyle(h).display !== 'none' && !h.hidden, name: getComputedStyle(document.querySelector('#name')).opacity, h1: document.querySelector('h1').dataset.ffMounted || '', cls: [...document.documentElement.classList].filter((c) => c.startsWith('ff-opening')), piece: document.querySelector('#piece').innerHTML, at: Math.round(window.left || 0) }; });
    const out = {};
    make('waits.html', { least: 0.2, most: 8 }, 'new Promise((r)=>setTimeout(r,1500))');
    let page = await open('waits.html', { ready: false }); await sleep(500); await until(page, () => !!document.querySelector('.ff-op-ground'), null, 5000);   // a busy machine takes longer to draw it
    out.during = await page.evaluate(() => ({ cover: getComputedStyle(document.querySelector('[data-ff="opening"]')).display, ground: getComputedStyle(document.querySelector('.ff-op-ground')).backgroundColor, name: getComputedStyle(document.querySelector('#name')).opacity, loaded: +document.querySelector('[data-ff="opening"]').style.getPropertyValue('--ff-loaded'), h1: document.querySelector('h1').dataset.ffMounted || '', hidden: document.querySelector('[data-ff="opening"]').getAttribute('aria-hidden') }));
    out.went = await gone(page); out.after = await state(page);
    await page.reload({ waitUntil: 'load' }); await sleep(500); out.again = await state(page);
    make('stuck.html', { least: 0.2, most: 1.2 }, 'new Promise(()=>{}),Promise.reject(new Error("no"))');
    page = await open('stuck.html', { ready: false }); out.stuck = await gone(page, 6000); out.stuckAt = (await state(page)).at;
    make('key.html', { least: 0.2, most: 30 }, 'new Promise(()=>{})');
    page = await open('key.html', { ready: false }); await sleep(600); await page.keyboard.press('Escape'); out.key = await gone(page, 4000);
    page = await open('waits.html', { ready: false, reducedMotion: 'reduce' }); await sleep(300); out.reduced = await state(page);
    // The kit never comes: the cover goes by itself.
    make('alone.html', {}, ''); page = await open('waits.html', { ready: false, init: () => {} });
    out.css = await page.evaluate(async () => { const t = await (await fetch('ff-kit/ff-kit.css')).text(); return /ff-opening-over 0s linear [\d.]+s forwards/.test(t); });
    page = await open('key.html', { ready: false }); await sleep(400); await page.evaluate(() => window.ffKit.destroyAll()); await sleep(100);
    out.early = await page.evaluate(() => { document.documentElement.classList.add('ff-opening'); window.ffKit.destroyAll(); return document.documentElement.classList.contains('ff-opening'); });   // the head's class is there, the part is not yet
    out.destroyed = { ...(await state(page)), left: await page.evaluate(() => document.querySelectorAll('.ff-op-ground,.ff-op-fly,.ff-op-pale').length) };
    return out;
  },
  // The cover between two pages of an app: over the page while it changes, gone afterwards, and a second call does not stack.
  async turn() {
    html('turn.html', `<div data-ff="page-transition" data-ff-opts='{"way":"tide"}'></div><main><h1>One</h1></main>`);
    const page = await open('turn.html');
    return page.evaluate(async () => { const v = document.querySelector('.ff-veil'), p = document.querySelector('[data-ff]').ffPart, seen = {}; seen.before = getComputedStyle(v).visibility; const a = p.turn(async () => { seen.during = [getComputedStyle(v).visibility, v.style.clipPath]; document.querySelector('h1').textContent = 'Two'; }); const b = p.turn(() => { seen.twice = true; }); await Promise.all([a, b]); seen.after = getComputedStyle(v).visibility; seen.title = document.querySelector('h1').textContent; return seen; });
  },
  // Things that walk: the focus brings one to the middle, its button holds them, and they are put back where they stood.
  async walk() {
    html('walk.html', `<section data-ff="procession" data-ff-opts='{"rest":0.1,"step":0.4}'><h1>Name</h1><ul data-ff-things>${PICTURES.map((p, i) => `<li><a href="#${i}"><img src="${p}" alt="Thing ${i}" width="200" height="150"></a></li>`).join('')}</ul></section>`);
    const page = await open('walk.html'), at = () => page.$$eval('[data-ff-things] > li', (l) => l.map((n) => Math.round(n.getBoundingClientRect().left + n.offsetWidth / 2)));
    const out = {}, a = await at(); await played(page, 1100); const b = await at(); out.walks = a.some((v, i) => Math.abs(v - b[i]) > 20);
    await page.click('.ff-pause'); await played(page, 1600); const c = await at(); await played(page, 500); const d = await at(); out.held = c.every((v, i) => v < 0 || v > 1280 || Math.abs(v - d[i]) < 3);   // one that is out of the picture may stand at either end of the way
    await page.keyboard.press('Shift+Tab'); await played(page, 2200); out.focus = await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - innerWidth / 2) / innerWidth; });
    out.left = await page.evaluate(() => { window.ffKit.destroyAll(); return { styles: [...document.querySelectorAll('[data-ff-things] > li')].filter((n) => n.style.transform || n.style.visibility).length, buttons: document.querySelectorAll('.ff-pause').length }; });
    return out;
  },
  // Type that is drawn gives the page its own text back: written to the end, selected and read as before.
  async words() {
    html('words.html', `<p id="w" data-ff="written" data-ff-opts='{"seconds":2}' style="font:italic 90px cursive">Ada Brandt</p><p id="l" data-ff="liquid-mark" data-ff-opts='{"seconds":0.7}' style="font:900 90px system-ui">Tide</p>`);
    const page = await open('words.html', { ready: false }); await until(page, () => document.querySelector('#w').classList.contains('is-live')); const out = { early: await page.evaluate(() => [document.querySelector('#w').classList.contains('is-live'), document.querySelector('#w').textContent, document.querySelector('#l').textContent]) };
    out.written = await until(page, () => !document.querySelector('#w').classList.contains('is-live')); out.stands = await until(page, () => document.querySelector('#l').classList.contains('is-still'), null, 12000);
    html('narrow.html', `<h1 id="m" data-ff="liquid-mark" style="font:900 140px system-ui;margin:0">Tides</h1><p data-ff="written" data-ff-opts='{"start":"held"}' style="font:italic 90px cursive;margin:0;white-space:nowrap;width:390px">Ada B</p>`);
    const phone = await open('narrow.html', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ready: false }); await until(phone, () => document.querySelector('#m').dataset.ffMounted === '1'); await sleep(300); out.phone = await phone.evaluate(() => ({ wide: innerWidth, sheets: [...document.querySelectorAll('.ff-lm-trim,.ff-wr-trim')].map((n) => n.getBoundingClientRect().right <= document.documentElement.clientWidth + 0.5) }));
    out.tint = await phone.evaluate(() => { const m = document.querySelector('#m'); m.style.color = 'rgb(255, 0, 0)'; m.ffPart.tint(); return typeof m.ffPart.tint; });
    out.paint = await page.evaluate(() => ['#w', '#l'].map((s) => getComputedStyle(document.querySelector(s)).webkitTextFillColor)); out.text = await page.evaluate(() => { window.ffKit.destroyAll(); return ['#w', '#l'].map((s) => document.querySelector(s).innerHTML); });
    return out;
  },
  // A change of page is a cut under reduced motion, by the system's setting or the page's own.
  async transitions() {
    html('plain.html', '<main><h1 style="view-transition-name:title">One</h1></main>', { script: '' });
    const moving = (page) => page.evaluate(async () => { const t = document.startViewTransition(() => { document.querySelector('h1').textContent += '.'; }); await t.ready; const n = document.getAnimations().filter((a) => a.effect && a.effect.pseudoElement).length; t.skipTransition(); await t.finished.catch(() => 0); return n; });
    const page = await open('plain.html', { ready: false }), out = { moves: await moving(page) };
    await page.evaluate(() => { document.documentElement.dataset.motion = 'reduce'; }); out.own = await moving(page);
    out.system = await moving(await open('plain.html', { ready: false, reducedMotion: 'reduce' }));
    return out;
  },
  // A text that makes room is set at its full size without motion too, and what goes through it never widens a phone's page.
  async flow() {
    const words = 'The words make room for whatever comes through them and close again behind it, line by line. '.repeat(5);
    html('flow.html', `<div style="padding:0 16px"><div data-ff="flow-round" data-ff-opts='{"path":[[0.98,0.2,40],[0.98,0.8,-40]]}' style="height:700px"><figure data-ff-thing style="width:300px"><img src="pictures/thing.svg" alt="A disc"></figure><p data-ff-text>${words}</p></div></div><div class="gap"></div>`);
    fs.writeFileSync(path.join(site, 'pictures/thing.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200" viewBox="0 0 300 200"><ellipse cx="150" cy="100" rx="148" ry="98" fill="#c33"/></svg>');
    const read = (page) => page.evaluate(() => { const r = document.querySelector('[data-ff]').getBoundingClientRect(), l = [...document.querySelectorAll('.ff-flow span')].filter((s) => s.textContent && s.style.display !== 'none').map((s) => s.getBoundingClientRect()); return { still: document.querySelector('[data-ff]').dataset.ffStill || '', filled: (Math.max(...l.map((b) => b.bottom)) - r.top) / r.height, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
    const calm = await open('flow.html', { reducedMotion: 'reduce' }), out = { calm: await read(calm) }, was = await calm.$eval('[data-ff-thing]', (t) => t.style.transform);
    await calm.evaluate(() => scrollTo(0, 500)); await sleep(500); out.rests = (await calm.$eval('[data-ff-thing]', (t) => t.style.transform)) === was;
    out.phone = await read(await open('flow.html', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }));
    return out;
  },
  // The menu made of the pages: another page is shown in this page's light and without its scripts, and Escape puts everything back.
  async covers() {
    const nav = (here) => `<nav data-ff="live-covers" aria-label="Main"><button type="button" data-ff-menu-toggle>Menu</button><ul>${[['one', 'Lamp'], ['two', 'Rooms'], ['three', 'Letters']].map(([f, w]) => `<li><a href="covers-${f}.html"${f === here ? ' aria-current="page"' : ''}>${w}</a></li>`).join('')}</ul></nav>`;
    const css = ':root{--ff-ground:#fff;--ff-ink:#111}body{background:var(--ff-ground);color:var(--ff-ink)}[data-hour="night"] h1{color:rgb(255,200,90)}h1{font-size:120px}';
    for (const f of ['one', 'two', 'three']) html(`covers-${f}.html`, `${nav(f)}<main><h1 onclick="window.top.ran=1">Page ${f}</h1></main><div class="gap"></div>`, { css, script: `<script>if(window.top!==window)window.top.ran=1</script><script type="module" src="ff-kit/ff-kit.js"></script>` });
    const look = async (ctx) => {
      const page = await open('covers-one.html', ctx); await page.evaluate(() => { document.documentElement.dataset.hour = 'night'; document.documentElement.style.setProperty('--ff-ground', '#102030'); });
      const button = page.locator('[data-ff-menu-toggle]').first(); await button.click();
      const came = await until(page, () => { const f = [...document.querySelectorAll('iframe')]; return f.length === 2 && f.every((x) => x.contentDocument?.querySelector('h1') && !x.style.opacity); });
      const out = { came, ...await page.evaluate(() => ({ expanded: document.querySelector('[data-ff-menu-toggle]').getAttribute('aria-expanded'), ran: window.ran || 0, inert: document.querySelector('main').inert || !!document.querySelector('main').closest('[inert]'),
        inside: [...document.querySelectorAll('iframe')].map((f) => { const d = f.contentDocument, h = d.querySelector('h1'); return { says: h.textContent, ink: getComputedStyle(h).color, ground: getComputedStyle(d.body).backgroundColor, scripts: d.querySelectorAll('script, [onclick]').length }; }) })) };
      await page.keyboard.press('Escape'); await until(page, () => document.querySelector('[data-ff-menu-toggle]').getAttribute('aria-expanded') === 'false' && !document.querySelector('main').closest('[inert]') && !document.querySelector('main').inert);
      out.after = await page.evaluate(() => ({ expanded: document.querySelector('[data-ff-menu-toggle]').getAttribute('aria-expanded'), inert: !!document.querySelector('main').closest('[inert]') || document.querySelector('main').inert, focus: document.activeElement.hasAttribute('data-ff-menu-toggle') }));
      await page.context().close(); return out;
    };
    const [moving, calm, phone] = await Promise.all([look({}), look({ reducedMotion: 'reduce' }), look({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })]);
    return { moving, calm, phone };
  },
  // The form somebody has answered: wrong is said on leaving, a refusal keeps every word, and thanks take the place of a form that has a display of its own.
  async letter() {
    html('letter.html', `<form data-ff="ghost-answer-form" action="/send" method="post" data-ff-thanks="Thank you, {name}. We write to {email}." style="display:grid"><p data-ff-field><label for="n">Name</label><input id="n" name="name" required data-ff-ghost="Ines Aurell"></p><p data-ff-field><label for="e">E-mail</label><input id="e" name="email" type="email" required data-ff-ghost="ines@example.com"></p><p data-ff-field><label for="b">What came before?</label><input id="b" name="before" data-ff-ghost="A long winter"></p><button>Send it</button></form><div class="gap"></div>`);
    const run = async (ctx) => {
      const page = await open('letter.html', ctx), sent = []; let answer = 500; await page.route('**/send', (r) => { sent.push(r.request().postData()); return r.fulfill({ status: answer, body: '' }); });
      const wrong = () => page.$$eval('[data-ff-field]', (all) => all.map((b) => b.classList.contains('is-wrong'))), out = { ghosts: await page.$$eval('.ff-gf-ghost', (g) => g.map((x) => [x.textContent, x.getAttribute('aria-hidden')])) };
      await page.click('#e'); await page.keyboard.type('ines@'); out.writing = await wrong(); await page.click('#b'); await sleep(150); out.left = await wrong();
      await page.fill('#e', 'ada@example.com'); await page.fill('#n', 'Ada'); await page.fill('#b', 'A short one'); await page.click('button'); await until(page, () => !document.querySelector('form').classList.contains('is-sending')); await sleep(300);
      out.refused = await page.evaluate(() => ({ thanks: !!document.querySelector('.ff-gf-thanks'), kept: [...document.querySelectorAll('input')].map((i) => i.value), said: document.querySelector('form').innerText.length > 60 }));
      answer = 200; await page.click('button'); await until(page, () => document.querySelector('.ff-gf-thanks') && !document.querySelector('form').getClientRects().length); await sleep(ctx.reducedMotion ? 200 : 2600);
      out.sent = await page.evaluate(() => { const t = document.querySelector('.ff-gf-thanks'); return { text: t?.textContent.replace(/\s+/g, ' ').trim(), role: t?.getAttribute('role'), form: getComputedStyle(document.querySelector('form')).display, focus: document.activeElement === t }; });
      out.posts = sent.length; out.body = /name="before"[^]*A short one|before=A/.test(sent[1] || ''); await page.context().close(); return out;
    };
    const [moving, calm] = await Promise.all([run({}), run({ reducedMotion: 'reduce' })]); return { moving, calm };
  },
  // The hour of the page: a key turns the dial by a quarter, it holds on the next page, and "now" gives the clock back.
  async hours() {
    const body = '<h1>Hour</h1><div data-ff="page-hours"><div data-ff-dial aria-label="Time of day"></div><output data-ff-time></output><button type="button" data-ff-now>Now</button></div>', css = ':root{--ff-ground:#f4efe6;--ff-ink:#1d1a16;--ff-accent:#b4502f}body{background:var(--ff-ground);color:var(--ff-ink)}';
    html('hours.html', body, { css }); html('hours-two.html', body, { css });
    const page = await open('hours.html', { reducedMotion: 'reduce' }), read = () => page.evaluate(() => ({ time: document.querySelector('[data-ff-time]').textContent, light: document.documentElement.dataset.ffLight, spoken: document.querySelector('[data-ff-dial] input').getAttribute('aria-valuetext'), now: document.querySelector('[data-ff-now]').hidden, ground: getComputedStyle(document.body).backgroundColor }));
    await page.evaluate(() => document.querySelector('[data-ff="page-hours"]').ffPart.set('23:00')); await sleep(60); const out = { night: await read() };
    await page.focus('[data-ff-dial] input'); await page.keyboard.press('ArrowUp'); await sleep(60); out.later = await read();
    await page.goto(`${srv.origin}/hours-two.html`, { waitUntil: 'load' }); await until(page, () => document.querySelector('[data-ff-dial] input')); await sleep(60); out.next = await read();
    await page.click('[data-ff-now]'); await sleep(120); out.back = await read();
    out.gone = await page.evaluate(() => { document.querySelector('[data-ff="page-hours"]').ffPart.destroy(); return { light: document.documentElement.dataset.ffLight || '', ground: getComputedStyle(document.body).backgroundColor, dial: document.querySelector('[data-ff-dial]').children.length }; });
    return out;
  },
};

const out = await SCENARIOS[scenario]();
await browser.close(); await srv.close();
console.log(JSON.stringify({ ...out, errors }));
