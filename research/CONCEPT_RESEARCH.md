# How strong sites turn one brand fact into one idea

**Evidence.** Pages rendered on 2026-12-19 in headless Brave (1280×800; some also at 390×844 or with reduced motion), makers' case studies, Awwwards pages and the repository's captures. Timings come from one lab load each, so they are approximate. Technology is marked **O** observed, **R** reported by the makers, **I** inferred.

**Finding.** In the strongest examples one checkable fact decides three things at once: what the visitor sees first, what moves and why, and what returns later. The technology serves it. Six of the examples (ERA, ATMOS, Don't Board Me, DKTON, Ribbit, Casa Momo) showed no WebGL at all.

## Examples

### Brand or type is the hero

**1. Grids, season 03.** Obys. Awwwards Site of the Month (SOTM), Nov 2026. https://grids03.obys.agency/
- **Fact:** what it teaches (grid systems). **Idea:** the word GRIDS is itself a grid that re-divides.
- **Beats:** 1.0 s, block letters rise from the bottom edge. 1.8–3.5 s, they stretch to full screen as rows and columns change proportion. 4.5 s, they compress into a header bar. 6 s, the lecture index rules itself in.
- **Carries:** the wordmark turns into a vertical strip at the left edge. Mid-page, the page builds its own "4-column grid", "10 px gutter", "20 px margin". **Quiet:** a plain index, black and white photographs, much white.
- **Tech:** GSAP, ScrollTrigger, Lenis, one WebGL2 context (O). **Mobile:** only the moving wordmark and "Sorry, this experience is designed for desktop". **Reduced motion:** the entrance still played.
- **Not generic:** an agent draws grid lines behind a headline; here the letters obey the grid.

**2. Loopsii.** Design Oleksandr Burdin, development Stas Bondar. Codrops, 28 Nov 2026. https://loopsii.com/
- **Fact:** the name; a freelance project repeats one loop, and the logo's two Os are loops (R). **Idea:** one loop leaves the logo and runs the page.
- **Beats:** 1–6 s, the mark draws in a square on lime with a counter. 7.5 s, the square is now a tile in the hero mosaic, the loop a coral circle. On scroll that circle leaves the grid and becomes the centre of eight orbiting project steps.
- **Quiet:** a dark, blurred portrait for the problem; ordinary feature cards.
- **Tech:** WebGL2, WebGPU and Lenis (O); GSAP, OGL, Lottie, Astro (R). **Mobile:** same sequence, smaller mosaic. **Reduced motion:** a shorter loader and still tiles, but our capture then stuck with text half revealed (one run, unverified).
- **Not generic:** the loop is the customer's week, not a decorative ring.

**3. DKTON (Dominik Kostolnik, film sound).** Barry Baris Dogan. Codrops, 12 Nov 2026. https://dkton.at
- **Fact:** the trade, heard before it is read. **Idea:** every section is a piece of studio equipment.
- **Beats:** the name stands over seven dim bars; on "Enter" the copy blurs away, the bars reach full strength, the nav drops at 0.7 s and the headline reveals at 0.82 s (R).
- **Carries:** services are channel faders, the same bars widen into the showreel, projects are set as credit rolls. **Quiet:** the bars drift when nothing plays; a plain black text passage.
- **Tech:** GSAP, Lenis, Webflow, 2D canvas, no WebGL context (O); Howler, Web Audio (R). **Mobile:** scrolling plays the headline (R). **Reduced motion:** shortened intro, heavy effects off (R).
- **Not generic:** an agent adds a waveform; here the equipment is the layout.

**4. Ribbit.** Frederik Hansen. Awwwards case study, Feb 2026. https://ribbit.dk/
- **Fact:** five founders, one value (curiosity), and rivals who all use blank white sites (R). **Idea:** five characters live in the site and physically move it.
- **Beats:** 1.2–2 s "Howdy we are"; 3 s the logo opens its eyes as characters lean in from the edges; 4.5 s a white shape opens into the page; 6 s a character holds the showreel. They then push the headline words in.
- **Quiet:** dark project rows, a plain services list. The footer holds five empty burrows.
- **Tech:** GSAP, video, no canvas (O). **Mobile, reduced motion:** not observed.
- **Not generic:** it risks upstaging the work, which rivals will not.

**5. Lando Norris.** OFF+BRAND. Site of the Year (SOTY) 2025. https://landonorris.com/ *(from the repository's capture)*
- **Fact:** his livery colour, race number and signature. **Idea:** the driver signs his own page.
- **Beats:** on lime, a "4" filled with his portrait; on scroll, the signature is drawn across his face (timings not recorded).
- **Quiet:** long type-only statements. **Tech:** canvases (O); 3D helmet (I). **Mobile:** stayed on the loader ~10 s. **Reduced motion:** a still portrait at once, which is a good model.
- **Not generic:** lime on black is slop without the livery.

**6. Don't Board Me (pet sitting).** The First The Last. Site of the Day (SOTD) Mar 2024; SOTY 2024 (Users' Choice). https://dontboardme.com
- **Fact:** what a walker does: throw a ball, hold a lead; the promise "a tired dog is a happy dog". **Idea:** play with the dog to get in.
- **Beats:** "Bounce a ball to get to the site". One click: the ball centres, then opens into a hairy dog with a lead in its mouth, within about 3.5 s.
- **Carries:** the lead runs down into the next section; the ball is the step marker; section grounds are giant balls. **Quiet:** four plain process cards; "Book now" stays in reach.
- **Tech:** illustration, Nuxt, no WebGL context (O). **Mobile:** a plain percentage loader instead of the gate. **Reduced motion:** not observed.
- **Not generic:** an agent shows stock puppies and three service cards.

