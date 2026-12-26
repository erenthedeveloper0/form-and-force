// SPDX-License-Identifier: MIT
// What is nearly right. Two edges four pixels apart, a headline whose first letter stands in from the text below it, one word
// alone on the last line: nobody names them, and everybody sees that the page was not finished. look.mjs prints them. Each is
// measured, and each may be meant. A library: it has no command of its own.

// Runs in the page, once everything has come in. Returns lines to print, the clearest first.
export const DETAILS = (at = null) => {
  const W = document.documentElement.clientWidth, out = [], pen = document.createElement('canvas').getContext('2d');
  const say = (t) => `"${t.replace(/\s+/g, ' ').trim().slice(0, 26)}"`;
  const lines = [], walk = document.createTreeWalker((at && document.querySelector(at)) || document.body, NodeFilter.SHOW_TEXT), seen = new Set(), range = document.createRange();
  for (let n; (n = walk.nextNode()) && seen.size < 400;) {
    const e = n.parentElement; if (!e || !n.data.trim() || e.closest('script,style,noscript,svg,select,option,textarea,[aria-hidden=true],template')) continue;
    let host = e; while (getComputedStyle(host).display.startsWith('inline') && host.parentElement && !/flex|grid/.test(getComputedStyle(host.parentElement).display)) host = host.parentElement;
    if (seen.has(host)) continue; seen.add(host);
    const c = getComputedStyle(host); if (c.visibility === 'hidden' || +c.opacity < 0.1 || c.writingMode !== 'horizontal-tb') continue;
    let turned = false, fixed = false, faint = false; for (let k = host; k && k !== document.body; k = k.parentElement) { const s = getComputedStyle(k); if ((s.transform !== 'none' && !/^matrix\(1, 0, 0, 1,/.test(s.transform)) || s.rotate !== 'none') turned = true; if (s.position === 'fixed') fixed = true; if (s.display === 'none' || +s.opacity < 0.1) faint = true; }
    if (turned || faint) continue;
    range.selectNodeContents(host); const rows = []; for (const r of [...range.getClientRects()].filter((r) => r.width > 2 && r.height > 5).sort((a, b) => a.top - b.top || a.left - b.left)) { const l = rows.at(-1); if (l && Math.abs((r.top + r.bottom) / 2 - (l.top + l.bottom) / 2) < Math.min(r.height, l.bottom - l.top) * 0.5) { l.left = Math.min(l.left, r.left); l.right = Math.max(l.right, r.right); l.top = Math.min(l.top, r.top); l.bottom = Math.max(l.bottom, r.bottom); } else rows.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom }); }
    if (!rows.length || rows[0].right < 4 || rows[0].left > W - 4) continue;
    const size = parseFloat(c.fontSize); pen.font = `${c.fontStyle} ${c.fontWeight} ${size}px ${c.fontFamily}`; if ('fontStretch' in pen) try { pen.fontStretch = { '75%': 'condensed', '62.5%': 'extra-condensed', '125%': 'expanded' }[c.fontStretch] || 'normal'; } catch { /* the plain width */ }
    const text = host.innerText.replace(/\s+/g, ' ').trim(); if (!text) continue;
    const first = c.textTransform === 'uppercase' ? text[0].toUpperCase() : text[0], m = pen.measureText(first), cap = pen.measureText('H').actualBoundingBoxAscent, f = pen.measureText('Hg');
    const start = /^(start|left|justify|-webkit-auto)$/.test(c.textAlign) && c.direction === 'ltr', mid = (rows[0].top + rows[0].bottom) / 2, base = mid + (f.fontBoundingBoxAscent - f.fontBoundingBoxDescent) / 2;
    let panel = host; for (; panel && panel !== document.body; panel = panel.parentElement) { const s = getComputedStyle(panel); if ((!/, 0\)$|transparent/.test(s.backgroundColor) || s.backgroundImage !== 'none' || parseFloat(s.borderLeftWidth) > 0) && parseFloat(s.paddingLeft) + parseFloat(s.borderLeftWidth) > 0 || /absolute/.test(s.position)) break; }   // a box of its own has edges of its own
    lines.push({ panel, host, text, size, rows, start, fixed, left: rows[0].left, right: Math.max(...rows.map((r) => r.right)), top: rows[0].top + scrollY, bottom: rows.at(-1).bottom + scrollY, ink: rows[0].left - m.actualBoundingBoxLeft, base: base + scrollY, cap: base - cap + scrollY, leading: parseFloat(c.lineHeight) / size, block: host.closest('section,header,footer,article,[data-ff]') || (host.closest('main > *') !== host && host.closest('main > *')) || document.body });
  }
  const still = lines.filter((l) => !l.fixed && l.right > 0 && l.left < W);
  // 1. Edges that nearly agree: neighbours in one section that begin 2 to 12 px apart. A large line that was pulled out by eye agrees.
  const eye = (l) => l.ink;
  const near = []; for (let i = 0; i < still.length; i++) for (let j = i + 1; j < still.length; j++) { const a = still[i], b = still[j], d = Math.min(Math.abs(a.left - b.left), Math.abs(eye(a) - eye(b))); if (!a.start || !b.start || a.block !== b.block || a.panel !== b.panel || d < 2 || d > 12 || Math.min(Math.abs(a.bottom - b.top), Math.abs(b.bottom - a.top)) > innerHeight * 0.5 || a.host.contains(b.host) || b.host.contains(a.host) || a.host.closest('button,input,label,li') || b.host.closest('button,input,label,li')) continue; near.push(`${say(a.text)} begins at ${Math.round(a.left)} px, ${say(b.text)} at ${Math.round(b.left)}`); }
  if (near.length) out.push(`left edges that nearly agree: ${near.slice(0, 2).join('; ')}${near.length > 2 ? ` (and ${near.length - 2} more)` : ''}. One edge, or clearly two`);
  // 2. Large type whose box is aligned and whose letters are not. Small letters carry a little white as well: letter is held against letter.
  const optical = []; for (const a of still) { if (!a.start || a.size < 64) continue; const b = still.find((x) => x !== a && x.start && x.size < a.size * 0.5 && x.block === a.block && Math.abs(x.left - a.left) < 1.5 && a.ink - x.ink >= 4 && Math.min(Math.abs(x.top - a.bottom), Math.abs(a.top - x.bottom)) < innerHeight * 0.6); if (b) optical.push(`${say(a.text)} (${Math.round(a.size)} px) stands ${Math.round(a.ink - b.ink)} px in from ${say(b.text)}: pull it out by ${((b.ink - a.ink) / a.size).toFixed(3)}em`); }
  if (optical.length) out.push(`boxes align, letters do not: ${optical.slice(0, 2).join('; ')}`);
  // 3. Side by side, and nearly at one height.
  const level = []; for (let i = 0; i < still.length; i++) for (let j = 0; j < still.length; j++) { const a = still[i], b = still[j]; if (i === j || a.size < b.size || (a.size === b.size && i > j) || a.block !== b.block || !(a.right < b.left - 16 || b.right < a.left - 16) || a.host.closest('nav,button,li') || b.host.closest('nav,button,li')) continue; const d = [Math.abs(a.base - b.base), Math.abs(a.cap - b.cap), Math.abs(a.rows.at(-1).bottom - b.rows.at(-1).bottom)], m = Math.min(...d); if (m >= 3 && m <= 11 && Math.max(d[0], d[1]) < a.size * 1.2) level.push(`${say(a.text)} and ${say(b.text)} miss each other by ${Math.round(m)} px`); }
  if (level.length) out.push(`side by side, nearly on one line: ${level.slice(0, 2).join('; ')}${level.length > 2 ? ` (and ${level.length - 2} more)` : ''}. Share a baseline or a cap height, or stand clearly apart`);
  // 4. One word alone on the last line.
  const alone = lines.filter((l) => l.rows.length > 1 && l.text.split(' ').length > 3 && l.rows.at(-1).right - l.rows.at(-1).left < (Math.max(...l.rows.map((r) => r.right - r.left))) * (l.size >= 28 ? 0.24 : 0.14));
  if (alone.length) out.push(`a last line of one short word: ${alone.sort((a, b) => b.size - a.size).slice(0, 3).map((l) => say(l.text)).join(', ')}${alone.length > 3 ? ` (and ${alone.length - 3} more)` : ''}. Break by sense, or text-wrap: balance for headlines and pretty for text`);
  // 5. Measure and leading.
  const measure = (l) => { const w = l.rows.map((r) => r.right - r.left); return l.text.length / (w.reduce((a, b) => a + b, 0) / Math.max(...w)); };
  const wide = lines.filter((l) => l.size < 28 && l.rows.length > 1 && measure(l) > 82); if (wide.length) out.push(`${wide.length} text(s) with more than 80 letters to a line: ${wide.slice(0, 2).map((l) => `${say(l.text)} ${Math.round(measure(l))}`).join(', ')}`);
  const loose = lines.filter((l) => l.size >= 56 && l.rows.length > 1 && l.leading > 1.18); if (loose.length) out.push(`large lines far apart: ${loose.slice(0, 2).map((l) => `${say(l.text)} ${Math.round(l.size)} px at ${l.leading.toFixed(2)}`).join(', ')}`);
  // 6. Sizes nobody can tell apart.
  const sizes = [...new Set(lines.map((l) => Math.round(l.size * 2) / 2))].filter((s) => s >= 13).sort((a, b) => a - b), twins = sizes.slice(1).map((s, i) => [sizes[i], s]).filter(([a, b]) => b / a < 1.09); if (twins.length) out.push(`sizes of type that nearly agree: ${twins.slice(0, 3).map((t) => t.join(' and ')).join(', ')} px. One of each pair`);
  return out;
};

