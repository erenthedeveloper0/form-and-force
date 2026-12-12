# The jury: judging the rendered work

A critique system that looks at what was actually built, measures it against the register it was aiming for, and is able to reject the idea as well as the execution. Passing every check is not the bar. The bar is whether the work is good.

## Contents
1. Rules of the jury
2. The evidence pack
3. Who judges
4. The cold read
5. The twin test and the uniqueness gate
6. Eight dimensions, out of 100
7. What each register demands
8. Reading the design facts
9. Writing a finding
10. Verdicts and the loop
11. Timid and overwrought
12. The jury report
13. Honesty

---

## 1. Rules of the jury

1. **Pictures before words.** The jury sees the rendered page before it sees the rationale. A real jury never reads your rationale.
2. **Evidence or it did not happen.** Every judgement points at something in the evidence pack: a place on an image, a measured fact, a frame in a strip.
3. **Judged against the register.** The same page can be excellent as Quiet and timid as Expressive. The register was set before design began ([direction.md](direction.md) §3) and it is the yardstick.
4. **Ideas can fail.** The jury can send the work back to the device or to the hand. A well-made weak idea is still a weak idea.
5. **The floor is separate.** Hard gates ([floor.md](floor.md)) are pass or fail and are settled before the jury sits. The jury does not trade accessibility for beauty or the reverse.
6. **It ends.** Rounds are limited. What remains open is reported, never hidden.
7. **The juror does not decide the verdict.** The juror writes the reads, the marks with their evidence and the findings into `.ff/jury.json`. `jury_score.mjs` checks them against the evidence and derives the verdict. A juror may be stricter than the script, never more lenient.

## 2. The evidence pack

