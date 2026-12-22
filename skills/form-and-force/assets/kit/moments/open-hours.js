// SPDX-License-Identifier: MIT
// open-hours: is anybody there now? The day is drawn as a band of twenty-four
// hours with the open ones filled in and a mark for this minute, in the time zone
// of the people who answer, and one sentence says what it means for the reader,
// with their own time beside it when it differs.
//   <div data-ff="open-hours" data-ff-opts='{"zone":"Europe/Lisbon"}'>
//     <p data-ff-now>We answer on weekdays from 9:00 to 18:00.</p>
//     <table> <tr data-ff-day="1" data-open="9:00-13:00 14:00-18:00"><th scope="row">Monday</th><td>9:00 to 13:00, 14:00 to 18:00</td></tr> … </table>
//   </div>
// data-ff-day is 1 (Monday) to 7 (Sunday); a day without data-open is shut. The table is the page's own and stays the full
// answer; today's row is marked. Hours that end the next day are written as they are said: 18:00-02:00. The sentence is written once a minute, without announcing itself again and again. Real hours, or none.
// opts: zone (an IANA name, needed), shut ([dates on which nobody is there, "2026-12-25"]), locale, say { now: "It is {now} here.", open: "Somebody
//       answers until {until}.", shut: "Nobody is here now. Back {day} at {from}.", yours: " That is {time} where you are." }.
export const meta = { gsap: [], runsStill: true };

export default function mount(el, o, { gsap, tokens, still, late }) {
  const line = el.querySelector('[data-ff-now]'), rows = [...el.querySelectorAll('[data-ff-day]')];
  if (!o.zone || !line || !rows.length) throw new Error('needs a zone, [data-ff-now] and [data-ff-day] rows');
  const clock = new Intl.DateTimeFormat('en-GB', { timeZone: o.zone, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const lang = o.locale || document.documentElement.lang || undefined, time = (d, zone) => new Intl.DateTimeFormat(lang, { hour: 'numeric', minute: '2-digit', hourCycle: 'h23', timeZone: zone }).format(d);
  const say = { now: 'It is {now} here.', open: 'Somebody answers until {until}.', shut: 'Nobody is here now. Back {day} at {from}.', yours: ' That is {time} where you are.', today: 'today', tomorrow: 'tomorrow', ...(o.say || {}) }, fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
  const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); }, spans = new Map(), night_ = new Map();   // what a day opens, and what the night before left open
  for (const r of rows) for (const s of (r.dataset.open || '').split(/\s+/).filter(Boolean)) { const d = +r.dataset.ffDay, [a, b] = s.split('-').map(mins), put = (m, k, v) => m.set(k, [...(m.get(k) || []), v]); if (b > a) put(spans, d, [a, b]); else { put(spans, d, [a, 1440]); if (b) put(night_, (d % 7) + 1, [0, b, true]); } }
  const there = (d) => { const p = Object.fromEntries(clock.formatToParts(d).map((x) => [x.type, x.value])); return { day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1, at: +p.hour * 60 + +p.minute, date: `${p.year}-${p.month}-${p.day}` }; };
  const shut = (t) => (o.shut || []).includes(t.date), openOn = (d) => { const t = there(d), eve = there(new Date(d.getTime() - 864e5)); return [...(shut(eve) ? [] : night_.get(t.day) || []), ...(shut(t) ? [] : spans.get(t.day) || [])]; };
  const said = line.innerHTML, band = document.createElement('div'); band.className = 'ff-band'; band.setAttribute('aria-hidden', 'true'); line.after(band); el.classList.add('is-live');
  let drawn = '', timer = 0;
  const tick = () => {
    const now = new Date(), t = there(now), today = openOn(now), on = today.find(([a, b]) => t.at >= a && t.at < b), later = (m) => new Date(now.getTime() + m * 60000);
    if (drawn !== t.date) { drawn = t.date; band.replaceChildren(...today.map(([a, b]) => { const s = document.createElement('span'); s.style.left = `${a / 14.4}%`; s.style.width = `${(b - a) / 14.4}%`; return s; }), ...[0, 6, 12, 18, 24].map((h) => { const s = document.createElement('small'); s.textContent = h; s.style.left = `${h / 0.24}%`; return s; }), document.createElement('i')); rows.forEach((r) => { if (+r.dataset.ffDay === t.day) r.setAttribute('aria-current', 'date'); else r.removeAttribute('aria-current'); }); }
    band.lastChild.style.left = `${t.at / 14.4}%`; el.classList.toggle('is-open', !!on);
    let text = fill(say.now, { now: time(now, o.zone) }) + ' ', key = null;
    if (on) { const more = on[1] === 1440 && openOn(later(1440)).find(([a, , night]) => night && a === 0); key = later((more ? 1440 + more[1] : on[1]) - t.at); text += fill(say.open, { until: time(key, o.zone) }); }
    else for (let k = 0; k < 15 && !key; k++) { // the next time a door opens, looked for in the calendar of the place
      const d = later(k * 1440), u = there(d), next = openOn(d).find(([a, , night]) => !night && (k > 0 || a > t.at)); if (!next) continue;
      key = later(k * 1440 + next[0] - u.at); const v = there(key).at; if (v !== next[0]) key = new Date(key.getTime() + (next[0] - v) * 60000);   // the clocks changed in between
      text += fill(say.shut, { day: k === 0 ? say.today : k === 1 ? say.tomorrow : new Intl.DateTimeFormat(lang, { weekday: 'long', timeZone: o.zone }).format(key), from: time(key, o.zone) });
    }
    if (key && time(key) !== time(key, o.zone)) text += fill(say.yours, { time: time(key) });
    if (line.textContent !== text) line.textContent = text;
    clearTimeout(timer); timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
  };
  const seen = () => { if (!document.hidden) tick(); }; document.addEventListener('visibilitychange', seen); tick();
  let io = null; if (!still && !late) { const open = () => band.querySelectorAll('span'), hand = band.lastChild; gsap.set(open(), { scaleX: 0 }); io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); gsap.to(open(), { scaleX: 1, duration: tokens.scene, ease: tokens.enter, stagger: tokens.stagger * 2, clearProps: 'transform' }); gsap.from(hand, { left: 0, duration: tokens.scene * 1.2, ease: tokens.travel }); }, { threshold: 0.4 }); io.observe(band); }
  return { destroy() { io?.disconnect(); clearTimeout(timer); document.removeEventListener('visibilitychange', seen); gsap.killTweensOf([...band.children]); band.remove(); line.innerHTML = said; rows.forEach((r) => r.removeAttribute('aria-current')); el.classList.remove('is-live', 'is-open'); } };
}
