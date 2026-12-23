#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Rendered-page audit. Two kinds of evidence from one run:
//   1. What a jury would see: the first screen (first.jpg), the whole page as a
//      flatplan (flatplan.jpg), a scroll and responsive contact sheet (sheet.jpg),
//      and measured design facts (scale, alignment, pacing, repetition, balance,
//      colour, layering, motion inventory) with questions for the critique.
//   2. What an auditor checks: console errors, overflow, focus visibility, target
//      size, landmarks, reduced-motion response, LCP/CLS, libraries; content that
//      never becomes visible on screen (with full and with reduced motion), and
//      images stretched out of proportion or shown larger than their files.
// Heuristic checks flag candidates for review; they do not certify anything, and
// design facts are facts, not verdicts.
//
// Usage:
//   node audit_page.mjs <url|file> [more urls] [options]
// Options:
//   --out <dir>            Output directory (default: .ff/evidence/audit/… in a build, else <tmp>/ff-audit/<slug>-<time>)
//   --viewports <list>     Comma list WxH (default 390x844,1440x900), or a preset:
//                          jury = 390x844,768x1024,1024x768,1280x800,1440x900 (the widths
//                          jury_score.mjs asks of an L or XL review)
//   --scroll-shots <n>     Screenshots while wheel-scrolling per viewport (default 4)
//   --plan-tiles <n>       Screens sampled for the flatplan and pacing facts (default 14; 0 skips design facts)
//   --wait <ms>            Settle time after load (default 2500)
//   --focus-steps <n>      Tab presses to inspect on the widest viewport (default 30)
//   --full-page            Also capture a full-page screenshot per viewport
//   --no-reduced           Skip the prefers-reduced-motion comparison pass (it runs by default;
//                          --reduced is accepted and changes nothing)
//   --chromium <path>      Browser executable (or env FF_CHROMIUM_PATH)
//   --json                 Print the full JSON report to stdout instead of a summary
//
// Exit: 0 the pages were opened and measured (read what was found: the exit code does not judge it) ·
// 1 a page could not be opened · 2 usage, or a file that is not there
//
// Playwright is resolved from the current project, then FF_PLAYWRIGHT_DIR, then
// the skill's own cache. If none has it: node browser.mjs setup (once).

import fs from 'node:fs';
import path from 'node:path';
import { SHEET_CSS, dataUri, esc, launch, renderHtml, sleep, slug, stamp, openTarget, toUrl as resolveUrl } from './browser.mjs';
import { makeSheet } from './contact_sheet.mjs';
import { LAYOUT_FACTS, rasterOf } from './layout_signature.mjs';
import { DOM_FACTS, PIXEL_FACTS, READ_OVER_PICTURE, TEXT_COLLISIONS, TEXT_OFF, TEXT_OVER_PICTURE, describeDesign, pacing } from './design_facts.mjs';
import { TASTE_FACTS } from './taste_facts.mjs';
import { CLIPPED_TEXT, IMAGE_FACTS, PACE, PICTURES_AND_WEIGHT, holdAt, revealPass, revealVocabulary, waitStill } from './page_probes.mjs';
import { outDir, record } from './evidence.mjs';
import { optionError } from './input.mjs';
import { NORMAL, limitsFor } from './limits.mjs';

const args = process.argv.slice(2);
const opts = {
  urls: [],
  out: null,
  viewports: '390x844,1440x900',
  scrollShots: 4,
  planTiles: 14,
  wait: 2500,
  focusSteps: 30,
  fullPage: false,
  reduced: true,
  chromium: process.env.FF_CHROMIUM_PATH || null,
  json: false,
};
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  const next = () => args[++i];
  if (a === '--out') opts.out = next();
  else if (a === '--viewports') opts.viewports = next();
  else if (a === '--scroll-shots') opts.scrollShots = Number(next());
  else if (a === '--plan-tiles') opts.planTiles = Number(next());
  else if (a === '--wait') opts.wait = Number(next());
  else if (a === '--focus-steps') opts.focusSteps = Number(next());
  else if (a === '--full-page') opts.fullPage = true;
  else if (a === '--no-reduced') opts.reduced = false;
  else if (a === '--reduced') opts.reduced = true;   // the default; accepted so the obvious spelling works
  else if (a === '--chromium') opts.chromium = next();
  else if (a === '--json') opts.json = true;
  else if (a === '-h' || a === '--help') {
    const header = fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1);
    console.log(header.slice(0, header.findIndex((l) => !l.startsWith('//'))).filter((l) => !l.includes('SPDX-License-Identifier')).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(0);
  } else if (a.startsWith('--')) {
    console.error(`audit_page: unknown option ${a}. See --help.`);
    process.exit(2);
  } else opts.urls.push(a);
}
{
  const wrong = optionError(args, { values: ['out', 'viewports', 'scroll-shots', 'plan-tiles', 'wait', 'focus-steps', 'chromium'], flags: ['full-page', 'no-reduced', 'reduced', 'json'] });
  if (wrong) { console.error('audit_page: ' + wrong); process.exit(2); }
  for (const [k, v] of Object.entries({ '--scroll-shots': opts.scrollShots, '--plan-tiles': opts.planTiles, '--wait': opts.wait, '--focus-steps': opts.focusSteps })) if (!(v >= 0)) { console.error(`audit_page: ${k} takes a number`); process.exit(2); }
}
if (!opts.urls.length) {
  console.error('audit_page: pass at least one URL or HTML file path. See --help.');
  process.exit(2);
}

// "/pricing" after an http(s) URL is a route on that origin; other bare paths are local files.
// Named sets of widths. "jury" is the set references/jury.md §4 reads at L and XL.
const PRESETS = { jury: '390x844,768x1024,1024x768,1280x800,1440x900', quick: '390x844,1440x900' };
if (PRESETS[opts.viewports]) opts.viewports = PRESETS[opts.viewports];
if (!/^\d+x\d+(,\d+x\d+)*$/i.test(opts.viewports)) {
  console.error(`audit_page: --viewports takes WxH,WxH or one of ${Object.keys(PRESETS).join(', ')}; got "${opts.viewports}".`);
  process.exit(2);
}

const firstHttp = opts.urls.find((u) => /^https?:\/\//i.test(u));
const toUrl = (u) => resolveUrl(u, firstHttp);
// A file that is not there is refused at once. It used to be "audited": the browser's own error page, and an exit code of 0.
for (const u of opts.urls) if (!/^[a-z]+:\/\//i.test(u) && !(firstHttp && u.startsWith('/')) && !fs.existsSync(u)) { console.error(`audit_page: no such file: ${u}`); process.exit(2); }

// Instrumentation injected before any page script runs.
const INIT_SCRIPT = () => {
  const ff = (window.__ff = { lcp: null, cls: 0, longTasks: 0, longTaskMs: 0, webgl: 0, mq: [] });
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        const el = e.element;
        ff.lcp = { t: Math.round(e.startTime), size: e.size, el: el ? el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') : null };
      }
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) ff.cls += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) { ff.longTasks++; ff.longTaskMs += e.duration; }
    }).observe({ type: 'longtask', buffered: true });
  } catch { /* observers unsupported */ }
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    if (/webgl|webgpu/i.test(String(type))) ff.webgl++;
    return gc.call(this, type, ...rest);
  };
  const mm = window.matchMedia;
  window.matchMedia = function (q) { try { if (ff.mq.length < 200) ff.mq.push(String(q)); } catch {} return mm.call(window, q); };
};

