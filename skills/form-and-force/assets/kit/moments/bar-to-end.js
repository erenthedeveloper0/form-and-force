// SPDX-License-Identifier: MIT
// bar-to-end: the small bar that has gone with the reader all the way opens, and is the last screen of the page. No footer
// arrives under a bar that says the same: the companion turns out to be the destination.
//   <footer data-ff="bar-to-end"><div class="…"> <a data-ff-bar="start" href="/">Name</a> <a data-ff-bar="end" href="#book">Tonight 22.04</a>
//     <div data-ff-end> what belongs at the end: the way to write, to book, the small print </div> </div></footer>
// Lay out the end as it shall be, in the one child of the footer. The bar is that same end seen through a small window at the
// foot of the screen; what is marked data-ff-bar stands small at the bar's start or end there, and goes to its own place as the
// window opens over the last screen of scroll. A <button data-ff-open="Close"> among them opens it
// anywhere, as the site's menu; its value is what it says while open.
// opts: wide (the bar's width, as a share of the screen, 0.42), high (px, 64), low (px under it, 16), rim (px left round the end, 0),
//       from (px of scroll before the bar shows, 0), shade (how dark the page behind gets, 0.4), round (the bar's corners in px, 999).
// api: open(), close(). For a page with one thing to do at its end and a name worth showing large. Still, or without script, it is a
// footer like any other, at the end.
export const meta = { gsap: ['ScrollTrigger'] };

const clamp = (v) => Math.min(1, Math.max(0, v)), sine = (t) => 0.5 - Math.cos(Math.PI * t) / 2, mix = (a, b, t) => a + (b - a) * t;

