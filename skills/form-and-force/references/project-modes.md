# Project modes

Different kinds of project need different priorities, a different key frame and a different idea of excellent. Pick the mode or modes that match and let them set the usual register, the budgets and what to verify. A mixed project (a marketing site with an application behind it) uses each mode on its own routes.

## Contents
1. Mode selector
2. Brand and marketing site
3. Campaign, microsite and launch
4. Studio, agency and portfolio
5. Luxury and premium brand
6. E-commerce and product storytelling
7. SaaS marketing site
8. SaaS and web application
9. Dashboard, admin and data-heavy interface
10. Editorial, publication and long-form story
11. Experimental, immersive and generative
12. Design system and component library
13. Redesign or audit of an existing product
14. Restrained business and service sites
15. Prototype and exploration
16. Documentation and developer reference
17. Budgets at a glance
18. A design that arrives as a picture

---

## 1. Mode selector

| Signal in the request or the repository | Mode | Usual register |
|---|---|---|
| "homepage", "brand", "rebrand", a company site | Brand and marketing | Composed to Expressive |
| A time-boxed launch, event, single-purpose microsite | Campaign | Expressive to Radical |
| Studio, agency, freelancer, personal site, "show my work" | Studio and portfolio | Expressive to Radical |
| Fashion, fragrance, jewellery, hospitality, high-end objects | Luxury | Expressive |
| Products, cart, checkout, catalogue, configurator | E-commerce | Expressive on story routes, Quiet on transactional ones |
| Pricing, features, a sign-up funnel for software | SaaS marketing | Composed |
| A logged-in product, settings, onboarding, workflows | SaaS application | Quiet to Composed |
| Tables, charts, filters, monitoring, admin | Dashboard and data | Quiet |
| Articles, essays, reports, long-form, "scrollytelling" | Editorial | Composed to Expressive |
| "Immersive", "WebGL", "3D", "generative", "experimental" | Experimental | Radical |
| Tokens, components, "design system", "UI kit" | Design system | Quiet to Composed |
| An existing site or app to improve | Redesign, plus the underlying mode | The underlying mode's |
| A local firm, clinic, trade, public body, "simple and clear" | Restrained business | Quiet to Composed |
| "Explore", "prototype", "concepts" | Prototype | Any |
| A screenshot, a mock-up or a generated image of a page to build | The mode of what it shows, and §18 | The picture's |
| Docs, API reference, guides, a changelog, a developer portal | Documentation | Quiet to Composed |

The register in the table is where to start. The brief decides ([direction.md](direction.md) §3). Each mode's id for `route.mjs --mode` and for the uniqueness gate is in `scripts/routes.json`; `route.mjs modes` lists them.

## 2. Brand and marketing site
- **Excellent means** a visitor understands what this is, why it is different and what to do next, said in a way only this organisation could say it.
- **Key frame:** the first screen.
- **Priorities:** the position, then the hierarchy of content, proof, the path to action, craft.
- **Structure:** from the visitor's questions (what is it, is it for me, can I trust it, what does it cost, what now), in the order they are really asked.
- **Motion layers:** feedback, continuity, one composed arrival, one signature moment.
- **The twin:** a centred hero, a logo strip, three feature cards, testimonials, a closing call to action.
- **Keep convention:** findable navigation, a visible primary action, contact, a legal footer.
- **Verify:** the twin test with a competitor's name; a five-second recall of the offer; LCP on a phone.

## 3. Campaign, microsite and launch
- **Excellent means** one memorable idea carried all the way through, fast enough to share on a phone.
- **Key frame:** the moment the idea is first understood. It may not be the first screen.
- **Priorities:** the signature moment, shareability (preview images, deep links), load speed, a plan for the site's end of life.
- **Motion layers:** all five may be used, with a strict budget on phones and a reduced-motion version that still tells the story.
- **Gates** need a reason, a skip and keyboard access.
- **Lifespan:** campaign sites decay. Plan a static archive and a sunset date.
- **The twin:** a dark page, a large object rotating, a word-by-word statement.
- **Keep convention:** a way to skip or leave the experience; the facts of the campaign (what, when, where, how to take part) reachable without playing it.
- **Verify:** time to meaningful content on a mid-range phone; share previews; sound muted by default.

## 4. Studio, agency and portfolio
- **Excellent means** the work is the hero, and the site itself shows how this studio thinks.
- **Key frame:** the index of work, or the first screen if the studio leads with a position.
- **Priorities:** depth in each case (problem, approach, outcome), curation, moving between projects, contact.
- **Signature:** one authored mechanic that proves the studio's own craft. A borrowed format proves someone else's.
- **The twin:** a minimal white grid of thumbnails with video on hover; or a dark page with an "Enter" gate and a custom cursor.
- **Keep convention:** a fast, complete index; a direct link to every project; readable text.
- **A voice is not a costume.** A studio with an editorial or architectural voice is still a studio: work, services, people and contact must read as what they are. Spend the device on the index and the cases, not on renaming the navigation.
- **Verify:** can someone on a phone reach a relevant case in two actions? Does each case state its outcome?

