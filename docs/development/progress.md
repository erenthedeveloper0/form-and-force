# Implementation progress

The hand-over for release 0.5.1, built on `release/0.5.1`. Read this first when you continue the work, then check it against `git status` and `git log`: the repository is the truth, this page is the map.

## Where things stand

Checked against the code on 2026-12-19.

| | |
|---|---|
| Branch | `release/0.5.1`, from `main` at `31359f0` (0.5.0, pull request 13 merged), pushed after every step |
| Milestone | All nine closed. 7 is closed without a pass from the jury and without the ceramics site: see below |
| Pull request | [14](https://github.com/erenthedeveloper0/form-and-force/pull/14), from `release/0.5.1` to `main`, merged on 2026-12-22 with [15](https://github.com/erenthedeveloper0/form-and-force/pull/15) (taste and flow) inside it |
| Version | 0.5.1 in `plugin.json`, `SKILL.md` and `pyproject.toml`; the changelog entry is dated 2026-12-22, the day of the merge |
| Working tree | Clean after every step |

## What 0.5.1 is

The model invents the idea; the kit and the scripts check and execute it. 0.5.0 pasted one of fifteen kit layouts into every sketch and dealt type, palette and motion from fixed tables, so its sites were polished and alike.

## Milestones

| | Milestone | Status | Where, or what is missing |
|---|---|---|---|
| 1 | Recover the state, go-ahead, checkpoint | DONE | `f7cc003`; the table below |
| 2 | Bugs that break a brief or a session (items 1 to 5) | DONE | `4a627d7`, `a9cb76e`, `9522fd1`; tests in `test_concept.py` (`RuledOut`, `GateTurns`, `PlainRequests`) and `test_kit_runtime.py` |
| 3 | Concept engine and the propose stage | DONE | `4a627d7`, `8deee45`, `4357cd9`, `13e7c41`; `concept.mjs`, `concept_check.mjs`, `propose.mjs`, `references/concept.md`. The rules added in `13e7c41` (first answers spent, the critic's expected ideas, dealt fact kinds, resting choices) have tests, and two runs by a model |
| 4 | Authored sketches and the anti-clone check | DONE | `a9cb76e`, `a7c11a3`; `layout_signature.mjs` and 18 stored layouts, read by the board, the uniqueness check and the gate |
| 5 | Brand-true imagery, jury version 3 | DONE | `a5d677e`, `8deee45`; no photograph in the kit, 14 placeholders, the concept mark, `swappable-concept` and `unrelated-imagery` |
| 6 | Remaining bugs (items 6 to 21) | DONE | `112bc74`, `9522fd1`, `1feda74`, `a7c11a3`; the table of defects below |
| 7 | Validation | DONE; neither site passed its jury | Variety: ten runs recorded; colour was spent three ways and is now spent seven ways at the palette step. VisionPilot: built and judged, 78.5 of 100, REWORK. Clinic: built and judged, 77 of 100, REWORK. Ceramics: not built. Details below |
| 8 | Engines, only as needed | DONE, as a deferral | Nothing was built for the kit. VisionPilot's camera move is the page's own code. The engines are listed for 0.6 to 0.8 in `ROADMAP.md` |
| 9 | Delivery | DONE | Version, changelog, README, compatibility and upgrade notes; the release checks; the pull request |

## Next steps

The maintainer's plan for finishing, in order. One commit or more for each, and this page is updated with every one.

| | Step | Status |
|---|---|---|
| 1 | Save the VisionPilot build and push the branch | DONE: [`examples/visionpilot/`](../../examples/visionpilot/README.md) |
| 2 | Settle the five uncommitted files; the full suite in one state of the code | DONE. A clinic, surgery, dental or other practice reads as a service site; a design practice is still a studio. The wide sheet wraps. The audit's first width reads 1.0 s where it read 4.7 s |
| 3 | Milestone 7: a valid jury for VisionPilot, the clinic, five palette strategies in ten runs, the anti-repeat rules run by the model | DONE. Two valid juries by a fresh juror: [VisionPilot](../../examples/visionpilot/README.md#the-jury) 78.5 and [the clinic](../../examples/harbour-road/README.md#the-jury) 77, both REWORK. Palettes: 7 strategies where there were 3 ([how](../../research/CONCEPT_RESEARCH.md#colour-measured-again)). Anti-repeat rules: run on two similar briefs; they caught the repeats, one got round them, and that hole is closed ([what happened](../../research/CONCEPT_RESEARCH.md#two-similar-briefs-one-after-the-other)). |
| 4 | Find and fix bugs, about ten; the rest in `known-issues.md` | DONE. Twelve fixed, each with a test: see "Fixed" in the [changelog](../../CHANGELOG.md), from the page audit's exit codes on. What is left is in [known issues](known-issues.md). `jury.md` and `concept.md` now say that the critic is never the juror |
| 5 | List the hard limits and decide on each, in `limits.md` | DONE: [limits](limits.md). Six are adjustable for one job with `start.mjs --limits`, two were raised, the rest are kept with a reason. Tests in `test_limits.py` |
| 6 | Changelog, `SKILL.md`, push, one unmerged pull request | DONE. The changelog was checked against the code line by line; that found four tools which ignored unknown options, and a job opened with 0.5.0 that could not choose its frame. Both are fixed |

The folder that held the VisionPilot build was cleared by a restart on 2026-12-19, before it was committed. It was rebuilt by replaying the commands recorded in that session's transcript: every scripted edit applied, the critic's scores came out the same, and the interaction check passes 11 of 12 with one not applicable, as before. The run's random seed and the rendered evidence are lost; the evidence is made again in step 3.

## Taste and flow, the second half

Built on `release/0.5.1-taste-and-flow`, a branch of `release/0.5.1` that lands in pull request 14 through a pull request of its own. The plan, what was rejected and why, is in [taste-and-flow-plan.md](taste-and-flow-plan.md); the evidence is in [TASTE_RESEARCH.md](../../research/TASTE_RESEARCH.md) and [FLOW_RESEARCH.md](../../research/FLOW_RESEARCH.md).

| | Step | Status |
|---|---|---|
| 1 | Study Taste Skill at its source, how studios decide and compose, and what the first flow run got wrong | DONE |
| 2 | The taste brief, the reference with tests, the studied relationships, the measures, remembered decisions | DONE: `taste.mjs`, `taste_facts.mjs`, `references/taste.md`; tests in `test_taste.py` |
| 3 | Jurors whose eye is checked, and rounds that only go up | DONE: `review.mjs`, `jurors.mjs`, `assets/pairs/`; tests in `test_review.py` |
| 4 | The score, three of them and a cold choice; the signature filmed, picked and proven alone; the storyboard | DONE: `flow.mjs`, `score.mjs`, `storyboard.mjs`, `references/flow.md`; tests in `test_flow.py` |
| 5 | Scans, light and models with their record | DONE: `assets.mjs material`, `materials.mjs`; tests in `test_material.py` |
| 6 | The hand-off to builders, joining their acts, the seams and one finishing hand | DONE: `flow.mjs handoff`, `assemble.mjs`, `seams.mjs`, `assets/stage/`; tests in `test_assembly.py` |
| 7 | The gate and the jury ask for all of it | DONE: `gate.mjs`, `jury_score.mjs` |
| 8 | One trial, on the VisionPilot brief, through every stage | DONE, and **the page did not pass**: 16, 18 and 19 of 25 in its third and last round, and 79 of 100 from the final juror (REWORK). One reading. [The record](taste-and-flow-plan.md#the-trial) |

## Validation so far

The full suite passes on the final code, with a browser: see [tests](#tests).

### Variety, one brief, ten runs

Ten headless sessions (Claude Sonnet 5.5) took the ceramics brief to an accepted proposal. Thirteen were started: runs 8 to 10 were stopped early and started again after a change. They ran before the rules of `13e7c41`.

| Distinct in 30 treatments | 0.5.0 | These runs | Beaten |
|---|---|---|---|
| Type pairs | 4 | 27 | Yes |
| Motion characters | 6 | 10 | Yes |
| First screens | 10 | 18 | Yes |
| Palette strategies | 3 | 3; asked again after the fix, 7 | Yes, at the palette step |
| Commonest kit part | `to-drawing`, 30 of 30 | None used | Yes |
| Ideas, by what they say | None to count | 8; three ideas fill 25 of 30 | |

### VisionPilot

From the brief "Make me a website for VisionPilot." Nothing about it is in the skill's code.

| | |
|---|---|
| Seeds | 13: 3 kept, 3 pushed, 7 killed |
| Treatments | T1 "One V opens, the other closes", T2 "The still point", T3 "A tenth of a second" |
| Cold critic, bar 70 | T1 80, T2 51, T3 47. Only T1 passed. It was reworked afterwards on the critic's point |
| Built | T1. From above, what the camera sees is a V, the name's first letter; the view comes down into the driver's seat, the V opens into the windscreen, and the stretched words on the road can be read. Anton and Public Sans, a yellow colour field, no kit part |
| Jury, round 1 of 2 | 78.5 of 100, REWORK (86 ships), no disqualifier, 13 findings. Judged by a fresh juror that was never the critic, on the final source; `jury_score.mjs` accepts the record. It replaces an earlier round that was not valid, because the critic had judged it |
| What sets the verdict | Nothing before the form says who it is for or which vehicles it steers. Two smaller findings at the same level: four of ten screens on one movement, and figures that are not about the product |
| Gate | Everything passes except the jury. The page has not been changed since: [the record and the findings](../../examples/visionpilot/README.md#the-jury) |

### The clinic

From the brief in `evals/clinic-site-quiet-not-bland/prompt.md`. Register quiet, scope L.

| | |
|---|---|
| Concept | Passed at the first check: 13 seeds (3 kept, 2 pushed, 8 killed), critic 84, 69 and 68 of 100. The author marked its own treatments (`self-cold`), because the one subagent was kept as juror |
| Built | "Two windows, lit". Paper and one signal colour, Castoro and Atkinson Hyperlegible Next, no kit part |
| On the final source | Audit: no hard blocker at five widths. Interactions: 12 of 12. Uniqueness: PASS |
| Jury, round 1 of 2 | 77 of 100, REWORK, no disqualifier, 12 findings |
| Found on the way | The audit took the largest text on a screen for its headline, so a price in a window made the page a "centred stack". Fixed, with a test |

### The one subagent

This plan allows one, for step 3. It is the juror of both sites and has been the critic of neither.

## What was recovered

An earlier session stopped without committing. Its work sat in the main checkout and in three worktrees, all based on `f7cc003`.

| Found in | What it held | Status | Commit |
|---|---|---|---|
| Main checkout, uncommitted | `layout_signature.mjs`, the gate by digest, the concept mark in the jury | PARTIAL; the jury gave REFINE where it should give REDIRECT, finished in `8deee45` | `a9cb76e` |
| Main checkout, uncommitted | The research report | COMPLETE | `3b9e7c6` |
| Worktree `agent-ab9f07ce40c1389a8` | Kit runtime: loader, travelling picture, stream, trail, library hashes | COMPLETE | `9522fd1` |
| Worktree `agent-a8966979a7a6e7a30` | 14 photographs removed, 14 drawn placeholders, the pages that used them | COMPLETE | `a5d677e` |
| Worktree `agent-a2e6e1a5136df1b97` | Browser setup, palette flags, graders, counts | COMPLETE | `112bc74` |
| The branch itself | Concept engine and propose stage, without documentation or tests | PARTIAL, finished in `8deee45` and `03ef030` | `4a627d7` |

The worktrees are kept until the maintainer says otherwise. Everything in them is committed on the branch. There are no stashes.

## The reported defects

Every one was checked against the code at `31359f0` before anything changed.

| Items | Status | Test |
|---|---|---|
| 1, 2, 5, 7, 8, 16, 21 (`--frames`) | COMPLETE | `tests/test_concept.py` |
| 2, the `last_assistant_message` field | NOT REPRODUCED: Claude Code's hook reference lists it on Stop, and recommends it over `transcript_path` | |
| 3, 4, 9 to 14, 19 | COMPLETE. In item 9 the `cubic-bezier` curves already reached GSAP; `--spring`, `--dur-move-out`, `--stagger-decay` and `--ease-leave` did not, and now do | `tests/test_kit_runtime.py` |
| 6, 17, 18, 20, 21 (palette) | COMPLETE | `tests/test_tools_and_docs.py` |
| 15 | COMPLETE, checked by reading the pages | |
| `start.mjs choose --fonts`, and `--css` with a folder | COMPLETE; the folder used to crash it | `tests/test_concept.py` |

Item 5 was wider than reported: "Make the pricing page load faster" started a creative workflow.

Found by the one real build, and fixed in `a7c11a3`: a picture that fills the screen made a sketch drawn from nothing look like a kit layout; a build that left its frame on purpose had nowhere to record it; the check for loops at rest was fooled by an opening; an interaction that does not exist under reduced motion counted as broken.

## Decisions

- The variety eval is 10 headless runs, not 25, for budget. The maintainer agreed.
- A photograph or film under `assets/kit/` is now a validation error.
- A sketch is compared with the kit's layouts twice, from its source and rendered; each catches what the other misses (`research/INSTRUMENT_CALIBRATION.md`).
- The subject has no fallback: a thin subject stops the job instead of being dealt around after three tries.
- Asking the model for "obvious" ideas to refuse did not work: it listed bad pages and kept its favourites. It now writes its own first answers, and those are spent.

## Baseline, 0.5.0 at `31359f0`

| Check | Result |
|---|---|
| Unit tests | 338 run, 35 skipped (they need a browser), none failed |
| Skill, repository, docs, site, routing, catalogue, `claude plugin validate --strict` | Passed |
| Retrieval benchmark | 32 of 32; precision 0.90, diversity 0.91 |
| Ceramics brief, 40 seeds | 4 of 28 type pairs, 3 of 6 strategies, 6 of 16 characters, `to-drawing` in 120 of 120 frames |

## Tests

On the code of the pull request, 2026-12-19.

| Check | Result |
|---|---|
| The full suite, with a browser | 484 run, none skipped, none failed. Runs before it found five real faults, all fixed: an index read as a centred stack, two leftovers of this release, a closed seam taken for a blank surface, and movements a filmstrip did not list |
| Retrieval benchmark | 32 of 32; precision 0.90, diversity 0.91 |
| `validate_repository`, `validate_skill`, `sync_docs --check`, `site/build.py --check`, `route.mjs check`, `force.mjs validate` | Passed |
| `package_skill.py` | Builds, verifies and reproduces byte for byte |
| `claude plugin validate --strict .`, and an install from this clone in a clean configuration | Passed with Claude Code 2.1.325 |
| `release_check.py --online` | One FAIL, which only `main` can clear: CI runs on pushes to `main`, and this is a branch. Not run: the install commands against the current Claude Code documentation, private vulnerability reporting, the paid model evaluations |

On the code of [taste and flow](#taste-and-flow-the-second-half), 2026-12-22, before its pull request:

| Check | Result |
|---|---|
| The full suite, with a browser | 651 run, none skipped; 484 before this half. One process for each test class, four at a time. One failed, `test_the_scenes_play_and_clean_up`, while a second suite ran beside it: its class passes on a quiet machine ([known issues](known-issues.md)). The run before it found a fault in a test: two pictures were compared by their bytes, and the browser puts a colour profile into some files |
| The same suite without a browser, as CI runs it | None failed; 79 skipped |
| `validate_repository`, `sync_docs --check`, `site/build.py --check`, `package_skill.py` | Passed |
| `claude plugin validate --strict .` | Passed |
| Paid model evaluations | Not run |

To run the suite again: `python3 -m unittest discover -s tests -v`, with `export FF_PLAYWRIGHT_DIR="$HOME/.cache/form-and-force/playwright"` in the same shell. Without it the browser tests are skipped, unless the skill's cache holds a browser driver. CI has none: to see what it sees, point `HOME` and `XDG_CACHE_HOME` at an empty folder. The first CI run of the pull request failed on five tests that had lost their "needs a browser" marker, which a machine with a browser does not show. With many browsers open at once, a filmstrip can miss an entrance ([known issues](known-issues.md)); run that test alone before you change anything.

## After the merge

1. Tag the merge commit and make the GitHub release with the ZIP ([releasing](releasing.md#releasing-a-new-version)).
2. A second round for one of the two examples. VisionPilot needs the least: its first screens have to say who it is for and which vehicles it steers.
3. The ten runs of the ceramics brief again, now that first answers are spent. It is the first item of the [roadmap](../../ROADMAP.md).
