# Craft curriculum: what award-level sites do, as principles

Twelve disciplines that separate award-level web work from competent work, each as a principle, why it works, when it applies, how to build it, and how it fails. They were taken from studying complete award-recognised sites across industries (whole sites, not their first screens) and from the evaluation criteria award juries publish. They are principles, never looks: a site that copies what a winner looks like is the newest template. Each points to where the method goes deeper.

Read the disciplines the task touches, at the stage named. A curriculum read whole before every task is a cost, not a habit.

## Contents
1. How the awards judge, and how this skill judges
2. Creative direction
3. Layout and composition
4. Typography and editorial design
5. Art-directed imagery
6. Section storytelling
7. Premium interactive components
8. Motion choreography
9. Page and section transitions
10. Interaction engineering
11. Responsive design
12. Accessibility and usability
13. Performance-conscious visuals
14. What not to learn from winners

---

## 1. How the awards judge, and how this skill judges

The best-known award publishes four criteria for its site of the day, scored by a jury of at least eighteen designers, developers and agencies, with the scores furthest from the average dropped: **design 40%, usability 30%, creativity 20%, content 10%**. An honourable mention needs a jury average of 6.5; the site of the day goes to the highest, with no fixed cut-off. A separate developer award needs a developer jury score above 7, from six sub-scores the winners' pages show: semantics and SEO, animations and transitions, accessibility, web performance, responsive design, markup and metadata. On recent winners, animation is usually the highest of the six and accessibility the lowest. The criteria are named, not defined; definitions found elsewhere are other people's readings. Templates are not accepted.

Two things follow. Usability is almost a third of the score, so a site that impresses and cannot be used does not win. And design, the largest share, is judged on the whole site, page after page, not on a hero.

This skill's jury ([jury.md](jury.md) §6) is not that jury and does not use its weights. It marks nine dimensions with motion, art direction and composition carrying most of the weight, keeps usability and engineering as gates that are never traded, and can send work back to its idea. The disciplines below are what both kinds of jury reward.

## 2. Creative direction
- **Principle:** one idea from the subject, carried through every scene, bounded by what the visitor needs.
- **Why:** a single governing decision is what makes a site recognisable at thumbnail size and coherent at the twentieth screen. Several ideas read as none.
- **When:** every M, L and XL job, before any layout.
- **How:** the register, the twin, a dealt hand, a device written as *fact, therefore rule*, sketches chosen by looking, and a decision about where the device is spent and what stays conventional ([direction.md](direction.md) §3–9).
- **Fails:** a mood in place of a device; a metaphor worn over every section; a strong opening over a template.

## 3. Layout and composition
- **Principle:** decisive scale, a grid with one permitted break, and sections composed for their content.
- **Why:** contrast of scale is what the eye reads first; a grid makes variation look intended; content-shaped sections stop the page reading as a stack of blocks.
- **When:** the key frame first, then every section in the ledger.
- **How:** push two or more forces away from neutral, plan the flatplan's peaks and rests, compose each section from the shape of its content, write the section ledger ([composition.md](composition.md) §1, §5, §12–13).
- **Fails:** every force at neutral; equal section heights; a grid of identical cards holding only words; one composition copied down the page.

## 4. Typography and editorial design
- **Principle:** a small type system with a voice, set with editorial care at display sizes and with reading care at text sizes.
- **Why:** type carries identity when imagery is scarce, and is the material of every screen; careless display setting is visible from across a room.
- **When:** at deriving the language, and in every component.
- **How:** choose the voice from the subject, recite the system in one breath, tune display tracking and leading by size, hold a 45 to 75 character measure, use tabular figures for numbers ([typography.md](typography.md)).
- **Fails:** a fashionable face with no reason; nine sizes; display type set at text tracking; captions in capitals carrying nothing.

## 5. Art-directed imagery
- **Principle:** every image says something the words cannot, cropped to its subject, in a ratio set, sequenced by distance.
- **Why:** award sites are carried by images that belong to their subject; stock and generated filler read as such instantly.
- **When:** before images are found: the media plan.
- **How:** the media plan, lawful sources, focal points per breakpoint, one treatment as a system, enough pixels ([colour-and-imagery.md](colour-and-imagery.md) §7–8, §12–14).
- **Fails:** stock faces as customers; one distance throughout; distorted or soft images; text over an image with no measured contrast.

## 6. Section storytelling
- **Principle:** the page unfolds as an argument or a journey, each section answering the question the last one raised.
- **Why:** the jury and the visitor judge the whole page; a site whose second screen could be any site's loses both.
- **When:** at the narrative card, and in the ledger.
- **How:** a narrative dealt with the hand, one peak, real rests, ground changes spent where the subject changes, real numbers with their sources ([direction.md](direction.md) §5, [composition.md](composition.md) §5, [experience-flow.md](experience-flow.md) §3).
- **Fails:** features, logos, testimonials, pricing in the category's order; a statistics band with invented statistics; a page that stops at its opening.

