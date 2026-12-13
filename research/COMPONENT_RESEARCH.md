# Component research: premium interactive components

A study of how a premium component resource structures interactive components, made to decide what `references/component-craft.md` teaches. It records patterns and principles only. No code, markup, asset or distinctive implementation was copied, and none should be: see the licence below.

**Source.** The public pages of [Osmo](https://www.osmo.supply/) ("the Vault"), read on 2026-12-13: the home page, the public collection listing, thirteen public resource pages, the licensing agreement and the terms ([ledger J5](RESEARCH_LEDGER.md)). Member-only pages and the code behind them were not read, and no account was created. Osmo is a commercial membership offering resources for Webflow and for plain HTML, CSS and JavaScript, mostly built on GSAP (ScrollTrigger, Draggable, Inertia, Flip, CustomEase), with Barba for page transitions, Lenis for smooth scrolling and three.js for WebGL pieces.

**Licence.** The licensing agreement grants members a non-exclusive, non-transferable right to use resources in their own end products, and forbids redistributing, reselling or sublicensing them, and re-creating them on other platforms or frameworks for distribution. A skill that shipped re-creations would be doing exactly that. This study therefore takes away only what any designer could learn from looking at a public catalogue: which families exist, what makes the premium version premium, and which behaviours each needs.

## Contents
1. How the resource is organised
2. What the resources have in common
3. Catalogue
4. Gaps observed
5. What the skill took, and what it did not

---

## 1. How the resource is organised

Eighteen categories: hover interactions; sliders and marquees; navigation; page transitions; gallery and images; text animations; scroll animations; visual effects; buttons; forms; loaders; cursor animations; utilities and scripts; dropdowns and information; sections and layouts; gimmicks; video and audio; filters and sorting.

The categories are by what a visitor operates or sees move, not by technology. That is the grouping `component-craft.md` §5–9 follows, merged into five families so a builder searches one place per job.

## 2. What the resources have in common

- **Behaviour under a restylable surface.** Resource pages describe a behaviour (how a menu opens, how a slider settles) and expect the visual layer to be the member's. That is the two-layer model in `component-craft.md` §1.
- **Attributes as the interface.** Behaviour is attached through data attributes on plain markup, so the markup stays the site's own.
- **Motion with a named curve and a stated duration,** and interruptions handled by the animation library rather than queued.
- **Reduced motion and accessibility are documented unevenly.** Some resources state what happens under reduced motion (panels skipped in a page transition, a spinning gallery stopped, a WebGL effect disabled) and keep an accessible list behind a visual one; others do not mention either. The skill treats both as requirements, not options.

## 3. Catalogue

Each entry: purpose · project types · visual opportunity · interaction model · motion model · small screens · accessibility · complexity and performance · anti-patterns · guidance for this skill.

**Mega navigation**
- **Purpose:** many destinations, grouped, reachable from one bar. **Projects:** corporate, e-commerce, large studios.
- **Visual opportunity:** a staged reveal of panel, groups and items; direction following the pointer between top-level items.
- **Interaction:** hover with a delay before opening, keyboard (arrow down into a panel, Escape out), a burger below about 990 px. **Motion:** panel first, content after, short.
- **Small screens:** a composed overlay, not a long list. **Accessibility:** button semantics, `aria-expanded`, focus return. The resource page did not mention reduced motion.
- **Complexity:** medium. **Anti-patterns:** closing on diagonal pointer travel; hover-only. **Guidance:** `component-craft.md` §5.

**Elastic or magnetic buttons**
- **Purpose:** a call to action with physical character. **Projects:** studios, campaigns.
- **Interaction:** pointer movement and hover, with a lock period against re-triggering. **Motion:** spring or elastic curve on transform only.
- **Small screens:** nothing on touch; the button must be complete without the effect. **Accessibility:** a real button; the effect absent under reduced motion.
- **Anti-patterns:** on form submits and frequent controls; a label that moves out of reach. **Guidance:** §9.

**Double-wipe page transition**
- **Purpose:** continuity between pages. **Projects:** portfolios, studios, campaigns.
- **Interaction:** route change. **Motion:** two panels cover and reveal with a custom curve; the smooth-scroll position is reset on swap.
- **Accessibility:** under reduced motion the panels are skipped. Focus and announcement after the swap are the builder's job.
- **Complexity:** high: every script on the page must be set up and torn down per view. **Anti-patterns:** replaying on back; longer than the load it hides. **Guidance:** `motion-craft.md` §16.

**Radial or card sliders**
- **Purpose:** a set of items explored one at a time. **Projects:** portfolios, products, culture.
- **Interaction:** drag with inertia and snapping, previous and next buttons, dots. **Motion:** momentum that settles on an item.
- **Accessibility:** carousel roles and labels on the resource page. **Small screens:** drag must not trap vertical scrolling.
- **Anti-patterns:** auto-advance without pause; drag as the only control. **Guidance:** §7.

**WebGL accordion**
- **Purpose:** a disclosure with a visual surface. **Projects:** experimental, studios.
- **Interaction:** click to open; a hidden accessible list carries the content behind the visual. **Motion:** shader-driven; under reduced motion it snaps.
- **Complexity:** high; limited to a few items. **Anti-patterns:** the visual as the only copy of the content. **Guidance:** the parallel accessible layer in `accessibility.md` §11.

**Typewriter and text reveals**
- **Purpose:** text that arrives. **Interaction:** scroll into view (an observer). **Motion:** a fixed rate of characters per second.
- **Accessibility:** the full string must be available to assistive technology from the start. **Anti-patterns:** long passages typed; replays on every view. **Guidance:** §9 and `motion-craft.md` §6.

**Image distortion effects**
- **Purpose:** an image that reacts. **Interaction:** pointer. **Motion:** a shader at a capped frame rate; disabled under reduced motion.
- **Performance:** a WebGL context per image is expensive; pause off screen. **Anti-patterns:** on every image. **Guidance:** `creative-coding.md`.

**Media that scales on scroll**
- **Purpose:** a picture or film that grows into the screen. **Interaction:** scroll progress (scrubbed, pinned). **Motion:** scale from a frame to full bleed, set up per breakpoint.
- **Small screens and reduced motion:** a still image. **Anti-patterns:** scroll-jacking long sections. **Guidance:** §6 and `motion-craft.md` §10.

**Globe or sphere galleries**
- **Purpose:** a collection as a spatial object. **Projects:** culture, campaigns. **Interaction:** drag to rotate; a minimum number of items for the form to read.
- **Accessibility:** spin stops under reduced motion; a list alternative is needed. **Anti-patterns:** for a handful of items; as the only index. **Guidance:** §6.

**Password field with live rules**
- **Purpose:** a strong password without guesswork. **Interaction:** typing, a show and hide toggle. **Motion:** rules ticked as they are met; a segmented strength meter.
- **Accessibility:** a live region for the rules, `aria-pressed` on the toggle. The best documented resource for accessibility in the sample. **Guidance:** §8.

**Logo loaders**
- **Purpose:** a branded wait. **Motion:** a sequence of about three seconds.
- **Anti-patterns:** a loader without a wait to cover; on return visits. **Guidance:** §9 and `motion-direction.md` §9.

**Magnetic or follower cursors**
- **Purpose:** a pointer with character. **Interaction:** pointer movement, attraction to targets. **Motion:** interpolated position, layout continuity on targets.
- **Accessibility:** not mentioned on the resource page; the skill requires fine pointers only, the system cursor on text and inputs, and nothing under reduced motion. **Guidance:** §9.

**Collage focus cards**
- **Purpose:** one item leads while the others recede. **Interaction:** hover on desktop, tap on touch, documented as such. **Guidance:** §6.

## 4. Gaps observed

- Reduced-motion behaviour was stated on four of the thirteen sampled resource pages (the page transition, the WebGL accordion, the image effect and the globe gallery).
- Focus management after page transitions, and announcing the new page, are not described on the transition resource.
- Clean-up across page transitions (listeners and observers set up per view) is the builder's responsibility and is not described.

These gaps are where a site assembled from resources most often breaks, which is why the skill's interaction check repeats route changes and counts what the page attached ([motion-craft.md](../skills/form-and-force/references/motion-craft.md) §15–16).

## 5. What the skill took, and what it did not

| Took | Did not take |
|---|---|
| The two layers: a dependable behaviour under a visual layer made for the project | Any code, markup, attribute name, curve, timing or asset |
| The families, merged into five (`component-craft.md` §5–9) | Any resource's look or its signature effect |
| What makes each family's premium version premium, as questions | Webflow-specific structure, or a dependency on any library |
| The accessibility and lifecycle gaps, turned into requirements and checks | Member-only material, which was not read |
