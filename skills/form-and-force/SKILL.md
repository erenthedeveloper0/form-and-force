---
name: form-and-force
description: Art direction and frontend craft for websites people remember. Use when the user asks to make, build, design, redesign or restyle a website, landing page, portfolio, studio or agency site, SaaS or product page, shop, editorial page, hero, section or component; to recreate a reference or screenshot; to make a page look better, more premium or less generic and AI-looking; to add motion, a preloader, page transitions, scroll storytelling, GSAP, WebGL, shaders or Three.js; or to review a page's design. A one-line request such as "make me a portfolio website" is enough. It brings what a model lacks on its own - a library of award-level screens to look at and rebuild, real photographs and materials, a kit of hard motion, type, gallery and WebGL parts, experiments to think further, and pictures of the page being built - and leaves the design to you.
license: MIT
compatibility: Built for Claude Code (filesystem, shell, browser). Scripts need Node 18+. Those that render need Playwright and a Chromium-family browser; `scripts/browser.mjs setup` installs Playwright once into a user cache and uses the system's Chrome, Edge or Brave when there is one.
metadata:
  version: "0.9.0"
---

# Form & Force

You can already design. This skill gives you eyes, materials, hard parts that already work and experiments, and asks you to go further than the first good idea. It has no look of its own.

**Some seven parts in ten of the thinking are yours; three come from a workshop worth knowing well.** A weight, never a count: invent what is not there, and do not pass over what is exceptional.

**Where your work stops, alone:** good ideas drawn in flat colour, a strong first screen, and from the middle on the usual steps, prices, questions and button.

**Where it stops with this skill:** a new picture on an old skeleton. Its first thirteen sites all open with one picture to the edges. Decide how the site *works* before what it looks like: people forget a mood, and tell each other what *happened*.

## The work

Scripts are in `${CLAUDE_SKILL_DIR}/scripts`; run them with `node`, from the project folder. Read a reference file when you reach its question, not before.

**1. Read the brief.** What is this, who comes, what should they feel and do, what is true only here? What the user has decided is decided: make it as good as it can be, and if something in it will hurt the page, say so once, with what you would do. Fill the gaps with a specific, believable assumption and go on; ask only what truly blocks. An existing project keeps its stack, brand and content.

**For a new site, one question, once**, unless the brief answers it or nobody is there to answer, with three choices: *"Would you like me to research an Awwwards website that could inspire this project, or would you prefer a completely original direction without outside references?"*
- **Find an Awwwards reference**: `library.mjs awwwards "<words>"`, then → [library](references/library.md).
- **Original direction**: no look at other sites, on the web or in the library, now or later. The brief, what the user gave, the kit and you.
- **Skip**: go on as you see fit.

The answer holds for the whole job. Never ask for a section, a fix or a review.

**2. Find what it will be remembered by**, before any layout. For every new site → [direction](references/direction.md).
- **Write down the two sites everybody would get**, a line each: the plain one, and the clever one, in which the trade's verb is done to the page (knives cut it open). Go past both.
- **Think of three sites that *work* differently**: how one gets round, what the scroll does, what type and pictures *do*, what answers the first touch. Other pictures on one skeleton count as one. Let one of them go as far as the subject can bear.
- **Walk through the workshop** with the three in hand: `kit.mjs look` shows all of it, parts that are ready and *experiments*, tried once; `kit.mjs for "<subject: what it does, how it feels>"` what stands for each direction. **Both begin with pictures: open them.** What had you not thought possible?
- **Give the strongest three answers**, a sentence each: *made*, all yours; *turned*, the best thing there, changed until only this subject could have it; *set in*, that thing as it is, in a composition of yours. See it move before you refuse it.
- **Choose** the one somebody would tell a friend about, that belongs only to this subject and has something left for the last screen. How hard it is decides how *much* of it you make, not whether.

Say it in one sentence with a verb: *what happens here, what the visitor has to do with it, and what the page says afterwards that it did not say before.* That is the signature, wherever it began. One that only uncovers the next thing is a curtain. Let it reach into the way round, the scroll and the end. **Is it truly distinctive, about this subject, and met early? If not, stay here.**

**3. Look at the best.** Begin with what the user gave and the project has. For what that leaves open, search the library by industry *and* by what the screen has to do, then open the pictures:
```bash
library.mjs find "quiet architecture, one photograph" --role hero    # a few screens in words
library.mjs look norm/1 olson-kundig/2                               # the pictures: open them with Read
library.mjs moves "a loader that becomes the name"                   # how strong sites open, change and answer; film <id> shows one
```
Three to five are enough. Take why each works, not its look. To rebuild one, or a site or screenshot the user names → [library](references/library.md).

