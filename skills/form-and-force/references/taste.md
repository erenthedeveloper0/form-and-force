# Taste

Taste is the judgement that decides what to leave out, where to spend, when to hold back, when a frame is finished, and whether this round is better than the last. It is a filter against one committed idea. It is not a look, and this file does not describe one.

A model has no reason to trust its own eye, so nothing here asks it to. The decisions are written down before anything is drawn (§1). Each part of the page has tests that somebody else could run and get the same answer (§2 to §13). Fresh jurors whose eye was checked compare rounds side by side (§14).

**Read** §1 before the first sketch, §2 to §13 while the language is derived and again before each review, §14 when a round is ready to be judged.

**Numbers.** A number with a source is marked with it (§17). A number marked *default* was set by hand for this skill, because no source with a measurement was found. A test with neither mark is this project's own judgement: §9, §10 and §12 are almost all that. Every number is a trigger: it asks a question, and a written reason from the subject answers it (§16). None of them is a ban.

## Contents

1. The taste brief
2. Restraint and spectacle
3. Type
4. Colour
5. Composition
6. Pacing
7. Motion
8. Material and light
9. Imagery
10. Words
11. Detail and finish
12. Fluency
13. When a page is finished
14. Judging a round
15. Borrowed relationships
16. What is measured, and how to answer it
17. Sources

## 1. The taste brief

`.ff/taste.json`, written after the critic has ranked the treatments and before any sketch. `start.mjs check-proposal` writes the empty file and gives no sketch until it holds. `node taste.mjs show` prints it on one page. Every builder and every juror reads that page.

| Part | What to write | What is refused |
|---|---|---|
| `idea` | The one idea every section serves, in one sentence, with its fact | A sentence that still makes sense with a rival's name on it. Praise ("premium", "immersive") |
| `always`, `never` | Three things the site does on every screen, and three good things it gives up | Lines nobody could check. Two of three stand on a fact |
| `spend`, `hold` | One to three places that get the time, the size or the weight. Two or more that stay plain, and what that protects | Spending on a section that is not loud. A loud section with nothing spent on it |
| `cliche` | Three things every site of this trade shows, what is shown instead, **the second cliché** (what a designer makes who avoids the first), and how this site is not that either | An "instead" that is the second cliché in other words |
| `decisions` | Type, colour, motion, material: the choice, the reason, its fact, and the good alternative that lost | A decision with nothing turned down. It was a default |
| `voice` | Who speaks, to whom, in which person. Three pairs: a line never printed, and the same thing as this site says it. Words it uses, words it never uses, the longest sentence | Lines anyone could say |
| `ledger` | One row for each section: its one job, the **one** thing that leads it, how loud it is, how many words, and what was left out | Two leading things. Three sections of one loudness in a row. A page that never rests |
| `borrows` | None to three moves from the library, each earned by a kind of fact (§15) | A site's name. A move no fact earns |
| `rival` | The closest competitor, and the line of this brief it could not sign | |

**How to write it well.** Write the `never` list first. Things you were not tempted by do not belong on it: "never use lorem ipsum" gives up nothing, "never show a finished pot while the kiln still glows" gives up the obvious picture. Then the ledger, because a page is decided by what each section is allowed to be. Then the spending, which follows the ledger.

**The second cliché.** A banned look is replaced by its neighbour. Purple gradients went, and cream with a serif came; glass cards went, and hairline grids came. Name the neighbour, or you will build it (A1, A2).

**If it repeats.** The history keeps what each project decided, as names: face, ground, hue, strategy, motion, material, pacing, arc, signature verb. A brief that shares more than half of them with a recent project is sent back once. Change most of them, or say in `justified.repeats` which fact asks for the same again.

*Worked example, one row and one pair:* a ceramics studio, whose fact is that pots cannot be seen at full heat.

> `open` · loud · 14 words · leads: the glow · job: make the visitor look for something they cannot see yet · left out: the menu, until the page has cooled.
> Never "Discover our handcrafted collection". Instead "There are eleven pots in front of you."

## 2. Restraint and spectacle

**Principle.** Restraint is the default, and spectacle is earned by the subject. A site has one signature. What surrounds it is quiet so that it can be heard.

