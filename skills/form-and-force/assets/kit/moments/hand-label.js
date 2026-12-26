// SPDX-License-Identifier: MIT
// hand-label: inside one region the pointer carries a word that says what a
// press will do here: open, drag, listen. The system's own pointer stays, so
// nothing about pointing is slower or less exact; the label hangs behind it,
// leans with the speed, and changes its word with a small stretch.
//   <section data-ff="hand-label"> … <a href="…" data-ff-say="Read">…</a> <div data-ff-say="Drag">…</div> </section>
// It adds nothing that only a pointer can learn: each thing must be what its label says without it. No label on touch,
// for the keyboard, or under reduced motion. Style .ff-hl as the page's own (a sticker, a tab, a pill, a mark).
// opts: side ("right" | "left" | "under": where it hangs from the pointer, "right"), lean (0..1, 0.6)
export const meta = { gsap: [], pointer: true };

export default function mount(el, o, { gsap, tokens }) {
  const tag = Object.assign(document.createElement('div'), { className: 'ff-hl' }), word = document.createElement('span'); tag.setAttribute('aria-hidden', 'true'); tag.append(word); document.body.append(tag);
  const cs = getComputedStyle(el); for (const k of ['--ff-ink', '--ff-ground', '--ff-accent']) { const v = cs.getPropertyValue(k); if (v) tag.style.setProperty(k, v); }
  const S = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, on: 0, raf: 0, last: 0, said: '', want: false }, lean = o.lean ?? 0.6;
  const tick = (now) => {
    S.raf = 0; const dt = Math.min(0.032, S.last ? (now - S.last) / 1000 : 0.016), w = 21, z = 0.78; S.last = now;
    for (const a of ['x', 'y']) { const v = 'v' + a; S[v] += (w * w * (S['t' + a] - S[a]) - 2 * w * z * S[v]) * dt; S[a] += S[v] * dt; }
    S.on += ((S.want ? 1 : 0) - S.on) * (1 - Math.exp(-dt * (S.want ? 16 : 22)));
    const g = o.side === 'left' ? [-100, -50, -18, 0] : o.side === 'under' ? [-50, 0, 0, 26] : [0, -50, 20, 6], r = Math.max(-0.32, Math.min(0.32, S.vx * 0.00022)) * lean, s = Math.min(0.14, Math.hypot(S.vx, S.vy) * 0.00006) * lean;
    tag.style.transform = `translate3d(${(S.x + g[2]).toFixed(1)}px, ${(S.y + g[3]).toFixed(1)}px, 0) translate(${g[0]}%, ${g[1]}%) rotate(${r.toFixed(4)}rad) scale(${(S.on * (1 + s)).toFixed(4)}, ${(S.on * (1 - s)).toFixed(4)})`;
    tag.style.visibility = S.on < 0.02 ? 'hidden' : 'visible';
    if (S.want || S.on > 0.004) S.raf = requestAnimationFrame(tick); else S.last = 0;
  };
  const move = (e) => {
    if (e.pointerType !== 'mouse') return; const t = e.target.closest && e.target.closest('[data-ff-say]'), say = t && el.contains(t) ? t.dataset.ffSay : '';
    S.tx = e.clientX; S.ty = e.clientY; if (say && S.on < 0.03) { S.x = S.tx; S.y = S.ty; S.vx = S.vy = 0; } S.want = !!say;
    if (say && say !== S.said) { const w0 = tag.offsetWidth, first = !S.said || S.on < 0.1; S.said = say; word.textContent = say; if (!first) { const w1 = tag.offsetWidth; gsap.fromTo(word, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: tokens.quick, ease: tokens.enter }); gsap.fromTo(tag, { width: w0 }, { width: w1, duration: tokens.quick * 1.4, ease: tokens.enter, clearProps: 'width' }); } }
    if (!S.raf && (S.want || S.on > 0.004)) S.raf = requestAnimationFrame(tick);
  };
  const out = () => { S.want = false; if (!S.raf && S.on > 0.004) S.raf = requestAnimationFrame(tick); };
  el.addEventListener('pointermove', move); el.addEventListener('pointerleave', out); el.addEventListener('pointerdown', move);
  return { destroy() { cancelAnimationFrame(S.raf); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', out); el.removeEventListener('pointerdown', move); gsap.killTweensOf([tag, word]); tag.remove(); } };
}
