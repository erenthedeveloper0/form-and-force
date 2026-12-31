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
| `flow`, `storyboard`, `assemble`, `seams` | [direction.md §5](../../skills/form-and-force/references/direction.md), and building in one hand |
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

## 0.7.2: using what is there

The request behind 0.7.2 came in an order: first find out why a good kit is so often passed over, then mend that, then make pages better in their details and between their sections, and add nothing whose use cannot be shown. It also asked for an optional reference from Awwwards.

**Why the kit was passed over.** The way from a wish to a part was followed step by step, with needs written as a session writes them. Five causes were found:

| Cause | What was done |
|---|---|
| Entries had names and reasons, and no plain sentence about what one sees. "The long take" says nothing to somebody who does not know it | Each entry has one line, `does`, and every command prints it |
| A plan has eight needs, and `find` took one. Put together in one call they were mixed into one search, and the answer fitted none | Several needs in quotes, each answered by itself |
| The kit came up in the sixth step, when something was already hard to build and the page was already planned without it | The plan is asked for as a whole in the fifth, screens and joins alike |
| The search ranked by words, and a wrong first answer ended the matter | It prints few entries with what they do, need and are not for, says that its order is a guess, and leaves the choice to the reader |
| Nobody asked what goes on from one section into the next, so the parts that join sections were never looked for | It has its own place in the plan |

**How much better it finds.** Forty needs were written after the work, and none of their words was put into the catalogue. The part that serves is now described somewhere in the answer for 30 of 33 (0.7.1: 23), first for 19 (16), among the first three for 26 (21), and 6 of 7 wishes that the kit cannot serve are refused (5). An answer has about 1,700 characters where it had 2,150. "Described" is what counts now, because the reader ranks. This measures finding. Whether sessions *use* the kit more, and better, needs sessions, and none were paid for.

| Decision | Because | Given up |
|---|---|---|
| **No part was added** | The request forbade it before the causes were known, and they were none of them a lack of parts | The moments of the three test sites, which belong to those sites |
| **No library of scroll effects and no index of its own** | The request asked for scroll movement to be found like the kit. It is: joins are needs like any other, and the parts that make them were there. A second index would have to be searched as well | |
| **Joins are written about by what two sections share**, not by effect | A list of effects is a list of things to put on a page. Nine things that two sides can have in common lead to one that belongs to this page, or to a cut | |
| **Three joins in plain CSS, no library loaded by itself** | The commonest joins are `position: sticky` and a view timeline. Lenis and GSAP are for scenes that need them | Browsers without view timelines get two complete sections without the join |
| **Detail is measured, not preached** | The request had long lists of details to care for. A model that reads "check the alignment" says that it has. `look` now names two edges, their distance and the words that stand on them. Eight lines about precision stand in [craft](../../skills/form-and-force/references/craft.md) | What cannot be measured stays a matter for the eye |
| **The joins are filmed** | A page photographed screen by screen hides what happens between. `scroll.jpg` shows it without being asked | A look takes up to 40 seconds, and one more picture is opened |
| **The nine stages are not in the text** | The request sketched a workflow of nine, and said that a small site must not go through all of them. What they ask for stands where the work already happens: joins in the plan, the kit in the plan, each screen built with its way into the next, a last round through the details | A list one could tick off |
| **One question, for new sites only** | It is asked once and holds for the job. It is not asked for a section, a fix or a review, nor when the brief has already answered it or nobody is there to answer | |
| **"Original direction" closes the library too** | The request would have allowed references on this machine. But the library holds words, and `look` and `film` open the live sites behind them, so using it is the outside search that was declined. Pictures the user gave and the project's own pages stay open | The library's screens, for those who choose this |
| **The answer lives in the conversation, not in a file** | That is where the request wanted it, and a file would be one more thing to write, to read and to leave behind | It is lost with the conversation. A line in `CLAUDE.md` keeps it |
| **Awwwards is read as its robots.txt allows** | Its search, votes and profiles are closed to programs. The lists by honour, trade and technique are open, and are read one after another, at most once a day | Free search. It finds what the lists hold, and a web search finds the rest |
| **An honour is quoted, never concluded** | The command prints what the page of a site says there. No line means that none may be claimed | |

**Tried on three sites**, one for each answer: [Tilde Marsh, Halden Row and Hark](../../examples/README.md). Every command was written down. The two without a reference never ran `library.mjs` at all; the one with it asked once, got eight sites with their honours, filmed three and kept one. What they showed:

- **The kit was asked and mostly turned down.** Two sites took nothing and one took the light out of a part. Each site asked once, with its whole plan. Three parts were opened (`pass-through`, `raking-light`, `two-halves`), the others were turned down from the line that says what they do. That is the freedom the skill wants, and it is no evidence that the kit is used more.
- **The film of the joins found what the still pictures had not**: a last section that lay over the whole page, an empty stretch after a held scene, words crossing a moving edge.
- **`look` was wrong in four ways**, all mended: it called words unreadable that a wipe was hiding; it showed a section that sticks to the foot of the screen in the wrong place; it gave a held scene of ten screens five pictures; and it pulled large letters out too far, because it held them against the box of the text below and not against its first letter, which has white at its left as well. The last came to light when its advice was followed on Halden Row and the result looked wrong.
- **Four of five credits vanished** when five materials were fetched at the same time. Each fetch now reads the list again before it writes.
- Two things went into the references: a ground fixed behind the page as a join of its own, and why a last section under the page cannot be the target of a link.

They were made by whoever made the release. They show what the skill can lead to, and not that a sentence gives a better page than before. The skill's texts grew by about a tenth in the part that is always read (1,480 to 1,610 words); the search gives some of it back.

## 0.7.3: what runs through a whole site

The request behind 0.7.3 brought research with it: a paper that proposed eight parts, seen while looking at sites of 2025 and 2026, and a page on which each of them ran as a sketch. It asked for both to be read, for every proposal to be judged against the present kit, and for the best to be made into real parts that are found when they are wanted.

The paper was taken as what it says it is. Its descriptions are of pages that were watched, not read in their code. How those pages are made is a guess. Four awards it names are marked in it as not verified, and none is repeated here.

**What the proposals had in common** was more useful than any of them. The kit was full of screens and had almost nothing that runs through a site: no menu but `menu-bands`, no form at all, no header that goes anywhere but `bar-to-end`, no light that changes. So the question was what to have for the frame of a site, and then which of the eight answers it.

| Proposed | Decided | Because |
|---|---|---|
| `track-mark`, one word as header, rail and last screen | **Rebuilt** | Nothing here did it. The sketch had one word and one page. It now draws any word from letters on tracks, is the loader as well, leaves the footer its room, has no rail on a phone, and no seam between two letters is grey |
| `live-covers`, a menu made of the pages | **Rebuilt** | The sketch kept its pages in one document. A site does not: other pages are fetched and shown without their scripts, in the light of the page one is on. The kit's other menu, `menu-bands`, stays for sites whose pages look alike |
| `ghost-answer-form`, example answers out of focus | **Rebuilt** | The kit had no form, and most sites end in one. The sketch sent nothing. The part sends, says what is wrong late, keeps every word when the server refuses, and makes its thanks from the answers |
| `necked-tabs`, a shape that parts where one is | **Taken**, with its geometry | The outline of the sketch was worked out and not filtered, and was right. Added: choices in a form, a field that grows out of its button, touch, and the page's own state as the only truth |
| `page-hours`, ground and ink by the clock | **Rebuilt** | The sketch had one fixed day. A day is now mixed for each site, or made from its colours, in any time zone, and never passes a grey on which nothing can be read |
| `blind-relief`, a mark without ink | **Rebuilt** as a surface | The sketch worked out one picture. It is now lit while one looks, by one lamp for the whole page, and holds the subject's own materials. `raking-light` has light on a found surface; this one has letters in the page's own ground |
| `crossing-names`, names that cross the screen | **Rebuilt** | The best answer the kit now has to "six works, each fills the screen". Each letter changes its ink exactly where one picture ends, and the ink is measured and not set |
| `tile-map`, one map as opening, index and menu | **A section**, `beds-from-above` | A map is about its own ground. As a part it would have been a box of options, and every site with it would have had the same tiles. As a page to read it shows how a plan can answer |
| A pearl that carries the name | **Put off** | Its one test drawing came close and not there. A ball that is nearly lit well is worse than none |
| A header on the middle line | **Turned down** | Some twenty lines of CSS, which Claude writes |
| An index that counts | **Turned down** | It lives from real plans and true numbers. Without them it is a filter with a large figure |
| Facing pages | **Turned down** | `two-halves` does it |
| A timeline that plays the page | **Turned down** | It suits films and editors, and hardly anybody else |

