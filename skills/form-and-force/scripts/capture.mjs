// SPDX-License-Identifier: MIT
// How a page is photographed and measured. Shared by library.mjs (other people's best work) and look.mjs (the page
// being built), so both are seen the same way and can be laid side by side. No command line of its own.

import fs from 'node:fs';
import path from 'node:path';
import { sleep, dataUri, renderHtml, esc } from './browser.mjs';
import { waitSettled } from './page_probes.mjs';

// What stands on the screen now, in shares of the screen, so a layout can be rebuilt at any size: the lines of type that
// carry it, and the pictures, films and canvases. Runs in the page.
export const SCREEN = () => {
  const W = innerWidth, H = innerHeight, pc = (v, of) => Math.round((v / of) * 1000) / 10;
  const seen = (el, r) => {
    if (r.width < 4 || r.height < 4 || r.bottom <= 2 || r.top >= H - 2 || r.right <= 2 || r.left >= W - 2) return false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n); if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity < 0.1) return false; }
    return true;
  };
  const type = [], media = [];
  for (const el of document.querySelectorAll('body *')) {
    const tag = el.tagName.toLowerCase();
    if (['script', 'style', 'noscript', 'path', 'g', 'defs'].includes(tag)) continue;
    const r = el.getBoundingClientRect(); const c = getComputedStyle(el);
    const bg = /url\(/.test(c.backgroundImage);
    if (['img', 'video', 'canvas', 'svg', 'iframe'].includes(tag) || bg) {
      if (r.width * r.height > W * H * 0.004 && seen(el, r)) media.push({ what: bg ? 'background' : tag, x: pc(r.left, W), y: pc(r.top, H), w: pc(r.width, W), h: pc(r.height, H), ratio: Math.round((r.width / r.height) * 100) / 100, radius: parseFloat(c.borderRadius) || 0 });
      continue;
    }
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
    if (!own || !seen(el, r)) continue;
    const size = parseFloat(c.fontSize);
    type.push({ text: own.slice(0, 60), font: c.fontFamily.split(',')[0].replace(/["']/g, ''), size: Math.round(size), vw: pc(size, W), weight: +c.fontWeight, leading: c.lineHeight === 'normal' ? 'normal' : Math.round((parseFloat(c.lineHeight) / size) * 100) / 100, tracking: Math.round((parseFloat(c.letterSpacing) || 0) / size * 1000) / 1000, x: pc(r.left, W), y: pc(r.top, H), w: pc(r.width, W), colour: c.color });
  }
  const at = document.elementsFromPoint(W * 0.5, H * 0.5).map((e) => getComputedStyle(e).backgroundColor).find((x) => x && !/, 0\)$|transparent/.test(x));
  type.sort((a, b) => b.size - a.size); media.sort((a, b) => b.w * b.h - a.w * a.h);
  return { ground: at || 'rgb(255, 255, 255)', type: type.slice(0, 14), media: media.slice(0, 10) };
};

// Say no to cookies the way a visitor would, so that the page and not its banner is in the picture. Refuse before accepting.
const NO_BANNER = async () => {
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

// Walk down a page the way a wheel does (a smooth-scroll library, a pinned scene and a lazy picture all answer to that),
// stop `stops` times, and at each stop take a picture and the measures of what stands there.
export async function walk(page, { stops = 8, dir, name = '', quality = 80, every = null, wait = 900, banner = false } = {}) {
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
    frames.push({ n: i + 1, file, y: Math.round(await page.evaluate(() => scrollY)), ...(await page.evaluate(SCREEN).catch(() => ({ ground: null, type: [], media: [] }))) });
    if (scrolls && frames.length > 1 && frames.at(-1).y === frames.at(-2).y && frames.at(-1).y >= (await heightNow()) - vh - 4) { frames.pop(); fs.rmSync(file); break; }
  }
  return { height: total, frames };
}

// Pictures in rows, each with its number, as one JPEG an agent can open with a single Read.
export async function montage(browser, frames, out, { cols = 4, width = 480, title = '', label = (f) => String(f.n) } = {}) {
  const cells = frames.map((f) => `<figure style="margin:0;width:${width}px"><figcaption style="font:600 13px system-ui;color:#fff;padding:3px 0">${esc(label(f))}</figcaption><img style="display:block;width:${width}px" src="${dataUri(f.file)}"></figure>`);
  const html = `<body style="margin:0;padding:8px;background:#6d6d6d;display:inline-block">${title ? `<h1 style="font:600 15px system-ui;color:#fff;margin:0 0 6px">${esc(title)}</h1>` : ''}<div style="display:grid;grid-template-columns:repeat(${Math.min(cols, cells.length)},${width}px);gap:8px;align-items:start">${cells.join('')}</div>`;
  return renderHtml(browser, html, out, { quality: 78 });
}
