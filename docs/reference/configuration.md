# Configuration

Form & Force has no configuration file. Its behaviour is set by the request you make, by command-line options, and by a few environment variables.

## Environment variables

### For the skill's tools

| Variable | Used by | Effect |
|---|---|---|
| `FF_PLAYWRIGHT_DIR` | The rendered tools, the brand renderer, the browser tests | A directory where Playwright is installed. Checked after the current project. Lets you keep Playwright out of the project you are working on |
| `FF_CHROMIUM_PATH` | The rendered tools | A Chromium or Chrome for Testing executable to use instead of Playwright's own. `audit_page.mjs --chromium` does the same for one run |
| `FF_HISTORY` | `deal.mjs`, `direction_check.mjs`, `uniqueness.mjs` | Where the dealer's history is kept, instead of `~/.form-and-force/history.json`. `--history <file>` does the same for one run |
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
| The project's working files | `.ff/` in your project, by convention: `frames/` for sketches, `direction.json` for the committed direction, `interactions.json` for the trigger inventory, `jury.json` for the jury's marks, `feedback.json` for the checkpoints between stages and `lessons.json` for this client's preferences | Add `.ff/` to your ignore file |
| Sketch boards | `<tmp>/ff-board/<time>/` unless `--out` | `board.jpg`, `board.json` |
| Page audits | `<tmp>/ff-audit/<slug>-<time>/` unless `--out` | `first.jpg`, `flatplan.jpg`, `sheet.jpg`, `report.json` |
| Filmstrips | `<tmp>/ff-motion/<slug>-<time>/` unless `--out` | `strip.jpg`, `motion.json` |
| Interaction checks | `<tmp>/ff-interactions/<slug>-<time>/` unless `--out` | `interactions.json` |

`<tmp>` is your system's temporary directory. Nothing is sent anywhere: the tools make no network requests of their own, and the rendered tools load only the pages you name.

### The dealer's history

The history is how consecutive projects stop resembling each other. For each hand it stores the card ids dealt; for each direction you record, the one-line device, the narrative card, the typeface names, palette words, motion character and the structure the direction declared; and, when `uniqueness.mjs --remember` runs, the structure of the built page: the kind of opening, the order of section kinds and the lead medium. It stores no page text, no screenshots and no path: entries are keyed by a hash of the project path, never the path itself.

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