### Product is the hero

**7. Oryzo AI.** Lusion. SOTM Apr 2026. https://oryzo.ai
- **Fact:** a cork coaster, and the studio's wish to prove it can sell anything. **Idea:** an AI-launch film for a coaster, played straight.
- **Beats:** 1.5–5 s, vector construction lines draw two circles on flat green. By 8 s the circles have become the cork, and the green was the cutting mat it lies on. Scroll: "Isn't just a coaster", a hand lifts it, "Powered by AI".
- **Quiet:** one object on brown, few words. **Tech:** WebGL2, video (O). **Mobile:** 3D kept at full width (repository). **Reduced motion:** no handling found (repository).
- **Not generic:** the loader's background turns out to be a real object in the hero.

**8. ATMOS Lamp.** Obys for AYOCIN. SOTD 3 Dec 2024. https://ayocin.com/
- **Fact:** function: it brings daylight and clean air indoors. **Idea:** daylight reaches the page before the lamp does.
- **Beats:** 0–1.2 s, a blank warm wall. 2 s, leaf shadows fall on it with the wordmark. 4.5 s, the lamp stands unlit in front of its name. 6 s, it switches on. Scroll goes to the forest it stands for.
- **Quiet:** few words over slow footage. **Tech:** video, GSAP, Lenis, no canvas (O). **Mobile:** not observed. **Reduced motion:** at 4.5 s the composition was already complete and lit.
- **Not generic:** the product is demonstrated, not spun.

**9. Agrumea Farm.** Studio K95. SOTD 5 Nov 2026. https://www.agrumeafarm.it/en
- **Fact:** process: "we grow and preserve" Sicilian fruit. **Idea:** the harvest falls in and fills the screen as it would a jar.
- **Beats:** 1.2 s, 42% and the first orange; 2 s, cut-paper fruit piles up; 3 s, orange rises over it; 4.5 s, a fruit-shaped turntable carries the sentence; 6 s, the jars arrive. Scroll turns the jars.
- **Quiet:** one sentence, large empty cream. Later pages not observed. **Tech:** three.js, GSAP, Lenis, Nuxt (O). **Mobile:** not observed. **Reduced motion:** a designed alternative, a wreath of fruit round the percentage.
- **Not generic:** the loader is the recipe.

