# Tools

The skill ships twelve command-line tools, three shared modules and two data tables in [`skills/form-and-force/scripts/`](../../skills/form-and-force/scripts/). They are Node ES modules with no dependencies beyond Node's built-ins, plus Playwright for the four rendered tools, which is resolved at run time and never installed by the tools themselves.

Inside an agent session the skill calls them as `node "${CLAUDE_SKILL_DIR}/scripts/<tool>.mjs"`. From a clone of this repository, use `node skills/form-and-force/scripts/<tool>.mjs`. The examples below use `scripts/` for short.

## Shared behaviour

| | |
|---|---|
| **Runtime** | Node 18 or newer |
| **Help** | Every tool prints its usage with `--help` or `-h` and exits 0, without opening a browser or writing anything |
| **Exit codes** | 0 success; 1 a failure the tool exists to report (a C finding under `--strict`, a trigger that could not be reached, a direction or a page that fails its check, a verdict other than ship); 2 a usage error, a missing input, a missing browser, incomplete coverage under `--strict`, or an invalid jury record; 3 blocked (`uniqueness` and `jury_score`, when there is no rendered evidence to judge) |
| **Network** | None of their own. The rendered tools load only the URLs and files you pass |
| **Secrets** | No tool opens `.env` or credential files. `inspect_repo` lists that they exist; `slop_scan` reports a secret by file and line, never its value |
| **Output** | Text for people by default; `--json` for machines where noted. Rendered output goes to the system's temporary directory unless `--out` is given |
| **Playwright** | Resolved from the current project first, then from `FF_PLAYWRIGHT_DIR`. `FF_CHROMIUM_PATH` can point at an existing browser. See [configuration](configuration.md) |

