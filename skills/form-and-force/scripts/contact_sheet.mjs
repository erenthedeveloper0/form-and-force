#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Compose screenshots into one labelled contact sheet so a whole responsive /
// scroll sequence can be critiqued in a single image.
//
// Usage: node contact_sheet.mjs <dir-with-jpg-or-png> [--out sheet.jpg] [--height 300]
// Groups files by their leading viewport label (e.g. "390-01-scroll.jpg" → row "390").
// Uses Playwright the same way audit_page.mjs does (FF_PLAYWRIGHT_DIR / FF_CHROMIUM_PATH).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';
import { optionError } from './input.mjs';

export async function makeSheet(browser, files, outFile, title = '', rowHeight = 300) {
  const rows = new Map();
  for (const f of files.filter((x) => /\.(jpe?g|png)$/i.test(x) && !/sheet\.jpg$/.test(x)).sort()) {
    const key = path.basename(f).split('-')[0];
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push(f);
  }
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cells = [...rows.entries()].map(([key, list]) => `
    <div class="row"><div class="lab">${esc(key)}</div>${list.map((f) => {
      const b64 = fs.readFileSync(f).toString('base64');
      const mime = /png$/i.test(f) ? 'image/png' : 'image/jpeg';
      return `<figure><img src="data:${mime};base64,${b64}"><figcaption>${esc(path.basename(f).replace(/\.\w+$/, ''))}</figcaption></figure>`;
    }).join('')}</div>`).join('');
  const html = `<!doctype html><meta charset="utf-8"><style>
    body{margin:0;background:#1b1b1b;color:#ddd;font:12px/1.3 ui-monospace,Menlo,monospace;padding:10px;display:inline-block}
    h1{font-size:13px;margin:0 0 8px;font-weight:600}
    .row{display:flex;flex-wrap:wrap;max-width:3960px;gap:8px;align-items:flex-start;margin-bottom:10px} /* wider than the 4000 px window, the picture would repeat itself */
    .lab{writing-mode:vertical-rl;transform:rotate(180deg);color:#999;padding:4px}
    figure{margin:0} img{height:${rowHeight}px;display:block;outline:1px solid #333}
    figcaption{color:#888;margin-top:3px}</style><h1>${esc(title)}</h1>${cells}`;
  const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  const box = await page.evaluate(() => ({ w: Math.ceil(document.body.getBoundingClientRect().width), h: Math.ceil(document.body.getBoundingClientRect().height) }));
  await page.setViewportSize({ width: Math.min(box.w, 4000), height: Math.min(box.h, 4000) });
  await page.screenshot({ path: outFile, type: 'jpeg', quality: 70, fullPage: true });
  await page.close();
  return outFile;
}

// CLI
if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) {
  const argv = process.argv.slice(2);
  const dir = argv.find((a, i) => !a.startsWith('--') && !['--out', '--height'].includes(argv[i - 1]));
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log('Usage: node contact_sheet.mjs <dir-with-jpg-or-png> [--out sheet.jpg] [--height 300]\n'
      + 'Lays every screenshot in <dir> out as one labelled sheet, one row per leading viewport label\n'
      + '(e.g. "390-01-scroll.jpg" goes in row "390"). Needs Playwright, as audit_page.mjs does.');
    process.exit(0);
  }
  const wrong = optionError(argv, { values: ['out', 'height'], flags: [] });
  if (wrong) { console.error('contact_sheet: ' + wrong); process.exit(2); }
  if (!dir) { console.error('usage: contact_sheet.mjs <dir> [--out file] [--height px]'); process.exit(2); }
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) { console.error(`contact_sheet: ${dir} is not a directory. See --help.`); process.exit(2); }
  const oi = argv.indexOf('--out'); const hi = argv.indexOf('--height');
  const out = oi >= 0 ? argv[oi + 1] : path.join(dir, 'sheet.jpg');
  const h = hi >= 0 ? Number(argv[hi + 1]) : 300;
  if (!(h >= 40 && h <= 2000)) { console.error(`contact_sheet: --height takes pixels from 40 to 2000, not "${argv[hi + 1]}"`); process.exit(2); }
  const browser = await launch('contact_sheet');
  const files = fs.readdirSync(dir).map((f) => path.join(dir, f));
  console.log(await makeSheet(browser, files, out, path.basename(path.resolve(dir)), h));
  await browser.close();
}
