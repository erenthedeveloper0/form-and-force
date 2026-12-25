# The kit: tested sections, motion and coded imagery

The kit (`assets/kit/`) is what a page is begun from, catalogued in `scripts/catalog.json`. How a page is put together from it and then made its own is in [foundation.md](foundation.md); this file is about the pieces.

- **Parts** that each do one designed job: a heading revealed line by line inside its mask, a section that holds while steps change, an index that re-sorts with a continuous move, a field drawn by a shader in the page's palette. Each handles reduced motion, touch, narrow screens, resize, late fonts and its own clean-up, and `kit.mjs check` proves it on the rendered page.
- **Layouts**: first screens composed as code. An opening may begin as one and never stays one.
- **Sections**: what stands above and under the opening (headers, work, prices, people, questions, footers), each made for one kind of content.
- **Treatments**: CSS classes for pictures and grounds.
- **Experiences**: complete pages that put a layout and its parts in the order a visitor meets them.

F.O.R.C.E. (§9) finds the few that fit each section. The kit is where the work begins and not what it is: the brief decides what the page is about, and the ledger ([foundation.md](foundation.md) §5) measures how far each piece has come.

## Contents
1. Where the kit sits on the ladder of means
2. Installing and loading
3. The parts by job
4. Choosing parts
5. GSAP architecture
6. Smooth scrolling with Lenis
7. WebGL surfaces: purpose, budget, fallback
8. Layouts, sections, treatments and experiences
9. F.O.R.C.E.: retrieving references
10. Frameworks and route changes
11. Writing a new entry
12. Checking

---

## 1. Where the kit sits on the ladder of means

The ladder in [creative-coding.md](creative-coding.md) §2 still holds: the lowest means that carries the idea wins. The kit changes what the lowest means is. A line-by-line reveal with masks, split on font load and re-split on resize, is one attribute with the kit and forty fragile lines without it; a pinned sequence with labels, `aria-current` and a native fallback is one part. So:

1. CSS, for state changes, hover and press, and transitions of one property (motion-craft.md §4).
2. **A kit part**, for anything that choreographs, pins, scrubs, splits, re-sorts or draws.
3. Hand-written GSAP, for a moment no part does, built to the rules in §5.
4. A scene (three.js, React Three Fiber), when the subject is an object or a space (creative-coding.md §7).

"Do not add a library for a fade" stands: a page whose only motion is fades needs no kit. A page whose frame says *reveal*, *procedure* or *catalogue* needs the part that does it properly.

## 2. Installing and loading

```bash
node kit.mjs list --site portfolio --register expressive     # what fits
node kit.mjs show pinned-steps                                # markup contract, options, reduced and narrow behaviour
node kit.mjs add pinned-steps lines-mask --to public/ff-kit   # copies the parts; the project owns them
```

`add` writes `ff-kit.js` (the loader, an ES module), `ff-kit.css`, the part files and `ff-kit.bundle.js`, one classic script with the loader and every part in the folder.

- **Static HTML, or a page opened from disk:** `<link rel="stylesheet" href="ff-kit/ff-kit.css">` and `<script src="ff-kit/ff-kit.bundle.js" defer></script>`. Chrome refuses module scripts on `file://`; the bundle does not need them.
- **Bundled apps:** `import { configure, mountAll } from './ff-kit/ff-kit.js'`, then `configure({ gsap, ScrollTrigger, SplitText, Flip })` with the project's own GSAP from npm, so it is bundled once.
- **GSAP source**, in order: `configure()`, `window.gsap`, `<meta name="ff-gsap" content="/vendor/gsap/">` (self-hosted `dist/` files), else jsDelivr pinned to `gsap@3.15.1`. Every GSAP plugin has been free since 3.13, SplitText, MorphSVG and DrawSVG included.

The loader marks `<html class="ff-js">` at once, `ff-ready` when every part is mounted, and `ff-safe` after 2.5 s whatever happens: nothing a part hides before it mounts can stay hidden. Each host gets `data-ff-mounted`, `data-ff-still="reduced|coarse|narrow"` when it shows its finished state instead of moving, or `data-ff-failed="<why>"`. Parts read the motion tokens from the CSS (`--dur-*`, `--ease-*`, `--travel`, `--stagger-step`), so a part moves with the page's character, not its own.