**Tests**
1. *Take it away.* Remove each element in turn. If nothing is lost, it stays out. More of a studio's time goes on this than on adding (S1).
2. *One sentence.* Ask somebody what they remember. If they name two things, one of them is competing.
3. *Earned.* Say what the largest effect shows that a still picture could not. If the answer is "energy" or "depth", it was not earned.
4. *Loud sections:* one at quiet, two at composed, three at expressive and radical (*default*). Quiet ones: at least half, 40%, 30% and 20% (*default*).

**Usual fault:** the budget is spread, so every section has a little motion, a little texture and a little type play. **Instead:** take the effort of three sections and put it into one. Then make the two beside it plainer than feels safe.

**The other fault:** restraint as an alibi. A page with nothing on it is not restrained, it is empty. Restraint needs something it is holding back for.

## 3. Type

Choosing faces and building the system: [typography.md](typography.md). Here: whether it is any good.

**Principle.** Type is most of what anyone sees. Two or three sizes, used with conviction, do more than eight used politely.

**Tests**
1. *Scale.* The largest type is at least 2.6 times the body on a wide screen, unless the register is quiet (*default*). At most three sizes in one view (C5); the measure asks from six on (*default*).
2. *Measure.* 45 to 75 characters a line, 66 is ideal; over 80 is a trigger (C1, C2).
3. *Leading.* Body 1.3 to 1.6. Longer lines need more, and so does light text on dark. Display 0.9 to 1.15: large lines set loose fall apart (C1; the display value is a *default*).
4. *Capitals.* Small capitals are spaced 5 to 12% (C1). Large display is tightened a little, never small text.
5. *Read it at arm's length.* Headline, then the next thing, then the action. If the order is not that, the weights are wrong, not the words.

**Usual fault:** sizes in even steps (16, 20, 24, 32, 40), each a little bigger, none of them leading. **Instead:** remove the middle. Set the headline from the width it should fill, set the rest at the reading size, and let the gap between them carry the hierarchy.

## 4. Colour

Strategies and proportions: [colour-and-imagery.md](colour-and-imagery.md).

**Principle.** A colour is right because of where it stands and what it does there. One colour with one job is stronger than five with none.

**Tests**
1. *One job.* Say what the accent means on this page: the way forward, the late boat, the hot thing. If it means "accent", take it off everything and put it back once.
2. *Share.* Up to five places a screen and 12% of the area, unless the strategy is colour that covers the page (*default*).
3. *Beside its neighbours.* Judge a colour next to the ones it touches, never in a swatch (C8). Greys lean towards the ground's hue. Pure black and pure white belong to nobody.
4. *Contrast.* The floor holds every text at WCAG AA. For reading text aim higher: APCA Lc 75, and 90 where people read for long (C7).
5. *In grey.* Take a grey copy of the page. The order of attention must survive without hue.

**Usual fault:** the accent is on the button, the link, the eyebrow, the icon, the underline and the chart. Nothing is accented. **Instead:** keep it for the one thing the visitor came to find, and make the button dark.

## 5. Composition

**Principle.** Each screen has one thing that leads. The rest is ordered by what the visitor needs next.

**Tests**
1. *The blur.* Blur the screen by 5 to 10 px (C5). One shape should lead. If two shapes tie, one of them shrinks.
2. *By how much.* The leading thing takes at least half again the mass of the next (*default*). A tie of three equal cards is a decision nobody made.
3. *Nearness.* The space inside a group is smaller than the space around it, always. Nearness groups more strongly than boxes, lines or colour (C6). When the spacing is right, most boxes can go.
4. *Crop.* An object shown whole in the middle is a catalogue picture. Move closer until something is cut off, and see whether the screen gets a scale.
5. *Emptiness has an owner.* Every large empty area is next to the thing it is for. Space spread evenly is padding.
6. *On a phone* it is composed again, not stacked: another crop, another order, another leading thing if that is what fits.

**Usual fault:** centred heading, centred line, two buttons, three cards. **Instead:** decide what leads, put it off the middle at a size that costs something, and hang the rest from its edge.

## 6. Pacing

