# Implementation progress

The hand-over for release 0.5.1, built on `release/0.5.1`. Read this first when you continue the work, then check it against `git status` and `git log`: the repository is the truth, this page is the map.

## Where things stand

Checked against the code on 2026-12-19, at `6c710ce`.

| | |
|---|---|
| Branch | `release/0.5.1`, from `main` at `31359f0` (0.5.0, pull request 13 merged). `6c710ce` is pushed; the commit that holds this page waits for the maintainer's word |
| Milestone | 2 to 6 and 8 done; 7 and 9 partly done |
| Pull request | None. `gh` is not installed on the maintainer's machine; the maintainer allowed opening one unmerged pull request through the GitHub API with Git's saved login |
| Version | 0.5.1 in `plugin.json`, `SKILL.md` and `pyproject.toml`; the changelog entry is marked Unreleased |
| Working tree | Five code and test files are changed and not committed, on purpose: one has a failing test and none has been verified ([step 1](#next-steps)) |

## What 0.5.1 is

The model invents the idea; the kit and the scripts check and execute it. 0.5.0 pasted one of fifteen kit layouts into every sketch and dealt type, palette and motion from fixed tables, so its sites were polished and alike.

## Milestones

| | Milestone | Status | Where, or what is missing |
|---|---|---|---|
| 1 | Recover the state, go-ahead, checkpoint | DONE | `f7cc003`; the table below |
| 2 | Bugs that break a brief or a session (items 1 to 5) | DONE | `4a627d7`, `a9cb76e`, `9522fd1`; tests in `test_concept.py` (`RuledOut`, `GateTurns`, `PlainRequests`) and `test_kit_runtime.py` |
| 3 | Concept engine and the propose stage | DONE | `4a627d7`, `8deee45`, `4357cd9`, `13e7c41`; `concept.mjs`, `concept_check.mjs`, `propose.mjs`, `references/concept.md`. The rules added in `13e7c41` (first answers spent, the critic's expected ideas, dealt fact kinds, resting choices) have tests, and have never been run by a model |
| 4 | Authored sketches and the anti-clone check | DONE | `a9cb76e`, `a7c11a3`; `layout_signature.mjs` and 18 stored layouts, read by the board, the uniqueness check and the gate |
| 5 | Brand-true imagery, jury version 3 | DONE | `a5d677e`, `8deee45`; no photograph in the kit, 14 placeholders, the concept mark, `swappable-concept` and `unrelated-imagery` |
| 6 | Remaining bugs (items 6 to 21) | DONE | `112bc74`, `9522fd1`, `1feda74`, `a7c11a3`; the table of defects below |
| 7 | Validation | PARTLY DONE | Variety: ten runs recorded, one baseline number not beaten. VisionPilot: built, not through the jury. Clinic: only started. Ceramics: not started. Full test suite: not run in one state. Details below |
| 8 | Engines, only as needed | DONE, as a deferral | Nothing was built for the kit. VisionPilot's camera move is the page's own code. The engines are listed for 0.6 to 0.8 in `ROADMAP.md` |
| 9 | Delivery | PARTLY DONE | Version, changelog and roadmap are in `6c710ce`. Missing: `README.md` status and limitations, the release checks, the release date, the pull request |

## Next steps

In order. Each is small enough to commit by itself.

1. **Settle the five uncommitted files.**
   - `skills/form-and-force/scripts/sites.json`, `tests/test_execution_engine.py`: "physiotherapy" and "book an appointment" now read as a service site. One subtest fails: "A website for our dental practice" reads as a studio, because `studio` also matches "practice" and comes first in `SITE_ORDER` (`force.mjs`).
   - `skills/form-and-force/scripts/contact_sheet.mjs`, `tests/test_rendered_tools.py`: a row wider than 4000 px repeated itself, so it now wraps. The new test, `WideSheet`, cannot pass yet: the file does not import `subprocess`.
   - `skills/form-and-force/scripts/audit_page.mjs`: draws one page before timing. The first width was charged for the browser's start: VisionPilot's largest paint at 390 px read 4.9 s in the audit and 0.04 s on a warm browser. Not yet shown to work.
2. **Measure words over inline SVG.** `skills/form-and-force/scripts/design_facts.mjs` (`TEXT_OVER_PICTURE`, line 470) leaves `svg` out, so a lane line hid the word "not" in a safety claim and only the juror saw it. Add it, with a test in `tests/test_rendered_tools.py`, then take the "planned, not implemented" note out of `references/jury.md` §8.
3. **Keep the VisionPilot build.** The site and its evidence (35 MB) are only in a temporary folder, which a restart can clear: `/private/tmp/claude-501/s/874266884386/scratchpad/builds/visionpilot`. Decide where it lives before anything else is done with it.
4. **Finish VisionPilot.** A complete audit and uniqueness check on the final source, then a jury by somebody who has not read its treatments: a person, or one more fresh context if the maintainer allows it. Then `gate.mjs`.
5. **Say in the references that the critic cannot be the juror** (`references/concept.md` §6, `references/jury.md` on independence). `jury_score.mjs` already refuses such a record; nothing warns of it beforehand, and this build lost its jury to it.
6. **Measure variety again**, with the rules of `13e7c41` in place: five to ten runs of the ceramics brief, about $0.70 each, and only with the maintainer's go-ahead, because the ten that were approved are used. `tooling/variety.mjs`, `tests/fixtures/variety/`, `tests/test_variety.py`, `research/CONCEPT_RESEARCH.md` section (e).
7. **Build the quiet physiotherapy clinic**, after step 1. Only its questions exist so far. It is the first real use of the quiet register's new palette strategies.
8. **Finish the documents:** `README.md` (status still says 0.5.0; limitations should name the ten runs and the one build), `docs/reference/compatibility.md` after an install check, the date in `CHANGELOG.md`.
9. **Run everything in one state of the code** ([the list](#tests-so-far)), then open the pull request against `main`, unmerged and without attribution lines.

## Validation so far

### Variety, one brief, ten runs

Ten headless sessions (Claude Sonnet 5.5) took the ceramics brief to an accepted proposal. Thirteen were started: runs 8 to 10 were stopped early and started again after a change. They ran before the rules of `13e7c41`.

| Distinct in 30 treatments | 0.5.0 | These runs | Beaten |
|---|---|---|---|
| Type pairs | 4 | 27 | Yes |
| Motion characters | 6 | 10 | Yes |
| First screens | 10 | 18 | Yes |
| Palette strategies | 3 | 3 | **No** |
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
| Jury, round 1 | 72.5 of 100, REFINE, one disqualifier (words under a drawn line at 768 and 1024). **Not a valid record**: the juror was also the critic, so `jury_score.mjs` refuses it |
| After round 1 | The findings about the page were worked into it. Nobody but the builder has looked at that version |
| On the final source | Last complete audit: no hard blocker at five widths. Interaction check: passed, 11 of 12, one stated as not applicable. A later audit was interrupted, and the gate has not been run |

### The one subagent

The budget allows one for the whole job. It was the VisionPilot critic, then its juror. It is used.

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

## Tests so far

| Check | Result |
|---|---|
| `test_concept` | 57 run, 2 skipped without a browser, none failed, at `a7c11a3`; its two rendered clone tests passed in a browser |
| `test_rendered_tools.InteractionCheck`, in a browser | 6 passed at `a7c11a3` |
| `test_kit_runtime.Rendered`, `test_tools_and_docs`, in a browser | Passed at `1feda74` |
| `test_force.Rendered`, in a browser | Its two failing tests pass after the fixes; the whole class has not been run again |
| `test_execution_engine`, `test_force`, with the uncommitted files | 80 run, 8 skipped, **1 failed**: the dental practice of step 1 |
| Retrieval benchmark, with the uncommitted files | 32 of 32; precision 0.90, diversity 0.91 |
| `validate_repository`, `validate_skill` | Passed with this page |
| **Still to run, in one state of the code** | `python3 -m unittest discover -s tests -v`, with `export FF_PLAYWRIGHT_DIR="$HOME/.cache/form-and-force/playwright"` in the same shell; without it the browser tests are skipped and say nothing. Then `sync_docs.py --check`, `site/build.py --check`, `package_skill.py`, `route.mjs check`, `force.mjs validate`, `release_check.py`, `claude plugin validate --strict .` |
