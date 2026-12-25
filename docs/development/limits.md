# Limits

Every hard limit in the skill and its tools, with a decision on each from the 0.5.1 review: **kept** with the reason, **raised**, or **adjustable** for one job. A limit that is not a fixed number but a check with a blind spot is in [known issues](known-issues.md).

## Adjustable for one job

`start.mjs "<brief>" --limits "surfaces=1,images-kb=6000"` changes these for the whole job. They are written to `limits` in `.ff/request.json` (in `plan.json` where frames are dealt at once) and can be edited there. Every check reads them from that file. The plan, the audit and the gate name each changed limit, so the report has to name it too. They are for what the user asks for; an agent that meets a limit keeps to it.

| Name | Normal value | Range | What it changes |
|---|---|---|---|
| `moments` | Quiet 1, composed 2, expressive 3, radical 4 | 0 to 8 | Kit moments a frame may mount |
| `surfaces` | Quiet 0, composed 1, expressive 1, radical 2 | 0 to 4 | Canvas and WebGL surfaces a frame may mount. A brief that rules WebGL out still wins |
| `image-kb` | 700 | 100 to 4000 | The heaviest single picture. `assets.mjs` writes files that fit under it |
| `images-kb` | 3500 | 500 to 20000 | All pictures of a page |
| `script-kb` | 900 | 100 to 4000 | All scripts of a page, compressed |
| `rounds` | M 1, L 2, XL 3, review 1 | 1 to 6 | Rounds the jury may sit |

## Raised in 0.5.1

| Limit | Was | Is | Why |
|---|---|---|---|
| Idle hours before the finish gate disarms itself (`gate.mjs`) | 36 | 96 | A build started on Friday was let go on Monday without a word. A turn that does not touch the site is let through anyway, so a longer hold costs nothing |
| `wait:` in an interaction inventory (`interaction_check.mjs`) | 3000 ms | 10000 ms | Openings are now written for the page, and the check cannot see a movement that the page drives with its own frame loop. A check that waits for the state is still better |
| Colour strategies a register can choose from (`palette.mjs`) | 2 in quiet | 6 or more in each | Three different treatments could never pass in quiet work |

## Ideas and frames: kept

