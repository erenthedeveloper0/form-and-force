# Examples

Four pages. They were not made in the same way, and each says how it was made and what is weak in it.

| Page | What it is | How it was made | From the kit |
|---|---|---|---|
| [Pegs](#pegs) | A creative developer's portfolio | One sentence, one paid session with 0.6.0, published as it came out | Nothing |
| [Austre](#austre) | An architecture practice north of the Arctic Circle | By hand, while 0.6.1 was developed | One function of a part's source |
| [Vakt](#vakt) | An AI product for coast radio stations | By hand, while 0.6.1 was developed | Nothing |
| [Skur](#skur) | A brand with one raincoat | By hand, while 0.6.1 was developed | Five parts, joined, and one thing made for it |

**What "by hand" means.** The last three were made on 2026-12-25 by the model that was working on the skill, following the skill, and looked at and corrected many times. They were used to find faults in it, and found many. They show what the skill's method and parts can lead to. They do not show what one sentence gives you, nobody but their maker has judged them, and they are not part of the [comparison with Claude alone](../docs/development/evaluation.md).

All four are samples: the people, companies, products and prices are invented, and the pages say so.

## Open them

The pages use JavaScript modules, which a browser does not load from disk:

```bash
python3 -m http.server --directory examples 8000   # then http://localhost:8000/austre/site/
```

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

The photographs are by Tomascastelazo (CC BY-SA 4.0) and VV Nincic (CC BY 2.0, also in the picture above). All sources and licences are in the [notices](../THIRD_PARTY_NOTICES.md#photographs-in-the-examples) and in each page's `credits.json`.

## Do not start from them

They show what an idea can lead to. They are not templates: a second portfolio on a bed of pegs, or a second name made of shadows, would be the opposite of the point.
