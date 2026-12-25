# Troubleshooting

Problems people are likely to meet, and what to do about each. If yours is not here, see [support](../SUPPORT.md).

## Installing the plugin

**`claude plugin marketplace add` fails, or the plugin is not found.**
Check the spelling: the marketplace is `erenthedeveloper0/form-and-force` and the plugin is `form-and-force@form-and-force`. From a local clone, pass the path to the clone's root (the folder that contains `.claude-plugin/`), not the `skills/` folder. `claude plugin validate --strict .` in the clone shows whether the manifests are readable.

**An update does not arrive.**
A release reaches users only when the `version` in `.claude-plugin/plugin.json` increases. Run `claude plugin update form-and-force@form-and-force`. A local-path marketplace is read in place, so a `git pull` in the clone is the update.

**`--marketplace` is not recognised.**
`claude plugin install form-and-force --marketplace …` needs Claude Code 2.1.292 or later. Use the two-step `marketplace add` and `install` instead, or update Claude Code.

## The skill does not load

**Claude answers without using the skill.**
In the plugin, the prompt hook decides: test what it makes of your words with `node skills/form-and-force/scripts/activate.mjs "<your prompt>"`. It leaves engineering tasks, questions, writing and reports that something is broken alone on purpose. Check that `FF_ACTIVATE` is not `off`, and that `/plugin` shows the plugin enabled (a ZIP or a copied skill has no hooks and loads from its description). Invoke it explicitly with `/form-and-force:form-and-force` (as a personal skill, `/form-and-force`).

**A copied skill is not found.**
The folder must be named `form-and-force` and contain `SKILL.md` directly: `~/.claude/skills/form-and-force/SKILL.md`, not `~/.claude/skills/skills/form-and-force/`.

**A claude.ai upload is rejected.**
Upload the ZIP built by `tooling/package_skill.py` or attached to a release, not a ZIP of the whole repository. The archive must hold one folder, `form-and-force/`, with `SKILL.md` inside it. Uploads have not been tested by the maintainers; please [report](../SUPPORT.md) what you see.

## The rendered tools

**"Playwright not found."**
Run `node skills/form-and-force/scripts/browser.mjs setup` once: it installs the driver into the skill's own cache and uses the browser you have. `browser.mjs doctor` says what it finds. Or install Playwright in the project or a directory of your own and point `FF_PLAYWRIGHT_DIR` at it ([installation](installation.md#optional-rendered-tools)). Never install it globally.

**"Could not launch Chromium."**
Run `npx playwright install chromium` in the directory where Playwright is installed, or set `FF_CHROMIUM_PATH` to an existing Chromium or Chrome for Testing binary. On Linux, `npx playwright install --with-deps chromium` also installs the system libraries.

**The audit hangs or shows only a loader.**
Heavy WebGL can stall in headless Chromium, which draws it in software. Set `FF_GL=gpu` to draw it on your graphics chip, raise `--wait`, audit a lighter route, and check the experience in a headed browser or on a device. Say in the report what was not observed.

**`motion_strip` says it could not reach the trigger's element.**
The selector did not match a visible element within 8 seconds. Check the selector, and use `--before` when something has to be opened first (a menu before its item). When the moment comes only after a while, `--until <selector>` waits for it.

**`interaction_check` fails a step that looks right in the browser.**
After each action it waits until nothing finite is animating, up to `--settle` (2500 ms by default). Motion driven by a hand-written `requestAnimationFrame` loop is invisible to that wait, so the check can run before the state arrives: give that step a `wait:<ms>` in the inventory. If the selector in the plan no longer exists, correct the plan. Never mark around a failure: the failure screenshot (`fail-<id>-<width>-<motion>.jpg`) shows what the page looked like when the check ran.

**An interaction is reported NOT RUN.**
Either it starts with a hover at a touch width (give it a `touch` path, a tap, or show its content without hover), or it lists only `viewports` that were not part of the run (add one to `--viewports`). NOT RUN is never counted as passed.

**Hover effects are missing in a strip at a narrow width.**
That is correct: under 900 px wide the page is emulated as a touch device, where `(hover: hover)` styles do not apply. It is how the page behaves on a phone.

## The static scan

**`slop_scan --strict` exits 2.**
There was no C finding, but some template files were not read (their format has no rules, or they were too large). The files are listed. Read them by hand against the floor's failures and name them in the report, or exit 2 is the honest result. It also exits 2 when the path you gave is not a directory.

**The scan reports zero findings on a project you know has problems.**
Check the coverage line first: `empty` means nothing was read. Then remember what it cannot see: composition, rendered behaviour, and anything a template helper prints at render time. A clean scan is not a compliment.

## The dealer

