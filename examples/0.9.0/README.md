# Three sites from 0.9.0

They were made on 2026-12-29 while 0.9.0 was developed, by the model that worked on the skill, following the skill, and corrected many times. They were to answer one question: does the skill still lead to sites that are its own, now that it also holds twenty-four experiments? So each had to work in another way than sites of its trade do, and none may be a show of parts.

| Site | What it is | From the kit | From the experiments |
|---|---|---|---|
| [Marl Street Baths](#marl-street-baths) | A public bath one walks through | Nothing | Nothing |
| [Torso](#torso) | An essay with holes in it | `raking-light`, in one place, since 2026-12-30 | Nothing |
| [One Metre](#one-metre) | A wire that is sold straight | `studio`, as it is | The thought of `one-line-many-verbs` |

### Asked a second time

On 2026-12-30 the three were asked again, after the skill had been told to weigh what is made against what is there ([decisions](../../docs/development/decisions.md#the-balance)). What each is remembered by was held against the strongest thing in the kit:

| Site | The strongest thing in the kit | Answer |
|---|---|---|
| Marl Street Baths | `pass-through`, `standpoint` | **Made**, as before. One goes through one door there and through seven rooms here, each warmer than the last |
| Torso | `set-in-words` for the head; `raking-light` for the wound | **Made**, and one piece **set in**. The kit had a conservator's lamp all along. The first time nobody asked for it, and the chapter had a photograph in which nothing happened |
| One Metre | `studio`; the experiment `one-line-many-verbs` | **Set in** and **turned**, as before |

All three are samples. The bath, the magazine and the wire do not exist; what the essay says about museums and restorers does, and its sources stand at its foot. Nobody but their maker has judged them, and they are no comparison with Claude alone.

These folders are for people to look at. The skill does not know them: they are in no catalogue, no search finds them, and a test keeps it so.

## Open them

Serve the folder:

```bash
python3 -m http.server --directory examples/0.9.0 8000   # then http://localhost:8000/01-spatial/
```

*One Metre* fetches Three.js from jsDelivr. The other two need nothing but their folder. A double click on an `index.html` opens them too, only that in *Torso* the text then does not run round the heads and the lamp stays off: a browser does not read a picture's outline or its points from disk.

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
| Seen and mended | The first head could not be recognised: its lights had to be pulled apart, and the letters set closer. The wall of text cut off his cheek until it ran round each line of the title. Two cut-outs had steps in the neck. The large picture showed the eyes, and shows the wound now. The lamp made sand of the polished marble, because it took the grain of the photograph for stone; it was given a drawing of the heights, in which only the break is rough |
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
| Seen and mended | The title lay over the wire, and the glow of the flame cut through the candle. The search did not find the experiment when it was asked for a wire that is bent, and does now. `studio` could only stand still or move all the time; it now has `wake()`, for a scene that moves when somebody touches it |
| Weak in it | The shapes were drawn and measured, and never bent by hand from real wire. The visitor can bend only in one plane. On a phone the straight wire is thin, and lies aslant because it does not fit otherwise |
