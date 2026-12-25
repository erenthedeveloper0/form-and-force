# The jury: judging the rendered work

A critique system that looks at what was actually built, measures it against the register it was aiming for, and is able to reject the idea as well as the execution. Passing every check is not the bar. The bar is whether the work is good.

## Contents
1. Rules of the jury
2. The evidence pack
3. Who judges
4. The cold read
5. The twin test and the uniqueness gate
6. Ten dimensions, out of 100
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
node "${CLAUDE_SKILL_DIR}/scripts/interaction_check.mjs" <url> --plan .ff/interactions.json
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
| The uniqueness report | `uniqueness.mjs` | The page's structure against the category's stock pages, the chosen frame and earlier projects; measured answers to the ten questions. A build that left its frame on purpose says so on the frame in `direction.json`: `"built": { "hero": "…", "why": "…" }` |
| `strip.jpg` and its inventory | motion strip | What moves, in what order, on what curve, and what happens when interrupted |
| `interactions.json` | interaction check | Whether each planned trigger fired and returned, at each width and under reduced motion, repeated and interrupted; content left hidden; handlers or observers that piled up ([motion-craft.md](motion-craft.md) §15) |
| Floor results | `slop_scan`, audit flags, build and tests | Gates passed or not |
| The direction brief | written at commitment | Register, position, device, what it forbids, the twin. Read last. |

For an existing site, the same pack captured before the work is the baseline.

## 3. Who judges

The agent that built the page will find it convincing. Reduce that as far as the environment allows, and record in `juror.context` which of these it was.

- **`fresh`: a fresh context** (a subagent, a second session). Give it only the evidence pack and the jury brief ([assets/jury-brief.md](../assets/jury-brief.md)). Do not give it the rationale until its cold read is written. Required for XL work, and for L work when the direction is new. **Never the critic of the concepts** ([concept.md](concept.md) §6): it has read the idea, so it cannot read the page cold. With one subagent to spend, keep it for the jury and mark the concepts `self-cold`.
- **`user`: the user** is the best juror. Show `first.jpg` and `flatplan.jpg`, ask what they see first, and write their answers into the record.
- **`cold-self`: a cold review by the builder**, when neither is at hand: there are no subagents, or the environment lets you start one only when the user asks. That is the usual case for an ordinary request, so do it without asking, and offer the fresh juror in the report. It is a procedure, not a promise:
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
9. **Can a visitor do what they came for** (find the work, the price, the contact, the route to buy) **without first learning the page's idea?** (`task`)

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

Swap in a competitor's name and logo as a second check, and answer it in `twinTest.fitsCompetitor`. If the page still fits, the concept is swappable: that is a disqualifier, however well it is made.

**The concept read** comes between the cold read and the brief. From the images alone, write the idea in one sentence, the moment you would describe to a friend, where else the page carries it, and where it steps back (`conceptRead`). If you cannot write the sentence, there is no idea to see, and that is the finding. Then read what it was meant to be and note the gap.

**Every image answers one question**: why is this picture on this brand's site? List them in `images` with `belongs`. A beautiful picture of something else does not belong; a drawn or sample picture belongs when it stands for the real one and says so.

**The bar.** When the build has a benchmark ([benchmark.md](benchmark.md)), `benchmark.mjs ask` gives the juror one question for each principle it was meant to learn. Each is answered in `bar` with `held` (yes, partly or no) and `seen` (where on the page, or what is missing). It asks whether the principle is there, and never whether the page looks like the winner: likeness is a fault. When half of the answers are no, the verdict is at best Refine.

**The kit test.** A page begun from the kit is asked one more thing, in `kitTest`: would somebody who knows the kit take it for the kit's demo? `taken: true` is `critical.generic-template`, with the screen it is seen on. A quiet section that still stands as its piece did is no fault by itself.

**The uniqueness gate** measures what the twin test judges by eye. `uniqueness.mjs` builds the page's structural signature from the audit (the kind of opening, where the picture sits, paired calls to action, alignment, the lead medium, the order of section kinds, surface, ground, motion habit) and compares it with:

| Against | FAIL when | Becomes |
|---|---|---|
| The category's stock pages for the mode (centred landing, split-hero landing, banner over a card grid, metric-card dashboard) | 85% of a stock page's features match, in Composed, Expressive or Radical, with no justification in the direction file | `critical.generic-template` |
| The kit's openings and experiences, by where things stand | A page begun from the kit: 0.92 or more, its first screen has not moved from the layout it began as (a warning from 0.64). A build that explored its idea first: 0.72 or more. The layout is named | `critical.generic-template` |
| Your earlier projects, by where things stand | The similarity is 0.72 or more | `critical.generic-template` |
| The chosen sketch (`--sketch board.json`) | Less than a quarter of the first screen stands where the sketch had it | `critical.direction-mismatch` |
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

