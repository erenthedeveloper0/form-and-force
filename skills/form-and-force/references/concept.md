# Concept: the idea a site is built on

For a page or a site (L, XL), the idea comes before the layout, the typeface and the parts. You invent it. The scripts ask the questions, refuse the obvious answers and hold the build to what was promised; they never suggest an idea. This page is the stage between reading the subject and drawing it.

## Contents

1. Who does what
2. Read the brand
3. Twelve seeds
4. Kill the obvious
5. Three treatments
6. The cold critic
7. The execution map and its contract
8. Type, colour, motion and imagery for each idea
9. Check, draw, choose
10. When it does not hold

## 1. Who does what

| | Owns | Never |
|---|---|---|
| **You** | The reading of the brief, the idea, the pairings, the colour's source, the movement, the drawing | Take a kit layout as a start, or a part because it is there |
| **The scripts** | Dealt questions, spread, constraints, contrast, licences, budgets, repeats | Offer an idea, a layout or a default |
| **The kit** | Tested execution for a beat that needs it | Decide what the page is |

One fact decides three things at once: what the visitor sees first, what moves and why, and what returns later. If a fact cannot supply all three, what you have is a decoration.

`start.mjs "<brief>"` opens the job: `.ff/request.json` holds the brief, the twin, the dealt questions, the faces and rules of this run, and the answer schemas. The files to fill in sit beside it. Do not open the kit before §5: a part looked at first becomes the idea.

## 2. Read the brand

In `.ff/direction.json`, `subject.facts` takes fifteen or more facts ([direction.md](direction.md) §2), and `subject.brand` takes the raw material of the idea:

| Field | Write |
|---|---|
| `name` | The text; what the words mean taken literally; what they suggest, sound like, sit next to |
| `mark` | The logo or wordmark, its geometry and the one thing it could do |
| `product` | What it physically or functionally is: size, weight, surface, what it does in a room |
| `people`, `place` | Who makes it and who it is for; where it happens, at what hour |
| `process` | The steps in order, with the one a customer would not expect |
| `promise` | What it says it will do |
| `audienceWorld` | What this audience already handles, sees and says |

Write `unknown: <what you would ask>` where the project does not say. Never fill a gap with an invention presented as a fact: mark it `assumption`.

## 3. Twelve seeds

**First, spend your first answers.** In `first`, answer eight fixed questions (the blank file lists them) with the first idea that comes to mind, one sentence each, with the fact it stands on. The first set that passes is kept: rewriting it later does not free an idea. Write what you would be glad to build, not a bad page. Asked the same brief, one model has the same favourites every time: in ten recorded runs, thirty treatments were three ideas. No kept seed and no treatment may be one of these answers in other words, and no treatment may stand on their facts; a script compares them.

`start.mjs` also names four kinds of fact this run looks at (`look` in `request.json`); two of the three treatments stand on a fact of one of those kinds. If the subject has none, the reading was too thin: go back to §2.

A seed is one sentence with a verb: what the visitor sees happen, and to what. Write twelve or more in `.ff/concepts.json` before liking any. Each answers a different question, named in `from`: a move (`node concept_check.mjs moves`) or a lens of the deck. The eight marked as dealt come first; they keep this run from repeating the last one.

The spread is checked:

- two or more make **the brand itself** the experience: name, logo, wordmark (`hero: "brand"`)
- two or more make **the product** the hero
- two or more stand on **one image or a world**
- two or more use **no 3D and no WebGL** (`uses3d: false`)
- one or more is an **entrance that becomes the hero** (`entrance: true`), never a loader that leaves

If the seeds come easily, they are the category's. Go back to the facts that surprised you.

## 4. Kill the obvious

Answer three tests for every seed, in its own words. `survives: true` means the idea passes.

| Test | Question | It fails when |
|---|---|---|
| **Swap** | Put a named rival's name on it. Does it still work? | It does |
| **Twin** | Is it what any agent makes for this category? | It is the page `start.mjs` printed |
| **Three agents** | Would three others reach it from the brief alone? | They plausibly would |

