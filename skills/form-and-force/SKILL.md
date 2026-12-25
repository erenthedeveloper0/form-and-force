---
name: form-and-force
description: Art direction and frontend craft for websites people remember. Use when the user asks to make, build, design, redesign or restyle a website, landing page, portfolio, studio or agency site, SaaS or product page, shop, editorial page, hero, section or component; to recreate a reference or screenshot; to make a page look better, more premium or less generic and AI-looking; to add motion, scroll storytelling, GSAP, page transitions, WebGL, shaders or Three.js; or to review a page's design. A one-line request such as "make me a portfolio website" is enough. It brings what a model lacks on its own - a library of award-level screens to look at and rebuild, real photographs and materials, a small kit of hard motion and WebGL parts, and pictures of the page being built - and leaves the design to you.
license: MIT
compatibility: Built for Claude Code (filesystem, shell, browser). Scripts need Node 18+. Those that render need Playwright and a Chromium-family browser; `scripts/browser.mjs setup` installs Playwright once into a user cache and uses the system's Chrome, Edge or Brave when there is one.
metadata:
  version: "0.6.0"
---

# Form & Force

You can already design. This skill does not replace your judgement; it gives you eyes, materials and a few hard parts, and it asks you not to stop early. It has no look of its own. When something here does not serve the job, leave it.

**Where your unaided work stops.** You find good ideas and then often draw them in flat colour: text and boxes, no picture, a dozen sizes of type, a strong first screen, and from the middle on the usual steps, prices, questions and button. On the 54 award-level sites of the library, one picture, film or scene covers the *whole* first screen at the median, half of the sites have a large one on every screen, and the first screen uses two or three sizes of type. Headlines there are no larger than yours. The distance is in **what there is to look at, and in what was left out.**

## The work

Scripts are in `${CLAUDE_SKILL_DIR}/scripts`; run them with `node`, from the project folder. Read a reference file when you reach its question, not before.

**1. Read the brief.** What is this, who comes, what should they feel and do, what is true only here? Fill gaps with a specific, believable assumption and go on; ask only what truly blocks. An existing project keeps its stack, brand and content.

**2. Think of three sites, build one.** Three that differ in what one would *see*, not in palette. For each: the idea in a sentence, the first screen as a photograph of it, what happens as one scrolls, the one moment people would send to a friend. Drop the one any competitor could use and the one that is only a clever diagram. Choose the one you can execute beautifully with what you can really get. → [direction](references/direction.md) when the brief is thin or your ideas look like each other.

**3. Look at the best.** Search by industry *and* by what the screen has to do, then open the pictures:
```bash
library.mjs find "quiet architecture, one photograph" --role hero    # a few screens in words
library.mjs look norm/1 olson-kundig/2                               # the pictures: open them with Read
```
Three to five are enough. Ask of each why it works, and take that, not its look. To rebuild one closely, or a site or screenshot the user names → [library](references/library.md).

**4. Get the material before the layout.** Decide what the eye rests on in every screen: found photographs, a lit 3D object or place, a drawn world, a surface, real interface. A page of type alone is a decision for the rare subject that is type. → [material](references/material.md)
```bash
assets.mjs search "fog over concrete" --count 12     # licensed photographs, with a contact sheet to look at
```

**5. Give it a story.** Write the sequence of screens as one line each: what is there, what it does to the reader, how it differs from the one before. Every section needs a reason that comes from this subject; none is there because websites have one. → [direction §4](references/direction.md)

**6. Build the first screen and the hardest moment first**, with final type, picture and motion. Look at them. If they do not hold, the rest will not save them. Then build on, one hand throughout. → [craft](references/craft.md), [motion](references/motion.md)

**7. Look, and change it.** After each round:
```bash
look.mjs index.html      # every screen at three widths as pictures, then faults, then questions
```
Open `desktop.jpg` and `phone.jpg` with Read. Name the weakest screen and the strongest, and bring the weakest up or take it out. Put your first screen beside a reference: `library.mjs compare <id/n> index.html`. **Two rounds at least; the first version is never the one.** Stop when a round no longer finds anything you would be embarrassed by. → [critique](references/critique.md)

**8. Finish.** Nothing still rendering or downloading, faults at zero, keyboard and reduced motion work, links go somewhere, credits stand. Say in a few lines what you made, the idea, what is sample content, and what you did not check.

A fix or a single component needs none of these stages: read the code, work in its language, look once.

## Held throughout

- **One thing leads each screen.** If two do, one is wrong. When in doubt, take away.
- **Neighbours differ**: near and far, dark and light, full and empty, still and moving.
- **Everything visible does something.** A label, number, line, icon or box that nobody would miss goes. → [generic](references/generic.md) lists the habits by which generated pages are recognised; read it before you call a page finished.
- **Motion belongs to the idea** and is designed with the screen. The simplest technique that carries it is the right one.
- **Nothing false.** No invented clients, awards, quotes or figures presented as real; samples say so, quietly and once. Found pictures keep their credit.
- **Everybody can use it.** Real text, real links, visible focus, contrast, 24 px targets, a page that is complete with reduced motion and usable by keyboard. → [floor](references/floor.md)

## What there is

| To | Use |
|---|---|
| See and rebuild great screens | `library.mjs find · look · compare · add` |
| Get pictures, surfaces, models, icons | `assets.mjs search · get · material · icons`; `draw.mjs` draws an object at true size, a mark, real streets |
| Start from a hard part that already works | `kit.mjs find "<need>"`, then `show`, `add` → [kit](references/kit.md). Lit 3D stage, picture dissolves, relief under moving light, pinned scenes, unusual sections. Take one when it is better than what you would write; most sections you write yourself |
| Set a palette or timings that hold | `palette.mjs`, `motion_tokens.mjs` |
| See your page | `look.mjs`; a movement as a filmstrip: `motion_strip.mjs`; one section: `look.mjs --at "<selector>"` |
| Test it deeply, before a launch or in a review | `audit_page.mjs`, `interaction_check.mjs`, `slop_scan.mjs`, `inspect_repo.mjs` |
| No browser yet | `browser.mjs setup`, once per machine |

Each script has `--help`. All of them are optional.

| When the question is | Read |
|---|---|
| Type, space, colour, words, the phone | [craft](references/craft.md); choosing and setting a typeface: [typography](references/typography.md) |
| GSAP, ScrollTrigger, Lenis, cleanup | [motion-craft](references/motion-craft.md) |
| Shaders, Three.js, canvas | [creative-coding](references/creative-coding.md) |
| A control and its states | [component-craft](references/component-craft.md); one of 180 patterns: search [component-atlas](references/component-atlas.md) for its heading |
| Forms, empty and error states, journeys | [experience-flow](references/experience-flow.md) |
| An existing codebase | [repository-workflow](references/repository-workflow.md), [component-architecture](references/component-architecture.md) |
| Access, speed, sizes, safety | [accessibility](references/accessibility.md), [performance](references/performance-engineering.md), [responsive](references/responsive-engineering.md), [security](references/security-and-integrity.md) |

**Review only**: `look.mjs` and `audit_page.mjs`, then report by [critique](references/critique.md), worst first, each finding with its place and a change. Change nothing uninvited.

**Another design skill named by the user** leads; use this one's tools under it.
