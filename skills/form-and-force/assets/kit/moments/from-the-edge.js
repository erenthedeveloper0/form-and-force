// SPDX-License-Identifier: MIT
// from-the-edge: the thin line that shows the loading is a thing seen from the side. When all is there it turns, the light
// runs over its face, and it is the record, the plate, the ticket, the film disc that the page is about.
//   <div data-ff="opening"><div data-ff-into="#record"><div data-ff="from-the-edge" data-ff-opts='{"round":true}'><img src="…" alt=""></div></div></div>
//   <a href="…" data-ff="from-the-edge" data-ff-opts='{"axis":"y","start":"seen"}'><img …></a>                 or a thing in a list, as it is reached
// opts: axis ("x": the line lies, "y": it stands), round (a disc, false), thick (px the thing is thick; what is true of it, 5),
//       turn (s, 1.15), start ("held" inside an opening, which gives it progress() and then ready(); "seen"; "hand": it stands
//       on its edge until a pointer or the focus is on it), shine (0 to 1, 0.6).
// The colour of the edge is --ff-rim, else the text colour. For things whose side people know. A photograph of a place has
// none: there it would be a wipe. Still, or without script, the thing stands open.
export const meta = { gsap: [] };

export default function mount(el, o, { gsap, tokens, whileSeen }) {
  const y = o.axis === 'y', thick = o.thick ?? 5, start = o.start ?? (el.closest('[data-ff="opening"]') ? 'held' : 'seen'), S = { line: 0, turn: 0 };
  const thing = document.createElement('span'), body = document.createElement('span'), side = document.createElement('span'), shine = document.createElement('span');
  thing.className = 'ff-fe-thing'; body.className = 'ff-fe-body'; side.className = 'ff-fe-side'; shine.className = 'ff-fe-shine'; shine.setAttribute('aria-hidden', 'true'); side.setAttribute('aria-hidden', 'true');
  body.append(...el.childNodes, shine); const many = Math.max(1, Math.min(8, Math.round(thick / 1.5))), plates = Array.from({ length: many }, (_, i) => { const p = document.createElement('i'); p.className = 'ff-fe-plate'; p.setAttribute('aria-hidden', 'true'); p.style.transform = `translateZ(${(-thick * (i + 1) / many).toFixed(2)}px)`; return p; });
  thing.append(...plates, body); el.append(thing, side); el.classList.add('is-live'); el.classList.toggle('is-round', !!o.round); el.classList.toggle('is-standing', y);
  side.style[y ? 'width' : 'height'] = `${thick}px`;
  const put = () => {
    const a = 90 * (1 - S.turn), edge = Math.min(1, Math.max(0, (a - 83) / 5)), c = Math.cos(a * Math.PI / 180);
    side.style.transform = y ? `translateX(-50%) scaleY(${S.line.toFixed(4)})` : `translateY(-50%) scaleX(${S.line.toFixed(4)})`; side.style.opacity = edge.toFixed(3);
    thing.style.transform = `rotate${y ? 'Y' : 'X'}(${(y ? -a : a).toFixed(3)}deg)`; thing.style.visibility = S.turn > 0 ? '' : 'hidden';
    // The lamp hangs in front and above: the face catches it on the way round and loses it when it faces the room.
    const hit = Math.exp(-(((a - 46) / 17) ** 2)) * (o.shine ?? 0.6); shine.style.opacity = hit.toFixed(3); shine.style.setProperty('--ff-at', `${(115 - a * 1.7).toFixed(1)}%`); body.style.filter = a > 1 ? `brightness(${(0.42 + 0.58 * c + hit * 0.25).toFixed(3)})` : '';
  };
  const go = (to, d, ease) => new Promise((r) => { gsap.to(S, { ...to, duration: d, ease, overwrite: true, onUpdate: put, onComplete: r, onInterrupt: r }); });
  const ready = async (hurry) => { const f = hurry ? 0.5 : 1; if (S.line < 1) await go({ line: 1 }, 0.35 * f, 'power2.out'); await go({ turn: 1 }, (o.turn ?? 1.15) * f, 'power3.inOut'); };
  put(); let stop = null, on = null, off = null;
  if (start === 'seen') stop = whileSeen(el, (v) => { if (v && !S.line) { stop && stop(); ready(); } });
  if (start === 'hand') { S.line = 1; put(); on = () => go({ turn: 1 }, tokens.scene * 0.8, tokens.enter); off = () => go({ turn: 0 }, tokens.scene * 0.7, tokens.travel); el.addEventListener('pointerenter', on); el.addEventListener('focusin', on); el.addEventListener('pointerleave', off); el.addEventListener('focusout', off); }
  return { progress(v) { if (v > S.line) { S.line = v; put(); } }, ready, show: () => ready(true),
    destroy() { gsap.killTweensOf(S); stop && stop(); if (on) { el.removeEventListener('pointerenter', on); el.removeEventListener('focusin', on); el.removeEventListener('pointerleave', off); el.removeEventListener('focusout', off); } shine.remove(); el.prepend(...body.childNodes); thing.remove(); side.remove(); el.classList.remove('is-live', 'is-round', 'is-standing'); } };
}
