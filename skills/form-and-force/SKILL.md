---
name: form-and-force
description: Designs, builds and judges distinctive websites, starting from its own kit. Use when the user asks to make, build, design, redesign or restyle a website, landing page, portfolio, studio or agency site, SaaS or product page, shop, editorial page, hero, section or component; to make a page look better, more premium or less generic and AI-looking; to add motion, scroll storytelling, GSAP, page transitions, WebGL, shaders or Three.js; or to review a page's design, UI, accessibility or performance. A one-line request such as "make me a portfolio website" is this skill's job, and it decides what the user left open instead of asking. It writes one creative brief, takes a real Awwwards Site of the Year as the bar, plans words and screens, asks its kit of tested sections, motion and WebGL for every section, assembles a first page from what fits, redesigns it until it belongs to this client alone, checks the rendered page, and stays open until a finish gate passes.
license: MIT
compatibility: Built for Claude Code (filesystem, shell, browser). Scripts need Node 18+. The rendered tools need Playwright and a Chromium-family browser; `scripts/browser.mjs setup` installs Playwright once into a user cache and uses the system's Chrome, Edge or Brave when there is one. The plugin's hooks load the skill on design requests and hold a started build until its finish gate passes.
metadata:
  version: "0.5.3"
---

# Form & Force

## The kit first, then the design

A page begins from the kit and does not end there. **No page is written by hand before the kit has been asked for every section of it.** Then it is designed until nobody would name the kit.

```
start → read → brief → benchmark → words and screens
      → the kit, section by section → first page → make it theirs
      → look and measure → jury → gate
```

Four inputs, kept apart. When they disagree, the higher one wins:

| | Input | Gives |
|---|---|---|
| A | **The client**: brief, brand, wishes | Direction. The last word |
| B | **A Site of the Year** | How good it has to be, as three to five principles. Never a layout, a colour or a line of code |
| C | **The kit**: 55 sections, 23 openings, 64 moments, 24 surfaces | Working pieces to build from |
| D | **This design** | What makes it nobody else's |

**One step at a time.** After `start.mjs`, and after every step, run:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/next.mjs"
```

It prints the first stage that is not done: what it decides, what to read and run, and what is open. Do that one, then ask again. It leaves out what this job does not need.

| What an agent does | What stops it here |
|---|---|
| Lists the kit, then writes everything itself | Every section asks; a piece that fits is used, or turned down with a reason; the gate reads the page for it |
| Pastes the kit and changes the colours | The **ledger** measures how far each piece has come; the opening and the loud sections must have moved |
| Writes copy to fill the boxes, and invents figures | The **words come first**, each from a fact |
| Has no pictures, so makes a page of type | Imagery is **acquired**, credited and labelled |
| Finds its own work convincing | It is **looked at**, measured, and judged by somebody who did not make it |
| Stops when it renders | A **finish gate** holds the session |

## Stance

- **One idea, one moment.** Every section serves the idea. When in doubt, take something out.
- **Derive, never decorate.** Every decision cites a fact about the subject.
- **The register sets the ambition.** Quiet, Composed, Expressive or Radical, from the brief. Timid and overwrought both fail.
- **Decide by looking.** Open the sheets and screenshots the scripts make.
- **Truth and the floor are not traded.** No invented clients, people, quotes, numbers or awards; samples say so. Accessibility, reduced motion, performance and security are gates.
- **Respect the project.** Inspect first, keep working architecture and uncommitted work, use the lowest tool that carries the idea.
- **Claim only what ran.** A check that did not run is reported as not run. Opening a kit file is not using it.

## 1. Size the job

| Scope | Examples | Path |
|---|---|---|
| **S: a fix** | A jittery animation, one state | Read, fix inside the existing language, floor checks for what changed, report. No stages |
| **M: a section or component** | A pricing table, one hero | Seven stages: a short brief, one row, the kit, its place in the page |
| **L: a page or site** | A landing page, a portfolio | Nine stages, one juror, two rounds |
| **XL: a launch** | A full site with several pages, a design system | Nine stages, a juror in a fresh context, three rounds |
| **Review only** | "Audit this" | Gather rendered evidence, floor and jury on what exists, report. Change nothing uninvited |

For a page, a site or a section, start in the project folder:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/browser.mjs" doctor      # once per machine; run `setup` if it says so
node "${CLAUDE_SKILL_DIR}/scripts/start.mjs" "<the brief, in the user's words>"
```

Override with `--site`, `--register`, `--scope`, `--has`; `--brand <tokens.json>` binds the owner's name, logo, colours and typefaces; `--benchmark <address>` takes the user's reference. `--explore` finds the idea the long way first, for a job where the idea is the product or the user asks to see directions ([concept](references/concept.md), [flow](references/flow.md)). From here on a script is named without its folder; run it like these, in the project.

