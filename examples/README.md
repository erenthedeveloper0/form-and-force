# Examples

Seven pages. They were not made in the same way, and each says how it was made and what is weak in it.

| Page | What it is | How it was made | From the kit |
|---|---|---|---|
| [Stilt](#stilt) | Architects for steep ground | By hand, while 0.7.1 was developed | One part, changed and joined with a photograph |
| [Firn](#firn) | Software that uses cold stores as batteries | By hand, while 0.7.1 was developed | One part, as it is |
| [Small Hours](#small-hours) | A picture magazine about the night | By hand, while 0.7.1 was developed | One part, joined with a found creature |
| [Pegs](#pegs) | A creative developer's portfolio | One sentence, one paid session with 0.6.0, published as it came out | Nothing |
| [Austre](#austre) | An architecture practice north of the Arctic Circle | By hand, while 0.6.1 was developed | One function of a part's source |
| [Vakt](#vakt) | An AI product for coast radio stations | By hand, while 0.6.1 was developed | Nothing |
| [Skur](#skur) | A brand with one raincoat | By hand, while 0.6.1 was developed | Five parts, joined, and one thing made for it |

**What "by hand" means.** All but Pegs were made on 2026-12-25 and 26 by the model that was working on the skill, following the skill, and looked at and corrected many times. They were used to find faults in it, and found many. They show what the skill's method and parts can lead to. They do not show what one sentence gives you, nobody but their maker has judged them, and they are not part of the [comparison with Claude alone](../docs/development/evaluation.md).

All are samples: the people, companies, products and prices are invented, and the pages say so.

## Open them

The pages use JavaScript modules, which a browser does not load from disk:

```bash
python3 -m http.server --directory examples 8000   # then http://localhost:8000/austre/site/
```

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

The photographs of these three are from the [WordPress Photo Directory](https://wordpress.org/photos/) (CC0) and credited in each page's `img/credits.json`.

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

The photographs of Skur are by Tomascastelazo (CC BY-SA 4.0) and VV Nincic (CC BY 2.0, also in the picture above). All sources and licences are in the [notices](../THIRD_PARTY_NOTICES.md#photographs-in-the-examples) and in each page's `credits.json`.

## Do not start from them

They show what an idea can lead to. They are not templates: a second portfolio on a bed of pegs, or a second name made of shadows, would be the opposite of the point.
