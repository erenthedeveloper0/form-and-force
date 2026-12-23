// SPDX-License-Identifier: MIT
// copy-line: an address, a number, a command or a colour that can be taken along with one press. The button exists only
// where the browser can copy, says what it will copy, and says when it has. Without it the words can be marked by hand.
//   <p data-ff="copy-line"><span data-ff-copy>studio@example.com</span></p>
// data-ff-copy="…" copies something other than what is read ("+4512345678" under "+45 12 34 56 78").
// opts: say { copy: "Copy", done: "Copied", failed: "Mark the text and copy it" }.
// Ported from taste-skill (https://github.com/Leonxlnx/taste-skill @ bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb,
// skills/taste-skill/assets/motion/parts/copy-button/part.js), Copyright (c) 2026 Leonxlnx, MIT: licenses/taste-skill.txt.
// Changed: the button is made by the part and named after what it copies, a value apart from the text, the text is
// marked when copying is refused, a destroy.
export const meta = { gsap: [], runsStill: true };

export default function mount(el, o) {
  const text = el.querySelector('[data-ff-copy]'); if (!text) throw new Error('needs [data-ff-copy]');
  if (!navigator.clipboard || !navigator.clipboard.writeText) return { destroy() {} };
  const say = { copy: 'Copy', done: 'Copied', failed: 'Mark the text and copy it', ...(o.say || {}) }, b = document.createElement('button'), live = document.createElement('span');
  const value = () => text.dataset.ffCopy || text.textContent.trim();
  b.type = 'button'; b.className = 'ff-copy'; b.textContent = say.copy; b.setAttribute('aria-label', `${say.copy} ${value()}`);
  live.className = 'ff-said'; live.setAttribute('role', 'status'); el.append(b, live); el.classList.add('is-live');
  let timer = 0;
  const press = async () => {
    clearTimeout(timer); let ok = true;
    try { await navigator.clipboard.writeText(value()); } catch { ok = false; const r = document.createRange(), s = getSelection(); r.selectNodeContents(text); s.removeAllRanges(); s.addRange(r); }
    b.textContent = ok ? say.done : say.copy; live.textContent = ok ? say.done : say.failed; el.classList.toggle('is-copied', ok);
    timer = setTimeout(() => { b.textContent = say.copy; live.textContent = ''; el.classList.remove('is-copied'); }, 1800);
  };
  b.addEventListener('click', press);
  return { destroy() { clearTimeout(timer); b.remove(); live.remove(); el.classList.remove('is-live', 'is-copied'); } };
}
