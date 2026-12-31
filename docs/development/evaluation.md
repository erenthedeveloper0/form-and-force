# Evaluation

One question decides whether this project should exist: **does Claude make a better website with Form & Force than without it?** Up to 0.5.3 it was never asked in a fair way. This page says how it is asked now, what came out, what it cost, and what it does not show.

## How it is asked

`tooling/side_by_side.py` builds a one-line brief twice, in two real Claude Code sessions, and has the two pages compared by judges who do not know that a plugin exists.

| | |
|---|---|
| **The brief** | One sentence, as a person types it ([briefs.json](../../evals/side-by-side/briefs.json)), followed by the same note for everybody: there is no material, mark samples as samples, decide everything yourself |
| **The two arms** | The same words, model (Claude Opus 5.6), tools and limits, in an empty folder, without personal settings, MCP servers or other plugins. The only difference is `--plugin-dir` |
| **The pictures** | Every page is photographed by the same `look.mjs`: all its screens at 1440, 834 and 390 px |
| **The judges** | A fresh session of the same model for each vote. It gets the brief and two folders called A and B, opens all six pictures, marks both from 1 to 10 on eleven criteria, says how much each could belong to a thousand other sites, and names the one it would put forward |
| **Two votes** | Each pair is judged twice, the second time with A and B exchanged. A preference that turns with the order counts as a draw |
| **The cost** | Every session's limit is reserved before it starts, under one ceiling |

```bash
python3 tooling/side_by_side.py list                                                             # free
python3 tooling/side_by_side.py build --arm vanilla --brief ai --confirm-paid --ceiling 10       # billed
python3 tooling/side_by_side.py build --arm plugin  --brief ai --confirm-paid --ceiling 10       # billed
python3 tooling/side_by_side.py shoot                                                            # free
python3 tooling/side_by_side.py judge --brief ai --confirm-paid --ceiling 10                     # billed
```

## What came out

On 2026-12-25, with version 0.6.0 as it was being finished, three of the eight briefs were built and judged. **The page made with the skill was put forward on all three, by both judges each time.**

| Brief | Mark without | Mark with | "Could belong to a thousand others" without | with | Votes |
|---|---|---|---|---|---|
| "Build me a portfolio. I'm a creative developer." | 7.9 | 8.5 | 2, 2 | 1, 1 | 2 of 2 |
| "Create a website for my AI company." | 6.6 | 8.3 | 4, 5 | 1, 2 | 2 of 2 |
| "Build me a website for a creative architecture studio." | 7.6 | 8.2 | 4, 4 | 2, 2 | 2 of 2 |

Marks are the mean of the eleven criteria over both votes, out of 10. The second pair of columns runs from 0 (only this subject) to 10. Everything the judges wrote is in [results.json](../../evals/side-by-side/results.json).

| Claude | Claude with Form & Force |
|---|---|
| ![A pink portfolio page with a striped moving picture](../../evals/side-by-side/pictures/developer-alone.webp) | ![A name standing out of a bed of coral pegs](../../evals/side-by-side/pictures/developer-with.webp) |
| ![A yellow page with an email and an order form as flat panels](../../evals/side-by-side/pictures/ai-alone.webp) | ![A sunlit heap of handwritten slips on a green table](../../evals/side-by-side/pictures/ai-with.webp) |
| ![A green page with a model building and a slider for the sun](../../evals/side-by-side/pictures/architecture-alone.webp) | ![A solid yellow building cut open to show its rooms](../../evals/side-by-side/pictures/architecture-with.webp) |

### What made the difference

- **Pictures.** Imagery was marked 2, 5 and 1.5 points higher with the skill, the largest gain on two briefs of three. The pages with it have a world to look at: pegs, paper, plaster. The AI page made without it has no picture at all.
- **One idea that lasts.** The judges' reason was the same each time: with the skill the idea carries the page to its end, without it the idea is spent after the first screens and the page falls back to a grid, a table, or the same device again.
- **Not cleverness.** Twice the judges called the idea of the page made without the skill just as sharp. And not order: on the architecture page, composition and finish were marked one point higher without it.

### What was worse with it

- **Small, timid text beside large pictures**, named on all three pages.
- **Slack stretches** and ragged edges in the architecture page's own renderings, soft-edged patches behind the words of the portfolio, one stock photograph that broke the world of the AI page.
- **Time.** The architecture page took 39 minutes, because the session decided to write its own renderer and waited for its pictures.

