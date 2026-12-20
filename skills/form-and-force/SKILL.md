---
name: form-and-force
description: Designs, builds and judges distinctive websites end to end. Use when the user asks to make, build, design, redesign or restyle a website, landing page, portfolio, studio or agency site, SaaS or product page, shop, editorial page, hero, section or component; to make a page look better, more premium or less generic and AI-looking; to add motion, scroll storytelling, GSAP, page transitions, WebGL, shaders or Three.js; or to review a page's design, UI, accessibility or performance. A one-line request such as "make me a portfolio website" is this skill's job, and it decides what the user left open instead of asking. It invents one big idea that only this brand could have, tests and sketches three and chooses by looking, acquires licensed or generated imagery, builds with tested GSAP and WebGL parts in the project's own stack, renders and audits the page in a browser, and holds the build open until a finish gate on the rendered evidence passes.
license: MIT
compatibility: Built for Claude Code (filesystem, shell, browser). Scripts need Node 18+. The rendered tools need Playwright and a Chromium-family browser; `scripts/browser.mjs setup` installs Playwright once into a user cache and uses the system's Chrome, Edge or Brave when there is one. The plugin's hooks load the skill on design requests and hold a started build until its finish gate passes.
metadata:
  version: "0.5.1"
---

# Form & Force

A method for deciding what a page should be, building it properly, and judging what was actually built. It has no look of its own: a public-service form, a dense trading screen and an immersive launch each get their own answer.

## Why it works this way

An agent's design work is competent and predictable for seven reasons. Each has a mechanism here.

| Cause | Mechanism |
|---|---|
| **The mode, at every level.** Asked to choose, a model picks the most typical thing: the idea, the layout, the typeface, even the most typical "original" | You invent **twelve ideas** from dealt questions and kill the obvious; scripts refuse what a rival could use, default faces and colours, and what recent projects used |
| **Words.** Directions in prose sound different and render the same | A direction is **drawn** before it is chosen: rendered sketches, side by side |
| **A template.** A page that starts from a layout ends as that layout | Sketches are **written from nothing** for their idea; one that measures as a kit layout or an earlier project is refused by name |
| **Nothing in hand.** No photographs, so a page of type | Imagery is **acquired**: licensed photographs or generated stills, credited and labelled |
| **Hand-written motion.** Fades, because they are safe | Motion comes from a **kit** of tested GSAP and WebGL parts, with reduced motion, touch and clean-up built in |
| **Self-defence.** Whoever wrote the rationale finds the result convincing | The work is **judged cold**, from pictures, against the page anyone would have made; a script derives the verdict |
| **Stopping early.** A page that renders is called done | A **finish gate** reads the rendered evidence, newer than the last change, and holds the session until it passes |

```
start → read → invent (seeds, treatments, critic) → sketch, board, choose
      → derive → imagery → build with the kit
      → floor → uniqueness → interactions → jury → gate → report
```

## Stance

- **Derive, never decorate.** Every decision cites a fact about the subject. Lists of defaults are checks run afterwards, never where ideas come from.
- **The register sets the ambition.** Quiet, Composed, Expressive or Radical is decided from the brief. Timid and overwrought both fail; WebGL is not quality and neither is minimalism.
- **Decide by looking.** Sketch before arguing; look at the rendered page before reading the rationale. Measurements are evidence, never verdicts.
- **Truth and the floor are not traded.** No invented clients, projects, people, quotes, numbers or history: sample content says it is sample. Accessibility, reduced motion, performance and security are gates.
- **Respect the project.** Inspect before acting, keep working architecture and uncommitted work, use the lowest tool that carries the idea.
- **Claim only what ran.** A check that did not run is reported as not run; a reference not read was not used.

## 1. Size the job

| Scope | Examples | Path |
|---|---|---|
| **S: a fix** | A jittery animation, one state, an accessibility defect | Read, fix inside the existing language, floor checks for what changed, report |
| **M: a section or component** | A pricing table, a navigation, one hero | Two frames, build, floor, one jury round |
| **L: a page or flow** | A landing page, a portfolio, a checkout | Every stage, three frames, two jury rounds |
| **XL: a site or launch** | A full site, a redesign, a design system | Every stage, three frames, the user sees the board, a juror in a fresh context, three rounds |
| **Review only** | "Audit this", "critique this" | Read, gather rendered evidence, floor and jury on what exists, report. Redesign nothing uninvited |

