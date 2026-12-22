---
name: form-and-force
description: Designs, builds and judges distinctive websites. Use when the user asks to make, build, design, redesign or restyle a website, landing page, portfolio, studio or agency site, SaaS or product page, shop, editorial page, hero, section or component; to make a page look better, more premium or less generic and AI-looking; to add motion, scroll storytelling, GSAP, page transitions, WebGL, shaders or Three.js; or to review a page's design, UI, accessibility or performance. A one-line request such as "make me a portfolio website" is this skill's job, and it decides what the user left open instead of asking. It writes down what the site will and will not do, invents one big idea that only this brand could have, writes the words before the markup, sketches three and chooses by looking, acquires licensed or generated imagery, builds with tested GSAP and WebGL parts in the project's own stack, renders and audits the page in a browser, and holds the build open until a finish gate on the rendered evidence passes.
license: MIT
compatibility: Built for Claude Code (filesystem, shell, browser). Scripts need Node 18+. The rendered tools need Playwright and a Chromium-family browser; `scripts/browser.mjs setup` installs Playwright once into a user cache and uses the system's Chrome, Edge or Brave when there is one. The plugin's hooks load the skill on design requests and hold a started build until its finish gate passes.
metadata:
  version: "0.5.2"
---

# Form & Force

A method for deciding what a page should be, building it properly, and judging what was built.

## Taste first

Taste decides what to leave out, where to spend, and whether this round is better than the last. It is a filter against one idea, not a style, and none of it rests on your own eye:

1. **Write it down before you draw.** `.ff/taste.json`: the one idea, three things this site always does and three it never does, where it spends and where it stays plain, the sector's cliché and the one after it, a voice, and a ledger with one job and one leading thing for each section. A brief that a rival could sign is refused, and no sketch comes before it holds.
2. **Restraint is the default.** One signature, earned by a fact. When in doubt, take something out.
3. **You never mark your own taste.** Three fresh jurors do, each checked first on pairs with a known answer.
4. **It only goes up.** A round stays only if they choose it blind over the best one so far. Each round takes something away. After three without a pass you stop and show the user.
5. **No house style.** A repeat of a recent run is sent back.

[references/taste.md](references/taste.md): §1 before the first sketch, §2–13 while you derive and review, §14 when a round is ready. A measurement is a question that a reason from the subject answers, never a ban.

| What an agent does | What stops it here |
|---|---|
| Picks the most typical idea and layout | **Twelve ideas** from dealt questions; scripts refuse defaults, what a rival could use and what recent projects used |
| Starts from a template and ends as it | Sketches are **written from nothing**; a kit layout is refused by name |
| Has no pictures, so makes a page of type | Imagery and material are **acquired**, credited and labelled |
| Writes copy to fill the boxes, and invents figures | The **words come first**, each from a fact; the page is checked against them |
| Stacks sections and fades them in | The page is a **score**: a shape, one moment, a designed seam between every two acts |
| Finds its own reasons convincing | Directions are **drawn** and work is **judged cold**; a script derives the verdict |
| Stops when it renders | A **finish gate** holds the session |

```
start → read → invent (seeds, treatments, critic) → taste brief → words → sketch, choose
      → score → signature alone → storyboard → build → one hand
      → floor → taste review → jury → gate
```

**One step at a time.** After `start.mjs`, and after every step, run:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/next.mjs"
```

It prints the first stage that is not done: what it decides, what to read, run and study, and what is open. Do that one, then ask again. No markup before it says so.

## Stance

- **Derive, never decorate.** Every decision cites a fact about the subject.
- **The register sets the ambition.** Quiet, Composed, Expressive or Radical, from the brief. Timid and overwrought both fail.
- **Decide by looking,** before reading the rationale. Measurements are evidence, never verdicts.
- **Truth and the floor are not traded.** No invented clients, people, quotes, numbers or history; samples say so. Accessibility, reduced motion, performance and security are gates.
- **Respect the project.** Inspect first, keep working architecture and uncommitted work, use the lowest tool that carries the idea.
- **Claim only what ran.** A check that did not run is reported as not run; a reference not read was not used.

## 1. Size the job

| Scope | Examples | Path |
|---|---|---|
| **S: a fix** | A jittery animation, one state | Read, fix inside the existing language, floor checks for what changed, report |
| **M: a section or component** | A pricing table, one hero | Two frames, build, floor, one round |
| **L: a page or flow** | A landing page, a portfolio, a checkout | Every stage, three frames, two jury rounds |
| **XL: a site or launch** | A full site, a redesign, a design system | Every stage, three frames, the user sees the board, a juror in a fresh context, three rounds |
| **Review only** | "Audit this", "critique this" | Read, gather rendered evidence, floor and jury on what exists, report. Redesign nothing uninvited |

For a page, site or section, start in the project folder:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/browser.mjs" doctor      # once per machine; run `setup` if it says so
node "${CLAUDE_SKILL_DIR}/scripts/start.mjs" "<the brief, in the user's words>"
```

