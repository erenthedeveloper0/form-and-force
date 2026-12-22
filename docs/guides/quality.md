# Quality: the floor and the jury

Form & Force checks work twice, in two different ways, and never mixes them. **The floor** asks whether anything is broken: ten pass-or-fail gates. **The jury** asks whether the work is good: a judgement of the rendered page, made from evidence. Clearing the floor says nothing about quality, and a beautiful page that fails a gate does not ship.

## The floor

[floor.md](../../skills/form-and-force/references/floor.md)

| # | Gate | Evidence |
|---|---|---|
| G1 | No failures (the list below) | `slop_scan.mjs --strict` exits 0, plus a manual read of anything the scan did not read |
| G2 | Build, typecheck and lint pass, or existing failures are documented as not introduced | Command output |
| G3 | No console errors or uncaught exceptions from project code on audited routes | `audit_page.mjs` |
| G4 | No horizontal overflow at 360 to 430 px; zoom is not blocked | `audit_page.mjs` |
| G5 | Every primary task completes by keyboard; focus is visible and never obscured | The audit's focus walk and a manual pass |
| G6 | One `h1` and landmarks per page; every control has a name; images have alt text | Audit and a manual pass |
| G7 | The reduced-motion version keeps all content and controls, and large motion is replaced | `motion_strip.mjs --reduced`, the interaction check's reduced pass and a manual pass |
| G8 | Every visible control does something real, or is a labelled, bounded demo | `interaction_check.mjs` and a walk through the flows |
| G9 | No fabricated proof and no unsupported claims | Content checked against the truth inventory |
| G10 | The mode's performance budget is met in the lab, or the overage is explained with a plan | Audit LCP and CLS |

**Failures fixed without exception:** controls that go nowhere; deceptive interaction; fabricated testimonials, logos, metrics or screenshots; layouts unusable on a phone; essential actions unreachable by keyboard, screen reader or touch; critical flows left incomplete; console errors from the project's own code; features described as complete that were not tested; large motion with no reduced version; placeholder content in a deliverable; secrets in client-side code; a page that tests whether it is being measured.

### The static scan

```bash
node scripts/slop_scan.mjs .            # the baseline, before anything changes
node scripts/slop_scan.mjs . --strict   # before handing over
```

It reads source files and server-rendered templates (Blade, ERB, EJS, Twig, Nunjucks, Jinja, Handlebars, Mustache, Liquid) and reports three classes: **C** failures to fix, **B** combined sameness (many defaults at once), and **A** review triggers, which are fine when the direction justifies them. Every run states its **coverage** (`complete`, `partial`, `incomplete` or `empty`), because a zero means nothing about files that were not read. With `--strict` it exits 1 on any C finding and 2 when templates were left unread.

Some triggers look for the category's structure rather than its decoration: an icon, heading and paragraph repeated three times (`icon-card-grid`), "Get started" beside "Learn more" (`stock-cta-pair`), a headline of clipped fragments (`fragment-headline`), an empty frame where the product should be (`empty-demo`). Each prints the question to answer ([floor.md](../../skills/form-and-force/references/floor.md) §11). A trigger that is right for this subject is answered once, in the direction file, with the fact that makes it right; `--direction .ff/direction.json` then reports it as justified, with the reason, and leaves it out of combined sameness. A C failure cannot be justified.

### The registry of defaults

Floor §6 lists the patterns that are common because they are easy: first-order defaults (the centred hero, three cards, a violet gradient), the tasteful overcorrection (cream and serif as the "premium" answer), award-site imitation, and **this skill's own attractor**, the habits Form & Force itself drifts toward. They are checks run on finished work, never a source of ideas: a list of things to avoid yields the nearest thing not on it.

## The rendered audit

```bash
node scripts/audit_page.mjs http://localhost:3000 /pricing /checkout --viewports jury
```

