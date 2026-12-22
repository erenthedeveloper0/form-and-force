# Rules for every builder

You build one part of a page that several people build at once, and it has to read as if one person made it. This folder is everything you need. Read it in this order: **taste** (what the page is and is not), **brief** (your acts), **contract** (the stage, the seams, the thread), then the pictures in `frames/`. If something you need is missing, ask the lead. Do not guess, and do not read other builders' folders.

## What you hand back

One folder for each act, `.ff/acts/<id>/`:

| File | Holds |
|---|---|
| `act.html` | One `<section data-act="<id>" data-beat="<beat>">` and nothing round it. No script, no style. Every `id` begins with the act's own (`A3-…`). One `<h1>` on the page, in its first act |
| `act.css` | Every rule begins with `[data-act="<id>"]`, or with `html.ff-live [data-act="<id>"]` for what only the moving act needs. Colours only as `var(--ff-…)` or `color-mix()` of them, faces only as `var(--font-…)`. Names of keyframes begin with the act's id. No `!important` |
| `act.js` | `import { FFStage } from '../ff-stage.js'`, then `FFStage.act('<id>', …)` once. It uses only what the contract lists under *The stage* |
| `.ff/acts/<id>/note.md` | What you built, which of the small responses are in, what you could not do, and what the act shares over its seams |

Pictures and models go where the lead says, with their line in `credits.json`. You add no file without an origin and a licence.

## How you work

1. **Set the still page first**, in the rules without `ff-live`. The act is complete and good with scripts off: real words, one leading thing, the words the ledger allows. If it needs motion to be worth looking at, it is not finished.
2. **Then the key moment**, at full finish. In a loud act, make two versions that differ in idea and not in a number, the second in `.ff/acts/<id>-b/` under the same act's name, and film each (`motion_strip.mjs`; the bench opens it as `?act=<id>-b`). The lead chooses without knowing which one you prefer.
3. **Then the seams.** Match the two frames of each seam in `frames/`. What crosses is shared under the name in the contract. Your first frame is the last frame of the act before.
4. **Then the small responses**, all of them. Each is one input and one change.
5. **Then take one thing out.** Say in the note what it was.

## Test before you hand back

Open `.ff/acts/bench.html?act=<id>` for the act alone, and `?act=<the one before>,<id>` for its seam.

- [ ] At 1440, 1280, 1024, 768 and 390 px: nothing runs over the edge, no text is hidden or cut, and the leading thing still leads. The narrow act is composed again, not made smaller.
- [ ] With the pointer, by touch, and by keyboard alone. Focus is always visible.
- [ ] Interrupted halfway, scrolled past fast, and scrolled back up: nothing sticks and nothing jumps.
- [ ] With reduced motion: the designed still version from the brief, with everything in it.
- [ ] With WebGL off, where the act uses it: the poster stands in its place.
- [ ] Mounted twice and disposed twice: no listener, frame or trigger is left.
- [ ] No longer than the screens the brief gives it. No stretch of scroll in which nothing changes.

## Limits

| | |
|---|---|
| Scripts of your act | 60 KB compressed at most, without the libraries of the page |
| A picture | 700 KB at most, in AVIF or WebP, with its width and height set. Below the first screen, `loading="lazy"` |
| Work in a frame | 4 ms on a laptop. Loops run through `stage.frame`, which stops off screen |
| Animated properties | `transform` and `opacity`, a shader's uniforms, or a `clip-path` on one element. Never width, height, top or left |
| Feedback to an input | begins within 100 ms and ends within 200 |
| Text | 16 px or more to read, contrast 4.5 to 1. Never set in a canvas |

These are limits of this method, not laws of the web. When the subject needs more, say so to the lead before you build it.

## Never

- A colour, a typeface, a radius or a shadow that the tokens do not have.
- Grain, vignette, grade or a page-wide light: the lead adds one layer, once.
- A surface drawn in code that the brief says is scanned, photographed or modelled.
- A customer, a number, a quotation or a person that the brief does not name.
- Anything in another act, or outside your own.
