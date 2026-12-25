# Reference library

The skill's knowledge lives in <span data-count="references">30</span> references and <span data-count="templates">7</span> templates in [`skills/form-and-force/`](../../skills/form-and-force/). `SKILL.md` is the operating manual. The reading routes are a table, `scripts/routes.json`, printed for a task by `route.mjs --scope <scope> --mode <mode>`: which references to read, which sections, before which stage, and why, so the agent never reads the library whole. `route.mjs check` fails when a reference is routed nowhere or a route points at a section that does not exist. This page maps the library for people.

## How it is organised

The folder is flat on purpose. Every reference is linked directly from `SKILL.md`, references point at each other by section number (`jury.md §8`), and the agent's search commands assume one directory. The grouping below is how to think about it, not a folder structure.

### Method

How the work is decided, gated and judged. These shape every engagement.

| Reference | What it is for | Loaded |
|---|---|---|
| [project-modes.md](../../skills/form-and-force/references/project-modes.md) | Fifteen modes, each with its usual register, key frame, budgets and the page a competent agent would make by default; and how to work from a design that arrives as a picture | At the start: one section, for the project's mode |
| [repository-workflow.md](../../skills/form-and-force/references/repository-workflow.md) | Inspecting a project, protecting existing work, the dependency policy, running checks, greenfield setup, feedback between stages and the lessons kept | At the start of any build |
| [brief.md](../../skills/form-and-force/references/brief.md) | What is true, one idea and one moment, how it looks, what the user decides, and every section before there is a page | M, L and XL: before the kit is opened |
| [benchmark.md](../../skills/form-and-force/references/benchmark.md) | What a Site of the Year is for, which one and who decides, what may be called one, looking at it, from a principle to this page | L and XL, with the brief |
| [foundation.md](../../skills/form-and-force/references/foundation.md) | Asking the kit for every section, choosing, the first page, making it theirs, what the ledger measures, one section in an existing project | M, L and XL: with the kit, and while the page is changed |
| [writing.md](../../skills/form-and-force/references/writing.md) | The words of a page, before there is a page | M, L and XL, with the screens |
| [taste.md](../../skills/form-and-force/references/taste.md) | The taste brief, twelve parts of a page each with a principle, tests, the usual fault and its repair, judging in rounds, borrowed relationships, and what is measured | M, L and XL: while the page is made theirs |
| [concept.md](../../skills/form-and-force/references/concept.md) | From facts to ideas: reading the brand, twelve seeds, three treatments, the cold critic, the proposal, drawing a sketch from nothing | Only with `--explore` |
| [flow.md](../../skills/form-and-force/references/flow.md) | The page as one piece: shapes, the score, the signature proven alone, material, the storyboard, the hand-off to builders, joining, and the one hand that finishes | Only with `--explore` |
| [direction.md](../../skills/form-and-force/references/direction.md) | The creative method: facts, register, the conventions to keep and where the device is spent, twin, hand, devices, sketches, the board, committing, being sent back | §3 (the register) for M, L and XL; the rest with `--explore` and `--deal` |
| [floor.md](../../skills/form-and-force/references/floor.md) | The ten hard gates, failures fixed without exception, the registry of defaults including the skill's own, running the scan | Before hand-over, and for audits |
| [jury.md](../../skills/form-and-force/references/jury.md) | Judging the rendered work: evidence by scope, who judges, cold read, twin test and the uniqueness gate, ten dimensions out of 100 and the disqualifiers, reading the design facts, findings, computed verdicts | After the floor, and for critiques |
| [craft-curriculum.md](../../skills/form-and-force/references/craft-curriculum.md) | How award juries judge and how this skill differs; twelve disciplines of a finished site (art direction, composition, typography, imagery, colour, motion, transitions, interaction, components, responsive, performance, content), each as a principle, why it works, when it applies, how to build it and how it fails; what not to learn from winners | When deriving the language for L and XL work |

### Design craft

How the language follows from the brief. Only what the direction uses is loaded.

| Reference | What it is for |
|---|---|
| [composition.md](../../skills/form-and-force/references/composition.md) | Seven forces, three reads, building each structure, the grid as a decision, the flatplan, image and text, density, the narrow screen as a second composition, CSS layout mechanics, composing each section from its content, the openings and when each is true, how each section stands, the grammar of ten properties |
| [typography.md](../../skills/form-and-force/references/typography.md) | Voice before typeface, a map of voices, pairing, the type system, display and text craft, variable fonts, type as image and interaction, responsive type, loading and licences |
| [colour-and-imagery.md](../../skills/form-and-force/references/colour-and-imagery.md) | Colour strategies with proportions, where colour comes from, building the system, material and light, choosing a medium, working with no assets, art-directing photographs, delivery, the media plan, sourcing and rights, presenting images, icons and drawn objects, a client without a mark |
| [creative-coding.md](../../skills/form-and-force/references/creative-coding.md) | SVG, Canvas 2D, fragment shaders, three.js and React Three Fiber, product scenes, scroll-linked scenes, pointer systems, budgets, fallbacks and testing. Only when a coded medium is dealt or chosen |
| [experience-flow.md](../../skills/form-and-force/references/experience-flow.md) | Journeys, the experience map, continuity between sections, functional interaction, state inventories, content truth and placeholders |

### Motion

| Reference | What it is for |
|---|---|
| [motion-direction.md](../../skills/form-and-force/references/motion-direction.md) | Five kinds of motion, the gate, layers by register, character and generated tokens, the life of one interaction, choreography, scroll, the signature moment, transitions, reduced motion, seeing it slowly, the motion system's roles and triggers |
| [motion-craft.md](../../skills/form-and-force/references/motion-craft.md) | Values by job, choosing the tool, the reduced path, recipes for feedback, overlays, text and image reveals, groups, View Transitions and FLIP, scroll, gestures and springs, GSAP, Motion and Lenis lifecycles, cleanup, testing, proving that every trigger fires, route transitions and re-initialisation |

