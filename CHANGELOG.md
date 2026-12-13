# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

Visual excellence and interaction reliability. 0.3.0 could reject a generic page; it could not tell a costume from a direction, and it could not tell whether an animation still worked after the first time. This version bounds how far an idea is pushed, re-weights the jury toward what makes a finished site excellent, proves that interactions fire by doing them, adds what the method lacked about components, sections, images and transitions, and lets the work learn between stages and between projects without the instructions growing. The method changes, so the next release is a minor version. No paid model evaluation has been run on it.

### Added
- **Bounded distinctiveness.** The direction file names the category's conventions a visitor relies on and keeps or bends each with a reason (`subject.expectations`), and each frame says where its device is spent (`spend`) and what it leaves plain (`restraint`). `direction_check.mjs` fails a device spent in every section, or every convention bent, outside Radical, and warns above the register's usual share. An editorial agency's site can read as editorial without becoming a magazine ([direction.md §3](skills/form-and-force/references/direction.md#conventions-to-keep-and-where-the-device-is-spent)). Every project mode names the conventions it keeps.
- **`interaction_check.mjs`**, which plays the trigger inventory (`.ff/interactions.json`) in a real browser: once, repeated, interrupted, at every width (a narrow one as a touch device) and under reduced motion, waiting until nothing is animating instead of sleeping. It reports a trigger that does not reach its state, listeners, observers, intervals, tweens or ScrollTriggers that grow from one cycle to the next, and a page left invalid by an interruption. Without an inventory it still probes for errors on load, handlers attached twice, animation frames at rest, content never revealed, and disclosures, tabs and dialogs that do not open, close or keep focus. Its probes live in a new shared module, `page_probes.mjs`.
- **`feedback.mjs`**: a checkpoint after each milestone, in five observations and about 120 tokens (FEEDBACK, KEEP, FIX, LEARN, NEXT), from evidence that was looked at, with defects kept apart from suggestions and fixes tracked until they are done. Lessons are kept in five classes: a client's preferences stay in the project, and the rest go to a small local store (`~/.form-and-force/lessons.json`) as candidates that become principles only when a second project or a person confirms them. Similar lessons merge, unconfirmed ones expire, and the store keeps a fixed budget. Nothing leaves the machine.
- **Three checks in `audit_page.mjs`** for what a still image hides: content that never becomes visible once scrolled into view (with full and with reduced motion), images stretched out of proportion or shown larger than their files, and a page that scrolls inside an element, so the evidence saw one screen.
- **`references/component-craft.md`**: building a component in two layers, a reliable interaction foundation and a visual construction made for the project; reasoning from the content before choosing a pattern; navigation, media, sliders, marquees, disclosure, tabs, filters, forms, buttons, cursors, text and loaders; a finish checklist.
- **`references/craft-curriculum.md`**: how award juries judge and how this skill differs, and twelve disciplines of a finished site, each as a principle, why it works, when it applies, how to build it and how it fails. It names no site and copies no work.
- **New sections in the references:** composing every section from its content and a section ledger (composition §12–13); the media plan, sourcing and rights, and presenting images (colour-and-imagery §12–14); the motion system's roles and triggers (motion-direction §13); proving that every trigger fires, and route transitions with re-initialisation (motion-craft §15–16); feedback between stages and the lessons kept (repository-workflow §10).
- **`assets/page-plan.md`**: the conventions kept, a ledger with one row per section and a media plan with one row per image, written before building L and XL work. The motion score gains a trigger inventory and the component spec a finish list.
- **Research:** a study of complete award-recognised sites ([site study](research/SITE_STUDY.md)) and of a public component library's catalogue, licence and gaps ([component research](research/COMPONENT_RESEARCH.md)). Only principles were taken: no code, markup, assets or copy. The awards' published criteria were re-read from their own pages.
- **Tests:** `tests/test_feedback.py`; a fixture pair for the interaction check (`interactions-sound.html`, `interactions-broken.html` with one planted defect per probe, and `tests/fixtures/interactions/harbour.json`); a page of images presented well and badly; cases for the costume, the conventions, the new rubric, the interaction check's hold on the jury, and malformed input.