What could be said in a sentence went into the skill. The first two pairs were judged before the third was built, so the third had the benefit of their findings. The last changes, on small text, empty stretches and slow renderings, came after the third pair and have not been tested by another.

## What it cost

| | Without | With |
|---|---|---|
| Portfolio | $1.16, 5.9 min | $1.61, 6.9 min |
| AI company | $0.99, 4.6 min | $1.73, 7.9 min |
| Architecture studio | $1.90, 17.4 min | $2.10, 39.3 min |
| Together | $4.05 | $5.44, a third more |

The six votes cost $1.77. One session was lost when the program around it was closed, and its whole limit of $1.30 is booked. In total **$12.57**, under a ceiling of $15 set beforehand. Prices are what Claude Code reported.

## What it does not show

- **Three briefs, one run each.** Another run of the same brief gives another page. Six votes of six is encouraging and proves little.
- **The judges are models**, of the same family that made the pages. They may like what it likes. No person has judged these pairs yet.
- **The judges saw stills**, several screens on one sheet. They could not see movement, feel a control or read the code, and text looks smaller on such a sheet than on a screen.
- **Every brief began in an empty folder**, in English, with no material. Nothing here is about redesigning an existing site, a team's design system, or a page whose content is given.
- **Whoever wrote the skill chose the briefs.** The five that were not built are in the same file, and so are the commands: anybody can continue.
- **Better pictures are not a better business.** Whether visitors understand, stay or buy was not measured.

## 0.9.0 against 0.8.0

On 2026-12-30 the version before and 0.9.0 (`6102e9f`) built the same two briefs, and the pages were judged as above. The briefs were chosen before anything was built: `agency`, which leaves the most room, and `shop`, which needs an offer, proof and a way to buy. **0.8.0 was put forward on both.** The reason for the second was found in the skill's own text and mended, and a third page was built to see whether that helps.

| Brief | Mark 0.8.0 | Mark 0.9.0 | "Could belong to a thousand others" 0.8.0 | 0.9.0 | Votes for 0.9.0 |
|---|---|---|---|---|---|
| `agency` | 8.3 | 7.7 | 1, 1 | 1, 1 | 0 of 2 |
| `agency`, all six pages of 0.9.0 shown | 8.2 | 7.9 | 2, 1 | 1, 1 | 1 of 2, a draw |
| `shop` | 8.0 | 7.0 | 2, 2 | 3, 4 | 0 of 2 |
| `shop`, 0.9.0 corrected | 7.7 | 7.9 | 2, 3 | 1, 1 | 2 of 2 |

Everything the judges wrote is in [results-0.9.0.json](../../evals/side-by-side/results-0.9.0.json).

**What this says, and what it does not.** It does not show that 0.9.0 makes better pages than 0.8.0. As it was first proposed it lost, and after the correction it won once, by little, at the second try of a brief it had already seen. Two builds of the same brief differ as much as these versions do. Nobody compared 0.9.0 with Claude alone.

**What was found:**

