// SPDX-License-Identifier: MIT
// page-transition: leaving the page, a panel in the page's own colour wipes
// over it; the next page opens covered and the panel wipes off. Only
// same-origin links to another page take part: new-tab, download, hash-only
// and modified clicks behave as always, and leaving never waits more than
// 1.2 s. Every page that should open covered carries one line in its <head>,
// before any stylesheet, so the cover is there before the first paint:
//   <script>try{sessionStorage.getItem('ff-veil')&&document.documentElement.classList.add('ff-arrive')}catch(e){}</script>
//   <body data-ff="page-transition" data-ff-opts='{"from":"bottom"}'> … </body>
// opts: from (bottom|top|left|right, "bottom"), colour (CSS colour, var(--ff-ink)),
//       label (a word shown on the panel while it covers, none).
// Under reduced motion, links navigate at once and no page opens covered.
export const meta = { gsap: [] };

const SHUT = { bottom: 'inset(100% 0% 0% 0%)', top: 'inset(0% 0% 100% 0%)', left: 'inset(0% 100% 0% 0%)', right: 'inset(0% 0% 0% 100%)' };
const AWAY = { bottom: 'inset(0% 0% 100% 0%)', top: 'inset(100% 0% 0% 0%)', left: 'inset(0% 0% 0% 100%)', right: 'inset(0% 100% 0% 0%)' };
const FULL = 'inset(0% 0% 0% 0%)';
const KEY = 'ff-veil';

const store = {
  get() { try { return sessionStorage.getItem(KEY); } catch { return null; } },
  set() { try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode: no cover on arrival */ } },
  clear() { try { sessionStorage.removeItem(KEY); } catch { /* nothing to clear */ } },
};

export default function mount(el, o, { gsap, tokens }) {
  const from = SHUT[o.from] ? o.from : 'bottom';
  const veil = document.createElement('div');
  veil.className = 'ff-veil';
  veil.setAttribute('aria-hidden', 'true');
  if (o.colour) veil.style.setProperty('--ff-veil', o.colour);
  if (o.label) { const s = document.createElement('span'); s.className = 'ff-veil-label'; s.textContent = o.label; veil.append(s); }
  document.body.append(veil);
  const root = document.documentElement;
  let leaving = false, fallback = null, hold = 0;

  // Arriving through a transition: the head line put a cover up before the first paint; take it off.
  if (store.get() || root.classList.contains('ff-arrive')) {
    store.clear();
    gsap.set(veil, { clipPath: FULL, autoAlpha: 1 });
    root.classList.remove('ff-arrive');
    // Two frames: the covered page is painted once before the wipe starts, so a slow page never spends the wipe unseen.
    hold = requestAnimationFrame(() => { hold = requestAnimationFrame(() => gsap.to(veil, { clipPath: AWAY[from], duration: tokens.scene, ease: tokens.enter })); });
  } else gsap.set(veil, { clipPath: SHUT[from], autoAlpha: 1 });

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
  const go = (href) => { if (leaving) return; leaving = true; clearTimeout(fallback); location.assign(href); };
  const onClick = (e) => {
    const a = e.target.closest('a[href]');
    const url = ours(a, e);
    if (!url) return;
    e.preventDefault();
    store.set();
    gsap.to(veil, { clipPath: FULL, duration: tokens.move, ease: tokens.enter, onComplete: () => go(url.href) });
    fallback = setTimeout(() => go(url.href), 1200);   // never hold the visitor: navigate even if the wipe stalls
  };
  // Back and forward restore a page from memory with its cover still up: take it down at once.
  const onShow = (e) => { if (e.persisted) { clearTimeout(fallback); leaving = false; store.clear(); gsap.set(veil, { clipPath: SHUT[from] }); } };
  document.addEventListener('click', onClick);
  window.addEventListener('pageshow', onShow);
  return {
    destroy() {
      document.removeEventListener('click', onClick);
      window.removeEventListener('pageshow', onShow);
      clearTimeout(fallback);
      cancelAnimationFrame(hold);
      gsap.killTweensOf(veil);
      veil.remove();
      root.classList.remove('ff-arrive');
    },
  };
}
