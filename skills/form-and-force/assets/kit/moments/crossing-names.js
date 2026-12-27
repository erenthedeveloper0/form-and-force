// SPDX-License-Identifier: MIT
// crossing-names: the names of the works are the index, the progress and the title at once. Those still to come stand large at the
// lower right. The next one gets small, crosses the middle line beside the firm's own name while its picture comes up from below, and
// stands large again at the upper left as the title of what one now sees.
//   <section data-ff="crossing-names">
//     <ol><li><a href="/red-ridge">Red Ridge</a><img src="…" alt="…"></li> <li><a href="/skerry">Skerry</a><video src="…" poster="…" muted loop playsinline></video></li> …</ol>
//     <p data-ff-line><span>North</span><span>&amp;</span><span>Salt</span></p>          optional: one to three words that rest on the middle line
//   </section>
// Every picture has its own ink, and the letters change it exactly where one picture ends and the next begins, in the middle of a
// letter if need be. It is the lighter or the darker of --ff-cn-light and --ff-cn-dark, whichever reads better on that picture where the
// names stand; two, if the sky is pale and the ground dark. data-ff-ink="#…" on the <li> sets it, "#… #…" one for the title and one for the rest.
// Set the type on the section (one heavy face); the size is worked out: size (a name's height as a share of the width, 0.092; less if the
// longest would not fit). opts: small (the size on the line, 0.19), length (screens of scroll for each work, 1), top (px kept free above the title, 0).
// A press on a waiting name goes to it, a press on the title opens the work. Four to ten works, each with a picture that fills a screen;
// calm at the upper left and the lower right. Still, or without script, it is a list of links with their pictures.
import { clamp, hold, lerp } from './stage.js';
export const meta = { gsap: ['ScrollTrigger'] };

