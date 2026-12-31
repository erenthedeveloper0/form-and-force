// Fairly Sure. One number runs through the site: how sure a thing has to be. The scroll and the rule set it.
const $ = (s) => document.querySelector(s), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), still = matchMedia('(prefers-reduced-motion: reduce)');

/* What we say: words, how sure we are of them, and why. A group falls together. */
const SAY = [['Our', 99], ['revolutionary', 51, 'Our own word. No customer has ever used it.'], ['AI', 99], ['instantly', 55, 'Four seconds a page. We timed it.'], ['reads', 99, 'Of a hundred words it gets ninety-six.'], ['all', 57, 'Not pencil on wet cardboard.'], ['handwritten', 99], ['delivery', 99], ['notes', 99], ['in the world,', 53, 'We have seen notes from nine countries.'], ['in', 91], ['all', 60, 'There are about seven thousand.'], ['eleven', 91], ['languages,', 91, 'Ten, some days. Welsh is still bad.'], ['for', 98], ['only', 63, 'Whether that is little is for you to say.'], ['4p', 98, 'Until January, then we shall see.'], ['a', 98], ['page.', 98],
  ['It', 100], ['never', 58, 'Forty-one times in November alone.'], ['makes', 100], ['mistakes.', 100], ['You', 100], ['never', 66, 'You rang her twice last week.'], ['need', 100], ['Ines,', 100], ['who', 97], ['checks', 97], ['what', 97], ['it', 97], ['is', 97], ['not', 97], ['sure', 97], ['of.', 97, 'She has a cold today.'],
  ['We', 96], ['keep', 96], ['none of', 69, 'We do keep them. We need them when you complain.'], ['your', 96], ['notes', 96], ['for', 96], ['30', 96], ['days,', 96, 'One stayed for thirty-one, in March.'], ['in', 94], ['Bristol.', 94, 'The spare copy is in Bath.'], ['We', 93], ['are', 93], ['not just', 61, 'We are just four people.'], ['four', 93], ['people.', 93, 'Three and a half. Tom has a baby.']];
const box = $('#text'), words = SAY.map(([t, sure, why]) => { const el = document.createElement('span'); el.textContent = t; el.style.fontWeight = Math.round(sure < 75 ? 90 + (sure - 50) * 9 : 620 + (sure - 90) * 28); box.append(el); return { t, el, sure, why }; });
{ let n = 0; for (const w of words) { w.line = n; if (w.t.endsWith('.')) n++; } }                // which sentence it stands in
const steps = [...new Set(words.filter((w) => w.sure < 100).map((w) => w.sure))].sort((a, b) => a - b);