// Collected inside the page after load and scrolling.
const COLLECT = ({ isMobile, deviceWidth }) => {
  const out = {};
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.01;
  };
  const sel = (el) => {
    if (!el || !el.tagName) return '';
    let s = el.tagName.toLowerCase();
    if (el.id) return s + '#' + el.id;
    const cls = (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
    if (cls.length) s += '.' + cls.join('.');
    return s;
  };
  const accName = (el) => {
    const lab = el.getAttribute('aria-label');
    if (lab && lab.trim()) return lab.trim();
    const lb = el.getAttribute('aria-labelledby');
    if (lb) { const t = lb.split(/\s+/).map((id) => document.getElementById(id)?.textContent || '').join(' ').trim(); if (t) return t; }
    if (el.labels && el.labels.length) { const t = [...el.labels].map((l) => l.textContent).join(' ').trim(); if (t) return t; }
    const txt = (el.innerText || el.textContent || '').trim();
    if (txt) return txt.slice(0, 60);
    const img = el.querySelector && el.querySelector('img[alt]:not([alt=""]), svg title');
    if (img) return (img.getAttribute('alt') || img.textContent || '').trim();
    if (el.title) return el.title;
    if (el.tagName === 'INPUT' && /submit|button|reset/.test(el.type) && el.value) return el.value;
    return '';
  };

  out.title = document.title;
  out.lang = document.documentElement.lang || null;
  out.metaDescription = document.querySelector('meta[name="description"]')?.content || null;
  out.viewportMeta = document.querySelector('meta[name="viewport"]')?.content || null;
  out.zoomBlocked = /user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/i.test(out.viewportMeta || '');

  const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')];
  out.headings = hs.slice(0, 40).map((h) => `${h.tagName.toLowerCase()}: ${(h.innerText || h.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80)}`);
  out.h1Count = hs.filter((h) => h.tagName === 'H1').length;
  let prev = 0, skips = 0;
  for (const h of hs) { const lv = Number(h.tagName[1]); if (prev && lv > prev + 1) skips++; prev = lv; }
  out.headingLevelSkips = skips;
  out.landmarks = {
    main: document.querySelectorAll('main,[role=main]').length,
    nav: document.querySelectorAll('nav,[role=navigation]').length,
    header: document.querySelectorAll('header,[role=banner]').length,
    footer: document.querySelectorAll('footer,[role=contentinfo]').length,
  };
  const firstLink = document.querySelector('a[href],button');
  out.skipLink = !!(firstLink && firstLink.tagName === 'A' && /^#/.test(firstLink.getAttribute('href') || '') && /skip|content|main/i.test(firstLink.textContent || ''));

  const de = document.documentElement;
  // A page that scrolls inside an element instead of the document: the flatplan and the scroll shots then see
  // one screen. Named, so the evidence is not mistaken for a one-screen page.
  out.nestedScroller = null;
  if (Math.max(de.scrollHeight, document.body.scrollHeight) <= window.innerHeight + 10) {
    for (const el of document.body.querySelectorAll('*')) {
      if (el.clientHeight < window.innerHeight * 0.6 || el.scrollHeight < el.clientHeight + 200) continue;
      if (!/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
      out.nestedScroller = { el: sel(el), scrollHeight: el.scrollHeight };
      break;
    }
  }
  // Mobile browsers zoom out to fit over-wide content (innerWidth grows), so compare with the device width.
  out.layoutViewportWidth = window.innerWidth;
  out.horizontalOverflowPx = Math.max(0, Math.max(de.scrollWidth, window.innerWidth) - deviceWidth);
  // Which elements push the page wider than the device, and by how much. An element inside a
  // container that clips or scrolls sideways does not widen the page, so it is not named. Of a nest of
  // offenders only the outermost is named, with a count of the ones inside it: that is where the fix goes.
  out.overflowOffenders = [];
  out.overflowDetail = [];
  if (out.horizontalOverflowPx > 1) {
    const clipped = (el) => { for (let e = el.parentElement; e && e !== document.body && e !== de; e = e.parentElement) { const ox = getComputedStyle(e).overflowX; if (ox !== 'visible') return true; } return false; };
    const found = [];
    for (const el of document.body.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      if (r.right > deviceWidth + 2 && r.width > 0 && getComputedStyle(el).position !== 'fixed' && !clipped(el)) {
        found.push({ el, r });
        if (found.length >= 200) break;
      }
    }
    const set = new Set(found.map((f) => f.el));
    const roots = found.filter((f) => { for (let e = f.el.parentElement; e; e = e.parentElement) if (set.has(e)) return false; return true; });
    for (const f of roots.slice(0, 6)) {
      const nested = found.filter((g) => g.el !== f.el && f.el.contains(g.el)).length;
      const excess = Math.round(f.r.right - deviceWidth);
      out.overflowDetail.push({ el: sel(f.el), right: Math.round(f.r.right), width: Math.round(f.r.width), excess, nested });
      out.overflowOffenders.push(`${sel(f.el)} right=${Math.round(f.r.right)} (${excess}px past the ${deviceWidth}px edge, ${Math.round(f.r.width)}px wide${nested ? `, ${nested} inside it also past` : ''})`);
    }
  }

  const imgs = [...document.images];
  out.images = {
    total: imgs.length,
    missingAlt: imgs.filter((i) => !i.hasAttribute('alt')).map((i) => sel(i) + ' ' + (i.currentSrc || i.src).split('/').pop().slice(0, 40)).slice(0, 8),
    missingDimensions: imgs.filter((i) => !i.getAttribute('width') && !i.getAttribute('height') && getComputedStyle(i).aspectRatio === 'auto').length,
    lazyAboveFold: imgs.filter((i) => i.loading === 'lazy' && i.getBoundingClientRect().top < window.innerHeight && i.getBoundingClientRect().top >= 0).length,
    // Fetched and finished, but nothing decoded: a missing file, a wrong path or a format the browser cannot read.
    broken: imgs.filter((i) => i.complete && i.naturalWidth === 0 && (i.currentSrc || i.getAttribute('src'))).map((i) => `${sel(i)} ${(i.currentSrc || i.getAttribute('src') || '').split('/').pop().slice(0, 50)}`).slice(0, 8),
    // Still waiting after the settle time, though on screen and not lazy: slow, or never arriving.
    pending: imgs.filter((i) => !i.complete && i.loading !== 'lazy').length,
  };

  const controls = [...document.querySelectorAll('a[href],button,[role=button],[role=link],input:not([type=hidden]),select,textarea,[tabindex]:not([tabindex="-1"])')];
  out.controls = controls.length;
  out.unnamedControls = controls.filter((c) => vis(c) && !accName(c)).map(sel).slice(0, 10);
  out.clickableNonControls = [...document.querySelectorAll('div[onclick],span[onclick]')].filter((d) => !d.getAttribute('role')).length;
  out.positiveTabindex = document.querySelectorAll('[tabindex]:not([tabindex="0"]):not([tabindex="-1"])').length;
  out.deadLinks = [...document.querySelectorAll('a[href="#"],a[href=""],a[href^="javascript:"]')].filter(vis).length;

  if (isMobile) {
    const small = [];
    for (const c of controls) {
      if (!vis(c)) continue;
      const r = c.getBoundingClientRect();
      if (r.width <= 2 || r.height <= 2) continue; // visually hidden (skip links, sr-only)
      const inlineInText = c.tagName === 'A' && c.parentElement && /^(P|LI|SPAN|TD|DD)$/.test(c.parentElement.tagName) && (c.parentElement.textContent || '').trim().length > (c.textContent || '').trim().length + 15;
      if (!inlineInText && (r.width < 24 || r.height < 24)) small.push(`${sel(c)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    out.smallTargets = { count: small.length, samples: small.slice(0, 8) };
  }

  const fam = (q) => { const el = document.querySelector(q); return el ? getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim() : null; };
  const faces = [...document.fonts].map((f) => ({ family: f.family.replace(/["']/g, ''), status: f.status }));
  const declared = new Set(faces.map((f) => f.family));
  const loadedFams = new Set(faces.filter((f) => f.status === 'loaded').map((f) => f.family));
  out.fonts = {
    body: fam('body'), h1: fam('h1'), h2: fam('h2'), button: fam('button'), nav: fam('nav a'),
    loaded: [...loadedFams].slice(0, 12),
    // A face the page declared that could not be fetched or decoded.
    failed: [...new Set(faces.filter((f) => f.status === 'error').map((f) => f.family))].slice(0, 8),
  };
  // A role whose first family is one the page declared but never loaded is showing a fallback face.
  out.fonts.fallback = ['body', 'h1', 'h2', 'button', 'nav'].filter((k) => out.fonts[k] && declared.has(out.fonts[k]) && !loadedFams.has(out.fonts[k])).map((k) => `${k} asks for ${out.fonts[k]}`);

  // Palette and contrast sampling (heuristic: ignores background images, gradients, and overlap).
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (el) => { let e = el; while (e && e.nodeType === 1) { const cs = getComputedStyle(e); if (cs.backgroundImage && cs.backgroundImage !== 'none') return null; const c = parse(cs.backgroundColor); if (c && c.a > 0.9) return c; e = e.parentElement; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const colorCount = {}, bgCount = {};
  let lowContrast = 0, contrastChecked = 0; const lowSamples = [];
  const textEls = [...document.body.querySelectorAll('p,span,a,li,h1,h2,h3,h4,h5,h6,button,label,td,th,small,figcaption,dd,dt')].slice(0, 1500);
  const srOnly = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return (r.width <= 2 && r.height <= 2) || /sr-only|visually-hidden|screen-reader/.test(typeof el.className === 'string' ? el.className : '') || cs.clipPath === 'inset(50%)' || /rect\(0(px)?,? 0(px)?,? 0(px)?,? 0(px)?\)/.test(cs.clip); };
  for (const el of textEls) {
    if (!vis(el) || srOnly(el)) continue;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
    if (!own) continue;
    const cs = getComputedStyle(el);
    colorCount[cs.color] = (colorCount[cs.color] || 0) + 1;
    const fg = parse(cs.color); const bg = bgOf(el);
    if (!fg || !bg || fg.a < 0.9) continue;
    const L1 = lum(fg), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const size = parseFloat(cs.fontSize); const bold = Number(cs.fontWeight) >= 700;
    const large = size >= 24 || (bold && size >= 18.66);
    contrastChecked++;
    if (ratio < (large ? 3 : 4.5)) { lowContrast++; if (lowSamples.length < 6) lowSamples.push(`${sel(el)} "${(el.textContent || '').trim().slice(0, 30)}" ${ratio.toFixed(2)}:1`); }
  }
  for (const el of [document.documentElement, document.body, ...document.body.querySelectorAll('section,header,footer,main,div')].slice(0, 800)) {
    const c = getComputedStyle(el).backgroundColor; const p = parse(c);
    if (p && p.a > 0.5) bgCount[c] = (bgCount[c] || 0) + 1;
  }
  const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ×${v}`);
  out.palette = { text: top(colorCount, 6), backgrounds: top(bgCount, 6) };
  out.contrast = { checked: contrastChecked, belowAA: lowContrast, samples: lowSamples, note: 'heuristic: solid backgrounds only' };

  const anims = document.getAnimations ? document.getAnimations() : [];
  out.motion = {
    runningAnimations: anims.filter((a) => a.playState === 'running').length,
    infiniteAnimations: anims.filter((a) => a.effect && a.effect.getTiming && a.effect.getTiming().iterations === Infinity).length,
    canvases: document.querySelectorAll('canvas').length,
    webglContexts: window.__ff ? window.__ff.webgl : null,
    videos: document.querySelectorAll('video').length,
    autoplayVideos: [...document.querySelectorAll('video')].filter((v) => v.autoplay || !v.paused).length,
    reducedMotionQueriesJS: window.__ff ? window.__ff.mq.filter((q) => /reduced-motion/.test(q)).length : null,
    willChangeElements: [...document.body.querySelectorAll('*')].slice(0, 4000).filter((e) => { const w = getComputedStyle(e).willChange; return w && w !== 'auto'; }).length,
  };
  let rmRules = 0, opaqueSheets = 0;
  const walk = (rules) => { for (const r of rules) { if (r.conditionText && /prefers-reduced-motion/.test(r.conditionText)) rmRules++; if (r.cssRules) walk(r.cssRules); } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { opaqueSheets++; } }
  out.motion.reducedMotionCssRules = rmRules;
  out.motion.unreadableStylesheets = opaqueSheets;

  const w = window;
  out.libraries = Object.entries({
    gsap: !!w.gsap, ScrollTrigger: !!(w.ScrollTrigger || (w.gsap && w.gsap.plugins && w.gsap.plugins.scrollTrigger)),
    three: !!(w.THREE || w.__THREE__), lenis: !!(w.lenis || w.Lenis || de.classList.contains('lenis')),
    locomotive: de.classList.contains('has-scroll-smooth') || !!document.querySelector('[data-scroll-container]'),
    barba: !!document.querySelector('[data-barba]'), swup: !!document.querySelector('#swup'),
    react: !!(document.querySelector('[data-reactroot]') || w.__REACT_DEVTOOLS_GLOBAL_HOOK__?.renderers?.size || [...document.querySelectorAll('body > div')].some((d) => Object.keys(d).some((k) => k.startsWith('__react')))),
    next: !!(w.__NEXT_DATA__ || w.__next_f), nuxt: !!(w.__NUXT__ || w.$nuxt), astro: !!document.querySelector('astro-island'),
    svelte: !!document.querySelector('[class*="svelte-"]'), vue: !!(w.__VUE__ || document.querySelector('[data-v-app]')),
    webflow: !!document.documentElement.getAttribute('data-wf-page'), framer: !!document.querySelector('[data-framer-name],#__framer-badge-container'),
    swiper: !!document.querySelector('.swiper'), lottie: !!(w.lottie || w.bodymovin || document.querySelector('lottie-player,dotlottie-player')),
    pixi: !!w.PIXI, spline: !!document.querySelector('spline-viewer'), rive: !!w.rive,
  }).filter(([, v]) => v).map(([k]) => k);

  const nav = performance.getEntriesByType('navigation')[0];
  const res = performance.getEntriesByType('resource');
  const byType = {};
  for (const r of res) { const t = r.initiatorType; byType[t] = byType[t] || { n: 0, kb: 0 }; byType[t].n++; byType[t].kb += (r.transferSize || 0) / 1024; }
  for (const k in byType) byType[k].kb = Math.round(byType[k].kb);
  out.perf = {
    lcp: window.__ff?.lcp || null,
    cls: window.__ff ? Number(window.__ff.cls.toFixed(3)) : null,
    longTasks: window.__ff?.longTasks ?? null,
    longTaskMs: window.__ff ? Math.round(window.__ff.longTaskMs) : null,
    domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
    loadMs: nav ? Math.round(nav.loadEventEnd) : null,
    requests: res.length,
    transferKBByType: byType,
    domNodes: document.getElementsByTagName('*').length,
    note: 'lab values from one headless run; cross-origin transfer sizes read 0 without Timing-Allow-Origin',
  };
  out.pageHeight = Math.max(de.scrollHeight, document.body.scrollHeight);
  return out;
};

const FOCUS_PROBE = () => {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const pick = (cs) => [cs.outlineStyle, cs.outlineWidth, cs.outlineColor, cs.boxShadow, cs.borderColor, cs.backgroundColor, cs.color, cs.textDecorationLine, cs.transform, cs.opacity, cs.clipPath, cs.clip, cs.top, cs.left, cs.width, cs.height, cs.visibility].join('|');
  const focused = pick(getComputedStyle(el));
  const r = el.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const inView = r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  const hit = inView ? document.elementFromPoint(Math.min(Math.max(cx, 0), innerWidth - 1), Math.min(Math.max(cy, 0), innerHeight - 1)) : null;
  const obscured = inView && hit && hit !== el && !el.contains(hit) && !hit.contains(el);
  const cs = getComputedStyle(el);
  const clear = Number(cs.opacity) < 0.05;
  let invisible = r.width < 1 || r.height < 1 || clear || cs.visibility === 'hidden' || !inView;
  // A native input made transparent under a drawn one (a custom checkbox, a slider's handle) shows its focus on the drawing.
  const drawn = clear && inView && el.matches('input, select') && el.parentElement ? [el.parentElement, ...el.parentElement.querySelectorAll('*')].filter((x) => x !== el).slice(0, 40) : [];
  const look = () => drawn.map((x) => ['', '::before', '::after'].map((ps) => pick(getComputedStyle(x, ps || null))).join()).join();
  const lit = look();
  el.blur();
  const blurred = pick(getComputedStyle(el));
  const proxy = drawn.length > 0 && lit !== look();
  if (proxy) invisible = false;
  el.focus();
  const name = (el.getAttribute('aria-label') || el.innerText || el.textContent || el.getAttribute('title') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  return { tag: el.tagName.toLowerCase(), name, indicator: proxy || focused !== blurred, obscured: !!obscured && !proxy, invisible };
};

async function wheelScroll(page, vp, isMobile) {
  const steps = 4;
  for (let s = 0; s < steps; s++) {
    if (isMobile) await page.evaluate((dy) => window.scrollBy(0, dy), Math.round(vp.height * 0.2));
    else await page.mouse.wheel(0, Math.round(vp.height * 0.2));
    await sleep(110);
  }
  await sleep(750);
}

async function auditViewport(browser, url, vp, dir, label) {
  const isMobile = vp.width < 900;
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile, hasTouch: isMobile, reducedMotion: 'no-preference' });
  await ctx.addInitScript(INIT_SCRIPT);
  const page = await ctx.newPage();
  const log = { consoleErrors: [], pageErrors: [], failedRequests: [], httpErrors: [] };
  page.on('console', (m) => { if (m.type() === 'error' && log.consoleErrors.length < 15) log.consoleErrors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => { if (log.pageErrors.length < 15) log.pageErrors.push(String(e.message || e).slice(0, 200)); });
  page.on('requestfailed', (r) => { if (log.failedRequests.length < 15) log.failedRequests.push(`${r.failure()?.errorText} ${r.url().slice(0, 120)}`); });
  page.on('response', (r) => { if (r.status() >= 400 && log.httpErrors.length < 15) log.httpErrors.push(`${r.status()} ${r.url().slice(0, 120)}`); });
  const result = { viewport: `${vp.width}x${vp.height}`, shots: [], ...log };
  try {
    const resp = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    if (resp && resp.status() >= 400) result.navigationError = `HTTP ${resp.status()}`;
  } catch (e) {
    const msg = String(e.message || e).split('\n')[0];
    // A load timeout still leaves a usable page; resolution/connection failures do not.
    if (/ERR_|NS_ERROR|Cannot navigate|net::/.test(msg) || !/Timeout/i.test(msg)) {
      result.navigationError = msg;
      await ctx.close();
      return result;
    }
    result.loadTimeout = true;
  }
  await sleep(opts.wait);
  // Fonts settle before anything is measured, or a fallback face is measured as the design.
  await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))])).catch(() => {});
  const shot = async (name) => {
    const f = path.join(dir, `${label}-${name}.jpg`);
    try { await page.screenshot({ path: f, type: 'jpeg', quality: 72 }); result.shots.push(f); } catch (e) { result.shotError = String(e.message || e).split('\n')[0]; }
  };
  await shot('00-top');
  if (opts.fullPage) {
    const f = path.join(dir, `${label}-full.jpg`);
    try { await page.screenshot({ path: f, type: 'jpeg', quality: 60, fullPage: true }); result.shots.push(f); } catch { /* very tall pages can fail */ }
  }
  for (let i = 1; i <= opts.scrollShots; i++) {
    await wheelScroll(page, vp, isMobile);
    await shot(String(i).padStart(2, '0') + '-scroll');
  }
  result.scrollYAfter = await page.evaluate(() => Math.round(window.scrollY)).catch(() => null);
  try { Object.assign(result, await page.evaluate(COLLECT, { isMobile, deviceWidth: vp.width })); } catch (e) { result.collectError = String(e.message || e).split('\n')[0]; }
  await holdAt(page, 0).catch(() => {});   // the wheel above may still be gliding, and would take the first jump back
  if (opts.planTiles > 0 && !result.collectError) {
    try {
      result.plan = await capturePlan(page, vp, dir, label);
      await page.evaluate(() => window.scrollTo(0, 0));
      await sleep(250);
      result.design = await page.evaluate(DOM_FACTS);
      result.layout = rasterOf(await page.evaluate(LAYOUT_FACTS).catch(() => null));   // where things stand, for the anti-clone check (uniqueness.mjs)
      const distinct = new Set(result.plan.collisions.map((c) => c.replace(/^screen \d+: /, '')));   // the same pair can show on two overlapping samples
      result.design.layering.textCollisions = distinct.size;
      result.design.layering.collisionSamples = result.plan.collisions.slice(0, 4);
    } catch (e) { result.designError = String(e.message || e).split('\n')[0]; }
    // Defects a still can hide: content that stays invisible on screen, and pictures shown badly.
    // A check that breaks on this page has found nothing out, which is not the same as finding nothing: it is named in the summary.
    const missed = (what, e) => (result.notMeasured ||= []).push(`${what} (${String(e.message || e).split('\n')[0].slice(0, 90)})`);
    if (result.designError) missed('design facts', result.designError);
    try { result.unrevealed = await revealPass(page, vp.height); } catch (e) { result.unrevealedError = String(e.message || e).split('\n')[0]; missed('content never revealed', e); }
    try { result.imagePresentation = await page.evaluate(IMAGE_FACTS); } catch (e) { missed('how the images are shown', e); }
    try { result.clippedText = await page.evaluate(CLIPPED_TEXT); } catch (e) { missed('letters cut off', e); }
    try { await page.evaluate(() => window.scrollTo(0, 0)); result.taste = await page.evaluate(TASTE_FACTS); } catch (e) { missed('taste measures', e); }
    try { Object.assign(result, await page.evaluate(PICTURES_AND_WEIGHT)); } catch (e) { missed('pictures and weight', e); }
  }
  result.consoleErrors = log.consoleErrors; result.pageErrors = log.pageErrors;
  await ctx.close();
  return result;
}

