# Handoff report

## Direction
- **Register:** <and the evidence for it>
- **The idea, and the fact under it:**
- **Turned down:** <the other idea, one line>
- **The twin it had to beat:** <one line>
- **Signature moment:** <or none, and why>
- **Benchmark:** <name, award and year as the card gives them, official source · looked at / not looked at · each principle, and the section it is built in. Or: none, because the user asked for that>
- **Assumed:** <what the brief left open and was decided here>

## The kit
<the first line `foundation.mjs ledger` prints: asked, fitted, read, used, changed, turned down>

| Section | Began as | Now | Changed, or why it was made here |
|---|---|---|---|
| | | adapted / recomposed / dressed / bespoke | |

Parts on the page: <ids>. Pieces that fitted and were left, with the reason:

For a fix or a review with no new direction, replace this section with one line saying so.

## What changed
Group by purpose. List meaningful files only.
- Foundations (tokens, global styles, fonts):
- Components (new or changed), and which concerns each owns (state, focus, gestures, clean-up):
- Pages and routes:
- Motion (character, tokens, sequences; what deliberately does not move):
- Dependencies added, each with its reason, and removed:

## The floor (actual results only)
| Gate or check | Command | Result |
|---|---|---|
| Typecheck | | pass / fail (n errors) / not run (why) |
| Lint | | |
| Tests | | |
| Build | | |
| Static scan, before → after | `slop_scan.mjs . --strict` | C: x→y · B: x→y · A: x→y · coverage: complete / partial / incomplete (files not read) |
| Rendered audit | `audit_page.mjs <urls> --viewports jury` | flags raised and resolved (overflow, broken images, fonts, errors); paths to first, flatplan and sheet |
| Kit use | `foundation.mjs ledger` | holds / what is open |
| Benchmark | `benchmark.mjs check` | holds / none, at the user's request |
| Uniqueness gate | `uniqueness.mjs <report.json> --direction .ff/direction.json` | PASS / PARTIAL / FAIL / BLOCKED, the closest stock page and its share, warnings answered |
| Motion strips | `motion_strip.mjs <url> --trigger …` | questions raised and the answer to each |
| Interaction check | `interaction_check.mjs <url> --plan .ff/interactions.json` | PASS / FAIL: n of m interactions passed at which widths, probe failures, listeners or observers that grew |
| Keyboard pass, by hand | | done on <routes> / not done |
| Screen reader, by hand | | done with <which> / **not done** |
| Reduced motion, reviewed | | |
| A real device | | |
| Performance budget | | lab LCP and CLS against the budget, with conditions |

Hard gates not passed, each with the reason:

## The jury
```
Register:                               Round:   of
Judged by: fresh (subagent / second session) / the user / cold-self (independence reduced)
Evidence: widths · flatplan · states · reduced motion
Cold read:
Twin test: structural / first screen only / finish only / worse
The bar: <principle: yes / partly / no>
Taken for the kit's demo: yes / no
Uniqueness:
Interactions:

  /14  concept
  /12  art-direction
  /12  composition
  /14  motion
  /11  imagery
  /11  components
   /8  specificity
   /6  typography
   /4  originality
   /8  finish
  /100 · disqualifiers open:     · findings:   concept ·   system ·   execution

JURY (computed by jury_score.mjs):
```
Each mark carries its band and the evidence it points at. Each finding: where · seen · why it weakens this work · change · level. Paste the script's verdict line; never write one it did not compute.

Dimensions judged without rendered evidence, if any:

## Open
- Findings left open, and what closing each would take:
- Lab-only numbers (conditions):
- Demo or mocked behaviour:
- Labelled placeholders remaining:

## Needs your decision or input
- Real proof for these slots (quotes, logos, numbers, photographs):
- Typeface licences or recommendations with a cost:
- Legal or consent text to review:
- Other:
