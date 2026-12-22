# Harbour Road Physiotherapy

A quiet site made with Form & Force 0.5.1 for a small practice: two treatment rooms above a chemist, patients mostly over fifty, "simple and clear, nothing fancy". It shows what the concept stage does when the brief asks for restraint: one idea, one colour, no pictures and no library.

The practice is invented. The address, hours, prices and phone number come from the brief; what the page adds is listed at its foot as still to confirm.

## Look at it

```bash
python3 -m http.server 8124 --directory examples/harbour-road/site
```

Then open `http://localhost:8124/`. It needs no build step and loads nothing from another server. The page reads the time in London: on a weekday between 8 and 7, or on Saturday between 9 and 1, the windows are lit.

## The idea

From across the road the practice is two windows over a shop, and the lights say whether anybody is in. One colour on the page means one thing: open, or chosen. Each window holds one visit and its price, and the week is a row of panes for each day.

## What is here

| Path | Holds |
|---|---|
| `site/` | The page: HTML, CSS, one script of 4 KB, and the typefaces (Castoro and Atkinson Hyperlegible Next, SIL OFL 1.1) |
| `.ff/direction.json`, `.ff/concepts.json` | The facts, the eight first answers that were set aside, thirteen seeds and three treatments |
| `.ff/critic.json` | The critic's marks: 84, 69 and 68, against a bar of 70. The author marked its own work, which the record says |
| `.ff/proposal.json`, `.ff/plan.json` | Type, palette, motion and imagery for each treatment, and the plan made from them |
| `.ff/sketches/` | The three sketches. A was built |
| `.ff/interactions.json` | What the interaction check operates |
| `.ff/jury.json` | The jury's record: the marks, what each one points at, and twelve findings |

## The jury

77 of 100 in the first of two rounds, where 86 ships. The verdict is REWORK. The juror had a fresh context and took no part in the work.

| | |
|---|---|
| Strongest | Art direction (10 of 12), components (9 of 11) and the idea (11 of 14) |
| Weakest | Composition and specificity, both at the lowest mark that can ship |
| What sets the verdict | A pane changes its meaning twice: half a window, then a quarter of an hour, then an hour |
| Also serious | The page says the door is beside the chemist, which the brief does not. The hour numbers drift off their panes at 1024 px and wider. "Prices" and "Hours" lead to a line about the idea before the plain answer |

The page is left as it was judged, except for one sentence: the list of things to confirm now starts with where the door is. The finish gate passed everything except the jury. The evidence pictures the record names are not in the repository; the tools make them again.
