# The kit

Things that are hard to get right, and already are: a name carved out of its own loading bar, type made of glass, words written by a pen, a paragraph that runs round a thing's outline, galleries with weight, a drawer of files one reads, a menu made of the pages themselves, a form somebody seems to have answered already, a lit stage. It is here so that the hard thing can be excellent today. Beside them lie **experiments**: a clock whose hands sweep the guests about, a room that is furnished anew for every decade, a cat asleep on the menu bar. They are here so that you think further than the usual. Neither decides what the page is, and neither is decoration for afterwards: a page may be remembered by something that began here.

The parts are few on purpose. Whatever you can write well in twenty lines is not in it: a headline from behind a mask, a picture that opens, tabs, a slider, a before and after. For those, [motion-craft](motion-craft.md) has the technique, and the page has the reason.

## Contents
1. The idea first, then the workshop
2. Experiments
3. Loading
4. What a part promises
5. The stage
6. By hand with GSAP
7. Adding to the kit

## 1. The idea first, then the workshop

**Walk through it once**, with your three directions in hand and none of them chosen ([direction §3](direction.md)). It begins with five pictures, three moments of every entry; the lines under them begin with what can be the way a whole site works, then the experiments, then the parts by their place in a page:

```bash
kit.mjs look                                   # five pictures to open with Read, then what each one does, a line each
```

**Open the pictures before you read the lines**, here and wherever an answer of the kit begins with `OPEN WITH READ`. Sessions that only read the lines have passed over every single part; a line of words makes a lamp over stone and a tab bar sound alike.

It is there to widen what you think possible, and early enough to change the choice. Hold each direction against the list: one entry may be the hard half of the boldest of the three, two joined may be something nobody has, and a drawer or a wall that you took for a section may be the whole site. If it changes your idea, ask whether the idea got better or only easier. An idea that was larger before you came here goes back out as large as it was.

**Then ask for each direction in its own words**: who it is, what it does, how it should feel. That finds what a thing *stands for*, and it is the question to ask before there is a plan. Its answers lie beside each other in one picture, under your own words:

```bash
kit.mjs for "a distillery: years of waiting in the dark" "a mediator: two sides that come to agree"
kit.mjs for                                    # seventeen lines: what the things here are about, from waiting to farewell
```

Words find only words. The seventeen lines are there because you know better: a tunnel dug from both ends is *two that meet*, a hearing aid is *looking closely*. What comes back is there to make one of your three stronger, and is not a fourth to choose. Of what a site is remembered by, some seven parts in ten will be yours and three will have begun here: a weight, and never a count. Two habits spoil it. One takes what is there because it is quick. The other passes over it unseen because making feels more like one's own, and then draws a lamp over stone that is worse than the one in the drawer.

What goes **through the whole site** (a mark that is header, rail and ending, a menu, an hour of the day) is the frame of every screen and cannot be put on at the end.

**Then ask for what the plan needs**, screens and joins alike, in the words of what should *happen*. Several needs in one call are answered one by one:

```bash
kit.mjs find "the wait becomes the name" "a list of works that answers the hand" "the hero picture goes on into the next section"
kit.mjs look coil drawer                       # these two moving, as rows of pictures
kit.mjs show coil                              # what it does, its limits, options, markup, still and narrow behaviour, and its source file
kit.mjs add coil --to public/ff-kit            # copies it; the project owns it and may change it
kit.mjs check index.html                       # plays the page: mounts, reduced motion, clean-up
```

`find` knows places too ("an ending for the page", "what we offer", "why one should believe us"): it then lists what does its work there. Experiments come in a short list of their own under the parts. Its order comes from words, and words are a poor judge: **read the lines and rank them yourself**, for this page. When nothing fits it says that, and the moment is yours to make. Do not loosen the words until something comes; do ask again when the plan has changed or something hard turns up while you build.

The picture above the answer says what a thing looks like, not how it moves, so **see it move before you choose, and before you say no** (`look <id>`): the two or three likely ones, never all of them. `show` names the source of the one you lean to, and under *Rather* its neighbours, each with the case in which it is the better choice; for a part you will change or take the idea of, read it. Then do for each screen whichever makes the better page. The rows are equals; none is the default. That it is there, or easy to put in, is no reason to take it; that you did not make it is none to leave it:

| | When |
|---|---|
| **Take it** | It does what the idea needs. Set it in the page's type, colour, timing and words, so that nobody could tell where it comes from, and give it material as good as its example's. Then hold it against the plain screen without it: that may still be better |
| **Change it** | It nearly does. The file is yours: another path, another shape to leave in, another thing that answers the hand |
| **Join two** | One is the matter and one is the occasion; `show` names some under *Joined*. A `carved-bar`, `marbled` or `blind-relief` inside an `opening` is made while the page loads; `live-covers` under `page-hours` shows every page in the same evening; a `hand-over` drops its things into a section of your own; a `waterline` lets one ground run into the next |
| **Think an experiment further** | It tried what your subject does. §2 |
| **Take the idea** | The principle or the technique is right and the form is not. Read the source, keep the reason, write your own |
| **Make your own** | The moment comes from this subject and nothing here is it: a component, a drawing that answers, a shader, a way of getting about. The kit is no measure of how far it may go. Say in half a sentence what yours does that the nearest thing here does not |
| **Leave it out** | The still screen is stronger. Or CSS does the job. Or the page already has its great moment |

Three questions settle most cases. *Does the subject do this?* A drawer suits an archive, not a bakery. *Would the page be poorer without it?* If not, leave it. *Is the good part the mechanism or the example?* The mechanism is yours, the example never is.

`find` says how much a thing asks for. **loud**: the one thing the page is remembered by. **scene**: it carries its section. **quiet**: it stands beside anything. One loud thing to a page; two weaken each other, and four parts in a row are a catalogue, however good each is. That is a reason to give one of them the whole page, not to do without. If the page begins to look like the gallery it was taken from, change what gives it away or take it out.

- **Parts** (`moment`: GSAP and the DOM; `surface`: WebGL and canvas) are installed. How the surfaces are made, and how to make your own: [surfaces](surfaces.md).
- **Experiments** (`idea`) are built anew: §2.
- **Pages to read** (`section`) are single HTML files, each a whole screen put together in a way one would not think of: an ending with lit windows, a menu that is an exposure test, a sky from another place. Look at them, take the construction, and leave the words, colours, faces and pictures. They belong to an example.

**The photographs** in the examples (`photographs/sample-…`, all free to use) show a part at its best. They are not this subject's pictures. `kit.mjs check` fails on a page where one is left. A part with a poor picture is a poor part, so get the picture first ([material](material.md)).

## 2. Experiments

An experiment is one idea for one place in a page (the loader, the bar, the first screen, who they are, what they offer, the work, the proof, what to do, the end), built once to see whether it holds. It was played at two widths and with reduced motion, and no more: **it is not a part**. `add` refuses it, and `kit.mjs check` fails on a page that still is one.

`show <id>` gives what one needs to go on: the turn behind it, how its engine works, what else it could be for three other subjects, what is weak in it, what makes it flat, how to prove it, and what in it is only an example. Then:

1. **Say its turn without its objects.** Not "a tram lights the letters" but "what passes brings the name to light, and the reader drives it". If the sentence is still good, it is yours to use.
2. **Give the turn to your subject.** What does *it* have that passes, carries light, is weighed, is opened? If the answer is a tram again, look at the next one.
3. **Build it for this page**: words in the markup, one place to stop and clean up, the phone as a thought of its own, reduced motion as a finished picture, and the weak point `show` names dealt with.