**10. Floema (urban furniture).** Bürocratik. SOTM May 2026. https://www.floema.com/en *(partly from the repository's capture)*
- **Fact:** roots in signage and CNC cutting, which cannot make a sharp inner corner (R). **Idea:** the brand is shaped by the machine: an F that points like a sign, letters with rounded ink traps.
- **Beats:** products float small on pale ground, then a street photograph takes the full screen.
- **Carries:** one studio light on 230+ 3D products; the F ages with the seasons (R). **Quiet:** specifications and catalogue.
- **Tech:** three.js (R). **Mobile:** a consent dialog covered it. **Reduced motion:** running animations cut from 3 to 1.
- **Not generic:** the typeface is chosen by a manufacturing limit.

**11. GQ & AP, The Extraordinary Lab.** Immersive Garden. SOTM Mar 2026. https://www.gq.com/sponsored/story/the-extraordinary-lab
- **Fact:** a recorded conversation about one watch, the RD#5. **Idea:** the site is a playback track; you scrub a conversation, and the camera, light and captions follow (R).
- **Beats:** the two logos part and a progress line grows between them (6–11 s), then a sound prompt, then the first caption.
- **Quiet:** a black screen with one line of speech. **Tech:** WebGL, Nuxt (O); Theatre.js (R). **Mobile:** built for older iPhones (R). **Reduced motion:** not observed.
- **Not generic:** the team moved past a podcast interface and separate chapters (R).

### One image leads