// One screenshot per screen from top to bottom (evenly sampled on very long pages):
// the page as a jury scrolls it, and the source of the pacing facts.
async function capturePlan(page, vp, dir, label) {
  const height = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));
  const screens = Math.max(1, Math.ceil(height / vp.height));
  const n = Math.min(opts.planTiles, screens);
  const files = []; const collisions = new Set(); const over = []; let restless = 0;
  for (let i = 0; i < n; i++) {
    const y = n === 1 ? 0 : Math.round(((height - vp.height) * i) / (n - 1));
    await page.evaluate((to) => window.scrollTo(0, to), y);
    await sleep(200);
    // Photographed at rest. A page that never rests (a band that runs, a film) is not waited for on every screen.
    if (restless < 2 && !(await waitStill(page)).rest) restless++; else if (restless >= 2) await sleep(700);
    const f = path.join(dir, `${label}-plan-${String(i + 1).padStart(2, '0')}.jpg`);
    await page.screenshot({ path: f, type: 'jpeg', quality: 60 });
    files.push(f);
    const lines = await page.evaluate(TEXT_OVER_PICTURE).catch(() => []);
    if (lines.length && over.length < 8) {
      await page.evaluate(TEXT_OFF, true);
      const off = await page.screenshot({ type: 'jpeg', quality: 70 }).catch(() => null);
      await page.evaluate(TEXT_OFF, false);
      if (off) over.push({ on: dataUri(f), off: `data:image/jpeg;base64,${off.toString('base64')}`, lines });
    }
    for (const pair of await page.evaluate(TEXT_COLLISIONS).catch(() => [])) collisions.add(`screen ${i + 1}: ${pair}`);
  }
  return { files, screens, sampled: n < screens, collisions: [...collisions].slice(0, 20), over };
}

