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

**A budget:** one great scene, or one great behaviour that is in everything; two or three supporting ones; quiet answers everywhere; and a still screen after each scene. In something people use all day, almost nothing moves.

## Before the code

The agent is asked to work as a motion designer first. It writes two short lists: **the cast** (what could move here, what it is made of, who leads and who follows because of it) and **the score** (the scene as beats in words, with times). A scene that is dull as a sentence will be dull as a timeline. [motion.md](../../skills/form-and-force/references/motion.md) then has what gives a movement life, with numbers: spacing, anticipation, overlap, follow-through, order, momentum, and the hold that most scenes leave out.

## The opening

A loader is worth having when something really has to arrive. Then it is the first form of something that stays: a drop that becomes the name, an outline that becomes the product. It follows what has really loaded, has a longest time, runs by the clock and not by frames, ends at a key or a click, and comes once in a session. `kit.mjs look opening` shows one built this way.

## What the scroll is

Before any single join the skill asks for one answer for the whole page: what does the wheel do here? It can be a **walk** through one place, a **clock** in which time passes, a **depth** one goes down into, a **hand** that takes away or unfolds, a **making** in which one thing is put together, a **line of thought** that runs through every section, or **only a page** that is read. Each has its own care: a depth needs a way back up, and what a hand has done has to come undone when one scrolls back. Five effects in five sections are none of these.

## From one thing to the next

What goes on from one section into the next is decided in the plan, because it changes both: the first has to end with what the second begins with. A transition is made of what the two have in common. If there is nothing, a cut is better.

| Both sides share | For example |
|---|---|
| A picture | The photograph of the first screen draws itself in to its place beside the next text |
| A place inside it | One goes in through the window, or comes back out |
| An edge | The next section lies over the last, which sinks and darkens |
| Small things | What stood among the words lands in the list below |
| A line, a light, a ground | A route is drawn on; the evening in the picture becomes the colour of the page; one world stands behind every section |

Two or three such joins carry a page, and cuts are the rests between them. [motion.md](../../skills/form-and-force/references/motion.md) has all nine and the parts that make them, and [motion-craft.md](../../skills/form-and-force/references/motion-craft.md) three that need no library: they use `position: sticky` and a CSS view timeline, and a browser without it shows two complete sections.

## The means

The idea chooses the means. Where two of them carry it equally well, the simpler one is right.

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

A still cannot show timing, so the agent films it. `look.mjs` shows every way from one section into the next, and every scene that is held, in `scroll.jpg` without being asked. For one movement alone:

```bash
node look.mjs index.html --only scroll                                  # only the joins; scroll-phone for a phone
node motion_strip.mjs index.html --trigger load --span 4000 --rate 1   # the opening, at its real speed
node motion_strip.mjs index.html --trigger scroll:1800-4200
node motion_strip.mjs index.html --trigger "click:.menu-button" --interrupt 120 --exit undo
```

The result is a strip of frames with times, and a list of what really animated, for how long and on which curve. Whether triggers still fire after a route change, twice in a row, interrupted, and by touch is checked by `interaction_check.mjs`.

What no film shows is how a movement feels under a thumb. Try the page on a telephone.
