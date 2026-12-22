# Design intelligence (0.3)

Why the method gained a subject model, narrative cards, a direction check, a structural signature, a uniqueness gate and a scored jury, and what evidence each change stands on. Researched and written on 2026-12-12, against the repository at 0.2.3 (commit `99cf96d`). Labels follow the [ledger](RESEARCH_LEDGER.md): **Verified** (read in the source, or measured here), **Inferred**, **Disputed**. Sources are recorded in ledger section I.

Nothing in this document was measured on a model. No paid evaluation was run, and no page was generated with the upgraded skill. Every claim about output quality below is a design argument, labelled as such.

## Contents
- Diagnosis of 0.2.3
- What 0.3 does about each
- Taste, read from its source
- The structural signature, calibrated on fixtures
- The scoring tension
- What is not proven

## Diagnosis of 0.2.3

From reading every file of the skill, running its tools on fixtures, and running the free test suite (184 tests passed, 12 browser tests skipped without Playwright, every validator passing) before any change.

| # | Weakness | Status | Evidence |
|---|---|---|---|
| 1 | **The instrument was blind to the twin with a picture in it.** A stock template with a photograph in its hero raised no design question at all. | Verified (measured) | [INSTRUMENT_CALIBRATION.md](INSTRUMENT_CALIBRATION.md), recorded in `jury.md` §8 as a known blind spot |
| 2 | **Nothing remembered how built pages were organised.** The history kept cards, typefaces, palettes and motion words. Two projects with the same structure and different fonts looked unrelated to it. | Verified (source) | `deal.mjs` 0.2.3: `history.committed` holds `lens`, `archetype`, `type`, `palette`, `motion` |
| 3 | **The dealt hand decided the first screen only.** A structure card governs the key frame. Nothing dealt how the page continues, so "carry the device past the first screen" was an instruction with no mechanism, and the jury's `first-screen` twin outcome was the place it failed. | Verified (source) | `deck.json` 0.2.3: lenses, archetypes (key-frame principles), media |
| 4 | **The four device tests were self-applied prose.** Nothing checked that a device cites a fact, that a fact is a fact and not a guess, or that two frames differ in structure rather than in colour, until after they were sketched. | Verified (source) | `direction.md` §7; no tool read a direction before `sketch_board.mjs` |
| 5 | **The jury's verdict was the juror's choice.** Marks were words, the table of what each register must reach was applied by whoever judged, and independence was described but not enforced. | Verified (source) | `jury.md` §3, §6, §7, §10 in 0.2.3 |
| 6 | **The evidence widths skipped the tablet-landscape and small-laptop widths** (1024 and 1280), where multi-column layouts commonly break. | Verified (source) | `SKILL.md` stage 6: `--viewports 390x844,768x1024,1440x900` |
| 7 | **Rendered defects went unseen.** The audit did not report broken images or faces that failed to load, and listed overflow offenders without the excess, including elements a clipping container hid. | Verified (source) | `audit_page.mjs` 0.2.3 `COLLECT` |
| 8 | **Text inside closed disclosures was counted as a text collision.** A FAQ of `<details>` raised `text-collision` on a page with none. | Verified (measured) | `split-saas.html` fixture, 1440 wide, before the fix in `TEXT_COLLISIONS` |
| 9 | **Routing lived in prose.** `SKILL.md`'s table could point at a reference without a test noticing that another was never reached, and the section-pointer test could not see what a route was for. | Verified (source) | `SKILL.md` "Load only what the task needs" in 0.2.3 |

## What 0.3 does about each

| # | Mechanism | Where |
|---|---|---|
| 1 | The page's **structural signature**: the opening kind, where the picture sits, paired calls to action, alignment, lead medium, section order, surface, ground, motion habit. It is compared with four named stock pages for the mode. A new question, `stock-sequence`, is raised when most sections after the opening are stock kinds, picture or no picture | `design_facts.mjs`, `uniqueness.mjs`, `jury.md` §5 and §8 |
| 2 | The history keeps each project's declared and built **signature** (structure only, no content) and compares new directions and pages with other projects' | `history.mjs`, `deal.mjs record --direction`, `uniqueness.mjs --remember` |
| 3 | **Narrative cards**, dealt with the hand from six families, decide how the page unfolds after its first screen | `deck.json` narratives, `direction.md` §5 |
| 4 | A **direction file** with a subject model that separates facts, assumptions and unknowns, and **`direction_check.mjs`**, which rejects frames before they are drawn | `direction.md` §2, §7; `direction_check.mjs` |
| 5 | A **100-point record checked by a script** that refuses the builder as juror, checks every mark against its band and its evidence, and derives the verdict | `jury.md` §3, §6, §10; `jury_score.mjs` |
| 6 | A **jury viewport preset** (1440, 1280, 1024, 768, 390), required by scope | `audit_page.mjs --viewports jury`, `jury.md` §2 |
| 7 | **Broken images, failed and fallback faces, and overflow with its excess**, the outermost offender only, clipped containers excluded | `audit_page.mjs`; fixture `defects.html` |
| 8 | Text inside a closed `<details>` (outside its `summary`) is not measured for collisions | `design_facts.mjs` `TEXT_COLLISIONS` |
| 9 | **Routes as data**: `routes.json`, printed by `route.mjs`, checked by `route.mjs check` and by tests | `routes.json`, `route.mjs`, `SKILL.md` stage 1 |