### Changed
- **The jury marks nine dimensions**: art direction 16, composition 14, motion and transitions 16, imagery and media 12, components and interaction 12, specificity and coherence 10, typography 7, originality 5, finish 8. It still ships at 86, now with art direction at least 12, composition 10, motion 12, components 9 and specificity 8. Originality is small because the twin test, the uniqueness gate and the disqualifiers already reject generic work: a page can be original and fail, but it cannot be generic and pass. Weak originality still redirects. A record on the first rubric is refused with a pointer to a new template, since its weights cannot be converted honestly.
- **Broken animation states** are a disqualifier, the fourteenth. The jury's evidence includes the interaction check: when it fails, the failure must be recorded as a disqualifier and the components mark cannot be strong, and a strong components mark must cite what was operated. The cold read asks what a visitor came to do.
- **The verdict follows the cause**: art direction, composition or motion under its minimum is rework; components under its minimum is refinement.
- **Routes:** L and XL work reads the curriculum and fills the page plan; every build reads the component craft's foundation and the floor reads the trigger proof; a `transitions` need routes page and route transitions.
- **Floor gates G7 and G8** cite the interaction check as evidence.

### Fixed
- **A jury record, direction file or history that was valid JSON but not an object** crashed `jury_score.mjs` and `direction_check.mjs` with a TypeError (exit 1, the code for a failed check), or was read as an empty direction that failed. `deal.mjs record --direction` and `uniqueness.mjs` had the same assumption. Each now says what the file should be, and exits 2.
- **`deal.mjs --register Composed`** said the register was required, because the value was compared without lowering its case. Registers are read in any case, and a wrong one is named.
- **`motion_strip.mjs --clip`** was ignored for `load` and `scroll`: the clip was computed only around an element trigger. It now frames the selector for every trigger. Out-of-range `--frames`, `--span` and `--wait` are refused before a browser opens.
- **Pages that scroll inside an element** were measured as one screen long, and their flatplans looked like one-screen pages. The audit names the scrolling element and says the evidence is partial.
- **Documentation that disagreed with the code:** the research still said the jury marks ten dimensions and pointed at dimensions that no longer exist; the reviewing guide named a "concept dimension" the rubric does not have; `jury_score.mjs rubric` printed the top band as 95–99%, leaving out full marks.

## [0.3.0] - 2026-12-12

Design intelligence. The method gains what 0.2.3 lacked to keep projects apart and to make the jury's judgement checkable: reading routes held as data, a narrative card in every hand, a check on written directions before they are drawn, a structural signature of the built page with a uniqueness gate, and a jury that marks eight dimensions out of 100 and has its verdict computed from the marks. The diagnosis, the comparison with another public design skill, and what is still unproven are in [design intelligence](research/DESIGN_INTELLIGENCE.md). The method changes, so this is a minor version. No paid model evaluation has been run on it.