| Limit | Value | Where | Why it stays |
|---|---|---|---|
| Seeds in a first round | 12, with a spread over moves and kinds | `concept.json` | The first ideas are the ones everybody has. Fewer seeds gave three ideas in 25 of 30 treatments |
| First answers | 8 questions, at least 5 different facts | `concept.json` | Same reason. They are what makes the obvious answer unusable |
| Treatments | 3, from 3 different moves, 2 kinds of hero, 1 without WebGL | `concept.json`, `concept.mjs` | Enough to compare on one board. The one without WebGL makes sure that the effect is not the idea |
| The critic's bar | 70 of 100, with a minimum for each question | `concept.json` | It decides which ideas are drawn, and a lower bar would only move the failure to the jury |
| Tries before an answer is dealt | 3 | `propose.mjs` | It ends a loop, and the plan says that it happened |
| Colour strategies open in a run | 4, one of them dealt | `propose.mjs` | It is what makes runs differ ([measured](../../research/CONCEPT_RESEARCH.md#colour-measured-again)) |
| Distance from recent projects | 6 projects for faces, 4 for hues, 3 for motion, 12 for ideas | `propose.mjs` | `--no-history` turns it off |
| Dealt frames | 1 to 4 | `start.mjs --frames` | The deck has four contrasts to give |
| Frames on a board | 6 | `sketch_board.mjs` | More are too small to judge. Make a second board |
| References for a frame | 3, from 5 candidates | `force.json` | More references average each other out |

## Typefaces: kept

| Limit | Value | Where | Why it stays |
|---|---|---|---|
| Where a face comes from | The library of 86 faces, or the brand | `type.json`, `propose.mjs` | Each has a checked licence, source and role. A face that the user names goes in through `--brand`, which is binding and skips every rule below |
| Common faces | 24 are refused without a reason | `type.json` | It is not a ban: `whyCommon` in the proposal opens them |
| Resting faces | Some rest in each run | `propose.mjs` | Not a ban either: `whyResting` opens them |

## Canvas, WebGL and pictures: kept

| Limit | Value | Where | Why it stays |
|---|---|---|---|
| One thing follows the pointer | 1 | `concept.mjs` | Two fight for the same signal |
| Pinned parts | 1 in composed work, 2 above it, when frames are dealt | `start.mjs` | Each one takes the scroll away from the visitor |
| Pixel ratio of kit surfaces | 1.5 (2 for `set-in-words`) | `surfaces/gl.js` | Twice the pixels cost up to four times the work, and a moving surface does not show it |
| Layout shift | 0.25 | `audit_page.mjs` | The same on every machine. Google calls more than 0.25 poor, and the audit already notes anything over 0.1 |
| Width of a picture that is searched for | 1200 px or more | `assets.mjs` | Smaller files go soft on a wide screen |
| Pictures in the kit | None | `validate_repository.py` | They turned up on sites they had nothing to do with |

## Judgement: kept

| Limit | Value | Where | Why it stays |
|---|---|---|---|
| To ship | 86 of 100, with a minimum for six dimensions | `jury_score.mjs` | The number is the meaning of the verdict. Both examples are under it, and that is not a reason to move it |
| Similarity to a kit layout, a stock page or an earlier project | Calibrated thresholds | `layout_signature.mjs`, `design_facts.mjs` | Measured on real pages ([calibration](../../research/INSTRUMENT_CALIBRATION.md)). Change them with a new measurement only |
| Contrast, keyboard use, target size | WCAG 2.2 AA | `audit_page.mjs`, [floor.md](../../skills/form-and-force/references/floor.md) | Not a matter of taste |

## Taste: new in 0.5.1

Numbers marked *default* are choices of this skill. No study was found for them ([taste research](../../research/TASTE_RESEARCH.md)).

| Limit | Value | Where | Why |
|---|---|---|---|
| What a site always does, and never does | 3 and 3 | `taste.mjs` | *Default.* Few enough to hold in mind, and each is tied to a fact |
| Loud sections | Quiet 1, composed 2, expressive and radical 3; never three sections in a row at one level | `taste.mjs` | *Default.* A page where everything is loud has no peak |
| Words in a section | 35 where it is loud, 80 in the middle, 120 where it is quiet | `taste.mjs`, `measures.json` | *Default.* A reason in the ledger buys more |
| A run that repeats a recent one | More than half of the decisions compared, against the last 6 projects | `taste.mjs` | *Default.* It is sent back, and a reason with a fact answers it |
| A juror's eye | 5 of 6 pairs right | `jurors.mjs` | By guessing, about one in sixty would get there with three answers to choose from |
| To pass a taste review | 18 of 25 from each of three jurors, nothing under 3 | `jurors.mjs` | *Default*, kept from the first scored build |
| Taste rounds | 3, then the user decides | `review.mjs` | The first scored build went to four and did not pass. More rounds were not what it lacked |

## Flow: new in 0.5.1

Numbers marked *default* are choices of this skill ([flow research](../../research/FLOW_RESEARCH.md)). A length can be passed with a reason in the score.

| Limit | Value | Where | Why |
|---|---|---|---|
| Screens an act may run | Open 2.5, explain and prove 2, decide, act and close 1.5, the signature and its return 4 | `techniques.json` | *Default.* An act of the first scored build ran 6.8 screens with empty stretches |
| Screens in which the scroll is held | 3 | `techniques.json` | *Default.* People recover from a short takeover and lose their place in a long one |
| Screens of a page | Quiet 10, composed 13, expressive 16, radical 18 | `techniques.json` | *Default* |
| A stretch in which nothing changes | 1.5 screens | `seams.mjs` | *Default.* It is a question at 1440 and at 390 |
| Supporting moments, heavy techniques, WebGL surfaces, small responses, quiet acts | By register | `techniques.json` | *Default.* One moment is loud because the others are not |
| Fades and hard cuts | 1 and 2 on a page | `score.mjs` | *Default.* A fade says that something ended |
| Scores to choose from | 3, of different shape, verb and fact; 20 of 30 to be chosen | `flow.mjs` | *Default* |
| Films to choose the signature from | 3, by three jurors | `flow.mjs` | *Default.* One idea that reads well is not a choice |
| To pass the spike or the storyboard | 18 of 25, nothing marked 1 | `flow.mjs`, `storyboard.mjs` | *Default*, kept from the first scored build |
| Rounds for each | 3, then the user decides; each follows a change | `jurors.mjs` | The first scored build went to four |
| Material marked low from one source | 2 rounds, then another source | `flow.mjs` | Four rounds of other shaders left it at 2 |
| An act's files | 60 KB of script, 700 KB a picture, 4 ms a frame | `builder-rules.md` | *Default.* Told to builders. The audit measures the page |

## The kit and the benchmark: new in 0.5.3

| Limit | Value | Where | Why |
|---|---|---|---|
| A piece fits | 60 of 100 | `sections.mjs` | *Default.* Set by reading the answers for six sample briefs: from there the job of the piece is the job of the section. Under it, making the section is the normal case |
| Candidates for a section | 4 layouts, 3 parts | `sections.mjs` | *Default.* Few enough to draw on one sheet and to read |
| Sections that stand on the kit | 60% of those it fits, on a page or a site | `foundation.mjs` | *Default.* The rest can be made here, with a reason each. One is not counted: the opening or a loud section made here from the start, because it carries what the page is remembered for |
| Only dressed, adapted, written again | 85%, 50% and 12% of the piece's layout rules still there | `foundation.mjs` | *Default.* Read off a recorded page at each stage |
| Pieces that stay only dressed | Half, and never the opening or a loud section | `foundation.mjs` | *Default.* A quiet section may stay close to its piece |
| An opening against the layout it began as | Fails at 0.92 alike, a question from 0.64 | `uniqueness.mjs` | It may begin there and may not end there |
| Principles taken from the benchmark | 3 to 5 | `benchmark.mjs` | *Default.* More than that is a copy |

## Layout: new

| Limit | Value | Where | Why |
|---|---|---|---|
| Two sections stand alike | 70% of the weighted properties both are known to have | `composition.mjs` | *Default.* What leads counts twice. At this value four template pages are named and five directed ones are not |
| Forces a section pushes | Two, one for a quiet section; one fewer on a built page | `composition.mjs` | From composition.md §1. A browser cannot read two of the ten properties |
| Led by the same thing in a row | 3 | `composition.mjs` | *Default* |
| Led by words | 60% of the sections, where the page has pictures | `composition.mjs` | *Default* |
| Drift from the plan | 3 properties of the six that are read reliably | `compose.mjs` | *Default.* It is said and does not fail |
| Offers | 3 | `compose.mjs` | As with ideas, frames and scores |
| Remembered | The layouts of the last six projects | `compose.mjs` | As with decisions of taste. They are offered last, not refused |

## Hooks: kept

| Limit | Value | Where | Why it stays |
|---|---|---|---|
| A long prompt | 1200 characters | `activate.mjs` | Nothing is refused past it. The hook then asks "is this a request for a page?" where it would otherwise say so, because long texts mention everything |
| Blocks by the finish gate | 8 | `gate.mjs` | It holds a build open and must never trap a session |

## Stores and files: kept

| Limit | Value | Where | Why it stays |
|---|---|---|---|
| Projects remembered | 40 | `history.mjs` | More than three times the longest distance above |
| Lessons | 40 principles, 60 candidates, 20 retired | `history.mjs` | A list that is read before each job has to be short |
| A feedback checkpoint | 5 items of 160 characters | `feedback.mjs` | It is a hand-over, not a log |
| Runs in the evidence log | 300 | `evidence.mjs` | The newest are the ones that count |
| A source file that is scanned | 800 KB | `slop_scan.mjs` | Larger files are built output. The scan names what it did not read |
| Measuring ranges | 2 to 40 film frames, 1 to 10 repeats, settle 100 to 15000 ms | `motion_strip.mjs`, `interaction_check.mjs` | Past them a run takes minutes and shows no more |

## This repository: kept

| Limit | Value | Where | Why it stays |
|---|---|---|---|
| `SKILL.md` | Under 500 lines and 4500 tokens, counted as characters divided by four | `validate_skill.py`, `test_creative_method.py` | It is loaded whole for every design request. The references hold the detail |
| Name, description, compatibility | 64, 1024 and 500 characters | `validate_skill.py` | The Agent Skills format sets them |
| A committed file | 1 MiB | `validate_repository.py` | Everybody who installs the plugin downloads it. One exception is listed by name |