let t = -1, W, H, top0, foot, first = true, over = null;
const measure = () => { for (const w of words) { const g = w.el.classList.contains('gone'); w.el.classList.remove('gone'); w.w = w.el.offsetWidth / 100; w.el.classList.add('gone'); w.s = w.el.offsetWidth / 100; w.el.classList.toggle('gone', g); } W = innerWidth; H = innerHeight; const pad = parseFloat(getComputedStyle($('header')).paddingLeft); box.pad = pad; top0 = $('header').offsetHeight + (W < 760 ? 12 : 16); foot = H - $('.gauge').offsetHeight - (W < 760 ? 52 : 34); };
// The size at which what is left just fills the sheet.
function set(kept) {
  const wide = W - 2 * box.pad, tall = foot - over0 - top0, space = .2, lh = 1.0; let lo = 10, hi = 700, best;
  const lines = (s) => { const out = [[]]; let x = 0; for (const w of kept) { const ww = w.w * s; if (x && x + ww > wide) { out.push([]); x = 0; } if (ww > wide) return null; out.at(-1).push([w, x]); x += ww + space * s; } return out; };
  for (let i = 0; i < 16; i++) { const s = (lo + hi) / 2, l = lines(s); if (l && l.length * s * lh <= tall) { best = [s, l]; lo = s; } else hi = s; }
  return best;
}
let over0 = 0;
function draw() {
  // What is not sure enough lies along the foot of the sheet, small; the sheet gives it the lines it needs.
  const small = W < 760 ? 12 : 15; let x = box.pad, row = 0; for (const w of words.filter((w) => w.sure < t).sort((a, b) => a.sure - b.sure)) { const ww = w.s * small; if (x + ww > W - box.pad) { x = box.pad; row++; } w.at = [x, row]; x += ww + small * .4; }
  over0 = row * small * 1.25;
  const kept = words.filter((w) => w.sure >= t), gone = words.filter((w) => w.sure < t).sort((a, b) => a.sure - b.sure), [s, lines] = (kept.forEach((w, i) => { const cut = w.t.endsWith(',') && kept[i + 1]?.line !== w.line; w.el.textContent = cut ? w.t.replace(',', '.') : w.t; }), set(kept)), y0 = top0 + Math.max(0, (foot - over0 - top0 - lines.length * s) / 2);
  lines.forEach((l, i) => l.forEach(([w, x]) => { w.el.classList.remove('gone'); w.el.style.transform = `translate(${(box.pad + x - s * .02).toFixed(1)}px,${(y0 + i * s).toFixed(1)}px) scale(${(s / 100).toFixed(4)})`; }));
  for (const w of gone) w.el.classList.add('gone');
  for (const w of gone) w.el.style.transform = `translate(${w.at[0].toFixed(1)}px,${(foot + (W < 760 ? 6 : 8) + (w.at[1] - row) * small * 1.25).toFixed(1)}px) scale(${small / 100})`;
  if (first) { box.classList.add('now'); box.offsetWidth; requestAnimationFrame(() => box.classList.remove('now')); first = false; }
}
const because = (w) => { words.forEach((o) => o.el.classList.toggle('said', o === w)); $('#why').innerHTML = w ? `“${w.t.replace(/[.,]$/, '')}”: <b>${w.sure} %.</b> ${w.why}` : 'Scroll, or drag the rule: how sure must it be?'; };
const last = () => words.filter((w) => w.why && w.sure < t).sort((a, b) => b.sure - a.sure)[0] || null;
words.forEach((w) => { if (!w.why) return; w.el.onpointerenter = (e) => { if (e.pointerType !== 'touch') { over = w; because(w); } }; w.el.onpointerleave = () => { over = null; if (where === 'claims') because(last()); }; w.el.onclick = () => because(w); });

/* Your note: nine fields, how each was read, how sure, and what it says. */
const NOTE = [['Date', '14 Nov', '14 November', 99], ['To', '9 Harbour Rd', '9 Harbour Road', 96], ['Goods', '12 taps, brass', '12 taps, brass', 93], ['', '4 bx screws', '4 boxes of screws', 86], ['', '40 m pipe', '40 m pipe', 81], ['', '1 bath, chipped', '1 bath, shipped', 73, '1 bath, chipped', 'a chipped bath as a shipped one'], ['Weight', '170 kg', '770 kg', 66, '170 kg', '600 kg that nobody carried'], ['Time', '7:15', '1:15', 59, '7:15', 'a lorry that came six hours late'], ['Signed', 'K. Adeyemi', 'K. Adegerni', 54, 'K. Adeyemi', 'the signature of a K. Adegerni']];
$('#fields').innerHTML = NOTE.map(([k, pen, read, c, right]) => `<div class="${right ? 'wrong' : ''}"><dt>${k || '<span class="sr">Goods</span>'}</dt><dd class="pen">${pen}</dd><dd class="read"><b>${read}<i>${c}</i></b><em>${right || pen}</em></dd></div>`).join('');
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'All nine'];
function read() {
  const rows = [...$('#fields').children]; let hers = 0; const slip = [];
  NOTE.forEach(([, , , c, right, bill], i) => { const h = c < t; rows[i].classList.toggle('ines', h); hers += h; if (right && !h) slip.push(bill); });
  const sec = hers * 6, all = hers === 9;
  $('#verdict').innerHTML = `${slip.length ? `${COUNT[slip.length]} mistake${slip.length > 1 ? 's' : ''} go${slip.length > 1 ? '' : 'es'} out.` : all ? 'Then why have us?' : 'No mistakes go out.'}<small>${slip.length ? `You bill ${slip.length > 1 ? slip.slice(0, -1).join(', ') + ' and ' : ''}${slip.at(-1)}. ` : ''}${hers ? `Ines reads ${all ? 'all nine fields' : `${COUNT[hers].toLowerCase()} of nine fields`}: ${sec} seconds, ${4 + hers * 2}p for this note.` : 'Ines reads nothing: 4p for this note.'}</small>`;
  $('#why').textContent = hers ? 'What is under your number goes to Ines. In red: her hand.' : 'Now one of yours. You decide where the line is.';
}

