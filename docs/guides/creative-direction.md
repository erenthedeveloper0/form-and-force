# Creative direction

A direction is decided before anything is designed. This guide explains how Form & Force finds one, and where you can steer it. By default it is one creative brief, checked by a script ([brief.md](../../skills/form-and-force/references/brief.md)); sections 1 to 3 apply to every job. Sections 4 to 6 are the longer ways, for when you ask to see directions: `start.mjs --deal` and `--explore` ([direction.md](../../skills/form-and-force/references/direction.md)).

## What a direction is

A direction has three parts. All three are required.

| Part | What it is | Form |
|---|---|---|
| **Position** | An opinion about the subject a competitor would not hold | One sentence that excludes something |
| **Device** | The formal idea that carries the position | A rule someone could see in a screenshot |
| **Proof** | A rendered frame in which the device visibly works | An image, chosen against alternatives |

"Calm, premium, modern" is none of these. Neither is a metaphor on its own.

## 1. Facts before ideas

The agent reads the subject before having ideas, and every later decision must cite what it found. It looks for eight or more concrete facts from at least four kinds of source (fifteen when ideas are explored): how the thing works, its true measures, the artefacts its practitioners handle, its vernacular, its material, its rituals, the shape of its content, what the organisation already owns, the tensions in it, and what its category avoids showing.

"They value quality" is not a fact. "Each batch rests eleven days" is.

Two lists are built at the same time:

- **The truth inventory:** which proof really exists. Named customers, sourced numbers, quotes with permission, real screenshots, real photography. Anything missing becomes a designed, labelled slot. It is never invented.
- **The material in hand:** photography, product interface, data, objects or models, film. A direction that depends on assets nobody has is not a direction.

All of it is written into a **subject model** in `.ff/direction.json`, where each fact is marked `fact` (seen in a source), `assumption` (believed, not confirmed) or `unknown` (a question the work depends on), with its source. A device may rest on a fact, and never only on guesses. The model also names the audience, the one action the visitor must be able to take, and the fact that sets this subject apart.

**How you can help:** give the agent facts it cannot find (numbers, processes, history, what customers actually do), say which proof exists and may be used, and answer the unknowns it lists.

## 2. The register

The register sets how far the project should go, and so what counts as bold.

| Register | Motto | Typical projects |
|---|---|---|
| **Quiet** | The task is the experience | Services, health and money flows, dashboards, admin, documentation |
| **Composed** | Clear, with a point of view | SaaS and B2B marketing, professional services, corporate |
| **Expressive** | Authored | Brand, luxury, culture, hospitality, editorial, portfolios, launches |
| **Radical** | A world with its own rules | Studios, campaigns, experiments, art, music, fashion |

It is set from evidence: what a mistake costs the visitor, how often they return, whether a capability or a sensibility is being sold, and what you asked for. Every register has two failures, **timid** and **overwrought**, and both count. A Quiet page that looks like a component library's demo has failed as surely as a brochure site that hijacks the scroll.

**How you can help:** if you know the register, say so. The agent uses yours.

### Distinctive where it counts

A direction can be too strong. An editorial design agency's site that turns every section into a magazine spread (masthead navigation, a contents page for a project list, issue numbers on case studies) has stopped serving the people who came to hire it. Distinctiveness is bounded by what the visitor relies on, and there is no target percentage of novelty.

So the agent writes down the category's conventions a visitor expects (that the work is easy to find, that a case study reads in order, that contact is one step away) and keeps or bends each one, with a reason. Then it says where the device is spent: the sections that carry it in full, and what it leaves plain. In a Quiet register the device lives in a quarter of the page or less; in Composed, about half; in Expressive, three quarters; only Radical may spend it everywhere. `direction_check.mjs` fails a direction that bends every convention or spends its device in every section, outside Radical. A generic page still fails, at the twin test and the uniqueness gate: the bound is on costume, not on ambition.

## 3. The twin

Before any idea, the agent writes five lines describing the page any competent agent would produce from your brief: its structure, type, palette, imagery and motion. This is the **twin**. It is usually good, and that is the problem. It is not banned; it is the benchmark the work has to beat, and the jury checks it at the end.

## 4. The hand (on request)

The choices that decide distinctiveness are dealt by a script, because a model asked to choose picks the most typical option.

```bash
node scripts/deal.mjs hand --register composed --has photo,data
```

Each key frame gets four cards:

