# Craft

What to do with your hands once the direction stands. Numbers marked * were measured on 54 sites of the library at 1440x900 on 2026-12-25; the rest is judgement. A direction may break any of it on purpose.

## Composition

- **Compose the screen, then see what it is made of.** Decide what fills it, where the weight is, what lies in front of what, and where the words have their place. Only then ask which pieces are a list, a button, a kit part, and which have no name and are simply drawn with a grid, a few absolute boxes or one SVG. A page put together from components looks like its components. If no pattern exists for what you see, that is a good sign: build it.
- **Decide the mass first.** Squint: one large shape, one counterweight, emptiness on one side. If the squint shows an even spread, move something until it does not.
- **On the first screen one picture, film or scene usually covers everything** (median 100%, lowest quarter 58%*). Below it, on half of the sites every screen we photographed has a picture, film or scene of at least a third of the screen*.
- **Use the frame.** Things touch the edge, are cut by it, or stand well clear of it. A 24 px gap all round everything is the sound of a template.
- **One grid with few edges.** Text starts at two or three positions across the whole page. Break the grid once, with the thing that matters.
- **Two pictures are never the same size** unless being a set is the point. Then make them truly a set: one light, one camera, one crop.
- **Overlap makes space**: type behind an object, a caption on the seam, a picture that enters before its section does.
- **Emptiness is placed, not left over.** An empty half beside a full one is composition; 200 px of nothing above every heading is padding, and so is the blank stretch where a pinned scene has let go.
- **Sections meet.** Decide each seam: a cut, one ground sliding over another, a picture that belongs to both, a line that goes on ([motion §6](motion.md)).

## Type

- **Two or three sizes on the first screen***, few more on the page. Far apart: a large one, a reading size, a small one. A ladder of middle sizes (22, 28, 32, 40 all in use) makes a page look like a document.
- **Large is a choice, not a virtue.** The median headline on those first screens is 3.3vw, the upper quarter starts at 5vw and wordmarks go to 17vw and beyond*. Large type needs little company.
- **Set display type tight**: leading 0.85 to 1.0*, tracking 0 to -0.04em*; the larger, the tighter. Capitals and small sizes the other way.
- **Break headlines by hand**, by sense, at each width. `text-wrap: balance` for the rest.
- **Choose the face for its voice**, then test it with the real words: some names look wonderful in a face and some do not. Load only the weights in use, as WOFF2 in the project, with a metric-matched fallback.
- **Text**: 17 to 21 px on a desktop, 16 to 18 on a phone, 50 to 70 characters, leading 1.4 to 1.6, real quotation marks and dashes, figures that align in tables. In full ink, not grey.
- **Words beside a great picture must hold their own.** There are few of them, so set them larger: the sentence under a headline at 22 to 30 px on a desktop, in a column that belongs to the composition and is not a note in its margin. Small, timid text was named by blind judges on every page of ours they saw.
- **Small print**: 12 px at least, little of it, and not in capitals by habit.

## Colour and light

- Start from the light in the main picture: take ground and ink from its shadows and highlights, and the page and the picture are in one room.
- One ground, one ink, one accent that marks what matters. The ground may change completely between chapters; the accent keeps its job.
- Pure black and white are rarely in the world you are building. Neither is beige by default.
- A gradient is light on something: sky, glow, a curved surface. If you cannot say what is lit, use a flat colour.
- Text on a picture is made readable by the picture: choose a frame with a quiet area, or darken in the direction its own light already falls. Check the worst crop.
- **Words get a place that was made for them.** A blurred, faded or flattened patch laid over the picture, or a white box around the menu, looks like a repair. Compose an emptiness into the scene, move the subject, or give the words a field of their own with a real edge.

## Pictures

- Crop hard. The subject is cut by the frame, or it is small in a large space.
- Vary the distance: place, person or thing, detail. Three medium shots in a row are a catalogue.
- One treatment for all found pictures (a common grade, one tint, grain, a duotone from the palette) makes strangers into a series.
- Compress to AVIF or WebP, width and height set, `fetchpriority="high"` on the first one, the rest lazy. Useful `alt`, or empty when it says nothing new.

## Precision

The difference between good and made with care is a few pixels, in twenty places. `look.mjs` measures the first four and lists them under DETAILS; each is a question, and a yes to all of them takes ten minutes.

- **Things agree or they differ.** Two edges 6 px apart, a caption one line below the picture's foot, sizes of 17 and 18: make them the same, or make the difference plain.
- **Large letters stand on the line by eye.** A display face carries white at its left: pull it back (`margin-left: -0.04em`, whatever the letter needs) until its stem is over the text below.
- **Baselines meet.** Words beside words share a baseline or a cap height; words beside a picture share its top or its foot.
- **Line ends are chosen** at each width: no word alone, no name or number broken, no "of" left hanging in a headline.
- **Every crop has a point.** Set `object-position` for each picture at each width, to what the picture is about. Look at the phone: the subject is often outside.
- **Distances say what belongs together**: nearer inside a group than around it, and three or four distances in the whole page.
- **An answer changes one thing** in the thing itself, at once, in the site's character, and its neighbours keep still or make room.
- **What overlaps obeys one light**: the same side, softness and darkness for every shadow, or none.

## Words

- Write them before you lay out, and read them aloud. They are for one reader who knows less than you think and is in a hurry.
- Headlines say something: a claim, a fact, an instruction. "Crafting experiences that matter" says nothing. Concrete nouns, ordinary verbs.
- **Do not be charming in every line.** A page of short witty sentences ("Nobody clapped. They measured again.") is as recognisable as the corporate kind. One good line, then plain information.
- Buttons name what happens: "Book a visit", "Read the case".
- Half as many words as you first wrote.

## Interface

- Navigation is a small, well-made thing: three to five plain links, or a menu that is a page in its own right. It stays readable over every section.
- Hover, focus, active, disabled, loading, empty, error: drawn in the same world as the rest. Visible focus is part of the design.
- Forms ask for the least possible, keep what was typed, and answer in a sentence.
- The cursor, the scrollbar, the selection colour, the 404: only if the world really reaches there.

## The phone

Compose it again. The desktop picture is rarely the phone's: choose another crop (`<picture>`) or another picture. Type may grow relative to the screen. What was side by side becomes a sequence with its own order, what was hover becomes visible or a tap, pinned scenes get shorter. Use `svh`, not `vh`. The phone has a first screen worth sending to a friend as well.