For L and XL it prints the twin (the page any agent would make) and the questions your ideas must answer. For M it deals the frames. Both arm the gate. Override with `--site`, `--register`, `--scope`, `--has`; `--brand <tokens.json>` binds the owner's name, logo, colours and typefaces. `--limits "surfaces=1"` changes a budget, only when the user asks. From here on a script is named without its folder; run it like these, in the project.

Ask the user only for facts that block the work and cannot be discovered; list what was assumed in the report. The project's mode: [references/project-modes.md](references/project-modes.md). After each milestone, record what the evidence showed: `feedback.mjs add` ([references/repository-workflow.md](references/repository-workflow.md) §10).

## 2. Read

```bash
inspect_repo.mjs .       # stack, tokens, routes, motion, git state
slop_scan.mjs .          # baseline, before anything changes
audit_page.mjs <url>     # an existing site: the "before" evidence
```

Note what to preserve. Then read the subject into `.ff/direction.json`: fifteen or more concrete facts (for L) from six kinds of source, each a fact, an assumption or an unknown; the truth inventory; the material in hand ([references/direction.md](references/direction.md) §2). With no real content, the facts are about the trade, and every entry is a labelled sample. By site type: [references/site-types.md](references/site-types.md).

## 3. Direct

For L and XL, [references/concept.md](references/concept.md) is the core. The kit stays shut until step 3.

1. **Read the brand** into `.ff/direction.json`: the facts, and what each part of the brand is.
2. **Twelve seeds** in `.ff/concepts.json`, each from a different question. Kill what survives a rival's name, what the twin does and what other agents would reach. `concept_check.mjs --stage seeds`.
3. **Three treatments**: one idea from one fact, the opening beat by beat, the signature with its phone, reduced and keyboard versions, what builds each beat. `--stage treatments`.
4. **One cold critic** marks them from `concept_check.mjs critic-brief` alone.
5. **The proposal**: your reading of the brief, then type, palette, motion and imagery for each idea in `.ff/proposal.json`.
6. **The taste brief** of the first-ranked idea, in `.ff/taste.json`. `start.mjs check-proposal` says what to answer again, or writes the plan and three empty sketches.
7. **The words** ([references/writing.md](references/writing.md)): `copy.mjs init`, `.ff/copy.json`, `copy.mjs check`. What this is in one plain sentence, the one action, and for each section what is seen, a heading that makes its point, and its facts. A figure or claim without a source is refused.
8. **Draw each sketch from nothing**, with those words: the opening, the signature moment, the start of the journey, real size. `force.mjs packet --frame <X> --stage sketch` says what to learn from three references, without their files. View `board.jpg` and choose by looking.
   ```bash
   sketch_board.mjs .ff/sketches/frame-*.html
   start.mjs choose <X> --css <styles folder>/ff-tokens.css
   ```
9. **Commit:** `choose` writes the tokens; the brief fits one screen ([assets/direction-brief.md](assets/direction-brief.md)).

**Then the flow** ([references/flow.md](references/flow.md); L and XL), before any section is built:

1. **How each section stands** ([references/composition.md](references/composition.md) §13): `compose.mjs init`, `draw --offers`, look, answer `.ff/layout.json`, `check`. From what it holds; never cards by default.
2. **Three scores** (`flow.mjs`): acts with a length and a loudness, one signature, a hand-off at every seam. A fresh critic chooses.
3. **The signature**: three rough films, picked blind; the winner built alone at full finish, and judged by a fresh juror.
4. **The storyboard**: each act and seam as a rough frame at two widths, reviewed (`storyboard.mjs`). Then `flow.mjs handoff`.

