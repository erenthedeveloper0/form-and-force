# Roadmap

What the project intends to work on, in rough order. These are intentions, not commitments or dates: the project is maintained by one person, and a measured result can reorder everything below it. Completed work moves to the [changelog](CHANGELOG.md).

## Now: evidence for what exists

The method is argued, not measured. Closing that gap comes before adding to it.

- **The kit first, measured blind.** The same briefs built with 0.5.3 and with 0.5.2, pages without names, compared by people. The [first runs](docs/development/kit-first-decisions.md#what-the-first-runs-showed) show that the kit is asked, read and used, which is not the same as a better page.
- **Taste and flow, measured blind.** For the way that explores ideas (`--explore`): the same briefs built three ways, with 0.5.1 as it is, with 0.5.1 without the taste brief, score and review rounds, and by the same model with only a strong prompt. Pages without names, compared by people. Until then the [one recorded trial](docs/development/taste-and-flow-plan.md#the-trial) is a reading, not proof.
- **The jurors' eye against people.** Whether fresh jurors who sort the calibration pairs correctly also agree with designers on real pages, and whether 18 of 25 means anything to a person. The gap between a builder's sealed prediction and the marks is recorded from now on; it needs many runs to say something.
- **The concept stage measured on a model.** Ten recorded runs of one brief found three ideas in 25 of 30 treatments, and the rules added because of it have been run on a model only once, on two similar briefs ([concept research, section e](research/CONCEPT_RESEARCH.md)). The same ten runs, repeated, say whether they work.
- **A generation benchmark of 0.5**: the comparison in the [execution study](research/EXECUTION_STUDY.md#1-what-was-measured) repeated on the current release, for a portfolio, a creative studio, an architecture studio, a SaaS landing page and an editorial site, with screenshots, judged blind. 0.5's changes are argued from the measured failure of 0.4.0, not yet measured themselves.
- **Activation re-measured on a model** with the current classifier; the 12 of 12 was measured on an earlier version of the hook.
- **A first model-evaluation run** on the current release, with and without the plugin, and its results published honestly, including the cases that fail ([testing](docs/development/testing.md#3-model-evaluations-paid-opt-in)).
- **A blind human comparison** of pages made by 0.1.0 and the current method for the same briefs, using the protocol in [testing](docs/development/testing.md#4-human-judgement).
- **A live-session test** of the plugin: the skill loading and running end to end in Claude Code, not only installing.
- **Testing the other surfaces:** a claude.ai upload and the Skills API with the release ZIP.
- **Calibrating the jury's thresholds** (86 overall, the six minimums, the ten weights) against human juries on the same pages. They are reasoned, not measured ([design intelligence](research/DESIGN_INTELLIGENCE.md#what-is-not-proven)).
- **Calibrating the bounds on distinctiveness:** the register's usual share of sections that carry the device (a quarter, half, three quarters) is reasoned from a dozen award-recognised sites, not measured across many.
- **The interaction check on real projects:** it is proven on two fixture pages and a handful of public sites. Running it on real builds will show which probes raise false alarms (canvas-drawn content, custom scrollers, frameworks that attach handlers in unusual ways) and which defects it still misses.
- **Calibrating the structural signature** on a wider set of real pages than the fixtures: re-capturing the reference corpus and the stock pages agents make, so the similarity at which the uniqueness gate warns is measured, not chosen.

## Next releases: engines for the ideas

The concept stage asks for ideas the kit has no part for. 0.5.1 deferred these on purpose: the two sites built with it did not need them, and each needs the full part contract (a designed still, real text in the page, tiers, a pause off screen, a lost context survived, a clean unmount, a keyboard path, an entry in the catalogue).

- **0.6, the native platform:** view transitions and scroll-driven animation where the browser has them, with the kit's GSAP parts as the fallback. With it, the moments that join one thing to the next: a loader that becomes the first screen, one stage shared by several sections, and choreography for a wordmark and for a thing assembled from its pieces.
- **0.7, one family of surfaces:** the WebGL surfaces rewritten in TSL, so one source serves WebGPU and WebGL, with an atmosphere and a camera path that follows the scroll.
- **0.8, objects and sound:** 3D models, sound with a control and a silent default, and image and film jobs handed to a generator the user already has.

## Next: coverage

- **Eval cases for what is not covered:** a developer portfolio, an architecture studio, a large e-commerce catalogue, an immersive campaign with 3D, and a design system.
- **Windows:** run the free checks and the tools on Windows and fix what breaks.
- **What the kit has no piece for:** a page of documentation and a pass between two pages are the two kinds of section where no piece fits a sample brief. Each needs a piece, or a reason not to have one.
- **The list of winners:** 28 winners are listed with their award, and 13 of them could be looked at and have their lessons written down. The rest of the official list can be chosen by name and has none yet; the winners of 2026 are added when Awwwards publishes them.
- **Templates the scan cannot read** (Pug, Haml, Slim, Razor, JSP, HEEx, Go HTML): rules for the most common, so fewer projects end with incomplete coverage.
- **Headed rendering for WebGL:** an option for the rendered tools to use a headed browser, for experiences that stall headless.
- **Timings in the gate:** the audit holds images and scripts to a weight limit in one run; loading and frame times measured over several loads are not judged yet.
- **The enlarged kit against the smaller one:** pages built from the same briefs with and without the ported and new parts, judged blind. More to choose from has not been shown to give better pages ([what is not known](docs/development/taste-kit.md#what-is-not-known)).
- **Turned things from a drawing file:** `cut-and-whole` takes its section as points; reading them from an SVG or DXF would save a maker the typing.
- **The layout tool against people:** whether pages planned with `compose.mjs` are judged better than pages without it has not been measured.
- **Retrieval beyond English:** the brief is read with English aliases; another language falls back to the site type's playbook.
- **A stress test for the first screen:** long names, translated headlines and missing images, rendered at every jury width.
- **Research upkeep:** a manual browser check of the Deep Beauty reference, and a periodic external link audit ([research gaps](research/RESEARCH_GAPS.md)).
- **Eval cases for 0.4:** a bounded editorial agency site (convention kept where the visitor's task lives), and a menu and route change that must keep working after navigation.
- **The audit through an inner scroller:** sampling the screens of a page that scrolls inside an element, instead of only naming it.

## Later: considered, not started

- Publishing the documentation site on a schedule tied to releases.
- A submission to Anthropic's plugin directory, when the evidence above exists. That is the owner's decision.

## Not planned

- **A house style, theme or component library.** The skill has no look of its own, by design.
- **Native iOS and Android guidance.** The method is for the web.
- **Paid evaluations in CI**, or any check that needs a secret to run on a pull request.
- **Telemetry.** The tools send nothing about you or your project. The only network requests are the ones each tool names: the image search words (`assets.mjs`), the driver install (`browser.mjs setup`), and the libraries the kit's pages load from a CDN in the visitor's browser.

Suggestions are welcome as [issues](https://github.com/erenthedeveloper0/form-and-force/issues). A suggestion that comes with evidence (a page the method handled badly, a measurement, a source) moves fastest.
