# Taste and flow

The plan for the second half of 0.5.1, built on `release/0.5.1-taste-and-flow`. The evidence behind it is in [TASTE_RESEARCH.md](../../research/TASTE_RESEARCH.md) and [FLOW_RESEARCH.md](../../research/FLOW_RESEARCH.md).

## What the two words mean here

**Taste** is the judgement that leaves things out. For this plugin it is not a look and not a list of bans. It is one page of written commitments, made after the ideas are judged and before anything is drawn, that says which idea every section serves, where the page spends and where it holds back, and what it will never do. The rest of the work is measured against that page, by people or fresh contexts who did not build it and whose eye was checked first.

**Flow** is how the page is composed as one piece. It is a score: acts in an order, each with a job, a loudness and a length, one signature that comes back changed, one thread that crosses the page, and a designed hand-off between every pair. It exists so that a page can be built by many hands and still read as one, and so that the best moment is chosen from several and proven alone before a page is built around it.

Taste comes first. The brief says how much each section may spend, and a score that spends more is refused.

## Gaps in 0.5.1

| # | Gap | Seen in |
|---|---|---|
| 1 | Nothing states what the site will leave out. Restraint was a word in the references and a "kept plain" line in the treatment | `concept.md`, both examples |
| 2 | One juror, never checked, marks everything once. A model's mark cannot be told from a good eye or a kind one | `jury.md`; J3 to J6 in the research |
| 3 | Nothing compares a round with the round before. A change that made the page worse was kept | VisionPilot and clinic, both REWORK with rounds left |
| 4 | Craft numbers lived in prose. The audit measured type and motion, and nothing measured dominance, grouping, accent, words or the small details | `design_facts.mjs` |
| 5 | The history remembered faces, hues and structure, not the decisions of taste | `history.mjs` |
| 6 | Nobody composed the page. The treatment had a journey, but no lengths, no hand-offs, no thread and no return | `examples/visionpilot`: four of ten screens on one movement |
| 7 | One idea for the signature was built once, at full cost, before anyone saw it move | The first flow run: 13, 14, 13 and 15 of 25 |
| 8 | Material came from code only. The asset route knew photographs and generated stills | The same run: material marked 2 four times |
| 9 | Work could be split, but the builders had no shared rules, and nobody looked at the seams | The same run: 6.8 screens in one act, joined by hand |

## What is built

### Taste

| # | Mechanism | Where | Answers |
|---|---|---|---|
| T1 | **The taste brief.** `.ff/taste.json`: the idea, three always, three never, where it spends and holds, the sector's cliché and the one after it, four decisions with facts, a voice card, a ledger of sections with one job and one dominant element each. The brand's name is crossed out and the lines are read again: what a rival could sign is refused. The empty sketches are written only when it passes | `taste.mjs`, `start.mjs` | Gap 1 |
| T2 | **The taste reference.** Twelve parts: principle, tests, the usual fault with its repair, sources. Loaded for every real site | `references/taste.md`, `routes.json` | Gaps 1, 4 |
| T3 | **Studied moves.** 24 relationships in words, each with the kinds of fact that earn it and its cost. No layout and no names | `moves.json`, `taste.mjs moves` | Gap 1 |
| T4 | **Jurors with a checked eye.** Three lenses. Each juror first sorts six pairs, one of them with no difference. Under five of six, their marks are set aside | `jurors.mjs`, `review.mjs`, `assets/pairs/` | Gap 2 |
| T5 | **The champion loop.** The builder's prediction and the thing removed are sealed before the pack opens. The round is compared blind with the best so far, sides swapped between jurors, and replaces it only on two of three votes from both sides. The source of the best round is kept and can be put back. Three rounds, then the user decides | `review.mjs` | Gap 3 |
| T6 | **Taste measures.** Dominance, grouping, accent, words, measure, leading, curves and small details, read from the rendered page. Every value says whether it has a source or is a default. All are triggers that `justified` answers | `taste_facts.mjs`, `measures.json`, `taste.mjs measure` | Gap 4 |
| T7 | **Remembered decisions.** Each choice leaves face class, ground, hue, strategy, material, motion, arc and signature. A run that repeats more than half of a recent one is flagged and needs a reason | `history.mjs`, `taste.mjs` | Gap 5 |

### Flow

