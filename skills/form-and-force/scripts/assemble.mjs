#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// The acts, put together in the order of the score (references/flow.md §8). Each builder hands back .ff/acts/<id>/ with
// act.html, act.css, act.js and note.md. This checks that every act keeps the contract, so that acts made by different
// hands cannot break one another, and joins them. After that one hand finishes the page.
//
// Usage:
//   node assemble.mjs check [--json]                       every act against the contract
//   node assemble.mjs build --out <page.html> [--shell <page.html>] [--force]
//                      the page: the acts at <!-- ff:acts --> in the shell (or at the end of its <main>), acts.css and
//                      acts.js beside it. Without a shell, acts.html holds the sections alone, for a framework to take.
//                      A joined file that was changed by hand since is kept, and named, unless --force
//                      .ff/acts/shared/ (what several acts use) goes with it, to shared/
//
// What it refuses: an act with no section of its own or with another's; CSS that reaches outside the act, or brings a
// colour or a typeface; script with its own loop, context or scroller; a stage call that does not exist; one id in two
// acts; a loud act whose key moment was not chosen from two versions. Exit: 0 it holds · 1 it does not · 2 cannot run.
// Zero dependencies; Node 18+.

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { said } from './concept.mjs';
import { fileDigest, latest, loadEvidence, record } from './evidence.mjs';
import { optionError } from './input.mjs';
import { loadBuild, shapeDigest, STAGE, stageKeys } from './score.mjs';

const argv = process.argv.slice(2), flag = (n) => argv.includes('--' + n), opt = (n) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null; };
class Stop extends Error { constructor(m, code = 1) { super(m); this.code = code; } }
const list = (v) => (Array.isArray(v) ? v : []);

// Comments and strings blanked, so that a rule is never read out of either.
const bare = (css) => css.replace(/\/\*[\s\S]*?\*\//g, ' ');
const code = (js) => js.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
// Every rule of a stylesheet: { at: the @-rules around it, head, body }.
export function rulesOf(css) {
  const out = [], walk = (text, at) => {
    let i = 0;
    while (i < text.length) {
      const open = text.indexOf('{', i), semi = text.indexOf(';', i); if (open < 0) break;
      if (semi >= 0 && semi < open) { const h = text.slice(i, semi).trim(); if (h) out.push({ at, head: h, body: null }); i = semi + 1; continue; }
      let depth = 1, j = open + 1; for (; j < text.length && depth; j++) depth += text[j] === '{' ? 1 : text[j] === '}' ? -1 : 0;
      const head = text.slice(i, open).trim(), body = text.slice(open + 1, j - 1);
      if (/^@(?:media|supports|container|layer|scope)\b/.test(head)) walk(body, [...at, head]); else out.push({ at, head, body });
      i = j;
    }
  };
  walk(bare(css), []); return out;
}
const top = (sel) => { const out = []; let d = 0, s = ''; for (const c of sel) { if (c === '(' || c === '[') d++; if (c === ')' || c === ']') d--; if (c === ',' && !d) { out.push(s.trim()); s = ''; } else s += c; } return [...out, s.trim()].filter(Boolean); };

export function lintAct(id, { html = '', css = '', js = '', note = '' }, keys = stageKeys().map((k) => k.key)) {
  const out = [], fail = (where, text) => out.push({ act: id, where, text }), esc = id.replace(/[^\w-]/g, ''), mine = new RegExp(`^(?:html(?:\\.[\\w-]+)*\\s+)?\\[data-act=(["']?)${esc}\\1\\]`);
  // The section.
  const body = html.replace(/<!--[\s\S]*?-->/g, '').trim(), sections = [...body.matchAll(/data-act=["']([^"']+)["']/g)].map((m) => m[1]);
  if (!body) fail('act.html', 'is empty');
  else {
    if (!/^<section\b[^>]*>/i.test(body) || !/<\/section>$/i.test(body) || sections[0] !== id) fail('act.html', `holds one <section data-act="${id}"> and nothing round it`);
    const others = sections.slice(1); if (others.length) fail('act.html', `also holds data-act ${others.join(', ')}: one act, one section`);
    if (/<(?:script|style|link)\b/i.test(body)) fail('act.html', 'scripts and styles go into act.js and act.css');
    if (/\sstyle=["'][^"']*(?:#[0-9a-f]{3,8}\b|rgb|hsl|oklch|font-family)/i.test(body)) fail('act.html', 'a colour or a typeface in a style attribute: use the tokens');
    const loose = [...body.matchAll(/\sid=["']([^"']+)["']/g)].map((m) => m[1]).filter((x) => !x.toLowerCase().startsWith(esc.toLowerCase())); if (loose.length) fail('act.html', `id ${loose.slice(0, 3).join(', ')}: ids begin with ${esc}-, so that two acts cannot share one`);
    const pictures = [...body.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]); if (pictures.some((p) => !/\salt=/i.test(p))) fail('act.html', 'a picture without alt'); if (pictures.some((p) => !/\swidth=/i.test(p) || !/\sheight=/i.test(p))) fail('act.html', 'a picture without width and height: the page would jump');
  }
  // The styles.
  const names = new Set();
  for (const r of rulesOf(css)) {
    if (/^@(?:-webkit-)?keyframes\s+/.test(r.head)) { const n = r.head.replace(/^@(?:-webkit-)?keyframes\s+/, ''); names.add(n); if (!n.toLowerCase().startsWith(esc.toLowerCase())) fail('act.css', `@keyframes ${n}: its name begins with ${esc}-`); }
    else if (/^@(?:import|font-face)/.test(r.head)) fail('act.css', `${r.head.split(/\s/)[0]}: the lead loads faces and files`);
    else if (/^@(?:property|starting-style)/.test(r.head)) continue;
    else { const wild = top(r.head).filter((s) => !mine.test(s) && !s.startsWith('&')); if (wild.length) fail('act.css', `"${wild[0].slice(0, 60)}" reaches outside the act: every rule begins with [data-act="${id}"]`); }
    const text = r.body || '';
    const colour = /(?:#[0-9a-f]{3,8}\b(?![\w-])|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\()/i.exec(text.replace(/(?:rgba?|oklch|oklab|hsla?)\(\s*from\s+var\([^)]*\)[^)]*\)/gi, '').replace(/url\([^)]*\)/g, '')); if (colour) fail('act.css', `${colour[0]} in "${r.head.slice(0, 40)}": colours come from the tokens, var(--ff-…) or color-mix() of them`);
    const face = /font(?:-family)?\s*:\s*([^;]+)/i.exec(text); if (face && /font-family/i.test(face[0]) && !/var\(--font-|inherit/.test(face[1])) fail('act.css', `font-family ${face[1].trim().slice(0, 40)}: faces come from var(--font-…)`);
    if (/!important/.test(text)) fail('act.css', `!important in "${r.head.slice(0, 40)}": the finishing hand cannot get past it`);
  }
  // The script.
  const s = code(js);
  if (js.trim()) {
    const act = [...s.matchAll(/FFStage\s*\.\s*act\(\s*["'`]([^"'`]+)["'`]/g)].map((m) => m[1]); if (act.length !== 1 || act[0] !== id) fail('act.js', `registers once, as FFStage.act('${id}', …)${act.length ? `; it registers ${act.join(', ')}` : ''}`);
    for (const [re, why] of [[/\brequestAnimationFrame\s*\(/, 'an animation loop of its own: stage.frame runs on the page\'s one clock'], [/new\s+(?:[\w$]+\.)?WebGLRenderer\b|getContext\(\s*["'`](?:webgl2?|webgpu)/, 'a WebGL context of its own: stage.view draws in the shared canvas'], [/new\s+Lenis\b/, 'a smooth scroller of its own'], [/addEventListener\(\s*["'`](?:scroll|wheel)["'`]/, 'a scroll listener of its own: stage.progress, stage.enter or stage.leave'], [/\bsetInterval\s*\(/, 'setInterval: stage.frame stops off screen, and a timer does not'], [/FFStage\s*\.\s*(?:init|start)\s*\(/, 'the lead starts the stage'], [/\bdocument\s*\.\s*(?:querySelector(?:All)?|getElementById)\s*\(/, 'looks through the whole document: look inside el, and take what crosses a seam with stage.shared'], [/\bnavigator\s*\.\s*(?:webdriver|userAgent)\b/, 'behaves differently for a checker']]) if (re.test(s)) fail('act.js', why);
    const at = /mount\s*\(\s*[\w$]+\s*,\s*([\w$]+|\{[^}]*\})/.exec(s), used = new Set();
    if (at && /^\{/.test(at[1])) for (const k of at[1].slice(1, -1).split(',')) used.add(k.split(':')[0].split('=')[0].trim()); else if (at) for (const m of s.replace(/(['"])(?:\\.|(?!\1)[^\\\n])*\1/g, "''").matchAll(new RegExp(`(?<![\\w$.])${at[1].replace(/\$/g, '\\$')}\\s*\\.\\s*([\\w$]+)`, 'g'))) used.add(m[1]);
    const unknown = [...used].filter((k) => k && !keys.includes(k)); if (unknown.length) fail('act.js', `stage.${unknown.join(', stage.')} does not exist (${keys.join(', ')})`);
  }
  if (!said(note.replace(/^#.*$/gm, ''), 8)) fail('note.md', 'what was built, which small responses are in, and what could not be done');
  return out;
}

const readAct = (dir) => Object.fromEntries(['html', 'css', 'js'].map((x) => [x, `act.${x}`]).concat([['note', 'note.md']]).map(([k, f]) => { try { return [k, fs.readFileSync(path.join(dir, f), 'utf8')]; } catch { return [k, '']; } }));
export function checkActs(b) {
  const flow = b.flow, dir = path.join(b.dir, '.ff', 'acts'), out = [], ids = {}, ev = loadEvidence(b.dir), sig = flow.signature || {};
  for (const a of list(flow.acts)) {
    if (!fs.existsSync(path.join(dir, a.id))) { out.push({ act: a.id, where: 'acts', text: `nothing handed back yet (.ff/acts/${a.id}/)` }); continue; }
    const act = readAct(path.join(dir, a.id)); out.push(...lintAct(a.id, act));
    for (const m of act.html.matchAll(/\sid=["']([^"']+)["']/g)) (ids[m[1]] ||= []).push(a.id);
    const top1 = [...act.html.matchAll(/<h1\b/gi)].length; if (top1 && a !== flow.acts[0]) out.push({ act: a.id, where: 'act.html', text: 'an <h1>: the page has one, in its first act' });
    // The key moment of a loud act is chosen from versions, not from the first one that worked.
    if (a.loud === 'loud' && a.id !== sig.act && a.id !== (sig.returns || {}).act && !latest(ev, 'taste pick', (r) => r.name === `act-${a.id}`)) out.push({ act: a.id, where: 'versions', text: `its key moment was not chosen from two versions: node review.mjs pick open act-${a.id} --files <two or more strips> --jurors 1` });
  }
  for (const [id, by] of Object.entries(ids)) if (by.length > 1) out.push({ act: by.join(', '), where: 'act.html', text: `id "${id}" ${new Set(by).size > 1 ? 'in two acts' : 'twice'}` });
  if (!list(flow.acts).length) return [{ act: 'the score', where: 'acts', text: 'it has no acts to join: node flow.mjs check' }];
  const heads = list(flow.acts).filter((a) => /<h1\b/i.test(readAct(path.join(dir, a.id)).html)); if (list(flow.acts).every((a) => fs.existsSync(path.join(dir, a.id))) && !heads.length) out.push({ act: flow.acts[0].id, where: 'act.html', text: 'the page has no <h1>' });
  return out;
}
const say = (issues) => { for (const x of issues) console.log(`  x ${x.act} ${x.where}: ${x.text}`); };

function check() {
  const b = need(), issues = checkActs(b);
  if (flag('json')) console.log(JSON.stringify({ status: issues.length ? 'FAIL' : 'PASS', acts: b.flow.acts.map((a) => a.id), issues }, null, 2)); else { say(issues); console.log(`ACTS: ${issues.length ? `${issues.length} thing(s) to send back to their builders` : `${b.flow.acts.length} keep the contract. Next: node assemble.mjs build --shell <page> --out <page>`}`); }
  return issues.length ? 1 : 0;
}
const OPENS = '<!-- Joined by assemble.mjs in the order of the score: ', CLOSES = '<!-- the last joined act ends here -->';
// The acts as they stand in a page: '' when they are not in it, null when nobody can say where they end.
export function joinedIn(page) { const from = page.indexOf(OPENS), to = page.indexOf(CLOSES, from); return from < 0 ? '' : to < 0 ? null : page.slice(from, to + CLOSES.length); }
const textDigest = (t) => createHash('sha256').update(t).digest('hex').slice(0, 16);
export const LIVE = "<script>if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('ff-live')</script>";
const need = () => { const b = loadBuild(); if (!b.flow) throw new Stop('no score here: node flow.mjs init', 2); return b; };
function build() {
  const b = need(), out = opt('out'), shell = opt('shell'); if (!out) throw new Stop('--out <page.html> is where the page goes', 2);
  if (shell && !fs.existsSync(shell)) throw new Stop(`${shell} is not there`, 2);
  for (const [k, f] of [['shell', shell], ['out', out]]) if (f && fs.existsSync(f) && fs.statSync(f).isDirectory()) throw new Stop(`--${k} ${f} is a folder: name the page in it`, 2);
  const issues = checkActs(b); if (issues.length) { say(issues); throw new Stop(`${issues.length} thing(s) to put right in the acts first`); }
  const to = path.dirname(path.resolve(out)), src = path.join(b.dir, '.ff', 'acts'), acts = b.flow.acts.map((a) => ({ id: a.id, ...readAct(path.join(src, a.id)) })), head = `Joined by assemble.mjs in the order of the score: ${acts.map((a) => a.id).join(', ')}`; let block = null;
  const sections = `${OPENS}${acts.map((a) => a.id).join(', ')} -->\n${acts.map((a) => a.html.trim()).join('\n\n')}\n${CLOSES}`, files = {}, scripts = acts.filter((a) => a.js.trim());
  files['acts.css'] = `/* ${head} */\n${acts.map((a) => `\n/* ---- ${a.id} ---- */\n${a.css.trim()}`).join('\n')}\n`;
  for (const a of scripts) files[path.join('acts', `${a.id}.js`)] = a.js.trim() + '\n';
  files['ff-stage.js'] = fs.readFileSync(STAGE, 'utf8');
  files['acts.js'] = `// ${head}\nimport { FFStage } from './ff-stage.js';\n${scripts.map((a) => `import './acts/${a.id}.js';`).join('\n')}\n\n// Called once by the page, with the libraries it loaded: play({ gsap, ScrollTrigger, Lenis, THREE })\nexport function play(libraries) { FFStage.init(libraries); FFStage.start(); }\n`;
  if (shell) {
    let page = fs.readFileSync(shell, 'utf8'); const held = joinedIn(page);
    if (held === null) throw new Stop(`${shell} holds the acts already, and the line that closes them (${CLOSES}) is gone, so nobody can say where they end. Put it back after the last act, or take the acts out of the page`);
    if (held) { block = held; page = page.replace(held, () => sections); }
    else if (page.includes('<!-- ff:acts -->')) page = page.replace('<!-- ff:acts -->', () => sections); else if (/<\/main>/i.test(page)) page = page.replace(/<\/main>/i, (m) => `${sections}\n${m}`); else throw new Stop(`${shell} has neither <!-- ff:acts --> nor a <main>`, 2);
    if (!/acts\.css/.test(page)) page = page.replace(/<\/head>/i, (m) => `<link rel="stylesheet" href="./acts.css">\n${m}`);
    // Before the first paint, so that an act written still first is not seen still for a moment.
    if (!page.includes("classList.add('ff-live')")) page = page.replace(/<head(?:\s[^>]*)?>/i, (m) => `${m}\n${LIVE}`);
    files[path.basename(out)] = page;
  } else files['acts.html'] = sections + '\n';
  // What several acts share goes with them, and is looked after in the same way.
  const shared = path.join(src, 'shared'); if (fs.existsSync(shared)) for (const f of fs.readdirSync(shared, { recursive: true }).map(String).sort()) if (!/(?:^|[\\/])\./.test(f) && fs.statSync(path.join(shared, f)).isFile()) files[path.join('shared', f)] = fs.readFileSync(path.join(shared, f));
  // From here on one hand finishes the page. What that hand changed is not written over.
  const seal = path.join(b.dir, '.ff', 'assembled.json'); let last = {}; try { last = JSON.parse(fs.readFileSync(seal, 'utf8')); } catch { /* the first time */ } const was = last.files || {}, shape = shapeDigest(b.flow);
  // A page that is its own shell may change around the acts; the acts in it are what was joined.
  const at = (f) => path.join(to, f), key = (f) => path.relative(b.dir, at(f)), own = shell && path.resolve(shell) === path.resolve(out), many = (n, one, more) => (n.length > 1 ? more : one);
  const differs = Object.keys(files).filter((f) => fs.existsSync(at(f)) && (own && f === path.basename(out) ? block && block !== sections && last.block !== textDigest(block) : was[key(f)] !== fileDigest(at(f)) && !fs.readFileSync(at(f)).equals(Buffer.from(files[f]))));
  const touched = differs.filter((f) => was[key(f)]), strange = differs.filter((f) => !was[key(f)]);
  if (differs.length && !flag('force')) throw new Stop(`${[touched.length && `${touched.join(', ')} ${many(touched, 'was', 'were')} changed by hand since ${many(touched, 'it was', 'they were')} joined`, strange.length && `${strange.join(', ')} ${many(strange, 'is', 'are')} there already and did not come from the acts`].filter(Boolean).join('; ')}. Nothing was written. Work on in the page, or --force to write over ${many(differs, 'it', 'them')} from the acts`);
  for (const [f, text] of Object.entries(files)) { fs.mkdirSync(path.dirname(at(f)), { recursive: true }); fs.writeFileSync(at(f), text); }
  // The page as it was first joined, to see later that what the finishing hand says it took out was really there. That hand
  // may work in the acts and join again, so the first one stays for as long as the score is the same.
  const kept = path.join(b.dir, '.ff', 'assembled'); if (!fs.existsSync(kept) || last.shape !== shape) { fs.rmSync(kept, { recursive: true, force: true }); for (const f of Object.keys(files)) if (f !== 'ff-stage.js') { fs.mkdirSync(path.dirname(path.join(kept, f)), { recursive: true }); fs.writeFileSync(path.join(kept, f), files[f]); } }
  fs.writeFileSync(seal, JSON.stringify({ at: new Date().toISOString(), shape, block: textDigest(sections), files: Object.fromEntries(Object.keys(files).map((f) => [key(f), fileDigest(at(f))])) }, null, 2) + '\n');
  record('assemble', { pass: true, acts: acts.map((a) => a.id), shape }, b.dir);
  console.log(`ASSEMBLED: ${acts.length} acts in the order of the score, in ${path.relative(process.cwd(), to) || '.'}: ${Object.keys(files).join(', ')}\n${shell && !/\bplay\s*\(/.test(files[path.basename(out)]) ? 'The page has to start it: import { play } from \'./acts.js\'; play({ gsap, ScrollTrigger, Lenis, THREE })\n' : ''}You are the only hand now. Look at it whole, then: node seams.mjs <url>`);
  return 0;
}

async function main() {
  const cmd = argv[0];
  if (!cmd || ['-h', '--help', 'help'].includes(cmd) || flag('help')) { const head = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2); console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); return cmd ? 0 : 2; }
  const wrong = optionError(argv, { values: ['out', 'shell'], flags: ['json', 'force'] }); if (wrong) throw new Stop(wrong, 2);
  const run = { check, build }[cmd]; if (!run) throw new Stop(`"${cmd}" is not a command. See --help.`, 2);
  return run();
}
if (process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })()) {
  try { process.exitCode = await main(); } catch (e) { if (!(e instanceof Stop)) throw e; console.error('assemble: ' + e.message); process.exitCode = e.code; }
}
