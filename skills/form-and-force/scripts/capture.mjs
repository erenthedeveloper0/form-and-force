// SPDX-License-Identifier: MIT
// How a page is photographed and measured. Shared by library.mjs (other people's best work) and look.mjs (the page
// being built), so both are seen the same way and can be laid side by side. No command line of its own.

import fs from 'node:fs';
import path from 'node:path';
import { sleep, dataUri, renderHtml, esc } from './browser.mjs';
import { waitSettled } from './page_probes.mjs';
import { COVERED } from './details.mjs';

// Installed before the page loads: remembers which canvases are flat, because only of those one may ask later whether anything
// is drawn on them (a WebGL canvas looks empty between two frames, and asking an unused one for a context would claim it).
export const FLAT = () => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...more) { const c = get.call(this, kind, ...more); if (kind === '2d' && c) this.__flat = true; return c; }; };

// What stands on the screen now, in shares of the screen, so a layout can be rebuilt at any size: the lines of type that
// carry it, and the pictures, films and canvases. Runs in the page.
export const SCREEN = () => {
  const W = innerWidth, H = innerHeight, pc = (v, of) => Math.round((v / of) * 1000) / 10;
  const seen = (el, r) => {
    if (r.width < 4 || r.height < 4 || r.bottom <= 2 || r.top >= H - 2 || r.right <= 2 || r.left >= W - 2) return false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n); if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity < 0.1) return false; }
    return true;
  };
  // A canvas kept ready for sparks or crumbs, with nothing on it, is no picture.
  const blank = (el) => { if (!el.__flat || !el.width || !el.height) return false; const c = document.createElement('canvas'), n = 24; c.width = c.height = n; const x = c.getContext('2d'); try { x.drawImage(el, 0, 0, n, n); return x.getImageData(0, 0, n, n).data.every((v, k) => k % 4 !== 3 || v < 6); } catch { return false; } };
  const type = [], media = [];
  for (const el of document.querySelectorAll('body *')) {
    const tag = el.tagName.toLowerCase();
    if (['script', 'style', 'noscript', 'path', 'g', 'defs'].includes(tag)) continue;
    const r = el.getBoundingClientRect(); const c = getComputedStyle(el);
    // Paper, linen, grain: a tile laid under everything is the ground the page stands on, and no picture.
    const tiled = /url\(/.test(c.backgroundImage) && !/no-repeat/.test(c.backgroundRepeat) && !/cover|contain|100%/.test(c.backgroundSize), bg = /url\(/.test(c.backgroundImage) && !tiled;
    if (['img', 'video', 'canvas', 'svg', 'iframe'].includes(tag) || bg) {
      if (r.width * r.height > W * H * 0.004 && seen(el, r) && !(tag === 'canvas' && blank(el))) media.push({ what: bg ? 'background' : tag, x: pc(r.left, W), y: pc(r.top, H), w: pc(r.width, W), h: pc(r.height, H), ratio: Math.round((r.width / r.height) * 100) / 100, radius: parseFloat(c.borderRadius) || 0 });
      continue;
    }
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
    if (!own || !seen(el, r)) continue;
    const size = parseFloat(c.fontSize);
    type.push({ text: own.slice(0, 60), font: c.fontFamily.split(',')[0].replace(/["']/g, ''), size: Math.round(size), vw: pc(size, W), weight: +c.fontWeight, leading: c.lineHeight === 'normal' ? 'normal' : Math.round((parseFloat(c.lineHeight) / size) * 100) / 100, tracking: Math.round((parseFloat(c.letterSpacing) || 0) / size * 1000) / 1000, x: pc(r.left, W), y: pc(r.top, H), w: pc(r.width, W), align: c.textAlign, colour: c.color });
  }
  const at = document.elementsFromPoint(W * 0.5, H * 0.5).map((e) => getComputedStyle(e).backgroundColor).find((x) => x && !/, 0\)$|transparent/.test(x));
  type.sort((a, b) => b.size - a.size); media.sort((a, b) => b.w * b.h - a.w * a.h);
  return { ground: at || 'rgb(255, 255, 255)', type: type.slice(0, 14), media: media.slice(0, 10) };
};

// Say no to cookies the way a visitor would, so that the page and not its banner is in the picture. Refuse before accepting.
export const NO_BANNER = async () => {
  const words = [/^(reject|decline|refuse|deny)( all| cookies| optional.*| non.*)?$/i, /^(only |use )?(necessary|essential)( cookies)?( only)?$/i, /^(no,? thanks|i decline|disagree|continue without.*)$/i, /^(accept|allow|agree|got it|ok(ay)?|i agree|understood|close)( all)?( cookies)?$/i];
  const all = [...document.querySelectorAll('button,a,[role=button]')].filter((b) => b.offsetParent !== null || getComputedStyle(b).position === 'fixed');
  for (const w of words) for (const b of all) {
    const t = (b.innerText || b.getAttribute('aria-label') || '').trim();
    if (t.length > 32 || !w.test(t)) continue;
    let near = b; for (let i = 0; i < 6 && near.parentElement; i++) near = near.parentElement;
    if (/cookie|consent|privacy|tracking/i.test(near.innerText || '')) { b.click(); return t; }
  }
  return null;
};

// A phone zooms out to fit whatever sticks out of the page, and it may stick out only for a moment on the way down: a
// shadow, a thrown card, a line that grew. { w, by } when the page has become wider than the screen, else null.
export const GROWN = (vw) => {
  if (innerWidth <= vw + 1) return null;
  let far = null, most = 0;
  for (const e of document.body.querySelectorAll('*')) {
    const r = e.getBoundingClientRect(); if (!r.width || r.right <= Math.max(most, vw + 1)) continue;
    let held = false; for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).overflowX !== 'visible') { held = true; break; }
    if (!held) { most = r.right; far = e; }
  }
  return { w: Math.round(innerWidth), by: far ? far.tagName.toLowerCase() + (far.id ? `#${far.id}` : typeof far.className === 'string' && far.className ? `.${far.className.trim().split(/\s+/)[0]}` : far.parentElement?.className ? ` in .${String(far.parentElement.className).trim().split(/\s+/)[0]}` : '') : '' };
};

// The lines of text on this screen with their colour, to be held against the pixels they stand on. Runs in the page.
export const INK = () => {
  const out = [], pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const px = (s) => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = s; pen.fillRect(0, 0, 1, 1); const d = pen.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), box = document.createRange();
  for (let n; (n = walk.nextNode()) && out.length < 160;) {
    const e = n.parentElement, t = n.data.replace(/\s+/g, ' ').trim(); if (t.length < 2 || e.closest('script,style,noscript,[aria-hidden=true],select')) continue;
    box.selectNodeContents(n); const rs = [...box.getClientRects()].filter((r) => r.width > 14 && r.height > 7 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth); if (!rs.length) continue;
    const c = getComputedStyle(e), fg = px(c.webkitTextFillColor || c.color); let a = fg[3], blend = false; for (let k = e; k; k = k.parentElement) { const s = getComputedStyle(k); if (s.visibility === 'hidden') a = 0; a *= +s.opacity; blend ||= s.mixBlendMode !== 'normal' || s.filter !== 'none'; } if (a < 0.6 || blend) continue;   // on its way in, or drawn by other means
    // Seen along its whole length, or not judged: what a wipe, a mask or the next section cuts just now is on its way.
    const through = c.pointerEvents === 'none', seen = (r) => [0.1, 0.5, 0.9].every((k) => { const top = document.elementFromPoint(r.left + r.width * k, r.top + r.height / 2); return !top || top === e || e.contains(top) || (through && top.contains(e)); });
    for (const r of rs.slice(0, 6)) { if (!seen(r)) continue; out.push({ t: t.slice(0, 34), fg: fg.slice(0, 3), a, size: parseFloat(c.fontSize), x: r.left, y: r.top, w: r.width, h: r.height }); }
  }
  return out;
};
// Which of those lines cannot be read where they stand, whatever they stand on: a picture, a film, a drawing that moves.
export async function unreadable(browser, frames) {
  const page = await browser.newPage(), out = [];
  try {
    for (const f of frames.filter((x) => x.ink?.length)) out.push(...(await page.evaluate(async ({ src, ink, n }) => {
      const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
      const lum = (p) => { const [r, g, b] = p.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, bad = [];
      for (const l of ink) {
        const parts = Math.max(1, Math.round(l.w / Math.max(40, l.size * 1.6))), ks = [];
        for (let i = 0; i < parts; i++) {
          const X = Math.round(l.x + (l.w * i) / parts), Y = Math.round(l.y), W = Math.min(c.width - X, Math.ceil(l.w / parts)), H = Math.min(c.height - Y, Math.round(l.h)); if (W < 4 || H < 4) continue;
          // Of the pixels in a piece of the line the letters are the nearest to their own colour; the ground is what is further off.
          const d = x.getImageData(X, Y, W, H).data, all = []; for (let p = 0; p < d.length; p += 12) { const q = [d[p], d[p + 1], d[p + 2]]; all.push([Math.abs(q[0] - l.fg[0]) + Math.abs(q[1] - l.fg[1]) + Math.abs(q[2] - l.fg[2]), q]); }
          all.sort((a, b) => a[0] - b[0]); const bg = all[Math.floor(all.length * 0.66)][1], ink2 = l.fg.map((v, k) => v * l.a + bg[k] * (1 - l.a)), [a, b] = [lum(ink2), lum(bg)].sort((p, q) => q - p); ks.push((a + 0.05) / (b + 0.05));
        }
        if (!ks.length) continue; ks.sort((a, b) => a - b); const k = ks[Math.floor(ks.length * 0.3)]; if (k < (l.size >= 24 ? 1.9 : 2.8)) bad.push({ t: l.t, k: Math.round(k * 10) / 10, n });
      }
      return bad;
    }, { src: dataUri(f.file), ink: f.ink, n: f.n })));
  } finally { await page.close(); }
  return out;
}

// Every screen as a stamp of 32 x 20 points: what is left of it when it is seen from across the room.
export async function stamps(browser, frames) {
  const page = await browser.newPage(), out = [];
  try {
    for (const f of frames) out.push(await page.evaluate(async (src) => {
      const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = 32; c.height = 20; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high';
      x.drawImage(im, 0, 0, 32, 20); return [...x.getImageData(0, 0, 32, 20).data].filter((v, i) => i % 4 < 3);
    }, dataUri(f.file)));
  } finally { await page.close(); }
  return out;
}

// Walk down a page the way a wheel does (a smooth-scroll library, a pinned scene and a lazy picture all answer to that),
// stop `stops` times, and at each stop take a picture and the measures of what stands there.
export async function walk(page, { stops = 8, dir, name = '', quality = 80, every = null, wait = 900, banner = false, ink = false } = {}) {
  fs.mkdirSync(dir, { recursive: true });
  const { height: vh, width: vw } = page.viewportSize();
  if (banner) { await page.evaluate(NO_BANNER).catch(() => null); await sleep(700); }
  await page.mouse.move(vw / 2, vh * 0.6);
  const heightNow = () => page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body?.scrollHeight || 0));
  const total = await heightNow();
  const scrolls = total > vh * 1.1;
  const n = every ? Math.min(stops, Math.max(1, Math.ceil((total - vh) / (vh * every)) + 1)) : stops;
  const step = scrolls ? Math.max(vh * 0.6, (total - vh) / Math.max(1, n - 1)) : vh;   // a page without a height may answer the wheel by itself
  const frames = [];
  for (let i = 0; i < n; i++) {
    if (i) {
      for (let k = 0; k < 8; k++) { await page.mouse.wheel(0, step / 8); await sleep(35); }
      await sleep(wait); await waitSettled(page, 1200);
    }
    const file = path.join(dir, `${name}${String(i + 1).padStart(2, '0')}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality, scale: 'css', timeout: 15000 });
    frames.push({ n: i + 1, file, ink: ink ? await page.evaluate(INK).catch(() => []) : null, covered: ink ? await page.evaluate(COVERED).catch(() => []) : [], y: Math.round(await page.evaluate(() => scrollY)), grown: await page.evaluate(GROWN, vw).catch(() => null), ...(await page.evaluate(SCREEN).catch(() => ({ ground: null, type: [], media: [] }))) });
    if (scrolls && frames.length > 1 && frames.at(-1).y === frames.at(-2).y && frames.at(-1).y >= (await heightNow()) - vh - 4) { frames.pop(); fs.rmSync(file); break; }
  }
  return { height: total, frames };
}

// Pictures in rows, each with its number, as one JPEG an agent can open with a single Read.
export async function montage(browser, frames, out, { cols = 4, width = 480, title = '', label = (f) => String(f.n) } = {}) {
  const cells = frames.map((f) => `<figure style="margin:0;width:${width}px"><figcaption style="font:600 13px system-ui;color:#fff;padding:3px 0">${esc(label(f))}</figcaption><img style="display:block;width:${width}px${f.none ? ';visibility:hidden' : ''}" src="${dataUri(f.file)}"></figure>`);
  const html = `<body style="margin:0;padding:8px;background:#6d6d6d;display:inline-block">${title ? `<h1 style="font:600 15px system-ui;color:#fff;margin:0 0 6px">${esc(title)}</h1>` : ''}<div style="display:grid;grid-template-columns:repeat(${Math.min(cols, cells.length)},${width}px);gap:8px;align-items:start">${cells.join('')}</div>`;
  return renderHtml(browser, html, out, { quality: 78 });
}
