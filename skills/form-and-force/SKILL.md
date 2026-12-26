---
name: form-and-force
description: Art direction and frontend craft for websites people remember. Use when the user asks to make, build, design, redesign or restyle a website, landing page, portfolio, studio or agency site, SaaS or product page, shop, editorial page, hero, section or component; to recreate a reference or screenshot; to make a page look better, more premium or less generic and AI-looking; to add motion, a preloader, page transitions, scroll storytelling, GSAP, WebGL, shaders or Three.js; or to review a page's design. A one-line request such as "make me a portfolio website" is enough. It brings what a model lacks on its own - a library of award-level screens to look at and rebuild, real photographs and materials, a kit of hard motion, type, gallery and WebGL parts, and pictures of the page being built - and leaves the design to you.
license: MIT
compatibility: Built for Claude Code (filesystem, shell, browser). Scripts need Node 18+. Those that render need Playwright and a Chromium-family browser; `scripts/browser.mjs setup` installs Playwright once into a user cache and uses the system's Chrome, Edge or Brave when there is one.
metadata:
  version: "0.7.3"
---

# Form & Force

You can already design. This skill gives you eyes, materials and hard parts that already work, and asks you not to stop early. It has no look of its own. When something here does not serve the job, leave it.

**Where your unaided work stops.** You find good ideas and then often draw them in flat colour: text and boxes, no picture, a dozen sizes of type, a strong first screen, and from the middle on the usual steps, prices, questions and button. On 54 award-level sites we measured, one picture, film or scene covers the *whole* first screen at the median, half of the sites have a large one on every screen, and the first screen uses two or three sizes of type. The distance is in **what there is to look at, and in what was left out.** Then in what happens *between* the screens, and in the last few pixels.

## The work

Scripts are in `${CLAUDE_SKILL_DIR}/scripts`; run them with `node`, from the project folder. Read a reference file when you reach its question, not before.

**1. Read the brief.** What is this, who comes, what should they feel and do, what is true only here? What the user has decided is decided: make it as good as it can be, and if something in it will hurt the page, say so once, with what you would do. Fill the gaps with a specific, believable assumption and go on; ask only what truly blocks. An existing project keeps its stack, brand and content.

**For a new site, one question, once**, unless the brief already answers it or nobody is there to answer, with three choices to pick from: *"Would you like me to research an Awwwards website that could inspire this project, or would you prefer a completely original direction without outside references?"*
- **Find an Awwwards reference**: `library.mjs awwwards "<words>"`, then → [library](references/library.md).
- **Original direction**: no look at other sites, on the web or in the library, now or later. The brief, what the user gave, the kit and you.
- **Skip**: go on as you see fit.

The answer holds for this job until the user changes it. Never ask for a section, a fix or a review.

**2. Think of three sites, build one.** Three that differ in what one would *see*, not in palette. For each: the idea in a sentence, the first screen as a photograph of it, what happens as one scrolls, the one moment people would describe to a friend. The moment comes from what this subject *does*. Drop the one any competitor could use and the one that is only a clever diagram. Choose the one you can execute beautifully with what you can really get. → [direction](references/direction.md) when the brief is thin, your ideas look like each other, or the moment could be anybody's.

**3. Look at the best.** Begin with what is already here: the pictures and addresses the user gave, the project's own references. For what they leave open, search the library by industry *and* by what the screen has to do, then open the pictures:
```bash
library.mjs find "quiet architecture, one photograph" --role hero    # a few screens in words
library.mjs look norm/1 olson-kundig/2                               # the pictures: open them with Read
library.mjs moves "a loader that becomes the name"                   # how strong sites open, change and answer; film <id> shows one
```
Three to five are enough, and none is right too. Ask of each why it works, and take that, not its look. To rebuild one, or a site or screenshot the user names → [library](references/library.md).

Then **walk once through the workshop**: `kit.mjs look` says in a line each what everything in the kit does, and names four pictures of it. You are looking for what you had not thought possible.

**4. Get the material before the layout.** Decide what the eye rests on in every screen: found photographs, a lit 3D object or place, a drawn world, a surface, real interface. A page of type alone is a decision for the rare subject that is type. → [material](references/material.md)
```bash
assets.mjs search "fog over concrete" --count 12     # licensed photographs, with a contact sheet to look at
```

**5. Give it a story.** Write the sequence of screens as one line each: what is there, what it does to the reader, how it differs from the one before, and **what goes on from it into the next** (a picture, an edge, a light, or a clean cut). Every section needs a reason that comes from this subject. First settle what runs through the *whole* site, if anything does (the way round, the light, one mark): it changes every screen. Then ask the kit for the whole plan at once, screens *and* joins, in the words of what should *happen*, and read what the likely ones do before you decide:
```bash
kit.mjs find "the wait becomes the name" "a list of works that answers the hand" "the hero picture goes on into the next section"
kit.mjs look <id> <id>      # moving, as pictures.   show <id>: its limits, options and source file
```
Behind each line write how it is made: **taken**, **changed**, **joined** from two, or **your own**. The idea comes first: a part that is only nearly right loses to what you would draw. → [direction §5](references/direction.md), [kit](references/kit.md)