## 6. Ten dimensions, out of 100

Mark each dimension first in words, with a **band**, then with the points inside that band, then with evidence that points at something a reader can open: an image and a place on it, a width, a screen of the flatplan, a strip, a measured fact. The words are the judgement. The number encodes it, so marks can be added up and a threshold applied the same way every time.

| Dimension | Points | Ship needs | The question | Look at |
|---|---|---|---|---|
| **Concept** | 14 | 10 | Is there one big idea that comes from this brand and could not run for a competitor: seen on the first screen, paid off in a signature moment, carried through the page, quiet where it should be? | Cold read 3; the concept read; the competitor swap; `flatplan.jpg` for where it is carried |
| **Art direction** and visual impact | 12 | 9 | Does one concept hold across image, type, colour, space and story, with the force to be remembered: a first screen and a peak that land? | Screens side by side in `flatplan.jpg`; cold read 3–4; one rule or several |
| **Composition** and layout quality | 12 | 9 | Hierarchy, balance, rhythm, grid, space; sections composed for their content and varied within one system; the whole page as considered as its first screen? | `first.jpg`, `flatplan.jpg`; facts on scale, alignment, pacing, repetition |
| **Motion** and transitions | 14 | 10 | Is there a motion system with a character: entrances, scroll, feedback and transitions choreographed by role, every trigger firing, interruptible, reduced motion designed, smooth? | `strip.jpg` and its questions; `interactions.json`; the reduced-motion frame; the list of things that do not move |
| **Imagery** and media direction | 11 | | Are the media chosen and directed for this subject: what each image says, its crop and focal point, its relation to the type, its sequence; real, lawful, sharp and in proportion? | The media plan against the page; image facts (out of proportion, shown larger than the file); crops at 390 |
| **Component** and interaction craftsmanship | 11 | 8 | Do the components work completely (every state, keyboard, touch, focus, interruption, clean-up) and look built for this project rather than pasted from a library? | `interactions.json`; the focus walk; the states looked at; hover and touch |
| **Subject specificity** and site coherence | 8 | 6 | Is the subject communicated with real content and accurate claims, do decisions connect to its facts, are the conventions the visitor needs kept, and could it not be another company's site? | Cold read 1–2 and 9; the competitor swap; the truth inventory; the conventions kept in the brief |
| **Typography** and hierarchy | 6 | | Suitable faces, clear roles, display and text contrast, proportion, readability, precise setting? | Type facts; display tracking and leading; line breaks; the system's size |
| **Originality** and distinctiveness | 4 | | Is the composition its own, structurally different from the category template and from earlier work, distinctive where the subject earns it? | The twin test; the uniqueness report |
| **Responsive**, accessible and technical finish | 8 | | Precision at every width and state, accessible beyond the floor, fast, no rendered defects, nothing unfinished? | `sheet.jpg`; the rendered defects; edges, states, focus, empty and error states, the narrow screen |

The weights say where excellence shows. The concept carries 14 points and has a minimum, because a page can be well made in every other way and still be nobody's: that was 0.5.0's measured failure. Art direction, composition and motion carry 38, imagery and components 22. Originality is 4 because distinctiveness is not a goal of its own: it is how the concept, the art direction and the composition look when they come from this subject. Distinctiveness bought at the visitor's expense (a metaphor worn over every section, conventions bent for no gain) is marked down under specificity.

Ship needs **86 or more**, every minimum met, and no disqualifier open. The thresholds were set before calibration on real projects, are recorded in the research, and are never lowered to end a loop.

| Band | Share of the points | Means |
|---|---|---|
| **weak** | under 50% | Something is wrong, or it is absent |
| **competent** | 50–69% | Nothing wrong and nothing notable: the mark the twin would get |
| **strong** | 70–84% | A clear decision, carried well |
| **distinguished** | 85–94% | A decision a strong studio would be proud of, carried everywhere |
| **exceptional** | 95% and over | Rare |