### Components

| Reference | What it is for |
|---|---|
| [component-craft.md](../../skills/form-and-force/references/component-craft.md) | Building a component in two layers, the interaction foundation and the visual construction; reasoning from the content before choosing a pattern; navigation, image and media, sliders, marquees and scroll, disclosure, tabs, filters and forms, buttons, hover, cursors, text and loaders; the finish checklist and the traps |
| [component-architecture.md](../../skills/form-and-force/references/component-architecture.md) | Principles, custom component specifications, tokens in three tiers, variation, building on libraries, state machines, TypeScript contracts, file organisation, documentation and tests |
| [component-atlas.md](../../skills/form-and-force/references/component-atlas.md) | 180 components: job, common default, ways out, states, build notes, tests and severity. Searched for one component at a time ([atlas reference](component-atlas.md)) |

### Engineering

The detail behind the floor's gates.

| Reference | What it is for |
|---|---|
| [accessibility.md](../../skills/form-and-force/references/accessibility.md) | WCAG 2.2 AA plus 2.3.3: semantics, names, keyboard and focus, overlays, forms, contrast, motion, touch, media, WebGL, the testing protocol, honest reporting |
| [responsive-engineering.md](../../skills/form-and-force/references/responsive-engineering.md) | Ranges to design and test, transforming instead of shrinking, layout techniques, input modes, mobile patterns, motion across devices, art direction |
| [performance-engineering.md](../../skills/form-and-force/references/performance-engineering.md) | Budgets, LCP, INP, CLS, bundles, fonts and images, rendering cost, WebGL, memory, third parties, measuring |
| [security-and-integrity.md](../../skills/form-and-force/references/security-and-integrity.md) | Secrets, client-side exposure, untrusted HTML, forms, embeds, redirects, dependencies, content integrity, dark patterns, reporting |

### Execution

What turns a decision into a build: the site's playbook, the kit and its retrieval, and honest pictures. The kit itself is code in [`assets/kit/`](../../skills/form-and-force/assets/kit/), described entry by entry in `scripts/catalog.json`.

| Reference | What it is for | Loaded |
|---|---|---|
| [site-types.md](../../skills/form-and-force/references/site-types.md) | How a brief becomes a site type; for portfolios, studios, software products, editorial, commerce, brand and campaign, place and service, and experimental sites: what visitors expect, what must be real, the twin to beat; sample content, honestly | At the start of M, L and XL work and reviews |
| [kit.md](../../skills/form-and-force/references/kit.md) | Where the kit sits on the ladder of means, installing and loading, the parts by job, choosing parts, GSAP architecture, Lenis, WebGL surfaces, layouts, treatments and experiences, F.O.R.C.E., frameworks and route changes, writing an entry, checking | When motion, scroll, WebGL or transitions are needed, at the sections those need |
| [imagery-sourcing.md](../../skills/form-and-force/references/imagery-sourcing.md) | The order of preference, searching, the licences that may be used, choosing by looking, preparing images, generated stills, what never to use, credits | When imagery is needed |

### Templates

The documents the agent fills in or hands out, in [`assets/`](../../skills/form-and-force/assets/). See [templates](templates.md).

## What loads for which task

From `SKILL.md`'s routing table:

| Task | Read | Skip |
|---|---|---|
| A page or a site | brief · benchmark · writing · foundation · then what the design uses | concept, flow and the deck, unless ideas are explored |
| One section in an existing page | brief · writing · foundation §6 | benchmark, jury |
| Fix or add one interaction or animation | motion-direction §2, §5, §13 · motion-craft · kit §1–5 · `motion_strip` and `interaction_check` before and after | Direction, composition, colour |
| A scroll scene, shader, canvas or 3D piece | motion-direction §7 · creative-coding · kit §3–7 · performance-engineering | The atlas |
| A dashboard, application screen or admin tool | project-modes §8–9 · direction §11 · typography §4–6 · composition §8 · experience-flow | creative-coding, arrival and narrative motion |
| A brand, luxury, studio or campaign page | Every stage: composition, typography, colour-and-imagery, motion-direction | creative-coding unless a coded medium is used |
| An editorial or long-form piece | typography §6 · composition §5–6 · motion-direction §7 | |
| A restrained business or service site | project-modes §14 · direction §3 · typography | creative-coding, the signature moment |
| A design system | project-modes §12 · component-architecture · typography §4 · colour-and-imagery §3 | |
| An audit or critique | floor · jury · project-modes §13 | Direction, unless a redirect is the finding |

## How references are written

These rules keep the library usable by an agent. Tests and the validator enforce most of them.

- **Linked from `SKILL.md`**, directly. A reference nothing links to is never loaded.
- **Numbered sections**, so other files can point at them (`jury.md §8`). A test resolves every pointer. A reference over 100 lines opens with a `## Contents` list that matches its sections.
- **Questions and principles, not answers.** No example palettes, typeface pairings or token values: examples become a house style. Illustrations show the form of an answer and say they are not to be reused. Concrete values are dealt from data (`type.json`, `palette.mjs`, the kit's layouts), per frame and away from recent projects, never printed in a reference as the answer.
- **Claims match the research.** Guidance traces to a source in the [research ledger](../../research/RESEARCH_LEDGER.md) or is marked as reasoned.
- **One place for each idea.** A topic lives in one reference; others point to it.
- **Tools and documents agree.** Every question a tool can raise is explained in `jury.md` or `motion-craft.md`, and every tool named exists.

Adding or changing a reference: [extending](../development/extending.md#a-reference).