For a page, site or section, start in the project folder:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/browser.mjs" doctor      # once per machine; run `setup` if it says so
node "${CLAUDE_SKILL_DIR}/scripts/start.mjs" "<the brief, in the user's words>"
```

For L and XL it prints the twin (the page any agent would make) and the questions your ideas must answer, and writes `.ff/request.json` and the files you fill in (§3). For M it deals the frames at once. Both arm the gate. Override with `--site`, `--register`, `--scope`, `--has`; `--brand <tokens.json>` binds the owner's name, logo, colours and typefaces. `--limits "surfaces=1"` changes a budget, only when the user asks for it. `${CLAUDE_SKILL_DIR}` is this skill's directory.

Ask the user only for facts that block the work and cannot be discovered: real proof, legal constraints, brand rules. Everything the plan assumes is stated in it; continue on it and list the assumptions in the report. The project's mode is a section of [references/project-modes.md](references/project-modes.md); the reading route for the job is in the plan (`reading`), or from `route.mjs --scope … --mode …`. After each milestone, record what the evidence showed with `feedback.mjs add` ([references/repository-workflow.md](references/repository-workflow.md) §10).

## 2. Read

```bash
node "${CLAUDE_SKILL_DIR}/scripts/inspect_repo.mjs" .       # stack, tokens, routes, motion, git state
node "${CLAUDE_SKILL_DIR}/scripts/slop_scan.mjs" .          # baseline, before anything changes
node "${CLAUDE_SKILL_DIR}/scripts/audit_page.mjs" <url>     # an existing site: the "before" evidence
```

Read the files that define the design and note what must be preserved ([references/repository-workflow.md](references/repository-workflow.md)). Then read the subject into the **subject model** in `.ff/direction.json`: fifteen or more concrete facts (for L) from six kinds of source, each a fact, an assumption or an unknown; the truth inventory; the material in hand ([references/direction.md](references/direction.md) §2). With no real content, the facts are about the discipline and its material, and every entry is a labelled sample. The site type's expectations and proof rules are in [references/site-types.md](references/site-types.md).

## 3. Direct

For L and XL, [references/concept.md](references/concept.md) is the core of the method. The kit stays shut until step 3.

1. **Read the brand** into `.ff/direction.json`: the facts, and what the name, mark, product, people, place, process and promise are.
2. **Twelve seeds** in `.ff/concepts.json`, each from a different question. Put a rival's name on each; kill what survives it, what the twin does and what three other agents would reach. `concept_check.mjs --stage seeds`.
3. **Three treatments**: one idea from one fact, the opening beat by beat, the signature moment with its phone, reduced and keyboard versions, where it goes quiet, and what builds every beat: a kit part, a composed engine, or your own code under the kit's contract. `--stage treatments`.
4. **One cold critic** marks them from `concept_check.mjs critic-brief` alone.
5. **The proposal**: your reading of the brief, then type, palette, motion and imagery for each idea in `.ff/proposal.json`. `start.mjs check-proposal` says what to answer again, or writes the plan and three empty sketches.
6. **Draw each sketch from nothing**: the opening, the signature moment, the start of the journey, real words, real size. Board them, view `board.jpg`, and choose by looking, before re-reading any rationale.
   ```bash
   node "${CLAUDE_SKILL_DIR}/scripts/sketch_board.mjs" .ff/sketches/frame-*.html
   node "${CLAUDE_SKILL_DIR}/scripts/start.mjs" choose <X> --css <styles folder>/ff-tokens.css
   ```
7. **Commit:** `choose` writes the tokens and records the choice; write the brief on one screen with [assets/direction-brief.md](assets/direction-brief.md).

For M, answer the dealt lenses as devices (*fact, therefore a rule you could see in a screenshot*) and run `direction_check.mjs` ([references/direction.md](references/direction.md) §5–7).

A direction the user supplied is one of the three treatments, tested like the others. A brand's owned marks, colours and typefaces are binding.

## 4. Derive the language

The chosen frame is the source of truth. Import its tokens file; use `var(--ff-…)` and `--font-…`, and add no new colour value or typeface without a reason in the brief. Load only what this direction uses:

| Deciding | Read |
|---|---|
| The grid, the forces, the flatplan, the narrow screen | [references/composition.md](references/composition.md) |
| The voice, the type system | [references/typography.md](references/typography.md) |
| Colour strategy, material and light, the media plan | [references/colour-and-imagery.md](references/colour-and-imagery.md) |
| Finding and making imagery, licences, credits | [references/imagery-sourcing.md](references/imagery-sourcing.md) |
| A drawing, canvas, shader or 3D scene | [references/creative-coding.md](references/creative-coding.md) |
| What moves, the character, choreography, scroll | [references/motion-direction.md](references/motion-direction.md) |
| The kit parts, GSAP and Lenis architecture | [references/kit.md](references/kit.md) |
| The journey, state inventories | [references/experience-flow.md](references/experience-flow.md) |
| Tokens in three tiers, component contracts | [references/component-architecture.md](references/component-architecture.md), [assets/component-spec.md](assets/component-spec.md) |

The motion tokens come with the frame (`motion_tokens.mjs` gives another character). Cast and time any sequence of two or more movers in [assets/motion-score.md](assets/motion-score.md) before coding it. For L and XL, read [references/craft-curriculum.md](references/craft-curriculum.md) and plan the sections in [assets/page-plan.md](assets/page-plan.md).

## 5. Build

- **Imagery first**, as the frame's plan says. Look at every contact sheet before choosing. Credits stay visible; generated and acquired images are never presented as the owner's work.
  ```bash
  node "${CLAUDE_SKILL_DIR}/scripts/assets.mjs" search "<what is in the picture, 2-4 words>"
  node "${CLAUDE_SKILL_DIR}/scripts/assets.mjs" get <ids> --to <image folder>
  node "${CLAUDE_SKILL_DIR}/scripts/assets.mjs" art --surface contour --count 4 --to <image folder>
  ```
- **The kit executes, it never decides.** The gate checks the parts the chosen frame's map names. `kit.mjs show <id>` gives each part's markup. Where no part does the beat, write it under the same contract ([references/kit.md](references/kit.md), [references/motion-craft.md](references/motion-craft.md)).
  ```bash
  node "${CLAUDE_SKILL_DIR}/scripts/kit.mjs" add <the frame's parts> --to <public folder>
  ```
- Use the project's stack and conventions. Real routes, every state: loading, empty, error, success, disabled, long text. Native elements first; ARIA only where they cannot do the job.
- Carry the idea through the later sections as its journey says, quiet where it says quiet. Compose the narrow screen again; never shrink the wide one. Hover is never the only way to learn or do anything.
- Components: the interaction foundation first, then a visual layer made for this project ([references/component-craft.md](references/component-craft.md)). Search [references/component-atlas.md](references/component-atlas.md) by heading; never read it whole.

## 6. Clear the floor

Run what the project has (build, typecheck, lint, tests), then:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/slop_scan.mjs" . --strict
node "${CLAUDE_SKILL_DIR}/scripts/kit.mjs" check <page or url>                 # every planned part mounted, drawn, cleaned up
node "${CLAUDE_SKILL_DIR}/scripts/audit_page.mjs" <url> --viewports jury --reduced
node "${CLAUDE_SKILL_DIR}/scripts/uniqueness.mjs" <out>/report.json --direction .ff/direction.json --remember
node "${CLAUDE_SKILL_DIR}/scripts/interaction_check.mjs" <url>
```

