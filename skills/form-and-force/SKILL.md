---
name: form-and-force
description: Designs, builds and judges distinctive websites end to end. Use when the user asks to make, build, design, redesign or restyle a website, landing page, portfolio, studio or agency site, SaaS or product page, shop, editorial page, hero, section or component; to make a page look better, more premium or less generic and AI-looking; to add motion, scroll storytelling, GSAP, page transitions, WebGL, shaders or Three.js; or to review a page's design, UI, accessibility or performance. A one-line request such as "make me a portfolio website" is this skill's job, and it decides what the user left open instead of asking. It writes down what the site will and will not do before drawing it, invents one big idea that only this brand could have, sketches three and chooses by looking, acquires licensed or generated imagery, builds with tested GSAP and WebGL parts in the project's own stack, renders and audits the page in a browser, and holds the build open until a finish gate on the rendered evidence passes.
license: MIT
compatibility: Built for Claude Code (filesystem, shell, browser). Scripts need Node 18+. The rendered tools need Playwright and a Chromium-family browser; `scripts/browser.mjs setup` installs Playwright once into a user cache and uses the system's Chrome, Edge or Brave when there is one. The plugin's hooks load the skill on design requests and hold a started build until its finish gate passes.
metadata:
  version: "0.5.1"
---

# Form & Force

A method for deciding what a page should be, building it properly, and judging what was built. It has no look of its own: a public-service form, a trading screen and an immersive launch each get their own answer.

## Taste first

Taste decides what to leave out, where to spend, when to hold back, when a frame is finished, and whether this round is better than the last. It is a filter against one idea, not a style. You have no reason to trust your own eye, so none of it rests on that:

1. **Write it down before you draw.** `.ff/taste.json`: the one idea, three things this site always does and three it never does, where it spends and where it stays plain, the sector's cliché and the one that comes after it, a voice, and a ledger with one job and one leading thing for each section. A brief that a rival could sign is refused, and no sketch is handed out before it holds.
2. **Restraint is the default.** One signature, earned by a fact. When in doubt, take something out.
3. **You never mark your own taste.** Three fresh jurors do, each checked first on pairs with a known answer.
4. **It only goes up.** A round stays only if they choose it blind over the best one so far. Each round takes something away. After three without a pass you stop and show the user.
5. **No house style.** A run that decides most things as a recent one did is sent back.

[references/taste.md](references/taste.md): §1 before the first sketch, §2–13 while you derive and before every review, §14 when a round is ready. What it measures is a question that a reason from the subject answers, never a ban.

## Why it works this way

| What an agent does | What stops it here |
|---|---|
| Picks the most typical idea, layout and typeface | **Twelve ideas** from dealt questions; scripts refuse what a rival could use, defaults, and what recent projects used |
| Describes directions that render the same | Directions are **drawn**, side by side, before one is chosen |
| Starts from a template and ends as it | Sketches are **written from nothing**; a kit layout is refused by name |
| Has no pictures, so makes a page of type | Imagery is **acquired**, credited and labelled |
| Fades everything, because it is safe | A **kit** of tested GSAP and WebGL parts |
| Finds its own reasons convincing | The work is **judged cold**, from pictures; a script derives the verdict |
| Stops when it renders | A **finish gate** reads the evidence and holds the session until it passes |

```
start → read → invent (seeds, treatments, critic) → taste brief → sketch, board, choose
      → derive → imagery → build → floor → uniqueness → interactions
      → taste review (rounds) → jury → gate → report
```

## Stance

- **Derive, never decorate.** Every decision cites a fact about the subject. Lists of defaults are checks afterwards, never where ideas come from.
- **The register sets the ambition.** Quiet, Composed, Expressive or Radical, from the brief. Timid and overwrought both fail.
- **Decide by looking.** Look at the rendered page before reading the rationale. Measurements are evidence, never verdicts.
- **Truth and the floor are not traded.** No invented clients, people, quotes, numbers or history: sample content says it is sample. Accessibility, reduced motion, performance and security are gates.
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

