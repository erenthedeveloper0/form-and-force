# Architecture

How the Form & Force repository is organised, why, and how its parts depend on each other. For what happens in a session, see [how it works](docs/how-it-works.md); for why it is built this way and what was removed, [decisions](docs/development/decisions.md).

## The product in one paragraph

Form & Force is a skill: a folder an agent loads, with a short text, references it opens when a question comes up, an index of screens worth looking at and of movements worth understanding, a small kit of code and a set of command-line tools. Everything else in this repository exists to justify that folder (research), to show whether it works (tests, evaluations, examples), to deliver it (plugin manifests and packaging), to explain it (documentation and the site) or to present it (the brand).

## The parts

```text
                    ┌──────────────────────────── the skill (ships) ────────────────────────────┐
                    │  skills/form-and-force/                                                   │
                    │    SKILL.md ............ the method and where everything is; always read  │
                    │    references/ ......... knowledge; one file at a time, when it is needed │
                    │    library/ ............ reference screens and movements, in words       │
                    │    scripts/ ............ tools: look, find, get, draw, check              │
                    │    assets/kit/ ......... hard parts that already work                     │
                    └───────────────────────────────────────────────────────────────────────────┘
        evidence ▲              ▲ verification            ▲ delivery              ▲ explanation & identity
   research/     │   tests/  evals/  examples/     .claude-plugin/ hooks/   docs/  site/  brand/
                 └──────────────── tooling/ : the maintainer's workshop (Python, standard library) ─────┘
```

| Domain | Directory | Responsibility | Ships to users |
|---|---|---|---|
| **The skill** | `skills/form-and-force/` | The method, the knowledge, the library, the kit and the tools | Yes: in the plugin and the ZIP |
| **Delivery** | `.claude-plugin/`, `hooks/` | The plugin manifest, the one-plugin marketplace, the listing icon, and the one hook that loads the skill | Yes: in the plugin (the ZIP has no hook) |
| **Evidence** | `research/` | Sources, measurements and reasoning, including those of earlier versions | No |
| **Verification** | `tests/`, `evals/` | Free tests; the published comparison with Claude alone; paid, opt-in evaluations | No |
| **Examples** | `examples/` | Pages made with the skill: one as a paid session left it, the others by hand while a version was developed. Each says which it is. `0.9.0/` stands by itself. The skill knows none of them, and a test keeps it so | No |
| **Documentation** | `docs/`, root `*.md` | Guides, references and development documents, readable on GitHub | No |
| **Site** | `site/` | Builds the documentation website from the Markdown | No (published to GitHub Pages on every push to `main`) |
| **Identity** | `brand/` | Sources, guidelines, generated assets | No |
| **Workshop** | `tooling/` | Validation, packaging, the release check, evaluation, link audit, documentation sync | No |

### Inside the skill

