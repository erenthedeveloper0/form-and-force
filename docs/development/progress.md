# Implementation progress

The hand-over for release 0.5.1, built on `release/0.5.1`. Read this first when you continue the work, then check it against `git status` and `git log`: the repository is the truth, this page is the map.

## Where things stand

| | |
|---|---|
| Branch | `release/0.5.1`, from `main` at `31359f0` (0.5.0, pull request 13 merged); pushed after every milestone |
| Milestone | 6 of 9 complete on 2026-12-19; 7 (validation) is next |
| Pull request | None yet. `gh` is not installed on the maintainer's machine; the maintainer allowed opening one unmerged pull request through the GitHub API with Git's saved login |
| Version | Still 0.5.0 in the files; bumped in milestone 9 |

## What 0.5.1 is

The model invents the idea; the kit and the scripts check and execute it. 0.5.0 pasted one of fifteen kit layouts into every sketch and dealt type, palette and motion from fixed tables, so its sites were polished and alike.

## Milestones

| | Milestone | Status |
|---|---|---|
| 1 | Recover the state, go-ahead, checkpoint | COMPLETE |
| 2 | Research report; the predictable fixes (items 1 to 5) | COMPLETE |
| 3 | Concept engine and the propose stage | COMPLETE |
| 4 | Authored sketches and the anti-clone check | COMPLETE |
| 5 | Brand-true imagery, kit photographs removed, jury version 3 | COMPLETE |
| 6 | Remaining fixes, rendered tests | COMPLETE |
| 7 | Variety eval, real builds, full test run | MISSING |
| 8 | The engines the validation builds need; the others deferred to 0.6 | MISSING |
| 9 | Version, changelog, docs, push, pull request | MISSING |

## What was recovered

An earlier session stopped without committing. Its work sat in the main checkout and in three worktrees, all based on `f7cc003`.

| Found in | What it held | Status | Commit |
|---|---|---|---|
| Main checkout, uncommitted | `layout_signature.mjs`, the gate by digest, the concept mark in the jury | PARTIAL; the jury gave REFINE where it should give REDIRECT, finished in `8deee45` | `a9cb76e` |
| Main checkout, uncommitted | The research report | COMPLETE | `3b9e7c6` |
| Worktree `agent-ab9f07ce40c1389a8` | Kit runtime: loader, travelling picture, stream, trail, library hashes | COMPLETE | `9522fd1` |
| Worktree `agent-a8966979a7a6e7a30` | 14 photographs removed, 14 drawn placeholders, the pages that used them | COMPLETE | `a5d677e` |
| Worktree `agent-a2e6e1a5136df1b97` | Browser setup, palette flags, graders, counts | COMPLETE | `112bc74` |
| The branch itself | Concept engine and propose stage, without documentation or tests | PARTIAL, finished in `8deee45` and `03ef030` | |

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
| `start.mjs --fonts` | PARTIAL: written, its download has no test | |

Item 5 was wider than reported: "Make the pricing page load faster" started a creative workflow.

Found on the way: the probe for hidden content excused a staged picture while scanning the page but not while checking it again, and two browser tests waited by the clock while software rendering held the frames.

## Decisions

- The variety eval is 10 headless runs, not 25, for budget. The maintainer agreed.
- A photograph or film under `assets/kit/` is now a validation error.
- A sketch is compared with the kit's layouts twice, from its source and rendered; each catches what the other misses (`research/INSTRUMENT_CALIBRATION.md`).
- The subject has no fallback: a thin subject stops the job instead of being dealt around after three tries.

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
| Every module without a browser | Passed, module by module |
| `test_concept`, `test_rendered_tools`, `test_execution_engine.Rendered`, `test_kit_runtime.Rendered`, `test_tools_and_docs` with a browser | Passed |
| `test_force.Rendered` with a browser | Its two failing tests pass after the fixes; the whole class is run again in milestone 7 |
| Still to run | The full suite in one state of the code, the retrieval benchmark, `package_skill.py`, `release_check.py`, `claude plugin validate --strict .` |

## Next actions

1. Variety eval: 10 headless runs on the ceramics brief, then the model-free test on what they proposed.
2. Build VisionPilot from its one-line brief, then the quiet physiotherapy clinic.
3. `export FF_PLAYWRIGHT_DIR="$HOME/.cache/form-and-force/playwright"`, then `python3 -m unittest discover -s tests -v`.
