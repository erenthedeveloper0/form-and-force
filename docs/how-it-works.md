# How it works

What happens between your sentence and the finished page, and which part of Form & Force does what.

```text
your prompt
   │  hook: "this is design work, load the skill"
   ▼
SKILL.md ── about 1,300 words, always read
   │
   ├─ direction      read the brief, imagine three sites, choose one
   ├─ references     search the library, open a few screens
   ├─ material       photographs, surfaces, models, drawings, a lit stage
   ├─ build          first screen and hardest moment first; the kit when a part is better
   ├─ look           every screen at three widths, as pictures
   └─ change         the weakest screen goes up or goes out; again
```

The order is a habit, not a gate. Nothing has to be written down, no step has to be proved, and a small fix uses none of it.

## Loading

The plugin has one hook. When you send a prompt, `activate.mjs` looks for design work in it and, if it finds some, adds a sentence to the context asking Claude to load the skill. It matters more than it sounds: from its description alone the skill was loaded in none of twelve ordinary requests, and with the hook in all twelve ([execution study](../research/EXECUTION_STUDY.md)). The hook never blocks a prompt, and `FF_ACTIVATE=off` silences it.

The core text is read then. The other files under `references/` are read one at a time, when their question comes up: how to find an idea when the brief is thin, how to light an object, how to clean up a pinned scene. Pictures cost more than words, so the library is searched in words and only the three to five chosen screens are opened.

## Direction

Claude imagines three sites that differ in what one would *see*, and drops the one a competitor could use and the one that is only clever. What makes a direction usable is a first screen that can be described like a photograph. This happens in its head; ask for it if you want to choose yourself. → [Direction](guides/direction.md)

## References

The library holds 125 screens from 54 sites, each described by what is there, why it works and what one could take from it. A search costs a few hundred tokens. Opening a result photographs the live site on your machine, or reuses the picture taken before, and prints its measures: the size of each line of type relative to the screen, the share of it each picture covers. That is enough to rebuild a section closely, and `compare` lays the reference beside your version. → [References](guides/references.md)

## Material

Before there is a layout there is something to look at. `assets.mjs` searches open collections for photographs, scanned surfaces, light and 3D models under licences that allow the use, and shows them on a contact sheet. `draw.mjs` draws objects at their true size, marks and real streets. The kit's `studio` lights a 3D object the way a photographer would. → [Building](guides/building.md)

## Building

Claude writes the page in your stack, the first screen and the hardest moment first. The kit is there for things that take long to get right (dissolves, relief under moving light, pinned scenes, page transitions) and for a few unusual ways to put a price, a menu or an archive. Taking nothing from it is normal. → [The kit](reference/kit.md), [Motion](guides/motion.md)

## Looking

`look.mjs` opens the page at 1440, 834 and 390 px, scrolls it as a visitor would, and writes one picture per width with every screen on it. Under the pictures it lists **faults**, which are broken for somebody (a picture that did not load, text too faint, a page that scrolls sideways), and **questions**, which are habits of generated pages that may be right (a row of equal boxes, ten sizes of type). Claude opens the pictures, names the weakest screen, and improves it or takes it out. Two rounds at least. → [Quality](guides/quality.md)

Before a launch or in a review, `audit_page.mjs` and `interaction_check.mjs` go deeper: keyboard, names, focus, reduced motion, weight, layout shift, triggers that leak.

## Reporting

The last message says what was made, the idea in a sentence, what is sample content, and what was not checked. If no browser was available it says that nothing was seen.

## What it costs

In our comparison a page made with the skill took longer and cost more than one made without it, mostly for opening pictures and for the extra round. The figures are in [Evaluation](development/evaluation.md).

## Reading on

What the agent reads is published as it ships, under **The skill** in the site's navigation, beginning with [SKILL.md](../skills/form-and-force/SKILL.md). How the repository is organised is in [Architecture](../ARCHITECTURE.md).