## 5. Luxury and premium brand
- **Excellent means** desire built from specifics: the object, the material, the hand that made it, the place. Confidence shows in what is left out.
- **Key frame:** the object or the world at its most exact.
- **Priorities:** photography and its direction, typography with a voice, pacing with real rests, exactness at every edge.
- **Premium is not a palette.** Cream grounds, a thin serif and slow fades are one convention among many, and the most copied. Take colour, type and tempo from this house: its materials, its archive, its place, its temperament. A house can be loud, cold, playful, severe or strange and still be luxury.
- **Motion layers:** feedback and continuity that are immaculate; arrivals with the house's own tempo; at most one signature moment.
- **The twin:** a full-bleed photograph, a centred serif wordmark, "Discover the collection".
- **Keep convention:** the route to a product and to purchase is never obscured; prices and availability are honest.
- **Verify:** the cold read names an attitude specific to this house; the phone composition is directed, not stacked.

## 6. E-commerce and product storytelling
- **Excellent means** the product is unmistakable and buying it is effortless.
- **Split the experience.** Story routes (launch, collection, editorial) may be Expressive. Transactional routes (listing filters, the buy box, cart, checkout, account) are Quiet: conventional, fast and robust.
- **Key frame:** the product detail page's first screen, and one story scene.
- **Product page essentials:** price, variants, stock, delivery and returns, size help, real imagery at full fidelity, a persistent add-to-cart on phones, reviews only if real.
- **The twin:** a hero carousel, a grid of identical cards, a hover-only second image.
- **Never:** fake scarcity, invented reviews, key images hidden in a carousel.
- **Keep convention:** the cart in its usual corner, product photography at full fidelity, prices and variants where shoppers look for them, the checkout as plain as a form can be.
- **Verify:** add-to-cart and checkout end to end (a bounded mock if there is no back end), error and out-of-stock states, input delay on variant switching.

## 7. SaaS marketing site
- **Excellent means** the product's real mechanism is shown with real interface, and the buyer can qualify themselves.
- **Key frame:** the first screen with the product doing its job.
- **Proof:** named customers with permission, specific outcomes with sources, security and compliance facts.
- **Pricing:** compared by the job to be done; honest limits; an enterprise route; questions taken from real objections.
- **The twin:** a headline over a gradient, a screenshot in a browser frame, three feature cards with icons, "trusted by" logos, a pricing table.
- **AI products and developer tools** have a twin of their own: a dark page, a glowing gradient or orb, a chat or terminal mock that shows no real output, "powered by AI" badges. Their real material is the output itself (a diff, a query and its result, a generated artefact with its input), and showing it at commanding scale is usually the device.
- **Keep convention:** navigation with product, pricing and sign-in; a visible primary action on every screen; security, pricing and contact one step away.
- **Verify:** the twin test with a direct competitor's name; every number traced to a source; the uniqueness gate (`uniqueness.mjs`) against the centred and split-hero landing pages.

## 8. SaaS and web application
- **Excellent means** the person reaches value quickly and every state is handled. Delight lives in feedback and flow.
- **Key frame:** the main working screen at real density, with real or labelled sample data.
- **Priorities:** information architecture, task flows, states (empty, loading, error, partial, permission), keyboard efficiency, consistency, character in small moments.
- **Motion layers:** feedback and continuity only. Nothing triggered from the keyboard animates. 80 to 250 ms.
- **The device** usually lives in the interaction model, the shape of the data and the typography of numbers and labels.
- **The twin:** the component library's demo: a sidebar, a top bar, cards with soft shadows.
- **Keep convention:** the platform's own controls and shortcuts, standard form behaviour, undo where a mistake costs work. People learn the product, not a metaphor.
- **Verify:** state inventories complete; tasks completed by keyboard alone; a second screen that is consistent with the first; input delay under realistic data sizes.

## 9. Dashboard, admin and data-heavy interface
- **Excellent means** the right number is findable, trustworthy and actionable, at a glance and on drilling down.
- **Key frame:** the screen an operator looks at most, with realistic data including the awkward cases.
- **Priorities:** relationships and comparisons in the data; labels and units; visible time context; filters that filter; geometry that stays still while data loads.
- **Motion layers:** feedback, and continuity that preserves object constancy (bars that change length, rows that reorder). No arrival animation on every load.
- **Charts** are chosen by task (compare, trend, distribution, composition, relationship), labelled directly, encoded redundantly, with a table alternative.
- **The twin:** a row of metric cards with sparklines, neon charts on black, a "live" pulse.
- **Keep convention:** charts that read as charts, tables that sort and filter as tables do, units and time ranges always visible.
- **Verify:** realistic volumes (thousands of rows, virtualised); empty and error panels; keyboard movement through grids; number formatting and locale.

