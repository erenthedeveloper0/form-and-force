# Implementation progress

The hand-over for release 0.5.0, built on `overhaul/execution-engine`. Read this first when you continue the work, then check it against `git status` and `git log`: the repository is the truth, this page is the map.

## Where things stand

| | |
|---|---|
| Branch | `overhaul/execution-engine`, from `main` at `9f06cf6` (0.4.0) |
| Commits | `e010eae` (the change), `b9da0dd` (Release 0.5.0), and this page's update |
| Pull request | [#13](https://github.com/erenthedeveloper0/form-and-force/pull/13) into `main`, open, for the maintainer to review and merge |
| Version | 0.5.0 in `plugin.json`, `pyproject.toml`, `SKILL.md` and `CHANGELOG.md` |
| State | Implementation complete; what is not proven is listed below |

## What was asked for, and where it is

"Complete" means implemented and passing its tests, and for anything visible, also looked at in a browser.

| Requirement | Status | Where |
|---|---|---|
| Activation from an ordinary request | Complete | `hooks/hooks.json`, `activate.mjs`; 35 activating and 24 silent prompts in tests |
| One command from brief to plan | Complete | `start.mjs`, thirteen site types |
| F.O.R.C.E. (fingerprint, filter, rank, triangulate, diversify, packet, feedback) | Complete | `force.mjs`, `force.json`, `catalog.json` (70 entries); 32 of 32 benchmark briefs |
| The kit: 38 moments, 12 surfaces, 15 layouts, 2 treatments, 3 experiences | Complete | `assets/kit/`; three galleries play every part wide, narrow, reduced and after clean-up |
| Photographs with provenance, licensed search, generated stills | Complete | `assets/kit/photos/credits.json`, `assets.mjs`; the validator checks every credit |
| Finish gate and evidence log | Complete | `gate.mjs`, `evidence.mjs` |
| Anti-slop: static, copy and rendered | Complete, not calibrated | `slop_scan.mjs`, `design_facts.mjs`; the new questions were tuned on fixture pages only |
| Taste study and external discovery | Complete | [Execution study](../../research/EXECUTION_STUDY.md) §3 and §4 |
| One page taken end to end | Complete | "Make me a portfolio site." with a sample furniture maker; every gate row passed except the jury, which needs an independent juror |
| The other four representative briefs | Started only | `start.mjs` gave each a plan, three seeded sketches and an armed gate; no page was built |

## Decisions worth knowing

- **A whole page stands on a layout or an experience.** F.O.R.C.E. lets a single part anchor only a section.
- **The site type never decides the visual role.** If the brief and the frame say nothing about the look, that role stays empty instead of being filled by habit.
- **Name the cause, or cut the effect.** The spectacular parts are for subjects that really do the thing ([kit.md](../../skills/form-and-force/references/kit.md) §4).
- **A kit photograph is public domain or CC0.** The validator refuses anything else.
- **Superseded, not to be finished:** a start that only deals cards (now inside `start.mjs`), a standalone reference picker (F.O.R.C.E.), and the roadmap's optional finish gate (`gate.mjs`).
- **Left out on purpose:** the leads at the end of the study's §4.

## Checks, 2026-12-18

| Check | Result |
|---|---|
| `validate_repository.py`, `package_skill.py`, `sync_docs.py --check`, `site/build.py --check` | Passed |
| Unit and regression tests (338, of which 35 need a browser) | Passed |
| Those 35 browser tests, playwright-core 1.66.1 driving Brave | Passed |
| `claude plugin validate --strict .`, Claude Code 2.1.325 | Passed |
| Retrieval benchmark | 32 of 32; precision 0.90, diversity 0.91, 793 tokens a packet |
| Paid model evaluations, a blind comparison, an independent jury, Windows, real devices | Not run |

## How to check the work

- Free checks: the five commands in [CONTRIBUTING](../../CONTRIBUTING.md#checks-before-you-push).
- The browser tests need `FF_PLAYWRIGHT_DIR="$HOME/.cache/form-and-force/playwright"`. They are sensitive to load: at most three browsers at once, and rerun a failure alone before believing it.
- The test modules are independent. Running them at the same time takes about 20 seconds without a browser, instead of about three minutes one after another.

## Next actions

1. Review and merge the pull request (the maintainer).
2. The first group in the [roadmap](../../ROADMAP.md): repeat the generation comparison on 0.5, measure activation again on a model, and have independent jurors read the pages.
3. Run the new rendered questions on the reference sites before trusting them ([calibration](../../research/INSTRUMENT_CALIBRATION.md#the-questions-added-in-05)).