**Every hand avoids the cards I want.**
That is the history at work: the dealer steers away from the last two hands and from what recent projects committed to. Pass `--no-history` for an unconnected deal, or delete `~/.form-and-force/history.json` to start over ([configuration](reference/configuration.md#the-dealers-history)).

**A swap is refused.**
A swap needs a reason of at least twelve characters that says why the card cannot apply to this project, and each frame may be swapped once.

## The kit first

**The gate says a section "was written again, not built from the piece".**
The ledger compares the layout rules on the page with those of the piece the section began from, and almost none are left. Usually the page was rewritten in a new file beside the assembled one. `node foundation.mjs section <id>` prints the section's markup and styles with their lines, so they can be changed where they are. If the piece really was wrong for the content, set `"take": "bespoke"` in `.ff/kit.json` and say why.

**`foundation.mjs assemble` stops because the page is there already.**
It never writes over a page. Give `--out` another name and move the sections across, or add `--force` when the page may go.

**A kit part is asked for that the page no longer needs.**
Name it under `"not"` for its section in `.ff/kit.json` with the reason, and `kit.mjs check` and the gate stop asking for it.

**The benchmark's site does not open.**
Some winners are offline, replaced or refuse an automated visit. The card says which. `benchmark.mjs look` then has nothing to show: choose another with `node benchmark.mjs use <slug>`, or keep it and say in the report that nobody looked at it.

## Upgrading from 0.5.2

**`start.mjs` no longer asks for seeds, treatments and a taste brief.**
A page, a site and a section begin from one creative brief and the kit ([kit first](guides/kit-first.md)). `node start.mjs "<brief>" --explore` is the way of 0.5.2, and `--deal` still deals frames at once. A build that an earlier version started keeps its own stages and checks.

## Upgrading from 0.5.0

**A job that 0.5.0 opened is stopped by the `clone` check.**
Its frame can still be chosen. Its sketches began as a copy of a kit layout, though, and a page that stands like one is refused since 0.5.1. Draw the opening from the idea, or start again with `--force`.

**`jury_score` refuses the record of a finished round.**
The concept has a mark of its own now. Mark the page again from the same evidence, starting from `jury_score.mjs template`.

**A script of yours fails on a tool it used to run.**
An option the tool does not know is an error (exit 2) instead of being ignored, and `audit_page.mjs` exits 1 when a page cannot be opened.

## Upgrading from 0.4.0

**The session keeps going after Claude says it is done.**
That is the finish gate: a build `start.mjs` began is finished when the evidence says so. Claude is told what has not run, in order, with the command for each. If you accept the work as it is, say so; Claude records your words with `gate.mjs --done` and the gate lets the session end. It never blocks more than eight times, never blocks a stop that changes nothing, and never blocks a question to you. `FF_GATE=off` turns it off everywhere.

**The gate asks for a verdict on references.**
F.O.R.C.E. handed the chosen frame a few references; after the build, each gets one word (used, adapted, unused, redundant, failed or generic): `node force.mjs feedback <ids> --verdict <word>`. The verdicts are kept for a person to review and never change the ranking on their own.

**`start.mjs` refuses to start.**
A plan already exists in `.ff/`. `start.mjs show` prints it; `--force` deals a new one over it.

**`slop_scan` reports `copy-residue` or `slop-words-over-budget`.**
Both are defects: text a tool left in the page (an assistant's aside, a bracketed slot, a layout's sample caption), or a page written in the generated register. Write the subject's words. Sample content you keep on purpose is labelled as a sample in a way the visitor reads, not with the layout's placeholder text.

## Upgrading from 0.3.0

**A direction that passed in 0.3.0 fails `direction_check`.**
0.4.0 bounds how far a direction is pushed. Add to the direction file the conventions a visitor relies on, each kept or bent with a reason (`subject.expectations`: two at M, three at L and XL), and to each frame the sections where its device is spent (`spend`) and what it leaves plain (`restraint`). The mode's "Keep convention" line in `project-modes.md` is the place to start, and `direction_check.mjs template` shows the shape ([direction.md §3](../skills/form-and-force/references/direction.md#conventions-to-keep-and-where-the-device-is-spent)).

**`jury_score` refuses a record "marked on the eight-dimension rubric" or "the nine-dimension rubric".**
The jury marks ten dimensions since 0.5.1, with one for the concept, and an older record cannot be converted honestly. Mark it again from the same evidence, starting from `jury_score.mjs template`. Run `interaction_check.mjs` first: the new record asks for its result.

**`feedback` refuses a checkpoint.**
A checkpoint names its stage and the evidence it came from (`--source`), holds at most five observations in about 600 characters, and names what is seen rather than a feeling ("make it pop" is refused). A general lesson that holds a URL, an email address or a file path is refused too: write the principle, and keep the case in the project with `--class project`.

## This repository's checks

**A test is skipped.**
Tests that need Node skip without it, unless `FF_REQUIRE_NODE=1` is set (CI sets it). Browser tests skip unless `FF_PLAYWRIGHT_DIR` points at a Playwright install. A skipped test is reported as not run, never as passed.

**The validator rejects an image.**
Every image, video or font needs recorded provenance. A rendered brand file must match the hash in `brand/manifest.json`: re-render it with `node brand/build.mjs` instead of editing it. A new third-party file needs an entry in `ALLOWED_MEDIA` in `tooling/validate_repository.py` with its licence basis, and third-party screenshots are never committed.

**`site/build.py` fails on a link.**
Every link in the documentation has to resolve, including anchors. The message names the page and the link. A Markdown file under `docs/` that `site/nav.json` does not list also fails the build, so that no page is published without navigation.

**`tooling/sync_docs.py --check` fails.**
A generated table in the documentation no longer matches its source (the deck or the atlas). Run `python3 tooling/sync_docs.py` and commit the result.