**4. Get the material before the layout.** Decide what the eye rests on in every screen: found photographs, a lit 3D object or place, a drawn world, a surface, real interface, type that is a thing itself. → [material](references/material.md)
```bash
assets.mjs search "fog over concrete" --count 12     # licensed photographs, with a contact sheet to look at
```

**5. Give it a story.** First what the scroll *is* here: a walk, a clock, a depth, a hand that takes away ([motion §6](references/motion.md)). Then the sequence, a line for each screen: what is there, what it does to the reader, how it differs from the one before, **what goes on from it into the next**, where the signature comes back **and does something new**. Read it as a stranger: **which screens could stand on another company's site with the name changed?** Draw those again now, and first the plain facts (order, prices, questions): there strong pages fall back into columns. → [generic](references/generic.md)

Ask the kit for the whole plan at once, screens *and* joins, in the words of what should *happen*:
```bash
kit.mjs find "the wait becomes the name" "a list of works that answers the hand" "the hero picture goes on into the next section"
kit.mjs look <id> <id>      # moving, as pictures.   show <id>: its limits, options and source file
```
Behind each line write **made**, **turned** or **set in**; a great screen is weighed like the signature. A row of parts is no site, and taking nothing is no merit. → [direction §5](references/direction.md), [kit](references/kit.md)

**6. Build the signature first**, alone, with real material, until it holds in the hand and in a still. If it does not after two honest tries, make it smaller, not safer. Then the first screen, with final type and motion. Then build on, each screen with its way into the next; for each new hard thing ask the kit again. → [craft](references/craft.md), [motion](references/motion.md)

**7. Look, and change it.** After each round:
```bash
look.mjs index.html      # every screen at three widths, the joins between them as film, then faults, details, questions
look.mjs index.html --use "drag 80%,50% 20%,50%; key ArrowRight; click .next"    # the signature in use, step by step, by mouse and by thumb
```
Open the pictures with Read. Bring the weakest screen up or take it out. **Use the signature** as soon as it stands: a step the page does not answer is a fault. And ask what no tool can: **what would somebody remember of this tomorrow?** If it is colour, type or mood, the signature is missing or too small, and is the next piece of work. **Two rounds at least; the first version is never the one.** The last goes through DETAILS line by line. Stop when a round finds nothing you would be embarrassed by *and* something you would show to a friend. → [critique](references/critique.md)

**8. Finish.** Nothing still rendering or downloading, faults at zero, keyboard and reduced motion work, links go somewhere, credits stand. Say in a few lines what you made, the idea, what came from the kit, what is sample content, and what you did not check or see moving.

A fix or a single component needs none of these stages: read the code, work in its language, look once.

## Held throughout

- **One thing leads each screen.** If two do, one is wrong. When in doubt, take away what stands round the idea, never the idea.
- **Neighbours differ**: near and far, dark and light, full and empty, still and moving.
- **Everything visible does something.** What nobody would miss goes. [generic](references/generic.md) lists the habits by which generated pages are recognised.
- **Motion belongs to the idea** and is designed with the screen: who leads, what follows because of it, where it rests. The idea chooses the technique. After a great scene, stillness.
- **Nothing false.** No invented clients, awards, quotes or figures presented as real; samples say so, quietly and once. Found pictures keep their credit.
- **Everybody can use it.** Real text, real links, visible focus, contrast, 24 px targets, a page that is complete with reduced motion and usable by keyboard. → [floor](references/floor.md)

## What there is

| To | Use |
|---|---|
| See and rebuild great screens, and how they move | `library.mjs find · look · compare · add`; `moves · film`; `awwwards` |
| Get pictures, surfaces, models, icons | `assets.mjs search · get · material · icons`; `draw.mjs` draws an object at true size, a mark, real streets |
| Widen the idea, or start from a hard part | `kit.mjs look · for · find · show · add` → [kit](references/kit.md): openings, type with a body, galleries, a lit 3D stage, whole screens, experiments. One loud thing to a page |
| Set a palette or timings that hold | `palette.mjs`, `motion_tokens.mjs` |
| See your page | `look.mjs`; in use: `--use "<steps>"`; only the joins: `--only scroll`; one section: `--at "<selector>"`; a movement as a filmstrip: `motion_strip.mjs` |
| Test it deeply, before a launch or in a review | `audit_page.mjs`, `interaction_check.mjs`, `slop_scan.mjs`, `inspect_repo.mjs` |
| No browser yet | `browser.mjs setup`, once per machine |

Each script has `--help`.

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
