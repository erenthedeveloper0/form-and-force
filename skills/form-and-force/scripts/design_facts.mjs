// SPDX-License-Identifier: MIT
// Design facts: measurable properties of a rendered page that a jury senses
// before it can name them. Scale contrast, type economy, alignment, pacing,
// repetition, balance, colour commitment, layering, media and motion inventory.
//
// These are facts, never verdicts. The same number is a strength in one
// register and a weakness in another (references/jury.md says how to read
// them). They measure whether decisions are present, not which style was used.
//
// Every question below was checked against reference sites and stock templates.
// Measures that flagged strong work as often as weak work were narrowed or lost
// their question; the record is research/INSTRUMENT_CALIBRATION.md in the
// source repository. The instrument is blind to a great deal (a stock photograph
// reads as an image, a template with a picture in it reads as composed), so an
// empty list of questions is not a compliment.
//
// DOM_FACTS, TEXT_COLLISIONS and PIXEL_FACTS are serialised into the page by
// Playwright, so each must be self-contained. Imported by audit_page.mjs and
// sketch_board.mjs.

/* eslint-disable no-undef */
export const DOM_FACTS = () => {
  const vw = innerWidth, vh = innerHeight;
  const de = document.documentElement;
  const docH = Math.max(de.scrollHeight, document.body.scrollHeight);
  const sy = scrollY;
  const round = (n, p = 2) => Number(n.toFixed(p));
  const top = (map, n) => Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, n);
  const shown = (el, cs, r) => r.width > 2 && r.height > 2 && cs.display !== 'none' && cs.visibility !== 'hidden';
  const tag = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) return s + '#' + el.id;
    const cls = (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
    return cls.length ? s + '.' + cls.join('.') : s;
  };
  const all = [...document.body.querySelectorAll('*')].slice(0, 7000);

  // ---- type ----
  const runs = [];
  for (const el of all) {
    if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|OPTION)$/.test(el.tagName) || el.closest('svg')) continue;
    let own = '';
    for (const n of el.childNodes) if (n.nodeType === 3) own += n.textContent;
    own = own.replace(/\s+/g, ' ').trim();
    if (own.length < 1) continue;
    const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
    if (!shown(el, cs, r)) continue;
    const size = parseFloat(cs.fontSize);
    if (!(size > 0)) continue;
    const ls = cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing) / size;
    const lh = cs.lineHeight === 'normal' ? null : parseFloat(cs.lineHeight) / size;
    const upper = cs.textTransform === 'uppercase' || (own.length >= 3 && own === own.toUpperCase() && /[A-Z]/.test(own));
    runs.push({ el, chars: own.length, text: own.slice(0, 28), size, weight: Number(cs.fontWeight) || 400,
      family: cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(), ls, lh, align: cs.textAlign, upper,
      left: r.left, right: r.right, width: r.width, topPage: r.top + sy, height: r.height });
  }
  const totalChars = runs.reduce((a, r) => a + r.chars, 0) || 1;
  const famChars = {}, sizeChars = {}, weightChars = {};
  for (const r of runs) {
    famChars[r.family] = (famChars[r.family] || 0) + r.chars;
    const s = Math.round(r.size); sizeChars[s] = (sizeChars[s] || 0) + r.chars;
    weightChars[r.weight] = (weightChars[r.weight] || 0) + r.chars;
  }
  const longRuns = runs.filter((r) => r.chars >= 60);
  const longChars = longRuns.reduce((a, r) => a + r.chars, 0);
  const bodyRuns = longChars >= Math.max(200, totalChars * 0.1) ? longRuns : runs;   // running text where there is enough of it, otherwise all text
  const bodyPool = {}; for (const r of bodyRuns) { const s = Math.round(r.size); bodyPool[s] = (bodyPool[s] || 0) + r.chars; }
  const bodySize = Number((top(bodyPool, 1)[0] || [16])[0]);
  const lettered = (r) => /[\p{L}\p{N}]/u.test(r.text);
  const display = runs.filter(lettered).sort((a, b) => b.size - a.size)[0] || null;
  const foldRuns = runs.filter((r) => r.topPage < vh && r.topPage + r.height > 0);
  const foldDisplay = foldRuns.filter(lettered).sort((a, b) => b.size - a.size)[0] || null;
  const describe = (r) => r && { px: round(r.size, 1), vw: round((r.size / vw) * 100, 1), text: r.text, family: r.family, weight: r.weight,
    tracking: round(r.ls, 3), leading: r.lh ? round(r.lh, 2) : null, widthShare: round(Math.min(r.width, vw * 3) / vw, 2),
    crossesFrame: r.left < -4 || r.right > vw + 4 };
  const centredChars = runs.filter((r) => r.align === 'center').reduce((a, r) => a + r.chars, 0);
  const upperChars = runs.filter((r) => r.upper).reduce((a, r) => a + r.chars, 0);
  const eyebrows = runs.filter((r) => r.size <= 13.5 && r.upper && r.ls > 0.04 && r.chars <= 40).length;
  const para = runs.filter((r) => r.chars >= 140).map((r) => r.width / (r.size * 0.5)).sort((a, b) => a - b);
  const lineBins = {};
  for (const r of runs.filter((x) => x.chars >= 12 && x.align !== 'center')) { const k = Math.round((r.left / vw) * 50) * 2; lineBins[k] = (lineBins[k] || 0) + r.chars; }
  const lineTotal = Object.values(lineBins).reduce((a, b) => a + b, 0) || 1;
  const lines = top(lineBins, 8).filter(([, c]) => c / lineTotal >= 0.05).map(([k, c]) => `${k}% (${Math.round((c / lineTotal) * 100)}%)`);
  const type = {
    families: top(famChars, 5).map(([f, c]) => `${f} ${Math.round((c / totalChars) * 100)}%`),
    familyCount: Object.values(famChars).filter((c) => c / totalChars >= 0.01).length,
    sizeCount: Object.values(sizeChars).filter((c) => c >= 2).length,
    workingSizes: Object.values(sizeChars).filter((c) => c / totalChars >= 0.03).length,
    sizes: top(sizeChars, 8).map(([s, c]) => `${s}px ${Math.round((c / totalChars) * 100)}%`),
    weights: top(weightChars, 5).map(([w, c]) => `${w} ${Math.round((c / totalChars) * 100)}%`),
    bodyPx: bodySize, display: describe(display), foldDisplay: describe(foldDisplay),
    scaleRatio: display ? round(display.size / bodySize, 1) : null,
    foldScaleRatio: foldDisplay ? round(foldDisplay.size / bodySize, 1) : null,
    centredShare: round(centredChars / totalChars), uppercaseShare: round(upperChars / totalChars),
    trackedCapsLabels: eyebrows, measureChars: para.length ? Math.round(para[Math.floor(para.length / 2)]) : null,
    textStartLines: lines, textChars: totalChars, charsPerScreen: Math.round(totalChars / Math.max(1, docH / vh)),
  };

  // ---- blocks: the page's scenes, in order ----
  const ground = (el) => { let e = el; while (e && e.nodeType === 1) { const cs = getComputedStyle(e); if (cs.backgroundImage && cs.backgroundImage !== 'none') return 'image'; const m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/); if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); if ((p.length < 4 || p[3] > 0.5)) return `rgb(${p[0]},${p[1]},${p[2]})`; } e = e.parentElement; } return 'rgb(255,255,255)'; };
  let host = document.querySelector('main') || document.body;
  const kids = (el) => [...el.children].filter((c) => { if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|LINK)$/.test(c.tagName)) return false; const r = c.getBoundingClientRect(); const cs = getComputedStyle(c); return r.height >= 80 && r.width >= vw * 0.5 && cs.display !== 'none' && cs.position !== 'fixed'; });
  for (let depth = 0; depth < 6; depth++) { const k = kids(host); if (k.length === 1 && k[0].getBoundingClientRect().height > host.getBoundingClientRect().height * 0.85) host = k[0]; else break; }
  const blockEls = kids(host).slice(0, 40);
  const mediaSel = 'img,picture,video,canvas,svg,iframe';
  const blocks = blockEls.map((b) => {
    const r = b.getBoundingClientRect();
    const inside = runs.filter((x) => b.contains(x.el));
    const chars = inside.reduce((a, x) => a + x.chars, 0);
    const boxes = [...inside.filter((x) => x.chars >= 8).map((x) => x.el), ...b.querySelectorAll(mediaSel)]
      .map((e) => e.getBoundingClientRect()).filter((q) => q.width * q.height >= r.width * r.height * 0.004);
    const cols = [...new Set(boxes.map((q) => Math.max(0, Math.min(11, Math.round(((q.left - r.left) / Math.max(1, r.width)) * 12)))))].sort((a, c) => a - c);
    const centred = inside.filter((x) => x.align === 'center').reduce((a, x) => a + x.chars, 0) > chars * 0.5;
    return { el: tag(b), heightVh: round(r.height / vh), chars, ground: ground(b), signature: cols.join('|') + (centred ? ' c' : ''),
      media: b.querySelectorAll(mediaSel).length, density: Math.round(chars / Math.max(1, (r.width * r.height) / 100000)) };
  });
  const hs = blocks.map((b) => b.heightVh);
  const mean = hs.reduce((a, b) => a + b, 0) / (hs.length || 1);
  const cv = hs.length > 1 ? Math.sqrt(hs.reduce((a, b) => a + (b - mean) ** 2, 0) / hs.length) / (mean || 1) : 0;
  let run = 1, longestRun = hs.length ? 1 : 0;
  for (let i = 1; i < blocks.length; i++) { run = blocks[i].signature === blocks[i - 1].signature ? run + 1 : 1; longestRun = Math.max(longestRun, run); }
  const structure = {
    blockCount: blocks.length, heightsVh: hs, heightCv: round(cv),
    heightRange: hs.length ? `${Math.min(...hs)}–${Math.max(...hs)}` : null,
    layoutSignatures: new Set(blocks.map((b) => b.signature)).size, longestSameLayoutRun: longestRun,
    groundChanges: blocks.reduce((a, b, i) => a + (i && b.ground !== blocks[i - 1].ground ? 1 : 0), 0),
    grounds: new Set(blocks.map((b) => b.ground)).size, blocks: blocks.slice(0, 24), pageScreens: round(docH / vh, 1),
  };

  // ---- repetition: sibling groups that share one mould ----
  const groups = [], groupEls = [];
  for (const parent of all) {
    if (parent.children.length < 3 || parent.children.length > 60) continue;
    if (/^(TABLE|THEAD|TBODY|TFOOT|TR|DL|SELECT)$/.test(parent.tagName)) continue;      // rows and cells are data
    const chrome = !!parent.closest('nav,footer,header,[role=navigation],[role=contentinfo],[role=banner]');
    const by = {};
    for (const c of parent.children) {
      const r = c.getBoundingClientRect();
      if (r.width * r.height < 9000 || !c.textContent.trim()) continue;
      const key = `${c.tagName}.${(typeof c.className === 'string' ? c.className : '').trim().split(/\s+/).sort().join('.')}|${Math.round(r.width / 8)}`;
      const media = [...c.querySelectorAll('img,video,canvas,picture,svg')].some((m) => { const q = m.getBoundingClientRect(); return q.width >= 96 && q.height >= 96; });
      const icon = [...c.querySelectorAll('img,svg')].some((m) => { const q = m.getBoundingClientRect(); return q.width >= 14 && q.width < 96 && q.height < 96; });
      (by[key] = by[key] || []).push({ r, media, icon, chars: c.textContent.replace(/\s+/g, ' ').trim().length });
    }
    for (const list of Object.values(by)) {
      if (list.length < 3) continue;
      const h = list.map((x) => x.r.height).sort((a, b) => a - b);
      if (h[h.length - 1] / Math.max(1, h[0]) > 1.35) continue;
      const w = list[0].r.width, aspect = w / Math.max(1, h[0]);
      const perRow = list.filter((x) => Math.abs(x.r.top - list[0].r.top) < 8).length;
      // A card is a box: roughly as wide as it is tall, three or more to a row, holding a heading's worth of words and a sentence.
      // Full-width rows of a list are an index, which is a structure in its own right.
      const boxy = aspect >= 0.45 && aspect <= 3.2 && h[0] >= 90 && w * h[0] >= vw * vh * 0.02;
      const g = { where: tag(parent), count: list.length, size: `${Math.round(w)}x${Math.round(h[0])}`, perRow, chrome,
        card: boxy && perRow >= 3 && !chrome && list.every((x) => x.chars >= 40 && x.chars <= 700), textOnly: list.every((x) => !x.media),
        icons: list.filter((x) => x.icon && !x.media).length >= list.length * 0.6 };
      groups.push(g);
      groupEls.push({ parent, g });
    }
  }
  const textCards = groups.filter((g) => g.card && g.textOnly);
  const repetition = { groups: groups.length, largest: groups.reduce((a, g) => Math.max(a, g.count), 0),
    textCardGroups: textCards.length, textCards: textCards.reduce((a, g) => a + g.count, 0),
    samples: groups.sort((a, b) => (b.card && b.textOnly) - (a.card && a.textOnly) || b.count - a.count).slice(0, 5) };

  // ---- what each block holds, and the first screen's composition ----
  // Raw counts only. design_facts.mjs names the kinds from them in Node (blockKind, heroKind), so the
  // rules can be read, tested and changed without a browser.
  const chromeOf = (el) => !!el.closest('nav,header,footer,[role=navigation],[role=banner],[role=contentinfo]');
  const buttonish = (el) => {
    const r = el.getBoundingClientRect(); const words = (el.innerText || el.textContent || '').trim();
    if (!words || words.length > 32 || r.height < 28 || r.height > 88 || r.width > vw * 0.5) return false;
    const cs = getComputedStyle(el); const bg = cs.backgroundColor.match(/rgba?\(([^)]+)\)/);
    const p = bg ? bg[1].split(/[\s,/]+/).filter(Boolean).map(Number) : null;
    const filled = p && (p.length < 4 || p[3] > 0.3) && `rgb(${p[0]},${p[1]},${p[2]})` !== ground(el.parentElement || el);
    const bordered = parseFloat(cs.borderTopWidth) >= 1 && cs.borderTopStyle !== 'none' && parseFloat(cs.borderLeftWidth) >= 1;
    return el.tagName === 'BUTTON' || !!filled || bordered;
  };
  const visibleIn = (q, box) => Math.max(0, Math.min(q.right, box.right) - Math.max(q.left, box.left)) * Math.max(0, Math.min(q.bottom, box.bottom) - Math.max(q.top, box.top));
  const bgImageEls = all.filter((el) => { const q = el.getBoundingClientRect(); return q.width * q.height >= vw * vh * 0.04 && /url\(/.test(getComputedStyle(el).backgroundImage); });
  const mediaBoxes = (root) => [...root.querySelectorAll(mediaSel), ...bgImageEls.filter((e) => root.contains(e))]
    .map((e) => ({ e, q: e.getBoundingClientRect(), kind: /url\(/.test(getComputedStyle(e).backgroundImage) && !/^(IMG|VIDEO|CANVAS|SVG|PICTURE|IFRAME)$/i.test(e.tagName) ? 'background' : e.tagName.toLowerCase() }))
    .filter((m) => m.q.width >= 96 && m.q.height >= 64);
  for (let i = 0; i < blocks.length; i++) {
    const b = blockEls[i], r = b.getBoundingClientRect(), area = Math.max(1, r.width * r.height);
    const media = mediaBoxes(b);
    const mediaArea = Math.min(area, media.reduce((a, m) => a + visibleIn(m.q, r), 0));
    const small = [...b.querySelectorAll('img,svg')].map((e) => e.getBoundingClientRect()).filter((q) => q.height >= 12 && q.height <= 80 && q.width <= 240);
    const rows = {}; for (const q of small) { const k = Math.round(q.top / 16); rows[k] = (rows[k] || 0) + 1; }
    const cardGroups = groupEls.filter((x) => x.g.card && b.contains(x.parent));
    const big = media.sort((m, n) => n.q.width * n.q.height - m.q.width * m.q.height)[0];
    const words = runs.filter((x) => b.contains(x.el) && x.chars >= 8);
    const textMid = words.length ? words.reduce((a, x) => a + (x.left + x.right) / 2, 0) / words.length : null;
    const text = (b.innerText || '').slice(0, 20000);
    blocks[i].parts = {
      mediaShare: round(mediaArea / area), mediaCount: media.length,
      // Which side the largest picture sits on, relative to the block's words: a split is one picture beside words.
      mediaSide: big && textMid !== null && big.q.width < r.width * 0.75 ? ((big.q.left + big.q.right) / 2 > textMid ? 'right' : 'left') : null,
      logoRow: Math.max(0, ...Object.values(rows)),
      buttons: [...b.querySelectorAll('a[href],button')].filter(buttonish).length,
      headings: b.querySelectorAll('h1,h2,h3').length,
      quotes: b.querySelectorAll('blockquote,q').length,
      prices: (text.match(/[$€£¥]\s?\d|\d\s?[€£]|\/\s?(?:mo|month|yr|year)\b|per (?:month|year|seat|user)\b/gi) || []).length,
      faq: b.querySelectorAll('details').length + b.querySelectorAll('dt').length,
      inputs: b.querySelectorAll('input:not([type=hidden]),select,textarea').length,
      tables: b.querySelectorAll('table,[role=grid],[role=table]').length,
      listItems: b.querySelectorAll('li').length,
      cards: cardGroups.reduce((a, x) => Math.max(a, x.g.count), 0),
      cardMedia: cardGroups.some((x) => !x.g.textOnly), cardIcons: cardGroups.some((x) => x.g.icons),
      footer: b.tagName === 'FOOTER' || b.getAttribute('role') === 'contentinfo',
    };
  }
  let hero = null;
  if (foldDisplay) {
    const range = document.createRange(); range.selectNodeContents(foldDisplay.el);
    const tb = range.getBoundingClientRect();
    const foldBox = { left: 0, right: vw, top: -sy, bottom: vh - sy };
    const fm = mediaBoxes(document.body).filter((m) => !chromeOf(m.e) && getComputedStyle(m.e).position !== 'fixed')
      .map((m) => ({ ...m, seen: visibleIn(m.q, foldBox) })).filter((m) => m.seen > 0).sort((m, n) => n.seen - m.seen);
    const lead = fm[0] || null;
    let relation = null;
    if (lead) {
      const q = lead.q;
      const over = visibleIn(q, tb) / Math.max(1, tb.width * tb.height);
      relation = over >= 0.5 ? 'behind' : q.left >= tb.right - 8 ? 'right' : q.right <= tb.left + 8 ? 'left' : q.top >= tb.bottom - 8 ? 'below' : q.bottom <= tb.top + 8 ? 'above' : 'overlap';
    }
    const ctas = [...document.querySelectorAll('a[href],button')].filter((el) => { const q = el.getBoundingClientRect(); return q.top + sy < vh && q.bottom + sy > 0 && !chromeOf(el) && buttonish(el); }).map((el) => el.getBoundingClientRect());
    let pair = false;
    for (let i = 0; i < ctas.length && !pair; i++) for (let j = i + 1; j < ctas.length; j++) {
      const a = ctas[i], c = ctas[j]; const gap = Math.max(a.left, c.left) - Math.min(a.right, c.right);
      if (Math.abs(a.top - c.top) < 14 && gap >= -2 && gap <= 72) { pair = true; break; }
    }
    const inFoldBody = (sel) => [...document.querySelectorAll(sel)].filter((el) => { const q = el.getBoundingClientRect(); return q.width > 0 && q.top + sy < vh && q.bottom + sy > 0 && !chromeOf(el); }).length;
    hero = {
      headingPx: round(foldDisplay.size, 1), headingVw: round((foldDisplay.size / vw) * 100, 1), headingAlign: foldDisplay.align,
      headingWidthShare: round(tb.width / vw), centreOffset: round(((tb.left + tb.right) / 2 - vw / 2) / vw),
      ctas: ctas.length, ctaPair: pair,
      mediaShare: lead ? round(Math.min(1, lead.seen / (vw * vh))) : 0, mediaKind: lead ? lead.kind : null, mediaRelation: relation,
      fullBleed: !!(lead && lead.q.width >= vw * 0.95 && lead.seen >= vw * vh * 0.55),
      links: inFoldBody('a[href]'), tool: inFoldBody('input:not([type=hidden]),select,textarea,table,[role=grid]'),
    };
  }

  // ---- surfaces, layering, media ----
  const radii = {}; let shadows = 0, blurs = 0, gradients = 0;
  const visuals = [];
  const pageGround = ground(document.body);
  const bleeds = [];
  for (const el of all) {
    const r = el.getBoundingClientRect(); const area = r.width * r.height;
    if (area < 1500) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const rad = parseFloat(cs.borderTopLeftRadius) || 0;
    if (rad > 0) { const k = rad >= Math.min(r.width, r.height) / 2 - 1 ? 'pill' : Math.round(rad) + 'px'; radii[k] = (radii[k] || 0) + 1; }
    if (cs.boxShadow && cs.boxShadow !== 'none') shadows++;
    if ((cs.backdropFilter && cs.backdropFilter !== 'none') || (cs.filter && /blur/.test(cs.filter))) blurs++;
    const bgImg = cs.backgroundImage && cs.backgroundImage !== 'none';
    if (bgImg && /gradient/.test(cs.backgroundImage)) gradients++;
    const isMedia = /^(IMG|VIDEO|CANVAS|SVG|PICTURE|IFRAME)$/i.test(el.tagName);
    const bg = cs.backgroundColor.match(/rgba?\(([^)]+)\)/); const bgP = bg ? bg[1].split(/[\s,/]+/).filter(Boolean).map(Number) : null;
    const filled = bgImg || (bgP && (bgP.length < 4 || bgP[3] > 0.5) && `rgb(${bgP[0]},${bgP[1]},${bgP[2]})` !== pageGround);
    if (!(isMedia || filled)) continue;
    if (r.width >= vw * 0.98 && r.height >= 120) bleeds.push(el);
    if (area >= vw * vh * 0.03 && cs.position !== 'fixed' && cs.position !== 'sticky') visuals.push({ el, r, area });
  }
  visuals.sort((a, b) => b.area - a.area);
  const big = visuals.slice(0, 120); let overlapPairs = 0;
  for (let i = 0; i < big.length; i++) for (let j = i + 1; j < big.length; j++) {
    const a = big[i], b = big[j];
    if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (w > 0 && h > 0 && w * h >= Math.min(a.area, b.area) * 0.12) overlapPairs++;
  }
  const typeOverMedia = runs.filter((x) => x.size >= 28 && big.some((v) => !v.el.contains(x.el) && /^(IMG|VIDEO|CANVAS|SVG|PICTURE)$/i.test(v.el.tagName) && x.left < v.r.right && x.right > v.r.left && x.topPage - sy < v.r.bottom && x.topPage - sy + x.height > v.r.top)).length;
  const hasXScroll = Math.max(de.scrollWidth, document.body.scrollWidth) > vw + 2;
  const crossing = [...runs.filter((x) => x.size >= 28).map((x) => ({ left: x.left, right: x.right })), ...visuals.map((v) => v.r)].filter((r) => r.left < -6 || r.right > vw + 6).length;
  const count = (sel, min) => [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.width >= min && r.height >= min; });
  const mediaEls = { img: count('img', 48), svg: count('svg', 64), canvas: count('canvas', 48), video: count('video', 48) };
  const mediaArea = Object.values(mediaEls).flat().reduce((a, e) => { const r = e.getBoundingClientRect(); return a + r.width * r.height; }, 0);
  const surfaces = { radii: top(radii, 5).map(([k, c]) => `${k} ×${c}`), distinctRadii: Object.keys(radii).length, shadows, blurs, gradients };
  const layering = { overlapPairs, typeOverMedia, fullBleed: bleeds.length, crossingFrame: hasXScroll ? null : crossing };
  const foldMedia = Object.values(mediaEls).flat().reduce((a, e) => {
    const r = e.getBoundingClientRect(); const top = r.top + sy;
    const w = Math.min(r.right, vw) - Math.max(r.left, 0), h = Math.min(top + r.height, vh) - Math.max(top, 0);
    return a + (w > 0 && h > 0 ? w * h : 0);
  }, 0);
  const media = { img: mediaEls.img.length, svg: mediaEls.svg.length, canvas: mediaEls.canvas.length, video: mediaEls.video.length,
    areaShare: round(Math.min(1, mediaArea / Math.max(1, vw * docH))), firstScreenShare: round(Math.min(1, foldMedia / (vw * vh))) };

  // ---- motion inventory (declared; see motion_strip.mjs for what actually plays) ----
  const ms = (s) => (/ms$/.test(s) ? parseFloat(s) : parseFloat(s) * 1000) || 0;
  const easeName = (e) => ({ 'cubic-bezier(0.25, 0.1, 0.25, 1)': 'ease', 'cubic-bezier(0.42, 0, 1, 1)': 'ease-in', 'cubic-bezier(0, 0, 0.58, 1)': 'ease-out', 'cubic-bezier(0.42, 0, 0.58, 1)': 'ease-in-out' }[e] || (e.startsWith('linear(') ? 'linear() curve' : e));
  const durs = {}, eases = {}; let transitioned = 0, transitionAll = 0, slowControls = 0, controlsWithMotion = 0;
  for (const el of all.slice(0, 4000)) {
    const cs = getComputedStyle(el);
    const d = Math.max(...cs.transitionDuration.split(',').map((s) => ms(s.trim())));
    if (!(d > 0)) continue;
    transitioned++;
    durs[Math.round(d)] = (durs[Math.round(d)] || 0) + 1;
    const e = easeName(cs.transitionTimingFunction.split(/,(?![^(]*\))/)[0].trim()); eases[e] = (eases[e] || 0) + 1;
    if (/\ball\b/.test(cs.transitionProperty)) transitionAll++;
    if (el.matches('a,button,[role=button],input,select,summary,label')) { controlsWithMotion++; if (d > 300) slowControls++; }
  }
  const anims = document.getAnimations ? document.getAnimations() : [];
  const layoutProps = new Set(); const animEases = {};
  for (const a of anims.slice(0, 300)) {
    try {
      const t = a.effect.getTiming(); animEases[easeName(t.easing)] = (animEases[easeName(t.easing)] || 0) + 1;
      for (const k of a.effect.getKeyframes()) for (const p of Object.keys(k)) if (/^(width|height|top|left|right|bottom|margin|padding)/.test(p)) layoutProps.add(p);
    } catch { /* detached effect */ }
  }
  const controls = document.querySelectorAll('a[href],button,[role=button]').length;
  const motion = {
    elementsWithTransition: transitioned, durationsMs: top(durs, 6).map(([d, c]) => `${d} ×${c}`), distinctDurations: Object.keys(durs).length,
    easings: top(eases, 5).map(([e, c]) => `${e} ×${c}`), transitionAll, controls, controlsWithTransition: controlsWithMotion, controlsOver300ms: slowControls,
    runningAnimations: anims.filter((a) => a.playState === 'running').length, animationEasings: top(animEases, 4).map(([e, c]) => `${e} ×${c}`),
    layoutPropertiesAnimated: [...layoutProps],
  };
  return { viewport: `${vw}x${vh}`, type, structure, repetition, surfaces, layering, media, motion, hero };
};