For L and XL it prints the twin (the page any agent would make) and the questions your ideas must answer, and writes the files you fill in (§3). For M it deals the frames at once. Both arm the gate. Override with `--site`, `--register`, `--scope`, `--has`; `--brand <tokens.json>` binds the owner's name, logo, colours and typefaces. `--limits "surfaces=1"` changes a budget, only when the user asks for it. From here on a name such as `gate.mjs` means `node "${CLAUDE_SKILL_DIR}/scripts/gate.mjs"`, run in the project folder.

Ask the user only for facts that block the work and cannot be discovered: real proof, legal constraints, brand rules. Continue on what the plan assumes, and list it in the report. The project's mode is a section of [references/project-modes.md](references/project-modes.md); the reading route is in the plan (`reading`), or from `route.mjs --scope … --mode …`. After each milestone, record what the evidence showed with `feedback.mjs add` ([references/repository-workflow.md](references/repository-workflow.md) §10).

## 2. Read

```bash
inspect_repo.mjs .       # stack, tokens, routes, motion, git state
slop_scan.mjs .          # baseline, before anything changes
audit_page.mjs <url>     # an existing site: the "before" evidence
```

Read the files that define the design and note what must be preserved ([references/repository-workflow.md](references/repository-workflow.md)). Then read the subject into the **subject model** in `.ff/direction.json`: fifteen or more concrete facts (for L) from six kinds of source, each a fact, an assumption or an unknown; the truth inventory; the material in hand ([references/direction.md](references/direction.md) §2). With no real content, the facts are about the discipline and its material, and every entry is a labelled sample. What each site type owes its visitors: [references/site-types.md](references/site-types.md).

## 3. Direct

For L and XL, [references/concept.md](references/concept.md) is the core of the method. The kit stays shut until step 3.

1. **Read the brand** into `.ff/direction.json`: the facts, and what the name, mark, product, people, place, process and promise are.
2. **Twelve seeds** in `.ff/concepts.json`, each from a different question. Put a rival's name on each; kill what survives it, what the twin does and what three other agents would reach. `concept_check.mjs --stage seeds`.
3. **Three treatments**: one idea from one fact, the opening beat by beat, the signature moment with its phone, reduced and keyboard versions, where it goes quiet, and what builds every beat: a kit part, a composed engine, or your own code under the kit's contract. `--stage treatments`.
4. **One cold critic** marks them from `concept_check.mjs critic-brief` alone.
5. **The proposal**: your reading of the brief, then type, palette, motion and imagery for each idea in `.ff/proposal.json`.
6. **The taste brief** of the first-ranked idea, in `.ff/taste.json`. `start.mjs check-proposal` says what to answer again, or writes the plan and three empty sketches.
7. **Draw each sketch from nothing**: the opening, the signature moment, the start of the journey, real words, real size. Board them, view `board.jpg`, and choose by looking, before re-reading any rationale.
   ```bash
   sketch_board.mjs .ff/sketches/frame-*.html
   start.mjs choose <X> --css <styles folder>/ff-tokens.css
   ```
8. **Commit:** `choose` writes the tokens and records the choice; write the brief on one screen with [assets/direction-brief.md](assets/direction-brief.md).

For M, answer the dealt lenses as devices (*fact, therefore a rule you could see in a screenshot*) and run `direction_check.mjs` ([references/direction.md](references/direction.md) §5–7).

A direction the user supplied is one of the three treatments, tested like the others. A brand's owned marks, colours and typefaces are binding.

## 4. Derive the language

The chosen frame is the source of truth. Import its tokens file; use `var(--ff-…)` and `--font-…`, and add no new colour or typeface without a reason in the brief. Load only what this direction uses:

| Deciding | Read |
|---|---|
| The grid, the flatplan, the narrow screen | [references/composition.md](references/composition.md) |
| The voice, the type system | [references/typography.md](references/typography.md) |
| Colour strategy, material and light, the media plan | [references/colour-and-imagery.md](references/colour-and-imagery.md) |
| Finding and making imagery, licences, credits | [references/imagery-sourcing.md](references/imagery-sourcing.md) |
| A drawing, canvas, shader or 3D scene | [references/creative-coding.md](references/creative-coding.md) |
| What moves, the character, choreography, scroll | [references/motion-direction.md](references/motion-direction.md) |
| The kit parts, GSAP and Lenis architecture | [references/kit.md](references/kit.md) |
| The journey, state inventories | [references/experience-flow.md](references/experience-flow.md) |
| Tokens in three tiers, component contracts | [references/component-architecture.md](references/component-architecture.md), [assets/component-spec.md](assets/component-spec.md) |