- **The safe pick is gone, in both versions.** A laid table whose cloths one pulls away, an agency that folds its page until another sentence is left, a shop one cuts open: no page is the one everybody would get, and the judges say so in the marks for it.
- **An idea was spent after the first screen.** In the shop of 0.9.0 the visitor cuts the page open, and afterwards the cut is only the slant of some edges; in that of 0.8.0, with the same idea, it returns in the name, in the words and at the end. That session had read the first 7,000 characters of `direction.md`. The passage on how far a signature has to reach began at 6,900 in 0.8.0 and at 8,700 in 0.9.0, behind the nine turns. It stands first in its section now, and the turns last in the file. The next session read 9,000 characters, and in its page the cut returns twice. It also had the two faults mended that are named [below](#what-was-compared-for-nothing), so what helped, and whether it was more than luck, cannot be told apart.
- **Both versions thought of the same thing.** Two builds of the shop, and [Eggen](../../examples/README.md) before them, cut the page open. An idea that comes to the model every time is not one that belongs to nobody else.
- **Nobody took anything from the kit**: five pages of five. Two of the three sessions with 0.9.0 asked `kit.mjs for`, one read a part's entry, none looked at one moving, and then they made their own. So nothing was put together from parts, which was the worse of the two fears, and the kit is weighed in words only. The logs say why: the paths of the kit's pictures stood behind some 20,000 characters, and three sessions had cut the answer off before them ([below](#read-in-the-logs)).
- **A page that does not scroll is photographed once.** The tool says so now. The second row was made by going through that page's own menu, one picture for each entry, with the same prompt.
- **Where 0.8.0 was worse:** in its page for the agency a button and the menu stay on the screen and lie over headlines and text. All four votes on that pair name it.

**What it cost:** $14.53 of a ceiling of $15. Five builds between $2.39 and $2.64 and between 12 and 15 minutes, eight votes for $1.86 and one case of the other suite for $0.16. The two versions cost the same. The ceiling left no room for the third brief that was planned (`personal`).

## Since 0.6.0

**Before 0.9.0: not run.** The changes of 0.6.1 (movement, the moment, the new parts, the stronger `look`), of 0.7.0 (a kit of 70 entries where there were 119, a search that can say "nothing", references that begin with what is there), of 0.7.1 (surfaces, whole screens, a walk through the kit before the plan) of 0.7.2 (a kit that is easier to find, joins and details that `look` shows, the question about a reference), of 0.7.3 (what runs through a whole site), and of 0.8.0 (directions that work differently, a signature that is built first) were judged by their maker from pictures and filmstrips, while pages were built by hand: three each for 0.6.1, 0.7.1, 0.7.2, 0.7.3 and 0.8.0, and for 0.9.0 as well ([examples](../../examples/README.md)) and three for 0.7.0 ([decisions](decisions.md#070-less-and-better)). That finds faults. It is not evidence that a one-line prompt gives a better page than before. These commands would say:

```bash
python3 tooling/side_by_side.py build --arm vanilla --brief agency --confirm-paid --ceiling 10                # billed
python3 tooling/side_by_side.py build --arm plugin --tag 0.9.0 --brief agency --confirm-paid --ceiling 10     # billed
python3 tooling/side_by_side.py shoot --brief agency                                                          # free
python3 tooling/side_by_side.py judge --pair vanilla 0.9.0 --brief agency --confirm-paid --ceiling 10         # billed
```

For a version against the one before it, build the second page with `--plugin <a copy of it> --tag <its number>` and judge that pair, as was done [above](#090-against-080). A copy of 0.7.3 says whether sessions choose braver directions by themselves. Since 0.8.0 the judges also write down what somebody would still tell a friend about each page tomorrow; the judgements printed above were made without that question. They see still pictures only. A page that is remembered for what one *does* there is judged by half, so for such a pair somebody should open both. Whether the smaller kit helps is asked by a copy of 0.6.1 in the same way, whether its new parts do by one of 0.7.0, and whether a better search and the joins do by one of 0.7.1. In a session without a person nobody answers the question about a reference, and the skill goes on as after *skip*.

### What was compared for nothing

Everything about 0.9.0 that can be asked without a paid session was asked of 0.8.0 as well, on the same day, on the same machine:

| Asked | 0.8.0 | 0.9.0 |
|---|---|---|
| The 285 wishes of `kit_needs.json` that were there before | | 267 are answered exactly as before. 14 name a place of a page that 0.8.0 did not know (what is offered, who they are, the proof, what to do), and get what stands there. 4 have the word *people* in them, which used to mean a page about a team. No part that was right has left an answer |
| Reading the whole kit once (`kit.mjs look`) | 2,200 words | 3,000 words |
| The core text | 1,933 words | 1,998 words |
| The package | 209 files, 5.0 MB | 235 files, 5.6 MB |

Fourteen requests as people write them, from "make me a portfolio website" to "write a SQL migration", were given to the hook of both versions, and what the sites among them need was asked of the search. The hook answers all fourteen alike, except one that it now hears: "add a testimonials section to src/pages/index.astro". Two wishes missed what was there for them and were mended ([decisions](decisions.md#090-experiments-to-think-further)). That shows what a session would find. What it would make of it, only a session shows.

The balance between what is made and what is there was corrected on 2026-12-30, still for 0.9.0. What could be asked for nothing:

| Asked | Before | After |
|---|---|---|
| 337 older wishes of `kit_needs.json`, by `find` | | All answered as before, entry for entry |
| 26 new directions (a subject, its verb, a feeling), measured once: a fitting entry among the first three | 6 by `find` | 13 by `for` |
| How many entries come first over all 96 directions | | More than 40 different ones, and none for more than one direction in ten |
| The three sites of 0.9.0, asked again | One uses the kit | Two do. All three are still remembered by something that no part does |

The three sessions with 0.9.0 were run after that ([above](#090-against-080)): they go on inventing, and took nothing. Two more things were found by them and mended. `for` did not know that *tides* are a tide and *knives* a knife. And the hook did not hear "Mach mir eine Website", because it knew only the German words for it.

### Read in the logs

On 2026-12-30 the logs of the five sessions were read command by command, and the judges' reasons once more. What was changed for it is in [decisions](decisions.md#what-the-logs-of-those-sessions-showed); all of it came **after** the comparison, so no number on this page speaks for it.

| Counted in five sessions | |
|---|---|
| Were told where the kit's pictures are, before they cut the answer off | 0 |
| Wrote a browser script of their own to try the page | 4 |
| Ran `look.mjs` | 2 |
| Searched the library | 0 |
| Read of `direction.md` | The first 7,000 to 14,000 characters |

What could be asked for nothing after the change:

| Asked | Answer |
|---|---|
| The new question about plain facts, on the five pages of those sessions | It names two screens: the ordering section of the corrected shop, which both its judges had named, and the closing columns of the first shop, which one of two had named. It misses the questions of the shop of 0.8.0, which two judges had named, and asks nothing about the agency's pages, where nobody had complained of it |
| `--use` on four pages of those sessions and on the first three sites of 0.9.0 | Runs on all seven, in 10 to 30 seconds. It found two faults in the three sites, which are mended ([examples](../../examples/0.9.0/README.md)) |
| `kit.mjs for`, two directions, with the picture | 2.2 seconds the first time, 0.25 after that, 0.1 with `--words` |
| The wishes of `kit_needs.json` | All tests of the search pass as before |
| Two new sites for two briefs of this comparison, `ai` and `architecture` | Made by hand with the changed text, by the model that changed it. They show that the text leads somewhere. They are **no** evidence that it does so for others, and were not judged |

### Seen as rows of stamps

On 2026-12-31 thirteen pages were photographed screen by screen at 1440 px and laid out small, in rows: the two sites of 0.8.0 the maintainer likes best and a third, the six of 0.9.0, and four of the unguided pages of the comparison. What was changed for it is in [decisions](decisions.md#what-had-made-it-tame).

The largest type on a screen, from the first to the last, in px. Letters that are drawn on a canvas are not counted, and some of the pages draw theirs, *And Then* among them, so this says something only together with the pictures:

| Page | |
|---|---|
| Eggen, 0.8.0, by hand | 552 to 715 |
| Okay, 0.8.0, by hand | 287, 609, 373, 286, four times 45, 210 |
| `shop` of 0.8.0, unguided | 484, 537, 136, 136, 56, 508, 458 |
| `agency` of 0.8.0, unguided | 202 to 293 |
| One Metre, 0.9.0, by hand | 250 to 393 |
| Torso, Fairly Sure, Sill, Marl Street Baths, 0.9.0, by hand | 16 to 190 |

`look.mjs` compares each screen with the first of its row at 640 points, and asks when four or more in a row differ by less than 22 of 255 on average. That number was set on these thirteen pages, so it describes them and proves nothing about others:

| Asked | Not asked |
|---|---|
| *And Then*, screens 2 to 6; *Fairly Sure*, screens 9 to 13 | The other eleven, among them Okay, Eggen and both pages of 0.8.0 that won |

It misses one that people see: three screens of forging in the shop of 0.9.0. By number they cannot be told from Eggen in the middle of a cut, and a rule that named them would have named Eggen too. *Wumm*, which was made afterwards, is not asked.

**Nothing was compared blind for this.** The text was changed because of what was read and seen, and the next pair will say whether it helps others than its maker.

## Going on

Give new builds of the same brief another `--tag`; nothing is overwritten. If a change to the skill is meant to improve pages, build a pair before and after it. When people judge, take the names off, exchange the sides, and write down each choice before talking about it.

The other paid suite, `evals/`, asks whether the agent behaves, not whether the page is good ([testing](testing.md#3-model-evaluations-paid-opt-in)). Of its thirteen cases one was run on 0.9.0, that the skill stays out of backend work: passed, one run, without a comparison. The other twelve have not been run since 0.6.0.