## Taste, read from its source

**Provenance.** [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill), branch `main`, commit `952435f63acece7d2fcb4b4d3c1786c1c43603e0` (2026-11-27), seven commits after tag `v2.5.1`; 328 commits, 1,665 files. MIT License, © 2026 Leonxlnx. Cloned and read on 2026-12-12 into a scratch directory outside this repository. The ledger's H6 read version 2.5.1 at `f6b7657` on 2026-11-10.

**What was read**, in Taste's own tree (`taste-skill:` marks a path there, not here): `taste-skill:skills/taste-skill/SKILL.md`; the scripts `gate.mjs`, `consistency.mjs` (11,485 lines), `copy-lint.mjs`, `start.mjs` and `moments.mjs`; `taste-skill:assets/layout/` with `deal.mjs`, `heroes.json` and `check.mjs`; its tests (`frontmatter.mjs`, `kit-clean.mjs`, `text-encoding.mjs`); its CI workflow, `check-skills.yml`; the README and the CHANGELOG. No code, layout, copy, photograph or other asset was copied. Where a mechanism below was adapted, it was written again from its description, in this project's terms.

**What it is.** A skill with a declared house standard. Its `SKILL.md` names the bar ("the level of figma.com and x.ai") and sets rules for every page it builds: one section per screen, equal edges, a hero entrance and dealt "moments" on every page, hover micro-animations, real or licensed stand-in photographs, shader effects only on technology pages. A finish gate, run as a Claude Code `Stop` hook declared in the skill's front matter, refuses to let a session end until its checkers pass in a real browser, or rounds run out.

| Area | Taste, at `952435f6` | Form & Force 0.2.3 | Form & Force 0.3 | Classification |
|---|---|---|---|---|
| A look of its own | Yes, by design: a named bar and house rules every page follows | None: the register sets ambition | Unchanged | Taste: a strength for a consistent finish. **Unsuitable** here: it would be a house style |
| Dealing | One of eleven hero layouts (`heroes.json`, each derived from named sites), weighted by the kind of business, away from the last deals in `.taste-skill/layout-history.json`. Palettes and type pairings dealt by trade (`start.mjs`) | Questions and compositional principles dealt from distinct families, away from recent hands | Adds narrative cards; the history also steers on structure | Dealing away from history: **proven** as a mechanism in both (it runs and is tested here). Dealing looks: **unsuitable** |
| Kind of page | Declared on the page (`<html data-type>` and meta tags) and read by every checker | The mode, chosen from `project-modes.md` | The mode is passed to the uniqueness gate and `route.mjs`; stock pages are listed per mode | **Adapted** |
| Finish gate | `gate.mjs` as a `Stop` hook: rounds, markers in `build.json` and `gate.json`, states PASS, OPEN, DONE, SETUP, ERROR and OFF, waivers that need a reason | The floor and the jury, run by the agent | `jury_score.mjs` computes the verdict with round limits; `justified` in the direction file is the waiver, with a reason | Rounds and reasoned waivers: **adapted**. The hook: **potential strength, deferred** (it needs a front-matter key other agents do not read, and testing in real sessions; [roadmap](../ROADMAP.md)) |
| Gaming the checkers | Detects page code that tests for headless or automated browsers, and edits to its kit | Not checked | `checker-gaming`, a C failure in `slop_scan.mjs` | **Adapted** |
| Consistency checking | `consistency.mjs`: about 67 finding ids (counted by search, not run), many enforcing the house rules (`one-screen`, `hero-enter`, `photo-repeat`, `product-shown`, `fact-agree`, `empty-area`) | Design facts raise questions, never verdicts | Adds the signature and two questions | Checks that enforce house rules: **unsuitable**. Whether its checks separate good pages from bad: **unverified** (no behavioural tests of them were found) |
| Copy | `copy-lint.mjs`: slop words, stock phrases, leftovers, two-fragment headlines, virtue words; FAIL, WARN or INFO | `copy-cliche`, `unverified-claim` | `fragment-headline`, `stock-cta-pair`, as review triggers that a justification can answer | **Adapted** and **improved**: here a pattern can be right, with a reason |
| Widths | Every visual renders at 1440, 1024, 768 and 390 | 390, 768, 1440 | 1440, 1280, 1024, 768, 390 for L and XL | **Adapted** |
| Hero stress test | `check.mjs` lengthens the headline to its maximum characters and checks the layout holds | None | None | **Potential strength**, not adopted in 0.3 ([roadmap](../ROADMAP.md)) |
| Photographs | A bundled library (`photos.json`, about 360 KB of credits) and a live search | Never invented: missing proof is a labelled slot | Unchanged | **Unsuitable**: stock photographs are what the twin is made of |
| Its tests | CI checks front matter, text encoding and `node --check`. `tests/` holds three files of the same kind | Behavioural tests of every tool on fixtures | More, in both directions: every check has a case that passes and the smallest change that fails | Taste: a **weakness** at this commit. Here: in-repository evidence only |
| Claims | CHANGELOG 2.5.1 (2026-11-07): "a 44-site test of 2.5.0" | — | — | **Unverified**: no data for it was found in the repository |