## 3. The parts by job

| Job | Parts | Reduced, touch, narrow |
|---|---|---|
| The page arriving | `assemble` (small makers place the layout piece by piece; any input finishes it), `grid-entrance` (the real grid is ruled and every block slides out from a line of it), `curtain-loader` | The finished page |
| Words arriving | `lines-mask` (lines rise inside masks), `scrub-type` (a statement fills from muted to ink as it is read), `scramble-text` (a short label decodes into place), `type-weight` (variable axes follow pointer or scroll), `telegram-type` (the key words stand first, the rest rises between them), `depth-type` (lines hang in depth and scrolling walks between them), `marquee` (a pausable band) | Text shown settled; the marquee stands still (live, it has a pause control) |
| A sequence held on screen | `pinned-steps` (pin, wipes between visuals, steps marked as current; snap only on request), `observer-slides` (one gesture, one whole chapter; the page still scrolls), `horizontal-track` (vertical scroll drives a lateral strip), `zoom-through` (a window opens to the full screen), `aperture-pass` (through a letter of one word into the picture), `staged-subject` (one frame travels through two to six scenes), `one-of-many` (walk up to one picture in a wall, or back out of it) | Stacked sections; the track becomes a native snap row |
| One big scene, once on a page | `pull-back` (powers of ten: the view backs away through its frames), `letter-flood` (a letter's bar grows until it is the ground), `through-type` (the thing passes through a word), `full-stop` (a dot falls, and becomes the full stop), `panels-lock` (loose panels lock into the whole), `into-the-mark` (into a shape of the mark), `two-windows` (one world behind openings that change), `through-cloud` (down through a layer, and the place is there), `drum` (rows on a cylinder the scroll turns), `rising-columns` (steps raise a stage) | The finished picture, or its two ends one under the other |
| Images arriving, moving, compared | `clip-reveal` (wipe from an edge, in batches), `frame-drift` (images drift inside their frames), `compare` (two states divided by a line, on a real range input), `image-dissolve` (noise or tonal dissolve between pictures), `image-displace` (pointer displacement), `slice-shift` (strips slide into agreement), `plate-register` (colour plates pulled into register), `title-river` (a title parts and its pictures stream through) | Images shown whole; the comparison still works; dissolve becomes a crossfade with controls |
| One picture, looked at closely | `view-travel` (the view goes to the part the reader names, stepping back on the way), `raking-light` (a lamp carried by the hand; the surface of the thing stands up in its light) | The view changes at once; one lit frame, the lamp goes where it is put |
| Figures a visitor asks about | `cost-lines` (plans as lines over the visitor's own size), `open-hours` (the day as a band, with now on it, in the maker's time zone) | Drawn in full; the control still works |
| A sentence or a figure that answers | `live-sentence` (its words are the controls, and it reckons), `split-flap` (a board that turns only when a value changes), `page-facts` (what this page weighs, measured), `as-long-as-you-have` (the story in the time the reader has) | The same words; values change without turning |
| One picture through another | `liquid-reveal` (the hand paints an opening onto a second picture), `lens` (a glass that magnifies or shows what is underneath), `disperse` (a picture breaks into its own pieces and settles as the next), `hung-prints` (pictures hang as sheets of paper that catch the air as the reader passes), `material-seam` (the picture's edge behaves like ink, thread, earth or paper), `set-in-words` (a photograph becomes a passage about it) | Both pictures, whole; buttons and keys do what the hand does |
| Finding things | `flip-index` (filters and sorts with a continuous move), `regroup` (one collection travels along the axis of the question that is asked), `part-lines` (names run on as a paragraph; its lines part for the one that is pressed), `shared-detail` (a picture travels into its detail dialog and back), `hover-preview` (the image follows the pointer over a list), `drag-strip` (a native row a mouse can throw, with inertia), `open-plane` (a collection laid out larger than the screen), `time-rail` (years at their true distances, dragged) | Works without motion; previews inline on touch; the strip is a native scroller |
| Reading by the hand | `read-the-picture` (a phrase in the text lights its place in the picture, and back), `thumb-index` (the page's own edge, cut like a book's), `held-side` (one side stays while its chapters pass) | Links and lists; the picture whole |
| Controls that must be right | `tabs`, `form-states`, `lightbox`, `copy-line` | The native control; everything readable without the script |
| Lines and drawings | `draw-line` (strokes drawn by scroll), `path-traveller` (a marker along a route with its places), `shape-shift` (one outline becomes the next), `to-drawing` (a thing becomes its measured drawing) | Drawn in full, with the places and measurements listed |
| Grounds made in code | `noise-field`, `contour`, `dither`, `dot-terrain`, `pool-light`, `window-light` (WebGL, in the palette), `point-field` (a word as points) | One still frame, drawn once |
| A picture through a surface | `engraving` (lines that swell with the tone), `halftone`, `reeded-glass` | The picture, treated once |
| A thing made from the subject's own data | `unfold` (a sheet that opens along its folds), `growth-rings` (a ring for every year, as wide as the year), `woven-name` (cloth from the letters of a name), `cut-and-whole` (a turned thing from its own section in centimetres: it turns in the hand, opens to show its wall, and changes its glaze) | Drawn whole; without WebGL the section as a drawing; each part still answers to keys |
| Pointer, menu, leaving | `magnetic`, `cursor`, `image-trail`, `ink-trail`, `menu-overlay`, `page-transition` | Off on touch and reduced motion; the loader never blocks reading. With `data-ff-carry`, `page-transition` lets the pressed picture travel into the next page |

`kit.mjs list --json` has every part's cost, needs, fits and conflicts (`avoidWith`); `kit.mjs show <id>` its markup contract.

## 4. Choosing parts

`foundation.mjs plan` offers parts for each section by what its row says should move, and for the signature by what sets it off. They go into `with`, or into the page's own `take`. None is a valid answer: most sections stand still.


- **One owner per moment.** A screen has one thing moving at a time; two pinned parts never share a screen, and Composed work has at most one pinned part per page.
- **The narrative names the part.** *Procedure* holds and steps (`pinned-steps`); *chronicle* travels sideways or chapter by chapter (`horizontal-track`, `observer-slides`); *catalogue* re-sorts or opens in place (`flip-index`, `shared-detail`); *reveal* withholds (`zoom-through`, `clip-reveal`); *scale-shift* zooms (`zoom-through`, `aperture-pass`, `type-weight`); *before-after* compares (`compare`, `liquid-reveal`, `to-drawing`).
- **Name the cause.** The spectacular parts (`liquid-reveal`, `disperse`, `material-seam`, `hung-prints`, `assemble`, `plate-register`) earn their place when the effect is something the subject really does: ink wicks, plates register, a hall is rebuilt. If no sentence about the subject explains it, cut it.
- **The kit has more than one grammar.** Wipes and rises (`clip-reveal`, `lines-mask`, `pinned-steps`) are one; spatial moves (`observer-slides`, `shared-detail`, `aperture-pass`), reading-paced fills (`scrub-type`) and physical ones (`drag-strip`) are others. A page made only of wipes reads as the kit's default, not the frame's.
- **The medium limits the surface.** A surface needs a reason in the subject: contour lines for terrain, plans or measurement; dither for print, screens or reproduction; a noise field for weather, material or time. A field behind a SaaS headline because it looks "techy" is a costume.
- **Budget:** Quiet one part and no surface; Composed two parts and at most one surface; Expressive three and one; Radical four and two. `start.mjs --limits` changes it for one job when the user asks. A part the page does not need is a cost.
- **A scene is spent once.** Of the big scenes one is enough for a page, and none is usual. `drum`, `full-stop`, `through-type` and the like answer a sentence ("it ends here", "it goes through"); with no such sentence they are fireworks.
- **Content-bound parts are not dealt.** `split-flap`, `growth-rings`, `page-facts`, `form-states` serve one kind of content. F.O.R.C.E. offers them when the brief holds that content, never as decoration.
- **Conflicts:** `catalog.json` lists parts that fight (`avoidWith`: `hover-preview` with `image-trail`, `pinned-steps` with `zoom-through`, `observer-slides` with `pinned-steps`, `aperture-pass` with `zoom-through`, `scrub-type` with `lines-mask` on one statement). At most one thing follows the pointer (`cursor`, `image-trail`, `ink-trail`, `hover-preview`).

## 5. GSAP architecture

For hand-written moments, and for reading the parts:

- **Timelines own sequences.** One timeline per moment, positions by label (`'step2'`, `'<0.1'`), durations and eases from the tokens: `enter` to arrive, `moveOut` with `exit` to fade in place or `leave` to go for good, `spring` with `springDur` for what a hand let go of, `stagger: tokens.delays` for a set whose gaps shrink (`--stagger-decay`). Never chain `delay`s across tweens.
- **ScrollTrigger:** `start`/`end` in words the layout guarantees (`'top top'`, `end: () => '+=' + innerHeight * 1.6` with `invalidateOnRefresh`); `scrub: 0.6` for a weighted follow, `true` for exact; `pin: true` on a full-height wrapper, never on an element with transforms of its own; snap rarely: a snap that fires when the scroll stops pulls a slow reader back to the step they were leaving (measured in the kit's own gallery), so steps switch on progress and `snap` is opt-in, with a `delay`; `containerAnimation` for triggers inside a horizontal track; `ScrollTrigger.batch` for many similar items.
- **Order and refresh.** ScrollTriggers measure the page when they are made, so pinned triggers are made top to bottom (the loader mounts in document order) and refreshed once fonts and images have loaded (`ScrollTrigger.refresh()`; the loader does it).
- **Responsive and reduced motion in one place:** `gsap.matchMedia()` with conditions (`(min-width: 900px) and (prefers-reduced-motion: no-preference)`); everything made inside is reverted when the condition stops matching. The reduced path is the settled base CSS, not a second animation.
- **Clean-up:** `gsap.context()` (or `@gsap/react`'s `useGSAP`) scopes selectors and reverts everything at unmount; `mm.revert()` for matchMedia; no `ScrollTrigger`, pin-spacer, listener or `repeat: -1` tween survives a route change.
- **Pausing and switching off:** `pause()` and `resume()` (also `ffKit.pause()`) are for a pause button: they hold what moves by itself (endless tweens, intervals, living surfaces), let an entrance under way finish and leave every ScrollTrigger where it is. `<html data-motion="reduce">`, the page's own motion switch, is reduced motion to every part, and they follow it when it changes. A part that runs by itself asks the loader when it may, `whileSeen(el, (on) => …)`: on screen, and not paused.
- **Text:** `SplitText.create(el, { type: 'lines', mask: 'lines', autoSplit: true, onSplit: (self) => gsap.from(self.lines, …) })` re-splits after fonts load and on resize, and returns the animation so it is replaced, not doubled. The default `aria: 'auto'` keeps the text readable to screen readers.
- **Layout moves:** `Flip.getState()` before the DOM change, `Flip.from(state, { absolute: true, nested: true })` after; filters and sorts move instead of jumping.
- **Pointer-following:** `gsap.quickTo(el, 'x', { duration, ease })` once, called on every move; never a new tween per event.
- **Paths and SVG:** `MotionPathPlugin` for an object on a drawn path; `DrawSVGPlugin` or a stroke-dash for lines; `MorphSVGPlugin` only when the two shapes are the same idea.
- **Intent, not scroll:** `ScrollTrigger.observe()` (Observer, inside ScrollTrigger) turns a wheel flick, swipe or key into one step. Keep the page really scrolling and move it to the step's place (`observer-slides` does), so keys, the scrollbar, anchors and assistive technology still work; never trap the reader in a section.
- **Throwing:** `InertiaPlugin.track(obj, 'x')` on a plain value and `gsap.to(obj, { inertia: { x: { velocity: 'auto', end } } })` to land on a snap point; move a real scroll position, not a transform, so focus and find-in-page stay true (`drag-strip`).
- **Gotchas:** `containerAnimation` needs `ease: 'none'` on the horizontal tween and cannot pin inside it; split text must not use `text-wrap: balance` (the kit's CSS sets `wrap`); `gsap.matchMedia()` reverts only what was made while its function ran, so tweens made later in a handler are cleared by hand; `start: 'clamp(top 85%)'` keeps a trigger reachable at the end of a short page; pin GSAP to an exact version (`3.15.1`): a GSAP 4 beta is on npm.

## 6. Smooth scrolling with Lenis

Smooth scrolling is opt-in (`<html data-ff-smooth>`, or `smooth()` from an app) and never under reduced motion: it ends when that is asked for and comes back when it is not; `destroyAll()` and `smooth(false)` end it. The loader runs Lenis 1.3.31 on GSAP's ticker (`autoRaf: false`, `lenis.on('scroll', ScrollTrigger.update)`, `gsap.ticker.lagSmoothing(0)`) and `ff-kit.css` carries its CSS. It comes from `configure({ Lenis })`, `window.Lenis`, `<meta name="ff-lenis" content="/vendor/lenis/">`, else jsDelivr, which is asked for this file and GSAP's by their `integrity` hashes. Use it where the page is a choreographed sequence and the pins and scrubs need an even input; leave it off for long reading, forms, apps, documentation and anything with nested scrollers (mark those `data-lenis-prevent`). Anchors still work (`anchors: true`); test keyboard scrolling (Space, Page Down, Home) after turning it on.

## 7. WebGL surfaces: purpose, budget, fallback

Every surface answers three questions before it ships: what it means here (§4), what it costs, and what replaces it.

- **Budget:** device pixel ratio capped at 1.5 (`DPR` in `gl.js`), except `set-in-words`, whose 8 to 10 px letters need 2; rendering stops when the surface is off screen, the tab is hidden or the page's motion is paused; at most two surfaces in view at once and four on a page; the first frame drawn within a second on a mid-range laptop.
- **Fallback:** before the first frame, without WebGL, on context loss and under reduced motion, the host shows a CSS gradient in the same palette (`--ff-c1…c4`) or one still frame, so nothing is blank. The real text stays in the page; a surface behind text keeps the text's contrast.
- **Clean-up:** each surface's `destroy()` stops its loop, removes its observers and listeners and calls `WEBGL_lose_context`.
- **Shared ground:** the grounds stand on `surfaces/ground.js` and `gl.js`, the held scenes on `moments/stage.js`; `kit.mjs add` brings them along, with the licence where a file came from another kit.
- **Still images** of a surface for sample covers or posters come from `assets.mjs art`, in the page's palette.

## 8. Layouts, sections, treatments and experiences

**Layouts** (`assets/kit/compositions/*.html`) are first screens composed as code: a grid, the slots it holds and how it re-composes at 390 px, in stand-in tokens with sample content that says it is sample. Each declares the opening kind it renders (its `signature.hero`, measured by `design_facts.mjs`), and `force.mjs check` renders it to prove it. **They are a beginning.** `foundation.mjs assemble` puts one on the page in your tokens; what it becomes is your work. `uniqueness.mjs` compares the finished page with all of them, and one whose first screen has not moved from its layout fails with its name. In a build that explores the idea first (`--explore`), and in a sketch, they are studied and not copied: `sketch_board.mjs` refuses a frame that wears one. Their pictures are drawn placeholders that say what belongs there; the gate refuses a page that still shows one.

| Opens with | Layouts |
|---|---|
| Rows, or many pictures | `index-table`, `contact-sheet`, `salon-wall`, `horizon-strip` |
| One picture, or one thing | `monolith-open`, `split-case`, `overlap-pair`, `specimen-sheet`, `object-between`, `billing-block` |
| Type | `perimeter-frame`, `swiss-axis`, `broadsheet`, `strata-bands`, `name-as-doors` (each letter is a door), `spine-name` |
| A drawing that is the way in | `plan-key`, `house-of-rooms` (work in a house cut open), `profile-horizon` (the heights of a walk), `programme-score` (hours across, places down) |
| Reading, asking, working | `margin-column`, `first-question`, `console-stage` |

`compose.mjs openings "<the brief>" --has photo,data` offers three ways to open, each with the reason that earns it, out of these and eighteen more that exist only as a description ([composition.md](composition.md) §12). `force.mjs show <id>` prints one in full.

**Sections** (`assets/kit/sections/*.html`) are layouts for what comes after the opening. `foundation.mjs plan` asks for them section by section; `foundation.mjs ask "<what it holds>" --as pricing` asks for one anywhere, and `force.mjs list --level section --section pricing` lists them. Each works without its script, at 390 and with reduced motion, and says what it needs: real opening hours, two values for each work, a picture of 3000 px. Without that, take another.

**Treatments** are classes in `ff-kit.css`: `ff-duotone` maps a photograph's darks and lights to two palette colours (`--ff-duo-dark`, `--ff-duo-light`) so pictures from different sources sit as one set; `ff-grain` is a still print grain for subjects that are paper, film or print. Neither moves.

**Experiences** (`assets/kit/experiences/*.html`) are complete pages: `studio-index` (an index that opens in place), `aperture-chronicle` (a place's history through its name), `margin-longread` (an article hung from a spine), `kept-orchard` (a place by what was written down: the harvests are the drawing), `one-night-guide` (one evening in many places, as the sheet people carry). Each lists the entries it `uses`; an entry used in one is tier 3. Take their sequence and how the parts hand over to each other, never their tokens or words.

## 9. F.O.R.C.E.: retrieving references

The Fit-Oriented Reference Curation Engine (`scripts/force.mjs`, configured by `scripts/force.json`) finds what fits, so that no one reads the whole library. It is asked two ways:

- **For a section** (`sections.mjs`, through `foundation.mjs plan` and `ask`). Each row of the page has a fingerprint of its own: its kind, the shape of what it holds, how many things and words, whether there are pictures, how loud it is, what stands beside it, what this page and your last projects use already. Up to four layouts and three parts come back with a fit out of 100 and the reason in words. From 60 a piece really fits, and leaving it is answered for.
- **For a page or one beat** (`force.mjs query "<in words>"`): at most three references that complement each other. `foundation.mjs plan` asks this once, for the page. In `--explore` builds each treatment gets a packet after its idea holds, and never before.

How the second one works:

1. **Fingerprint.** The brief and the dealt frame become wants, each marked explicit (said in the brief), dealt (the frame's cards, or what a treatment says of its hero, its opening and its signature's trigger: `force.json`, `treatment`) or inferred (the site type's usual needs); a preference nobody stated is unknown and left out, never scored as a mismatch. `force.mjs fingerprint "<brief>"` prints it.
   A brief for one thing ("a footer for a studio", "a tabs component", "a background") is answered at that level: a section, a component, an effect, never a whole layout. Every entry has one: layout, section, effect, sequence, component, primitive, experience (`force.mjs list --level`).
2. **Filter only on explicit constraints:** "no WebGL", "no images", "no JavaScript", reduced motion, performance or mobile-first remove or demote what conflicts. Nothing is filtered on a guess.
3. **Rank** on seven weighted dimensions (purpose 23, composition 18, visual direction 18, motion 18, trigger 8, technique and cost 8, quality 7), each scored only over what the query specifies, with profiles by site type (portfolio, editorial, SaaS, motion, shader).
4. **Shortlist and triangulate:** at most five candidates, then one structural anchor (a layout or experience), one motion specialist and one visual direction, each chosen against what is already chosen (diversity by MMR, λ = 0.25) and against recent projects. A role is filled only if something clears the floor; when nothing fits well enough, one more pass relaxes the inferred wants, and the packet says so.
5. **Packet:** for each reference, what it demonstrates, why it matched, the principle to take, how to adapt it, what it needs, its limits, what not to copy and its source (`force.mjs show <id> --source`), in about 800 tokens. `start.mjs` stores one per frame; `force.mjs packet --frame <X>` prints it. **By stage:** `--stage sketch` gives the principles of the structure and the visual reference and names no file, `--stage motion` the motion reference beside the signature it serves, `--stage build` all three with their needs, limits and sources.
6. **Feedback:** what became of each piece: used, adapted, unused, redundant, failed or generic. `foundation.mjs ledger` records it from the built page; by hand it is `force.mjs feedback <id> --verdict …`, which the gate asks for in `--explore` builds. `force.mjs review` reads the verdicts and proposes changes; it never changes a weight by itself.

Quality is computed, never typed in: tier 2 when the entry runs on a page a rendered check plays, tier 3 when an experience also uses it. Indexes and results are cached by the hash of the catalogue and the query. `force.mjs validate` checks the catalogue against its schema and its files; `force.mjs bench --file tests/fixtures/force/bench.json` runs the reviewed retrieval cases.

## 10. Frameworks and route changes

Server rendering is safe because importing the loader or a part touches nothing: the page is first read and marked when something is mounted, so a server sends the settled page. Hand in the libraries and the parts, mount what the component renders, and let the function `scope()` returns be the clean-up:

```jsx
'use client';
import { gsap } from 'gsap';                 // and ScrollTrigger, SplitText from their own files
import { configure, scope } from '../ff-kit/ff-kit.js';
import * as linesMask from '../ff-kit/moments/lines-mask.js';
configure({ gsap, ScrollTrigger, SplitText, parts: { 'lines-mask': linesMask } });

export function Kit({ children }) {          // children that do not re-render: the parts change their markup
  const root = useRef(null);
  useLayoutEffect(() => scope(root.current), []);
  return <div ref={root}>{children}</div>;
}
```

Left before its parts have loaded, a scope mounts nothing; left and entered again (Strict Mode), it mounts each part once. Without components, call `destroyAll()` on leave and `mountAll(root)` on enter (motion-craft.md §16). The new view's parts are held from that call until they mount, 2.5 s at most. The page's own `<script type="module" src="…/ff-kit.js">` and the bundle mount by themselves unless `window.ffKitManual` is set; a bundler that folds the loader into its own script leaves that to `autoStart()`.

## 11. Writing a new entry

A part is one file: `export const meta = { gsap: [...plugins], minWidth, pointer, runsStill }` and `export default function mount(el, opts, { gsap, tokens, still, … })` returning `{ destroy() }`. It reads its options from `data-ff-opts`, its timing from `tokens`, builds inside `gsap.matchMedia()` for anything that should not run narrow or reduced, and leaves the element exactly as it found it on `destroy`. A layout is one HTML file with a `<style data-ff-layout>` block scoped to `[data-ff-composition="<id>"]` and a `<main>` of labelled sample content; a treatment is an `.ff-<id>` class in `ff-kit.css`.

Add the entry to `scripts/catalog.json` with what retrieval needs (categories, sections, composition, direction, motion, triggers, tech, the principle, how to adapt it, what not to copy) and with the page that checks it (`checkedIn`): a part goes into a gallery (`assets/kit/gallery.html`, `gallery-scenes.html` and `gallery-held.html` for parts that hold the screen, `gallery-surfaces.html` and `gallery-grounds.html` for WebGL, `gallery-hand.html` for what the hand does). Then `force.mjs validate`, and `kit.mjs check` on that gallery or `force.mjs check <id>`. An entry without a checked page cannot enter the catalogue.

What comes from another kit says so three times: `origin` in its entry (or `origins.<kit>.shared` for a helper), a header in the file with the repository, the full commit, the path and the copyright line, and that kit's licence in `assets/kit/licenses/`. `force.mjs validate` holds the three together. A photograph, a font or an icon is never covered by the licence of the code around it: leave it behind and draw a placeholder.

## 12. Checking

```bash
node kit.mjs check <page or url>        # 1440, 390 (touch) and 1440 reduced
```

```bash
node force.mjs check [<id> ...] [--kind composition|section|experience]   # each renders as it declares, 1440 and 390
```

`kit.mjs check` fails when a part does not mount or reports an error, when a part moves under reduced motion, when content stays hidden after scrolling into view, when a surface draws nothing, when anything survives `destroyAll()` (ScrollTriggers, pin spacers, kit layers, endless tweens), and, in a project started with `start.mjs`, when a part the chosen frame committed to is not on the page. It proves the parts work; whether they were the right parts is the jury's question.
