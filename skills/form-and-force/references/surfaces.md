# Surfaces

How a picture, a word or a whole page gets a body: what each treatment looks like, how it is made, where it belongs, where it breaks and what it costs. Read it when a screen is right as a layout and still flat, or before you write a treatment of your own. Names in `code` are parts of the [kit](kit.md) (`kit.mjs look <id>` shows them moving); the rest is a recipe.

## Contents
1. Which one, if any
2. Done to a photograph
3. Done to words
4. The page as a material
5. Light and matter behind the words
6. Joined with CSS alone
7. With picture, type and movement
8. What it costs, and what browsers do to it
9. One of your own

## 1. Which one, if any

Ask what the subject itself leaves on things: a press leaves ink, a loom leaves a weave, the sea leaves a line, a lamp leaves a shadow. The treatment is that trace. If the subject leaves none, good photographs under one grade are the better answer, and most pages want exactly that.

- **One treatment to a site**, used where it means something, and the rest plain. Two are a sample book.
- **It has to say more than the untreated picture.** Put both side by side. If the plain one is stronger, you have your answer.
- **Real processes beat invented ones.** Marbling, etching, watermarks, contact strips and folded maps have rules, tools and faults, and people recognise the faults. Look up how it is truly done before you write a line.
- **It is a still first.** What only looks good while it moves is not a surface but an effect.

## 2. Done to a photograph

| Treatment | What one sees | How it is made | Belongs to | Breaks when | Cost |
|---|---|---|---|---|---|
| `engraving` | Tone made of lines that swell in shadow and bend over the form | Distance to the nearest of many parallel lines, moved by the picture's height, width by its tone | Print, money, maps, botany, spirits | The picture has fine detail or no large forms | Drawn once |
| `halftone` | Dots whose size is the tone, one ink or two at two angles | A rotated grid per ink, sampled at the middle of each cell | Press, music, comics, a cheap edition | Very small cells: moiré, or just grey | Drawn once |
| `cut-paper` | Four to seven sheets of coloured paper with an edge, a thickness and a shadow | Picture blurred, cut at tone steps, distance to each cut as height | Landscape, fog, children's books, food | Faces and crowds; the light parts are not where the sky is | Redrawn while the lamp moves |
| `set-in-words` | The photograph made of the text that belongs to it | Glyph atlas in two weights, cell colour from the picture, weight from its tone | An interview, a log, a statement | The text is filler: somebody will read it | Fine raster |
| `raking-light` | Weave, chisel marks and glaze come forward under a low lamp | Relief from brightness, lit by a moving low light | Craft, conservation, stone, cloth | Flat graphics; a picture with its own hard shadows | While the lamp moves |
| `darkroom` | Under a red lamp the picture comes up, shadows first | Development time per pixel from its tone, a wet film on top | Photographers, memory, a wait | Pictures without real blacks | A few seconds |
| `liquid-reveal`, `lens` | A second picture, or the same one closer, under the hand | A mask with memory; a disc that magnifies and bends at its rim | Before and after, X-ray, plan and house | The two pictures do not share a framing | While the hand moves |
| `image-dissolve`, `disperse` | One picture becomes the next through a material | Noise threshold, columns, slats; or particles that carry their own pixels | Rooms of one house, states of one thing | Unrelated pictures | While it changes |
| `standpoint` | Loose shards that are the picture from one place only | The picture projected on planes at different depths, camera moved by the scroll | A place, an investigation, a point of view | Pictures without a clear depth | Low |
| `slit-sheet` | Stripes that turn into a running figure under a sheet of slits | Six phases cut in columns, woven together; a mask moved by one slit a step | Early cinema, movement, dance, horses | The figure is not readable as a silhouette | Very low |
| `hung-prints`, `coil`, `unfold` | Prints with weight, a band of pictures, a folded sheet | A small cloth or hinge simulation, one light | Pictures as things one owns | The picture is a mood and not an object | While moving |
| Two inks from CSS | Shadow in one ink, light in the other | Greyscale picture, `multiply` in the light ink, `lighten` in the dark one, on an isolated parent | A quick series out of unequal pictures | Skin, food | Nothing |

## 3. Done to words

| Treatment | What one sees | How it is made | Belongs to | Breaks when |
|---|---|---|---|---|
| `wood-type` | Grain through whole lines, thin ink, a dark squeezed rim | Grain noise along the line, distance to the letter's edge for the rim, a cylinder's pressure across | Posters, fairs, bars, breweries | Fine faces, sizes under 60 px |
| `cast-glass` | Solid glass on a photograph, light gathered in the shadow | Distance field as a rounded height, refraction per colour, a mirrored window | Drinks, water, perfume, optics | Thin letters; a flat ground, which gives it nothing to bend |
| `liquid-mark` | A drop that becomes the word, and gives under the hand | Two distance fields mixed, so every state between is a shape | A short name, an opening | More than a dozen letters |
| `carved-bar` | A bar, a slab, then the name cut out of it, and the waste falls | Letters and waste as separate pieces cut from one picture of the material | Stone, ice, wood, bread | Thin faces |
| `written` | A pen writes it in the order of a hand | The middle line of each stroke found in the letters, a brush as wide as the stroke | Notes, signatures | Book faces |
| `woven-name` | The cloth that this name makes | A weaver's draft read from the letters | Weavers, archives of names | It has to be read as a word |
| `blind-relief` | Letters let into the page's own ground, seen only by light and shade; real materials inside them | One distance field gives every slope of the moulding; one lamp for the whole page; never more than a tenth of light added or taken | Interiors, stone, stationery, perfume | Thin letters; black or white grounds; used for buttons and cards |
| A picture inside letters | The place seen through the name | `background-clip: text` on heavy type; `mask` when it must also move | One name, very large | The picture is busy, or the letters are thin |
| A thing before and behind its name | A cut-out stands in the word | Two copies of the picture, the upper one cut out, the word between | A portrait, a product | The cut is not clean |