**12. ERA Residence, Estepona.** The First The Last. SOTD 31 Aug 2026, SOTM. https://www.era-residence.com/
- **Fact:** the promise, "a place to return to". **Idea:** arrive through an arch, again and again.
- **Beats:** 3.5–4.5 s, the name sets letter by letter on wine red with "Costa / Del Sol" either side; about 11 s, an arch opens in the red onto the pool; it widens until the picture is the page and the name returns larger in the sky.
- **Carries:** the next section rises as an arch with its title on the curve; ERA itself says "by day / by night"; bougainvillea edges later pages. **Quiet:** sky blue or cream with one statement.
- **Tech:** GSAP, ScrollTrigger, Lenis, Webflow, no canvas (O). **Mobile:** arch recut tall and narrow, same idea. **Reduced motion:** no change.
- **Not generic:** an agent lays a headline over a pool render. (Vide Infra's era.estate is a different ERA.)

**13. Casa Momo (holiday apartments).** Repository site study, re-rendered. https://www.casamomo.at/
- **Fact:** people arrive here, and one host meets them. **Idea:** the name makes room for an arrival.
- **Beats:** 1.5 s, CASA MOMO sets together; 3 s, the words slide apart; 5 s, they stand in opposite corners of a photograph of a couple walking in with suitcases.
- **Carries:** rooms with facts beside them, then "Hi, I'm Moritz". **Quiet:** dark ground, small captions, booking always present.
- **Tech:** Framer, Lenis, no canvas (repository). **Mobile, reduced motion:** not observed.
- **Not generic:** the picture is a moment, not a room.

### Worlds

**14. Why Zero.** Sindhur Dutta + Zero. SOTM Sep 2026. https://why.zero.university/
- **Fact:** the name. **Idea:** starting from zero, counted and drawn.
- **Beats:** the loader counts *down* (99 at 1 s, 66 at 3 s), foam clears to an island, the word "zero" washes in (5 s), then "draw a zero" (8 s). Drawing it flashes white and starts the argument: "You believed / college would land you / a job".
- **Carries:** stages numbered −100 to 0; one green hand acts in several scenes. **Quiet:** white screens with three words.
- **Tech:** WebGL2 (O). **Mobile:** same gate (repository). **Reduced motion:** not observed.
- **Not generic:** even the percentage is the name.

**15. Messenger.** abeto. Listed SOTY 2025. https://messenger.abeto.co
- **Fact:** the job, delivering messages, plus a real journey in Asia (R). **Idea:** a planet small enough to walk round while delivering its post.
- **Beats:** an envelope loads (3 s), a tiny planet swells (6 s), the title stands on it as city blocks (10 s).
- **Quiet:** no arrows, no threat, ten players a room (R). **Tech:** WebGL2 (O); Three.js (R). **Mobile:** one finger (R). **Reduced motion:** not observed.
- **Not generic:** the simplest plot was chosen last, over science fiction (R).

**16. Brice Deguigne '26.** Codrops, 25 Nov 2026. https://www.bricelab.dev/
- **Fact:** his skill, real-time 3D. **Idea:** the room is computed in front of you.
- **Beats:** hold to enter; a wave draws the room as line work; lit surfaces follow (R, and seen). Particles form each project; the wave replays on each change.
- **Quiet:** the uncomputed chamber. **Tech:** WebGPU (O); Three.js TSL, baked light (R). **Mobile:** fewer particles, frozen reflection (R). **Reduced motion:** query present in scripts, effect not observed.
- **Not generic:** the loading state is kept as a permanent state of the place.

**17. Shopify Editions Spring '26.** Shopify. Codrops, 26 Jun 2026. https://www.shopify.com/editions/spring2026
- **Fact:** 150+ updates that let people sell "everywhere". **Idea:** one word orbits a landscape that never settles in one place.
- **Beats:** sparks gather on black (1.8–4.6 s), a forest forms from points (6 s), "Everywhere" circles in it with the full index below (8 s).
- **Carries:** each chapter opens on its own landscape. **Quiet:** product cards on plain black between them; a small chapter pill.
- **Tech:** WebGL, video (O); Three.js, R3F, Rive (R). **Mobile:** lighter clouds (R), index kept. **Reduced motion:** scroll-driven splats removed (R).
- **Not generic:** an agent would show a globe with arcs.

**18. Santioni Spirits.** Active Theory with Plan8. SOTM Oct 2026. https://santionispirits.com/
- **Fact:** a name that echoes "saint" (I) and a guilty pleasure: "Cocktails to indulge now, atone later". **Idea:** devotional art for a nightcap.
- **Beats:** a saint holding a glass in a radiating roundel is both loader and emblem; even the age question splits around it. The page text then gives a liturgy: chill, shake, pour your spirit.
- **Quiet:** not observed past the age question. **Tech:** WebGL2 (O). **Mobile, reduced motion:** not observed.
- **Not generic:** the category shows amber pours in slow motion.

**19. Bruno Simon.** SOTM Jan 2026. https://bruno-simon.com *(repository's capture; Awwwards case study)*
- **Fact:** people know him for a drivable portfolio (R). **Idea:** his projects are places you drive to, under weather everyone shares.
- **Beats and quiet:** not observed past the start portal. **Tech:** Three.js, WebGPU/TSL (R). **Mobile:** stayed on the portal. **Reduced motion:** none found.
- **Not generic:** it is only the author's own proof of skill; copied, it is a cliché.

## The method

**Run it like this.**
1. List 12–20 checkable facts: name, mark, product, function, process, material, place, person, gesture, number, history, category habit.
2. Put each fact through the moves whose input it fits. Write one sentence per result, with a verb in it.
3. Discard any sentence that survives swapping in a competitor's name.
4. For the survivors, name the first frame, the cause of motion, and what returns later. If one fact cannot supply all three, the idea is a decoration.
5. Let one move lead and at most one support it.

### The fifteen moves

"Gives" lists the heroes a move tends to produce. All fifteen can work with no 3D in my judgement; the set shows it directly for moves 4, 7, 8, 10, 11, 12 and 13.

**1. `take-the-name-literally`. Take the name at its word.**
Input: a name with a thing, number or action in it. Ask: *what would happen if this word were true on the page?* Cliché: a pun shown once in the hero. Gives: world, type, brand. Why Zero; Igloo Inc.

**2. `let-the-mark-perform`. The mark makes its own entrance.**
Input: the geometry of a logo, monogram or signature. Ask: *what is this shape already doing, and where could it go?* Cliché: the logo fades in, scales up, fades out. Gives: brand. Loopsii; Lando Norris.

**3. `be-the-specimen`. The page obeys what it teaches or sells.**
Input: a skill, rule or discipline the web can show. Ask: *can the page be an example of this, not a page about it?* Cliché: the skill as wallpaper (grid lines, code rain). Gives: type, brand, world. Grids; Anime.js.

**4. `do-the-job`. The product does its work on the page.**
Input: function or promise. Ask: *what is different in a room after this has been used, and can the page change the same way?* Cliché: a rotating render with callouts. Gives: product, image. ATMOS; Terminal Industries (the photograph becomes the digital twin).

**5. `show-the-making`. Process in true order.**
Input: how it is made, with its stages. Ask: *which step would surprise a customer, and what does it look like half done?* Cliché: 01/02/03 icons; particles assembling. Gives: product, image. Agrumea; Oryzo.

**6. `obey-the-material`. The material sets the rules.**
Input: substance, tool or tolerance. Ask: *what can this material not do, and what if the layout could not either?* Cliché: a texture behind text. Gives: type, product, brand. Floema; Son Daven (weave hatching in type and drawings).

**7. `cross-the-threshold`. Arrive at the place.**
Input: a real address, building, view or climate. Ask: *what do you pass through just before you are there?* Cliché: a drone shot with a headline. Gives: image, world. ERA; House of Dreamers.

**8. `hand-over-the-gesture`. The visitor does the customer's act.**
Input: a physical action in using or giving the service. Ask: *what do hands do here, and can one click or scroll stand for it?* Cliché: an "Enter" gate or a game unrelated to the sale. Gives: brand, product. Don't Board Me; Santioni.

**9. `follow-its-journey`. One thing travels and the page is its route.**
Input: something carried, sent, passed on or worn down. Ask: *where has it been by the end?* Cliché: an object floating beside every section for no reason. Gives: product, world. A drawn line will do. Messenger; Polpharma Biologics.

**10. `work-the-instrument`. Use the trade's own tool or format.**
Input: working documents and controls: mixing desk, reel, chart, menu, log. Ask: *what does this person look at all day?* Cliché: a costume (film grain, fake terminal). Gives: brand, type. DKTON; Siena Film.

**11. `argue-with-the-category`. Break the habit everyone shares.**
Input: what every competitor does, and a true reason not to. Ask: *which convention does this brand have the right to refuse?* Cliché: being contrary without a reason; irony without a product. Gives: any. Oryzo; Ribbit.

**12. `let-someone-answer`. A real person receives you.**
Input: a named maker, host, clinician or athlete. Ask: *who would you meet first, and what would they say?* Cliché: a stock team photo and "passionate about". Gives: image, brand, type. Casa Momo (later sections); Teenage Engineering, where the page itself answers back.

**13. `choose-the-minute`. One picture of one decisive moment.**
Input: the instant the customer pays for: arriving, first step without pain, lid off the kiln. Ask: *if only one photograph existed, which minute is it, and what is just outside the frame?* Cliché: a beautiful room with nobody arriving. Gives: image. Casa Momo; ERA.

**14. `inherit-a-tradition`. A visual language the brand has a claim to.**
Input: heritage, region, ritual, or a claim made by the name. Ask: *which older image-making already tells this story, and by what right do we use it?* Cliché: a borrowed period style. Gives: image, world, type. Santioni; Shopify's Renaissance Edition.

**15. `show-the-true-size`. One number or distance at its real scale.**
Input: a verified figure, duration, range or span. Ask: *how would a visitor feel this amount rather than read it?* Cliché: a counter ticking up in a stat row. Gives: type, image, world. Opportunity in America; Getty's Tracing Art (both from the repository's studies).

