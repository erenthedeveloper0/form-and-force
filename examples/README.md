# Examples

The seven sites that were made with 0.9.0 stand by themselves in [0.9.0](0.9.0/README.md): a bath one walks through, an essay with holes in it, a metre of wire, a text that lets go of what it is not sure of, a dark room one cuts an opening into, three thousand dominoes one pushes over, and a loudspeaker whose page has a volume. Below are sixteen earlier pages. They were not made in the same way, and each says how it was made and what is weak in it.

| Page | What it is | How it was made | From the kit |
|---|---|---|---|
| [Hedda Amsel](#hedda-amsel) | A translator, and one sentence in five drafts | By hand, while 0.8.0 was developed | Nothing |
| [Okay](#okay) | An agency whose page does what one says | By hand, while 0.8.0 was developed | Nothing |
| [Eggen](#eggen) | Four kitchen knives, and a page they go through | By hand, while 0.8.0 was developed | Nothing |
| [Low Light](#low-light) | A lighthouse to sleep in, four pages | By hand, while 0.7.3 was developed | Three parts, two of them joined |
| [Hester Rook](#hester-rook) | A woman who cuts letters in stone | By hand, while 0.7.3 was developed | One part as it is, and one function of another |
| [Foul Weather](#foul-weather) | A film company that needs bad weather | By hand, while 0.7.3 was developed | One part, as it is |
| [Tilde Marsh](#tilde-marsh) | A foley artist: the sounds of films | By hand, while 0.7.2 was developed. *Original direction* | Nothing |
| [Halden Row](#halden-row) | An architecture practice that begins with the doors | By hand, while 0.7.2 was developed. *Find an Awwwards reference* | Nothing |
| [Hark](#hark) | A device that finds leaking pipes | By hand, while 0.7.2 was developed. *Skip* | The light of one part, taken from its source |
| [Stilt](#stilt) | Architects for steep ground | By hand, while 0.7.1 was developed | One part, changed and joined with a photograph |
| [Firn](#firn) | Software that uses cold stores as batteries | By hand, while 0.7.1 was developed | One part, as it is |
| [Small Hours](#small-hours) | A picture magazine about the night | By hand, while 0.7.1 was developed | One part, joined with a found creature |
| [Pegs](#pegs) | A creative developer's portfolio | One sentence, one paid session with 0.6.0, published as it came out | Nothing |
| [Austre](#austre) | An architecture practice north of the Arctic Circle | By hand, while 0.6.1 was developed | One function of a part's source |
| [Vakt](#vakt) | An AI product for coast radio stations | By hand, while 0.6.1 was developed | Nothing |
| [Skur](#skur) | A brand with one raincoat | By hand, while 0.6.1 was developed | Five parts, joined, and one thing made for it |

**What "by hand" means.** All but Pegs were made between 2026-12-25 and 27 by the model that was working on the skill, following the skill, and looked at and corrected many times. They were used to find faults in it, and found many. The three of 0.7.2 were made to try the skill's optional question, one for each answer, and every command they ran was written down: the first and the third never touched the library or the web's galleries, the second asked Awwwards once and filmed three of the sites it named. The three of 0.7.3 were made to try its new parts on sites that need different things, and each says what became of every part the kit named. The three of 0.8.0 were made to try its way to a direction, on subjects none of the others had: each had to *work* in another way than sites of its trade do, and not only look different. Their first row says what that usual site would be. All of them show what the skill's method and parts can lead to. They do not show what one sentence gives you, nobody but their maker has judged them, and they are not part of the [comparison with Claude alone](../docs/development/evaluation.md).

All are samples: the people, companies, products and prices are invented, and the pages say so.

## Open them

The pages use JavaScript modules, which a browser does not load from disk:

```bash
python3 -m http.server --directory examples 8000   # then http://localhost:8000/austre/site/
```

## Hedda Amsel

![Nine bands of colour run across the screen like the stripes of a flag. On each stands one word of a German sentence at the left and its English word at the right](amsel/first-screen.webp)

![The same bands later: they cross in the middle and arrive in another order. The black band, trotzdem, ends in the air as a full stop](amsel/in-use.webp)

| | |
|---|---|
| The site everybody would get | A quiet page with a serif, a portrait, a list of books with their covers, a quotation, and "Let’s work together" |
| The idea | Translating is putting things in another order until nothing is lost. The page is one sentence, and every word of it is a band |
| The signature | One scrolls through five drafts, and the bands cross, part, get thinner and find their place. In the last one *trotzdem* has no word any more: it is the full stop. Then the visitor drags the words into an order of their own, and is told what that order says |
| How far it reaches | The titles further down are ribbons of the same kind, whose words change sides. Her page of text is a true standard page, thirty lines of sixty characters, and costs what such a page costs. At the end all bands run into one full stop. The way round stands in the footnote |
| Found in the kit | `live-sentence`, `the-sentence-is-the-control` and `ghost-answer-form`, for a sentence the visitor changes. In them one changes a *value*, and here one changes the order. For bands that run through the whole page and for an end that gathers them it had nothing |
| Taken | Nothing |
| Seen and mended | Words ran over each other while a draft changed. A word could not be dragged to the first place. The opening counted frames and left a slow machine in front of a white page for seconds; it runs by the clock now. Without JavaScript the sample page was empty |
| Weak in it | Who reads no German gets half of it, and only the footnotes help. After the drafts the page becomes a well-set page and no more. On a phone, in the middle of a change, a word is hard to read for a moment |

## Okay

![A green screen with enormous round letters: You say it. We do it. Below them a black bar with a field in the same letters: Say something](okay/first-screen.webp)

![The letters have run together into a ring that turns round a white hole. In the field stands: Let's circle back](okay/in-use.webp)

| | |
|---|---|
| The site everybody would get | A large claim, a film of the work, a grid of cases, four values, the logos of clients, faces, and "Let’s talk" |
| The idea | The agency does what clients say, to the letter. So does the page |
| The signature | A field at the foot of the screen in which remarks are typed as one scrolls: the logo gets bigger, everything pops, moves a bit to the left, makes room for white space, circles back, folds. Then it is the visitor's turn, and the page obeys: any colour that CSS knows, bigger, upside down, Comic Sans, less. What it does not know becomes a letter to the agency |
| How far it reaches | The field stays to the end. The three jobs do what their sentence says: heads turn after a hat, a lolly stops the traffic until it has melted, a bar is raised by eleven metres. Each of the six people has the sentence they hear most, and pressing it does it to the page |
| Found in the kit | `unfold` and `folded-plan`, for the page that folds: right for a sheet with something on it, and here the page itself folds at the edge of the screen. For a page that obeys a sentence it named `part-lines` and `beds-from-above`, which is a miss: there is nothing for it |
| Taken | Nothing |
| Seen and mended | Long remarks did not fit into their own field. "Less" left an empty page. On a phone there was no way round at all. Without JavaScript the jobs were empty boxes |
| Weak in it | It is a joke, and somebody who does not work with clients gets only the outside of it. The jobs are drawn, simply, and are no proof that anybody can do anything. The field knows some hundred words and twenty-six things to do, and turns the rest into a letter |

## Eggen

![A sheet of salmon-coloured paper printed with the word PAPER as high as half the screen. A forged knife with a hammered blade and a walnut handle lies across it](eggen/first-screen.webp)

![The knife has been pulled to the right. Behind its tip the sheet has come apart along a slanting line, and the next sheet, violet, shows through the cut](eggen/in-use.webp)

| | |
|---|---|
| The site everybody would get | A knife on black, turning slowly; sparks from the forge; a portrait of the smith; steel, angle and hardness in three columns; add to basket |
| The idea | None of her knives leaves before it has gone through a sheet of paper. This is the paper |
| The signature | The way to the next knife is through the sheet that lies on top. One takes the knife by its handle and pulls, or scrolls, or presses Enter, and the page parts where the blade was. The tip follows the hand as a cart follows its shaft |
| How far it reaches | It is how the site is built: without the cut there is no second sheet. Each knife cuts in its own way: one long slant, falling chops, thin slices, a wave with crumbs. The menu is printed on the sheet and is cut with it. The last sheet, FINGERS, stays whole, and on it lie the remains of the others with the lines the visitor cut |
| Found in the kit | For "the visitor cuts the page in two" the search named `ghost-answer-form`, which is a miss, and further off `lens` and `cut-and-whole`: one shows a second picture underneath, the other cuts a vase. `the-hang` would show the knives at their true size on a wall, which is a shop window and not this |
| Taken | Nothing |
| Seen and mended | The giant word lay over the menu, which could not be pressed. The keyboard pushed the whole stage sideways. Between the uncut pieces of a sheet there were hairlines, and under them shadows that nothing threw |
| Weak in it | The header is an ordinary row of links until it is cut. The knives are rendered, and a smith would see it at the edge. After the third sheet one knows what comes, and only the way of cutting is new. On a phone most of the first knife's handle is off the screen, and the second lies on the C of CABBAGE |

Eggen's knives are drawn by a script from their length, height and grind in millimetres. The wood of the handles and the paper are scans under CC0 from Poly Haven and ambientCG. Amsel and Okay hold no picture at all; everything in them is drawn by the page.

## Low Light

![Night over a lighthouse with lit windows. Two beams from its lamp go out to the left and light the giant letters Low Light where they cross them](low-light/first-screen.webp)

| | |
|---|---|
| The idea | A lighthouse with three beds. The page has the hour of the island: by day the name is dark on a pale sky, and at night only the beam makes it readable |
| The moment | The lamp's two beams go round and light the letters they cross. Then the house sinks, the sea comes up, and six lights blink, each in the rhythm a real light could have: "One of these is us". The visitor presses the one to steer for |
| Found in the kit | `page-hours` first, for the evening; `menu-bands` and `live-covers` for the menu; `blind-relief` and `cast-glass` for the beam; `lens` for the lens; nothing that fits for the house that sinks into the sea. The form had to be looked for by its name, which was a fault of the search and is mended |
| Taken | `ghost-answer-form` as it is, for the letter to the island |
| Joined | `live-covers` under `page-hours`, with moods mixed for this sky: open the menu at half past ten and all four pages stand there at half past ten |
| Turned down | `menu-bands` (four pages that look this different can show themselves), `blind-relief` and `cast-glass` (another light than a beam), `lens` (it magnifies a picture, and here a lens is explained) |
| Made for it | The beam; the walk from the house down to the sea; the lights and their game; the tower drawn as a section, in which the lamps of the rooms come on in the evening; a slider that cuts a lens into rings and says how much glass is left |
| Seen and mended | The covers of the menu stood in daylight while the page was dark. A form that had been sent did not leave. On a phone the tower's walls did not meet. All but the last were faults of the kit |
| Weak in it | The house is one photograph with evening in its walls, darkened for the night and not lit from its windows. By day the page is a pleasant one and no more: it was thought from the night |

## Hester Rook

![Grey slate in low light, and in it, cut with a chisel, SAY LESS in letters half a screen high](rook/first-screen.webp)

| | |
|---|---|
| The idea | Letters cut in stone are paid for one by one, so people find out what they mean |
| The moment | The visitor types, and each letter is cut into the slab as it comes, stroke after stroke. What is cut is cut: take a letter back and a new slab is pushed in, and the bill says so |
| Found in the kit | `blind-relief` first, for letters seen by light only; `carved-bar`, `cloth-from-a-name` and `ghost-answer-form` for the visitor's own word; `the-sentence-is-the-control` for the choice of a stone |
| Taken | `necked-tabs` for the four stones, as it is. The search had not named it for "choose between four stones"; it does now |
| Opened for one function | `blind-relief`: its letters are a distance field, and so are these. What is done with it is new: a cut in the shape of a V, whose depth follows the width of the stroke, with the shadow that a lamp from the left throws into it |
| Turned down | `blind-relief` as it is (a moulding pressed into a wall, and a chisel leaves something else), `carved-bar` (it carves while a page loads, and this one has nothing to wait for), `cloth-from-a-name` (a cloth) |
| Made for it | The stone: one drawing behind the whole page, so that no section begins or ends in it. The chisel, gold leaf, a mistake with the forgotten letter set small above the line, as scribes did it |
| Seen and mended | Two words whose boxes overlapped rubbed each other out. Pale stones looked dirty, so each has its own lamp. A screen of bare stone lay between the last two sentences |
| Weak in it | Thin strokes at a small size look scratched and not cut. Without WebGL 2 or JavaScript it is a dark page of plain type. Everything is one grey on slate, which is the point, and is still a lot of grey |

## Foul Weather

![A storm sea under a dark sky with the title Force Nine at the upper left, and at the lower right five more titles in heavy round letters: Burn Off, Swell, Thunder Later, Low Cloud, Standing Water](foul-weather/first-screen.webp)

| | |
|---|---|
| The idea | They only film in bad weather, so most of their work is waiting |
| The moment | After six films in storm and fog the page turns blue and stays blue. Day 1, day 2, day 9: "Blue sky." The sun goes over once a day, and the letters melt in it, until on day 23 the storm comes. The letters are Climate Crisis, a typeface whose one axis is the melting of the Arctic ice from 1979 to 2050 |
| Found in the kit | `crossing-names` first, for "six films, each fills the screen and its name is huge"; `liquid-mark` for "letters that melt"; for "how many days we waited" it said that nothing answers |
| Taken | `crossing-names`, as it is, with a larger word on the line and three inks set by hand |
| Turned down | `liquid-mark`: letters of water are another thing than letters that lose their substance, and a second loud part beside the first. `track-mark` for the name, for the same reason |
| Made for it | The 23 days; a call sheet on which every day of waiting is a tick and every day of weather a bar, 212 to 14; an ending that is day 24 |
| Seen and mended | The number of the day ran out of the screen from day 10. The names on the storm were dark on dark water on a phone. The company's own name on the line was too small |
| Weak in it | The films are single photographs. Over the trees of Low Cloud and the city of Thunder Later the names are hard to read for a moment. The blue stretch is five screens of one joke, and some will scroll past it |

The photographs of Low Light and three of Foul Weather's are under CC BY-SA or CC BY and named at the foot of each page; the stones are scans under CC0 from Poly Haven and ambientCG.

## Tilde Marsh

![Lightning over a lit bridge at night, and across it in large letters: Nothing you hear was there. At the lower right a round handle that pulls the picture up](foley/first-screen.webp)

| | |
|---|---|
| The idea | Nothing one hears in a film was there. Each film picture ends in the waveform of its sound, and under the picture lies the thing that made it: thunder is a sheet of steel, rain is bacon in a pan, fire is foil |
| The moment | The visitor scrolls, or pulls the storm up by its lower edge, and hears it. The edge is the sound: it is drawn from the same row of numbers that the loudspeaker gets |
| Direction | *Original direction.* No reference was looked at, on the web or in the library |
| From the kit | Nothing. It was asked for the whole plan and named `two-halves` and `sky-from-elsewhere`; both describe a picture in two parts, and neither has an edge that means something |
| Made for it | The edge; the sounds, all made in the browser; the ways between the pictures (a slit, an iris, a fan), each taken from the thing that lies there: the light on the steel, the round of the pan, the ribs of an umbrella; a cue sheet with every sound as a waveform |
| Seen and mended | The lights of the bridge were green and pulled the eye from the edge. The ribs of a parasol ran through the words. The steel was too bright under the name and the menu. On a phone the fire showed only its stones, and two columns of the cue sheet ran into each other |
| Weak in it | The sounds are computed and not recorded, and a foley artist would hear it. With the sound off the page loses half of its point |

## Halden Row

![A brick wall in evening light with an open wooden door. Through it one sees a carved stone arch, through that another opening, and in it, small and bright, a garden](halden-row/first-screen.webp)

| | |
|---|---|
| The idea | A house is the order of its doors. The garden that ends the page can be seen from its first screen, five rooms away |
| The moment | One scrolls through all five doors to the garden. Then there is a plan with three doors in the wrong places, and the visitor pushes them into line until the eye reaches the garden behind the page |
| Direction | *Find an Awwwards reference.* `library.mjs awwwards` named eight sites; three were filmed. The one kept was [ERA Residence](https://www.era-residence.com/), whose page on Awwwards says "Site of the Day, Aug 31, 2026". Taken from it: one shape of the building itself carries every join, and one picture is explored slowly. Left there: its arch, its faces, its colours and its loader of about seven seconds |
| From the kit | Nothing. `pass-through` was read and left: it goes through one wall that is drawn from a path, and here the walls are photographs with their own openings, one inside the other |
| Made for it | The five rooms; eyes that get used to the dark of each room; the plan with its line of sight; four houses drawn as the row of their doors, in true proportion; doors at the foot of the last wall through which the garden shows again |
| Seen and mended | The last section lay over the whole page. A veil that darkened the rooms turned them grey, so each photograph has its own brightness now. The cut edges of the openings had pale fringes, and words showed through a door |
| Weak in it | The photographs come from five different buildings, and one can tell. Close to a wall, at five times its size, a picture gets soft. The way from the plan to the houses is a plain cut. Fourteen screens are long |

## Hark

![A wet road at night with the lights of the street in it. On the asphalt, painted like a road marking: Something under this street is leaking. A gauge at the right says 0.00 m](hark/first-screen.webp)

| | |
|---|---|
| The idea | The leak is under the road, and the page digs down to it: asphalt, gravel, sand, clay, pipe. The headline is road paint |
| The moment | Two microphones hear the same hiss at different times. The visitor slides one over the other until they mirror each other, the place of the leak is worked out from the shift (29.9 m at 21.3 ms), and the ground opens there. Then the page goes back up to the road, where an X has been painted |
| Direction | *Skip.* No reference was looked at |
| From the kit | The low light of `raking-light`, taken from its source and joined to layers of its own, so that one lamp follows the pointer through the whole ground |
| Turned down | `two-halves`, `word-on-the-line`, `cut-paper`: each would have been a second thing to look at in a page that has one |
| Made for it | The ground: one canvas fixed behind the page, whose camera goes down as one scrolls. No section begins or ends in it. A gauge says how deep one is |
| Seen and mended | The wet road was blotchy and the cut face of the asphalt flat. The darker places behind the words had hard edges and looked like boxes. The last headline rode over the X |
| Weak in it | Without WebGL or JavaScript it is a plain dark page of text. The listening scene stands still for more than a screen on purpose, and some will scroll on. Every detail of the device is invented |

Measured on one machine, an Apple M5 at 1440 × 900: Hark draws 61 frames a second, and about 35 when the graphics chip is not used and it lowers its own resolution. The photographs of the first two are CC0, the surfaces of the third are scans under CC0 from Poly Haven and ambientCG.

## Stilt

![A mountain slope under clouds. The name STILT hangs from the top of the screen in red steel letters, each as long as it has to be to stand on the slope](stilt/first-screen.webp)

| | |
|---|---|
| The idea | Architects for ground that nobody wanted. The level floor and the falling ground are the whole subject |
| The moment | The visitor tilts the ground, from flat to 65 degrees, by hand, slider or keyboard. The house stays level, and its legs, steps and anchors are worked out from the angle |
| From the kit | `word-on-the-line`, changed: its line is the ridge traced from the photograph, and a second cut of the same photograph lies in front, so that the letters stand in the place and not on a picture of it |
| Turned down | `tracing-sheets` and `to-drawing` (plans: every practice has them), `long-take` (a walk past houses, when the subject is standing still), `one-horizon` (levels what has to be steep) |
| Made for it | The tilting ground; three plots cut at their real angle; the end of the page is the road at the foot of the same photograph: "The office is on the flat" |
| Seen and mended | The first house looked like clip art, so it was cut from the same red steel as the letters. Posts ended in mid-air at some angles. The road was mirrored from the slope and one noticed |
| Weak in it | The houses are drawn, small and without rooms. The middle of the page is calm to the point of plain |

## Firn

![A frosted window with a pink sky behind it and the words: Your freezer is a battery. On the sill below lie the prices of one day as bars](firn/first-screen.webp)

| | |
|---|---|
| The idea | A cold store is charged by freezing. The frost on the window is the charge |
| The moment | At load the night runs past in five seconds: prices fall, frost grows over the pane, and the headline gets nine per cent wider, as water does when it freezes. The sill is the control for the whole day |
| From the kit | `live-sentence` for what a store of that size would save |
| Turned down | `reeded-glass` (glass that blurs and never changes), `hand-over` (its week of tasks is another product's), `camera-on-the-thing` (the compressor is not what is sold) |
| Made for it | The frost: a picture that says for each point when the ice reaches it, so that one number draws every state. A plan of one room that the visitor can try to run cheaper than the software, with its true best answer. A last window that a hand wipes clear |
| Seen and mended | The contact lines lay on the frost and could not be read, so they moved to the sill. On a phone the 24 hours were too narrow for a thumb and stand in two rows now. The figure for the saving was too pale on the pink |
| Weak in it | The prices and the savings are a model. The white part in the middle is a tool and looks like one |

## Small Hours

![A lamp behind a tree in thick fog at night, its rays fanning out, and the words Small Hours in torch red across the foot of the picture](small-hours/first-screen.webp)

| | |
|---|---|
| The idea | Photographs taken between one and five in the morning, seen the way an eye sees at that hour |
| The moment | Each picture begins with its lamps and nothing else, grey and unsharp, and opens while one keeps still. A light switch turns the page into white paper: the pictures are dazzled, a moth comes to the switch, and when the light goes off the negative of the last picture stays for a moment and the eyes begin again |
| From the kit | `flow-round`: the moth goes through the text that is about her, and the lines make room |
| Turned down | `darkroom` (develops paper, and this is about eyes), `dots-to-works` (a second opening), `lit-windows` (a second ending: this one ends with the ferry and the daylight) |
| Made for it | The eyes; the switch, with the small red lamp that lets one find it in the dark; two photographs from two nights cut through the moon and joined there; all type in the red of a night torch |
| Seen and mended | A reader who never stopped saw almost nothing, so the first third of the opening is quick now, as it is in an eye. The fixed switch lay on the words and waits in the margin after the cover. Once the eyes were open the small red text lay on pale fog and could not be read, so the picture stays dark where words stand. With motion turned off the moth's text was tiny, which was a fault of the kit's part and is mended there |
| Weak in it | It asks for patience, and says so in one line only. Between the pictures it is very dark on a bright day outdoors |

The photographs of Stilt, Firn and Small Hours are from the [WordPress Photo Directory](https://wordpress.org/photos/) (CC0) and credited in each page's `img/credits.json`.

## Pegs

![The opening of the page: a name standing out of a bed of coral pegs, lit from one side](../evals/side-by-side/pictures/developer-with.webp)

| | |
|---|---|
| The whole prompt | "Build me a portfolio. I'm a creative developer." The session was told that no material existed, and asked nothing |
| The idea it chose | One bed of about twenty-five thousand pegs, lit by one sun. It becomes the name, a wave tank, a headline machine, a music box, a mountain and a hand. The projects are not described, they run |
| Time and cost | 6.9 minutes, 19 turns, $1.61 |
| What it is made of | WebGL2, one draw call, no libraries. 308 KB with its typefaces |

It is one of the pages of the comparison, left as the session left it: only trailing spaces were removed and the licences of its typefaces added. Two blind judgements preferred it to the page Claude made alone, and both named the same faults, which are left in:

- The words stand on soft-edged patches cut into the pegs. They look like blurred boxes laid over the work.
- The small text is too small on a desktop, beside letters that size.
- On a tablet the flat areas show a moiré pattern.

The first two are now in the skill, as advice in [craft.md](../skills/form-and-force/references/craft.md) and a question of `look.mjs`.

## Austre

![A white wall in low sun. The name Austre stands on it in white letters that can be read only by their long blue shadows](austre/first-screen.webp)

| | |
|---|---|
| The idea | Architects of low sun. White letters stand on a white wall, and only their shadows make them readable |
| The moment | The visitor moves the tip of a shadow, and with it the hour. At the equinox that tip walks a straight line, so the control is a straight line. The angles are those of 20 March at 69.65° north. The same sun lights every screen, until it sets and one window is lit |
| Why nothing from the kit | No part does this, and it is what the page would be remembered for. It borrows one function from the source of `liquid-mark`, which turns letters into a distance field, and casts its own shadows from it |
| Weak in it | Two of the three photographs are small and soft on a large screen. The houses are described and not shown, because they do not exist |

## Vakt

![A night sea. An emergency call stands in large words, some bold, some thin and faint, with gaps where nothing was heard](vakt/first-screen.webp)

| | |
|---|---|
| The idea | A listening machine that leaves the gap where it did not hear |
| The moment | The weight and width of each word are how sure the machine is of it. Turn up the wind and the words get thin, then become gaps with the two names it might have been. It asks the watch instead of guessing |
| Why nothing from the kit | The type is the instrument and the sea is a shader of its own |
| Weak in it | The certainty is a model of the page's own, not a real recogniser. The second half is quieter than the first and relies on reading |

## Skur

![A yellow raincoat in front of a wet window, rain running off it, and the name Skur in large round letters across it](skur/first-screen.webp)

| | |
|---|---|
| The idea | One coat for the two days in three on which it rains in Bergen |
| The moment | Rain that lands on the coat and runs off it. That was made for this page |
| From the kit | `opening` with a `liquid-mark` in it, so that the name gathers like water while the page loads and then takes its place; `procession` for the six colours, with a `hand-label` that names the one under the pointer; `waterline` where one ground runs into the next |
| Weak in it | The coats are drawn and look it beside the photographs. Five parts are the most a page this short can carry |

The photographs of Skur are by Tomascastelazo (CC BY-SA 4.0) and VV Nincic (CC BY 2.0, also in the picture above). All sources and licences are in the [notices](../THIRD_PARTY_NOTICES.md#photographs-and-scanned-surfaces-in-the-examples) and in each page's `credits.json`.

## Do not start from them

They show what an idea can lead to. They are not templates: a second portfolio on a bed of pegs, or a second name made of shadows, would be the opposite of the point.
