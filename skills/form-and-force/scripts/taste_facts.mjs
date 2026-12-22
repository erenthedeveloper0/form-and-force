// SPDX-License-Identifier: MIT
// What can be measured of taste (references/taste.md): on each section, which
// thing leads and by how much, how things are grouped, how many words it holds;
// across the page, the measure and leading of the text, where the accent goes,
// how many lights cast shadows, and the small details that finish a page.
//
// audit_page.mjs evaluates TASTE_FACTS in the page and keeps the result in its
// report. `readMeasures` then holds the facts against scripts/measures.json,
// where every value says whether it has a source or is a default. The result is
// a list of triggers, never a verdict: a written reason from the subject answers
// any of them (.ff/taste.json, "justified").
//
// A library: it has no command of its own. taste.mjs measure prints it.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MEASURES = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'measures.json'), 'utf8'));

/* eslint-disable no-undef */
export const TASTE_FACTS = () => {
  const W = innerWidth, H = innerHeight, page = document.documentElement;
  const round = (n, d = 2) => Number(n.toFixed(d));
  const seen = new Map();
  const style = (el) => { let s = seen.get(el); if (!s) { s = getComputedStyle(el); seen.set(el, s); } return s; };
  const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };
  const hidden = (el) => { for (let e = el; e && e !== document; e = e.parentElement) { const s = style(e); if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < 0.05) return true; } return false; };
  const readerOnly = (el) => { const r = el.getBoundingClientRect(); return r.width <= 2 || r.height <= 2 || r.right < -200 || /inset\(50%|rect\(0/.test(style(el).clipPath + style(el).clip); };
  const name = (el) => el.tagName.toLowerCase() + (el.id ? `#${el.id}` : typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/)[0]}` : '');
  const say = (el) => { const t = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 32); return `${name(el)}${t ? ` "${t}"` : ''}`; };
  // Any colour as the browser paints it: oklch() and color-mix() are read back as pixels.
  const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const painted = new Map();
  const rgb = (v) => {
    if (!v || v === 'transparent' || v === 'none') return null;
    if (painted.has(v)) return painted.get(v);
    ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = v; ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data, out = a < 13 ? null : [r, g, b, a / 255];
    painted.set(v, out); return out;
  };
  const near = (a, b) => a && b && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) <= 12;

  // ---- text blocks: elements that hold words of their own ----
  const blocks = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const own = new Map();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.nodeValue.trim()) continue;
    let el = n.parentElement;
    if (!el || el.closest('script,style,noscript,template,svg')) continue;
    while (el.parentElement && style(el).display.startsWith('inline') && !['BODY', 'MAIN'].includes(el.parentElement.tagName)) el = el.parentElement;   // the block the words are set in
    if (!own.has(el)) own.set(el, []);
    own.get(el).push(n);
  }
  for (const [el, nodes] of own) {
    if (hidden(el) || readerOnly(el)) continue;
    const lines = new Map(); let chars = 0, words = 0;
    for (const n of nodes) {
      const r = document.createRange(); r.selectNodeContents(n);
      for (const c of r.getClientRects()) { if (c.width < 1) continue; const k = Math.round((c.top + scrollY + c.height / 2) / 6); lines.set(k, (lines.get(k) || 0) + c.width); }
      const t = n.nodeValue.trim().replace(/\s+/g, ' '); chars += t.length; words += t.split(' ').filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
    }
    if (!lines.size) continue;
    // Lines closer than half a line height are one line (superscripts, mixed sizes).
    const s = style(el), px = parseFloat(s.fontSize), lh = s.lineHeight === 'normal' ? px * 1.2 : parseFloat(s.lineHeight), keys = [...lines.keys()].sort((a, b) => a - b);
    let count = 1; for (let i = 1; i < keys.length; i++) if ((keys[i] - keys[i - 1]) * 6 > lh * 0.5) count++;
    blocks.push({ el, text: nodes.map((n) => n.nodeValue).join('').replace(/\s+/g, ' ').trim(), ...box(el), px, lh, lines: count, chars, words, ink: [...lines.values()].reduce((a, b) => a + b, 0) * px, full: chars * Math.max(...lines.values()) / [...lines.values()].reduce((a, b) => a + b, 0), heading: /^H[1-6]$/.test(el.tagName) || el.getAttribute('role') === 'heading', s });
  }
  const long = blocks.filter((b) => !b.heading && b.chars >= 80 && b.lines >= 2);
  const median = (l) => (l.length ? [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)] : null);
  const body = median(long.flatMap((b) => Array(Math.min(20, b.lines)).fill(b.px))) || median(blocks.filter((b) => !b.heading).map((b) => b.px)) || 16;

  // ---- how many sizes of type one screen holds: the fullest of the screens, half a screen apart ----
  let sizes = { n: 0, list: [], at: 0 };
  for (let top = 0; top < Math.max(1, page.scrollHeight - H / 2); top += H / 2) {
    const here = blocks.filter((b) => Math.min(b.y + b.h, top + H) - Math.max(b.y, top) > Math.min(b.h, H) * 0.5).map((b) => b.px).sort((a, b) => a - b), apart = [];
    for (const px of here) if (!apart.length || px > apart[apart.length - 1] * 1.06) apart.push(px);   // 16 and 16.5 px are one size to the eye
    if (apart.length > sizes.n) sizes = { n: apart.length, list: apart.map((x) => Math.round(x)), at: Math.round(top) };
  }

  // ---- the sections, and what leads each ----
  let parts = [...document.querySelectorAll('[data-act]')];
  if (parts.length < 2) parts = [...document.querySelectorAll('main > section, main > article, main > header, body > section, body > header, body > article')].filter((e) => !e.parentElement.closest('section'));
  if (parts.length < 2) parts = [...(document.querySelector('main') || document.body).children].filter((e) => !['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'LINK'].includes(e.tagName));
  parts = parts.filter((e) => !hidden(e) && e.getBoundingClientRect().height >= H * 0.15);
  const media = [...document.querySelectorAll('img,video,canvas,svg,picture,[role="img"]')].filter((e) => !e.closest('picture > *') && !e.parentElement.closest('svg') && !hidden(e) && !readerOnly(e));
  // A panel is a box that is drawn: a card weighs as much as what is in it, and its equal neighbours weigh the same.
  const panels = [...document.querySelectorAll('div,li,article,a,aside,figure,section')].filter((e) => {
    const r = e.getBoundingClientRect(); if (r.width * r.height < W * H * 0.02 || r.width > W * 0.7 || r.height < 60) return false;
    const s = style(e), g = rgb(s.backgroundColor), up = e.parentElement ? rgb(style(e.parentElement).backgroundColor) : null;
    return !hidden(e) && ((g && !near(g, up)) || parseFloat(s.borderTopWidth) + parseFloat(s.borderLeftWidth) >= 1 || s.boxShadow !== 'none');
  });
  const clip = (r, a) => { const w = Math.min(r.x + r.w, a.x + a.w, W) - Math.max(r.x, a.x, 0), h = Math.min(r.y + r.h, a.y + a.h) - Math.max(r.y, a.y); return w > 0 && h > 0 ? w * h : 0; };
  const acts = parts.map((el, i) => {
    const a = box(el), inside = blocks.filter((b) => el.contains(b.el)), screenful = W * Math.min(a.h, H);
    const items = [
      ...media.filter((m) => el.contains(m)).map((m) => ({ el: m, r: box(m), kind: 'picture' })).map((m) => ({ ...m, mass: clip(m.r, a) })),
      ...panels.filter((m) => el.contains(m) && m !== el && !panels.some((o) => o !== m && o.contains(m) && el.contains(o))).map((m) => ({ el: m, r: box(m), kind: 'panel' })).map((m) => ({ ...m, mass: clip(m.r, a) * 0.5 })),
      ...inside.filter((b) => b.px >= body * 1.35).map((b) => ({ el: b.el, r: b, kind: 'type', mass: b.ink })),
      ...inside.filter((b) => b.px < body * 1.35 && b.lines >= 3).map((b) => ({ el: b.el, r: b, kind: 'text', mass: b.ink * 0.6 })),   // running text is grey: it weighs less than its box
    ].filter((m) => m.mass >= screenful * 0.004).sort((x, y) => y.mass - x.mass);
    const lead = items[0];
    // What lies on the leading thing belongs to it: a headline on its photograph does not compete with it.
    const over = (m) => { const w = Math.min(m.r.x + m.r.w, lead.r.x + lead.r.w) - Math.max(m.r.x, lead.r.x), h = Math.min(m.r.y + m.r.h, lead.r.y + lead.r.h) - Math.max(m.r.y, lead.r.y); return w > 0 && h > 0 && w * h > m.r.w * m.r.h * 0.5; };
    // Paragraphs of one text, and the lines of one list, are one thing.
    const same = (m) => lead.kind === m.kind && (m.kind === 'text' || (m.kind === 'type' && m.r.px === lead.r.px && m.r.lines === 1 && lead.r.lines === 1 && m.el.closest('ul,ol,dl,table,nav') && m.el.closest('ul,ol,dl,table,nav') === lead.el.closest('ul,ol,dl,table,nav')));
    const next = lead && items.slice(1).find((m) => !over(m) && !lead.el.contains(m.el) && !same(m));
    return { id: el.getAttribute('data-act') || el.id || String(i + 1), what: name(el), top: Math.round(a.y), screens: round(a.h / H), words: inside.reduce((n, b) => n + b.words, 0), items: items.length,
      lead: lead ? { what: say(lead.el), kind: lead.kind, share: round(lead.mass / screenful) } : null, next: next ? { what: say(next.el), kind: next.kind } : null, dominance: lead && next ? round(lead.mass / next.mass, 1) : null };
  });

  // ---- grouping: a heading belongs to what follows it ----
  const flow = blocks.filter((b) => b.w > 0).sort((a, b) => a.y - b.y || a.x - b.x);
  const meet = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > Math.min(a.w, b.w) * 0.3;
  const floating = [];
  let headed = 0;
  for (const h of flow.filter((b) => b.heading)) {
    const below = flow.find((b) => b !== h && b.y >= h.y + h.h - 2 && meet(h, b)), above = [...flow].reverse().find((b) => b !== h && b.y + b.h <= h.y + 2 && meet(h, b));
    if (!below || !above) continue;
    if (flow.some((b) => !b.heading && b.x >= h.x + h.w - 4 && Math.min(b.y + b.h, h.y + h.h) - Math.max(b.y, h.y) > h.lh * 0.4)) continue;   // it names what stands beside it
    // A small line close above a heading is its label: the space that matters is above the label.
    const label = (b, under) => b.lines === 1 && !b.heading && b.px <= body * 1.1 && b.chars <= 60 && under.y - (b.y + b.h) < Math.max(28, under.px * 0.6);
    let topmost = h, over = above;
    while (over && label(over, topmost)) { topmost = over; over = [...flow].reverse().find((b) => b !== topmost && b.y + b.h <= topmost.y + 2 && meet(topmost, b)); }
    if (!over) continue;
    const inner = below.y - (h.y + h.h), outer = topmost.y - (over.y + over.h);
    if (outer > H || inner > H || outer < 4) continue;   // on another screen, or a label set close on purpose
    headed++;
    if (inner >= outer * 0.95 && inner > 12) floating.push(`${say(h.el)}: ${Math.round(outer)} px above, ${Math.round(inner)} px below`);
  }

  // ---- type ----
  const perLine = long.map((b) => b.full);   // the characters of its fullest line
  const display = blocks.filter((b) => b.px >= body * 2.5 && b.lines >= 2);
  const upper = blocks.filter((b) => b.px <= 18 && b.chars >= 4 && b.chars <= 60 && (b.s.textTransform === 'uppercase' || (/[A-Z]/.test(b.text) && b.text === b.text.toUpperCase() && /[A-Z]{4}/.test(b.text))));
  const tight = upper.filter((b) => (parseFloat(b.s.letterSpacing) || 0) < b.px * 0.02);
  const widows = blocks.filter((b) => b.heading && b.lines >= 2 && b.words >= 5).filter((b) => {
    const n = own.get(b.el).slice(-1)[0], t = n.nodeValue.replace(/\s+$/, ''), at = t.search(/\S+$/); if (at <= 0) return false;
    const top = (i, j) => { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, j); const c = r.getClientRects(); return c.length ? c[c.length - 1].top : null; };
    const before = t.slice(0, at).search(/\S+\s*$/); if (before < 0) return false;
    const one = top(at, t.length), two = top(before, before + 1); return one !== null && two !== null && one - two > b.px * 0.5;
  });
  const shown = blocks.map((b) => b.text);
  const quotes = shown.filter((t) => /[\p{L}]'[\p{L}]|(?:^|\s)"[^"]+"/u.test(t)).length, dots = shown.filter((t) => /\w\.\.\.(?!\.)/.test(t)).length, hyphens = shown.filter((t) => /\s--?\s/.test(t)).length;
  const cells = [...document.querySelectorAll('td,dd,[data-number]')].filter((e) => !hidden(e) && /\d/.test(e.textContent) && /^[\s\d.,:%€$£+−–/-]+\D{0,6}$/.test(e.textContent.trim()));
  const loose = cells.filter((e) => { const s = style(e); return !/tabular/.test(s.fontVariantNumeric) && !/tnum/.test(s.fontFeatureSettings) && !/mono|courier|consolas|menlo/i.test(s.fontFamily.split(',')[0]); });

  // ---- the accent ----
  const accent = rgb(style(page).getPropertyValue('--ff-accent').trim()), H1 = page.scrollHeight || 1;
  let places = 0, area = 0; const uses = {};
  if (accent) for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('script,style,noscript,template') || (el.closest('svg') && el.tagName.toLowerCase() === 'svg')) continue;
    const s = style(el), r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || s.display === 'none' || s.visibility === 'hidden') continue;
    const inherit = el.parentElement ? style(el.parentElement).color : null;
    const kind = near(rgb(s.backgroundColor), accent) ? 'ground' : own.has(el) && near(rgb(s.color), accent) ? 'text' : el.closest('svg') && (near(rgb(s.fill), accent) || near(rgb(s.stroke), accent)) ? 'drawing' : parseFloat(s.borderTopWidth) + parseFloat(s.borderBottomWidth) + parseFloat(s.borderLeftWidth) > 0 && near(rgb(s.borderBottomColor), accent) && s.borderBottomColor !== inherit ? 'line' : null;
    if (!kind || hidden(el)) continue;
    places++; uses[kind] = (uses[kind] || 0) + 1; if (kind === 'ground') area += Math.min(r.width, W) * r.height;
  }

  // ---- light and corners ----
  const lights = new Map(), corners = []; let shadows = 0, black = 0;
  for (const el of document.body.querySelectorAll('*')) {
    const s = style(el);
    if (s.boxShadow !== 'none' && el.getBoundingClientRect().width > 0) {
      for (const m of s.boxShadow.matchAll(/(rgba?\([^)]*\)|[a-z]+\([^)]*\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px[^,]*(?=,|$)/g)) {
        if (/inset/.test(m[0]) || Number(m[4]) === 0) continue;
        shadows++; const x = Number(m[2]), y = Number(m[3]), c = rgb(m[1]);
        if (c && c[0] + c[1] + c[2] < 6 && c[3] > 0.25) black++;
        const dir = Math.abs(x) + Math.abs(y) < 1 ? null : `${Math.sign(Math.round(x / Math.max(1, Math.abs(y)) * 2))}:${Math.sign(y)}`; if (dir) lights.set(dir, (lights.get(dir) || 0) + 1);
      }
    }
    const outer = parseFloat(s.borderTopLeftRadius) || 0, up = el.parentElement;
    if (outer >= 4 && up && up !== document.body) {
      const p = style(up), R = parseFloat(p.borderTopLeftRadius) || 0, a = el.getBoundingClientRect(), b = up.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
      if (R >= 6 && R < b.height / 2 - 1 && outer < a.height / 2 - 1 && Math.abs(dx - dy) <= 3 && dx >= 2 && dx <= 24 && outer >= R) corners.push(`${name(el)} ${Math.round(outer)} px inside ${name(up)} ${Math.round(R)} px, ${Math.round(dx)} px apart`);
    }
  }

  // ---- one system or several: do the controls, the corners and the left edges agree? ----
  // A control's build is its size of type, its corner and its case; its colour and its padding may differ (primary, quiet).
  const builds = new Map(), radii = new Map(), lefts = [];
  for (const el of document.body.querySelectorAll('button,a,[role="button"],input[type="submit"]')) {
    const s = style(el), r = el.getBoundingClientRect(); if (r.width < 24 || r.height < 20 || hidden(el) || el.closest('nav,header,footer,[role="tablist"],[role="toolbar"],[role="img"],table,form fieldset')) continue;
    const g = rgb(s.backgroundColor), box = (g && g[3] > 0.05) || parseFloat(s.borderTopWidth) > 0 && parseFloat(s.borderLeftWidth) > 0;
    if (!box || r.height > 90 || el.querySelector('img,video,canvas,h1,h2,h3,p') || !el.textContent.trim()) continue;
    const R = parseFloat(s.borderTopLeftRadius) || 0, key = `${Math.round(parseFloat(s.fontSize))} px type, ${R >= r.height / 2 - 1 ? 'pill' : `${Math.round(R)} px corner`}${s.textTransform === 'uppercase' ? ', capitals' : ''}`;
    if (!builds.has(key)) builds.set(key, say(el));
  }
  for (const el of document.body.querySelectorAll('*')) {
    const s = style(el), R = parseFloat(s.borderTopLeftRadius) || 0; if (R < 2 || /%/.test(s.borderTopLeftRadius)) continue;
    const r = el.getBoundingClientRect(); if (r.width < 40 || r.height < 24 || R >= Math.min(r.width, r.height) / 2 - 1 || hidden(el)) continue;
    const g = rgb(s.backgroundColor); if (!((g && g[3] > 0.05) || parseFloat(s.borderTopWidth) > 0 || s.boxShadow !== 'none' || /^(?:IMG|VIDEO|CANVAS)$/.test(el.tagName) || (s.overflow !== 'visible' && el.querySelector('img,video,canvas')))) continue;
    radii.set(Math.round(R), (radii.get(Math.round(R)) || 0) + 1);
  }
  // Left edges that almost agree: a block 3 to 12 px beside an edge that three others share. A larger step is a decision.
  for (const b of blocks) { const s = style(b.el); if (b.y < 0 || b.words < 2 || !['start', 'left'].includes(s.textAlign) || s.position === 'fixed' || b.el.closest('button,a,li,td,th,label,figcaption,svg,[role="img"],[data-ff]') || s.transform !== 'none') continue; lefts.push({ x: Math.round(b.x), el: b.el }); }
  const shared = new Map(); for (const l of lefts) shared.set(l.x, (shared.get(l.x) || 0) + 1);
  const axes = [...shared].filter(([, n]) => n >= 3).map(([x]) => x), off = lefts.filter((l) => !axes.some((x) => Math.abs(x - l.x) <= 2) && axes.some((x) => Math.abs(x - l.x) >= 3 && Math.abs(x - l.x) <= 12));

  // ---- how it moves: the curves in use, whatever they are on ----
  const curves = new Map();
  for (const el of document.body.querySelectorAll('*')) {
    const s = style(el), split = (v) => v.split(/,(?![^(]*\))/).map((x) => x.trim()), d = split(s.transitionDuration), e = split(s.transitionTimingFunction);
    d.forEach((v, i) => { if (parseFloat(v) > 0.05) { const c = e[i % e.length]; curves.set(c, (curves.get(c) || 0) + 1); } });
    if (s.animationName !== 'none') for (const c of split(s.animationTimingFunction)) if (c !== 'linear') curves.set(c, (curves.get(c) || 0) + 1);
  }

  // ---- what finishes a page ----
  let selection = false, focus = false;
  const rules = (list) => { for (const r of list) { if (r.cssRules && !r.selectorText) { rules(r.cssRules); continue; } const t = r.selectorText || ''; if (/::selection/.test(t)) selection = true; if (/:focus/.test(t)) focus = true; } };
  for (const s of document.styleSheets) { try { rules(s.cssRules); } catch { /* another origin */ } }
  const finish = { title: document.title.trim().length > 3 && !/^(?:untitled|document|vite|home)$/i.test(document.title.trim()), description: !!document.querySelector('meta[name="description"][content]'), icon: !!document.querySelector('link[rel~="icon"],link[rel="mask-icon"]'), sharing: !!document.querySelector('meta[property="og:image"],meta[property="og:title"]'), selection, focus, language: !!page.lang };

  const pageWords = blocks.reduce((n, b) => n + b.words, 0);
  return {
    viewport: `${W}x${H}`, acts,
    words: { page: pageWords, screens: round(H1 / H, 1), perScreen: Math.round(pageWords / Math.max(1, H1 / H)) },
    type: { sizesInView: sizes.n, sizeSamples: sizes.n ? [`${sizes.list.join(', ')} px, ${sizes.at} px down the page`] : [], bodyPx: body, bodyLeading: round(median(long.map((b) => b.lh / b.px)) || 0) || null, measure: perLine.length ? Math.round(median(perLine)) : null, measureMax: perLine.length ? Math.round(Math.max(...perLine)) : null, displayLeading: display.length ? round(Math.max(...display.map((b) => b.lh / b.px))) : null,
      largest: Math.round(Math.max(0, ...blocks.map((b) => b.px))), scale: round(Math.max(0, ...blocks.map((b) => b.px)) / body, 1), capsTight: tight.length, capsSamples: tight.slice(0, 3).map((b) => say(b.el)), widows: widows.length, widowSamples: widows.slice(0, 3).map((b) => say(b.el)), quotes, dots, hyphens, looseFigures: loose.length },
    grouping: { headings: headed, floating: floating.length, share: headed ? round(floating.length / headed) : 0, samples: floating.slice(0, 4) },
    accent: accent ? { places, perScreen: round(places / Math.max(1, H1 / H), 1), areaShare: round(area / (W * H1), 3), uses } : null,
    light: { shadows, directions: lights.size, black, corners: corners.length, cornerSamples: corners.slice(0, 3) },
    system: { buttons: builds.size, buttonSamples: [...builds].slice(0, 5).map(([k, t]) => `${t}: ${k}`), radii: radii.size, radiusSamples: [[...radii].sort((a, b) => b[1] - a[1]).map(([r, n]) => `${r} px (${n})`).join(', ')].filter(Boolean), offAxis: off.length, offSamples: off.slice(0, 3).map((l) => `${say(l.el)} at ${l.x} px, beside ${axes.find((x) => Math.abs(x - l.x) <= 12)} px`) },
    motion: { curves: curves.size, plain: curves.get('ease') || 0, samples: [...curves].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([c, n]) => `${c} (${n})`) },
    finish: { ...finish, missing: Object.entries(finish).filter(([, v]) => !v).map(([k]) => k) },
  };
};
/* eslint-enable no-undef */

const at = (o, p) => p.split('.').reduce((v, k) => (v === null || v === undefined ? v : v[k]), o);
const list = (v) => (Array.isArray(v) ? v : []);

// The facts of one audit result against the measures. `ledger` is the taste brief's, by act id, for the words each
// section was given. Returns [{ id, part, text, fix, value, basis, samples }], the triggers only.
export function readMeasures(taste, design = null, { narrow = false, ledger = null, strategy = null, register = null } = {}) {
  if (!taste) return [];
  const out = [], facts = { ...taste, design };
  const hit = (m, value, samples = []) => out.push({ id: m.id, part: m.part, text: m.say.replace('{v}', String(value)).replace('{limit}', String(m.max ?? m.min ?? '')), fix: m.fix, value, basis: m.basis, source: m.source || null, samples: samples.slice(0, 3) });
  for (const m of MEASURES.measures) {
    if (m.width === 'wide' && narrow) continue;
    if (m.width === 'narrow' && !narrow) continue;
    if (m.unless && (m.unless.includes(strategy) || m.unless.includes(register))) continue;   // a colour strategy that is meant to cover the page, or a register that is meant to be even
    if (m.read) {
      const v = at(facts, m.read);
      if (typeof v !== 'number' || !Number.isFinite(v)) continue;
      if (m.needs && !(at(facts, m.needs[0]) >= m.needs[1])) continue;
      if ((m.max !== undefined && v > m.max) || (m.min !== undefined && v < m.min)) hit(m, v, list(at(facts, m.samples || '')));
    } else if (m.id === 'nothing-leads') {
      const with2 = taste.acts.filter((a) => a.dominance !== null), flat = with2.filter((a) => a.dominance < m.ratio);
      if (with2.length >= 2 && flat.length / with2.length > m.max) hit(m, `${flat.length} of ${with2.length}`, flat.map((a) => `${a.id}: ${a.lead.what} and ${a.next.what}, ${a.dominance}×`));
    } else if (m.id === 'too-many-words') {
      const over = taste.acts.map((a) => ({ a, cap: (ledger && ledger.get(a.id)) || m.section })).filter(({ a, cap }) => a.words > cap * m.max);
      if (over.length) hit(m, over.length, over.map(({ a, cap }) => `${a.id}: ${a.words} words, ${cap} planned`));
    } else if (m.id === 'unfinished') {
      const missing = taste.finish.missing; if (missing.length > m.max) hit(m, missing.join(', '), []);
    }
  }
  return out;
}
