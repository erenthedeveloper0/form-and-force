# Roadmap

What the project intends to work on, in rough order. These are intentions, not commitments or dates: the project is maintained by one person, and a measured result can reorder everything below it. Completed work moves to the [changelog](CHANGELOG.md).

## Now: evidence for what exists

The method is argued, not measured. Closing that gap comes before adding to it.

- **A first model-evaluation run** on the current release, with and without the plugin, and its results published honestly, including the cases that fail ([testing](docs/development/testing.md#3-model-evaluations-paid-opt-in)).
- **A blind human comparison** of pages made by 0.1.0 and the current method for the same briefs, using the protocol in [testing](docs/development/testing.md#4-human-judgement).
- **A live-session test** of the plugin: the skill loading and running end to end in Claude Code, not only installing.
- **Testing the other surfaces:** a claude.ai upload and the Skills API with the release ZIP.
- **Calibrating the jury's thresholds** (86 overall, the five minimums, the nine weights) against human juries on the same pages. They are reasoned, not measured ([design intelligence](research/DESIGN_INTELLIGENCE.md#what-is-not-proven)).
- **Calibrating the bounds on distinctiveness:** the register's usual share of sections that carry the device (a quarter, half, three quarters) is reasoned from a dozen award-recognised sites, not measured across many.
- **The interaction check on real projects:** it is proven on two fixture pages and a handful of public sites. Running it on real builds will show which probes raise false alarms (canvas-drawn content, custom scrollers, frameworks that attach handlers in unusual ways) and which defects it still misses.
- **Calibrating the structural signature** on a wider set of real pages than the fixtures: re-capturing the reference corpus and the stock pages agents make, so the similarity at which the uniqueness gate warns is measured, not chosen.

## Next: coverage

- **Eval cases for what is not covered:** a developer portfolio, an architecture studio, a large e-commerce catalogue, an immersive campaign with 3D, and a design system.
- **Windows:** run the free checks and the tools on Windows and fix what breaks.
- **Templates the scan cannot read** (Pug, Haml, Slim, Razor, JSP, HEEx, Go HTML): rules for the most common, so fewer projects end with incomplete coverage.
- **Headed rendering for WebGL:** an option for the rendered tools to use a headed browser, for experiences that stall headless.
- **A finish gate:** an optional Claude Code hook that stops a session from reporting a design finished before the floor, the uniqueness gate and `jury_score.mjs` have run. Considered from the comparison with another design skill; deferred until the free checks have been used on real projects.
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
- **Telemetry.** The tools send nothing anywhere.

Suggestions are welcome as [issues](https://github.com/erenthedeveloper0/form-and-force/issues). A suggestion that comes with evidence (a page the method handled badly, a measurement, a source) moves fastest.