## 7. Premium interactive components
- **Principle:** a dependable interaction foundation under a visual layer made for this project.
- **Why:** visitors judge quality by what they operate; a beautiful slider that drags badly is worse than a plain one.
- **When:** for every component a visitor touches.
- **How:** the two layers, the eight questions before building, the finish checklist ([component-craft.md](component-craft.md)).
- **Fails:** a library demo restyled in colour; hover as the only path; set-up run twice; content that appears only when an animation runs.

## 8. Motion choreography
- **Principle:** one motion character, six roles, and on each screen one thing that leads while the rest holds still.
- **Why:** motion is the dimension where award work most visibly exceeds competent work, and where generic work is most uniform: everything fades up.
- **When:** at deriving the language, and per section in the ledger.
- **How:** the gate, the character, the life of one interaction, a score for every sequence, the motion system and its trigger inventory ([motion-direction.md](motion-direction.md) §2–6, §13).
- **Fails:** fade-up on every section; one duration and the default curve everywhere; motion that cannot be interrupted; nothing designed for reduced motion.

## 9. Page and section transitions
- **Principle:** a transition states how two views relate, and never stands between the visitor and the content.
- **Why:** continuity between views is what makes a site feel like one made thing; a slow or broken transition is felt on every click.
- **When:** any site with more than one view, or sections that hand over to each other.
- **How:** relation first (same thing, deeper, sibling, unrelated), then the technique; the lifecycle of set-up and clean-up for every route ([motion-direction.md](motion-direction.md) §9, [motion-craft.md](motion-craft.md) §9, §16).
- **Fails:** an intro replayed on back; a transition longer than the page load it hides; motion set up for the first view only; leaks on every navigation.

## 10. Interaction engineering
- **Principle:** every trigger fires every time: on the third use, after a route change, at every width, interrupted, under reduced motion.
- **Why:** the most common defect on otherwise finished sites is motion that worked once in development.
- **When:** while building, and before the jury.
- **How:** the trigger inventory, one state written once, clean-up for every set-up, and `interaction_check.mjs` at every width, repeated, interrupted and reduced ([motion-craft.md](motion-craft.md) §15).
- **Fails:** handlers attached twice; observers never disconnected; content hidden until a script that never runs; ARIA that disagrees with the screen.

## 11. Responsive design
- **Principle:** the narrow screen is a second composition, designed, not the wide one shrunk.
- **Why:** most visits are on phones; a directed phone column is where award work differs most from templates, which merely stack.
- **When:** at the key frame, and for every section in the ledger.
- **How:** what the device produces at 390; art-directed crops; touch replacing hover; fluid type and space; container queries for components ([composition.md](composition.md) §9, [responsive-engineering.md](responsive-engineering.md)).
- **Fails:** a stacked column; hover-only content; text over images that loses contrast at the narrow crop; horizontal overflow.

## 12. Accessibility and usability
- **Principle:** the experience works for everyone, and the conventions a visitor's task depends on are kept.
- **Why:** usability is a large share of any serious jury's judgement, and an impressive site that cannot be navigated fails its visitors and its jury alike.
- **When:** throughout; checked at the floor.
- **How:** native elements, visible focus, keyboard paths, reduced-motion versions, contrast, the conventions kept in the direction ([accessibility.md](accessibility.md), [direction.md](direction.md) §3).
- **Fails:** navigation renamed into the metaphor; a gate with no skip; scroll-jacking; motion that cannot be stopped.

## 13. Performance-conscious visuals
- **Principle:** the visual idea is delivered within a budget: the first screen fast, motion smooth, heavy media earned.
- **Why:** a beautiful site that stutters or arrives late is judged as it is experienced; developer juries score performance directly.
- **When:** at choosing the medium, and at the floor.
- **How:** a poster before any canvas, images sized for their display, transform and opacity for animation, loops paused off screen, one scroll library at most ([performance-engineering.md](performance-engineering.md), [creative-coding.md](creative-coding.md)).
- **Fails:** WebGL for what an image could carry; a loader for a page that needs none; scroll handlers that lay out on every frame.

## 14. What not to learn from winners

- **Their look.** A winning site's palette, typeface, cursor, loader or scroll gimmick, adopted without its reason, is the next template. The question is always what decision produced it and what in this subject could produce something as specific.
- **Their excesses.** Award sites can afford a gate, a heavy scene or a hidden navigation because their subject and audience allow it. A clinic, a bank or a shop usually cannot.
- **Their technology as a requirement.** Many recognised sites use a smooth-scroll library and a 3D library; many of the strongest use neither. Choose the lowest tool that carries the idea ([motion-craft.md](motion-craft.md) §2).
- **Their code.** Implementations from showcases and component marketplaces are licensed for use in the licensee's own projects, not for redistribution or re-creation. Learn the principle; build it again from this project's language.
