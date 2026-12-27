# Motion

Work as a motion designer first and an engineer second: decide what moves, why, how heavy it is and in what order, then write the tween. Engineering, with code: [motion-craft](motion-craft.md). Shaders and 3D: [creative-coding](creative-coding.md).

## Contents
1. What motion is for
2. The cast and the score
3. Character
4. What gives a movement life
5. The opening, and waiting
6. From one thing to the next
7. Which means
8. Held in every scene
9. Look at it

## 1. What motion is for

1. **To open**: one entrance, once, that shows what the site is about.
2. **To tell**: the scroll changes something the reader understands: an object turns to its other side, morning becomes evening, the plan becomes the building.
3. **To join**: two sections or pages share a thing that travels, so nobody gets lost.
4. **To answer**: a control responds at once, in the character of the site.

A movement that does none of these is left out. Fading up every block as it enters is the commonest sign of a page nobody directed; it also hides content. Text may simply be there.

**A budget.** One great scene, or one great behaviour that is in everything; two or three supporting ones; quiet answers everywhere. The great one gets the pin, the timeline and most of the time. After a scene, a still screen: what follows a movement is seen against it. On some subjects the budget is nothing but good answers, and that is a decision too.

## 2. The cast and the score

Before code, two short lists.

**The cast.** What on this screen could move, and what is it in the world of the page: a door, paper, a boat, light, a voice? Give each a weight and a material. One leads; one or two follow because of it; the rest stand still. What stands still is what makes the movement visible.

**The score.** The scene as beats, in words, with times: *0 the lid gives a little · 0.2 it lifts · 0.4 light falls in · 0.75 the tools swing · 0.9 the name is set down · 1.7 rest.* If it is dull as a sentence it will be dull as a timeline. Every beat has a cause: the light falls in *because* the lid has gone, so it starts inside the lid's movement and not after it.

```js
const t = gsap.timeline({ defaults: { ease: 'power3.inOut' } });
t.to('.lid', { yPercent: 1.5, duration: 0.2, ease: 'power2.out' }, 0)                     // anticipation: it gives before it goes
 .to('.lid', { yPercent: -104, duration: 1.1 }, 0.2)                                       // the lead, the heaviest thing, on one curve
 .from('.light', { autoAlpha: 0, duration: 0.9, ease: 'none' }, 0.4)                       // caused by the lead, so inside it
 .fromTo('.tool', { rotation: 6 }, { rotation: 0, duration: 1.5, ease: 'elastic.out(1, 0.4)', stagger: { each: 0.06, from: 'end' } }, 0.75)   // they hang, so they swing
 .from('.name > *', { yPercent: 108, duration: 0.8, ease: 'expo.out', stagger: 0.07 }, 0.9);   // the voice, when the hands are nearly still
```

## 3. Character

Choose one and stay with it. It decides every number below.

| | Moves like | Curves and times |
|---|---|---|
| **Heavy** | stone, doors, a crane | `power3.inOut`, 0.9 to 1.6 s, slow to start, never past its mark |
| **Exact** | a machine, a shutter, a ruler | short, linear or `steps()`, everything lands on one beat |
| **Elastic** | what is hung, stretched or held by a hand | springs; it passes its mark and comes back, less each time |
| **Drifting** | water, smoke, light | slow, sines out of step with each other, never quite at rest; for light and matter, not for text |
| **Cut** | film, a slide projector | no tween: hard changes in a rhythm, with holds |
| **Spoken** | a person | phrases with pauses, quick little words and one long one |

`motion_tokens.mjs --action press|dab|flick|float|…` prints a matching set of durations, curves and springs, and the kit's parts read them.

## 4. What gives a movement life

