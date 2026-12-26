// SPDX-License-Identifier: MIT
// How a movement is seen: as a row of pictures taken while it happens. Shared by library.mjs (how a live site opens and
// scrolls) and kit.mjs (what a part does before it is taken). No command line of its own; for one designed moment of the
// page being built, in slow motion and with its curves, there is motion_strip.mjs.
//
// Every frame is a picture taken at a real moment, so a sheet shows order, overlap and rests. It does not show an easing
// curve, and a picture takes its own time (30 to 80 ms), so the times under the frames are the times it was taken.

import fs from 'node:fs';
import path from 'node:path';
import { sleep } from './browser.mjs';
import { montage } from './capture.mjs';

const shot = async (page, dir, name, frames, label, clip) => {
  const file = path.join(dir, `${name}-${String(frames.length + 1).padStart(2, '0')}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 66, scale: 'css', timeout: 15000, ...(clip ? { clip } : {}) });
  frames.push({ n: label, file });
};

// From now on: nothing is touched, the page moves by itself. Right after navigation this is the opening.
export async function filmTime(page, { dir, name = 'time', frames = 12, gap = 420, clip = null }) {
  const out = [], t0 = Date.now();
  for (let i = 0; i < frames; i++) {
    const due = t0 + i * gap - Date.now(); if (due > 0) await sleep(due);
    await shot(page, dir, name, out, `${((Date.now() - t0) / 1000).toFixed(1)} s`, clip).catch(() => null);   // nothing painted yet
  }
  return out;
}

// Down the page the way a wheel does, half a screen between pictures, and taken while it is still moving.
export async function filmScroll(page, { dir, name = 'scroll', frames = 16, by = 0.5, from = null, to = null, clip = null }) {
  const out = [], vh = page.viewportSize().height;
  if (from !== null) { await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), from); await sleep(700); }
  const step = to !== null ? (to - (from || 0)) / Math.max(1, frames - 1) : vh * by;
  let last = -1, stuck = 0;
  for (let i = 0; i < frames; i++) {
    if (i) { for (let k = 0; k < 5; k++) { await page.mouse.wheel(0, step / 5); await sleep(28); } await sleep(170); }
    const y = Math.round(await page.evaluate(() => scrollY));
    stuck = y === last ? stuck + 1 : 0; last = y;
    if (stuck > 3 && y > 0) break;                       // the end of the page; a page that never scrolls answers the wheel itself
    await shot(page, dir, name, out, `y ${y}`, clip);
  }
  return out;
}

// A hand crossing a box from corner to corner and resting at its end; with drag, it holds and lets go on the way.
export async function filmHand(page, box, { dir, name = 'hand', frames = 10, drag = false, clip = null }) {
  const out = [], at = (k) => [box.x + box.width * (0.16 + 0.68 * (drag ? 1 - k : k)), box.y + box.height * (drag ? 0.56 - 0.12 * Math.sin(k * Math.PI) : 0.22 + 0.56 * k)];
  await page.mouse.move(...at(0)); await sleep(120);
  if (drag) await page.mouse.down();
  const moving = Math.max(2, frames - 3);
  for (let i = 0; i < frames; i++) {
    if (i && i < moving) for (let k = 1; k <= 4; k++) { await page.mouse.move(...at((i - 1 + k / 4) / (moving - 1))); await sleep(16); }
    else if (i === moving && drag) await page.mouse.up();
    if (i >= moving) await sleep(230);
    await shot(page, dir, name, out, i < moving ? (drag ? 'held' : 'hand') : 'after', clip);
  }
  return out;
}

// Several strips as one picture an agent opens with one Read: each strip begins a new row.
export async function sheet(browser, strips, out, { title = '', cols = 6, width = 300 } = {}) {
  const cells = [];
  for (const s of strips) {
    while (cells.length % cols) cells.push(null);
    s.frames.forEach((f, i) => cells.push({ ...f, n: i ? f.n : [s.label, f.n].filter(Boolean).join(': ') }));
  }
  const blank = cells.find(Boolean); if (!blank) return null;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  return montage(browser, cells.map((c) => c || { ...blank, n: '', none: true }), out, { cols, width, title });
}
