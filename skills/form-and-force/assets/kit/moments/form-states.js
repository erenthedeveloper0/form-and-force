// SPDX-License-Identifier: MIT
// form-states: what a form says while somebody is using it. A field complains only after it was left or sent wrong, says
// why in its own line, and stops the moment it is right; the button cannot be pressed twice; a failed sending keeps every
// word. It sends only to an address it was given and never claims a success that did not happen.
//   <form data-ff="form-states" action="mailto:studio@example.com" method="post" enctype="text/plain">
//     <label for="n">Name</label><input id="n" name="name" required data-ff-says="Write your name.">
//     <button>Send</button> <p data-ff-status role="status"></p>
//     <div data-ff-sent hidden tabindex="-1">What happens next…</div>
//   </form>
// opts: endpoint (https://… or a path on this site, answers 2xx; without one the form's own action runs), say {
//       fix: "{n} fields still need something.", fixOne: "One field still needs something.", sending: "Sending.",
//       failed: "Not sent: the connection failed. Your words are still here." }.
// Sends "ff:sent" and "ff:unsent". Rules that need the server stay on the server.
// Ported from taste-skill (https://github.com/Leonxlnx/taste-skill @ bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb,
// skills/taste-skill/assets/motion/parts/form-states/forms.js), Copyright (c) 2026 Leonxlnx, MIT: licenses/taste-skill.txt.
// Changed: checks on leaving a field, groups of radios complain once, the words are options, what happens next is the
// page's own markup and takes the focus, a time limit on the sending, a destroy.
export const meta = { gsap: [], runsStill: true };

export default function mount(el, o) {
  const form = el.matches('form') ? el : el.querySelector('form'), status = el.querySelector('[data-ff-status]'), after = el.querySelector('[data-ff-sent]');
  if (!form) throw new Error('needs a form');
  const say = { fix: '{n} fields still need something.', fixOne: 'One field still needs something.', sending: 'Sending.', failed: 'Not sent: the connection failed. Your words are still here.', ...(o.say || {}) };
  const tell = (t) => { if (status) status.textContent = t || ''; }, had = form.noValidate, made = [], notes = new Map();
  const seen = new Set(), fields = [...form.elements].filter((f) => f.matches('input, select, textarea') && !/^(hidden|submit|button|reset|image)$/.test(f.type) && !(f.type === 'radio' && (seen.has(f.name) || !seen.add(f.name))));
  form.noValidate = true;
  const note = (f) => {
    if (notes.has(f)) return notes.get(f);
    const p = document.createElement('p'); p.className = 'ff-says'; p.hidden = true;
    p.id = `${f.id || f.name || 'field'}-says-${made.length}`;
    (f.type === 'radio' && f.closest('fieldset') ? f.closest('fieldset') : f.parentElement).append(p);
    made.push([f, p, f.getAttribute('aria-describedby')]); notes.set(f, p);
    f.setAttribute('aria-describedby', [f.getAttribute('aria-describedby'), p.id].filter(Boolean).join(' '));
    return p;
  };
  const check = (f) => {
    const ok = f.validity.valid;
    if (ok) { f.removeAttribute('aria-invalid'); if (notes.has(f)) notes.get(f).hidden = true; return true; }
    const p = note(f); p.textContent = f.dataset.ffSays || f.validationMessage; p.hidden = false; f.setAttribute('aria-invalid', 'true');
    return false;
  };
  const first = (f) => fields.find((x) => x === f || (f.type === 'radio' && x.name === f.name));
  const input = (e) => { const f = first(e.target); if (f && f.getAttribute('aria-invalid') === 'true' && check(f)) tell(''); };
  const leave = (e) => { const f = first(e.target); if (f && f.type !== 'radio' && String(f.value).trim()) check(f); };   // an empty field that was only passed through says nothing yet
  let off = null;
  const send = async (e) => {
    if (form.getAttribute('aria-busy') === 'true') { e.preventDefault(); return; }
    const bad = fields.filter((f) => !f.disabled && !check(f));
    if (bad.length) { e.preventDefault(); tell(bad.length === 1 ? say.fixOne : say.fix.replace('{n}', bad.length)); bad[0].focus(); return; }
    tell('');
    const to = String(o.endpoint || '').trim();
    if (!/^https:\/\//.test(to) && !/^\/(?!\/)/.test(to)) return;   // the form's own action does it
    e.preventDefault();
    const button = e.submitter || form.querySelector('button:not([type="button"]), [type="submit"]'), body = new FormData(form, e.submitter || undefined);
    form.setAttribute('aria-busy', 'true'); if (button) button.disabled = true;
    const wait = setTimeout(() => tell(say.sending), 300); off = new AbortController(); const limit = setTimeout(() => off && off.abort(), 20000);
    try {
      const r = await fetch(to, { method: 'POST', body, headers: { Accept: 'application/json' }, signal: off.signal });
      if (!r.ok) throw new Error(String(r.status));
      clearTimeout(wait); tell(''); form.reset();
      if (after) { after.hidden = false; after.focus({ preventScroll: true }); after.scrollIntoView({ block: 'nearest' }); }
      el.classList.add('is-sent'); el.dispatchEvent(new CustomEvent('ff:sent', { bubbles: true }));
    } catch (err) {
      clearTimeout(wait); tell(say.failed); el.dispatchEvent(new CustomEvent('ff:unsent', { bubbles: true, detail: { why: String(err && err.message) } }));
    } finally { clearTimeout(limit); off = null; form.removeAttribute('aria-busy'); if (button) button.disabled = false; }
  };
  form.addEventListener('input', input); form.addEventListener('change', input); form.addEventListener('focusout', leave); form.addEventListener('submit', send);
  return {
    destroy() {
      off?.abort(); form.removeEventListener('input', input); form.removeEventListener('change', input); form.removeEventListener('focusout', leave); form.removeEventListener('submit', send);
      for (const [f, p, was] of made) { p.remove(); f.removeAttribute('aria-invalid'); if (was === null) f.removeAttribute('aria-describedby'); else f.setAttribute('aria-describedby', was); }
      form.noValidate = had; tell(''); el.classList.remove('is-sent');
    },
  };
}
