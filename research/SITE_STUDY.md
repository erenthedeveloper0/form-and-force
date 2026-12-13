# Whole-site study, 2026-12

Twelve award-recognised sites studied as complete sites, not as first screens: what each does section by section, where it spends its idea, what it keeps conventional, and what would become derivative if copied. It complements the [reference corpus](REFERENCE_CORPUS.md), which studied 21 sites for their central idea, and feeds the craft curriculum (`references/craft-curriculum.md`), the bounded-distinctiveness rules (`direction.md` §3) and the second jury rubric (ledger [J2, J3, J7](RESEARCH_LEDGER.md)).

**Method.** Each site was captured on 2026-12-13 with `audit_page.mjs --viewports quick` (1440 by 900 and 390 by 844): the first screen, every screen in order (the flatplan), design facts, libraries, fonts and motion counts. The flatplans were read by eye. **Hover, drag, audio and second pages were not exercised,** so statements about them are marked *(inferred)*. The captures are screenshots of third-party sites and were kept locally; neither they nor the reports (which hold local paths) are published. The measured facts below are copied from the reports.

**What is not here.** No code, asset or copy was taken from any site. Sites are named because the lessons are about decisions their makers took, which are public; nothing in the skill names them, so no site becomes a template.

## Contents
1. Measured facts
2. Polpharma Biologics: pharmaceutical manufacturing
3. Fine Acts: social-impact creative studio
4. Casa Momo: holiday apartments
5. Monument: television production
6. Opportunity in America: foundation research report
7. Huxley: science-fiction story universe
8. 100 Years Without Monet: museum campaign
9. Where the instrument could not see
10. Lessons across the study

---

## 1. Measured facts

| Site | Kind | Screens at 1440 | Libraries detected | Fonts loaded | Notes |
|---|---|---|---|---|---|
| polpharmabiologics.com | Pharmaceutical B2B | 30 | GSAP, ScrollTrigger, three.js, Lenis, Barba, Webflow, Swiper | 2 families | 6 WebGL contexts at 1440 |
| fineacts.co | Studio, nonprofit | 12 | none detected | 1 family | One canvas, no WebGL |
| casamomo.at | Hospitality | 22 | Lenis, React, Framer | 3 families plus Inter | No canvas |
| monument.tv | Film and television | 19 | Lenis, Swiper | 3 families | One autoplaying video |
| opportunity.waltonfamilyfoundation.org | Research report | 44 | Lenis, React, Next.js | 3 families | 15 canvases, no WebGL |
| huxleysaga.com | Entertainment IP | 13 | three.js, Lenis, Vue | 2 families | 3 autoplaying videos |
| 100yearsmonet.com | Museum campaign | 20 (one held scene) | three.js | 2 families | A gate before the experience |
| ethiack.com | Security software | 21 | three.js, Lenis, Nuxt | 4 weights of one family | A consent wall covered the capture |
| continuance.ai | AI software | 1 (inner scroller) | three.js, React, Next.js | 2 families | 13 canvases |
| pda.archi | Architecture practice | 1 (inner scroller) | Lenis, Vue | 1 family | 5 videos |
| two26.studio | Studio | 1 (inner scroller) | GSAP, ScrollTrigger, Lenis, Webflow | 2 families | 7 autoplaying videos |
| kissbranding.co.uk | Branding studio | not captured | | | Refused automated access (HTTP 403) |

A smooth-scroll library was found on 8 of the 11 reachable sites, a 3D library on 5, and GSAP on 2. One of the most distinctive sites in the set, a studio site, loaded no detectable library at all.

## 2. Polpharma Biologics
- **URL and industry:** https://www.polpharmabiologics.com/ · contract development and manufacturing of biologic medicines (B2B).
- **What the whole site does:** a held WebGL opening of glass-like bubbles; one 3D object then travels with the reader through the sections; the services, the pipeline as a plain table, news, careers and contact follow as a corporate site's would.
- **Effective sections:** the pipeline table, left plain, reads as evidence because everything around it moves; the travelling object ties scenes together without decorating each.
- **Interaction and motion:** scroll-linked; the object's position is the continuity *(inferred from stills)*. Page transitions through a transition router.
- **Lessons:** distinctiveness spent in one recurring element; conventions kept where a buyer qualifies the company (navigation, services, pipeline, contact). The bounded-distinctiveness model in a regulated industry.
- **Do not copy:** glass bubbles and a floating 3D object are this company's material metaphor for biologics; on another subject they are decoration.

## 3. Fine Acts
- **URL and industry:** https://fineacts.co/ · a creative studio working for social impact.
- **What the whole site does:** each section has its own ground colour, eight changes in all, so the page reads as a sequence of posters; a work index as a list; a real number at display scale; a playful "spin the wheel" moment; a newsletter block in a candid voice; a giant wordmark in the footer.
- **Effective sections:** the list-form work index (fast to scan, no thumbnails grid); the colour changes spent at subject changes.
- **Interaction and motion:** restrained; the one playful control carries the studio's attitude *(inferred)*.
- **Lessons:** ground colour as structure rather than decoration; one playful moment, not many; conventional navigation (work, about, services, journal, contact).
- **Do not copy:** the colour-block rhythm belongs to a studio whose subject is campaigns; on a clinic it would read as noise.