### Added
- **Reading routes** (`scripts/routes.json`, `scripts/route.mjs`). Which reference is read, which sections, before which stage, for each scope, mode and kind of work. `route.mjs check` proves that every reference and template is reachable, that every section named exists, and that no mode both adds and skips a file. `SKILL.md` is a router: its loading table is replaced by the route.
- **Narratives**: 12 cards in 6 families in `deck.json`, the order the page is read in. Every frame is dealt one, from a different family, away from the last two hands; `deal.mjs swap --part narrative` swaps one. Narratives are drawn after the other cards, so an existing seed deals the same lenses, structures and media as before.
- **A subject model.** The facts are written as facts, assumptions and unknowns, and only facts can carry a device.
- **`direction_check.mjs`**, run on `.ff/direction.json` before sketching: refuses a mood instead of a device, a device carried only by assumptions, too few facts, two frames from one family or one structure, a frame that is the twin in a new skin, a missing medium and a thumbnail that describes only style; warns when a direction repeats a recent project.
- **A structural signature** from `design_facts.mjs`: the kind of opening, its media and calls to action, the alignment, the lead medium, the order of section kinds, the share of stock sections, card rows, surface, ground and motion. Compared, field by field, with four stock pages (centred landing, split landing, banner and grid, metric dashboard).
- **`uniqueness.mjs`**, the uniqueness gate: compares a page's or a board's structure with the stock pages for its mode, the direction it was committed to and recent projects. A page close to a stock page fails at the registers that must reach unless the direction justifies it, and only warns at Quiet. `--remember` adds the built structure to the history.
- **`jury_score.mjs`**: checks the jury's record (`.ff/jury.json`) against the evidence and computes the verdict. The builder is refused as juror; a mark must sit in the band its words name; a finding must name an element, a measurement and a change; missing widths are refused; a verdict more lenient or stricter than the marks is refused; rounds are compared.
- **Two questions in `audit_page.mjs`**: a page whose sections follow the stock sequence, and a page whose only idea is its first screen.
- **Contextual scan rules** in `slop_scan.mjs`: the stock call-to-action pair, the icon-card grid, the fragment headline, the empty demo, and a page that checks whether it is being measured (a failure). `--direction <file>` reads the direction's reasons for a finding; a C finding cannot be excused.
- **Rendered defects** in `audit_page.mjs`: broken and still-loading images, font faces that failed to load and elements rendered in a fallback face, and overflow by element, with the pixels past the edge.
- **`--viewports jury`** (1440, 1280, 1024, 768 and 390) and `--viewports quick` in `audit_page.mjs`.
- **Tests:** `tests/test_design_intelligence.py`, a good direction file and a jury record as fixtures, five fixture pages of different kinds for the signature, and a page with planted defects.
- **Documentation:** [design intelligence](research/DESIGN_INTELLIGENCE.md) in the research, the knowledge map in `ARCHITECTURE.md`, the narrative tables in the deck reference, and the four new tools in the tools reference.

### Changed
- **The jury marks eight dimensions out of 100**: originality 20, specificity 15, art direction 15, composition 15, typography 10, authenticity 10, motion 10, craft 5. It ships at 86 or more, with originality at least 16, specificity 12, art direction 11 and composition 11. Each mark encodes a word band, so the number never stands alone. Disqualifiers are graded by the verdict they force. The ten dimensions of 0.2.3 map onto the eight in `jury.md` §6.
- **The jury's evidence** is set by scope: all five widths for large work, and the uniqueness report and the rendered defects for all of it.
- **The sketch board** measures structure as well as pixels: each pair of frames gets a structural similarity and the fields it shares, and `board.json` keeps each frame's facts and signature so `uniqueness.mjs` can read it.
- **`deal.mjs record --direction`** records the cards of the chosen frame from the direction file, its declared structure and its narrative, and says when they differ from the dealt hand.
- **The history** stores each committed direction's narrative and declared structure, and the built page's structure. It stores no page text, no screenshots and no path, and it only ever warns.
- **The register** changes what earns a mark, never the thresholds.

### Fixed
- **Text inside a closed `<details>`** was measured as colliding with what lay over it, although it is not on screen.
- **Overflow offenders** listed every descendant of a wide element, and elements inside a container that scrolls on purpose. Only the outermost offender is named now, with how far past the edge it runs.

## [0.2.3] - 2026-12-12

The documentation site gets a landing page of its own and moves under `docs/`, and every address it had before redirects to the new one. It now deploys itself from `main`, and a deploy can no longer leave a browser showing new pages with the previous stylesheet. The skill, its tools and the creative method are unchanged: what installs is the same as 0.2.2 apart from the version number.

