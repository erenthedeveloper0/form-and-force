#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The pictures the site makes from the repository itself. Run it when the kit or the atlas has changed.
//
//   node tooling/site_pictures.mjs film [id …]   plays entries of the kit on their own pages and keeps up to five moments of
//                                                each in site/pictures/.frames (ignored by Git). All of them: three minutes
//   node tooling/site_pictures.mjs strips        sets one moment of every entry into site/pictures/strip-1..4.webp, in the order
//                                                of strips.json; picks.json says which moment (0 is the first)
//   node tooling/site_pictures.mjs atlas         prints the names of the component atlas on one sheet, site/pictures/atlas.webp
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), SKILL = path.join(ROOT, 'skills/form-and-force'), KIT = path.join(SKILL, 'assets/kit');
const PICTURES = path.join(ROOT, 'site/pictures'), FRAMES = path.join(PICTURES, '.frames'), [what, ...names] = process.argv.slice(2);
process.argv.length = 2;                                     // kit.mjs reads the command line for itself
const { launch, serve } = await import(path.join(SKILL, 'scripts/browser.mjs')), json = (f) => JSON.parse(fs.readFileSync(f, 'utf8')), mime = (b) => (b[0] === 0x89 ? 'png' : b[0] === 0xff ? 'jpeg' : 'webp');
const GPU = { args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] };

// Pictures drawn side by side into cells of one size, as WebP.
const row = (page, sources, w, h, quality) => page.evaluate(async ([src, W, H, q]) => {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W * src.length; c.height = H; x.imageSmoothingQuality = 'high';
  for (const [i, s] of src.entries()) { const im = new Image(); im.src = s; await im.decode(); const k = Math.max(W / im.width, H / im.height); x.save(); x.beginPath(); x.rect(i * W, 0, W, H); x.clip(); x.drawImage(im, i * W + (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k); x.restore(); }
  return c.toDataURL('image/webp', q).split(',')[1];
}, [sources.map((b) => `data:image/${mime(b)};base64,${b.toString('base64')}`), w, h, quality]).then((u) => Buffer.from(u, 'base64'));
const framesOf = (id) => fs.readdirSync(FRAMES).filter((f) => f.replace(/-\d\.webp$/, '') === id && f !== id).sort();

async function film() {
  const { played } = await import(path.join(SKILL, 'scripts/kit.mjs')), all = json(path.join(SKILL, 'scripts/catalog.json')).entries.filter((e) => !names.length || names.includes(e.id));
  fs.mkdirSync(FRAMES, { recursive: true }); const server = await serve(KIT), base = new URL('.', server.url).href, todo = [...all], failed = [];
  await Promise.all([0, 1, 2].map(async () => {              // three at a time: more, and the scenes stutter
    const browser = await launch('site_pictures', undefined, GPU);
    for (let e = todo.shift(); e; e = todo.shift()) {
      const dir = path.join(FRAMES, `.${e.id}`), ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }); fs.mkdirSync(dir, { recursive: true });
      try {
        const strips = (await played(e.id, { page: await ctx.newPage(), base, dir })).filter((s) => !/phone/.test(s.label)), pick = [], draw = await ctx.newPage();
        for (const { frames: f } of strips) { if (f.length > 6) pick.push(f[Math.floor(f.length * 0.45)]); pick.push(f[f.length - 1]); }
        if (pick.length < 3) pick.unshift(strips[0].frames[Math.floor(strips[0].frames.length / 2)]);
        for (const [i, f] of pick.slice(-5).entries()) fs.writeFileSync(path.join(FRAMES, `${e.id}-${i}.webp`), await row(draw, [Buffer.isBuffer(f) ? f : fs.readFileSync(typeof f === 'string' ? f : f.path || f.file)], 560, 350, 0.78));
        console.log(e.id);
      } catch (error) { failed.push(e.id); console.log(`FAIL ${e.id}: ${error.message.split('\n')[0]}`); } finally { await ctx.close(); fs.rmSync(dir, { recursive: true, force: true }); }
    }
    await browser.close();
  }));
  server.close?.(); return failed.length ? 1 : 0;
}