// Pixel facts for every plan tile, read back through a blank helper page.
async function addPixelFacts(browser, report) {
  const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
  try {
    for (const v of report.viewports) {
      if (!v.design || !v.plan || v.design.read) continue;
      const tiles = await page.evaluate(PIXEL_FACTS, v.plan.files.map(dataUri));
      // The pictures of the screens without text are only for this reading; they do not belong in the report.
      v.design.layering.unreadableOverPicture = v.plan.over && v.plan.over.length ? await page.evaluate(READ_OVER_PICTURE, v.plan.over).catch(() => []) : [];
      delete v.plan.over;
      const pace = pacing(tiles);
      const fold = { ...tiles[0] }; delete fold.grid;
      v.design.firstScreen = fold;
      v.design.pacing = pace;
      v.design.read = describeDesign(v.design, fold, pace);
    }
  } finally { await page.close(); }
}

// first.jpg: the first screen at every viewport, plus a blurred greyscale copy
// (the squint test). Read this before anything else.
async function makeFirst(browser, report, dir) {
  const tops = report.viewports.filter((v) => !v.navigationError && v.shots && v.shots[0]).map((v) => ({ label: v.viewport, file: v.shots[0] }));
  if (!tops.length) return null;
  const fig = (t, h) => `<figure><img style="height:${h}px" src="${dataUri(t.file)}"><figcaption>${esc(t.label)}</figcaption></figure>`;
  const html = `<!doctype html><meta charset="utf-8"><style>${SHEET_CSS}</style><h1>first screen</h1>
    <div class="row">${tops.map((t) => fig(t, 560)).join('')}</div>
    <h2>squint: masses and hierarchy only</h2><div class="row squint">${tops.map((t) => fig(t, 240)).join('')}</div>`;
  return renderHtml(browser, html, path.join(dir, 'first.jpg'));
}