| Principle | What it does | In code |
|---|---|---|
| **Spacing** | The same second can be heavy or light: weight is where the frames lie close together | The curve. Ease-out for what arrives, in-out for what crosses the screen, ease-in only for what leaves the frame |
| **Size and distance** | Big things and long ways take longer, but not in proportion | Twice the way, about 1.4 times the time |
| **Anticipation** | The body gathers before it goes, so the eye is there in time | 80 to 200 ms, 1 to 3% the other way. For leads only, never on a control's answer |
| **Overlap** | One gesture instead of a queue | The next begins at 50 to 70% of the one before: `'<0.12'`, `'-=0.4'`. Two tweens end to end are a stop |
| **Follow-through** | What is attached arrives after what it hangs on | The child gets its own softer spring, or `quickTo` with a longer time; speed becomes a lean, stopping becomes a swing |
| **Overshoot** | Says that a thing is elastic or thrown | 2 to 6% for things, none for text, panels and stone |
| **Order** | A stagger is a direction of attention | From the cause outward (delay by distance), or in reading order. 40 to 90 ms apart, each gap a little shorter |
| **Arcs** | Hands and hanging things do not go in straight lines | Different curves on x and y, or a path |
| **Contrast of pace** | Fast is fast only beside slow | One quick thing inside a slow scene; a hard cut after a long move |
| **The hold** | The time in which it is looked at | At the end of each beat, as long as the reading takes. Most scenes are ruined by leaving it out |
| **Momentum** | The hand's speed goes on into the thing | Keep the velocity on release, let it run down (`v *= exp(-dt * 2.5)`), and choose the place to rest from where it would have stopped |

Judge by the last third: how a thing comes to rest says what it is made of.

## 5. The opening, and waiting

A loader is worth having when something really has to arrive: a scene, a film, large pictures, faces the first screen stands on. Then it is **the first form of something that stays**. Say in one sentence what each mark of the loader turns into: *the bar is the stone, the stone is the name; the name goes to its place.* If a mark turns into nothing, it is only in the way.

**Find it on the first screen**, not in a list of loaders. What there could have begun as something smaller, flatter, blanker or seen from its side? The mark, the headline already in its place, the picture as a blank sheet, the horizon, a thing one takes for a line until it turns, a dot for every work.

What strong ones have in common:

- **It begins nearly empty**, with one thing, and adds nothing that is not needed later.
- **One object, no cut.** It changes state two or three times (line, slab, name) and is never swapped for another.
- **One change of direction or of dimension** carries the surprise: a row that turns into a column, a line that opens to a disc. A second one weakens it.
- **A rest before the turn**, a tenth to a third of a second, so that the eye has taken the thing for what it seems to be.
- **The words come last**, when the thing has landed, and the page has begun to move before the cover has gone.
- **It comes back.** The gesture of the opening is used once more in the page: in a list, in a hover, at the end.
- **A number only if it means something** where it stops: the weight, the year, the pieces that have arrived.

**It is honest and short.** Its state follows what has truly arrived, a failure counts as done, there is a longest time, and a key or a click ends it. From the first movement to a page one can use: about two and a half seconds when everything is there at once, three and a half as a rule. It runs by the clock and not by frames, or a slow machine waits longest. Once in a session, and not at all when the page is ready anyway or people come back daily.

`opening` in the kit does the honest part and the way to the place; what stands inside it is yours. `carved-bar`, `from-the-edge`, `liquid-mark`, `marbled`, `darkroom`, `held-to-light` and `slit-sheet` can stand there and are finished when the page is; `dots-to-works` is an opening by itself. `kit.mjs look opening carved-bar from-the-edge dots-to-works` shows them as the page loads. `--ff-loaded` runs from 0 to 1 for whatever you draw yourself.

## 6. From one thing to the next

**First decide what the scroll is on this page.** One answer for the whole of it, before any single join: the wheel means something here, as a handle does.

| The scroll is | So on the way down | Take care |
|---|---|---|
| **A walk** | One place, a camera that goes through it; sections are stops | Words stand still while they are read |
| **A clock** | Time passes in one frame: light, growth, wear, years | Something must be different at every stop, also in a still |
| **A depth** | Down, in, under; the ground is the same all the way | Say how deep one is, and give a way back up |
| **A hand** | It takes away, unfolds, winds up, sorts, lays down | What has been done stays done, and scrolling back undoes it |
| **A making** | One thing is assembled from the first screen to the last | Each part must be worth its own screen |
| **A line of thought** | One sentence or drawing goes on through every section | The line never waits for the pictures |
| **Only a page** | It is read; cuts, and one great scene | Then the signature lies elsewhere, and is stronger for it |

What the scroll does at the first screen it does at the last, further on. Five effects in five sections are none.

A transition is made of what both sides have in common. Find that first; the effect follows. If there is nothing in common, cut.

