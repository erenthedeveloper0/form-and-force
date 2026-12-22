# Templates

<span data-count="templates">7</span> documents in [`skills/form-and-force/assets/`](../../skills/form-and-force/assets/): six the agent fills in, and one it hands to every builder. Each is short on purpose: a template that takes an hour to fill becomes a ritual, and its content stops being checked.

| Template | Written | Read by |
|---|---|---|
| [Direction brief](#direction-brief) | After choosing a frame | Every later decision, and the jury, last |
| [Page plan](#page-plan) | After committing, before building, at L and XL | The build, section by section, and the jury |
| [Motion score](#motion-score) | Before coding any sequence of two or more movers | The build, and the jury |
| [Component spec](#component-spec) | Before building a custom component | The build and its tests |
| [Builder rules](#builder-rules) | Handed out as it is, with each builder's folder | Everyone who builds an act |
| [Jury brief](#jury-brief) | Given to a juror in a fresh context | The juror |
| [Handoff report](#handoff-report) | At the end | You |

## Direction brief

[`direction-brief.md`](../../skills/form-and-force/assets/direction-brief.md). One screen of text: the mode and scope, the register and why, the position, the device and what it forbids, the chosen frame and the runner-up, **the twin it has to beat**, the facts the direction stands on, the language extracted from the frame (composition, type, colour, imagery, motion character), the truth inventory, and the budgets. It is the reference every later decision is checked against.

## Page plan

[`page-plan.md`](../../skills/form-and-force/assets/page-plan.md). The conventions of the category the page keeps, and where; a ledger with one row per section (the visitor's question it answers, its content's shape, its composition and what changed from the section before, its largest element, its media, whether the device is spent there in full, as a trace or not at all, its motion role, and what it becomes at 390 px); a media plan with one row per image, film or coded visual (what it says, subject, ratio and crop, focal point, its relation to the type, still or moving, at 390, source and licence); and, after building, what changed from the plan. Its columns are read down, not across: one value all the way down a column is a template, and the device spent in every row is a costume.

## Motion score

[`motion-score.md`](../../skills/form-and-force/assets/motion-score.md). The motion character and the tokens generated from it, the layers in use and what each contains, the gate's decisions (including what deliberately does not move), each sequence cast and timed, the life of each designed interaction from rest to reduced motion, the signature moment if there is one, the trigger inventory (each interaction's actions, the state it must reach, the way back, and how a route change re-initialises it) that `interaction_check.mjs` plays, and what was actually seen in a filmstrip and in the check.

## Component spec

[`component-spec.md`](../../skills/form-and-force/assets/component-spec.md). For a custom component: its purpose, how it carries the project's device (or which convention it keeps and why), its anatomy, content schema, props, states and transitions, interaction model for pointer, touch, keyboard and assistive technology, motion per state with its reduced version, responsive variants, accessibility semantics, error and empty states, integrations and testing strategy; then a state inventory (designed, built, tested), a typed contract, and a finish list: the visual problem it solves, its media, how it is cleaned up when the route changes, and what was operated to test it.

## Builder rules

[`builder-rules.md`](../../skills/form-and-force/assets/builder-rules.md). What several builders have to agree on for their parts to become one page: the four files of an act and what each may hold, the order of work (the still page first, then the key moment in two versions, then the seams, then the small responses, then take one thing out), the tests at five widths, by touch, by keyboard and with reduced motion, and the limits. `flow.mjs handoff` copies it into every folder, and `assemble.mjs check` enforces the part a script can read.

## Jury brief

[`jury-brief.md`](../../skills/form-and-force/assets/jury-brief.md). What a juror in a fresh context receives with the evidence, and nothing else until the cold read is written: the cold read from the images only (and the visitor's task, from the flatplan), the facts, filmstrips and interaction report, then the direction brief and the uniqueness report, the ten dimensions out of 100, findings in five parts, and the verdict computed by `jury_score.mjs`. It keeps the person who wrote the rationale out of the judgement.

## Handoff report

[`report-template.md`](../../skills/form-and-force/assets/report-template.md). The direction and the twin it had to beat, what changed, the floor with **actual results only**, the interaction check's result, the jury's marks with evidence and its verdict, what is open, and what needs your decision or input. A check that did not run is reported as not run.