// flatplan.jpg: every sampled screen in reading order, small, so the page's
// pacing can be judged as a sequence.
async function makeFlatplan(browser, report, dir) {
  const rows = report.viewports.filter((v) => v.plan && v.plan.files.length > 1);
  if (!rows.length) return null;
  const html = `<!doctype html><meta charset="utf-8"><style>${SHEET_CSS} .plan{display:flex;flex-wrap:wrap;gap:6px;max-width:1900px}</style><h1>flatplan</h1>${rows.map((v) => {
    const w = parseInt(v.viewport, 10) < 900 ? 120 : 250;
    return `<h2>${esc(v.viewport)} · ${v.plan.screens} screen(s)${v.plan.sampled ? `, ${v.plan.files.length} sampled` : ''}</h2><div class="plan">${v.plan.files.map((f, i) => `<figure><img style="width:${w}px" src="${dataUri(f)}"><figcaption>${i + 1}</figcaption></figure>`).join('')}</div>`;
  }).join('')}`;
  return renderHtml(browser, html, path.join(dir, 'flatplan.jpg'), { quality: 66 });
}

async function auditFocus(browser, url, vp) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const items = [];
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    await sleep(opts.wait);
    for (let i = 0; i < opts.focusSteps; i++) {
      await page.keyboard.press('Tab');
      await sleep(60);
      // With scroll-behavior: smooth the page is still travelling to the control: read it where it arrives.
      for (let was = null, n = 0; n < 20; n++) { const y = await page.evaluate(() => scrollX + scrollY).catch(() => 0); if (y === was) break; was = y; await sleep(60); }
      const p = await page.evaluate(FOCUS_PROBE).catch(() => null);
      if (p) items.push(p);
    }
  } catch (e) {
    items.push({ error: String(e.message || e).split('\n')[0] });
  }
  await ctx.close();
  const real = items.filter((x) => !x.error);
  return {
    stops: real.length,
    noVisibleIndicator: real.filter((x) => !x.indicator && !x.invisible).map((x) => `${x.tag} "${x.name}"`).slice(0, 10),
    focusOnInvisible: real.filter((x) => x.invisible).map((x) => `${x.tag} "${x.name}"`).slice(0, 10),
    obscured: real.filter((x) => x.obscured && !x.invisible).map((x) => `${x.tag} "${x.name}"`).slice(0, 10),
    order: real.slice(0, 15).map((x) => `${x.tag}:${x.name}`),
    errors: items.filter((x) => x.error).map((x) => x.error),
  };
}

