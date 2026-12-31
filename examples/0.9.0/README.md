# Five sites from 0.9.0

They were made on 2026-12-29 and 30 while 0.9.0 was developed, by the model that worked on the skill, following the skill, and corrected many times. The first three were to answer one question: does the skill still lead to sites that are its own, now that it also holds twenty-four experiments? So each had to work in another way than sites of its trade do, and none may be a show of parts. The last two were made after judges had said what was missing in pages of this version. Each had to answer *what does the page say after one has done something that it did not say before?*

| Site | What it is | From the kit | From the experiments |
|---|---|---|---|
| [Marl Street Baths](#marl-street-baths) | A public bath one walks through | Nothing | Nothing |
| [Torso](#torso) | An essay with holes in it | `raking-light`, in one place, since 2026-12-30 | Nothing |
| [One Metre](#one-metre) | A wire that is sold straight | `studio`, as it is | The thought of `one-line-many-verbs` |
| [Fairly Sure](#fairly-sure) | An AI that reads delivery notes, and says how sure it is | Nothing | Nothing |
| [Sill](#sill) | Architects who draw the openings first | `window-light`, turned | Nothing |

### Asked a second time

On 2026-12-30 the first three were asked again, after the skill had been told to weigh what is made against what is there ([decisions](../../docs/development/decisions.md#the-balance)). What each is remembered by was held against the strongest thing in the kit:

| Site | The strongest thing in the kit | Answer |
|---|---|---|
| Marl Street Baths | `pass-through`, `standpoint` | **Made**, as before. One goes through one door there and through seven rooms here, each warmer than the last |
| Torso | `set-in-words` for the head; `raking-light` for the wound | **Made**, and one piece **set in**. The kit had a conservator's lamp all along. The first time nobody asked for it, and the chapter had a photograph in which nothing happened |
| One Metre | `studio`; the experiment `one-line-many-verbs` | **Set in** and **turned**, as before |

All five are samples. The bath, the magazine, the wire, the firm and the architects do not exist; what the essay says about museums and restorers does, and its sources stand at its foot. Nobody but their maker has judged them, and they are no comparison with Claude alone.

These folders are for people to look at. The skill does not know them: they are in no catalogue, no search finds them, and a test keeps it so.

## Open them

Serve the folder:

```bash
python3 -m http.server --directory examples/0.9.0 8000   # then http://localhost:8000/01-spatial/
```

*One Metre* fetches Three.js from jsDelivr. The others need nothing but their folder. A double click on an `index.html` opens them too, only that in *Torso* the text then does not run round the heads and the lamp stays off: a browser does not read a picture's outline or its points from disk.

## Marl Street Baths

![A white tiled room with a round-arched door in the middle. Through it one sees a green room, then a turquoise one, a yellow, a coral and a red one, each behind the other, and light at the end. Left of the door stands Marl Street, right of it Baths. At the right edge hangs a thermometer](01-spatial/first-screen.webp)

![The long pool, seen from just above the water. The turquoise wall and the yellow room behind the door are mirrored in it](01-spatial/in-use.webp)

![Night and snow. The long brick bath from outside, with a row of lit windows: white, green, turquoise, yellow, coral, red, and white again](01-spatial/the-end.webp)

| | |
|---|---|
| The site everybody would get | A photograph of still water, "Slow down", three treatments in cards, opening hours, "Book now" |
| The idea | The rooms of the bath stand in one line, and each is warmer than the last. So do the pages |
| The signature | One walks. From the first screen one sees through every door to the last. The eye is at the height of a head in the dry rooms and just above the water in the pools. In the steam room, at 48 degrees, nothing can be seen, and one has to wave a hand to find the door |
| How far it reaches | The menu is a thermometer on which every room stands at its true degree, and the mercury goes along. The words hang on the walls and pass by. The last door leads out into the snow, where the mercury falls to 4, and one turns round and sees all seven rooms lit, from outside |
| How it is made | One fragment shader and no library. The building is a row of arches; a ray is followed from room to room through the doors, gathers the steam of each, and is sent on once more where it meets water |
| Found in the kit | `pass-through` goes through one door into a photograph, and `standpoint` closes one picture; neither has rooms that stand behind each other. For the scale as a menu and the steam it had nothing near |
| Taken | Nothing |
| Seen and mended | The lamps were white balls in the air and shone into the words; now they hang between the arches. Words ran out of the picture in the wide pools, so one now swims a little to the other side in each. The phone got its own picture, with the words on the floor below the door |
| Weak in it | The rooms are empty: no person, no towel, no bench. A computer with a weak graphics chip draws it with fewer points, and one without gets plain coloured sheets with the words. Who only wants the opening hours has them on the first screen, and the address on the last |

## Torso

![A dark green screen covered in tiny lines of text. At the right the same text forms the marble head of an old man, with a hole where the nose was; the words of the nose lie in a heap below his chin. At the left, large: What goes first](02-editorial/first-screen.webp)

![The wound from very near, lit from below. The skin of the marble is smooth, and the rough break where the nose was throws small shadows upwards](02-editorial/the-lamp.webp)

![Three shelves in the dark, on which pink words stand like things in a museum: nose, lips, face, accident, building work, present, breathing](02-editorial/in-use.webp)

| | |
|---|---|
| The site everybody would get | A marble head to the edges with a fine serif over it, a drop cap, one column, a pull quote |
| The idea | The essay has the history of the marble it is about. Words are missing, a restorer puts in his own, somebody takes them out again, and they end in a glass case |
| The signature | A portrait made of the essay's own text, whose nose falls off while one looks, and is replaced in another typeface by words that are too sure of themselves |
| How far it reaches | Twenty-three words of the text are such holes. They are empty in the first chapter, filled in the second and fall out in the third, and a switch does it for all of them. In the last chapter they stand on shelves: pressing one takes the reader back to its place. The final word of the essay is lost, and the reader puts one in |
| Found in the kit | `set-in-words`, where a photograph becomes text under the scroll, and `flow-round`. Both are near. But here the text is the picture from the start, and it breaks. The second time: `raking-light`, which is how a conservator looks at stone |
| Taken | `raking-light`, as it is, over the wound in the third chapter. The hand carries a low lamp round the break |
| Seen and mended | The first head could not be recognised: its lights had to be pulled apart, and the letters set closer. The wall of text cut off his cheek until it ran round each line of the title. Two cut-outs had steps in the neck. The large picture showed the eyes, and shows the wound now. The switch between *as found* and *restored* did nothing to the head on the first screen, where one tries it first; `look.mjs --use` showed it, and the head now gets its nose, and loses it again. The lamp made sand of the polished marble, because it took the grain of the photograph for stone; it was given a drawing of the heights, in which only the break is rough |
| Weak in it | A text with holes is harder to read, on purpose; the switch is there for who would rather read. A screen reader reads all words and misses the point, though not the text. The chapters are three heads and a detail, and the last screen is type alone |

## One Metre

![A blue screen. The words One metre reach from edge to edge, and below them a straight silver wire of exactly the same length](03-experimental-product/first-screen.webp)

![The same wire in the dark as a candlestick: a spiral on the table, a loop, and four turns round a burning candle. Behind it the word Candlestick, as wide as the screen](03-experimental-product/in-use.webp)

| | |
|---|---|
| The site everybody would get | The product turning on a pale ground, three features with icons, a choice of colours, "Add to basket" |
| The idea | There is one wire on the page, and it is always one metre long |
| The signature | The wire is an egg cup, a candlestick, a note holder and a stand for a pear, and between them it is bent before one's eyes. Then the visitor takes hold of it. The shape can be sent to somebody as a link |
| How far it reaches | The titles are all equally long too: the letters get wider or narrower. The menu is the same wire six times. In the end it is straight again, which is how it is sold |
| How it is made | The wire is kept as a row of directions, not of points. Only the directions turn, so it cannot grow. The length that the page shows is measured |
| Found in the kit | `studio`, for a lit thing beside texts, and the experiment `one-line-many-verbs`, in which one drawn line is a kettle, a boat, a gull |
| Taken | `studio` as it is. From the experiment only its thought and its warning, that the line has to have been one from the start; nothing of its drawing, its springs or its code |
| Seen and mended | The title lay over the wire, and the glow of the flame cut through the candle. The search did not find the experiment when it was asked for a wire that is bent, and does now. `studio` could only stand still or move all the time; it now has `wake()`, for a scene that moves when somebody touches it. Straightened by the visitor, the wire ran out of the screen at both sides and looked endless; now one steps back until both ends are to be seen |
| Weak in it | The shapes were drawn and measured, and never bent by hand from real wire. The visitor can bend only in one plane. On a phone the straight wire is thin, and lies aslant because it does not fit otherwise |

## Fairly Sure

![Pink paper, filled to the edges with one dark blue text. Some words are heavy, others thin as a hair: revolutionary, instantly, all, never. Below it a ruler that stands at 50 percent](04-ai-company/first-screen.webp)

![White paper. Of the whole text four lines are left, as large as the sheet: It makes mistakes. You need Ines. The words that fell out lie small at its foot, and the ruler stands at 100 percent](04-ai-company/in-use.webp)

![The first text once more, with corrections in red handwriting: all is crossed out and most is written beside it, never becomes sometimes. Below it a large telephone number](04-ai-company/the-end.webp)

| | |
|---|---|
| The sites everybody would get | The plain one: a dark screen, a glow, "Intelligence for your documents", three features. The clever one: a scan line runs over a page and turns the scrawl into type |
| The idea | The firm's program says of every word how sure it is, and what is under the customer's number goes to a person. So does the page, with its own claims |
| The signature | The page is one text. The scroll, or the ruler, sets how sure a thing has to be, and what is not falls out. "It never makes mistakes" becomes "It makes mistakes", "You never need Ines" becomes "You need Ines". What is left grows until it fills the sheet |
| How far it reaches | How heavy a word is says how sure it is, before anything has moved. The pink copy is what one says at fairs, the yellow what one says on the telephone, the white what one signs. In the middle the same ruler stands under a customer's delivery note, and decides how many mistakes go out and how many seconds Ines needs. In the end she has been over the first text by hand. The price, the place, how long notes are kept and how many people work there are words of that text, and have no screen of their own |
| Found in the kit | `word-on-the-line` and `the-hang` were nearest. Neither lets go of words |
| Taken | Nothing |
| Seen and mended | The last sentence ended in a comma. The torn-off sheet stayed in sight at the edge of a phone. The words that had fallen were too thin to read, and on the phone ran into the text. With the Tab key one came to the telephone number before the ruler, so the page jumped to its end and the focus stood outside the screen: `look.mjs --use` found that, and no picture showed it |
| Weak in it | The note in the middle is words at the left and an object at the right. The thinnest words of the first text are hard to read, on purpose; a screen reader hears only the claims that are true. It is all type and paper, and somebody who does not read gets little |

## Sill

![A dark room of raw concrete. In the far wall a long low opening, through it bright sky, its measures drawn beside it like in a plan. Low sun lies along the wall. Large: Ward 4](05-architecture/first-screen.webp)

![The same room, now red. A tall narrow slit is cut into the wall; a thin line of sun falls through it across the floor. Large: The quiet room. You have cut 0.40 by 3.05](05-architecture/in-use.webp)

![Night, from outside. The whole wall stands open, the red room behind it is lit by one lamp, and its light lies on the ground. Large: Somebody is still up](05-architecture/the-end.webp)

| | |
|---|---|
| The sites everybody would get | The plain one: a photograph of a concrete house to the edges, a name, a grid of projects. The clever one: a plan that builds itself up into a house while one scrolls |
| The idea | What a room is for is decided by its opening. A sill at 55 centimetres is for somebody lying down |
| The signature | One cuts an opening into the wall of a dark room, by dragging. The light that falls in is the light of that hole, at that hour. The page names the building of theirs that has the nearest one, says what it is for, and the room takes its colour |
| How far it reaches | The list of works is seven openings at one scale. The scroll is the day: the sun goes across the floor, and every hour says something about how they work and what it costs. Whoever only scrolls sees all seven cut. After sunset one goes out through one's own opening, turns round, and sees it lit |
| How it is made | One fragment shader and no library. The sun is followed back through the thickness of the wall, the light of the sky is what each point can see of it, and the bright patch on the floor lights the wall again. The eye needs a moment to get used to the dark |
| Found in the kit | `window-light`, `studio`, `tracing-sheets`. `for` did not name the first one when it was asked for an opening in a dark room, and does now |
| Taken | `window-light`, turned: that light gets softer the further it has come, and keeps quiet under the words. There it is a window at the side of a page. Here it is a room with a floor, through a hole that somebody cuts |
| Seen and mended | The sun lay on the words. The floor was a narrow strip on a wide screen. The highest opening was cut off by the top edge, and the bar at the top kept the hand from the wall. Whoever only scrolled saw the same room five times |
| Weak in it | The seven buildings are a sentence each, and one never sees them. What lies outside is a grey line of hills. Without WebGL there is only the text on a dark ground. A thumb can cut in the upper half of the screen only, because the lower half has to scroll |
