# Flow

Flow is how a page is composed as one piece: its shape, its one moment, how each part hands over to the next, and how several people can build it while it reads as one hand. It starts after `start.mjs choose`, for L and XL, and before any section is built.

Taste comes first ([taste.md](taste.md)). The taste brief says what the page may spend, where it rests and how loud each section is. A score that spends differently does not pass.

**Read** §1 to §6 before the build, §7 to §10 when the building starts. Every number here is in §11, with where it comes from.

## Contents

1. The order of work
2. The shape
3. The score
4. The signature
5. Material that looks made
6. The storyboard
7. What each builder is handed
8. Building and joining
9. One hand finishes the page
10. When something does not pass
11. Numbers
12. Recipes

## 1. The order of work

| Step | Command | Leaves | Who judges |
|---|---|---|---|
| Three scores | `flow.mjs init`, then `check` | `.ff/scores/A.json`, `B.json`, `C.json` | the check |
| One is chosen | `flow.mjs score-brief`, then `choose` | `.ff/flow.json` | one fresh critic, without names |
| Its moment is chosen | `flow.mjs signature`, `motion_strip.mjs`, `review.mjs pick … signature`, `flow.mjs signature --take` | rough films | three jurors, blind |
| The moment is proven alone | `flow.mjs spike-brief`, then `spike` | `.ff/spike/` | one fresh juror each round |
| The page is drawn in a row | `storyboard.mjs init`, `render`, `brief`, `check` | `.ff/storyboard/` | one fresh juror each round |
| Each builder gets a folder | `flow.mjs handoff` | `.ff/handoff/` | |
| The acts are joined | `assemble.mjs check`, then `build` | the page | the check |
| One hand finishes it | `seams.mjs <url>`, then `seams.mjs finish` | `.ff/integration.json` | you, by looking |

Then the floor, the taste review in rounds ([taste.md](taste.md) §14) and the jury. The gate reads every one of these and says which was skipped.

A fresh critic or juror is a new context that is given one folder and nothing else. Where the host cannot start one, look cold yourself and set `"who": "self-cold"`: for the score, the signature, the spike and the storyboard it counts, and the gate and the report say so. The finished page is another matter ([taste.md](taste.md) §14).

## 2. The shape

A page that only lists its sections has no shape: any two could change places. `flow.mjs arcs` prints twelve shapes (`scripts/arcs.json`), and `init` deals three from different families, away from the last projects.

| Family | Shapes |
|---|---|
| It rises | `three-act-turn`, `crescendo`, `countdown` |
| It comes back | `variations`, `rondo`, `call-and-response` |
| Two things meet | `two-worlds`, `investigation` |
| It travels | `zoom-in`, `travelling-shot`, `one-day` |
| It is made | `assembly` |

Each shape has a rule the check can hold it to: where its loudest act stands, a number that falls, a scale that shrinks, a place that returns, two sides that alternate. `arc.why` says which fact asks for this shape. **If you can swap two acts and nothing breaks, it is not that shape yet.**

Another shape than the one dealt is welcome when a fact asks for it. Three different shapes stay.

## 3. The score

One file for each candidate. Write all three as if each were the one that will be built. A decoy costs the critic nothing to refuse, and you a choice.

**The verb.** What the strongest fact lets the page *do*: reveal, transform, assemble, measure, travel, touch, inhabit, perform or answer (`flow.mjs vocab --verb <verb>`). Reveal and transform name their two states, and both are true of the subject. Each of the three scores uses another verb.

**The acts**, in the order they are met. Each has:

| Field | Write | Test |
|---|---|---|
| `row` | The section of the taste brief it is | Every section has an act, and is as loud as the brief says |
| `task` | What the visitor learns or does here | A verb, and something they did not have before |
| `role`, `loud`, `screens`, `held` | What it is for, how loud, how long, how many screens the scroll is held | Longer than its cap only with `long`: what fills it |
| `technique`, `fact`, `earned`, `shows` | One id from the vocabulary, the fact that makes it true, why, and **what is seen to happen** | Somebody could sketch it from `shows` alone |
| `enter` | How it is reached: `handoff`, `crosses`, `how` | See the table below |
| `details` | The small responses: one input, one change | "The list sorts by weight when its heading is pressed", never "nice hover" |
| `material` | For a loud act: kind, what it is made of, origin, licence, light | §5 |
| `reduced`, `phone` | Designed versions | Not "the same, smaller" |