## 4. Casa Momo
- **URL and industry:** https://www.casamomo.at/ · holiday apartments.
- **What the whole site does:** photography-led; an asymmetric grid of apartments, each with its facts beside it; a held scene where objects appear; the host's own statement; a persistent "book now".
- **Effective sections:** apartment entries that combine image and facts in one composition; the host's voice as proof.
- **Interaction and motion:** gentle arrivals; booking always one action away.
- **Lessons:** in hospitality the photograph leads and the route to booking is never hidden; a person's voice is stronger proof than a testimonial carousel.
- **Do not copy:** the terracotta palette and the wordmark are the house's own.

## 5. Monument
- **URL and industry:** https://monument.tv/ · a television production company.
- **What the whole site does:** condensed display type on red; real network logos; images revealed through diagonal masks; vertical type over landscapes; the calls to action (contact, pitch, casting) as giant full-width bars.
- **Effective sections:** the action bars, which make three routes unmissable; the logos, which are the networks the company has worked for.
- **Interaction and motion:** mask reveals on images; a carousel library for the work *(inferred)*.
- **Lessons:** a strong typographic voice carries a whole site; the routes a visitor came for become the boldest elements.
- **Do not copy:** diagonal masks and red are this company's broadcast vernacular.

## 6. Opportunity in America
- **URL and industry:** https://opportunity.waltonfamilyfoundation.org/ · a foundation's research report.
- **What the whole site does:** 44 screens of storytelling; statistics set over full-bleed nature photographs, each figure with its source; white rests between chapters; a collage opening; a share action per statistic.
- **Effective sections:** sourced numbers at display scale; rests that let the photographs breathe.
- **Interaction and motion:** decorative images follow the cursor in places *(seen as hidden images at rest; the probe now ignores them)*.
- **Lessons:** long-form works when it has peaks and rests and every number has a source.
- **Do not copy:** statistics over landscapes only work when the statistics exist and are about the place.

## 7. Huxley
- **URL and industry:** https://www.huxleysaga.com/ · a science-fiction graphic novel and story universe.
- **What the whole site does:** a giant wordmark over character art; chapters (the oracle, the hero, the story, the characters) each with cinematic art at full bleed; a roster strip of characters; a quote from a well-known director; release dates set as large numerals; follower and view counts; books as product cards with a buy action; a footer with the wordmark and a closing quote.
- **Effective sections:** release dates as typography; product cards plain enough to buy from.
- **Interaction and motion:** pictures drawn through a WebGL canvas over the page *(the probe once misread these as hidden images)*.
- **Lessons:** an entertainment site can be all atmosphere and still sell: the shop and the newsletter are conventional.
- **Do not copy:** the monospace-on-black science-fiction register is the genre's, and the commonest look for it.

## 8. 100 Years Without Monet
- **URL and industry:** https://100yearsmonet.com/ · a museum's anniversary campaign.
- **What the whole site does:** a held 3D garden scene with the title and an "Enter" control and a sound toggle; every screen of the flatplan is the same scene, because the experience begins after the gate.
- **Lessons:** a gate is legitimate when the experience needs sound and a moment of attention, and when it has a reason, a skip and a keyboard path; an audit sees only the gate, so such sites must be judged by hand.
- **Do not copy:** gates in front of content that needs none.

## 9. Where the instrument could not see

- **Inner scrollers.** Three sites scroll a container instead of the document, so the audit measured one screen. It now says so (`nested scroller`) instead of presenting a single screen as the page.
- **Consent walls.** One site's capture was covered by a consent dialog. The audit does not dismiss consent dialogs: clicking one would accept terms on someone's behalf.
- **Gates.** A held scene behind an "Enter" control shows only the gate.
- **Refusals.** One site refused automated access.

## 10. Lessons across the study

1. **Distinctiveness is spent, not spread.** Every site above has one or two places where the idea is at full strength, and keeps the rest conventional enough to use: navigation, the route to buy, book, contact or pitch, the evidence.
2. **The routes a visitor came for become bold, not hidden.** Booking, contact and pitching are the largest elements on two of the sites.
3. **Real proof beats decorated proof.** Real clients' logos, sourced numbers, a host's own words.
4. **Ground changes are cuts.** Colour or tone changes mark subject changes, and rests between dense chapters are designed.
5. **Technology follows the idea.** Most use a smooth-scroll library, a few use 3D, and a distinctive studio site uses neither.
6. **What a recording shows is not the whole site.** Inner scrollers, gates and consent walls hide most of a site from an automated look; the jury looks by hand where the instrument says it could not.