**Principle.** A page is watched in time. Loud needs quiet before it, and a rest is something you make. It is not what is left over.

**Tests**
1. *Squint at the whole page.* On the contact sheet, neighbouring screens should differ in scale, density or ground. If you cannot tell screen 4 from screen 6, one of them goes.
2. *Loudness* follows the ledger. Never three sections of one level in a row.
3. *The peak* is where the idea is fullest, and the last screen is the second most remembered. Neither is the pricing table.
4. *Length.* A section is as long as its one job. A screen and a half in which nothing changes is a hole (*default*; `seams.mjs` looks for it).

**Usual fault:** eight sections of the same height, each with an eyebrow, a heading, a paragraph and a row. **Instead:** join two, cut one, and give the room to the section the page is remembered for.

How the acts are ordered, and how one hands over to the next: [flow.md](flow.md).


## 7. Motion

**Principle.** A site moves as one character. Motion explains where something came from, what it is made of or what just changed. Most things do not need to move (T8).

**Tests**
1. *Name it.* One line for how everything here moves: its weight, its speed, whether it overshoots. Then every move is held to it.
2. *Timing.* Interface answers in 100 to 160 ms and finishes under 300. Leaving is faster than arriving. Large moves may take 500 to 900 (C10; the last is a *default*).
3. *Curve.* Arrivals decelerate. Nothing on the page uses the browser's plain `ease`, and nothing but a loop or a scrub is linear.
4. *Order.* The leading thing comes first and is still before the others arrive. Stagger 30 to 80 ms (C10). A whole screen fading in together says nothing leads.
5. *From somewhere.* Nothing grows from zero or appears out of nowhere. It starts at 0.9 or more, or it comes from the thing that caused it (C10).
6. *Turn it off.* With reduced motion the page is complete and still composed.

**Usual fault:** everything rises 20 px and fades in as it enters. **Instead:** most of the page is simply there. One thing in each section moves, in a way only this subject moves.

## 8. Material and light

**Principle.** A page is one place, with one light. What is drawn, filmed, modelled and set in type shares a finish, so that nothing looks pasted in (S8, S9).

**Tests**
1. *One light.* Every shadow falls the same way, with one ratio between its offsets, in two or three layers, tinted with the ground (C9). Black at 30% is a smudge.
2. *Look at an edge.* Real things have a lit edge, a contact shadow and a surface that is not even. If a shape has none of the three, it is a diagram, which can be right, but then it is drawn as one.
3. *Made of something.* Say what each loud thing is made of and where the material came from: drawn, modelled, scanned, photographed. A shader with noise on it is not a material.
4. *Order of work in 3D.* Environment light, tone mapping, colour space and roughness come before any effect (C14).
5. *Twice low, change the source.* When jurors mark material 2 or less twice, stop adjusting the shader. Use a scan, a photograph or a model (§14).

**Usual fault:** glows, gradients and particles standing in for a thing. **Instead:** get the thing. Free scans, light maps and models are one command away: `node assets.mjs material search "wet slate"`.

## 9. Imagery

Sources and licences: [imagery-sourcing.md](imagery-sourcing.md).

**Principle.** A picture is there because it shows something the words cannot. One picture with a point of view is worth more than nine that fill boxes.

**Tests**
1. *Caption it without the brand.* If the caption is "people working together", the picture says nothing.
2. *One photographer.* Same distance, same light, same kind of moment. If a set was gathered from five places, one treatment has to make it a set, or it goes.
3. *The crop is a decision.* Say what was cut off and why.
4. *A third look.* After the first two seconds there is still something to find.

**Usual fault:** a photograph of the category (a handshake, a laptop, a latte). **Instead:** the object, the hand, the mark on the wall that only this place has. If it does not exist, draw it, or say it in words. Do not illustrate it with somebody else's.

## 10. Words

**Principle.** The copy is part of the design. It is specific or it is decoration.