## 10. Editorial, publication and long-form story
- **Excellent means** reading is a pleasure, the argument is clear and the visuals carry evidence.
- **Key frame:** the opening spread, and one screen of plain reading text. Both must be good.
- **Priorities:** measure, leading and hierarchy; pacing; visuals in step with the text; navigation inside long pieces; shareable deep links.
- **Scroll stories:** text leads and graphics follow. Every step is reachable by keyboard and by link. A static version tells the same story.
- **Motion layers:** narrative inside the story's graphics; almost nothing in the reading chrome.
- **The twin:** a parallax hero photograph, paragraphs that fade up, a drop cap.
- **Keep convention:** a headline, a byline and a date; reading text in one column at a comfortable measure; links that look like links.
- **Verify:** a measure of 45 to 75 characters; reading one-handed on a phone; the reduced-motion story intact; an acceptable reader or print view.

## 11. Experimental, immersive and generative
- **Excellent means** a world with its own rules that people understand within seconds, built with production discipline.
- **Key frame:** the first five seconds: orientation and the first action.
- **Priorities:** the idea, the first five seconds, the mechanic, performance on target devices, a parallel accessible layer with the same content, a reduced-motion version.
- **Engineering:** device tiers and quality scaling; loops paused when hidden; resources disposed; sound opt-in; a poster frame; a no-WebGL fallback ([creative-coding.md](creative-coding.md)).
- **The twin:** particles that form a logo; an exploded product render; a neon grid; a blob that follows the pointer.
- **Keep convention:** an escape hatch: a plain route to the same content, and controls that say what they do.
- **Verify:** in a headed browser and on a real mid-range phone (headless GPUs stall); stable memory across navigation; frame time; the fallback path.

## 12. Design system and component library
- **Excellent means** the system makes the right thing easy and allows character without forking.
- **Key frame:** a specimen page that uses the system to document itself.
- **Priorities:** token architecture (primitive, role, component); accessible primitives with documented states; composition patterns; generated motion tokens; theming; documentation that demonstrates.
- **The twin:** renamed library defaults, one radius and one shadow, pages of static swatches.
- **Keep convention:** platform semantics for every primitive (a button is a button), documented states, names a developer would guess.
- **Verify:** every component in every state; keyboard support; right-to-left and long text; dark mode; reduced motion; a visual regression baseline.

## 13. Redesign or audit of an existing product
- **Excellent means** measurable improvement that respects what works. Never wipe out working architecture, addresses or content.
- **Process:**
  1. Baseline: `inspect_repo.mjs`, `slop_scan.mjs` and `audit_page.mjs` on the current site. Keep the evidence.
  2. Diagnose with the five failure classes ([floor.md](floor.md) §4) and a cold read of the current first screen ([jury.md](jury.md) §4).
  3. Separate floor fixes (do them now) from changes of direction (need the hand).
  4. Mine the existing equity. Owned marks, colours and typefaces are binding.
  5. Put the current page on the sketch board beside the new frames.
  6. Migrate in steps.
- **If the user asked only for an audit or for fixes,** do that. Report direction-level findings as findings; do not redesign uninvited.
- **Keep:** addresses or redirects, search metadata, analytics events, content models, accessible behaviour that already works.
- **Verify:** before and after boards, before and after facts, no lost routes, no regressions in existing tests.

## 14. Restrained business and service sites
- **Excellent means** a person finds what they need at once and leaves trusting the organisation.
- **Key frame:** the first screen with the three things people actually come for.
- **Restraint is the brief, and it is not the same as blandness.** The Quiet register asks for one conviction held without exception: a typographic rule, a way of ordering, a tone of plain speech, an exact fact where others have a slogan.
- **Priorities:** the task (hours, prices, contact, booking, eligibility); plain language; speed; accessibility well beyond the minimum.
- **Do not** add an effect, a concept or a scroll sequence to make it more impressive. Overwrought is a failure here.
- **The twin:** a stock photograph, "Welcome to", three service cards, a contact form.
- **Keep convention:** opening hours, prices, address and contact where people look first; a phone number that dials; plain navigation labels.
- **Verify:** the main task completed on a phone in under a minute; the page readable at 200% zoom; nothing invented.

## 15. Prototype and exploration
- **Excellent means** a design question answered quickly and honestly.
- **Rules:** label it as a prototype; mark sample data; build only the paths that answer the question; record the question and the answer.
- **Allowed:** stubbed back ends behind an explicit demo label. **Not allowed:** passing a prototype off as finished, or leaving placeholder media in anything shipped.

