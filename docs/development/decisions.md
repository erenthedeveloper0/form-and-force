# Decisions

Why 0.6.0 is built the way it is, and what was taken out to get there. Everything named here can be found in the history: the last commit before the change is `516ed66`.

## The finding

The earlier versions were judged by one question: would Claude alone have made a better page? Too often the maintainer's answer was yes. The reasons were in the design of the skill, not in its details.

| What was there | What it did |
|---|---|
| 4.2 MB in 327 files, fifty-five scripts, nine mandatory stages | Most of a session went into satisfying the method. Little was left for the page |
| JSON files for the brief, the words, the choices, the marks | Design decisions were made in the shape a script could check, before anything had been seen |
| A gate that kept the session open until every check had run | The work was finished when the checks were green, not when the page was good |
| Scripts that measured taste | What a script can measure was improved: sizes, counts, differences. What it cannot (is there anything to look at?) was not |
| The kit asked first, for every section | 173 ready sections, layouts, parts and whole pages, most of them in one hand's style. Pages came out in that style, and the ledger that measured how far they had moved away from it was the proof that something was wrong |
| Hundreds of prohibitions | They described the average so exactly that the pages circled round it |

What Claude does well without help is also clear from its own pages: ideas, structure, words, code. What it lacks is material to look at, knowledge of what the best look like, patience for hard visual engineering, and sight of its own work.

## The decisions

| Decision | Because | Given up |
|---|---|---|
| **The core is about 1,300 words, and nothing is mandatory** | Every sentence in it is paid for in every session, and a rule that does not help this page harms it | The guarantee that a step was taken |
| **No gate, no plan files, no computed verdict** | They moved attention from the page to the record of the page | Proof that a check ran. The report says it in words |
| **One hook stays: loading the skill** | From its description alone the skill was loaded in 0 of 12 ordinary requests, with the hook in 12 of 12 | |
| **The idea is thought, not filed** | Three directions in the head cost seconds. Twelve written into files, checked and scored, were a stage of their own | A record of rejected ideas. Ask for directions and they are written down |
| **A library of screens, in words, with pictures on demand** | Words cost little to search. A picture is what teaches | The pictures are not in the package, for copyright, so the first look at a site needs the network |
| **Material comes before layout, with tools that get it** | It was the largest difference between Claude's pages and the best: the share of the first screen that is a picture, 100% at the median on 54 sites | |
| **The kit is smaller and comes last** | It holds what is hard to write (81 parts) and what one would not think of (30 pages to read). Ordinary sections were removed: Claude writes better ones for the case at hand | Speed, when a plain section would have done |
| **A lit 3D stage was added** | An object in good light was the thing pages needed most and got least | It loads Three.js |
| **`look.mjs`: pictures first, then faults, then questions** | The agent judges what it sees. A script says what is broken, and asks about habits | |
| **Habits of generated pages are questions, never bans** | Every one of them is right somewhere | |
| **Better or not is decided by a blind comparison** | See [Evaluation](evaluation.md) | It costs money, so the sample is small |

## What was removed

| Removed | Where its use went |
|---|---|
| `start`, `next`, `gate`, `route`, `brief` and the plan files | `SKILL.md`, in prose |
| `concept`, `concept_check`, `deal` with the deck of lenses, structures and narratives, `direction_check`, `sketch_board` | [direction.md](../../skills/form-and-force/references/direction.md): three worlds, and where they come from |
| `benchmark` and the list of Sites of the Year | The library |
| `foundation`, `force` (F.O.R.C.E.), `compose`, `uniqueness`, `layout_signature`, the ledger, the project history | `kit.mjs find`, and [critique.md](../../skills/form-and-force/references/critique.md) |
| `flow`, `storyboard`, `assemble`, `seams` | [direction.md §4](../../skills/form-and-force/references/direction.md), and building in one hand |
| `jury_score`, `jurors`, `review`, `taste`, `design_facts`, `feedback` | `look.mjs` and the scale in critique.md. The checks for words that collide or cannot be read stayed, in `audit_page` |
| `copy` | The section on words in [craft.md](../../skills/form-and-force/references/craft.md) |
| `assets.mjs art` (generated still pictures) | Real material, the `studio`, or a drawing |
| 12 layouts, 36 sections, 5 complete experiences, 2 treatments, 8 parts of the kit | Nothing. They were ordinary, or a style |
| Templates for briefs, scores and reports; site types; project modes | Prose where it still helped |
| The two examples made with 0.5.1 | [An example](../../examples/README.md) made with this version |

What was good in the references (accessibility, performance, responsive layout, component craft, GSAP, creative coding, the atlas) is still there, relinked and shortened.

## Open questions

- Three briefs are few, and the judges are models. People should judge.
- A page costs more with the skill. How much of that is the second round, and is it worth it for a small site?
- The library is one person's reading of 54 sites, most of them studios and products. Shops, public services and long texts are thin.