async function auditReduced(browser, url, vp, dir) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await ctx.addInitScript(INIT_SCRIPT);
  const page = await ctx.newPage();
  const res = {};
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    await sleep(opts.wait);
    const f = path.join(dir, 'reduced-motion-00-top.jpg');
    await page.screenshot({ path: f, type: 'jpeg', quality: 72 });
    res.shot = f;
    await wheelScroll(page, vp, false);
    if (opts.planTiles > 0) res.unrevealed = await revealPass(page, vp.height).catch(() => null);   // a reveal that reduced motion switched off but left hidden
    Object.assign(res, await page.evaluate(() => {
      const a = document.getAnimations ? document.getAnimations() : [];
      return { runningAnimations: a.filter((x) => x.playState === 'running').length, reducedMotionQueriesJS: window.__ff ? window.__ff.mq.filter((q) => /reduced-motion/.test(q)).length : null };
    }));
  } catch (e) {
    res.error = String(e.message || e).split('\n')[0];
  }
  await ctx.close();
  return res;
}

// How things enter: a fresh page at the widest viewport, scrolled with the wheel from the top, so
// reveals that fire once have not already fired. Counts fade-ups, clips, scales and the rest.
async function auditReveals(browser, url, vp) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  await ctx.addInitScript(INIT_SCRIPT);
  const page = await ctx.newPage();
  let res = null;
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    await sleep(opts.wait);
    // A page built with the kit says when its parts are mounted; read the entrances after that, not before.
    await page.waitForFunction(() => !document.documentElement.classList.contains('ff-js') || document.documentElement.classList.contains('ff-ready'), null, { timeout: 8000 }).catch(() => {});
    await page.mouse.move(vp.width / 2, vp.height / 2).catch(() => {});
    res = await revealVocabulary(page, vp.height);
    if (res && !res.error) res.pace = await page.evaluate(PACE).catch(() => null);
  } catch (e) {
    res = { error: String(e.message || e).split('\n')[0] };
  }
  await ctx.close();
  return res;
}

// The budget every register shares (floor.md G10). Only bytes and layout shift block, because they are the
// same on every machine; frame times under a software-rendered WebGL are not, so they stay findings.
// A job may carry more weight when its user asked for it (start.mjs --limits); the summary then says so.
const SET = limitsFor(), LIMIT = { ...NORMAL, ...SET };
export const BUDGET = { imageKb: LIMIT['image-kb'], imagesKb: LIMIT['images-kb'], scriptKb: LIMIT['script-kb'], cls: 0.25 };
const own = (k) => (SET[k] === undefined ? '' : ', set for this job');
function overBudget(v) {
  const w = v.weight, b = [];
  if (w) {
    if (w.heaviest && w.heaviest.kb > BUDGET.imageKb) b.push(`${w.heaviest.file} weighs ${w.heaviest.kb} KB (limit ${BUDGET.imageKb}${own('image-kb')})`);
    if (w.kb.image > BUDGET.imagesKb) b.push(`images weigh ${w.kb.image} KB (limit ${BUDGET.imagesKb}${own('images-kb')})`);
    if (w.kb.script > BUDGET.scriptKb) b.push(`scripts weigh ${w.kb.script} KB compressed (limit ${BUDGET.scriptKb}${own('script-kb')})`);
  }
  if (v.perf?.cls > BUDGET.cls) b.push(`layout shift ${v.perf.cls} (limit ${BUDGET.cls})`);
  return b;
}

// What fails the floor outright, as recorded for the finish gate. The heuristic
// contrast count and the lab LCP stay findings for judgement, not blockers.
function floorBlockers(r) {
  if (r.unreachable) return ['unreachable'];
  const b = [];
  for (const v of r.viewports) {
    const at = (t) => b.push(`${v.viewport}: ${t}`);
    if (v.navigationError) { at(`navigation failed (${v.navigationError})`); continue; }
    if (v.pageErrors?.length) at(`${v.pageErrors.length} uncaught error(s)`);
    if (v.horizontalOverflowPx > 1) at(`horizontal overflow ${v.horizontalOverflowPx}px`);
    if (v.h1Count !== 1) at(`h1 count ${v.h1Count}`);
    if (v.unnamedControls?.length) at(`${v.unnamedControls.length} control(s) without a name`);
    if (v.images?.missingAlt?.length) at(`${v.images.missingAlt.length} image(s) without alt`);
    if (v.images?.broken?.length) at(`${v.images.broken.length} broken image(s)`);
    if (v.unrevealed?.count) at(`${v.unrevealed.count} element(s) never revealed`);
    if (v.imagePresentation?.distorted?.length) at('distorted images');
    if (v.fonts?.failed?.length) at(`font faces failed: ${v.fonts.failed.join(', ')}`);
    if (v.zoomBlocked) at('zoom blocked');
    if (v.clippedText?.length) at(`text cut off: "${v.clippedText[0].text}" (${v.clippedText[0].cut}px ${v.clippedText[0].way}, by ${v.clippedText[0].by})`);
    for (const t of overBudget(v)) at(t);
  }
  return [...new Set(b)];
}

// The pictures at the widest width, for the gate's imagery check.
function pictureFacts(r) {
  const v = [...r.viewports].reverse().find((x) => x.pictures);
  return v ? { ...v.pictures, firstScreenShare: v.design?.media?.firstScreenShare ?? null, pageShare: v.design?.media?.areaShare ?? null } : null;
}

