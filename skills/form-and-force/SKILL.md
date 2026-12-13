---
name: form-and-force
description: Creative direction, interface design and motion engineering for the web, as a method that decides, builds and judges. Use when designing, building, redesigning, animating or critiquing websites, landing pages, portfolios, e-commerce, SaaS apps, dashboards, editorial or immersive WebGL experiences, design systems or custom components, especially when the work should be distinctive, premium, award-level or less generic and AI-looking, or involves art direction, typography, layout, motion, scroll storytelling, page transitions, micro-interactions, GSAP, Three.js or shaders, or a frontend UI/UX, accessibility, responsive or performance review. Inspects the codebase, sets a creative register, deals divergent directions from the subject's own facts, proves them as rendered sketches chosen by looking, derives composition, type, colour and motion from the chosen frame, builds in the existing stack, and judges the rendered result with a jury that can reject the idea, above hard accessibility and engineering gates.
license: MIT
compatibility: Built for Claude Code (filesystem, shell, optional browser). Scripts need Node 18+. The rendered tools (sketch board, page audit, motion strip) need Playwright with Chromium, installed locally in the project or a scratch directory. Without a browser the method still runs on written frames and static checks, and the report says so.
metadata:
  version: "0.3.0"
---

# Form & Force

A method for deciding what a digital experience should be, building it properly, and judging what was actually built. It is a way of working and has no look of its own: a public-service form, a dense trading screen and an immersive launch each get their own answer, and none of them resembles the others.

## Why it works this way

An agent's design work is usually competent and predictable, for four reasons. Each has a mechanism here.

| Cause | Mechanism |
|---|---|
| **The mode.** Asked to choose, a model chooses the most typical thing, including the most typical "original" thing | The choices that decide distinctiveness are **dealt** by a script, at random, away from what recent projects used |
| **Words.** Directions described in prose sound different and render the same | A direction is **drawn** before it is chosen: rough frames, rendered, side by side |
| **Self-defence.** Whoever wrote the rationale finds the result convincing | The work is **judged cold**, from pictures, against the page anyone would have made; a script checks the marks and derives the verdict |
| **Repetition.** One agent converges on a few page structures | Every page's **structure is measured** and compared with the category's stock pages and earlier projects |

```
read → register → twin → hand → check → sketches on a board → commit
     → derive the language from the chosen frame → build
     → floor (hard gates) → uniqueness → jury (scored, cold) → ship | refine | rework | redirect
```

## Stance

- **Derive, never decorate.** Every decision cites a fact about the subject: its mechanism, measures, artefacts, vernacular, material. Lists of defaults are checks run afterwards, never where ideas come from.
- **The register sets the ambition.** Quiet, Composed, Expressive or Radical is decided from the brief and defines what bold means. Timid and overwrought both fail. Complexity, WebGL and quantity of animation are not quality, and neither is minimalism.
- **Decide by looking.** Sketch before arguing. Look at the rendered page before reading the rationale. Measurements are evidence and questions, never verdicts.
- **Truth and the floor are not traded.** No invented proof, people, numbers or screenshots. No controls that do nothing. Accessibility, reduced motion, performance and security are gates, never weighed against beauty.
- **Respect the project.** Inspect before acting. Keep working architecture and uncommitted work. Use the lowest tool that carries the idea.
- **Claim only what ran.** A check that did not run is reported as not run.

## 1. Size the job

