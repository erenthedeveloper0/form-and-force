# Architecture

How the Form & Force repository is organised, why, and how its parts depend on each other. For how the *method* works, see [how it works](docs/how-it-works.md).

## The product in one paragraph

Form & Force is a skill: a folder an agent loads, holding an operating manual, a library of references, a set of templates and a set of command-line instruments. Everything else in this repository exists to justify that folder (research), to prove it works (tests and evaluations), to deliver it (plugin manifests and packaging), to explain it (documentation and the site), or to present it (the brand). The repository is organised around that fact: one product at the centre, and around it the things that serve it, each in its own place.

## Conceptual architecture

```text
                    ┌──────────────────────────── the skill (ships) ────────────────────────────┐
                    │  skills/form-and-force/                                                   │
                    │    SKILL.md ............ method: the stages, what to load, when to stop    │
                    │    references/ ......... knowledge: method, craft, motion, components,     │
                    │                          engineering (23 files, flat, linked from SKILL.md) │
                    │    assets/ ............. templates the agent fills in (6), and the kit:     │
                    │                          motion and WebGL parts, layouts, experiences       │
                    │    scripts/ ............ instruments: 22 Node tools, 4 modules, 6 tables    │
                    └────────────────────────────────────────────────────────────────────────────┘
        evidence ▲              ▲ verification            ▲ delivery              ▲ explanation & identity
   research/     │   tests/  evals/                .claude-plugin/ hooks/   docs/  site/  brand/
   why it says   │   free checks · browser         plugin + marketplace;    Markdown pages, the
   what it says  │   checks · paid model evals     tooling/package_skill    site built from them,
                 │   (human judgement: protocols)  builds the ZIP           the identity
                 └──────────────── tooling/ : the maintainer's workshop (Python, standard library) ─────┘
```

| Domain | Directory | Responsibility | Ships to users |
|---|---|---|---|
| **The skill** | `skills/form-and-force/` | The method, the knowledge, the templates and the tools an agent uses | Yes: in the plugin and the ZIP |
| **Delivery** | `.claude-plugin/`, `hooks/` | The plugin manifest, the one-plugin marketplace, the listing icon, and the two hooks: activation before the first file, the finish gate at every stop | Yes: in the plugin (the ZIP has no hooks: a personal skill or an upload is loaded by its description) |
| **Evidence** | `research/` | Sources, measurements and reasoning behind every rule; what could not be established | No |
| **Verification** | `tests/`, `evals/` | Free deterministic and browser tests; paid, opt-in model evaluations with their fixtures | No |
| **Examples** | `examples/` | Complete sites made with the skill, with the records behind them | No |
| **Documentation** | `docs/`, root `*.md` | Guides, references, development and project documents, readable on GitHub | No |
| **Site** | `site/` | Builds the documentation website from the Markdown | No (published to GitHub Pages on every push to `main`) |
| **Identity** | `brand/` | The brand system: sources, guidelines, generated assets | No (used by the README, site and plugin listing) |
| **Workshop** | `tooling/` | Validation, packaging, the release gate, eval wrappers, link audit, documentation sync | No |

### Inside the skill

The skill's layout follows the [Agent Skills specification](https://agentskills.io/specification) (`SKILL.md`, `references/`, `scripts/`, `assets/`), so it works unchanged as a plugin skill, a personal skill and an upload. Its four parts have distinct jobs:

- **The method** is `SKILL.md`: an operating manual, not an encyclopedia (a test keeps it under about 4,500 tokens). It sizes the job, orders the stages, and routes each stage and task to the references it needs.
- **The knowledge** is `references/`. It is flat on purpose: every file is one link from `SKILL.md`, files point at each other by section number (`jury.md §8`), and the agent's search commands assume one directory. The grouping (method, craft, motion, components, engineering) is documented in the [reference library](docs/reference/library.md) rather than imposed as folders. The component atlas is one file because it is searched with `grep`, one entry at a time.
- **The instruments** are `scripts/`. Each does one job at one stage and keeps the same command-line contract. `browser.mjs` (Playwright resolution and rendering), `design_facts.mjs` (page measurement, the structural signature and the category's stock pages), `page_probes.mjs` (in-page probes the audit and the interaction check share: content left unrevealed, image presentation, listener and observer counts, waiting until nothing animates) and `history.mjs` (the local history and lessons store the dealer, the direction check, the uniqueness gate and the feedback tool share) are shared modules, and `input.mjs` is how each of them refuses a wrong option or a misshapen file, and `limits.mjs` holds the budgets one job may change; `deck.json` is the dealer's data and `routes.json` the reading routes.
- **The templates** are `assets/`, the specification's name for files an agent fills in.
- **The kit** is `assets/kit/`: runnable parts (GSAP moments and WebGL and canvas surfaces, mounted by `data-ff` attributes through one loader), layouts for a first screen, sections for what comes under it, two treatments and complete experiences. It is code to adapt, not knowledge to read: `catalog.json` describes every entry, `force.mjs` retrieves the few that fit a frame, `kit.mjs` copies parts into a project and plays them, and the gallery pages run every part so a test can drive them. Some parts came from another kit; `catalog.json` records from where (`origin`, `origins`), each file says it in its head, `force.mjs validate` holds the two together, and `kit.mjs add` brings the licence along ([the Taste kit, ported](docs/development/taste-kit.md)). It ships no photograph: its pages show drawn placeholders (`assets/kit/placeholders/`) that say what belongs there, and no command copies them into a project. Layouts and experiences are references: `layout_signature.mjs` refuses a page that stands like one.
- **The execution layer** is a few of the instruments that take the method from a description to a build: `start.mjs` with `concept.mjs`, `propose.mjs` and `concept_check.mjs` (the brief to questions, the answers to a checked plan and empty sketches), `layout_signature.mjs` (a sketch is not one of the kit's layouts), `compose.mjs` with `composition.mjs` (how each section stands, planned and as built), `force.mjs` (retrieval), `assets.mjs` (pictures, materials, icons) and `draw.mjs` (drawings from measures, a mark, a real place), `gate.mjs` with `evidence.mjs` (finished when the evidence says so) and `activate.mjs` (loaded before the first file).

## Dependencies

Dependencies run one way: toward the skill, never out of it.

```text
skills/form-and-force  ◄── tooling/ (validates and packages it)
        ▲  ▲  ▲        ◄── tests/  (runs its tools; checks its documents)
        │  │  │        ◄── evals/  (`claude plugin eval` loads it as a plugin)
        │  │  └──────────── site/   (renders its Markdown as pages)
        │  └─────────────── brand/build.mjs (reuses scripts/browser.mjs to render rasters)
        └────────────────── docs/   (explain it; generated tables read deck.json and the atlas)
brand/ ◄── site/ (tokens, fonts, logo, icons, backgrounds)     brand/ ◄── README, .claude-plugin/icon.png
```

- **The skill depends on nothing in the repository.** It must run from a copied folder. A test (`test_brand.py`) also checks that it contains no brand colours or typefaces: the product's identity must never become a style it imposes on users' projects.
- **The brand depends on the skill only for `browser.mjs`**, so the project has one way of finding a browser, not two.
- **The site depends on the brand**, not the other way round, so a colour changes in one place.

### Languages and runtime dependencies

| Part | Language | Dependencies | Why |
|---|---|---|---|
| The skill's tools | JavaScript (Node 18+, ES modules) | Node built-ins; Playwright for four tools, resolved at run time and never installed | Users install a folder, not a package. Agents already have Node |
| Repository tooling, tests, site builder | Python 3.11+ | Standard library only | A contributor needs only Python to run every required check |
| Brand renderer | JavaScript (Node) | Playwright, through `browser.mjs` | Rasters are rendered by a real browser, from SVG and HTML sources |
| Brand type preparation | Python | fontTools, brotli, uharfbuzz in a virtual environment | Run rarely, by a maintainer; its outputs are committed |

There is no package manager, lock file or build step in the repository. That is deliberate and is the main reason it has no `package.json`, `apps/` or `packages/`: nothing here is a library that other code imports.

## Sources of truth

Every fact that appears in more than one place has one owner, and a check that catches drift.

| Fact | Owner | Consumers | Drift is caught by |
|---|---|---|---|
| Version | `.claude-plugin/plugin.json` | `SKILL.md` metadata, `pyproject.toml`, `CHANGELOG.md`, the site header | `validate_repository.py` (versions must agree) |
| The deck | `skills/form-and-force/scripts/deck.json` | `deal.mjs`, [the deck reference](docs/reference/deck.md) | `tooling/sync_docs.py --check` |
| The component atlas | `references/component-atlas.md` | Its own index, the [atlas reference](docs/reference/component-atlas.md), site search | `test_library.py`, `sync_docs.py --check` |
| The tools' interfaces | Each tool's header comment (its `--help`) | `SKILL.md`, [the tools reference](docs/reference/tools.md) | `test_skill_scripts.py` (contract), `test_creative_method.py` (routing) |
| Colours and typefaces | `brand/source/tokens.json` | Brand files, the site's CSS, [the colour guide](brand/guidelines/colour.md) | `test_brand.py` |
| The mark and wordmark | `brand/source/mark.json`, `wordmark.json` | Every logo, icon and composition | `node brand/build.mjs --check` |
| Media provenance | `brand/manifest.json`, `ALLOWED_MEDIA` | The validator | `validate_repository.py` |
| Site navigation | `site/nav.json` | The site's sidebar, URLs, pager | `site/build.py` (every `docs/` page listed, every link resolves) |
| Reading routes | `skills/form-and-force/scripts/routes.json` | `route.mjs`, `SKILL.md`'s routing paragraph | `route.mjs check` (every reference routed, every section exists), `test_design_intelligence.py`, `test_creative_method.py` (pointers) |
| The jury's rubric | `jury_score.mjs` (`rubric --json`) | `references/jury.md` §6, `assets/jury-brief.md`, `assets/report-template.md`, `SKILL.md` stage 7 | `test_creative_method.py` (one table) |
| The trigger inventory's grammar | `interaction_check.mjs` (`template`, its header) | `references/motion-craft.md` §15, `assets/motion-score.md` | `test_rendered_tools.py` (sound and broken fixtures) |
| Lesson classes, promotion and budgets | `history.mjs` (`LESSON_LIMITS`), `feedback.mjs` | `references/repository-workflow.md` §10 | `test_feedback.py` |
| Page structure and stock pages | `design_facts.mjs` (`designSignature`, `TEMPLATES`) | `uniqueness.mjs`, `sketch_board.mjs`, `direction_check.mjs`, `references/jury.md` §5 | `test_design_intelligence.py` (replayed on recorded facts), `test_rendered_tools.py` |
| The kit's parts, layouts and experiences | `scripts/catalog.json` | `force.mjs`, `kit.mjs`, `start.mjs`, `references/kit.md` §3 and §8 | `force.mjs validate` (sources, mount functions, checked pages, taxonomy, the loader's surface list), `force.mjs check` (each layout renders the opening it declares), `test_force.py` |
| Retrieval: taxonomy, aliases, constraints, weights, limits | `scripts/force.json` | `force.mjs`, `references/kit.md` §9 | `force.mjs validate`, `force.mjs bench` against `tests/fixtures/force/bench.json`, `test_force.py` |
| Site-type playbooks | `scripts/sites.json` | `start.mjs`, `force.mjs`, `references/site-types.md` | `force.mjs validate` (every layout and part it names exists), `test_execution_engine.py` |
| The concept stage: moves, spread, clichés, the critic's bar, tries | `scripts/concept.json` | `concept.mjs`, `concept_check.mjs`, `start.mjs`, `references/concept.md` | `test_concept.py`, against a recorded real proposal |
| The shape of each answer | `propose.mjs` (`ANSWERS`), `force.json` (`schemas.propose`) | `request.json`, the templates | `test_concept.py` (the templates and a real answer fit) |
| The kit's layouts as signatures | `scripts/layouts.json`, built by `layout_signature.mjs build` | `sketch_board.mjs`, `uniqueness.mjs`, `gate.mjs` | `layout_signature.mjs check`, `test_concept.py`; thresholds from `tooling/calibrate_layouts.mjs` |
| The taste brief, its measures and the studied relationships | `taste.mjs`, `scripts/measures.json`, `scripts/moves.json` | `start.mjs`, `flow.mjs`, `audit_page.mjs`, `references/taste.md` | `test_taste.py` (each rule with a case that passes and one that fails; every value says whether it has a source) |
| Jurors: lenses, calibration, the bar | `jurors.mjs`, `assets/pairs/` | `review.mjs`, `flow.mjs`, `storyboard.mjs`, `jury_score.mjs` | `test_review.py` |
| The score: shapes, hand-offs, techniques, lengths | `scripts/arcs.json`, `scripts/techniques.json`, `score.mjs` | `flow.mjs`, `storyboard.mjs`, `assemble.mjs`, `seams.mjs`, `gate.mjs`, `references/flow.md` | `test_flow.py` |
| What an act may call | `assets/stage/ff-stage.js` | The contract each builder gets, `assemble.mjs`, `assets/builder-rules.md` | `test_flow.py` (the contract is read from the code), `test_assembly.py` |
| Typefaces and palettes | `scripts/type.json`, `palette.mjs` (`STRATEGIES`) | `start.mjs`, `slop_scan.mjs` (the common faces) | `test_execution_engine.py`; `tooling/check_type.py` (on demand: every face still served) |
| What counts as design work | `activate.mjs` (`classify`) | The `UserPromptSubmit` hook, `start.mjs`, `force.mjs` (scope) | `test_execution_engine.py` (positive and negative prompts) |

## How things flow

**Before the first file.** In the plugin, `hooks/hooks.json` runs `activate.mjs` on every prompt; when the prompt is design work it adds one instruction to load the skill, naming the scope, and otherwise prints nothing. For a page or a site `start.mjs` then writes `.ff/request.json` (the brief, this run's questions, faces and rules, a schema for each answer) with empty `concepts.json` and `proposal.json`, and arms the gate. When the answers pass `start.mjs check-proposal`, it writes `.ff/plan.json` and one sketch per treatment in `.ff/sketches/`, holding fonts, tokens and curves and no layout. A section, or `--deal`, gets its frames dealt at once. The finish gate runs at every stop (`gate.mjs --hook`) and reads `.ff/evidence.json`, which the rendered tools append to.

**At work, in an agent session.** The agent reads `SKILL.md`, prints the reading route for the job (`route.mjs`), loads the references a stage needs, runs the tools from `${CLAUDE_SKILL_DIR}/scripts/`, and writes its working records to `.ff/` in the user's project: sketches, the direction (`direction.json`, checked before sketching), the trigger inventory (`interactions.json`, played by `interaction_check.mjs`), the checkpoints between stages and this client's lessons (`feedback.json`, `lessons.json`), the jury's record (`jury.json`, scored by `jury_score.mjs`). Rendered evidence goes to the system's temporary directory. `~/.form-and-force/history.json` keeps dealt hands, committed directions and the structural signature of each built page, keyed by a hash of the project path, with no page content; `~/.form-and-force/lessons.json` keeps general lessons, as candidates until a second project or a person confirms them. Nothing leaves the machine.

**Delivery.** The repository root is both a plugin and a one-plugin marketplace (`.claude-plugin/marketplace.json` points at `./`), so `claude plugin marketplace add erenthedeveloper0/form-and-force` and a local clone work the same way, and Claude Code discovers the skill at `skills/form-and-force/`. `tooling/package_skill.py` builds the standalone ZIP from the same folder, verifies it, and produces the same bytes every time.

**Verification.** Four kinds, kept apart ([testing](docs/development/testing.md)): deterministic checks run in CI on every pull request; browser checks run locally when Playwright is available; model evaluations run only when a person pays for them; human judgement is never automated and never reported as a test result.

**Presentation.** `brand/build.mjs` renders the identity from its sources; `site/build.py` renders a landing page (`site/landing.py`, from the skill's own sources) and the documentation under `docs/`, with the brand's tokens and fonts, into `dist/site/`, which the Pages workflow deploys on every push to `main`.

## Where to add things

| To add | Put it in | Guide |
|---|---|---|
| Method or knowledge the agent uses | `skills/form-and-force/references/`, routed from `SKILL.md` | [Extending](docs/development/extending.md#a-reference) |
| A component | The atlas, in its section | [Extending](docs/development/extending.md#an-atlas-entry) |
| A card | `deck.json` | [Extending](docs/development/extending.md#a-deck-card) |
| A tool | `skills/form-and-force/scripts/` | [Extending](docs/development/extending.md#a-tool) |
| A check on the repository | `tooling/validate_repository.py`, with a test that breaks a copy | [Contributing](CONTRIBUTING.md) |
| An eval case | `evals/<case>/` | [Extending](docs/development/extending.md#an-eval-case) |
| A documentation page | `docs/`, listed in `site/nav.json` | [Extending](docs/development/extending.md#a-documentation-page) |
| A source or a measurement | `research/`, recorded in the ledger | [Contributing](CONTRIBUTING.md#adding-or-updating-research) |
| A brand asset | `brand/build.mjs` | [Brand and site](docs/development/brand-and-site.md) |

## Knowledge map

Every Markdown file in the repository, by class. A test fails when a file belongs to none, so a new document is classified when it is added. The most specific row wins.

| Files | Class | Read by, and when |
|---|---|---|
| `skills/form-and-force/SKILL.md` | Runtime | The agent, always: the operating manual and router |
| `skills/form-and-force/references/*.md` | Runtime | The agent, at the stage `route.mjs` names, for every job of the scopes `routes.json` lists |
| `skills/form-and-force/references/creative-coding.md`, `skills/form-and-force/references/component-architecture.md`, `skills/form-and-force/references/kit.md`, `skills/form-and-force/references/imagery-sourcing.md`, `skills/form-and-force/references/craft-curriculum.md`, `skills/form-and-force/references/experience-flow.md`, `skills/form-and-force/references/concept.md`, `skills/form-and-force/references/flow.md` | Conditional | The agent, only when a need (`--needs`) or the mode adds them; `concept.md` and `flow.md` when the idea is explored first (`--explore`) |
| `skills/form-and-force/assets/*.md` | Workflow | The agent fills them in: the jury brief, the report |
| `skills/form-and-force/assets/motion-score.md`, `skills/form-and-force/assets/component-spec.md`, `skills/form-and-force/assets/page-plan.md`, `skills/form-and-force/assets/direction-brief.md`, `skills/form-and-force/assets/builder-rules.md` | Conditional | Filled in only for motion sequences, components, a media plan, dealt or explored directions, and pages built in parts |
| `README.md`, `docs/*.md`, `docs/guides/*.md`, `docs/reference/*.md` | User docs | People installing and using the skill; the site renders them |
| `docs/development/*.md`, `ARCHITECTURE.md`, `CONTRIBUTING.md`, `CONTRIBUTORS.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `SUPPORT.md`, `THIRD_PARTY_NOTICES.md`, `ROADMAP.md`, `.github/*.md`, `.github/ISSUE_TEMPLATE/*.md`, `brand/*.md`, `brand/guidelines/*.md` | Maintainer | Contributors and maintainers |
| `research/*.md` | Research | Maintainers checking why a rule says what it says; never loaded by the agent |
| `evals/*/*.md`, `evals/*/graders/*.md` | Evaluation | `claude plugin eval`, when a person pays for a run; never in CI |
| `examples/*/README.md`, `examples/*/.ff/*.md` | User docs | People who want to see a whole job: the site, and the records behind it |
| `CHANGELOG.md` | Archival | Anyone tracing what changed and when |

## Decisions

Short records of choices that shape the repository, so they are not re-litigated by accident.

- **One product, not a monorepo.** The skill is the only thing users install, and nothing here is imported by other code. A workspace of packages would add a package manager, a lock file and build steps without solving a problem.
- **Repository tooling in `tooling/`, not `scripts/`.** The skill has a `scripts/` folder by specification. A second `scripts/` at the root, in another language and for another audience, made every path ambiguous. Renamed in the release after 0.2.1.
- **Brand in `brand/`, not `assets/`.** `assets/` is the specification's name for the skill's templates. The brand is a domain of its own, with sources, guidelines and generated files.
- **Flat references, one atlas file.** Both are read by an agent with `grep` and section pointers. Folders would lengthen every pointer and split searches, for a grouping that documentation can show instead.
- **Documentation in Markdown, the site generated.** Every page reads on GitHub; the site adds navigation and search without becoming a second copy.
- **A small Markdown renderer instead of a site generator.** Keeps the "Python standard library only" rule for everything a contributor runs. It renders the Markdown this repository writes and fails loudly on anything it cannot resolve.
- **Provenance by hash for generated media.** The validator must reject third-party images without blocking original artwork; recording each rendered file's hash makes "this came from `build.mjs`" checkable.
- **Paid evaluations never in CI.** Every run is billed; the workflow validator rejects any workflow that would start one.
- **Routing as data.** Which reference a task reads, and before which stage, is a table (`routes.json`) printed by `route.mjs`, not prose in `SKILL.md`. A table can be checked for missing files, missing sections, unrouted references and contradictions, and it keeps `SKILL.md` an operating manual.
- **The jury's marks are numbers that encode words.** 0.2.0 removed a self-scored weighted total because the builder raised it. 0.3 brings points back on different terms: a band in words is the judgement and the points must sit inside it, every mark cites evidence, the builder cannot be the juror, the verdict is computed by a script that refuses one more lenient than the marks and marks that contradict the measured evidence ([research](research/DESIGN_INTELLIGENCE.md#the-scoring-tension)).
- **Measured structure, not measured taste.** The signature records how a page is organised (opening, media placement, section order), and the gate compares it with named stock pages. It never scores beauty, and a match is answerable with a reason.
- **Taste is written down, not scored.** The brief is a page of commitments with facts, and the check refuses what a rival could sign. A single taste number would be raised by whoever wants to finish, so each lens passes on its own, the builder's own marks are only a sealed prediction, and a round counts only when it is chosen blind over the best one so far ([research](research/TASTE_RESEARCH.md)).
- **Taste sets what the flow may spend.** The score is held to the ledger, the spending and the pacing of the taste brief, never the other way round.
- **The contract is read from the stage's code.** The first scored build told its builders about functions that did not exist. A list kept by hand would do so again.
- **The history steers and never bans.** It stays on the machine, holds hashes, ids and structure only, can be turned off, and only ever produces warnings.
- **Bounded distinctiveness.** 0.4 stops rewarding novelty for its own sake. A direction names what visitors expect and keeps what their task needs; each frame says where its device is spent, and the direction check fails a device worn over every section outside the Radical register. There is no novelty percentage: the register decides how much may be spent.
- **The jury weights what a visitor feels.** The second rubric moves weight from originality (20 to 5) to motion, imagery and components, because originality is how art direction, composition and specificity look when they come from the subject, and those already mark it. A record on the first rubric is refused with a pointer, not silently re-weighted.
- **Interactions are checked by doing them.** Reading code cannot tell whether a trigger fires after a route change or on the third open. `interaction_check.mjs` plays the inventory in a browser at every width, repeated, interrupted and reduced, and counts what the page attached, so a leak is a number rather than a suspicion.
- **Activation by a deterministic hook, not by the description alone.** Measured on 0.4.0, a matching description loaded the skill for none of twelve ordinary requests; a classifier that runs before the model starts loaded it for all twelve ([execution study](research/EXECUTION_STUDY.md)). The description stays, for installs without hooks.
- **Retrieval is lexical and small.** F.O.R.C.E. ranks a hand-curated catalogue with aliases, regular expressions and weighted overlaps, and returns at most three references. Embeddings, a vector store or a service would add dependencies and opacity for a catalogue of under two hundred entries that a person curates; the benchmark decides when that stops being enough.
- **Code to adapt, not descriptions to imagine.** The largest gap measured against Taste was that its first screen arrives composed as code while this skill's sketch was an empty body. Layouts are runnable pages whose declared opening is measured, so a layout cannot claim a structure it does not render. 0.5.0 seeded every sketch with one, and the sites came out as those layouts; since 0.5.1 they are references only, and a sketch that stands like one is refused.
- **The model proposes, the scripts refuse.** Tables made 0.5.0's choices concrete and also few: one brief over 40 seeds gave 4 type pairs and one kit part in every frame. The choices went back to the model, and the scripts kept what they are good at: questions that change, spread, constraints, contrast, licences, budgets and repeats. A step that fails three times is dealt, and the plan records it.
- **Weights move only by a person.** Feedback records verdicts and `review` proposes changes; a session never rewrites a weight or an entry, and the benchmark is rerun after a person does.
- **Lessons are earned.** Feedback between stages is capped at five observations; a lesson outlives its project only as a candidate, becomes a principle only when a second project or a person confirms it, expires when unconfirmed, and never leaves the machine. The store has a budget so the skill improves its decisions without growing its instructions.
