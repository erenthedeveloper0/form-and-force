# Tools

The skill ships <span data-count="tools">15</span> command-line tools and <span data-count="shared-modules">15</span> shared modules. They need Node 18 or newer and no packages. All of them are optional, print their usage with `--help`, and can be run without an agent. In a session Claude runs them from `${CLAUDE_SKILL_DIR}/scripts`; here they are written as if you stood in `skills/form-and-force/scripts`.

| Tool | For | Browser | Network |
|---|---|---|---|
| [`look`](#look) | Seeing the page you are building | Yes | The page |
| [`library`](#library) | Finding, opening, filming and rebuilding references | For `look`, `film`, `compare`, `awwwards` | The site you open; the public lists of awwwards.com for `awwwards` |
| [`assets`](#assets) | Photographs, surfaces, light, models, icons | Optional | Open collections |
| [`draw`](#draw) | Drawings at true size, marks, real streets | No | `place` only |
| [`kit`](#kit) | Parts that already work | For `look`, `check` | GSAP and Three.js from their CDN, when a part is played |
| [`motion_tokens`](#motion_tokens) | Durations, curves and a spring from one character | No | No |
| [`palette`](#palette) | A palette whose text pairs pass contrast | No | No |
| [`motion_strip`](#motion_strip) | A movement as a strip of frames | Yes | The page |
| [`audit_page`](#audit_page) | The deep check of a rendered page | Yes | The page |
| [`interaction_check`](#interaction_check) | Every trigger played, repeated and interrupted | Yes | The page |
| [`slop_scan`](#slop_scan) | Habits and defects in source code | No | No |
| [`inspect_repo`](#inspect_repo) | What an existing project is made of | No | No |
| [`contact_sheet`](#contact_sheet) | A folder of pictures as one sheet | Yes | No |
| [`browser`](#browser) | Finding or installing the browser driver | It is that | `setup` only |
| [`activate`](#activate) | The plugin's hook | No | No |

**Exit codes**, for all of them: 0 done, 2 a wrong option or a missing input, with the reason. Where 1 has a meaning it is given below.

## See and find

### look

```bash
node look.mjs <file | folder | url> [--out <folder>] [--only desktop,phone,scroll] [--stops 12] [--at "<selector>"]
node look.mjs <file | folder | url> --use "<step>; <step>; …" [--only desktop,phone] [--at "<selector>"]
```

Opens the page at 1440×900, 834×1112 and 390×844, scrolls it as a visitor would, and writes `desktop.jpg`, `tablet.jpg` and `phone.jpg` with every screen on them (default folder `.ff/look`). A fourth picture, `scroll.jpg`, has a row for every way from one section into the next and for every scene that is held while one scrolls, each at five stops of the scroll (two rows for a long one). It asks for the pictures to be seen first as a row of stamps. Then it prints the length of the page, its words and typefaces, how each screen is built with its subject taken away ("a picture to the edges, large words at the left"), how each join is made and which held scenes stand still, **faults**, **details** and **questions** ([Quality](../guides/quality.md#looking)). `--only scroll` films the joins alone, `--only scroll-phone` on a phone. `--at` photographs one section. The exit code is 0 even with faults: the list is information, and the pictures are the point.

Contrast is computed from the styles for words on a plain ground, and measured in the pictures for words over a photograph, a film or a canvas. The second is a fault only when a line is clearly unreadable (under 2.8, or 1.9 from 24 px on); what is merely weak stays a matter for the eye. A page that grows wider than a phone on the way down is reported with the element that sticks out. When four or more screens in a row are one picture to somebody who scrolls past, it asks what is new on each; it compares them coarsely, by 640 points of colour, and a page that keeps one object on one ground is meant to be asked. If the page has an opening, the pictures are taken after it and the command that films it is printed.

`--use` does what a visitor does, one step after the other, with a mouse at 1440 and with a real touch at 390, and photographs the page after each step (a drag also half way): `use.jpg` and `use-phone.jpg`. The steps:

| Step | Example |
|---|---|
| `drag <from> <to> [<to> …] [in <ms>]` | `drag 80%,50% 20%,50% in 900`, `drag .knife .word` |
| `click`, `hover <what>` | `click nav a:nth-child(2)`, `click "Send it"`, `click 50%,40%` |
| `type <where> "<words>"` | `type #name "Ada"` |
| `key <Key> [x<times>]` | `key ArrowRight x3`, `key Shift+Tab` |
| `scroll <px, share, or what>`, `wheel <px>`, `wait <ms>` | `scroll 40%`, `scroll #price`, `scroll end` |

A place is a share of the screen, a selector, or in quotes the words on the thing, and a semicolon or a new line stands between two steps. For each step it says how much of the screen changed, whether it went back when it was let go, and where the focus is. What moves by itself, such as a turning lamp, is measured before the first step and left out. **Faults** are a step the page did not answer, a step that could not be done and what lay in its way, a focus that is off the screen or does not show, a frame that was pushed aside by the focus, a page that grew wider than the phone, script errors, and words that became unreadable. A thumb does not hover and has no keys, so those steps are left out for it. It takes 10 to 30 seconds. An unknown step ends with exit code 2 and a list of the known ones. A closer check of drags, triggers and clean-up is [`interaction_check`](#interaction_check).

### library

```bash
node library.mjs find "<what you are after>" [--role hero] [--n 5]
node library.mjs look <id[/screen]> [...] [--fresh]
node library.mjs look <url>
node library.mjs moves "<what should happen>" [--n 4]
node library.mjs film <site | url> [--fresh]
node library.mjs awwwards "<subject, and what it should be like>" [--n 8]
node library.mjs compare <id/screen | picture> <page | url> [--at "<selector>"]
node library.mjs add <picture | folder>
node library.mjs describe <id> --role hero --see "…" --use "…" [--tags a,b] [--kind a,b]
node library.mjs list
```

`find` reads the index only and is instant, and marks what is your own and what is already on this machine. `look` photographs the live site the first time and keeps the pictures in `~/.form-and-force/library`; it prints the files to open and the measures of type and pictures. `moves` searches the written movements. `film` photographs a live site from its first moment and then down the page, into one sheet in the same folder; it takes about half a minute. `awwwards` reads the public lists of awwwards.com, one page after another and each at most once a day, and prints the sites that fit with their address and the honour that their page there names, and one sheet of their pictures; Claude uses it only for somebody who wants a reference from there. `compare` writes one image with the reference and the build side by side. See [References](../guides/references.md).

## Get material

### assets

```bash
node assets.mjs search "<2-4 words>" [--count 12] [--source commons|wordpress|openverse|all] [--orientation landscape|portrait]
node assets.mjs get <id> [...] --to <image folder> [--widths 1200,2400] [--image-kb 700]
node assets.mjs material search "<what it is made of>" [--kind surface|light|model] [--count 8] [--source polyhaven|ambientcg|all]
node assets.mjs material get <id> [...] --to <folder> [--size 1k|2k]
node assets.mjs icons search "<meaning>" [--set lucide|tabler|phosphor|marks]
node assets.mjs icons get <name> [...] --to <folder> [--stroke 1.5]
node assets.mjs credits [--to <image folder>]
```

Photographs come from Wikimedia Commons, the WordPress Photo Directory (large pictures of today, all CC0, none with a face in it) and Openverse, only under licences that allow commercial use and changes (CC0, public domain, CC BY, CC BY-SA). `search` writes a numbered contact sheet to `.ff/assets/`; `get` writes WebP at the widths you name when a browser is available, and `credits.json` with the line each picture has to carry. Surfaces, measured light and 3D models come from Poly Haven and ambientCG and are CC0. Icons come from one family at one line weight, as symbols in one file. Only the search words leave your machine.

### draw

```bash
node draw.mjs object <kind> [--size 160x80x74] [--dims off] [--says "No. 4"] --to <file.svg>
node draw.mjs mark <field|mirror|cut> (--initials RK | --path "M…" --box "24 24") [--on page|colour|ink] --to <file.svg>
node draw.mjs place --at <lat,lon> [--across 900] [--marks "lat,lon=Name; …"] [--route "lat,lon; …"] --to <file.svg>
node draw.mjs list
```

One SVG in the page's own colours (`--colours "#ground,#ink,#accent"` or `--tokens <tokens.css>`). `object` draws to scale and can say its measures. `place` draws the real streets, water and parks from OpenStreetMap; its credit is part of the drawing and has to stay readable. Exit 1: the map service did not answer.

### kit

```bash
node kit.mjs for "<subject: what it does, how it feels>" ["<the next direction>" …] [--n 4] [--words]
node kit.mjs for                                  # what the things in the kit are about, in seventeen lines
node kit.mjs find "<what is needed>" ["<the next need>" …] [--n 6] [--kind moment|surface|section|idea] [--words]
node kit.mjs look                                 # five pictures of the whole kit, then a line for every entry
node kit.mjs look <id> [...] [--fresh]
node kit.mjs show <id>
node kit.mjs add <part> [...] [--to <folder>]
node kit.mjs check <page> [--widths 1440,390]
node kit.mjs list [--kind …]
```

`look`, `for` and `find` begin with what there is to see. The first line of `for` and `find` is a picture to open, with three stills of every entry the answer names, laid out under each need. It is put together from the kit's own overview, in about two seconds the first time, and kept in `~/.form-and-force/kit/asked/`. Without a browser the overview sheets are named instead. `--words` leaves the pictures out, and `--json` has none.

`for` answers a direction, before there is a plan. It compares the words with what each entry stands for (its verbs, its character, whom it suits), says which of them it met, and keeps parts and experiments apart. When hardly a word is known it says so. Under it stand the things the kit is about, such as *two that meet* or *what is hidden, and comes to light*, each with its entries, for the reader who knows better than a comparison of words; and last the question what of it makes one's own idea larger, with the three ways to go on: made, turned and set in.

`find` answers a need in everyday words with what each part does, needs and is not for, and how loud it is. Several needs, each in quotes, are answered one by one. The order is a guess from words: judge by the lines. A part has to share at least two words with a longer need, so the answer is often short, and sometimes that there is none; the names further off are listed. An idea that left the kit, or is better written by hand, is answered with how to do that. Experiments are listed apart, under the parts, each with the thought behind it and never as the answer to a need. `show` names the source file to read, what the part has been joined with, and whether a whole site can be built on it. A wide wish ("something for the first screen") is answered with everything that has its place there. `look` without a name is the whole kit at a glance, beginning with what can carry a whole site; with one it plays a part on the kit's own page and writes it as a row of pictures: in time, along the scroll, or under a hand, whichever moves it. `add` copies the loader and the named parts, by default to `public/ff-kit`, else `ff-kit`; an experiment it refuses, and says how to go on from it. Parts that a project has from an earlier version stay in it and go on working, and two loud parts on one page are questioned. `check` plays the page: every part mounts, nothing fails or stays hidden, also under reduced motion, surfaces draw, and removing them leaves nothing behind. It fails on a page that is still an experiment of the kit. Exit 1: something failed. The entries are listed in [the kit](kit.md).

## Decide values

### motion_tokens

```bash
node motion_tokens.mjs --action dab|flick|glide|float|punch|slash|press|wring [--flow bound|free]
node motion_tokens.mjs --weight 0.7 --time 0.3 --space 0.2 --flow 0.6
```

Prints CSS custom properties: durations by job, curves for entering, moving and leaving, a spring, travel, stagger, and the block for reduced motion. `--json` and `--prefix` change the form.

### palette

```bash
node palette.mjs [--strategy <id>] [--hue <deg>] [--avoid 30,140] [--seed <text>]
node palette.mjs strategies
node palette.mjs check <ground hex> <ink hex>
```

Computes a palette in OKLCH from a strategy and a hue, and corrects it until every text pair passes WCAG contrast. Give it the hue the subject has. Without one it only avoids the hues generated pages keep returning to.

## Test

### motion_strip

```bash
node motion_strip.mjs <page> --trigger load | scroll:<from>-<to> | hover:<sel> | click:<sel> | focus:<sel> | key:<Key>
     [--before <trigger>] [--until <sel>] [--span <ms>] [--frames 10] [--interrupt <ms>] [--exit undo] [--viewport WxH] [--reduced]
```

Plays one moment in slow motion and lays its frames out as `strip.jpg`, beside a list of what animated: target, properties, duration, delay and curve. `--interrupt` turns it round halfway, which shows whether a movement continues from where it is or jumps.

### audit_page

```bash
node audit_page.mjs <page> [more pages] [--viewports all | 1440x900,390x844] [--focus-steps 30] [--no-reduced]
     [--image-kb 700] [--images-kb 3500] [--script-kb 900] [--json]
```

For a review or before a launch: console errors, overflow by element, letters cut off, words on words, words over a picture where they cannot be read, focus order, landmarks, names, contrast, dead links, pictures that are broken, stretched or too heavy, content that never becomes visible, LCP, layout shift, long tasks and uneven scrolling. It writes `first.jpg`, `flatplan.jpg`, `sheet.jpg` and `report.json`. It judges no design. Exit 1: a page could not be opened.

### interaction_check

```bash
node interaction_check.mjs <page> [--plan interactions.json] [--viewports 1440x900,390x844] [--repeat <n>] [--no-probes] [--no-reduced]
node interaction_check.mjs template
```

Without a plan it operates the page's own menus, tabs and dialogs, and looks for errors, handlers attached twice and animation frames that run at rest. With one, it plays every interaction you list: once, repeated, interrupted, at each width, by touch, and with reduced motion. `template` prints a plan with every action and check it understands. Exit 1: something failed.

### slop_scan

```bash
node slop_scan.mjs [folder] [--strict] [--allow <id,id>] [--max <n>] [--json]
```

Reads source files and HTML templates (Blade, ERB, EJS, Twig, Jinja, Handlebars, Liquid and others). **A** findings are habits that need a reason, **B** several of them together, **C** defects. `--allow` lists habits a page uses on purpose. `--strict` exits 1 on a defect and 2 when some templates could not be read, which are named.

### inspect_repo

```bash
node inspect_repo.mjs [folder] [--json]
```

A read-only inventory: framework, package manager, styling, component and motion libraries, routes, tokens, fonts, assets, tests, git state. It never opens environment or credential files; it only says that they are there.

### contact_sheet

```bash
node contact_sheet.mjs <folder> [--out sheet.jpg] [--height 300]
```

## Set up

### browser

```bash
node browser.mjs doctor
node browser.mjs setup
```

The rendered tools look for Playwright in the project, in `FF_PLAYWRIGHT_DIR`, and in the skill's cache (`~/.cache/form-and-force/playwright`), and drive Playwright's Chromium or the Chrome, Edge, Chromium or Brave that is installed. `setup` puts the driver into the cache, never globally and never into a project, and downloads Chromium only when no browser starts.

### activate

```bash
node activate.mjs --hook
node activate.mjs "<prompt>" [--json]
```

The plugin's prompt hook. The second form shows what it makes of a prompt. It never blocks one, and `FF_ACTIVATE=off` silences it.
