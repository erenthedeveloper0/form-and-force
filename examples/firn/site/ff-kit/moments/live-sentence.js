// SPDX-License-Identifier: MIT
// live-sentence: a sentence whose values can be changed where they stand, and that answers in the same breath: with a sum,
// with other words, and with a drawing, because every value is handed to the page as a number CSS can use.
//   <div data-ff="live-sentence" data-ff-opts='{"sum":[[4200],[310,"m"],[90,"m","layers"]],"format":{"style":"currency","currency":"EUR","maximumFractionDigits":0}}'>
//     <p>A wall of <input type="number" name="m" value="6" min="2" max="40"> metres in <select name="layers"><option value="1">one layer</option>…</select>
//        comes to <output data-ff-sum>€ 5,500</output>.</p>
//     <svg …> … width: calc(var(--v-m) * 20px) … </svg>
//   </div>
// sum: a list of products that are added up: [number, "name", "name"…]. No formula is ever run as code. A name is a field's name; a
//      select counts with its option's value, a checkbox with 1 or 0. Other sums: [data-ff-sum="days"] with opts.sums.days.
// Every field also sets --v-<name> on the host, and data-v-<name> for a choice that is a word. [data-ff-when="layers=2"] is shown
// only then. opts: format (Intl.NumberFormat), locale, round (to the nearest: 10). Without script the sentence is right for the values written into it.
export const meta = { gsap: [], runsStill: true };

export default function mount(el, o, { still, tokens }) {
  const fields = [...el.querySelectorAll('input[name], select[name]')], outs = [...el.querySelectorAll('[data-ff-sum]')], when = [...el.querySelectorAll('[data-ff-when]')];
  if (!fields.length) throw new Error('needs fields with a name'); const had = outs.map((n) => n.textContent), sums = { '': o.sum, ...(o.sums || {}) };
  for (const n of outs) if (!Array.isArray(sums[n.dataset.ffSum || ''])) throw new Error(`no sum for [data-ff-sum="${n.dataset.ffSum}"]`);
  const value = () => { const v = {}, w = {}; for (const f of fields) { if (f.type === 'radio' && !f.checked) continue; const raw = f.type === 'checkbox' ? (f.checked ? 1 : 0) : f.value, lo = f.min === '' || f.min === undefined ? -Infinity : +f.min, hi = f.max === '' || f.max === undefined ? Infinity : +f.max; w[f.name] = String(raw); v[f.name] = Number.isFinite(+raw) && raw !== '' ? Math.min(hi, Math.max(lo, +raw)) : 0; } return [v, w]; };
  const nf = new Intl.NumberFormat(o.locale || document.documentElement.lang || undefined, o.format || {}), add = (terms, v) => terms.reduce((s, [k, ...names]) => s + names.reduce((p, n) => p * (v[n] ?? 0), k), 0), near = (n) => (o.round ? Math.round(n / o.round) * o.round : n);
  // an input is as wide as what stands in it, so that the sentence keeps its spaces
  const ruler = document.createElement('span'); ruler.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;left:0;top:0'; const widths = () => { for (const f of fields) { if (!/^(number|text)$/.test(f.type) && f.tagName !== 'SELECT') continue; const c = getComputedStyle(f); ruler.style.font = c.font; ruler.style.letterSpacing = c.letterSpacing; ruler.textContent = f.tagName === 'SELECT' ? f.selectedOptions[0]?.textContent || '' : f.value || '0'; el.append(ruler); f.style.width = `calc(${Math.ceil(ruler.getBoundingClientRect().width)}px + ${f.tagName === 'SELECT' ? '0.04em' : '0.06em'} + ${c.paddingLeft} + ${c.paddingRight})`; ruler.remove(); } };
  const shown = outs.map(() => null); let raf = 0;
  const tell = (first) => {
    const [v, w] = value(); for (const [k, n] of Object.entries(v)) { el.style.setProperty(`--v-${k}`, n); el.setAttribute(`data-v-${k}`, w[k]); }
    for (const n of when) n.hidden = !n.dataset.ffWhen.split(/\s+/).every((c) => { const [k, x = ''] = c.split('='); return x.split('|').includes(w[k]); });
    const to = outs.map((n) => near(add(sums[n.dataset.ffSum || ''], v))), from = shown.slice(); cancelAnimationFrame(raf);
    const put = (i, n) => { shown[i] = n; outs[i].textContent = nf.format(n); }, busy = (on) => outs.forEach((n) => (on ? n.setAttribute('aria-busy', 'true') : n.removeAttribute('aria-busy')));   // the figure is said once, when it has settled
    if (first || still) to.forEach((n, i) => put(i, n)); else { busy(true); const t0 = performance.now(), ms = tokens.move * 900, step = (t) => { const p = Math.min(1, (t - t0) / ms), e = 1 - (1 - p) ** 3; to.forEach((n, i) => put(i, p === 1 ? n : near(from[i] + (n - from[i]) * e))); if (p < 1) raf = requestAnimationFrame(step); else busy(false); }; raf = requestAnimationFrame(step); }
    widths(); el.dispatchEvent(new CustomEvent('ff:values', { detail: v }));
  };
  const change = () => tell(false), settle = (e) => { const f = e.target; if (f.type === 'number') { const n = Math.min(f.max === '' ? Infinity : +f.max, Math.max(f.min === '' ? -Infinity : +f.min, +f.value || +f.min || 0)); if (String(n) !== f.value) { f.value = n; tell(false); } } };
  el.addEventListener('input', change); el.addEventListener('change', settle); el.classList.add('is-live'); tell(true); document.fonts?.ready.then(widths);
  return { destroy() { cancelAnimationFrame(raf); el.removeEventListener('input', change); el.removeEventListener('change', settle); fields.forEach((f) => { f.style.width = ''; el.style.removeProperty(`--v-${f.name}`); el.removeAttribute(`data-v-${f.name}`); }); outs.forEach((n, i) => { n.textContent = had[i]; n.removeAttribute('aria-busy'); }); when.forEach((n) => { n.hidden = false; }); el.classList.remove('is-live'); } };
}