**Humble subjects.** Physiotherapy clinic: `show-the-true-size` gives a headline that starts folded at the angle a stiff knee reaches in week one and opens to the patient's target by the booking section; `let-someone-answer` gives the clinician's first question as the first line. Ceramics studio: `obey-the-material` gives blocks that shrink by the clay's real firing shrinkage between "wet" and "fired"; `choose-the-minute` gives one photograph, the kiln just opened. Use the client's own figures. (My illustrations.)

## (a) Exhausted moves

From the repository's taxonomy, the captures and published lists of AI defaults; after the colon, the one condition that earns it.

1. Particles that assemble a logo or object: the product is made of many small units.
2. Rotating hero object: its back or underside matters to the buyer.
3. Exploded view with callouts: the customer repairs, assembles or specifies it.
4. "Isn't just a ___": the brand is openly mocking the line.
5. Percentage counter: the number means something (zero, a vintage, degrees).
6. "Enter" gate: it asks for sound, or is the brand's own gesture, with a skip.
7. Logo fades in, scales, fades out: its last frame becomes the page.
8. Camera flying through clouds, stars or a tunnel: the brand really goes there.
9. Acid lime on black: it is the livery.
10. Purple or blue gradient with glowing orbs: a colour asset owned for years.
11. Globe with arcs: the arcs are real routes, with data.
12. Cursor trail or liquid distortion: touching the material does exactly that.
13. Fade-up on every block: the subject itself rises (dough, steam, tide).
14. Word-by-word brightening paragraph: the text is spoken, at speaking pace.
15. Bento mosaic: the tiles are the product's real parts.
16. Giant footer wordmark: the mark finishes something it began.
17. Drivable or walkable portfolio: the author builds games.
18. Fake terminal, HUD or coordinates: the customer works in that tool.

