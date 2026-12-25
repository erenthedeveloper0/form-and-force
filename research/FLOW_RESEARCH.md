# Flow: how a page is composed as one piece

**Question.** How do studios, film editors and composers give a long thing a shape, how do they join one part to the next, and what did the first run of a scored page get wrong?

**Method.** Pages were read on 2026-12-21, in full unless marked. The first run is one build of the VisionPilot brief with a scored page, five builders and a signature reviewed cold. Its patch and its notes came from the maintainer. The scores of that run are reported as they were recorded. They were not repeated.

**Finding.**

1. Studios make the moving thing rough before they make it well, so that everyone sees the same film (F1, F4, F13, P1).
2. A page is paced like a film: loud, quiet, one turn, an end that remembers the start (S2 in [TASTE_RESEARCH.md](TASTE_RESEARCH.md), F1, F9, M1 to M4).
3. The join between two parts is designed. Studios avoid the fade, and name the thing that crosses (F2, F3, F6, F8).
4. Attention falls quickly down a page, and long scroll takeovers confuse people (N1, N2). Length has to be earned.
5. In the first run the joins, the length and the material were weak, and those were the three things that nobody was asked to look at.

## Contents

- What the first run showed
- Studios on composing a page
- Film, theatre and music
- Attention and scroll
- Making material that looks made
- Where the arcs come from
- Where the hand-offs come from
- What the plugin takes from this
- What is not shown

## What the first run showed

| Part | What happened | What it means for the design |
|---|---|---|
| Signature alone | Four cold reviews gave 13, 14, 13 and 15 of 25, under the pass of 18. Material was marked 2 every time: terrain and glows made in code read as a prototype | Changing the shader four times changed nothing. After two low marks the **source** of the material has to change |
| Settling | Still pictures could not show weight or settling. Marks moved only after a filmstrip was added | A film of the moment is required evidence |
| Contract | The text for builders named `stage.gl`, which does not exist | The contract is generated from the stage's code, and a test compares them |
| Builder rules | Builders asked about files, widths, loaders and limits that the hand-off did not mention | The rules are written once and given to all |
| Act length | One act ran for 6.8 screens with empty stretches | Every act has a length, every role a cap, and the built page is measured |
| Seams | Nobody looked at two neighbours side by side, and the page was put together by hand | An assembling tool, and a picture of every seam |

## Studios on composing a page

