// SPDX-License-Identifier: MIT
// A page in use. A picture of a page that nobody has touched says nothing about what happens on it, and what happens is what a
// signature is. look.mjs --use hands a visitor's steps to this file: it takes them one after the other with a mouse at 1440 px
// and with a thumb at 390, photographs what each one leaves behind, and says which of them the page did not answer.
// A library: its command is look.mjs.

import fs from 'node:fs';
import path from 'node:path';
import { sleep } from './browser.mjs';
import { INK, montage, unreadable } from './capture.mjs';
import { waitSettled, waitStill } from './page_probes.mjs';

export const STEPS = 'drag <from> <to> [<to> …] [in <ms>] · click <what> · hover <what> · type <where> "words" · key <Key> [x3] · wheel <px> · scroll <px | 50% | what> · wait <ms>, where a place is 80%,45% of the screen, a selector, or "the words on it"';
const POINT = /^(-?\d+(?:\.\d+)?)%,(-?\d+(?:\.\d+)?)%$/, NAMES = ['drag', 'click', 'hover', 'type', 'key', 'wheel', 'scroll', 'wait'];
const cut = (text, at) => { const out = ['']; let quote = null; for (const c of text) { if (quote) { if (c === quote) quote = null; } else if (c === '"' || c === "'") quote = c; if (!quote && at.test(c)) out.push(''); else out[out.length - 1] += c; } return out.map((x) => x.trim()).filter(Boolean); };
const plain = (t) => t.replace(/^(["'])([^]*)\1$/, '$2');

// "drag 80%,45% 20%,45%; key ArrowRight x2" as a list of steps, or one plain sentence about what is wrong with it.
export function readSteps(text) {
  const steps = [];
  for (const said of cut(String(text || ''), /[;\n]/)) {
    const [how, ...rest] = cut(said, /\s/), after = said.slice(how.length).trim(), wrong = (why) => ({ error: `"${said}": ${why}` });
    if (!NAMES.includes(how)) return wrong(`no step is called ${how}. The steps are: ${STEPS}`);
    if (!rest.length) return wrong(`${how} needs something after it`);
    if (how === 'drag') {
      const k = rest.length > 2 && rest.at(-2) === 'in' ? rest.length - 2 : rest.length, ms = k < rest.length ? Number(rest.at(-1)) : 600, places = rest.slice(0, k).map(plain);
      if (places.length < 2) return wrong('a drag goes from one place to another');
      if (!(ms > 0)) return wrong('"in" takes a time in ms');
      steps.push({ said, how, places, ms });
    } else if (how === 'type') { const text = /(["'])([^]*)\1$/.exec(after); steps.push(text ? { said, how, where: after.slice(0, text.index).trim() || null, text: text[2] } : { said, how, where: rest.length > 1 ? rest[0] : null, text: rest.slice(rest.length > 1 ? 1 : 0).join(' ') }); }
    else if (how === 'key') { const n = /^x(\d+)$/.exec(rest[1] || ''); if (rest.length > 1 && !n) return wrong('a key is pressed once, or several times with x3 behind it'); steps.push({ said, how, key: rest[0], times: n ? Math.min(60, +n[1]) : 1 }); }
    else if (how === 'wheel' || how === 'wait') { const n = Number(rest[0]); if (!Number.isFinite(n) || (how === 'wait' && n < 0)) return wrong(`${how} takes a number`); steps.push({ said, how, n }); }
    else { const where = plain(after); steps.push({ said, how, where, ...(where !== after ? { words: true } : {}) }); }
  }
  return steps.length ? { steps } : { error: `it is empty. The steps are: ${STEPS}` };
}

// What a step names: a selector, or in quotes also the words a visitor reads there.
const named = async (page, { where, words }) => { const by = page.locator(where).filter({ visible: true }); return (words && !(await by.count().catch(() => 0)) ? page.getByText(where).filter({ visible: true }) : by).first(); };

// Where a hand would take hold of it: a share of the screen, or the middle of the part of a thing that can be seen.
async function place(page, what, words = false) {
  const { width: W, height: H } = page.viewportSize(), p = POINT.exec(what); if (p) return [Math.min(W - 1, Math.max(0, (p[1] / 100) * W)), Math.min(H - 1, Math.max(0, (p[2] / 100) * H))];
  const it = await named(page, { where: what, words }); await it.scrollIntoViewIfNeeded({ timeout: 3000 }); const b = await it.boundingBox();
  return [(Math.max(0, b.x) + Math.min(W, b.x + b.width)) / 2, (Math.max(0, b.y) + Math.min(H, b.y + b.height)) / 2];
}
// The finger is sent as the browser gets it from a screen, so that touch-action and a scroll that takes over are what they are for a visitor.
const finger = (cdp) => ({ down: ([x, y]) => cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }), move: ([x, y]) => cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }), up: () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) });
const mouse = (page) => ({ down: async (at) => { await page.mouse.move(...at); await page.mouse.down(); }, move: (at) => page.mouse.move(...at), up: () => page.mouse.up() });

async function drag(page, hand, { places, ms }, half) {
  const at = []; for (const p of places) at.push(await place(page, p)); await hand.down(at[0]);
  const legs = at.length - 1, steps = Math.max(8, Math.round(ms / 16 / legs)), all = at.slice(1).flatMap((to, i) => Array.from({ length: steps }, (_, k) => at[i].map((v, a) => v + ((to[a] - v) * (k + 1)) / steps))), t0 = Date.now(); let shot = false;
  for (const [i, p] of all.entries()) { await hand.move(p); if (!shot && i >= all.length * 0.55) { shot = true; const t = Date.now(); await half(); const lost = Date.now() - t; await sleep(Math.max(0, t0 + (ms * (i + 1)) / all.length + lost - Date.now())); } else await sleep(Math.max(0, t0 + (ms * (i + 1)) / all.length - Date.now())); }
  await hand.up();
}

// Who has the focus, and can it be seen? And has a box that is not meant to scroll been pushed aside to show it? A row that a
// script moves in such a box is no fault, so only a box is named that has the focus in it. Runs in the page.
const FOCUS = () => {
  const e = document.activeElement, name = (n) => n.tagName.toLowerCase() + (n.id ? `#${n.id}` : typeof n.className === 'string' && n.className.trim() ? `.${n.className.trim().split(/\s+/)[0]}` : '');
  const pushed = [...document.querySelectorAll('body, body *')].filter((n) => n !== e && n.contains(e) && e !== document.body && (n.scrollLeft > 2 || n.scrollTop > 2) && /hidden|clip/.test(getComputedStyle(n).overflowX) && /hidden|clip/.test(getComputedStyle(n).overflowY)).map(name);
  if (!e || e === document.body) return { on: null, pushed };
  const r = e.getBoundingClientRect(), c = getComputedStyle(e), text = (e.innerText || e.getAttribute('aria-label') || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 26);
  return { on: `${name(e)}${text ? ` "${text}"` : ''}`, out: r.bottom < 1 || r.right < 1 || r.top > innerHeight - 1 || r.left > innerWidth - 1, unseen: r.width < 2 || r.height < 2 || c.visibility === 'hidden' || +c.opacity < 0.05, pushed };
};
// How much of the screen is different between two pictures of it, from 0 to 1, leaving out what moves by itself. Given a list of
// pictures of a page that nobody touches, it remembers where that is, with 14 px around it, because a few pictures of a thing
// that turns do not show every place it comes to; and it answers with how much of the screen it leaves out.
// Runs in an empty page of its own.
const CHANGED = async (shots, alone = false) => {
  let width = 0;
  const read = async (src) => { const im = new Image(); im.src = `data:image/jpeg;base64,${src}`; await im.decode(); const c = document.createElement('canvas'); c.width = 180; c.height = Math.round((180 * im.height) / im.width); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height); width = im.width; return x.getImageData(0, 0, c.width, c.height).data; };
  const all = await Promise.all(shots.map(read)), size = all[0].length / 4, differ = (p, q, i, by) => Math.abs(p[i * 4] - q[i * 4]) + Math.abs(p[i * 4 + 1] - q[i * 4 + 1]) + Math.abs(p[i * 4 + 2] - q[i * 4 + 2]) > by;
  if (alone) {
    const free = window.free = new Uint8Array(size).fill(1), near = Math.round((14 * 180) / width);
    for (let i = 0; i < size; i++) if (all.slice(1).some((q) => differ(all[0], q, i, 12))) for (let y = -near; y <= near; y++) for (let x = Math.max(0, (i % 180) - near); x <= Math.min(179, (i % 180) + near); x++) { const j = (Math.floor(i / 180) + y) * 180 + x; if (j >= 0 && j < size) free[j] = 0; }
  }
  const free = window.free || new Uint8Array(size).fill(1); let n = 0, of = 0; for (let i = 0; i < size; i++) if (free[i]) { of++; if (!alone && differ(all[0], all[1], i, 26)) n++; }
  return alone ? 1 - of / size : n / (of || 1);
};

