// Harbour Road: the windows tell the time. Hours are [from, to) in London, Sunday first.
const HOURS = [null, [8, 19], [8, 19], [8, 19], [8, 19], [8, 19], [9, 13]];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const $ = (s) => document.querySelector(s);
const clock = (h) => (h > 12 ? h - 12 : h);

function london() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'long', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { day: DAYS.indexOf(p.weekday), hour: +p.hour };
}
function say({ day, hour }) {
  const today = HOURS[day];
  if (today && hour >= today[0] && hour < today[1]) return { open: true, text: `The lights are on. We are open until ${clock(today[1])} today.` };
  if (today && hour < today[0]) return { open: false, text: `The lights are off. We open at ${today[0]} this morning.` };
  let n = 1; while (!HOURS[(day + n) % 7]) n++;
  return { open: false, text: `The lights are off. We open ${n === 1 ? 'tomorrow' : `on ${DAYS[(day + n) % 7]}`} at ${HOURS[(day + n) % 7][0]}.` };
}

const front = $('.front'), state = $('#state');
function look() {
  const t = london(), s = say(t);
  front.classList.toggle('lit', s.open);
  if (state.textContent !== s.text) state.textContent = s.text;
  document.querySelectorAll('.panes .now').forEach((x) => x.classList.remove('now'));
  const pane = s.open && document.querySelector(`[data-at="${t.day}-${t.hour}"]`);
  if (pane) pane.classList.add('now');
}
state.textContent = say(london()).text;      // the words at once; the lamps a moment later
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (still) look(); else setTimeout(look, 300);
const every = setInterval(look, 60000);
addEventListener('pagehide', () => clearInterval(every));

// A window or a day, once pressed, is already filled in when the form arrives.
const form = $('#form'), day = $('#day'), week = $('.week');
function pick(name) {
  week.classList.toggle('picked', Boolean(name));
  document.querySelectorAll('a.day').forEach((a) => (a.dataset.day === name ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
}
document.querySelectorAll('.win').forEach((a) => a.addEventListener('click', () => { form.querySelector(`[data-visit="${a.dataset.visit}"]`).checked = true; }));
document.querySelectorAll('a.day').forEach((a) => a.addEventListener('click', () => { day.value = a.dataset.day; pick(day.value); }));
day.addEventListener('change', () => pick(day.value));

const RULES = { who: (v) => (v.trim() ? '' : 'Please tell us your name.'), num: (v) => (v.replace(/\D/g, '').length >= 10 ? '' : 'Please give a full phone number, so that we can ring you.') };
const check = (id) => { const el = $(`#${id}`), msg = RULES[id](el.value); $(`#${id}-e`).textContent = msg; el.setAttribute('aria-invalid', String(Boolean(msg))); return !msg; };
Object.keys(RULES).forEach((id) => $(`#${id}`).addEventListener('input', (e) => e.target.getAttribute('aria-invalid') === 'true' && check(id)));
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const bad = Object.keys(RULES).filter((id) => !check(id));
  if (bad.length) { const el = $(`#${bad[0]}`); el.focus({ preventScroll: true }); el.closest('.field').scrollIntoView({ block: 'center' }); return; }
  const f = new FormData(form), sent = $('#sent'), h = document.createElement('h3'), a = document.createElement('p'), b = document.createElement('p');
  h.textContent = `Thank you, ${f.get('who').trim()}.`;
  a.textContent = `You asked for a ${f.get('visit')}${f.get('day') ? ` on a ${f.get('day')}` : ', on any day'}. We would ring you on ${f.get('num').trim()} to agree a time.`;
  b.textContent = 'This is a sample site, so nothing was sent.';
  sent.replaceChildren(h, a, b); form.hidden = true; sent.hidden = false; sent.focus();
});