`--viewports jury` renders 1440, 1280, 1024, 768 and 390 wide, the widths a jury needs for page-sized work; `quick` is 390 and 1440. One run collects two kinds of evidence. **What a jury would see:** `first.jpg` (the first screen at every width, with a blurred copy), `flatplan.jpg` (every screen in order), `sheet.jpg` (scroll and responsive contact sheet), and design facts (scale contrast, type economy, alignment, pacing, repetition, balance, colour commitment, layering, media and motion inventory, and the page's structural signature) phrased as questions. **What an auditor checks:** console errors, overflow (each offending element, with how many pixels it runs past the edge), broken images, faces that failed to load or fell back, focus visibility, target size, landmarks, the reduced-motion response, LCP and CLS, and the libraries in use. Three checks look for what a still image hides: content that never becomes visible once scrolled into view (with full and with reduced motion), images stretched out of proportion or shown larger than their files, and a page that scrolls inside an element, so the flatplan saw only one screen.

The checks are heuristics: they flag candidates and do not certify conformance or field performance. The design facts are questions, never verdicts; how they were calibrated, and what they cannot see, is in [instrument calibration](../../research/INSTRUMENT_CALIBRATION.md).

## The interaction check

```bash
node scripts/interaction_check.mjs http://localhost:3000 --plan .ff/interactions.json
```

A filmstrip shows that a menu opened once. It does not show that the menu still opens after a route change, that it closes when Escape is pressed half-way through opening, or that the fifth open did not leave five listeners behind. The interaction check finds out by doing it. It reads the **trigger inventory** the motion score wrote (each designed interaction, the actions that start it, the state it must reach, the way back), and plays each one once, repeated, interrupted, at every width (a narrow one as a touch device, where hover does not exist), and under reduced motion. After each action it waits until nothing is animating instead of sleeping a fixed time.

Without an inventory it still runs **generic probes**: errors on load, a handler attached twice (the usual sign of a second initialisation), animation frames requested at rest, content that never appears, and the page's own disclosures, tabs and dialogs operated and operated back. Its report is evidence for the floor (G7, G8) and for the jury: a failed check is recorded as a disqualifier, and the components mark cannot be strong while it fails ([motion-craft.md §15](../../skills/form-and-force/references/motion-craft.md#15-proving-that-every-trigger-fires)).

## The uniqueness gate

```bash
node scripts/uniqueness.mjs <out>/report.json --direction .ff/direction.json --remember
```

It reads the audit's design facts and builds the page's **structural signature**: the kind of opening (a centred stack, a split, a full-bleed picture, type at mass, an artefact, an index, an offset composition, a working tool), where the picture sits, whether two calls to action are paired, the alignment, the lead medium, and the order of section kinds after the opening. Then it compares it with:

- **The category's stock pages** for the project's mode: the centred landing page, the split-hero landing page, a banner over a card grid, a metric-card dashboard. It reports which features matched. At 85% in a Composed, Expressive or Radical register, with no justification, it fails; in a Quiet register it warns, because a centred page can be right.
- **The chosen frame:** a build that opens differently from the frame it was meant to carry is a mismatch.
- **The sections after the opening:** when most are stock kinds, the idea stops at the first screen.
- **Earlier projects** in the local history: an echo is a warning, never a ban.

It also prints [the ten uniqueness questions](../../skills/form-and-force/references/jury.md#5-the-twin-test-and-the-uniqueness-gate), answering the ones a measure can, and leaving identity, memorability, the interaction language and "could it be mistaken for someone else's site" to the jury. It measures structure. It cannot see whether a photograph is stock or the copy is anyone's.

## The jury

[jury.md](../../skills/form-and-force/references/jury.md) · [jury-brief.md](../../skills/form-and-force/assets/jury-brief.md)

The jury judges the rendered work, never its memory of the code.

1. **Who judges:** never the builder defending its rationale. A fresh context (a subagent, a second session) or you, given only the evidence and the jury brief until the cold read is written; required for XL work and for L work with a new direction. Otherwise the builder sits a **cold review**, in an order the record encodes, and the report says independence was reduced.
2. **Evidence:** the audit at every width the scope needs, the whole page, the states (navigation open on a phone, the focus walk, hover, an error), the uniqueness report, the reduced-motion version, a filmstrip for each designed interaction, and the interaction check's report.
3. **Cold read:** from `first.jpg` alone, before reopening the brief: what this is, its attitude, the one thing you will remember, and what shape survives the blur; then, from the flatplan, what a visitor came to do and whether the page lets them.
4. **Twin test:** what the page does that the twin does not. Differences of finish only mean the direction failed.
5. **Ten dimensions, out of 100**, each marked first with a band in words (weak, competent, strong, distinguished, exceptional), then with points inside the band, then with evidence that points at an image or a measure:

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

   The idea and its movement carry the most. Originality is a small dimension, because the twin test, the uniqueness gate and the disqualifiers already reject generic work. A page can be original and still fail; it cannot be generic and pass. Sixteen **disqualifiers** are answered too: broken functionality, a major responsive failure, unusable navigation, a serious accessibility defect, fabricated claims, fake proof, interactions that do nothing, broken animation states, severe layout defects, major visual inconsistency, unfinished sections, missing essential content, a build that does not match its direction, imagery that does not belong to the brand, generic template output, and an idea a competitor could use. Any one open prevents shipping.
6. **Findings,** each with five parts: where, what is seen, why it weakens this work, the change, and its level (concept, system or execution). "Make it more premium" is not a finding.
7. **Verdict, computed** by `jury_score.mjs` from the record:

| Verdict | When | Next |
|---|---|---|
| **Ship** | 86 or more, every minimum met, nothing weak, no disqualifier open, the floor passes | Report |
| **Refine** | Direction and system hold; the total is short, or execution findings remain | Fix, regather, judge again |
| **Rework** | The device is right; the system built from it does not carry it (art direction, composition or motion under its minimum, a twin test that fails after the first screen), or the build does not match the frame | Back to the chosen frame |
| **Redirect** | No idea of its own: finish-only differences from the twin, weak originality, specificity under its minimum, template output | Back to the hand |

Two readings stand beside the ten and add nothing to the hundred. Both come from the [taste review](taste-and-flow.md#rounds-that-only-go-up): **taste**, three lenses out of 25 each, and **production**, five of their marks read together (material, response, hand-offs, signature, finish). A page whose taste review has not passed cannot ship, whatever its total.

```bash
node scripts/jury_score.mjs template --scope L > .ff/jury.json   # a blank record
node scripts/jury_score.mjs .ff/jury.json                        # the verdict, or why the record is refused
```

The script refuses a record judged by the builder, a mark whose points are outside its band, a mark without evidence or with a feeling for evidence, evidence missing a required width, and a verdict more lenient than the marks. It refuses marks that contradict the measurements, such as a strong originality mark when the twin test found differences of finish only, or a strong components mark while the interaction check fails. Without a browser the verdict is provisional and the visual jury is reported as BLOCKED, never as passed. Rounds are limited (one for M, two for L, three for XL), with one redirect per engagement; a second round names the findings that survived the first. Why a number is used at all, after 0.2.0 removed one, is in [the research](../../research/DESIGN_INTELLIGENCE.md#the-scoring-tension).

## The report

[report-template.md](../../skills/form-and-force/assets/report-template.md)

The direction and the twin it had to beat, what changed, every command with its actual result, the jury's marks and verdict, the open findings, what was not verified, and what needs your decision. A check that did not run is reported as not run. Nothing is called passed unless it ran and passed.
