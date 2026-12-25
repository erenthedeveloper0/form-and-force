# Configuration

Form & Force has no configuration file. Its behaviour is set by the request you make, by command-line options, and by a few environment variables. Six budgets can be changed for one project, with `start.mjs --limits` or in `.ff/request.json` ([limits](../development/limits.md#adjustable-for-one-job)).

## Environment variables

### For the skill's tools

| Variable | Used by | Effect |
|---|---|---|
| `FF_PLAYWRIGHT_DIR` | The rendered tools, the brand renderer, the browser tests | A directory where Playwright is installed. Checked after the current project and before the skill's own cache (`~/.cache/form-and-force/playwright`, which `browser.mjs setup` fills). Lets you keep Playwright out of the project you are working on |
| `XDG_CACHE_HOME` | `browser.mjs`, `force.mjs` | Moves the skill's cache (the Playwright driver and F.O.R.C.E.'s catalogue index) from `~/.cache` |
| `FF_ACTIVATE=off` | `activate.mjs` (the prompt hook) | Silences the hook: prompts are no longer classified and the skill is loaded only from its description or by name |
| `FF_GATE=off` | `gate.mjs` (the stop hook) | Disables the finish gate in every project. `node gate.mjs --done "<the user's words>"` disarms it in one |
| `FF_EVIDENCE` | Every tool that records evidence | Writes the evidence log to this file, even outside a build. Without it, evidence is written only where `.ff/` exists |
| `FF_CHROMIUM_PATH` | The rendered tools | A Chromium or Chrome for Testing executable to use instead of Playwright's own. `audit_page.mjs --chromium` does the same for one run |
| `FF_GL=gpu` | The rendered tools | Draws WebGL on this computer's graphics chip instead of in software. Films of a heavy scene take a fraction of the time (13 s against 40 in one case, on an Apple M5). Without it, every machine draws the same picture |
| `FF_HISTORY` | `deal.mjs`, `direction_check.mjs`, `uniqueness.mjs`, `start.mjs`, `force.mjs` | Where the dealer's history is kept, instead of `~/.form-and-force/history.json`. `--history <file>` does the same for one run. F.O.R.C.E.'s log of retrieved ids and verdicts (`force-log.json`) is kept beside it |
| `FF_LESSONS` | `feedback.mjs` | Where the lessons store is kept, instead of `~/.form-and-force/lessons.json`. `--lessons <file>` does the same for one run |

### For this repository's checks

| Variable | Used by | Effect |
|---|---|---|
| `FF_REQUIRE_NODE=1` | The test suite | Fail, instead of skipping, the tests that need Node. CI sets it |
| `FF_UPDATE_FACTS=1` | `tests/test_rendered_tools.py` | Rewrite the recorded design facts in `tests/fixtures/facts/` after a deliberate change to what `design_facts.mjs` measures |

## What the skill writes on your machine

| What | Where | Notes |
|---|---|---|
| The dealer's history | `~/.form-and-force/history.json` | See below |
| The lessons store | `~/.form-and-force/lessons.json` | See below |
| The project's working files | `.ff/` in your project: `request.json` (the brief as it was read), `direction.json` (the facts), `brief.json` (the creative brief), `benchmark.json`, `copy.json` (the words and screens), `kit.json` (what each section asked of the kit, took and turned down) and `kit-look.jpg`, `plan.json`; with `--explore` or `--deal` the ideas or frames and `sketches/`; `gate.json` (the finish gate's state), `evidence.json` and `evidence/` (what the rendered tools ran and found), `force.json` (references retrieved and their verdicts) and `force-cache/`, `assets/` (image search candidates and contact sheets), `interactions.json` for the trigger inventory, `jury.json` for the jury's marks, `feedback.json` for the checkpoints between stages and `lessons.json` for this client's preferences | Add `.ff/` to your ignore file |
| The skill's cache | `~/.cache/form-and-force/` (or under `$XDG_CACHE_HOME`): `playwright/` after `browser.mjs setup`, `force/` for F.O.R.C.E.'s catalogue index, keyed by the catalogue's content hash | Safe to delete |
| Sketch boards | `.ff/evidence/board/<time>/` inside a build, else `<tmp>/ff-board/<time>/`, unless `--out` | `board.jpg`, `board.json` |
| Page audits | `.ff/evidence/audit/…` inside a build, else `<tmp>/ff-audit/<slug>-<time>/`, unless `--out` | `first.jpg`, `flatplan.jpg`, `sheet.jpg`, `report.json` |
| Filmstrips | `.ff/evidence/motion/…` inside a build, else `<tmp>/ff-motion/<slug>-<time>/`, unless `--out` | `strip.jpg`, `motion.json` |
| Interaction checks | `.ff/evidence/interactions/…` inside a build, else `<tmp>/ff-interactions/<slug>-<time>/`, unless `--out` | `interactions.json` |

`<tmp>` is your system's temporary directory. Nothing about you or your project is sent anywhere. The only network requests are the ones a tool names: `assets.mjs` sends its search words to Openverse and Wikimedia Commons, or for a material to Poly Haven and ambientCG, and downloads what you choose; `browser.mjs setup` runs npm once; and the pages the kit runs in load GSAP and, when asked, Lenis from jsDelivr in the browser. The rendered tools load only the pages you name.

### The dealer's history

The history is how consecutive projects stop resembling each other. For each hand it stores the card ids dealt; for each direction you record or choose, its idea in one line, the narrative card, the typeface names, palette words, motion character and the structure the direction declared; and, when `uniqueness.mjs --remember` runs, the structure of the built page: the kind of opening, the order of section kinds and the lead medium. It stores no page text, no screenshots and no path: entries are keyed by a hash of the project path, never the path itself.

The history only warns. `direction_check.mjs` and `uniqueness.mjs` name a direction or a page that repeats a recent one, so the repetition can be chosen on purpose; nothing is ever refused because of it.

- Turn it off for one command with `--no-history`.
- Move it with `FF_HISTORY` or `--history <file>`.
- See what it holds with `node scripts/deal.mjs recent`.
- Delete the file to forget everything. The next hand is dealt as if no project came before.

### The lessons store

The lessons store is how the method gets better at deciding without getting longer. `feedback.mjs learn` writes one sentence and the evidence that showed it, in one of four classes: general (design), component, motion or technical (verified engineering). A fifth class, project, is for one client's preferences and never leaves the project's `.ff/lessons.json`.

- A lesson starts as a candidate. It becomes a principle when a second project confirms it, or when a person does (`--confirmed`). Only principles are recalled by default.
- Lessons whose words are 60% alike merge into one, counting the projects that saw it.
- A general lesson containing a URL, an email address or a file path is refused. Projects are identified by a hash of their folder, as in the history.
- The store holds at most 40 principles, 60 candidates and 20 retired lessons. A candidate nobody confirmed for 180 days is dropped; a principle not seen for 540 days is retired. `feedback.mjs retire <id> --reason "…"` retires one that proved wrong.
- Turn it off with `--no-history`, move it with `FF_LESSONS` or `--lessons <file>`, read it with `node scripts/feedback.mjs lessons --all`, and delete the file to forget everything.

## The skill's own settings

`SKILL.md`'s frontmatter uses only the portable Agent Skills fields (`name`, `description`, `license`, `compatibility`, `metadata`), so the same folder works as a Claude Code plugin skill, a personal or project skill, and an upload to claude.ai or the Skills API. It sets no `allowed-tools`: the agent asks for permission to run commands as your Claude Code settings require.