// The words of a choice lie under its own field, and a finger on them works all the same: what lies over a thing is in the way
// only when it does not belong to the same label, link or button.
const press = async (it, touch) => {
  const go = (o) => (touch ? it.tap(o) : it.click(o));
  try { await go({ timeout: 3500 }); } catch (e) {
    if (!/intercepts pointer events/.test(e.message) || !(await it.evaluate((n) => { const r = n.getBoundingClientRect(), by = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), own = n.closest('label,a,button'); return !!own && own.contains(by); }))) throw e;
    await go({ timeout: 3500, force: true });
  }
};

const hand = { desktop: 'a mouse', phone: 'a thumb' };
export async function use(browser, url, steps, out, { kind, size, at = null }) {
  const touch = kind !== 'desktop', ctx = await browser.newContext({ viewport: size, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch }), page = await ctx.newPage(), eye = await browser.newPage(), faults = [], told = [], frames = [];
  const dir = path.join(out, `use-${kind}`), seen = new Set(), fault = (t) => { if (!seen.has(t)) { seen.add(t); faults.push(t); } }; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  let now = 'before the first step'; page.on('pageerror', (e) => fault(`script error at ${now}: ${e.message.split('\n')[0]}`)); page.on('response', (r) => { if (r.status() >= 400 && r.request().resourceType() !== 'other') fault(`${r.status()} at ${now}: ${r.url().slice(0, 90)}`); });
  // Kept at a high quality: the same picture is looked at, compared with the one before it, and read for words that cannot be read.
  const shoot = async (n, ink = true) => { const file = path.join(dir, `${String(frames.length + 1).padStart(2, '0')}.jpg`), buf = await page.screenshot({ path: file, type: 'jpeg', quality: 84, scale: 'css', timeout: 15000 }); frames.push({ n, file, ink: ink ? await page.evaluate(INK).catch(() => []) : [] }); return buf.toString('base64'); };
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 45000 }); await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))])); await sleep(1500); await waitSettled(page, 5000);
    if (at) { await page.locator(at).first().scrollIntoViewIfNeeded({ timeout: 5000 }); await sleep(900); }
    const cdp = touch ? await ctx.newCDPSession(page) : null, held = touch ? finger(cdp) : mouse(page), calm = (await waitStill(page, { still: 500, max: 4500 })).rest;   // its opening is over, or it never rests
    // What moves by itself is no answer: seen once, before anybody has touched anything.
    const own = [await shoot('untouched')]; for (const ms of calm ? [250] : [290, 430, 610, 370]) { await sleep(ms); own.push((await page.screenshot({ type: 'jpeg', quality: 84, scale: 'css' })).toString('base64')); }
    const [alone] = [await eye.evaluate(`(${CHANGED})(${JSON.stringify(own)}, true)`)], differs = (a, b) => eye.evaluate(CHANGED, [a, b]); let last = own.at(-1);
    for (const [i, s] of steps.entries()) {
      const n = `${i + 1}  ${s.said}`; now = `step ${i + 1}`;
      if (s.how === 'wait') { await sleep(Math.min(20000, s.n)); last = await shoot(n); continue; }
      if (s.how === 'hover' && touch) { told.push({ i: i + 1, said: s.said, skipped: 'a thumb does not hover' }); continue; }
      if (s.how === 'key' && touch && !(await page.evaluate(() => !!document.activeElement?.matches('input:not([type=radio],[type=checkbox],[type=range],[type=button],[type=submit]),textarea,[contenteditable]')))) { told.push({ i: i + 1, said: s.said, skipped: 'a thumb has no keys' }); continue; }
      let during = 0; const before = page.url();
      try {
        if (s.how === 'drag') await drag(page, held, s, async () => { during = await differs(last, await shoot(`${i + 1}  half way`, false)); });
        else if (s.how === 'click' && POINT.test(s.where)) { const p = await place(page, s.where); if (touch) await page.touchscreen.tap(...p); else await page.mouse.click(...p); }
        else if (s.how === 'click') await press(await named(page, s), touch);
        else if (s.how === 'hover') await page.mouse.move(...await place(page, s.where, s.words), { steps: 12 });
        else if (s.how === 'type') { if (s.where) { const it = page.locator(s.where).filter({ visible: true }).first(); await it.click({ timeout: 3500 }); await page.keyboard.press('ControlOrMeta+a'); } await page.keyboard.type(s.text, { delay: 22 }); }
        else if (s.how === 'key') for (let k = 0; k < s.times; k++) { await page.keyboard.press(s.key); await sleep(70); }
        else if (s.how === 'wheel') { await page.mouse.move(size.width / 2, size.height * 0.55); for (let k = 0; k < 10; k++) { await page.mouse.wheel(0, s.n / 10); await sleep(30); } }
        else if (s.how === 'scroll') { const px = /^(\d+(?:\.\d+)?)(%|px)?$/.exec(s.where); if (px || /^(top|end)$/.test(s.where)) await page.evaluate(([v, share]) => scrollTo({ top: share ? (document.documentElement.scrollHeight - innerHeight) * v : v, behavior: 'instant' }), px ? [px[2] === '%' ? px[1] / 100 : +px[1], px[2] === '%'] : [s.where === 'end' ? 1 : 0, true]); else await (s.words ? await named(page, s) : page.locator(s.where).first()).evaluate((e) => e.scrollIntoView({ block: e.getBoundingClientRect().height > innerHeight * 0.7 ? 'start' : 'center', behavior: 'instant' })); }
      } catch (e) {
        const text = String(e.message), by = /<([a-z][^>]{0,90})>[^\n]*(?:from <[^\n]*> )?intercepts pointer events/.exec(text), why = /Unknown key/.test(text) ? `there is no key called ${s.key}` : by ? `<${by[1]}> lies over it` : /waiting for|Timeout|null/.test(text) ? 'nothing of that name can be seen there' : text.split('\n')[0].slice(0, 140);
        fault(`step ${i + 1} (${s.said}) could not be done: ${why}`); told.push({ i: i + 1, said: s.said, failed: true }); if (s.how === 'drag') await held.up().catch(() => null); last = await shoot(n); continue;
      }
      if (page.url() !== before) await page.waitForLoadState('load', { timeout: 15000 }).catch(() => null);
      await sleep(120); const { rest } = await waitStill(page, { still: 420, max: 3200 }), shot = await shoot(n), moved = await differs(last, shot), most = Math.max(during, moved), f = await page.evaluate(FOCUS).catch(() => ({ pushed: [] }));
      const said = { i: i + 1, said: s.said, moved, answered: most > 0.0004 || alone > 0.5, during, rest: rest || !calm, focus: s.how === 'key' || s.how === 'type' ? f.on : null }; told.push(said); last = shot;
      if (!said.answered && !(s.how === 'key' && /^Tab|Shift/.test(s.key)) && s.how !== 'scroll') fault(`step ${i + 1} (${s.said}): nothing on the screen changed`);
      if (s.how === 'key' && f.on && (f.out || f.unseen)) fault(`after step ${i + 1} the focus is on ${f.on}, which ${f.out ? 'is off the screen' : 'cannot be seen'}`);
      if (s.how === 'key' && /Tab/.test(s.key) && f.on && !said.answered && !f.out && !f.unseen) fault(`after step ${i + 1} the focus is on ${f.on} and does not show`);
      for (const p of f.pushed) fault(`${p} has been pushed aside inside its own frame after step ${i + 1}: something in it took the focus. overflow: clip, or inert for what is not in view`);
      const wide = await page.evaluate(() => innerWidth); if (touch && wide > size.width + 1) fault(`after step ${i + 1} the page is ${wide} px wide, and the phone zooms out to fit it`);
    }
    const lost = [...new Map((await unreadable(browser, frames).catch(() => [])).map((l) => [l.t, l])).values()].sort((a, b) => a.k - b.k); if (lost.length) fault(`${lost.length} text(s) cannot be read where they stand: ${lost.slice(0, 3).map((l) => `"${l.t.slice(0, 24)}" ${l.k}:1 (at "${l.n}")`).join(', ')}`);
  } finally { await ctx.close(); await eye.close(); }
  const file = path.join(out, kind === 'desktop' ? 'use.jpg' : `use-${kind}.jpg`), [cols, width] = kind === 'desktop' ? [3, 620] : [6, 300];
  await montage(browser, frames, file, { cols, width });
  return { kind, by: hand[kind] || 'a thumb', file, told, faults };
}

// What was done and what came of it, a line for each step.
export function tellUse(runs) {
  const share = (v) => (v >= 0.985 ? 'the whole screen' : v < 0.01 ? 'under 1 % of the screen' : `${Math.round(v * 100)} % of the screen`), out = [];
  for (const r of runs) { out.push(`IN USE, with ${r.by}`); for (const t of r.told) out.push(`  ${t.i}  ${t.said}: ${t.skipped || (t.failed ? 'not done' : !t.answered ? 'nothing on the screen changed' : `${share(Math.max(t.moved, t.during))} changed${t.during > 0.004 && t.moved < t.during * 0.15 ? ', and went back when it was let go' : ''}${t.rest ? '' : ', still moving after 3 s'}`)}${t.focus ? `; focus on ${t.focus}` : ''}`); }
  return out.join('\n');
}