// Text set on top of other text, in the current viewport. Returns the distinct
// pairs. Each line of text is reduced to the middle half of its height (so tight
// leading is not a collision), clipped to whatever its ancestors clip, and
// ignored when it is invisible, when it belongs to fixed or sticky chrome (which
// overlays the page by design), or when both lines say the same thing (a layered
// effect). Layered type can be deliberate, so this is a question like the others.
export const TEXT_COLLISIONS = () => {
  const vw = innerWidth, vh = innerHeight; const boxes = [];
  const style = new Map(); const cs = (el) => style.get(el) || (style.set(el, getComputedStyle(el)), style.get(el));
  const tag = (el) => { let s = el.tagName.toLowerCase(); if (el.id) return s + '#' + el.id; const c = (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/).filter(Boolean)[0]; return c ? s + '.' + c : s; };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node, seen = 0;
  while ((node = walker.nextNode()) && seen < 2500) {
    const text = node.textContent.replace(/\s+/g, ' ').trim();
    const el = node.parentElement;
    if (text.length < 2 || !el || el.closest('svg,script,style,noscript,template,select,option')) continue;
    if (el.closest('details:not([open])') && !el.closest('summary')) continue;   // a closed disclosure's content is not on screen
    seen++;
    let clip = { l: 0, t: 0, r: vw, b: vh }, visible = true;
    for (let e = el; e && e.nodeType === 1 && visible; e = e.parentElement) {
      const c = cs(e);
      if (c.display === 'none' || c.visibility === 'hidden' || Number(c.opacity) < 0.2 || c.position === 'fixed' || c.position === 'sticky') visible = false;
      else if (e !== el && (c.overflowX !== 'visible' || c.overflowY !== 'visible') && e !== document.body && e !== document.documentElement) {
        const q = e.getBoundingClientRect();
        clip = { l: Math.max(clip.l, q.left), t: Math.max(clip.t, q.top), r: Math.min(clip.r, q.right), b: Math.min(clip.b, q.bottom) };
      }
    }
    if (!visible) continue;
    const own = cs(el); if (own.overflowX !== 'visible' || own.overflowY !== 'visible') { const q = el.getBoundingClientRect(); clip = { l: Math.max(clip.l, q.left), t: Math.max(clip.t, q.top), r: Math.min(clip.r, q.right), b: Math.min(clip.b, q.bottom) }; }
    const range = document.createRange(); range.selectNodeContents(node);
    for (const q of range.getClientRects()) {
      const trim = q.height * 0.25;
      const b = { l: Math.max(q.left, clip.l), t: Math.max(q.top + trim, clip.t), r: Math.min(q.right, clip.r), b: Math.min(q.bottom - trim, clip.b) };
      if (b.r - b.l >= 8 && b.b - b.t >= 3) boxes.push({ el, b, text: text.slice(0, 24), area: (b.r - b.l) * (b.b - b.t) });
    }
  }
  const pairs = new Map();
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], c = boxes[j];
    if (a.el === c.el || a.el.contains(c.el) || c.el.contains(a.el)) continue;
    if (a.text === c.text) continue;                               // the same words stacked on themselves: a layered effect or a hidden duplicate
    const w = Math.min(a.b.r, c.b.r) - Math.max(a.b.l, c.b.l), h = Math.min(a.b.b, c.b.b) - Math.max(a.b.t, c.b.t);
    if (w <= 0 || h <= 0 || w * h < Math.min(a.area, c.area) * 0.3) continue;
    const key = [`${tag(a.el)} "${a.text}"`, `${tag(c.el)} "${c.text}"`].sort().join(' over ');
    if (!pairs.has(key)) pairs.set(key, key);
  }
  return [...pairs.values()].slice(0, 12);
};