/* The scroll sets the number. It gives every word that falls the same room, however close they lie. */
const claims = $('.claims'), note = $('.note'), rule = $('#sure'), ends = [[0, 50], [.035, 50], ...steps.map((s, i) => [.05 + .8 * (i + 1) / steps.length, s + 1]), [1, 100]];
const at = (knots, p) => { const i = Math.max(1, knots.findIndex((k) => k[0] >= p)), [a, b] = [knots[i - 1], knots[i]]; return a[1] + (b[1] - a[1]) * clamp((p - a[0]) / (b[0] - a[0] || 1)); }, back = (knots, v) => { const i = Math.max(1, knots.findIndex((k) => k[1] >= v)), [a, b] = [knots[i - 1], knots[i]]; return a[0] + (b[0] - a[0]) * clamp((v - a[1]) / (b[1] - a[1] || 1)); };
const NK = [[0, 50], [.08, 50], [.9, 100], [1, 100]]; let where = '';
const span = (s) => [s.offsetTop, s.offsetHeight - innerHeight], pageOf = () => (scrollY < note.offsetTop - innerHeight * .5 ? 'claims' : scrollY < $('.end').offsetTop - innerHeight * .55 ? 'note' : 'end');
function tick() {
  const now = pageOf(), knots = now === 'claims' ? ends : NK, [a, h] = span(now === 'claims' ? claims : note), n = now === 'end' ? 100 : Math.round(at(knots, clamp((scrollY - a) / h)));
  if (now === where && n === t) return; const from = where; where = now; t = n;
  if (now === 'claims') { draw(); if (!over) because(last()); } else if (now === 'note') read();
  const off = [t >= 76, t >= 95].map((v) => (now === 'claims' ? v : true)); $('.pink').classList.toggle('off', off[0]); $('.yellow').classList.toggle('off', off[1]);
  $('#copy').textContent = now !== 'claims' ? '' : !off[0] ? 'Pink copy: what we say at trade fairs' : !off[1] ? 'Yellow copy: what we say on the telephone' : 'White copy: what we sign';
  document.body.classList.toggle('solid', now !== 'claims' || t === 100); $('.gauge').classList.toggle('away', now === 'end'); $('.gauge').inert = now === 'end'; rule.value = t; $('#pct').textContent = `${t} %`; const x = (t - 50) / 50, w = $('.rule').clientWidth, own = $('#pct').offsetWidth; $('#pct').style.transform = `translateX(${Math.min(w - own - 4, x * (w - 4) + 12)}px)`; if (x * w > w - own - 20) $('#pct').style.transform = `translateX(${x * (w - 4) - own - 10}px)`;
  if (now !== from) $('#ticks').innerHTML = (now === 'claims' ? words.map((q) => q.sure) : NOTE.map((q) => q[3])).map((c) => `<i data-c="${c}" style="left:${(c - 50) * 2}%"></i>`).join('');
  for (const i of $('#ticks').children) i.classList.toggle('out', +i.dataset.c < t);
}
rule.oninput = () => { if (where === 'end') return; const [a, h] = span(where === 'claims' ? claims : note); scrollTo({ top: a + back(where === 'claims' ? ends : NK, +rule.value) * h + 2, behavior: 'instant' }); };

/* The end: Ines has been over the first text. */
const HER = { revolutionary: '', instantly: 'in 4 seconds', 'in the world,': 'I have seen,', only: '', never: 'sometimes', 'none of': '', 'not just': 'still' }; let n = 0, seenNever = 0;
$('#mended').innerHTML = SAY.map(([w]) => { if (w === 'all') return `<s style="--n:${n++}">all</s>${n < 6 ? ' <ins style="--n:' + n++ + '">most</ins>' : ''}`; if (!(w in HER)) return w; const her = w === 'never' && seenNever++ ? 'do' : HER[w]; return `<s style="--n:${n++}">${w}</s>${her ? ` <ins style="--n:${n++}">${her}</ins>` : ''}`; }).join(' ');
new IntersectionObserver(([e]) => $('#mended').classList.toggle('in', e.isIntersecting), { threshold: .35 }).observe($('#mended'));

document.fonts.ready.then(() => { const go = () => { measure(); t = -1; first = true; tick(); }; go(); addEventListener('resize', go); addEventListener('scroll', tick, { passive: true }); });