## 4. The page as a material

`held-to-light` makes the page a sheet with a watermark and writing on its back. `marbled` makes the endpaper, a different one for each name. `hanging-threads` lets a photograph run on down the page in its own colours. `material-seam` lets the edge between picture and page tear, wick or crumble. `blind-relief` makes it a wall with a mark pressed into it, frames of the same moulding, and a last screen tiled with the mark. `growth-rings` and `cut-and-whole` draw a true quantity as a cross-section.

Light can be the material too: with `page-hours` ground and ink follow the clock, by moods you mix. Then every colour of the page has to come from these two, or one block stays behind in the afternoon.

They set the ground of the site, so decide them before the palette: the ink, the paper and the accent come out of them. Everything above them is print and has to behave like print: no cards, no drop shadows, no glass.

## 5. Light and matter behind the words

`window-light`, `pool-light` and `reeded-glass` are places with weather, not gradients: they say what time it is and where one stands. Keep the words in the calm part (`data-ff-calm`), take their colours from the same light, and give them the whole screen. As a strip behind a paragraph they are wallpaper.

## 6. Joined with CSS alone

- **A sky from elsewhere.** The upper half of one photograph over the lower half of another, one horizon through both, one grade over both. Works when light direction and haze agree.
- **One thing, two photographs.** Both cut exactly through what they share (the moon, a mast, the edge of a table) and joined at the cut, at one scale: one moon over two nights.
- **One horizon.** Several places side by side in slits, each shifted so that all horizons meet at the same height. The offset belongs to each picture and is found by eye.
- **Exposures.** Bands of `backdrop-filter: brightness()` over one quiet picture; the band under the hand widens to the whole.
- **Tracing paper.** Sheets with a small `backdrop-filter: blur(1.5px) contrast(.8) brightness(1.1)` laid one on another: blur and paleness add up with depth. They must be siblings; a parent with a filter, an opacity or a blend mode ends the effect.
- **Words fastened to the picture's edge.** Set the line so that its baseline is the edge itself, not 24 px from it.
- **The line that is already there.** Trace the ridge, the roof or the quay in the photograph itself. It carries words (`word-on-the-line`), a house or a road; a second copy of the picture, cut along the same line and laid in front, hides their feet, and they stand in the place instead of on the picture.
- **An empty cell counts.** In a wall of pictures one place left open is the place where the eye rests, and where the words go.

`kit.mjs find "<the idea>" --kind section` has pages built in this way, to read and take apart.

## 7. With picture, type and movement

- **Picture.** Choose it for the treatment: tone for engraving and cut paper, colour along the lower edge for threads, a clear horizon for joins, real depth for shards. Crop before treating.
- **Type.** Plain and still beside a strong surface, in a colour taken from it. If the words are the surface, everything else on the screen is small.
- **Two sizes and nothing between.** A treated screen carries one very large thing and one reading size.
- **Movement.** The surface moves by its own cause: the lamp, the hand, the press, the air. It arrives by being made (inked, laid down, developed, woven), which gives an entrance no fade can give, and an opening for free: a surface with a `progress` can stand inside `opening` and be finished exactly when the page is ready.
- **After it**, a screen that is only text or only a plain picture. The eye needs something to compare with.

## 8. What it costs, and what browsers do to it

- A full-screen shader of this kind takes 1 to 5 ms a frame at one device pixel per CSS pixel on a fast laptop, and up to three or four times that at two; expect a phone to need several times as long. Cap the density at 1.5, draw only while something changes, stop off screen.
- **Never run a large SVG filter again and again.** A displacement chain that Chrome holds at 60 fps took more than two seconds a run in WebKit. Bake it into a canvas once, or write the shader.
- **`ctx.filter` on a canvas does nothing in WebKit.** Write the blur out as three box passes, or do it on the graphics card.
- `backdrop-filter` on several large sheets is cheap in Chrome and WebKit and was slow in our Firefox test. Four sheets, not forty.
- A canvas knows the width of a face only by its name (`condensed`, `semi-expanded`): a variable width set in per cent is drawn too narrow unless you give the nearest name and correct the spacing.
- Behind every canvas stands the real picture or the real word, visible before the first frame, without WebGL and with reduced motion.

## 9. One of your own

1. **Watch the process.** What tool, in what order, what goes wrong? Three facts are enough to make it look true: the order in which things happen, where it fails, how light falls on it.
2. **Find the one field.** Nearly all of the above are one number per pixel (tone, distance to an edge, height, time of arrival) and a rule for what it does. Get that number right on a still, in grey, before colour.
   *Time of arrival* is the richest of them: frost on a pane, rust, a tide, ink in paper, mould. Let the thing grow once, in a script on your machine, note for every pixel when it was reached, and save that as a grey picture. In the page one number held against it draws every state, forwards and back, for one texture read, and the number can mean something: the hour, the charge, how much has been sold.
3. **Give it its faults, and few.** Uneven pressure, a slipped register, a fibre. Faults follow the process; noise laid over everything is dirt.
4. **Put it on this subject's picture early.** A treatment tuned on a test image is tuned for that image.
5. **Look at 100 %.** Edges, moiré and banding hide in a small picture. Then look at the phone.

Technique and code: [creative-coding §6](creative-coding.md) for shaders, [§5](creative-coding.md) for canvas, [motion §4](motion.md) for how it comes to rest.