Ask the user only for facts that block the work and cannot be discovered; list what was assumed in the report. The project's mode: [project-modes](references/project-modes.md); its kind: [site-types](references/site-types.md). Existing projects: [repository-workflow](references/repository-workflow.md).

## 2. Read, and brief

[references/brief.md](references/brief.md) is the core of this step.

1. **Facts** into `.ff/direction.json`: eight for a site, from four kinds of source. A brief that gives nothing still has a subject: choose one, and label it as a sample.
2. **The brief** into `.ff/brief.json`: what this is, the one idea and the fact under it, the one moment, what the site always and never does, its voice, type, colour, motion, pictures. A brief that a rival could sign is refused. `start.mjs brief --css <styles folder>/ff-tokens.css` writes the plan, the tokens and the benchmark.
3. **The benchmark** ([references/benchmark.md](references/benchmark.md)): one Site of the Year from the official list, chosen by relevance. `benchmark.mjs look`, then say what three to five of its principles become for this client, and where.
4. **Words and screens** in `.ff/copy.json`: for each section one purpose, what stands there and how many, what leads, how loud, what moves, and its words ([writing](references/writing.md)). The kit is asked with these rows; a vague row gets a poor answer.

## 3. The kit, and the first page

[references/foundation.md](references/foundation.md) is the core of this step.

```bash
foundation.mjs plan       # F.O.R.C.E. once for the page, once for every section
foundation.mjs look       # the candidates in this site's own colours: open the sheet
foundation.mjs open <ids> # read the ones you mean to use
foundation.mjs check      # after "take", "because", "change" and "not" in .ff/kit.json
foundation.mjs assemble --out index.html      # in an app: --as fragments --out <folder>
```

From a fit of 60 a piece really fits, and leaving it needs a reason. Where the kit has nothing, or something worse, make it ([composition](references/composition.md) §13). The section that carries the signature is often the one to make yourself.

## 4. Make it theirs

What was assembled is a demo with your headings. Spend most of the time here, **in the assembled files**: `foundation.mjs section` hands you the next section, its code and what you said you would change. Never write the page again beside them.

- **Pictures first.** Look at every contact sheet. Credits stay; no acquired image is presented as the owner's work ([imagery-sourcing](references/imagery-sourcing.md)).
  ```bash
  assets.mjs search "<what is in the picture, 2-4 words>"   # then: assets.mjs get <ids> --to <image folder>
  assets.mjs material search "<what it is made of>"         # surfaces, models; also: icons, art
  draw.mjs object|mark|place …                              # a thing at true size, a mark, real streets
  ```
- **The real words**, from `.ff/copy.json`; a new one goes there first. `copy.mjs page` compares.
- **The opening and the signature**, marked `data-beat="SIG"`. Then the loud sections, then the quiet ones. Change what leads, the scale, the line, the crop, the order, what a visitor does. New colours are not a redesign.
- **One hand:** the same margins, few text sizes, one way of drawing a line, one motion character; something crosses a seam; something is taken out.
- `foundation.mjs ledger` says how far each piece has come; a section written from nothing counts as made here. Keep `data-act` and `data-from` on each section.
- Compose the narrow screen again; never shrink the wide one. Hover is never the only way. Native elements first; ARIA only where they cannot do the job. Real routes, every state.

Load what this design uses:

| Deciding | Read |
|---|---|
| What good means, and what is always missed | [taste](references/taste.md) §3–13, [craft-curriculum](references/craft-curriculum.md) |
| The grid, the page as a sequence, the narrow screen | [composition](references/composition.md) |
| The voice, the type system | [typography](references/typography.md) |
| Colour, material and light, the media plan | [colour-and-imagery](references/colour-and-imagery.md), [assets/page-plan.md](assets/page-plan.md) |
| What moves, and when | [motion-direction](references/motion-direction.md), [assets/motion-score.md](assets/motion-score.md) |
| How it is built: GSAP, Lenis, triggers, clean-up | [motion-craft](references/motion-craft.md), [kit](references/kit.md) |
| A canvas, a shader, a 3D scene | [creative-coding](references/creative-coding.md) |
| Components and their states | [component-craft](references/component-craft.md), [component-atlas](references/component-atlas.md) by heading, [component-architecture](references/component-architecture.md), [assets/component-spec.md](assets/component-spec.md) |
| The journey, empty and error states | [experience-flow](references/experience-flow.md) |
| Registers, a direction that was sent back | [direction](references/direction.md) §3, §10, [assets/direction-brief.md](assets/direction-brief.md) |

## 5. Look, and measure

Run what the project has (build, typecheck, lint, tests), then:

```bash
slop_scan.mjs . --strict
kit.mjs check <page or url>     # every part mounted, drawn, cleaned up
audit_page.mjs <url> --viewports jury --reduced
compose.mjs read <url>          # how the sections really stand, and what to change
taste.mjs measure
uniqueness.mjs <out>/report.json --direction .ff/direction.json --remember
interaction_check.mjs <url>
```

**Look at `first.jpg`, `flatplan.jpg` and `sheet.jpg` after every audit,** and hold them against the brief, the benchmark's principles, the kit's own finish, and what is really there. Change the weakest screen first. Hard gates: [floor](references/floor.md); more: [accessibility](references/accessibility.md), [responsive-engineering](references/responsive-engineering.md), [performance-engineering](references/performance-engineering.md), [security-and-integrity](references/security-and-integrity.md). By hand: keyboard, 200% zoom, reduced motion, touch.

## 6. Sit the jury

L and XL ([references/jury.md](references/jury.md)). A fresh context gets the evidence, [assets/jury-brief.md](assets/jury-brief.md) and what `benchmark.mjs ask` prints, and nothing else. **If you may not start an agent unasked, do not stop here and do not ask first:** sit the cold review yourself (`cold-self`, jury.md §3: the images before the brief, the read before the marks), and say in the report that nobody else has judged it and that a fresh juror is one word away. Cold read, twin test, ten dimensions out of 100, whether each principle of the benchmark is on the page, whether it could be taken for the kit's demo, and findings with a place and a change. `jury_score.mjs .ff/jury.json` computes the verdict; ship needs 86 and the minimums. Rounds are limited: at the last one, report what is open.

## 7. Report

```bash
gate.mjs    # PASS, or what is open and the command for each
```

The Stop hook runs the same gate. If the user accepts the work as it is: `gate.mjs --done "<their words>"`. Report with [assets/report-template.md](assets/report-template.md): the benchmark, what came from the kit and what was made here, commands with their actual results, and what was not verified.

## With other design skills

When the user names another one, follow theirs. Otherwise this skill leads and no second one is loaded for the same page.

## Load only what the task needs

`route.mjs` prints the reading route by scope, mode and need (`webgl`, `transitions`, `component`, `explore` …). A fix reads only what governs the thing fixed.

## Scripts

Run them, unread. Each has `--help`.

| Script | Purpose |
|---|---|
| `scripts/start.mjs "<brief>"\|brief\|show` | Opens a job; checks the brief; writes the plan |
| `scripts/next.mjs [--all]` | The one next step |
| `scripts/benchmark.mjs show\|use\|look\|check\|ask` | The Site of the Year |
| `scripts/copy.mjs init\|check\|page\|show` | Words and screens, and the page against them |
| `scripts/foundation.mjs plan\|look\|open\|check\|assemble\|section\|ledger\|ask` | The kit, section by section; the first page; what became of it |
| `scripts/force.mjs list\|show\|query` | F.O.R.C.E., the retrieval engine (kit.md §9) |
| `scripts/kit.mjs list\|show\|add\|check` | Parts: markup, install, rendered check |
| `scripts/compose.mjs read <url>\|offer\|openings` | How sections stand, as built; ways to stand |
| `scripts/assets.mjs search\|get\|material\|icons\|art` | Licensed photographs, surfaces, models, icons, stills |
| `scripts/draw.mjs object\|mark\|place` | Things at true size, a mark, real streets |
| `scripts/inspect_repo.mjs`, `scripts/slop_scan.mjs` | The project; a static scan for faults |
| `scripts/audit_page.mjs <url…>` | Rendered audit |
| `scripts/uniqueness.mjs`, `scripts/layout_signature.mjs` | Against stock pages, the kit and earlier projects |
| `scripts/interaction_check.mjs`, `scripts/motion_strip.mjs` | Plays every interaction; a moment as a filmstrip |
| `scripts/taste.mjs measure` | What can be measured of taste |
| `scripts/jury_score.mjs`, `scripts/gate.mjs` | The verdict; the finish gate and Stop hook |
| `scripts/palette.mjs`, `scripts/motion_tokens.mjs` | A checked palette; timings from a character |
| `scripts/browser.mjs`, `scripts/route.mjs`, `scripts/activate.mjs`, `scripts/feedback.mjs`, `scripts/contact_sheet.mjs` | Browser set-up, reading routes, the hook, lessons kept locally, sheets |
| With `--explore` or `--deal`: `scripts/concept_check.mjs`, `scripts/deal.mjs`, `scripts/direction_check.mjs`, `scripts/sketch_board.mjs`, `scripts/flow.mjs`, `scripts/storyboard.mjs`, `scripts/assemble.mjs`, `scripts/seams.mjs`, `scripts/review.mjs` | Ideas, sketches, score, storyboard, blind rounds |

History (`~/.form-and-force/`) stays on this machine and holds no page content; `--no-history` turns it off. Never install packages globally. Without a browser: [direction](references/direction.md) §13, and report which judgements lacked rendered evidence.
