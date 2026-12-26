# Quality

A page is judged from its pictures, by looking. Scripts say what is broken, and ask about habits; they give no marks. The agent's texts are [critique.md](../../skills/form-and-force/references/critique.md), [generic.md](../../skills/form-and-force/references/generic.md) and [floor.md](../../skills/form-and-force/references/floor.md).

## Looking

```bash
node look.mjs index.html
```

In 10 to 40 seconds this writes `desktop.jpg`, `tablet.jpg` and `phone.jpg`, each with every screen of the page as a visitor meets it, and `scroll.jpg` with every way from one section into the next. Then it prints three lists.

- **Faults** are broken for somebody: a script error, a picture that did not load, text too faint, words that cannot be read on the picture or canvas behind them (measured in the pixels), a page that scrolls sideways or that a phone has to zoom out for, a link that goes nowhere, a target too small for a thumb. They are fixed.
- **Details** are nearly right: two edges six pixels apart, a large letter that stands in from the text below it, a baseline that just misses its neighbour's, one word alone on its line. Each is measured and named, and each may be meant. They are made exact, or clearly different.
- **Questions** are habits by which generated pages are recognised: rows of equal boxes, small capital labels, numbered eyebrows, one word in italics, ten sizes of type, paragraphs too small for a wide screen. Each can be right. The answer is a decision.

## Improving

1. **First glance**: two seconds, before reading. What is it, and do I want it?
2. **Beside the best**: the first screen next to a reference. What does theirs have at this size that ours has not?
3. **The weakest screen** is the next piece of work. It gets better or goes.
4. **Say it as the picture shows it**, then change it: large things first (idea, picture, composition), then type and colour, then the joins between the sections, and last the details, line by line.
5. Look again. Two rounds at least, until a round finds nothing one would be embarrassed by.

Movement is judged from frames, never from code: `scroll.jpg` for the joins, `motion_strip.mjs` for a scene and for the opening, `kit.mjs look` for a part. What leads, what follows because of it, where is the rest, and would anything be lost if it stood still?

## The scale

Fifteen questions, from concept to coherence, are marked from 1 to 10 for the page as rendered. 5 is a competent template, 6.5 what a good freelancer delivers, 8 would be shortlisted by a design jury. Most first versions are a 5 or a 6. A page is not ready while concept, art direction, composition, imagery or the moment is under 7, or while a fault is open. If time or material allows no better, the report says so instead of raising the mark.

The model marks its own work here, and is too kind to it. For something that matters, ask for a second pair of eyes: *"Have a fresh agent judge this from the pictures and the brief only."*

## Looking generated

[generic.md](../../skills/form-and-force/references/generic.md) names the habits, why each appears, and what to do about it. It bans none. The question it ends with: if the logo were covered, would anybody know whose page this is?

`slop_scan.mjs` reads the source for the same habits and for real defects, and says which files it could not read. It is useful in a review of an existing codebase and in CI:

```bash
node slop_scan.mjs path/to/project --strict
```

## Before a launch

| Check | Command |
|---|---|
| Keyboard walk, names, landmarks, contrast, words over pictures, letters cut off, broken or heavy pictures, reduced motion, LCP, layout shift, uneven scrolling | `audit_page.mjs <page> --viewports all` |
| Every trigger once, repeated, interrupted, by touch and with reduced motion; what leaks | `interaction_check.mjs <page>` |
| The kit's parts on this page | `kit.mjs check <page>` |

[floor.md](../../skills/form-and-force/references/floor.md) is the list of what has to hold whatever the page looks like.

## What is not covered

- No script proves accessibility. Automated checks find a part of the problems; a person with a screen reader finds the others.
- LCP and layout shift come from one laboratory run, not from your visitors.
- Heavy WebGL can stall in a browser without a screen. `FF_GL=gpu` uses the graphics chip.
- Nobody can promise an award.