| # | Source | Read | What it says |
|---|---|---|---|
| F1 | [Aether 1](https://tympanus.net/codrops/?p=98287), OFF+BRAND, 2025 | Full | Sketches were matched to a 3D visualisation, then a version in full motion, so that all agreed on the flow. Seven anchors with about 200 keyframes between them. Transitions merge two copies of the scene in one pass |
| F2 | [1820 Productions](https://tympanus.net/codrops/?p=108810), 2026 | Full | Transitions "closer to editorial cuts than standard fades" |
| F3 | [Arnaud Rocca](https://tympanus.net/codrops/?p=112139), 2026 | Full | Letters that two titles share stay and move, the rest leave. With reduced motion it is a cross-fade |
| F4 | [Sketching the impossible](https://tympanus.net/codrops/?p=115219), 2026 | Full | "Write the screenplay", then simple shapes, then detail. One shared material. The last room breaks the pattern of the others |
| F5 | [Igloo Inc](https://awwwards.com/igloo-inc-case-study.html), 2024 | Full | Grey scenes with rough animation first. The projects looked alike, so each got a block of its own |
| F6 | [bleibtgleich '26](https://tympanus.net/codrops/?p=120053), 2026 | Full | Opacity is never animated |
| F7 | [Studio Freight](https://tympanus.net/codrops/?p=118247), 2026 | Full | The page comes down from space to the ground, and one green cap returns as the cue |
| F8 | [Stefan Vitasović](https://tympanus.net/codrops/?p=88357), 2025 | Full | One overlay and grain are "a consistent thread" between unlike parts |
| F9 | [Interactive storytelling for the web](https://tympanus.net/codrops/2026/04/20/interactive-storytelling-for-the-web-building-immersive-stories-with-timelines-3d-and-layered-scenes/), 2026 | Full | One idea in a section. Key moments get double the height |
| F10 | [Ten years away](https://tympanus.net/codrops/?p=116812), 2026 | Full | A printed version came first. Each chapter has its own way of leaving: dissolve, scatter, align, merge |
| F11 | [The Sleepers](https://tympanus.net/codrops/2026/07/10/the-sleepers-creating-an-atmospheric-webgl-experience-with-lightweight-techniques/), 2026 | Full | One fog, written into every material, makes one world |
| F12 | [Find your way to Oz](https://web.dev/case-studies/oz), Google | Full | The wind grows through the piece as a crescendo to the storm. The phone version was built again |
| F13 | [Active Theory](https://www.commarts.com/features/active-theory), Communication Arts | Full | "You can win work with prototypes." One prototype took three days |
| F14 | [FUTURE THREE](https://tympanus.net/codrops/?p=101473), [Gubrica](https://tympanus.net/codrops/?p=105045), [makemepulse](https://tympanus.net/codrops/?p=117220) | Full | Engineering notes. Gubrica replaced a depth-of-field pass with blurred textures |
| F15 | [Laxenaire](https://tympanus.net/codrops/?p=100452) | First 40,000 characters | Engineering notes |
| F16 | [Adrien Vanderpotte](https://tympanus.net/codrops/2026/05/27/whooshes-snaps-and-shaders-adrien-vanderpotte-and-the-feeling-of-the-interface/), 2026 | Full | A transition through earth into the ground. Sound that snaps with the picture |
| F17 | Lusion, "From concept prototyping to production" | Refused (403) | Not read |

## Film, theatre and music

| # | Source | Read | What it gives |
|---|---|---|---|
| M1 | StudioBinder, [match cut](https://www.studiobinder.com/blog/match-cut/) and [transitions](https://www.studiobinder.com/blog/types-of-editing-transitions-in-film/) | Full | Match on shape, on action and on sound. A fade closes a scene and may read as the end. Dissolves run 24 to 48 frames |
| M2 | StudioBinder, [Murch's rule of six](https://www.studiobinder.com/blog/walter-murch-rule-of-six/), 2024 | Full | Emotion weighs more than half, then story, rhythm, where the eye is, and the space |
| M3 | Wikipedia: [rondo](https://en.wikipedia.org/wiki/Rondo), [variation](https://en.wikipedia.org/wiki/Variation_%28music%29), [leitmotif](https://en.wikipedia.org/wiki/Leitmotif), [kishōtenketsu](https://en.wikipedia.org/wiki/Kish%C5%8Dtenketsu) | Main bodies | A refrain that returns. A theme that keeps some things and changes others. A motif known again when altered. A turn in the third of four parts, without conflict |
| M4 | Wikipedia, [peak–end rule](https://en.wikipedia.org/wiki/Peak%E2%80%93end_rule) | Main body | People remember the peak and the end. The page itself notes that it is weak for long experiences and "not an outstandingly good predictor" |
| M5 | Reagan et al., [six emotional arcs](https://arxiv.org/abs/1606.07772), 2016 | Abstract | 1,327 stories fall into six shapes |
| P1 | Wikipedia: [previsualisation](https://en.wikipedia.org/wiki/Previsualization), [animatic](https://en.wikipedia.org/wiki/Animatic), [storyboard](https://en.wikipedia.org/wiki/Storyboard) | Main bodies | Rough moving versions come before the expensive ones, so that shots which would be cut are never made |
| P2 | McCloud's six panel transitions, through a [student's notes](https://understandingcomics177.wordpress.com/about/1-2/2-2/) | Full | Moment, action, subject, scene, aspect, non sequitur. A secondary source |

Wikipedia is used for the definition of a form, not as evidence of an effect.

## Attention and scroll

| # | Source | Read | Result | Limits |
|---|---|---|---|---|
| N1 | NN/g, [Scrolling and attention](https://www.nngroup.com/articles/scrolling-and-attention/), 2018 | Full | 120 people, more than 130,000 fixations: 57% of viewing time above the fold, 74% in the first two screens, 81% in the first three | Ordinary pages, not told as stories |
| N2 | NN/g, [Scrolljacking 101](https://www.nngroup.com/articles/scrolljacking-101/), 2023 | Full | The longer the takeover, the worse the disorientation. People recover from a short one. Avoid it on phones | The number of participants is not given |
| N3 | NN/g, [Parallax](https://www.nngroup.com/articles/parallax-usability/), 2019 | Full | Little benefit seen, and some discomfort | Informal |
| N4 | The Pudding, [scrollytelling](https://pudding.cool/process/how-to-implement-scrollytelling/) and [responsive scrollytelling](https://pudding.cool/process/responsive-scrollytelling/), 2017 | Full | "Err on the side of short and sweet." On a phone, stack the steps if they stand alone | Practice, not a study |
| N5 | [NRK's case study](https://developer.chrome.com/blog/nrk-casestudy), Chrome, 2025 | Full | A small mark between parts is a rest. People who scroll by keyboard can miss an animation. Reduced motion jumps to a state | One publisher |

## Making material that looks made

| # | Source | Read | What it gives |
|---|---|---|---|
| X1 | [Poly Haven licence](https://polyhaven.com/license) and [API](https://github.com/Poly-Haven/Public-API) | Full | Every asset is CC0. The site's own text and renders are not. Every request needs its own User-Agent, and a live use of the API asks for visible credit |
| X2 | [ambientCG licence](https://docs.ambientcg.com/license/) and API | Full | CC0 1.0, previews included. Version 2 of the API is deprecated, version 3 is current. Its fields were read from live answers on 2026-12-21 |
| X3 | Three.js Journey, [Realistic render](https://threejs-journey.com/lessons/realistic-render) | Free part | Environment light and tone mapping come first |
| X4 | [Khronos on glTF](https://www.khronos.org/gltf/) | Full | Compressed textures stay compressed in video memory |

Studios that make their own material: basement.studio paints with acrylics, Lusion renders light offline and uses it as a texture, and Immersive Garden models in Blender, Houdini and ZBrush ([TASTE_RESEARCH.md](TASTE_RESEARCH.md)). None of them reports getting there with noise in a fragment shader alone.

## Where the arcs come from

`skills/form-and-force/scripts/arcs.json` holds twelve shapes. Each says where its loudest act stands, or what has to repeat, shrink or alternate, so that a score can be checked against the shape it claims.

| Arc | From |
|---|---|
| `three-act-turn` | Four-part and three-act form (M3, M5) |
| `crescendo` | Music; F12 |
| `variations` | Theme and variations (M3) |
| `two-worlds` | Parallel editing (M1) |
| `zoom-in` | F7, from space to the ground, and the long zoom in film |
| `travelling-shot` | The long take; F4 |
| `assembly` | P1; the exploded view closing |
| `countdown` | Why Zero in [CONCEPT_RESEARCH.md](CONCEPT_RESEARCH.md), 14 |
| `call-and-response` | Music; "someone answers" in [CONCEPT_RESEARCH.md](CONCEPT_RESEARCH.md) |
| `rondo` | A refrain between episodes (M3) |
| `one-day` | The unities of theatre; ERA Residence, by day and by night |
| `investigation` | The turn in a mystery: a question, false leads, the answer |

## Where the hand-offs come from

`skills/form-and-force/scripts/techniques.json` holds 20 ways from one act to the next, grouped by what crosses.

| Group | Ways | From |
|---|---|---|
| Something is carried | carry, shared-element, leftovers, thread-pull | F3, F7 |
| A shape matches | match-cut, mask-wipe, type-to-object, object-to-rule | M1 |
| The view moves | camera-move, zoom-through, turn-round, descend | F1, F4, F7, F16 |
| One surface becomes the next | scroll-morph, shader-wipe, ground-flood, unfold | F1, F10 |
| Light or sound leads | light-change, sound-bridge | F12, F16, M1 |
| It stops | cut, settle | M1, N5 |

## What the plugin takes from this

| Finding | Mechanism |
|---|---|
| Rough before fine, and several before one (F1, F4, F5, P1; J1 in the taste file) | Three scores from three arcs, three signature films, then a storyboard, all before a builder starts |
| A shape that can be drawn (M1 to M5) | Each arc has a rule, and a score that does not fit its own arc fails |
| The end remembers the start (M3, M4) | A signature that returns changed, and a thread that opens, changes and closes |
| Attention falls and takeovers tire (N1, N2) | A cap on screens for every role, at most three screens held, and the signature or its promise in the first two acts |
| The join is designed (F2, F3, F6, F10) | A hand-off between every pair. A page of fades is refused, and so are two alike in a row |
| One finish makes one world (F4, F8, F11; S8 and S9 in the taste file) | Shared atmosphere in the score, and an integration pass that applies one finishing layer |
| Material that stays at 2 | A material plan with an origin and a licence, a route through CC0 libraries, and a rule that two low marks change the source |

## What is not shown

- **That a scored page is a better page.** One run had been made with the first version of this stage, and its signature did not pass. The new version was tried once ([the record](https://github.com/erenthedeveloper0/form-and-force/blob/6835e4df8c8a/docs/development/taste-and-flow-plan.md#the-trial)). Neither is a comparison.
- **That twelve arcs are the right twelve**, or that a page's loudness can be drawn as one line. The rules check that a score is consistent with the shape it names.
- **The caps.** They were set from N1, N2 and the 6.8 screens of the first run. They are defaults, and a written reason lifts them.