**The hand-offs.** `flow.mjs vocab` lists twenty, by what crosses the seam:

| What crosses | Ways |
|---|---|
| Something is carried | carry, shared-element, leftovers, thread-pull |
| A shape matches | match-cut, mask-wipe, type-to-object, object-to-rule |
| The view moves | camera-move, zoom-through, turn-round, descend |
| One surface becomes the next | scroll-morph, shader-wipe, ground-flood, unfold |
| Light or sound leads | light-change, sound-bridge |
| It stops | cut, settle |

A fade says that something ended. A page may have one. The same way twice in a row is refused, and so are more than two hard cuts. `crosses` names the thing: "the outline of the cup", not "the mood".

**The thread.** One small thing from a fact that is there at the opening, changes at least twice, and is there at the close as something else. It is not the logo. *A bright dot in a door; the full stop of a sentence; the mouth of a cup; the maker's mark.*

**The signature** stands in the first two acts, or is promised there, and comes back once, changed (§4). **The air** is what grain, grade, light and depth are for the whole page. **The details** of the whole site are the links, the focus, the press, the numbers, the forms and what happens when nobody does anything.

**Choosing.** `score-brief` writes two pages. On the first the critic only writes down the page they expect. The second holds the three without names, beside the category's usual page and the shapes of recent projects; there they mark six things and pick. Under 20 of 30, none is good enough: `init` again. Make the critic's first change, and then stop improving the score. The next judgement is made by eye.

## 4. The signature

The one moment a visitor would tell somebody about. It is chosen by looking, because ideas that read alike do not feel alike.

1. **Three candidates**, each on another fact and with another technique. `flow.mjs signature` opens a page for each.
2. **A rough film of each.** Grey shapes, the real timing, the real input, a few seconds. No colour, no polish: a finished one wins for its finish. Film all three the same way.
3. **Three jurors pick blind,** from the films of all the candidates. `--take` writes the winner into the score. If it changes the acts, fix the score and check it again.
4. **Build it alone**, in `.ff/spike/index.html`, at full finish: the real material (§5), light, type, input, phone version and reduced version. No other section and no navigation.
5. **Film it** with `motion_strip.mjs … --reduced`. A still cannot show weight or settling, and `spike-brief` refuses to go on without a film of the page as it is now.
6. **One fresh juror** marks weight, material, surprise, meaning and replay, after the eye check. 18 of 25 passes, with nothing marked 1.

**What the marks ask for.** Meaning at 2 or less: the fact or the verb is wrong, go back to §3. Weight or replay low: the timing, the settling and the response to the hand. Surprise low: the first frame gives the second away. **Material at 2 or less twice: change where it comes from.** The tool holds the next round until the kind, the origin or what `lit` names is another one. Other words for the same thing do not count. The review of the finished page holds to the same rule. In the first scored build, four rounds of better shaders left material at 2 every time.

## 5. Material that looks made

Every loud act says what it is made of before it is built: `material.kind`, `what`, `origin`, `licence`, `lit`.

| Kind | Right when | Where from |
|---|---|---|
| `photo` | The thing exists and can be photographed | The owner first. Then `assets.mjs search` ([imagery-sourcing.md](imagery-sourcing.md)) |
| `scan` | A surface fills the screen, or the light rakes over it | `assets.mjs material search "<what it is made of>"` |
| `model` | The visitor turns it, or the camera goes round it | `--kind model`, or made here from the subject's own drawing |
| `film` | It has to move as only the real thing does | The owner, or filmed for this page |
| `code` | The thing **is** light, data, ink, or a field: nothing you could pick up | Made here. Say what in the world it is measured against |

