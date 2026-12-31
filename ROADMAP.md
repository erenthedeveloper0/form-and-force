# Roadmap

What the project intends to work on, in rough order. These are intentions, not commitments or dates: the project is maintained by one person, and a measured result can reorder everything below it. Completed work moves to the [changelog](CHANGELOG.md).

## Now: more evidence

- **0.9.0 against 0.8.0 once more, and against Claude alone.** The [first comparison](docs/development/evaluation.md#090-against-080) had two briefs: 0.9.0 lost both as first proposed, and won one of them after a correction. A second build of each brief with each version says whether the correction holds. No version since 0.6.0 has been compared with Claude alone.
- **A kit that is seen before it is refused.** Sessions that nobody guided asked the kit, and had cut its answers off before the pictures. The pictures come first now. Whether sessions open them, and whether a page gets better for it, is worth a pair. So is the text of 2026-12-31, which [lets the obvious verb win and asks for it large](docs/development/decisions.md#what-had-made-it-tame): one site has been made with it, by its maker.
- **The other briefs.** The [comparison](docs/development/evaluation.md) has eight, and only some of them have been built. The rest, and a second run of each, say whether the first results hold.
- **People as judges.** The judge is a model. The same pairs, without names, shown to designers and to people who are not.
- **What the second round is worth.** A page with the skill costs more. The same briefs with one round and with two show how much of the gain comes from looking again.
- **An existing project.** Every brief so far starts from an empty folder. Redesigning a real page, and adding one section to it, are the more common request.

## Next: the library

- **Where it is thin**: shops, public services, long texts, sites in other scripts, and pages that are good on a phone first.
- **More than one reader.** The descriptions are one reviewer's. A second reading of the same screens shows which of them are opinion.
- **More movements.** The library has <span data-count="moves">19</span>, watched on sixteen sites. Menus, forms, shops and long texts are missing, and so is a second reader.
- **Found by any words.** Kit and library are searched by the words of their entries. A kit entry now says in one plain line what it does, and the reader ranks. The library has no such line yet, and needs phrased in a way nobody thought of still miss the best answer too often ([known issues](docs/development/known-issues.md)).
- **Re-photographing.** Sites change. A check that says which of the shipped descriptions no longer match what stands there.

## Next: hard parts

- **The browser's own**: three joins between sections are written with scroll-driven animation. View transitions, and kit parts that use either where the browser has them, are still to do.
- **More on the lit stage**: 3D models from open collections with fitting materials, and a camera that follows the scroll.
- **From experiment to part.** An experiment that several pages have built anew, each in its own way, has an engine that could become a part. None has yet.
- **Kit parts that nobody takes.** The kit was chosen by its maker's judgement, and of the last fifteen test sites eight took nothing from it and five a single part, one of them only when it was asked a second time. What real sessions use and what they leave is the better argument for the next cut.

## Next: coverage

- **Windows:** run the free checks and the tools on Windows and fix what breaks.
- **The other surfaces:** a claude.ai upload and the Skills API with the release ZIP; other agents that read Agent Skills.
- **Prompts in other languages:** for most languages the hook only asks whether a website is wanted. German, Spanish, French and Turkish requests should be read as well as English ones.
- **Research upkeep:** a periodic audit of external links ([research gaps](research/RESEARCH_GAPS.md)).

## Not planned

- **A house style, theme or component library.** The skill has no look of its own, by design.
- **A new method.** Stages, gates and scores were tried for five releases ([decisions](docs/development/decisions.md)). A rule comes in only when a comparison shows that it helps.
- **Native iOS and Android guidance.** The skill is for the web.
- **Paid evaluations in CI**, or any check that needs a secret to run on a pull request.
- **Telemetry.** The tools send nothing about you or your project. The network requests are the ones each tool names: search words to image collections, a site you ask to photograph, a driver, and the libraries that kit parts load from a CDN.

Suggestions are welcome as [issues](https://github.com/erenthedeveloper0/form-and-force/issues). A suggestion that comes with evidence (a page that came out badly, a measurement, a source) moves fastest.