function summarize(r) {
  const L = [];
  const flag = (cond, text) => { if (cond) L.push('  ! ' + text); };
  L.push(`\n== ${r.url}`);
  L.push(`   out: ${r.dir}`);
  if (r.first) L.push(`   first: ${r.first}  (view this first, before re-reading the concept)`);
  if (r.flatplan) L.push(`   flatplan: ${r.flatplan}  (the whole page as a sequence)`);
  if (r.sheet) L.push(`   sheet: ${r.sheet}  (scroll and responsive detail)`);
  if (r.unreachable) {
    L.push(`  ! UNREACHABLE: ${r.viewports[0].navigationError} (nothing was audited)`);
    return L.join('\n');
  }
  for (const v of r.viewports) {
    if (v.navigationError) { L.push(`-- ${v.viewport}\n  ! navigation failed: ${v.navigationError}`); continue; }
    L.push(`-- ${v.viewport}  "${(v.title || '').slice(0, 60)}"  height=${v.pageHeight}px  scrollY(after)=${v.scrollYAfter}${v.loadTimeout ? '  (load event timed out; audited anyway)' : ''}`);
    L.push(`   fonts: body=${v.fonts?.body} h1=${v.fonts?.h1} | loaded: ${(v.fonts?.loaded || []).join(', ')}`);
    L.push(`   libs: ${(v.libraries || []).join(', ') || 'none detected'} | canvas=${v.motion?.canvases} webgl=${v.motion?.webglContexts} anims=${v.motion?.runningAnimations} (infinite ${v.motion?.infiniteAnimations}) will-change=${v.motion?.willChangeElements}`);
    L.push(`   perf: LCP=${v.perf?.lcp?.t ?? '?'}ms (${v.perf?.lcp?.el ?? '?'}) CLS=${v.perf?.cls} longTasks=${v.perf?.longTasks}/${v.perf?.longTaskMs}ms requests=${v.perf?.requests} DOM=${v.perf?.domNodes}`);
    L.push(`   palette text: ${(v.palette?.text || []).slice(0, 3).join(' · ')}`);
    L.push(`   palette bg:   ${(v.palette?.backgrounds || []).slice(0, 3).join(' · ')}`);
    L.push(`   structure: h1=${v.h1Count} skips=${v.headingLevelSkips} landmarks=${JSON.stringify(v.landmarks)} skipLink=${v.skipLink} lang=${v.lang}`);
    flag(v.pageErrors?.length, `uncaught errors: ${v.pageErrors.slice(0, 3).join(' | ')}`);
    flag(v.consoleErrors?.length, `console errors (${v.consoleErrors.length}): ${v.consoleErrors.slice(0, 2).join(' | ')}`);
    flag(v.httpErrors?.length, `HTTP errors: ${v.httpErrors.slice(0, 3).join(' | ')}`);
    flag(v.horizontalOverflowPx > 1, `horizontal overflow ${v.horizontalOverflowPx}px${v.layoutViewportWidth > parseInt(v.viewport) ? ' (mobile browser zoomed out to ' + v.layoutViewportWidth + 'px)' : ''}: ${(v.overflowOffenders || []).slice(0, 3).join('; ')}`);
    flag(v.nestedScroller, `the document does not scroll: ${v.nestedScroller?.el} scrolls ${v.nestedScroller?.scrollHeight}px inside it, so the flatplan, scroll shots and reveal check saw one screen. Judge the rest by hand, and say so`);
    flag(v.notMeasured?.length, `not measured on this page, so check by hand: ${(v.notMeasured || []).join('; ')}`);
    flag(v.h1Count !== 1, `h1 count = ${v.h1Count}`);
    flag(v.unnamedControls?.length, `controls without accessible name: ${v.unnamedControls.slice(0, 5).join(', ')}`);
    flag(v.images?.missingAlt?.length, `images missing alt: ${v.images.missingAlt.length}`);
    flag(v.images?.lazyAboveFold, `lazy-loaded images above the fold: ${v.images.lazyAboveFold}`);
    flag(v.images?.broken?.length, `broken images (loaded, nothing decoded): ${v.images.broken.slice(0, 4).join(', ')}`);
    flag(v.images?.pending, `images still loading after the settle time: ${v.images.pending}`);
    flag(v.unrevealed?.count, `content never revealed: ${v.unrevealed?.count} element(s) still invisible when scrolled into view and given time to settle: ${(v.unrevealed?.samples || []).slice(0, 3).join('; ')}`);
    flag(v.imagePresentation?.distorted?.length, `images out of proportion (object-fit: fill): ${(v.imagePresentation?.distorted || []).slice(0, 2).join('; ')}`);
    flag(v.clippedText?.length, `letters cut off: ${(v.clippedText || []).slice(0, 3).map((c) => `"${c.text}" ${c.cut}px ${c.way}, by ${c.by}`).join('; ')}`);
    flag(v.imagePresentation?.soft?.length, `images shown larger than their files: ${(v.imagePresentation?.soft || []).slice(0, 2).join('; ')}`);
    flag(v.fonts?.failed?.length, `font faces that failed to load: ${v.fonts.failed.join(', ')}`);
    flag(v.fonts?.fallback?.length, `showing a fallback face: ${v.fonts.fallback.join('; ')}`);
    flag(v.smallTargets?.count, `targets < 24px (WCAG 2.5.8 candidates): ${v.smallTargets?.count} e.g. ${(v.smallTargets?.samples || []).slice(0, 3).join(', ')}`);
    flag(v.design?.layering?.unreadableOverPicture?.length, `words on a picture that cannot be read: ${(v.design?.layering?.unreadableOverPicture || []).slice(0, 3).join('; ')}`);
    flag(v.contrast?.belowAA, `text below AA contrast (heuristic): ${v.contrast?.belowAA}/${v.contrast?.checked} e.g. ${(v.contrast?.samples || []).slice(0, 2).join('; ')}`);
    flag(v.zoomBlocked, 'viewport meta blocks zoom');
    flag(v.deadLinks, `dead links (href="#"/javascript:): ${v.deadLinks}`);
    if (v.pictures) L.push(`   pictures: ${v.pictures.raster} image(s) · ${v.pictures.video} film · ${v.pictures.canvas} canvas | weight: ${v.weight.totalKb} KB (images ${v.weight.kb.image}, scripts ${v.weight.kb.script}, fonts ${v.weight.kb.font})${v.weight.unsized ? `; ${v.weight.unsized} file(s) hid their size` : ''}`);
    flag(v.weight?.oversizedCount, `images much larger than they are shown: ${v.weight?.oversizedCount} e.g. ${(v.weight?.oversized || []).slice(0, 2).join('; ')}`);
    flag(v.weight?.kb.image > BUDGET.imagesKb / 2 && v.weight?.kb.image <= BUDGET.imagesKb, `images weigh ${v.weight?.kb.image} KB: past half the budget (${BUDGET.imagesKb} KB)`);
    flag(v.perf?.cls > 0.1, `CLS ${v.perf?.cls} > 0.1`);
    const pace = v.design?.motion?.reveals?.pace; if (pace) L.push(`   scroll: ${pace.frames} frames, ${pace.median} ms each, ${Math.round(pace.late * 100)}% late${pace.worst ? `, most at ${pace.worst.at} (${Math.round(pace.worst.late * 100)}%)` : ''}`);
    flag(pace && pace.late > 0.08 && pace.worst, `the scroll stumbles at ${pace?.worst?.at} (${Math.round((pace?.worst?.late || 0) * 100)}% of its frames came late, drawn without a graphics card): look at what runs there`);
    flag(v.perf?.lcp?.t > 2500, `LCP ${v.perf?.lcp?.t}ms > 2500ms (lab, unthrottled)`);
  }
  for (const e of r.evidenceErrors || []) L.push(`  ! evidence not composed (${e}). Judge from the screenshots in the output folder and say so.`);
  const designed = r.viewports.filter((v) => v.design && v.design.read);
  if (designed.length) {
    const wide = designed[designed.length - 1], narrow = designed[0];
    L.push(`-- design facts ${wide.viewport}  (facts, not verdicts: read them by register in references/jury.md)`);
    for (const line of wide.design.read.lines) L.push('   ' + line);
    if (narrow !== wide) {
      L.push(`-- design facts ${narrow.viewport}`);
      for (const line of narrow.design.read.lines.filter((x) => /^(scale|alignment|first screen|pacing)/.test(x))) L.push('   ' + line);
    }
    const seen = new Set();
    for (const v of [wide, narrow]) for (const q of v.design.read.questions) {
      if (seen.has(q.id)) continue;
      seen.add(q.id);
      L.push(`  ? [${q.id}] ${q.text}${v === narrow && narrow !== wide ? `  (${narrow.viewport})` : ''}`);
    }
  }
  if (r.focus) {
    L.push(`-- keyboard: ${r.focus.stops} tab stops; first: ${r.focus.order.slice(0, 6).join(' → ')}`);
    flag(r.focus.noVisibleIndicator.length, `no visible focus change: ${r.focus.noVisibleIndicator.slice(0, 5).join(', ')}`);
    flag(r.focus.focusOnInvisible.length, `focus lands on invisible/off-screen elements: ${r.focus.focusOnInvisible.slice(0, 5).join(', ')}`);
    flag(r.focus.obscured.length, `focused element covered by other content: ${r.focus.obscured.slice(0, 5).join(', ')}`);
    flag(r.focus.stops === 0, 'no focusable elements reached with Tab');
  }
  if (r.reduced) {
    const d = r.viewports[r.viewports.length - 1]?.motion || {};
    L.push(`-- reduced motion: running anims ${d.runningAnimations} → ${r.reduced.runningAnimations ?? '?'}; CSS rules=${d.reducedMotionCssRules} (unreadable sheets ${d.unreadableStylesheets}); JS queries=${r.reduced.reducedMotionQueriesJS}`);
    flag(!d.reducedMotionCssRules && !r.reduced.reducedMotionQueriesJS, 'no prefers-reduced-motion handling detected in readable CSS or matchMedia calls');
    flag(r.reduced.unrevealed?.count, `under reduced motion, content stays hidden: ${(r.reduced.unrevealed?.samples || []).slice(0, 3).join('; ')}`);
  }
  return L.join('\n');
}