`lit` says what lights it. Where something shiny, wet or metal has to reflect a place, that is a light map: `assets.mjs material search "…" --kind light`, and its id (`polyhaven:<id>`) goes in `lit`.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/assets.mjs" material search "wet slate"
node "${CLAUDE_SKILL_DIR}/scripts/assets.mjs" material get polyhaven:slate_floor --to public/material
```

The libraries are Poly Haven and ambientCG. Everything in them is CC0. Each set is checked against the sum the library publishes, and its origin goes into `credits.json`.

What makes it look made, in this order: **light** from a place (an HDRI, or one key and one fill that agree with the page's own shadow side), then **tone mapping** that keeps colour in the highlights, then **roughness that varies**, then relief, then colour. Add dirt last. Noise in a shader is not a material: it has no history, and people see that.

## 6. The storyboard

One rough frame for every act and one for every seam, with the seam's frame taken in the middle of the crossing. Real words, real proportions, tokens of the chosen frame, plain shapes for pictures. `render` lays them in a row at 1440 and at 390, and names frames that are empty, frames that look alike, and phones that scroll sideways.

Look at the two boards before anybody else does:

- Cover the words. Does it build to somewhere?
- Is there one leading thing in every frame, and is it another one than in the frame before?
- In a seam's frame, can you see what crosses?
- Do three frames in a row have the same weight in the same place? Change the middle one.
- Is the narrow row composed for a hand?

Then one fresh juror, with the same pass as the spike. This is the last cheap place to change the page: an act that is weak here is taken out here.

## 7. What each builder is handed

`flow.mjs handoff` works only when the score, the taste brief, the signature and the storyboard hold for the same page. It writes a folder for each `owner` in the score, and `.ff/handoff/lead.md`, your own order of work:

| File | Holds |
|---|---|
| The brief | The builder's acts: the job, the words allowed, what happens, both seams, the small responses, phone and reduced |
| The contract | Everything the stage can do, taken from its code, then every seam, the thread and the air |
| The taste | The taste brief on a page, with the voice |
| The rules | Files, tests at five widths, reduced motion, limits ([builder-rules.md](../assets/builder-rules.md)) |
| `frames/` | The storyboard frames of its acts and of the seams on both sides |
| `tokens.css`, `ff-stage.js` | The page's language, and its one stage |

What several acts use goes into `.ff/shared/` before the hand-off: the signature's own module, its pictures, `page.css` (faces, header, links and fields, so that every act starts from the same ones), and `libs.js`, which exports the libraries of the page. The contract lists each file with what its first comment says. What you decide for everybody (who owns the header, how fields look) goes into `lead` in the score, a list of sentences, and is printed there too. Every act's words go into its `copy` before anything is handed out: a builder left without them invents them. Each builder tries an act on `.ff/acts/bench.html?act=<id>`, alone or beside its neighbour.

A builder reads this folder and nothing else. When a builder asks you something, the answer belongs in the score: write it there and hand off again.

**How many builders.** One for the signature and its return, then one for each act or pair of acts, all at once where the host can run them. Fewer than four acts: build them yourself, with the same folder. More hands save time. They do not add quality.

## 8. Building and joining

The signature is brought in first, because the others share what it shares. Each builder makes the still page, then the key moment, then the seams, then the small responses, and then takes one thing out. A loud act comes back with two versions of its key moment. Whoever chooses did not make them: `review.mjs pick open act-<id> --files <strips> --jurors 1`.

`assemble.mjs check` reads every act before it is joined and sends back what would break the page for the others: a rule that reaches outside its act, a colour or a face the tokens do not have, a second animation loop, canvas or scroller, an id used twice, a call to something the stage does not have. An act is written still first: `html.ff-live` is there from the first paint when scripts run and motion is welcome, and what only the moving act needs begins with it. `build` joins them in the order of the score. It does not write over a file you have worked on since, or over one of the project's own. A page can be its own shell: when it is joined again, the acts in it are replaced and what stands round them stays.

**One stage.** `assets/stage/ff-stage.js` owns the clock, the scroll, the one WebGL canvas, reduced motion and visibility. An act registers and is told when it is on screen. If an act fails to start, the others go on and its still version stands.

## 9. One hand finishes the page

From here there is one hand, yours. Parts made well by several people do not make one page. Work in the joined page, or in the acts and join them again with `--force`: one of the two, because joining writes over the page.

1. **One finish.** One element with `data-finish` holds the grain, the grade and the light of the page. Take out whatever the acts brought.
2. **One motion.** Two or three curves and the durations they go with. Give every tween one of them.
3. **One type.** The sizes that are left after merging the ones a reader could not tell apart.
4. **Every seam.** `seams.mjs <url>` puts the end, the middle and the start side by side at both widths. Look at one row at a time and write in `.ff/integration.json` what you see. "Fine" is not something you see.
5. **Every length.** An act past its cap or half as long again as planned, and any stretch of a screen and a half in which nothing changes, is cut, not filled.
6. **Take something out.** Go through [taste.md](taste.md) §13 and remove at least one thing that works. Name it in `removed`; the check looks whether it was on the joined page and is gone now.

`seams.mjs finish` holds all of it to the page as it stands. Then the taste review compares this round with the last one.

## 10. When something does not pass

- A round that does not pass is followed by a **change to the page**, never to the marks. The tool wants a new film or new boards before it opens the next round.
- Each round has a new juror. Nobody judges twice.
- After **three rounds** without a pass the tools stop. Show the user the film or the boards, the marks and what the jurors named. The user says to go on (`--more "<their words>"`) or to accept it as it is (`--accept "<their words>"`). An accepted failure stays a failure in the gate, the jury and the report.
- Go back a step when the same thing is named twice: an unclear act is a problem of the score, not of its colour.

## 11. Numbers

| Number | Where it comes from |
|---|---|
| Screens by role: open 2.5, explain 2, prove 2, decide, act and close 1.5, signature 4 | Defaults, set after an act of the first scored build ran 6.8 screens with empty stretches. Attention falls with depth: three quarters of the viewing time is in the first two screens (Nielsen Norman Group, 2018, ordinary pages) |
| The scroll is held for at most 3 screens | Default. Long takeovers disorient people, and short ones are forgiven (Nielsen Norman Group, 2023) |
| The whole page: quiet 10, composed 13, expressive 16, radical 18 screens | Defaults |
| 20 of 30 for a score, 18 of 25 for the spike and the storyboard, nothing marked 1 | Defaults. They are bars of this method, not of any award |
| Three rounds | Default |
| Small responses on the page: 12, 16, 20, 20 by register. Heavy techniques: 0, 1, 2, 3 | Defaults |
| A stretch of 1.5 screens with nothing in it | Default |

What was read, and what it does and does not show, is in `research/FLOW_RESEARCH.md` in the project's repository.

## 12. Recipes

Each technique names the kit parts that come nearest. Where none does the beat, write it under the kit's contract ([kit.md](kit.md) §11).

- **Two states in one place** (`fluid-reveal`, `twin-scene`). Draw both states in one full-screen pass, as two pictures or two renders. A small ping-pong pair holds a field; the pointer writes into it; it decays by `Math.pow(d, dt * 60)`, so that 60 and 120 Hz feel alike. Mix by the field, warp the edge and only the edge. On touch a hold grows the opening at the finger. A button does it for the keyboard. The inside has to be worth looking for.
- **A match cut on the web.** Both shapes at the same place and size for one frame. Set the arriving one from `stage.shared`, not from a number in the styles, or it misses at every other width.
- **Zoom through.** Scale the hole and not the page: a `clip-path` or a mask that grows from the element's own box. The next act is already behind it.
- **A camera that is also the seam.** One path for the whole page with a named point for each act. Between points it eases; at a point it rests, so that the words can be read.
- **Turned, extruded and drawn objects** need no modeller: lathe geometry for anything thrown or turned, extruded outlines for marks, tubes along a curve for cables and routes. Their material is still scanned (§5).
- **Type that becomes the object.** Move whole letters and not points of their outlines. Swap for the object when the letter is larger than the screen.
- **Rest.** A quiet act is one sentence and room. It is composed as carefully as the loud one, and it is where the next one gets its loudness.