**Tests**
1. *Budget.* Loud sections hold 35 words, middle ones 80, quiet ones 120 (*default*). The ledger may give a section more, with a reason.
2. *Swap the name.* Put the rival's name on the line. If it still works, write the fact instead.
3. *A noun or a number* in every headline. "The door opens at seven" carries more than "Fresh every morning".
4. *Say it aloud.* Nobody says "elevate", "seamless" or "discover the difference". The voice card says who is talking.
5. *Buttons say what happens:* "Keep me a loaf", not "Learn more". The same action has the same words everywhere.
6. *Nothing is explained twice.* When the picture says it, the caption adds something else.

**Usual fault:** headline, then a sentence that says the headline again with adjectives. **Instead:** cut the second sentence, or give it the number.

## 11. Detail and finish

**Principle.** Details are what a visitor cannot name and does notice.

| Look at | It is right when |
|---|---|
| Quotes, dashes, ellipses | They are typographic: ’ “ ” – … (C1) |
| Headlines | No last line of one word (`text-wrap: balance`) |
| Numbers that are compared | Tabular, aligned right, with the same decimals (C12) |
| Rounded corners inside rounded corners | The inner radius is the outer one less the gap (C12) |
| Optical centre | Icons beside text, and triangles in circles, are moved until they look centred |
| Pressed, focused, selected, empty, failed, loading | Each was designed. Focus is 2 px, 3:1 against what is round it (C13) |
| The edge of the page | Title, description, icon, sharing picture, selection colour, the not-found page |
| `transition` | Names its properties. Never `all` (C12) |

**Usual fault:** finish is left for the end, and there is no end. **Instead:** one pass that looks for nothing else, with the page at 200%.

## 12. Fluency

**Principle.** Taste also shows in what is *not* explained: the page knows what its visitors know.

**Tests**
1. *Shown to someone from the trade,* it has no word, tool or gesture they would correct.
2. *The reference is digested.* What was borrowed is a relationship (§15). Nobody can name the site it came from.
3. *It belongs to now by choice.* If a device is in fashion, say what it does here that an older one could not. If that is hard, use the older one.
4. *No quotation marks.* Irony, brutalism, retro and "swiss" are postures unless the subject has them already.

**Usual fault:** a page that has seen many award sites and shows it. **Instead:** a page that has seen its subject.

## 13. When a page is finished

It is finished when **all** of these are true, and not when the time is up:

1. Every section does its one job, and the ledger still describes the page.
2. The last round removed something, and nobody can name the next thing to remove.
3. The measures are clear, or answered with reasons (§16).
4. Three jurors passed it, or three rounds are spent and the user was shown where it stands.
5. The builder's guess of the marks was close. If it was far off, the builder does not see yet what is wrong.

It is **not** finished because everything works, because the list is ticked, or because it is better than it was. A page can also be *over*finished: when a round makes it smoother and less itself, the round before was better, and the loop keeps that one.

## 14. Judging a round

The builder never marks its own taste. `review.mjs` runs the round, with three fresh contexts that did not build and do not see each other.

| Lens | Marks five things from 1 to 5 |
|---|---|
| Art director (`art`) | idea · dominance · restraint · material · pacing |
| Type and colour director (`type`) | scale · setting · colour · words · finish |
| Motion and interaction director (`motion`) | character · response · handoffs · signature · calm |

**What the marks mean.** 1 a fault anyone sees · 2 works, and any agent would have made it · 3 decided, with something still loose · 4 a studio would sign it · 5 I would show this to a colleague as the example. Most good work is 3 and 4. A lens passes at 18 of 25 with no mark under 3 (*default*).

**The order**
1. `review.mjs predict` The builder writes down the marks it expects from each lens, and what this round took away. The file is sealed.
2. `review.mjs open` Each juror gets a pack: the taste brief on a page, the calibration pairs, and the pictures and strips of this round and of the best one so far, as X and Y, in an order that differs between jurors.
3. *Calibrate.* Before the page, each juror answers six pairs from `assets/pairs/`. A pair shows one subject with a fault and with its repair, and one of the six has no difference. Five right of six, or the marks are set aside and a new juror is asked.
4. *Compare, then mark both.* X or Y, for each of the five things, before any number. Then X and Y are marked alike: one page alone would be the new one, and the choice no longer blind. The marks the best round gets again are the ones to compare with. A model judge is steadier when it compares, and prefers what came first (J2 to J6).
5. *The largest thing first.* One finding is named the biggest. The next round starts there, not with the easy ones.
6. `review.mjs close` checks the answers, lifts the seal, and says PASS, AGAIN or STOP.

