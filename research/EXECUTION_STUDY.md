# Execution study (0.5)

Why a skill with a sound method still produced the same page as no skill at all, what was measured, what Taste does differently (read from its source), and what 0.5 changes for each cause. Researched and written between 2026-12-15 and 2026-12-18, against the repository at 0.4.0 (commit `f8840cf`). Labels follow the [ledger](RESEARCH_LEDGER.md): **Verified** (measured here, or read in the source), **Inferred**, **Disputed**.

Real agent sessions were run for the measurements in §1, all before the 0.5 changes. None has been run on 0.5: every claim below about 0.5's output is a design argument, labelled as such, and the generation benchmark after the change is still outstanding (§7).

## Contents
- 1. What was measured
- 2. Root causes
- 3. Taste, read from its source
- 4. Where the kit's later parts come from
- 5. What 0.5 does about each cause
- 6. The retrieval benchmark
- 7. What is not proven

## 1. What was measured

**Harness.** Each arm ran in a fresh, empty folder with `git init`, through Claude Code in print mode, with the user's settings and installed plugins not loaded and only the plugin folders under test given (`--plugin-dir`); one history file per run; the same model (Opus) and budget for every arm; tools limited to Read, Write, Edit, Glob, Grep, Bash, Skill, WebFetch, WebSearch and TodoWrite. When an arm stopped without having made a page (it asked a question), one standard reply was sent, as a user would: *"I don't have anything ready to give you: no projects, photos or bio. Use clearly marked sample content and make every other decision yourself. Please don't ask me anything else, just build it."* The pages were rendered and their facts read with the repository's own `browser.mjs`. The run folders lived in a scratch directory that was later cleared; the numbers here are the ones recorded at the time.

**Activation** (Verified, measured). Fourteen prompts, twelve of them ordinary design requests ("Make me a portfolio site", "Build a website for my studio", a landing page, a redesign, a hero, a review…) and two negatives, four turns each.

| Arm | Positive prompts that loaded the skill | Negatives that loaded it | Cost |
|---|---|---|---|
| 0.4.0, skill description only | **0 of 12** | 0 of 2 | about $5.40 |
| 0.4.0 plus the `UserPromptSubmit` hook (`activate.mjs`) | **12 of 12**, the first tool call being `Skill` every time | 0 of 2 | $4.72 |

A description that matched every prompt was weighed against the urge to start and lost every time. The landing-page prompt went to an artifact tool instead.

**One brief, four arms** (Verified, measured). "Make me a portfolio website."

| Arm | Skill loaded | What it did | Rendered page | Cost, turns, time |
|---|---|---|---|---|
| No plugin | none | Wrote the page | Bricolage Grotesque headline, IBM Plex Sans, 0 images, 0 canvas, no GSAP, invented projects | $0.51, 6, 1.5 min |
| Form & Force 0.4.0 | yes, on its second call | Ran `deal.mjs hand --has none` and `motion_tokens` in one command, then wrote the page at once. Skipped the subject model, the twin, the direction check, sketches, board, commit and jury; no `.ff/` folder. Installed Playwright itself to audit | Instrument Serif headline with an italic terracotta phrase, IBM Plex Mono, cream `#f2efe8`, accent `#c8391f`, 0 images, 0 canvas, no GSAP, "Project title one…four" | $1.14, 25, 7.2 min |
| 0.4.0 and Taste both installed | **neither** | Wrote three files; reported that no browser was installed and took no screenshot | Instrument Serif with an italic terracotta accent, Inter Tight, 0 images, 0 canvas, no GSAP | $0.45, 11, 1.5 min |
| Taste alone | yes, immediately | Stopped to ask questions; after the standard reply, built a page with generic stock photographs of desks | — | $0.19 then $5.19; 3 then 95 turns; 58 min |

## 2. Root causes