The motion tokens come with the frame. Cast and time any sequence of two or more movers in [assets/motion-score.md](assets/motion-score.md) before coding it. For L and XL, read [references/craft-curriculum.md](references/craft-curriculum.md) and plan the sections in [assets/page-plan.md](assets/page-plan.md).

## 5. Build

- **Imagery first**, as the frame's plan says. Look at every contact sheet before choosing. Credits stay visible; generated and acquired images are never presented as the owner's work.
  ```bash
  assets.mjs search "<what is in the picture, 2-4 words>"      # then: assets.mjs get <ids> --to <image folder>
  assets.mjs art --surface contour --count 4 --to <image folder>
  ```
- **The kit executes, it never decides.** `kit.mjs add <the frame's parts> --to <public folder>`; `kit.mjs show <id>` gives a part's markup. Where no part does the beat, write it under the same contract ([references/kit.md](references/kit.md), [references/motion-craft.md](references/motion-craft.md)).
- Mark each section with its row of the ledger (`data-act="J1"`) and each beat with its name (`data-beat`). Keep to its one leading thing and its words.
- Use the project's stack and conventions. Real routes, every state: loading, empty, error, success, disabled, long text. Native elements first; ARIA only where they cannot do the job.
- Carry the idea through the later sections as its journey says, quiet where it says quiet. Compose the narrow screen again; never shrink the wide one. Hover is never the only way to learn or do anything.
- Components: the interaction foundation first, then a visual layer made for this project ([references/component-craft.md](references/component-craft.md)). Search [references/component-atlas.md](references/component-atlas.md) by heading; never read it whole.

## 6. Clear the floor

Run what the project has (build, typecheck, lint, tests), then:

```bash
slop_scan.mjs . --strict
kit.mjs check <page or url>                 # every planned part mounted, drawn, cleaned up
audit_page.mjs <url> --viewports jury --reduced
uniqueness.mjs <out>/report.json --direction .ff/direction.json --remember
interaction_check.mjs <url>
taste.mjs measure                           # fix each trigger, or answer it with a fact
```

Look at `first.jpg`, `flatplan.jpg` and `sheet.jpg` after every audit. The hard gates: [references/floor.md](references/floor.md); detail: [references/accessibility.md](references/accessibility.md), [references/responsive-engineering.md](references/responsive-engineering.md), [references/performance-engineering.md](references/performance-engineering.md) and [references/security-and-integrity.md](references/security-and-integrity.md). Also pass by hand: keyboard, 200% zoom, reduced motion, touch. Clearing the floor says nothing about whether the work is good.

## 7. Sit the jury

**Taste, in rounds** ([references/taste.md](references/taste.md) §14; L and XL). Film the designed moments (`motion_strip.mjs <url> --trigger load --reduced`), then `review.mjs predict`, `open`, one fresh context for each of the three folders, `close`. Start the next round with the biggest finding and take one thing out.

**Then the jury** ([references/jury.md](references/jury.md)); judge the rendered work, never the memory of the code.

1. **Who judges:** never the builder. A fresh context or the user gets the evidence and [assets/jury-brief.md](assets/jury-brief.md) and nothing else until its cold read is written (XL, and L with a new direction).
2. **Cold read** from `first.jpg` alone, then the flatplan; then the **twin test**: what the page does that the twin does not. Differences of finish only mean the direction failed.
3. **Mark ten dimensions out of 100**, the whole site: a band in words, points inside it, evidence. Answer the disqualifiers. Findings name where, what is seen, why it weakens the work, the change and its level.
4. **The verdict is computed** by `jury_score.mjs .ff/jury.json`: ship needs 86 and the dimension minimums. A juror may be stricter than the script, never more lenient. Rounds are limited.