Then the verdict: `keep`, `kill`, or `push` with what it became. A seed on the list of exhausted moves (assembling particles, a rotating product, a camera through clouds, a percentage loader, the rest in `scripts/concept.json`) is refused unless `cliche.earned` says what makes it true here. A first round always holds obvious ideas; a list with nothing killed was not tested.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/concept_check.mjs" --stage seeds
```

## 5. Three treatments

Escalate the three strongest survivors. They come from three different moves, have at least two kinds of hero between them, and at least one stands without WebGL and is as strong as the others. That tests the idea. It is no preference for flat pages: the one that wins may still get a surface when the verb of its flow earns it ([flow.md](flow.md) §3). Each one says:

- **`idea`**, **`fact`**, **`rule`**: the idea in a sentence, the id of the fact it comes from, and what anyone would see in any screenshot because of it. `position` is what a rival would not say.
- **`hero`**: brand, product, image, type or world, and why that and not the usual one.
- **`opening`**: beat by beat with rough times, from first paint to the first scroll. Content stays reachable; a return visit and reduced motion go to the last beat.
- **`signature`**: the moment a visitor describes to a friend, its trigger, and its designed versions on a phone, with reduced motion and from the keyboard. "None" and "static" are refused.
- **`journey`**: three or more later sections, each `full`, `trace` or `quiet`. Full strength returns at least once. It goes quiet where the visitor decides: price, process, booking.
- **`copy`**: the line the idea needs, in the brand's voice, marked `sample` when it is not the owner's.
- **`opens`**, **`reads`**, **`thumbnail`**, **`firstOrder`**, **`forbids`**, **`keeps`**: the declared structure, the reading order, what is recognisable at 200 px, the obvious version you climbed past, what the idea rules out, and what stays conventional.
- **`execution`** (§7) and **`cost`**: kilobytes on the first load, the weakest device tier (0 to 3) that gets the full version, and what the others get.

What carries an idea past the first screen: one element is handed on and changes its job; the rule persists when the picture does not; the big scene returns at chapter openings only; the end pays off the beginning.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/concept_check.mjs" --stage treatments
```

## 6. The cold critic

```bash
node "${CLAUDE_SKILL_DIR}/scripts/concept_check.mjs" critic-brief
```

It writes two pages, which are all one fresh context reads: `.ff/critic-brief.md` with the brief and the subject, and `.ff/critic-treatments.md`. Never the seeds, the kills or which one you like. Before it reads the treatments it writes down the six ideas it would pitch itself (`expected`); one that it expected cannot score above 2 for surprise. The critic marks each from 1 to 5 on specificity, surprise, coherence, feasibility, restraint and access, with a reason for every mark, into `.ff/critic.json`. The script weighs the marks to 100, ranks, and holds each to a bar of 70 and its minimums.

`judge.who` is `fresh-context`, `user`, or `self-cold` when nothing else is possible: then the ranking is weak evidence, the report says so, and the board decides. XL work does not accept `self-cold`. Whoever was the critic cannot be the juror of the built page ([jury.md](jury.md) §3): it has read the idea. With one fresh context to spend at scope L, keep it for the jury.

If none passes, write new seeds once (`"round": 2`) and escalate three new treatments. If the second round does not pass either, go on with the best and say so in the report.

## 7. The execution map and its contract

Now open the kit ([kit.md](kit.md) §3). Every beat (`O1…`, `SIG`, `J1…`) is assigned to what builds it:

| `with` | Means | Needs |
|---|---|---|
| `kit` | One part, used directly, its options set for this idea | `parts` (one), `opts`, `job` |
| `composed` | Kit engines with other parts or layers of your own | `parts`, `tech`, `moves`, `job` |
| `bespoke` | Code written for this beat, because no part does it | `tech`, `moves`, `job` |

- Zero kit parts is a valid answer, reached by looking: bespoke motion names the part that comes nearest and what it lacks (`nearest`). A tested engine under your own layers (`composed`) usually beats the same engine rewritten. A part without a job for its beat is refused.
- Compositions and experiences are references to study. Naming one as a part is refused.
- The register's budget, parts that fight (`avoidWith`), one thing following the pointer, and what the brief ruled out all hold.

Code of your own that moves or draws keeps the kit's contract, and `contract` says how:

