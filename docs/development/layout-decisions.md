# Decisions: how each section stands

What was missing under the first screen, how Taste Skill handles it, what was taken and what was left. Taste Skill was read at commit `bada7b70` (just after 2.6.0, still the head of its `main` on 2026-12-22), MIT, from its source. Nothing of it was run for this, and what this page describes contains none of its code, words, data or pictures. Parts of its kit were ported afterwards: [the Taste kit, ported](taste-kit.md). The earlier comparison is in [workflow decisions](workflow-decisions.md).

## What was wrong here

| Finding | Evidence |
|---|---|
| The kit had layouts for a first screen only | 15 compositions, all openings. The roadmap said that pricing, a specification and a case study had none |
| How to compose a section was advice, and nothing checked it | `composition.md` had seven forces, a table of content shapes and a ledger in `assets/page-plan.md` that was filled in by hand. No tool read it |
| Nothing proposed a better layout | `audit_page`, `uniqueness` and `taste measure` say what is wrong with a page. None says what to do instead for one section |
| A brief for one section was read as a page | "A pricing section for a scheduling tool" was given scope L, the site's whole list of sections, and a first screen as its structure |

## What Taste does below the first screen, and what was decided

| Taste Skill | What Form & Force had | What was missing | What changed |
|---|---|---|---|
| Says what the content is, as a thing, and takes the form that shape asks for (`references/compose.md`) | The same thought as a table in `composition.md` §12 | It was read or not read; nothing followed from it | **Adapted.** Thirteen shapes in `grammar.json`; `compose.mjs` names the one it reads in the words, gives its reason, and offers layouts for it |
| The test with the heading covered | The cold read of the finished page | The question came after the build | **Adopted**, as the `seen` line of each section, answered before markup |
| Three or four orders of sections per kind of site, dealt from a seed and kept off recent ones (`page-rhythm.mjs`) | The score: twelve page shapes, and a fresh critic | Nothing at the level of one section | **Left** for the page, which the score does better. For one section: three offers from a seed, away from the neighbours and from the last six projects |
| Over a hundred ready fragments picked by name (`assets/sections/`) | None | Working examples below the opening | **Left.** A library that is pasted from becomes the look of everything made with it: 0.5.0 did this and was measured. **Instead** sections to study, each for one shape of content: seven at first, more since ([the Taste kit, ported](taste-kit.md)). The clone check refuses a page that stands like one |
| At least eight sections on a full site | The ledger decides | Nothing | **Left** |
| A linter for repeated structures in the source | The rendered facts of `uniqueness` | A reading of the page section by section | **Reimplemented** on the rendered page: `compose.mjs read` measures eight properties of each section, names what repeats, and proposes three other ways for it |

## How the pieces fit

- **One catalogue, one retrieval.** The sections are entries of `catalog.json` with a kind of their own. `force.mjs validate` refuses a section that no layout of the grammar leads to, and `force.mjs check` renders each one and compares it with what the grammar says of it.
- **The grammar describes and never decorates.** Ten properties, seven of them the forces that were there. It has no colour, no typeface and no motion.
- **Decided after the sketch and before the score.** Earlier, the layouts would stand for ideas; later, the score would be written for sections nobody can picture. Each builder's hand-off carries the layout of its section.
- **The tool replaces the ledger it reads.** `page-plan.md` keeps the conventions and the media plan.
- **Six new parts, because the sections needed them.** `part-lines`, `regroup`, `view-travel`, `cost-lines`, `open-hours` and the surface `raking-light`. Nothing was removed: no part of the kit does the job of another closely enough to go.

## Looked up outside

Three searches, read as summaries and not in full. They tested choices that were made; no layout was taken from a site.

- Recent portfolio case studies keep one grid and change how each section uses it ([Chems.Studio](https://tympanus.net/codrops/2026/08/08/designing-a-flexible-digital-archive-for-chems-studios-creative-practice/), [Maria Vasilyeva](https://tympanus.net/codrops/2026/10/20/maria-vasilyeva-portfolio/), [R—K '26](https://tympanus.net/codrops/2026/04/07/r-k-26-the-thinking-and-code-behind-a-portfolio-led-by-presence/)). This is §12's "one system, many compositions".
- Readers of a pricing page compare line by line ([Smashing Magazine](https://smashingmagazine.com/2022/07/designing-better-pricing-page)), and in one vendor's sample of 64 per-seat pages 48 had a comparison table and 11 a calculator ([Orb](https://www.withorb.com/pricing-atlas/pricing-models/per-seat)). So `price-as-a-line` keeps the table, and draws its graph from it.
- Position on a common axis is the most accurately read of the usual encodings, though the differences can be small and the ranking is debated ([graphical perception](https://en.wikipedia.org/wiki/Graphical_perception)). `sorted-by-the-question` and `price-as-a-line` use it; `two-clocks` uses length.

A systematic study of award sites for sections, like the one behind the first screens ([site study](../../research/SITE_STUDY.md)), was not made.

## What is not known

- No page has been built from a brief with this and judged by people or by a paid model run. Whether it makes better pages is open.
- The measures separate nine recorded pages: four that were made as templates are named for 6 to 11 faults, five directed ones for none. Those pages were at hand while the rules were written.
- The seven `section-` cases of the retrieval benchmark were written with the rule that serves them. They guard against regressions.
- The shape is read from English words. Elsewhere the section's name and its counts are all it has.
- The parts and sections were looked at in one Chromium browser on macOS, at 1440 and 390 and with reduced motion. Safari, Firefox, a real phone and a screen reader were not tried.