| # | Mechanism | Where | Answers |
|---|---|---|---|
| F1 | **Arcs.** Twelve page shapes, each with a rule a score can be checked against. Three are dealt, from three families, away from the last runs | `arcs.json`, `flow.mjs arcs` | Gap 6 |
| F2 | **The score.** Acts with role, loudness, length and cap, technique and fact, hand-off, small responses, phone and reduced versions, material. One signature that returns, one thread. Held to the taste brief's ledger, spending and pacing | `flow.mjs check` | Gap 6 |
| F3 | **Three scores and a cold choice.** Different arcs, different verbs, different facts. A fresh critic reads them without names, beside the stock page and the recent runs | `flow.mjs score-brief`, `choose` | Gap 6 |
| F4 | **Three signature films and a blind pick**, by calibrated jurors, each with its own order | `review.mjs pick` | Gap 7 |
| F5 | **The spike.** The picked signature alone at full finish, with a strip. 18 of 25 and no mark of 1. Material at 2 or less twice means that the next try needs another source | `flow.mjs spike` | Gaps 7, 8 |
| F6 | **The storyboard.** One frame for every act and every seam, at 1440 and 390, reviewed cold | `storyboard.mjs` | Gap 6 |
| F7 | **Hand-offs.** Twenty ways in six groups | `techniques.json` | Gap 6 |
| F8 | **The hand-off folder.** A contract written from the stage's code, the taste brief and voice card, the builder's own ledger rows, frames of its acts and both seams, and one page of rules | `flow.mjs handoff`, `ff-stage.js`, `builder-rules.md` | Gap 9 |
| F9 | **Assembly and one finishing hand.** Acts are checked and joined by a tool. The built page's lengths and seams are measured and laid side by side, and the integration record says what the one finish, one motion and one type system are and what was removed | `assemble.mjs`, `seams.mjs` | Gap 9 |
| F10 | **Material.** Every loud act names its source, origin and licence. CC0 textures, light and models from Poly Haven and ambientCG, with checksums where the library gives them, and a credit line for each | `assets.mjs material` | Gap 8 |
| F11 | **Gate and jury.** Each stage is a check. The jury also marks five things on production, and shows the taste review beside its ten dimensions | `gate.mjs`, `jury_score.mjs` | All |

### By size

| Scope | What applies |
|---|---|
| S | The taste reference's part for the thing fixed |
| M | The taste reference and the measures. No score |
| L, XL | Everything |

## Considered and rejected

| Idea | Why not |
|---|---|
| Dealing looks (layouts, palettes, faces) as Taste Skill does | It works, and it makes a house style. Its own field notes say so |
| A corpus of screenshots for jurors to compare with | No licence to ship them, and a page would drift toward what is in the set |
| A single taste score | Reads as a fact and would be raised by whoever wants to finish. Each lens passes on its own |
| Bans | Two sources and our own runs show a model moving to the next default. Every rule asks for what is done instead |
| Turning the marks into a trained preference model | Paid, needs a panel, and people agree poorly (J4) |
| A juror who sees both orders of the same pair | It notices. Orders are swapped between jurors |
| Locking the answers of the calibration pairs away | Not possible on the user's own machine. They are stored as salted digests, so they cannot be read by accident, and the documents say that they can be found on purpose |
| Forcing WebGL on every loud act | Material is what was missing, not a technology |
| A runtime with its own animation engine | GSAP, ScrollTrigger and Lenis already do this. The stage only shares them |
| Stopping a build after three failed reviews | The user may be content. The plugin stops asking for more rounds and shows them |

## How we will know

| Claim | Evidence that would support it | Now |
|---|---|---|
| The checks do what they say | Each has a case that passes and the smallest change that fails | Tests |
| The measures find crude faults | They fire on the crude half of the calibration pairs and stay quiet on the finished half | Tests. The pairs were written by the same author |
| A builder is a poor judge of its own work | The gap between prediction and marks, over many runs | Recorded from now on. One run so far |
| A page made this way is better | A blind study against the same model with a strong prompt, and against 0.5.1 without these stages | **Not done.** First item for the next release |

## The trial

One build, on the brief of the committed example: "Make me a website for VisionPilot.", with nothing else. It went through every stage, in a folder outside this repository, and it is not committed. It is **one reading**: one brief, one model, and jurors that are the same model in fresh contexts. It says that the pipeline can be walked from end to end and what broke on the way. It does not say that pages made this way are better.

**The taste brief.** *Between Vision and Pilot lies the road a car covers in the second before it brakes, and every section of the page takes some of that road away until the name closes.*