### Changed
- **The site has a landing page, and the documentation moved under `docs/`.** The root is now a dark landing page built from the brand's fold, cut into slabs, with the method in its own order: why it exists, then Decide (a hand dealt from `deck.json`, and dealt again in the browser), Build (the eight tools), Judge (the ten gates, ten dimensions and four verdicts), then how to install it and its status. Every word on it comes from `SKILL.md`, the references, the README or the documentation. The documentation is at `docs/`, and every address it had before still answers, with a redirect that keeps the `#section`.
- **The documentation's design** is rebuilt on the brand: a fixed rail with each page's sections, which becomes a sheet on narrow screens, a band with the current section, numbered positions within each section, previous and next pages, edit links, and a layout for the skill's own files that shows them as they ship, front matter included. Search is an accessible combobox. Code blocks name their language and can be copied without their prompts. Emphasis is set by weight, since the brand's typeface has no italic.
- **The site's metadata**: canonical links, absolute Open Graph images, a sitemap and structured data on the landing page.
- **The documentation site deploys itself.** Every push to `main` runs the site's tests, builds it with every link checked, and deploys it to GitHub Pages; a failure leaves the published site as it was. It can still be run by hand, and it deploys only from `main`. The validator allows the deploy's two write permissions only on those terms, never for a pull request.
- **CI runs the tools' tests on Node 24**, set with `actions/setup-node`, instead of whichever Node the runner image ships.

### Fixed
- **A warning colour outside the brand's tokens** (`#c9a227`) is gone from the site; warnings are set apart by weight, not colour.
- **SKILL.md's front matter** rendered on the site as a stray rule and a false heading. It is shown as a labelled block.
- **The table of contents** escaped `&` twice in headings such as "Working on Form & Force".
- **After a deploy, a browser could show the new pages with the previous stylesheet**, kept under the same address for up to ten minutes: the landing page lost its colours and its fold image, and the crest of light turned black. Every stylesheet, script, font, icon and image is now addressed with a hash of its contents, so new pages never run on files cached from an earlier deploy.

## [0.2.2] - 2026-11-16

The skill's tools keep one command-line contract and no longer pass a mistyped path in silence, and the component atlas is numbered and indexed. Around the skill, the repository is reorganised, gains an identity built from the maintainer's storyboard, a documentation site and complete project documents. The creative method is unchanged.

### Fixed
- **Source files named like a repository's documents are scanned.** `slop_scan.mjs` left out `pages/security.tsx`, `components/Agents.jsx`, `Changelog.vue` and any other source file whose name starts with README, CHANGELOG, CONTRIBUTING, LICENSE, SECURITY, CODE_OF_CONDUCT, CLAUDE, AGENTS or SKILL, as if it were the repository's own `README.md`, and said nothing about it. Only Markdown files are left out for those names now. A project with such pages can report findings in them that it did not report before.
- **A path that is not a directory is an error, not an empty pass.** `slop_scan.mjs` given a mistyped path reported "0 files" and exited 0, even with `--strict`, so a CI gate could pass on a typo; `inspect_repo.mjs` crashed. Both, and `contact_sheet.mjs`, now say the path is not a directory and exit 2.
- **Every tool prints its usage with `--help`, as `SKILL.md` says.** `inspect_repo.mjs` and `slop_scan.mjs` ignored the flag and scanned the current directory; `contact_sheet.mjs` printed usage only without arguments; `deal.mjs` treated `-h` as an unknown command; `motion_tokens.mjs` printed a summary instead of its header; `audit_page.mjs` printed its header with comment markers.
- **`audit_page.mjs` refuses an unknown option** instead of auditing it as a URL. `--viewport 390x844` (for `--viewports`) used to start an audit of a page called `--viewport`.
- **`deal.mjs deck <part>`** with an unknown part is an error instead of printing nothing.
- **`slop_scan.mjs`'s combined-sameness finding** pointed readers to `references/anti-slop-constitution.md`, a file retired in 0.2.0. It now points to `floor.md` §5 and §10, and a test keeps retired names out of the scripts as well as the references.