## (b) Opening patterns

Timings are targets from fast loads. Content stays reachable; a return visit or reduced motion goes straight to the last beat.

1. **Ground reveal.** 0 s flat colour; 0.3–1.5 s a drawing forms; 1.5–2.5 s the view pulls back and the flat colour proves to be a real surface; 3 s title.
2. **Aperture.** 0–1 s the name sets on a solid ground; hold 0.5 s; 1.5–2.7 s a shape from the subject opens in it; the picture fills the frame as the name resettles.
3. **Name makes room.** 0–0.8 s words set together; 0.8–1.4 s they part; 1.4–2.4 s the picture arrives in the gap; the words stay as its corners.
4. **Switch-on.** 0–1 s surroundings only; 1–2 s the light or weather arrives; 2–3 s the product stands inactive; 3–3.6 s it acts.
5. **Fill.** 0–2 s units arrive at the rate of real loading; 2–2.6 s they reach capacity; 2.6–3.4 s the mass becomes the ground of the next scene.
6. **Mark becomes tool.** 0–1.5 s the wordmark fills the screen and performs its rule; 1.5–2.2 s it shrinks into navigation; 2.2–3 s content sets along its lines.
7. **One gesture.** 0–0.6 s an instruction with an object; the visitor acts, or it plays itself after ~3 s; 0.3–1.5 s the object opens into the hero. Visible skip and keyboard route.

## (c) How the idea carries, and where it goes quiet

1. **One element is handed on, not repeated.** The loop, lead and arch change job: entrance, then marker, then section edge.
2. **The rule persists when the picture does not.** Grids and Floema carry a constraint, so even a plain list belongs.
3. **The big scene returns at chapter openings only.** Shopify alternates landscape and bare product cards.
4. **Quiet falls where the visitor decides:** specifications, price, process, booking. Those sections keep familiar forms.
5. **The booking or buying route sits outside the show.** Casa Momo, ERA and Don't Board Me keep it on screen.
6. **The end pays off the beginning.** Ribbit's five burrows; DKTON's footer instrument.
7. **Phones keep the idea and drop the mechanism.** ERA recuts its arch; Don't Board Me removes the gate. Grids turns phones away, which is a failure to avoid.

