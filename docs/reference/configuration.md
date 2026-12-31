# Configuration

There is no configuration file. What the skill does is set by what you ask, by command-line options, and by a few environment variables.

## Environment variables

| Variable | Used by | Effect |
|---|---|---|
| `FF_ACTIVATE=off` | The prompt hook | Silences it. The skill is then loaded only from its description or by name |
| `FF_PLAYWRIGHT_DIR` | The tools that open a page | A folder where Playwright is installed. Looked in after the current project and before the skill's own cache |
| `FF_CHROMIUM_PATH` | The tools that open a page | The browser to use, instead of the one that would be found |
| `FF_GL=gpu` | `audit_page`, `motion_strip`, `interaction_check` and `contact_sheet`; on Linux every tool that opens a page | Draws WebGL on the graphics chip instead of in software. Much faster for heavy scenes; without it every machine draws the same picture. `look`, `library` and `kit check` already use the chip on macOS and Windows |
| `FF_LIBRARY` | `library.mjs` | Where reference pictures and your own references are kept, instead of `~/.form-and-force/library` |
| `XDG_CACHE_HOME` | `browser.mjs` | Moves the cache from `~/.cache` |

For this repository's tests, `FF_REQUIRE_NODE=1` makes tests that need Node fail instead of being skipped. CI sets it.

## What is written on your machine

| What | Where | Notes |
|---|---|---|
| Pictures of the page | `.ff/look/` in the project, or `--out` | `desktop.jpg`, `tablet.jpg`, `phone.jpg`, `scroll.jpg` |
| Search results for pictures and materials | `.ff/assets/` | Contact sheets and their data |
| Audits, filmstrips, interaction checks | `.ff/audit/`, `.ff/motion/`, `.ff/interactions/` where the project has a `.ff` folder, else in the system's temporary folder; or `--out` | |
| Reference pictures, and the references you add | `~/.form-and-force/library/` | Yours; never sent anywhere. What was read from Awwwards lies in `awwwards/` there |
| Films of the kit's parts, and the pictures of its answers | `~/.form-and-force/kit/` | Made by `kit.mjs look`, `for` and `find` from the kit's own pages. Safe to delete |
| The browser driver | `~/.cache/form-and-force/playwright/` | After `browser.mjs setup`. Safe to delete |

Add `.ff/` to the project's ignore file. Pictures you chose, kit parts and pages go where the project keeps such files.

## The question before a new site

Claude asks once whether you want a reference from Awwwards, an original direction, or neither ([References](../guides/references.md#a-reference-from-awwwards)). To answer it for good, write the answer where Claude reads your wishes, in the project's `CLAUDE.md` or in your own:

```text
For new sites: original direction. Do not ask about references.
```

## Network

No telemetry, and nothing about you or your project is sent anywhere. These requests are made, each by the tool you run:

| Tool | Asks | Sends |
|---|---|---|
| `assets` | Wikimedia Commons, WordPress Photo Directory, Openverse, Poly Haven, ambientCG, jsDelivr (icons) | The search words |
| `library look`, `film`, `compare` | The site you open | What a browser sends |
| `library awwwards` | awwwards.com, its public lists and the pages of the sites it prints; at most once a day each | The names of up to three of its own categories. Your words are compared on your machine |
| `kit look`, `check` | jsDelivr, for the libraries a part needs | What a browser sends |
| `draw place` | overpass-api.de | One point on the map |
| `browser setup` | npm, and Playwright's download server if a browser is missing | Nothing of yours |

Pages that use the kit load GSAP, Lenis or Three.js from jsDelivr in the visitor's browser, unless you serve your own copy ([kit.md](../../skills/form-and-force/references/kit.md)).

## Permissions

The skill sets no `allowed-tools`. Claude asks before running commands as your Claude Code settings require. To stop being asked for the skill's own scripts, allow `Bash(node *form-and-force*)` in your settings.