For M, answer the dealt lenses as devices (*fact, therefore a rule you could see in a screenshot*), see three ways the content can stand (`compose.mjs offer "<what it holds>"`), and run `direction_check.mjs` ([references/direction.md](references/direction.md) §5–7).

A direction the user supplied is one of the three. A brand's own marks, colours and typefaces are binding.

## 4. Derive the language

The chosen frame is the source of truth. Import its tokens; use `var(--ff-…)` and `--font-…`, and add no new colour or typeface without a reason in the brief. Load what this direction uses:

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

Cast and time any sequence of two or more movers in [assets/motion-score.md](assets/motion-score.md) before coding it. L and XL: [references/craft-curriculum.md](references/craft-curriculum.md), and the media in [assets/page-plan.md](assets/page-plan.md).

## 5. Build

- **Imagery first**, as the frame's plan says. Look at every contact sheet. Credits stay visible; generated and acquired images are never presented as the owner's work.
  ```bash
  assets.mjs search "<what is in the picture, 2-4 words>"   # then: assets.mjs get <ids> --to <image folder>
  assets.mjs art --surface contour --count 4 --to <image folder>
  ```
- **What is seen close up is scanned, photographed or modelled**: `assets.mjs material search "<what it is made of>"`.
- **Builders** get their folder of `.ff/handoff/` and nothing else. `assemble.mjs build` joins their acts. Then **one hand** finishes: `compose.mjs read <url>`, `seams.mjs <url>`, one finish, one motion, one type, something taken out, `seams.mjs finish`.
- **New words go into `.ff/copy.json` first**; `copy.mjs page` compares.
- **The kit executes, it never decides.** `force.mjs packet --stage build` names the files worth reading; `kit.mjs add <the frame's parts> --to <public folder>`; `kit.mjs show <id>` gives a part's markup. Where no part does the beat, write it under the same contract ([references/kit.md](references/kit.md), [references/motion-craft.md](references/motion-craft.md)).
- Mark each section with its row of the ledger (`data-act="J1"`) and each beat with its name (`data-beat`).
- The project's stack and conventions. Real routes, every state: loading, empty, error, success, disabled, long text. Native elements first; ARIA only where they cannot do the job.
- Compose the narrow screen again; never shrink the wide one. Hover is never the only way.
- Components: the interaction foundation, then this project's visual layer ([references/component-craft.md](references/component-craft.md); [references/component-atlas.md](references/component-atlas.md) by heading).

## 6. Clear the floor

Run what the project has (build, typecheck, lint, tests), then:

```bash
slop_scan.mjs . --strict
kit.mjs check <page or url>     # every planned part mounted, drawn, cleaned up
audit_page.mjs <url> --viewports jury --reduced
uniqueness.mjs <out>/report.json --direction .ff/direction.json --remember
interaction_check.mjs <url>
taste.mjs measure               # fix each trigger, or answer it with a fact
copy.mjs page
```

Look at `first.jpg`, `flatplan.jpg` and `sheet.jpg` after every audit. Hard gates: [references/floor.md](references/floor.md); more: [references/accessibility.md](references/accessibility.md), [references/responsive-engineering.md](references/responsive-engineering.md), [references/performance-engineering.md](references/performance-engineering.md) and [references/security-and-integrity.md](references/security-and-integrity.md). Also by hand: keyboard, 200% zoom, reduced motion, touch.

## 7. Sit the jury

**Taste, in rounds** ([references/taste.md](references/taste.md) §14; L and XL). Film the designed moments (`motion_strip.mjs <url> --trigger load --reduced`), then `review.mjs predict`, `open`, a fresh context for each of the three folders, `close`. The next round starts with the biggest finding.

**Then the jury** ([references/jury.md](references/jury.md)), on the rendered work.

1. **Who judges:** never the builder. A fresh context or the user gets the evidence and [assets/jury-brief.md](assets/jury-brief.md) and nothing else.
2. **Cold read** from `first.jpg` alone, then the flatplan; then the **twin test**: what the page does that the twin does not.
3. **Mark ten dimensions out of 100**: a band in words, points inside it, evidence. Findings name where, what is seen, why it weakens the work and the change.
4. **The verdict is computed** by `jury_score.mjs .ff/jury.json`: ship needs 86 and the dimension minimums. Rounds are limited.