export default function mount(el, o, { gsap, ScrollTrigger, tokens, gone }) {
  const panel = el.firstElementChild, bits = [...panel.querySelectorAll('[data-ff-bar]')], end = [...panel.querySelectorAll('[data-ff-end]')], button = panel.querySelector('[data-ff-open]'), word = button && button.textContent;
  const shade = document.createElement('div'); shade.className = 'ff-bt-shade'; el.before(shade); el.classList.add('is-live'); const S = { force: 0, in: o.from ? 0 : 1 }; let G = null, last = -1;
  const measure = () => {
    if (gone()) return; el.style.height = ''; panel.classList.remove('is-held'); panel.style.cssText = ''; bits.forEach((n) => { n.style.transform = ''; });
    const W = document.documentElement.clientWidth, V = innerHeight, H = panel.offsetHeight, seen = Math.min(H, V), p = panel.getBoundingClientRect(), phone = W < 700, low = o.low ?? 16, w = phone ? W - 2 * Math.max(12, low * 0.75) : Math.max(320, W * (o.wide ?? 0.42)), h = o.high ?? 64, pad = h * 0.36, x = (W - w) / 2, y = seen - low - h; let left = x + pad, right = x + w - pad * 0.6;
    // What would not fit side by side is made smaller together; the button keeps its size.
    const rows = bits.map((n) => { const r = n.getBoundingClientRect(), b = n === button; return { n, r, b, k: Math.min(1, h * (b || n.dataset.ffBar === 'end' ? 0.66 : 0.42) / r.height) }; }), fixed = rows.reduce((s, q) => s + 10 + (q.b ? q.r.width * q.k : 0), 0), loose = rows.reduce((s, q) => s + (q.b ? 0 : q.r.width * q.k), 0), fit = Math.min(1, (w - pad * 1.6 - fixed) / Math.max(1, loose));
    G = { W, V, H, seen, x, y, h, low, top: el.offsetTop, bits: rows.map(({ n, r, b, k: full }) => { const k = b ? full : full * fit, at = n.dataset.ffBar === 'end' ? (right -= r.width * k + 6) + 6 : left; if (n.dataset.ffBar !== 'end') left += r.width * k + pad * 0.6; return { n, k, dx: at - (r.left - p.left), dy: y + (h - r.height * k) / 2 - (r.top - p.top) }; }) };
    el.style.height = `${H}px`; last = -1; draw();
  };
  function draw() {
    if (!G) return; const run = clamp((scrollY + G.V - G.top) / G.seen), p = Math.max(run, S.force), key = p * 4 + S.in + (S.force > 0 ? 9 : 0) + (run >= 1 ? 20 : 0); if (key === last) return; last = key;
    const landed = run >= 1; el.classList.toggle('is-last', landed); panel.classList.toggle('is-held', !landed); panel.style.top = landed ? '' : `${G.V - G.seen}px`;
    // It gets broad first and high after, so it never stands there as a tower.
    const a = sine(clamp(p * 1.25)), b = Math.max(p, sine(p)), rim = o.rim ?? 0, x = mix(G.x, rim, a), t = mix(G.y, rim, b), f = mix(G.low, rim, b), away = (1 - S.in) * (G.h + G.low + 4);
    panel.style.clipPath = p >= 1 && !rim ? '' : `inset(${(t + away).toFixed(1)}px ${x.toFixed(1)}px ${Math.max(0, G.H - G.seen + f - away).toFixed(1)}px round ${mix(Math.min(o.round ?? 999, G.h / 2), rim ? 18 : 0, a).toFixed(1)}px)`;
    for (const q of G.bits) q.n.style.transform = p >= 1 ? '' : `translate(${(q.dx * (1 - a)).toFixed(1)}px,${(q.dy * (1 - b) + away).toFixed(1)}px) scale(${mix(q.k, 1, (a + b) / 2).toFixed(4)})`;
    end.forEach((n) => { n.style.opacity = clamp((p - 0.62) / 0.33).toFixed(3); n.inert = p < 0.8; }); shade.style.opacity = (Math.min(1, p * 1.2) * (o.shade ?? 0.4)).toFixed(3); shade.style.pointerEvents = S.force > 0.5 && run < 1 ? 'auto' : 'none';
    if (button) { button.setAttribute('aria-expanded', String(S.force > 0.5)); if (button.dataset.ffOpen) button.textContent = S.force > 0.5 ? button.dataset.ffOpen : word; } el.classList.toggle('is-open', p > 0.8);
  }
  const go = (v) => gsap.to(S, { force: v, duration: v ? tokens.scene : tokens.scene * 0.7, ease: tokens.travel, overwrite: 'auto', onUpdate: draw });
  const close = () => { if (S.force) go(0); }, open = () => go(1);
  const press = () => (S.force > 0.5 ? close() : open()), key = (e) => { if (e.key === 'Escape' && S.force) { close(); button && button.focus(); } };
  const scroll = () => { if (S.force === 1) go(0); if (o.from) { const want = scrollY > o.from || S.force ? 1 : 0; if (want !== S.want) { S.want = want; gsap.to(S, { in: want, duration: tokens.move, ease: tokens.enter, onUpdate: draw }); } } draw(); };
  const follow = (e) => { const a = e.target.closest('a[href^="#"]'); if (a && S.force) close(); };
  measure(); addEventListener('scroll', scroll, { passive: true }); addEventListener('keydown', key); shade.addEventListener('click', close); button && button.addEventListener('click', press); panel.addEventListener('click', follow); document.fonts && document.fonts.ready.then(measure);
  ScrollTrigger.addEventListener('refresh', measure);
  return { open, close, destroy() { ScrollTrigger.removeEventListener('refresh', measure); removeEventListener('scroll', scroll); removeEventListener('keydown', key); button && (button.removeEventListener('click', press), (button.textContent = word), button.removeAttribute('aria-expanded')); panel.removeEventListener('click', follow); gsap.killTweensOf(S); shade.remove(); el.classList.remove('is-live', 'is-open', 'is-last'); el.style.height = ''; panel.classList.remove('is-held'); panel.style.cssText = ''; bits.forEach((n) => { n.style.transform = ''; }); end.forEach((n) => { n.style.opacity = ''; n.inert = false; }); } };
}