// Runs in a blank helper page. Each image is drawn small and read back as pixels.
export const PIXEL_FACTS = async (uris) => {
  const W = 96; const out = [];
  for (const uri of uris) {
    const img = new Image(); img.src = uri; await img.decode();
    const H = Math.max(8, Math.round((img.naturalHeight / img.naturalWidth) * W));
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data; const n = W * H;
    const bins = new Map();
    for (let i = 0; i < n; i++) { const k = ((d[i * 4] >> 4) << 8) | ((d[i * 4 + 1] >> 4) << 4) | (d[i * 4 + 2] >> 4); const b = bins.get(k) || [0, 0, 0, 0]; b[0]++; b[1] += d[i * 4]; b[2] += d[i * 4 + 1]; b[3] += d[i * 4 + 2]; bins.set(k, b); }
    const g0 = [...bins.values()].sort((a, b) => b[0] - a[0])[0];
    const gr = [g0[1] / g0[0], g0[2] / g0[0], g0[3] / g0[0]];
    const mask = new Uint8Array(n); let ink = 0, chroma = 0, sx = 0, sy = 0; const hue = new Array(12).fill(0); const lum = [];
    for (let i = 0; i < n; i++) {
      const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2];
      lum.push(0.2126 * r + 0.7152 * gg + 0.0722 * b);
      if (Math.max(Math.abs(r - gr[0]), Math.abs(gg - gr[1]), Math.abs(b - gr[2])) > 30) { mask[i] = 1; ink++; sx += i % W; sy += Math.floor(i / W); }
      const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), df = mx - mn;
      if (df >= 40 && df / mx >= 0.3) { chroma++; let h = mx === r ? ((gg - b) / df) % 6 : mx === gg ? (b - r) / df + 2 : (r - gg) / df + 4; h = (h * 60 + 360) % 360; hue[Math.floor(h / 30)]++; }
    }
    lum.sort((a, b) => a - b);
    const band = Math.max(1, Math.round(W * 0.03)), bandY = Math.max(1, Math.round(H * 0.04));
    const share = (x0, x1, y0, y1) => { let s = 0, t = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { s += mask[y * W + x]; t++; } return t ? s / t : 0; };
    const edges = { top: share(0, W, 0, bandY), right: share(W - band, W, 0, H), bottom: share(0, W, H - bandY, H), left: share(0, band, 0, H) };
    // Coarse density grid (16 x 10): the layout as masses, used for mirror balance and screen-to-screen similarity.
    const grid = []; const GX = 16, GY = 10;
    for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) grid.push(Math.round(share(Math.floor((x * W) / GX), Math.floor(((x + 1) * W) / GX), Math.floor((y * H) / GY), Math.floor(((y + 1) * H) / GY)) * 100));
    let both = 0, either = 0;
    for (let y = 0; y < GY; y++) for (let x = 0; x < GX / 2; x++) { const a = grid[y * GX + x], b = grid[y * GX + (GX - 1 - x)]; both += Math.min(a, b); either += Math.max(a, b); }
    const names = ['red', 'orange', 'yellow', 'lime', 'green', 'spring', 'cyan', 'azure', 'blue', 'violet', 'magenta', 'rose'];
    const r2 = (v) => Number(v.toFixed(2));
    out.push({
      ground: `rgb(${gr.map((v) => Math.round(v)).join(',')})`, groundShare: r2(g0[0] / n), ink: r2(ink / n),
      chroma: r2(chroma / n), hues: hue.map((v, i) => [names[i], v]).filter(([, v]) => v / n >= 0.01 && v / Math.max(1, chroma) >= 0.08).map(([k]) => k),
      luminance: Math.round(lum[Math.floor(n / 2)]), contrast: Math.round(lum[Math.floor(n * 0.95)] - lum[Math.floor(n * 0.05)]),
      centroid: ink ? [r2(sx / ink / W), r2(sy / ink / H)] : null,
      offCentre: ink ? r2(Math.hypot(sx / ink / W - 0.5, sy / ink / H - 0.5)) : 0,
      symmetry: either ? r2(both / either) : 1,
      edges: Object.fromEntries(Object.entries(edges).map(([k, v]) => [k, r2(v)])),
      edgesTouched: Object.values(edges).filter((v) => v >= 0.15).length,
      halves: { left: r2(share(0, W / 2, 0, H)), right: r2(share(W / 2, W, 0, H)), top: r2(share(0, W, 0, H / 2)), bottom: r2(share(0, W, H / 2, H)) },
      grid,
    });
  }
  return out;
};
/* eslint-enable no-undef */