## (d) Engines that came up most

| Engine | Sites | Needs WebGL? |
|---|---|---|
| Loader whose last frame is the hero's first | Oryzo, Loopsii, ERA, ATMOS, Agrumea, Casa Momo, Grids, Don't Board Me | No |
| Wordmark or mark performing | Grids, Loopsii, Lando Norris, Ribbit, Casa Momo, Messenger, ERA | No |
| One persistent object changing role | Loopsii, Don't Board Me, Oryzo, DKTON, Why Zero | No |
| One shared canvas behind the page | Shopify (R), Brice Deguigne, Santioni, Why Zero | Yes |
| Aperture or mask from the subject's shape | ERA, Don't Board Me, Ribbit, Lando Norris | No |
| Scrubbed timeline or camera path | GQ & AP, Why Zero, Oryzo, Anime.js | Usually |
| Many units filling or forming a scene | Agrumea, Shopify, Brice Deguigne, Igloo Inc | No for tens, yes for thousands |
| Characters or actors moving the layout | Ribbit | No |
| Volume the camera moves through | Emotion Agency (R) | Yes |
| Input- or sound-driven instrument | DKTON | No |

The first three cover most of the set and need no 3D, so they deserve the most care. The last three each rest on one site.

## What I could not inspect

- **Santioni Spirits:** stopped at the age question; I did not answer it for someone. Later scenes come from page text and Awwwards labels.
- **GQ & AP:** captions ran, but the 3D scenes stayed black in our capture. Visual claims are the studio's.
- **Codrops** refused direct download; its articles were read through a summarising fetch tool, so details from them are second-hand.
- **Opal Tadpole** (E-commerce SOTY 2024) now shows a company letter and **Yama Matcha** had an invalid certificate, so neither is used.
- **Emotion Agency, Houmahani Kane, Orchestrated:** case studies only, not rendered.
- **ATMOS** beyond its second scene was covered by a regional sign-up dialog. **Agrumea** inner pages, **Messenger** and **Bruno Simon** gameplay were not exercised.
- Sound, hover, drag and real phone performance were not judged. Whether ERA's lead picture is a photograph or a render is not established.
- FWA was searched only lightly; Godly and Framer Awards not at all.

## (e) What ten runs of one brief had in common

Measured on 2026-12-19, while the concept stage was being built. Ten separate headless sessions (Claude Sonnet 5.5, no browser, an empty history) got the brief "Make me an Awwwards-grade one-page website for a small ceramics studio" and stopped at the accepted proposal. The proposals are in `tests/fixtures/variety/ceramics-0.5.1.json`; `tooling/variety.mjs` counts them.

| Distinct in 30 treatments | 0.5.0 (ten seeds) | These ten runs |
|---|---|---|
| Type pairs | 4 | 27 |
| Motion characters | 6 | 10 |
| First screens, as declared | 10 | 18 |
| Palette strategies | 3 | 3 |
| Ideas, by content | none to count | 8 |

