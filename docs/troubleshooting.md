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
Heavy WebGL can stall in headless Chromium, which draws it in software in the checking tools. Set `FF_GL=gpu` to draw it on your graphics chip, raise `--wait`, audit a lighter route, and check the experience in a headed browser or on a device. Say in the report what was not observed.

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

## The library

**`look` says that a site could not be photographed.**
Sites change, move and refuse automated visits. The message says which. Use another screen, or open the address yourself and add a screenshot with `library.mjs add`. `--fresh` photographs a site again when it has been redesigned.

**The picture shows a cookie notice or a loader.**
Most are dismissed or waited for. When one stays, `look <id> --fresh` often gets past a slow loader. On Linux, heavy WebGL sites need `FF_GL=gpu`; on macOS and Windows the library uses the graphics chip already.

## The page

**The page is empty when I open the file.**
Pages with ES modules or textures need a server: browsers block them from `file://`. Run `python3 -m http.server` in the folder.

**A kit part does nothing.**
Its element carries `data-ff-failed="<why>"`. The usual reasons are that GSAP or Three.js was not reached (no network, a content security policy) or that an option is not valid JSON. `kit.mjs check <page>` names it.

**The result looks like the kit's example.**
Pages under `sections/` and `compositions/` are there to be read, not copied with their words and colours, and a part is meant to be changed. Say so, and ask for the idea of your subject to come first.

**The page shows its opening every time, or never.**
`opening` plays once in a browser session, and not at all when everything has already arrived or the visitor prefers reduced motion. To see it again while working, open a new private window, or film it: `motion_strip.mjs <page> --trigger load --span 4000 --rate 1`.

## Upgrading from 0.5

0.6.0 is another design, not an extension ([decisions](development/decisions.md)). `.ff/` folders of earlier versions are not read any more and can be deleted, as can `~/.form-and-force/history.json` and `lessons.json`. Scripts such as `start`, `next`, `gate`, `foundation`, `force` and `jury_score` are gone, and so is the hook that kept a session open. If you relied on one of them, install 0.5.2 from its [release](https://github.com/erenthedeveloper0/form-and-force/releases).

## This repository's checks

**A test is skipped.**
Tests that need Node skip without it, unless `FF_REQUIRE_NODE=1` is set (CI sets it). Browser tests skip unless `FF_PLAYWRIGHT_DIR` points at a Playwright install. A skipped test is reported as not run, never as passed.

**The validator rejects an image.**
Every image, video or font needs recorded provenance. A rendered brand file must match the hash in `brand/manifest.json`: re-render it with `node brand/build.mjs` instead of editing it. A new third-party file needs an entry in `ALLOWED_MEDIA` in `tooling/validate_repository.py` with its licence basis, and third-party screenshots are never committed.

**`site/build.py` fails on a link.**
Every link in the documentation has to resolve, including anchors. The message names the page and the link. A Markdown file under `docs/` that `site/nav.json` does not list also fails the build, so that no page is published without navigation.

**`tooling/sync_docs.py --check` fails.**
A generated table or number in the documentation no longer matches its source (the kit, the library, the atlas). Run `python3 tooling/sync_docs.py` and commit the result.
