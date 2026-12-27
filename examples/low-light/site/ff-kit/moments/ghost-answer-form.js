// SPDX-License-Identifier: MIT
// ghost-answer-form: a form in which somebody seems to have answered already. In every field an example answer lies out of focus,
// as large as the headline; write, and your own words stand sharp in the same place while the ghost goes like breath. Sent, the
// answers leave their lines and come together in one sentence of thanks.
//   <form data-ff="ghost-answer-form" action="/apply" method="post" data-ff-thanks="Thank you, {name}. We write to {email} before the ice goes.">
//     <p data-ff-field><label for="name">Full name</label> <input id="name" name="name" autocomplete="name" required data-ff-ghost="Ines Aurell"></p>
//     <p data-ff-field><label for="why">What would you do here?</label> <textarea id="why" name="why" rows="2" data-ff-ghost="Work slowly, by a north window"></textarea></p>
//     <button>Send it</button></form>
// The page sets the layout and the type. Give the inputs the size of a headline and step the fields in pairs, not one column.
// What is wrong is said on leaving a field or on sending, never while one writes: data-ff-say="…" on the field, else the browser's own
// words in the reader's language. A long answer gets smaller in steps and is never cut.
// Sending: with data-ff-thanks the form is posted to its action and the thanks come when the server says yes; without it the form is
// sent as any form. Listen for "ff:send" and call event.preventDefault() to send it yourself, then event.detail.done() or .failed("…").
// WITHOUT an action and without a listener nothing is sent: the page only shows what it would look like, and the console says so.
// opts: failed (what is said when it did not get through; nothing written is lost). Colours: --ff-ghost (how much ink the ghost has, 20%),
//       --ff-ghost-blur (0.046em), --ff-wrong. The line under each field is the text's own colour; --ff-rule: 0px takes it away.
// An example answer must be an answer, not an instruction. Up to eight fields, with room for two small lines between them. No libraries. Still, the ghost simply is or is not there.
export const meta = { runsStill: true };

const STEPS = [1, 0.78, 0.6, 0.46], TYPE = ['fontFamily', 'fontWeight', 'fontStyle', 'fontStretch', 'letterSpacing', 'textAlign', 'textTransform', 'fontFeatureSettings', 'fontVariationSettings', 'paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom', 'textIndent'];
let made = 0;

