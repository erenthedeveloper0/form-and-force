// SPDX-License-Identifier: MIT
// How movement and drawings are written, read from the source: used by slop_scan.mjs. Every finding is a question (A);
// a curve that overshoots is right for a thing with a spring in it, and wrong as the manner of a whole page.
// What to look for is reimplemented from taste-skill (https://github.com/Leonxlnx/taste-skill @ bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb,
// skills/taste-skill/scripts/motion-lint.mjs and svg-quality.mjs), Copyright (c) 2026 Leonxlnx, MIT: assets/kit/licenses/taste-skill.txt.
// Changed: written again as questions for our scan instead of a pass or fail, for GSAP and utility classes as well as
// CSS, and without the rules that belong to that kit's own attributes.
const rule = (id, sev, title, why) => ({ id, cat: 'A', sev, title, why });
export const CRAFT = {
  lift: rule('hover-lift', 'review', 'Cards or buttons lift under the pointer', 'translateY(-4px) or scale(1.02) on hover, on everything, is the generated page\'s answer to "make it interactive". Say something with the state: the fill, the line, the picture, the next step.'),
  slowUi: rule('slow-answer', 'review', 'A control answers later than 400 ms', 'A hover, focus or press that takes longer than 400 ms is felt as lag. Answers take 120 to 250 ms; only scenes take longer.'),
  easeIn: rule('late-curve', 'review', 'Something enters on ease-in', 'An entrance that starts slowly and ends at full speed feels late and lands hard. Entrances decelerate; ease-in is for what leaves.'),
  zero: rule('from-nothing', 'review', 'Something grows from scale 0', 'Nothing arrives from a point. Start near its size with a fade, or let the thing come from where it was.'),
  bounce: rule('overshoot', 'review', 'Curves that pass their mark', 'A bounce says elastic. Is this thing elastic, and is the whole page? Keep it for what the hand throws or pulls.'),
  endless: rule('never-rests', 'review', 'Movement that never ends', 'Anything that moves for more than five seconds beside content needs a way to stop it (WCAG 2.2.2), and a reason to go on.'),
  stagger: rule('slow-stagger', 'info', 'A list that arrives one by one, slowly', 'With more than 120 ms between them the last ones are waited for. 40 to 90 ms reads as one movement.'),
  far: rule('far-entrance', 'info', 'An entrance that travels far', 'More than 80 px of travel for ordinary content reads as a slide show. Distance is for the one scene that is about distance.'),
  unnamed: rule('drawing-unnamed', 'high', 'A drawing that does not say what it shows', 'An inline <svg> larger than an icon carries meaning: give it role="img" with an aria-label or a <title>, or aria-hidden="true" when it is decoration.'),
  blob: rule('drawing-of-nothing', 'review', 'A drawing made only of closed soft curves', 'Two or three blobs are the outline of nothing. Draw the thing itself (node draw.mjs), show a photograph, or leave the space.'),
  hands: rule('many-hands', 'info', 'Too many weights of line in the drawings', 'More than four stroke widths make drawings by several people. Three, by what they do: outline, part, hatching.'),
};
const ms = (v) => { const m = /(-?[\d.]+)\s*(ms|s)\b/.exec(v); return m ? parseFloat(m[1]) * (m[2] === 's' ? 1000 : 1) : 0; };
// every innermost CSS rule with what it stands in: enough for transitions, animations and states
function* cssRules(css) { const stack = []; let from = 0; for (let i = 0; i < css.length; i++) { const c = css[i]; if (c === '{') { stack.push({ sel: css.slice(from, i).split(/[;}]/).pop().trim(), at: i + 1 }); from = i + 1; } else if (c === '}') { const r = stack.pop(); if (r) yield { sel: r.sel, body: css.slice(r.at, i), at: r.at, within: stack.map((x) => x.sel).join(' ') }; from = i + 1; } } }
// [rule, index, sample] for one file; the scan decides how each is reported
export function craftFindings(text, { style = true } = {}) {
  const out = [], clean = text.replace(/\/\*[\s\S]*?\*\//g, (c) => ' '.repeat(c.length)), hit = (r, i, s) => out.push([CRAFT[r], i, String(s).replace(/\s+/g, ' ').trim().slice(0, 110)]);
  const sheets = style ? [[clean, 0]] : [...clean.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => [m[1], m.index + m[0].indexOf(m[1])]);
  for (const [css, off] of sheets) for (const r of cssRules(css)) {
    if (r.body.includes('{') && !/&|:hover/.test(r.sel)) continue; const own = r.body.replace(/[^;{}]*\{[^{}]*\}/g, ''), state = /:(?:hover|focus|active|focus-visible)\b/.test(r.sel), frames = /@keyframes/.test(r.within), say = `${r.sel} { ${own}`;
    if (/:hover/.test(r.sel) && /(?:translateY\(\s*-(?:[1-9]|1[0-2])(?:\.\d+)?px|translate:\s*0\s+-(?:[1-9]|1[0-2])px|scale\(\s*1\.0\d|scale:\s*1\.0\d)/.test(own)) hit('lift', off + r.at, say);
    const t = /transition(?:-duration)?\s*:\s*([^;}]+)/.exec(own); if (t && (state || /(?:^|[\s,.])(?:a|button|btn|link|card|nav|input)\b/i.test(r.sel)) && t[1].split(/,(?![^(]*\))/).some((p) => ms(p) > 400)) hit('slowUi', off + r.at, say);
    if (/(?:animation|transition)[^;]*\bease-in\b(?!-)/.test(own) && !/clos|leav|exit|out\b|hid/i.test(r.sel + own)) hit('easeIn', off + r.at, say);
    if (frames && /^(?:from|0%)/.test(r.sel) && /scale\(\s*0(?:\.0+)?\s*[,)]/.test(own)) hit('zero', off + r.at, say);
    const b = [...own.matchAll(/cubic-bezier\(([^)]+)\)/g)].find((m) => { const v = m[1].split(',').map(Number); return v[1] < -0.02 || v[3] > 1.02 || v[1] > 1.02 && v[3] >= 1; }); if (b) hit('bounce', off + r.at, say);
    if (/animation[^;]*\binfinite\b/.test(own)) hit('endless', off + r.at, say);
  }
  const at = (re, id, test = () => true) => { for (const m of clean.matchAll(re)) if (test(m)) hit(id, m.index, m[0]); };
  at(/\bhover:-translate-y-(?:0\.5|1|1\.5|2)\b|\bhover:scale-10[1-5]\b|whileHover=\{\{[^}]*(?:y:\s*-\d|scale:\s*1\.0\d)[^}]*\}\}/g, 'lift');
  at(/\bease:\s*['"](?:power\d|sine|expo|circ|quad|cubic)\.in['"]/g, 'easeIn', (m) => !/leave|exit|close|hide|out/i.test(clean.slice(Math.max(0, m.index - 220), m.index)));
  at(/\bease:\s*['"](?:back|elastic|bounce)\.(?:out|inOut)/g, 'bounce'); at(/\b(?:from|fromTo)\([^;]{0,120}\bscale:\s*0\s*[,}]/g, 'zero'); at(/\brepeat:\s*-1\b|\brepeat:\s*Infinity\b/g, 'endless');
  at(/\bstagger(?:Children)?:\s*(0?\.\d+|\d+(?:\.\d+)?)/g, 'stagger', (m) => +m[1] > 0.12); at(/\bfrom\([^;]{0,120}\b[xy]:\s*['"]?-?(\d+)(?!\d|\s*%|['"]?\s*%|vh|vw)/g, 'far', (m) => +m[1] > 80);
  const widths = new Set(); let drawings = 0;
  for (const m of text.matchAll(/<svg\b([^>]*)>([\s\S]*?)<\/svg>/gi)) {
    const [, open, inner] = m, box = (/viewBox=["']([\d.\s,-]+)/i.exec(open)?.[1] || '').split(/[\s,]+/).map(Number), size = Math.max(box[2] || 0, box[3] || 0, parseFloat(/\bwidth=["']([\d.]+)/i.exec(open)?.[1]) || 0), shapes = (inner.match(/<(?:path|rect|circle|ellipse|polygon|polyline|line)\b/gi) || []).length;
    if (size <= 64 || shapes < 2 || /<symbol\b/i.test(inner)) continue; drawings++; if (!/aria-hidden=["']?\{?true|aria-label(?:ledby)?=|role=["'](?:presentation|none)/i.test(open) && !/<title>\s*\S/i.test(inner)) hit('unnamed', m.index, m[0]);
    for (const w of inner.matchAll(/stroke-?[wW]idth\s*[=:]\s*["'{]*\s*([\d.]+)/g)) if (+w[1] <= 6) widths.add(+w[1]);
    const d = [...inner.matchAll(/\sd=["']([^"']*)/g)].map((x) => x[1].trim()); if (shapes <= 5 && d.length === shapes && d.every((x) => /z$/i.test(x) && /[cqs]/i.test(x) && !/[lhva]/i.test(x))) hit('blob', m.index, m[0]);
  }
  return { found: out, widths, drawings };
}