## 8. Report

```bash
gate.mjs    # PASS, or what is open and the command for each
```

The Stop hook runs the same gate. If the user accepts the work as it is or asks to stop, `gate.mjs --done "<their words>"` and name what stayed open. Report with [assets/report-template.md](assets/report-template.md): the direction, what changed, commands with their actual results, the verdicts, assumptions, what was not verified. Never say a check passed unless it ran and passed.

## With other design skills

Form & Force depends on no other skill. When the user names another one (Taste Skill, a house design system), follow theirs. Otherwise this skill leads and no second design skill is loaded for the same page. Never say another skill's tool ran unless it did.

## Load only what the task needs

`route.mjs` prints the reading route by scope, mode and need (`webgl`, `transitions`, `component`…), from `scripts/routes.json`; `start.mjs` puts it in the plan. A fix reads only what governs the thing fixed.

## Scripts

Run them; you need not read them. Each explains itself with `--help`.

| Script | Purpose |
|---|---|
| `scripts/start.mjs "<brief>"\|check-proposal\|choose\|show` | Opens a job, checks the proposal, writes the plan, commits the choice |
| `scripts/concept_check.mjs [--stage …]\|moves\|critic-brief` | Seeds, treatments, the critic's marks |
| `scripts/taste.mjs init\|check\|moves\|measure\|show` | The taste brief, relationships to borrow, what is measured of taste |
| `scripts/review.mjs predict\|open\|close\|restore\|pick` | Rounds judged blind against the best so far; blind choices |
| `scripts/route.mjs --scope … --mode …` | The references a task needs, by stage |
| `scripts/inspect_repo.mjs [dir]` | Inventory: stack, tokens, routes, motion, git state |
| `scripts/slop_scan.mjs [dir] [--strict]` | Static scan for failures and defaults |
| `scripts/deal.mjs hand\|swap\|record\|recent` | Deals lenses, structures and media for M, or when a step falls back |
| `scripts/palette.mjs [--strategy …]` | A palette as contrast-checked OKLCH tokens |
| `scripts/direction_check.mjs [file]` | Rejects frames before they are drawn |
| `scripts/sketch_board.mjs <frames…>` | Sketches side by side; whether they differ |
| `scripts/motion_tokens.mjs --action …` | Durations, curves and stagger from a motion character |
| `scripts/kit.mjs list\|show\|add\|check` | The kit: catalogue, markup, install, rendered check |
| `scripts/force.mjs query\|packet\|show\|feedback` | F.O.R.C.E.: references to study ([references/kit.md](references/kit.md) §9) |
| `scripts/assets.mjs search\|get\|material\|art` | Licensed photographs, CC0 surfaces, light and models, generated stills |
| `scripts/browser.mjs doctor\|setup` | Finds or installs Playwright and a browser |
| `scripts/audit_page.mjs <url…>` | Rendered audit: pictures, design and taste facts, keyboard, overflow, speed |
| `scripts/uniqueness.mjs <report.json>` | The page against stock pages, the kit, its frame, earlier projects |
| `scripts/layout_signature.mjs <page.html>` | The clone check from the source: weaker evidence |
| `scripts/motion_strip.mjs <url> --trigger …` | A moment as a filmstrip, interrupted and undone |
| `scripts/interaction_check.mjs <url>` | Plays every interaction at every width |
| `scripts/jury_score.mjs [file]` | Checks a jury's marks and derives the verdict |
| `scripts/gate.mjs [--hook\|--done]` | The finish gate, and the Stop hook |
| `scripts/activate.mjs` | The prompt hook that loads this skill |
| `scripts/feedback.mjs add\|next\|learn` | Checkpoints; lessons kept locally |
| `scripts/contact_sheet.mjs <dir>` | A folder of screenshots as one sheet |

History and lessons (`~/.form-and-force/`) stay on this machine and hold no page content; `--no-history` turns them off. Never install packages globally. Without a browser, follow [references/direction.md](references/direction.md) §13 and report which judgements lacked rendered evidence. Heavy WebGL can stall headless: check it in a headed browser or on a device.
