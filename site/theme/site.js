// SPDX-License-Identifier: MIT
// The site's behaviour, on the landing page and in the documentation. No
// dependencies. Every page is complete without it: the rail opens as a :target
// sheet and the landing's hand is dealt at build time. Search is the only
// feature that needs script to exist at all.
//
//   theme      system → light → dark, remembered in localStorage (documentation)
//   rail       the sheet on narrow screens: focus, inert, Escape
//   here       the section in view, lit in the rail and named in the band
//   code       copy buttons; scrollable tables become focusable regions
//   search     a combobox over assets/search-index.json
//   landing    the top bar, the fold's slabs answering the pointer, a hand dealt in the browser
//
// Motion follows the generated tokens in site.css. Under reduced motion nothing
// travels: states change in place.
(() => {
  const doc = document.documentElement;
  const body = document.body;
  const root = body.dataset.root || './';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 64rem)');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const ms = (name) => parseFloat(getComputedStyle(doc).getPropertyValue(name)) || 0;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  const announcer = el('p', 'visually-hidden');
  announcer.setAttribute('role', 'status');
  body.append(announcer);
  const announce = (text) => { announcer.textContent = ''; requestAnimationFrame(() => { announcer.textContent = text; }); };

  // ------------------------------------------------------------ theme
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { /* storage refused */ } },
  };
  const themeNames = { light: 'Light', dark: 'Dark' };
  const showTheme = () => {
    const name = themeNames[doc.dataset.theme] || 'System';
    for (const b of $$('.theme-button')) {
      b.setAttribute('aria-label', `Colour theme: ${name}`);
      const label = $('.theme-label', b);
      if (label) label.textContent = name;
    }
  };
  for (const b of $$('.theme-button')) {
    b.addEventListener('click', () => {
      const order = [undefined, 'light', 'dark'];
      const next = order[(order.indexOf(doc.dataset.theme) + 1) % order.length];
      if (next) doc.dataset.theme = next; else delete doc.dataset.theme;
      store.set('ff-theme', next);
      showTheme();
      announce(`Colour theme: ${themeNames[next] || 'follows the system'}`);
    });
  }
  showTheme();

  // ------------------------------------------------------------ rail: in flow on wide doc pages, a sheet everywhere else
  const rail = $('#rail');
  const scrim = $('.scrim');
  const band = $('.band');
  const main = $('#content');
  const openers = $$('.rail-open');
  const isSheet = () => !wide.matches;
  let lastFocus = null;

  const setOpen = (open, { restore = true } = {}) => {
    if (!rail) return;
    const was = rail.classList.contains('open');
    rail.classList.toggle('open', open);
    if (scrim) scrim.hidden = !open;
    doc.classList.toggle('sheet-open', open);
    for (const o of openers) o.setAttribute('aria-expanded', String(open));
    if (band) band.inert = open;
    if (main) main.inert = open;
    if (location.hash === '#rail') history.replaceState(null, '', location.pathname + location.search);
    if (open && !was) {
      lastFocus = document.activeElement;
      const current = $('[aria-current="page"]', rail) || $('a, button', rail);
      current?.focus({ preventScroll: true });
      centreInRail(current, false);
    } else if (!open && was && restore) {
      (lastFocus && document.contains(lastFocus) ? lastFocus : openers.find((o) => o.offsetParent))?.focus({ preventScroll: true });
    }
  };
  for (const o of openers) o.addEventListener('click', (e) => { e.preventDefault(); setOpen(true); });
  $('.rail-close')?.addEventListener('click', (e) => { e.preventDefault(); setOpen(false); });
  scrim?.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && rail?.classList.contains('open') && !$('dialog[open]')) setOpen(false); });
  // A link to a part of this page closes the sheet on its way there.
  rail?.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (a && rail.classList.contains('open') && a.pathname === location.pathname && a.hash) setOpen(false, { restore: false });
  });
  const fromHash = () => { if (location.hash === '#rail' && isSheet()) setOpen(true); };
  addEventListener('hashchange', fromHash);
  fromHash();
  wide.addEventListener('change', () => { if (!isSheet() && rail?.classList.contains('open')) setOpen(false, { restore: false }); });

  // Scroll the rail itself, never the page, so a link is in view inside it.
  function centreInRail(link, smooth) {
    if (!rail || !link) return;
    const r = rail.getBoundingClientRect();
    const l = link.getBoundingClientRect();
    if (l.top >= r.top + 96 && l.bottom <= r.bottom - 96) return;
    rail.scrollTo({ top: rail.scrollTop + l.top - r.top - r.height / 2, behavior: smooth && !reduce.matches ? 'smooth' : 'auto' });
  }
  if (rail && !isSheet()) centreInRail($('[aria-current="page"]', rail), false);

  // ------------------------------------------------------------ here: the section in view
  const bandNow = $('.band-now');
  const tocLinks = $$('.toc a', rail || document);
  const live = tocLinks.map((a) => ({ a, h: document.getElementById(decodeURIComponent(a.hash.slice(1))), text: a.textContent }))
    .filter((m) => m.h);
  if (live.length) {
    let current = null;
    const pick = () => {
      const line = innerHeight * 0.3;
      let found = null;
      for (const m of live) { if (m.h.getBoundingClientRect().top <= line) found = m; else break; }
      if (found === current) return;
      current?.a?.classList.remove('here');
      current?.a?.removeAttribute('aria-current');
      current = found;
      if (current?.a) {
        current.a.classList.add('here');
        current.a.setAttribute('aria-current', 'location');
        if (!isSheet()) centreInRail(current.a, true);
      }
      if (bandNow) bandNow.textContent = current ? current.text : '';
    };
    // Read on scroll, once a frame: an observer misses a heading that a long jump carries straight past the line.
    let queued = false;
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; pick(); }); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue, { passive: true });
    pick();
  }

  // ------------------------------------------------------------ code and tables
  for (const pre of $$('.prose > pre, .command > pre')) {
    let wrap = pre.parentElement;
    if (!wrap.classList.contains('command')) {
      wrap = el('div', 'code');
      pre.replaceWith(wrap);
      wrap.append(pre);
    }
    const button = el('button', 'copy', 'Copy');
    button.type = 'button';
    const lang = pre.dataset.lang && pre.dataset.lang !== 'text' ? pre.dataset.lang : 'code';
    button.setAttribute('aria-label', `Copy ${lang}`);
    let reset = 0;
    button.addEventListener('click', async () => {
      const code = $('code', pre).cloneNode(true);
      code.querySelectorAll('.p').forEach((n) => n.remove());
      const lines = $$('.line', code);
      const text = lines.length ? lines.map((l) => l.textContent).join('\n') : code.textContent.replace(/\n$/, '');
      let ok = true;
      try { await navigator.clipboard.writeText(text); } catch { ok = false; }
      button.textContent = ok ? 'Copied' : 'Select to copy';
      announce(ok ? 'Copied to the clipboard' : 'Copying was refused by the browser. Select the text to copy it.');
      clearTimeout(reset);
      reset = setTimeout(() => { button.textContent = 'Copy'; }, 1800);
    });
    wrap.append(button);
  }

  // A region that scrolls sideways must be reachable from the keyboard, and named.
  const regions = $$('.prose .table, .status .table, .hand');
  const nameOf = (r) => {
    for (let p = r.previousElementSibling; p; p = p.previousElementSibling) if (/^H[2-4]$/.test(p.tagName)) return p.textContent.replace(/^#/, '').trim();
    return r.classList.contains('hand') ? 'The dealt hand' : 'Table';
  };
  const checkRegions = () => {
    for (const r of regions) {
      if (r.hasAttribute('data-static')) continue;
      const scrolls = r.scrollWidth > r.clientWidth + 1;
      if (scrolls && !r.hasAttribute('tabindex')) { r.tabIndex = 0; r.setAttribute('role', 'region'); r.setAttribute('aria-label', `${nameOf(r)} (scrolls sideways)`); }
      if (!scrolls && r.hasAttribute('tabindex') && r.getAttribute('role') === 'region' && !r.hasAttribute('data-keep')) { r.removeAttribute('tabindex'); r.removeAttribute('role'); r.removeAttribute('aria-label'); }
    }
  };
  for (const r of regions) if (r.hasAttribute('tabindex')) r.setAttribute('data-keep', '');
  if (regions.length) {
    checkRegions();
    if ('ResizeObserver' in window) { let t = 0; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(checkRegions, 120); }).observe(body); }
  }

  // ------------------------------------------------------------ search
  const dialog = $('dialog.search');
  const input = dialog && $('input', dialog);
  const list = dialog && $('.search-results', dialog);
  const status = dialog && $('.search-status', dialog);
  let index = null;
  let loading = null;
  let active = -1;

  const load = () => loading || (loading = fetch(`${root}assets/search-index.json`)
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((data) => { index = data; return data; })
    .catch((err) => { loading = null; throw err; }));

  // Text with the query's terms marked, built as nodes: nothing from the index is parsed as markup.
  const marked = (text, terms) => {
    const frag = document.createDocumentFragment();
    if (!terms.length) { frag.append(text); return frag; }
    const pattern = new RegExp(`(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
    text.split(pattern).forEach((part, i) => frag.append(i % 2 ? el('mark', null, part) : part));
    return frag;
  };
  const snippet = (text, terms) => {
    const lower = text.toLowerCase();
    const first = Math.min(...terms.map((t) => { const i = lower.indexOf(t); return i < 0 ? Infinity : i; }));
    const cut = Number.isFinite(first) ? Math.max(0, first - 60) : 0;
    const start = cut ? text.indexOf(' ', cut) + 1 || cut : 0;
    return (start ? '…' : '') + text.slice(start, start + 180).trim() + (text.length > start + 180 ? '…' : '');
  };

  const setActive = (i, scroll = true) => {
    const options = $$('[role="option"]', list);
    options[active]?.setAttribute('aria-selected', 'false');
    active = options.length ? (i + options.length) % options.length : -1;
    const now = options[active];
    if (now) {
      now.setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', now.id);
      if (scroll) now.scrollIntoView({ block: 'nearest' });
    } else input.removeAttribute('aria-activedescendant');
  };

  const pages = () => new Set(index.map((r) => r.p)).size;
  function search(q) {
    const terms = [...new Set(q.toLowerCase().split(/\s+/).filter((t) => t.length > 1))];
    list.replaceChildren();
    active = -1;
    input.removeAttribute('aria-activedescendant');
    if (!terms.length) {
      input.setAttribute('aria-expanded', 'false');
      status.textContent = q.trim() ? 'Type at least two letters.' : `${index.length.toLocaleString('en')} sections across ${pages()} pages.`;
      return;
    }
    const scored = [];
    for (const r of index) {
      const h = r.s.toLowerCase(); const p = r.p.toLowerCase(); const t = r.t.toLowerCase();
      let score = 0;
      for (const term of terms) {
        const inHead = h.includes(term); const inPage = p.includes(term); const inText = t.includes(term);
        if (!inHead && !inPage && !inText) { score = 0; break; }
        score += (inHead ? (h.startsWith(term) ? 14 : 9) : 0) + (inPage ? 4 : 0) + (inText ? 1 + Math.min(3, t.split(term).length - 1) * 0.3 : 0);
      }
      if (score) scored.push([score + (r.s === r.p ? 2 : 0), r]);
    }
    scored.sort((a, b) => b[0] - a[0]);
    const top = scored.slice(0, 30);
    top.forEach(([, r], i) => {
      const li = el('li');
      li.setAttribute('role', 'none');
      const a = el('a');
      a.id = `site-search-result-${i}`;
      a.href = root + r.u;
      a.tabIndex = -1;
      a.setAttribute('role', 'option');
      a.setAttribute('aria-selected', 'false');
      a.append(el('span', 'where', r.s === r.p ? r.g : `${r.g} · ${r.p}`), el('span', 'what'));
      a.lastChild.append(marked(r.s, terms));
      if (r.t) { const s = el('span', 'text'); s.append(marked(snippet(r.t, terms), terms)); a.append(s); }
      a.addEventListener('pointermove', () => { if (active !== i) setActive(i, false); });
      li.append(a);
      list.append(li);
    });
    input.setAttribute('aria-expanded', String(top.length > 0));
    status.textContent = top.length
      ? `${scored.length} result${scored.length === 1 ? '' : 's'}${scored.length > top.length ? `, the best ${top.length} shown` : ''}. Arrow keys move, Enter opens.`
      : `Nothing found for “${q.trim()}”.`;
    if (top.length) setActive(0);
  }

  async function openSearch() {
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    input.select();
    if (!index) status.textContent = 'Loading the index…';
    try { await load(); search(input.value); } catch {
      status.textContent = location.protocol === 'file:'
        ? 'Search needs the site served over http: python3 site/build.py --serve'
        : 'The search index could not be loaded. Reload the page to try again.';
    }
  }
  for (const b of $$('.search-open')) b.addEventListener('click', openSearch);
  document.addEventListener('keydown', (e) => {
    if (!dialog || dialog.open || e.defaultPrevented) return;
    const t = document.activeElement;
    const typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
    if ((e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) {
      e.preventDefault();
      openSearch();
    }
  });
  input?.addEventListener('input', () => index && search(input.value));
  input?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Home' && e.ctrlKey) { e.preventDefault(); setActive(0); }
    else if (e.key === 'End' && e.ctrlKey) { e.preventDefault(); setActive(-1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      $$('[role="option"]', list)[active]?.click();
    }
  });
  list?.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a) return;
    dialog.close();
    if (rail?.classList.contains('open')) setOpen(false, { restore: false });
  });
  dialog?.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  // ------------------------------------------------------------ landing
  const top = $('.top');
  if (top) {
    const set = () => top.classList.toggle('scrolled', scrollY > 8);
    addEventListener('scroll', set, { passive: true });
    set();
  }
  // The shortcut as this keyboard writes it.
  const apple = /Mac|iPhone|iPad/.test(navigator.userAgentData?.platform || navigator.platform || '');
  if (!apple) for (const k of $$('.shortcut')) k.textContent = 'Ctrl K';
  // The fold's slabs answer a fine pointer, each by its own amount: the force moves; the form follows.
  const art = $('.hero-art');
  const hero = art?.closest('.hero');
  if (art && hero && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let frame = 0;
    hero.addEventListener('pointermove', (e) => {
      if (reduce.matches) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = hero.getBoundingClientRect();
        art.style.setProperty('--py', (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
      });
    });
    hero.addEventListener('pointerleave', () => { cancelAnimationFrame(frame); art.style.setProperty('--py', '0'); });
  }

  // ------------------------------------------------------------ landing: a hand, dealt in the browser
  // The same deck and rules as deal.mjs hand --has none --no-history: lenses, structures and narratives from
  // distinct families, structures and narratives allowed at the register, lead media that need no material the project lacks.
  const hand = $('.hand[data-deck]');
  if (hand) {
    const dealButton = $('.deal-button');
    const dealLabel = (dealButton && $('.deal-label', dealButton)) || dealButton;
    const registers = $$('.register');
    const command = $('.deal-command');
    const noteLead = $('.deal-note-lead');
    const dealStatus = $('#deal-status');
    let deck = null;
    let register = registers.find((r) => r.getAttribute('aria-pressed') === 'true')?.dataset.register || 'expressive';
    const rand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
    const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const distinct = (items, n) => shuffle([...new Set(items.map((x) => x.family))]).slice(0, n)
      .map((f) => shuffle(items.filter((x) => x.family === f))[0]);
    const dealt = (reg) => {
      const lenses = distinct(deck.lenses, 3);
      const structures = distinct(deck.archetypes.filter((a) => a.registers.includes(reg.level)), 3);
      const media = shuffle(shuffle(deck.media.filter((m) => m.minRegister <= reg.level && !m.needs.length)).slice(0, 3));
      const narratives = distinct((deck.narratives || []).filter((n) => n.registers.includes(reg.level)), 3);
      return lenses.map((lens, i) => ({
        lens,
        ask: lens.ask.replace('{variant}', lens.variants ? shuffle(lens.variants)[0] : ''),
        structure: structures[i % structures.length],
        narrative: narratives[i % narratives.length],
        medium: media[i % media.length],
      }));
    };
    const cells = (part) => $$(`tr[data-part="${part}"] td`, hand);
    const fill = (td, family, name, text) => {
      $('.card-family', td).textContent = family;
      $('.card-name', td).textContent = name;
      $('.card-text', td).textContent = text;
    };
    const deal = async () => {
      if (!deck) {
        dealButton.disabled = true;
        dealLabel.textContent = 'Loading the deck…';
        try { deck = await fetch(new URL(hand.dataset.deck, location.href)).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }); }
        catch { dealLabel.textContent = 'The deck could not be loaded'; return; }
        finally { dealButton.disabled = false; }
        dealLabel.textContent = 'Deal again';
      }
      const reg = deck.registers.find((r) => r.id === register);
      const frames = dealt(reg);
      const rows = { lens: cells('lens'), structure: cells('structure'), narrative: cells('narrative'), medium: cells('medium') };
      frames.forEach((f, i) => {
        fill(rows.lens[i], f.lens.family, f.lens.name, f.ask);
        fill(rows.structure[i], f.structure.family, f.structure.name, f.structure.principle);
        if (rows.narrative[i] && f.narrative) fill(rows.narrative[i], f.narrative.family, f.narrative.name, f.narrative.principle);
        fill(rows.medium[i], 'made in code', f.medium.name, f.medium.note);
      });
      if (command) command.textContent = `deal.mjs hand --register ${reg.id} --has none --no-history`;
      if (noteLead) noteLead.textContent = `This hand was dealt in your browser just now, for the ${reg.name} register.`;
      if (dealStatus) dealStatus.textContent = `Dealt for ${reg.name}: ${frames.map((f, i) => `frame ${'ABC'[i]}, ${f.lens.name}, ${f.structure.name}, ${f.narrative ? f.narrative.name + ', ' : ''}${f.medium.name}`).join('; ')}.`;
      // The cards turn over along the light's path: by column left to right, the lowest row first.
      if (reduce.matches) return;
      const step = 70;
      ['medium', 'narrative', 'structure', 'lens'].forEach((part, row) => rows[part].forEach((td, col) => {
        for (const a of td.getAnimations()) a.cancel();
        td.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
          { duration: ms('--dur-move'), delay: col * step * 2 + row * step * 0.6, easing: 'cubic-bezier(0.225, 1, 0.383, 1)', fill: 'backwards' });
      }));
    };
    dealButton?.addEventListener('click', deal);
    for (const b of registers) {
      b.addEventListener('click', () => {
        register = b.dataset.register;
        for (const r of registers) r.setAttribute('aria-pressed', String(r === b));
        deal();
      });
    }
  }
})();