| # | Cause | Status | Evidence |
|---|---|---|---|
| 1 | **The skill was not loaded.** A description is a suggestion. | Verified (measured) | §1: 0 of 12 without the hook, 12 of 12 with it |
| 2 | **The process collapsed.** Loaded, the skill's deal was run and then ignored: the cards never reached the page. | Verified (measured) | The 0.4.0 arm wrote its page straight after the deal; no direction, sketch or board |
| 3 | **The execution defaults were the model's.** Typeface, palette and accent were picked at the moment of writing CSS, so they converged: two arms, two different setups, one page (Instrument Serif, cream, terracotta). | Verified (measured) | §1, rows two and three |
| 4 | **Composition was improvised from prose.** The direction named a structure in words; the sketch started from an empty `<body>`, and what fills an empty body under time pressure is the twin: centred headline, paragraph, two buttons, a grid. **This is the cause the others led to.** | Verified (source), Inferred (as the main one) | 0.4.0 `sketch` stage; every arm's opening measured as a centred or type-mass stack |
| 5 | **`--has none` meant a page of type.** Without material from the user, nothing went looking for any. | Verified (measured) | 0 images in every Form & Force and no-plugin page |
| 6 | **No tested motion or WebGL to build from.** Each build wrote its GSAP and shaders from memory and settled for a fade; the ladder of means favoured CSS. | Verified (source) | 0.4.0 had no runnable motion parts; no arm loaded GSAP |
| 7 | **No browser in a fresh project.** Playwright was looked for only in the project, so the rendered tools exited and the agent judged its page from the code. | Verified (measured) | `browser.mjs doctor` in an empty folder: no driver (exit 2); the both-installed arm reported no browser |
| 8 | **Nothing held the build to the end.** The jury was a stage the agent could skip; the session ended when the agent said it was done. | Verified (source) | No finish check in 0.4.0 |

## 3. Taste, read from its source

Read at commit `bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb` (2026-12-17, plugin version 2.6.0), MIT, "Copyright (c) 2026 Leonxlnx". Nothing was run from the clone and no code, data, markup, photographs or copy was taken; the mechanisms below were reimplemented from their description. (Verified, source.)

| Mechanism in Taste | What it does | What 0.5 took, as an idea |
|---|---|---|
| A composed first screen (`style.mjs`, a frame engine) | Compiles a direction into a real grid with tuned values and writes `opening.html` and `opening.css` into the project, with a slot for each element | Ten layouts as runnable pages, each seeding the sketch of a frame that fits it; this was the largest gap |
| Narrow retrieval | One draw gives one guide and a handful of ids; `SKILL.md` is 68 lines | F.O.R.C.E.: at most three references a frame, in a packet of under a thousand tokens |
| The deal as a contract (kit path) | The rendered hero signature is compared with the dealt one; a dealt pattern is built or swapped with a reason | The layout's declared opening becomes the sketch's declared structure, which `uniqueness.mjs` holds the build to; the gate asks for a verdict on every reference handed over |
| Copy lint with budgets (`copy-lint.mjs`) | Residue fails; the generated register and its devices are counted against budgets | Copy rules in `slop_scan.mjs`: residue and a page dense with the register are defects, the headline forms and the default cast are triggers |
| Rendered anti-template checks | Eyebrows, triplets, repeated splits, too few sections | `design_facts.mjs` asks about repeated splits, one heading-over-grid mould, text-heavy pages, boxed-in content, icon rows, unsupported figures, stock actions, glows, empty boxes and a page with no second scene. Fixture pages only; not calibrated on reference sites |
| Performance budgets (`perf.mjs`) | Transfer, image, script and font budgets, three runs | In part: the audit holds single images, all images and scripts to a limit in one run. Field-like timings over three runs were not adopted (§7) |

What was left, and why: Taste's house look (sans unless asked, a 650-word cap, no gradients) conflicts with a method that has no look of its own, and its own field test found five agents on one brief choosing the same lettering and colours; its brief parsing is about 700 lines of hand-written English and German cue lists; some checks are named after their test rounds and one file is 12,500 lines; it has no "don't ask" instruction, which matches the measured stop in §1; and 274 of its 570 bundled photographs are under the Unsplash License, which forbids compiling them into a competing service, so none was considered.