| Key | What it promises |
|---|---|
| `reduced` | The designed still or the gentler version under reduced motion, with all content readable |
| `tiers` | What each device tier gets; tier 0 gets a still |
| `pause` | It stops off screen, in a hidden tab and when the visitor pauses motion |
| `cleanup` | Everything it added is gone after a route change: tweens, listeners, contexts, nodes |
| `keyboard` | The same moment without a pointer, and focus never trapped or hidden |

## 8. Type, colour, motion and imagery for each idea

In `.ff/proposal.json`, first `fingerprint`: the site type, register, scope, audience, language and constraints as you read them, from a brief in any language. `request.json` has a keyword reading, in English only; where you disagree, `why` names the words that decide it. A constraint it found stays unless `dropped` says why it was misread.

Then one entry per treatment:

- **`type`**: two or three pairings from the whole library, each tied to the idea, and a `pick`. A common face needs `whyCommon`, a face resting in this run `whyResting`, and the faces of recent projects are refused. Two movements and all but four colour strategies are set aside as well (`resting` in `request.json`): resting means not for this run.
- **`palette`**: a strategy, a hue or exact `ground` and `accent`, and `materials`: the real thing the colour comes from. One treatment takes the strategy dealt to the run (`resting.dealt`), or a palette says in `whyNotDealt` why no idea here can. The script builds the tokens and corrects contrast. A default colour needs `whyDefault`. With `from: "brand"`, the owner's colours are binding.
- **`motion`**: one of sixteen characters and a score for each sequence of two or more movers: who leads, who answers, when ([motion-direction.md](motion-direction.md)). Its curves reach GSAP and CSS from one set of tokens.
- **`imagery`**: every picture with its source, where it comes from, its licence or label, its sizes, and `why` this image for this brand. An empty list is valid when the idea needs none. The kit's placeholders never enter a site.

The three treatments use three display faces, three colour strategies and three characters. `--brand <tokens.json>` at the start passes a brand's own name, logo, colours and typefaces, and they win.

## 9. Check, draw, choose

```bash
node "${CLAUDE_SKILL_DIR}/scripts/start.mjs" check-proposal
```

It lists everything to answer again, or writes the plan, the frames and three empty sketches. A step that fails three times is dealt from fixed tables and the plan records it; the subject is never dealt.

Each sketch carries only its fonts, tokens, motion curves and the kit parts its map calls for. Write the rest from nothing, at real size, in the brand's words, each in its own `data-keyframe` section: the last frame of the **opening**, the **signature** moment at its height, the start of the **journey**. Compose the phone's version in the same file.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/sketch_board.mjs" .ff/sketches/frame-*.html
node "${CLAUDE_SKILL_DIR}/scripts/start.mjs" choose <X> --css <styles folder>/ff-tokens.css --fonts <font folder>
```

The board measures each sketch against the kit's fifteen layouts, its three experiences and your earlier projects. One that stands like any of them fails, and the layout is named: redraw it from the idea. Choose by looking, not by the critic's order. For XL the user sees the board.

`choose` is the only step that writes to your history. From there the gate holds the page to the chosen treatment and its sketch: mark the element that carries each beat with `data-beat="SIG"`, `data-beat="J1"` and so on. The signature and every later section that is not quiet have to be there, and so does the line the idea needs when it is the owner's own.

## 10. When it does not hold

| What happens | Do |
|---|---|
| The idea you love is one of your first answers | Let it go. Ask what is true of this subject that none of them mentions, and start there |
| Fewer than three seeds survive | Write more from unused moves. Never revive a killed one |
| The idea needs a fact you do not have | Mark the assumption, label the sample, or choose another treatment |
| The brief rules out motion, WebGL or libraries | The idea changes, not the rule: the constraint goes back to §3 |
| "Nothing fancy", a worried or older audience | The quiet register: two opening beats, one moment, an idea in the words, the order and the spacing |
| No browser | Check the sketches' source with `layout_signature.mjs`, and report that no visual review was made ([direction.md](direction.md) §13) |
| A section, a component or a fix (S, M) | Skip this page: frames are dealt at once ([direction.md](direction.md) §5) |
