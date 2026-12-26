# The kit

<span data-count="kit">80</span> entries: <span data-count="moments">33</span> moments and <span data-count="surfaces">30</span> surfaces that are installed into a project, and <span data-count="sections">17</span> sections that are read. All of them at a glance, in four pictures: `kit.mjs look`. How and when to use them is in [Building](../guides/building.md#the-kit) and in the agent's [kit.md](../../skills/form-and-force/references/kit.md); `kit.mjs show <id>` prints markup, options, needs, and what happens on a phone and under reduced motion.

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
| `staged-subject` | loud | One picture frame stays with the reader through two to six scenes: between scenes it travels to another seat on the screen, changes what it shows on the way, and the words change around it. | Do not give every scene the same split layout; the seats are the composition. For one picture and one join, CSS does it: references/motion-craft.md section 10 | GSAP |
| `path-traveller` | loud | A marker moves along a drawn route as the page is scrolled, the route inks in behind it, each place says what happens there, and the view travels close before drawing back to show the whole way. | Do not draw a decorative squiggle and hang features on it | GSAP |
| `open-plane` | loud | A collection is laid out on a surface bigger than the screen; the visitor pushes it about, a throw carries on and settles, the keyboard goes from piece to piece, and one button turns it into a list. | Do not use it for a short list, or where a visitor came to find one known thing quickly | GSAP |
| `one-of-many` | loud | A wall of pictures fills the screen and scrolling walks straight up to one of them until it is the whole view; run the other way it begins inside one and steps back to show how many there are. | Do not fill the wall with stock or repeats to make it look larger | GSAP |
| `plate-register` | scene | A photograph's yellow, magenta and cyan plates are laid down one after another, each a little out of place, and pulled into register until the picture is whole. | Do not leave the fringes standing: that turns a process into a glitch effect | GSAP |
| `to-drawing` | loud | The outline is traced over the thing itself while its colour drains, a straight edge passes across and takes the photograph with it, and the measured drawing is left. | Do not lay a stock blueprint over a picture it does not fit, or invent a measurement | GSAP |
| `part-lines` | scene | The things somebody makes or does run on as one paragraph at display size; pressing a name opens the paragraph under its line and sets what it stands for in the gap. | Do not use it for names that need explaining before they can be chosen, or for a menu of the site | none |
| `view-travel` | loud | One large picture and a list of its parts: the row under the hand, the focus or the finger takes the view to that part, stepping back on the way when the part is far. | Do not blow up a small photograph, and do not point at parts that say nothing | none |
| `letter-flood` | loud | A short line stands on one row; the camera goes at one straight letter in it until the letter's stem is a column of ink, and the column opens into the next section's ground with the next line already standing on it. | Not on every join. One page has one door like this; A script or slanted face, whose stem is not a column | GSAP |
| `through-cloud` | loud | From above the weather to the place under it. Two banks of cloud rise at different speeds until there is nothing but mist and one line in it; then it clears from the foot and the second picture is there. | Not between two pictures that have nothing to do with each other; A white page: the mist needs a tone to be seen against | GSAP |
| `split-flap` | scene | A board whose figures turn over once, the way departures do, and stop at what is true now. The figure is plain text in the page; the board is drawn over it. For things that are counted, and counted again: arrivals, stock, places left. | Not on a number that will be the same next year; Lower-case sentences; More than twelve tiles in a row | GSAP |
| `read-the-picture` | scene | A text that points. A phrase and the place in the picture it speaks of belong together: the phrase under the hand, the focus or the reading line outlines its place, everything else in the picture steps back, and one line runs from the words to it. It works the other way too: a place under the hand finds its phrase in the text. | Not numbered hotspots with pop-ups: the sentence is the caption; A picture with one subject; Phrases that are not in the picture | none |
| `thumb-index` | quiet | The page's own edge as its navigation, cut like the thumb index of a dictionary. Every chapter has a tab as tall as the chapter is long, so the edge shows how much there is, how much of it lies behind, and where the reader stands; a tab under the hand says its name; a finger laid on the edge runs through the page and reads the names off. | Not on a page of three screens, and not beside another side navigation; Chapters without ids | none |
| `live-sentence` | scene | A sentence whose values can be changed where they stand, and that answers in the same breath: with a sum, with other words, and with a drawing, because every value is handed to the page as a number CSS can use. | Not with six fields: then it is a form and should look like one; A price that is not binding, given as if it were | none |
| `opening` | loud | A preloader that is the first form of something that stays: the mark, the headline or a picture stands there while the page gets ready, shows how far it is, then goes to its own place as the cover leaves in one of seven shapes. | Not on a page that is ready at once, on a shop, a tool or a document people return to, or as a number counting to a hundred for its own sake | none |
| `procession` | loud | A gallery of cut-out things that walk one behind the other along a drawn path across the first screen, over the name they belong to. They step, rest, lean into the slope and swing when they stop, and the hand can pull the whole line. | Not for photographs with their backgrounds left on, and not for things whose order or names must be read quickly | none |
| `waterline` | quiet | The edge where one ground meets the next behaves like a stretched line: scrolling past sets it swinging, a hand that crosses it plucks it, and it comes to rest straight. | Not at every seam, not for a hard or exact subject, and not where the ground above is a picture | none |
| `tall-lines` | scene | Two to five short lines, each as wide as the page, share one height: the one being said stands tall, the others are pressed flat under it, and the scroll or the hand passes the height on. | Not for a sentence, not in a face with contrast, and not on a quiet page: this is a poster | GSAP |
| `hand-label` | quiet | Inside one region the pointer carries a word that says what a press does here: read, drag, open until six. It hangs a little behind, leans with the speed, and changes its word with a small stretch. The system pointer stays. | Not as the only place something is said, not over a whole page, and not in place of the pointer itself | none |
| `standpoint` | loud | A photograph is painted over slabs that stand at different distances in a room. From the side it is pieces with air between them; scrolling walks the reader to the one place from which they close into the whole picture, and on again. | Not with a picture one has to read, a face, or a diagram: for half of the way it is in pieces | GSAP |
| `two-halves` | loud | The screen is cut along the horizon. The upper half belongs to one photograph and the lower to another; scrolling moves the halves through the set in opposite directions, and at the last stop both show the same picture and the seam is gone. | Not with pictures that have nothing at one height, and not with people cut through the face | GSAP |
| `from-the-edge` | loud | What loads is a thin line. When all is there it turns, light runs over its face, and it is the record, the plate, the coin or the ticket the page is about. In a list the same things stand on their edge until a hand is on one. | Not for a photograph of a place or a person: that has no edge, and there it would be a wipe | none |
| `dots-to-works` | loud | While the page waits, each work that has arrived comes as a dot in its own colours. The row of dots turns a quarter round its middle, every dot grows into its picture on the way, and the row is the column one scrolls. | Not for one thing, not for thirty, and not for pictures that are all grey: grey dots say nothing | none |
| `word-on-the-line` | loud | The name hangs from the top of the screen, and each of its letters is as long as a real line lies deep under it: the tide of today, a mountain road, a year of rain. The reader scrolls, the letters are drawn up, and the line stays with its figures on it. | Not with an invented curve, a face with serifs, or a line so flat that all letters come out alike | GSAP |
| `hand-over` | scene | A sentence with real things standing among its words. As the reader goes on they leave it, each on its own arc, and drop into the tool below, where they are what it holds. Where they stood in the sentence a faint place is kept. | Not with icons, and not when the thing below does not truly hold what the sentence names | GSAP |
| `bar-to-end` | scene | A small bar goes with the reader through the whole page: the name, the one thing to do, the menu. On the last screen it opens, and is the end of the page, with the name as large as the screen. Its button opens it anywhere, as the menu. | Not on a page with a full header as well, and not over a page whose foot needs the room for reading | GSAP |
| `drawer` | loud | An archive is a drawer of coloured folders. One is chosen and the rest go; it turns a quarter, its front falls away, and it is the page one reads. Its tab is now at the side, with the others under it, so one pulls the next file in by its tab. Each file has an address and the way back works. | Not for teasers of two lines, and not for more than ten: a drawer that full wants a list | none |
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
| `cut-paper` | scene | A photograph rebuilt as sheets of coloured paper laid one on another: its lights are the sheet at the back, its shadows the ones on top. Every edge shows the thickness of the paper and throws a shadow; the sheets are laid down as the reader comes, and the lamp follows the hand. | Not with a busy street or a small portrait: the knife cannot follow it | WebGL 1 |
| `cast-glass` | loud | A word or a mark in solid glass lies on a photograph, bends it at every rounded edge, splits it into its colours and gathers its light in the shadow underneath. As the page moves, the picture passes below. | Not over a flat colour or a gradient: glass over nothing shows nothing. Not for a sentence | WebGL 1 |
| `darkroom` | scene | Under a red lamp the paper is blank; the developer runs over it, the shadows come first, then the greys, the lights last, and then the light goes on. As a loader inside an opening it follows what has really arrived, and ends as the first picture of the page, at its own place. | Not on every picture of a page, and not before a page that is ready at once | WebGL 1 |
| `held-to-light` | scene | The page is a sheet of handmade paper. Where the light falls through it, the fibres show, the lines of the mould, a watermark that is nowhere else on the page, and the writing on the back, the wrong way round. The lamp follows the hand, or fills up behind the sheet as the page loads. | Not where people have to read at once: nothing they need may stand only in the watermark | WebGL 1 |
| `marbled` | loud | Drops of colour fall on a bath and push one another aside, then a comb is drawn through them, and another. What comes out is a real marbled sheet, a different one for every name it is given: it can load a page, stand behind a title, or be the endpaper of each chapter. | Not with small text laid straight on it, and not with gradients or many tints: a bath has five pots | WebGL 1 |
| `slit-sheet` | loud | Six drawings are cut into one image that looks like noise; a sheet with slits is pulled across it, and the thing walks, gallops or turns. The reader pulls it by scrolling, the hand can, or time does. | Not for photographs with halftones, and not for more than one figure on a screen | WebGL 1 |
| `wood-type` | loud | The page's own words as if they had been pulled from a press: the grain of the block runs through the line, the ink is thin where the packing was low, and every letter has the dark edge where it squeezed out. A cylinder goes over the lines when they are first seen. | Not for fine faces, small sizes or running text: there it is dirt | WebGL 1 |
| `hanging-threads` | loud | The lower edge of a photograph does not stop: every point of it goes on down the page as a thread in its own colour, over the length of a screen or of the whole page. The words lie in clearings among them, and a hand passing through sets them swinging. | Not under long text, and not with a picture that is grey along the bottom | none |
| `carved-bar` | loud | A thin bar grows as the page arrives. It is made of something: stone, ice, wood, a photograph. It thickens to a slab, and from one end to the other the name is cut out of it, while all that is not a letter breaks off and falls. | Not with a thin face or a long name, and not where nothing in the business is cut, cast or quarried | none |
<!-- /generated -->

## Sections to read

Whole screens in single HTML files, each with one unusual way to put something, as an opening, in the middle or at the end. Look at them, take the construction, leave the words, colours and pictures.

<!-- generated:kit-sections -->
| Id | What it does | Not for |
|---|---|---|
| `parting-lines` | The things a workshop or a studio does, set as one running paragraph across the whole width; each opens where it stands. | Not the yellow, the narrow face or the words: they are a sample |
| `camera-on-the-thing` | One thing as wide as the screen, and under it its parts in one line, as large as a title. A part under the hand or the focus takes the camera there; its sentence appears where the title was. | Not a feature list with a picture beside it: every row has to have a place in the picture |
| `the-sentence-is-the-control` | What one wants is said as one sentence at display size; each value can be changed where it stands, and the thing itself, beside a chair, takes the size, the picture and the material that were asked for while the sum follows. | Not with choices that change nothing one can see |
| `a-ring-for-every-year` | A life or a firm as a cross-section: one ring for each year, as wide as what happened in it, and running off the page. The hand or the arrow keys read it. | Not with a gap closed or a year left out |
| `stands-on-its-choices` | One turned thing, as large as the screen allows, stands on the glazes it can have. Each band at its foot is one of them: press it and the glaze climbs the wall. The slice shows what it is made of, and its size and what it holds come from the maker's drawing. | Not with more than five options, and not as a row of small round swatches |
| `cloth-from-a-name` | A name woven: its letters are the draft, so nobody else has this cloth; the visitor can weave their own. The words stand on a label sewn over it. | Not a pattern generator with sliders |
| `folded-plan` | A plan, a map or a programme that opens as the reader comes to it, folded the way the paper one is, with what it is for beside it. | Not a poster that is never folded |
| `name-as-doors` | The name of the house is its navigation: every letter is a window onto one chapter's picture, and the picture of the letter under the hand or the focus opens from the letter to the whole screen. | Not for a name of more than nine letters, and not with pictures that need their edges |
| `billing-block` | A first screen that is a film poster: key art to all four edges, the title as tall as the picture's calm part, and at the foot everybody who made it, names tall and narrow, set the way a poster sets them. The title burns out of the picture as it arrives. | Not a photograph with a dark gradient and a play button |
| `one-horizon` | Photographs stand side by side, shifted until their horizons meet, so five places become one line across the screen and the title stands on it. The place under the hand or the focus takes width from the others; the line never moves. | Not with pictures of different kinds: then it is an accordion |
| `before-and-behind` | One cut-out thing, larger than the frame, stands between two layers of type: the great word behind it, the small text in front, and the shadow it throws falls on the word. Scrolling moves the three at the speeds of near and far. | Not with a cut-out lit from everywhere, and not when the word cannot be read past the thing |
| `light-table` | A body of photographs the way its maker looks at it: strips of film on a lit table, a loupe one moves over them, and grease pencil round the frames that survive. The line below says what one is looking at. | Not for goods in a shop, and not with pictures that are all meant to be equally good |
| `the-hang` | The screen is a wall three metres high. Every work hangs on it in its own centimetres, its middle at eye level, and a chair stands there so that one can tell. Scrolling walks along the wall. | Not for screens, films or anything without a size |
| `sky-from-elsewhere` | Above the horizon the sky of one place, below it the ground of another; scrolling moves the halves against each other, and at the last stop they agree and the place is real, with its name. | Not as a way to show a set of works: nobody sees one of them whole |
| `lit-windows` | The page ends as a house at night: the front is dark, a window is lit for every place one can still go, and the lights come on one after another as it rises into view. The window under the hand or the focus opens wide. | Not with twenty links: keep those as text below it |
| `test-strip` | One photograph across the screen in eight exposures, from bare paper to night, and each band is the way into one chapter. The band under the hand lets its light run over the whole picture. | Not with a portrait, whose face eight bands would cut up, or for a menu one needs on every page |
| `tracing-sheets` | A place seen from above, and over it the sheets of tracing paper on which it was thought through: the heights, the wind, the walls, the red question at the end. Each sheet softens what is beneath it; the list takes them off again, down to the bare rock. | Not with invented drawings, and not as a decoration of paper: every sheet has to say something the one below did not know |
<!-- /generated -->

## See them

The galleries play every part: open `skills/form-and-force/assets/kit/gallery.html`, or any `gallery-*.html` beside it, from a local server (`python3 -m http.server` in that folder). Each is laid out as a page about one thing, so a part is seen doing work:

| Page | Its subject | What it plays |
|---|---|---|
| `gallery.html` | Ways through a page | The large scenes: through the wall, one long take, the cloud, the menu, text that makes room |
| `gallery-harbour.html` | A harbour | A name as long as the sea is deep, the drawer, the sentence that hands its things over, the bar that becomes the end |
| `gallery-pictures.html` | A print room | What can be done to a picture: dissolved, lit, engraved, screened, folded into words |
| `gallery-light.html` | One photograph after another | What it can be made of: cut paper, a tray of developer, slabs in a room; and a word of glass on it |
| `gallery-press.html` | Paper, ink and thread | Wood type, marbled paper, a sheet held to the light, slits that make a figure run, a photograph in threads |
| `gallery-signature.html` | Names and things to turn | An opening, liquid and written type, galleries with weight |
| `gallery-reading.html` | The reading room | What helps reading and finding |
| `gallery-stage.html` | Objects in good light | The lit stage |
| `gallery-carve.html`, `gallery-dots.html`, `gallery-edge.html` | A stonemason, a photographer, a record label | One opening each, from the first moment to the page |

Their photographs are samples, free for anybody (CC0 or public domain, credited in `assets/kit/photographs/credits.json`) and named `sample-…`, because nobody can judge a part by a poor picture. No command copies one into a project, and `kit.mjs check` fails on a real page where one is left.

## What left the kit

0.7.0 took out what Claude writes as well by hand, what something else here does better, and what has been seen too often to be remembered. `find` and `show` still know these names and answer with the way that replaced them. 0.7.1 took out fifteen more and merged the openings into the sections. Why is in the decisions for [0.7.0](../development/decisions.md#070-less-and-better) and [0.7.1](../development/decisions.md#071-a-body-for-every-screen).

<!-- generated:kit-retired -->
| Was | Id | Instead |
|---|---|---|
| A collection along the axis of a question | `sorted-by-the-question` | Write it, or see light-table for an archive one looks through and the-hang for works at their own size. |
| A cut through the thing at its true measures | `cut-through-the-wall` | Draw it to scale with the page's own type. cut-and-whole cuts a turned thing open. |
| A form that answers | `form-states` | Write it for the form you have: sending, sent, wrong. |
| A front page | `broadsheet` | Write it from the real words. |
| A history to move through by hand | `time-rail` | Write it for your dates; as-long-as-you-have and regroup give time a form. |
| A picture, large, and back | `lightbox` | Write it: <dialog> and a View Transition, references/motion-craft.md section 9. |
| A programme written as a score | `programme-score` | Write it: a grid with time as its width, one row for each stage, the acts as long as they play. |
| A screen that closes round one word | `panels-lock` | Write it: sticky panels, references/motion-craft.md section 10. |
| A sentence that ends on its dot | `full-stop` | letter-flood does this and does more. |
| A story at the length you have | `as-long-as-you-like` | Write it: radio buttons, and spans that are hidden by the value. |
| An object falls through the words | `through-type` | pass-through does this with a real thickness: letters cut through a wall. |
| Begin inside, step back | `pull-back` | pass-through with {"back":true}. |
| Chapters that change by intent | `observer-slides` | Write it with scroll snapping, references/motion-craft.md section 10: taking the wheel away costs more than it gives. |
| Clip reveal for pictures | `clip-reveal` | Write it: one clip-path and one scale, references/motion-craft.md section 7. |
| Contact, and whether somebody answers | `is-anybody-there` | Write it: an address one can press, set large. lit-windows ends a page with somebody at home. |
| Contour lines shader | `contour` | For a ground made of lines take engraving, with your own picture in it. |
| Dither shader | `dither` | halftone and engraving print your own picture. |
| Full-screen menu overlay | `menu-overlay` | menu-bands: the chapters share the screen. |
| Horizontal track | `horizontal-track` | long-take does this as a camera move, with pictures at different distances. |
| Image displacement under the pointer | `image-displace` | image-dissolve with {"mode":"ripple"} or "warp". |
| Image trail | `image-trail` | Seen on too many pages, and it says nothing. hand-label or open-plane give the hand something to do. |
| Index that rearranges (Flip) | `flip-index` | Write it: Flip between two layouts of one list, references/motion-craft.md section 9. regroup sorts along an axis. |
| Ink trail shader | `ink-trail` | liquid-reveal paints with the hand, and shows something. |
| Into the next chapter through your own mark | `into-the-mark` | pass-through with your mark as its path. |
| Is anybody there now | `open-hours` | Write it: Intl.DateTimeFormat with the maker's time zone, and one sentence that says what it means. |
| Land as a cloud of points | `dot-terrain` | A ground of points says nothing about a subject. references/creative-coding.md if yours is made of points. |
| Line drawn by scroll | `draw-line` | Write it: a dash offset or DrawSVG on a scrub, references/creative-coding.md section 4. path-traveller sends something along the line. |
| Lines from behind a mask | `lines-mask` | Write it: SplitText lines inside a mask, references/motion-craft.md section 6. |
| List with a pointer-following preview | `hover-preview` | Write it: one floating picture that follows the pointer; or image-dissolve in one steady frame, changed from the list. |
| Names on a turning drum | `drum` | coil hangs the pictures on a winding path with depth. |
| One collection, sorted by the question | `regroup` | Write it: buttons that set a value, and FLIP for the way there, references/motion-craft.md section 9. open-plane and light-table show an archive one wanders through. |
| One in front, the others named | `one-comes-forward` | Write it: a grid whose chosen track grows. |
| One outline becomes the next | `shape-shift` | Write it: MorphSVG between two drawn paths, references/creative-coding.md section 4. |
| One side holds the claim | `held-side` | Write it: position: sticky, references/motion-craft.md section 10. |
| One text at several lengths | `as-long-as-you-have` | Write it: radio buttons, and spans that are hidden by the value. |
| One thing between its name and its price | `object-between` | before-and-behind sets one thing into its own name; studio puts it in light. |
| One view, chapters pass over it | `chapters-pass-over` | Write it: the next one is laid over, references/motion-craft.md section 10. |
| Picture that travels into its detail | `shared-detail` | Write it: a View Transition with one name on both pages, references/motion-craft.md section 9. |
| Pictures at true ratios, keyed to a legend | `contact-sheet` | Write it from the real pictures; hung-prints and long-take show a set. |
| Pictures drifting in their frames | `frame-drift` | Write it: a picture taller than its frame on a scrub, references/motion-craft.md section 7. |
| Pinned steps with a changing stage | `pinned-steps` | Write it: position: sticky beside a list, references/motion-craft.md section 10. staged-subject moves one subject through its scenes. |
| Pricing as one graph | `price-as-a-line` | Write the table and set it well. the-sentence-is-the-control does it when the price follows from two or three choices. |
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
| The plan is the menu | `plan-key` | Draw the true plan as SVG and link its rooms. camera-on-the-thing moves a view over one; folded-plan opens one. |
| The title opens and the work comes out | `title-river` | long-take carries a line of type between its pictures. |
| The visitor's question first | `first-question` | the-sentence-is-the-control asks in a sentence. |
| The way as the horizon | `profile-horizon` | Write it: the true heights as a clip-path over one photograph. path-traveller goes along a way. |
| Through a word into the picture | `aperture-pass` | pass-through with any path as its opening. |
| Through the wall into the place | `two-windows` | pass-through with a path of two openings. |
| Too large for the page | `larger-than-the-page` | before-and-behind does it, with the name behind the thing and its shadow on the name. |
| Two states divided by a line | `compare` | Write it: two pictures and a range input, references/motion-craft.md section 11. liquid-reveal compares by painting. |
| Variable weight under the pointer | `type-weight` | Write it: a variable axis per letter by distance to the pointer, references/motion-craft.md section 6. |
| Walk through the sentence | `depth-type` | Write it: a cut-out over a headline over its picture, three layers, references/motion-craft.md section 7. |
| What each plan costs at your size | `cost-lines` | Write the table and set it well. the-sentence-is-the-control does it when the price follows from two or three choices. |
| Word made of points | `point-field` | A ground of points says nothing about a subject. references/creative-coding.md if yours is made of points. |
| Work as a house cut open | `house-of-rooms` | lit-windows is the house by night, as the way on at the end of a page. |
| Zoom through a window | `zoom-through` | pass-through does this with a wall that has a thickness. |
<!-- /generated -->

## What was taken from others

Some parts began in another kit. Each carries its origin in its first lines, the catalogue records what was changed, and the licence is in `assets/kit/licenses/`. The list is in the [third-party notices](../../THIRD_PARTY_NOTICES.md#taste-skill).
