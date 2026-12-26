# The kit

<span data-count="kit">70</span> entries: <span data-count="moments">29</span> moments and <span data-count="surfaces">21</span> surfaces that are installed into a project, and <span data-count="sections">13</span> sections and <span data-count="openings">7</span> openings that are read. How and when to use them is in [Building](../guides/building.md#the-kit) and in the agent's [kit.md](../../skills/form-and-force/references/kit.md); `kit.mjs show <id>` prints markup, options, needs, and what happens on a phone and under reduced motion.

This page is generated from the catalogue, `skills/form-and-force/scripts/catalog.json`, by `tooling/sync_docs.py`. Do not edit the tables by hand.

## Moments

Motion in the DOM and type that is hard to set moving. **Asks for** says how much of a page a part takes: *loud* is the one thing a page is remembered by, a *scene* carries its section, *quiet* stands beside anything.

<!-- generated:kit-moments -->
| Id | Asks for | What it does | Not for | Libraries |
|---|---|---|---|---|
| `page-transition` | quiet | Leaving a page, a cover in the page's colour comes over it in one of six shapes (a straight edge, cloth, a wave, strips, a hole that closes on what was pressed, a slit); the next page opens under it and it goes. Or the picture that was pressed travels into the next page by itself. Works across documents and, by one call, in an app's router; never waits more than 1.2 s. | Do not add it to a one-page site, or where people go back and forth quickly | none |
| `pass-through` | loud | The page is a wall, and something is cut through it: a word, a mark, a window. The wall has a thickness, its cut edge catches the light, and the scroll carries the reader through the opening into the picture behind; or, played backwards, out of the picture until it is what one sees through the window. | Not with a long word: the opening gets too small to see anything; Not as decoration for a picture that has no place | GSAP |
| `long-take` | loud | A row of work seen in one camera move. The camera travels sideways past pictures that stand at different distances: what is near goes by quickly and in front, what is far drifts behind it, and a line of type can stand between them. Every piece has its own height and its own moment in the middle. | Not for a catalogue that has to be compared: use a list; Not beside a second sideways scene | GSAP |
| `flow-round` | scene | A cut-out thing falls, turns and can be pushed through a block of running text, and in every frame the lines are set again round its real outline, left and right of it. | Not with links inside the text; Not for a text that has to be read quickly; One on a page | GSAP |
| `hung-line` | scene | A line of type hangs on a rope between two points. The rope is real enough to swing when the page is scrolled, to blow in a wind and to be pulled by the hand, and the letters ride on it. | Not for a sentence that has to be read at once; Not for a serious notice; Three on a page at the most, together | none |
| `menu-bands` | quiet | The menu divides the whole screen among the chapters. Each is a band from edge to edge; the one under the hand or the focus takes height from the others, and its picture opens along it. The bands are drawn across the page one after another from the side the button is on, and go back into it. | Not for a shop with forty categories; Not where three plain links in the header are enough | none |
| `staged-subject` | loud | One picture frame stays with the reader through two to six scenes: between scenes it travels to another seat on the screen, changes what it shows on the way, and the words change around it. | Do not give every scene the same split layout; the seats are the composition | GSAP |
| `path-traveller` | loud | A marker moves along a drawn route as the page is scrolled, the route inks in behind it, each place says what happens there, and the view travels close before drawing back to show the whole way. | Do not draw a decorative squiggle and hang features on it | GSAP |
| `open-plane` | loud | A collection is laid out on a surface bigger than the screen; the visitor pushes it about, a throw carries on and settles, the keyboard goes from piece to piece, and one button turns it into a list. | Do not use it for a short list, or where a visitor came to find one known thing quickly | GSAP |
| `one-of-many` | loud | A wall of pictures fills the screen and scrolling walks straight up to one of them until it is the whole view; run the other way it begins inside one and steps back to show how many there are. | Do not fill the wall with stock or repeats to make it look larger | GSAP |
| `plate-register` | scene | A photograph's yellow, magenta and cyan plates are laid down one after another, each a little out of place, and pulled into register until the picture is whole. | Do not leave the fringes standing: that turns a process into a glitch effect | GSAP |
| `to-drawing` | loud | The outline is traced over the thing itself while its colour drains, a straight edge passes across and takes the photograph with it, and the measured drawing is left. | Do not lay a stock blueprint over a picture it does not fit, or invent a measurement | GSAP |
| `part-lines` | scene | The things somebody makes or does run on as one paragraph at display size; pressing a name opens the paragraph under its line and sets what it stands for in the gap. | Do not use it for names that need explaining before they can be chosen, or for a menu of the site | none |
| `regroup` | scene | The works stand along an axis that means something (when, how large, where) and travel to their new places when another question is asked. | Do not invent a dimension to have a second button, and never space unequal values evenly | none |
| `view-travel` | loud | One large picture and a list of its parts: the row under the hand, the focus or the finger takes the view to that part, stepping back on the way when the part is far. | Do not blow up a small photograph, and do not point at parts that say nothing | none |
| `cost-lines` | scene | Every plan is a line on one graph; the reader sets their own size and the lowest line there is named, with its sum and the point at which another costs less. | Do not use it for plans that differ in features and not in size; print the table | none |
| `open-hours` | quiet | The day as a band of twenty-four hours with the open ones filled in and a mark for this minute, in the maker's time zone, and one sentence that says what it means for the reader. | Do not show hours nobody keeps | none |
| `letter-flood` | loud | A short line stands on one row; the camera goes at one straight letter in it until the letter's stem is a column of ink, and the column opens into the next section's ground with the next line already standing on it. | Not on every join. One page has one door like this; A script or slanted face, whose stem is not a column | GSAP |
| `through-cloud` | loud | From above the weather to the place under it. Two banks of cloud rise at different speeds until there is nothing but mist and one line in it; then it clears from the foot and the second picture is there. | Not between two pictures that have nothing to do with each other; A white page: the mist needs a tone to be seen against | GSAP |
| `split-flap` | scene | A board whose figures turn over once, the way departures do, and stop at what is true now. The figure is plain text in the page; the board is drawn over it. For things that are counted, and counted again: arrivals, stock, places left. | Not on a number that will be the same next year; Lower-case sentences; More than twelve tiles in a row | GSAP |
| `read-the-picture` | scene | A text that points. A phrase and the place in the picture it speaks of belong together: the phrase under the hand, the focus or the reading line outlines its place, everything else in the picture steps back, and one line runs from the words to it. It works the other way too: a place under the hand finds its phrase in the text. | Not numbered hotspots with pop-ups: the sentence is the caption; A picture with one subject; Phrases that are not in the picture | none |
| `thumb-index` | quiet | The page's own edge as its navigation, cut like the thumb index of a dictionary. Every chapter has a tab as tall as the chapter is long, so the edge shows how much there is, how much of it lies behind, and where the reader stands; a tab under the hand says its name; a finger laid on the edge runs through the page and reads the names off. | Not on a page of three screens, and not beside another side navigation; Chapters without ids | none |
| `as-long-as-you-have` | quiet | One text at several lengths. The reader says how many minutes they have, and the sentences that do not fit in them step out; what is left still reads from the first word to the last, because it was written that way. The minutes are counted from the words that are left, never claimed. | Not a "read more" that cuts in the middle of a thought; Legal text; A text of six sentences | none |
| `live-sentence` | scene | A sentence whose values can be changed where they stand, and that answers in the same breath: with a sum, with other words, and with a drawing, because every value is handed to the page as a number CSS can use. | Not with six fields: then it is a form and should look like one; A price that is not binding, given as if it were | none |
| `opening` | loud | A preloader that is the first form of something that stays: the mark, the headline or a picture stands there while the page gets ready, shows how far it is, then goes to its own place as the cover leaves in one of seven shapes. | Not on a page that is ready at once, on a shop, a tool or a document people return to, or as a number counting to a hundred for its own sake | none |
| `procession` | loud | A gallery of cut-out things that walk one behind the other along a drawn path across the first screen, over the name they belong to. They step, rest, lean into the slope and swing when they stop, and the hand can pull the whole line. | Not for photographs with their backgrounds left on, and not for things whose order or names must be read quickly | none |
| `waterline` | quiet | The edge where one ground meets the next behaves like a stretched line: scrolling past sets it swinging, a hand that crosses it plucks it, and it comes to rest straight. | Not at every seam, not for a hard or exact subject, and not where the ground above is a picture | none |
| `tall-lines` | scene | Two to five short lines, each as wide as the page, share one height: the one being said stands tall, the others are pressed flat under it, and the scroll or the hand passes the height on. | Not for a sentence, not in a face with contrast, and not on a quiet page: this is a poster | GSAP |
| `hand-label` | quiet | Inside one region the pointer carries a word that says what a press does here: read, drag, open until six. It hangs a little behind, leans with the speed, and changes its word with a small stretch. The system pointer stays. | Not as the only place something is said, not over a whole page, and not in place of the pointer itself | none |
<!-- /generated -->

## Surfaces

WebGL and canvas. The number is how many WebGL contexts one instance needs.

<!-- generated:kit-surfaces -->
| Id | Asks for | What it does | Not for | Libraries |
|---|---|---|---|---|
| `studio` | loud | A real object, lit with soft boxes the way a photographer lights one, stands on the page's own ground; the camera goes from shot to shot as the texts beside it are read. | Floating blobs, knots and glass spheres that stand for nothing; a thing that a photograph shows better. | WebGL 1, Three.js |
| `image-dissolve` | scene | One frame that changes between pictures by dissolving through noise; driven by a project list beside it. | Do not use it as a slideshow for unrelated pictures | WebGL 1 |
| `liquid-reveal` | loud | The pointer paints a liquid opening in one picture and a second picture of the same view shows through it, then the opening closes; a button opens the whole picture for everybody else. | Do not pair unrelated pictures, or put it over the only picture a buyer needs to see clearly | WebGL 1 |
| `lens` | scene | A ground-glass disc lies on a large picture and shows it closer, or shows a second picture through the glass: the works under the casing, the survey under the photograph. It can be dragged and moved with the arrow keys. | Do not put it on a picture with nothing to find, or on more than one picture per page | WebGL 1 |
| `disperse` | loud | A photograph or a word breaks into tens of thousands of its own pieces (dust, shards or blocks), which cross the space and settle as the next picture, tied to the scroll, a button or the moment it is seen. | Do not use it as decoration between unrelated sections, or on every picture | WebGL 1, GSAP |
| `material-seam` | quiet | The line where a large picture ends and the page begins behaves like what the subject is made of: ink wicks into the page, cloth frays, earth crumbles, paper tears. | Do not pick a material for its looks, or use it on more than one join | WebGL 1 |
| `hung-prints` | scene | A row or a wall of work hangs as sheets of paper held at two corners; scrolling past stirs the air, so each sheet lifts, bends, catches the light and settles, and the one under the hand lifts its edge. | Do not hang screenshots of software, and do not hang everything: one wall on a page, where the work is met for the first time | WebGL 1 |
| `set-in-words` | loud | As a photograph passes up the screen it is replaced line by line by the words of a real passage about it, each letter in the tone it covers; the passage stands under it as ordinary text. | Do not set sample text or marketing lines into it; a reader will read them | WebGL 1 |
| `raking-light` | scene | A lamp carried by the hand lies low over a picture of a surface, and its weave, chisel marks, glaze or brushwork stand up in the light. | Never on a face, a scene or a picture with words in it: the light would find edges, not form | WebGL 1 |
| `engraving` | scene | Tone made only of parallel lines, as on a banknote or an etched plate: they swell in the shadow, thin to hairlines in the light and bend over the form. It cuts the host's own picture, and a loupe under the pointer shows the photograph the plate was made from; without a picture it cuts a form. One ink on paper, a still plate unless drift is set. | Not with a photograph beside it that is trying to look old; A page that already has a grain | WebGL 1 |
| `halftone` | scene | The host's own picture printed as a screen of round dots, in one ink or in two at their own angles, as a duotone plate is; without a picture, a soft form. For print, press, music, comics and posters; at a large cell it is a graphic, at a small one a grey. | Not under small text; Not beside another picture treatment; Small text on the dots | WebGL 1 |
| `reeded-glass` | scene | A pane of ribbed glass; every rib is a small lens that bends its own slice of what is behind it. Behind it stands the host's own picture when it has one ([data-ff-behind]), else a few firm shapes in the page's colours. A clear strip can be left on the side where the words are. | Not to hide a poor picture; Faces; A second glass on the page | WebGL 1 |
| `pool-light` | scene | Sunlight on the floor of a pool: one net of bright curved lines that gather and spread with the water. It takes the page's own colour for the water. For baths, sea, water, glass, a summer; never as a neutral "tech" ground. | Not for a bank or for software; A subject with no water in it | WebGL 1 |
| `window-light` | scene | Sun through a window falls across a plain wall: panes, uprights that stay upright and crossbars that slant, every edge softer the further the light has come, and the shadow of leaves that move when the air does. It finds the place the words leave free. With a blind it falls in slats. | Not together with a photograph of a window; On a white page, where the sun has nothing to add | WebGL 1 |
| `unfold` | loud | A picture printed on a folded sheet opens as the reader comes to it: a map, a plan, a programme, a route. First the long folds, then the cross folds; every panel takes the light at its own angle, the sheet throws a shadow that comes closer as it lies down, and the creases stay in it afterwards, as they do in paper. Scrolling back folds it again. | Not for a photograph that was never folded; Small type on the sheet as the only place it can be read | WebGL 1 |
| `growth-rings` | loud | A run of years drawn as a cross-section. Every year is one ring, as wide as what happened in it, and a dry year stays a dry year. The rings are cut as an engraver would: fine lines that close up toward the end of each year. The hand (or the arrow keys) goes through the years, and the page says what that one was. | Not with invented figures, and not for fewer than eight years; Data that are not years | none |
| `cut-and-whole` | loud | A turned thing (a bowl, a bottle, a spun lamp) drawn from the maker's own section, in centimetres, and lit on the page. A slice opens as it comes to the reading line: outside, inside and the thickness of the wall in one look. The hand turns it, a chosen glaze climbs it from foot to rim, and what the caption says of its size and of what it holds is worked out from the same drawing. | Not with a profile guessed from a photograph and sold as the product; Things that are not round; A photograph of the real thing exists and shows more | WebGL 1 |
| `woven-name` | loud | A cloth drafted from a word. A weaver's draft has three parts (which thread goes on which shaft, which shafts are tied together, in what order they are lifted) and here all three are read from the letters, so every name gives its own pattern and always the same one. It is woven row by row as it comes into view. Typing another word weaves that. | Not as a neutral texture whose word nobody is told; Text straight on two strongly different threads | none |
| `liquid-mark` | loud | A word or a logo grows out of one drop, opens its counters, comes apart into letters and stands; the hand pulls it like something wet, and it can turn into other words through every shape between them. Flat, wet, or filled with a picture. | Not for a name set in a fine or narrow face, not for a sentence, and not because liquid is in the kit | WebGL 1 |
| `written` | scene | A name, a note or a signature is written by a pen as wide as the stroke is at each point: strokes in the order of a hand, slower in the bends, lifted between them. Works with any script face or a picture of a real signature; nothing has to be drawn as a path. | Not for headlines in a book face, not for more than a line or two, and not where the words must be read at once | none |
| `coil` | loud | A set of pictures on a curved band one can turn and throw: a spiral without an end, a ring seen from a little above, or a hollow room with the pictures all round. Between the near ones one sees the backs of the far ones. | Not where each picture must be studied or compared, and not for two or three pictures | WebGL 1 |
<!-- /generated -->

## Sections to read

Single HTML files with one unusual way to put something. Look at them, take the construction, leave the words, colours and drawings.

<!-- generated:kit-sections -->
| Id | What it does | Not for |
|---|---|---|
| `parting-lines` | The things a workshop or a studio does, set as one running paragraph across the whole width; each opens where it stands. | Not the yellow, the narrow face or the words: they are a sample |
| `sorted-by-the-question` | An archive that stands on an axis: when, how large, where. The pictures pile up where the work is, and a gap is a gap. | Not the pile for its own sake: with ten works of one year it says nothing |
| `camera-on-the-thing` | A product or a machine fills two thirds of the screen; the list of its parts moves the view to each of them. | Not a feature list with a picture beside it: every row has to have a place in the picture |
| `price-as-a-line` | What it costs at your size: the plans as lines, your size as a marker, the answer at display size, the table under it. | Not for plans told apart by features |
| `is-anybody-there` | The way to reach somebody, set to the width of the page, under the day drawn as a band with a mark for now. | Not the hours of somebody who does not keep any |
| `cut-through-the-wall` | The thing cut through and drawn at one scale across the whole page; every layer is as wide as it is thick, and its name starts inside it. | Not an exploded view with invented layers |
| `larger-than-the-page` | The thing is larger than the frame and cut on two sides, so that its surface is what is seen; a few words sit in the room it leaves. | Not a crop that hides what the thing is |
| `the-sentence-is-the-control` | One sentence at display size holds the values that matter; each can be changed where it stands, and the drawing beside it answers at once. | Not with choices that change nothing |
| `a-ring-for-every-year` | A life or a firm as a cross-section: one ring for each year, as wide as what happened in it, and running off the page. The hand or the arrow keys read it. | Not with a gap closed or a year left out |
| `stands-on-its-choices` | One turned thing, as large as the screen allows, stands on the glazes it can have. Each band at its foot is one of them: press it and the glaze climbs the wall. The slice shows what it is made of, and its size and what it holds come from the maker's drawing. | Not with more than five options, and not as a row of small round swatches |
| `cloth-from-a-name` | A name woven: its letters are the draft, so nobody else has this cloth; the visitor can weave their own. The words stand on a label sewn over it. | Not a pattern generator with sliders |
| `folded-plan` | A plan, a map or a programme that opens as the reader comes to it, folded the way the paper one is, with what it is for beside it. | Not a poster that is never folded |
| `as-long-as-you-like` | One story at three lengths: the reader says how much of it they want, and what is left still reads from the first word to the last. | Not a teaser |
<!-- /generated -->

## Openings to read

<!-- generated:kit-openings -->
| Id | What it does | Not for |
|---|---|---|
| `plan-key` | The building drawn at one scale runs off the sheet, every room is a link, and the key beside it lists the rooms with their areas and shows the one you are in. | Do not draw an invented plan, or use it for a subject that has no place, part or layout of its own |
| `name-as-doors` | The name of the house is its navigation: every letter is the door to one chapter, and the letter under the hand or the focus grows wider while the others give way. One variable width axis, no script. | Not with a stretched drawing of letters, and not for a name nobody would shorten |
| `house-of-rooms` | Work shown as a house cut open: every project is the room it belongs to, as large as the job was, and the light goes on where the hand or the focus is. The attic holds what was never built, the cellar the old work, the front door is the contact. | Not a grid of equal tiles with a roof on it |
| `programme-score` | The programme is the opening, written as a score: a staff for every stage, time to scale across the page, and each act as long as it plays and as tall as it is loud. Read across for one stage, down for one moment. | Not a calendar with coloured boxes |
| `profile-horizon` | The way itself is the horizon: its true height profile runs across the whole screen, the picture lies under the line, and the stops stand on it where they are. The words have the sky. For a walk, a race, a crossing, a year of figures. | Not a made-up curve |
| `object-between` | One thing at full height in the middle of an even ground, its name on the left and its price on the right, on one line at mid height. Nothing above, nothing below. | Not with badges, ratings and four small pictures |
| `billing-block` | Key art to all four edges with its title as large as its calm part allows, and at the foot the billing block: who made it, set the way a poster sets it. For a film, a season, a game, a record. | Not a photograph with a dark gradient and a play button |
<!-- /generated -->

## See them

The galleries play every part: open `skills/form-and-force/assets/kit/gallery.html`, or any `gallery-*.html` beside it, from a local server (`python3 -m http.server` in that folder). Each is laid out as a page about one thing, so a part is seen doing work:

| Page | Its subject | What it plays |
|---|---|---|
| `gallery.html` | An island in summer | The large scenes: through the wall, one long take, the cloud, the menu |
| `gallery-pictures.html` | A print room | What can be done to a picture: dissolved, lit, engraved, screened, folded into words |
| `gallery-reading.html` | The boats to an island | What helps reading and finding |
| `gallery-signature.html` | Names and things to turn | Openings, liquid and written type, galleries with weight |
| `gallery-stage.html` | Objects in good light | The lit stage |

Their drawings are stand-ins. `kit.mjs check` fails on a real page where one is left.

## What left the kit

0.7.0 took out what Claude writes as well by hand, what something else here does better, and what has been seen too often to be remembered. `find` and `show` still know these names and answer with the way that replaced them. Why is in [decisions](../development/decisions.md#070-less-and-better).

<!-- generated:kit-retired -->
| Was | Id | Instead |
|---|---|---|
| A form that answers | `form-states` | Write it for the form you have: sending, sent, wrong. |
| A front page | `broadsheet` | Write it from the real words. |
| A history to move through by hand | `time-rail` | Write it for your dates; as-long-as-you-have and regroup give time a form. |
| A picture, large, and back | `lightbox` | Write it: <dialog> and a View Transition, references/motion-craft.md section 9. |
| A screen that closes round one word | `panels-lock` | Write it: sticky panels, references/motion-craft.md section 10. |
| A sentence that ends on its dot | `full-stop` | letter-flood does this and does more. |
| An object falls through the words | `through-type` | pass-through does this with a real thickness: letters cut through a wall. |
| Begin inside, step back | `pull-back` | pass-through with {"back":true}. |
| Chapters that change by intent | `observer-slides` | Write it with scroll snapping, references/motion-craft.md section 10: taking the wheel away costs more than it gives. |
| Clip reveal for pictures | `clip-reveal` | Write it: one clip-path and one scale, references/motion-craft.md section 7. |
| Contour lines shader | `contour` | For a ground made of lines take engraving, with your own picture in it. |
| Dither shader | `dither` | halftone and engraving print your own picture. |
| Full-screen menu overlay | `menu-overlay` | menu-bands: the chapters share the screen. |
| Horizontal track | `horizontal-track` | long-take does this as a camera move, with pictures at different distances. |
| Image displacement under the pointer | `image-displace` | image-dissolve with {"mode":"ripple"} or "warp". |
| Image trail | `image-trail` | Seen on too many pages, and it says nothing. hand-label or open-plane give the hand something to do. |
| Index that rearranges (Flip) | `flip-index` | Write it: Flip between two layouts of one list, references/motion-craft.md section 9. regroup sorts along an axis. |
| Ink trail shader | `ink-trail` | liquid-reveal paints with the hand, and shows something. |
| Into the next chapter through your own mark | `into-the-mark` | pass-through with your mark as its path. |
| Land as a cloud of points | `dot-terrain` | A ground of points says nothing about a subject. references/creative-coding.md if yours is made of points. |
| Line drawn by scroll | `draw-line` | Write it: a dash offset or DrawSVG on a scrub, references/creative-coding.md section 4. path-traveller sends something along the line. |
| Lines from behind a mask | `lines-mask` | Write it: SplitText lines inside a mask, references/motion-craft.md section 6. |
| List with a pointer-following preview | `hover-preview` | Write it: one floating picture that follows the pointer; or image-dissolve in one steady frame, changed from the list. |
| Names on a turning drum | `drum` | coil hangs the pictures on a winding path with depth. |
| One in front, the others named | `one-comes-forward` | Write it: a grid whose chosen track grows. |
| One outline becomes the next | `shape-shift` | Write it: MorphSVG between two drawn paths, references/creative-coding.md section 4. |
| One side holds the claim | `held-side` | Write it: position: sticky, references/motion-craft.md section 10. |
| One view, chapters pass over it | `chapters-pass-over` | Write it: sticky chapters, references/motion-craft.md section 10. |
| Picture that travels into its detail | `shared-detail` | Write it: a View Transition with one name on both pages, references/motion-craft.md section 9. |
| Pictures at true ratios, keyed to a legend | `contact-sheet` | Write it from the real pictures; hung-prints and long-take show a set. |
| Pictures drifting in their frames | `frame-drift` | Write it: a picture taller than its frame on a scrub, references/motion-craft.md section 7. |
| Pinned steps with a changing stage | `pinned-steps` | Write it: position: sticky beside a list, references/motion-craft.md section 10. staged-subject moves one subject through its scenes. |
| Progress that becomes a floor | `rising-columns` | Write it: columns on different scrubs, references/motion-craft.md section 10. |
| Row a mouse can throw | `drag-strip` | Write it: overflow-x with snapping, references/motion-craft.md section 11. |
| Several panels, one place | `tabs` | Write it: buttons with aria-selected and one panel; the page has its own way. |
| Statement that fills in as it is read | `scrub-type` | Write it: opacity per word on a scrub, references/motion-craft.md section 6. |
| Strips that find their register | `slice-shift` | Seen on too many pages. For a picture that changes take image-dissolve (six ways). |
| Strips that open under the hand | `strips-that-open` | menu-bands and parting-lines open more, with less. |
| The gist, then the sentence | `telegram-type` | Write it as plain layout; for words that open into pictures take part-lines. |
| The grid is ruled, filled and withdrawn | `grid-entrance` | Write it: a stagger from the corner that matters, references/motion-craft.md section 8. |
| The index as the first screen | `index-table` | Write the list your content needs. |
| The index at the back of the book | `back-of-the-book` | Write it: a list in CSS columns at one small size, running letters above, a number that leads to each entry, and "see …" where a name lives elsewhere. |
| The menu is a page of its own | `menu-is-a-page` | menu-bands. |
| The note stands beside its sentence | `notes-beside-the-line` | read-the-picture points from the words to the place. |
| The page is put together in front of you | `assemble` | Write it: a Flip from a scattered state, references/motion-craft.md section 9. |
| The title opens and the work comes out | `title-river` | long-take carries a line of type between its pictures. |
| The visitor's question first | `first-question` | the-sentence-is-the-control asks in a sentence. |
| Through a word into the picture | `aperture-pass` | pass-through with any path as its opening. |
| Through the wall into the place | `two-windows` | pass-through with a path of two openings. |
| Two states divided by a line | `compare` | Write it: two pictures and a range input, references/motion-craft.md section 11. liquid-reveal compares by painting. |
| Variable weight under the pointer | `type-weight` | Write it: a variable axis per letter by distance to the pointer, references/motion-craft.md section 6. |
| Walk through the sentence | `depth-type` | Write it: a cut-out over a headline over its picture, three layers, references/motion-craft.md section 7. |
| Word made of points | `point-field` | A ground of points says nothing about a subject. references/creative-coding.md if yours is made of points. |
| Zoom through a window | `zoom-through` | pass-through does this with a wall that has a thickness. |
<!-- /generated -->

## What was taken from others

Some parts began in another kit. Each carries its origin in its first lines, the catalogue records what was changed, and the licence is in `assets/kit/licenses/`. The list is in the [third-party notices](../../THIRD_PARTY_NOTICES.md#taste-skill).