const soft = (t) => t * t * (3 - 2 * t), HOLD = 0.35;
export default function mount(el, o, lib) {
  const { ScrollTrigger, gone } = lib, items = [...el.querySelectorAll('ol > li, ul > li')], N = items.length, line = el.querySelector('[data-ff-line]');
  if (N < 2) throw new Error('needs a list of at least two works, each an <a> and a picture');
  const works = items.map((li) => ({ li, a: li.querySelector('a'), pic: li.querySelector('video, picture, img'), name: li.querySelector('a').textContent.trim(), w: 0 })), kept = items.map((li) => li.getAttribute('style'));
  let seen = -1, S = 0, L = 0.19, pad = 0, undo = [], ctx = null;
  const go = (i) => { const t = ScrollTrigger.getAll().find((x) => x.trigger === el); if (t) scrollTo({ top: t.start + ((t.end - t.start) * i) / (N - 1 + HOLD), behavior: 'smooth' }); };
  // The ink for a picture, measured where names stand on it at this size of screen: the title above, the waiting names and the line below.
  const ink = async (w, i, { W, H }) => {
    const set = (top, low) => { w.li.style.setProperty('--ff-cn-ink', low); w.li.style.setProperty('--ff-cn-top', top); };
    if (w.li.dataset.ffInk) { const [a, b] = w.li.dataset.ffInk.trim().split(/\s+/); return set(a, b || a); }
    const m = w.pic && (w.pic.matches('picture') ? w.pic.querySelector('img') : w.pic), light = 'var(--ff-cn-light, #fff)', dark = 'var(--ff-cn-dark, #0c0c0c)';
    try {
      if (m.tagName === 'IMG') { m.loading = 'eager'; await m.decode(); } else if (m.readyState < 2) await new Promise((r) => m.addEventListener('loadeddata', r, { once: true }));
      if (gone() || !el.classList.contains('is-live')) return;
      const k = 64 / W, w1 = 64, h1 = Math.round(H * k), x = Object.assign(document.createElement('canvas'), { width: w1, height: h1 }).getContext('2d', { willReadFrequently: true }), iw = m.naturalWidth || m.videoWidth, ih = m.naturalHeight || m.videoHeight, z = Math.max(w1 / iw, h1 / ih); x.drawImage(m, (w1 - iw * z) / 2, (h1 - ih * z) / 2, iw * z, ih * z);
      const d = x.getImageData(0, 0, w1, h1).data, lin = (v) => (v / 255) ** 2.2, wait = works.slice(i + 1), far = Math.max(0, ...wait.map((n) => n.w)), low = H / 2 + S * 0.1;
      // How much of a piece of the picture each ink could not be read on.
      const lost = (x0, y0, x1, y1) => { let a = 0, b = 0, sum = 0, n = 0; for (let q = Math.floor(y0 * k); q < Math.min(h1, y1 * k); q++) for (let p = Math.max(0, Math.floor(x0 * k)); p < Math.min(w1, x1 * k); p++) { const t = (q * w1 + p) * 4, l = 0.2126 * lin(d[t]) + 0.7152 * lin(d[t + 1]) + 0.0722 * lin(d[t + 2]); a += 1.05 / (l + 0.05) < 3; b += (l + 0.05) / 0.056 < 3; sum += l; n++; } return { a: a / n, b: b / n, l: sum / n }; };
      const top = lost(0, 0, pad + w.w, S * 1.2), rest = wait.length ? lost(W - far - pad, low, W, Math.min(H, low + wait.length * S * 0.9)) : lost(0, H / 2 - S * 0.15, W, H / 2 + S * 0.15), pick = (z) => (Math.abs(z.a - z.b) > 0.04 ? z.b < z.a : z.l > 0.3);
      // One ink if it can be read in both places; two only if it cannot.
      const one = pick({ a: Math.max(top.a, rest.a), b: Math.max(top.b, rest.b), l: (top.l + rest.l) / 2 }), bad = one ? Math.max(top.b, rest.b) : Math.max(top.a, rest.a); if (bad > 0.3) set(pick(top) ? dark : light, pick(rest) ? dark : light); else set(one ? dark : light, one ? dark : light);
    } catch { set(light, light); /* a picture from elsewhere may not be read */ }
  };
  const spec = {
    length: (N - 1 + HOLD) * (o.length ?? 1), minHeight: 380, scrub: 0.35,
    enter() {
      works.forEach((w, i) => {
        w.li.style.zIndex = i; w.type = Object.assign(document.createElement('div'), { className: 'ff-cn-type' }); w.type.setAttribute('aria-hidden', 'true');
        w.names = works.map((x, j) => { const s = Object.assign(document.createElement('span'), { className: 'ff-cn-name', textContent: x.name }); s.onclick = () => (j === seen ? x.a.click() : go(j)); w.type.append(s); return s; });
        w.words = line ? [...line.children].map((n, j, all) => { const s = Object.assign(document.createElement('span'), { className: 'ff-cn-word', textContent: n.textContent }); s.dataset.at = all.length === 1 ? 'mid' : j === 0 ? 'start' : j === all.length - 1 ? 'end' : 'mid'; w.type.append(s); return s; }) : [];
        w.li.append(w.type);
      });
      const focus = (e) => { const i = works.findIndex((w) => w.a === e.target); if (i >= 0 && i !== seen && e.target.matches(':focus-visible')) go(i); }; el.addEventListener('focusin', focus);
      const calm = () => play(); document.addEventListener('ff:motion', calm); undo = [() => el.removeEventListener('focusin', focus), () => document.removeEventListener('ff:motion', calm)];
    },
    measure(c) {
      ctx = c; const probe = works[0].names; el.style.setProperty('--ff-cn-size', '100px'); const wide = probe.map((n) => n.offsetWidth); const most = c.W < 700 ? c.W - 28 : c.W * 0.7, phone = c.W < 700;
      S = Math.min(c.W * (phone ? Math.max(0.125, o.size ?? 0) : o.size ?? 0.092), (100 * most) / Math.max(...wide), c.H * 0.2); pad = Math.max(14, c.W * 0.016); L = Math.max(o.small ?? 0.19, 16 / S); el.style.setProperty('--ff-cn-small', `${(S * L).toFixed(2)}px`); el.style.setProperty('--ff-cn-size', `${S.toFixed(2)}px`); works.forEach((w, i) => { w.w = (wide[i] * S) / 100; });
      works.forEach((w, i) => { Object.assign(w.a.style, { left: `${pad}px`, top: `${(o.top || 0) + pad * 0.6}px`, width: `${w.w}px`, height: `${S}px` }); w.words.forEach((n) => { n.x = n.offsetLeft - (n.dataset.at === 'mid' ? n.offsetWidth / 2 : 0); n.wide = n.offsetWidth; }); ink(w, i, c); });
    },
    update(p) {
      if (!ctx) return; const { W, H } = ctx, at = Math.min(N - 1, p * (N - 1 + HOLD)), mid = H / 2, pitch = S * 0.9, top = (o.top || 0) + pad * 0.6, aside = Math.max(W * 0.07, pad * 6);
      const spot = works.map((w, i) => {      // how far this one is from its turn: 1 and more waiting, 0.65 to 0.35 on the line, 0 the title, below it gone
        const d = i - at, wide = w.w * L, right = W - pad - wide - aside, left = pad + aside, low = mid + S * 0.14, on = mid - (S * L) / 2;
        if (d >= 1) return { x: W - pad - w.w, y: low + (d - 1) * pitch, s: 1 };
        if (d >= 0.65) { const t = soft((1 - d) / 0.35), s = lerp(1, L, t); return { x: lerp(W - pad, right + wide, t) - w.w * s, y: lerp(low, on, t), s }; }
        if (d >= 0.35) return { x: lerp(right, left, soft((0.65 - d) / 0.3)), y: on, s: L, line: true };
        if (d >= 0) { const t = soft((0.35 - d) / 0.35); return { x: lerp(left, pad, t), y: lerp(on, top, t), s: lerp(L, 1, t), t }; }
        return { x: pad, y: top + d * (S + top) * 1.5, s: 1, t: 1 };
      });
      const now = Math.round(at - 0.001), label = spot.find((q) => q.line), li = spot.findIndex((q) => q.line);
      works.forEach((w, i) => {
        const r = i ? clamp((at - (i - 0.65)) / 0.3) : 1, over = i < N - 1 && at - (i + 0.35) >= 0.3, vis = r > 0 && !over; w.on = vis; w.li.style.visibility = vis ? 'visible' : 'hidden'; if (!vis) return;
        w.li.style.clipPath = r >= 1 ? 'none' : `inset(${((1 - r) * 100).toFixed(2)}% 0 0 0)`; if (w.pic) w.pic.style.transform = `scale(${(1.1 - 0.05 * clamp(at - i + 1, 0, 2)).toFixed(4)})`;
        spot.forEach((q, j) => { const n = w.names[j], gone2 = q.y > H || q.y < -S * 1.1; n.style.visibility = gone2 ? 'hidden' : 'inherit'; if (!gone2) n.style.color = !q.t ? '' : q.t > 0.99 ? 'var(--ff-cn-top)' : `color-mix(in oklab, var(--ff-cn-top) ${(q.t * 100).toFixed(0)}%, var(--ff-cn-ink))`; if (!gone2) n.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) scale(${q.s.toFixed(4)})`; });
        // The firm's own words make way for the one that is crossing.
        for (const n of w.words) n.style.opacity = label ? clamp(Math.max(n.x - (label.x + works[li].w * L), label.x - (n.x + n.wide)) / 26).toFixed(2) : 1;
      });
      if (now !== seen) { seen = now; works.forEach((w, i) => { w.li.classList.toggle('is-on', i === seen); }); }
      play();
    },
    leave() { undo.forEach((f) => f()); works.forEach((w, i) => { w.type && w.type.remove(); w.a.style.cssText = ''; if (w.pic) { w.pic.style.transform = ''; w.pic.pause && w.pic.pause(); } if (kept[i] === null) w.li.removeAttribute('style'); else w.li.setAttribute('style', kept[i]); w.li.classList.remove('is-on'); }); el.style.removeProperty('--ff-cn-size'); el.style.removeProperty('--ff-cn-small'); seen = -1; ctx = null; },
  };
  const play = () => { const calm = document.documentElement.classList.contains('ff-paused'); for (const w of works) if (w.pic && w.pic.play) { if (w.on && !calm) { if (w.pic.paused) w.pic.play().catch(() => null); } else if (!w.pic.paused) w.pic.pause(); } };
  return hold(el, lib, spec);
}
