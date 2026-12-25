# Tools

The skill ships <span data-count="tools">36</span> command-line tools, <span data-count="shared-modules">19</span> shared modules and <span data-count="data-tables">14</span> data tables in [`skills/form-and-force/scripts/`](../../skills/form-and-force/scripts/). They are Node ES modules with no dependencies beyond Node's built-ins, plus Playwright for the rendered tools, which is resolved at run time and installed only by `browser.mjs setup`, into the skill's own cache, when you run it.

Inside an agent session the skill calls them as `node "${CLAUDE_SKILL_DIR}/scripts/<tool>.mjs"`. From a clone of this repository, use `node skills/form-and-force/scripts/<tool>.mjs`. The examples below use `scripts/` for short.

## Shared behaviour

| | |
|---|---|
| **Runtime** | Node 18 or newer |
| **Help** | Every tool prints its usage with `--help` or `-h` and exits 0, without opening a browser or writing anything |
| **Options** | An option a tool does not know, or one without its value, is refused by name (exit 2). It is never ignored |
| **Exit codes** | 0 success; 1 a failure the tool exists to report (a C finding under `--strict`, a trigger that could not be reached, a direction or a page that fails its check, an interaction that did not fire, a verdict other than ship, a feedback checkpoint refused); 2 a usage error, a missing input, a missing browser, incomplete coverage under `--strict`, or an invalid jury record; 3 blocked (`uniqueness` and `jury_score`, when there is no rendered evidence to judge) |
| **Network** | None of their own, except `assets` and `draw place`, which name the hosts they ask, and `browser setup`. The rendered tools load only the URLs and files you pass |
| **Secrets** | No tool opens `.env` or credential files. `inspect_repo` lists that they exist; `slop_scan` reports a secret by file and line, never its value |
| **Output** | Text for people by default; `--json` for machines where noted. Rendered output goes to the system's temporary directory unless `--out` is given |
| **Playwright** | Resolved from the current project first, then from `FF_PLAYWRIGHT_DIR`. `FF_CHROMIUM_PATH` can point at an existing browser. See [configuration](configuration.md) |

