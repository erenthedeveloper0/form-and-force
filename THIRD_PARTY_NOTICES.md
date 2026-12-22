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
| Python | PSF License | Runs the repository's checks. Installed by the user |
| fontTools, brotli, uharfbuzz | MIT; MIT; Apache-2.0 | Optional, for `brand/source/type.py` only, in a virtual environment |
| GitHub Actions (`actions/checkout`, `actions/setup-python`, `actions/upload-artifact`, `actions/upload-pages-artifact`, `actions/deploy-pages`) | MIT | CI and the manual site deployment, pinned to commit SHAs |
| Claude Code | Anthropic's terms | Hosts the plugin; runs the optional model evaluations |

## Ideas from other projects

No code, data, markup, copy or media from these projects is included. Their mechanisms were studied from their source and reimplemented; they are credited here because the ideas shaped this one.

- **Taste Skill** (github.com/Leonxlnx/taste-skill, MIT, Copyright (c) 2026 Leonxlnx), read at commit `bada7b70`: a first screen that arrives composed as code, narrow retrieval, the deal held as a contract by the gate, and copy lint with budgets. What was taken and what was left is in the [execution study](research/EXECUTION_STUDY.md#3-taste-read-from-its-source). None of its photographs was used. For the taste layer of 0.5.1 it was read again at the same commit: pairs of crude and finished work as a test of judgement, a positive move beside each habit, the biggest issue first, a peer beside the weakest view, a voice card, and its candid field notes on drifting into a house style. Each was written again in this project's own words and code; no code, pair, layout, copy or asset of it is here. For 0.5.2, at the same commit again: writing the copy from a fact sheet before any markup, a limit the page admits, a linter for the draft, and measuring whether buttons, corners and edges agree ([decisions](docs/development/workflow-decisions.md)) ([comparison](research/DESIGN_INTELLIGENCE.md#taste-read-from-its-source)).
- **Codrops** (github.com/codrops, MIT): SeamTransitions, InlineHoverReveals, LookbookHoverEffects and TextCharacterAnimations, whose ideas are behind `material-seam`, `set-in-words`, `plate-register`, the tonal `image-dissolve` and `telegram-type`. The parts were written for the kit: a comparison of the code found no shared passage beyond standard formulas and WebGL calls. Every site and demo studied for the kit is listed in the [execution study](research/EXECUTION_STUDY.md#4-where-the-kits-later-parts-come-from).
- **Hash without Sine** (Dave Hoskins, MIT): the one-line hash in the kit's shader noise.
- **OKLab** (Björn Ottosson, 2020): the colour space `palette.mjs` and `design_facts.mjs` compute in, implemented from its published formulas.

## Cited, not licensed

The research cites websites, studios, products, scores, quotations and papers for research and commentary, with links to their sources. They belong to their owners and are not covered by this repository's licence. Screenshots of third-party websites are never committed; the validator rejects media files without recorded provenance ([research](research/README.md#third-party-material)).