**Where no fresh context can be started,** the user is the best juror. If you look cold yourself, write `"who": "self-cold"`. High marks then say STOP and not PASS, because nobody passes their own page: the user sees it and decides. A juror who answered everything and saw the pairs is never replaced for marking low.

**Taste only goes up.** A round replaces the best one only when two of three jurors chose it without knowing which it was. Otherwise the best one stays, and `review.mjs restore` brings its source back. **Each round removes something,** by name, and the check looks for it in the source. **After three rounds without a pass it stops** and the user sees the best round, the marks and the open findings. Another round on the same idea is then the user's decision.

**A juror that writes "feels premium"** has said nothing. A finding points at a file and a place, says what is seen there, why it is wrong on this page, and the smallest change that would show whether the juror is right.

## 15. Borrowed relationships

`node taste.mjs moves` prints 24 moves taken from the sites this project has studied: what the relationship is, which kind of fact earns it, what it costs, and how it goes wrong. `--fact F3` shows only those which that fact can earn.

They are relationships in words. There is no layout, colour, line or name of a site among them, and nothing is dealt. Take none, or up to three. For each, write the relationship again in the subject's own terms, and say what is different here. If you can still picture the page it came from, you have borrowed the wrong thing.

## 16. What is measured, and how to answer it

`audit_page.mjs` measures the page at every width. `node taste.mjs measure` holds the result against `scripts/measures.json` and prints what is open. The gate asks for the same.

| Part | Triggers |
|---|---|
| Composition | nothing leads · headings float between two groups |
| Type | flat scale · more than five sizes on one screen · lines too long or too short · body too tight or too loose · loose display · tight capitals |
| Colour | the accent is everywhere · the accent floods |
| Words | more words than the ledger gave |
| Motion | slow controls · `transition: all` · more than four curves · the browser's own `ease` |
| Material | light from two sides · black shadows |
| Detail | corners that do not nest · a last word alone · typewriter marks · typed dots · loose figures · the page's edge unfinished |

Fix it, or answer it in the taste brief:

```json
"justified": { "long-lines": { "because": "The log is read across, hour by hour, as the paper one is", "fact": "F6" } }
```

The reason has to stand on a fact. "It looks better" is not an answer, and neither is "the user will like it". A trigger that was answered is shown to the jurors, who may disagree.

Curves are read from the stylesheets. One that a script sets (GSAP, the Web Animations API) is not counted here: the motion juror sees it on film.

**What a clear list means:** that these faults are absent. It does not mean that the page is good. That is what §14 is for.

## 17. Sources

Read on 2026-12-21, with what each does and does not show, in `research/TASTE_RESEARCH.md` in the project's repository.

- **T8** Emil Kowalski, *Good vs. great animations*. **S1** Immersive Garden, case study of its own site. **S8** KODE Immersive, case study. **S9** Robin Navas, *Crafting nature beyond technology*.
- **C1** Matthew Butterick, *Practical Typography*. **C2** Robert Bringhurst, applied to the web by Richard Rutter. **C5** Nielsen Norman Group, *Visual hierarchy*. **C6** Nielsen Norman Group, *Proximity*. **C7** APCA. **C8** Josef Albers, *Interaction of Color*; Evil Martians on OKLCH. **C9** Josh Comeau, *Designing shadows*. **C10** Nielsen Norman Group and Material on duration; Emil Kowalski's animation standards. **C12** Vercel's design guidelines; Jakub Krehel on details. **C13** WCAG 2.2, focus appearance. **C14** Three.js Journey, realistic render.
- **J2 to J6** UI-Bench; a model as a judge of interfaces; DesignPref; self-preference in model judges; MT-Bench. **A1, A2** Anthropic on frontend design through skills; yage.ai on the second-order trap.
- The Taste Skill (Leonxlnx, MIT) was read at a pinned commit. Pairs of crude and finished work as a check on judgement, a positive move beside each habit, and the biggest issue first are its mechanisms, written here again in this project's own words and code.
