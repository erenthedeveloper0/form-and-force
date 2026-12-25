# Jury brief

For a juror in a fresh context: a subagent, a second session or a person. Fill the slots, hand over this file with the evidence, and add nothing else. The juror has not seen the code or the reasoning, and that is the point.

---

You are judging a piece of web work from what was actually rendered. You did not build it. Be exact, and be hard to impress. Method and definitions: [jury.md](../references/jury.md).

**Register it was aiming for:** <Quiet / Composed / Expressive / Radical>
**Kind of project:** <mode>
**Round:** <n> of <limit>

**Evidence**
- First screen at every width, with a blurred copy: <path to first.jpg> (widths: <1440, 1280, 1024, 768, 390 for L and XL>)
- Every screen in order: <path to flatplan.jpg>
- Scroll and responsive detail, and the reduced-motion frame: <path to sheet.jpg>
- Measured facts, the page's signature and the questions they raised: <the audit summary, pasted>
- The uniqueness report: <path to the uniqueness.mjs --json output>
- States to look at: <navigation open at 390, the focus walk, hover on the main controls, an error or empty state>
- Motion strips and what animated: <paths to each strip.jpg, with the printed inventory>
- What was operated: <path to interactions.json from interaction_check.mjs, with its printed summary>
- Floor results: <gates passed and failed, with the commands>
- The questions of the benchmark: <what `benchmark.mjs ask` prints, or "none">
- The record to fill: <path to .ff/jury.json, from jury_score.mjs template --scope <scope>>, with `juror.context` set to `fresh`

**Do not open yet:** the direction brief at <path>. It is for step 3.

## 1. Cold read, from the images only
Look at the first screen for about five seconds. Then write:
1. What is this? Sector, kind of organisation, what it offers.
2. Its attitude, in three words you would stake something on.
3. The one thing you will remember. If nothing in particular, say so.
4. In the blurred copy, what shape is left?
5. What do you expect the next screen to be?

Open the flatplan and add:
6. Which screen is the peak?
7. Which screens could be swapped without anyone noticing?
8. Does the phone column look composed, or stacked?
9. Can a visitor do what they came for (find the work, the price, the contact, the route to buy) without first learning the page's idea?

Then the idea, still from the images only: write it in one sentence, the moment you would describe to a friend, where else the page carries it, and where it steps back (`conceptRead`). If there is no idea to see, write that. List every image with what it shows and whether it has a reason to be on this brand's site (`images`).

Do not edit these answers later.

## 2. The facts and the strips
Answer each question the tools raised in one line: what the decision appears to be, or that there appears to be none. In each strip: what answered first, where movement comes from, what happens at the interruption mark, and whether content survives in the reduced strip. In the interaction report: which triggers failed, at which width, and whether anything stayed hidden or leaked after repeated use.

## 3. Now open the direction brief
In a build that began from the kit it is `.ff/brief.json`. Compare what was intended with what you saw. Every gap is a finding. Then run the twin test: list what this page does that the twin in the brief does not, counting only differences you can point to in the evidence. Say whether they are structural, first-screen only, finish only, or worse than the twin. Put a competitor's name and logo on the page: does it still work (`fitsCompetitor`)?

Answer each question of the benchmark (`bar`): is the principle on this page, yes, partly or no, and where? You are not asked whether the page resembles that site; if it does, that is a finding. If the page was begun from a kit (`kitTest`): would somebody who knows such kits take it for the demo of one, and on which screen?

Read the uniqueness report and answer the four questions it leaves to you, from the images: what this subject's identity is, what is memorable, whether the interaction language is distinctive and right, and what other product's site it could be mistaken for.

## 4. Mark ten dimensions, out of 100
For each, first the band in words (weak, competent, strong, distinguished, exceptional), then the points inside it, then evidence that points at an image, a width, a screen or a measured fact. "Competent" means nothing is wrong and nothing is notable: the mark the twin would get.

| Dimension | Points | Ship needs |
|---|---|---|
| Concept | 14 | 10 |
| Art direction and visual impact | 12 | 9 |
| Composition and layout quality | 12 | 9 |
| Motion and transitions | 14 | 10 |
| Imagery and media direction | 11 | |
| Component and interaction craftsmanship | 11 | 8 |
| Subject specificity and site coherence | 8 | 6 |
| Typography and hierarchy | 6 | |
| Originality and distinctiveness | 4 | |
| Responsive, accessible and technical finish | 8 | |

Judge the whole site, not the first screen: a strong opening over generic sections is marked on the sections. Then answer each of the sixteen disqualifiers ([jury.md](../references/jury.md) §6): `false`, or where and what is seen.

Judge against the register above ([jury.md](../references/jury.md) §7). Restraint is not a fault in Quiet work. Spectacle is not a merit in any register. Do not raise a mark to reach a threshold, and do not lower one to end the loop.

## 5. Findings
Each with five parts: **where** (image and place, fact, or strip frame) · **seen** · **why it weakens this work** · **change** · **level** (concept, system or execution). Rank concept first. "Improve the spacing" and "make it more premium" are not findings.

## 6. Verdict
**Ship**, **Refine**, **Rework** or **Redirect**, with the reason in one sentence. You may reject the idea itself. A well-made weak idea is still a weak idea. Then run `jury_score.mjs` on the record: it computes the verdict from your marks, and refuses one more lenient than they allow.

List what you could not judge from the evidence you were given.