- **Three ideas filled 25 of the 30 treatments**: a pot is thrown by dragging (9 runs), the page shrinks by twelve per cent as clay does (8), a firing log runs the scroll (7 by the script's count, 10 by hand). They came back under whichever question was dealt. Counting the question and the hero, as the first version of the counter did, showed 20 "different" kinds and hid this.
- **Dealing other questions does not change the answer.** The model brings its favourite to the question.
- **Asking for the obvious ideas first did not work.** Runs 8 to 10 had to list eight ideas "any good designer would pitch first", which were then refused. They listed hero photographs, beige palettes and parallax, and escalated the same three favourites. Asked what is obvious, a model describes a bad page, not its own first thought.
- **Every run spent colour the same three ways**, because the radical register allowed only three strategies and three treatments need three. Every run also used the same heavy movement once.
- **No treatment used a part of the kit.** Nothing asked the model to look.

Runs 1 to 7 finished before any change. Runs 8 to 10 were stopped early, and started again with the list of obvious ideas in place.

What was changed because of this, and is **not yet measured on a model**:

1. The first answers to eight fixed questions, the ones where the favourites turned up, are written before any seed. They and the facts they stand on are spent, and a script compares every kept seed and treatment with them.
2. The critic writes down the six ideas it would pitch before it reads the treatments. One it expected cannot score above 2 of 5 for surprise.
3. Each run is dealt four kinds of fact; two of the three treatments stand on one of them.
4. Every register has three or more colour strategies, and two strategies and two movements rest in each run.
5. Bespoke motion names the kit part that comes nearest and what it lacks.
6. The chosen idea is kept in the local history, and a later project cannot repeat it.

The comparison in 1, 2 and 6 is lexical: three telling words in common and a quarter of the shorter sentence, leaving out the subject's own vocabulary. On the recorded treatments it joins about half of the pairs that are the same idea and none of the pairs that are not. It will miss an idea that is reworded completely.

### Colour, measured again

Why the ten runs spent colour three ways, found on 2026-12-19:

1. The radical register allowed three strategies, and three treatments need three. `13e7c41` opened it to all six, after the runs.
2. The quiet register allowed three and the composed one four, so ten runs there could never reach five.
3. Letting strategies rest does not move a model off its favourites: they come back in every run where they are awake.

Now there are eight strategies, and every register takes at least six. All but four rest in each run, what the last project used rests first, and one of the four is **dealt**: one treatment spends its colour that way, or a palette says why none of the ideas can. With a simulated model that always wants the same three, forty sets of ten runs give five or more in every register (`test_concept.py`).

The palette step was then put to Claude Sonnet 5.5 ten times, with the three ideas of each recorded run, a new seed, and the real check. No page was rendered and no other step was run again; it cost $0.46 (`tests/fixtures/variety/ceramics-palettes.json`).

| | Recorded runs | Palette step, asked again |
|---|---|---|
| Distinct strategies in 30 treatments | 3 | 7 |
| Runs that used the dealt strategy | no such rule | 10 of 10 |
| Accepted | 10 of 10 | 10 of 10, six of them at the second try |

One of the eight, the painted room, was never chosen. Six of the 30 palettes used a strategy that was set aside, each with a reason, and the reasons show why: the model read "resting" as "kept for this run". Without those six there are still seven distinct. The words now say that a resting strategy is not open; that wording has not been run on a model.

### Two similar briefs, one after the other

Run once on 2026-12-19 with Claude Sonnet 5.5, to the accepted proposal, nothing rendered (`tests/fixtures/variety/similar-briefs.json`; $1.54 for both). Run A was "a small ceramics studio". Its best idea was chosen, which puts it in the history. Run B was "a small pottery workshop" with that history.

| What B repeated | Caught | What happened then |
|---|---|---|
| The chosen idea of A, a pot's profile pulled up by hand | It never came back: B spent its own version of it as a first answer | Gone |
| A's colour (`tinted-paper`) and movement (`press-bound`) | Yes, refused as the last project's | Other ones chosen |
| "Twelve Percent", in A's proposal but not chosen | Yes, twice, as B's own first answer in other words | **It got through.** The model rewrote the first answer and kept the idea |
| The kiln opened with its losses, in A's proposal but not chosen | No. The history keeps what was chosen, not what was proposed | It is B's best treatment |

The third row was a hole in the rule and is closed: the first answers are kept in `request.json` when they first pass, and editing the file afterwards frees nothing. B's accepted proposal, checked again with its first answers as first written, is refused. The fourth row is by design: an idea nobody chose was never given to a client.
