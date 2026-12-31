#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The kit at a glance: plays every entry on its own page and keeps three moments of each, sorted by where in a page it does
// its work, as a few pictures that ship with the skill (assets/kit/overview). `kit.mjs look` without a name opens them.
// Run it when a part, a section or a gallery has changed its looks:
//
//   node tooling/kit_overview.mjs            whatever is newer than its pictures (all of it: about two minutes)
//   node tooling/kit_overview.mjs coil lens  these, whether or not they changed
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), SKILL = path.join(ROOT, 'skills', 'form-and-force'), KIT = path.join(SKILL, 'assets', 'kit'), OUT = path.join(KIT, 'overview');
const { CATALOG, PLACES, pageOf, played } = await import(path.join(SKILL, 'scripts', 'kit.mjs')), { launch, renderHtml, SCENE_GL, serve } = await import(path.join(SKILL, 'scripts', 'browser.mjs'));
const KEEP = path.join(os.homedir(), '.form-and-force', 'kit-overview'), only = process.argv.slice(2), WIDE = 236;
// Which three pictures say most is a matter of looking: strip and number, where the rule below picks badly.
const BEST = JSON.parse(fs.readFileSync(path.join(ROOT, 'tooling', 'kit_overview.json'), 'utf8'));

const pick = (id, strips) => {
  if (BEST[id]) return BEST[id].map(([s, i]) => strips[s]?.frames[i]).filter(Boolean);
  const by = Object.fromEntries(strips.map((s) => [s.label, s.frames])), at = (f, ...k) => k.map((n) => f[Math.min(f.length - 1, Math.round(n * (f.length - 1)))]);
  if (by['as it loads']) return by['in use'] ? [at(by['as it loads'], 1)[0], ...at(by['in use'], 0.4, 1)] : by.scrolled ? at(by.scrolled, 0.1, 0.5, 0.9) : at(by['as it loads'], 0.15, 0.5, 1);
  if (by['as the page loads']) return at(by['as the page loads'], 0.12, 0.45, 0.95);
  if (by['as it stands']) return [at(by['as it stands'], 1)[0], at(by['under a hand'], 0.5)[0], at(by.scrolled || by['under a hand'], by.scrolled ? 0.6 : 0.8)[0]];
  if (by['between two pages']) return at(by['between two pages'], 0, 0.45, 0.9);
  if (by['scrolled past']) return at(by['scrolled past'], 0.25, 0.55, 0.85);
  const hand = by['under a hand'] || by['pulled by a hand'] || by.pressed; return hand ? [at(by.arriving, 0.2)[0], at(by.arriving, 1)[0], at(hand, 0.6)[0]] : at(by.arriving, 0, 0.4, 1);
};