| Both sides share | What one sees | Made with |
|---|---|---|
| **A picture** | The photograph of the first screen draws itself in to its place beside the next text | [motion-craft §10](motion-craft.md); through several sections `staged-subject` |
| **A place inside it** | One goes in through the window, the letter, the one work among hundreds; or comes back out | `pass-through`, `letter-flood`, `one-of-many`; a `clip-path` that opens |
| **An edge** | The next lies over the last, which sinks and darkens; the edge swings, tears, bleeds | `position: sticky`; `waterline`, `material-seam`, `hanging-threads` |
| **Small things** | What stood among the words lands in the list below | `hand-over`, or Flip between two places |
| **A line** | A route, a thread, a rule is drawn on from one to the next | One SVG across both, its dash on a scrub |
| **Light** | The evening in the picture becomes the ground of the page | One ground colour on a scrub, the ink with it |
| **The ground** | One world behind every section: the wall one digs down, the sky one falls through | One canvas fixed behind the page, its camera on the scroll |
| **A direction** | The walk sideways ends at the wall one then goes down | `long-take` |
| **The matter** | The picture becomes its drawing, its words, the next picture | `to-drawing`, `set-in-words`, `disperse`, `image-dissolve` |

- **See the scroll as one piece.** Cuts are the rests in it. Two or three joins that carry something, one of them the invention; the same trick at every edge is a mannerism, and so is a pin at every section.
- **It is a picture at every position**, because people stop anywhere. Look at the middle: that is where words cross the picture and half the screen is blank.
- **The thing travels alone.** Words arrive when it has come to rest, or stand clear of its way. A ground drawn behind words moves as fast as they do, and goes its own way when they have left.
- **Distance is its duration.** A join takes about a screen of scrolling, comes to rest before the reader has to read, and lets go at once. What is scrubbed starts and stops with the hand; what plays by itself is started by the scroll and runs in its own time.
- **On a phone** it is shorter, simpler or a cut. The thing that travels may be the same, its way seldom is.

Between pages: one shared picture (`@view-transition { navigation: auto }`) tells more than a cover; a cover is for when nothing is shared.

## 7. Which means

| Wanted | Use |
|---|---|
| States, small answers, a simple entrance | CSS transitions; `@starting-style` |
| Something tied to its own passage through the view | CSS `animation-timeline: view()` with a plain fallback, or GSAP |
| A scene with several actors, pinned or scrubbed | GSAP timeline and ScrollTrigger |
| Text that arrives by line or letter | GSAP SplitText, with the text still readable for screen readers |
| A layout that changes into another | GSAP Flip, or View Transitions |
| One page into the next | View Transitions, with one shared element |
| Smooth scrolling | Lenis, only when scenes need it; native scrolling is the default |
| Pictures or type that dissolve, bend, flow, are lit | A surface from the kit, or your own shader |
| An object or a place | Three.js |
| A hand that throws, drags, pulls | Pointer events and a spring; real inertia, real limits |

Go down the list as far as the idea asks, and no further. Choosing the idea by the row one can write quickest is how pages come to look alike.

## 8. Held in every scene

- Animate `transform`, `opacity`, `clip-path`, `filter` sparingly, and uniforms. Never layout properties in a loop.
- Scrubbed scenes are complete at every position, also when somebody stops halfway or jumps by keyboard. `scrub: 0.5` to `1` gives them weight.
- Pin once or twice in a page. A pinned scene lasts one to three screens.
- Media load before their scene plays. Cap a canvas at 1.5 device pixels, pause what is off screen, dispose on leaving.
- **Reduced motion** gets the finished state of every scene, or a cut or a short fade in its place. Nothing depends on having moved.
- Anything that moves by itself for more than five seconds beside text can be paused.
- No scroll-jacking that takes the wheel away, and the system's pointer stays.

## 9. Look at it

A still cannot show timing. `look.mjs` films every join between two sections and every held scene in five moments (`scroll.jpg`); `motion_strip.mjs <page> --trigger scroll:1800-4200` gives one scene closely, `--trigger "hover:.card"` or `click:` an answer. What has not been seen as frames has not been judged: say so. Read them for these:

- Cover the text: can one say which thing leads, and what follows because of it?
- Is there a frame where everything has the same speed? That is where it feels like software.
- Is the last beat held, and is the last frame a picture you would keep?
- Take the weakest movement out and play it again. Better? Then it stays out.