| | |
|---|---|
| Always | The two halves of the name at the two ends of one stretch of road, with the true metres between them · orange for the person on the road and nothing else · every distance on a screen at one scale, written beside it |
| Never | Show the car, the camera or anybody at a wheel · put a label on the person · claim a reaction time for VisionPilot, because nobody has given one |
| Spends on | The first screen, one pixel as a block of orange snow, and the brake test, in which the visitor is the product |
| Holds back | In the arithmetic after the test, and at the close, where nothing stands beside the name |
| Made with | Hedvig Letters Serif and Hanken Grotesk; snow, asphalt and one orange; movement that is pressed and never bounces; one CC0 photograph and one CC0 scan of snow |

**Stage by stage**

| Stage | Result |
|---|---|
| Concepts | Round 1: 62, 51 and 54, none passed. Round 2: 80, 68 and 54 |
| Three scores, one cold reader | Rondo 18, zoom in 17, **two worlds 25** of 30 |
| Three films of the signature, three jurors, blind | All three put the same one first. The builder had expected another |
| The spike | Passed in its first round, 19 of 25, material 4. The first flow run failed four rounds with 13, 14, 13 and 15, and material 2 each time |
| The storyboard | Passed, 18 of 25 |
| Builders | One act from the spike, four acts from three builders. One act in two versions, picked blind by one juror |
| Joined | Five acts kept the contract. 9 screens at 1440 and 8.7 at 390, every act within its length |

**The rounds.** A lens passes at 18 of 25 with nothing under 3.

| Round | Art | Type | Motion | Guessed by the builder | Result |
|---|---|---|---|---|---|
| 1 | 15 | 16 | 17 | 19, 17, 19 | Not passed: pacing 2, finish 1 |
| 2 | 17 | 18 | 18 | 18, 18, 19 | Not passed, one mark short. Three of three kept it over round 1 |
| 3 | 16 | 18 | 19 | 18, 19, 19 | **Stopped without a pass.** Finish 2 from the type juror. Three of three kept it over round 2, which the same eyes marked 16, 17 and 17 |

So the best round is the third, and **it did not pass**: the art director gave 16 where 18 is needed. The rule says to stop there and to show the user, so there was no fourth round.

**The last juror.** One more fresh context, which had seen none of this, judged the page for the finish gate: **79 of 100, REWORK**. 86 ships. The idea got 12 of 14, movement 11 of 14, originality 3.5 of 4; composition 9 of 12, typography 4.5 of 6 and technical finish 5.5 of 8. One finding was about the system and not a detail, and that alone holds a page back: on the first screen the orange block takes the whole first look, and the name beside it nearly disappears. The gate is still open for this reason, as it should be.

**What the jurors named most.** The two peaks are the block that turns out to be somebody's jacket, and the road that opens under the name. The faults are of finish: a grey bar that ends the brake test askew and says nothing, a screen after 0 km/h with little on it but four buttons, a dark panel beside three passages that were meant to be quiet, the name cut at both edges on a phone.

**Beside the committed example.** [`examples/visionpilot`](../../examples/visionpilot/README.md) was built from the same sentence by the concept engine alone, and its juror gave 78.5, also REWORK. The totals are the same. One juror each cannot show a difference of half a point or of five, and nobody has laid the two pages side by side blind. What can be said is narrower: this page got its material past the first jurors, which the first flow run never did, no act ran past its length, and the final juror marked its idea highest and its finish lowest.

**The builder's guesses.** Too high for art in every round, by 4, 1 and 2, and never too low for any lens. That is one builder and one page.

**What does not count fully.** In rounds 1 and 2 the page plan showed a wrong first screen at desktop widths, a fault of the audit that was found before round 3. In round 2 the names of the pictures told the jurors which round was the new one. Both were repaired, and the pictures of round 2 were taken again from its unchanged source before round 3 was laid beside it. No jurors were asked again about the earlier rounds.

**What it changed in the plugin.** Most repairs in this half came from building something real with it:

- The audit called a caption *never shown* when its turn in a held scene fell between two scroll steps, photographed scenes that were still moving, and called a name unreadable that was cut along an edge.
- A film could not wait for a moment that takes a while, which the strongest moment of this page does.
- A failure in one act took the act beside it down.
- The address of a page stood on its film strips and sheets, and could tell a juror which version was which.
- A builder needed the shared files, the words and a way to run one act alone. The hand-off carries all three now.
