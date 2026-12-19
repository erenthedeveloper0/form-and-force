// SPDX-License-Identifier: MIT
// scramble-text: a short label decodes into place (a section number, a name in
// an index, a status), the way a departures board or a terminal settles. For
// labels of a few words only, never sentences. The real text stays in the page
// for assistive technology; only a copy marked aria-hidden scrambles, and its
// width is held so the line around it does not shift.
//   <span data-ff="scramble-text" data-ff-opts='{"trigger":"enter"}'>Index of works</span>
// opts: trigger load|enter|hover (enter; hover plays on the nearest link or button,
//       on pointer and keyboard focus, and on touch screens it plays once on enter),
//       chars (the alphabet it scrambles through: upperCase, lowerCase,
//       upperAndLowerCase, or your own string such as "01" or "/-_"), delay (s).
export const meta = { gsap: ['ScrambleTextPlugin', 'ScrollTrigger'] };

export default function mount(el, o, { gsap, ScrollTrigger, tokens, coarse }) {
  if (el.children.length) throw new Error('takes plain text only (no child elements)');
  const text = el.textContent.trim();
  if (!text || text.length > 48) throw new Error('needs a label of 1 to 48 characters');
  const width = el.getBoundingClientRect().width;
  el.textContent = '';
  const real = document.createElement('span');
  real.className = 'ff-sr';
  real.textContent = text;
  const shown = document.createElement('span');
  shown.className = 'ff-scramble';
  shown.setAttribute('aria-hidden', 'true');
  shown.textContent = text;
  shown.style.minWidth = `${Math.ceil(width)}px`;
  el.append(real, shown);
  const duration = Math.min(1.6, 0.35 + text.length * 0.03) * (tokens.scene / 0.9);
  let tween = null;
  const play = () => {
    if (tween && tween.isActive()) return;
    tween = gsap.to(shown, { duration, delay: o.delay || 0, ease: 'none', scrambleText: { text, chars: o.chars || 'upperCase', revealDelay: duration * 0.25, speed: 0.6 } });
  };
  const trigger = o.trigger === 'hover' && coarse() ? 'enter' : (['load', 'enter', 'hover'].includes(o.trigger) ? o.trigger : 'enter');
  let st = null, host = null;
  if (trigger === 'load') play();
  if (trigger === 'enter') st = ScrollTrigger.create({ trigger: el, start: 'clamp(top 90%)', once: true, onEnter: play });
  if (trigger === 'hover') {
    host = el.closest('a, button') || el;
    host.addEventListener('pointerenter', play);
    host.addEventListener('focus', play);
  }
  return {
    destroy() {
      if (st) st.kill();
      if (host) { host.removeEventListener('pointerenter', play); host.removeEventListener('focus', play); }
      if (tween) tween.kill();
      el.textContent = text;
    },
  };
}