async function strips() {
  const order = json(path.join(PICTURES, 'strips.json')), picks = json(path.join(PICTURES, 'picks.json')), kit = json(path.join(SKILL, 'scripts/catalog.json')).entries.map((e) => e.id), shown = order.flat();
  const missing = [...kit.filter((i) => !shown.includes(i)).map((i) => `${i} is in no strip`), ...shown.filter((i) => !kit.includes(i)).map((i) => `${i} is not in the kit`), ...shown.filter((i) => !fs.existsSync(FRAMES) || !framesOf(i).length).map((i) => `${i} has not been filmed`)];
  if (missing.length) { console.error(missing.join('\n')); return 1; }
  const browser = await launch('site_pictures'), page = await browser.newPage();
  for (const [n, ids] of order.entries()) { const made = await row(page, ids.map((id) => { const f = framesOf(id); return fs.readFileSync(path.join(FRAMES, f[Math.min(f.length - 1, picks[id] ?? 1)])); }), 448, 280, 0.74); fs.writeFileSync(path.join(PICTURES, `strip-${n + 1}.webp`), made); console.log(`strip-${n + 1}.webp  ${ids.length} of them, ${Math.round(made.length / 1024)} KB`); }
  await browser.close(); return 0;
}

async function atlas() {
  const text = fs.readFileSync(path.join(SKILL, 'references/component-atlas.md'), 'utf8'), font = (f) => fs.readFileSync(path.join(ROOT, f)).toString('base64'), esc = (s) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);
  const parts = text.split(/^## (?=\d)/m).slice(1).map((p) => ({ name: p.split('\n')[0].replace(/^\d+\.\s*/, ''), of: [...p.matchAll(/^### (.+)$/gm)].map((m) => m[1]) }));
  const colours = ['#b04a2b', '#f4e2c8', '#35160b', '#e8a33a', '#2f5d62', '#ffe9d6'], ink = ['#ffe9d6', '#35160b', '#ffe9d6', '#35160b', '#ffe9d6', '#35160b'];
  const browser = await launch('site_pictures'), page = await browser.newPage({ viewport: { width: 2400, height: 1200 } });
  await page.setContent(`<style>@font-face{font-family:G;src:url(data:font/woff2;base64,${font('examples/0.9.0/07-speaker/fonts/CoveredByYourGrace-400.woff2')})}@font-face{font-family:J;font-weight:200 800;src:url(data:font/woff2;base64,${font('brand/fonts/PlusJakartaSans.woff2')})}
    *{box-sizing:border-box}body{margin:0;width:2400px;height:1200px;display:grid;grid-template-columns:repeat(${Math.ceil(parts.length / 2)},1fr);grid-template-rows:1fr 1fr;font:600 18px/1.16 J}section{padding:22px 20px;overflow:hidden}h2{margin:0 0 14px;font:400 64px/.74 G}p{margin:0}</style>
    ${parts.map((p, i) => `<section style="background:${colours[(i + Math.floor(i / Math.ceil(parts.length / 2))) % 6]};color:${ink[(i + Math.floor(i / Math.ceil(parts.length / 2))) % 6]}"><h2>${esc(p.name)}</h2>${p.of.map((t) => `<p>${esc(t)}</p>`).join('')}</section>`).join('')}`);
  await page.evaluate(() => document.fonts.ready); const over = await page.evaluate(() => [...document.querySelectorAll('section')].filter((s) => s.scrollHeight > s.clientHeight + 1).map((s) => s.firstChild.textContent));
  const made = await row(page, [await page.screenshot({ type: 'png' })], 2400, 1200, 0.82); fs.writeFileSync(path.join(PICTURES, 'atlas.webp'), made); await browser.close();
  console.log(`atlas.webp  ${parts.length} chapters, ${parts.reduce((a, p) => a + p.of.length, 0)} names, ${Math.round(made.length / 1024)} KB${over.length ? `; cut off: ${over.join(', ')}` : ''}`); return over.length ? 1 : 0;
}

const run = { film, strips, atlas }[what];
if (!run) { console.error('node tooling/site_pictures.mjs film [id …] | strips | atlas'); process.exit(2); }
process.exit(await run());
