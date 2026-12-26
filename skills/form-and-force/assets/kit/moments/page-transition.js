// SPDX-License-Identifier: MIT
// page-transition: leaving the page, a panel in the page's own colour wipes
// over it; the next page opens covered and the panel wipes off. Only
// same-origin links to another page take part: new-tab, download, hash-only
// and modified clicks behave as always, and leaving never waits more than
// 1.2 s. Every page that should open covered carries one line in its <head>,
// before any stylesheet, so the cover is there before the first paint:
//   <script>try{sessionStorage.getItem('ff-veil')&&document.documentElement.classList.add('ff-arrive')}catch(e){}</script>
//   <body data-ff="page-transition" data-ff-opts='{"way":"tide","from":"bottom"}'> … </body>
// opts: way (lift | bow | tide | blades | iris | slit, "lift": shapes.js says what each is; an iris closes on the thing pressed),
//       from (bottom|top|left|right, "bottom"), colour (CSS colour, var(--ff-ink)), label (a word shown on the panel, none).
// In an app that draws its own pages, the router changes the page while it is covered:
//   await el.ffPart.turn(async () => { await router.push(href); });      resolves when the panel has gone
// From an index into a case, the picture that was pressed can travel instead: it grows into the next page's lead picture and
// no panel is shown. Mark it data-ff-carry inside its link, mark the lead picture there data-ff-carried, and put
//   @view-transition { navigation: auto; }
// into the stylesheet of both pages. A browser without view transitions between pages, or a page without that line, shows
// the panel as before.
// Under reduced motion, links navigate at once and no page opens covered.
import { WAYS, cover } from './shapes.js';
export const meta = { gsap: [] };

const OPPOSITE = { bottom: 'top', top: 'bottom', left: 'right', right: 'left' };
const KEY = 'ff-veil';

const store = {
  get() { try { return sessionStorage.getItem(KEY); } catch { return null; } },
  set() { try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode: no cover on arrival */ } },
  clear() { try { sessionStorage.removeItem(KEY); } catch { /* nothing to clear */ } },
};

export default function mount(el, o, { gsap, tokens }) {
  const from = OPPOSITE[o.from] ? o.from : 'bottom', way = WAYS.includes(o.way) ? o.way : 'lift', at = { x: 0.5, y: 0.5 }, now = { t: 0 };
  const veil = document.createElement('div');
  veil.className = 'ff-veil';
  veil.setAttribute('aria-hidden', 'true');
  if (o.colour) veil.style.setProperty('--ff-veil', o.colour);
  if (o.label) { const s = document.createElement('span'); s.className = 'ff-veil-label'; s.textContent = o.label; veil.append(s); }
  document.body.append(veil);
  const root = document.documentElement;
  let leaving = false, fallback = null, hold = 0;
  // It comes from one side and goes on out of the other; a hole or a slit closes and opens where it was made.
  const shut = () => { gsap.killTweensOf(now); veil.style.visibility = 'hidden'; };
  const come = (then) => { now.t = 1; gsap.to(now, { t: 0, duration: tokens.move * (way === 'lift' ? 1 : 1.3), ease: tokens.enter, onStart: () => { veil.style.visibility = 'visible'; }, onUpdate: () => { veil.style.clipPath = cover(way, now.t, { from: OPPOSITE[from], count: o.count, ...at }); }, onComplete: then }); };
  const leave = (then) => { now.t = 0; veil.style.visibility = 'visible'; veil.style.clipPath = 'none'; gsap.to(now, { t: 1, duration: tokens.scene, ease: tokens.enter, onUpdate: () => { veil.style.clipPath = cover(way, now.t, { from, count: o.count, ...at }); }, onComplete: () => { shut(); then && then(); } }); };

  // Arriving through a transition: the head line put a cover up before the first paint; take it off.
  if (store.get() || root.classList.contains('ff-arrive')) {
    store.clear();
    veil.style.clipPath = 'none'; veil.style.visibility = 'visible';
    root.classList.remove('ff-arrive');
    // Two frames: the covered page is painted once before the wipe starts, so a slow page never spends the wipe unseen.
    hold = requestAnimationFrame(() => { hold = requestAnimationFrame(() => leave()); });
  } else shut();

  const ours = (a, e) => {
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
    if (a.hasAttribute('download') || a.closest('[data-ff-no-transition]')) return false;
    const target = a.getAttribute('target');
    if (target && target !== '_self') return false;
    let url;
    try { url = new URL(a.href, location.href); } catch { return false; }
    if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return false;
    if (url.pathname === location.pathname && url.search === location.search) return false;   // the same page: a hash link or a reload
    return url;
  };
  // Can a picture travel from here? Only where the browser does it and this page has asked for it.
  const travels = () => { if (!('CSSViewTransitionRule' in window)) return false; for (const s of document.styleSheets) { try { for (const r of s.cssRules) if (r instanceof CSSViewTransitionRule) return true; } catch { /* another origin's sheet */ } } return false; };
  let carried = null;
  const name = (v) => root.querySelectorAll('[data-ff-carried]').forEach((x) => { x.style.viewTransitionName = v; });   // a name stands on one element of a page
  const go = (href) => { if (leaving) return; leaving = true; clearTimeout(fallback); location.assign(href); };
  const onClick = (e) => {
    const a = e.target.closest('a[href]');
    const url = ours(a, e);
    if (!url) return;
    const picture = a.querySelector('[data-ff-carry]') || (a.matches('[data-ff-carry]') && a);
    if (picture && travels()) { name('none'); carried = picture; carried.style.viewTransitionName = 'ff-carried'; return; }   // the browser follows the link itself, and joins the two pictures
    e.preventDefault();
    store.set();
    if (way === 'iris' || way === 'slit') { const r = a.getBoundingClientRect(); at.x = Math.min(1, Math.max(0, (e.clientX || r.left + r.width / 2) / innerWidth)); at.y = Math.min(1, Math.max(0, (e.clientY || r.top + r.height / 2) / innerHeight)); }
    come(() => go(url.href));
    fallback = setTimeout(() => go(url.href), 1200);   // never hold the visitor: navigate even if the wipe stalls
  };
  // Back and forward restore a page from memory with its cover still up: take it down at once.
  const onShow = (e) => { if (e.persisted) { if (carried) { carried.style.viewTransitionName = ''; carried = null; name(''); } clearTimeout(fallback); leaving = false; store.clear(); shut(); } };
  document.addEventListener('click', onClick);
  window.addEventListener('pageshow', onShow);
  const turn = async (update) => {
    if (leaving) return; leaving = true;
    await new Promise((r) => come(r));
    try { await update(); } finally { await new Promise((r) => requestAnimationFrame(() => leave(r))); leaving = false; }
  };
  return {
    turn,
    destroy() {
      document.removeEventListener('click', onClick);
      window.removeEventListener('pageshow', onShow);
      clearTimeout(fallback);
      cancelAnimationFrame(hold);
      gsap.killTweensOf(now);
      veil.remove();
      root.classList.remove('ff-arrive');
      if (carried) carried.style.viewTransitionName = '';
    },
  };
}