const rgb = (s) => (s.match(/\d+/g) || [0, 0, 0]).map(Number);
const colourGap = (a, b) => Math.max(...rgb(a).map((v, i) => Math.abs(v - rgb(b)[i])));
function cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return na && nb ? dot / Math.sqrt(na * nb) : (na === nb ? 1 : 0);
}

// Pacing across the page: how much the screens differ from one another.
export function pacing(tiles) {
  if (!tiles || tiles.length < 2) return null;
  const ink = tiles.map((t) => t.ink);
  let changes = 0; const grounds = [];
  tiles.forEach((t, i) => {
    if (i && colourGap(t.ground, tiles[i - 1].ground) > 26) changes++;
    if (!grounds.some((g) => colourGap(g, t.ground) <= 26)) grounds.push(t.ground);
  });
  let sum = 0, pairs = 0, twins = 0;
  for (let i = 0; i < tiles.length; i++) for (let j = i + 1; j < tiles.length; j++) { const s = cosine(tiles[i].grid, tiles[j].grid); sum += s; pairs++; if (s >= 0.92) twins++; }
  const r2 = (v) => Number(v.toFixed(2));
  return {
    screens: tiles.length, inkPerScreen: ink, inkRange: r2(Math.max(...ink) - Math.min(...ink)),
    groundChanges: changes, grounds: grounds.length, chromaPerScreen: tiles.map((t) => t.chroma),
    meanSymmetry: r2(tiles.reduce((a, t) => a + t.symmetry, 0) / tiles.length),
    symmetricScreens: tiles.filter((t) => t.symmetry >= 0.75).length,
    selfSimilarity: r2(sum / pairs), twinScreens: twins,
  };
}