Look at `first.jpg`, `flatplan.jpg` and `sheet.jpg` after every audit. The hard gates are in [references/floor.md](references/floor.md); detail in [references/accessibility.md](references/accessibility.md), [references/responsive-engineering.md](references/responsive-engineering.md), [references/performance-engineering.md](references/performance-engineering.md) and [references/security-and-integrity.md](references/security-and-integrity.md). Also pass by hand: keyboard, 200% zoom, reduced motion, touch. Clearing the floor says nothing about whether the work is good.

## 7. Sit the jury

Follow [references/jury.md](references/jury.md); judge the rendered work, never the memory of the code. Film each designed moment: `motion_strip.mjs <url> --trigger load --reduced`.

1. **Who judges:** never the builder defending its rationale. A fresh context or the user gets the evidence and [assets/jury-brief.md](assets/jury-brief.md) and nothing else until its cold read is written (XL, and L with a new direction).
2. **Cold read** from `first.jpg` alone, then the flatplan; then the **twin test**: what the page does that the twin does not. Differences of finish only mean the direction failed.
3. **Mark ten dimensions out of 100**, the whole site: a band in words, points inside it, evidence. Answer the disqualifiers. Findings name where, what is seen, why it weakens the work, the change and its level.
4. **The verdict is computed:** ship needs 86 and the dimension minimums. A juror may be stricter than the script, never more lenient. Rounds are limited.
   ```bash
   node "${CLAUDE_SKILL_DIR}/scripts/jury_score.mjs" .ff/jury.json [--previous .ff/jury-1.json]
   ```

