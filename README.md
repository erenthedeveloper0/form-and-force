<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/applications/github/form-and-force-banner-dark.webp">
  <img alt="Form &amp; Force. Decide. Build. Judge." src="brand/applications/github/form-and-force-banner-light.webp" width="100%">
</picture>

<h3>Creative direction, interface design and motion engineering for coding agents</h3>

An Agent Skill and Claude Code plugin that finds one idea only your project could have, draws it,<br>
builds it in your stack, and judges the result against the page any agent would have made.

[![CI](https://github.com/erenthedeveloper0/form-and-force/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/erenthedeveloper0/form-and-force/actions/workflows/ci.yml)
[![Version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Ferenthedeveloper0%2Fform-and-force%2Fmain%2F.claude-plugin%2Fplugin.json&query=%24.version&label=version&color=6f69dc)](CHANGELOG.md)
[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-a9a6f0)](docs/installation.md)
[![Agent Skill](https://img.shields.io/badge/Agent%20Skill-portable-bcbbe6)](docs/reference/compatibility.md)
[![Node](https://img.shields.io/badge/node-%E2%89%A5%2018-3c873a)](docs/reference/tools.md)
[![Telemetry](https://img.shields.io/badge/telemetry-none-979aaa)](docs/reference/configuration.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[Documentation](docs/README.md) · [Quick start](docs/quick-start.md) · [How it works](docs/how-it-works.md) · [Changelog](CHANGELOG.md) · [Roadmap](ROADMAP.md) · [Contributing](CONTRIBUTING.md)

</div>

<img alt="" src="brand/graphics/form-and-force-divider.svg" width="100%" height="4">

> [!IMPORTANT]
> **Pre-1.0, and not yet measured.** The method and its tools are complete and tested, but the
> model evaluations that would show whether the skill improves an agent's work have not been run
> on any release. Read [Status](#status) before relying on it.

```bash
claude plugin marketplace add erenthedeveloper0/form-and-force
claude plugin install form-and-force@form-and-force
```

Then describe the work in Claude Code, in your own words:

```text
Our pricing page looks like every SaaS template. Redesign it around how
accountants actually compare plans. Keep the existing Next.js stack.
```

Before anything is designed, a script asks. The questions change from run to run, so the idea does
not settle into the model's favourite. This is an excerpt of the real output for one brief:

```text
$ node skills/form-and-force/scripts/start.mjs \
    "Make me a website for a small ceramics studio." --seed readme
  …
The twin to beat (what any agent makes for this):
  Structure: a huge statement headline, a showreel or image grid, a services list in three columns, …
  Type: a wide grotesk (Clash Display, Syne) in caps.
  …
Questions this run has to answer, one seed each (dealt; the rest of the twelve are yours):
  raw-to-finished      What goes in at one end of this work and comes out at the other, and which
                       step in between would surprise a customer? Let the page be the thing being made.
  done-to-this-page    What would the product or the service do if this website were its client? …
  one-light            Decide where the light is, what it is (a north window, a sodium lamp, a
                       screen's glow, noon) and how it changes. …
  …
```

The agent answers with twelve or more ideas, each from a fact about your project, and kills every one
that would also suit a rival. The three strongest are worked out beat by beat, marked by a fresh
reader, sketched from nothing as real pages and compared side by side. Before the first sketch it
writes down what this site will never do, and holds the page to it. Then it composes the chosen one as
a score, proves its one moment alone, builds it, clears ten hard gates, and has it judged by fresh eyes.

**Contents**: [The idea](#the-idea) · [How it works](#how-it-works) · [What is inside](#what-is-inside) ·
[Tools](#tools) · [Install](#install) · [Quick start](#quick-start) · [Status](#status) ·
[Validate](#validate) · [Layout](#layout) · [Documentation](#documentation) · [Contributing](#contributing)

<img alt="" src="brand/graphics/form-and-force-divider.svg" width="100%" height="4">

## The idea

> Decide by looking. Judge what was built.

An agent's design work is usually competent and predictable: a centred hero, three cards, a violet
gradient, a fade-up on every section. Telling it to be original moves it to the most typical
original thing. The [research](research/CREATIVE_METHOD.md) traces this to three causes, the
[0.3 diagnosis](research/DESIGN_INTELLIGENCE.md) adds a fourth, and the
[0.5 execution study](research/EXECUTION_STUDY.md) measured why a skill with a sound method still
built the same page as no skill at all. Form & Force answers each with a mechanism instead of an
instruction:

| Cause | Mechanism |
| --- | --- |
| Asked to choose, a model chooses the most typical thing, including the most typical "original" one | The idea comes **before the layout**: the questions change from run to run, twelve ideas are written, and every one a rival could use or another agent would reach is killed. A script refuses worn-out moves and repeats |
| Directions described in prose sound different and render the same | An idea is **drawn** before it is chosen: three sketches written from nothing, rendered side by side, chosen by looking |
| Whoever wrote the rationale finds the result convincing | The work is **judged cold**, from screenshots, against the page anyone would have made |
| Different directions converge on the same page, project after project | The built page's **structure is measured** and compared with the stock pages and with recent projects, as a warning the jury must answer |
| A description is a suggestion: the skill was loaded for none of twelve ordinary requests, and when loaded its deal was run and then ignored | A **hook** loads it before the first file, **one command** turns the brief into a plan, and a **gate** keeps the session open until the evidence says it is finished |
| Nobody decides what to leave out, so every section is loud and the page is a stack | A **taste brief** comes before the first sketch: three things this site always does, three it never does, where it spends. One a rival could sign is refused. The page is then a **score** with one signature and a designed hand-off between every two sections |
| A builder likes its own work, and a later round can be worse than an earlier one | **Fresh jurors**, each checked on pairs with a known answer, compare every round **blind** with the best so far. The page can only go up, and after three rounds you decide |
| Given a ready layout, every project becomes that layout: 0.5.0 seeded its sketches, and dealt type, palette and motion from fixed tables | Sketches start **empty**, and one that stands like a kit layout or an earlier project is **refused**. The agent pairs type, colour and motion with the idea, within rules a script checks. The **tested kit** of GSAP and WebGL parts executes a beat; it never supplies the idea |

The skill has no look of its own. A public-service form, a trading dashboard and an immersive launch
each get their own answer, and three projects made with it should not resemble one another.

The mark is the same idea: two strokes travelling the same way, one drawing the form, the other
carrying the force. A form is what a force leaves behind.

<img alt="" src="brand/graphics/form-and-force-divider.svg" width="100%" height="4">

## How it works

```text
start → read → register → twin → seeds → treatments → cold critic → check
      → taste brief → the words → sketches on a board → commit → derive the language, imagery
      → score → signature alone → storyboard → builders → one hand
      → floor (hard gates) → uniqueness → interactions → taste review → jury (scored, cold) → gate → report
```

0. **Start** with one command: a first reading of the brief, the page to beat, and this run's questions, typefaces and rules.
1. **Read** the repository and the subject: the stack, the real proof, the material in hand, fifteen or more concrete facts, each marked as a fact, an assumption or an unknown.
2. **Set the register** (Quiet, Composed, Expressive or Radical) and write down **the twin**: the page any competent agent would make.
3. **Find the idea**: twelve or more seeds, the obvious ones killed, the three strongest worked out beat by beat with a signature moment, marked by a fresh reader and **checked** before anything is drawn.
4. **Write the taste brief**, one page: the idea, what this site always and never does, where it spends, a voice, one job for each section. Then **the words**, each from a fact, before any markup: a figure or a claim without a source is refused, here and on the finished page.
5. **Sketch** all three from nothing, put them on one board, and **choose by looking**, or reject them all and go back to the seeds.
6. **Derive** composition, type, colour, imagery and motion from the chosen sketch, and find real or honestly generated pictures and material.
7. **Compose the page as a score.** Three are written and a fresh reader chooses. Its one signature is picked blind from three rough films, then proven alone. Every section and every hand-off is drawn as a storyboard before it is built.
8. **Build** in the project's stack with the kit's parts, alone or with several builders who each get a contract. A tool joins what they made, and one hand finishes it.
9. **Clear the floor**: ten pass-or-fail gates for accessibility, function, responsiveness, performance and honesty, then the **uniqueness gate**, which compares the built page's structure with the stock pages, the committed direction and recent projects.
10. **Review its taste** in rounds that can only go up, with three fresh jurors whose eye was checked first.
11. **Sit the jury** on the rendered page at five widths: a cold read, a test against the twin, ten dimensions marked out of 100 with evidence (motion, art direction and composition weigh most), and a verdict computed from the marks that can send the work back to the idea.
12. **Pass the gate**: the work is finished when every check has run after the last change and the jury ships it, not when the agent says so.

One command, `next.mjs`, prints the step that comes next, so an agent never has to hold this list in its head.
The loop scales to the job: a one-line fix gets a short pass, a flagship site gets all of it. Every
step and every word the method uses is explained in [How it works](docs/how-it-works.md).

## What is inside

| Part | What it gives the agent | Read more |
| --- | --- | --- |
| Creative direction | A deck of 26 lenses, 17 structures and 12 narratives dealt away from recent projects; directions written as *a fact, therefore a rule you could see in a screenshot*, and checked before they are drawn | [Guide](docs/guides/creative-direction.md) |
| Visual exploration | Key frames sketched as standalone pages and compared wide, narrow and blurred, with a measure of whether they really differ | [Guide](docs/guides/visual-exploration.md) |
| Taste and flow | A taste brief before the first sketch; the page as a score with <span data-count="arcs">12</span> shapes and <span data-count="handoffs">20</span> hand-offs; a signature proven before the page is built; a contract for several builders; review in blind rounds that only go up | [Guide](docs/guides/taste-and-flow.md) |
| Design language | Composition, typography, colour, imagery, coded visuals and design-system tokens, derived from the chosen frame | [Guide](docs/guides/design-language.md) |
| Motion | A gate that can say no, one character that generates every duration and curve, a designed reduced-motion version, and a filmstrip of the result | [Guide](docs/guides/motion.md) |
| The kit | <span data-count="moments">64</span> GSAP moments and <span data-count="surfaces">24</span> WebGL and canvas surfaces mounted by data attributes, <span data-count="compositions">23</span> layouts and <span data-count="sections">48</span> sections, <span data-count="treatments">2</span> treatments and <span data-count="experiences">5</span> complete experiences, each played in a browser at two widths, reduced and after clean-up | [kit.md](skills/form-and-force/references/kit.md) |
| F.O.R.C.E. | Retrieval of at most three references per frame that fit the brief and complement each other: a structure, a motion and a visual direction, in a packet of about 800 tokens | [kit.md §9](skills/form-and-force/references/kit.md#9-force-retrieving-references) |
| Imagery and material | Licensed photographs from open collections with their credits, CC0 scanned surfaces, light and models from Poly Haven and ambientCG, generated stills in the page's palette, labelled as sample, icons of one family, and drawings from real measures and real maps | [Imagery sourcing](skills/form-and-force/references/imagery-sourcing.md) |
| Component atlas | 180 components with their job, states, behaviour and tests, searched one at a time, never copied | [Reference](docs/reference/component-atlas.md) |
| The floor | Ten hard gates: WCAG 2.2 AA, no overflow, visible focus, reduced motion, real controls, no fabricated proof, performance budgets | [Guide](docs/guides/quality.md) |
| The jury | A cold read from the first screen, the twin test, ten dimensions out of 100 with evidence, the interaction check, and four verdicts computed from the marks | [Guide](docs/guides/quality.md#the-jury) |

Every decision cites a fact about the subject. Nothing is invented: missing testimonials, logos and
numbers become labelled slots. The agent works in your stack and keeps your uncommitted work, and its
report says what ran, what passed and what was not verified.

<img alt="" src="brand/graphics/form-and-force-divider.svg" width="100%" height="4">

## Tools

The skill ships with <span data-count="tools">34</span> command-line tools. They need nothing beyond Node and work offline,
except `assets` (open collections of images, scans and icons), `draw place` (OpenStreetMap) and `browser setup`; the rendered tools also use Playwright,
which `browser` finds or installs into the skill's own cache.

| Tool | Stage | Browser | What it does |
| --- | --- | --- | --- |
| `activate` | Before the first file | No | Decides whether a prompt is design work and loads the skill (the plugin's prompt hook) |
| `start` | Start, direct | No | Turns the brief into questions, checks the answers (`check-proposal`), writes the plan and three empty sketches, commits the chosen one, arms the gate |
| `concept_check` | Direct | No | Checks the seeds and the treatments, writes the cold critic's brief, and ranks its marks |
| `taste` | Direct, floor | No | Holds the taste brief to its rules before a sketch exists, lists studied relationships, reads the taste measures of the last audit |
| `layout_signature` | Direct, floor | Optional | Says whether a page stands like one of the kit's layouts or an earlier project |
| `force` | Direct, build | Only `check` | F.O.R.C.E.: retrieves the few references that fit a frame; validates, renders and benchmarks the catalogue; records verdicts |
| `kit` | Build, floor | Only `check` | Lists, shows and copies the kit's parts, and plays a page to prove they mount, run and clean up |
| `assets` | Derive, build | Optional | Finds licensed photographs with credits, fetches CC0 surfaces, light and models with their record, renders generated stills in the page's palette, or takes a few icons of one family |
| `draw` | Derive, build | No | Draws objects from their real measures, a ground from the client's mark, and the real streets round a point, in the page's colours |
| `palette` | Direct | No | Deals a palette as contrast-checked OKLCH tokens, away from the defaults |
| `gate` | Finish | No | The finish gate: what has not run since the last change, in order, with the command for each (the plugin's stop hook) |
| `browser` | Before rendering | Finds one | Says which browser the rendered tools will use, and installs the driver if there is none |
| `route` | Size | No | Prints the references and sections a task should read, from the task's mode and scope |
| `inspect_repo` | Read | No | Inventories the stack, tokens, routes, motion code and uncommitted work, without opening secret files |
| `slop_scan` | Read, floor | No | Finds failures and default patterns in source and templates, in context, and states what it did not read |
| `deal` | Direct (a section) | No | Deals lenses, structures, media and narratives, and remembers what recent projects committed to |
| `direction_check` | Direct | No | Checks written directions before they are sketched: facts, distinct cards, a device you could see, history echoes |
| `motion_tokens` | Derive | No | Generates durations, curves, a spring, travel and stagger from one motion character |
| `sketch_board` | Direct | Yes | Renders sketches side by side, wide, narrow and blurred, and measures whether they differ |
| `compose` | Direct, compose, finish | Only `read`; `draw` for its picture | Three ways to open, each with the reason that makes it true; how each section stands: three ways to set it, from what it holds, the page as boxes before any markup, and the built page read in the same terms, with what to do instead |
| `flow` | Compose | Only `spike-brief` | Three scores and a cold choice, the signature's films and spike, the hand-off to builders with a contract read from the stage's code |
| `storyboard` | Compose | Yes | Every act and every hand-off as a frame, wide and narrow, for one fresh juror |
| `assemble` | Build | No | Checks each builder's acts against the contract and joins them in the order of the score |
| `seams` | Build, finish | Yes | Measures every act's real length, lays every hand-off side by side, and checks what one hand did to finish |
| `audit_page` | Floor, jury | Yes | First screen, flatplan, design facts and structure, keyboard walk, reduced motion, overflow by element, broken images and fonts, LCP and CLS |
| `uniqueness` | Floor | No | Compares a page's or a board's structure with the stock pages, the committed direction and recent projects |
| `motion_strip` | Jury | Yes | A moment in slow motion as a filmstrip, interrupted and reversed, with what really animated |
| `contact_sheet` | Jury | Yes | Any folder of screenshots as one labelled sheet |
| `interaction_check` | Floor, jury | Yes | Plays every trigger once, repeated, interrupted, at every width and reduced, and counts what leaks |
| `review` | Taste review | Yes | Rounds judged blind by jurors whose eye was checked, against the best round so far; also any blind pick between versions |
| `jury_score` | Jury | No | Checks the jury's marks against the evidence and computes the verdict from them |
| `feedback` | After each milestone | No | Short checkpoints between stages, and the lessons that outlast a project |

Every tool prints its usage with `--help`. Arguments, outputs and exit codes are in the
[tools reference](docs/reference/tools.md).

<img alt="" src="brand/graphics/form-and-force-divider.svg" width="100%" height="4">

## Install

**Claude Code plugin, from GitHub** (recommended):

```bash
claude plugin marketplace add erenthedeveloper0/form-and-force
claude plugin install form-and-force@form-and-force
```

From a local clone, add the path instead: `claude plugin marketplace add ./form-and-force`. For one
session without installing: `claude --plugin-dir ./form-and-force`.

**Standalone skill.** Download `form-and-force-<version>.zip` from the
[latest release](https://github.com/erenthedeveloper0/form-and-force/releases/latest) and upload it
in claude.ai or through the Skills API, or copy `skills/form-and-force` into `~/.claude/skills/`.

**Rendered tools** (optional). The sketch board, the audit and the motion strip need Playwright with
Chromium, installed in your project or a scratch directory, never globally:

```bash
mkdir -p ~/.cache/ffpw && cd ~/.cache/ffpw && npm i playwright && npx playwright install chromium
export FF_PLAYWRIGHT_DIR=~/.cache/ffpw
```

Without them the method runs on written frames and static checks, and its report says so. Updating,
removing and Windows commands are in [Installation](docs/installation.md).

## Quick start

With the plugin installed, describe the work in ordinary words ("Make me a portfolio site."). A hook
recognises design work before Claude starts and loads the skill; outside the plugin, Claude loads it
from its description, or you can invoke it directly as `/form-and-force:form-and-force`.

```text
Design and build the launch site for our ceramics studio. We have photographs
of twelve pieces and our kiln logs. Nothing else is decided.
```

Claude inventories the repository, sets a register, deals and sketches directions, and shows you the
board before building. After the build it clears the floor, judges the rendered page, and reports
every command it ran with its actual result. A review works too: *"Audit this page. Change nothing
yet."*

The tools also run on their own:

```bash
node skills/form-and-force/scripts/inspect_repo.mjs path/to/project
node skills/form-and-force/scripts/slop_scan.mjs path/to/project --strict
node skills/form-and-force/scripts/motion_tokens.mjs --action glide --flow bound
```

More in the [Quick start](docs/quick-start.md).

<img alt="" src="brand/graphics/form-and-force-divider.svg" width="100%" height="4">

## Status

**0.5.2, pre-1.0.** The method, the references, the kit and the tools are complete and covered by
tests. What is missing is evidence that the method improves outcomes. Two sites built with
0.5.1 were judged by an independent juror, and neither passed its first round.

### Working today

- **The full method**, from reading the subject to the jury's verdict, routed by `SKILL.md` so a
  small fix reads little and a full site reads everything it needs.
- **<span data-count="references">27</span> references** covering direction, composition, typography, colour and imagery, creative
  coding, motion, the kit, site types, imagery sourcing, experience flow, components, accessibility,
  responsive design, performance, security, taste and flow, and **<span data-count="templates">7</span> templates** the agent fills in.
- **<span data-count="tools">34</span> tools** with one command-line contract; the rendered ones work in a real browser.
- **The kit**: <span data-count="parts">88</span> parts, <span data-count="compositions">23</span> layouts, <span data-count="sections">48</span> sections, <span data-count="treatments">2</span> treatments and <span data-count="experiences">5</span> experiences, and **F.O.R.C.E.**, which
  retrieves the few that fit, benchmarked on 53 reviewed briefs.
- **Two hooks** in the plugin: activation before the first file, and the finish gate.
- **A distribution** that installs as a Claude Code plugin from GitHub or a clone, and builds a
  standalone ZIP that is byte-for-byte reproducible.

### Verified

| Surface | Status |
| --- | --- |
| Claude Code plugin, from GitHub | Install verified with Claude Code 2.1.322 at 0.2.1 (2026-11-12) |
| Claude Code plugin, from a local clone | `claude plugin validate --strict .` passes, and install verified at 0.5.1 with Claude Code 2.1.325 (2026-12-19) |
| Personal or project skill | Structure validated |
| claude.ai upload or Skills API | The ZIP builds, verifies and reproduces; upload not tested |

Details, runtimes and known limits are in [Compatibility](docs/reference/compatibility.md).

### Limitations

- **No measured efficacy yet.** The model evaluations have not been run on any release. Two sites
  made with 0.5.1 went through every stage and a juror who had not seen them before:
  [VisionPilot](examples/visionpilot/README.md#the-jury) got 78.5 of 100 and
  [a clinic](examples/harbour-road/README.md#the-jury) 77, where 86 ships. They are published as
  they were judged, with every finding. No comparison with other methods was made. The sessions in the
  [execution study](research/EXECUTION_STUDY.md) measured 0.4.0's failure and the hook's effect on
  activation; the rest of the case is argued, not measured.
- **Retrieval is lexical.** F.O.R.C.E. matches words and aliases against a hand-curated catalogue with
  hand-set weights; a brief in another language falls back to the site type's playbook.
- **No process produces taste.** The method makes divergence, looking, leaving out and rejection hard to
  skip. It cannot guarantee a good idea, and it does not promise awards. Its jurors are models: the
  calibration pairs catch a bad eye and do not prove a good one, and no blind study has compared these
  pages with ones made from a strong prompt.
- **Checks are heuristics.** The scan and the audit raise candidates and questions; they do not
  certify accessibility or field performance ([instrument calibration](research/INSTRUMENT_CALIBRATION.md)).
- **The rendered tools need a browser.** Heavy WebGL can stall headless, and a filmstrip cannot show
  how motion feels at speed or under a thumb.
- **What the checks cannot see** is listed with file and line in the
  [known issues](docs/development/known-issues.md), and every [hard limit](docs/development/limits.md)
  with its reason. Six of them can be changed for one job.
- **A local history.** The skill keeps card ids, typeface names and the idea of each project in one line in
  `~/.form-and-force/history.json`, keyed by a hash of the path. Nothing is sent anywhere;
  `--no-history` turns it off.
- **Not tested yet:** loading in a live session, the claude.ai upload, the Skills API and Windows.
  The [roadmap](ROADMAP.md) orders them.
- **Web only.** Native iOS and Android are out of scope.

<img alt="" src="brand/graphics/form-and-force-divider.svg" width="100%" height="4">

## Validate

Every required check is free and offline. Python 3.11 or newer is the only requirement; with Node 18
or newer the tool tests run too.

```bash
python3 tooling/validate_repository.py     # structure, manifests, links, provenance
python3 -m unittest discover -s tests -v   # the suites below
python3 tooling/package_skill.py           # builds and verifies the skill ZIP
python3 site/build.py --check              # builds the docs site, checks every link
```

CI runs the same commands on every pull request, and `python3 tooling/release_check.py` prints the
release checklist.

### What the tests cover

| Suite | What it proves |
| --- | --- |
| `test_validate_repository.py` | Every validator rule fires on a deliberately broken copy of the repository |
| `test_validate_skill.py`, `test_package_skill.py` | The skill meets the Agent Skills rules; the ZIP holds exactly the skill and is reproducible |
| `test_skill_scripts.py` | The static scan on real fixtures and generated projects, and every tool's command-line contract |
| `test_creative_method.py` | The deck, the dealer, the motion tokens, the design-fact thresholds, and that documents and tools agree |
| `test_library.py` | Every atlas entry has its fields in order, and every reference's contents match its sections |
| `test_brand.py`, `test_site.py` | Brand provenance and contrast; the Markdown renderer and a full site build |
| `test_rendered_tools.py` | The audit, the sketch board and the motion strip in a real browser (when Playwright is available) |
| `test_concept.py`, `test_variety.py` | The concept stage against a recorded proposal, the clone check on every kit layout, and ten recorded runs of one brief compared with 0.5.0 |
| `test_taste.py`, `test_review.py` | The taste brief, each rule with a case that passes and the smallest change that fails; the measures on crude and finished pages; calibration, sealed predictions and rounds that only go up |
| `test_flow.py`, `test_assembly.py` | The score and its shapes, the cold choices, the spike, the hand-off and the shared stage; joining the acts, their real lengths and the seams in a browser |
| `test_material.py` | Scans, light and models against recorded answers of the two libraries: licence, checksum, credit, and refusals |
| `test_kit_runtime.py` | The kit's loader, clean-up, pause and libraries, without and with a browser |
| `test_inputs.py`, `test_limits.py` | Bad input is refused in one sentence by every tool; the budgets one job can change reach every check |
| `test_execution_engine.py` | Activation on positive and negative prompts, `start`, the type and palette libraries, the kit, the evidence log, the gate that never traps a session, and the execution-default detectors |
| `test_workflow.py` | The words before the markup and the page against them, references by stage, the one next step, and the measures of one system |
| `test_compose.py` | The composition grammar: the shape of a content, offers that differ and repeat with their seed, each rule broken by one change, the built page read in a browser, and the sections of the kit |
| `test_taste_kit.py` | Where each ported part comes from, the openings, the question about habit, the drawings, the icons and the rules of craft |
| `test_force.py` | F.O.R.C.E.: fingerprint, filtering, ranking, limits, triangulation, caches, packets, validation against invented metadata, feedback that changes nothing, the reviewed benchmark, the copy rules, and the layouts and new parts in a browser |

## Optional model evaluations

The suite in `evals/` runs real Claude sessions with and without the plugin and grades them. Every
session and every judge-graded check is billed, so it never runs in CI or from any other command:

```bash
python3 tooling/evals.py   # free: what would run, and what it would cost
# paid: starts real, billed Claude sessions
python3 tooling/evals.py run --confirm-paid --max-cost-usd 5 --runs 1 --scaffold
```

Its status is **not run**. See [Testing](docs/development/testing.md) for the four kinds of
verification, from free tests to human judgement.

<img alt="" src="brand/graphics/form-and-force-divider.svg" width="100%" height="4">

## Layout

```text
skills/form-and-force/   the skill: everything that ships to users
  SKILL.md               the operating manual
  references/            the reference library: method, craft, motion, components, engineering
  scripts/               the tools, their shared modules and the data they read
  assets/                the templates the agent fills in, and the kit
.claude-plugin/          plugin manifest, one-plugin marketplace, listing icon
docs/                    the documentation, readable here and built into the site
site/                    the documentation site's builder and theme
brand/                   the identity: sources, guidelines and generated files
research/                the sources and measurements behind the method
tests/  evals/           free tests and fixtures; optional paid evaluations
tooling/                 validation, packaging, release gate, docs sync
```

Only `skills/form-and-force/` and `.claude-plugin/` reach users. Why the repository is organised this
way is in [ARCHITECTURE.md](ARCHITECTURE.md).

## Documentation

- **Start:** [Introduction](docs/introduction.md) · [Installation](docs/installation.md) ·
  [Quick start](docs/quick-start.md) · [How it works](docs/how-it-works.md)
- **Guides:** [Creative direction](docs/guides/creative-direction.md) · [Visual exploration](docs/guides/visual-exploration.md) ·
  [Taste and flow](docs/guides/taste-and-flow.md) · [Design language](docs/guides/design-language.md) · [Motion](docs/guides/motion.md) ·
  [Building](docs/guides/building.md) · [The floor and the jury](docs/guides/quality.md) ·
  [Reviewing existing work](docs/guides/reviewing.md)
- **Reference:** [Tools](docs/reference/tools.md) · [Reference library](docs/reference/library.md) ·
  [Component atlas](docs/reference/component-atlas.md) · [The deck](docs/reference/deck.md) ·
  [Templates](docs/reference/templates.md) · [Configuration](docs/reference/configuration.md) ·
  [Troubleshooting](docs/troubleshooting.md)
- **Project:** [Architecture](ARCHITECTURE.md) · [Testing](docs/development/testing.md) ·
  [Extending](docs/development/extending.md) · [Releasing](docs/development/releasing.md) ·
  [Brand](brand/README.md) · [Research](research/README.md)

The same pages build into a website with search: `python3 site/build.py --serve`.

<img alt="" src="brand/graphics/form-and-force-divider.svg" width="100%" height="4">

## Contributing

Contributions are welcome, and none of them needs a paid service. [CONTRIBUTING.md](CONTRIBUTING.md)
has the setup, the checks and the conventions; [SECURITY.md](SECURITY.md) explains how to report a
vulnerability privately, and [SUPPORT.md](SUPPORT.md) where to ask. Reports of poor design outcomes
are the most useful thing you can send. Three rules worth knowing up front:

1. **A claim needs evidence.** Documents say only what was checked, and a check that did not run is
   reported as not run, never as passed.
2. **The skill has no look of its own.** References hold questions and principles, never example
   palettes, typefaces or token values, and the project's own brand never enters the skill.
3. **Paid evaluations stay opt-in.** Every required check is free and offline.

## License

[MIT](LICENSE) © [Eren Sümer](https://github.com/erenthedeveloper0). The licence covers this
repository's code, documentation and artwork, not the third-party works the research cites. The
typefaces are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md); contributors in
[CONTRIBUTORS.md](CONTRIBUTORS.md).

<br>

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/identity/lockup/form-and-force-horizontal-on-dark.svg">
    <img alt="Form &amp; Force" src="brand/identity/lockup/form-and-force-horizontal-on-light.svg" height="34">
  </picture>
  <br>
  <sub>Built by <a href="https://github.com/erenthedeveloper0">Eren Sümer</a> · decide, build, judge</sub>
</div>