Two may be joined, an engine may carry another picture (the one unbroken line, the clock's hands, the paper that peels), and an experiment may only have shown you that something is possible. All three are good uses. Two sites that show the same experiment are a failure of this skill.

## 3. Loading

`add` writes the loader (`ff-kit.js`, a module), its stylesheet, the parts, and `ff-kit.bundle.js`, one classic script with everything in it.

- **Plain HTML, also opened from disk:** `<link rel="stylesheet" href="ff-kit/ff-kit.css">` and `<script src="ff-kit/ff-kit.bundle.js" defer></script>`.
- **React, Vue, Svelte, Next:** hand in your own libraries and the parts, mount what the component rendered, return the clean-up.

```jsx
'use client';
import { gsap } from 'gsap';                 // and ScrollTrigger, SplitText from their own files
import { configure, scope } from '../ff-kit/ff-kit.js';
import * as passThrough from '../ff-kit/moments/pass-through.js';
configure({ gsap, ScrollTrigger, SplitText, parts: { 'pass-through': passThrough } });

export function Kit({ children }) {          // children that do not re-render: the parts change their markup
  const root = useRef(null);
  useLayoutEffect(() => scope(root.current), []);
  return <div ref={root}>{children}</div>;
}
```

Importing touches nothing, so server rendering is safe. Without components: `destroyAll()` on leave, `mountAll(root)` on enter. Libraries come from `configure()`, from `window`, from `<meta name="ff-gsap" content="/vendor/gsap/">` (the same for `ff-lenis`), else from jsDelivr at a fixed version; GSAP and Lenis with an integrity hash, Three.js without one, because its module build has none.

Parts read `--dur-*`, `--ease-*`, `--travel-*` and `--stagger-*` from the page (`motion_tokens.mjs` writes them), so they move in its character, and `--ff-ink`, `--ff-ground`, `--ff-accent`, `--ff-c1` to `--ff-c4` for colour.

## 4. What a part promises

- Nothing it hides stays hidden: after 2.5 seconds everything is shown, whatever failed.
- With reduced motion, `<html data-motion="reduce">` or without script the page is complete and still.
- It stops off screen, in a hidden tab, and while `ffKit.pause()` holds the page.
- `destroy()` leaves no triggers, canvases, listeners or loops behind.
- A failure leaves `data-ff-failed="<why>"` on the host and the content in place.

`kit.mjs check` tests these on your page. Whether the part was the right one, it cannot say.

## 5. The stage

`studio` is a lit place for a 3D object: soft boxes the material reflects, a shadow gathered from a light with a size, a tone curve, and a camera with one shot per text. You bring the thing, as a model or as a function that builds it. What makes it look real, in this order:

1. **The surface.** Scanned maps (`assets.mjs material search "brushed aluminium"`), or roughness that varies. A single colour at one roughness is plastic.
2. **Edges.** Nothing real has a sharp one. `slab()` rounds them; a turned form needs a lip, a foot, a thickness.
3. **The light.** `window` for things made by hand, `softbox` for products, `rim` for a dark reveal, `overcast` for places, `dusk` for one strong mood.
4. **The lens.** 70 to 100 mm for objects, 24 to 35 for rooms. Come close: a frame that cuts the thing says more than the thing floating in the middle.
5. **The ground.** The canvas is transparent and the shadow falls on the page's own colour, so the object stands *in* the page.

If it still looks like a demo, use a photograph.

## 6. By hand with GSAP

For a scene no part does: [motion](motion.md) for the score, [motion-craft](motion-craft.md) for the code. In short: one timeline per scene with labels, `gsap.matchMedia()` for width and reduced motion, `gsap.context()` or `useGSAP` for clean-up, pinned triggers made from the top of the page down, one refresh after fonts and pictures are in, `quickTo` for what follows the pointer, exact version numbers.

## 7. Adding to the kit

A part is one file with `export const meta = { gsap: [...], minWidth, pointer, runsStill, near, holds }` and `export default function mount(el, opts, { gsap, tokens, still, whileSeen, three, gone })` that returns `{ destroy() }`; one that waits for something asks `gone()` afterwards, because its element may have left in the meantime. It takes its timing from `tokens`, does nothing narrow or reduced that it does not say, and leaves the element as it found it. Write its entry in `scripts/catalog.json`, with the words somebody would use who does not know its name (`also`) and what they would want it for (`asks`), what it stands for (`means`: the verbs of a subject that this already does, how it feels, for whom) and which of the seventeen things it is about (`about`), say where in a page it works (`place`), how loud it is (`voice`), whether it goes through the whole site or can be how one works (`reach`: `site`, `page`), what it makes with another (`joins`), who can use it and how (`access`), which neighbour is better when (`rather`), and, if it only shows itself in use, how the film has to use it (`play`), put it on a gallery page (`assets/kit/gallery*.html`), run `kit.mjs check` there, and judge it with `kit.mjs look`. It stays only if a strong page would be poorer without it and nobody would write it well in twenty lines; otherwise its id goes under `retired`, with what to do instead, and `find` stops offering it. Code from elsewhere keeps its `origin`, its header and its licence in `assets/kit/licenses/`; pictures and fonts are never covered by the licence of the code around them.
