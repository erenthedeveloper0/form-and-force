// SPDX-License-Identifier: MIT
// Words that cannot be read because of what they stand on: other words, or a picture. These run in the page (Playwright's
// evaluate); audit_page.mjs calls them. A library: it has no command of its own.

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
    if (!visible || (el.checkVisibility && !el.checkVisibility())) continue;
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

// Words standing on a picture, in the current viewport: their lines, colour and size. Whether they can be
// read is a matter of pixels, so audit_page.mjs photographs the screen again with the text switched off
// (TEXT_OFF) and READ_OVER_PICTURE measures what lies behind each line.
export const TEXT_OVER_PICTURE = () => {
  const vw = innerWidth, vh = innerHeight, out = [];
  const tag = (el) => { let s = el.tagName.toLowerCase(); if (el.id) return s + '#' + el.id; const c = (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/).filter(Boolean)[0]; return c ? s + '.' + c : s; };
  // A drawing counts as well: a field, a band or a thick stroke of an inline SVG can stand behind a word or over it.
  const pics = [...document.querySelectorAll('img,video,canvas,picture,svg:not(svg svg)'), ...[...document.querySelectorAll('section,div,header,figure,a')].slice(0, 2500).filter((e) => /url\(/.test(getComputedStyle(e).backgroundImage))]
    .map((e) => e.getBoundingClientRect()).filter((q) => q.width * q.height >= vw * vh * 0.03 && q.bottom > 0 && q.top < vh);
  if (!pics.length) return out;
  // What a clip-path leaves of an element, as a box: words that are cut away stand on nothing. A shape other than an inset or a polygon counts as whole.
  const left = (e) => {
    const cut = getComputedStyle(e).clipPath, q = e.getBoundingClientRect(), at = (v, of) => (/%$/.test(v) ? (parseFloat(v) / 100) * of : parseFloat(v)); let m;
    if ((m = /^inset\(([^)]*?)(?:\s+round\b[^)]*)?\)/.exec(cut))) { const [t, r = t, b = t, l = r] = m[1].trim().split(/\s+/); return [q.left + at(l, q.width), q.top + at(t, q.height), q.right - at(r, q.width), q.bottom - at(b, q.height)]; }
    if ((m = /^polygon\((?:\w+\s*,\s*)?([^)]*)\)/.exec(cut))) { const p = m[1].split(',').map((s) => s.trim().split(/\s+/)), x = p.map((s) => q.left + at(s[0], q.width)), y = p.map((s) => q.top + at(s[1], q.height)); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; }
    return null;
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let node;
  while ((node = walker.nextNode()) && out.length < 60) {
    const text = node.textContent.replace(/\s+/g, ' ').trim(), el = node.parentElement;
    if (text.length < 2 || !el || el.closest('svg,script,style,noscript,template,select,option,[aria-hidden="true"]')) continue;
    if (el.checkVisibility && !el.checkVisibility()) continue;      // a closed <details> keeps its boxes and shows nothing
    const cuts = []; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const c = left(e); if (c && c.every(Number.isFinite)) cuts.push(c); }
    let ok = true; for (let e = el; e && e.nodeType === 1 && ok; e = e.parentElement) { const c = getComputedStyle(e); if (c.visibility === 'hidden' || c.display === 'none' || Number(c.opacity) < 0.85 || c.mixBlendMode !== 'normal' || /text/.test(c.webkitBackgroundClip || '')) ok = false; }
    if (!ok) continue;
    const cs = getComputedStyle(el), m = cs.color.match(/rgba?\(([^)]+)\)/); if (!m) continue;
    const c = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); if (c.length > 3 && c[3] < 0.6) continue;
    const size = parseFloat(cs.fontSize), large = size >= 24 || (Number(cs.fontWeight) >= 700 && size >= 18.66);
    const range = document.createRange(); range.selectNodeContents(node);
    for (const q of range.getClientRects()) {
      const l = Math.max(0, q.left, ...cuts.map((c) => c[0])), t = Math.max(0, q.top + q.height * 0.15, ...cuts.map((c) => c[1])), r = Math.min(vw, q.right, ...cuts.map((c) => c[2])), b = Math.min(vh, q.bottom - q.height * 0.15, ...cuts.map((c) => c[3]));
      if (r - l < 12 || b - t < 5) continue;
      if (!pics.some((p) => (Math.min(p.right, r) - Math.max(p.left, l)) * (Math.min(p.bottom, b) - Math.max(p.top, t)) > (r - l) * (b - t) * 0.25 && p.right > l && p.bottom > t)) continue;
      out.push({ x: l / vw, y: t / vh, w: (r - l) / vw, h: (b - t) / vh, rgb: c.slice(0, 3), need: large ? 3 : 4.5, say: `${tag(el)} "${text.slice(0, 28)}"` });
    }
  }
  return out;
};
export const TEXT_OFF = (off) => {
  const id = 'ff-text-off'; document.getElementById(id)?.remove();
  // Only the words go. A drawing that takes its colour from the text around it (currentColor) keeps the one it had.
  const drawings = [...document.querySelectorAll('svg:not(svg svg)')];
  for (const e of drawings) if (!off && e.dataset.ffColour !== undefined) { e.style.removeProperty('color'); if (e.dataset.ffColour) e.style.setProperty('color', e.dataset.ffColour); delete e.dataset.ffColour; }
  if (off) for (const c of drawings.map((e) => [e, getComputedStyle(e).color])) { c[0].dataset.ffColour = c[0].style.getPropertyValue('color'); c[0].style.setProperty('color', c[1], 'important'); }
  if (off) { const st = document.createElement('style'); st.id = id; st.textContent = ':not(svg *),:not(svg *)::before,:not(svg *)::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important;transition:none!important}'; document.head.append(st); }
};
// Each item is one screen: with and without its text. A line fails when the text was really there (the two
// pictures differ) and a third or more of the pixels behind it are too close to its colour.
export const READ_OVER_PICTURE = async (screens) => {
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const read = async (uri) => { const img = new Image(); img.src = uri; await img.decode(); const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); return { g, W: c.width, H: c.height }; };
  const bad = new Map();
  for (const s of screens) {
    const on = await read(s.on), off = await read(s.off);
    for (const l of s.lines) {
      const x = Math.floor(l.x * off.W), y = Math.floor(l.y * off.H), w = Math.max(1, Math.floor(l.w * off.W)), h = Math.max(1, Math.floor(l.h * off.H));
      const a = off.g.getImageData(x, y, w, h).data, b = on.g.getImageData(x, y, w, h).data, L = lum(...l.rgb);
      let low = 0, changed = 0, n = 0; const step = Math.max(1, Math.round(Math.sqrt((w * h) / 2500)));
      for (let j = 0; j < h; j += step) for (let i = 0; i < w; i += step) {
        const k = (j * w + i) * 4, P = lum(a[k], a[k + 1], a[k + 2]); n++;
        if ((Math.max(L, P) + 0.05) / (Math.min(L, P) + 0.05) < l.need) low++;
        if (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]) > 40) changed++;
      }
      if (changed / n < 0.03 && low / n < 0.6) continue;                      // covered by something, or not drawn
      if (low / n >= 0.34) { const was = bad.get(l.say); if (!was || was < low / n) bad.set(l.say, low / n); }
    }
  }
  return [...bad].sort((p, q) => q[1] - p[1]).slice(0, 8).map(([say, share]) => `${say} (${Math.round(share * 100)}% of what is behind it is too close)`);
};