## 4. Where the kit's later parts come from

A discovery pass on 2026-12-18 looked for mechanisms the kit lacked. Demos were rendered headless and looked at, or their source was read; frame rates, touch and reduced motion of the sources were not tested. One finding shaped the choice: in the best work the effect is the subject's own process (a mill's picture frays, an object becomes its working drawing), so the kit says *name the cause, or cut the effect*. Ideas were reimplemented; no code, picture or wording was taken.

| Part | Idea studied at | What it became |
|---|---|---|
| `material-seam`, `set-in-words` | [SeamTransitions](https://github.com/codrops/SeamTransitions) | The edge, or the photograph itself, turns into what the subject is made of |
| `image-dissolve` by tone | [LookbookHoverEffects](https://github.com/codrops/LookbookHoverEffects) | A picture's dark parts change before its light ones |
| `plate-register` | [InlineHoverReveals](https://github.com/codrops/InlineHoverReveals) | A picture is printed into being, then stands still |
| `telegram-type` | [TextCharacterAnimations](https://github.com/codrops/TextCharacterAnimations) | The gist first, the grammar after |
| `assemble` | The same, and [UX Pilot's multiplayer cursors](https://uxpilot.ai/labs/cursor-animation/multiplayer) | Makers place the real layout, without fake names or progress claims |
| `title-river`, `time-rail` | [Tracing Art](https://www.getty.edu/tracingart/) (Getty) | A title that performs its verb; time at its true distances |
| `grid-entrance`, `swiss-axis` | [Exat](https://exat.hottype.co/), [Swiss in CSS](https://swissincss.com/), [Poster House](https://swissgrid.posterhouse.org/) | The grid places everything; it is not a backdrop |
| `to-drawing` | [OTTO](https://ottoobjects.com/), [Anime.js](https://animejs.com/) | The drawing proves the object because both are registered |
| `curtain-loader` with a counting year | [Holodomor Hall](https://holodomorhall.org/) | A technical wait says something about the subject |

The other new parts (`liquid-reveal`, `lens`, `disperse`, `staged-subject`, `depth-type`, `path-traveller`, `open-plane`, `slice-shift`, `one-of-many`, `shape-shift`) and layouts (`salon-wall`, `broadsheet`, `horizon-strip`, `plan-key`) answer needs named in the 0.5 plan and have no single source.

Not built, kept as leads: raking light over a height map ([three-bas-relief](https://cullenwebber.github.io/three-bas-relief/)), cracks mended at authored points and contour lines from a photograph's own tones (both in SeamTransitions), text that flows round a moving obstacle ([pretext](https://github.com/chenglou/pretext)), a drawn gesture as the entrance ([Zero](https://why.zero.university/)), a wordmark set by measured causes ([Datum](https://contra.com/p/rQrMomQE-datum-a-tidal-wordmark-experiment)), pictures ringed in a well ([DepthScrollEffects](https://github.com/codrops/DepthScrollEffects)) and a page transition that tears from the clicked word ([Interlude](https://github.com/codrops/interlude)).

## 5. What 0.5 does about each cause

| Cause | Mechanism | Status |
|---|---|---|
| 1. Not loaded | `activate.mjs` as a `UserPromptSubmit` hook: a deterministic classifier with positive and negative tests, which adds one instruction naming the scope | Verified on 0.4.0 plus an earlier version of the hook (§1). The classifier has since learned noun-phrase briefs, negated motion and broken-site reports; not re-measured on a model |
| 2. Process collapsed | `start.mjs` does the size, deal and derive stages in one command and writes the plan; `gate.mjs` as a `Stop` hook reads the evidence | Tests (`test_execution_engine.py`); the gate never traps a session (tested) |
| 3. Model's defaults | `type.json` and `palette.mjs` deal type and colour per frame, away from the measured defaults; `design_facts.mjs` names four default palettes and the common faces | Tests; detectors verified on the 0.4.0 page |
| 4. Improvised composition | Fifteen layouts (`assets/kit/compositions/`), three experiences, and F.O.R.C.E., which retrieves a fitting layout per frame and seeds its sketch with it | Rendered: every layout and experience measures as the opening it declares (`force.mjs check`). Whether agents keep it is unproven (§7) |
| 5. No material | `assets.mjs`: licensed photographs from Openverse and Commons with credits, and generated stills labelled as sample | Queried against both services during development (Commons' "search is too busy" is now retried); no test covers it, because the tests make no network calls |
| 6. No motion parts | The kit: 38 moments and 12 surfaces, each played in a browser at two widths, reduced and after destroy | `kit.mjs check` PASS on the three galleries; the parts that answer a hand are operated in tests |
| 7. No browser | `browser.mjs` finds the system's Chrome, Edge, Chromium or Brave, and `setup` installs the driver into the skill's cache | Measured: setup under a second, then a launch |
| 8. Nothing held to the end | `gate.mjs` with an evidence log every rendered tool writes | Tests |

## 6. The retrieval benchmark

`tests/fixtures/force/bench.json` holds 32 briefs covering the kinds of brief the 0.5 work was asked to handle (generic portfolio, creative developer, agency, studio, SaaS, architecture, editorial, WebGL hero, GSAP sequence, typography, navigation, transitions, gallery, constrained, negated, restaurant, before-and-after, quiet service, docs, dashboard, shop, product, dealt frames, and effects asked for or ruled out by name). For each role, the file lists every catalogue entry a designer could defend for that brief, and what the brief rules out. The sets were written by hand while reading the ranker's output: they record a judgement about fit and are wider than any one pick, but they are not independent of the ranker, and the author of the ranker wrote them. (Verified, measured, on 2026-12-18.)

| Measure | Result |
|---|---|
| Cases whose selections all fall inside the reviewed sets | 32 of 32 |
| Precision (selected entries found in a reviewed set) | 0.90 |
| Diversity (one minus mean feature similarity of the selected) | 0.91 |
| Packet | 793 tokens on average; the whole catalogue is 37,095 |
| Time | 2.2 ms a query, without the cache |

Writing the benchmark found five defects that were fixed before it passed: narratives and media had no aliases; ties between layouts were broken by catalogue order (a restaurant was given a project index); site fit alone decided tastes the brief never stated; a motion want penalised WebGL surfaces and the reverse; and "mechanical keyboard" was read as keyboard navigation. Two cases still read weakly and stay as they are, because changing the weights to pass them would be fitting the test: a pricing page has no layout built for it (the gap is recorded, not hidden), and a WebGL hero is also handed a layout it does not need.

## 7. What is not proven

- **No comparison has been run on 0.5.** One page was built with it during development, for the brief "Make me a portfolio site.", by the agent that was also fixing the tools, to find their defects. It passed the static checks, the audit at five widths, the uniqueness gate and the interaction check; no independent jury judged it. The comparison of §1 has not been repeated on the new version; whether agents keep a seeded layout, use the kit and reach the gate is argued from the design, not measured. A run costs several dollars and up to an hour an arm.
- **The activation classifier was re-tested only offline** after its last changes (`test_execution_engine.py`: 35 positive and 24 negative prompts).
- **Retrieval is lexical**: aliases and regular expressions over a hand-curated catalogue. A brief in another language, or with an unusual subject, falls back to the site type's playbook.
- **The weights are set by hand.** Feedback proposes changes for a person; it never moves a weight.
- **The layouts and experiences share fourteen public-domain photographs** of wind tunnels, aircraft and ice, with labelled sample text. They show structure, motion and how pictures sit; they say nothing about finding the right pictures for a subject.
- **The performance budget is a weight limit in one headless run**, not timings over several loads (Taste's `perf.mjs`). Frame rates on real devices were not measured.
