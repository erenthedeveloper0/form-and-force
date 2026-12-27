// SPDX-License-Identifier: MIT
// The landing page's own scenes. Each is complete without it.
//   field      the name, pressed into straight lines; scrolled, one line becomes the next ground
//   causes     sentences that part for their answer      after the kit's part-lines, without its library
//   method     three words that share the screen         after the kit's tall-lines, without its library
//   end        the field again, with a word of the reader's own
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const INK = css('--ink'), LAVENDER = css('--lavender'), FORCE = '#ff3b14';
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const face = document.fonts.load('760 200px Anybody').then(() => document.fonts.load('760 ultra-condensed 200px Anybody'));
  const frames = [];                       // what follows the scroll, read once a frame
  let queued = false;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; frames.forEach((f) => f()); }); } };
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue, { passive: true });

  // ------------------------------------------------------------ the field
  const hero = $('.hero'), foot = $('.hero-foot');
  face.catch(() => {}).then(() => {
    const field = window.Field?.($('.hero-field'), {
      host: $('.hero-hold'), ink: INK, ground: LAVENDER, force: FORCE,
      words: (w) => (w < 700 ? ['Form', '&', 'Force'] : ['Form &', 'Force']),
      area: (w, h) => { const pad = Math.max(16, w * 0.022), top = 56 + 26; return { x: pad, y: top, w: w - pad * 2, h: Math.max(180, h - top - foot.offsetHeight - 30) }; },
      lost: () => { hero.classList.remove('is-live'); hero.classList.add('is-plain'); },
    });
    if (!field) { hero.classList.add('is-plain'); return; }
    hero.classList.add('is-live');
    const down = scrollY > innerHeight * 0.4;
    if (reduce.matches || down) field.stand(); else field.arrive();
    const scroll = () => {
      if (reduce.matches) return;
      const t = clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight));
      foot.style.transform = `translateY(${(clamp(t / 0.32) ** 2 * 110).toFixed(1)}%)`;
      field.zoom(clamp((t - 0.06) / 0.9) ** 1.25);
    };
    frames.push(scroll); scroll();
  });

  // ------------------------------------------------------------ the causes
  const causes = $('.causes');
  if (causes) {
    const items = $$('li', causes).map((li) => ({ li, h: $('h3', li), b: $('button', li), gap: $('.cause', li) }));
    const list = $('ul', causes);
    let on = null, moving = null;
    // Sentences and gaps share one wrapping row; a gap is a full row wide and stands after the last sentence of its line.
    const place = () => {
      const tops = items.map((i) => i.h.offsetTop);
      items.forEach((it, i) => { it.h.style.order = i * 2; let last = i; while (last + 1 < items.length && Math.abs(tops[last + 1] - tops[i]) < 4) last++; it.gap.style.order = last * 2 + 1; });
    };
    const set = (it, move = true) => {
      moving?.finish(); moving = null;
      const was = on; on = it === on ? null : it;
      for (const i of items) i.b.setAttribute('aria-expanded', String(i === on));
      causes.classList.toggle('has-open', !!on);
      const still = !move || reduce.matches;
      if (was) { if (still || on) was.gap.hidden = true; else { const h = was.gap.offsetHeight; moving = was.gap.animate([{ height: `${h}px` }, { height: '0px', paddingTop: 0, paddingBottom: 0 }], { duration: 220, easing: css('--ease-leave') }); moving.onfinish = () => { was.gap.hidden = true; }; } }
      if (on) { on.gap.hidden = false; place(); if (!still) { const h = on.gap.offsetHeight; moving = on.gap.animate([{ height: '0px', paddingTop: 0, paddingBottom: 0 }, { height: `${h}px` }], { duration: 520, easing: css('--ease-enter') }); } }
    };
    items.forEach((it) => { it.gap.hidden = true; it.b.addEventListener('click', () => set(it)); });
    causes.addEventListener('keydown', (e) => { if (e.key === 'Escape' && on) { on.b.focus(); set(on); } });
    let w = 0; new ResizeObserver(() => { if (list.clientWidth !== w) { w = list.clientWidth; const o = on; if (o) o.gap.hidden = true; place(); if (o) o.gap.hidden = false; } }).observe(list);
    document.fonts.ready.then(() => { place(); if (!on) set(items[0], false); });
  }

  // ------------------------------------------------------------ three words, one height
  const method = $('.method'), words = $$('.tall-word'), texts = $$('.tall-text');
  if (method && words.length && !reduce.matches) {
    document.fonts.ready.then(() => {
      method.classList.add('is-live');
      const box = $('.tall-words'), GAP = 10; const next = method.nextElementSibling; let H = 1, W = 1, ink = [], at = 0, goal = 0, raf = 0, press = 0;
      const measure = () => {
        W = box.clientWidth; H = box.clientHeight;
        // Set in one of the widths that a canvas knows too, so that the ink itself can be measured, and not the box around it.
        const x = document.createElement('canvas').getContext('2d');
        ink = words.map((word) => {
          word.style.cssText += ';transform:none;font-stretch:125%';
          const size = parseFloat(getComputedStyle(word).fontSize); x.font = `800 expanded ${size}px Anybody`;
          const m = x.measureText(word.textContent.toUpperCase()), cap = x.measureText('H'), base = m.fontBoundingBoxAscent + (size - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
          return { left: -m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, top: base - cap.actualBoundingBoxAscent, h: cap.actualBoundingBoxAscent };
        });
        draw();
      };
      const share = (i) => { const d = Math.max(0, 1 - Math.abs(i - at)); return d * d * (3 - 2 * d); };
      const draw = () => {
        const n = words.length, free = Math.max(30, H - press - GAP * (n - 1)), low = free * 0.1, room = free - low * n, k = words.map((_, i) => share(i)), sum = k.reduce((a, b) => a + b, 0) || 1; let y = 0;
        words.forEach((word, i) => { const h = low + (room * k[i]) / sum, sy = h / ink[i].h; const sx = W / ink[i].w; word.style.transform = `translate(${(-ink[i].left * sx).toFixed(2)}px, ${(y - ink[i].top * sy).toFixed(2)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`; y += h + GAP; });
        const chosen = Math.round(at); texts.forEach((t, i) => t.classList.toggle('is-on', i === chosen));
      };
      const step = () => { raf = 0; at += (goal - at) * 0.16; if (Math.abs(goal - at) < 0.002) at = goal; draw(); if (at !== goal) raf = requestAnimationFrame(step); };
      // The scroll does not drag the words along: each has its own stretch in which it stands, and between them the height goes over.
      const scroll = () => { const r = method.getBoundingClientRect(), b = box.getBoundingClientRect(), was = press; press = Math.max(0, b.bottom + GAP - next.getBoundingClientRect().top); if (press !== was) draw();
        const t = clamp((56 - r.top) / Math.max(1, r.height - innerHeight * 2 + 56)) * words.length, whole = Math.min(words.length - 1, Math.floor(t)), rest = clamp((t - whole - 0.62) / 0.38); goal = Math.min(words.length - 1, whole + rest); if (goal !== at && !raf) raf = requestAnimationFrame(step); };
      new ResizeObserver(measure).observe(box); measure(); frames.push(scroll); scroll();
      // A link to one of the words goes to where it stands.
      const go = () => { const i = words.findIndex((w) => `#${w.id}` === location.hash); if (i >= 0) scrollTo({ top: method.offsetTop + ((method.offsetHeight - innerHeight * 2) * (i + 0.2)) / words.length }); };
      addEventListener('hashchange', go); go();
    });
  }

  // ------------------------------------------------------------ the end
  const end = $('.end'), form = $('.end-press'), own = $('#your-word');
  if (end && form) {
    const watch = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      watch.disconnect();
      face.catch(() => {}).then(() => {
        const field = window.Field?.($('.end-field canvas'), { ink: LAVENDER, ground: INK, force: FORCE, words: ['Yours'], stretch: 1.25, area: (w, h) => { const pad = Math.max(16, w * 0.022), tall = Math.min(h - 72, w * 0.62); return { x: pad, y: (h - tall) / 2 + 8, w: w - pad * 2, h: tall }; } });
        if (!field) return;
        end.classList.add('is-live');
        const press = () => { field.words([own.value.trim() || 'Yours']); if (reduce.matches) field.stand(); else field.arrive(1.5); };
        const first = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { first.disconnect(); press(); } }, { threshold: 0.45 }); first.observe($('.end-field'));
        form.addEventListener('submit', (e) => { e.preventDefault(); press(); });
      });
    }, { rootMargin: '50% 0px' });
    watch.observe(end);
  }
})();
