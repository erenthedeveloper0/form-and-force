# The kit

Parts that are hard to get right, and already are: type made of liquid, words written by a pen, a paragraph that runs round a thing's outline, a wall one goes through, galleries with weight, openings that become the page, lit stages. It is here so that the hard thing can be excellent today. It does not decide what the page is.

It is small on purpose. Whatever you can write well in twenty lines is not in it: a headline from behind a mask, a picture that opens, tabs, a slider, a before and after, a drawer. For those, [motion-craft](motion-craft.md) has the technique, and the page has the reason.

## 1. When the hard thing comes up

You have an idea and a moment for it. Before writing something difficult from nothing, spend a minute here. Ask for what should *happen*, in the words of this subject:

```bash
kit.mjs find "a gallery one can turn"          # what answers, why it works, what it needs, what it is not for
kit.mjs look coil procession                   # the parts moving, as rows of pictures: open them with Read
kit.mjs show coil                              # markup, options, still and narrow behaviour
kit.mjs add coil --to public/ff-kit            # copies it; the project owns it and may change it
kit.mjs check index.html                       # plays the page: mounts, reduced motion, clean-up
```

`find` says how much each part asks for. **loud**: the one thing the page is remembered by. **scene**: it carries its section. **quiet**: it stands beside anything. When nothing fits it says that, and lists the nearest only by name. That is an answer: the moment is yours to make. Do not ask again with looser words until something comes.

A sentence cannot show a movement, so **look before you choose, and before you say no**. Then do whichever makes the better page. The rows are equals; none is the default:

| | When |
|---|---|
| **Take it** | It does what the idea needs. Set it in the page's type, colour, timing and words, so that nobody could tell where it comes from |
| **Change it** | It nearly does. The file is yours: another path, another shape to leave in, another thing that answers the hand |
| **Put two together** | One is the matter and one is the occasion. A `liquid-mark` inside an `opening` grows as the page loads; the name it becomes stands under a `procession`; a `waterline` lets one ground run into the next |
| **Take the idea** | The principle is right and the form is not. Read the source, keep the reason, write your own |
| **Make your own** | The moment comes from this subject and nothing here is it. This is often the best answer for the one thing the page is remembered by. The parts are also there to be read: how a field morphs, how a line is thrown, how a scene is measured |
| **Leave it out** | The still screen is stronger. Or CSS does the job. Or the page already has its great moment |

A part is never used because it is here, and never refused because it is here. One great moment to a page; the others support it. Two loud ones weaken each other. If the page begins to look like the gallery it was taken from, change what gives it away or take it out.

- **Parts** (`moment`: GSAP and the DOM; `surface`: WebGL and canvas) are installed.
- **Pages to read** (`section`, `composition`) are single HTML files with one unusual way to put something: a price as a line, a menu that is a page, a building cut open. Look at them, take the construction, leave the words, colours, faces and drawings. They belong to an example.

Every drawing in the kit is a stand-in for the picture this subject deserves. `kit.mjs check` fails on a page where one is left. A part shown with a poor picture is a poor part, so get the picture first ([material](material.md)).

## 2. Loading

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

## 3. What a part promises

- Nothing it hides stays hidden: after 2.5 seconds everything is shown, whatever failed.
- With reduced motion, `<html data-motion="reduce">` or without script the page is complete and still.
- It stops off screen, in a hidden tab, and while `ffKit.pause()` holds the page.
- `destroy()` leaves no triggers, canvases, listeners or loops behind.
- A failure leaves `data-ff-failed="<why>"` on the host and the content in place.

`kit.mjs check` tests these on your page. Whether the part was the right one, it cannot say.

## 4. The stage

`studio` is a lit place for a 3D object: soft boxes the material reflects, a shadow gathered from a light with a size, a tone curve, and a camera with one shot per text. You bring the thing, as a model or as a function that builds it. What makes it look real, in this order:

1. **The surface.** Scanned maps (`assets.mjs material search "brushed aluminium"`), or roughness that varies. A single colour at one roughness is plastic.
2. **Edges.** Nothing real has a sharp one. `slab()` rounds them; a turned form needs a lip, a foot, a thickness.
3. **The light.** `window` for things made by hand, `softbox` for products, `rim` for a dark reveal, `overcast` for places, `dusk` for one strong mood.
4. **The lens.** 70 to 100 mm for objects, 24 to 35 for rooms. Come close: a frame that cuts the thing says more than the thing floating in the middle.
5. **The ground.** The canvas is transparent and the shadow falls on the page's own colour, so the object stands *in* the page.

If it still looks like a demo, use a photograph.

## 5. By hand with GSAP

For a scene no part does: [motion](motion.md) for the score, [motion-craft](motion-craft.md) for the code. In short: one timeline per scene with labels, `gsap.matchMedia()` for width and reduced motion, `gsap.context()` or `useGSAP` for clean-up, pinned triggers made from the top of the page down, one refresh after fonts and pictures are in, `quickTo` for what follows the pointer, exact version numbers.

## 6. Adding to the kit

A part is one file with `export const meta = { gsap: [...], minWidth, pointer, runsStill, near, holds }` and `export default function mount(el, opts, { gsap, tokens, still, whileSeen, three, gone })` that returns `{ destroy() }`; one that waits for something asks `gone()` afterwards, because its element may have left in the meantime. It takes its timing from `tokens`, does nothing narrow or reduced that it does not say, and leaves the element as it found it. Write its entry in `scripts/catalog.json`, with the words somebody would use who does not know its name (`also`), say how loud it is (`voice`), put it on a gallery page (`assets/kit/gallery*.html`), run `kit.mjs check` there, and judge it with `kit.mjs look`. It stays only if a strong page would be poorer without it and nobody would write it well in twenty lines; otherwise its id goes under `retired`, with what to do instead, and `find` stops offering it. Code from elsewhere keeps its `origin`, its header and its licence in `assets/kit/licenses/`; pictures and fonts are never covered by the licence of the code around them.