| Tool | Needs a browser | Stage |
|---|---|---|
| [`route`](#route) | No | Size |
| [`inspect_repo`](#inspect_repo) | No | Read |
| [`slop_scan`](#slop_scan) | No | Read, floor |
| [`deal`](#deal) | No | Direct |
| [`direction_check`](#direction_check) | No | Direct |
| [`motion_tokens`](#motion_tokens) | No | Derive |
| [`sketch_board`](#sketch_board) | Yes | Direct |
| [`audit_page`](#audit_page) | Yes | Read, floor, jury |
| [`uniqueness`](#uniqueness) | No (reads the audit's or the board's output) | Floor, jury |
| [`motion_strip`](#motion_strip) | Yes | Jury |
| [`jury_score`](#jury_score) | No | Jury |
| [`contact_sheet`](#contact_sheet) | Yes | Jury |

## route

The reading route for one task: which references to read, which sections, before which stage, and why. The table is `routes.json`.

```bash
node scripts/route.mjs --scope S|M|L|XL|review --mode <id> [--needs motion,webgl,scroll,component,forms,type,imagery] [--json]
node scripts/route.mjs modes      # the mode ids, with their project-modes.md sections
node scripts/route.mjs check      # validate routes.json against the references
```

The route lists, by stage, every reference that every job of that scope reads, what the project's mode adds and skips, and what each need adds. `check` fails (exit 1) when a routed file does not exist, a section it names does not exist, a reference or template is routed nowhere, a mode section has no route, a mode both adds and skips a file, or an entry has no stage, reason or scopes. Exit 0, or 2 on an unknown scope, mode or need.

## inspect_repo

A read-only inventory of a frontend repository before any change: framework, package manager, TypeScript, styling, component, motion, 3D, data-visualisation, state and form libraries, routes, components, tokens (custom properties, reduced-motion references, dark mode), fonts, assets, scripts, test and lint tooling, configuration and git state, with notes on what to preserve.

```bash
node scripts/inspect_repo.mjs [dir] [--json]
```

| Argument | |
|---|---|
| `dir` | The project root. Default: the current directory |
| `--json` | Print the inventory as JSON |

Exit 0, or 2 when `dir` is not a directory.

## slop_scan

A static scan of source files and server-rendered templates for **C** failures (dead links, handlers that do nothing, fake progress, placeholder copy and media, images without alt text, clickable elements that are not controls, positive `tabindex`, blocked zoom, unmuted autoplay, GSAP without cleanup, secrets in client code), **B** combined sameness (many defaults at once), and **A** review triggers (default patterns that need a reason). Findings are prompts for judgement, not verdicts; an A trigger is fine when the direction justifies it.

```bash
node scripts/slop_scan.mjs [dir] [--json] [--max <n>] [--strict] [--direction .ff/direction.json]
```

| Argument | |
|---|---|
| `dir` | The project root. Default: the current directory. `node_modules`, build output and caches are skipped |
| `--json` | Print the findings, the summary and the `coverage` object as JSON, with `justified` and `refusedJustifications` |
| `--max <n>` | Examples shown per rule (default 5) |
| `--strict` | For CI and hand-over: exit 1 on any C finding; exit 2 when there is none but template files were not read |
| `--direction <file>` | The direction file. An A trigger whose id is a key of its `justified` object is reported as justified, with the reason, and no longer counts toward combined sameness. A C finding cannot be justified, and is reported as such |

Besides line patterns, some triggers read how a file's parts sit together: `icon-card-grid` (three or more icon, heading and paragraph blocks, or `{ icon, title, description }` items), `stock-cta-pair` (a start verb beside a soft second action), `fragment-headline` (a headline of clipped fragments), `empty-demo` (an empty frame labelled as the product). `checker-gaming` is a C failure: code that asks whether the browser is automated.

It reads JavaScript and TypeScript (including JSX and TSX), Vue, Svelte, Astro, HTML, CSS, Sass, Less and MDX, and, as markup, Blade, ERB, EJS, Twig, Nunjucks, Jinja, Handlebars, Mustache and Liquid. Templates it has no rules for (Pug, Haml, Slim, Razor, JSP, PHTML, HEEx, Go HTML) are counted and listed. Every run states its coverage: `complete`, `partial`, `incomplete` or `empty` ([floor.md §11](../../skills/form-and-force/references/floor.md#11-running-the-scan)). A repository's own `README.md`, `SECURITY.md` and similar Markdown documents are left out; a page named `security.tsx` is scanned.

Exit 0 (without `--strict`, always, unless `dir` is not a directory: 2).

## deal

Deals a creative hand from the deck: for each key frame, one lens, one structure, one narrative and one lead medium, never two from one family in a hand, away from recent hands, and limited to the material the project has. It remembers what recent projects committed to.

```bash
node scripts/deal.mjs hand --register quiet|composed|expressive|radical [--frames 3] [--has photo,ui,data,object,video|none] [--seed <text>] [--json]
node scripts/deal.mjs swap --frame <n> --part lens|structure|narrative|medium --reason "<why it cannot apply>"
node scripts/deal.mjs record --device "<the device in one line>" [--frame <n>] [--direction .ff/direction.json] [--type "Family A, Family B"] [--palette "<words or values>"] [--motion "<character>"]
node scripts/deal.mjs recent [--json]
node scripts/deal.mjs deck [registers|lenses|structures|narratives|media] [--json]
```

Narratives are drawn last from the same random stream, so a seed from before narratives existed deals the same lenses, structures and media as it did. A hand dealt before narratives existed cannot have its narrative swapped; deal a new one.

| Command | Does |
|---|---|
| `hand` | Deals the frames, prints the register's demands (bold, the least it must do, timid, overwrought) and what recent projects committed to. `--seed` makes a deal repeatable |
| `swap` | Replaces one card of one frame, once per frame, with a reason of at least 12 characters. "I prefer another" is refused |
| `record` | Records the committed direction so later hands steer away from it. With `--direction`, the chosen frame's declared structure (its signature) and its cards are recorded from the direction file, and a difference from the dealt frame is reported |
| `recent` | What recent projects committed to: devices, structures, typefaces, palettes, motion |
| `deck` | Prints the deck, or one part of it ([the deck](deck.md)) |

Every command accepts `--history <file>` and `--no-history`. The history is `~/.form-and-force/history.json` unless `FF_HISTORY` or `--history` says otherwise ([configuration](configuration.md#the-dealers-history)). In `deck.json`, the history and `--json` output a structure is stored under the key `archetype`; `--part archetype` and `deck archetypes` are accepted as older spellings.

Exit 0, or 2 on a usage error (a missing register, a weak reason, a second swap on one frame).

## direction_check

Checks a direction before anything is sketched: the subject model, the twin, and each frame in words and as a declared structure.

```bash
node scripts/direction_check.mjs [.ff/direction.json] [--scope S|M|L|XL] [--json] [--history <file> | --no-history]
node scripts/direction_check.mjs template      # a blank direction file
```

| Checks | Fails when |
|---|---|
| The subject | Too few facts with status `fact` for the scope (8 for M, 15 for L and XL), from too few kinds of source (4, 6); a status other than fact, assumption or unknown; no truth inventory |
| The twin | Not written in five lines; no declared structure |
| Each frame | A card that is not in the deck; no narrative at L or XL; a medium needing material the project lacks; no position; a device not written as "fact, therefore rule", made of mood words, citing no fact, or citing only assumptions and unknowns; no first-order answer; a thumbnail answer that is a colour or a typeface; a device shaping fewer than four aspects; nothing forbidden; no focal point or hierarchy; a declared structure that is invalid, too short at L or XL, led by a medium the dealt medium cannot produce, or as close as 0.7 to the twin's |
| The hand | Two frames sharing a lens, structure or narrative family; two declared structures as close as 0.75 (0.6 warns) |
| The choice | A chosen label that is not a frame; a board that measured two frames as one composition; a justification under 20 characters |

A frame organised like one recorded for another project (0.8 or more) is a warning, never a failure. Exit 0 PASS, 1 FAIL, 2 a usage error or an unreadable file.

## motion_tokens

Derives a project's motion tokens from one decision about character, so that every duration, curve, spring, travel distance and stagger comes from the same source.

```bash
node scripts/motion_tokens.mjs --action dab|flick|glide|float|punch|slash|press|wring [--flow bound|free]
node scripts/motion_tokens.mjs --weight <0-1> --time <0-1> --space <0-1> --flow <0-1>
node scripts/motion_tokens.mjs list
```

| Argument | |
|---|---|
| `--action` | One of the eight effort actions ([motion](../guides/motion.md#character-and-generated-tokens)) |
| `--flow` | `bound` (contained, never overshoots; default) or `free` (released, with follow-through), or a number |
| `--weight --time --space --flow` | The four factors set directly, each 0 to 1 |
| `list` | The eight actions and what each feels like |
| `--json` | The tokens as JSON |
| `--prefix <name>` | A prefix for the CSS custom properties |

It prints CSS custom properties for durations by job, enter, move and exit curves, a spring as a CSS `linear()` curve and as library settings, travel distances, a stagger, a reduced-motion block, and what is out of character. Exit 0, or 2 on an unknown action or an out-of-range factor (and when run with no arguments).

## sketch_board

Renders key frames side by side, wide and narrow, with a blurred greyscale thumbnail of each, and measures whether they differ in structure or only in content: by pixels (the layout of the first screen) and by structure (each frame's signature, compared field by field).

```bash
node scripts/sketch_board.mjs <a.html> <b.html> [c.html …] [options]
```

| Option | |
|---|---|
| `--out <dir>` | Output directory. Default: `<tmp>/ff-board/<time>` |
| `--viewports <list>` | Comma-separated `WxH`. Default `1440x900,390x844` |
| `--labels <list>` | Column labels. Default `A,B,C,D` |
| `--wait <ms>` | Settle time after load. Default 900 |
| `--scroll` | Also shoot each frame's second screen |
| `--json` | Print the measurements as JSON |

Writes `board.jpg` and `board.json`, which keeps each frame's signature and the facts it was computed from, and for each pair `layoutSimilarity`, `structureSimilarity`, `tooClose` (the same composition with different content) and `sameStructure` (the same organisation in new clothes). Takes one to six frames, as local files or URLs; pass the current page's URL first for a before-and-after board. Exit 0, or 2 on a usage error, a missing file or a missing browser.

## audit_page

A rendered audit with two kinds of evidence from one run: what a jury would see, and what an auditor checks.

```bash
node scripts/audit_page.mjs <url|file> [more urls or /routes] [options]
```

| Option | |
|---|---|
| `--out <dir>` | Output directory. Default: `<tmp>/ff-audit/<slug>-<time>`; one subdirectory per URL when several are given |
| `--viewports <list>` | Comma-separated `WxH`, or a preset: `jury` (1440x900, 1280x800, 1024x768, 768x1024, 390x844, the widths L and XL juries need) or `quick` (390x844, 1440x900, the default) |
| `--scroll-shots <n>` | Screenshots while wheel-scrolling, per viewport. Default 4 |
| `--plan-tiles <n>` | Screens sampled for the flatplan and pacing facts. Default 14; 0 skips the design facts |
| `--wait <ms>` | Settle time after load. Default 2500 |
| `--focus-steps <n>` | Tab presses inspected at the widest viewport. Default 30 |
| `--full-page` | Also capture a full-page screenshot per viewport |
| `--no-reduced` | Skip the `prefers-reduced-motion` comparison |
| `--chromium <path>` | Browser executable (or `FF_CHROMIUM_PATH`) |
| `--json` | Print the full report as JSON |

A path starting with `/` after an `http(s)` URL is a route on the same origin. Writes `first.jpg` (the first screen at each width, with a blurred copy), `flatplan.jpg` (every screen in order), `sheet.jpg` (the scroll and responsive contact sheet) and `report.json`: console errors, overflow (the outermost offending elements, each with how far it runs past the edge, leaving out anything inside a container that clips or scrolls sideways), broken images, font faces that failed to load and the roles left on a fallback face, focus visibility, target size, landmarks, headings, the reduced-motion response, LCP and CLS from one lab run, libraries detected, design facts with the page's structural signature, and the questions they raise. It waits for fonts before measuring. Exit 0, or 2 on a usage error (including an unknown option or viewport preset) or a missing browser.

## uniqueness

The uniqueness gate: is the page organised as this subject, or as its category? It reads what `audit_page` measured (`report.json`) or what `sketch_board` measured (`board.json`) and recomputes the structural signature from those facts.

```bash
node scripts/uniqueness.mjs <report.json|board.json> [--direction .ff/direction.json] [--mode <id>] [--register <register>]
                            [--against <other report.json> …] [--history <file> | --no-history] [--remember] [--json]
```

| Check | FAIL when | Otherwise |
|---|---|---|
| `template` | The page matches 85% of a stock page's features for the mode, in Composed, Expressive or Radical, unless justified in the direction file | WARN at 70%, or at 85% in Quiet; JUSTIFIED with the reason |
| `direction` | The opening is a different kind from the one the chosen frame declared | WARN when the lead medium or section order drifted |
| `reach` | 75% or more of the sections after the opening are stock kinds, in Expressive or Radical | WARN at 60% |
| `history` | Never | WARN when a project recorded in the history is organised alike (0.8 or more) |
| `against` | Never | WARN when a page passed with `--against` is organised alike (0.85 or more) |
| On a board: `frames X/Y` | Two frames' signatures are 0.8 alike | WARN at 0.65; a frame that measures as a stock page warns |

It then prints the ten uniqueness questions, with a measured answer where one exists. `--remember` stores the built page's signature in the history for later projects. Status PASS, PARTIAL (a check could not run), FAIL or BLOCKED (no design facts). Exit 0 PASS or PARTIAL, 1 FAIL, 2 a usage error, 3 BLOCKED.

## motion_strip

Plays one moment of a page in slow motion and lays the frames out as a filmstrip with timestamps, next to an inventory of what actually animated.

```bash
node scripts/motion_strip.mjs <url|file> --trigger <what> [options]
```

| Trigger | |
|---|---|
| `load` | The page's entrance |
| `hover:<selector>`, `click:<selector>`, `focus:<selector>` | Pointer, click or keyboard focus on an element |
| `key:<Key>` | A key press, such as `key:Escape` |
| `scroll:<from>-<to>` | Scroll positions in pixels, sampled evenly |

| Option | |
|---|---|
| `--before <trigger>` | One action first, at normal speed (open a menu, then capture its hover) |
| `--span <ms>` | Animation time covered. Default 900; 1800 for `load` |
| `--frames <n>` | Frames across the span. Default 10 |
| `--rate <n>` | Slow-motion factor. Default 0.1 (ten times slower) |
| `--interrupt <ms>` | Undo the trigger mid-flight, to show whether motion retargets or jumps |
| `--exit <trigger\|undo>` | Play the way back after the span, and capture it |
| `--clip <selector\|viewport>` | What each frame shows. Default: around the target |
| `--viewport <WxH>` | Default `1440x900`. Under 900 px wide the page is emulated as a touch device |
| `--reduced` | Add a second strip under `prefers-reduced-motion: reduce` |
| `--wait <ms>` | Settle time before the trigger. Default 1200 |
| `--out <dir>` | Default: `<tmp>/ff-motion/<slug>-<time>` |
| `--json` | Print the inventory as JSON |

Writes `strip.jpg` and `motion.json`, including layout shift during the moment and each animation's declared delay. CSS animations, transitions and the Web Animations API are slowed through the DevTools playback rate, and JavaScript clocks are scaled by the same factor; video and network time are not. Exit 0; 1 when the trigger's element cannot be reached within 8 seconds; 2 on a usage error or a missing browser.

## jury_score

Checks a jury's record (`.ff/jury.json`) against its evidence, totals the marks and derives the verdict.

```bash
node scripts/jury_score.mjs [.ff/jury.json] [--previous <earlier jury.json>] [--json]
node scripts/jury_score.mjs template [--scope M|L|XL|review]   # a blank record
node scripts/jury_score.mjs rubric [--json]                    # the rubric, thresholds, bands and disqualifiers
```

The record holds who judged, what evidence they saw, the cold read, the twin test, the jury's answers to the uniqueness questions, a band, points and evidence for each of eight dimensions, the thirteen disqualifiers and the findings ([jury.md §6](../../skills/form-and-force/references/jury.md#6-eight-dimensions-out-of-100)). The record is refused (INVALID) when the juror is the builder, the cold read came after the rationale, evidence misses a width or state the scope needs, a mark sits outside its band or cites nothing a reader could open, a finding is vague, a disqualifier is unanswered, the marks contradict the twin test or the uniqueness report, or the stated verdict is more lenient than the computed one. With `--previous`, it names the findings that survived a round and the marks that fell. Exit 0 SHIP, 1 REFINE, REWORK or REDIRECT, 2 INVALID, 3 BLOCKED (no rendered evidence: the verdict is provisional).

## contact_sheet

Lays a folder of screenshots out as one labelled sheet, one row per leading viewport label (`390-01-scroll.jpg` goes in row `390`).

```bash
node scripts/contact_sheet.mjs <dir> [--out sheet.jpg] [--height 300]
```

Exit 0, or 2 when `dir` is not a directory or no browser is available.

## Shared modules

| Module | Used by | Does |
|---|---|---|
| `browser.mjs` | The rendered tools, and the brand renderer (`brand/build.mjs`) | Resolves Playwright, launches Chromium, parses viewports, renders boards and sheets |
| `design_facts.mjs` | `audit_page`, `sketch_board`, `uniqueness`, `direction_check` | Measures the rendered page and phrases what it finds as questions. Calibrated on 19 reference sites and 11 templates ([instrument calibration](../../research/INSTRUMENT_CALIBRATION.md)). Also builds the structural signature, compares two signatures, and holds the category's stock pages; those were calibrated on fixture pages only ([design intelligence](../../research/DESIGN_INTELLIGENCE.md)) |
| `history.mjs` | `deal`, `direction_check`, `uniqueness` | Reads and writes the local history ([configuration](configuration.md#the-dealers-history)) |
| `deck.json` | `deal`, `direction_check` | The deck: registers, lenses, structures, narratives and media ([the deck](deck.md)) |
| `routes.json` | `route` | The reading routes: what every job of a scope reads, and what each mode and need adds or skips |