let browser = await launch('audit_page', opts.chromium);
// The first page a browser draws also pays for starting its compositor, a second or more. Draw one first, so the first width is not charged for it.
await (async () => { const p = await browser.newPage({ viewport: { width: 800, height: 600 } }); await p.setContent('<body style="perspective:600px;background:linear-gradient(#fff,#999)"><h1 style="font-size:200px;transform:rotateX(40deg);will-change:transform">Warm</h1><svg width="400" height="200"><circle cx="90" cy="90" r="80"/></svg>'); await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await p.screenshot(); await p.close(); })().catch(() => {});
const vps = opts.viewports.split(',').map((s) => { const [w, h] = s.toLowerCase().split('x').map(Number); return { width: w, height: h }; }).sort((a, b) => a.width - b.width);
const reports = [];
for (const raw of opts.urls) {
  const url = toUrl(raw);                                  // named in the report
  const page = await openTarget(raw, firstHttp);           // and opened: a local file over loopback http
  const dir = opts.out ? (opts.urls.length > 1 ? path.join(opts.out, slug(url)) : opts.out) : outDir('audit', `${slug(url)}-${stamp()}`);
  fs.mkdirSync(dir, { recursive: true });
  const report = { url, dir, at: new Date().toISOString(), viewports: [] };
  for (const vp of vps) report.viewports.push(await auditViewport(browser, page.url, vp, dir, `${vp.width}`));
  report.unreachable = report.viewports.every((v) => v.navigationError);
  if (!report.unreachable) {
    report.focus = await auditFocus(browser, page.url, vps[vps.length - 1]);
    if (opts.reduced) report.reduced = await auditReduced(browser, page.url, vps[vps.length - 1], dir);
    if (opts.planTiles > 0) {
      report.reveals = await auditReveals(browser, page.url, vps[vps.length - 1]);
      const wideV = report.viewports[report.viewports.length - 1];
      if (wideV && wideV.design && wideV.design.motion && report.reveals && !report.reveals.error) wideV.design.motion.reveals = report.reveals;
    }
  }
  for (const v of report.viewports) if (v.design && v.palette) v.design.palette = v.palette;   // the computed colours, for the default-palette question
  // Compose the evidence. Each piece is independent: a sheet that cannot be drawn must not cost the design facts.
  const compose = async () => {
    const failed = [];
    const step = async (name, fn) => { try { return await fn(); } catch (e) { failed.push(`${name}: ${String(e.message || e).split('\n')[0]}`); return null; } };
    const shots = fs.readdirSync(dir).filter((f) => /\.jpg$/.test(f) && !/full|sheet|plan|first/.test(f)).map((f) => path.join(dir, f));
    if (shots.length && !report.sheet) report.sheet = await step('contact sheet', () => makeSheet(browser, shots, path.join(dir, 'sheet.jpg'), url));
    if (!report.unreachable && opts.planTiles > 0) {
      await step('pixel facts', () => addPixelFacts(browser, report));
      if (!report.first) report.first = await step('first screen', () => makeFirst(browser, report, dir));
      if (!report.flatplan) report.flatplan = await step('flatplan', () => makeFlatplan(browser, report, dir));
    }
    return failed;
  };
  let failed = await compose();
  if (failed.length) {   // a heavy WebGL page can leave the browser unable to paint: try once more in a fresh one, and keep it for the next URL
    await browser.close().catch(() => {});
    browser = await launch('audit_page', opts.chromium);
    failed = await compose();
  }
  if (failed.length) report.evidenceErrors = failed;
  fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify(report, null, 2));
  reports.push(report);
  await page.close();
  const blockers = floorBlockers(report);
  record('audit page', { target: raw, url, pass: !blockers.length, blockers: blockers.slice(0, 12), widths: report.viewports.map((v) => v.viewport), reduced: !!report.reduced, reducedHidden: report.reduced?.unrevealed?.count || 0, pictures: pictureFacts(report), report: path.join(dir, 'report.json') });
  if (!opts.json) console.log(summarize(report) + `\n   FLOOR (hard blockers): ${blockers.length ? 'FAIL: ' + blockers.slice(0, 6).join('; ') : 'none found'}`);
}
await browser.close();
if (opts.json) console.log(JSON.stringify(reports, null, 2));
if (reports.some((r) => r.unreachable)) process.exitCode = 1;   // nothing was seen of that page, so nothing about it has passed
