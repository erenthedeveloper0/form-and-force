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

### Albert Sans and Anybody

- Files: `examples/pegs/site/fonts/*.woff2`, unchanged as Google Fonts serves them. Used only by the [example page](examples/README.md); the skill package does not contain them.
- Albert Sans: copyright 2021 The Albert Sans Project Authors (<https://github.com/usted/Albert-Sans>). Full text: [`AlbertSans-OFL.txt`](examples/pegs/site/fonts/AlbertSans-OFL.txt).
- Anybody: copyright 2020 The Anybody Project Authors (<https://github.com/Etcetera-Type-Co/Anybody>). Full text: [`Anybody-OFL.txt`](examples/pegs/site/fonts/Anybody-OFL.txt).
- Licence: SIL Open Font License 1.1.

### Typefaces of the other examples

Used only by the [example pages](examples/README.md); the skill package does not contain them. Federo is the complete font from google/fonts, compressed to WOFF2 and otherwise unchanged, because its name is reserved. The others are the Latin subsets as [Fontsource](https://fontsource.org) packages them; none of them reserves its name. Licence of all five: SIL Open Font License 1.1, with the full text beside the files.

| Typeface | Files | Copyright | Full text |
|---|---|---|---|
| Federo | `examples/austre/site/fonts/federo-400.woff2` | 2011 Cyreal, with the Reserved Font Name "Federo" | [`Federo-OFL.txt`](examples/austre/site/fonts/Federo-OFL.txt) |
| Schibsted Grotesk | `examples/austre/site/fonts/schibsted-grotesk-*.woff2` | 2023 The Schibsted-Grotesk Project Authors | [`SchibstedGrotesk-OFL.txt`](examples/austre/site/fonts/SchibstedGrotesk-OFL.txt) |
| Archivo | `examples/vakt/site/fonts/archivo.woff2` | 2020 The Archivo Project Authors | [`Archivo-OFL.txt`](examples/vakt/site/fonts/Archivo-OFL.txt) |
| Shrikhand | `examples/skur/site/fonts/shrikhand-400.woff2` | 2015 Jonny Pinhorn | [`Shrikhand-OFL.txt`](examples/skur/site/fonts/Shrikhand-OFL.txt) |
| Familjen Grotesk | `examples/skur/site/fonts/familjen-grotesk-*.woff2` | 2021 The Familjen Grotesk Project Authors | [`FamiljenGrotesk-OFL.txt`](examples/skur/site/fonts/FamiljenGrotesk-OFL.txt) |

### Photographs in the examples

Used only by the [example pages](examples/README.md); the skill package does not contain them. All were made smaller and saved as WebP. `examples/skur/first-screen.webp`, the picture of the page, shows the second one. The MIT licence of this repository does not cover them.

| File | Work | Licence |
|---|---|---|
| `examples/skur/site/img/glass.webp` | [Rain on glass from below](https://commons.wikimedia.org/wiki/File:Rain_on_glass_from_below.jpg), Tomascastelazo | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); the smaller copy stays under it |
| `examples/skur/site/img/window.webp` | [Blue glass (37334435294)](<https://commons.wikimedia.org/wiki/File:Blue_glass_(37334435294).jpg>), VV Nincic | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| `examples/austre/site/img/steps.webp` | [A set of concrete steps](https://wordpress.org/photos/photo/476695e5be/), Manjil Aryal | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `examples/austre/site/img/stair.webp` | [Untitled](https://www.rawpixel.com/image/6049570/free-public-domain-cc0-photo), creator not named | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `examples/austre/site/img/walls.webp` | [Abstract polygon shapes formed walls](https://www.rawpixel.com/image/3287689/free-photo-image-automobile-abies-architecture), creator not named | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |

### Taste Skill

- Copyright (c) 2026 Leonxlnx (<https://github.com/Leonxlnx/taste-skill>). Licence: MIT. Full text, with the copyright, permission and disclaimer: [`taste-skill.txt`](skills/form-and-force/assets/kit/licenses/taste-skill.txt). `kit.mjs add` copies it into a project beside any part that needs it.
- Version 2.6, commit `bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb`. Each file below names its source, the commit and what was changed in its first lines. *Ported* files contain adapted code or markup; *reimplemented* ones are new code on a mechanism studied there, and are listed for the same credit.
- None of its photographs, fonts, icon files or vendored libraries is here: the repository's licence does not cover all of them.

<!-- generated:ports-taste-skill -->
| File in `skills/form-and-force/` | Comes from | How | Changed |
|---|---|---|---|
| `assets/kit/compositions/billing-block.html` | [layout / hero-keyart-lockup.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/layout/hero-keyart-lockup.html) | ported | the title as large as the calm part of the art, a real billing block instead of a platform line, a drawing of our own, own type, copy and tokens. |
| `assets/kit/compositions/first-question.html` | [layout / hero-chooser.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/layout/hero-chooser.html) | ported | the choices are plain links as wide as the page that say what happens next, instead of a radio group with icons and a button; asymmetric instead of centred; own type, copy and tokens. |
| `assets/kit/compositions/object-between.html` | [layout / hero-object-flank.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/layout/hero-object-flank.html) | ported | name and price at the same size as equal weights, the object cut by nothing and standing on the foot of the screen, a drawn object of our own, own type, copy and tokens. |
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
| `assets/kit/sections/strips-that-open.html` | [sections / sec-gallery-expanding-photo-strips.html](https://github.com/Leonxlnx/taste-skill/blob/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb/skills/taste-skill/assets/sections/sec-gallery-expanding-photo-strips.html) | ported | the strips travel open instead of switching, stand on the foot of the section at full width, names stay visible on closed strips, written for our tokens. |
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
| Three.js | MIT | Loaded from jsDelivr (0.188.0) by the kit's `studio` part in the visitor's browser. Not bundled. A project can serve its own copy instead |
| Typefaces | Each face's own licence | The skill distributes no font file and names none. An agent that uses it chooses faces for the project and brings their licence along |
| Websites in the reference library | Their owners' | `library/index.json` names and links each site and describes in our words what a reviewer saw. No picture, text or code of theirs is in this repository. `library.mjs look` photographs a public page on the user's machine, for the user's own study |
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

- **Taste Skill**, beyond the parts listed [above](#taste-skill): narrow retrieval, and candid field notes on drifting into a house style. What was read and what was left is in the [execution study](research/EXECUTION_STUDY.md#3-taste-read-from-its-source).
- **Taste Skill Classics** (github.com/Leonxlnx/taste-skill-classics, commit `5e08c938`) and **imagegen skills** (github.com/Leonxlnx/imagegen-skills, commit `beb16b0d`), both MIT, Copyright (c) 2026 Leonxlnx: read for what they know. Working from a design that arrives as a picture and the care for a client without a mark were written into the references in our words; no passage, prompt or file was copied.
- **Codrops** (github.com/codrops, MIT): SeamTransitions, InlineHoverReveals, LookbookHoverEffects and TextCharacterAnimations, whose ideas are behind `material-seam`, `set-in-words`, `plate-register`, the tonal `image-dissolve` and `telegram-type`. The parts were written for the kit: a comparison of the code found no shared passage beyond standard formulas and WebGL calls. Every site and demo studied for the kit is listed in the [execution study](research/EXECUTION_STUDY.md#4-where-the-kits-later-parts-come-from).
- **Hash without Sine** (Dave Hoskins, MIT): the one-line hash in the kit's shader noise.
- **OKLab** (Björn Ottosson, 2020): the colour space `palette.mjs` computes in, implemented from its published formulas.

## Cited, not licensed

The research cites websites, studios, products, scores, quotations and papers for research and commentary, with links to their sources. They belong to their owners and are not covered by this repository's licence. Screenshots of third-party websites are never committed; the validator rejects media files without recorded provenance ([research](research/README.md#third-party-material)).
