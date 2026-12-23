# The Taste kit, ported

What was brought over from Taste Skill's kit, what was written anew where it had nothing better, what was left out, and why. This is the record behind the parts; how to use them is in [the kit's reference](../../skills/form-and-force/references/kit.md).

## What was read

| Repository | Commit | Version | Licence | Files |
|---|---|---|---|---|
| [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | `bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb` (2026-12-17) | 2.6 | MIT, Copyright (c) 2026 Leonxlnx | 3,822 |
| [Leonxlnx/taste-skill-classics](https://github.com/Leonxlnx/taste-skill-classics) | `5e08c9383dc4ad7fc0df70e1ac8cfa09ec356305` (2026-10-19) | seven earlier skills | MIT, the same holder | 24 |
| [Leonxlnx/imagegen-skills](https://github.com/Leonxlnx/imagegen-skills) | `beb16b0d0f4dae9a6f5cb04ea41e97b93a54ab8e` (2026-10-19) | four skills | MIT, the same holder | 13 |

The licence files were read in each repository. They cover the code. Photographs, fonts and icon files inside the repositories have their own terms and were judged one kind at a time (below).

## What is in it

| Part of the upstream kit | How much | What it is |
|---|---|---|
| `assets/sections/` | 339 files | Ready sections, one HTML fragment each |
| `assets/layout/` | 62 opening fragments, `deal.mjs`, `check.mjs` | Forty-nine named ways to open a page, dealt from a seed |
| `assets/scenes/` | 49 (40 dealt, 9 retired) | Pinned scroll scenes on one small library |
| `assets/effects/` | 25 in seven families | Shader and canvas grounds, picture treatments |
| `assets/moments/`, `assets/motion/parts/`, `assets/components/`, `assets/moves/` | 18, 17, 24 and 11 | Entrances, small working parts, cards and page-long devices |
| `assets/parts/` | 43 | Closing sections, footers and navigation bars |
| `assets/objects/`, `assets/three/` | 17 folders and 4 pieces | Printed photographs, drawn products, Three.js pieces with a 690 KB library |
| `assets/diagrams/` | 1 module, 94 KB | Node-and-line diagrams |
| `tools/` | about 30 | Drawings, frames, gradients, patterns, marks, palettes |
| `scripts/` | 62 | The workflow, the checks, and helpers for photographs, icons and motion |
| `references/`, `library/` | 43 and 13 | Guides; data on type, colour and studied sites |
| `assets/photos/` | 65 MB | Photographs from Unsplash and from open collections |

## The matrix

The five classes: **port** (the mechanism is taken over nearly whole), **adapt** (taken over and changed to our system), **reimplement** (the idea, in new code), **keep ours**, and **leave**.

| Upstream | Here before | Class | What became of it |
|---|---|---|---|
| Held scenes and their library | Pins, but no scene that is one continuous picture | Port and adapt | Eight scenes on `moments/stage.js`, whose timing contract comes from `scenes/lib.js` and whose pin, scrub and clean-up are ScrollTrigger's. Two more, `drum` and `rising-columns`, are new code on an idea |
| Grounds and picture treatments | Fourteen surfaces, none made from a photograph's own tones | Port and adapt | `engraving`, `halftone`, `reeded-glass`, `dot-terrain`, `pool-light`, `window-light`, on our WebGL helper: one context, drawn on demand, a still under reduced motion |
| Working parts | No tabs, form states, lightbox or copy button | Port and adapt | `tabs`, `form-states`, `lightbox`, `copy-line`, `split-flap`; `held-side` is new code |
| Sections | Seven | Port and adapt | Sixteen of 339: those that hold a shape of content ours could not. Each has our tokens, its own sample subject, and a layout in the grammar |
| Openings | Fifteen layouts, one tag for the kind of opening | Port four; reimplement the choice | `spine-name`, `object-between`, `first-question` and `billing-block` as layouts. The list of openings became 41 entries that say *when* each is true, and `compose.mjs openings` offers three for a brief. Not dealt blindly: the concept chooses |
| `deal.mjs`, `start.mjs`, `gate.mjs`, `consistency.mjs` | `deal`, `start`, `next`, `gate`, `compose`, `taste measure`, `uniqueness` | Keep ours | The same jobs, held to evidence. The idea of a history that keeps two projects apart became the `habit` rule |
| `tools/object.mjs`, `tools/lib/draw`, marks | Nothing that draws | Port and adapt | `draw.mjs`: eleven objects from their real measures and three grounds from a client's mark. Its invented street map became real streets from OpenStreetMap |
| `scripts/icons.mjs` | Advice only | Reimplement | `assets.mjs icons`: one family, one weight, pinned versions, checked sums. No icon file is in the package |
| `scripts/photos.mjs` | `assets.mjs search` and `get` | Keep ours | Ours already checks licences and writes credits |
| `scripts/motion-lint.mjs`, `svg-quality.mjs` | `slop_scan` read motion for a few habits | Reimplement | `craft_rules.mjs`: eleven questions about how movement and drawings are written |
| `scripts/perf.mjs` | Budgets, long tasks, rest | Reimplement one measure | The even scroll: how many frames came late at a steady speed, and over which section |
| `scripts/copy-lint.mjs`, `shoot.mjs`, `moments.mjs`, `inspect.mjs` | `copy`, `audit_page`, `force`, `design_facts` | Keep ours | No measure was found that ours lacks and needs |
| Three.js pieces | Nothing solid | Reimplement as another idea | `cut-and-whole`: a turned thing from the maker's own section, in 27 KB instead of 690. The glaze that climbs the wall is an idea seen in `thrown-piece`; the cut, the measures and the code are ours |
| Accordion, snap gallery, price toggle, counting numbers | The platform, `drag-strip`, `cost-lines` | Leave | HTML does it, or a part here does it better |
| Diagrams of nodes and lines | `draw-line`, `assemble` | Leave | It is a page of boxes with travelling dots unless the system is real; then a drawing of that system says more |
| Device frames, torn edges, scribbles, faint patterns, gradient meshes, glows | Questions against most of them | Leave | They decorate. A real screen needs no drawn laptop round it |
| Type and colour libraries | `type.json`, `palette.mjs` | Keep ours | |
| Library of 312 studied sites | Two studies of our own | Leave | Other people's analysis, without the pages it is about |
| Classics: brutalist, minimalist, soft and the earlier versions | Most of it, as principles | Knowledge only | They prescribe a look: fonts, palettes, nested borders. What was missing and holds for any look went into the references |
| imagegen: image to code | Nothing | Knowledge only | [project-modes §18](../../skills/form-and-force/references/project-modes.md): a design that arrives as a picture |
| imagegen: brand kit | The mark was assumed to exist | Knowledge only | What to do for a client without a mark (`colour-and-imagery` §9, `draw.mjs mark`) |
| Photographs | None in the package | Leave | The licence of the repository does not cover them, and each site needs its own. `assets.mjs` finds licensed ones |
| Fonts, icon files, vendored libraries | Linked, never bundled | Leave | |

Every ported file says in its head where it comes from, at which commit, and what changed. The same record is in `catalog.json` (`origin` on an entry, `origins` for shared code); `force.mjs validate` refuses a file whose head and record disagree, and the table in the [notices](../../THIRD_PARTY_NOTICES.md#taste-skill) is generated from it.

## What the comparison showed

| Taste does well | Form & Force does well | Neither did |
|---|---|---|
| Breadth: something concrete for nearly every section | The idea first, from the client's facts, and a refusal of ideas that would fit anybody | Interfaces where the *content* is the control: a sentence that is a form, a paragraph that points into its picture |
| Scenes that are one continuous picture from first to last frame | Each section decided from the shape of what it holds, and read again on the built page | Layouts whose distances are true: hours, heights, sizes, shares |
| Openings as a vocabulary, with a shuffle that remembers | Evidence: a gate that reads what ran and what it found | Drawings made from the client's own figures, that would be another drawing for another client |
| Small working parts with all their states | Retrieval that names a few references and says why | A page that lets the reader choose how much of it there is |
| Pictures prepared from pictures: engraving, halftone, glass | Restraint as a rule: one signature, a budget, reasons | A question to an agent that has used the same good layout twice |

The third column was the plan for the second half of the work.

## What was made here

Forty entries come from neither kit.

- **The content is the control:** `live-sentence` and `the-sentence-is-the-control` (a form in the client's own sentence), `read-the-picture` and `read-in-the-picture` (phrases and places in a picture that find each other), `as-long-as-you-have` and its section (one text at three true lengths), `page-facts` and `page-about-itself` (the page weighs itself while it is read), `thumb-index` (a register cut into the page's edge).
- **Drawn from the client's figures:** `growth-rings`, `woven-name`, `unfold`, `cut-and-whole`, and the sections that stand on them: `a-ring-for-every-year`, `cloth-from-a-name`, `folded-plan`, `stands-on-its-choices`.
- **True distances:** `programme-score`, `profile-horizon`, `to-one-scale`, `nine-to-one`, `drawn-that-many`, `cut-through-the-wall`.
- **Openings that are a way in:** `name-as-doors`, `house-of-rooms`.
- **Sections for a shape of content:** a claim, an argument, a hand-over, a set of equals, a voice, an index, a story (`note-in-a-field`, `every-line-ends-it`, `handed-on`, `one-comes-forward`, `letter-on-its-paper`, `back-of-the-book`, `chapters-pass-over` and others).
- **Two complete pages:** `kept-orchard` and `one-night-guide`.
- **Two rules:** openings chosen by the reason that makes each one true, and `habit`, which asks when the same layout or the same half of a page comes back.

`node scripts/force.mjs list --level layout` (or `section`, `component`, `effect`, `sequence`, `experience`) shows them beside everything else. They have no list of their own in the tools: a brief does not care who made a part.

## One kit

- One loader, one stylesheet, one set of tokens, one way to mount and to clean up. Nothing of Taste's `system.css` or `fx.js` is loaded.
- One catalogue and one retrieval. A ported part competes with ours on the same terms and leaves by the same door (`feedback --verdict`).
- One record of layouts. A section enters only with a layout in `grammar.json`, so that `compose.mjs` can offer it, draw it and recognise it on a page.
- No mandatory dependency was added. `draw.mjs place` and `assets.mjs icons` ask a service only when they are run.

## When upstream changes

1. Clone it, and read `git log bada7b70..HEAD -- skills/taste-skill/assets skills/taste-skill/tools` against the paths in the generated table.
2. For a part that changed: read the difference and decide whether the fault it repairs is also ours. Our version has other foundations; a merge by hand is the rule.
3. For a new part: the questions of the matrix. Does it exist here, which is better, does it need its own dependency, whose is it?
4. Change the commit in `catalog.json` and in the heads of the files together. `force.mjs validate` fails until both agree.

## What is not known

- No page has been built from a brief with the enlarged kit and compared with one built without it. More to choose from is not proof of better choices.
- The parts were looked at in one Chromium browser on macOS, at 1440 and 390, and with reduced motion. Safari, Firefox, a real phone and a screen reader were not tried.
- The 339 upstream sections were read as files and as contact sheets, not each in use. A good one may have been passed over.
- `draw.mjs place` was tried on two cities; a service nobody here runs answers it.
