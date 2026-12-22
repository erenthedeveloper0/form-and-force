#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Deal a palette as tokens, not as adjectives. A palette is a strategy (how much
// of the page is colour and where it sits) and a hue (which colour), computed in
// OKLCH so lightness means what it says, then corrected until every text pair
// passes WCAG contrast. start.mjs deals one per frame; you can also run it alone.
//
// Why a script: asked for colour, an agent picks the same few palettes every
// time. Today that is cream paper with a terracotta accent, or near-black with a
// violet glow. Hue is drawn away from those defaults and from your recent
// projects, and each frame of a hand gets a different strategy.
//
// Usage:
//   node palette.mjs [--strategy <id>] [--hue <deg>] [--seed <text>] [--avoid 30,140] [--json]
//   node palette.mjs strategies
//   node palette.mjs check <ground hex> <ink hex>    contrast of one pair
// Zero dependencies; Node 18+.

import crypto from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

// ---- colour maths (OKLab: Björn Ottosson, 2020) --------------------------
const toLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function oklchToLinear(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
const inGamut = (rgb) => rgb.every((v) => v >= -1e-4 && v <= 1 + 1e-4);

// The colour at L and h with as much of C as sRGB can show.
export function fit(L, C, h) {
  if (inGamut(oklchToLinear(L, C, h))) return { L, C, h };
  let lo = 0, hi = C;
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (inGamut(oklchToLinear(L, mid, h))) lo = mid; else hi = mid; }
  return { L, C: lo, h };
}
export function hex({ L, C, h }) {
  const rgb = oklchToLinear(L, C, h).map((v) => Math.round(Math.min(1, Math.max(0, toGam(Math.min(1, Math.max(0, v))))) * 255));
  return '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
}
export function hexToOklch(hx) {
  const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(String(hx).trim());
  if (!m) return null;
  let s = m[1]; if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  const [r, g, b] = [0, 2, 4].map((i) => toLin(parseInt(s.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const mm = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const ss = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * mm - 0.0040720468 * ss;
  const A = 1.9779984951 * l - 2.428592205 * mm + 0.4505937099 * ss;
  const B = 0.0259040371 * l + 0.7827717662 * mm - 0.808675766 * ss;
  return { L, C: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}
export function luminance(hx) {
  const s = hx.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => toLin(parseInt(s.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
// Move a colour's lightness away from the ground until the pair reaches the
// target. If that runs out of lightness first (a light accent on a light-mid
// ground), try the other side of the ground; keep whichever gets furthest.
export function ensure(col, groundHex, target) {
  const gL = hexToOklch(groundHex).L;
  const walk = (dir) => {
    let c = fit(col.L, col.C, col.h);
    for (let i = 0; i < 100 && contrast(hex(c), groundHex) < target; i++) {
      const L = Math.min(0.995, Math.max(0.005, c.L + dir * 0.01));
      if (L === c.L) break;
      c = fit(L, col.C, col.h);
    }
    return c;
  };
  const first = walk(col.L >= gL ? 1 : -1);
  if (contrast(hex(first), groundHex) >= target) return first;
  const other = walk(col.L >= gL ? -1 : 1);
  return contrast(hex(other), groundHex) > contrast(hex(first), groundHex) ? other : first;
}
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };

// ---- what agents default to ----------------------------------------------
// Colours dealt only when asked for: the violet-indigo of generated tech pages,
// and the muted terracotta-rust that generated portfolios put on cream (a vivid
// signal red or orange is not that, so it stays in).
export const DEFAULT_BANDS = [
  { from: 262, to: 318, minC: 0.06, maxC: 1, why: 'violet and indigo, the generated-tech default' },
  { from: 22, to: 50, minC: 0.07, maxC: 0.19, why: 'muted terracotta and rust, the generated-portfolio accent on cream' },
];
// A pale ground with visible colour in it at these hues is cream, the ground those portfolios stand on.
export const CREAM = { from: 55, to: 105 };
const inDefault = (h, C = 0.1) => DEFAULT_BANDS.find((b) => h >= b.from && h <= b.to && C >= b.minC && C <= b.maxC);
export const defaultBand = (h, C) => inDefault(h, C) || null;
export const isCream = ({ L, C, h }) => L >= 0.88 && C >= 0.015 && h >= CREAM.from && h <= CREAM.to;
// Turn a colour out of a default band, keeping its lightness and chroma.
const clear = (c) => { const b = inDefault(Math.round(c.h), c.C); return b ? fit(c.L, c.C, (b.to + 14) % 360) : c; };

// ---- strategies ------------------------------------------------------------
// Each says how colour is spent. L and C are ranges [min, max]; the seed picks inside them.
export const STRATEGIES = {
  'paper-and-signal': {
    say: 'An almost colourless ground and ink; one saturated signal colour, used for one job only (the action, the index number, the live state).',
    ground: { L: [0.965, 0.985], C: [0.004, 0.01] }, ink: { L: [0.16, 0.22], C: [0.008, 0.02] }, accent: { L: [0.6, 0.72], C: [0.18, 0.25], shift: [-180, 180] },
    registers: ['quiet', 'composed', 'expressive', 'radical'],
  },
  'tinted-paper': {
    say: 'The ground itself is the colour: a pale, clearly tinted paper. Ink is a deep shade of a related hue; no separate accent.',
    ground: { L: [0.9, 0.94], C: [0.022, 0.04] }, ink: { L: [0.2, 0.27], C: [0.04, 0.08], shift: [0, 30] }, accent: { L: [0.42, 0.5], C: [0.1, 0.15], shift: [-30, 30] },
    registers: ['quiet', 'composed', 'expressive', 'radical'],
  },
  'deep-ground': {
    say: 'A dark ground with a hue in it (not neutral grey, not black), light ink and one bright accent.',
    ground: { L: [0.15, 0.21], C: [0.02, 0.045] }, ink: { L: [0.92, 0.96], C: [0.008, 0.02] }, accent: { L: [0.8, 0.88], C: [0.1, 0.17], shift: [-50, 50] },
    registers: ['quiet', 'composed', 'expressive', 'radical'],
  },
  'painted-room': {
    say: 'A dark ground that is plainly a colour, like a painted wall (bottle green, oxblood, ultramarine): never near black. Pale ink of the same hue, and an accent that is a lighter relative of the wall.',
    ground: { L: [0.31, 0.39], C: [0.07, 0.11] }, ink: { L: [0.94, 0.97], C: [0.01, 0.025] }, accent: { L: [0.8, 0.87], C: [0.08, 0.13], shift: [-35, 35] },
    registers: ['quiet', 'composed', 'expressive', 'radical'],
  },
  'ink-alone': {
    say: 'No accent at all: a clean ground and one ink. Every colour on the page belongs to the pictures or the material shown; links and states are said by rule, weight and reversal.',
    ground: { L: [0.955, 0.985], C: [0.002, 0.007] }, ink: { L: [0.13, 0.19], C: [0.004, 0.014] }, accent: { L: [0.24, 0.32], C: [0.004, 0.014] },
    registers: ['quiet', 'composed', 'expressive', 'radical'],
  },
  'colour-field': {
    say: 'Whole screens of one saturated colour, with ink at the end of the scale that reads on it. Colour is the composition.',
    ground: { L: [0.72, 0.83], C: [0.09, 0.15] }, ink: { L: [0.12, 0.17], C: [0.01, 0.03] }, accent: { L: [0.95, 0.98], C: [0.005, 0.02] },
    yellow: { L: [0.84, 0.88], C: [0.16, 0.18] },      // yellow is only yellow when it is light: at the depth of the other hues it is mud
    registers: ['expressive', 'radical'],
  },
  'duotone': {
    say: 'Two hues only, far apart on the wheel: one is the light ground, the other is the ink and the accent at two lightnesses. Images are toned into the pair.',
    ground: { L: [0.92, 0.96], C: [0.02, 0.04] }, ink: { L: [0.24, 0.32], C: [0.08, 0.14], shift: [150, 210] }, accent: { L: [0.5, 0.6], C: [0.14, 0.2], shift: [150, 210] },
    registers: ['expressive', 'radical'],
  },
  'ink-on-stone': {
    say: 'A mid-light grey with a hue in it (stone, concrete, fog), near-black ink and a muted accent from the same family. Material, not colour.',
    ground: { L: [0.84, 0.89], C: [0.01, 0.025] }, ink: { L: [0.14, 0.19], C: [0.01, 0.02] }, accent: { L: [0.45, 0.55], C: [0.06, 0.1], shift: [-20, 20] },
    registers: ['quiet', 'composed', 'expressive', 'radical'],
  },
};

function rng(seedText) {
  let h = crypto.createHash('sha256').update(String(seedText)).digest();
  let i = 0;
  return () => {
    if (i + 4 > h.length) { h = crypto.createHash('sha256').update(h).digest(); i = 0; }
    const v = h.readUInt32BE(i); i += 4; return v / 2 ** 32;
  };
}
const within = ([a, b], r) => a + (b - a) * r();

// Draw a hue that is clear of the default bands, the avoided hues and the hues already used.
export function drawHue(rand, avoid = [], spread = 40, pale = false) {
  for (let i = 0; i < 400; i++) {
    const h = Math.floor(rand() * 360);
    if (inDefault(h)) continue;   // drawn as if fully saturated, so the band is avoided at any chroma
    if (pale && h >= CREAM.from && h <= CREAM.to) continue;
    if (avoid.some((a) => hueGap(a, h) < spread)) continue;
    return h;
  }
  return Math.floor(rand() * 360);
}

// ground, accent and ink given as hex are kept as they are: they are the subject's or the brand's. Everything
// around them is derived, and what has to be read on them is moved until it can be. `keep` leaves a hue that
// was chosen on purpose inside a default band.
export function makePalette({ strategy = 'paper-and-signal', hue, seed = 'palette', avoid = [], ground: givenGround = null, accent: givenAccent = null, ink: givenInk = null, keep = false } = {}) {
  const st = STRATEGIES[strategy];
  if (!st) throw new Error(`unknown strategy ${strategy}`);
  const rand = rng(`${seed}:${strategy}`);
  const own = (hx, what) => { if (!hx) return null; const c = hexToOklch(hx); if (!c) throw new Error(`${what} "${hx}" is not a hex colour`); return c; };
  const myGround = own(givenGround, 'ground'), myAccent = own(givenAccent, 'accent'), myInk = own(givenInk, 'ink');
  const turn = keep ? (c) => c : clear;
  const led = [myGround, myAccent].filter((c) => c && c.C > 0.03).map((c) => Math.round(c.h))[0];
  const h = Number.isFinite(hue) ? hue : led !== undefined ? led : drawHue(rand, avoid, 40, st.ground.L[0] >= 0.9 && st.ground.C[1] >= 0.02);
  const shift = (part) => (part.shift && !Number.isFinite(hue) ? within(part.shift, rand) : part.shift && Math.min(...part.shift) >= 90 ? within(part.shift, rand) : 0);
  const at = (part, dh = 0) => fit(within(part.L, rand), within(part.C, rand), (h + dh + 360) % 360);
  const ground = myGround || turn(at(st.yellow && h >= 84 && h <= 115 ? st.yellow : st.ground));
  const g = myGround ? givenGround.toLowerCase() : hex(ground);
  // Any role with colour in it (a duotone ink, the accent) is turned out of a default band.
  const drawn = at(st.ink, shift(st.ink));
  const ink = myInk && contrast(givenInk, g) >= 4.5 ? myInk : ensure(myInk || turn(drawn), g, 7);
  let accent = myAccent || turn(at(st.accent, shift(st.accent)));
  const inkHex = hex(ink);
  // Text on the accent (a button's label) is text: 4.5:1. Whichever of ink and ground reads
  // better on it; failing that, a tint or shade of the accent's own hue; failing that (a
  // mid-lightness accent that nothing reads on), the accent is moved until one does.
  const label = (a) => {
    const ah = hex(a);
    const best = contrast(inkHex, ah) >= contrast(g, ah) ? inkHex : g;
    if (contrast(best, ah) >= 4.5) return best;
    const dark = hex(ensure(fit(0.2, Math.min(a.C, 0.05), a.h), ah, 4.5));
    const light = hex(ensure(fit(0.98, Math.min(a.C, 0.03), a.h), ah, 4.5));
    return contrast(dark, ah) >= contrast(light, ah) ? dark : light;
  };
  let onAccent = label(accent);
  for (let i = 0; !myAccent && i < 30 && contrast(onAccent, hex(accent)) < 4.5; i++) {
    const L = accent.L + (hexToOklch(onAccent).L > accent.L ? -0.01 : 0.01);
    accent = fit(L, accent.C, accent.h);
    onAccent = label(accent);
  }
  const accentHex = myAccent ? givenAccent.toLowerCase() : hex(accent);
  // The accent as text on the ground (links, numbers): the same hue moved until it passes.
  const accentText = hex(ensure(accent, g, 4.5));
  const muted = hex(ensure(fit(ground.L + (ink.L - ground.L) * 0.62, (ground.C + ink.C) / 2, ink.h), g, 4.5));
  const line = hex(fit(ground.L + (ink.L - ground.L) * 0.16, ground.C, ground.h));
  const surface = hex(fit(Math.min(0.995, Math.max(0.03, ground.L + (ground.L > 0.5 ? -0.035 : 0.045))), ground.C * 1.1, ground.h));
  const tokens = { ground: g, surface, ink: inkHex, muted, line, accent: accentHex, 'on-accent': onAccent, 'accent-text': accentText };
  const pairs = {
    'ink/ground': contrast(inkHex, g), 'muted/ground': contrast(muted, g), 'accent-text/ground': contrast(accentText, g),
    'on-accent/accent': contrast(onAccent, accentHex), 'ink/surface': contrast(inkHex, surface),
  };
  const rounded = Object.fromEntries(Object.entries(pairs).map(([k, v]) => [k, Math.round(v * 100) / 100]));
  const fails = Object.entries(pairs).filter(([, v]) => v < 4.5).map(([k]) => k);
  return { strategy, say: st.say, hue: h, tokens, contrast: rounded, fails, oklch: { ground, ink, accent } };
}

export function css(p, prefix = '--ff-') {
  const t = p.tokens;
  const lines = Object.entries(t).map(([k, v]) => `  ${prefix}${k}: ${v};`);
  // The kit's surfaces read --ff-c1..c4 (ground, signal, ink, second ground).
  lines.push(`  --ff-c1: ${t.ground};`, `  --ff-c2: ${t.accent};`, `  --ff-c3: ${t.ink};`, `  --ff-c4: ${t.surface};`);
  return lines.join('\n');
}

// ---- CLI ---------------------------------------------------------------------
if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) {
  const argv = process.argv.slice(2);
  const die = (m) => { console.error('palette: ' + m); process.exit(2); };
  if (argv.includes('--help') || argv.includes('-h')) {
    const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2);
    console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(0);
  }
  const extra = argv[0] === 'check' ? argv.slice(3) : argv[0] === 'strategies' ? argv.slice(1) : [];
  if (extra.length) die(`${argv[0]} takes no ${extra[0]}`);
  if (argv[0] === 'strategies') {
    for (const [id, s] of Object.entries(STRATEGIES)) console.log(`${id.padEnd(17)} ${s.registers.join('/').padEnd(26)} ${s.say}`);
    process.exit(0);
  }
  if (argv[0] === 'check') {
    const [a, b] = argv.slice(1);
    if (!hexToOklch(a || '') || !hexToOklch(b || '')) die('check <hex> <hex>');
    const c = contrast(a, b);
    console.log(`${a} on ${b}: ${c.toFixed(2)}:1  ${c >= 7 ? 'AAA' : c >= 4.5 ? 'AA' : c >= 3 ? 'AA large / UI only' : 'FAIL'}`);
    process.exit(c >= 4.5 ? 0 : 1);
  }
  const given = {}, takes = ['strategy', 'hue', 'seed', 'avoid'];
  for (let i = 0; i < argv.length; i++) {
    const name = argv[i].replace(/^--/, '');
    if (argv[i] === '--json') given.json = true;
    else if (!argv[i].startsWith('--') || !takes.includes(name)) die(`unknown ${argv[i].startsWith('-') ? 'option' : 'command'} ${argv[i]} (options: ${takes.map((n) => '--' + n).join(', ')}, --json; commands: strategies, check)`);
    else if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) die(`--${name} needs a value`);
    else given[name] = argv[++i];
  }
  const degrees = (v, n) => (/^\d+(\.\d+)?$/.test(v.trim()) && Number(v) <= 360 ? Number(v) : die(`--${n} takes degrees from 0 to 360, not "${v}"`));
  const strategy = given.strategy ?? 'paper-and-signal';
  if (!Object.hasOwn(STRATEGIES, strategy)) die(`unknown strategy "${strategy}": one of ${Object.keys(STRATEGIES).join(', ')}`);
  const hue = given.hue === undefined ? undefined : degrees(given.hue, 'hue');
  const avoid = given.avoid === undefined ? [] : given.avoid.split(',').map((v) => degrees(v, 'avoid'));
  const p = makePalette({ strategy, hue, seed: given.seed ?? String(Date.now()), avoid });
  if (given.json) console.log(JSON.stringify(p, null, 2));
  else {
    console.log(`${p.strategy} · hue ${p.hue}\n${p.say}\n`);
    for (const [k, v] of Object.entries(p.tokens)) console.log(`  ${k.padEnd(12)} ${v}`);
    console.log('\ncontrast: ' + Object.entries(p.contrast).map(([k, v]) => `${k} ${v}`).join(' · '));
    if (p.fails.length) console.log('FAILS: ' + p.fails.join(', '));
  }
}