The layout follows the [Agent Skills specification](https://agentskills.io/specification), so the folder works unchanged as a plugin skill, a personal skill and an upload.

What each part costs in a session decided its shape:

| Layer | Cost | Holds |
|---|---|---|
| The description, in the front matter | A hundred words, in every session | When to load the skill |
| `SKILL.md` | Just under 2,000 words, whenever it is loaded | The method, what is held throughout, two tables that say where everything is |
| `references/*.md` | One file, when its question comes up | Direction, library, material, craft, motion, critique, the habits of generated pages, the floor; and the engineering files |
| `library/index.json`, `library/moves.json` | Nothing until searched; a few hundred tokens per search | Each screen by role, what is there, what it teaches, tags. Each movement by what one sees, why it works and when not |
| Pictures | About a thousand tokens each, when one is opened | Screens and films of live sites taken on the user's machine, kit parts in motion, and the page being built |
| `assets/kit/` | Nothing until `kit.mjs show` or `add` | Code |

- **The references are flat.** Every file is one link from `SKILL.md`. The component atlas is one file because it is searched by heading, one entry at a time.
- **The library holds words, not pictures.** The pictures show other people's work, so they stay out of the repository and the package. `library.mjs look` photographs the live site into `~/.form-and-force/library`. A capture a user adds is described there too, so a private library grows beside the shipped one.
- **The tools are optional and independent.** None reads another's state, writes a plan or blocks a session. Each prints its usage with `--help` and exits with 0, 1 or 2. Shared modules hold what several need: `browser.mjs` (finding and starting a browser), `capture.mjs` (photographing a page as a visitor scrolls it, and measuring in the pixels what the code cannot tell), `film.mjs` (a page or a part moving, as a sheet of pictures), `joins.mjs` (what happens between the sections), `details.mjs` (what is nearly right), `awwwards.mjs` (reading that site's public lists), `page_probes.mjs` and `text_probes.mjs` (what a page's script-readable faults are), `input.mjs` (refusing a wrong option in one sentence).
- **The kit is code to take, not a style to follow.** `catalog.json` describes every entry: what it does, what it is not for, the everyday words for it, what it stands for and is about, how loud it is, whether it goes through the whole site, which neighbour is better when, its files, its needs, its origin. What left the kit keeps a line there that says what to do instead. `kinds` says how far each kind has come: a checked part, a complete section, or an experiment. `kit.mjs look` shows a part moving before anybody decides about it. A part mounts by a `data-ff` attribute through one loader, or is a page to read. An experiment (`ideas/`) is one file for one idea: it is found and shown, and never installed. Its pictures are drawn for its own pages, and no command copies them into a project.

## Two roles

The same agent may work on this repository and with the skill it ships. The two jobs need opposite manners, so they are written down in different places.

| | Working on Form & Force | Making a site with it |
|---|---|---|
| Who it serves | The skill's users, who are not in the room | The person who asked, and their visitors |
| A proposal | Is weighed, also when it is the maintainer's: does it make a better page than Claude makes alone, what does it cost every session, is there a smaller way? Disagreement is said, with reasons, and the better design is built | Is the brief. What the person has decided is carried out as well as it can be; a doubt is said once |
| Where it is written | This repository: here, [Contributing](CONTRIBUTING.md), [Extending](docs/development/extending.md) | The skill: `SKILL.md` and its references |
| Measure | Evidence: a test, a measurement, a blind comparison | The page, seen |

Nothing about developing the skill goes into the skill. A user's session must never pay for the project's own concerns, and never be argued with on their account.

## Dependencies

Dependencies run one way: toward the skill, never out of it.

```text
skills/form-and-force  ◄── tooling/ (validates and packages it; builds pages with and without it)
        ▲  ▲  ▲        ◄── tests/  (runs its tools; checks its documents)
        │  │  │        ◄── evals/  (`claude plugin eval` loads it as a plugin)
        │  │  └──────────── site/   (renders its Markdown as pages)
        │  └─────────────── brand/build.mjs (reuses scripts/browser.mjs to render rasters)
        └────────────────── docs/   (explain it; tables and counts are generated from it)
brand/ ◄── site/ (tokens, fonts, logo, icons, backgrounds)     brand/ ◄── README, .claude-plugin/icon.png
```

- **The skill depends on nothing in the repository.** It must run from a copied folder. A test also checks that it contains no brand colours or typefaces: the product's identity must never become a style it imposes.
- **The brand depends on the skill only for `browser.mjs`**, so the project has one way of finding a browser.
- **The site depends on the brand**, not the other way round, so a colour changes in one place.

### Languages and runtime dependencies

| Part | Language | Dependencies | Why |
|---|---|---|---|
| The skill's tools | JavaScript (Node 18+, ES modules) | Node built-ins; Playwright for those that open a page, found at run time or installed into a user cache by `browser.mjs setup` | Users install a folder, not a package. Agents already have Node |
| The kit | JavaScript and CSS for the browser | GSAP or Three.js for the parts that need them, loaded from a CDN at a fixed version or from the project | A page takes only what its parts need |
| Repository tooling, tests, site builder | Python 3.11+ | Standard library only | A contributor needs only Python to run every required check |
| Brand renderer | JavaScript (Node) | Playwright, through `browser.mjs` | Rasters are rendered by a real browser from SVG and HTML |
| Brand type preparation | Python | fontTools, brotli, uharfbuzz in a virtual environment | Run rarely, by a maintainer; its outputs are committed |

There is no package manager, lock file or build step. That is deliberate: nothing here is a library that other code imports.

## Sources of truth

Every fact that appears in more than one place has one owner, and a check that catches drift.

| Fact | Owner | Consumers | Drift is caught by |
|---|---|---|---|
| Version | `.claude-plugin/plugin.json` | `SKILL.md` metadata, `pyproject.toml`, `CHANGELOG.md`, the site header | `validate_repository.py` |
| The reference screens | `library/index.json` | `library.mjs`, [the library reference](docs/reference/library.md), the counts in the README | `sync_docs.py --check`, `test_reference_library.py` |
| The movements | `library/moves.json` | `library.mjs moves`, the count in the docs | `test_reference_library.py` |
| The kit | `scripts/catalog.json` | `kit.mjs`, [the kit reference](docs/reference/kit.md), the notices of ported parts | `kit.mjs check`, `test_kit.py`, `sync_docs.py --check` |
| The component atlas | `references/component-atlas.md` | Its own index, the [atlas reference](docs/reference/component-atlas.md) | `test_references.py`, `sync_docs.py --check` |
| The tools' interfaces | Each tool's header comment (its `--help`) | `SKILL.md`, [the tools reference](docs/reference/tools.md) | `test_skill_scripts.py` |
| How many of each thing there are | The files themselves | `<span data-count>` in the README and the docs | `sync_docs.py --check` |
| The comparison with Claude alone | `evals/side-by-side/results.json` | [Evaluation](docs/development/evaluation.md), the landing page | `test_side_by_side.py` |
| What counts as design work | `activate.mjs` | The `UserPromptSubmit` hook | `test_activation.py` |
| Colours and typefaces of the project | `brand/source/tokens.json` | Brand files, the site's CSS | `test_brand.py` |
| The mark and wordmark | `brand/source/mark.json`, `wordmark.json` | Every logo, icon and composition | `node brand/build.mjs --check` |
| Media provenance | `brand/manifest.json`, `ALLOWED_MEDIA` | The validator | `validate_repository.py` |
| Site navigation | `site/nav.json` | The site's sidebar, URLs, pager | `site/build.py` |

## How things flow

**Before the first file.** `hooks/hooks.json` runs `activate.mjs` on every prompt. When the prompt is design work it adds one instruction to load the skill, and otherwise prints nothing. It is the only hook: nothing runs when a session stops.

**At work.** The agent reads `SKILL.md`, opens references as questions come up, and runs tools from `${CLAUDE_SKILL_DIR}/scripts`. `look.mjs` writes its pictures to `.ff/look` in the project; what else is written where is in [configuration](docs/reference/configuration.md). Nothing leaves the machine except the requests a tool names: search words to open image collections, the address of a site to photograph, a driver or a library from its CDN.

**Delivery.** The repository root is both a plugin and a one-plugin marketplace, so `claude plugin marketplace add erenthedeveloper0/form-and-force` and a local clone work the same way. `tooling/package_skill.py` builds the standalone ZIP from the same folder, verifies it, and produces the same bytes every time.

**Verification.** Four kinds, kept apart ([testing](docs/development/testing.md)): deterministic checks run in CI on every pull request; browser checks run when Playwright is available; paid sessions run only when a person pays for them; human judgement is never automated and never reported as a test result.

**Presentation.** `brand/build.mjs` renders the identity from its sources. `site/build.py` renders a landing page (`site/landing.py`, from the skill's own sources, with seven small websites made of the kit in `site/worlds/`) and the documentation, each page headed by a part of the kit (`site/heads.py`), into `dist/site/`, which the Pages workflow deploys on every push to `main`.

## Where to add things

| To add | Put it in | Guide |
|---|---|---|
| A reference screen | `library/index.json`, by `library.mjs add` and `describe` | [Extending](docs/development/extending.md) |
| A movement | `library/moves.json`, after `library.mjs film` | [Extending](docs/development/extending.md) |
| Knowledge the agent uses | `references/`, linked from `SKILL.md` | [Extending](docs/development/extending.md) |
| A kit part | `assets/kit/` and `catalog.json` | [Extending](docs/development/extending.md) |
| A tool | `scripts/` | [Extending](docs/development/extending.md) |
| A brief for the comparison | `evals/side-by-side/briefs.json` | [Evaluation](docs/development/evaluation.md) |
| A check on the repository | `tooling/validate_repository.py`, with a test that breaks a copy | [Contributing](CONTRIBUTING.md) |
| A documentation page | `docs/`, listed in `site/nav.json` | [Extending](docs/development/extending.md) |
| A source or a measurement | `research/` | [Research](research/README.md) |
| A brand asset | `brand/build.mjs` | [Brand and site](docs/development/brand-and-site.md) |

Before adding anything to the skill, ask what it costs in a session that does not need it, and whether Claude does it well without being told. Most ideas for a new rule fail the second question.