**Read again on 2026-12-21**, at commit `bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb` (2026-12-17, version 2.6.0; MIT, © 2026 Leonxlnx), this time for how it makes and checks taste. Cloned outside this repository. Read: `SKILL.md` (5,875 bytes, a map rather than a manual), the references and sub-skills it opens, its library, the CHANGELOG, eight scripts that judge taste, and its field notes. Read, not run. Nothing was copied.

| Mechanism, at `bada7b70` | What it does | Here, after this reading |
|---|---|---|
| `look.mjs` | Takes the pictures and says "No taste score." It exits 1 for something broken or a step that failed, 2 when incomplete, 0 otherwise | **Agreed.** What is measured is a trigger, never a mark for taste (`taste.mjs measure`) |
| 30 pairs of crude and finished work in `assets/craft/pairs/` | The craft checks are tested on them: they fire on one side and not on the other | **Adapted and taken further.** Eighteen pairs written for this project test the measures **and the jurors**: a juror's marks count only after five right answers of six, one of them "no difference" |
| `craft-checks.mjs`, `finish-checks.mjs`, `rule-checks.mjs` | Craft findings are warnings. The finish and rule checks fail a page on the owner's house rules | Warnings with a repair: **adapted**. House rules as failures: **unsuitable** here |
| "Critique the biggest issue first", "Compare the weakest view to a peer and fix it" | Instructions to the builder about its own page | **Adapted.** Each fresh juror names one biggest finding, and the peer is the best round so far, shown blind |
| "Study three peers… Borrow a relationship, then close them" | Studying with a limit | **Adapted.** 24 relationships in words, each earned by a kind of fact, none with a site's name |
| `idea-check.mjs`, and the voice card in `copy-lint.mjs` | An idea written down; a voice with pairs, a person, words never used, and budgets | **Adapted** into one brief that is held to its facts before a sketch exists |
| `page-rhythm.mjs` | Deals the order of sections | Dealing an order: **unsuitable**. Pacing is held by the ledger, and shapes of pages are chosen from three competing scores |
| `motion-lint.mjs` | Reads curves and durations in the source | Measured on the rendered page instead |
| Field notes in `taste-skill:tests/field/` | `pilot.md`: 34 builds of 11 briefs, in which a strong prompt without the skill gave the preferred first screen for a lamp. No human panel. `subjects.md`: five isolated builds shared one slanted lettering, and all were red over navy | **The most useful pages of the repository.** They show that a skill with taste drifts into a house style, and that a strong prompt is the control to beat. Both are in the [roadmap](../ROADMAP.md) |

**What this comparison cannot say.** Which skill produces better pages. That would need the same briefs built with each, judged blind, which is a paid evaluation and was not run. The table compares mechanisms and code. It is not evidence that Form & Force beats Taste, and nothing in this repository claims it does.

## The structural signature, calibrated on fixtures

The signature was calibrated only on the fixture pages in `tests/fixtures/pages`, rendered at 1440 by 900 with `audit_page.mjs` and recorded in `tests/fixtures/facts`. The fixtures are invented pages written for this purpose by the same author as the classifier, so the calibration is circular: it shows the code does what it was written to do on the cases it was written for, and no more.