// Facts as readable lines, plus questions for the jury. A question is raised
// when a measure sits where unexamined defaults usually sit; it is never a
// failure on its own. See references/jury.md for reading them by register.
export function describeDesign(dom, fold, pace) {
  const L = [], Q = [];
  const t = dom.type, s = dom.structure, m = dom.motion;
  const d = t.foldDisplay || t.display;
  L.push(`type: ${t.familyCount} famil${t.familyCount === 1 ? 'y' : 'ies'} (${t.families.slice(0, 3).join(', ')}) · ${t.workingSizes} working sizes (${t.sizeCount} in all) · body ${t.bodyPx}px`);
  if (d) L.push(`scale: largest live text on the first screen ${d.px}px (${d.vw}vw) "${d.text}" = ${t.foldScaleRatio}× body · tracking ${d.tracking}em · leading ${d.leading ?? 'normal'} · spans ${Math.round(d.widthShare * 100)}% of the width${d.crossesFrame ? ' · crosses the frame' : ''}`);
  L.push(`alignment: ${Math.round(t.centredShare * 100)}% of text centred · text starts on ${t.textStartLines.length} line(s): ${t.textStartLines.slice(0, 4).join(', ') || 'n/a'} · measure ≈ ${t.measureChars ?? '?'} chars`);
  L.push(`structure: ${s.blockCount} blocks over ${s.pageScreens} screens · heights ${s.heightRange}vh (variation ${s.heightCv}) · ${s.layoutSignatures} distinct layouts, longest identical run ${s.longestSameLayoutRun} · ${s.grounds} ground(s)`);
  L.push(`repetition: ${dom.repetition.textCardGroups} row(s) of text-only cards (${dom.repetition.textCards} cards) · ${dom.repetition.groups} repeated group(s) of any kind, largest ${dom.repetition.largest}`);
  L.push(`surface: radii ${dom.surfaces.radii.join(', ') || 'none'} · shadows ${dom.surfaces.shadows} · gradients ${dom.surfaces.gradients} · blur ${dom.surfaces.blurs}`);
  L.push(`layering: ${dom.layering.overlapPairs > 40 ? '40+' : dom.layering.overlapPairs} overlap(s) · ${dom.layering.typeOverMedia} display line(s) over media · ${dom.layering.fullBleed} full-bleed · ${dom.layering.crossingFrame ?? 'n/a'} crossing the frame${dom.layering.textCollisions ? ` · text over text in ${dom.layering.textCollisions} place(s)` : ''}`);
  L.push(`media: img ${dom.media.img} · svg ${dom.media.svg} · canvas ${dom.media.canvas} · video ${dom.media.video} · ${Math.round(dom.media.areaShare * 100)}% of page area, ${Math.round(dom.media.firstScreenShare * 100)}% of the first screen · ${t.charsPerScreen} chars per screen`);
  if (fold) L.push(`first screen: ground ${fold.ground} (${Math.round(fold.groundShare * 100)}%) · ink ${Math.round(fold.ink * 100)}% · colour ${Math.round(fold.chroma * 100)}%${fold.hues.length ? ' ' + fold.hues.join('/') : ''} · balance left/right ${fold.halves.left}/${fold.halves.right} · symmetry ${fold.symmetry} · edges touched ${fold.edgesTouched}/4`);
  if (pace) L.push(`pacing: ink per screen ${pace.inkPerScreen.join(' ')} (range ${pace.inkRange}) · ${pace.groundChanges} ground change(s) · ${pace.symmetricScreens}/${pace.screens} symmetric screens · self-similarity ${pace.selfSimilarity} · ${pace.twinScreens} near-identical pair(s)`);
  L.push(`motion declared: ${m.elementsWithTransition} element(s) with transitions · durations ${m.durationsMs.slice(0, 4).join(', ') || 'none'} · easings ${m.easings.slice(0, 3).join(', ') || 'none'} · ${m.runningAnimations} running animation(s)`);

  const ask = (id, text) => Q.push({ id, text });
  const typeLed = dom.media.firstScreenShare < 0.2;     // images, canvases and film can carry a first screen; live text is then not the measure
  const wide = parseInt(dom.viewport, 10) >= 900;       // a phone stacks everything into one column, so sameness between its screens means little
  if (typeLed && t.foldScaleRatio !== null && t.foldScaleRatio < 3) ask('scale-contrast', `The first screen is carried by live text, and its largest type is ${t.foldScaleRatio}× the body size. Is type composing the frame, or only labelling it?`);
  if (t.centredShare >= 0.55) ask('centred', `${Math.round(t.centredShare * 100)}% of the text is centred. Is the central axis the idea, or the absence of one?`);
  if (t.trackedCapsLabels >= 4) ask('caps-labels', `${t.trackedCapsLabels} small tracked-caps labels. Does each carry information the heading does not?`);
  if (t.measureChars && (t.measureChars > 95 || t.measureChars < 28)) ask('measure', `Body lines run to about ${t.measureChars} characters. Is that measure chosen?`);
  if (s.blockCount >= 4 && s.heightCv < 0.22) ask('even-pacing', `${s.blockCount} blocks are within a narrow height band (variation ${s.heightCv}). Where is the peak, and where does the page rest?`);
  if (s.blockCount >= 4 && s.longestSameLayoutRun >= 3) ask('layout-run', `${s.longestSameLayoutRun} consecutive blocks share one layout. Is that a deliberate series or one mould reused?`);
  if (dom.repetition.textCardGroups >= 2) ask('moulds', `${dom.repetition.textCardGroups} rows of identical text-only cards (${dom.repetition.textCards} cards). Do the items differ in what they hold, or only in their words?`);
  if (dom.layering.textCollisions) ask('text-collision', `Text sits on top of other text in ${dom.layering.textCollisions} place(s) at this width (${(dom.layering.collisionSamples || [])[0] || 'see the frames'}). Is the overlap composed, or is it a collision?`);
  if (dom.surfaces.distinctRadii === 1 && dom.surfaces.shadows >= 6) ask('one-surface', 'One radius and a shadow on nearly every surface. What does a surface mean here, and why do they all mean the same?');
  if (dom.media.areaShare < 0.02 && dom.media.canvas === 0 && t.foldScaleRatio !== null && t.foldScaleRatio < 4 && (!fold || fold.chroma < 0.15)) ask('nothing-to-look-at', 'There is almost no image, drawing or field on the page and the type is modest. What is there to look at?');
  if (fold && fold.symmetry >= 0.8 && fold.offCentre < 0.06 && t.centredShare >= 0.4) ask('symmetric-fold', 'The first screen is close to mirror-symmetric around its centre. Is symmetry the statement?');
  if (fold && fold.ink < 0.06 && typeLed && (t.foldScaleRatio ?? 0) < 5) ask('thin-fold', `Only ${Math.round(fold.ink * 100)}% of the first screen differs from its ground. Is the emptiness composed (one thing, exactly placed) or simply unfilled?`);
  if (wide && pace && pace.screens >= 5 && pace.groundChanges === 0 && pace.inkRange < 0.12) ask('flat-sequence', 'The ground never changes and density barely varies down the page. Does the sequence have any shape?');
  if (m.transitionAll >= 3) ask('transition-all', `${m.transitionAll} elements transition every property. Which properties are meant to move?`);
  if (m.controlsOver300ms >= 2) ask('slow-controls', `${m.controlsOver300ms} controls take over 300 ms to respond. How often is each one used?`);
  if (m.elementsWithTransition >= 8 && m.distinctDurations === 1) ask('one-duration', 'Every transition shares one duration. Do a press, a panel and a scene really take the same time?');
  if (m.easings.length && m.easings.every((e) => /^(ease|ease-in-out|linear) ×/.test(e))) ask('default-easing', 'Only browser-default easing curves are in use. What is this project\'s motion character, and which curve expresses it?');
  if (m.layoutPropertiesAnimated.length) ask('layout-animation', `Animations change ${m.layoutPropertiesAnimated.slice(0, 4).join(', ')}. Can transform, opacity or clip-path do the same job?`);
  if (m.controls >= 6 && m.controlsWithTransition === 0 && m.runningAnimations === 0) ask('no-feedback', 'No control declares a transition. Instant state changes are a legitimate decision: are hover, focus, pressed and disabled states all designed?');
  const sig = designSignature(dom, fold);
  L.push(describeSignature(sig));
  const after = sig ? sig.sequence.slice(1).filter((k) => k !== 'footer') : [];
  const stock = after.filter((k) => STOCK_SECTIONS.includes(k));
  if (after.length >= 3 && sig.stockShare >= 0.75) ask('stock-sequence', `${stock.length} of the ${after.length} sections after the opening are stock kinds (${[...new Set(stock)].join(', ')}). Did the content decide this order, or the category?`);
  else if (after.length >= 3 && sig.stockShare >= 0.6 && !['centred-stack', 'split', 'unknown'].includes(sig.hero)) ask('opening-only', `The page opens as ${sig.hero}, and ${stock.length} of the ${after.length} sections after it are stock kinds. Does the idea reach past the first screen?`);
  return { lines: L, questions: Q, signature: sig };
}