- a **lens**: a question that forces a position out of the subject ("What is the true size of the thing, unrounded?");
- a **structure**: a compositional principle for the key frame (*spine*, *specimen*, *index*, *stage*…);
- a **narrative**: how the whole page unfolds after its first screen (*procedure*, *claim and evidence*, *atlas*, *before and after*…), so the idea does not stop at the hero;
- a **lead medium**: what carries the frame, limited to material the project has or that can be made in code.

No two frames in a hand share a lens, structure or narrative family, so the sketches differ in structure by construction. The dealer keeps a history in `~/.form-and-force/history.json` and steers away from recent hands, and it prints what your recent projects committed to so the next one does not repeat them. The full deck is listed in [the deck reference](../reference/deck.md).

A card that truly cannot apply may be swapped once per frame, with a reason: "the project has no measurable quantity" is a reason; "it is hard" is not.

## 5. From an answer to a device

Each lens is answered from a fact, then pushed past its first-order answer. The first answer to any lens is usually the subject's most obvious artefact worn as a skin: a ledger for accounting, a blueprint for architecture. The agent climbs from *skin* (it looks like the artefact) to *structure* (it is organised like it) or *behaviour* (it follows its rules), and stops there.

The answer is written as a device: *a fact, therefore a rule you could see in a screenshot.* For example (illustrations of the form, not ideas to reuse):

> *A tide table governs when the club can row,* therefore the day's high-water height is the largest thing on every page and all other type is set at the size of a footnote.

A device must pass at least three of four tests before it is sketched: it is recognisable as a thumbnail, it shapes more than the hero, it forbids something tempting, and it suits the register.

Each frame is then written into the direction file with its **declared structure**: the kind of opening, where the picture sits, the lead medium, the alignment, and the order of its sections. A check reads the file before anything is drawn:

```bash
node scripts/direction_check.mjs .ff/direction.json --scope L
```

It rejects a device with no fact behind it, a device that is a mood ("premium, cinematic"), a thumbnail answer that is a colour or a font, a device that shapes fewer than four aspects of the page, a medium the project does not have, frames that share a family, frames whose declared structures are one composition, and a frame declared like the twin. It warns when a frame is organised like one of your recent projects. A pass means the frames are worth drawing, not that they are good: that is decided on the board.

## 6. Sketch, board, commit

With `--explore`, the [taste brief](taste-and-flow.md#the-taste-brief) is written between the ideas and the sketches: what the site will always do, what it will never do, and where it spends.

Each device is drawn as a rough key frame and compared with the others on one board. That stage has its own guide: [visual exploration](visual-exploration.md).

If no frame clears the register's floor, all of them are rejected and the hand is dealt again. Once a frame is chosen, the agent sets it in the direction file, records it so future hands avoid it, and writes a one-screen direction brief ([template](../reference/templates.md#direction-brief)):

```bash
node scripts/deal.mjs record --frame 2 --direction .ff/direction.json --device "<the device in one line>" --type "<families>" --palette "<strategy>" --motion "<character>"
```

`--direction` stores the chosen frame's declared structure in the history, so the next project's check, and the uniqueness gate on the built page, can compare with it. The history holds structure and ids only, stays on your machine, and steers; it never bans a structure.

## When you already have a direction or a brand

- **You bring a direction:** the agent does not deal against it. It tests your direction, sketches it, and boards it beside one dealt alternative, so you can see both.
- **You have a brand:** owned marks, colours and typefaces are binding. The hand works on structure, scale, order and behaviour instead.
- **A small job:** a fix gets no direction. A section keeps the look of the page it goes into.

## When the jury sends it back

The jury can return **rework** (the device is right, the system built from it is not: back to the chosen frame) or **redirect** (the idea is not strong enough: back to the hand, runner-up first). One redirect per engagement is normal on large work; a second means the facts are thin or the register is wrong, and the agent stops and says so. See [quality](quality.md).

## For the agent

[direction.md](../../skills/form-and-force/references/direction.md) (the method) · [project-modes.md](../../skills/form-and-force/references/project-modes.md) (usual register, key frame, twin and conventions to keep by mode) · [direction-brief.md](../../skills/form-and-force/assets/direction-brief.md) and [page-plan.md](../../skills/form-and-force/assets/page-plan.md) (templates) · [craft-curriculum.md](../../skills/form-and-force/references/craft-curriculum.md) (the twelve disciplines of a finished site)