### Changed
- **Structures are called structures on the command line.** `deal.mjs swap --part structure` and `deal.mjs deck structures`, matching the documents and the printed hand. `archetype` is still accepted, and `deck.json`, history files and `--json` output keep the key `archetype`, so nothing stored changes.
- **The component atlas** numbers its sections 1 to 12 (they were 8.1 to 8.12, left over from an older document), opens with an index of all 180 components by section, documents one-line cross-reference entries, and gives "Mobile-specific content hierarchy" the accessibility line it was missing. `floor.md` §11 documents the scan's exit on a missing path.
- **Repository tooling moved from `scripts/` to `tooling/`**, so the repository no longer has two `scripts/` folders in two languages. Commands change accordingly: `python3 tooling/validate_repository.py`, `python3 tooling/package_skill.py`, `python3 tooling/release_check.py`, `python3 tooling/evals.py`.
- **A new identity**, built from the maintainer's branding storyboard: an F made of two strokes, satin on dark grounds, with folds lit along their edges. `brand/` holds the sources (the storyboard, the traced mark, colour and type tokens, the outlined wordmark), the guidelines, and every generated file: marks, four lockups, app-icon tiles, favicons, README banners for light and dark, the social preview, backgrounds, a brand board and a sheet of the variations explored. `.claude-plugin/icon.png` is re-rendered. The 0.1–0.2 identity (`assets/`, the sheared disc rendered by `assets/brand/render.py`) is retired.
- **The README** is rewritten around the new documentation and brand.
- **Testing and releasing guides** moved to `docs/development/`. Testing now describes four kinds of verification: deterministic checks, browser checks, paid model evaluations and human judgement.
- **The validator** accepts a rendered brand file only when `brand/manifest.json` records its exact hash, allows the storyboard past the size limit so it is kept byte for byte, and allows write permissions in one place only: the manual Pages workflow, while it stays manual.
- **CI** also checks the generated documentation tables and builds the documentation site, failing on any broken link or anchor.

