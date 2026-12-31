# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [0.9.0] - 2026-12-29

Experiments to think further. The kit held parts that are ready and screens to take apart, and both answer the question *what can I use?* This release adds twenty-four pieces that answer another one: *how far can an ordinary part of a page go when the subject does its work?* A loader that turns round to look at the visitor, a footer that is a shutter one pulls up, a clock whose hands sweep the guests about. None of them is a template, and none can be installed. What is taken from one is its thought, and the page gets a building of its own.

**And it is braver than its own first draft.** As first proposed this version was tamer than 0.8.0: its text told Claude to go past the obvious verb of a subject, which is the idea that had made [Okay and Eggen](examples/README.md#okay). Now the text asks for that verb first, as literally as possible, as large as the screen takes, and with something new to come of it on every screen. [Wumm](examples/0.9.0/README.md#wumm), a loudspeaker whose page has a volume, is the first site made that way.

What was found, what was decided and what was given up is in [decisions](docs/development/decisions.md#090-experiments-to-think-further). **An earlier state of it was compared blind with 0.8.0, on two briefs, and not with Claude alone**: as first proposed it lost both, and after a first correction it won the one that was built again, by little ([evaluation](docs/development/evaluation.md#090-against-080)). The text as it is now has not been compared. None of this shows that it makes better pages.

### Added
- **24 experiments**, a third kind of entry in the kit ([the list](docs/reference/kit.md#experiments)), for the opening, the bar, the first screen, who they are, what they offer, the work, the proof, what to do, and the end. Each says how its engine works, three other things it could be, what is weak in it, what makes it dull, and how to prove it.
- **How far each kind has come** stands in the catalogue and in `kit.mjs show`: a checked part, a complete section, or an experiment. The experiments were played at two widths and with reduced motion, and that is all.
- **Nine turns** for the moment when a subject's verb gives no idea: what the experiments have in common when their objects are taken away.
- **A question before the plan**: is there one thing here that is truly distinctive, belongs to this subject and is met early? If all there is would be a usual hero, a menu, a gallery and a reveal, the directions are thought again.
- **`kit.mjs find` knows four more places of a page**: what is offered, who they are, the proof, and what the visitor should do.
- **`studio` hands its scene `wake()`**, for a thing that moves only while somebody touches it.
- **Seven websites** made with this version ([examples](examples/0.9.0/README.md)): a public bath whose rooms stand in one line, each warmer than the last, and one walks through; an essay about broken noses that has holes in it; and one metre of wire that is bent into everything the page needs. The first took nothing from the kit, the second has a conservator's lamp from it in one chapter, and the third lies on a part of it and thinks an experiment further. Three came after the comparison: an AI company whose page lets go of every claim it is not sure of, an architect's dark room into which one cuts an opening, and an AI agency where one pushes a domino and three thousand turn TODO into DONE. The last is *Wumm*: the scroll is the volume of a loudspeaker, and from 0 to 10 it ripples the tea, dances the salt into figures, shakes the china off its shelf, wakes the neighbour and blows the fuse. Each says what is weak in it.
- **`kit.mjs for "<subject: what it does, how it feels>"`** finds what already stands for an idea, before there is a plan. Every entry now says which verbs and feelings it embodies: a drawer *keeps and investigates*, a photograph coming up in the tray *waits and remembers*. Without words it prints the seventeen things the kit is about, from waiting to farewell.
- **`look.mjs --use "<steps>"`**: the page in use. It drags, clicks, types, presses keys and scrolls as a visitor would, with a mouse and with a thumb, photographs the page after each step, and names what the page did not answer, what lay in the way and where the focus went. Four of five paid sessions had written a script of their own for this.
- **`kit.mjs for` and `find` begin with a picture** of what they name, three moments of each entry, and `kit.mjs look` with its five. Three paid sessions had cut the answer off before they came to a path, so none ever saw the kit. `--words` leaves the pictures out.
- **Two questions make a page of an idea.** *What comes of it?* On each screen another word, another picture, another joke. *How large is it?* As large as the screen takes, and understood before a word is read. Five votes of the eight in the comparison turned on the first, and the second is what the liked pages share.
- **The page as a row of stamps.** Before faults and details one looks at all screens small, in a row, and asks at which somebody would stop. `look.mjs` says so, and asks when four or more screens are nearly one picture.
- **A place for the plain facts.** A strong page falls back at its prices, questions and orders, in small columns: the judges said so of the shops, in five comments of eight. The text says so where the sequence is written, and `look.mjs` asks about such a screen when the rest of the page shows something.
- **Three words for where each thing comes from**: *made* (all Claude's own), *turned* (the best thing in the kit, changed until only this subject could have it) and *set in* (that thing as it is, in a composition of Claude's). They are asked when the plan is made, not while the idea is being found, and none is the default.

### Changed
- **The balance between Claude and the kit.** Some seven parts in ten of the thinking are Claude's and three come from the kit, as a weight and never as a count. The text used to lean one way: it called a plan with nothing from the kit a good plan, and kept the kit for what stands round the memorable thing. Those sentences are gone, and no "kit first" took their place ([decisions](docs/development/decisions.md#the-balance)).
- **`kit.mjs look` lists the experiments apart from the parts**, and draws a fifth picture. `find` names them under its answer, never in it.
- **`kit.mjs add` refuses an experiment**, and `kit.mjs check` fails on a page that still is one.
- **How far a signature has to reach is the first thing `direction.md` says about it**: into the middle, where it does something it has not done before, and to the end. A paid session had stopped reading before it came to that passage, and its idea was over after the first screen. The nine turns stand last in the file.
- **The subject's verb is asked for first, and as literally as possible**: a knife cuts, a translator weighs, a loudspeaker shakes. The idea that comes first may win, and is then taken further than anybody would.
- **The signature stands second in `direction.md`**, before the three directions and the decisions about light, type and space, because both follow from it.
- **If the memorable thing does not hold after two honest tries**, fewer things are made. The text used to say *smaller*.
- The core text has 1,996 words (0.8.0: 1,933). What came in took the place of something.
- The package has 5.6 MB (0.8.0: 5.0 MB).

### Fixed
- **`look.mjs --use` clicks what is named by its words**: `click "Send it"`. It took them for a selector, and reported that nothing of that name can be seen.
- **The hook hears "add a testimonials section to src/pages/index.astro"**. It heard "to our homepage" and not the name of a file.
- **The hook hears "Mach mir eine Website"**, "Maak een website" and "Fais-moi un site". It knew the German words for a website and not that Germans say *Website*.
- **`kit.mjs for` knows one and many of a thing**: *tides* are a tide, *knives* a knife, and *cutting* is a cut. No wish of its tests has lost its answer. And *an opening cut into a dark room* now finds `window-light`.
- **`look.mjs` no longer takes paper for a picture.** A tiled ground is the ground, and a picture that is only just coming into the screen belongs to the next one. Two screens of plain text were called pictures because of that.
- **Two of the example sites answer where they did not**: the switch in *Torso* now mends the head on the first screen, and the wire of *One Metre* stays inside the screen when it is straightened.
- **The tools for paid runs**: `side_by_side.py shoot` says when a page gave it only one screen, and `evals.py run --trust-plugin` starts where no terminal can answer whether the folder is trusted.
- `kit.mjs find` took every wish with the word *people* for a page about a team, and did not hear that "a hero nobody else has" asks for something unusual.
- `assets.mjs get`: one picture that is refused no longer costs all the others, "too many requests" is waited for as long as the collection asks, and the contact sheet shows each picture whole.
- `ARCHITECTURE.md` counted ten example pages where there were sixteen, and `CONTRIBUTING.md` said that the kit holds no photograph.

### Upgrading
Nothing to do. Parts and sections are what they were, and parts that a project has keep working. `kit.mjs find --json` with several needs has one more field, `ideas`.

## [0.8.0] - 2026-12-27

How a site works, before what it looks like. The skill made pages that were well made and expected, and this release looks for the reason in its own texts. It was there: three directions had to look different and never to *work* differently, the kit was read after the choice had been made, and what could be made safely decided what was made. All thirteen example sites open with one picture to the edges. This release changes the point at which a direction is chosen, and adds no stage, no gate and no part.

What was found, what was decided and what was given up is in [decisions](docs/development/decisions.md#080-how-a-site-works-before-what-it-looks-like). **It has not been compared blind**, neither with 0.7.3 nor with Claude alone.

### Added
- **The site everybody would get**, said in a line before anything is designed, so that it is not made by accident. The skill's own habit stands there too.
- **What the scroll is**: one answer for the whole page (a walk, a clock, a depth, a hand, a making, a line of thought, or only a page) before any join between two sections.
- **Two questions for the finished page**: what would somebody remember of it tomorrow, and which screens could stand on ten other companies' sites?
- **`look.mjs` says how each screen is built with its subject taken away** ("a picture to the edges, large words at the left"), and asks about a first screen that is one picture under large words.
- **18 entries of the kit say that a whole site can be built on them, and 17 what they can be joined with.** `kit.mjs show` prints both.
- **Three websites** made with this version ([examples](examples/README.md)): Hedda Amsel, one sentence in five drafts whose words cross as it is translated; Okay, an agency whose page does what one says to it; Eggen, four knives and a page they cut open. Each says which site everybody would have got, what it found in the kit, and what is weak in it. None took a part.
- **A test that the core text stays short** and that every tool, part and section it names exists. The documentation had promised it since 0.6.0, and it was not there.

### Changed
- **Three directions have to work differently**, in at least two of six things: the way round, the scroll, the first touch, the type, the pictures, what a visitor keeps. One of them goes as far as the subject can bear. Before, they had to differ in what one sees.
- **The kit is walked through with three directions in hand and none chosen.** `kit.mjs look` begins with what can carry a whole site.
- **How hard an idea is decides how much of it is made, not whether.** It used to decide which idea was taken.
- **The signature is built first, alone**, and has to reach into the way round, the opening, the scroll and the end. It is used by hand, by keys and by thumb before the page is called finished.
- **`kit.mjs find` understands wishes for an experience** ("a way round the site made of its own pages") and no longer sends an unusual wish to the ordinary answer. Of 24 new wishes the right part was described in 19 answers (0.7.3: 16) and stood among the first three in 14 (14).
- **The list of generated habits is read over the plan**, when a screen costs a sentence, and once more at the end.
- The core text has about 1,900 words. The documentation still said 1,600.

### Fixed
- `look.mjs` took an empty transparent canvas for a picture.

### Upgrading
Nothing to do. Whoever wants the usual page, very well made, can say so in the prompt, and gets it.

## [0.7.3] - 2026-12-26

What runs through a whole site. The kit was strong in single screens and had little for what every page of a site shares: the way round, the light, the mark, the letter at the end. A round of research among sites of 2025 and 2026 proposed parts for exactly that. Each proposal was held against the kit, most of what was taken was rebuilt, and three websites of different kinds were made with the result.

What was proposed, what was taken, changed, put off or turned down, and why, is in [decisions](docs/development/decisions.md#073-what-runs-through-a-whole-site). **It has not been compared blind**, neither with 0.7.2 nor with Claude alone.

### Added
- **Six moments.** `track-mark`: a word drawn on tracks, so that it can be any width and height and keeps its strokes; it is the loader, the header, a rail beside the reading and the last screen. `live-covers`: the menu is made of the pages themselves, each with its own first screen. `ghost-answer-form`: large questions in which an example answer lies out of focus until one writes, and thanks made of the visitor's own words. `necked-tabs`: links or choices in one shape that parts where one is. `page-hours`: ground and ink follow the clock, and a dial turns it. `crossing-names`: a list of works whose names cross the screen while their pictures change.
- **One surface.** `blind-relief`: letters let into the page's own ground, seen only by light and shade.
- **One section.** `beds-from-above`: a plan of beds, plots or rooms, seen from above, that answers when one is chosen.
- **Three things a part now says about itself**: that it goes through the whole site (`reach`), which neighbour is better and when (`rather`), and who can use it and how (`access`). `kit.mjs show` prints them. `kit.mjs look` begins with the parts that go through the whole site, because they are decided before its first screen.
- **Three websites** made with this version ([examples](examples/README.md)): Low Light, a lighthouse to sleep in; Hester Rook, letters cut in stone; Foul Weather, films that need bad weather. Each says what it found in the kit, took, changed, turned down and made for itself, and what is weak in it.

### Changed
- **What runs through the whole site is settled in the plan**, before the first screen: a mark, a way round, a light, or nothing. It is one sentence in the fifth step and no step of its own.
- **`kit.mjs find` knows the new parts by the words people use.** Of 26 new wishes, written before the entries were first asked, 20 found their part among the first three; after mending the words all 26 do. A wish that is nearly all ordinary ("sticky header that hides on scroll") is answered with the few lines it takes, also when a part shares a word with it.
- **The film of a part shows it in use**: written into, sent, turned. Before, a form was filmed lying still.

### Fixed
- **`look.mjs` stopped when a page had a drawing (`<svg>`) as a section by itself**, and filmed no joins.
- `kit.mjs show` says "nothing" for a moment that loads no library. It used to say GSAP.

### Upgrading
Nothing to do. Parts that a project already has are its own files.

## [0.7.2] - 2026-12-26

Better use of what is there. No part was added to the kit. This release asks why sessions with a good kit so often went past it, and mends that; then it looks where pages still show how they were made: between their sections, and in the last few pixels. And it asks one question before a new site: a reference from Awwwards, or a direction of its own.

What was found, what was built differently from the request behind it, and why, is in [decisions](docs/development/decisions.md#072-using-what-is-there). **It has not been compared blind**, neither with 0.7.1 nor with Claude alone.

### Added
- **One question before a new site**, asked once and never for a section, a fix or a review: *find an Awwwards reference*, *original direction*, or *skip*. After "original direction" no other site is looked at, on the web or in the library.
- **`library.mjs awwwards "<words>"`** for whoever wants a reference. It reads the lists that Awwwards leaves open to programs, puts what fits on one sheet, and prints an honour only in the words of the page that gives it. Its search is closed to programs and is not used.
- **The joins of a page, as film.** `look.mjs` writes `scroll.jpg`: each way from one section into the next, and each scene that is held while one scrolls, in five moments (ten for a long one). It says how each join is made and which held scenes stand still. `--only scroll` films nothing else, `--only scroll-phone` does it on a phone.
- **DETAILS**, a third list of `look.mjs` between the faults and the questions: edges and baselines that nearly agree, large letters that stand in from the text below, a word alone on its line, sizes nobody can tell apart. They are measured, and each may be meant.
- **What goes on from one section into the next** has its place in the plan, in the writing about motion (nine things two sections can share, and what each is made with) and in the code: three joins that need no library, each filmed before it was written down.
- **Three websites**, one for each answer to the question ([examples](examples/README.md)): Tilde Marsh, whose film pictures end in the shape of their sound; Halden Row, a house one walks through door by door; Hark, a page that digs through a street. Each says what is weak in it.

### Changed
- **The kit says what it does.** Every entry has one plain line about what one sees, and `find`, `show` and `look` print it. Before, a name like "The long take" had to be opened to be understood.
- **`kit.mjs find` takes the whole plan at once**: several needs in quotes, screens and joins alike, each answered by itself. It leaves the ranking to the reader, and says what is better written by hand, with the few lines it takes. On forty new needs the right part was described in the answer in 30 of 33 cases (0.7.1: 23) and stood among the first three in 26 (21), in a fifth less text.
- **The kit is asked while the page is planned**, not when something hard turns up in the middle of building.
- `kit.mjs show` names the source file to read, for a part that one wants to change or learn from.

### Fixed
- **Credits got lost when several pictures or materials were fetched at the same time**: the last one to finish wrote its own list over the others.
- **Words that a wipe or a mask hides are no longer called unreadable.** On a page full of wipes eight of ten such alarms were false.
- `look.mjs` shows a section that sticks to the foot of the screen where it is met, and a long held scene in ten moments instead of a few stops.

### Upgrading
Nothing to do. Parts that a project already has are its own files. Whoever never wants the question can say so in the project's `CLAUDE.md`: *"For new sites: original direction, do not ask."*

## [0.7.1] - 2026-12-26

A body for every screen. 0.7.0 cleared the kit; this release fills the room with things Claude does not reach by itself: words carved from their own loading bar, a name whose letters are as long as the sea is deep, paper marbled while one watches, a photograph in sheets of cut paper, a word of cast glass, openings whose every mark turns into something on the page. Two rounds of research stand behind it, one in the crafts and one among pages that had won Awwwards' Site of the Day, and three websites were built to see whether it all holds.

What was found, built and turned down, and why, is in [decisions](docs/development/decisions.md#071-a-body-for-every-screen). **It has not been compared blind**, neither with 0.7.0 nor with Claude alone.

### Added
- **Eight moments.** `word-on-the-line`: letters that reach down to a real line, a depth, a height, a day of prices. `dots-to-works`: while the page loads every work that has arrived is a dot in its own colours, and the row of dots becomes the page. `from-the-edge`: the line that loads was a record all the time. `hand-over`: what a sentence names lands in the tool below. `drawer`: a file drawer of projects. `bar-to-end`: the bar at the foot grows into the end of the page. `standpoint`: shards that are a photograph from one place only. `two-halves`: two pictures that meet in the middle and pass.
- **Nine surfaces.** `carved-bar`, `cast-glass`, `wood-type`, `marbled`, `held-to-light`, `hanging-threads`, `cut-paper`, `darkroom` and `slit-sheet`.
- **Eight sections**, whole screens to take apart: `one-horizon`, `sky-from-elsewhere`, `before-and-behind`, `light-table`, `the-hang`, `test-strip`, `tracing-sheets` and `lit-windows`, an end of the page with somebody at home.
- **The whole kit at a glance.** `kit.mjs look` without a name prints a line for each entry and names four pictures that show all of them moving. The skill walks through it once, with an idea and before a plan.
- **[surfaces.md](skills/form-and-force/references/surfaces.md)**: how a picture, a word or a page gets a body, what each treatment is good for, where it breaks, and how to make one of your own.
- **The WordPress Photo Directory** as a source of `assets.mjs search`: large photographs of today, all CC0, none with a face in it. It answers when Wikimedia Commons is too busy and Openverse has no searches left.
- **Three websites** made with this version ([examples](examples/README.md)): Stilt, architects for steep ground; Firn, whose frost is a battery; Small Hours, photographs seen by eyes that get used to the dark. Each says what it took from the kit, what it turned down and what is weak in it.

### Changed
- **Openings and sections are one kind of entry.** `compositions/` is gone; `name-as-doors` and `billing-block` moved, `camera-on-the-thing` and `the-sentence-is-the-control` were rebuilt.
- **The kit is played with real photographs**, all CC0 or public domain and credited, in place of the drawn stand-ins. No command copies one into a project.
- **`kit.mjs find`** answers a wide wish ("something for the first screen") with everything that has its place there, and knows more everyday words. Some hundred and thirty needs guard it.
- **The plan says how each screen is made**: taken, changed, joined, or one's own.
- Every surface draws at 1.5 device pixels at most. Four that are made of letters or hairlines go to 2, and say why.
- `opening` takes a part that can be driven from outside, so that a surface can be finished exactly when the page is ready.

### Removed
- **Fifteen entries**: the moments `regroup`, `cost-lines`, `open-hours` and `as-long-as-you-have`, six sections and five openings. `find` and `show` answer with what to do instead ([the list](docs/reference/kit.md#what-left-the-kit)).
- The drawn placeholders, but for one invented map.

### Fixed
- **`flow-round`** sets its text round the thing at full size when motion is turned off, and no longer widens a phone's page.
- **`look`, `check` and `audit_page`** no longer call the slices from which a part draws a letter "letters cut off".
- **`audit_page` measures a turned picture by itself**, not by the box around it, so a leaning photograph is no longer "out of proportion". It reads a control under a pinned scene once the scene has caught up, and counts lazy pictures above the fold from the top of the page.

### Upgrading
Nothing to do. Parts that a project already has are its own files, and `kit.mjs add` keeps retired ones working. Whoever wants a removed entry for a new project finds it in the tag `form-and-force--v0.7.0`.

## [0.7.0] - 2026-12-26

A smaller kit, and a better one. The kit had grown to 119 entries, and many of them were things Claude writes well by itself in twenty lines, or ideas that every site had in the year they were made. Offered beside the strong parts they were taken as often, and pages came out more ordinary with the kit than without it. This release looked at every entry moving, in a browser, and asked one question: would a page be better for having it? 54 left. 65 stayed, five were made new, and the search says so when it has nothing.

No stage, gate or file to fill in was added. What was found, what was decided against the brief behind this release, and why, is in [decisions](docs/development/decisions.md#070-less-and-better). **It has not been compared blind**, neither with 0.6.1 nor with Claude alone.

### Added
- **Five parts.** `pass-through`: the camera goes through an opening in the first picture, a word, a window or a gap, into the next. `long-take`: one sideways shot past everything there is, near things faster than far ones. `flow-round`: text that makes room for a thing as it moves. `hung-line`: a line of type hangs on a rope and swings. `menu-bands`: the menu comes across the screen as broad bands.
- **How loud a part is.** Every part is marked `loud`, `scene` or `quiet`, `kit.mjs find` prints it, and `kit.mjs add` asks when a page is given two loud ones.
- **An answer for what was taken out.** Asking for a retired part, by name or in words, tells how to write it or what does it better. `show` and `add` refuse it, and a test keeps it from coming back.
- **Galleries that are pages.** Five pages, each about one invented thing, take the place of the eight that listed parts one under another. Their pictures were drawn for them, most by `tooling/draw_kit_pictures.py`: an island, a house asleep and with its lamps on, a carved panel. No command copies a picture into a project.

### Changed
- **`kit.mjs find` answers with less.** A part has to meet the need in at least two of its words, small words no longer count, and when nothing fits it says so and leaves the moment to Claude. On sixteen new needs that nothing was tuned for, the right part came first in 8 of 12 (0.6.1: 6), and the four things the kit does not have were answered with "nothing" (0.6.1: one of four). It printed 10 suggestions where 0.6.1 printed 85.
- **References begin with what is there**: the pictures and addresses the user gave, the project's own references, the screens on this machine. The library is for the questions they leave open, and the web for one question at a time. None at all is a right answer too.
- **`window-light` was written new.** It was a few blurred bars. Now a window lies on the wall the way the sun throws it, with panes or a blind, edges that soften with the distance, and the moving shadow of leaves.
- **`house-of-rooms`** is a drawn house whose lamps go on, no longer a diagram, and `profile-horizon` stands on a drawn mountain. `engraving`, `halftone` and `reeded-glass` work on the page's own picture.
- **The ground of a section keeps clear of the lines as they are set**, not of the whole width of the column.
- `library.mjs find` marks what is the user's own and what is already on this machine.

### Removed
- **54 entries of the kit**: 38 moments, 6 surfaces, 6 sections and 4 openings. The list, with what to do instead, is in [the kit](docs/reference/kit.md#what-left-the-kit).
- **Studio Loop**: its four screens, its three movements and the guide's example. No other site takes its place as the one to be consulted.
- Styles that no part used any more, and the drawn placeholders with words on them.

### Fixed
- **Five grounds covered the page when their section had no position of its own**, which is how `kit.mjs show` hands them out: the drawing landed at the top of the page, over everything, and the picture behind it pushed the words out of the section.
- A part whose element is `display: contents` never started, because the loader waited for a box that does not exist. A part without height is named in the console and no longer stays silently empty.
- An opening whose page took the kit away before the part had loaded kept its cover for up to seven seconds.
- `kit.mjs find` offered parts for needs that shared only a word like "one", "between" or "through" with them.

### Upgrading
Nothing to do. Parts that a project already has are its own files. When `kit.mjs add` brings another part with the newer loader, it now keeps the removed ones working: their files, their styles and their place in the bundle. Whoever wants a removed part for a new project finds it in the tag `form-and-force--v0.6.1`.

## [0.6.1] - 2026-12-25

Movement, and the one moment people remember. 0.6.0 gave Claude eyes, material and hard parts, all of them for the still picture: the library said nothing about how a site moves, a part of the kit could be read about but not seen, and `look` found no fault in words nobody could read on a canvas. This release puts that right, adds eight parts, and gives the invention of a page's own signature as much room as the use of a ready one.

It adds no stage, no gate and no file to fill in. How a signature is found, how a scene is scored and what a jury asks about both are short texts in files that were read already. Why, and what was turned down, is in [decisions](docs/development/decisions.md#061-movement-and-the-moment). **It has not been compared with 0.6.0 or with Claude alone**: the blind comparison is that of 0.6.0.

### Added
- **Eight parts in the kit**, each with several real ways and made to be joined with others. `liquid-mark`: a name or a drawing made of liquid that gathers, splits, answers the hand and turns into another. `written`: words in a script face, or a signature from a drawing, written by a pen in the order a hand would. `coil`: pictures on a band that turns in the room, as a spiral, a ring or all round the visitor, and that can be thrown. `opening`: a loader that follows what has really arrived, leaves in one of seven shapes and hands a piece of itself to the page. `procession`: things cut out of their pictures walk along a path of your own, rest, and lean into the slope. `waterline`: the edge between two sections as a line under tension that the scroll sets swinging. `tall-lines`: a few lines share one height, and the one being said stands tall. `hand-label`: a word at the pointer that says what a press will do.
- **`kit.mjs look <part>`**: the part moving, as rows of pictures, in time, along the scroll or under a hand. A sentence cannot show a movement.
- **`library.mjs moves` and `library.mjs film`**: 22 movements watched on 17 sites (how they open, join two sections, answer the hand), with what was seen kept apart from what is only supposed; and any live site as one sheet, from its first moment down the page.
- **How to find a page's moment** ([direction.md](skills/form-and-force/references/direction.md)): take the subject's verb, take a piece of the page that has to be there anyway, let the one happen to the other, and five questions that sort out the gimmicks.
- **How a motion designer works** ([motion.md](skills/form-and-force/references/motion.md)): the cast and the score before the code, six characters, what gives a movement life, with numbers, openings, transitions, and how to judge a filmstrip.
- **Three pages built while the release was made** ([examples](examples/README.md)): one that uses no part, one that borrows a function, one that joins five. Made by hand, not from one sentence, and labelled so.

### Changed
- **The kit is looked at when something hard comes up, before it is written from nothing.** Then the better page decides: take the part, change it, put two together, keep only its idea, make one's own, or leave it out. The text no longer gives reasons to stay away, and none to use a part because it is there.
- **`kit.mjs find` understands everyday words.** Every moment and surface carries the words somebody would use who does not know its name, and the next best are listed. On sixteen needs written after the tuning the right part came first in 8, among the first three in 12, and was listed in all 16.
- **`look.mjs` measures words over pictures, films and canvases** in the photographs it takes, and reports the unreadable ones. It names what makes a phone zoom out, waits for an opening to finish, and prints the command that films it.
- **`page-transition`** covers the page in six shapes, passes a shared picture to the next page, and works in an app's router by one call.
- Parts are told when their element has left while they were still loading (`gone()`), and one that holds the page, such as an opening, stops the clock that shows everything after 2.5 seconds until it leaves.
- **What the user has decided is the direction.** A doubt is said once, with what Claude would do instead. For work on this repository it is the other way round, and [Architecture](ARCHITECTURE.md#two-roles) says so.
- `critique.md` marks the moment as a criterion of its own and asks about the parts, the opening and the movement. `assets.mjs` lists a picture at the size that will really arrive, and says when that is small.

### Fixed
- `look` said "no faults" over words that could not be read on a canvas, and over a page that a phone zooms out to fit for half a screen.
- The check of reduced motion took decorative pictures for content that never appears, and a link named by a child's label for one without a name.
- `assets.mjs` listed rawpixel's pictures at a size the collection does not deliver.
- A hint in `assets.mjs` still pointed to a plan file that 0.6.0 removed.

### Upgrading
Nothing to do. Kit parts already in a project go on working; `kit.mjs add` brings the newer loader when one of the new parts is added.

## [0.6.0] - 2026-12-25

Form & Force stops being a method and becomes a set of eyes, materials and hard parts. The question behind this release was whether Claude makes better websites with the skill than without it, and nothing up to 0.5.3 had shown that it does: the one version that was measured, 0.4.0, built much the same page as Claude alone. The session went into the method: nine mandatory stages, fifty-five scripts, JSON files before the first sketch, a gate at the end. Most of that is gone. What replaces it is what Claude lacks when it makes a website: something to look at, knowledge of what the best look like, code for the things that take an afternoon, and sight of its own page.

In a blind comparison on three one-line briefs the page made with the skill was preferred to the one Claude made alone, in six votes of six; it cost a third more. The sample is small and the judges are models ([evaluation](docs/development/evaluation.md)). Why each thing was changed, and where the use of each removed part went, is in [decisions](docs/development/decisions.md).

### Added
- **A library of reference screens** (`library.mjs`, `library/index.json`, [library.md](skills/form-and-force/references/library.md)): 125 screens from 54 award-level sites, each looked at and described by what stands there and what it teaches. `find` searches in words for a few hundred tokens; `look` photographs the live site on the user's machine and prints its measures; `compare` lays a screen beside the page being built; `add` and `describe` take a user's own pictures. Nothing in it claims how a site moves, because it was made from still pictures.
- **`look.mjs`**: the page being built as pictures, every screen at three widths, then faults (broken for somebody), then questions (habits that may be right). It checks reduced motion too.
- **A lit 3D stage** in the kit (`studio`): an object under a key light, with soft shadows and materials, that turns with the scroll or the hand.
- **References written new**: [direction](skills/form-and-force/references/direction.md) (three sites imagined, one built), [material](skills/form-and-force/references/material.md), [craft](skills/form-and-force/references/craft.md), [motion](skills/form-and-force/references/motion.md), [generic](skills/form-and-force/references/generic.md) (habits of generated pages, as questions), [critique](skills/form-and-force/references/critique.md), [library](skills/form-and-force/references/library.md).
- **A comparison with Claude alone** (`tooling/side_by_side.py`, [evaluation](docs/development/evaluation.md)): the same one-line briefs built with and without the skill, judged blind and in both orders, under a fixed ceiling of cost. The results are published with their pictures.
- **An example made with this version**, [pegs](examples/README.md), as it came out.

### Changed
- **`SKILL.md` is about 1,300 words**, with nothing mandatory in it. References are read when their question comes up.
- **The kit comes last, and is smaller**: 111 pieces where there were 173. It holds what is hard to write and what one would not think of. `kit.mjs find` answers a need in words.
- **One hook instead of two.** The one that loads the skill stays, because without it the skill was loaded for none of twelve ordinary requests. The finish gate is gone: nothing keeps a session open.
- **`audit_page.mjs` and `slop_scan.mjs` report and do not judge.** Checks for text that collides, is cut or cannot be read stayed. A computed verdict on taste did not.
- The documentation, the website and the evaluation cases are written for the new design. `tooling/sync_docs.py` counts what the README states.

### Removed
- **The stages and their files**: `start`, `next`, `gate`, `route`, the brief, the plan, `.ff/*.json`, the templates, project modes and site types.
- **The concept engine**: `concept`, `concept_check`, `deal` with its deck, `direction_check`, `sketch_board`, `propose`.
- **The kit-first engine and its ledgers**: `foundation`, `force`, `compose`, `composition`, `uniqueness`, `layout_signature`, `history`, `sections`.
- **The score**: `flow`, `storyboard`, `assemble`, `seams`, the stage runtime, arcs and hand-offs.
- **The computed jury**: `jury_score`, `jurors`, `review`, `taste`, `design_facts`, `feedback`, and the calibration pairs.
- **`benchmark`** and the list of Sites of the Year (the library replaces it), **`copy`** (its use is in craft.md) and **`assets.mjs art`** (generated stills).
- **Kit pieces that were ordinary or a style**: 12 layouts, 36 sections, 5 complete experiences, 2 treatments, 8 parts.
- **The two examples made with 0.5.1.**

### Fixed
- Contrast was reported as too faint for words that stand over a canvas, a film or a picture. It is now left to the eye there.
- Every tool prints its usage for `-h` as for `--help`.
- `look`, `library` and `kit check` draw WebGL on the graphics chip on macOS and Windows. The gallery of 3D stages is checked in 8 seconds where software drawing had not finished after two minutes.

### Upgrading
A project that holds a `.ff` folder from an earlier version keeps it, and nothing reads it any more: it can be deleted. Kit parts already copied into a project go on working, since they never depended on the plugin. Commands that called a removed script have no replacement of the same name; the table in [decisions](docs/development/decisions.md#what-was-removed) says where each use went.

## [0.5.3] - 2026-12-24

The kit comes first. Up to 0.5.2 the kit was a shelf the method warned about: the instructions said to study it and never to start from it, the engine returned at most three references for a whole page, the gate refused a page that stood like the kit and never asked whether the kit had been used, and no section of it ever reached a page. Now every section asks the kit for itself, a first page is put together from what fits, and it is redesigned until nobody would name the kit.

And there is a bar. One Awwwards Site of the Year, from the official list, says how good the page has to be: as three to five principles, each turned into something of this client's. It gives no layout, no colour and no code.

The way through a build is shorter for it: nine stages for a site where there were sixteen, seven for a section. The stages of 0.5.1 and 0.5.2 are kept for a job where the idea is the product (`start.mjs --explore`). What was found, decided and seen in the first builds is in [kit-first decisions](https://github.com/erenthedeveloper0/form-and-force/blob/516ed668b390/docs/development/kit-first-decisions.md).

### Added
- **The kit, asked section by section** (`foundation.mjs`, `sections.mjs`, [foundation.md](https://github.com/erenthedeveloper0/form-and-force/blob/516ed668b390/skills/form-and-force/references/foundation.md)). Every row of the page has its own fingerprint: its kind, the shape of what it holds, how much there is, whether there are pictures, how loud it is, what stands beside it and what recent projects used. Up to four layouts and three parts come back with a fit out of 100 and the reason. `look` draws the candidates in the site's own colours on one sheet, `open` prints a piece to be read, `check` wants a piece or a reason for each section, and `ask` answers for one section outside a build.
- **The first page** (`foundation.mjs assemble`). The chosen pieces as one page, or as a fragment for each section in an app: their markup and styles rewritten to the client's tokens and scoped to their section, the page's own headings and words where they fit, their parts, licences and clean-up.
- **One section at a time, where it stands** (`foundation.mjs section`). It names the next section that is not finished, what was to change in it and what is still open, and prints its markup and styles with their lines. In the first run the agent read the assembled page, wrote a new one beside it and deleted the kit; this is the answer to that.
- **The ledger** (`foundation.mjs ledger`). What was asked, what fitted, what was read, taken, turned down and why; and, measured on the built page, whether each section is still raw, only dressed, adapted, recomposed or made here. A piece that was opened and is not on the page does not count. The gate asks for all of it.
- **The benchmark** (`benchmark.mjs`, `benchmarks.json`, [benchmark.md](https://github.com/erenthedeveloper0/form-and-force/blob/516ed668b390/skills/form-and-force/references/benchmark.md)). Sites of the Year from the official lists, each with its award, year, maker, source, what its address showed when it was checked, what it does well and what must not be copied. One is chosen by relevance; `use` takes the user's own reference and calls it what it is, `none` needs the user's words. `verify` asks the official lists again. A Site of the Month, a Site of the Day or an honourable mention is never called a Site of the Year.
- **One creative brief** (`start.mjs brief`, [brief.md](https://github.com/erenthedeveloper0/form-and-force/blob/516ed668b390/skills/form-and-force/references/brief.md)) in place of seeds, treatments, critic, proposal and taste brief: the idea and the fact under it, what it was preferred to, one signature moment, what the site always and never does, its voice, type, colour, motion and pictures. A line that a rival could sign is refused.
- **Screens with the words.** A row of `.ff/copy.json` also says what the section is for, what stands there and how many, what leads, how loud it is and what moves.
- **Seven sections of our own** for kinds the kit had nothing for: four site headers (`said-in-one-line`, `sign-on-the-door`, `menu-is-a-page`, `bar-with-its-drawers`), a team (`as-wide-as-their-years`), questions (`the-question-stays`) and an article (`notes-beside-the-line`). The two menus are native popovers: they close with Escape and give the focus back.
- **Two questions for the jury.** Whether each principle of the benchmark is on the page (`bar`), and whether somebody who knows the kit would take the page for its demo (`kitTest`), which is a disqualifier.

### Changed
- **`start.mjs "<brief>"` begins from the kit** for a page, a site and a section. `--explore` is the way of 0.5.2, and `--deal` (or `--frames`) deals frames. A build that was started by an earlier version keeps its own stages, checks and gate.
- **`next.mjs` lists nine stages** for a site and seven for a section, with one juror instead of a critic, a score critic, a film juror, a storyboard juror, three reviewers and a jury.
- **`SKILL.md` and the reading routes** follow the new path. A page reads `concept.md` and `flow.md` only when ideas are explored.
- **The uniqueness check knows where a page began.** When it was begun from the kit, an opening fails when it has not moved from the layout it started as (0.92 alike) and warns from 0.64. For every other build, and for earlier projects, the limit is what it was.
- **A section takes the look of the page it joins.** Its colours and faces are the names the project already uses, a name the project has is not written a second time, the project's stylesheet is never written over, and no rule reaches the rest of the page.
- **The prompt hook** says what the first steps are, and reads "Add a testimonials section to my homepage" and "Redesign the pricing on our landing page" as one section. The first was not recognised at all, the second was sent through a whole redesign.
- `foundation.mjs ledger` records the verdicts F.O.R.C.E. learns from; by hand they are asked for only in explored builds.
- The composition grammar has a fourteenth shape of content, `ways` (where one can go), and 65 layouts.

### Fixed
- A brief about an architect made every section of the page look less fitting, because the word was read as a wish for architecture in each of them. A wish that is only inferred from the brief no longer counts against a section.
- "Work" and "projects" are read as an index of works by the reader of content shapes, as they already were by the engine.
- Four layouts were drawn for one ground and lost text on another: the sender in `letter-on-its-paper` on a light site and its letter on a dark one, the code in `code-and-result`, the window of `console-stage`, and a label in `house-of-rooms`. A test now measures every layout on a light and on a dark set of tokens.
- The picture search asks Wikimedia Commons first and Openverse only for what is missing: Openverse now answers ten searches a day without an account. A limit that lasts for hours is named and not asked again, where the tool used to say "wait a minute".
- `start.mjs` compares a section with what any agent makes of that section, where it named the usual home page.

## [0.5.2] - 2026-12-22

The way through a build. 0.5.1 had the stages and no guide between them: the gate listed everything that was open from the first minute, the words were written while the markup was, and the reference engine did not run for an idea that was found, which is every page and site by default. Now one command says what comes next, the words come before the first sketch and hold the page, and each stage gets the references that belong to it.

Then what comes under the first screen. The kit had fifteen layouts and every one was an opening; how to compose the rest was advice that no tool read. Now each section is decided from the shape of what it holds, drawn as boxes before any markup, and read again on the built page. The reasons, and what was compared with Taste Skill, are in [layout decisions](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/docs/development/layout-decisions.md).

Then a larger kit. The best of [Taste Skill's kit](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/docs/development/taste-kit.md) was ported into the one catalogue here, with its licence and its source on every file, and what neither kit had was made: interfaces where the content is the control, drawings from the client's own figures, layouts with true distances. The kit went from 70 entries to 166.

Nothing here has been measured against people. No page has been built from a brief with this version and judged, and no page made with the larger kit has been compared with one made without it.

### Added
- **The one next step** (`next.mjs`). It reads the job's files and evidence and prints the first stage that is not done: what it decides, what to read, what to run, which references to study and what is open. It keeps no state, so a stage undone by a later change comes back, and a session that starts again knows where it is. `--all` lists the stages: sixteen for a page or a site, only those that apply for a section.
- **The words before the markup** ([writing.md](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/skills/form-and-force/references/writing.md), `copy.mjs`). `.ff/copy.json` says what this is in one plain sentence, the one action, the limit the page admits, and for each section what is seen, a heading, a lead and the facts it stands on. `check` refuses an opening that does not say what this is, a heading that names a drawer, a section a rival could print, a sentence longer than the voice allows, and any figure or claim that is in no fact. There is no reason that lifts the last one.
- **The page against its words** (`copy.mjs page`): headings that were lost or written while building, counts and prizes that came from nowhere, links that do not say where they go. The gate runs both checks, and each act of the score, and so each builder, starts with the words of its section. A plan made before 0.5.2 has no draft and is not asked for one.
- **References by stage** (`force.mjs packet --stage sketch|motion|build`). A sketch gets principles and no file names, the signature gets the motion reference beside the moment it serves, the build gets sources, needs and limits.
- **Three measures of one system** in `taste.mjs measure`: builds of button, corner radii, and text that stands 3 to 12 px beside an edge the rest shares. None fires on the 33 layouts, experiences, examples and other test pages they were tried on; all three fire on the new page that has the faults.
- **How each section stands** (`compose.mjs`, `.ff/layout.json`). `init` names the shape of each section's content with its reason (a sequence, a comparison, a price, an archive…) and offers three layouts, far from each other, from the neighbours and from recent projects; the same seed gives the same three. `draw` shows them as boxes, wide and narrow, with the page's own headings. `check` refuses cards by default, neighbours that stand alike, a phone that only stacks and a layout that says nothing with its heading covered. A reason from the subject answers any of them.
- **The improver** (`compose.mjs read <file|url>`), for any page, with or without a job. It measures how every section of a rendered page stands, names what repeats, says what drifted from the plan, and proposes three other layouts for the sections it names.
- **A composition grammar** (`grammar.json`, [composition.md](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/skills/form-and-force/references/composition.md) §14): ten properties, thirteen content shapes, 58 layouts described in them. Every shape has three that need no picture; where fewer can hold a content, the tool says so.
- **How a page opens, by its reason** (`compose.mjs openings`). 41 ways to open a page, each with when it is true, what it needs, its usual fault and its phone. A brief gets three, never the two that every page opens with unless they are asked for.
- **A question about habit.** `compose.mjs check` remembers layouts and openings by project. The same one twice in six for the same kind of site, or half of an earlier page again, is refused; for another kind of site it is asked about. A reason from the subject answers it.
- **42 parts and layouts from Taste Skill 2.6** (MIT, commit `bada7b70`): ten held scenes on one stage (`pull-back`, `letter-flood`, `through-type`, `full-stop`, `panels-lock`, `into-the-mark`, `two-windows`, `through-cloud`, `drum`, `rising-columns`), six grounds and picture treatments (`engraving`, `halftone`, `reeded-glass`, `dot-terrain`, `pool-light`, `window-light`), six working parts (`tabs`, `form-states`, `lightbox`, `copy-line`, `split-flap`, `held-side`), sixteen sections and four openings. Each file names its source, the commit and what was changed; `force.mjs validate` refuses one that does not, `kit.mjs add` brings the licence along, and the [notices](THIRD_PARTY_NOTICES.md#taste-skill) list them all from the catalogue. No photograph, font or icon file was taken.
- **40 parts, layouts and pages of our own.** A sentence that is the form, a paragraph that points into its picture, one text at three true lengths, a page that weighs itself; years as the rings of a tree, a cloth woven from a name, a folded plan, a turned thing drawn from its own section and cut open (`cut-and-whole`); a programme, a walk and a row of things at their true distances and sizes; a name whose letters are doors, a house cut open whose rooms are the work; two complete pages, `kept-orchard` and `one-night-guide`. All in the [record](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/docs/development/taste-kit.md#what-was-made-here).
- **Seven sections in the kit**, a kind of their own: `parting-lines`, `sorted-by-the-question`, `camera-on-the-thing`, `price-as-a-line`, `is-anybody-there`, `two-clocks` and `three-distances`, for services, an archive, an object, pricing, contact, a process and a case.
- **Six parts**: `part-lines`, `regroup`, `view-travel`, `cost-lines` and `open-hours`, and the surface `raking-light`, which lights a photographed surface from the side with a lamp the hand carries. Each works from the keyboard, at 390 and with reduced motion, and cleans up.
- **`hung-prints`**, a kit surface: pictures hang as sheets of paper held at two corners. Scrolling past stirs the air, each sheet bends, catches the light and settles, and the one under the hand or the focus lifts its edge. The links, captions and alt texts are the page's own, it draws nothing once it has settled, and reduced motion gets one still, lit frame.
- **Seven sizes of thing.** Every entry says whether it is a layout, a section, an effect, a sequence, a component, a primitive or a complete experience, and a brief for one is not answered with another (`force.mjs list --level`).
- **`draw.mjs`**: objects from their real measures with the measures on them, a ground from a client's initials or mark, and the real streets, water and houses round a point from OpenStreetMap, credited. In the page's three colours.
- **Icons** (`assets.mjs icons`): a few symbols of one open family at one weight of line, from pinned versions checked by SHA-256, in one file with the licence beside it. A second family is refused.
- **A design that arrives as a picture** ([project-modes §18](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/skills/form-and-force/references/project-modes.md)): how to measure a screenshot or a generated image, what it cannot tell, and how to compare the build with it. `route.mjs --needs picture` leads there.
- **Eleven questions about craft** in `slop_scan.mjs`: a lift under every pointer, a slow answer, a curve that overshoots, a drawing that does not say what it shows.
- **The even scroll** in `audit_page.mjs`: how many frames came late at a steady speed, and over which section.

### Changed
- **An idea that was found gets references too.** 0.5.1 left them to be asked for, one beat at a time, and nothing asked. They come after the ideas hold, never before, and no two frames study the same one. The gate asks for a verdict on them, as it did for dealt frames.
- **The layout is a stage of the build.** It comes after the sketch and before the score, and the gate asks for it (`layout`) and for the reading of the built page (`sections`). A plan made by an earlier version has neither and is not asked. Each builder's hand-off says how its section stands.
- **F.O.R.C.E. serves one section.** A brief that names a section wants that section and not the rest of the site, and stands on a layout made for it where the kit has one. `force.mjs check` renders the sections and compares each with what the grammar says of it.
- **The catalogue is read by level**, by section and by site (`force.mjs list`), and a brief that names a thing ("a cutaway", "in four glazes") gets the part made for it.
- **The retrieval benchmark grew from 32 cases to 53.** The new ones were written with the rules they guard, so they catch regressions and prove nothing more. `view-travel` was added to what is acceptable for the shop.
- **`kit.mjs add` brings what a part stands on**: the shared stage and grounds, and a licence where one is owed. Asked for a section, it says what a section is for.
- **`force.mjs check` reads four pages at a time** (`--at-once`): 76 pages in one minute instead of two.
- **The anti-clone check knows the sections.** One pasted into a page is named by its source, also without its attribute.
- **`page-transition` can carry a picture.** From an index into a case, the pressed picture grows into the next page's lead picture (`data-ff-carry`, `data-ff-carried`), in browsers with view transitions between pages. The panel stays for the rest.
- **The reading of clipped letters** no longer counts a heading that a held scene has not brought in yet, nor text inside a closed `<details>`.
- `assets/page-plan.md` keeps the conventions and the media plan. The section ledger that was filled in by hand is gone: the tool has it.
- `SKILL.md` hands the order of the work to `next.mjs` and is shorter where the tool now speaks.
- The lists of worn words moved to one module (`lexicon.mjs`) that `slop_scan` and `copy` share.

### Fixed
- `force.mjs query --frame <X>` ended in a stack trace for every frame that came from a found idea, and `packet` told the reader that the plan was made by an older version.
- A coded surface that asked for its next frame while it drew the current one was given two, then four, until the page stopped answering. No part of the kit did so; one written for a project could.
- `force.mjs check` could read a page before the first picture of its surface, and gave two answers for one page in a cold browser. It waits for the canvas now.
- `plate-register` kept the photograph transparent for as long as its plates played, and on a machine with half-second frames they played for most of a minute. The scene has a limit in real time now.
- The checks for hidden content look again for three seconds before they call a picture hidden: a busy machine plays an entrance late.
- "A pricing section for a scheduling tool" was read as a whole site. A section that is named is one part of a page.
- "Opening hours" was read as a wish for an opening screen.

## [0.5.1] - 2026-12-22

The concept engine. 0.5.0 made choices concrete by dealing them from fixed tables, and its sites were polished and alike: one brief over 40 seeds gave 4 type pairs, 3 palettes and the same signature part in 120 of 120 frames, on layouts pasted from the kit. Now the model invents an idea from the brand's own facts, scripts refuse the ones that would fit anybody, and the kit carries out the one that is chosen.

Then taste and flow. The two sites built with the concept engine had an idea and no restraint: every section was made as well as it could be, nobody had decided what to leave out, and nothing led from one section to the next. Now each site writes down what it will never do before it is drawn, is composed as one score with a single moment that is proven alone, and is judged blind in rounds that can only go up. None of it has been measured against people yet: see [the roadmap](ROADMAP.md).

### Added
- **The taste brief** ([taste.md](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/skills/form-and-force/references/taste.md), `taste.mjs`). Before the first sketch of a page or a site: the one idea, three things it always does and three it never does, where it spends and where it holds back, the sector's cliché and the one after it, a voice, and a ledger with one job, one leading thing and a number of words for each section. The brand's name is crossed out and the lines are read again. What a rival could sign is refused, and the sketch files are not written before it holds.
- **A taste reference with tests.** Twelve parts of a page (dominance, grouping, type, colour, space, imagery, motion, words, small details and more), each with its principle, tests, the usual fault and its repair, and sources. It loads for every real site.
- **24 studied relationships, in words** (`moves.json`): what work that lasts does with one kind of fact, and what it costs. An agent may borrow the relationship and never a layout.
- **Rounds that only go up** (`review.mjs`). Three fresh jurors, for art direction, type and colour, and motion and interaction, first sort six pairs whose answers are known. Then they compare the round with the best so far without being told which is which, and only then give marks. A round that is not chosen does not replace the best one, whose source is kept. The builder seals its own prediction first, and says what it took away. After three rounds without a pass the user decides.
- **25 taste measures on the rendered page** (`taste.mjs measure`): how far the leading thing leads, whether groups group, how the accent is spent, the measure of a line, the words on a screen, quotes and dashes. Each value says whether it has a source or is a default. What fires is a question that a reason from the subject answers.
- **Decisions of taste are remembered**, and a run that repeats more than half of a recent one is sent back, so that no house style grows.
- **The page as a score** ([flow.md](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/skills/form-and-force/references/flow.md), `flow.mjs`). Acts in an order, each with a job, a loudness and a length; one signature that comes back changed; one thread that opens and closes the page; a hand-off between every two acts, from 20 ways in six groups; twelve page shapes, each with a rule the score is checked against. It may spend what the taste brief allows. Three scores of different shape, verb and fact are written, and a fresh critic chooses one without names.
- **A signature chosen by eye and proven alone.** Three rough films, picked blind by checked jurors. The winner is built at full finish by itself and judged on film before a page is built round it.
- **The storyboard** (`storyboard.mjs`): every act and every hand-off as a frame at 1440 and 390, read as one strip by a fresh juror before anybody builds.
- **Several builders, one hand** (`flow.mjs handoff`, `assemble.mjs`, `seams.mjs`). Each builder gets its acts and their words, the taste brief, the frames of its acts and both hand-offs, one page of rules, what the lead decided for everybody, and a contract that is read from the code of the shared stage. An act is tried alone on a bench. The acts are checked and joined by a tool, their real lengths are measured, every hand-off is laid side by side, and something has to come out before the page is finished.
- **One stage for the whole page** (`assets/stage/ff-stage.js`): one clock, one WebGL canvas, one scroller, values handed from act to act, reduced motion and clean-up. A scene that has not changed is not drawn again.
- **Scanned surfaces, light and models** (`assets.mjs material`) from Poly Haven and ambientCG, both CC0, with the checksum where the library gives one and a credit line for each file. Material that jurors mark low twice has to change its source; another shader does not count.
- **Taste and production in the jury's report**, beside the ten dimensions. A page whose taste review has not passed cannot ship, whatever its total.
- **A film can wait for its moment.** `motion_strip.mjs --before scroll:<px> --until <selector>` goes to a place on the page and films from when something has come. The strongest moment of a page is often one that takes a while, and it could not be filmed before.
- **The films can use the graphics chip.** `FF_GL=gpu` draws WebGL pages with it. One film of a heavy scene took 40 seconds without and 13 with it.
- **[Taste and flow](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/docs/guides/taste-and-flow.md)**, a guide, and two studies of the sources behind it: [taste](research/TASTE_RESEARCH.md) and [flow](research/FLOW_RESEARCH.md). Taste Skill was read from its source. Its mechanisms are credited in the [notices](THIRD_PARTY_NOTICES.md), and nothing was copied.
- **The concept stage** ([concept.md](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/skills/form-and-force/references/concept.md), `concept.mjs`, `concept.json`, `concept_check.mjs`). For a page or a site, `start.mjs` no longer deals three frames: it asks for at least a dozen ideas, each grown from a named fact of the subject by one of the recorded moves, keeps the ones that survive, and pushes three into full treatments with an opening, a signature moment and the places where the idea works again. A script refuses an idea that stands on no fact or still works with a rival's name on it, a worn-out move without a reason, two treatments that are one idea, and whatever the brief ruled out.
- **First answers are spent.** The first answers to eight fixed questions are written down before any idea is kept, and a script refuses them, and the facts they stand on, under any other wording it recognises. Ten recorded runs of one brief filled 25 of 30 treatments with three ideas; this is the answer to that. [Run once on two similar briefs](research/CONCEPT_RESEARCH.md#two-similar-briefs-one-after-the-other), it caught the repeats, and a model got round it by rewriting its first answers; they are now kept from the moment they pass.
- **A critic with a fresh eye.** It writes the six ideas it expects before it reads the treatments, then marks each one out of 100. Under 70, or expected, a treatment does not go on.
- **The propose stage** (`propose.mjs`). Type, palette, motion and kit parts are proposed for each treatment with a reason, checked against the same libraries that used to be dealt, and dealt only where three tries fail, which the plan then says. `request.json` carries a schema for every answer.
- **The anti-clone check** (`layout_signature.mjs`, `layouts.json`). Sketches start from an empty page. A sketch or a build that stands where one of the kit's layouts stands is refused, from its source and as rendered ([calibration](research/INSTRUMENT_CALIBRATION.md)).
- **The idea in the jury** (`jury_score.mjs`, rubric version 3): a tenth mark for the concept, with a minimum of its own, and a cold read that has to name the idea from the page alone. Pictures with no reason to be on this brand's site disqualify it.
- **`tooling/variety.mjs`** and the [variety eval](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/evals/variety-across-runs/prompt.md): how many different ideas, typefaces, palettes and movements the same brief gets across runs, counted by what the ideas say.
- **Research:** [concept research](research/CONCEPT_RESEARCH.md), on how a brand fact becomes an idea, and what ten runs had in common.
- **Limits a job can change.** `start.mjs --limits "surfaces=1,images-kb=6000"` sets the budget of kit parts, surfaces, picture and script weight, and jury rounds for one project. Every check reads them, and the plan, the audit and the gate name them. [Every hard limit](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/docs/development/limits.md) is listed with the reason it is there.
- **Two worked examples**, each a whole site with its facts, seeds, treatments, critic's marks, sketches and jury: [`examples/visionpilot`](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/examples/visionpilot/README.md), from one sentence, and [`examples/harbour-road`](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/examples/harbour-road/README.md), a quiet site for a small practice. Neither passed its first jury round, and their pages say why.

### Changed
- **`SKILL.md` opens with taste**, and a page is a score instead of a stack of sections. Still under 4,500 tokens.
- **The finish gate asks for every stage of a scored build**: the taste brief, the chosen score, the signature's film and spike, the storyboard, the integration and the taste review. A build that skipped one cannot finish as if it had passed.
- **The critic of the ideas writes down what it expects before it sees them.** Its brief is two pages now, and the ideas are on the second.
- **The finish gate goes by content, not by the clock**: evidence counts while the source it looked at has the same digest. It lets through a turn that changed nothing of the site, and checks that the idea's moments are on the page.
- **Kit layouts and experiences are references to study.** Nothing copies them into a project any more.
- **The history keeps the idea of each project**, and a later project cannot repeat it. Only a choice is remembered, not a proposal.
- **Every register has six or more colour strategies, and every run is dealt one.** The quiet register had two, so three different treatments could never pass; now there are eight in all, with a painted room and ink alone as new ones. Ten recorded runs spent colour three ways. With one strategy dealt to each run, the same ten sets of ideas spent it seven ways ([measured](research/CONCEPT_RESEARCH.md#colour-measured-again)).
- **The uniqueness check** accepts a build that left its frame on purpose when the frame records what changed and why; the interaction check accepts a stated exception for reduced motion, and looks twice before it calls an opening a loop that never stops.
- **The finish gate holds an idle build for 96 hours**, up from 36, so that one left over a weekend is not let go. An interaction inventory can wait up to 10 seconds for a movement the page drives itself.
- **The rendered clone check** gives little weight to a picture that fills both screens, which had made a sketch drawn from nothing look like a copy.

### Removed
- **The kit's 14 photographs.** They were public-domain pictures of space, deserts and ice, and they turned up on sites they had nothing to do with. Drawn placeholders say what belongs in each place, and a photograph or a film in the kit is now a validation error.

### Fixed
- **Evidence written by two tools at once** is kept. One of the lines used to be lost. Judgements stay in the log however many checks follow them, and `start.mjs --force` lays the log of the last job aside, so that a new job does not begin with its marks.
- **Words that are cut away by a `clip-path`** are no longer reported as words nobody can read over a picture.
- **The audit waits for a scene to have its turn.** A caption in a scene held by `position: sticky` was called never revealed when its turn fell between two scroll steps, and a line still rising out of its mask was called cut off. A line that stays cut inside a mask used to be missed, because the audit scrolled the mask itself; now it is named.
- **Film strips, the first screens and the page plan no longer print the address of their page.** In a blind choice it could tell the juror which version was which.
- **What the finishing hand takes out in an act counts** after the acts are joined again. The page as it was first joined stays as the reference for as long as the score is the same.
- **Every picture is taken at rest.** The audit photographed each screen a third of a second after it scrolled there, and the seams after two thirds, so that a scene that plays by itself was judged half way: a closing name still open, a result still transparent. They wait until the screen stands still now, and a scroll film ends with the picture at rest.
- **The first screen of the page plan is the top of the page.** After the audit had turned the wheel, a page with smooth scrolling was still gliding and took the jump to the top back, so at desktop widths the first picture, and what was measured in it, came from further down. The audit now looks whether the page stayed where it was put.
- **A juror marks both rounds.** It compared X with Y without being told which was new, and then marked "the page" under its own name, so that it could tell. Both are marked now, under names that do not say, and the same eyes give the best round so far its marks again.
- **An act that fails takes no other act with it.** What one act hands to the shared stage runs inside another act, and an error there used to stop that one instead.
- **A picture search** asks Openverse for no more than it gives without an account, and reads a second page when it needs one. It used to be refused.
- **Checking a proposal while the critic is still reading** does not count as one of the three tries.
- **The guide to the jury** listed the marks of 0.5.0. It lists the ten that the tool uses.
- **Activation**: a question or an engineering task with a design word in it ("Make the pricing page load faster") no longer starts the creative workflow, and the stop hook no longer blocks a plain answer.
- **What the brief rules out** now holds through type, motion and parts: 0.5.0 gave GSAP and WebGL parts to briefs that had refused them, and the gate then asked for them.
- **Who "practice" is**: a clinic, a surgery, an orthodontist or a dental practice is read as a service that people book, not as a design studio; an architecture or design practice still is one. A website builder is not a building firm.
- **The kit's loader** is safe to import on a server, to pause and to unmount, and plays entrances after a change of route; springs, leave durations and stagger decay reach GSAP; the stream, trail and travelling-picture parts clean up after themselves; library files carry integrity hashes.
- **Tools**: `browser.mjs setup` says it is done only when a browser has started, installs the exact driver version the tools are tested with, and finds a browser on `PATH`; `palette.mjs` and `sketch_board.mjs` refuse options they do not know, `start.mjs choose --css` takes a folder, and a yellow colour field stays yellow.
- **The page audit** draws one page before it starts timing. The first width used to be charged for the browser's own start: one page's largest paint read 4.7 s at 390 px and reads 1.0 s.
- **The page audit** reads where the opening's words stand from the page's headline. It used the largest text on the screen, so a price in a corner could turn a page into a "centred stack". A list that is set larger than its headline still counts as the opening.
- **The page audit** exits 1 for a page that cannot be opened and 2 for a file that does not exist. It used to measure the browser's own error page and exit 0. The motion strip refuses an error page too.
- **The page audit** says which of its checks broke on a page. A broken check used to look the same as a clean one.
- **Words under a drawing**: `text-over-picture` reads inline SVG drawings, behind the words or over them. A form field is no longer reported as an empty box.
- **Bad input** ends in one sentence. Every tool refuses an option it does not know and an option without its value, and an answer file of the wrong shape is named where it is wrong. Several used to end in a stack trace or carry on as if the option had been obeyed. A brief without a word in it is refused.
- **The interaction check** plays `.ff/interactions.json` when there is one. Without `--plan` it used to pass with 0 of 0.
- **A job opened with 0.5.0** can still choose its frame; [upgrading](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/docs/troubleshooting.md#upgrading-from-050) says what else changes.
- **The kit check** looks at a `material-seam` while it is open. A closed seam draws nothing, so the check failed a page now and then although the part was fine.
- **The motion strip** lists every animation that starts, also one that begins and ends between two pictures. Those used to be missing from the list.
- **Two runs in the same second** no longer write into one evidence folder.
- **The uniqueness report** leaves out the builder's reason for a change of direction, because the juror reads that report.
- **A search bar or a bar chart** no longer makes a brief a restaurant site.
- **Contact sheets** wrap a row that is wider than the picture can be, which used to repeat itself.
- **Evals**: graders failed pages that handle reduced motion and clean-up through the kit's own parts, and looked for steps that no longer exist.

## [0.5.0] - 2026-12-18

Execution. 0.4.0 had a sound method and still produced the same page as no skill at all: measured on real sessions, the skill was loaded for none of twelve ordinary requests, and when it was loaded its deal was run and then ignored, so the typeface, palette, layout and motion were chosen by the model while it wrote CSS (Instrument Serif, cream and terracotta, no images, no motion, in two different setups). This version makes the method execute: it is loaded by a hook before the first file, starts from one command that turns the brief into frames concrete enough to build, retrieves for each frame a few references that fit it (F.O.R.C.E.) including a layout its sketch starts from, builds from a tested kit of GSAP and WebGL parts, finds real or honestly generated pictures, and keeps the session open until the evidence says it is finished. The diagnosis, the measurements and what Taste does differently are in the [execution study](research/EXECUTION_STUDY.md). The method changes, so this is a minor version. One page was taken through every tool during development, to test the tools; no comparison and no paid model evaluation has been run on it.

### Added
- **Activation by hook.** `hooks/hooks.json` runs `activate.mjs` on every prompt (`UserPromptSubmit`): a deterministic classifier that recognises a design request in ordinary words, including a brief with no verb ("Landing page for a SaaS product") and one that rules motion out ("no WebGL", "a motion designer"), and adds one instruction naming the scope. Engineering tasks, questions, writing, and reports that something is broken, slow or down are left alone. Measured on 0.4.0, the hook took activation from 0 of 12 to 12 of 12, with no false positive ([execution study](research/EXECUTION_STUDY.md#1-what-was-measured)).
- **`start.mjs`**: one command from the brief to a plan. It works out the site type (`sites.json`, thirteen playbooks), the register and the scope; deals structurally different frames; and gives each a type pairing with font links (`type.json`, 86 faces, the common defaults dealt only when nothing else fits), a palette as contrast-checked OKLCH tokens (`palette.mjs`, six strategies, hue drawn away from the defaults and recent projects), motion tokens, an imagery plan, the sections the site type expects, and its references. It writes the plan, the direction file with the cards and the twin filled in, one sketch per frame wired to its fonts, tokens and kit, and arms the gate. `choose` commits a frame and writes a tokens file.
- **F.O.R.C.E.** (`force.mjs`, `force.json`, `catalog.json`): retrieval of at most three references per frame from a catalogue of 70 entries. It fingerprints the brief into explicit wants, inferences and unknowns; removes only what an explicit constraint forbids; ranks on seven weighted dimensions (purpose 23, composition 18, visual direction 18, motion 18, trigger 8, technique 8, quality 7, with profiles for portfolio, editorial, SaaS, motion and shader work), leaving unknown preferences unscored; shortlists five and triangulates a structural anchor, a motion specialist and a visual direction by maximal marginal relevance (λ 0.25), each only on evidence; retries once with the inferences relaxed; and prints a packet of about 800 tokens instead of the catalogue's 37,095. Results are cached by the catalogue's content hash. `feedback` records a verdict per reference and `review` proposes changes for a person; nothing moves a weight on its own ([kit.md §9](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/skills/form-and-force/references/kit.md#9-force-retrieving-references)).
- **Fifteen layouts** (`assets/kit/compositions/`): the index as the first screen, a monolith opening, a still field against moving evidence, a margin column, a perimeter frame, a contact sheet, bands in a ratio series, one object measured on the page, an overlapping pair, the working interface staged off the grid, one Swiss axis, a broadsheet, a salon wall at true scale, a strip along one horizon, and a plan with its key. A whole page always stands on a layout or an experience; only a section may stand on a part. Each is a runnable page with a `<style data-ff-layout>` block that seeds a sketch and a declared opening that `force.mjs check` measures at 1440 and 390; the sketch inherits it as its declared structure, so the uniqueness gate holds the build to it.
- **Three experiences** (`assets/kit/experiences/`): complete pages that combine a layout with several parts (a studio index, an aperture chronicle, a margin long read), with public-domain photographs and labelled sample text.
- **The kit** (`assets/kit/`, `kit.mjs`): 38 GSAP moments and 12 WebGL and canvas surfaces, mounted by `data-ff` attributes and given their look by the project's tokens. They cover the page arriving (makers that place the real layout, a ruled grid, a loader), words, sequences held on screen, images compared and transformed (a liquid opening, a lens, a picture that breaks into its pieces and settles as the next, an edge that behaves like the subject's material, colour plates pulled into register), finding things, lines and drawings, grounds made in code, and the pointer, menu and route changes. [kit.md](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/skills/form-and-force/references/kit.md#3-the-parts-by-job) lists them by job. Fourteen public-domain NASA and NACA photographs, each credited, show the parts on real pictures. Two treatments (duotone, grain) are CSS. Every part has a still state, a narrow state and a clean-up; `kit.mjs check` plays a page at two widths, with reduced motion and after destroy, and fails a part that does not mount, content left hidden, a surface that draws nothing, a planned part that is missing or a leak.
- **`assets.mjs`**: licensed photographs from Openverse and Wikimedia Commons (CC0, public domain, CC BY, CC BY-SA only) with a contact sheet to choose from and the credit each requires, and generated stills from the kit's surfaces in the page's palette, labelled as generated and sample ([imagery sourcing](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/skills/form-and-force/references/imagery-sourcing.md)).
- **The finish gate** (`gate.mjs`, a `Stop` hook) and **the evidence log** (`evidence.mjs`): every rendered tool records what it ran, when and what it found in `.ff/evidence.json`; the gate requires each to have run after the last change to the page's sources, and for L and XL a verdict on each reference the chosen frame was handed and a jury that ships it. It never traps a session: it acts only where a build was started, lets through a stop that changes nothing, every stop after eight blocks and a question to the user, and `--done` with the user's words disarms it.
- **A browser in any project.** `browser.mjs` finds Playwright in the project, `FF_PLAYWRIGHT_DIR` or the skill's own cache, and drives the Chrome, Edge, Chromium or Brave already installed; `doctor` says what is found and `setup` installs the driver into the cache.
- **Rendered detectors for the execution defaults**: one fade-up for every block that reveals (`uniform-reveal`, measured by scrolling a fresh page), a common display face on the rendered headline (`common-type`), and four default palettes measured in OKLab (`default-palette`: cream and terracotta, near-black and violet, near-black and lime, white and saturated blue). `uniqueness.mjs` fails a loud register on the first. Further questions name one heading-over-grid mould, the same split three times, a page with no second scene, text-heavy pages, boxed-in content, icon rows, unsupported figures, stock actions, glows, empty boxes and text that the picture under it makes hard to read. They are tuned on fixture pages only ([instrument calibration](research/INSTRUMENT_CALIBRATION.md#the-questions-added-in-05)).
- **Copy rules in `slop_scan.mjs`**, read only on the words a visitor sees: generation residue and a page written in the generated register are C findings; one register word, a "not X, but Y" headline, a three-item headline, stock section headings and names from the default cast are triggers that need a reason. More stock phrases join the clichés.
- **References:** [kit.md](skills/form-and-force/references/kit.md) (the parts by job, choosing, GSAP and Lenis practice, WebGL, layouts and experiences, F.O.R.C.E., frameworks, writing an entry, checking), [site-types.md](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/skills/form-and-force/references/site-types.md) and [imagery-sourcing.md](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/skills/form-and-force/references/imagery-sourcing.md).
- **Research:** the [execution study](research/EXECUTION_STUDY.md): the measured sessions, eight root causes, Taste read from its source at a pinned commit (ideas reimplemented, nothing copied), and what is not proven. The [anti-slop taxonomy](research/ANTI_SLOP_TAXONOMY.md) gains the execution defaults and the copy families.
- **Tests:** `tests/test_execution_engine.py` and `tests/test_force.py` (fingerprint, filtering, ranking, limits, triangulation, caches, packets, validation against invented metadata, feedback that changes nothing, the gate's verdict check, copy rules, and rendered checks of the layouts, experiences and new parts), and a reviewed retrieval benchmark, `tests/fixtures/force/bench.json`: 32 briefs, each with the entries a person judged acceptable for each role. `tooling/check_type.py` checks on demand that every dealt typeface is still served.

### Changed
- **`SKILL.md`** starts with `start.mjs` and names the seven reasons a build failed in 0.4.0, each with the mechanism that answers it; it builds with the kit and its assets and finishes at the gate. Still under 4,500 tokens.
- **Rendered tools** write their output under `.ff/evidence/` inside a build (elsewhere, still to the system's temporary directory) and record a summary for the gate. `audit_page.mjs` lists the floor's hard blockers and measures how things enter, and accepts `--reduced` (the pass already ran by default).
- **`jury_score.mjs`** refuses a jury record that claims better floor, uniqueness or interaction results than the evidence log recorded, and a failed motion check that no finding mentions.
- **The imagery, motion and creative-coding references** route to the kit and to `assets.mjs` before writing a moment or a shader from memory.
- **`jury.md` §8** lists every new question with its calibration status: fixture pages only.
- **`audit_page.mjs`** holds a page to a weight limit, names cut-off text, and records which widths it looked at; the gate requires the jury's widths, reduced motion and the pictures the plan owes.
- **The validator** accepts the kit's photographs only with a complete credit and a public-domain or CC0 licence, and checks the syntax of the scripts in parallel.

### Fixed
- **Scripts run through a symlink did nothing.** Ten tools compared their own path with `argv[1]` without resolving links, so run from a linked plugin folder (or from `/var` on macOS) they exited 0 without output. They compare real paths now.
- **`force.mjs feedback --gap`** read its text as a reference id; **`force.mjs fingerprint --site <unknown>`** crashed instead of saying so.
- **`slop_scan.mjs`** read words inside scripts, styles and comments as copy.
- **`audit_page.mjs`** reported keyboard focus as off-screen on a page with smooth scrolling, because it looked before the scroll arrived, and reported a transparent native input under a drawn control as invisible even when the drawing shows the focus.

## [0.4.0] - 2026-12-13

Visual excellence and interaction reliability. 0.3.0 could reject a generic page; it could not tell a costume from a direction, and it could not tell whether an animation still worked after the first time. This version bounds how far an idea is pushed, re-weights the jury toward what makes a finished site excellent, proves that interactions fire by doing them, adds what the method lacked about components, sections, images and transitions, and lets the work learn between stages and between projects without the instructions growing. The method changes, so this is a minor version. No paid model evaluation has been run on it.

### Added
- **Bounded distinctiveness.** The direction file names the category's conventions a visitor relies on and keeps or bends each with a reason (`subject.expectations`), and each frame says where its device is spent (`spend`) and what it leaves plain (`restraint`). `direction_check.mjs` fails a device spent in every section, or every convention bent, outside Radical, and warns above the register's usual share. An editorial agency's site can read as editorial without becoming a magazine ([direction.md §3](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/skills/form-and-force/references/direction.md#conventions-to-keep-and-where-the-device-is-spent)). Every project mode names the conventions it keeps.
- **`interaction_check.mjs`**, which plays the trigger inventory (`.ff/interactions.json`) in a real browser: once, repeated, interrupted, at every width (a narrow one as a touch device) and under reduced motion, waiting until nothing is animating instead of sleeping. It reports a trigger that does not reach its state, listeners, observers, intervals, tweens or ScrollTriggers that grow from one cycle to the next, and a page left invalid by an interruption. Without an inventory it still probes for errors on load, handlers attached twice, animation frames at rest, content never revealed, and disclosures, tabs and dialogs that do not open, close or keep focus. Its probes live in a new shared module, `page_probes.mjs`.
- **`feedback.mjs`**: a checkpoint after each milestone, in five observations and about 120 tokens (FEEDBACK, KEEP, FIX, LEARN, NEXT), from evidence that was looked at, with defects kept apart from suggestions and fixes tracked until they are done. Lessons are kept in five classes: a client's preferences stay in the project, and the rest go to a small local store (`~/.form-and-force/lessons.json`) as candidates that become principles only when a second project or a person confirms them. Similar lessons merge, unconfirmed ones expire, and the store keeps a fixed budget. Nothing leaves the machine.
- **Three checks in `audit_page.mjs`** for what a still image hides: content that never becomes visible once scrolled into view (with full and with reduced motion), images stretched out of proportion or shown larger than their files, and a page that scrolls inside an element, so the evidence saw one screen.
- **`references/component-craft.md`**: building a component in two layers, a reliable interaction foundation and a visual construction made for the project; reasoning from the content before choosing a pattern; navigation, media, sliders, marquees, disclosure, tabs, filters, forms, buttons, cursors, text and loaders; a finish checklist.
- **`references/craft-curriculum.md`**: how award juries judge and how this skill differs, and twelve disciplines of a finished site, each as a principle, why it works, when it applies, how to build it and how it fails. It names no site and copies no work.
- **New sections in the references:** composing every section from its content and a section ledger (composition §12–13); the media plan, sourcing and rights, and presenting images (colour-and-imagery §12–14); the motion system's roles and triggers (motion-direction §13); proving that every trigger fires, and route transitions with re-initialisation (motion-craft §15–16); feedback between stages and the lessons kept (repository-workflow §10).
- **`assets/page-plan.md`**: the conventions kept, a ledger with one row per section and a media plan with one row per image, written before building L and XL work. The motion score gains a trigger inventory and the component spec a finish list.
- **Research:** a study of complete award-recognised sites ([site study](research/SITE_STUDY.md)) and of a public component library's catalogue, licence and gaps ([component research](research/COMPONENT_RESEARCH.md)). Only principles were taken: no code, markup, assets or copy. The awards' published criteria were re-read from their own pages.
- **Tests:** `tests/test_feedback.py`; a fixture pair for the interaction check (`interactions-sound.html`, `interactions-broken.html` with one planted defect per probe, and `tests/fixtures/interactions/harbour.json`); a page of images presented well and badly; cases for the costume, the conventions, the new rubric, the interaction check's hold on the jury, and malformed input.

### Changed
- **The jury marks nine dimensions**: art direction 16, composition 14, motion and transitions 16, imagery and media 12, components and interaction 12, specificity and coherence 10, typography 7, originality 5, finish 8. It still ships at 86, now with art direction at least 12, composition 10, motion 12, components 9 and specificity 8. Originality is small because the twin test, the uniqueness gate and the disqualifiers already reject generic work: a page can be original and fail, but it cannot be generic and pass. Weak originality still redirects. A record on the first rubric is refused with a pointer to a new template, since its weights cannot be converted honestly.
- **Broken animation states** are a disqualifier, the fourteenth. The jury's evidence includes the interaction check: when it fails, the failure must be recorded as a disqualifier and the components mark cannot be strong, and a strong components mark must cite what was operated. The cold read asks what a visitor came to do.
- **The verdict follows the cause**: art direction, composition or motion under its minimum is rework; components under its minimum is refinement.
- **Routes:** L and XL work reads the curriculum and fills the page plan; every build reads the component craft's foundation and the floor reads the trigger proof; a `transitions` need routes page and route transitions.
- **Floor gates G7 and G8** cite the interaction check as evidence.

### Fixed
- **A jury record, direction file or history that was valid JSON but not an object** crashed `jury_score.mjs` and `direction_check.mjs` with a TypeError (exit 1, the code for a failed check), or was read as an empty direction that failed. `deal.mjs record --direction` and `uniqueness.mjs` had the same assumption. Each now says what the file should be, and exits 2.
- **`deal.mjs --register Composed`** said the register was required, because the value was compared without lowering its case. Registers are read in any case, and a wrong one is named.
- **`motion_strip.mjs --clip`** was ignored for `load` and `scroll`: the clip was computed only around an element trigger. It now frames the selector for every trigger. Out-of-range `--frames`, `--span` and `--wait` are refused before a browser opens.
- **Pages that scroll inside an element** were measured as one screen long, and their flatplans looked like one-screen pages. The audit names the scrolling element and says the evidence is partial.
- **Documentation that disagreed with the code:** the research still said the jury marks ten dimensions and pointed at dimensions that no longer exist; the reviewing guide named a "concept dimension" the rubric does not have; `jury_score.mjs rubric` printed the top band as 95–99%, leaving out full marks.

## [0.3.0] - 2026-12-12

Design intelligence. The method gains what 0.2.3 lacked to keep projects apart and to make the jury's judgement checkable: reading routes held as data, a narrative card in every hand, a check on written directions before they are drawn, a structural signature of the built page with a uniqueness gate, and a jury that marks eight dimensions out of 100 and has its verdict computed from the marks. The diagnosis, the comparison with another public design skill, and what is still unproven are in [design intelligence](research/DESIGN_INTELLIGENCE.md). The method changes, so this is a minor version. No paid model evaluation has been run on it.

### Added
- **Reading routes** (`scripts/routes.json`, `scripts/route.mjs`). Which reference is read, which sections, before which stage, for each scope, mode and kind of work. `route.mjs check` proves that every reference and template is reachable, that every section named exists, and that no mode both adds and skips a file. `SKILL.md` is a router: its loading table is replaced by the route.
- **Narratives**: 12 cards in 6 families in `deck.json`, the order the page is read in. Every frame is dealt one, from a different family, away from the last two hands; `deal.mjs swap --part narrative` swaps one. Narratives are drawn after the other cards, so an existing seed deals the same lenses, structures and media as before.
- **A subject model.** The facts are written as facts, assumptions and unknowns, and only facts can carry a device.
- **`direction_check.mjs`**, run on `.ff/direction.json` before sketching: refuses a mood instead of a device, a device carried only by assumptions, too few facts, two frames from one family or one structure, a frame that is the twin in a new skin, a missing medium and a thumbnail that describes only style; warns when a direction repeats a recent project.
- **A structural signature** from `design_facts.mjs`: the kind of opening, its media and calls to action, the alignment, the lead medium, the order of section kinds, the share of stock sections, card rows, surface, ground and motion. Compared, field by field, with four stock pages (centred landing, split landing, banner and grid, metric dashboard).
- **`uniqueness.mjs`**, the uniqueness gate: compares a page's or a board's structure with the stock pages for its mode, the direction it was committed to and recent projects. A page close to a stock page fails at the registers that must reach unless the direction justifies it, and only warns at Quiet. `--remember` adds the built structure to the history.
- **`jury_score.mjs`**: checks the jury's record (`.ff/jury.json`) against the evidence and computes the verdict. The builder is refused as juror; a mark must sit in the band its words name; a finding must name an element, a measurement and a change; missing widths are refused; a verdict more lenient or stricter than the marks is refused; rounds are compared.
- **Two questions in `audit_page.mjs`**: a page whose sections follow the stock sequence, and a page whose only idea is its first screen.
- **Contextual scan rules** in `slop_scan.mjs`: the stock call-to-action pair, the icon-card grid, the fragment headline, the empty demo, and a page that checks whether it is being measured (a failure). `--direction <file>` reads the direction's reasons for a finding; a C finding cannot be excused.
- **Rendered defects** in `audit_page.mjs`: broken and still-loading images, font faces that failed to load and elements rendered in a fallback face, and overflow by element, with the pixels past the edge.
- **`--viewports jury`** (1440, 1280, 1024, 768 and 390) and `--viewports quick` in `audit_page.mjs`.
- **Tests:** `tests/test_design_intelligence.py`, a good direction file and a jury record as fixtures, five fixture pages of different kinds for the signature, and a page with planted defects.
- **Documentation:** [design intelligence](research/DESIGN_INTELLIGENCE.md) in the research, the knowledge map in `ARCHITECTURE.md`, the narrative tables in the deck reference, and the four new tools in the tools reference.

### Changed
- **The jury marks eight dimensions out of 100**: originality 20, specificity 15, art direction 15, composition 15, typography 10, authenticity 10, motion 10, craft 5. It ships at 86 or more, with originality at least 16, specificity 12, art direction 11 and composition 11. Each mark encodes a word band, so the number never stands alone. Disqualifiers are graded by the verdict they force. The ten dimensions of 0.2.3 map onto the eight in `jury.md` §6.
- **The jury's evidence** is set by scope: all five widths for large work, and the uniqueness report and the rendered defects for all of it.
- **The sketch board** measures structure as well as pixels: each pair of frames gets a structural similarity and the fields it shares, and `board.json` keeps each frame's facts and signature so `uniqueness.mjs` can read it.
- **`deal.mjs record --direction`** records the cards of the chosen frame from the direction file, its declared structure and its narrative, and says when they differ from the dealt hand.
- **The history** stores each committed direction's narrative and declared structure, and the built page's structure. It stores no page text, no screenshots and no path, and it only ever warns.
- **The register** changes what earns a mark, never the thresholds.

### Fixed
- **Text inside a closed `<details>`** was measured as colliding with what lay over it, although it is not on screen.
- **Overflow offenders** listed every descendant of a wide element, and elements inside a container that scrolls on purpose. Only the outermost offender is named now, with how far past the edge it runs.

## [0.2.3] - 2026-12-12

The documentation site gets a landing page of its own and moves under `docs/`, and every address it had before redirects to the new one. It now deploys itself from `main`, and a deploy can no longer leave a browser showing new pages with the previous stylesheet. The skill, its tools and the creative method are unchanged: what installs is the same as 0.2.2 apart from the version number.

### Changed
- **The site has a landing page, and the documentation moved under `docs/`.** The root is now a dark landing page built from the brand's fold, cut into slabs, with the method in its own order: why it exists, then Decide (a hand dealt from `deck.json`, and dealt again in the browser), Build (the eight tools), Judge (the ten gates, ten dimensions and four verdicts), then how to install it and its status. Every word on it comes from `SKILL.md`, the references, the README or the documentation. The documentation is at `docs/`, and every address it had before still answers, with a redirect that keeps the `#section`.
- **The documentation's design** is rebuilt on the brand: a fixed rail with each page's sections, which becomes a sheet on narrow screens, a band with the current section, numbered positions within each section, previous and next pages, edit links, and a layout for the skill's own files that shows them as they ship, front matter included. Search is an accessible combobox. Code blocks name their language and can be copied without their prompts. Emphasis is set by weight, since the brand's typeface has no italic.
- **The site's metadata**: canonical links, absolute Open Graph images, a sitemap and structured data on the landing page.
- **The documentation site deploys itself.** Every push to `main` runs the site's tests, builds it with every link checked, and deploys it to GitHub Pages; a failure leaves the published site as it was. It can still be run by hand, and it deploys only from `main`. The validator allows the deploy's two write permissions only on those terms, never for a pull request.
- **CI runs the tools' tests on Node 24**, set with `actions/setup-node`, instead of whichever Node the runner image ships.

### Fixed
- **A warning colour outside the brand's tokens** (`#c9a227`) is gone from the site; warnings are set apart by weight, not colour.
- **SKILL.md's front matter** rendered on the site as a stray rule and a false heading. It is shown as a labelled block.
- **The table of contents** escaped `&` twice in headings such as "Working on Form & Force".
- **After a deploy, a browser could show the new pages with the previous stylesheet**, kept under the same address for up to ten minutes: the landing page lost its colours and its fold image, and the crest of light turned black. Every stylesheet, script, font, icon and image is now addressed with a hash of its contents, so new pages never run on files cached from an earlier deploy.

## [0.2.2] - 2026-11-16

The skill's tools keep one command-line contract and no longer pass a mistyped path in silence, and the component atlas is numbered and indexed. Around the skill, the repository is reorganised, gains an identity built from the maintainer's storyboard, a documentation site and complete project documents. The creative method is unchanged.

### Fixed
- **Source files named like a repository's documents are scanned.** `slop_scan.mjs` left out `pages/security.tsx`, `components/Agents.jsx`, `Changelog.vue` and any other source file whose name starts with README, CHANGELOG, CONTRIBUTING, LICENSE, SECURITY, CODE_OF_CONDUCT, CLAUDE, AGENTS or SKILL, as if it were the repository's own `README.md`, and said nothing about it. Only Markdown files are left out for those names now. A project with such pages can report findings in them that it did not report before.
- **A path that is not a directory is an error, not an empty pass.** `slop_scan.mjs` given a mistyped path reported "0 files" and exited 0, even with `--strict`, so a CI gate could pass on a typo; `inspect_repo.mjs` crashed. Both, and `contact_sheet.mjs`, now say the path is not a directory and exit 2.
- **Every tool prints its usage with `--help`, as `SKILL.md` says.** `inspect_repo.mjs` and `slop_scan.mjs` ignored the flag and scanned the current directory; `contact_sheet.mjs` printed usage only without arguments; `deal.mjs` treated `-h` as an unknown command; `motion_tokens.mjs` printed a summary instead of its header; `audit_page.mjs` printed its header with comment markers.
- **`audit_page.mjs` refuses an unknown option** instead of auditing it as a URL. `--viewport 390x844` (for `--viewports`) used to start an audit of a page called `--viewport`.
- **`deal.mjs deck <part>`** with an unknown part is an error instead of printing nothing.
- **`slop_scan.mjs`'s combined-sameness finding** pointed readers to `references/anti-slop-constitution.md`, a file retired in 0.2.0. It now points to `floor.md` §5 and §10, and a test keeps retired names out of the scripts as well as the references.

### Changed
- **Structures are called structures on the command line.** `deal.mjs swap --part structure` and `deal.mjs deck structures`, matching the documents and the printed hand. `archetype` is still accepted, and `deck.json`, history files and `--json` output keep the key `archetype`, so nothing stored changes.
- **The component atlas** numbers its sections 1 to 12 (they were 8.1 to 8.12, left over from an older document), opens with an index of all 180 components by section, documents one-line cross-reference entries, and gives "Mobile-specific content hierarchy" the accessibility line it was missing. `floor.md` §11 documents the scan's exit on a missing path.
- **Repository tooling moved from `scripts/` to `tooling/`**, so the repository no longer has two `scripts/` folders in two languages. Commands change accordingly: `python3 tooling/validate_repository.py`, `python3 tooling/package_skill.py`, `python3 tooling/release_check.py`, `python3 tooling/evals.py`.
- **A new identity**, built from the maintainer's branding storyboard: an F made of two strokes, satin on dark grounds, with folds lit along their edges. `brand/` holds the sources (the storyboard, the traced mark, colour and type tokens, the outlined wordmark), the guidelines, and every generated file: marks, four lockups, app-icon tiles, favicons, README banners for light and dark, the social preview, backgrounds, a brand board and a sheet of the variations explored. `.claude-plugin/icon.png` is re-rendered. The 0.1–0.2 identity (`assets/`, the sheared disc rendered by `assets/brand/render.py`) is retired.
- **The README** is rewritten around the new documentation and brand.
- **Testing and releasing guides** moved to `docs/development/`. Testing now describes four kinds of verification: deterministic checks, browser checks, paid model evaluations and human judgement.
- **The validator** accepts a rendered brand file only when `brand/manifest.json` records its exact hash, allows the storyboard past the size limit so it is kept byte for byte, and allows write permissions in one place only: the manual Pages workflow, while it stays manual.
- **CI** also checks the generated documentation tables and builds the documentation site, failing on any broken link or anchor.

### Added
- **Documentation:** an introduction, a quick start, how it works, seven guides (creative direction, visual exploration, design language, motion, building, the floor and the jury, reviewing existing work), reference pages (tools, the reference library, the component atlas, the deck, templates, configuration, compatibility), troubleshooting, and development guides for extending the project and for the brand and site.
- **A documentation site** built from the Markdown by `site/build.py` (Python standard library), with the brand's tokens and fonts, light and dark themes, search across every page and every atlas entry, and a link check that fails the build. A manual workflow deploys it to GitHub Pages.
- **Project documents:** `ARCHITECTURE.md`, `ROADMAP.md`, `SUPPORT.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTORS.md`, `THIRD_PARTY_NOTICES.md`, and issue templates for bugs, suggestions and design outcomes.
- **`tooling/sync_docs.py`** regenerates documentation tables from `deck.json` and the atlas, with `--check` for CI.
- **Tests:** `test_brand.py` (contrast of the documentation's colours, brand provenance, current SVGs, and that the skill carries no brand), `test_library.py` (the atlas's format and index, references' contents), `test_site.py` (the Markdown renderer and a full site build), and a command-line contract test for every tool.

## [0.2.1] - 2026-11-12

Two fixes to the static scan, `slop_scan.mjs`, both from issue reports.

### Fixed
- **`dead-link` no longer fails links built by string concatenation.** `'<a href="' + url + '">'`, `"<a href='" + url + "'>"` and Vue bindings such as `:href="'/posts/' + slug"` were reported as a category C failure, because the two different quotes on either side of the concatenation were read as an empty href. The quotes around an empty or `#` value must now be the same character. `href="#"`, `href=""`, `href=''`, `href={"#"}`, a bound `:href="'#'"` and `javascript:` links are caught as before, and `href={""}` is now caught too. ([#2](https://github.com/erenthedeveloper0/form-and-force/issues/2))
- **Server-rendered templates are no longer skipped in silence.** A Laravel, Rails or Shopify project could come back as "0 files, no triggers found" and pass `--strict` without one view being read. Blade (`.blade.php`), ERB, EJS, Twig, Nunjucks (`.njk`), Jinja (`.j2`), Handlebars (`.hbs`), Mustache and Liquid files are now read, in their own syntax: template comments are ignored, a `=>` or `%>` inside a tag does not end it, and a tag whose attributes are printed at render time is not reported as missing one. A template is read whatever it is called: the scan leaves out a repository's `README.md`, `SECURITY.md` and similar documents, but `security.blade.php` is a page. ([#3](https://github.com/erenthedeveloper0/form-and-force/issues/3))

### Changed
- **Every scan states its coverage:** `complete`, `partial` (templates were read as markup, or a source file was skipped for being over 800 kB or impossible to open), `incomplete` (template files were not read) or `empty`. Template formats the scan has no rules for (Pug, Haml, Slim, Razor, JSP, PHTML, HEEx, Go HTML) are counted and listed by extension. The JSON output gains a `coverage` object and `summary.coverage`, and `filesScanned` counts only files that were opened.
- **`slop_scan.mjs --strict` exits 2** when there is no C finding but template files were not read. It still exits 1 on any C finding and 0 otherwise, and without `--strict` it exits 0 as before. A project with templates can now report failures, or exit 2, where it exited 0: those files were never checked before.
- `floor.md` §11 documents coverage and the exit codes, and gate G1 asks for a manual read of every file the scan did not read.
- A template is read as markup. What a helper, a component or an include prints at render time (`link_to`, `image_tag`, an attribute bag) is not seen. Plain `.php` files are treated as code and are neither read nor listed.

## [0.2.0] - 2026-11-11

The creative method is replaced. 0.1.0 produced coherent, careful and predictable work; this release changes how a direction is found, proved and judged. The diagnosis and the reasoning are in `research/CREATIVE_METHOD.md`. No model evaluation has been run on this version yet, so the improvement is argued and not measured.

### Changed
- **`SKILL.md` is rewritten around a new loop:** read, set a register, write down the twin, deal a hand, sketch frames on a board, commit, derive the language from the chosen frame, build, clear the floor, sit the jury. It routes each kind of task to the references it needs and names what to skip.
- **Direction is dealt, drawn and then chosen.** `deal.mjs` deals a lens, a compositional structure and a lead medium for each key frame, never two from one family, away from recent hands, and limited to material the project really has. Frames are sketched as standalone pages and compared on one board before any is preferred.
- **Ambition is set by a register** (Quiet, Composed, Expressive, Radical) decided from the brief. Timid and overwrought are both failures, and restraint is no longer confused with either.
- **Critique is a jury on rendered evidence.** A cold read from the first screen, a test against the twin, ten dimensions marked in words with evidence, findings with a location and a change, and four verdicts, two of which send the work back to the idea. The Awwwards-weighted scorecard is gone.
- **Hard gates are separate from judgement.** Ten pass-or-fail gates and the registry of defaults live in `floor.md`, which now also lists this skill's own attractor.
- **Motion values are generated from a character** and stay inside documented bands. There are no example curves to copy.
- `audit_page.mjs` also writes `first.jpg` (the first screen at every width, with a blurred copy), `flatplan.jpg` (every screen in order) and design facts phrased as questions. Its evidence is composed piece by piece, so one failed image no longer discards the rest.
- `project-modes.md` gives each mode its usual register, key frame and twin. `component-atlas.md` (renamed from `anti-slop-component-atlas.md`) is positioned as a build-time reference, not a source of designs.
- The report template follows the new method: direction and twin, the floor with actual results, the jury's marks and verdict, what is open.

### Added
- References: `direction.md`, `composition.md`, `typography.md`, `colour-and-imagery.md`, `creative-coding.md`, `motion-direction.md`, `motion-craft.md`, `jury.md`, `floor.md`.
- Scripts: `deal.mjs` with `deck.json` (26 lenses in 8 families, 17 structures in 6 families, 8 lead media; no colours, typefaces or sizes), `sketch_board.mjs`, `motion_tokens.mjs`, `motion_strip.mjs`, `design_facts.mjs` and the shared `browser.mjs`.
- `motion_strip.mjs` plays one moment in slow motion as a filmstrip and reports what animated, an interruption, the way back, layout shift, declared delays and a reduced-motion run.
- Templates: `direction-brief.md`, `jury-brief.md` (for a juror in a fresh context), `motion-score.md`.
- Seven eval cases for the new method (direction before build, luxury that is not a palette, a radical site with a way out, a quiet site that is not bland, long-form editorial, a jury that rejects a competent twin, one engineered micro-interaction), with two fixtures. Written and structure-checked; not run.
- Regression tests for the deck, the dealer, the motion tokens, the design-facts thresholds and the agreement between documents and tools; browser tests for the rendered tools that run when `FF_PLAYWRIGHT_DIR` is set and are skipped otherwise.
- Research: `CREATIVE_METHOD.md`, `INSTRUMENT_CALIBRATION.md`, and ledger section H.

### Removed
- `creative-process.md`, `quality-gates.md`, `anti-slop-constitution.md`, `motion-intelligence.md`, `motion-implementation.md`, `visual-implementation.md`, and the `creative-brief.md` and `motion-spec.md` templates. Their useful content moved into the references above.

### Fixed
- The design-facts instrument was calibrated on 19 reference sites and 11 stock templates. The repetition measure no longer counts list rows, table rows or navigation as cards; two questions that flagged strong work and missed weak work were removed; a text-collision probe was added. Details and limits are in `research/INSTRUMENT_CALIBRATION.md`.

## [0.1.0] - 2026-10-23

The first public release.

### Added
- The `form-and-force` Agent Skill: a workflow from inspection to report, 15 references, 4 templates, and 4 Node scripts (`inspect_repo`, `slop_scan`, `audit_page`, `contact_sheet`).
- Claude Code plugin packaging at the repository root, with a one-plugin marketplace (`.claude-plugin/`).
- A standalone skill ZIP builder with archive verification and byte-for-byte reproducible output (`scripts/package_skill.py`).
- Free, offline repository checks (`scripts/validate_repository.py`, `scripts/validate_skill.py`) and a unit and regression test suite (`tests/`).
- A release-readiness gate (`scripts/release_check.py`), an on-demand external link audit (`scripts/check_external_links.py`), and opt-in wrappers for the paid evaluations (`scripts/evals.py`).
- GitHub Actions CI with read-only permissions and SHA-pinned actions, a manual link-audit workflow, and Dependabot for actions.
- An optional model-evaluation suite (5 cases), not yet run.
- Research ledger, reference corpus, anti-slop taxonomy, technical foundations, research gaps and a source-status register.
- MIT License, contribution guide, security policy, installation, testing and release guides.
- Brand identity rendered from code (`assets/brand/render.py`): the README banner, the GitHub social preview, the plugin listing icon and an SVG mark.

### Fixed (since the unpublished draft)
- `audit_page.mjs --help` prints exactly its header comment. It previously printed the first `import` line too.

### Research
- Re-verified the three inaccessible seed references on 2026-10-23. Adobe Taking Shape and Vogue Talents 21 are now documented as historical, from studio and Awwwards stills. Deep Beauty remains inferred from secondary evidence. Details are in `research/SOURCE_STATUS.md`.
- Third-party website screenshots are no longer part of the distributed repository.
