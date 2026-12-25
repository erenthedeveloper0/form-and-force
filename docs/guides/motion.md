# Motion

Movement is designed with the screen, not added to it. The agent's texts are [motion.md](../../skills/form-and-force/references/motion.md) for the decisions, [motion-craft.md](../../skills/form-and-force/references/motion-craft.md) for GSAP and clean-up, and [creative-coding.md](../../skills/form-and-force/references/creative-coding.md) for shaders and 3D.

## What it is for

| Movement | Example |
|---|---|
| **Opens** | One entrance, once, that shows what the site is about |
| **Tells** | The scroll changes something the reader understands: the object turns, the light goes from morning to evening |
| **Joins** | Two sections or pages share a thing that travels |
| **Answers** | A control responds at once, in the character of the site |

If a movement does none of these, it stays still. A block that fades up as it enters does none of them, hides content, and is the commonest sign of a page nobody directed.

**A budget:** one great scene, two or three supporting ones, quiet answers everywhere, and a still screen after each scene. In something people use all day, almost nothing moves.

## The means

The simplest one that carries the idea is the right one.

| Wanted | Used |
|---|---|
| States, small answers | CSS transitions |
| Something tied to its own passage through the view | CSS `animation-timeline`, with a plain fallback |
| Several actors, pinned or scrubbed | GSAP with ScrollTrigger |
| Text by line or letter | GSAP SplitText |
| One layout into another, one page into the next | GSAP Flip, View Transitions |
| Smooth scrolling | Lenis, only when a scene needs it |
| Pictures that dissolve, bend, are lit | A WebGL surface from the kit, or a shader |
| An object or a place | Three.js |

GSAP, Lenis and Three.js are loaded only by the parts that need them, from your own copy or from jsDelivr at fixed versions.

## Character

Things in one site move alike. `motion_tokens.mjs` turns one decision into a set of durations, curves, travel, stagger and a spring, as custom properties that the page and the kit's parts read:

```bash
node motion_tokens.mjs --action glide --flow bound
node motion_tokens.mjs --weight 0.7 --time 0.3 --space 0.2 --flow 0.6
```

The eight actions come from Laban's movement analysis: dab, flick, glide, float, punch, slash, press, wring.

## Reduced motion

A visitor who asks for less movement gets the finished state of every scene, a cut or a short fade. Nothing on the page depends on having moved. The kit's parts do this by themselves, and `look.mjs` opens every page once more with the setting on and names what never appears.

## Seeing it

A still cannot show timing, so the agent films it:

```bash
node motion_strip.mjs index.html --trigger scroll:1800-4200
node motion_strip.mjs index.html --trigger "click:.menu-button" --interrupt 120 --exit undo
```

The result is a strip of frames with times, and a list of what really animated, for how long and on which curve. Whether triggers still fire after a route change, twice in a row, interrupted, and by touch is checked by `interaction_check.mjs`.

What no film shows is how a movement feels under a thumb. Try the page on a telephone.