Rules the script enforces:
- **The points sit inside the band named.** 9 of 12 is strong; calling it distinguished is refused.
- **Every mark cites evidence**; distinguished and exceptional cite two pieces; motion marked strong or above cites a strip or the reduced-motion frame; components marked strong or above cite what was operated (the interaction check, the keyboard, touch, focus, a state). "Looks clean" or "feels premium" is a feeling, and is refused.
- **Nothing may be weak.** A weak mark blocks ship in every register, and weak originality sends the work back to the hand.
- **Exceptional is rare.** More than two exceptional dimensions are refused: mark them again more slowly.
- **Marks cannot contradict the evidence.** Originality marked strong is refused when the twin test found finish only, or when the uniqueness gate measured a template. Concept marked strong is refused when the page would fit a competitor (`twinTest.fitsCompetitor`), when the twin test found finish only, or when nothing past the first screen carries it. Imagery marked strong is refused when an image does not belong. Components marked strong are refused when the interaction check failed, and a failed check must be recorded as a disqualifier (or its plan corrected and the check run again).
- **The whole site is judged.** A record for L or XL work is refused without the flatplan read, and a strong first screen does not lift the marks of the sections below it.

**Disqualifiers.** Answer each in `critical`: `false`, or where it is and what is seen. Any one open prevents ship, whatever the total, and its level decides where the work goes back to.

| Level | Disqualifiers |
|---|---|
| Execution | Broken core functionality · a major responsive failure · navigation that cannot be used · a serious accessibility defect · fabricated product claims · fake testimonials, logos, people or statistics · advertised interactions that do nothing · animation that leaves content hidden, stuck or broken (broken animation states) · severe layout defects |
| System | Major visual inconsistency · unfinished or empty sections · essential product content missing · a major mismatch between the chosen direction and the build · imagery that does not belong to this brand |
| Concept | Generic template output with no project-specific reason · a swappable concept: it would work as well with a competitor's name on it |

`jury_score.mjs rubric` prints this section's numbers; a test keeps them and this table in step.

This is the third version of the rubric. The first had eight dimensions led by originality at 20 points, which rewarded novelty for its own sake. The second had nine and none for the idea, so a polished page without one could ship. `jury_score.mjs` refuses a record marked on either, with a pointer to this one.

### Taste and production, beside the ten

The ten dimensions are the jury's. Two more readings stand beside them, and both come from the taste review ([taste.md](taste.md) §14), whose three jurors saw the page without its reasons:

- **Taste**, three lenses out of 25.
- **Production**, five of those marks read together, out of 25: **material** (it looks made of something), **response** (what answers the hand), **hand-offs** (one act becomes the next), **signature** (the one moment, on every input), **finish** (the small things are as good as the first screen).

`jury_score.mjs` prints both and adds neither to the hundred. A page whose taste review has not passed cannot ship, whatever its total. The verdict is then REFINE, and the reason is on the line. A clever page of flat type on one colour can reach the total. It is held here.

## 7. What each register demands

The thresholds are the same in every register. The register changes what earns a band, not the bar.

| Register | Specificity and originality come from | Art direction and composition come from | Motion, transitions and components |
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
| `uniform-reveal` | A finding: one fade (and rise) is doing every section's work. Name the one designed moment | The same, more strongly | Not yet calibrated on reference sites (fixture pages only) |
| `common-type` | Acceptable when the subject chose it. Say what about the subject did | A finding unless the face is the device | Not yet calibrated on reference sites (it raises on many strong pages too) |
| `default-palette` | Acceptable when a fact about the subject chose the colours. Say which | A finding: the palette came from the category | Not yet calibrated on reference sites (the four palettes come from the 0.4.0 runs and the anti-slop taxonomy) |
| `heading-over-grid`, `one-mould` | Right for a true set of equals. Name the set | A finding: one section shape is doing every section's work | Not yet calibrated on reference sites (fixture pages only) |
| `split-run` | Acceptable twice. By the third, the order is a habit | A finding: give the strongest picture the whole screen | Not yet calibrated on reference sites (fixture pages only) |
| `no-second-scene` | Acceptable on a page people read or use | A finding: the idea stopped at the first screen | Not yet calibrated on reference sites (fixture pages only) |
| `text-heavy` | Right for an article or documentation | A finding: something sayable only in words is rare; show the rest | Not yet calibrated on reference sites (fixture pages only) |
| `icon-row`, `boxed-in` | A finding when the icon or the border carries nothing | The same, more strongly | Not yet calibrated on reference sites (fixture pages only) |
| `stat-row` | A finding unless each figure is the owner's and sourced | The same | Not yet calibrated on reference sites (fixture pages only) |
| `stock-actions` | A finding: the label does not say what happens | The same | Not yet calibrated on reference sites (fixture pages only) |
| `glow` | A finding unless something in the scene gives off light | Judge by eye: light with a source, or atmosphere by default | Not yet calibrated on reference sites (fixture pages only) |
| `empty-box` | Judge by eye: a colour field with a job, or a picture that never arrived | The same | Not yet calibrated on reference sites (fixture pages only) |
| `text-over-picture` | An execution finding at the width it names. Reading comes first | The same: the layering may stay, the line must be readable | Engineering, not direction |

