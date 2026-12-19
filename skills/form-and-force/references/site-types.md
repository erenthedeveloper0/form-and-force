# Site types: what each kind of site owes its visitor

A casual brief ("make me a portfolio") names a kind of site, and the kind carries most of the brief: what visitors expect, what must be true, what the generic version looks like. `start.mjs` reads it from `scripts/sites.json`, which is the data behind this page. A playbook sets defaults and the twin; the subject and the repository override them. Nothing here is a layout to copy.

## Contents
1. How a brief becomes a site type
2. Portfolio
3. Studio and agency
4. Software product
5. Editorial
6. Commerce
7. Brand, product launch and campaign
8. Place and service
9. Experimental and immersive
10. Sample content, honestly

---

## 1. How a brief becomes a site type

The words of the brief decide, most specific first: "an architecture journal" is editorial, "a studio portfolio" is a studio, "a creative developer portfolio with WebGL" is a portfolio that has asked for a coded surface. Each type sets a default register (a casual portfolio means Expressive; a SaaS page Composed; documentation Quiet), which words in the brief move one step ("minimal", "calm" down; "bold", "immersive", "award-level" up). `start.mjs --site` and `--register` override both, and the plan says when the type was a guess.

Each type also names its **twin**: the page any capable agent produces for it. Some are measured (the portfolio twin below came out of two independent runs on the same one-line brief); the rest are the category's stock pages. The twin is the benchmark to beat, and the jury's twin test (jury.md §5) compares against it.

## 2. Portfolio

**Visitors expect** the work from the first screen, each project's what, for whom and the role, and a way to get in touch that is not a form.
**Proof** is projects, clients, roles and results. None may be invented.
**The twin:** name and role as a big left-aligned headline; a numbered list or two-column grid of four projects; an about paragraph; an email link; a light serif with one italic accent word; cream ground and a terracotta accent; no images.
**Where the distinction comes from:** the discipline's own artefacts and measures (a type designer's specimens, an architect's sections and site plans, a developer's running code, a photographer's contact sheets), and how the index of work is organised: by year, by material, by scale, by question. The index is the portfolio's main component; give it a real interaction (`flip-index`, `hover-preview`) and a real case-study entry.
**Common failure:** the work hidden behind an "about me" first screen; four identical cards; a tagline about passion.

## 3. Studio and agency

**Visitors expect** a point of view in the first screen, work before services, and what they do for whom stated once, plainly.
**Proof** is clients, case studies, awards and team. Without them: sample cases labelled as such, capabilities as verbs, no logo wall.
**The twin:** a huge statement headline, a reel or image grid, three columns of services, a logo wall, a contact block; a wide grotesk in capitals; black and white with one neon accent; marquee, magnetic buttons, a custom cursor.
**Where the distinction comes from:** how the studio works (its process, materials, the questions it asks) shown rather than claimed, and scale: one project given a whole screen, not twelve thumbnails.

## 4. Software product

**Visitors expect** what it does in one sentence with the product itself on the first screen, a start in under a minute (install, sign up, docs) and pricing or a next step.
**Proof** is logos, testimonials, usage numbers and benchmarks; none invented. Show the product working instead: real interface built in HTML at real size, a code sample that runs, a diagram drawn in SVG.
**The twin:** centred headline and two buttons over a floating dashboard screenshot, a logo row, three feature cards, testimonials, three pricing tiers; Inter or Geist; near-black with a violet-to-blue glow.
**Where the distinction comes from:** the product's own mechanism (what happens to a request, a file, a deploy) told as a procedure (`pinned-steps`, `draw-line`), and the interface treated as the image.

## 5. Editorial

**Visitors expect** reading first (measure, size and contrast for long text), a findable index of pieces, bylines and dates.
**Proof** is the articles, writers and dates; samples are labelled, with real structure (dek, byline, date).
**The twin:** a serif masthead, a hero image with an overlaid headline, a three-column grid of article cards; Playfair over a system sans.
**Where the distinction comes from:** the subject's own documents (an architecture journal's plans and sections, a food magazine's recipes as procedures) and a type system that is the publication's voice. Licensed photographs of the subject's material, credited in captions, are the honest image source without a photo desk ([imagery-sourcing.md](imagery-sourcing.md)).

## 6. Commerce

**Visitors expect** price, options and a buy action at once, large zoomable product images, delivery and returns stated.
**Proof** is products, prices, reviews and ratings. Reviews and ratings are never invented; sample products are labelled.
**The twin:** a sale banner, a four-column grid with hover zoom, a newsletter band; product cut-outs on grey.
**Where the distinction comes from:** the product up close (material, making, use) and an index that helps choosing (`flip-index` with real filters).

## 7. Brand, product launch and campaign

**Visitors expect** what it is for felt before it is read; the things (products, dates, tickets) findable; a next step.
**Proof** is history, founders, specs, speakers and press; none invented, specs labelled as samples.
**The twins:** full-screen video with a centred slogan and alternating rows (brand); a render rotating on black with feature icons (product); a countdown and speaker cards (campaign).
**Where the distinction comes from:** one idea carried through every screen (the narrative card), type at scale, and a single moment worth filming (`zoom-through`, `type-weight`) rather than effects everywhere.

## 8. Place and service

**Visitors expect** hours, address and booking in one tap, the menu or offer as text, credentials and prices.
**Proof** is menu items, prices, hours, reviews and credentials; none invented.
**The twin:** a full-bleed photograph with the name centred, an about split, a menu in cards, a reservation form, a map.
**Where the distinction comes from:** the place's own material and plan (a drawn floor plan, the street, the ingredients), and making the practical information beautiful instead of hiding it in the footer.

## 9. Experimental and immersive

**Visitors expect** it to load fast enough to be seen, a way to skip or pause, and a plainer form without WebGL.
**The twin:** a full-screen particle sphere behind a centred title, and more of the same on scroll.
**Where the distinction comes from:** a rule from the subject that the code obeys (creative-coding.md §3); one world, explored, not a sequence of demos. Every effect has a still fallback and a reason.

## 10. Sample content, honestly

When nothing real was supplied, the page is built for real content that does not exist yet:

- Every project, case, product, article or person is a **labelled sample** ("Sample project", "Replace with your work") with the structure the real one needs: title, role, year, medium, outcome slot.
- No invented clients, logos, testimonials, numbers, awards or history. A metric slot says what goes there.
- Images for samples are generated stills (`assets.mjs art`) or licensed photographs of the discipline's material, credited, never captioned as the owner's work. No identifiable people.
- The report lists every sample so the owner knows what to replace.
