// SPDX-License-Identifier: MIT
// as-long-as-you-have: one text at several lengths. The reader says how many minutes they have, and the sentences that
// do not fit in them step out; what is left still reads from the first word to the last, because it was written that way.
// The minutes are counted from the words that are left, never claimed.
//   <div data-ff="as-long-as-you-have">
//     <p data-ff-ask>You are reading the <span data-ff-length>whole</span> of it.</p>
//     <p>A sentence everybody gets. <span data-ff-from="2">One for those who stay.</span> <span data-ff-from="3">And one for the rest.</span></p>
//   </div>
// data-ff-from: from which length on a sentence, a paragraph or a figure belongs in (1 is the shortest, and needs no mark).
// opts: names (["the point", "the story", "all of it"]), open (the length it starts with, the longest), pace (words a minute, 230),
//       say { label: "How much of it", time: "{min} min", short: "{sec} sec" }.
// What comes in is marked for a moment, so that somebody who has read the short text finds the new sentences.
export const meta = { gsap: [], runsStill: true };

export default function mount(el, o, { tokens, still }) {
  const parts = [...el.querySelectorAll('[data-ff-from]')], slot = el.querySelector('[data-ff-length]'); if (!parts.length || !slot) throw new Error('needs [data-ff-length] and sentences with data-ff-from');
  const levels = Math.max(2, ...parts.map((p) => +p.dataset.ffFrom || 1)), names = o.names && o.names.length === levels ? o.names : levels === 3 ? ['the point', 'the story', 'all of it'] : Array.from({ length: levels }, (_, i) => `${i + 1} of ${levels}`);
  const say = { label: 'How much of it', time: '{min} min', short: '{sec} sec', ...(o.say || {}) }, ask = el.querySelector('[data-ff-ask]') || slot.parentElement, had = slot.innerHTML;
  const count = (n) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let sum = 0; while (w.nextNode()) { const t = w.currentNode; if (ask.contains(t)) continue; const p = t.parentElement.closest('[data-ff-from]'); if (p && el.contains(p) && +p.dataset.ffFrom > n) continue; sum += t.data.split(/\s+/).filter(Boolean).length; } return sum; };
  const time = (n) => { const m = count(n) / (o.pace || 230); return m < 1.4 ? say.short.replace('{sec}', Math.max(5, Math.round(m * 12) * 5)) : say.time.replace('{min}', Math.max(1, Math.round(m))); };
  const box = document.createElement('span'), pick = []; box.className = 'ff-lengths'; box.setAttribute('role', 'radiogroup'); box.setAttribute('aria-label', say.label);
  const id = `ff-len-${Math.random().toString(36).slice(2, 7)}`;
  names.forEach((name, i) => { const l = document.createElement('label'), r = document.createElement('input'), b = document.createElement('span'), t = document.createElement('small'); r.type = 'radio'; r.name = id; r.value = i + 1; b.textContent = name; t.textContent = time(i + 1); l.append(r, b, t); box.append(l); pick.push(r); });
  slot.replaceChildren(box); el.classList.add('is-live');
  let now = 0; const anims = new Set();
  const set = (n) => {
    if (n === now) return; const from = now, top = ask.getBoundingClientRect().top; now = n; pick[n - 1].checked = true;
    parts.forEach((p) => { p.hidden = +p.dataset.ffFrom > n; });
    if (from && Math.abs(ask.getBoundingClientRect().top - top) > 1) scrollBy({ top: ask.getBoundingClientRect().top - top, behavior: 'instant' });   // the question stays under the hand
    if (from && n > from && !still) parts.filter((p) => +p.dataset.ffFrom > from && !p.hidden && !p.parentElement.closest('[data-ff-from]')).forEach((p, i) => { const a = p.animate([{ opacity: 0, backgroundColor: 'var(--ff-mark, transparent)' }, { opacity: 1, backgroundColor: 'var(--ff-mark, transparent)', offset: 0.3 }, { opacity: 1, backgroundColor: 'transparent' }], { duration: 1600, delay: Math.min(8, i) * tokens.stagger * 1000, fill: 'backwards', easing: 'ease-out' }); anims.add(a); a.finished.then(() => anims.delete(a), () => {}); });
    el.dispatchEvent(new CustomEvent('ff:length', { detail: { length: n } }));
  };
  const change = (e) => { if (e.target.name === id) set(+e.target.value); }; box.addEventListener('change', change); set(Math.min(levels, Math.max(1, o.open || levels)));
  return { set, destroy() { anims.forEach((a) => a.cancel()); parts.forEach((p) => { p.hidden = false; }); slot.innerHTML = had; el.classList.remove('is-live'); } };
}