| Scope | Examples | Path |
|---|---|---|
| **S: a fix** | A jittery animation, one state, an accessibility defect | Read, fix inside the existing language, floor checks for what changed, report. No hand. |
| **M: a component or section** | A pricing table, a navigation, one hero | Read, direct with two frames (the device stays the project's), build, floor, one jury round |
| **L: a page or flow** | A landing page, a checkout, onboarding | Every stage. Two or three frames. Two jury rounds |
| **XL: a site, product or launch** | A full site, a redesign, a design system | Every stage. Three frames, the user sees the board, the jury sits in a fresh context, three rounds |
| **Review only** | "Audit this", "critique this" | Read, gather evidence, floor and jury on what exists, report findings. Redesign nothing uninvited |

Find the project's mode in [references/project-modes.md](references/project-modes.md) and read that one section: the usual register, the key frame, the budgets, the page a competent agent would make. Then print the job's reading route, and follow it:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/route.mjs" --scope <S|M|L|XL|review> --mode <id> [--needs webgl,forms,…]
```

Ask the user only for facts that block the work and cannot be discovered: real proof assets, legal constraints, brand rules. For everything else state the assumption and continue.

## 2. Read

```bash
node "${CLAUDE_SKILL_DIR}/scripts/inspect_repo.mjs" .       # stack, tokens, routes, motion code, uncommitted work; never opens secret files
node "${CLAUDE_SKILL_DIR}/scripts/slop_scan.mjs" .          # baseline counts, before anything changes
node "${CLAUDE_SKILL_DIR}/scripts/audit_page.mjs" <url>     # an existing site: the "before" evidence
```

`${CLAUDE_SKILL_DIR}` is this skill's directory. Outside Claude Code, use the path where this file lives.

Then read the files that define the design (tokens and global styles, the layout, two or three components, existing motion code) and note what must be preserved: [references/repository-workflow.md](references/repository-workflow.md).

Then read the subject, for M and above, into a **subject model**: fifteen or more concrete facts from at least six kinds of source, each marked as a fact, an assumption or an unknown; the **truth inventory** (which proof really exists); the **material in hand** (photography, interface, data, objects, film); the primary action and the differentiator. Every later decision must cite a fact from it. Method: [references/direction.md](references/direction.md) §2.

## 3. Direct

Follow [references/direction.md](references/direction.md). It is the core of the method and is required reading for M, L and XL. In short:

1. **Set the register** from evidence in the brief, and record why.
2. **Write the twin:** five lines describing the page any competent agent would produce from this brief. It is the benchmark the work must beat.
3. **Deal the hand.** Each frame gets a lens (a question that forces a position out of the subject), a structure (a compositional principle for the first screen), a narrative (how the whole page unfolds after it) and a lead medium limited to material the project really has. Frames in one hand never share a lens, structure or narrative family.
   ```bash
   node "${CLAUDE_SKILL_DIR}/scripts/deal.mjs" hand --register <quiet|composed|expressive|radical> --has <photo,ui,data,object,video|none>
   ```
4. **Answer every lens** from a fact, past its first-order answer, and write each as a device: *fact, therefore a rule someone could see in a screenshot.* A mood is not a device.
5. **Check the frames before drawing them.** Write the subject model, the twin and each frame, with its declared structure, into `.ff/direction.json` (`direction_check.mjs template` prints the shape). It rejects devices with no fact, moods, style-only differences, and frames organised like the twin or each other.
   ```bash
   node "${CLAUDE_SKILL_DIR}/scripts/direction_check.mjs" .ff/direction.json --scope <M|L|XL>
   ```
6. **Sketch each frame** as one standalone HTML file with the project's real words and numbers, wide and narrow, obeying its cards. Rough is correct.
7. **Board them and choose by looking**, before re-reading any rationale.
   ```bash
   node "${CLAUDE_SKILL_DIR}/scripts/sketch_board.mjs" .ff/frames/a.html .ff/frames/b.html .ff/frames/c.html
   ```
   View `board.jpg`. If two frames measure as the same composition or the same structure, one did not obey its cards. If none clears the register's floor, reject them all and deal again.
8. **Commit:** set `chosen` and the board in the direction file, run the check again, record the choice, and write the brief on one screen with [assets/direction-brief.md](assets/direction-brief.md).
   ```bash
   node "${CLAUDE_SKILL_DIR}/scripts/deal.mjs" record --frame <n> --direction .ff/direction.json --device "<one line>" --type "<families>" --palette "<strategy>" --motion "<character>"
   ```

If the user supplied a direction, do not deal against it: test it, sketch it, and board it beside one dealt alternative. If the project has a brand, its owned marks, colours and typefaces are binding, and the hand works on structure, scale, order and behaviour.

## 4. Derive the language

The chosen frame is the source of truth. The system is extracted from it. Load only what this direction uses.

| Deciding | Read |
|---|---|
| The grid, the forces pushed, the page as a sequence of scenes, the narrow screen as its own composition | [references/composition.md](references/composition.md) |
| The voice, the typeface, a type system small enough to recite, display and text craft | [references/typography.md](references/typography.md) |
| Colour strategy and proportions, material and light, the medium, what to do with no assets | [references/colour-and-imagery.md](references/colour-and-imagery.md) |
| A drawing, generated surface, canvas, shader or 3D scene. Only when the direction needs one | [references/creative-coding.md](references/creative-coding.md) |
| What moves, the motion character, one interaction's life, choreography, scroll, the signature moment | [references/motion-direction.md](references/motion-direction.md) |
| The journey, what each section answers, state inventories | [references/experience-flow.md](references/experience-flow.md) |
| Tokens in three tiers, component contracts | [references/component-architecture.md](references/component-architecture.md), [assets/component-spec.md](assets/component-spec.md) |

Motion values are generated from one decision about character, never written by hand or carried over:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/motion_tokens.mjs" --action <dab|flick|glide|float|punch|slash|press|wring> --flow <bound|free>
```

Cast and time any sequence of two or more movers in [assets/motion-score.md](assets/motion-score.md) before coding it. The list of things that deliberately do not move is part of the design.

## 5. Build

- Use the project's stack and conventions. Real content, real routes, every state: loading, empty, error, success, disabled, long text.
- Native elements first (`button`, `a`, `dialog`, `details`, form controls). ARIA patterns only where native elements cannot do the job.
- Carry the device past the first screen, as the narrative card says. A device that shapes only the hero is a hero treatment.
- Compose the narrow screen again. It is not the wide one shrunk. Hover is never the only way to learn or do anything.
- Motion uses the generated tokens, one owner per animated property, the settled state as the base style, and cleanup for every listener, observer, loop, timeline and GPU resource. Recipes and library lifecycles: [references/motion-craft.md](references/motion-craft.md).
- For any single component, search the atlas for its job, states and tests. Do not read it whole, and do not take designs from it:
  ```bash
  grep -n "^### " "${CLAUDE_SKILL_DIR}/references/component-atlas.md" | grep -i "pricing"
  ```
  [references/component-atlas.md](references/component-atlas.md)

## 6. Clear the floor

Run what the project has (build, typecheck, lint, tests), then:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/slop_scan.mjs" . --strict      # exit 1 on a failure-class finding, 2 when templates were left unread
node "${CLAUDE_SKILL_DIR}/scripts/audit_page.mjs" <url> [routes] --viewports jury   # 1440, 1280, 1024, 768, 390
node "${CLAUDE_SKILL_DIR}/scripts/uniqueness.mjs" <out>/report.json --direction .ff/direction.json --remember
```

The ten hard gates, the failures that are fixed without exception, and the registry of defaults (first-order, the tasteful overcorrection, award-site imitation, and this skill's own attractor) are in [references/floor.md](references/floor.md). Every gate passes, or the report names the one that did not and why. The scan states its coverage: when it is incomplete, a zero says nothing about the files it lists ([references/floor.md](references/floor.md) §11).

Engineering detail: [references/accessibility.md](references/accessibility.md) (WCAG 2.2 AA, plus 2.3.3 for large motion) · [references/responsive-engineering.md](references/responsive-engineering.md) · [references/performance-engineering.md](references/performance-engineering.md) · [references/security-and-integrity.md](references/security-and-integrity.md). Automated checks find candidates. Do the manual passes too: keyboard only, 200% zoom, reduced motion, touch.

The uniqueness gate compares the page's measured structure with the category's stock pages, the chosen frame and earlier projects, and answers what it can of the ten uniqueness questions. A FAIL reaches the jury as a disqualifier ([references/jury.md](references/jury.md) §5).

Clearing the floor says nothing about whether the work is good. That is the next question.

## 7. Sit the jury

Follow [references/jury.md](references/jury.md). Judge the rendered work. Never judge from memory of the code.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/motion_strip.mjs" <url> --trigger load --reduced
node "${CLAUDE_SKILL_DIR}/scripts/motion_strip.mjs" <url> --trigger "click:<selector>" --interrupt 120 --exit undo
```

1. **Who judges:** never the builder defending its rationale. A fresh context (a subagent, a second session, the user) gets the evidence and [assets/jury-brief.md](assets/jury-brief.md) and nothing else until its cold read is written: required for XL, and L with a new direction. Otherwise sit a cold review in the brief's order, and say so.
2. **Evidence:** the audit's `first.jpg`, `flatplan.jpg`, `sheet.jpg`, facts and questions at every jury width, the uniqueness report, the states (navigation, focus, hover, errors), and a `strip.jpg` per designed interaction.
3. **Cold read:** from `first.jpg` alone, before reopening the brief, write what this is, its attitude, the one thing you will remember, and what shape survives the blur. Then read the flatplan for the peak and for screens that could be swapped.
4. **Twin test:** list what the page does that the twin does not. Differences of finish only mean the direction failed.
5. **Mark eight dimensions out of 100** (originality 20, specificity 15, art direction 15, composition 15, typography 10, authenticity 10, motion 10, craft 5): a band in words, points inside it, evidence pointing at an image or a measure. Answer the thirteen disqualifiers.
6. **Findings** with five parts: where, what is seen, why it weakens this work, the change, and its level (concept, system, execution). "Make it more premium" is not a finding.
7. **Verdict, computed** from the checked record: ship, refine (fix execution), rework (the device is right, the system does not carry it) or redirect (the idea is not strong enough: back to the hand). Ship needs 86+, originality 16, specificity 12, art direction 11, composition 11, no disqualifier. A juror may be stricter than the script, never more lenient.
   ```bash
   node "${CLAUDE_SKILL_DIR}/scripts/jury_score.mjs" .ff/jury.json [--previous .ff/jury-1.json]   # blank: template --scope L
   ```

Rounds are limited, and what stays open is reported. Answer every question the tools raise, by changing the work or by writing the reason it stays.

## 8. Report

Use [assets/report-template.md](assets/report-template.md): the direction and the twin it had to beat, what changed, commands with their actual results, the jury's marks and verdict, open findings, what was not verified, and what needs the user. Never say a check passed unless it ran and passed.

## Load only what the task needs

`route.mjs` prints it (stage 1): what every job of that scope reads, what the mode adds and skips, and what a need such as `webgl` adds, each with sections and the stage it precedes. The table is `scripts/routes.json`; `route.mjs check` keeps it in step with the references. A fix reads only what governs the thing fixed.

## Scripts

Run them. You do not need to read them. Each prints its usage with `--help`.

| Script | Purpose |
|---|---|
| `scripts/route.mjs --scope … --mode …` | The references a task needs, by stage, with sections; `check` validates the routing |
| `scripts/inspect_repo.mjs [dir]` | Read-only inventory: stack, styling, tokens, routes, motion code, git state |
| `scripts/slop_scan.mjs [dir] [--strict] [--direction …]` | Static scan of source and server-rendered templates for failures and default patterns; states what it did not read |
| `scripts/deal.mjs hand\|swap\|record\|recent\|deck` | Deals lenses, structures, narratives and media; remembers what recent projects committed to |
| `scripts/direction_check.mjs [.ff/direction.json]` | Rejects frames before they are drawn: no fact, a mood, style-only or twin-like structure |
| `scripts/sketch_board.mjs <frames…>` | Renders sketches side by side, wide, narrow and blurred, and measures whether they differ |
| `scripts/motion_tokens.mjs --action … --flow …` | Derives durations, curves, a spring, travel and stagger from a motion character |
| `scripts/audit_page.mjs <url…>` | Rendered audit: first screen, flatplan, contact sheet, design facts and questions, keyboard walk, reduced motion, overflow, targets, LCP and CLS |
| `scripts/uniqueness.mjs <report.json\|board.json>` | The page's structure against the category's stock pages, the chosen frame and earlier projects |
| `scripts/jury_score.mjs [.ff/jury.json]` | Checks a jury's marks against its evidence, totals them and derives the verdict |
| `scripts/motion_strip.mjs <url> --trigger …` | A moment in slow motion as a filmstrip, with what animated, interruption, the way back and layout shift |
| `scripts/contact_sheet.mjs <dir>` | Any folder of screenshots as one labelled sheet |

History (`~/.form-and-force/history.json`) stays on this machine, holds no content and bans nothing; `--no-history` turns it off. The rendered tools need Playwright. If it is missing, install it locally (`npm i -D playwright && npx playwright install chromium`) or in a scratch directory with `FF_PLAYWRIGHT_DIR` pointing at it. Never install packages globally. Without a browser, follow [references/direction.md](references/direction.md) §13 and state in the report which judgements were made without rendered evidence. Heavy WebGL can stall in a headless browser: check those in a headed one, or on a device.