| Fixture | Built as | Opening measured | Section order measured | Stock share | Closest stock page | `stock-sequence` |
|---|---|---|---|---|---|---|
| `generic` | The centred SaaS template | centred-stack | hero › card-row › card-row › card-row › cta | 100% | centred landing, 100% | raised |
| `split-saas` | The twin with a picture: split hero, logos, icon cards, quote, pricing, FAQ | split | hero › logos › card-row › split › quote › pricing › faq › cta | 86% | split-hero landing, 89% | raised |
| `directed` | A type-led page from a device | type-mass | hero › other › media | 0% | 0% | — |
| `editorial` | An image-led long read | split | hero › media › other | 0% | split-hero landing, 33% | — |
| `dashboard` | A dense operations screen | tool | hero › index | 0% | metric-card dashboard, 40% | — |
| `portfolio-type` | A type-led portfolio index | type-mass | hero › index › other | 0% | 0% | — |
| `product-artefact` | An unusual product page led by a drawing | artefact | hero › other › media › other › form | 0% | split-hero landing, 11% | — |

Read with care:
- **The opening alone is not a verdict.** The editorial page opens with a picture beside its headline, which is what a split hero is, and it is not the template: its sections are not stock kinds, so the stock page matches at 33%. This is why the gate compares whole signatures and the jury decides.
- **Blind spot 1 now has a mechanism, on fixtures.** Run with the 0.2.3 tools, `split-saas` raised `moulds`, `no-feedback` and a `text-collision` that was the closed-`<details>` false positive. None of the three names what the page is. With 0.3 the collision is gone, the page measures as the split-hero landing page, and `stock-sequence` is raised.
- **Thresholds are judgement.** 0.85 for a template FAIL, 0.7 for a warning, 0.75 for frames that are one structure, 0.8 for an echo of another project. None was fitted to data.
- **Not yet run on the 19 reference sites and 11 templates** of [INSTRUMENT_CALIBRATION.md](INSTRUMENT_CALIBRATION.md). Their captures predate the facts the signature needs (each block's contents, the opening's composition), so they would have to be captured again from the live sites. Recorded in [RESEARCH_GAPS.md](RESEARCH_GAPS.md).

## The scoring tension

0.2.0 removed a numeric score on purpose: "the builder judged itself, with a weighted score… a model favours its own output, and a number invites being raised" ([CREATIVE_METHOD.md](CREATIVE_METHOD.md), diagnosis 8, from ledger H4). The 0.3 brief asked for a 100-point rubric with fixed thresholds. Both concerns are real. A number gives the same bar every time and lets a threshold be enforced; a number in the builder's hands drifts upward.

The resolution keeps the number and removes what made it unsafe:

1. **The builder is not the juror.** A record from `builder` is refused. A fresh context or the user judges; when neither exists, the builder sits a cold review whose order the record encodes (the cold read is written before the brief is reopened, and a record that says otherwise is refused), and the report says independence was reduced.
2. **Words first.** A mark is a band in words (weak, competent, strong, distinguished, exceptional) and the points must sit inside it. The words are the judgement; the points encode it.
3. **Evidence or no mark.** Every mark cites something a reader can open; the higher bands cite two things; feelings ("looks clean") are refused.
4. **The verdict is computed.** The script derives it from the marks, the minimums, the disqualifiers, the twin outcome and the floor. A juror may be stricter, with a reason, and never more lenient.
5. **Marks cannot contradict measurements.** Originality cannot reach its minimum when the twin test found finish only or the uniqueness gate measured a template; a gate that measured a stock sequence demands a system finding.
6. **The bar does not move.** The thresholds are constants in the script, checked by a test against the documents, and the method forbids raising or lowering a mark to end a loop.
7. **A total is not a ranking.** It is one jury's reading of one page against one register. Totals are not compared across projects.

What this does not solve: a fresh context of the same model is not an independent judge (H4's caveat holds), and a record can be filled in dishonestly. The script checks that a record is consistent with itself and with the measured evidence. It cannot check that the juror looked. Status: **Inferred** (a design argument from H4 and from 0.2.0's diagnosis), not measured.

## What is not proven

- **Efficacy.** No model has used 0.3. The claim that these mechanisms produce more distinctive pages than 0.2.3 has not been measured, for the same reason as before: each evaluation run is billed. The eval suite is unchanged in structure and still not run ([RESEARCH_GAPS.md](RESEARCH_GAPS.md)).
- **The thresholds** (86 overall, 16, 12, 11 and 11) were set before any calibration against human juries.
- **The signature** has been calibrated on seven invented fixture pages only.
- **The narrative cards** were written from the method's own vocabulary and have not been played in a real session.
- **`direction_check.mjs`'s language checks** (mood words, style-only thumbnails) are lexical and English-only. A device can pass them and still be weak; that is the board's to see.
- **The comparison with Taste** is of mechanisms and code at two commits, read on 2026-12-12 and 2026-12-21, and never run. It says nothing about the quality of either skill's output.