// ---- the design signature ----------------------------------------------
// A small, inspectable description of a page's structure: how it opens, what
// carries it, what each section is, and its surface and motion habits. It is
// built from the facts above, and the same field names are used when a
// direction is declared before anything is built (direction_check.mjs), so a
// plan and a render can be compared. A signature says whether two pages are
// organised alike. It does not measure originality and never ranks anything.

export const HERO_KINDS = {
  'centred-stack': 'a centred headline with supporting copy and actions stacked under it',
  split: 'words on one side and one picture on the other',
  'full-bleed-media': 'a picture or film filling the screen with the words on it',
  'type-mass': 'display type at a scale that composes the frame on its own',
  artefact: 'one object, interface or drawing at commanding scale, the words subordinate',
  index: 'a field, list or index of many items from the first screen',
  offset: 'asymmetric words and space, no dominant picture',
  tool: 'a working interface: inputs, tables or controls first',
  unknown: 'not measured',
};
export const SECTION_KINDS = {
  hero: 'the opening', 'card-row': 'a row of identical text cards', 'media-cards': 'a row of identical cards with pictures',
  split: 'words beside one picture', media: 'a picture, film or drawing leading the section', text: 'running text',
  index: 'a table or long list', quote: 'a quotation or testimonial', logos: 'a strip of logos', pricing: 'priced plans',
  faq: 'questions and answers', form: 'a form', cta: 'a short call to action', footer: 'the footer', other: 'none of the above',
};
// Section kinds every template page is assembled from. A sequence built mostly from them is the category's stock order.
export const STOCK_SECTIONS = ['card-row', 'media-cards', 'logos', 'quote', 'pricing', 'faq', 'cta'];
export const LEAD_MEDIA = ['type', 'image', 'film', 'drawing', 'canvas', 'interface'];

