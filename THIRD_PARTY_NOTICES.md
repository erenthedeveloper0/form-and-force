# Third-party notices

Form & Force is released under the [MIT License](LICENSE). This file lists the third-party material the repository contains or relies on, and the terms under which it is used.

## Included in the repository

### Plus Jakarta Sans

- Files: `brand/fonts/PlusJakartaSans.woff2` (a Latin subset of the variable font, made by `brand/source/type.py`); outlines of the wordmark in `brand/source/wordmark.json` and every logo made from it.
- Copyright 2020 The Plus Jakarta Sans Project Authors (<https://github.com/tokotype/PlusJakartaSans>).
- Licence: SIL Open Font License 1.1. Full text: [`brand/fonts/PlusJakartaSans-OFL.txt`](brand/fonts/PlusJakartaSans-OFL.txt).
- Obtained from google/fonts at commit `0b58fb370093f9a9f4ff785d94405710b79de67c`.

### JetBrains Mono

- Files: `brand/fonts/JetBrainsMono.woff2` (a Latin subset of the variable font, made by `brand/source/type.py`).
- Copyright 2020 The JetBrains Mono Project Authors (<https://github.com/JetBrains/JetBrainsMono>).
- Licence: SIL Open Font License 1.1. Full text: [`brand/fonts/JetBrainsMono-OFL.txt`](brand/fonts/JetBrainsMono-OFL.txt).
- Obtained from google/fonts at the same commit.

The OFL allows the fonts to be used, embedded in documents such as the documentation site, and rendered into images. The subsets are modified versions and remain under the OFL. Neither font declares a Reserved Font Name, so the subsets keep their original names. They are not sold on their own.

### Anton and Public Sans

- Files: `examples/visionpilot/site/fonts/*.woff2`, unchanged as Google Fonts serves them. Used only by the [VisionPilot example](examples/visionpilot/README.md); the skill package does not contain them.
- Anton: copyright 2020 The Anton Project Authors (<https://github.com/googlefonts/AntonFont>). Full text: [`Anton-OFL.txt`](examples/visionpilot/site/fonts/Anton-OFL.txt).
- Public Sans: copyright 2015 The Public Sans Project Authors (<https://github.com/uswds/public-sans>). Full text: [`PublicSans-OFL.txt`](examples/visionpilot/site/fonts/PublicSans-OFL.txt).
- Licence: SIL Open Font License 1.1.

### Castoro and Atkinson Hyperlegible Next

- Files: `examples/harbour-road/site/fonts/*.woff2`, unchanged as Google Fonts serves them. Used only by the [Harbour Road example](examples/harbour-road/README.md); the skill package does not contain them.
- Castoro: copyright 2020 The Castoro Project Authors (<https://github.com/TiroTypeworks/Castoro>). Full text: [`Castoro-OFL.txt`](examples/harbour-road/site/fonts/Castoro-OFL.txt).
- Atkinson Hyperlegible Next: copyright 2020-2024 The Atkinson Hyperlegible Next Project Authors (<https://github.com/googlefonts/atkinson-hyperlegible-next>). Full text: [`AtkinsonHyperlegibleNext-OFL.txt`](examples/harbour-road/site/fonts/AtkinsonHyperlegibleNext-OFL.txt).
- Licence: SIL Open Font License 1.1.

### Taste Skill

- Copyright (c) 2026 Leonxlnx (<https://github.com/Leonxlnx/taste-skill>). Licence: MIT. Full text, with the copyright, permission and disclaimer: [`taste-skill.txt`](skills/form-and-force/assets/kit/licenses/taste-skill.txt). `kit.mjs add` copies it into a project beside any part that needs it.
- Version 2.6, commit `bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb`. Each file below names its source, the commit and what was changed in its first lines. *Ported* files contain adapted code or markup; *reimplemented* ones are new code on a mechanism studied there, and are listed for the same credit.
- None of its photographs, fonts, icon files or vendored libraries is here: the repository's licence does not cover all of them. What was taken, what was left and why is in [the Taste kit, ported](docs/development/taste-kit.md).

<!-- generated:ports-taste-skill -->
| File in `skills/form-and-force/` | Comes from | How | Changed |
|---|---|---|---|
| `assets/kit/compositions/billing-block.html` | [layout / hero-keyart-lockup.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/layout/hero-keyart-lockup.html) | ported | the title as large as the calm part of the art, a real billing block instead of a platform line, a drawing of our own, own type, copy and tokens. |
| `assets/kit/compositions/first-question.html` | [layout / hero-chooser.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/layout/hero-chooser.html) | ported | the choices are plain links as wide as the page that say what happens next, instead of a radio group with icons and a button; asymmetric instead of centred; own type, copy and tokens. |
| `assets/kit/compositions/object-between.html` | [layout / hero-object-flank.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/layout/hero-object-flank.html) | ported | name and price at the same size as equal weights, the object cut by nothing and standing on the foot of the screen, a drawn object of our own, own type, copy and tokens. |
| `assets/kit/compositions/spine-name.html` | [layout / hero-side-spine.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/layout/hero-side-spine.html) | ported | the spine is a column of the grid instead of a panel over the picture, the name fills it at its real height with writing-mode, the offer stands in the corner without a card, own type, copy and tokens. |
| `assets/kit/moments/copy-line.js` | [copy-button / part.js](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/motion/parts/copy-button/part.js) | ported | the button is made by the part and named after what it copies, a value apart from the text, the text is marked when copying is refused, a destroy. |
| `assets/kit/moments/drum.js` | [scenes / scroll-turned-drum](https://github.com/Leonxlnx/taste-skill/tree/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/scenes/scroll-turned-drum) | reimplemented | a third of its size, one drum and a cut of pictures, links and focus. |
| `assets/kit/moments/form-states.js` | [form-states / forms.js](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/motion/parts/form-states/forms.js) | ported | checks on leaving a field, groups of radios complain once, the words are options, what happens next is the page's own markup and takes the focus, a time limit on the sending, a destroy. |
| `assets/kit/moments/full-stop.js` | [scenes / dot-becomes-the-full-stop](https://github.com/Leonxlnx/taste-skill/tree/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/scenes/dot-becomes-the-full-stop) | ported | our stage and tokens; the optional cut to an inverse ground is left to the page. |
| `assets/kit/moments/held-side.js` | [step-rail / part.js](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/motion/parts/step-rail/part.js) | reimplemented | written again for words, figures and drawings as well as pictures; no pin and no library. |
| `assets/kit/moments/into-the-mark.js` | [scenes / fly-into-the-shape](https://github.com/Leonxlnx/taste-skill/tree/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/scenes/fly-into-the-shape) | ported | our stage and tokens, no title printed on the mark's face. |
| `assets/kit/moments/letter-flood.js` | [scenes / letter-bar-floods-the-ground](https://github.com/Leonxlnx/taste-skill/tree/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/scenes/letter-bar-floods-the-ground) | ported | our stage, markup and tokens; the stem is found in the drawn glyph. |
| `assets/kit/moments/lightbox.js` | [lightbox / part.js](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/motion/parts/lightbox/part.js) | ported | a set and not one picture, keys and swipes, captions, the large file loads behind the small one, the kit's own durations, the way back goes to whichever picture is open, a destroy. |
| `assets/kit/moments/panels-lock.js` | [scenes / parts-lock-into-the-whole](https://github.com/Leonxlnx/taste-skill/tree/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/scenes/parts-lock-into-the-whole) | ported | any grid of panels, our stage and tokens; the closing step aside is the page's own layout. |
| `assets/kit/moments/pull-back.js` | [scenes / powers-of-ten-pullback](https://github.com/Leonxlnx/taste-skill/tree/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/scenes/powers-of-ten-pullback) | ported | our stage and markup, no product window assumed. |
| `assets/kit/moments/rising-columns.js` | [scenes / stepped-columns-raise-a-stage](https://github.com/Leonxlnx/taste-skill/tree/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/scenes/stepped-columns-raise-a-stage) | reimplemented | a twentieth of its size, one clip per column, levels that can be data. |
| `assets/kit/moments/split-flap.js` | [sections / sec-figures-split-flap-board.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/sections/sec-figures-split-flap-board.html) | ported | the tiles are made from the text instead of written by hand, two real halves with letters as well as digits, it follows a text that changes, a destroy. |
| `assets/kit/moments/stage.js` | [scenes / lib.js](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/scenes/lib.js) | adapted | The measure, update and rest contract, seg() and the eases; the pin, the scrub and the clean-up are ScrollTrigger's. |
| `assets/kit/moments/tabs.js` | [feature-tabs / part.js](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/motion/parts/feature-tabs/part.js) | ported | links instead of buttons, the timer and its progress bar taken out, any panel and not only figures, arrows by direction, addresses that open a panel, a destroy. |
| `assets/kit/moments/through-cloud.js` | [scenes / descend-through-weather](https://github.com/Leonxlnx/taste-skill/tree/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/scenes/descend-through-weather) | ported | our stage and tokens, one noise for billow and body, smaller canvases. |
| `assets/kit/moments/through-type.js` | [scenes / object-through-giant-type](https://github.com/Leonxlnx/taste-skill/tree/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/scenes/object-through-giant-type) | ported | any cut-out instead of the upstream 3D renders, our stage and tokens. |
| `assets/kit/moments/two-windows.js` | [scenes / shaped-window-over-fixed-world](https://github.com/Leonxlnx/taste-skill/tree/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/scenes/shaped-window-over-fixed-world) | ported | our stage, markup and tokens; the windows' lines are options. |
| `assets/kit/sections/board-of-today.html` | [sections / sec-figures-split-flap-board.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/sections/sec-figures-split-flap-board.html) | ported | the figure comes first and the label finishes the sentence, tiles are made by our split-flap part and can follow a live number, written for our tokens. |
| `assets/kit/sections/code-and-result.html` | [sections / sec-product-view-code-beside-result.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/sections/sec-product-view-code-beside-result.html) | ported | one full-width field instead of a framed panel, the example is told as three sentences with drawings, runs on our tabs part. |
| `assets/kit/sections/counted-honours.html` | [sections / sec-logos-award-counts-as-display-lines.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/sections/sec-logos-award-counts-as-display-lines.html) | ported | the last line counts what was not done, the note says who gave it, larger and set from one margin, written for our tokens. |
| `assets/kit/sections/days-and-hours.html` | [sections / sec-booking-scheduler-frame-month-and-times.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/sections/sec-booking-scheduler-frame-month-and-times.html) | ported | the month is the size of the page and only free days can be taken, hours say what they are like, no frame or card, sent through our form-states part. |
| `assets/kit/sections/figures-in-a-sentence.html` | [sections / sec-figures-inside-one-sentence.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/sections/sec-figures-inside-one-sentence.html) | ported | the sentence takes the whole width and stands on the foot, every figure is numbered to its source, written for our tokens. |
| `assets/kit/sections/frames-that-grow.html` | [sections / sec-photo-story-growing-frames-by-year.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/sections/sec-photo-story-growing-frames-by-year.html) | ported | the last frame leaves the page on the right, widths follow the real growth, on a phone each frame is wider than the last, written for our tokens. |
| `assets/kit/sections/minutes-from-here.html` | [sections / sec-visit-map-minutes-figure-beside-ways.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/sections/sec-visit-map-minutes-figure-beside-ways.html) | ported | the figure is cut by the foot of the section, the ways are sentences and not icon rows, written for our tokens. |
| `assets/kit/sections/name-between-two-grounds.html` | [parts / footer-ground-blocks.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/parts/footer-ground-blocks.html) | ported | two rows and three fields, the name set as large as its field, order changes on a phone, written for our tokens. |
| `assets/kit/sections/names-in-the-room.html` | [sections / sec-team-line-with-drifting-name-tags.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/sections/sec-team-line-with-drifting-name-tags.html) | ported | names at display size that leave both edges, driven by a CSS view timeline instead of a script, wrapped lines on a phone, written for our tokens. |
| `assets/kit/sections/one-price-with-its-range.html` | [sections / sec-pricing-range-dominant.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/sections/sec-pricing-range-dominant.html) | ported | the range is a drawn line and the jobs stand on it at their true places, one line on what it covers instead of a list, written for our tokens. |
| `assets/kit/sections/ours-in-one-column.html` | [sections / sec-comparison-own-column-band.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/sections/sec-comparison-own-column-band.html) | ported | a real table instead of grid roles, the last row says what is not done, the action is the foot of the bar at every width, written for our tokens. |
| `assets/kit/sections/printed-menu.html` | [sections / sec-menu-offer-printed-one-ink-menu.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/sections/sec-menu-offer-printed-one-ink-menu.html) | ported | the price stands beside the name on a baseline grid and not at the edge, one line says what most people take, one list instead of three columns, written for our tokens. |
| `assets/kit/sections/said-by-each.html` | [sections / sec-testimonial-press-quote-mastheads-as-tabs.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/sections/sec-testimonial-press-quote-mastheads-as-tabs.html) | ported | links that work without a script instead of radio buttons, the sentence stands left at twice the size, four instead of five, runs on our tabs part. |
| `assets/kit/sections/signed-answer.html` | [sections / sec-faq-answer-signed-by-a-person.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/sections/sec-faq-answer-signed-by-a-person.html) | ported | one question is told in full at display size and signed in the margin, the rest are one line each and open, written for our tokens. |
| `assets/kit/sections/strips-that-open.html` | [sections / sec-gallery-expanding-photo-strips.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/sections/sec-gallery-expanding-photo-strips.html) | ported | the strips travel open instead of switching, stand on the foot of the section at full width, names stay visible on closed strips, written for our tokens. |
| `assets/kit/sections/three-windows.html` | [sections / sec-photo-story-one-view-three-windows.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/sections/sec-photo-story-one-view-three-windows.html) | ported | driven by a CSS view timeline instead of a script, gaps and copy of our own, written for our tokens. |
| `assets/kit/surfaces/dot-terrain.js` | [effects / dot-terrain](https://github.com/Leonxlnx/taste-skill/tree/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/effects/dot-terrain) | ported | our surface and palette, the quiet place measured from the words. |
| `assets/kit/surfaces/engraving.js` | [effects / line-engraving](https://github.com/Leonxlnx/taste-skill/tree/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/effects/line-engraving) | ported | our surface and palette, the quiet place measured from the words, the rosette left out. |
| `assets/kit/surfaces/halftone.js` | [effects / halftone-screen](https://github.com/Leonxlnx/taste-skill/tree/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/effects/halftone-screen) | ported | one ink, our surface and palette, the quiet place measured from the words. |
| `assets/kit/surfaces/pool-light.js` | [effects / caustics](https://github.com/Leonxlnx/taste-skill/tree/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/effects/caustics) | ported | our surface and palette, the quiet place measured from the words. |
| `assets/kit/surfaces/reeded-glass.js` | [effects / fluted-glass](https://github.com/Leonxlnx/taste-skill/tree/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/effects/fluted-glass) | ported | a picture may stand behind the glass, our surface and palette, no tilt. |
| `assets/kit/surfaces/window-light.js` | [effects / soft-light-bars](https://github.com/Leonxlnx/taste-skill/tree/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/effects/soft-light-bars) | ported | the light is computed from the wall's colour in one rule, fewer options, our surface. |
| `scripts/craft_rules.mjs` | [scripts / motion-lint.mjs](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/scripts/motion-lint.mjs) | reimplemented | Questions for our scan instead of a pass or fail, for GSAP and utility classes as well; the drawing rules follow svg-quality.mjs. |
| `scripts/draw.mjs` | [lib / draw](https://github.com/Leonxlnx/taste-skill/tree/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/tools/lib/draw) | adapted | Objects are drawn from the measures that are given, with their measures on them; the map takes real streets from OpenStreetMap; phones, laptops and scenes are left out. |
| `scripts/icons.mjs` | [scripts / icons.mjs](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/scripts/icons.mjs) | reimplemented | Whole families at pinned versions, one file of symbols at one weight of line, SHA-256 checked; its curated list and icon files are not here. |
| `scripts/page_probes.mjs` | [scripts / perf.mjs](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/scripts/perf.mjs) | reimplemented | Only the even scroll: one short run inside the audit, a fact that names the section, never a failure. |
<!-- /generated -->

### The GitHub mark

The site's landing page links to the repository with the GitHub mark in its top bar, as GitHub's logo guidelines allow for linking to GitHub. It is GitHub's trademark and is not covered by this repository's licence.

### The brand storyboard

`brand/source/storyboard.png` was supplied by the maintainer as the source of the Form & Force identity.

## Used but not distributed

| Software | Licence | How it is used |
|---|---|---|
| Node.js | MIT | Runs the skill's tools. Installed by the user |
| Playwright and Chromium | Apache-2.0 (Playwright); Chromium's own licences | Optional, for the rendered tools and the brand renderer. Never bundled. `browser.mjs setup`, when someone runs it, installs `playwright-core` into the skill's own user cache (never globally, never into a project) and downloads Chromium only when no browser is installed; otherwise the tools drive the Chrome, Edge, Chromium or Brave already on the machine |
| GSAP and its plugins (ScrollTrigger, SplitText, Flip, Observer, Draggable, InertiaPlugin, ScrambleTextPlugin and others) | GSAP's Standard "No Charge" License | The kit's loader (`assets/kit/ff-kit.js`) loads GSAP 3.15.1 from jsDelivr in the visitor's browser, only the plugins a page's parts need. Not bundled. A project can serve its own copy instead (`<meta name="ff-gsap">`) |
| Lenis | MIT | Loaded from jsDelivr (1.3.31) by the kit's loader only when a page asks for smooth scrolling. Not bundled |
| Typefaces in `type.json` | SIL Open Font License, Apache-2.0 or the ITF Free Font License, per face | Linked from Google Fonts or Fontshare by the pages `start.mjs` writes; the skill distributes no font file. `tooling/check_type.py` checks that each is still served |
| Photographs from Openverse and Wikimedia Commons | Each image's own licence: CC0, public domain, CC BY or CC BY-SA only | Found and downloaded by `assets.mjs` into the user's project, at the user's request, with the credit line each licence requires written to `credits.json`. None of them is in this repository |
| Icons from Lucide, Tabler and Phosphor | ISC (Lucide, with some icons MIT), MIT, MIT | Fetched by `assets.mjs icons` from jsDelivr at pinned versions into the user's project, with the licence text beside them. None is in this repository |
| Brand marks from Simple Icons | CC0-1.0 for the drawings; the marks belong to their owners | The same command with `--set marks`, for things a product really works with. None is in this repository |
| Map data from OpenStreetMap, through the Overpass API | ODbL 1.0, © OpenStreetMap contributors | Asked by `draw.mjs place` for one point the user names; the credit is written into the drawing and into `credits.json`. None is in this repository |
| Python | PSF License | Runs the repository's checks. Installed by the user |
| fontTools, brotli, uharfbuzz | MIT; MIT; Apache-2.0 | Optional, for `brand/source/type.py` only, in a virtual environment |
| GitHub Actions (`actions/checkout`, `actions/setup-python`, `actions/upload-artifact`, `actions/upload-pages-artifact`, `actions/deploy-pages`) | MIT | CI and the manual site deployment, pinned to commit SHAs |
| Claude Code | Anthropic's terms | Hosts the plugin; runs the optional model evaluations |

## Ideas from other projects

No code, data, markup, copy or media from these projects is included, except the parts of Taste Skill listed above. Their mechanisms were studied from their source and reimplemented; they are credited here because the ideas shaped this one.

- **Taste Skill**, beyond the parts listed [above](#taste-skill): a first screen that arrives composed as code, narrow retrieval, the deal held as a contract by the gate, copy lint with budgets, pairs of crude and finished work as a test of judgement, a list of openings, and candid field notes on drifting into a house style. What was taken and left is in the [execution study](research/EXECUTION_STUDY.md#3-taste-read-from-its-source), [workflow decisions](docs/development/workflow-decisions.md) and [layout decisions](docs/development/layout-decisions.md).
- **Taste Skill Classics** (github.com/Leonxlnx/taste-skill-classics, commit `5e08c938`) and **imagegen skills** (github.com/Leonxlnx/imagegen-skills, commit `beb16b0d`), both MIT, Copyright (c) 2026 Leonxlnx: read for what they know. Working from a design that arrives as a picture and the care for a client without a mark were written into the references in our words; no passage, prompt or file was copied.
- **Codrops** (github.com/codrops, MIT): SeamTransitions, InlineHoverReveals, LookbookHoverEffects and TextCharacterAnimations, whose ideas are behind `material-seam`, `set-in-words`, `plate-register`, the tonal `image-dissolve` and `telegram-type`. The parts were written for the kit: a comparison of the code found no shared passage beyond standard formulas and WebGL calls. Every site and demo studied for the kit is listed in the [execution study](research/EXECUTION_STUDY.md#4-where-the-kits-later-parts-come-from).
- **Hash without Sine** (Dave Hoskins, MIT): the one-line hash in the kit's shader noise.
- **OKLab** (Björn Ottosson, 2020): the colour space `palette.mjs` and `design_facts.mjs` compute in, implemented from its published formulas.

## Cited, not licensed

The research cites websites, studios, products, scores, quotations and papers for research and commentary, with links to their sources. They belong to their owners and are not covered by this repository's licence. Screenshots of third-party websites are never committed; the validator rejects media files without recorded provenance ([research](research/README.md#third-party-material)).