**6. Build the first screen and the hardest moment first**, with final type, picture and motion. Compose each as a picture, and look at it. If these two do not hold, the rest will not save them. Then build on, each screen together with its way into the next. When a new hard thing turns up, ask the kit again. → [craft](references/craft.md), [motion](references/motion.md)

**7. Look, and change it.** After each round:
```bash
look.mjs index.html      # every screen at three widths, the joins between them as film, then faults, details, questions
```
Open `desktop.jpg`, `phone.jpg` and `scroll.jpg` with Read. Name the weakest screen and the strongest, and bring the weakest up or take it out. Put your first screen beside a reference, if you have one: `library.mjs compare <id/n> index.html`. **Two rounds at least; the first version is never the one.** The last round goes through DETAILS line by line: edges, baselines, line ends, crops. Stop when a round finds nothing you would be embarrassed by. → [critique](references/critique.md)

**8. Finish.** Nothing still rendering or downloading, faults at zero, keyboard and reduced motion work, links go somewhere, credits stand. Say in a few lines what you made, the idea, what is sample content, and what you did not check or see moving.

A fix or a single component needs none of these stages: read the code, work in its language, look once.

## Held throughout

- **One thing leads each screen.** If two do, one is wrong. When in doubt, take away.
- **Neighbours differ**: near and far, dark and light, full and empty, still and moving.
- **Everything visible does something.** A label, number, line, icon or box that nobody would miss goes. → [generic](references/generic.md) lists the habits by which generated pages are recognised; read it before you call a page finished.
- **Motion belongs to the idea** and is designed with the screen: who leads, what follows because of it, where it rests. The simplest technique that carries it is the right one, and stillness is one of them.
- **Nothing false.** No invented clients, awards, quotes or figures presented as real; samples say so, quietly and once. Found pictures keep their credit.
- **Everybody can use it.** Real text, real links, visible focus, contrast, 24 px targets, a page that is complete with reduced motion and usable by keyboard. → [floor](references/floor.md)

## What there is

| To | Use |
|---|---|
| See and rebuild great screens, and how they move | `library.mjs find · look · compare · add`; `moves · film`; `awwwards` |
| Get pictures, surfaces, models, icons | `assets.mjs search · get · material · icons`; `draw.mjs` draws an object at true size, a mark, real streets |
| Start from a hard part that already works | `kit.mjs look · find · show · add` → [kit](references/kit.md): openings that become the page, type with a body, galleries with weight, a menu, a form, a lit 3D stage, whole screens to take apart. One loud thing to a page |
| Set a palette or timings that hold | `palette.mjs`, `motion_tokens.mjs` |
| See your page | `look.mjs`; only the joins: `--only scroll`; one section: `--at "<selector>"`; a movement as a filmstrip: `motion_strip.mjs` |
| Test it deeply, before a launch or in a review | `audit_page.mjs`, `interaction_check.mjs`, `slop_scan.mjs`, `inspect_repo.mjs` |
| No browser yet | `browser.mjs setup`, once per machine |

Each script has `--help`. All of them are optional.

| When the question is | Read |
|---|---|
| What moves, why, how heavy; how one section becomes the next | [motion](references/motion.md) |
| Type, space, colour, words, precision, the phone | [craft](references/craft.md); choosing and setting a typeface: [typography](references/typography.md) |
| Scroll joins in CSS, GSAP, ScrollTrigger, Lenis, cleanup | [motion-craft](references/motion-craft.md) |
| What a picture, a word or a page is made of: ink, glass, paper, light | [surfaces](references/surfaces.md) |
| Shaders, Three.js, canvas | [creative-coding](references/creative-coding.md) |
| A control and its states | [component-craft](references/component-craft.md); one of 180 patterns: search [component-atlas](references/component-atlas.md) for its heading |
| Forms, empty and error states, journeys | [experience-flow](references/experience-flow.md) |
| An existing codebase | [repository-workflow](references/repository-workflow.md), [component-architecture](references/component-architecture.md) |
| Access, speed, sizes, safety | [accessibility](references/accessibility.md), [performance](references/performance-engineering.md), [responsive](references/responsive-engineering.md), [security](references/security-and-integrity.md) |

**Review only**: `look.mjs` and `audit_page.mjs`, then report by [critique](references/critique.md), worst first, each finding with its place and a change. Change nothing uninvited.

**Another design skill named by the user** leads; use this one's tools under it.