export function heroKind(dom) {
  const h = dom && dom.hero; if (!h) return 'unknown';
  const scale = (dom.type && dom.type.foldScaleRatio) || 0;
  const centred = Math.abs(h.centreOffset) <= 0.06 && (h.headingAlign === 'center' || h.headingWidthShare < 0.5);
  if (h.tool >= 3) return 'tool';
  if (h.mediaShare >= 0.55 && (h.mediaRelation === 'behind' || h.fullBleed)) return 'full-bleed-media';
  const beside = h.mediaRelation === 'left' || h.mediaRelation === 'right';
  if (h.mediaShare >= 0.45 && beside && h.headingWidthShare < 0.35) return 'artefact';
  if (h.mediaShare >= 0.12 && beside) return 'split';
  const wide = parseInt(dom.viewport, 10) >= 900;      // on a phone a 36px headline is already 9vw
  if (scale >= 6 || (wide && h.headingVw >= 9)) return 'type-mass';
  if (centred && h.mediaShare < 0.55 && h.mediaRelation !== 'left' && h.mediaRelation !== 'right') return 'centred-stack';
  if (h.mediaShare >= 0.3) return 'artefact';
  if (h.links >= 10) return 'index';
  return 'offset';
}

export function blockKind(b, i) {
  const p = b.parts || {};
  if (p.footer || /^footer\b/.test(b.el)) return 'footer';
  if (i === 0) return 'hero';
  if (p.inputs >= 2) return 'form';
  if (p.tables || p.listItems >= 8) return 'index';
  if (p.faq >= 3) return 'faq';
  if (p.prices >= 2 && (p.cards >= 2 || p.buttons >= 2)) return 'pricing';
  if (p.quotes >= 1 && b.chars < 1500) return 'quote';
  if (p.logoRow >= 4 && b.chars < 400) return 'logos';
  if (p.cards >= 3) return p.cardMedia ? 'media-cards' : 'card-row';
  if (p.mediaShare >= 0.45) return 'media';
  if (p.mediaShare >= 0.12 && p.mediaSide) return 'split';
  if (b.heightVh <= 0.8 && p.buttons >= 1 && b.chars < 400) return 'cta';
  if (b.chars >= 600) return 'text';
  return 'other';
}