| Decision | Because | Given up |
|---|---|---|
| **What runs through the site is settled in the plan**, in one sentence of the fifth step | It changes every screen. A menu made of the pages wants pages that look different; an hour of the day wants every colour to come from two | |
| **"None" is a full answer there** | Three plain links and one steady light are right more often than not | A chance to show the new parts |
| **A part names its neighbours** (`rather`), each with the case in which it is better | New parts must not hide old ones that serve better, and a search by words cannot weigh that. `show` prints it when somebody is about to choose | A line for each neighbour |
| **No list of favourites and no marks out of ten** | The request wished that weaker parts should not outrank stronger ones. Weaker ones are not kept (0.7.0). Among strong ones the best is the one that fits | |
| **Five of the seven parts load no library** | What they do is a few numbers in each frame. `crossing-names` and `live-covers` use GSAP | |
| **The sketches were not copied into the kit** | They have the looks of the sites they were seen at: colours, type, words. The kit's own pages show each part on an invented subject of its own | |

**Whether it is found.** Twenty-six wishes, and seven that the kit has no business with, were written before the new entries were first asked. 16 came first and 20 among the first three, 25 were described somewhere in the answer, and 6 of the 7 were refused. Then the words were mended, and all of them pass; they now guard against getting worse and prove nothing more. The older sets moved by one wish at most.

