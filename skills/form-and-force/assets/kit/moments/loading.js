// SPDX-License-Identifier: MIT
// loading.js: what every opening shares. Not a part: parts import it, and kit.mjs copies and bundles it with them.
//
// An opening may only show what is true. `needs` lists what the first screen waits for, as promises that always settle:
// its pictures, the page's faces, whatever is marked data-ff-wait, and the promises in window.ffWaits (a scene, a film).
// `follow` shows how far that is: it never runs back, never jumps, never takes longer than `most`, and a key, a click or
// the wheel ends the waiting. `once` answers whether this visit has had its opening already.

const KEY = 'ffOpened';
export const frame = () => new Promise((r) => requestAnimationFrame(r));
// True when the page should simply be there: seen in this session, or arrived in the middle of the page.
export function skip(o) {
  let seen = false; try { seen = !!sessionStorage[KEY]; } catch { /* private mode: it comes again */ }
  if ((o.once !== false && seen) || scrollY > innerHeight * 0.4) return true;
  try { sessionStorage[KEY] = '1'; } catch { /* the same */ }
  return false;
}
const loaded = (i) => (i.complete ? null : new Promise((r) => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); }));
export function needs(host) {
  const list = [], add = (p) => list.push(Promise.resolve(p).catch(() => null));
  const inView = (n) => { const r = n.getBoundingClientRect(); return r.width > 1 && r.top < innerHeight * 1.1 && r.bottom > 0; };
  for (const i of document.images) if (host.contains(i) || i.matches('[data-ff-wait]') || inView(i)) { if (host.contains(i)) i.loading = 'eager'; add(loaded(i)); }
  for (const v of document.querySelectorAll('video[data-ff-wait]')) add(v.readyState >= 3 || v.error ? null : new Promise((r) => { for (const e of ['canplay', 'error', 'abort']) v.addEventListener(e, r, { once: true }); }));
  if (document.fonts) add(document.fonts.ready);
  for (const p of [].concat(window.ffWaits || [])) add(p);
  return list;
}
// tell(v) is called every frame with 0 to 1; the promise settles at 1, or when stop() says that nobody is watching any more.
export async function follow(list, { least = 0.9, most = 6, tell, stop }) {
  const born = performance.now(); let done = 0, hurry = false, shown = 0, then = born; list.forEach((p) => p.then(() => { done++; }));
  const rush = (e) => { if (e.type !== 'keydown' || !['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) hurry = true; }, EV = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
  EV.forEach((k) => addEventListener(k, rush, { passive: true }));
  while (shown < 1) {
    await frame(); if (stop()) break;
    const now = performance.now(), dt = Math.min(0.05, (now - then) / 1000), real = now - born > most * 1000 || hurry ? 1 : list.length ? done / list.length : 1; then = now;
    shown = Math.min(1, shown + Math.min((hurry ? 6 : 1 / Math.max(0.12, least)) * dt, Math.max(0, real - shown)));       // in full, no quicker than the gesture takes
    tell(shown);
  }
  EV.forEach((k) => removeEventListener(k, rush));
  return hurry;
}
// The parts of the first screen get their moment to be made, so the first frames of the change are not spent on them.
export async function settled(el, stop) {
  const first = [...document.querySelectorAll('[data-ff]')].filter((n) => !el.contains(n) && !n.contains(el) && n.getBoundingClientRect().top < innerHeight), by = performance.now() + 500;
  while (!stop() && performance.now() < by && first.some((n) => !n.dataset.ffMounted && !n.dataset.ffFailed && !n.dataset.ffWaiting)) await frame();
}