export function designSignature(dom, fold) {
  if (!dom || !dom.type) return null;
  const t = dom.type, m = dom.media, mo = dom.motion, s = dom.structure;
  const sequence = (s.blocks || []).map(blockKind);
  const after = sequence.slice(1).filter((k) => k !== 'footer');
  const lead = m.canvas > 0 ? 'canvas' : m.video > 0 && m.firstScreenShare >= 0.1 ? 'film'
    : m.img > 0 && (m.firstScreenShare >= 0.15 || m.areaShare >= 0.12) ? 'image'
      : m.svg > 0 && (m.firstScreenShare >= 0.15 || m.areaShare >= 0.1) ? 'drawing' : 'type';
  const lines = (t.textStartLines || []).length;
  return {
    version: 1,
    viewport: dom.viewport,
    hero: heroKind(dom),
    heroMedia: dom.hero ? dom.hero.mediaRelation || 'none' : 'unknown',
    ctaPair: !!(dom.hero && dom.hero.ctaPair),
    alignment: t.centredShare >= 0.55 ? 'centred' : lines >= 3 ? 'multi-axis' : 'single-axis',
    lead,
    sequence,
    stockShare: after.length ? Number((after.filter((k) => STOCK_SECTIONS.includes(k)).length / after.length).toFixed(2)) : null,
    cardRows: sequence.filter((k) => k === 'card-row').length + (dom.repetition.textCardGroups > sequence.filter((k) => k === 'card-row').length ? 1 : 0),
    surface: dom.surfaces.distinctRadii === 1 && dom.surfaces.shadows >= 6 ? 'one-surface' : dom.surfaces.shadows <= 1 && dom.surfaces.distinctRadii <= 1 ? 'flat' : 'varied',
    ground: !fold ? 'unknown' : fold.luminance < 90 ? 'dark' : fold.chroma >= 0.3 ? 'colour' : 'light',
    motion: mo.elementsWithTransition === 0 && mo.runningAnimations === 0 ? 'still'
      : mo.easings.length && mo.easings.every((e) => /^(ease|ease-in-out|linear) ×/.test(e)) ? 'default' : 'designed',
  };
}

const KIND_WORDS = (k) => HERO_KINDS[k] ? `${k} (${HERO_KINDS[k]})` : k;
function editSimilarity(a, b) {
  if (!a.length && !b.length) return 1;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return 1 - d[a.length][b.length] / Math.max(a.length, b.length);
}
// Weights: how much each field says about whether two pages are organised alike.
const FIELDS = [
  ['hero', 0.22, (v) => `the same opening: ${KIND_WORDS(v)}`],
  ['heroMedia', 0.08, (v) => `the picture sits in the same place relative to the headline (${v})`],
  ['ctaPair', 0.04, (v) => (v ? 'two calls to action side by side in the opening' : 'no paired calls to action')],
  ['alignment', 0.1, (v) => `the same alignment (${v})`],
  ['lead', 0.12, (v) => `the same lead medium (${v})`],
  ['sequence', 0.26, null],
  ['surface', 0.06, (v) => `the same surface language (${v})`],
  ['ground', 0.06, (v) => `the same ground (${v})`],
  ['motion', 0.06, (v) => `the same motion habit (${v})`],
];
// Compare two signatures field by field. Fields either side leaves unknown are left out and the weights renormalised.
export function compareSignatures(a, b) {
  if (!a || !b) return null;
  let sum = 0, weight = 0; const shared = [], differs = [];
  for (const [key, w, say] of FIELDS) {
    const x = a[key], y = b[key];
    if (x === undefined || y === undefined || x === null || y === null || x === 'unknown' || y === 'unknown') continue;
    weight += w;
    if (key === 'sequence') {
      if (!Array.isArray(x) || !Array.isArray(y) || (!x.length && !y.length)) { weight -= w; continue; }
      const s = editSimilarity(x, y); sum += w * s;
      (s >= 0.6 ? shared : differs).push(`section order ${s >= 0.6 ? 'alike' : 'different'} (${x.join(' › ')} | ${y.join(' › ')})`);
    } else if (x === y) { sum += w; shared.push(say(x)); } else differs.push(`${key}: ${x} | ${y}`);
  }
  return { similarity: weight ? Number((sum / weight).toFixed(2)) : null, shared, differs };
}

// The category's stock pages, described as features a signature can be tested for. These are the
// structures an agent produces when nothing in the brief has been allowed to decide, not a list of
// banned looks: a page can share them and be right, which is why a match is reported with its features
// and the decision is the jury's. `modes` lists the project modes (project-modes.md) whose twin it is.
const MARKETING = ['brand', 'campaign', 'studio', 'luxury', 'ecommerce', 'saas-marketing', 'editorial', 'restrained', 'experimental', 'prototype', 'documentation'];
export const TEMPLATES = [
  { id: 'centred-landing', name: 'the centred landing page', modes: MARKETING, features: [
    ['hero', (v) => v === 'centred-stack', 3, 'a centred headline stack opens the page'],
    ['ctaPair', (v) => v === true, 1, 'two calls to action side by side under it'],
    ['alignment', (v) => v === 'centred', 1, 'most text is centred'],
    ['stockShare', (v) => v !== null && v >= 0.6, 3, 'most sections after the opening are stock kinds'],
    ['cardRows', (v) => v >= 2, 1, 'two or more rows of identical text cards'],
    ['surface', (v) => v === 'one-surface', 1, 'one radius and a shadow on most surfaces'],
  ] },
  { id: 'split-landing', name: 'the split-hero landing page', modes: MARKETING, features: [
    ['hero', (v) => v === 'split', 3, 'words on one side of the opening, one picture on the other'],
    ['ctaPair', (v) => v === true, 1, 'two calls to action side by side'],
    ['stockShare', (v) => v !== null && v >= 0.6, 3, 'most sections after the opening are stock kinds'],
    ['cardRows', (v) => v >= 1, 1, 'a row of identical text cards'],
    ['alignment', (v) => v !== 'multi-axis', 1, 'text starts on one or two lines only'],
  ] },
  { id: 'banner-grid', name: 'the full-bleed banner over a grid of cards', modes: ['brand', 'studio', 'luxury', 'ecommerce', 'restrained', 'editorial'], features: [
    ['hero', (v) => v === 'full-bleed-media', 2, 'a full-bleed picture with the headline on it'],
    ['sequence', (v) => v.includes('media-cards'), 2, 'a grid of identical picture cards'],
    ['stockShare', (v) => v !== null && v >= 0.5, 2, 'half or more of the sections are stock kinds'],
    ['alignment', (v) => v !== 'multi-axis', 1, 'text starts on one or two lines only'],
  ] },
  { id: 'metric-dashboard', name: 'the metric-cards dashboard', modes: ['saas-app', 'dashboard'], features: [
    ['hero', (v) => v === 'tool' || v === 'offset', 1, 'controls or a title bar first'],
    ['cardRows', (v) => v >= 1, 2, 'a row of identical metric cards'],
    ['sequence', (v) => v.includes('index'), 1, 'a table below the cards'],
    ['surface', (v) => v === 'one-surface', 1, 'one radius and a shadow on every panel'],
  ] },
];

// How closely a signature matches each template that applies to the mode, best first, with the features it shares.
export function matchTemplates(sig, mode) {
  if (!sig) return [];
  return TEMPLATES.filter((t) => !mode || t.modes.includes(mode)).map((t) => {
    let got = 0, total = 0; const matched = [];
    for (const [key, test, w, say] of t.features) { total += w; const v = sig[key]; if (v !== undefined && v !== null && v !== 'unknown' && test(v)) { got += w; matched.push(say); } }
    return { id: t.id, name: t.name, score: Number((got / total).toFixed(2)), matched, of: t.features.length };
  }).sort((a, b) => b.score - a.score);
}

// One readable line for a signature.
export function describeSignature(sig) {
  if (!sig) return 'signature: not measured';
  return `signature: opens ${sig.hero}${sig.heroMedia && sig.heroMedia !== 'none' ? ` (picture ${sig.heroMedia})` : ''}${sig.ctaPair ? ' with paired actions' : ''} · lead ${sig.lead} · ${sig.alignment} · sections ${sig.sequence.join(' › ') || 'n/a'}${sig.stockShare !== null ? ` · stock ${Math.round(sig.stockShare * 100)}%` : ''} · surface ${sig.surface} · ground ${sig.ground} · motion ${sig.motion}`;
}