## 16. Documentation and developer reference
- **Excellent means** a reader finds the answer, trusts it and gets back to work, and the second visit is faster than the first.
- **Key frame:** a reference page at real length, with navigation, a code sample and a table.
- **Priorities:** search and orientation (where am I, what is next to this); exact language; code that can be copied and runs; versions stated; speed.
- **Structure:** from the reader's tasks (start, look up, fix, upgrade), not from the organisation's chart. Every page answers one question.
- **Motion layers:** feedback and continuity only.
- **The twin:** a three-column template with a left tree, a right "on this page" rail, a hero with a search box and four cards linking to sections.
- **Keep convention:** the left navigation, search, anchors on every heading, a visible version, the edit link.
- **Verify:** a reader reaches a named answer from the home page in three actions; headings anchor; code samples copy; the page reads at 200% zoom.

## 17. Budgets at a glance

Starting points. Adjust to the direction and the audience and record the chosen budget.

| Mode | Usual register | Motion layers | Signature moments | JavaScript, compressed, first route | LCP target, p75 on phones | Density |
|---|---|---|---|---|---|---|
| Brand and marketing | Composed–Expressive | feedback, continuity, arrival, signature | 1 | ≤ 200 KB | ≤ 2.5 s | medium |
| Campaign | Expressive–Radical | all | 1–2 | ≤ 350 KB plus lazy 3D | ≤ 2.5 s to a meaningful frame | sparse |
| Studio and portfolio | Expressive–Radical | all | 1 | ≤ 250 KB plus lazy media | ≤ 2.5 s | sparse to medium |
| Luxury | Expressive | feedback, continuity, arrival, signature | 0–1 | ≤ 200 KB | ≤ 2.5 s | sparse |
| E-commerce, story routes | Expressive | all | 1–2 | ≤ 250 KB | ≤ 2.5 s | medium |
| E-commerce, transactional | Quiet | feedback, continuity | 0 | ≤ 170 KB | ≤ 2.0 s | medium |
| SaaS marketing | Composed | feedback, continuity, arrival, signature | 1 | ≤ 200 KB | ≤ 2.5 s | medium |
| SaaS application | Quiet–Composed | feedback, continuity | 0–1 in onboarding | split by route | INP ≤ 200 ms | set by the user |
| Dashboard and data | Quiet | feedback, continuity | 0 | split by route, virtualised | INP ≤ 200 ms, CLS ≤ 0.05 | dense |
| Editorial | Composed–Expressive | narrative in graphics | 1 per story | ≤ 200 KB plus per graphic | ≤ 2.5 s | reading first |
| Experimental | Radical | all | the mechanic | lazy, after a poster | poster ≤ 2.5 s | sparse |
| Restrained business | Quiet–Composed | feedback, continuity | 0 | ≤ 120 KB | ≤ 2.0 s | medium |
| Design system | Quiet–Composed | tokens only | n/a | per component | n/a | n/a |
| Documentation | Quiet–Composed | feedback, continuity | 0 | ≤ 120 KB | ≤ 2.0 s | reading first |

## 18. A design that arrives as a picture

A screenshot of the owner's design, a mock-up, or an image somebody generated: "build this". The picture is then the direction, and no frames are dealt against it. If it shows another company's page, take the reason they like it and not the page.

1. **Read it at the size of its details.** One picture for each section, large enough that its smallest words can be read. If one tall image holds the whole page, ask for the sections or for the file; enlarging a crop invents what was never drawn. Where you make reference images yourself, make a new one for each section and do not cut them out of a big one.
2. **Measure before writing.** On a grid over the picture: the margins as shares of the width, the column lines that words start on, the size of the largest type against the body, line heights, the gaps between sections, radii, line weights, where the mass stands. Write these down as numbers; "airy, bold, warm" builds another page.
3. **Take the colours from the pixels**, then name their jobs: ground, ink, accent, line. Check the contrast; a picture never did.
4. **Name the typeface, or its nearest licensed relative**, and say which it is. Compare one word at the same size, laid over the picture.
5. **Say what the picture cannot tell**, and decide it: the phone, hover and focus, long names, empty and error states, what moves, what is a link. These go into the plan as decisions, not as gaps.
6. **Question what is only a picture's habit:** invented figures and names, words nobody can read, text on busy ground, six styles of card, a device that shows nothing. Keep the composition and replace these with what is true.
7. **Build, photograph at the same width, and lay the two side by side** (`contact_sheet.mjs`). Correct the largest difference first: usually the scale of the type, then the gaps, then the crop. Three rounds are normal.
8. The floor and the jury hold as they do for any page. Where the design itself fails one (contrast, a target too small), change the least that passes, and say so.