// Words under a panel that stays on the screen (a plan, a button, a badge): named by the screens on which it covers some. Runs
// in the page at each stop; a bar across the whole width is passed under by design.
export const COVERED = () => {
  const hit = new Set(), walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange(), panels = [...document.body.querySelectorAll('*')].filter((e) => { const c = getComputedStyle(e); if (c.position !== 'fixed' || c.visibility === 'hidden' || +c.opacity < 0.5 || c.pointerEvents === 'none') return false; const r = e.getBoundingClientRect(); return r.width * r.height > 1500 && r.width < innerWidth * 0.7 && r.height < innerHeight * 0.7 && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight; });
  if (!panels.length) return [];
  for (let n; (n = walk.nextNode());) { if (n.data.trim().length < 3 || panels.some((p) => p.contains(n))) continue; range.selectNodeContents(n); for (const r of range.getClientRects()) for (const p of panels) { const q = p.getBoundingClientRect(), x = Math.min(r.right, q.right) - Math.max(r.left, q.left), y = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top); if (x > 12 && y > r.height * 0.4) { const top = document.elementFromPoint(Math.max(r.left, q.left) + x / 2, Math.max(r.top, q.top) + y / 2); if (top && p.contains(top)) hit.add(p.id ? `#${p.id}` : typeof p.className === 'string' && p.className ? `.${p.className.trim().split(/\s+/)[0]}` : p.tagName.toLowerCase()); } } }
  return [...hit];
};
