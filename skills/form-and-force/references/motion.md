# Motion

Decide how things move in this world before you write a tween. Engineering, with code: [motion-craft](motion-craft.md). Shaders and 3D: [creative-coding](creative-coding.md).

## What motion is for

1. **To open**: one entrance, once, that shows what the site is about.
2. **To tell**: the scroll changes something the reader understands: an object turns to its other side, the light goes from morning to evening, the plan becomes the building.
3. **To join**: two sections or pages share a thing that travels, so the reader does not get lost.
4. **To answer**: a control responds at once, in the character of the site.

If a movement does none of these, leave it still. Fading up every block as it enters is the commonest sign of a page nobody directed; it also hides content. Text may simply be there.

## A budget

One great scene, two or three supporting ones, quiet answers everywhere. The great scene deserves pinning, a timeline and a week of a person's attention; give it the same share of yours. After a scene, a still screen.

## Character

Choose one and stay with it: *heavy* (long, late, `power3.inOut`), *exact* (short, linear or stepped), *elastic* (springs, only for things that are elastic), *drifting* (slow, never quite at rest, on light and water rather than on text), *cut* (no tween at all: hard changes in rhythm). `motion_tokens.mjs --action press|dab|flick|float|…` prints a matching set of durations, curves and springs.

Answers 120 to 250 ms. Entrances 500 to 900 ms, decelerating. Scenes are as long as the scroll, with `scrub: 0.5` to `1` for weight. Offsets between related things 40 to 90 ms.

## Which means

| Wanted | Use |
|---|---|
| States, small answers, a simple entrance | CSS transitions; `@starting-style` |
| Something tied to its own passage through the view | CSS `animation-timeline: view()` with a plain fallback, or GSAP |
| A scene with several actors, pinned or scrubbed | GSAP timeline and ScrollTrigger |
| Text that arrives by line or letter | GSAP SplitText, with the text still readable for screen readers |
| A layout that changes into another | GSAP Flip, or View Transitions |
| One page into the next | View Transitions (`@view-transition { navigation: auto }`), with one shared element |
| Smooth scrolling | Lenis, only when scenes need it; native scrolling is the default |
| Pictures that dissolve, bend, are lit | A WebGL surface from the kit, or your own shader |
| An object or a place | Three.js |
| A hand that throws, drags, pulls | Pointer events and a spring; real inertia, real limits |

The lowest row that carries the idea is the right one.

## Quality

- Animate `transform`, `opacity`, `clip-path`, `filter` sparingly, and uniforms. Never layout properties in a loop.
- Scrubbed scenes are complete at every position, also when somebody stops halfway or jumps by keyboard.
- Pin once or twice in a page. A pinned scene lasts one to three screens and shows progress.
- Media load before their scene plays. Cap the pixel ratio at 2, pause what is off screen, dispose on leaving.
- **Reduced motion** gets the finished state of every scene, or a cut or a short fade in its place. Nothing depends on having moved.
- Anything that moves by itself for more than five seconds beside text can be paused.
- No scroll-jacking that takes the wheel away, no loader that waits for nothing, no custom cursor that hides the pointer from people who need it.

## Look at it

A still cannot show timing. `motion_strip.mjs <page> --trigger scroll:1800-4200` gives a scene as a strip of frames, `--trigger "hover:.card"` or `click:` an answer. Every frame should be a picture you would keep; the ones that are not show where the scene is loose.