What the instrument cannot see matters more than what it can:

- **It was blind to the twin when the twin had a picture in it.** A stock template with a photograph in its hero raised no question at all. The signature and `stock-sequence` now see the structure (a split hero over logos, cards, a quote, pricing and questions measures as the split-hero landing page), but a stock photograph still measures as an image: whether a picture belongs to this subject is the cold read's to say.
- Type set in images, canvases or SVG is invisible to the type facts. Block detection can miss unusual page structures. Pixel facts and collisions see only the screens that were sampled.
- **A thin line through a word is not caught.** `text-over-picture` measures words that stand on or under a picture, an inline SVG drawing included, and asks about a line of text when a third or more of what lies behind it is too close to its colour. A stroke thinner than that can cross a word without a question. Look for it by eye at every width.
- **Words covered by another block are not caught.** A painted box that overlaps the end of a phone number hides it, and no measurement says so. Look at the tablet widths in particular.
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
| **Refine** | Direction and system hold; the total is under 86, or components are under their minimum, or a dimension without a minimum is weak, or execution findings or disqualifiers remain (a failed interaction check among them), or the floor has not passed | Fix them, regather the affected evidence, judge those dimensions again |
| **Rework** | The device is right, and the system built from it does not carry it: first-screen only, art direction, composition or motion under its minimum, a system disqualifier, or a build that does not match the chosen frame | Return to the chosen frame and re-derive composition, type or motion ([direction.md](direction.md) §10) |
| **Redirect** | No idea of its own: a twin test of finish only or worse, weak originality, the concept or specificity under its minimum, generic template output, a swappable concept, or a concept finding | Return to the ideas: the runner-up treatment, or new seeds ([concept.md](concept.md)) |

`jury_score.mjs` applies this table in order from the bottom up, so the most serious condition wins, and exits 0 only on ship. It refuses a record whose stated verdict is more lenient than the one computed; a stricter verdict needs one sentence of reason. Without rendered evidence the verdict is provisional and the visual jury is BLOCKED (exit 3), never a pass. With `--previous`, it names the findings that survived a round of changes and the marks that fell.

```
floor  →  evidence pack  →  cold read  →  twin test  →  marks  →  findings  →  jury_score
   ↑                                                                                  │
   └──────────── refine: fix, regather ───────────────────────────────────────────────┤
                 rework: back to the frame ───────────────────────────────────────────┤
                 redirect: back to the ideas ─────────────────────────────────────────┘
```

Limits:
- **Rounds:** three for XL, two for L, one for M, unless the user asked for more (`start.mjs --limits rounds=3`). A round is a verdict followed by changes.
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
Interactions: FAIL (11 of 12 passed; the filter drawer does not return focus at 390)

  13.5/16 strong         art-direction   flatplan: one line weight and one ground throughout; first.jpg 1440: the plan reads at thumbnail size
  11.5/14 strong         composition     fold scale 9.4×; one peak at screen 4; no layout run above 2
  12.5/16 strong         motion          strip.jpg: 3 movers, lead first; interruption retargets; reduced frame static
     9/12 strong         imagery         the yard drawn from the customer's export; image facts: nothing out of proportion
     8/12 competent      components      interactions.json: the filter drawer keeps focus behind it at 390; the gate tabs pass by keyboard
     9/10 distinguished  specificity     the to-scale yard recurs on 5 of 7 flatplan screens; competitor swap fails
     5/7  strong         typography      two working sizes too close (18 and 20 px), report.json type facts
     4/5  strong         originality     signature: opens as an artefact, no stock section
     6/8  strong         finish          sheet 390: caption collides with the rule at screen 5
  78.5/100 · disqualifiers: dead-interactions open (the drawer at 390) · findings: 0 concept · 0 system · 3 execution

JURY: REFINE · 78.5/100 is below 86; components 8/12 below 9 → fixed in this round, judged again → SHIP 87/100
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