Gather it before judging. Do not judge from memory of the code.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/audit_page.mjs" <url> [more routes] --viewports jury
node "${CLAUDE_SKILL_DIR}/scripts/uniqueness.mjs" <out>/report.json --direction .ff/direction.json --json > .ff/uniqueness.json
node "${CLAUDE_SKILL_DIR}/scripts/motion_strip.mjs" <url> --trigger load --reduced
node "${CLAUDE_SKILL_DIR}/scripts/motion_strip.mjs" <url> --trigger "<the signature interaction>" --interrupt 120
```

The widths depend on the scope. `--viewports jury` renders all five; `jury_score.mjs` refuses a record that misses one the scope needs.

| Scope | Widths | Also required |
|---|---|---|
| **M** | 1440 and 390 | One interactive state, the reduced-motion frame |
| **L** and **XL** | 1440, 1280, 1024, 768 and 390 | The whole page (`flatplan.jpg`), two or more states, the reduced-motion frame |
| **Review** | 1440, 1024 and 390 | The whole page, two or more states, the reduced-motion frame |

The states are looked at, not assumed: the navigation open at 390, the keyboard focus walk, hover on the main controls, an error or empty state, and any state the direction designed.

| Evidence | From | Shows |
|---|---|---|
| `first.jpg` | audit | The first screen at every width, and a blurred copy for the squint |
| `flatplan.jpg` | audit | Every screen of the page in order: the pacing, and whether the idea reaches past the first screen |
| `sheet.jpg` | audit | Scroll detail per width and the reduced-motion frame |
| Design facts, signature and questions | audit summary, `report.json` | Scale, type economy, alignment, pacing, repetition, balance, colour, layering, media, declared motion; the page's structure as a signature |
| Rendered defects | audit flags | Overflow with the element and the pixels past the edge, broken images, fonts that failed or fell back, console and page errors |
| The uniqueness report | `uniqueness.mjs` | The page's structure against the category's stock pages, the chosen frame and earlier projects; measured answers to the ten questions |
| `strip.jpg` and its inventory | motion strip | What moves, in what order, on what curve, and what happens when interrupted |
| Floor results | `slop_scan`, audit flags, build and tests | Gates passed or not |
| The direction brief | written at commitment | Register, position, device, what it forbids, the twin. Read last. |

For an existing site, the same pack captured before the work is the baseline.

## 3. Who judges

The agent that built the page will find it convincing. Reduce that as far as the environment allows, and record in `juror.context` which of these it was.

- **`fresh`: a fresh context** (a subagent, a second session). Give it only the evidence pack and the jury brief ([assets/jury-brief.md](../assets/jury-brief.md)). Do not give it the rationale until its cold read is written. Required for XL work, and for L work when the direction is new.
- **`user`: the user** is the best juror. Show `first.jpg` and `flatplan.jpg`, ask what they see first, and write their answers into the record.
- **`cold-self`: a cold review by the builder**, when neither is available. It is a procedure, not a promise:
  1. Close the brief, the direction file and the code. Open only the evidence pack.
  2. Write the cold read (§4) into the record from `first.jpg`, then the flatplan read. Do not edit either afterwards.
  3. Write the twin test (§5) from the images, against the twin as written before design began.
  4. Mark the dimensions (§6) from the images and the measured facts. Only then open the brief and compare.
  5. If the brief was opened before the cold read was written, set `sawRationaleBeforeColdRead`: the record is then refused, and the read is written again from the images.

  `jury_score.mjs` accepts a cold-self record for XL or new-direction L work, and prints that independence was reduced; the report repeats it.

**`builder` is refused.** The builder defending its own rationale is not a jury. Whoever judges, the builder does not argue with a finding. A finding is answered by changing the work or by evidence that the finding misread it.

## 4. The cold read

Open `first.jpg`. Look for about five seconds. Then, without opening the brief, write short answers:

1. **What is this?** Sector, kind of organisation, what it offers.
2. **What is its attitude?** Three words you would stake something on.
3. **What is the one thing you will remember?** If the answer is "nothing in particular", write that.
4. **In the blurred copy, what shape is left?**
5. **What would you guess the next screen is?**

Then open `flatplan.jpg` and add:

6. **Where is the peak?** Which screen is the most intense.
7. **Which screens could be swapped without anyone noticing?**
8. **Does the phone column look composed, or stacked?**

Only now read the direction brief and compare. Each gap between what was intended and what was seen is a finding. An attitude nobody could have guessed from the picture is not in the picture. An unmemorable first screen is a concept-level finding, however polished it is.

## 5. The twin test and the uniqueness gate

The twin is the page any competent agent would have made from this brief, written down before design began ([direction.md](direction.md) §4).

List what the built page does that the twin does not. Count only differences that can be seen in the evidence and that come from the device.

| Outcome | Meaning |
|---|---|
| `structural`: differences across the page (what the page is organised as, how scale and medium are used, how it behaves) | The direction held |
| `first-screen`: differences on the first screen only | The device was a hero treatment. The system was not derived from it |
| `finish`: differences of finish only (spacing, palette, nicer type) | This is the twin, well made. In Composed and above that is a failure of direction |
| `worse`: the twin would serve the visitor better | The device is costing more than it gives. Overwrought |

Swap in a competitor's name and logo as a second check. If the page still fits, the differences are not about this subject.

**The uniqueness gate** measures what the twin test judges by eye. `uniqueness.mjs` builds the page's structural signature from the audit (the kind of opening, where the picture sits, paired calls to action, alignment, the lead medium, the order of section kinds, surface, ground, motion habit) and compares it with:

| Against | FAIL when | Becomes |
|---|---|---|
| The category's stock pages for the mode (centred landing, split-hero landing, banner over a card grid, metric-card dashboard) | 85% of a stock page's features match, in Composed, Expressive or Radical, with no justification in the direction file | `critical.generic-template` |
| The chosen frame's declared structure | The opening is a different kind from the one the frame declared | `critical.direction-mismatch` |
| The sections after the opening | 75% or more are stock kinds, in Expressive or Radical | A finding at system level: the idea stops at the first screen |
| Earlier projects in the local history | Never: similarity of 0.8 or more is a warning to answer | Question 10 below |

A match is a fact about structure, not a verdict about quality: a Quiet page can be a centred page and right. That is why a FAIL can be answered in the direction file (`justified`) and the gate run again, and why a WARN is the jury's to decide. The gate measures the composition; it cannot see whether a photograph is stock or the copy is anyone's. Those stay with the cold read.

**The ten questions.** The gate answers what it can measure (1, 4, 5, 6, 7, 9, 10). The jury answers the rest in `uniqueness` in the record, from the images:

1. Is the composition distinguishable from the category, and from the other options?
2. Does it communicate this subject's actual identity? (`identity`: the cold read's "what is this?")
3. Is the first impression memorable? (`memorable`)
4. Are the visual decisions connected to real product facts?
5. Are the sections structured by the content, or by the category's order?
6. Are the images and media specific to this subject?
7. Is the interaction language distinctive, and right for this content? (`interaction`)
8. Could it be mistaken for a different product's site? (`mistakenFor`)
9. Does it closely resemble the standard AI-generated category template?
10. Does it repeat this system's own previous output without a reason?

## 6. Eight dimensions, out of 100

Mark each dimension first in words, with a **band**, then with the points inside that band, then with evidence that points at something a reader can open: an image and a place on it, a width, a screen of the flatplan, a strip, a measured fact. The words are the judgement. The number encodes it, so marks can be added up and a threshold applied the same way every time.

| Dimension | Points | Ship needs | The question | Look at |
|---|---|---|---|---|
| **Originality** and structural uniqueness | 20 | 16 | Is the composition its own: non-obvious decisions, structurally different from the category and from earlier work, a memorable identity? | Cold read 3–4; the twin test; the uniqueness report |
| **Subject specificity** and identity | 15 | 12 | Is the product communicated, does the composition reflect the subject, and could it not be another company's site? | Cold read 1–2; the competitor swap; the devices against their facts |
| **Art direction** and visual coherence | 15 | 11 | Does one concept hold across image, type, colour, space and story? | Screens side by side in `flatplan.jpg`; one rule or several |
| **Composition** and layout | 15 | 11 | Hierarchy, balance, rhythm, grid, space; a first screen with impact; the whole page as considered as its first screen? | `first.jpg`, `flatplan.jpg`; facts on scale, alignment, pacing, repetition |
| **Typography** and information hierarchy | 10 | | Suitable faces, clear roles, display and text contrast, proportion, readability, precise setting? | Type facts; display tracking and leading; line breaks; the system's size |
| **Content authenticity** and product presentation | 10 | | Real content and product, accurate claims, demonstrations that work, specific images and examples? | The truth inventory against the page; every number and quote; every control |
| **Motion and interaction** | 10 | | Timing, easing, intent, coherence, interruption, reduced motion, performance? | `strip.jpg`, the inventory and its questions; the focus walk; the list of things that do not move |
| **Craft**, responsiveness and finish | 5 | | Precision at every width and every state, small details, completion? | `sheet.jpg`; the rendered defects; edges, states, focus, empty and error states, the narrow screen |

Ship needs **86 or more**, every minimum met, and no disqualifier open. The thresholds were set before calibration on real projects, are recorded in the research, and are never lowered to end a loop.

| Band | Share of the points | Means |
|---|---|---|
| **weak** | under 50% | Something is wrong, or it is absent |
| **competent** | 50–69% | Nothing wrong and nothing notable: the mark the twin would get |
| **strong** | 70–84% | A clear decision, carried well |
| **distinguished** | 85–94% | A decision a strong studio would be proud of, carried everywhere |
| **exceptional** | 95% and over | Rare |

Rules the script enforces:
- **The points sit inside the band named.** 15 of 20 is strong; calling it distinguished is refused.
- **Every mark cites evidence**; distinguished and exceptional cite two pieces; motion marked strong or above cites a strip or the reduced-motion frame. "Looks clean" or "feels premium" is a feeling, and is refused.
- **Nothing may be weak.** A weak mark blocks ship in every register.
- **Exceptional is rare.** More than two exceptional dimensions are refused: mark them again more slowly.
- **Marks cannot contradict the evidence.** Originality at its minimum is refused when the twin test found finish only, or when the uniqueness gate measured a template.

**Disqualifiers.** Answer each in `critical`: `false`, or where it is and what is seen. Any one open prevents ship, whatever the total, and its level decides where the work goes back to.

| Level | Disqualifiers |
|---|---|
| Execution | Broken core functionality · a major responsive failure · navigation that cannot be used · a serious accessibility defect · fabricated product claims · fake testimonials, logos, people or statistics · advertised interactions that do nothing · severe layout defects |
| System | Major visual inconsistency · unfinished or empty sections · essential product content missing · a major mismatch between the chosen direction and the build |
| Concept | Generic template output with no project-specific reason |

`jury_score.mjs rubric` prints this section's numbers; a test keeps them and this table in step.

Where the earlier ten dimensions went: Creative identity and Concept are now Originality and Subject specificity; Coherence is Art direction; Interaction and Motion are one dimension; Usability and Technical quality are the floor and the execution disqualifiers, where they were never traded anyway.

## 7. What each register demands

The thresholds are the same in every register. The register changes what earns a band, not the bar.

| Register | Originality and specificity come from | Art direction and composition come from | Motion and interaction |
|---|---|---|---|
| **Quiet** | One conviction, specific to the subject, held exactly: a type system you could recite, language that is precise. Not spectacle | One rule held everywhere; space that is composed rather than left | Feedback only, and excellent. Strong without a single entrance is possible |
| **Composed** | A device visible from the first screen to the last; real evidence at commanding scale | One peak; conventions kept only where they serve | Modest if what exists is exact |
| **Expressive** | Scenes that differ; a memorable frame; type and image doing the work | Pacing with a shape: peaks and rests | A recognisable character; interruptible |
| **Radical** | A mechanic nobody else has, understood in seconds | A world that holds together | The mechanic itself; a conventional route to everything still exists |

In every register, the floor still passes and nothing is traded for the score.

## 8. Reading the design facts

The audit prints facts and raises questions. A question means a measure sits where unexamined defaults usually sit. It is never a failure by itself, and its absence proves nothing. Answer each question in one line: what the decision was, or that there was none.

The last column comes from running the instrument on 19 reference sites and 11 stock templates. It says how well the question separated the two, and so how much weight an answer deserves.

| Question | In Quiet and Composed | In Expressive and Radical | Trust |
|---|---|---|---|
| `centred` | Often a default. Is the axis the idea? | A finding unless symmetry is the device | High |
| `symmetric-fold` | Judge by eye: composed, or merely centred | The same | High |
| `nothing-to-look-at` | Acceptable if the content is the task | A finding: the asset problem was not faced | High |
| `default-easing`, `one-duration` | A finding: no motion character was chosen | The same | High |
| `scale-contrast` | Acceptable if hierarchy is decisive by another means (position, weight, space). Say which | Usually a finding: type is not composing | Medium: it also fires on strong tools |
| `moulds` | A finding when the cards hold only words | The same, more strongly | Medium |
| `text-collision` | A finding, almost always at the narrow width | A finding unless the layering is composed. Look at the frame | Medium: deliberate layered compositions raise it too |
| `caps-labels` | A finding if the labels carry no information | The same | Medium |
| `measure` | A finding for running text | Ignore for display and for small print | Medium |
| `even-pacing`, `layout-run` | Acceptable for a true series or a reference page | A finding: no peak and no rest | Medium |
| `one-surface` | A finding: no material logic | The same | Medium |
| `thin-fold` | Judge by eye: composed emptiness or unfilled space | The same | Low |
| `flat-sequence` | Right for an index or a feed | A finding only if the image agrees | Low |
| `layout-animation` | An execution finding | The same | Engineering, not direction |
| `transition-all` | An execution finding: name the properties | The same | Engineering only. It fired on 8 of 19 reference sites and on no template |
| `slow-controls` | A finding | Judge by how often the control is used. Common in expressive work | Low for direction |
| `no-feedback` | Instant state changes are a legitimate decision. A finding only if hover, focus, pressed or disabled states are missing | The same | Low |
| `stock-sequence` | A finding unless the content really has that order. Say what decided it | A finding: the page is organised as its category | Not yet calibrated on reference sites (fixture pages only) |
| `opening-only` | A system finding: the device is a hero treatment | The same, more strongly | Not yet calibrated on reference sites (fixture pages only) |

What the instrument cannot see matters more than what it can:

- **It was blind to the twin when the twin had a picture in it.** A stock template with a photograph in its hero raised no question at all. The signature and `stock-sequence` now see the structure (a split hero over logos, cards, a quote, pricing and questions measures as the split-hero landing page), but a stock photograph still measures as an image: whether a picture belongs to this subject is the cold read's to say.
- Type set in images, canvases or SVG is invisible to the type facts. Block detection can miss unusual page structures. Pixel facts and collisions see only the screens that were sampled.
- Two numbers are reported and no longer asked about, because they flagged strong work and missed weak work: the count of type sizes, and the similarity between screens.
- When a fact contradicts what the image plainly shows, trust the image and say so.

An empty list of questions is not a compliment, and a long one is not a verdict. The facts are an aid to looking. They do not rank pages. Only the reads in §4 and §5 judge the work.

## 9. Writing a finding

Every finding has five parts.

| Part | Content |
|---|---|
| **Where** | The image and place, the fact, or the strip frame |
| **Seen** | What is actually there, described plainly |
| **Why it weakens this work** | The effect on this direction, this register, this visitor |
| **Change** | A specific correction that could be carried out |
| **Level** | Concept, system or execution |

Not findings: "make it more premium", "improve the spacing", "add more animation", "feels generic", "needs polish". They name no place, no cause and no change.

The same observation written as a finding:

> **Where:** `flatplan.jpg`, wide row, screens 3 to 6. **Seen:** four consecutive screens are a heading over three equal text cards on the same ground; ink per screen is 0.11, 0.12, 0.11, 0.12. **Why:** the device is "one figure at overwhelming scale", and it disappears after screen 1, so the page reads as the twin with a different first screen. **Change:** carry the device through: give each of these four subjects its own true figure at display scale and reduce the supporting copy to a caption; cut one of the four. **Level:** system.

Rank findings by level first (concept, then system, then execution), and inside a level by how much of the page they affect. Ten execution findings do not outweigh one concept finding.

## 10. Verdicts and the loop

| Verdict | When | Next |
|---|---|---|
| **Ship** | 86 or more, every minimum met, nothing weak, no disqualifier open, the floor passes | Report |
| **Refine** | Direction and system hold; the total is under 86, or a dimension without a minimum is weak, or execution findings or disqualifiers remain, or the floor has not passed | Fix them, regather the affected evidence, judge those dimensions again |
| **Rework** | The device is right, and the system built from it does not carry it: first-screen only, art direction or composition under its minimum, a system disqualifier, or a build that does not match the chosen frame | Return to the chosen frame and re-derive composition, type or motion ([direction.md](direction.md) §10) |
| **Redirect** | No idea of its own: a twin test of finish only or worse, originality or specificity under its minimum, generic template output, or a concept finding | Return to the hand: the runner-up frame, or a new deal |

`jury_score.mjs` applies this table in order from the bottom up, so the most serious condition wins, and exits 0 only on ship. It refuses a record whose stated verdict is more lenient than the one computed; a stricter verdict needs one sentence of reason. Without rendered evidence the verdict is provisional and the visual jury is BLOCKED (exit 3), never a pass. With `--previous`, it names the findings that survived a round of changes and the marks that fell.

```
floor  →  evidence pack  →  cold read  →  twin test  →  marks  →  findings  →  jury_score
   ↑                                                                                  │
   └──────────── refine: fix, regather ───────────────────────────────────────────────┤
                 rework: back to the frame ───────────────────────────────────────────┤
                 redirect: back to the hand ──────────────────────────────────────────┘
