#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Activation: decides whether a request is web design work, so the skill is
// loaded before the first file is written instead of after (or never).
//
// Measured on 0.4.0: with the skill installed and its description matching,
// Claude loaded it for 0 of 12 ordinary requests ("Make me a portfolio site",
// "Build a website for my studio") and built from its own defaults instead
// (research/EXECUTION_STUDY.md). A description is a suggestion the model weighs
// against the urge to start; this is a deterministic check that runs first.
//
// As a Claude Code UserPromptSubmit hook (hooks/hooks.json at the plugin root),
// it reads the hook's JSON on stdin and, when the prompt is design work, adds a
// short instruction to the context naming the scope. Otherwise it prints nothing
// and the request goes on untouched. It never blocks a prompt.
//
// Usage:
//   node activate.mjs --hook                 hook mode: stdin is the hook JSON
//   node activate.mjs "<prompt>" [--json]    classify one prompt (for tests and people)
//
// Kinds: site (a site or page from scratch, scope L/XL), redesign (an existing
// page made better, L), section (one part: a hero, a nav, a pricing table, M),
// motion (animation, scroll, transitions, WebGL, M), review (critique, audit),
// none. Zero dependencies; Node 18+. Set FF_ACTIVATE=off to silence the hook.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// start.mjs imports classify(): the command line below runs only when this file is the one run.
// Compared as real paths: a script reached through a symlink (a linked plugin folder, macOS /var) is still the one run.
const isMain = !!process.argv[1] && (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
const argv = isMain ? process.argv.slice(2) : [];
if (argv.includes('--help') || argv.includes('-h')) {
  const head = fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(2);
  console.log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(0);
}

// ---- vocabulary --------------------------------------------------------
// "An editorial experience", "an immersive experience": a page, when the word before it says so. "The developer experience" is not one.
const EXPERIENCE = String.raw`(?:editorial|digital|web|online|interactive|immersive|cinematic|storytelling|visual|brand|portfolio)\s+experiences?`;
const SURFACE = String.raw`(?:${EXPERIENCE}|web\s?sites?|sites?|landing\s?pages?|home\s?pages?|web\s?pages?|pages?|portfolios?|one[- ]pagers?|micro\s?sites?|store\s?fronts?|online\s?shops?|web\s?shops?|e-?commerce|front\s?ends?|frontends?|web\s?apps?|ui|ux|interfaces?|marketing\s+site|product\s+page|case\s+stud(?:y|ies)|lookbook|blog|magazine)`;
const PART = String.raw`(?:hero(?:\s+section)?|header|nav(?:igation|bar)?|menu|footer|pricing(?:\s+(?:table|section|page))?|section|gallery|project\s+(?:grid|list|index)|cards?|feature\s+section|testimonials?|cta|call\s+to\s+action|form|checkout|product\s+card|about\s+(?:page|section)|contact\s+(?:page|section)|first\s+screen|above\s+the\s+fold)`;
const MAKE = String.raw`(?:make|build|create|design|code|develop|craft|put\s+together|set\s+up|spin\s+up|generate|start|launch|ship|need|want)`;
const IMPROVE = String.raw`(?:redesign|restyle|re-?skin|revamp|refresh|rework|modernise|modernize|polish|elevate|upgrade|improve|beautify|level\s+up|overhaul|reimagine|fix\s+the\s+(?:look|design|layout|styling))`;
const MOTION = String.raw`(?:animat(?:e|ion|ions|ed)|motion|micro-?interactions?|transitions?|scroll(?:ing)?\s+(?:sequence|story|storytelling|animation|effects?|experience|scene)|scroll-?(?:triggered|driven|linked)|parallax|gsap|scrolltrigger|lenis|framer\s+motion|three\.?js|webgl|shaders?|glsl|r3f|react\s+three\s+fiber|canvas\s+(?:effect|animation)|hover\s+effects?|page\s+transitions?|loader\s+animation|cursor\s+(?:effect|follower|trail)|interactive\s+typography)`;
const QUALITY = String.raw`(?:looks?\s+(?:generic|bland|boring|cheap|dated|templated|basic|plain|amateur|like\s+(?:ai|a\s+template|every\s+other))|ai[- ](?:looking|made|generated\s+look)|less\s+generic|not\s+generic|more\s+(?:premium|distinctive|polished|professional|creative|striking|memorable)|professionally\s+designed|award[- ](?:level|winning|worthy)|awwwards|agency[- ](?:grade|level|quality)|world[- ]class|stunning|beautiful|gorgeous|premium\s+(?:feel|look)|high[- ]end)`;
const REVIEW = String.raw`(?:critique|review|audit|roast|assess|evaluate|judge|give\s+(?:me\s+)?feedback\s+on|what(?:'s|\s+is)\s+wrong\s+with)`;
const DESIGNISH = String.raw`(?:design|layout|look|styling|style|typography|visual|aesthetic|ui|ux|animation|motion|colou?rs?|fonts?)`;

const RX = {
  surface: new RegExp(String.raw`\b${SURFACE}\b`, 'i'),
  part: new RegExp(String.raw`\b${PART}\b`, 'i'),
  experience: new RegExp(String.raw`\b${EXPERIENCE}\b`, 'i'),
  make: new RegExp(String.raw`\b${MAKE}\b`, 'i'),
  improve: new RegExp(String.raw`\b${IMPROVE}\b`, 'i'),
  motion: new RegExp(String.raw`\b${MOTION}\b`, 'i'),
  quality: new RegExp(String.raw`\b${QUALITY}`, 'i'),
  review: new RegExp(String.raw`\b${REVIEW}\b`, 'i'),
  designish: new RegExp(String.raw`\b${DESIGNISH}\b`, 'i'),
  visualPart: /\b(?:hero(?:\s+section)?|header|nav(?:igation|bar)?|menu|footer|gallery|first\s+screen|above\s+the\s+fold|project\s+(?:grid|list|index)|landing\s+section|splash(?:\s+screen)?|intro\s+(?:section|sequence))\b/i,
  // Clearly not design work, even when a surface word appears ("fix the type error on the pricing page").
  engineering: /\b(?:type\s?error|typescript\s+error|ts\d{4}|stack\s?trace|exception|segfault|unit\s+tests?|failing\s+tests?|lint(?:er|ing)?\s+(?:error|warning)|compile(?:r)?\s+error|build\s+(?:error|fails?|failing)|null\s+pointer|undefined\s+is\s+not|cannot\s+read\s+propert|migration|schema|endpoint|api\s+route|database|sql|query|webhook|auth(?:entication)?\s+(?:bug|flow)|cors|deploy(?:ment)?\s+(?:error|fails?)|docker|kubernetes|ci\s+pipeline|regex|benchmark|memory\s+leak)\b/i,
  question: /^\s*(?:what|why|how|when|where|which|who|is|are|does|do|can|could|should|explain|tell\s+me|describe|compare|difference)\b/i,
  doc: /\b(?:readme|docs?|documentation|changelog|commit\s+message|pull\s+request|pr\s+description|email|essay|blog\s+post\s+about|tweet)\b/i,
  // Writing a text, even about design ("Write a blog post about motion design").
  writing: /\b(?:write|draft|proofread)\s+(?:me\s+)?(?:a|an|the|my|our|some)?\s*(?:blog\s+posts?|posts?|articles?|essays?|emails?|tweets?|threads?|newsletters?|cover\s+letters?)\b/i,
  // Something is broken, slow or down: an engineering report, whatever surface it names.
  malfunction: /(?:\b(?:is|are|was|were|keeps?|seems?)\s+(?:so\s+|really\s+|very\s+|still\s+)?(?:slow|down|broken|crashing|failing|offline|timing\s+out|not\s+(?:loading|working|rendering|showing|deploying|building))\b|\bslow\s+to\s+load\b|\b(?:won'?t|doesn'?t|does\s+not|can'?t)\s+(?:load|build|deploy|compile|render|work)\b|\bbroken\s+(?:after|since|on)\b|\bserver\s+logs?\b|\b(?:404|500|502|503)\b)/i,
  // A brief written as a noun phrase, with no verb ("Landing page for a SaaS product", "Portfolio site with no WebGL").
  nounBrief: new RegExp(String.raw`^\s*(?:(?:a|an|my|our)\s+)?(?:[\w'&-]+\s+){0,4}?${SURFACE}\s+(?:for|with|that|which|about|showing|where|of|to\s+(?:sell|show|present|launch))\b`, 'i'),
};

// What a prompt asks of motion, with what it rules out removed: "no WebGL" and "a motion designer"
// are not requests for motion work.
const MOTION_WORD = String.raw`(?:webgl|three\.?js|shaders?|animations?|motion|parallax|gsap|page\s+transitions?|transitions?|scroll(?:ing)?\s+effects?|3d|particles?)`;
function motionText(p) {
  return p
    .replace(new RegExp(String.raw`\b(?:no|without|avoid(?:ing)?|skip(?:ping)?|never|not?\s+(?:using|use|with|need(?:ing)?|any))\s+(?:any\s+|the\s+|fancy\s+|heavy\s+|much\s+)*${MOTION_WORD}(?:\s*(?:,|and|or|nor)\s*(?:no\s+|any\s+)?${MOTION_WORD})*\b`, 'gi'), ' ')
    .replace(/\bmotion\s+(?:designers?|artists?|directors?|graphics?\s+(?:designers?|artists?))\b/gi, 'designer');
}

// Classify one prompt. Returns { kind, scope, why }.
export function classify(prompt) {
  const p = String(prompt || '').replace(/\s+/g, ' ').trim();
  if (!p || p.startsWith('/')) return { kind: 'none', scope: null, why: 'empty or a slash command' };
  const pm = motionText(p);
  const has = (k) => RX[k].test(k === 'motion' ? pm : p);
  const asks = has('question') && !has('make') && !has('improve');
  const better0 = /\blook(?:s)?\s+(?:better|nicer|good|great|more\s+\w+)\b/i.test(p);
  if (has('engineering') && !has('quality') && !has('motion')) return { kind: 'none', scope: null, why: 'engineering task' };
  if (has('malfunction') && !has('quality') && !has('improve') && !better0) return { kind: 'none', scope: null, why: 'something is broken or slow: engineering, not design' };
  if (asks && !has('quality')) return { kind: 'none', scope: null, why: 'a question, not a request to build' };
  if (has('writing')) return { kind: 'none', scope: null, why: 'writing a text, not a page' };
  if (has('doc') && !has('surface') && !has('part')) return { kind: 'none', scope: null, why: 'writing, not a page' };
  const noun = has('nounBrief');
  // "A website is a collection of pages": a statement, not a brief.
  if (!has('make') && !has('improve') && new RegExp(String.raw`^\s*(?:(?:a|an|the)\s+)?${SURFACE}\s+(?:is|are)\s+(?:a|an|the|just|basically)\b`, 'i').test(p)) return { kind: 'none', scope: null, why: 'a statement, not a request' };
  const opens = /^\s*(?:a|an|my|our)\b/i.test(p) || noun;

  if (has('review') && (has('surface') || has('part') || has('designish'))) return { kind: 'review', scope: 'review', why: 'critique of a page or interface' };
  // "Build a homepage with an immersive WebGL hero": the object is the site; the hero is one of its features.
  const wholeObject = (has('make') || has('improve') || opens) && (/\b(?:site|website|landing\s?page|landing|portfolio|home\s?page|web\s?shop|store\s?front)\b/i.test(p) || RX.experience.test(p));
  if (has('motion') && (has('make') || has('improve') || /\badd\b/i.test(p) || has('surface') || has('part'))) {
    const site = has('surface') && wholeObject && !/^\s*(?:please\s+)?add\b/i.test(p);
    return site ? { kind: has('improve') ? 'redesign' : 'site', scope: 'L', why: 'a site with motion' } : { kind: 'motion', scope: 'M', why: 'motion, scroll or WebGL work' };
  }
  const existing = /\b(?:this|these|my\s+(?:current|existing|old)|our\s+(?:current|existing|old)|the\s+(?:current|existing|old)|existing|current)\b/i.test(p) || /\b(?:(?:make|fix|improve|redesign|restyle|polish|rework|update|change|tweak|refresh|revamp|redo)\s+it|it\s+(?:looks?|feels?)|my\s+(?:site|website|homepage|landing\s?page|page|portfolio))\b/i.test(p);
  const whole = /\b(?:site|website|landing|portfolio|home\s?page|shop|store)\b/i.test(p) || RX.experience.test(p);
  const scopeFor = () => (/\b(?:full|entire|whole|complete|multi-?page|several\s+pages|all\s+(?:the\s+)?pages|pages\s+for)\b/i.test(p) ? 'XL' : 'L');
  const better = better0;
  if ((has('make') || opens) && has('surface') && !existing && !has('improve')) {
    if (has('part') && !whole) return { kind: 'section', scope: 'M', why: 'one part of a page' };
    return { kind: 'site', scope: scopeFor(), why: 'a site or page from scratch' };
  }
  if ((has('quality') || better) && (has('surface') || has('part') || existing)) return { kind: 'redesign', scope: 'L', why: 'make an existing page less generic' };
  if (has('improve') && (has('surface') || has('part') || has('designish'))) {
    return has('part') && !/\b(?:site|website|landing|portfolio|home\s?page)\b/i.test(p)
      ? { kind: 'section', scope: 'M', why: 'improve one part of a page' }
      : { kind: 'redesign', scope: 'L', why: 'redesign an existing page' };
  }
  if ((has('make') || opens) && has('surface')) {
    if (has('part') && !whole) return { kind: 'section', scope: 'M', why: 'one part of a page' };
    return existing ? { kind: 'redesign', scope: 'L', why: 'rework an existing page' } : { kind: 'site', scope: scopeFor(), why: 'a site or page from scratch' };
  }
  if ((has('make') || /\badd\b/i.test(p)) && has('part') && has('designish')) return { kind: 'section', scope: 'M', why: 'one designed part' };
  // A part that is only ever visual ("Build an experimental hero") is design work without a design word.
  if ((has('make') || /\badd\b/i.test(p)) && RX.visualPart.test(p)) return { kind: 'section', scope: 'M', why: 'one visual part of a page' };
  // "Make the navigation nicer": a part and a judgement of how it looks, not of how it works.
  if (has('part') && /\b(?:nicer|better|prettier|sleeker|slicker|cleaner|fancier|more\s+(?:polished|modern|elegant|interesting|alive|fun))\b/i.test(p)
    && !/\b(?:validation|logic|faster|slower|performance|bug|error|tests?|secure|security|accessible\s+to\s+screen)\b/i.test(p)) return { kind: 'section', scope: 'M', why: 'improve how one part of a page looks' };
  return { kind: 'none', scope: null, why: 'not web design work' };
}

const SKILL = 'form-and-force';
export function contextFor(c) {
  const lead = {
    site: 'a site or page built from scratch',
    redesign: 'a redesign of an existing page',
    section: 'one designed part of a page',
    motion: 'motion, scroll or WebGL work',
    review: 'a design review',
  }[c.kind];
  return [
    `Form & Force: this request is ${lead} (scope ${c.scope}). Before writing or editing any file, load the ${SKILL} skill with the Skill tool and follow its path for this scope:`,
    c.kind === 'review'
      ? 'inspect, gather rendered evidence, judge it, report; redesign nothing uninvited.'
      : 'start with its scripts/start.mjs, build with its kit and its assets, and finish only when its gate passes.',
    'Do not ask the user for information the skill tells you to assume. If the user named another design skill or said not to use this one, do what they said.',
  ].join(' ');
}

async function readStdin(ms = 2000) {
  return new Promise((resolve) => {
    let data = '';
    const done = () => resolve(data);
    const t = setTimeout(done, ms);
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (d) => { data += d; });
    process.stdin.on('end', () => { clearTimeout(t); done(); });
    process.stdin.on('error', () => { clearTimeout(t); done(); });
  });
}

async function main() {
  if (argv.includes('--hook')) {
    if (process.env.FF_ACTIVATE === 'off') return;
    let input = {};
    try { input = JSON.parse(await readStdin()); } catch { return; }
    const c = classify(input.prompt);
    if (c.kind === 'none') return;
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: contextFor(c) } }));
    return;
  }
  const prompt = argv.filter((a) => !a.startsWith('--')).join(' ');
  if (!prompt) { console.error('activate: give a prompt, or --hook. See --help.'); process.exit(2); }
  const c = classify(prompt);
  if (argv.includes('--json')) console.log(JSON.stringify(c));
  else console.log(`${c.kind}${c.scope ? ` (${c.scope})` : ''}: ${c.why}`);
}

if (isMain) main();