### Added
- **Documentation:** an introduction, a quick start, how it works, seven guides (creative direction, visual exploration, design language, motion, building, the floor and the jury, reviewing existing work), reference pages (tools, the reference library, the component atlas, the deck, templates, configuration, compatibility), troubleshooting, and development guides for extending the project and for the brand and site.
- **A documentation site** built from the Markdown by `site/build.py` (Python standard library), with the brand's tokens and fonts, light and dark themes, search across every page and every atlas entry, and a link check that fails the build. A manual workflow deploys it to GitHub Pages.
- **Project documents:** `ARCHITECTURE.md`, `ROADMAP.md`, `SUPPORT.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTORS.md`, `THIRD_PARTY_NOTICES.md`, and issue templates for bugs, suggestions and design outcomes.
- **`tooling/sync_docs.py`** regenerates documentation tables from `deck.json` and the atlas, with `--check` for CI.
- **Tests:** `test_brand.py` (contrast of the documentation's colours, brand provenance, current SVGs, and that the skill carries no brand), `test_library.py` (the atlas's format and index, references' contents), `test_site.py` (the Markdown renderer and a full site build), and a command-line contract test for every tool.

## [0.2.1] - 2026-11-12

Two fixes to the static scan, `slop_scan.mjs`, both from issue reports.

### Fixed
- **`dead-link` no longer fails links built by string concatenation.** `'<a href="' + url + '">'`, `"<a href='" + url + "'>"` and Vue bindings such as `:href="'/posts/' + slug"` were reported as a category C failure, because the two different quotes on either side of the concatenation were read as an empty href. The quotes around an empty or `#` value must now be the same character. `href="#"`, `href=""`, `href=''`, `href={"#"}`, a bound `:href="'#'"` and `javascript:` links are caught as before, and `href={""}` is now caught too. ([#2](https://github.com/erenthedeveloper0/form-and-force/issues/2))
- **Server-rendered templates are no longer skipped in silence.** A Laravel, Rails or Shopify project could come back as "0 files, no triggers found" and pass `--strict` without one view being read. Blade (`.blade.php`), ERB, EJS, Twig, Nunjucks (`.njk`), Jinja (`.j2`), Handlebars (`.hbs`), Mustache and Liquid files are now read, in their own syntax: template comments are ignored, a `=>` or `%>` inside a tag does not end it, and a tag whose attributes are printed at render time is not reported as missing one. A template is read whatever it is called: the scan leaves out a repository's `README.md`, `SECURITY.md` and similar documents, but `security.blade.php` is a page. ([#3](https://github.com/erenthedeveloper0/form-and-force/issues/3))

### Changed
- **Every scan states its coverage:** `complete`, `partial` (templates were read as markup, or a source file was skipped for being over 800 kB or impossible to open), `incomplete` (template files were not read) or `empty`. Template formats the scan has no rules for (Pug, Haml, Slim, Razor, JSP, PHTML, HEEx, Go HTML) are counted and listed by extension. The JSON output gains a `coverage` object and `summary.coverage`, and `filesScanned` counts only files that were opened.
- **`slop_scan.mjs --strict` exits 2** when there is no C finding but template files were not read. It still exits 1 on any C finding and 0 otherwise, and without `--strict` it exits 0 as before. A project with templates can now report failures, or exit 2, where it exited 0: those files were never checked before.
- `floor.md` §11 documents coverage and the exit codes, and gate G1 asks for a manual read of every file the scan did not read.
- A template is read as markup. What a helper, a component or an include prints at render time (`link_to`, `image_tag`, an attribute bag) is not seen. Plain `.php` files are treated as code and are neither read nor listed.

## [0.2.0] - 2026-11-11

The creative method is replaced. 0.1.0 produced coherent, careful and predictable work; this release changes how a direction is found, proved and judged. The diagnosis and the reasoning are in `research/CREATIVE_METHOD.md`. No model evaluation has been run on this version yet, so the improvement is argued and not measured.

### Changed
- **`SKILL.md` is rewritten around a new loop:** read, set a register, write down the twin, deal a hand, sketch frames on a board, commit, derive the language from the chosen frame, build, clear the floor, sit the jury. It routes each kind of task to the references it needs and names what to skip.
- **Direction is dealt, drawn and then chosen.** `deal.mjs` deals a lens, a compositional structure and a lead medium for each key frame, never two from one family, away from recent hands, and limited to material the project really has. Frames are sketched as standalone pages and compared on one board before any is preferred.
- **Ambition is set by a register** (Quiet, Composed, Expressive, Radical) decided from the brief. Timid and overwrought are both failures, and restraint is no longer confused with either.
- **Critique is a jury on rendered evidence.** A cold read from the first screen, a test against the twin, ten dimensions marked in words with evidence, findings with a location and a change, and four verdicts, two of which send the work back to the idea. The Awwwards-weighted scorecard is gone.
- **Hard gates are separate from judgement.** Ten pass-or-fail gates and the registry of defaults live in `floor.md`, which now also lists this skill's own attractor.
- **Motion values are generated from a character** and stay inside documented bands. There are no example curves to copy.
- `audit_page.mjs` also writes `first.jpg` (the first screen at every width, with a blurred copy), `flatplan.jpg` (every screen in order) and design facts phrased as questions. Its evidence is composed piece by piece, so one failed image no longer discards the rest.
- `project-modes.md` gives each mode its usual register, key frame and twin. `component-atlas.md` (renamed from `anti-slop-component-atlas.md`) is positioned as a build-time reference, not a source of designs.
- The report template follows the new method: direction and twin, the floor with actual results, the jury's marks and verdict, what is open.

### Added
- References: `direction.md`, `composition.md`, `typography.md`, `colour-and-imagery.md`, `creative-coding.md`, `motion-direction.md`, `motion-craft.md`, `jury.md`, `floor.md`.
- Scripts: `deal.mjs` with `deck.json` (26 lenses in 8 families, 17 structures in 6 families, 8 lead media; no colours, typefaces or sizes), `sketch_board.mjs`, `motion_tokens.mjs`, `motion_strip.mjs`, `design_facts.mjs` and the shared `browser.mjs`.
- `motion_strip.mjs` plays one moment in slow motion as a filmstrip and reports what animated, an interruption, the way back, layout shift, declared delays and a reduced-motion run.
- Templates: `direction-brief.md`, `jury-brief.md` (for a juror in a fresh context), `motion-score.md`.
- Seven eval cases for the new method (direction before build, luxury that is not a palette, a radical site with a way out, a quiet site that is not bland, long-form editorial, a jury that rejects a competent twin, one engineered micro-interaction), with two fixtures. Written and structure-checked; not run.
- Regression tests for the deck, the dealer, the motion tokens, the design-facts thresholds and the agreement between documents and tools; browser tests for the rendered tools that run when `FF_PLAYWRIGHT_DIR` is set and are skipped otherwise.
- Research: `CREATIVE_METHOD.md`, `INSTRUMENT_CALIBRATION.md`, and ledger section H.

### Removed
- `creative-process.md`, `quality-gates.md`, `anti-slop-constitution.md`, `motion-intelligence.md`, `motion-implementation.md`, `visual-implementation.md`, and the `creative-brief.md` and `motion-spec.md` templates. Their useful content moved into the references above.

### Fixed
- The design-facts instrument was calibrated on 19 reference sites and 11 stock templates. The repetition measure no longer counts list rows, table rows or navigation as cards; two questions that flagged strong work and missed weak work were removed; a text-collision probe was added. Details and limits are in `research/INSTRUMENT_CALIBRATION.md`.

## [0.1.0] - 2026-10-23

The first public release.

### Added
- The `form-and-force` Agent Skill: a workflow from inspection to report, 15 references, 4 templates, and 4 Node scripts (`inspect_repo`, `slop_scan`, `audit_page`, `contact_sheet`).
- Claude Code plugin packaging at the repository root, with a one-plugin marketplace (`.claude-plugin/`).
- A standalone skill ZIP builder with archive verification and byte-for-byte reproducible output (`scripts/package_skill.py`).
- Free, offline repository checks (`scripts/validate_repository.py`, `scripts/validate_skill.py`) and a unit and regression test suite (`tests/`).
- A release-readiness gate (`scripts/release_check.py`), an on-demand external link audit (`scripts/check_external_links.py`), and opt-in wrappers for the paid evaluations (`scripts/evals.py`).
- GitHub Actions CI with read-only permissions and SHA-pinned actions, a manual link-audit workflow, and Dependabot for actions.
- An optional model-evaluation suite (5 cases), not yet run.
- Research ledger, reference corpus, anti-slop taxonomy, technical foundations, research gaps and a source-status register.
- MIT License, contribution guide, security policy, installation, testing and release guides.
- Brand identity rendered from code (`assets/brand/render.py`): the README banner, the GitHub social preview, the plugin listing icon and an SVG mark.

### Fixed (since the unpublished draft)
- `audit_page.mjs --help` prints exactly its header comment. It previously printed the first `import` line too.

### Research
- Re-verified the three inaccessible seed references on 2026-10-23. Adobe Taking Shape and Vogue Talents 21 are now documented as historical, from studio and Awwwards stills. Deep Beauty remains inferred from secondary evidence. Details are in `research/SOURCE_STATUS.md`.
- Third-party website screenshots are no longer part of the distributed repository.
