# Reference study (0.6)

What the 54 sites of the [reference library](../docs/reference/library.md) have in common, measured on 2026-12-25, and how the library was made. The descriptions are in [`library/index.json`](../skills/form-and-force/library/index.json).

## How it was made

1. **Collecting.** Sites with a name for design, most of them award winners, chosen by the reviewer, were opened at 1440×900 by `library.mjs look`, which waits for the page to settle, dismisses what covers it, scrolls as a visitor would and photographs eight places at most. 67 sites gave usable pictures.
2. **Looking.** Every picture was opened. A screen was kept when it teaches something that can be said in a sentence and used on another subject. 125 screens of 54 sites were kept, and nothing of the other 13.
3. **Writing.** Each kept screen has its role, what stands there (`see`), what it teaches and how it is built as far as a still picture shows it (`use`), and tags. A description says nothing about movement, because nobody saw any.

The pictures are not in the repository. They show other people's work. `library.mjs look <id>` makes them again on the machine that asks, together with `facts.json`, from which the figures below come.

## What was measured

For every photographed place: each visible line of type with its size relative to the width, and each picture, film, canvas or background picture with its place in the frame. Quartiles over the 54 sites:

| At 1440×900 | Lowest quarter up to | Median | Highest quarter from |
|---|---|---|---|
| Largest type on the first screen, in % of the width (51 sites with type there) | 1.4 | 3.3 | 5.0 |
| Different type sizes on the first screen (the same 51) | 1 | 2 | 3 |
| Share of the first screen covered by its largest picture, film or scene | 58% | 100% | 100% |
| Share of a site's photographed screens that hold one covering at least 30% | 38% | 100% | 100% |
| Length of the page, in screens | 1.1 | 7.5 | 17 |

The largest type found on a first screen was 23% of the width, a wordmark.

## What it says

- **The first screen is a picture.** On 63% of the sites one medium covers at least 90% of it. This is the largest difference from pages a model makes without help, which are type and boxes on coloured grounds.
- **Headlines are smaller than their reputation.** Half of the sites open with no line larger than 3.3% of the width. Enormous type is one way of being remarkable, not the way.
- **Few sizes.** Two or three on the opening screen.

These became the starred numbers in [craft.md](../skills/form-and-force/references/craft.md), as observations and not as limits: a direction may break any of them on purpose.

## What it does not say

- **The sample is chosen, not drawn.** Studios, products and campaigns are many; shops, public services and long texts are few. The figures describe this library, not good websites in general.
- **A canvas counts as what it covers.** A full-screen canvas with one small object in the middle counts as 100%, so the third and fourth rows are upper bounds.
- **Type inside a canvas or a picture is not measured**, which is why three first screens have none.
- **One reviewer, a model, wrote the descriptions** from stills. A second reading is on the [roadmap](../ROADMAP.md).
- **Sites change.** What `look` shows today may differ from the description, which says what stood there on that date.
