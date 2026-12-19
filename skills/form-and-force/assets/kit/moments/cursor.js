// SPDX-License-Identifier: MIT
// cursor: a follower that trails the pointer inside its host and says what a
// click will do there: it grows over links and buttons, and shows a word
// (View, Play, Drag, Open) over anything marked with data-cursor. The system
// cursor stays visible unless asked otherwise, and always over text fields.
//   <main data-ff="cursor"> … <a href="/work/tide" data-cursor="View">…</a> … </main>
// opts: size (px, 12), grow (scale over links, 3.2), lag (s, 0.32),
//       blend (true: mix-blend-mode difference, so it reads on any ground),
//       hide (false: true hides the system cursor over the host, never over fields).
// Pointer devices with motion only: on touch screens and under reduced motion it does not exist.
export const meta = { gsap: [], pointer: true };

const FIELD = 'input, textarea, select, [contenteditable="true"], iframe';
const ACTION = 'a[href], button, [role="button"], summary, label[for]';

export default function mount(el, o, { gsap, tokens }) {
  const dot = document.createElement('div');
  dot.className = 'ff-cursor';
  dot.setAttribute('aria-hidden', 'true');
  dot.style.setProperty('--ff-cursor-size', `${o.size || 12}px`);
  if (o.blend !== false) dot.classList.add('ff-cursor-blend');
  const label = document.createElement('span');
  label.className = 'ff-cursor-label';
  dot.append(label);
  document.body.append(dot);
  if (o.hide) el.classList.add('ff-cursor-none');
  const lag = o.lag ?? 0.32;
  const xTo = gsap.quickTo(dot, 'x', { duration: lag, ease: 'power3.out' });
  const yTo = gsap.quickTo(dot, 'y', { duration: lag, ease: 'power3.out' });
  let state = '', seen = false;
  const set = (next, word = '') => {
    if (next === state && label.textContent === word) return;
    state = next;
    label.textContent = word;
    dot.dataset.state = next;
    const scale = next === 'word' ? 5.5 : next === 'action' ? (o.grow ?? 3.2) : next === 'field' ? 0 : 1;
    gsap.to(dot, { scale, autoAlpha: next === 'field' ? 0 : 1, duration: tokens.quick, ease: tokens.enter, overwrite: 'auto' });
  };
  const onMove = (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    if (!seen) { seen = true; gsap.set(dot, { x: e.clientX, y: e.clientY }); set('idle'); }
    xTo(e.clientX); yTo(e.clientY);
  };
  const onOver = (e) => {
    const t = e.target;
    if (t.closest(FIELD)) return set('field');
    const marked = t.closest('[data-cursor]');
    if (marked && el.contains(marked)) return set('word', marked.dataset.cursor);
    if (t.closest(ACTION)) return set('action');
    set('idle');
  };
  const onLeave = () => { seen = false; state = ''; gsap.to(dot, { autoAlpha: 0, scale: 0.6, duration: tokens.quick, ease: tokens.exit, overwrite: 'auto' }); };
  const onDown = () => gsap.to(dot, { scale: '*=0.8', duration: tokens.quick * 0.6, ease: tokens.enter, yoyo: true, repeat: 1 });
  el.addEventListener('pointermove', onMove, { passive: true });
  el.addEventListener('pointerover', onOver, { passive: true });
  el.addEventListener('pointerleave', onLeave, { passive: true });
  el.addEventListener('pointerdown', onDown, { passive: true });
  return {
    destroy() {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerover', onOver);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('pointerdown', onDown);
      el.classList.remove('ff-cursor-none');
      gsap.killTweensOf(dot);
      dot.remove();
    },
  };
}