**Tried on three sites**: [Low Light, Hester Rook and Foul Weather](../../examples/README.md#low-light), a place, a trade and a film company. What they showed:

- **One of the three plans missed a part that was there.** "A form to ask for a night that feels like a letter" did not bring up the form. Its entry spoke of residencies and enquiries. The words are in now, and so is the wish.
- **Half of each site is not in the kit.** The beam that lights the headline, the stone that is cut as one types, the 23 days of blue sky: the search said that it had nothing, or named parts that were turned down for a reason. These are what one remembers of the three.
- **Parts were taken in three ways**: as they are (`crossing-names`, `ghost-answer-form`), joined (`live-covers` under `page-hours`: every page in the menu has the same evening), and opened for one function (the slope of the letters in Hester Rook starts from the distance field that `blind-relief` uses).
- **The real sites found what the parts' own pages had not.** The covers stood in daylight while the page was dark, because its night hung on an attribute; scripts of the fetched pages reported errors; the first cover could stay empty. A form that the page lays out as a grid was not hidden after it was sent. `look` could not film a page on which a drawing is a section by itself. All are mended and tested.

They were made by whoever made the release, looked at and corrected many times. They show what the skill can lead to, and not that a sentence gives a better page than before.

## 0.8.0: how a site works, before what it looks like

The request behind 0.8.0 said that the skill plays safe: the kit, the library and the method are strong, and the sites that come out are well made and expected. It asked for the cause to be found and not guessed, and for the method to be changed there and nowhere else.

**What was found**, by following a brief through the texts, the search and one real session, and by photographing the first screens of all thirteen examples and of 70 award-level sites:

| Cause | Evidence |
|---|---|
| **How a site works was never a decision.** Three "worlds" had to differ in what one would *see*. So they differed in scenery and shared a skeleton | All 13 examples open with one picture or canvas to the edges, 11 of them under large words. Of the 70, 43 open to the edges and 18 with large words over it |
| **The kit was read too late.** The walk through it came after the direction had been chosen | It could fill a plan and never change one |
| **Feasibility chose the idea.** "Choose the one you can execute beautifully", "the smallest that is unforgettable", "the lowest row that carries the idea is the right one" | A rough count of the texts: 17 sentences that hold back, 4 that ask to go further |
| **The search sent bold wishes away.** Words like *unusual* named nothing, and a wish for an unusual team page was answered with "write it by hand, it is ordinary" | The wish for a menu made of the site's own pages, in the words of the request, did not find `live-covers` |
| **Nobody asked what is remembered.** The work stopped when nothing was embarrassing any more, and the list of generated habits was read at the end, when a new screen costs a day | |
| **The atlas ruled out the unusual**: an alternative must never be more complex than the original | Right for a combobox, wrong for an index of works |

**What was decided:**

| Decision | Because | Given up |
|---|---|---|
| **First the site everybody would get, in one line; then three that work differently**, in at least two of six things (way round, scroll, first touch, type, pictures, what is kept). One goes as far as the subject can bear | What one tells a friend is what happened, and that is decided by how a site works. Naming the usual one makes it visible, also when it is the skill's own | The shorter step |
| **The kit is walked through between imagining and choosing** | There it can still widen or change the choice. Before the ideas it would make them | |
| **Feasibility is asked last and decides the size, not the idea** | "Can you make it?" is answered with yes by every safe idea, so as the first question it picks one of them | More first tries that fail. The text says when to stop: two honest tries, then smaller and not safer |
| **"Signature" for "moment"**, with a question how far it reaches: a moment, a behaviour, or the way the site is built | A moment in one section of eight is a component, and the other seven are the site everybody would get | |
| **No new stage, file, gate or agent** | The method was taken apart once for having nine. The eight steps are still eight; four of them say something else now, and the core text grew by 104 words | |
| **What the scroll *is*, one answer for the page**, before any join | Joins were good and had no common sense. A page with five fine effects has none | |
| **The jury asks two things no script can**: what would one remember tomorrow, and could this screen stand on ten other sites. `look.mjs` helps by saying how each screen is built with its subject taken away | No number is made of it. A question about repeated skeletons was tried and thrown out: it fired on 45 of the 70 admired sites | |
| **The signature has to be used, not only photographed** | See below: the worst faults of the three sites were found by hand | A short script for each site |
| **The conventional stays where the visitor needs it**, and can be asked for | A clinic, a form, a table. Without that sentence the change would push every page towards a trick | |

**The search.** Entries that a site can be built on say so (`reach: page`, 18 of them), 17 name what they can be joined with, wishes for an experience have their own words, and asking for something unusual no longer brings the ordinary answer. Then 24 wishes and 6 refusals were written that nobody had tuned for, and asked of both versions:

| | First | Among the first three | Described in the answer | Refused, of 6 |
|---|---|---|---|---|
| 0.7.3 | 13 | 14 | 16 | 6 |
| 0.8.0 | 12 | 14 | 19 | 6 |

That is a small gain and no more. On the 40 wishes that were used for the work it looks much better (first three: 23 before, 36 after), which says how little such numbers are worth on one's own wishes. So the text relies on something else: `kit.mjs look` prints all 88 entries in a line each, those that can carry a site first, and Claude reads them itself. A sentence like "the site feels like being let into an archive" means something to a reader and nothing to a search.

**Tried on three sites** of kinds that the examples did not have: [Hedda Amsel, Okay and Eggen](../../examples/README.md#hedda-amsel), a person, an agency and a small shop. What they showed:

- **None of them opens with a picture under large words, and none could be told by its look.** They are told by what one does there: a sentence is translated, a page obeys, a page is cut. The earlier thirteen include some that can be told as well (letters cut in stone as one types); there it is one scene, and here it is how the page is built.
- **All three took nothing from the kit.** It had been searched for each. Twice it named the right neighbour for another job (`unfold` for a page that folds, `lens` for a second sheet under the first), and for the three signatures themselves it had nothing. This is what the kit is supposed to allow, and it is also three sites out of three. Whether the kit now gets used too little is an open question.
- **The worst faults were found by using the pages, and stood in none of their pictures**: a word that could not be dragged to the first place, a menu that a giant word covered, a stage that the keyboard pushed sideways, an opening that kept a slow machine waiting because it counted frames. That is why the seventh step now says to use the signature.
- **`look.mjs` took an empty transparent canvas for a picture**, and so asked its new question of a page that had none. It looks into the canvas now.

**No part was added to the kit.** The knife that cuts the page along a line one draws is the likeliest candidate. It stays with Eggen: outside a page about cutting it would be the trick this release argues against. If another subject asks for it, it can be taken from there.

These sites were made by whoever made the release, and looked at and used many times. They show that the changed method leads somewhere else than before. They do not show that a one-line prompt does.

## 0.9.0: experiments to think further

The owner brought thirty pieces, made outside the project: preloaders, bars, first screens, ways to say who somebody is and what they offer, lists of work, proof, calls to action, ends of a page. Each took an ordinary part of a site and let the subject do its work. The request was to make them part of the skill **without making the skill a box of templates**, and to keep everything that 0.8.0 does well.

All thirty were read as code and filmed as they arrive, are scrolled, are used, and stand on a telephone. Six were left out by the owner. The other twenty-four hold.

**What was found:**

| Question | Answer |
|---|---|
| Are they parts of the kit? | No. Each is one drawing for one invented company, with its words in its script. As parts they would be the same cat on every bar. The kit's own rule, that a part has no look, shuts them out |
| Does the kit have them already? | Their places hardly. It had much for the opening, the first screen and the work, a form for what a visitor should do, and nothing under "testimonials", "what we offer" or "who we are" but the advice to write it by hand |
| What is worth keeping, then? | The thought, once the objects are taken away. *What was needed to make it stays, and is used. The proof is the picture of the offer. What the visitor did stays in the thing.* And some engines that can carry another picture |

**What was decided:**

| Decision | Because | Given up |
|---|---|---|
| **A third kind of entry: the experiment.** It is found, shown and filmed like the others, and never installed. `add` refuses it, and `check` fails on a page that still is one | Only so can it widen what Claude thinks possible without becoming what every page looks like | Speed. A part is in a page in a minute, and an experiment has to be built anew |
| **Every kind says how far it has come**: a checked part, a complete section, an experiment | They were played at two widths and with reduced motion, and that is all. Nobody should take them for more | |
| **Each names three other things it could be**, what is weak in it, what makes it dull and how to prove it | A cat on a bar teaches cats. "The furniture notices what one is about to do", with a gull in a harbour, a follow spot in a theatre and a metronome in a music school beside it, teaches the thought | Longer entries. They are read one at a time |
| **They stand apart in every answer**, under the parts | What somebody tried must never push out what has been checked. 267 of the 285 older wishes are answered exactly as before, and none has lost a right answer | |
| **Nine turns, in [direction.md §6](../../skills/form-and-force/references/direction.md)**: what the experiments have in common, as a table for the moment when the subject's verb gives nothing | The thoughts are worth more than the pages. Whoever reads them need not open one | |
| **One question before the plan**: is there one thing here that is truly distinctive, about this subject, and met early? If not, back to the directions | 0.8.0 builds the signature first and did not ask whether there is one. A plan does not repair a page that has none | It is a question and no gate in a script, so it can be answered too kindly |
| **`find` knows four more places of a page**: what is offered, who they are, the proof, what to do | A brief has those words in it, and the kit had answers under other names | |
| **No new stage, no agent, no question to the user** | 0.8.0's reasons still hold. The core text grew by 47 words, and what came in took the place of something | |

**What the audit of the skill found**, beside the kit, and what was done:

| Found | Done |
|---|---|
| "Add a testimonials section to our homepage" woke the skill, and the same with a file name in place of "our homepage" did not | The hook knows a named section for a page that is a file |
| A wish with *people* in it was taken for a page about a team; "nobody else has" was not heard as asking for the unusual; a wedding whose guests say whether they come found no way to answer | Mended in the search, and the wishes are in its tests |
| `assets.mjs get` gave up on every picture when one was refused, waited too shortly when a collection said "too many requests", and its contact sheet cut the pictures it was there to show | One failure costs one picture, the wait is the one that was asked for, and the sheet shows each picture whole |
| `studio` could stand still or move all the time, and not move only when somebody touches it | The scene is handed `wake()` |
| `direction.md` had grown past the length from which a table of contents is asked for | It has one |
| [Architecture](../../ARCHITECTURE.md) counted ten example pages where there were sixteen, and [Contributing](../../CONTRIBUTING.md) said that the kit holds no photograph, which stopped being true when its pages got some | Corrected |

**Tried on three sites**, one for each kind of answer the skill may give ([examples](../../examples/0.9.0/README.md)). A bath one walks through took nothing from anywhere, and is one drawing from the first screen to the last. An essay with holes in it had two near neighbours in the kit and needed another thing: there the text turns into a picture, and here it is one from the start and breaks. A metre of wire lies on `studio` and thinks an experiment further: there one drawn line becomes five things, and here one real length is bent into them, the titles are equally long too, and the visitor bends it. The experiment's drawing, springs and code are not in it. That is what an experiment is for, and it is one case.

They also say what the skill still does not do by itself. The search did not find that experiment when it was asked for. The first marble head could not be recognised, the lamps of the bath hung in the air, and the titles stood over the wire. All of it was seen in pictures and by hand, and nothing of it would have been reported by a script.

### The balance

Before 0.9.0 was merged the owner asked for a correction: some seven parts in ten of the creative thinking should be Claude's and three should come from the kit, **as a weight and never as a count**. The kit is to be recognised where it holds something exceptional, without becoming the box that pages are put together from. No part was to be added for it.

**What was found:**

| Question | Answer |
|---|---|
| Was the kit passed over? | Yes. Of the last twelve test sites seven took nothing. For *Torso*, an essay about broken marble, the kit had `raking-light`, the low lamp by which conservators look at stone. It was not used, and it was not turned down either: the account of the site does not name it |
| Does the text lean? | Yes, always to the same side. It said that a plan with nothing from the kit is a good plan, that nothing at all is a good answer, that one's own is often the best, and `find` ended with the advice to draw the memorable thing oneself *and use the kit for what stands round it*. Nothing said the opposite |
| Can the kit be found at that moment? | Hardly. The skill asks for a subject, its verb and a feeling, and `find` only knows what *happens* on a screen. For "a perfume house, slow and dark, something that evaporates" it offered a footer with lit windows, for a piano tuner nothing. Of 40 such wishes 9 had a fitting entry among the first three |

**What was decided:**

| Decision | Because | Given up |
|---|---|---|
| **Three answers to the strongest direction**: *made*, *turned*, *set in*. A sentence each, and the best is taken | It puts the kit and the original beside each other at the one moment when both can still win. It took the place of five words for how a thing is made, and is no new stage | It is a comparison in the head. A session can write a weak second and third answer to a choice already made. *Since 2026-12-31 it is asked when the plan is made, [not while the idea is being found](#what-had-made-it-tame)* |
| **Every entry says what it stands for** (`means`), most of them what they are about (`about`), and **`kit.mjs for`** asks for that | A drawer is found by *a seed bank keeps everything for later*, and nobody who thinks of a seed bank types *drawer* | 112 entries have two more fields to keep true |
| **Seventeen short lists under the answer**: time, loss, two that meet, weight, what is hidden | Words find only words. Whoever reads the lists knows that a tunnel dug from both ends is *two that meet* | Some 300 words when all of them are printed. Usually it is six lines |
| **The sentences that leaned were taken out**, and none that leans the other way was put in | "Use the kit first" is how pages become the same. Both habits are named now: taking because it is quick, and passing over because making feels more like one's own | |
| **The numbers stand in the text as a weight**, and no script counts | A count would be met by putting parts in | Nobody can prove that a session keeps to it |
| **`find` answers as before** | All 337 older wishes get the same answer, entry for entry | Two commands where there was one |

**How well `for` finds.** Three sets were written, one after the other. The middle column is the search as it was:

| Wishes | `find` | `for`, when first asked | What the number is worth |
|---|---|---|---|
| 40, looked at while the index was made | 9 | 36 | Little: whoever wrote them wrote the index |
| 30, written when the index was frozen | 0 | 11 | It showed that words alone do not reach. The seventeen things were made because of it, and the set was used up for that (20 since) |
| 26, written last and measured once | 6 | 13 | This is the honest one: twice as often as before, and still only half |

Three of three ordinary wishes in the last set (a sign-in, a price table, a list of invoices) were refused.

**Tried on what was there.** The three sites of 0.9.0 were asked again ([examples](../../examples/0.9.0/README.md#asked-a-second-time)). The bath stays all its own, the wire stays set in and turned, and the essay got its lamp. The lamp was not right as it came. It took the grain of the photograph for the surface of the stone and made sand of the polished skin, and the plain photograph was better until it was given a drawing of the heights. *As it is* means the part, and never its material.

Then the eight briefs of the [comparison](evaluation.md) were taken through the choice on paper, one direction each: five were better made, two turned (construction lines that stay for the architect; the line of the tide for the magazine about the sea) and one set in (the speaker on the lit stage). That was done by whoever made the change and says that the choice can come out in all three ways. It says nothing about what sessions will choose.

### What the first paid comparison changed

Before the merge 0.9.0 was built against 0.8.0 on two briefs and judged blind. It lost both ([the numbers](evaluation.md#090-against-080)). What followed from it:

| Found | Decision | Given up |
|---|---|---|
| A session read the first 7,000 characters of `direction.md` and never came to how far a signature has to reach. Its idea was spent after the first screen, and both judges said so. 0.9.0 had put nine turns in front of that passage | **What every page needs stands first, what only the odd one needs stands last.** The reach opens the section on the signature and says what is owed to the middle and the end; the turns are the last section of the file. A test holds the order | The turns are met by fewer sessions |
| Five pages of five took nothing from the kit | **Nothing.** No page was worse for it by the judges' word, and a sentence that pushes would be met by putting parts in | The kit's three parts in ten are thinking and not yet building |
| *tides* did not find the line of the tide, nor *knives* the turned vessel that is cut open | `for` knows one and many of a thing, and *cutting* for *cut*. Not *filing* for *file*: that sent a tax adviser to the drawer | *baking* still does not find what *bake* does |
| "Mach mir eine Website" did not wake the skill, in 0.8.0 either | The hook hears *website*, *site* and *portfolio* after the small words of German, Dutch, French and Portuguese. It asks, and leaves the decision to the model | |
| The tools for paid runs photographed one of six pages, and could not start where nobody can say yes to a question | `shoot` says when it has one screen only, and `evals.py` takes `--trust-plugin` | |

### What the logs of those sessions showed

The verdicts say which page was better. The logs of the five sessions say what each of them read, ran and skipped, and that is where the reasons are. They were gone through on 2026-12-30, command by command, and the judges' words were read again for what decided.

| Found | Decision | Given up |
|---|---|---|
| Three sessions ran `kit.mjs look` and kept the first 16,000 to 22,000 characters of it. The paths of its pictures stood after some 20,000. `kit.mjs for` had no picture at all. So "nobody took anything from the kit" was said by sessions that had never been shown it | **What is to be seen stands in the first line.** `look` begins with its five pictures. `for` and `find` put three moments of every entry they name into one picture and begin with that. Nothing pushes: the text for taking a part is as it was | About two seconds the first time a question is asked |
| Four of five sessions wrote a browser script of their own to try their signature, with its own server, its own drag and its own contact sheet. Two of five ran `look.mjs` at all, so three never saw a list of faults | **`look.mjs --use "<steps>"`**: the signature in use, by mouse and by thumb, a picture for each step, and what the page did not answer. Every ordinary look ends by naming it | One more module. It does not replace `interaction_check`, which looks for triggers that leak |
| Five votes of eight turned on the same thing: the better page *says something else* after one has done something, and the weaker one takes a layer away and shows the next. The other three turned on how far the idea reaches, which the text had already been mended for | **"What does it change?"** is asked of every signature, within the part of `direction.md` that all sessions have read. The word for the other kind is *curtain* | A curtain can be right, and now has to be defended. *Taken back a day later, [below](#what-had-made-it-tame)* |
| The clever idea came to everybody: of four knife shops three are cut open | **Two sites everybody would get** are written down, the plain one and the one in which the trade's verb is done to the page. The verb may stay | *Taken back a day later, [below](#what-had-made-it-tame)* |
| On the shop pages five comments of eight named the plain facts among what is weakest: orders and questions in small columns on an empty ground. On the agency's pages nobody did | A paragraph on the plain facts in the sequence, and `look.mjs` asks about such a screen, but only when the rest of the page shows something | It asks, and does not call it a fault: a page made of text is a decision |

To make room, the text about where a signature comes from (made, turned, set in) went from five paragraphs to one. The signature is now the third section of the file and the decisions about light and type the fourth, because the decisions follow from it.

**Tried on two sites** made for this ([examples](../../examples/0.9.0/README.md#fairly-sure)). An AI company's page is one text that lets go of what it is not sure of, until "It never makes mistakes" says "It makes mistakes": made. In an architect's dark room one cuts an opening and gets the light, the colour and the building that belong to it: turned, from `window-light`. The picture of the answers did what it was meant to do there, and also showed a hole: `for` had not named that part for *an opening cut into a dark room*. `--use` found that the Tab key left the first page before it came to its ruler, that the switch of *Torso* did nothing where one tries it first, and that the wire of *One Metre* ran out of the screen when it was straightened. Two faults of its own were found in the same way and mended: it had called the words of a radio button covered by their own field, and had scrolled things under a bar that stands at the top. What it does not show is what a session makes of all this without its maker.

A third came on 2026-12-31, because the maintainer asked for an AI agency: one pushes a domino, and three thousand stones turn TODO into DONE ([example](../../examples/0.9.0/README.md#and-then)). The strongest things in the kit were weighed against it and nothing there sets off the next thing, so it is made. `look.mjs` found that what lay below a choice moved when it was made. That a push now and then did nothing was found only by pushing twelve times in a row: `--use` tries each step once.

### What had made it tame

On 2026-12-31, before the merge, the maintainer laid 0.9.0 beside the two sites of 0.8.0 they think most of, [Okay](../../examples/README.md#okay) and [Eggen](../../examples/README.md#eggen), and found that it no longer led to anything like them. The blind comparison had said the same: 0.8.0 was put forward on both briefs. So the two texts were read side by side, line by line, and the pages as a visitor sees them who scrolls past.

| Found | Decision | Given up |
|---|---|---|
| **The text forbade its own best idea.** 0.9.0 had every session write down *the clever one, in which the trade's verb is done to the page*, gave the knives that cut it open as the example, and said to go past it. That is Eggen, and the recipe two paragraphs further on asked for exactly this. What is common in four builds of one brief is not common in the world | **The verb is asked for first, and as literally as possible.** One site everybody would get is written down, the plain one. *The idea that comes first may win* | Two shops for knives may both be cut open |
| ***Curtain* was the name of a fault**, and Eggen is one: each cut shows the next layer. What the judges had praised was that something new comes, and the text had made of it that the page must say something else | **"What comes of it on each screen?"** Another word, another picture, another joke | |
| **The encouragement had gone**, a few words at a time, to make room under 2,000: that a direction is thought *without asking yet how it is made*, that a world may be given to each, that what the kit has no equal for is often the best reason to make it, that everything is optional | It is back, and other sentences went | The core text is at its limit |
| **The kit stood where the idea is found.** Made, turned and set in were weighed at the moment of inspiration, with the shares of seven and three | They are asked when the plan is made. The kit is still walked through before the choice, with its pictures. The weight of [seven to three](#the-balance) stands, in `kit.md` | |
| **Nothing asked for size.** On the sites the maintainer likes one thing fills nearly every screen. On five of the six made with 0.9.0 the largest type on any screen is under 200 px at 1440 (one of them draws its letters, which are not counted), where Eggen has 550 to 710 and Okay up to 600. The clever idea stood small in an empty field with a paragraph that explained it. A sentence for the case that something fails even said to make it *smaller* | **"How large is it?"** stands beside the question how far it reaches. The signature is built as large as the screen takes, and understood before a word is read. If time runs out there are fewer things, not a safer one | Loud is easier to ask for than good. A quiet page that is right may now have to defend itself, and the text says that restraint is a direction too |
| **Nobody looked at the page as a whole.** Two of the six are one picture for five screens and more, which no fault, detail or question had named | **The sheet is seen as a row of stamps** before anything else, and `look.mjs` asks when four or more screens are nearly one picture ([how it was set](evaluation.md#seen-as-rows-of-stamps)) | It is a question. A page that keeps one object on one ground is meant to be asked |

The order in `direction.md` is now: what is true only here, the signature, three sites, the decisions, the sequence, the nine turns. A session that stops reading after 5,000 characters has the recipe, what comes of it, how large it is and how far it reaches. A test holds that order, and another that the text does not again talk the verb down.

**Tried on one site** ([Wumm](../../examples/0.9.0/README.md#wumm)), for a brief of the comparison set. A loudspeaker shakes, so its page is shaken, from 0 to 10. The verb was the first idea, the kit was asked for three directions and had nothing that makes a sound visible, and the site is made. `look.mjs --use` could not click a choice by the words on it, and can now.

What this does not show: that a session without its maker gets there. Okay and Eggen were made by hand as well and corrected many times. No page has been built and judged with this text, because the maintainer had not set a ceiling for paid runs.

## Open questions

- **Is 0.9.0 better than 0.8.0?** Not shown. It lost twice as first proposed and won once after the correction. Four more builds of the same two briefs would say whether that was the correction or luck. What was changed after that, from the logs and [for the tameness](#what-had-made-it-tame), has not been compared at all.
- **How does the kit come to be used where it is stronger?** Unguided sessions asked it, read a line or two and made their own, and none had seen a picture of it. Now the first line of every answer is one. Whether a session opens it, and whether that changes what it makes, is the next thing to see. More than that should not be done for the kit before it is known.
- **Do experiments widen, or do they tempt?** They do not tempt, as far as three sessions show: none rebuilt one. Whether they made anybody think further cannot be seen in the pages.
- **One idea for one trade.** Three of four pages for a knife shop cut the page open. Leaving it was tried and made the pages tamer. The verb may win now, and what comes of it has to be the page's own. Whether two builds of one brief then differ enough is not known.
- Asking for more can produce pages that are only stranger, slower or harder to use. The text names that as a fault. Whether it holds is not known.
- None of the versions since 0.6.0 has been compared blind with Claude alone, and only 0.9.0 with the version before it. Whether they make better pages is an expectation.
- What stayed in the kit and what left it is one maker's judgement of what they saw. Which parts sessions take, and whether those pages win, would say more. 0.7.2 made them easier to find and cannot say whether they are taken more often, 0.7.3 adds eight about which the same is true, the three sites of 0.8.0 took none, two of the first three of 0.9.0 took one each, one of the four after them turned one, and the five that nobody guided took none.
- Three briefs are few, and the judges are models. People should judge.
- A page costs more with the skill. How much of that is the second round, and is it worth it for a small site?
- The library is one reviewer's reading, most of it studios and products. Shops, public services and long texts are thin.