| Tool | Needs a browser | Stage |
|---|---|---|
| [`activate`](#activate) | No | Before the first file (a hook) |
| [`start`](#start) | No | Size, brief |
| [`next`](#next) | No | Every stage: which one comes next |
| [`benchmark`](#benchmark) | Only `look` | Brief, jury |
| [`foundation`](#foundation) | Only `look` | The kit, build |
| [`route`](#route) | No | Size |
| [`inspect_repo`](#inspect_repo) | No | Read |
| [`slop_scan`](#slop_scan) | No | Read, floor |
| [`deal`](#deal) | No | `--deal`, `--explore` |
| [`palette`](#palette) | No | Brief |
| [`taste`](#taste) | No (reads the audit's report) | Floor; with `--explore`, before the first sketch |
| [`copy`](#copy) | No | Brief, before the kit is asked; build, floor |
| [`direction_check`](#direction_check) | No | `--deal`, `--explore` |
| [`compose`](#compose) | `draw` for its picture, and `read` | Build, floor; with `--explore`, before any section |
| [`force`](#force) | Only `check` | The kit, build |
| [`kit`](#kit) | Only `check` | Build, floor |
| [`assets`](#assets) | Optional (page-size images) | Build |
| [`draw`](#draw) | No | Build |
| [`motion_tokens`](#motion_tokens) | No | Brief |
| [`sketch_board`](#sketch_board) | Yes | `--explore` |
| [`audit_page`](#audit_page) | Yes | Read, floor, jury |
| [`uniqueness`](#uniqueness) | No (reads the audit's or the board's output) | Floor, jury |
| [`motion_strip`](#motion_strip) | Yes | Jury |
| [`interaction_check`](#interaction_check) | Yes | Floor, jury |
| [`flow`](#flow) | Only `spike-brief` | `--explore`, after a frame is chosen |
| [`storyboard`](#storyboard) | Yes | `--explore`, before the builders start |
| [`assemble`](#assemble) | No | `--explore`, build |
| [`seams`](#seams) | Yes (not for `finish`) | `--explore`, build |
| [`review`](#review) | Yes | `--explore`, in rounds; any blind choice |
| [`jury_score`](#jury_score) | No | Jury |
| [`feedback`](#feedback) | No | After each milestone |
| [`gate`](#gate) | No (reads the evidence) | Finish (a hook) |
| [`contact_sheet`](#contact_sheet) | Yes | Jury |
| [`browser`](#browser) | Finds or installs one | Before any rendered tool |

## activate

Decides whether a prompt is web design work, so the skill is loaded before the first file is written. In 0.4.0 an installed skill whose description matched was loaded for none of twelve ordinary requests ([execution study](../../research/EXECUTION_STUDY.md)); a deterministic check that runs first replaces the hope that a description is noticed.

```bash
node scripts/activate.mjs "<prompt>" [--json]   # classify one prompt
node scripts/activate.mjs --hook                # the plugin's UserPromptSubmit hook: reads the hook's JSON on stdin
```

Kinds: `site` (scope L, or XL for several pages), `redesign` (L), `section` (one part of a page, M), `motion` (animation, scroll, transitions, WebGL, M), `review`, `none`. A brief without a verb ("Landing page for a SaaS product") is a site; motion the brief rules out ("no WebGL", "a motion designer") is not a request for motion; an engineering task, a question, writing a text, or a report that something is broken, slow or down is `none`. In hook mode it adds one short instruction naming the scope when the prompt is design work, prints nothing otherwise, and never blocks a prompt. `FF_ACTIVATE=off` silences it. Exit 0.

## start

Opens a job. It reads the brief for the site type, register and scope, prints the twin (the page any agent makes for this), and writes the files to answer. The brief that comes back is checked and becomes a plan, a tokens file and a benchmark.

```bash
node scripts/start.mjs "<the brief, in the user's words>" [--site <type>] [--register quiet|composed|expressive|radical]
     [--scope S|M|L|XL] [--has photo,ui,data,object,video|none] [--brand <tokens.json>] [--seed <text>]
     [--benchmark <winner|address|none>] [--explore | --deal [--frames 1-4]]
     [--limits "surfaces=1,images-kb=6000"]
     [--json] [--force] [--no-gate] [--history <file> | --no-history]
node scripts/start.mjs brief [--css <path>] [--fonts <folder>]   # check the creative brief; write the plan and the tokens
node scripts/start.mjs show [--json]
node scripts/start.mjs sites                             # the site types and what each expects
```

It writes `.ff/request.json` (what was read, and what this run sets aside), `.ff/direction.json` for the facts, `.ff/brief.json` for the creative brief, and `.ff/gate.json`, which arms the finish gate unless `--no-gate`. `brief` holds both files to the rules of [brief.md](../../skills/form-and-force/references/brief.md), says what to answer again, and then writes `.ff/plan.json`, the tokens and `.ff/benchmark.json`. Type, colour or motion that fails three times is dealt from tables and the plan says so; the facts and the idea are never dealt.

Two longer ways start with a flag. `--explore` asks for twelve ideas, the best three worked out, and a proposal, and `--deal` deals frames at once from fixed tables; both end in a choice between frames:

```bash
node scripts/start.mjs check-proposal                    # --explore: check the answers; write the plan and one empty sketch per treatment
node scripts/start.mjs choose <A|B|C|n> [--css <path>]   # commit a frame: plan.chosen, a tokens file, the history
```

## next

Prints the one next step of the build in this folder, or in the build a folder inside it belongs to.

```bash
node scripts/next.mjs            # the first stage that is not done
node scripts/next.mjs --all      # all of them, in order: nine for a site, seven for a section, sixteen with --explore
node scripts/next.mjs --json     # { stage, of, id, does, read, run, force, open, done }
```

Before there is a plan it reads the answer files itself, and never calls `start.mjs brief` or `check-proposal`, which count their tries. After that every stage is proved by checks of [`gate`](#gate), asked in the order of the work. It writes nothing. Exit 1 means that no build is open here.

## benchmark

The quality bar: one website that really won an Awwwards annual award, chosen by relevance to the job. The winners are in `benchmarks.json`, each with its award, year and maker, the official list it was read from, what its address showed on the day it was checked, and principles written by looking at it. A Site of the Year is never confused with a Site of the Month, a Site of the Day or an honourable mention.

```bash
node scripts/benchmark.mjs select ["<brief>"] [--not id,id] [--site <type>] [--register <r>]
node scripts/benchmark.mjs use <slug or address>              # the user named one
node scripts/benchmark.mjs none --because "<the user's words>"
node scripts/benchmark.mjs look      # opens the site: six stops and a phone, on one sheet that stays in .ff
node scripts/benchmark.mjs verify    # asks the official lists again (needs the network)
node scripts/benchmark.mjs check     # the card and the mapping: three to five principles, each this client's own
node scripts/benchmark.mjs ask       # the principles as questions, for whoever judges the built page
node scripts/benchmark.mjs list [--all]
```

`start` selects one by itself. An address that is no Site of the Year is kept as the user's reference and never called a winner. Exit 0 holds, 1 something to answer, 2 bad input.

## foundation

The kit as the beginning of the page. Every section asks for itself ([`force`](#force)), the pieces are looked at and read, and the first page is put together from the ones that were chosen, in the client's tokens and with the client's headings. What became of each piece is measured on the built page, not reported.

```bash
node scripts/foundation.mjs plan [--json]                    # asks once for the page and once for every section of .ff/copy.json
node scripts/foundation.mjs look [--rows <id,id>] [--each 3] # the candidates in this site's colours: .ff/kit-look.jpg
node scripts/foundation.mjs open <kit id…> [--css]           # prints a piece as it is written, and notes that it was read
node scripts/foundation.mjs check [--json]                   # a piece or a reason for each section, neighbours that differ, a budget kept
node scripts/foundation.mjs assemble --out <page.html | folder> [--as html|fragments] [--assets <folder>] [--force]
node scripts/foundation.mjs section [<id>] [--json]          # the next section to change: its words, its markup and styles with their lines
node scripts/foundation.mjs ledger [--json]                  # what every section is now, and what is still sample
node scripts/foundation.mjs ask "<what the section holds>" --as <kind> [--site <type>] [--register <r>] [--pictures <n>] [--json]
```

In `.ff/kit.json` each section says what it takes (`take`: a kit id, `bespoke`, `in:<section>` or `project`), why that layout suits this content, what will be different when it is finished, the parts it adds, and why a piece or a part that fitted was left (`not`). The gate asks for the parts of the pieces a section stands on now: a part that left with its section, or was turned down with a reason, is not asked for. The ledger says how far a piece was taken, from the share of its layout rules that is still in the page: raw (its sample text is still there), dressed (85% or more), adapted (half or more), recomposed (less than half), bespoke. Exit 0 holds, 1 something to answer, 2 bad input.

## palette

A palette as tokens, not adjectives: a strategy (how much of the page is colour and where it sits) and a hue, computed in OKLCH and corrected until every text pair passes WCAG contrast. Hue is drawn away from the two defaults agents reach for (cream with terracotta, near-black with violet) and from recent projects; each frame of a hand gets a different strategy.

```bash
node scripts/palette.mjs [--strategy <id>] [--hue <deg>] [--seed <text>] [--avoid 30,140] [--json]
node scripts/palette.mjs strategies
node scripts/palette.mjs check <ground hex> <ink hex>   # exit 0 at 4.5:1 or more, else 1
```

## force

F.O.R.C.E. is asked for every section of a page by [`foundation`](#foundation). By itself it retrieves, for a brief, a beat or a frame, at most three references from the catalogue (`catalog.json`: the kit's parts, <span data-count="compositions">23</span> layouts, <span data-count="sections">55</span> sections, <span data-count="treatments">2</span> treatments and <span data-count="experiences">5</span> complete experiences) that fit it and complement each other, and prints a packet of what to take from each. How it ranks is in [kit.md §9](../../skills/form-and-force/references/kit.md#9-force-retrieving-references).

```bash
node scripts/force.mjs fingerprint "<brief>" [--json]
node scripts/force.mjs query "<brief>" [--site <type>] [--register <r>] [--scope S|M|L|XL]
     [--frame <A|B|C>] [--structure <id>] [--narrative <id>] [--medium <id>]
     [--avoid id,id] [--candidates 5] [--select 3] [--json] [--explain] [--no-cache] [--no-history]
node scripts/force.mjs packet [--frame <A|B|C>] [--stage sketch|motion|build] [--json]   # the packet start stored for a frame, or what one stage needs of it
node scripts/force.mjs show <id> [--source] | list [--kind <k>] [--level <l>] [--section <s>] [--site <t>] [--category <c>]
node scripts/force.mjs validate [--json]
node scripts/force.mjs check [<id…>] [--kind composition|section|experience] [--json]
node scripts/force.mjs bench --file tests/fixtures/force/bench.json [--json]
node scripts/force.mjs feedback <id…> --verdict used|adapted|unused|redundant|failed|generic [--note "…"] [--with <id>]
node scripts/force.mjs feedback --gap "<what was missing>"
node scripts/force.mjs review [--json]
```

| Step | What happens |
|---|---|
| Fingerprint | The brief becomes explicit wants, wants inferred from the site type (sections only, never taste) and unknowns. Negated words ("no WebGL", "without images") become constraints |
| Filter | Only an explicit constraint removes an entry, and the packet says what was removed and why |
| Rank | Seven dimensions, each 0 to 1, weighted by a profile (default: purpose 23, composition 18, visual direction 18, motion 18, trigger 8, technique 8, quality 7). An unknown preference is left out, not scored as a mismatch |
| Shortlist and triangulate | At most five candidates; then one structural anchor, one motion specialist and one visual direction, each chosen against those already chosen (MMR, λ 0.25) and only on evidence: something the brief says, a section it names, or the site type's own playbook |
| One section | A brief that names one section wants that section and not the rest of the site. Where the kit has a layout made for it, that is the structural anchor; an opening is a step down |
| Retry | When nothing fits well enough, one more pass with the inferred wants relaxed, and the packet says so |

`query` caches results in `.ff/force-cache/` inside a build, keyed by the fingerprint and the catalogue's content hash, so a changed catalogue is never served stale. `feedback` records a verdict per reference in `.ff/force.json` (and ids and verdicts, never the brief, beside the history unless `--no-history`); the finish gate asks for one on each reference the chosen frame was handed. `review` reads the recorded verdicts and proposes changes for a person to make; nothing changes a weight or an entry on its own. `validate` fails on a source that does not exist, a value outside the taxonomy, a page listed as running an entry that does not, an unknown pair, an experience that uses an unknown entry, a layout whose declared opening is not one `design_facts` measures, a duplicate id, and site and alias tables that name what is not there. `check` renders every layout and experience at 1440 and 390 and fails one whose measured opening differs from the one it declares, that overflows, or whose text collides. `bench` runs the reviewed retrieval benchmark ([testing](../development/testing.md)). Exit 0; 1 when validate, check or bench found problems or a query found nothing adequate; 2 on bad input.

## kit

The kit's command line: tested motion and surface parts in `assets/kit/`, mounted by data attributes and given their look by the project's own tokens, words and pictures. Every part has been played in a browser at two widths, with reduced motion and after destroy.

```bash
node scripts/kit.mjs list [--kind moment|surface] [--site <type>] [--register <r>] [--json]
node scripts/kit.mjs show <id> [--json]       # markup, options, needs, still and narrow behaviour
node scripts/kit.mjs add <id…> [--to <dir>]   # copy the loader and these parts into the project
node scripts/kit.mjs check <url|file|dir> [--plan .ff/plan.json] [--widths 1440,390] [--root <dir>] [--json] [--out <dir>]
```

`add` copies to `public/ff-kit` when `public/` exists, else `ff-kit`, including a bundle that runs from `file://`. `check` plays the page: every part mounts, nothing fails, nothing stays hidden (also under reduced motion), surfaces draw, and destroy leaves no triggers, canvases or listeners behind; with `--plan`, every part the plan committed to is on the page. A page that loads files through `../` is served from as high as its deepest `../` reaches unless `--root` is given. Exit 1 when a part failed, content stayed hidden, a surface drew nothing, a planned part is missing or destroy leaked; 2 when it could not run.

## assets

Real imagery, honestly sourced. A page with no pictures is not a style; it is usually an agent that had none and did not look.

```bash
node scripts/assets.mjs search "<2-4 words: the subject's material, place or process>" [--count 12]
     [--source openverse|commons|all] [--orientation landscape|portrait] [--json]
node scripts/assets.mjs get <id> [<id> …] --to <image folder> [--widths 800,1600]
node scripts/assets.mjs art [--surface noise-field|contour|dither] [--count 4] [--size 1600x1000]
     [--tokens .ff/tokens.css | --colours "#hex,#hex,#hex,#hex"] --to <image folder> [--seed n]
node scripts/assets.mjs credits [--to <image folder>]
node scripts/assets.mjs material search "<what it is made of>" [--kind surface|light|model] [--count 8]
     [--source polyhaven|ambientcg|all] [--json]
node scripts/assets.mjs material get <id> [<id> …] --to <folder> [--size 1k|2k]
node scripts/assets.mjs icons search "<what it means>" [--set lucide|tabler|phosphor|marks] [--count 12]
node scripts/assets.mjs icons get <name> [<name> …] --to <folder> [--set …] [--stroke 1.5]
```

`search` asks Wikimedia Commons, and Openverse for what is missing (without an account it answers ten searches a day), for photographs under licences that allow commercial use and changes (CC0, public domain, CC BY, CC BY-SA) and writes a numbered contact sheet to look at before choosing. `get` downloads the chosen ones at page sizes, never upscaled, and writes `credits.json` with the credit line each must carry. `art` renders generated stills from the kit's surfaces in the page's palette, labelled as generated and sample: honest covers for sample entries, never a stand-in for someone's real work. Only the search words leave the machine, with a generic User-Agent ([imagery sourcing](../../skills/form-and-force/references/imagery-sourcing.md)).

`icons` writes one file of symbols from one family (Lucide, Tabler or Phosphor) in the colour of the text, at one weight of line, with the family's licence beside it. A second family or a second weight in the same folder is refused. `--set marks` takes brand marks from Simple Icons, for things the product really works with. Files come from jsDelivr at pinned versions and are checked against the package's list of SHA-256 sums; everything but plain shapes is refused.

`material` finds what a surface has to be made of when it is looked at closely ([flow.md](../../skills/form-and-force/references/flow.md) §5): scanned surfaces, measured light and models from Poly Haven and ambientCG, all CC0. `get` accepts files only from those libraries' own hosts, checks each against the sum or the size the library publishes, writes nothing when one of a set fails, and keeps the origin in `credits.json`. Loose maps are made light enough for the audit's picture limit when a browser is there.

## draw

Draws what no photograph shows, as one SVG in the page's own colours: one light, three weights of line, a title for those who cannot see it.

```bash
node scripts/draw.mjs object <kind> [--size 160x80x74] [--dims off] [--says "No. 4"] --to <file.svg>
node scripts/draw.mjs mark <field|mirror|cut> (--initials RK | --path "M…" --box "24 24") [--on page|colour|ink] [--tall] --to <file.svg>
node scripts/draw.mjs place --at <lat,lon> [--across <metres>] [--marks "lat,lon=Name; …"] [--route "lat,lon; …"] [--shape 16x10] --to <file.svg>
node scripts/draw.mjs list                     # the objects and the measures each is drawn with by default
```

`object` draws a box, table, shelf, chair, room, house, building, bottle, jar, can or dropper from its real measures and writes them on it. `mark` makes a ground from the client's initials or their own mark. `place` draws the real streets, water, parks and houses round a point from OpenStreetMap; only the point is sent to `overpass-api.de`, and the credit (ODbL) is part of the drawing and of `credits.json`. It does not fill the open sea. Colours come from `--colours "#ground,#ink,#accent"`, `--tokens`, or `.ff/tokens.css`.

Exit 0 written, 1 the map service did not answer or has nothing there, 2 bad input.

## gate

The finish gate. A build that `start` began is finished when the evidence says so: it reads the plan, runs the static checks itself (`direction_check`, the taste brief, the score, `slop_scan`), and reads `.ff/evidence.json` for the others. The cold choice of the score, the blind choice of the signature, its spike and the storyboard have to be about the score as it is now. The rendered ones must have run after the last change to the page's sources: the sketch board, the kit check, the audit, what it measured of taste and, for L and XL, uniqueness, the interaction check, the seams, the finishing pass, the taste review of the page as it is now, a verdict on each reference F.O.R.C.E. handed the chosen frame, and a jury that ships it. A build that began from the kit has its own list instead of the stages of an explored idea: the brief and the benchmark hold, every section asked the kit, the page was assembled from what was chosen, and the ledger finds nothing raw. It prints what is missing, in order, with the command for each. Frames that were dealt (`--deal`) come without a taste brief and a score; the gate lists taste and flow as skipped, and the report has to say so.

```bash
node scripts/gate.mjs [--json]                       # 0 PASS, 1 not yet, 2 no build started
node scripts/gate.mjs --done "<what the user said>"  # disarm, with the user's words recorded
node scripts/gate.mjs arm [--scope M|L|XL] | disarm | status
node scripts/gate.mjs --hook                         # the plugin's Stop hook
```

As a Stop hook it keeps the session working until the gate passes, and never traps it: it acts only where `.ff/gate.json` is armed and only in the session that first stopped there; a stop that changes nothing is let through, as is every stop after eight blocks, and the user is told the gate did not pass; a stop that ends on a question to the user is let through; an idle gate disarms itself. `FF_GATE=off` disables it. A review that stopped after three rounds without a pass lets the build end, and the gate says WITHOUT A PASS so that the report does too. A spike or a storyboard that failed and was accepted in the user's words is shown as DID NOT PASS.

## browser

Finds a browser for the rendered tools, in order: the project's Playwright, `FF_PLAYWRIGHT_DIR`, then the skill's own cache (`~/.cache/form-and-force/playwright`, or under `$XDG_CACHE_HOME`). The browser is the one `FF_CHROMIUM_PATH` names, else Playwright's Chromium when downloaded, else a Chrome, Edge, Chromium or Brave already installed: in its usual place (for you or for everyone, beta and flatpak included) or on `PATH`.

```bash
node scripts/browser.mjs doctor   # what is found, and what to run if nothing is
node scripts/browser.mjs setup    # playwright-core into the cache (never globally, never into the project); Chromium only when no browser here starts
```

`setup` installs one exact version of the driver, the one the tools are tested with. It needs npm and the network once and changes nothing else, and it says it is done only after a browser has started. Exit 0, or 2 with the reason when no browser starts, or on an unknown command.

## route

The reading route for one task: which references to read, which sections, before which stage, and why. The table is `routes.json`.

```bash
node scripts/route.mjs --scope S|M|L|XL|review --mode <id> [--needs motion,webgl,scroll,component,forms,type,imagery,picture] [--json]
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

The register is read without regard to case (`--register Quiet` is `quiet`). A history or direction file that is not a JSON object is refused rather than read as empty. Exit 0, or 2 on a usage error (a missing or unknown register, a weak reason, a second swap on one frame, an unreadable file).

## taste

The taste brief, `.ff/taste.json`: what the site is for, written down before anything is drawn, so that every later choice has something to be judged against ([taste.md](../../skills/form-and-force/references/taste.md) §1). The model decides and this tool only refuses. It never suggests a look.

```bash
node scripts/taste.mjs init [--treatment T2]           # an empty brief, with a row for each section of the treatment
node scripts/taste.mjs check [--json]                  # hold it to its rules; start.mjs check-proposal does this too
node scripts/taste.mjs moves [--fact F3] [--json]      # the studied relationships, or those one fact can earn
node scripts/taste.mjs measure [report.json] [--json]  # what the last audit measured of taste
node scripts/taste.mjs recent [--json]                 # what recent projects decided
node scripts/taste.mjs show                            # the brief on one page
```

| It refuses | Why |
|---|---|
| A line that shares nothing with the fact it names, once the brand's own name is crossed out | A rival could sign it |
| Praise in place of a decision ("clean", "premium") | It cannot be checked or broken |
| A decision that turned nothing down | It was the first answer |
| A cliché without the one that comes after it | A model that is told to avoid one goes to the next |
| A section with two jobs or two leading things, more loud sections than the register allows, a page that never rests | Dominance and pacing are decided here, not found later |
| A move whose kind of fact the site does not have | It would be decoration |
| More than half of its decisions the same as one of the last six projects | A house style in the making. A reason with a fact answers it |

`measure` reads the facts `audit_page` recorded (`viewports[].taste`) against <span data-count="measures">28</span> measures in `measures.json`. Each value there says what it rests on: a source, or a default of this skill. What fires is a question. Fix it, or answer it under `justified` with a reason and a fact. Exit 0 when it holds, 1 when it does not, 2 when there is nothing to read.

## copy

The words of the page, `.ff/copy.json`: written after the taste brief holds and before the first sketch, and held to until the page ships ([writing.md](../../skills/form-and-force/references/writing.md)). It writes no words; it refuses some.

```bash
node scripts/copy.mjs init [--treatment T1]          # an empty draft with a row for each section of the ledger; keeps what is written
node scripts/copy.mjs check [--json]                 # the draft
node scripts/copy.mjs page [<file or folder>] [--json]   # the page's source against the draft
node scripts/copy.mjs show                           # the draft as text, to read aloud
```

| Rule | It refuses |
|---|---|
| `what-it-is` | An opening from which a stranger cannot tell what this is |
| `figure`, `claim` | A figure that is in no fact and not in the brief; praise or proof nobody has supported |
| `fact` | A section that stands on no fact, or says nothing its fact says |
| `label`, `contrast`, `echo` | A heading that names the section, says what something is not, or is said again by its lead |
| `voice`, `room`, `register` | A banned word, a sentence too long for the voice, more words than the ledger gives, a worn word where a fact should be |
| `action` | A button or link that does not say where it goes |
| `missing`, `late` | On the page: a heading or the action that was lost (fails); a heading that was written while building (said) |

`"justified": {"<rule>": "<reason>"}` answers a rule. `figure`, `claim`, `residue` and `what-it-is` have no such answer; a section marked `"sample": true` may carry sample figures, and has to be labelled on the page. The worn words are English; the other rules work in any language. `page` reads source, so words that only exist in a database or a CMS are not seen.

## compose

How every section stands ([composition.md §13 and §14](../../skills/form-and-force/references/composition.md#13-how-each-section-stands)): decided from the shape of its content after the sketch is chosen, drawn as boxes before any markup, and read again on the built page. It proposes and compares; it writes no markup.

```bash
node scripts/compose.mjs openings ["<the brief>"] [--site <kind>] [--has photo,film,art,object,ui,data,drawing,place] [--not id,id] [--all]   # three ways to open, and when each is true
node scripts/compose.mjs init [--pictures <n>]       # .ff/layout.json: a row for each section, its shape, three ways to set it; keeps what is answered
node scripts/compose.mjs draw [--offers]             # the page, or the three for each section, as boxes: .ff/layout.jpg, .ff/layout-offers.jpg
node scripts/compose.mjs check [--json]              # the plan
node scripts/compose.mjs read <file|url> [--select "<css>"] [--json]   # any built page, and what to do instead
node scripts/compose.mjs offer "<what the section holds>" [--is <shape>] [--loud …] [--pictures <n>] [--items <n>] [--not id,id] [--seed <n>]
node scripts/compose.mjs list | show <id>
```

| Part | How it works |
|---|---|
| The shape | Guessed from the section's name, its words, its items and its numbers, with the reason printed. `is` in the file, or `--is`, overrules it. The words are read in English; in another language the name of the section and the counts still work |
| The offer | Layouts that cannot hold the content are left out (pictures, items, words, loudness). The rest are ranked by fit, away from both neighbours, from what the page has used and from your last six projects, and the three are far from each other. The same input and seed give the same three |
| The opening | Two of the <span data-count="openings">41</span> openings are how most pages open; they come last and ask for a reason. What needs material that `--has` does not name is left out. Without `--has`, everything is offered |
| What comes back | A plan that holds is remembered by the ids of its layouts and its opening. The same one in two of your last six projects, or half of one page again, is refused for the same kind of site and asked about for another (`habit`) |
| The plan | Refused: a section without a layout, one that a stranger could not read with the heading covered, a sentence that places nothing, a phone that only stacks, neighbours that stand alike |
| The page | Sections are found by `data-act`, else as the blocks of `main`. Eight of the ten properties are measured at 1440; the way the eye travels and what a gap means are not |

Exit 0 holds, 1 something to answer, 2 bad input. `"justified": {"<rule>:<section>": "<reason>"}` in `.ff/layout.json` answers a rule, except where something is simply missing. A plan made by an earlier version has no such file, and the gate does not ask it for one.

## direction_check

Checks a direction before anything is sketched: the subject model, the twin, and each frame in words and as a declared structure.

```bash
node scripts/direction_check.mjs [.ff/direction.json] [--scope S|M|L|XL] [--json] [--history <file> | --no-history]
node scripts/direction_check.mjs template      # a blank direction file
```

| Checks | Fails when |
|---|---|
| The subject | Too few facts with status `fact` for the scope (8 for M, 15 for L and XL), from too few kinds of source (4, 6); a status other than fact, assumption or unknown; no truth inventory; too few conventions of the category written down with a keep-or-bend decision and a reason (`subject.expectations`: 2 at M, 3 at L and XL); every one of them bent, outside Radical |
| The twin | Not written in five lines; no declared structure |
| Each frame | A card that is not in the deck; no narrative at L or XL; a medium needing material the project lacks; no position; a device not written as "fact, therefore rule", made of mood words, citing no fact, or citing only assumptions and unknowns; no first-order answer; a thumbnail answer that is a colour or a typeface; a device shaping fewer than four aspects; nothing forbidden; no focal point or hierarchy; a declared structure that is invalid, too short at L or XL, led by a medium the dealt medium cannot produce, or as close as 0.7 to the twin's |
| Where the device is spent | A frame with no `restraint` (what it leaves plain); a `spend` naming a section its declared structure does not have; outside Radical, a device spent in every section. Spending it in more sections than the register usually allows (Quiet a quarter, Composed half, Expressive three quarters) warns |
| The hand | Two frames sharing a lens, structure or narrative family; two declared structures as close as 0.75 (0.6 warns) |
| The choice | A chosen label that is not a frame; a board that measured two frames as one composition; a justification under 20 characters |

A frame organised like one recorded for another project (0.8 or more) is a warning, never a failure. The register must be one of the four. The conventions and the spend bound how far the idea is pushed: a page that bends everything a visitor expects is a costume, not a direction ([direction.md §3](../../skills/form-and-force/references/direction.md#conventions-to-keep-and-where-the-device-is-spent)). Exit 0 PASS, 1 FAIL, 2 a usage error, an unreadable file or one that is not a JSON object.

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

A path starting with `/` after an `http(s)` URL is a route on the same origin. Writes `first.jpg` (the first screen at each width, with a blurred copy), `flatplan.jpg` (every screen in order), `sheet.jpg` (the scroll and responsive contact sheet) and `report.json`: console errors, overflow (the outermost offending elements, each with how far it runs past the edge, leaving out anything inside a container that clips or scrolls sideways), broken images, font faces that failed to load and the roles left on a fallback face, focus visibility, target size, landmarks, headings, the reduced-motion response, LCP and CLS from one lab run, libraries detected, design facts with the page's structural signature, the questions they raise, and taste facts for each section (what leads, words, type, accent, shadows, curves) that [`taste measure`](#taste) reads. It waits for fonts before measuring. Each screen is photographed when it has come to rest, and waited for up to 3.5 seconds, so that a scene that starts by itself is judged by its end.

Three checks look for defects a still image can hide. Content that never becomes visible: each screen is scrolled into view, given time to settle, and anything still transparent, clipped or pushed off its place is listed (`unrevealed`), with full motion and again under reduced motion, where a reveal that was switched off but left hidden is the usual cause. Images out of proportion (`object-fit: fill` on a picture of a different shape) and images shown more than about 1.3 times larger than their files on the device's pixel ratio (`imagePresentation`). And a page whose document does not scroll because an element scrolls inside it (`nestedScroller`): the flatplan and the scroll shots then saw one screen, and the summary says so instead of treating the page as one screen long. A check that breaks on the page is listed as not measured (`notMeasured`), so that it is not read as clean. Exit 0 when the pages were opened and measured, whatever was found; 1 when a page could not be opened or answered with an error; 2 on a usage error (including an unknown option or viewport preset), a file that does not exist, or a missing browser.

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
| `kit` | The page stands like one of the kit's layouts: 0.92 or more when the page was begun from the kit, 0.72 or more otherwise; or like an earlier project, 0.72 or more | On a page begun from the kit, WARN from 0.64 |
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
| `--before <trigger>` | One action first, at normal speed (open a menu, then capture its hover). `scroll:<px>` goes to a place on the page |
| `--until <selector>` | Then wait, up to 30 seconds, until this is on the page. For a moment that the page brings by itself |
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

Writes `strip.jpg` and `motion.json`, including layout shift during the moment and each animation's declared delay. `--clip` is honoured for `load` and `scroll` as well as for element triggers. A malformed trigger (`scroll:` without a range, `hover:` without a selector), an unknown `--exit`, and numbers out of range for `--span`, `--frames`, `--rate` or `--interrupt` are refused as usage errors before a browser opens. CSS animations, transitions and the Web Animations API are slowed through the DevTools playback rate, and JavaScript clocks are scaled by the same factor; video and network time are not. Exit 0; 1 when the trigger's element cannot be reached within 8 seconds, or the address answers with an error; 2 on a usage error or a missing browser. Inside a build the strip is recorded as evidence, which `review` asks for.

## interaction_check

Checks that interactions work by doing them, in a real browser. It reads the trigger inventory (`.ff/interactions.json`: each designed interaction, the actions that start it, the state it must reach, the way back and the state after that) and plays each one once, repeated, interrupted, at every width and under reduced motion. It also runs generic probes that need no inventory.

```bash
node scripts/interaction_check.mjs <url|file> [--plan .ff/interactions.json] [--viewports 1440x900,390x844]
     [--no-reduced] [--no-probes] [--repeat <n>] [--settle <ms>] [--out <dir>] [--json]
node scripts/interaction_check.mjs template      # a blank inventory, with every action and check it understands
```

| Pass | Fails when |
|---|---|
| Once | A check after a step does not hold: the menu is not visible, focus did not move, `aria-expanded` was not set, the URL did not change |
| Repeated | Something accumulates from one cycle to the next: event listeners, observers, intervals, GSAP tweens, ScrollTriggers |
| Interrupted | The way in and the way back without waiting in between, then the way in again, leave the page in an invalid state |
| Widths | Any of the above at a narrow width, emulated as a touch device where hover does not exist |
| Reduced motion | Any of the above with `prefers-reduced-motion: reduce`, at the widest width each interaction is planned for |

| Probe | Fails when |
|---|---|
| Load | Errors on load |
| Double initialisation | The same handler is attached twice to one element |
| Rest | Animation frames are requested while nothing should move |
| Reveal | Content never becomes visible on screen |
| Disclosures | The page's own disclosure buttons, tabs and dialog triggers do not open, or do not close again, slowly or quickly |

Actions: `click:<sel>` (a tap at a touch width), `hover:<sel>`, `unhover`, `focus:<sel>`, `blur`, `key:<Key>`, `type:<sel>=<text>`, `scroll:<px|sel|bottom>`, `drag:<sel>:<dx>,<dy>`, `goto:<path|url>`, `back`, `forward`, `reload`, `resize:<WxH>`, and `wait:<ms>` as a last resort (at most 10000). Checks: `visible:`, `hidden:`, `attr:<sel>[name=value]` (or `[name]`, `[!name]`), `focus:`, `focus-in:`, `text:<sel>~=<words>`, `count:<sel>=<n>`, `url~=<part>`, `in-view:`, `revealed` and `settled`.

After each action it waits until nothing finite is animating (CSS, Web Animations, GSAP), up to `--settle`, instead of sleeping a fixed time. Motion driven by a hand-written `requestAnimationFrame` loop is invisible to that wait: give those steps a `wait:`. The inventory's grammar is in [motion-craft.md §15](../../skills/form-and-force/references/motion-craft.md#15-proving-that-every-trigger-fires). Without `--plan`, the inventory in `.ff/interactions.json` is played when there is one. An interaction with a `viewports` list is run only at those widths; one whose widths were all left out of the run is reported NOT RUN, never passed. A hover at a touch width without a `touch` path is NOT RUN too, with a note. Writes `interactions.json` (its path is what the jury record cites). Exit 0 every check passed, 1 an interaction or a probe failed, 2 a usage error, an unreadable inventory or a missing browser.

## flow

The page composed as one piece before any of it is built ([flow.md](../../skills/form-and-force/references/flow.md)). It starts from the chosen frame and the taste brief, and the brief sets what it may spend.

```bash
node scripts/flow.mjs init                      # three empty scores, each with a shape dealt away from recent runs
node scripts/flow.mjs check [file] [--json]     # hold the scores, or the chosen one, to the rules
node scripts/flow.mjs score-brief | choose      # three scores without names for one fresh critic; its choice
node scripts/flow.mjs signature [--take]        # a page for each rough film; the winner of the blind pick
node scripts/flow.mjs spike-brief | spike       # the signature alone, on film, for one fresh juror; its marks
node scripts/flow.mjs spike --accept|--more "<the user's words>"
node scripts/flow.mjs handoff                   # a folder for each builder, and the lead's order of work
node scripts/flow.mjs arcs [--deal] | vocab [--verb reveal]
```

| It refuses | Why |
|---|---|
| A shape in name only: a countdown that rises, a peak in the wrong place, a refrain heard once | Sections that could change places have no shape |
| A technique without its fact, or a reason that shares nothing with that fact | It would be decoration |
| An act longer than its role allows, or more than three screens in which the scroll is held, without a reason | One act of the first scored build ran 6.8 screens with empty stretches |
| A page of fades, the same hand-off twice in a row, a seam that nothing crosses | The seams are where several hands show |
| A signature that does not come back changed, a thread that ends as it began | The end answers the beginning |
| A loud act that does not say what it is made of, where that comes from and under which licence | Material stayed at 2 of 5 through four rounds of that build |
| Acts louder or quieter than the taste brief says | Taste decides what flow may spend |
| Three scores with the same shape, verb or fact | They would be one idea three times |
| A signature taken from a choice that left a candidate out, a spike without a film of the page as it is now, a new round without a change, a third round on material marked low twice from the same source | A still shows no weight, another juror is not an improvement, and another shader did not help |

Exit 0 when it holds, 1 when it does not yet, 2 when there is nothing to read.

## storyboard

One rough frame for each act and each seam of the score, laid in a row at 1440 and at 390 before any builder starts ([flow.md](../../skills/form-and-force/references/flow.md) §6).

```bash
node scripts/storyboard.mjs init | render [--json] | brief | check [--json]
node scripts/storyboard.mjs check --accept|--more "<the user's words>"
```

`render` names frames in which nothing is drawn, frames that cannot be told apart from the one before or from the act before, and frames wider than their screen. `brief` packs the two boards for one fresh juror, and `check` counts the marks: 18 of 25, with nothing marked 1.

## assemble

Joins the acts that several builders made, in the order of the score ([flow.md](../../skills/form-and-force/references/flow.md) §8).

```bash
node scripts/assemble.mjs check [--json]
node scripts/assemble.mjs build --out <page.html> [--shell <page.html>] [--force]
```

`check` reads `.ff/acts/<id>/` and sends back what would break the page for the others: markup round the section, styles that reach outside it, a colour or a typeface the tokens do not have, `!important`, a second animation loop, WebGL context or scroller, an id in two acts, a call to something `ff-stage.js` does not have. It also asks for the blind choice between two versions of each loud act's key moment. `build` writes the page at `<!-- ff:acts -->` in the shell, with `acts.css`, `acts.js` and `ff-stage.js` beside it. A file that was worked on by hand since, or that was there before and did not come from the acts, is named and left alone unless `--force` is given. The shell and the page may be one file: joined again, only the acts in it are replaced.

## seams

The built page held to its score, and the pass in which one hand finishes it ([flow.md](../../skills/form-and-force/references/flow.md) §9).

```bash
node scripts/seams.mjs <url|file> [--out <dir>] [--json]   # seams.jpg, seams-phone.jpg, seams.json
node scripts/seams.mjs finish [--json]                     # .ff/integration.json against the source
```

At 1440 and at 390 it measures how long each act really runs, with the room a pin takes, and names acts that pass their cap or run half as long again as planned, acts out of order, a screen and a half in which there is nothing or nothing changes, a script that failed, a page wider than the screen, and any count of `[data-finish]` other than one. It lays the end, the middle and the start of every seam side by side. `finish` holds the lead's notes: one finish, one motion, one type, a line for every seam, and something removed that was on the joined page and is gone now.

## review

Taste judged in rounds that can only go up ([taste.md](../../skills/form-and-force/references/taste.md) §14). The builder never marks its own page.

```bash
node scripts/review.mjs predict --marks art=18,type=17,motion=16 --why "<where it is weakest>" [--removed "…" --gone "<selector or text>"]
node scripts/review.mjs open | close [--json] | recall <lens> | status [--json] | restore
node scripts/review.mjs more "<the user's words>"
node scripts/review.mjs pick open <name> --files a.jpg,b.jpg[,…] [--jurors 1-3] [--task "…"]
node scripts/review.mjs pick close <name> [--json]
```

1. **`predict`** seals what the builder expects of each juror. From the second round on it also says what was taken away, and the check looks for it in the source.
2. **`open`** needs a current audit at five widths with its measures answered, and a current film strip. It writes one folder for each lens: art direction, type and colour, motion and interaction. Each goes to one fresh context, with nothing else.
3. **Each juror is checked first**: six pairs of crude and finished work whose answers are known, one of them the same picture twice. Under five right, its marks are not used and `recall` draws new pairs for a new juror. A juror who saw the pairs cannot be recalled, however low the marks.
4. **Then it compares** this round with the best one so far, without being told which is which, and only then marks five things out of five, for both: a page marked alone would be the new one.
5. **`close`** lifts the seals. A round is kept when two of three would keep it. It passes with 18 of 25 or more from each juror and nothing under 3. After three rounds without a pass it stops, and only the user can ask for `more`. High marks from the builder looking cold (`self-cold`) also stop it, and are not a pass. `predict` refuses another round on material marked under 3 twice while every act is still made of the same things. `restore` brings back the source of the best round and sets aside what is there.

`pick` is the same blind choice between versions of one thing, with the letters dealt again for each juror. One that ends in a tie, in a juror who did not see the pairs or in a changed file can be opened again. Exit 0 when done or passed; 1 for not yet, AGAIN or STOP; 2 when it cannot run.

## jury_score

Checks a jury's record (`.ff/jury.json`) against its evidence, totals the marks and derives the verdict.

```bash
node scripts/jury_score.mjs [.ff/jury.json] [--previous <earlier jury.json>] [--json]
node scripts/jury_score.mjs template [--scope M|L|XL|review]   # a blank record
node scripts/jury_score.mjs rubric [--json]                    # the rubric, thresholds, bands and disqualifiers
```

The record holds who judged, what evidence they saw, the cold read (including what the visitor was trying to do), the twin test, the jury's answers to the uniqueness questions, a band, points and evidence for each of ten dimensions, the sixteen disqualifiers and the findings ([jury.md §6](../../skills/form-and-force/references/jury.md#6-ten-dimensions-out-of-100)).

| Dimension | Weight | Minimum to ship |
|---|---|---|
| Art direction | 16 | 12 |
| Composition | 14 | 10 |
| Motion | 16 | 12 |
| Imagery and media | 12 | |
| Components and interaction | 12 | 9 |
| Specificity and coherence | 10 | 8 |
| Typography | 7 | |
| Originality | 5 | |
| Finish | 8 | |

The ship threshold is 86. The record is refused (INVALID) when the juror is the builder, the cold read came after the rationale or (outside scope M) names no task, evidence misses a width or state the scope needs, a mark sits outside its band or cites nothing a reader could open, a finding is vague, a disqualifier is unanswered, the marks contradict the twin test or the uniqueness report, or the stated verdict is more lenient than the computed one.

The interaction check binds the record. `evidence.interactions` gives its status, or the path of its JSON report. When it failed, the failure must be recorded as one of the disqualifiers it can prove (dead interactions, broken animation states, broken functionality, unusable navigation, an accessibility defect) and components and interaction cannot be marked strong. A components mark of strong or above must cite what was operated: keyboard, focus, touch, states or the check itself.

The verdict follows the cause. REDIRECT for a concept finding or disqualifier, a twin test that found differences of finish only (or found the twin better), weak originality, or specificity under its minimum. REWORK for a system finding or disqualifier, a twin test that fails only on the first screen, or art direction, composition or motion under its minimum. REFINE for a total under 86, components under its minimum, any weak dimension, an execution disqualifier, or a failed floor. A record written for the first rubric (eight dimensions, with craft and authenticity) is refused with a pointer to `template`, because its weights cannot be converted honestly. With `--previous`, it names the findings that survived a round and the marks that fell. Exit 0 SHIP, 1 REFINE, REWORK or REDIRECT, 2 INVALID, 3 BLOCKED (no rendered evidence: the verdict is provisional).

Beside the ten dimensions it shows what the taste review marked, and from the same marks how the page was made: material, response, hand-offs, signature and finish, out of 25. They add nothing to the hundred. When the build has a benchmark, the record also answers for each of its principles whether it is on the page (`bar`); half or more "no" is REFINE at best. A page begun from the kit is asked whether somebody who knows the kit would take it for its demo (`kitTest`), and yes is a disqualifier. A page whose plan has a taste brief cannot SHIP until its review has passed; the verdict is then REFINE at best.

## contact_sheet

Lays a folder of screenshots out as one labelled sheet, one row per leading viewport label (`390-01-scroll.jpg` goes in row `390`).

```bash
node scripts/contact_sheet.mjs <dir> [--out sheet.jpg] [--height 300]
```

Exit 0, or 2 when `dir` is not a directory or no browser is available.

## feedback

Feedback between stages, and the lessons that outlast a project. Nothing leaves the machine.

```bash
node scripts/feedback.mjs add --stage <stage> --source <source> [--keep "…"] [--fix "…"] [--suggest "…"] [--learn "…"] [--next "…"]
node scripts/feedback.mjs add --from <.ff/jury.json | interactions.json> [--stage <stage>]
node scripts/feedback.mjs done <f1 f2…>
node scripts/feedback.mjs next [--stage <stage>] [--mode <id>]
node scripts/feedback.mjs show
node scripts/feedback.mjs learn "<lesson>" --class <class> --evidence "<what showed it>" [--tags a,b] [--confirmed] [--replaces <id>]
node scripts/feedback.mjs recall [--stage <stage>] [--mode <id>] [--tags a,b] [--limit 5] [--candidates]
node scripts/feedback.mjs lessons [--all]
node scripts/feedback.mjs retire <id> --reason "…"
```

A checkpoint follows a milestone (stages `direction`, `hero`, `section`, `component`, `motion`, `responsive`, `final`) and names the evidence it came from (`browser`, `audit`, `strip`, `interactions`, `test`, `jury`, `comparison`, `user`). It holds at most five observations in about 120 tokens, as KEEP (what works and must survive), FIX (an observed defect, open until `done`; a suggestion is marked as one and kept apart), LEARN and NEXT. A checkpoint that is too long, vague, or written without a source is refused. A fix seen again is reported as persisting, not stored twice. `--from` drafts a checkpoint from a jury record's findings or an interaction report's failures. `next` hands the next stage its open fixes, the last NEXT and the few lessons that apply.

| Lesson class | Kept in |
|---|---|
| `project` (this client's preferences) | `.ff/lessons.json`, in the project |
| `general`, `component`, `motion`, `technical` | `~/.form-and-force/lessons.json`, beside the history |

A lesson enters the shared store as a candidate. It becomes a principle when a second project confirms it, or when a person does (`--confirmed`). Lessons whose words are 60% alike merge. A general lesson that contains a URL, an email address or a file path is refused, so nothing about one client travels to the next. The store keeps a budget of 40 principles, 60 candidates and 20 retired lessons; unconfirmed candidates expire after 180 days and principles after 540, and `retire` removes one that proved wrong. `recall` returns only the few that match the stage, mode and tags. Every command accepts `--dir <project>`, `--lessons <file>` and `--no-history` ([configuration](configuration.md#the-lessons-store)). Exit 0, 1 a refused checkpoint or lesson, 2 a usage error or an unreadable file.

## Shared modules

| Module | Used by | Does |
|---|---|---|
| `browser.mjs` | The rendered tools, and the brand renderer (`brand/build.mjs`) | Resolves Playwright, launches Chromium, parses viewports, renders boards and sheets |
| `design_facts.mjs` | `audit_page`, `sketch_board`, `uniqueness`, `direction_check` | Measures the rendered page and phrases what it finds as questions. Calibrated on 19 reference sites and 11 templates ([instrument calibration](../../research/INSTRUMENT_CALIBRATION.md)). Also builds the structural signature, compares two signatures, and holds the category's stock pages; those were calibrated on fixture pages only ([design intelligence](../../research/DESIGN_INTELLIGENCE.md)) |
| `evidence.mjs` | The rendered tools, `kit`, `force check`, `gate` | Records what ran, when, on what and what it found in `.ff/evidence.json`, only inside a build; holds tool names, times, paths and counts, never page text or screenshots |
| `input.mjs` | Every tool with options; `start`, `concept_check`, `direction_check`, `gate` and `force` for their files | Refuses an unknown option, an option without its value, and an answer file of the wrong shape, in one sentence that names the place |
| `sections.mjs` | `foundation`, `copy` | F.O.R.C.E. for one section: its fingerprint, the fit of every layout and part out of 100, and the reasons |
| `ledger.mjs` | `copy`, `compose`, `taste` | One form for what a page is made of, whichever way it was planned: the idea, what the site always and never does, and a row for each section |
| `brief.mjs` | `start`, `next` | The rules of the creative brief and of the facts under it |
| `composition.mjs` | `compose`, `flow`, `force`, `sections` | The composition grammar as rules: the shape of a content, three ways to set it, how alike two sections stand, what is wrong with a sequence, and the probe that reads a built page in the same terms |
| `lexicon.mjs` | `copy`, `slop_scan` | The worn words, vague labels, claims and counts, and how the words of a page are read out of its source |
| `limits.mjs` | `start`, `concept_check`, `audit_page`, `assets`, `jury_score`, `gate` | The six budgets one job can change, and what this job changed ([limits](../development/limits.md#adjustable-for-one-job)) |
| `taste_facts.mjs` | `audit_page`, `taste` | The probe that measures taste inside the page, and the reading of its facts against `measures.json` |
| `jurors.mjs` | `review`, `flow`, `storyboard` | The three lenses and what each marks, the pairs that check a juror's eye, the seals, the pack one juror gets, and the rules that decide a round and open the next |
| `score.mjs` | `flow`, `storyboard`, `assemble`, `seams`, `gate` | The rules of a score, the twelve shapes as checks, the drawing of a page as bars, and the contract read from the code of `ff-stage.js` |
| `icons.mjs` | `assets` | Three open icon families and one set of brand marks, at pinned versions: finds a name, checks the file's SHA-256 against the package's own list, and keeps only its shapes |
| `craft_rules.mjs` | `slop_scan` | How movement and drawings are written, as questions: a lift under every pointer, a late answer, a curve that overshoots, a drawing that does not say what it shows |
| `materials.mjs` | `assets` | Finds surfaces, light and models in two CC0 libraries, checks what arrives, and unpacks it |
| `history.mjs` | `deal`, `direction_check`, `uniqueness`, `feedback`, `start`, `force` | Reads and writes the local history and the lessons store, and keeps the store within its budget ([configuration](configuration.md#the-dealers-history)) |
| `page_probes.mjs` | `audit_page`, `interaction_check` | The probes that run inside the page: content never revealed, image presentation, listeners attached twice, animation frames at rest, the wait until nothing finite is animating, a jump that is checked to hold, and how evenly the page scrolls |
| `benchmarks.json` | `benchmark` | The Awwwards Sites of the Year it knows, with their official source, when each was checked, and what each does well |
| `deck.json` | `deal`, `direction_check` | The deck: registers, lenses, structures, narratives and media ([the deck](deck.md)) |
| `grammar.json` | `compose`, `force` | The ten properties, fourteen shapes a content can have, and <span data-count="layouts">65</span> layouts and <span data-count="openings">41</span> openings in those terms, each drawn as boxes on a wide and a narrow screen |
| `moves.json` | `taste` | <span data-count="moves">24</span> studied relationships in words, each with the kind of fact that can earn it and what it costs |
| `arcs.json` | `flow` | Twelve shapes a page can take, in five families, each with the rule that a score is checked against, what it needs and how it goes wrong |
| `techniques.json` | `flow` | Nine verbs, 37 techniques by verb with what earns each, 20 hand-offs by what crosses, the budgets of each register and the longest an act may run |
| `measures.json` | `taste`, `audit_page` | What is measured of taste, the values, what each rests on, its usual fault and the repair |
| `routes.json` | `route` | The reading routes: what every job of a scope reads, and what each mode and need adds or skips |
| `catalog.json` | `force`, `kit`, `start` | Every reference F.O.R.C.E. can hand over: <span data-count="moments">64</span> moments, <span data-count="surfaces">24</span> surfaces, <span data-count="compositions">23</span> layouts, <span data-count="sections">55</span> sections, <span data-count="treatments">2</span> treatments, <span data-count="experiences">5</span> experiences, each with its job, principle, adaptation, limits, source and the pages that run it |
| `force.json` | `force` | The retrieval's taxonomy, aliases, constraints, profiles and weights, role rules and limits |
| `sites.json` | `start`, `force` | Site-type playbooks: how a brief is recognised, the register a casual request means, the expected sections, the layouts and parts it opens with, and its twin |
| `type.json` | `start` | Typefaces with their sources, licences and pairings; the common defaults are marked so they are dealt only when nothing else fits |