export default function mount(el, o, { tokens, still, whileSeen }) {
  // A field may be called "before" or "action", and then form.before is that field: such names are read as attributes here.
  if (!el.matches('form')) throw new Error('has to stand on a <form>');
  const ids = ++made, had = el.noValidate, undo = []; el.noValidate = true; el.classList.add('is-live');
  const fields = [...el.querySelectorAll('input[name], textarea[name], select[name]')].filter((n) => !['hidden', 'submit', 'button', 'reset'].includes(n.type)).map((n, i) => {
    const box = n.closest('[data-ff-field]') || n.parentElement, words = n.dataset.ffGhost, f = { n, box, ghost: null, size: 0 }; box.style.setProperty('--ff-i', i);
    f.say = Object.assign(document.createElement('span'), { className: 'ff-gf-say', id: `ff-gf-${ids}-${i}` }); f.say.setAttribute('aria-live', 'polite');
    if (words) {      // the input keeps its place in the page; ghost and input share one cell
      const cell = Object.assign(document.createElement('span'), { className: 'ff-gf-cell' }), before = document.activeElement === n; f.ghost = Object.assign(document.createElement('span'), { className: 'ff-gf-ghost', textContent: words }); f.ghost.setAttribute('aria-hidden', 'true');
      n.before(cell); cell.append(f.ghost, n); f.cell = cell; const hint = n.getAttribute('placeholder'); n.setAttribute('placeholder', ' '); if (before) n.focus({ preventScroll: true });
      undo.push(() => { cell.replaceWith(n); if (hint === null) n.removeAttribute('placeholder'); else n.setAttribute('placeholder', hint); });
    }
    box.append(f.say); const by = n.getAttribute('aria-describedby'); n.setAttribute('aria-describedby', `${by ? `${by} ` : ''}${f.say.id}`);
    undo.push(() => { f.say.remove(); box.classList.remove('is-written', 'is-wrong'); box.style.removeProperty('--ff-i'); n.style.fontSize = n.style.height = ''; n.removeAttribute('aria-invalid'); if (by) n.setAttribute('aria-describedby', by); else n.removeAttribute('aria-describedby'); });
    return f;
  });
  const full = (f) => (f.n.type === 'checkbox' || f.n.type === 'radio' ? f.n.checked : !!f.n.value);
  // Too long for its line: smaller, in steps, so the lines of a form still look like one family.
  const fit = (n, base) => {
    n.style.fontSize = '';
    if (n.tagName === 'TEXTAREA') { n.style.height = 'auto'; n.style.height = `${n.scrollHeight}px`; return; }
    if (n.tagName === 'SELECT') return;
    for (const k of STEPS) { n.style.fontSize = k === 1 ? '' : `${(base * k).toFixed(2)}px`; if (n.scrollWidth <= n.clientWidth + 1) break; }
  };
  // The ghost stands in the writing's own face, size and line, so that one's own words appear exactly where it was.
  const dress = (f) => {
    f.n.style.fontSize = ''; const cs = getComputedStyle(f.n); f.size = parseFloat(cs.fontSize);
    if (f.ghost) { for (const k of TYPE) f.ghost.style[k] = cs[k]; const area = f.n.tagName === 'TEXTAREA'; f.ghost.style.lineHeight = area ? cs.lineHeight : `${f.n.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)}px`; f.ghost.style.whiteSpace = area ? 'pre-wrap' : 'nowrap'; for (const k of STEPS) { f.ghost.style.fontSize = `${(f.size * k).toFixed(2)}px`; if (area || f.ghost.scrollWidth <= f.cell.clientWidth + 1) break; } if (area && !f.n.value) { f.n.style.height = 'auto'; f.n.style.minHeight = `${f.ghost.scrollHeight}px`; } }
    fit(f.n, f.size);
  };
  const wrong = (f, text) => { f.box.classList.toggle('is-wrong', !!text); f.n.setAttribute('aria-invalid', String(!!text)); if (f.say.textContent !== text) f.say.textContent = text; return !text; };
  const check = (f) => { const blank = f.n.required && !['checkbox', 'radio'].includes(f.n.type) && !f.n.value.trim(); return wrong(f, blank || !f.n.checkValidity() ? f.n.dataset.ffSay || f.n.validationMessage || o.empty || 'Please fill this in.' : ''); };
  const written = (f) => f.box.classList.toggle('is-written', full(f)), of = (n) => fields.find((f) => f.n === n);
  const input = (e) => { const f = of(e.target); if (!f) return; written(f); fit(f.n, f.size); if (f.box.classList.contains('is-wrong')) check(f); }, blur = (e) => { const f = of(e.target); if (f && full(f)) check(f); };
  const dressAll = () => fields.forEach(dress); let wide = 0; const ro = new ResizeObserver(() => { if (Math.abs(el.clientWidth - wide) > 1) { wide = el.clientWidth; dressAll(); } }); ro.observe(el); document.fonts && document.fonts.ready.then(() => el.classList.contains('is-live') && dressAll());

  // --- sent: every answer named in the sentence goes from its line to its place among the words
  let thanks = null, flying = [];
  const thank = () => {
    const say = el.dataset.ffThanks || 'Thank you.', from = new Map(); thanks = Object.assign(document.createElement('p'), { className: 'ff-gf-thanks', tabIndex: -1 }); thanks.setAttribute('role', 'status');
    // It is set as the answers were, on the same margins, unless the page has its own wish for .ff-gf-thanks.
    const big = fields.filter((f) => f.ghost || f.n.type === 'text').sort((a, b) => b.size - a.size)[0] || fields[0], t = getComputedStyle(big.n); thanks.style.setProperty('--ff-gf-type', `${t.fontStyle} ${t.fontWeight} ${big.size || parseFloat(t.fontSize)}px/1.16 ${t.fontFamily}`); thanks.style.setProperty('--ff-gf-space', t.letterSpacing); thanks.style.setProperty('--ff-gf-pad', getComputedStyle(el).padding);
    for (const bit of say.split(/(\{[\w-]+\})/)) {
      const name = /^\{([\w-]+)\}$/.exec(bit), f = name && fields.find((x) => x.n.name === name[1]);
      if (!name) { for (const w of bit.split(/(\s+)/)) if (w.trim()) thanks.append(Object.assign(document.createElement('span'), { textContent: w })); else if (w) thanks.append(' '); continue; }
      const b = Object.assign(document.createElement('b'), { textContent: (f && (f.n.tagName === 'SELECT' ? f.n.selectedOptions[0]?.textContent : f.n.value) || '').trim() }); thanks.append(b); if (f) from.set(b, { r: f.n.getBoundingClientRect(), size: parseFloat(getComputedStyle(f.n).fontSize) });
    }
    const seen = el.getBoundingClientRect(), top = seen.top; Element.prototype.before.call(el, thanks); const high = el.offsetHeight; el.setAttribute('hidden', ''); thanks.style.minHeight = `${high}px`;
    if (top < 0 || top > innerHeight * 0.6) { thanks.scrollIntoView({ block: 'start', behavior: 'instant' }); }
    if (!still) {
      const shift = thanks.getBoundingClientRect().top - top, s = tokens.scene * 1000;
      thanks.querySelectorAll('span').forEach((w, i) => flying.push(w.animate([{ opacity: 0, filter: 'blur(0.18em)' }, { opacity: 1, filter: 'blur(0)' }], { duration: s * 0.8, delay: s * 0.55 + i * 26, easing: 'ease-out', fill: 'backwards' })));
      [...from].forEach(([b, a], i) => { const r = b.getBoundingClientRect(), size = parseFloat(getComputedStyle(b).fontSize); b.style.display = 'inline-block'; b.style.transformOrigin = '0 0'; flying.push(b.animate([{ transform: `translate(${a.r.left - r.left}px,${a.r.top + shift - r.top}px) scale(${a.size / size})` }, { transform: 'none' }], { duration: s * 1.15, delay: i * 70, easing: 'cubic-bezier(0.76, 0, 0.18, 1)', fill: 'backwards' })); });
      Promise.all(flying.map((a) => a.finished)).then(() => thanks && thanks.querySelectorAll('b').forEach((b) => { b.style.display = ''; }), () => null);
    }
    thanks.focus({ preventScroll: true }); el.dispatchEvent(new CustomEvent('ff:sent', { bubbles: true }));
  };
  let busy = false, note = null; const failed = (text) => { busy = false; el.classList.remove('is-sending'); note ||= el.appendChild(Object.assign(document.createElement('p'), { className: 'ff-gf-note' })); note.setAttribute('role', 'alert'); note.textContent = text || o.failed || 'That did not get through. Nothing you wrote is lost: please try again.'; };
  const send = async (e) => {
    const bad = fields.filter((f) => !check(f)); if (bad.length) { e.preventDefault(); return bad[0].n.focus(); }
    if (!('ffThanks' in el.dataset)) return; e.preventDefault(); if (busy) return; busy = true; note && (note.textContent = ''); el.classList.add('is-sending');
    const done = () => { busy = false; el.classList.remove('is-sending'); thank(); }, data = new FormData(el, e.submitter || undefined), own = new CustomEvent('ff:send', { bubbles: true, cancelable: true, detail: { data, done, failed } });
    if (!el.dispatchEvent(own)) return;
    if (!el.getAttribute('action')) { console.warn('ff-kit: ghost-answer-form has no action and nobody listens for "ff:send": nothing was sent'); return done(); }
    try { const as = (k) => (el.getAttribute(k) || '').toLowerCase(), get = as('method') !== 'post', url = new URL(el.getAttribute('action'), document.baseURI); if (get) for (const [k, v] of data) if (typeof v === 'string') url.searchParams.append(k, v); const res = await fetch(url, get ? {} : { method: 'POST', body: as('enctype') === 'multipart/form-data' ? data : new URLSearchParams([...data].filter(([, v]) => typeof v === 'string')) }); if (!res.ok) throw new Error(String(res.status)); done(); } catch { failed(); }
  };
  el.addEventListener('input', input); el.addEventListener('change', input); el.addEventListener('focusout', blur); el.addEventListener('submit', send);
  dressAll(); fields.forEach(written); wide = el.clientWidth;
  // It arrives once: the lines are drawn, and the answers come into focus, but only so far.
  let stop = null; if (!still) { el.classList.add('is-coming'); stop = whileSeen(el, (v) => { if (v) { el.classList.add('is-here'); setTimeout(() => el.classList.remove('is-coming', 'is-here'), 2600); } }); }
  return { get sent() { return !!thanks; }, destroy() {
    stop && stop(); ro.disconnect(); flying.forEach((a) => a.cancel()); el.removeEventListener('input', input); el.removeEventListener('change', input); el.removeEventListener('focusout', blur); el.removeEventListener('submit', send);
    thanks && thanks.remove(); thanks = null; note && note.remove(); el.removeAttribute('hidden'); el.noValidate = had; undo.reverse().forEach((f) => f()); fields.forEach((f) => { f.n.style.minHeight = ''; }); el.classList.remove('is-live', 'is-coming', 'is-here', 'is-sending');
  } };
}