## 8. Report

```bash
gate.mjs    # PASS, or what is open and the command for each
```

The Stop hook runs the same gate. If the user accepts the work as it is: `gate.mjs --done "<their words>"`. Report with [assets/report-template.md](assets/report-template.md): what changed, commands with their actual results, verdicts, assumptions, what was not verified.

## With other design skills

When the user names another one, follow theirs. Otherwise this skill leads and no second one is loaded for the same page. Never say another skill's tool ran unless it did.

## Load only what the task needs

`route.mjs` prints the reading route by scope, mode and need (`webgl`, `transitions`, `component`…). A fix reads only what governs the thing fixed.

## Scripts

Run them, unread. Each has `--help`.

| Script | Purpose |
|---|---|
| `scripts/start.mjs "<brief>"\|check-proposal\|choose\|show` | Opens a job, checks it, writes the plan |
| `scripts/next.mjs [--all]` | The one next step |
| `scripts/copy.mjs init\|check\|page\|show` | The words, and the page against them |
| `scripts/compose.mjs init\|draw\|check\|read <url>\|offer` | How each section stands, planned and as built |
| `scripts/concept_check.mjs [--stage …]\|moves\|critic-brief` | Seeds, treatments, marks |
| `scripts/taste.mjs init\|check\|moves\|measure\|show` | The taste brief, and what is measured of taste |
| `scripts/review.mjs predict\|open\|close\|restore\|pick` | Rounds judged blind; blind choices |
| `scripts/flow.mjs init\|check\|choose\|signature\|spike\|handoff` | The page as a score, its signature, the hand-off |
| `scripts/storyboard.mjs init\|render\|brief\|check` | Acts and seams as rough frames |
| `scripts/assemble.mjs check\|build` | The builders' acts, joined |
| `scripts/seams.mjs <url>\|finish` | Seams of the built page; the last pass |
| `scripts/route.mjs --scope … --mode …` | The references a task needs, by stage |
| `scripts/inspect_repo.mjs [dir]` | Stack, tokens, routes, motion, git state |
| `scripts/slop_scan.mjs [dir] [--strict]` | Static scan for faults |
| `scripts/deal.mjs hand\|swap\|record\|recent` | Deals frames for M, or when a step falls back |
| `scripts/palette.mjs [--strategy …]` | A contrast-checked palette |
| `scripts/direction_check.mjs [file]` | Rejects frames before they are drawn |
| `scripts/sketch_board.mjs <frames…>` | Sketches side by side |
| `scripts/motion_tokens.mjs --action …` | Timings from a motion character |
| `scripts/kit.mjs list\|show\|add\|check` | The kit: markup, install, rendered check |
| `scripts/force.mjs packet --stage …\|query\|show\|feedback` | F.O.R.C.E.: references to study, by stage ([references/kit.md](references/kit.md) §9) |
| `scripts/assets.mjs search\|get\|material\|art` | Licensed photographs, CC0 surfaces and models, stills |
| `scripts/browser.mjs doctor\|setup` | Finds or installs Playwright and a browser |
| `scripts/audit_page.mjs <url…>` | Rendered audit |
| `scripts/uniqueness.mjs <report.json>` | The page against stock pages, the kit and earlier projects |
| `scripts/layout_signature.mjs <page.html>` | The clone check from the source |
| `scripts/motion_strip.mjs <url> --trigger …` | A moment as a filmstrip, interrupted and undone |
| `scripts/interaction_check.mjs <url>` | Plays every interaction |
| `scripts/jury_score.mjs [file]` | Checks a jury's marks and derives the verdict |
| `scripts/gate.mjs [--hook\|--done]` | The finish gate, and the Stop hook |
| `scripts/activate.mjs` | The hook that loads this skill |
| `scripts/feedback.mjs add\|next\|learn` | Checkpoints; lessons kept locally |
| `scripts/contact_sheet.mjs <dir>` | Screenshots as one sheet |

History (`~/.form-and-force/`) stays on this machine and holds no page content; `--no-history` turns it off. Never install packages globally. Without a browser: [references/direction.md](references/direction.md) §13, and report which judgements lacked rendered evidence. Heavy WebGL can stall headless: use a headed one.
