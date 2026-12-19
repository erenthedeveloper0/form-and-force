# Implementation progress

The hand-over for release 0.5.1, built on `release/0.5.1`. Read this first when you continue the work, then check it against `git status` and `git log`: the repository is the truth, this page is the map.

## Where things stand

| | |
|---|---|
| Branch | `release/0.5.1`, from `main` at `31359f0` (0.5.0, pull request 13 merged) |
| Milestone | 1 of 9 complete: state recovered, go-ahead received on 2026-12-19 |
| Pull request | None yet. `gh` is not installed on the maintainer's machine; the maintainer allowed opening it through the GitHub API with Git's saved login |
| Version | Still 0.5.0 in the files; bumped in milestone 9 |

## What 0.5.1 is

The model invents the idea; the kit and the scripts check and execute it. 0.5.0 pasted one of fifteen kit layouts into every sketch and dealt type, palette and motion from fixed tables, so its sites were polished and alike.

## Milestones

| | Milestone | Status |
|---|---|---|
| 1 | Recover the state, go-ahead, checkpoint | COMPLETE |
| 2 | Research report on turning a brand fact into an idea; the predictable fixes | PARTIAL |
| 3 | Concept engine and the propose stage | MISSING |
| 4 | Authored sketches and the anti-clone check | MISSING |
| 5 | Brand-true imagery, kit photographs removed | MISSING |
| 6 | The engines the validation ideas need | MISSING |
| 7 | Jury, activation in any language, variety eval | MISSING |
| 8 | Real builds, tests, review of every diff | MISSING |
| 9 | Version, changelog, docs, push, pull request | MISSING |

## The reported defects

Every one was checked against the code at `31359f0` before anything changed. All were confirmed except:

| Item | Status | What the code showed |
|---|---|---|
| 2, the `last_assistant_message` field | NOT REPRODUCED | Claude Code's hook reference lists it on Stop, and recommends it over `transcript_path`. The rest of item 2 is confirmed |
| 9, motion tokens | PARTIAL | The `cubic-bezier` curves do reach GSAP through `tokens()`; `--spring`, `--dur-move-out`, `--stagger-decay` and `--ease-leave` do not |

Item 5 is wider than reported: "Make the pricing page load faster" starts a creative workflow.

## Baseline, 0.5.0 at `31359f0`

| Check | Result |
|---|---|
| Unit tests | 338 run, 35 skipped (they need a browser), none failed |
| Skill, repository, docs, site, routing, catalogue, `claude plugin validate --strict` | Passed |
| Retrieval benchmark | 32 of 32; precision 0.90, diversity 0.91 |

## Next actions

1. Start the fixes that need no design decision, each with a regression test.
2. Read the research report, then write the concept engine.
