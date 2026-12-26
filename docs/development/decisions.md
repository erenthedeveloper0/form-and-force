# Decisions

Why Form & Force is built the way it is since 0.6.0, what was taken out to get there, what [0.6.1](#061-movement-and-the-moment) added, and what [0.7.0](#070-less-and-better) took away again. Everything named here can be found in the history: the last commit before the change is `516ed66`.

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
| **The kit is smaller and comes last** | It holds what is hard to write (81 parts then) and what one would not think of (30 pages to read). Ordinary sections were removed: Claude writes better ones for the case at hand | Speed, when a plain section would have done |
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
| The two examples made with 0.5.1 | [Newer ones](../../examples/README.md) |

What was good in the references (accessibility, performance, responsive layout, component craft, GSAP, creative coding, the atlas) is still there, relinked and shortened.

## 0.6.1: movement, and the moment

0.6.1 set out to make the skill's motion, its kit and its inventiveness much stronger. The proposal behind it asked for a preloader system, a transition system, a motion knowledge base, a signature method, a research engine, a decision engine, a workflow and a larger jury. All of these aims are in the release. Most of the machinery is not, because five versions of machinery had just been removed for making pages worse.

Before anything was built, the skill was followed as an agent would follow it, to see where it fails in practice. The holes were not where the proposal looked for them:

| What was found | What was done |
|---|---|
| A part of the kit could be read about and not seen. Nobody picks a movement from a sentence, so parts were passed over, or taken blind | `kit.mjs look`: the part moving, as rows of pictures |
| A need put in ordinary words found the right part first in 21 of 42 cases | Every part has the everyday words for it, and the next best are named. On sixteen needs written afterwards, which nothing had been tuned for: first in 8, among the first three in 12, listed in all 16 |
| The library described 125 still pictures and said nothing about the second that made anybody remember a site | 22 movements in words, seen apart from supposed, and `library.mjs film` for any live site |
| `look.mjs` said "no faults" over words that could not be read on a canvas, and over a page that a phone zoomed out to fit | Both are measured now, in the pictures and at the phone's real width |
| The kit's text gave reasons to stay away ("most pages use none to three") | It says to look first, and names six honest ways to go on, two of which are not using it |

| Decision | Because | Given up |
|---|---|---|
| **Methods became short texts in files that are read anyway**, not engines | How a signature is found, how a scene is scored and what a jury asks are judgements. As files to fill in they had already failed once | Proof that a step was taken |
| **Eight new parts, each with several real ways**, instead of a long catalogue | A part has to be excellent to be better than what Claude writes now. One opening with seven shapes, a true progress and room for one's own is worth more than seven openings | Numbers |
| **Parts are made to be joined** | A liquid name that grows inside an opening is neither a loader nor a logo any more. What comes out of two parts belongs to the page | |
| **Taking a part is never the default, and neither is leaving it** | The better page decides. The one thing a page is remembered for is often made for it alone | |
| **A transition starts from what both sides share** | Effects between sections are the easiest way to look generated | |
| **Three pages were built by hand while the release was made** | They found many of the faults it fixes. One uses no part, one a piece of a part's source, one joins five ([examples](../../examples/README.md)) | They are the maker's own work, and prove nothing about a one-line prompt |

## 0.7.0: less, and better

0.7.0 began as a request to purge the kit: judge every old part by what it looks like today, keep what is excellent, build better ones where a better one is worth having, and take the leftovers out of the search. The kit had 119 entries. All of them were played in a browser and looked at, moving.

| What was found | What was done |
|---|---|
| Many of the parts were things Claude writes as well by itself in twenty lines: lines that slide up, a strip that scrolls sideways, tabs, a lightbox. They cost attention and gave back nothing | Removed. A retired part answers with how to write it |
| Others were good once and are now on every site: the mark one zooms through, the picture trail, the noise displacement on hover | Removed, or replaced by one that does the same thing with a reason: `pass-through`, `long-take`, `menu-bands` |
| The kit's own pages listed parts in rows, with grey placeholders that said "your picture here". Nobody could tell a strong part from a weak one, and `kit.mjs look` photographed exactly that | Five pages, each about one invented thing, with pictures drawn for them. Several parts looked better at once, and some that had seemed fine no longer did |
| `kit.mjs find` always answered with six parts. A request for hospital software got printed dots and liquid type | Two shared words at least, and "nothing" as an answer. On sixteen new needs it printed 10 suggestions where there had been 85, and the right part came first in 8 of 12 where it had been 6 |
| Two loud parts on one page fight, and nothing said which parts are loud | `loud`, `scene`, `quiet`, printed by `find`, questioned by `add` |
| One reference, Studio Loop, had become a habit. It stood in the library, in three movements and in a guide's example | Taken out everywhere. Nothing replaces it |

| Decision | Because | Given up |
|---|---|---|
| **An entry stays when a page would be better for having it, not when it works** | Every one of the 54 worked. A part that is merely correct is worse than an empty answer, because it is taken | Choice, and some afternoons of work |
| **No quota for kinds of parts** | The request named some twenty fields to cover. Filling them would have rebuilt the catalogue that had just been cleared. A kind of part that nobody can do excellently stays empty | A tidy table |
| **No marks for quality** | The request asked for quality in the metadata. A number would be the maker's opinion with a decimal point, and a part of three stars has no business in the kit. What helps to choose is what a part asks of a page (`voice`) and whether visitors have met it before (`known`) | A sort order |
| **Retired parts keep a line in the catalogue** | Otherwise somebody asks for the lightbox, finds nothing, and builds it again | Fifty-four short entries |
| **The three ways are equal: use it, change it, make your own** | Written into the kit's text, and into the empty answer. A page is often remembered for what was made for it alone | |
| **References begin with what is there** | A picture the user gave says more than any search. The web is for one open question, and no reference is a right number too | |
| **No stage was added for any of it** | The owner allowed changes to the workflow. The best change was to make two steps shorter | |
| **A site keeps the parts it has** | `kit.mjs add` brings a new loader and a new stylesheet, and would have taken the styles of removed parts with it | Some care in `kit.mjs` |

**Tried on three sites.** Before the release, one agent built three pages with the new text and kit, from three different briefs: a mountain hut (photographs), a public pool (graphic, playful) and night rotas for a hospital ward (an interface). The hut took `pass-through`, changed it so that its own window is the hole, and `live-sentence`. The pool invented its moment, words that swim in lanes at true speed, and took two quiet parts. The rota took none: its headline stands in the gap of the week. None used a retired part. Four faults of the kit came to light this way and by looking at every part again at full size, among them the drawings that covered the page. The pages were made by whoever made the release, so they show that the parts can be found and combined, not that the pages are better than those of 0.6.1.


## 0.7.1: a body for every screen

The request behind 0.7.1 had three parts: whole sections worth remembering, a kit that is truly found and used, and surfaces and openings of a kind that Claude does not reach by itself. The method was two rounds of research, each ending in things that were built, and three websites made with the result.

**Two rounds of research.** One asked craft sources and strong sites what a surface can be: how paper is marbled, how a watermark is made, how wood type takes ink. The other filmed pages that had won Awwwards' Site of the Day, live, and took them apart beat by beat: what the wait turns into, what one section hands to the next. Each came back with ten finds, each with its source, how it works and where it fails. Blocked and unreachable pages were left alone and are not cited. Nothing was copied: every part is new code for a mechanism, with other words, pictures and uses.

| Became a part or a section | Not built, and why |
|---|---|
| From craft: `held-to-light`, `marbled`, `slit-sheet`, `hanging-threads`, `wood-type`, `cut-paper`, `tracing-sheets`, `test-strip` | A wall of small plates (needs hundreds of good pictures), the colours of heated steel (few subjects have a right to it), letters with a true sun shadow (a detail, and slow in WebKit) |
| From award sites: `word-on-the-line`, `dots-to-works`, `drawer`, `carved-bar`, `from-the-edge`, `hand-over`, `bar-to-end` | Words that turn edge-on and become the plan (near `camera-on-the-thing`), the frame that is the index afterwards (near `bar-to-end`), a count to 100 whose zeros are the O's of the name (belongs to one name) |
| From looking at what those had in common: `standpoint`, `two-halves`, `cast-glass`, `darkroom`, and the sections `one-horizon`, `sky-from-elsewhere`, `before-and-behind`, `light-table`, `the-hang`, `lit-windows` | Physics letters, refraction as "liquid glass", dithering, soap film: seen everywhere, or they look like the gradients nobody wants |

| Decision | Because | Given up |
|---|---|---|
| **Sections and openings are one thing** | The seven `compositions/` were whole screens like the thirteen `sections/`, and nobody could say which folder to look in. Of the twenty, nine stayed, two of them rebuilt from the ground and two moved; eight are new | A folder |
| **The kit is played with real photographs** | The drawn stand-ins of 0.7.0 made strong parts look weak, and a part is chosen by its picture. Thirty-three photographs, all CC0 or public domain, each credited, none with a recognisable person in it, cost 2.5 MB. They are named `sample-…`, no command copies one, and `check` fails where one is left | The rule that the skill ships no pictures, and size |
| **One walk through the workshop, after the idea and before the plan** | The search finds what somebody asks for. Nobody asks for what they do not know is possible. `kit.mjs look` answers with one line for each entry and four pictures that hold the whole kit: opening, work and story, product and words, seams and endings | A few thousand tokens when all four are opened |
| **The kit is explored before it is decided what to build, and never decides it** | The plan says behind each screen whether it is taken, changed, joined or one's own. A part that is only nearly right loses to what one would draw | |
| **The search answers with an entry, a place or nothing** | "Something for the first screen" is a wish for a place and gets everything that stands there. Hospital software still gets nothing | |
| **`surfaces.md`, a reference about bodies** | What a treatment looks like, how it is made, where it belongs and where it breaks, for the ones in the kit and for those that Claude makes itself. It is read when a screen is right and still flat | One more file, read only on demand |
| **One and a half device pixels, and two only for letters and hairlines** | Every new shader was looked at on a dense screen at both. Only `carved-bar`, `hanging-threads`, `set-in-words` and `written` show the difference | |

**How well the search understands.** Needs in plain words were written before each was tried, and the first numbers kept (`tests/kit_needs.json`): the right entry was among the first three in 21 of 31, then in 23 of 29 with other needs, and 5 of 8 and 9 of 9 needs that the kit cannot serve were refused. The three websites below asked for thirteen things that exist, and got 8 of them. The words that were missing were added each time, so the sets now only guard against getting worse. Two wishes that should be refused still are not, and stand in the file.

**Tried on three sites.** An architecture practice, a technology product and an image-led publication, made by hand with the skill's method: [Stilt, Firn and Small Hours](../../examples/README.md). Each took one part of the kit (changed, as it was, joined with something found), turned down three or four that `find` had offered, and is remembered for something that was made for it alone: ground one can tilt, frost that is a battery, a page seen with eyes that get used to the dark. They found these faults, all mended:

- `flow-round` left its text tiny in an empty block when motion is turned off, and could push a phone's page wider than the screen.
- The check for cut letters took the slices from which `word-on-the-line` draws its long letters for damage.
- `audit_page` called the leaning ground of Stilt and the turned moth "out of proportion", because it measured the box around them, and stopped at a hard fault that was none.
- What the pictures in the first look did not show, the audit did: small red text on a photograph that is dark when one arrives and pale once the eyes are open. A page that changes has to be read in every state.
- Two of the three sources of photographs refused to answer for most of a day. The WordPress Photo Directory is a fourth door now: large, CC0, and closed to faces.
- `find` did not know that a ridge is a line, that a moth can go through a text, or that a price can depend on a size.

Two things they taught are in the references: a picture that holds *when* each point is reached draws every state of a growing thing from one number, and a line that is already in the photograph carries things better than a line laid over it.

They were made by whoever made the release, so they show what the skill can lead to, not that a one-line request gives a better page than before. That comparison is [still open](evaluation.md#since-060).

## Open questions

- Neither 0.6.1 nor 0.7.0 nor 0.7.1 has been compared blind, with Claude alone or with the version before. Whether they make better pages is an expectation.
- What stayed in the kit and what left it is one maker's judgement of what they saw. Which parts sessions take, and whether those pages win, would say more.
- Three briefs are few, and the judges are models. People should judge.
- A page costs more with the skill. How much of that is the second round, and is it worth it for a small site?
- The library is one reviewer's reading, most of it studios and products. Shops, public services and long texts are thin.