```

Limits:
- **Rounds:** three for XL, two for L, one for M. A round is a verdict followed by changes.
- **One redirect** per engagement. A second means the facts or the register are wrong: stop and tell the user.
- **No improvement on the same finding after two attempts:** change the approach, or report it open. Do not try a third time with more effort.
- **When rounds run out,** stop. Report the verdict as it stands, the open findings, and what would be needed to close them.
- **If the user says ship,** ship, and report what was open.

Do not lower a mark to end the loop, and do not raise one.

## 11. Timid and overwrought

Both are failures, and most agent-built work fails toward timid. Check both directions, every round.

**Timid** (under the register's floor):
- The cold read finds nothing to remember.
- The twin test finds differences of finish only.
- Every force in the composition is at neutral ([composition.md](composition.md) §1).
- Motion is one fade used everywhere, or none where the register expects a character.
- The rationale is more interesting than the page.

**Overwrought** (past the register's limit):
- Two or more things compete for the first read.
- An effect delays or obscures the task, the price, the text.
- The device needs explaining before the offer is understood.
- Motion cannot be interrupted, or the page is slower to use than the twin would be.
- It is impressive in a recording and tiring in the hand.

Restraint is a strong choice when something is visibly being restrained: a single rule carried with precision, generous space that is composed, one moment allowed to be loud. Restraint with nothing behind it is timid. The difference shows in the cold read.

## 12. The jury report

The record is `.ff/jury.json` (`jury_score.mjs template --scope <M|L|XL|review>` prints a blank one). The report prints what the script returned:

```
Register: Composed · Round 2 of 2 · judged by fresh (subagent, evidence pack and jury brief only)
Evidence: 1440, 1280, 1024, 768, 390 · flatplan · states: nav at 390, focus walk, filter error · reduced motion
Cold read: "A freight software company; exact, dry, confident. I remember the gate queue drawn to scale."
Twin test: structural (the page is organised as one yard seen from above; the twin is hero, features, proof, pricing)
Uniqueness: PASS (closest stock page: split-hero landing at 31%; opening matches the chosen frame)

  17/20 distinguished  originality     first.jpg 1440: the plan view reads at thumbnail size; signature: opens as an artefact, no stock section
  13/15 distinguished  specificity     the to-scale yard recurs on 5 of 7 flatplan screens; competitor swap fails
  12/15 strong         art-direction   flatplan: one line weight and one ground throughout
  12/15 strong         composition     fold scale 9.4×; one peak at screen 4; no layout run above 2
   7/10 strong         typography      two working sizes too close (18 and 20 px), report.json type facts
   8/10 strong         authenticity    every figure traced to the customer's export; quote slot labelled, not invented
   8/10 strong         motion          strip.jpg: 3 movers, lead first; interruption retargets; reduced frame static
   4/5  strong         craft           sheet 390: caption collides with the rule at screen 5
  81/100 · disqualifiers: none open · findings: 0 concept · 0 system · 3 execution

JURY: REFINE · 81/100 is below 86 → fixed in this round, judged again → SHIP 87/100
Open: screen-reader pass not performed; real customer quote pending (slot labelled)
```

The report gives the marks with their bands and evidence, the findings with all five parts, the computed verdict, how independent the juror was, and what is open. It never gives a mark without evidence, and never a verdict the script did not compute.

## 13. Honesty

- Judge the picture, not the intention. Intention goes in the brief; evidence goes in the mark.
- Look at the images before marking. Never mark from the code.
- If the evidence could not be gathered (no browser, a scene that would not render headless), say which dimensions were judged without it.
- Lab numbers are lab numbers.
- "Not checked" is a valid entry. "Passed" without a check is not.
- A passing floor and a tidy set of facts are not evidence of good design. Only the reads in §4 and §5 are, and the marks written from them.
- A total is not a ranking of pages. It is this jury's reading of this page against this register, encoded so a threshold can be applied. Do not compare totals across projects, and never raise a mark to reach 86.