## 8. Report

```bash
node "${CLAUDE_SKILL_DIR}/scripts/gate.mjs"    # PASS, or what is open and the command for each
```

The Stop hook runs the same gate. If the user accepts the work as it is or asks to stop, `gate.mjs --done "<their words>"` and name what stayed open. Report with [assets/report-template.md](assets/report-template.md): the direction, what changed, commands with their actual results, the jury's verdict, assumptions, what was not verified. Never say a check passed unless it ran and passed.

## With other design skills

Form & Force depends on no other skill. When the user names another design skill (Taste Skill, a house design system), follow theirs. Otherwise this skill leads the build and no second design skill is loaded for the same page: two kits, two token sets and two gates in one page make neither. Never say another skill's tool ran unless it did.

## Load only what the task needs

`route.mjs` prints the reading route by scope, mode and need (`webgl`, `transitions`, `component`…), each with sections and the stage it precedes, from `scripts/routes.json`; `start.mjs` puts it in the plan. A fix reads only what governs the thing fixed.

## Scripts

Run them; you need not read them. Each prints its usage with `--help`.

| Script | Purpose |
|---|---|
| `scripts/start.mjs "<brief>"\|check-proposal\|choose\|show` | Opens a job, checks your proposal, writes the plan and empty sketches, commits the choice |
| `scripts/concept_check.mjs [--stage …]\|moves\|critic-brief` | Seeds, treatments and the critic's marks: refuses the swappable and the unbuildable, then ranks |
| `scripts/route.mjs --scope … --mode …` | The references a task needs, by stage; `check` validates the routing |
| `scripts/inspect_repo.mjs [dir]` | Read-only inventory: stack, styling, tokens, routes, motion code, git state |
| `scripts/slop_scan.mjs [dir] [--strict]` | Static scan for failures and defaults; states what it did not read |
| `scripts/deal.mjs hand\|swap\|record\|recent` | Deals lenses, structures and media for M, and when a step falls back |
| `scripts/palette.mjs [--strategy …]` | A palette as contrast-checked OKLCH tokens, away from the defaults |
| `scripts/direction_check.mjs [file]` | Rejects frames before they are drawn: no fact, a mood, a twin |
| `scripts/sketch_board.mjs <frames…>` | Sketches side by side, wide, narrow and blurred; measures whether they differ |
| `scripts/motion_tokens.mjs --action …` | Durations, curves, a spring, travel and stagger from a motion character |
| `scripts/kit.mjs list\|show\|add\|check` | The kit of GSAP and WebGL parts: catalogue, markup, install, rendered check |
| `scripts/force.mjs query\|packet\|show\|feedback` | F.O.R.C.E.: references to study, ranked for fit, with verdicts ([references/kit.md](references/kit.md) §9) |
| `scripts/assets.mjs search\|get\|art` | Licensed photographs with credits, and generated stills for samples |
| `scripts/browser.mjs doctor\|setup` | Finds or installs Playwright and a browser for the rendered tools |
| `scripts/audit_page.mjs <url…>` | Rendered audit: first screen, flatplan, sheet, design facts, keyboard, reduced motion, overflow, LCP, CLS |
| `scripts/uniqueness.mjs <report.json>` | The page against stock pages, the kit's layouts, the chosen frame and earlier projects |
| `scripts/layout_signature.mjs <page.html>` | The same clone check from the source, when there is no browser: weaker evidence |
| `scripts/motion_strip.mjs <url> --trigger …` | A moment as a filmstrip: what animated, interruption, the way back |
| `scripts/interaction_check.mjs <url>` | Plays every interaction at every width, interrupted and reduced |
| `scripts/jury_score.mjs [file]` | Checks a jury's marks against its evidence and derives the verdict |
| `scripts/gate.mjs [--hook\|--done]` | The finish gate on the evidence; the Stop hook that holds a build open |
| `scripts/activate.mjs` | The prompt hook that loads this skill for design requests |
| `scripts/feedback.mjs add\|next\|learn` | Checkpoints between stages; lessons kept locally |
| `scripts/contact_sheet.mjs <dir>` | A folder of screenshots as one labelled sheet |

History and lessons (`~/.form-and-force/`) stay on this machine and hold no page content; `--no-history` turns them off. Evidence of each run is kept in the project's `.ff/evidence.json`. Never install packages globally. Without a browser, follow [references/direction.md](references/direction.md) §13 and report which judgements lacked rendered evidence. Heavy WebGL can stall headless: check it in a headed browser or on a device.
