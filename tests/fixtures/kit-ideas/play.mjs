// SPDX-License-Identifier: MIT
// Plays the kit's experiments, each on its own page, at two widths and with reduced motion, and prints what happened as JSON:
//   node play.mjs <scripts folder> <id> [<id> …]
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [scripts, ...ids] = process.argv.slice(2), kit = path.join(scripts, '..', 'assets', 'kit');
const { launch, SCENE_GL, serve, sleep } = await import(pathToFileURL(path.join(scripts, 'browser.mjs')));
const server = await serve(kit), base = new URL('.', server.url).href, browser = await launch('test', undefined, { args: SCENE_GL });
const WAYS = [['wide', 1280, 800, 'no-preference'], ['phone', 390, 844, 'no-preference'], ['still', 1280, 800, 'reduce']];
// What a visitor can read: text that has a box on the screen and is not see-through.
const SEEN = () => { let n = 0; const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) { const e = walk.currentNode.parentElement, r = e.getBoundingClientRect(); if (/^(script|style)$/i.test(e.tagName) || !walk.currentNode.data.trim() || !r.width || !r.height || r.bottom < 0 || r.top > innerHeight) continue; if (e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) n += walk.currentNode.data.trim().length; } return n; };
const out = {};
const one = async (id, [name, width, height, reducedMotion]) => {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion, hasTouch: name === 'phone', isMobile: name === 'phone' }), page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && !/net::|Failed to load resource/.test(m.text()) && errors.push(m.text()));
  await page.goto(`${base}ideas/${id}.html`, { waitUntil: 'load' });
  // Not by the clock: an opening may take its four seconds, and longer on a busy machine, but it has to end.
  await page.waitForFunction(`(${SEEN})() >= 12`, null, { timeout: name === 'still' ? 4000 : 12000, polling: 200 }).catch(() => null); await sleep(name === 'still' ? 300 : 1500);
  const seen = await page.evaluate(SEEN), wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  // To the end and back again: every scene of it is drawn once.
  for (const k of [0.25, 0.5, 0.75, 1, 0]) { await page.evaluate((x) => scrollTo({ top: x * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' }), k); await sleep(160); }
  const controls = await page.evaluate(() => [...document.querySelectorAll('a[href], button, input, select')].filter((e) => !(e.getAttribute('aria-label') || e.textContent.trim() || e.labels?.length)).length);
  (out[id] ||= {})[name] = { errors, seen, wide, controls };
  await context.close();
};
const todo = ids.flatMap((id) => WAYS.map((way) => [id, way]));
try { await Promise.all(Array.from({ length: 6 }, async () => { while (todo.length) await one(...todo.shift()); })); } finally { await browser.close(); await server.close(); }
console.log(JSON.stringify(out));
