// SPDX-License-Identifier: MIT
// What every page does. No dependencies, and every page is complete without it: the menu is then the list of all
// pages at the end. Search is the only thing that needs a script to exist at all.
//
//   colours    as the system, light, dark; remembered in localStorage
//   index      the menu: every page, in bands that share the screen (after the kit's menu-bands, without its library)
//   here       the section in view, in the contents and in the bar
//   code       copy buttons; tables that scroll become focusable regions, long ones get a filter
//   search     a combobox over assets/search-index.json
//
// Under reduced motion nothing travels: states change in place.
(() => {
  const doc = document.documentElement;
  const body = document.body;
  const root = body.dataset.root || './';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  const announcer = el('p', 'visually-hidden');
  announcer.setAttribute('role', 'status');
  body.append(announcer);
  const announce = (text) => { announcer.textContent = ''; requestAnimationFrame(() => { announcer.textContent = text; }); };

  // ------------------------------------------------------------ colours
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { /* storage refused */ } },
  };
  const themeNames = { light: 'light', dark: 'dark' };
  const showTheme = () => { for (const l of $$('.theme-label')) l.textContent = themeNames[doc.dataset.theme] || 'as the system'; };
  for (const b of $$('.theme-button')) {
    b.addEventListener('click', () => {
      const order = [undefined, 'light', 'dark'];
      const next = order[(order.indexOf(doc.dataset.theme) + 1) % order.length];
      if (next) doc.dataset.theme = next; else delete doc.dataset.theme;
      store.set('ff-theme', next);
      showTheme();
    });
  }
  if (!body.classList.contains('layout-landing')) showTheme();

  // ------------------------------------------------------------ index: the bands
  const index_ = $('#all-pages');
  const opener = $('.index-open');
  const main = $('#content');
  const chapters = $$('.chapter', index_ || document);
  let open = false;
  const choose = (chapter) => {
    for (const c of chapters) { const on = c === chapter; c.classList.toggle('is-on', on); $('button', c).setAttribute('aria-expanded', String(on)); }
  };
  function setOpen(v, { restore = true } = {}) {
    if (!index_ || v === open) return;
    open = v;
    index_.classList.toggle('is-open', v);
    doc.classList.toggle('menu-open', v);
    opener.setAttribute('aria-expanded', String(v));
    opener.textContent = v ? 'Close' : 'Menu';
    for (const n of [main, $('.end')]) if (n) n.inert = v;
    if (v) { choose($('.chapter.is-here') || chapters[0]); index_.scrollTop = 0; } else if (restore) opener.focus({ preventScroll: true });
  }
  if (index_ && opener) {
    opener.setAttribute('role', 'button');
    opener.setAttribute('aria-expanded', 'false');
    opener.addEventListener('click', (e) => { e.preventDefault(); setOpen(!open); });
    opener.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); setOpen(!open); } });
    for (const c of chapters) {
      $('button', c).addEventListener('click', () => { const on = c.classList.contains('is-on'); choose(on && matchMedia('(max-width: 62rem)').matches ? null : c); });
      c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && innerWidth > 992) choose(c); });
      $('button', c).addEventListener('keydown', (e) => {
        const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const next = chapters[(chapters.indexOf(c) + step + chapters.length) % chapters.length];
        choose(next); $('button', next).focus();
      });
    }
    index_.addEventListener('click', (e) => { if (e.target.closest('a[href]')) setOpen(false, { restore: false }); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open && !$('dialog[open]')) setOpen(false); });
    // The menu lies over the page and comes last in it: Tab goes from the button into it, and from its end back to the bar.
    opener.addEventListener('keydown', (e) => { if (open && e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); $('button', chapters[0]).focus(); } });
    if (location.hash === '#all-pages') { history.replaceState(null, '', location.pathname + location.search); setOpen(true); }
  }

  // ------------------------------------------------------------ here: the section in view
  const now = $('.bar-now');
  const live = $$('.toc a').map((a) => ({ a, h: document.getElementById(decodeURIComponent(a.hash.slice(1))), text: a.textContent })).filter((m) => m.h);
  if (live.length) {
    let current = null;
    const pick = () => {
      let next = null;
      for (const m of live) { if (m.h.getBoundingClientRect().top <= innerHeight * 0.3) next = m; else break; }
      if (next === current) return;
      current?.a.removeAttribute('aria-current');
      current = next;
      current?.a.setAttribute('aria-current', 'location');
      if (now) now.textContent = current ? current.text : '';
    };
    // Read on scroll, once a frame: an observer misses a heading that a long jump carries straight past the line.
    let queued = false;
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; pick(); }); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue, { passive: true });
    pick();
  }

  // ------------------------------------------------------------ code and tables
  for (const pre of $$('.prose pre, .command > pre')) {
    let wrap = pre.parentElement;
    if (!wrap.classList.contains('command')) {
      wrap = el('div', 'code');
      if (pre.dataset.lang && pre.dataset.lang !== 'text') wrap.dataset.lang = pre.dataset.lang;
      pre.replaceWith(wrap);
      wrap.append(pre);
    }
    const button = el('button', 'copy', 'Copy');
    button.type = 'button';
    button.setAttribute('aria-label', `Copy ${pre.dataset.lang && pre.dataset.lang !== 'text' ? pre.dataset.lang : 'code'}`);
    let reset = 0;
    button.addEventListener('click', async () => {
      const code = $('code', pre).cloneNode(true);
      code.querySelectorAll('.p').forEach((n) => n.remove());
      const lines = $$('.line', code);
      const text = lines.length ? lines.map((l) => l.textContent).join('\n') : code.textContent.replace(/\n$/, '');
      let ok = true;
      try { await navigator.clipboard.writeText(text); } catch { ok = false; }
      button.textContent = ok ? 'Copied' : 'Select to copy';
      button.classList.toggle('is-done', ok);
      announce(ok ? 'Copied to the clipboard' : 'Copying was refused by the browser. Select the text to copy it.');
      clearTimeout(reset);
      reset = setTimeout(() => { button.textContent = 'Copy'; button.classList.remove('is-done'); }, 1800);
    });
    wrap.append(button);
  }

  // A region that scrolls sideways must be reachable from the keyboard, and named.
  const regions = $$('.prose .table, .code pre, .command pre');
  const nameOf = (r) => {
    if (r.matches('pre')) return 'Code';
    for (let p = r.previousElementSibling; p; p = p.previousElementSibling) if (/^H[2-4]$/.test(p.tagName)) return p.textContent.replace(/^#/, '').trim();
    return 'Table';
  };
  const checkRegions = () => {
    for (const r of regions) {
      const scrolls = r.scrollWidth > r.clientWidth + 1;
      if (scrolls && !r.hasAttribute('tabindex')) { r.tabIndex = 0; r.setAttribute('role', 'region'); r.setAttribute('aria-label', `${nameOf(r)} (scrolls sideways)`); }
      if (!scrolls && r.hasAttribute('tabindex')) { r.removeAttribute('tabindex'); r.removeAttribute('role'); r.removeAttribute('aria-label'); }
    }
  };
  if (regions.length) {
    checkRegions();
    let t = 0; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(checkRegions, 120); }).observe(body);
  }
  // A table one looks something up in can be narrowed to what one is after.
  $$('.layout-doc .prose .table').forEach((table) => {
    const rows = $$('tbody tr', table);
    if (rows.length < 20) return;
    const label = el('label', 'filter'), input = el('input'), count = el('output', null, `${rows.length} rows`);
    input.type = 'search'; input.autocomplete = 'off'; input.spellcheck = false;
    label.append(el('span', null, 'Filter'), input, count);
    table.before(label);
    const texts = rows.map((r) => r.textContent.toLowerCase());
    input.addEventListener('input', () => {
      const terms = input.value.toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
      rows.forEach((r, i) => { const hit = terms.every((q) => texts[i].includes(q)); r.hidden = !hit; if (hit) n++; });
      count.textContent = terms.length ? `${n} of ${rows.length}` : `${rows.length} rows`;
    });
  });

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
    setOpen(false, { restore: false });
  });
  dialog?.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
})();