// Played again when it is named, when it was never played, or when its file or its page is newer than its pictures.
const newer = (id) => { const f = path.join(KEEP, id, '2.jpg'), e = CATALOG.entries.find((x) => x.id === id); return !fs.existsSync(f) || [path.join(SKILL, e.source), pageOf(id)].some((x) => fs.statSync(x).mtimeMs > fs.statSync(f).mtimeMs); };
const todo = CATALOG.entries.map((e) => e.id).filter((id) => (only.length ? only.includes(id) : newer(id)));
const server = await serve(KIT), base = new URL('.', server.url).href, browser = await launch('kit-overview', undefined, { args: SCENE_GL }); let failed = 0;
const one = async (id) => {
  const dir = path.join(KEEP, id), ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage(); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  try { const three = pick(id, await played(id, { page, base, dir })); three.forEach((f, i) => fs.copyFileSync(f.file, path.join(dir, `${i}.jpg`))); if (three.length < 3) throw new Error(`only ${three.length} pictures`); } catch (e) { failed++; console.error(`${id}: ${String(e.message).split('\n')[0]}`); } finally { await ctx.close(); }
};
try {
  await Promise.all(Array.from({ length: 6 }, async () => { while (todo.length) await one(todo.shift()); }));
  if (!failed) {
    // Sheets of about sixteen, cut only between two places.
    const groups = [['opening', 'first'], ['work', 'story'], ['product', 'data', 'words'], ['between', 'way', 'ground', 'end']], tried = (e) => e.kind === 'idea';
    // The experiments have a sheet of their own: they are looked at for what they could become, not for what they are.
    const all = [...groups.map((places) => ({ name: places.join('-'), places, its: (e) => !tried(e) })), { name: 'experiments', places: ['opening', 'way', 'first', 'about', 'services', 'work', 'proof', 'action', 'end'], its: tried }];
    fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true }); const index = {};
    for (const [n, { name, places, its: here }] of all.entries()) {
      // A part that has a page to itself is shown once, under both names.
      const its = (e) => e.kind !== 'section' && CATALOG.entries.find((s) => s.kind === 'section' && pageOf(e.id) === path.join(SKILL, s.source)), told = new Set(CATALOG.entries.map((e) => its(e)?.id).filter(Boolean));
      const cell = (e) => `<figure data-id="${[e.id, its(e)?.id].filter(Boolean).join(' ')}"><figcaption><b>${e.id}</b> ${e.voice === 'loud' ? 'loud' : e.kind === 'section' ? 'page to read' : tried(e) ? PLACES[e.place[0]][0].toLowerCase() : ''}${its(e) ? ` &nbsp;in the page <b>${its(e).id}</b>` : ''}</figcaption><div>${[0, 1, 2].map((i) => `<img src="data:image/jpeg;base64,${fs.readFileSync(path.join(KEEP, e.id, `${i}.jpg`)).toString('base64')}">`).join('')}</div></figure>`;
      const html = `<style>body{margin:0;padding:10px 12px 14px;width:${WIDE * 6 + 26}px;background:#5f5f5f;color:#fff;font:500 14px/1.2 system-ui}h2{font:600 17px/1 system-ui;margin:14px 0 8px}main{display:grid;grid-template-columns:1fr 1fr;gap:9px 18px}figure{margin:0}figcaption{padding:0 0 3px}b{font-weight:700}div{display:grid;grid-template-columns:repeat(3,1fr);gap:2px}img{display:block;width:100%}</style>${here === tried ? `<h2>Experiments: built once, to think further</h2><main>${CATALOG.entries.filter(tried).map(cell).join('')}</main>` : places.map((p) => `<h2>${PLACES[p][0]}</h2><main>${CATALOG.entries.filter((e) => here(e) && e.place[0] === p && !told.has(e.id)).map(cell).join('')}</main>`).join('')}`;
      const out = path.join(OUT, `${n + 1}-${name}.jpg`); await renderHtml(browser, html, out, { quality: 74 });
      // Where each one's three pictures lie on the sheet: `kit.mjs for` and `find` cut them out and lay them beside their answers.
      const page = await browser.newPage({ viewport: { width: 3200, height: 800 } }); await page.setContent(html, { waitUntil: 'load' }); index[path.basename(out)] = Object.fromEntries((await page.evaluate(() => [...document.querySelectorAll('figure')].map((f) => { const r = f.querySelector('div').getBoundingClientRect(); return [f.dataset.id, [r.left, r.top, r.width, r.height].map((v) => Math.round(v))]; }))).flatMap(([ids, box]) => ids.split(' ').map((id) => [id, box]))); await page.close();
      console.log(`${path.relative(ROOT, out)}  ${Math.round(fs.statSync(out).size / 1024)} KB`);
    }
    fs.writeFileSync(path.join(OUT, 'index.json'), `{\n${Object.entries(index).map(([f, ids]) => ` ${JSON.stringify(f)}: {\n${Object.entries(ids).map(([id, box]) => `  ${JSON.stringify(id)}: ${JSON.stringify(box)}`).join(',\n')}\n }`).join(',\n')}\n}\n`);
  }
} finally { await browser.close(); await server.close(); }
process.exit(failed ? 1 : 0);
