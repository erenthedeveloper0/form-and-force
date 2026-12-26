# Component craft: interactive components that work and belong

How to build the components a visitor operates (navigation, sliders, galleries, accordions, filters, transitions, buttons, cursors, loaders, forms) so that they work every time and look made for this project. The atlas ([component-atlas.md](component-atlas.md)) says what each component needs; this file says how a premium one is built. Nothing here is a design to copy: the form always comes from the project's device.

## Contents
1. Two layers
2. The interaction foundation
3. Visual construction for this project
4. Reasoning before building
5. Navigation
6. Image and media components
7. Sliders, marquees and scroll-driven sections
8. Disclosure, tabs, filters and forms
9. Buttons, hover, cursors, text and loaders
10. Finish checklist
11. Traps

---

## 1. Two layers

Every interactive component is two things built separately and joined deliberately.

| Layer | What it is | Who it belongs to |
|---|---|---|
| **A. The interaction foundation** | State, events, focus, semantics, input modes, the animation lifecycle, clean-up, gestures, transitions between states, loading and errors | Every project. It is engineering, and it is the same quality bar everywhere |
| **B. The visual construction** | Shape, scale, material, type, image, the motion character, how it sits in the composition | This project only. It comes from the device and the design language |

Build A first, test it with the visuals stripped away, then dress it. A component whose behaviour lives inside its decoration breaks when the decoration changes, and a component whose decoration comes from a library demo looks like every other site using it. Premium component sites publish the same separation: a dependable behaviour underneath, and a visual layer meant to be restyled.

## 2. The interaction foundation

- **One state, written once.** Model the component's states and the events that move between them (closed → opening → open → closing). Write the state in one place, as an attribute the CSS selects on (`data-state="open"`, `aria-expanded="true"`), and derive everything else from it. Two sources of truth disagree under interruption.
- **Events.** Use pointer events, not separate mouse and touch handlers. Delegate from a stable parent when items are added later. Listeners on `scroll`, `touchmove` and `wheel` are passive unless they must cancel. Every listener added has a removal, or an `AbortController` signal.
- **Focus.** Focus moves only when the person asked for something that moves it (opening a dialog or menu), returns to the trigger when it closes, is never lost to `body`, and is always visible. Contain it in modal layers; never in non-modal ones.
- **Semantics.** A native element first (`button`, `a`, `details`, `dialog`, `input`). Otherwise the matching ARIA pattern, complete: name, role, value, and the keyboard model that pattern promises ([accessibility.md](accessibility.md)).
- **Input modes.** Test `(hover: hover)` and `(pointer: fine)` rather than widths. Hover may enrich; it may never be the only way to learn or do something. Touch targets are 44 px for primary actions.
- **The animation lifecycle.** Animations start from the current value, so a reversal halfway is smooth. A new action cancels or retargets the running one; nothing queues. The settled state is the base style, so the component is correct with JavaScript off and with reduced motion on.
- **Clean-up.** Observers disconnected, timelines and triggers killed, loops cancelled, listeners removed, when the component or its view goes away ([motion-craft.md](motion-craft.md) §16). Mounting twice must not double anything.
- **Gestures.** Drag has a threshold before it starts, momentum that ends on a snap point, keyboard and button equivalents, and does not block vertical page scroll on touch (`touch-action`).
- **Loading and errors.** Every component that fetches or waits has a loading state that holds its size, an error state that says what happened and offers a way on, and an empty state.

## 3. Visual construction for this project

The visual layer answers to the direction, never to the library.

- **From the device.** If the device is "the plan drawn to scale", the slider's track is a scale, its handle a vessel; if it is a type system, the navigation is set in it. A component that could be pasted into any site has not been constructed.
- **From the language.** Its radii, rules, grounds and shadows are the system's tokens; its motion is the project's character ([motion.md](motion.md)), at the amplitude of its role.
- **From the composition.** It is placed and scaled as part of the scene, not dropped into a container. A gallery's rhythm is the page's rhythm.
- **Premium is in the details that move.** How a state change is staged (what answers first, what follows), how an image is masked as it enters, how a hover anticipates without lag, how a drag feels at its edges: these are where a component reads as crafted. Decoration added on top is not.

## 4. Reasoning before building

Answer these for each significant component before writing it:

1. **Purpose:** what the visitor needs to do or learn here.
2. **The visual problem:** what is hard about showing it (too many items, unequal content, a sequence, a comparison).
3. **Composition:** where it sits in the scene and how large it is.
4. **Media:** which images or media it carries, and how they are cropped.
5. **Interaction:** the visitor's verb and its object; the keyboard and touch versions.
6. **Connection to the system:** which token, rule or device it expresses.
7. **Motion:** its role, what leads, what stays still, the reduced version.
8. **Small screens:** what it becomes at 390, not merely how it shrinks.

A component that cannot answer 1 and 6 is decoration. One that cannot answer 5 and 8 is unfinished.

## 5. Navigation

Mega menus, overlay menus, drawers, sticky and scroll-aware headers, in-page indexes.

- **Premium means:** the menu reveals in a staged order (panel, then groups, then items), direction follows the pointer's travel between top-level items, the current location is always stated, and the narrow version is composed rather than a list in a drawer.
- **Foundation:** a button with `aria-expanded` and `aria-controls`; Escape closes and returns focus; a short delay before opening on hover and a longer one before closing, so diagonal travel does not close it; arrow keys inside large menus; the page behind is inert while a full overlay is open; scroll is locked without a jump.
- **Already made:** `live-covers` (the pages themselves as the menu), `menu-bands` (a band for each chapter), `necked-tabs` (links in sight, one shape), `track-mark` and `bar-to-end` (a header that becomes the ending), `thumb-index` (one long page). `kit.mjs show <id>` says which when.
- **Narrow screens:** the trigger reachable by thumb, targets at 44 px, the overlay closing on route change.
- **Verify:** `interaction_check.mjs` with an open, Escape and route entry at every width ([motion-craft.md](motion-craft.md) §15).

## 6. Image and media components

Galleries, focus and collage cards, lightboxes, media that scales on scroll, video players.

- **Premium means:** images enter with a reveal that belongs to the device (a crop that opens, a mask, a scale from slightly larger), focus states that let one image lead while others recede, and sequencing by distance and ratio.
- **Foundation:** images are visible without the script; a lightbox is a dialog (focus inside, Escape, focus returns, arrows between items, the count stated); a hover preview has a tap equivalent; media that scales on scroll is scrubbed only where reduced motion is off and becomes a still image otherwise.
- **Video:** muted and inline for autoplay, paused off screen and when the tab is hidden, a visible pause control past five seconds, a poster that holds the layout, captions for speech.
- **Verify:** the audit's image facts (out of proportion, shown larger than the file) and the reveal probe; a hover-and-tap entry in the inventory.

## 7. Sliders, marquees and scroll-driven sections

Draggable sliders, carousels, card stacks, marquees, pinned and scrubbed scenes.

- **Premium means:** drag with inertia that settles on a snap point, the next item visibly waiting at the edge, progress shown, and motion whose speed answers the gesture.
- **Foundation:** previous and next buttons and keyboard arrows as well as drag; the carousel pattern's roles when it is one (`aria-roledescription`, a label per slide, a live region only when the person moved it); nothing auto-advances without a pause control; a marquee pauses on hover and focus, stops under reduced motion, and duplicates its content with `aria-hidden` on the copy.
- **Scroll scenes:** pinned sections have an end, release the scroll cleanly, recompute on resize and after fonts and images load, and are replaced by a readable sequence under reduced motion. One scroll library at most.
- **Verify:** a drag entry (`drag:<sel>:<dx>,<dy>`) and a key entry in the inventory; the strip with `--trigger scroll`.

## 8. Disclosure, tabs, filters and forms

Accordions, tabs, dropdowns, tooltips, filters and sorting, multi-step and validated forms.

- **Premium means:** height that animates without layout thrash (a grid-rows transition or a measured transform), content that arrives after the container opens, filters whose results move to their new places instead of being replaced, validation that guides instead of scolding.
- **Foundation:** disclosure buttons with `aria-expanded` that always agree with what is shown; tabs with one selected tab, arrow keys between tabs and panels labelled by their tab; filters that change the URL so a result can be shared, announce the count, and have an empty state; tooltips that open on focus as well as hover and never hold the only copy of information; form fields with visible labels, errors linked to their fields, and nothing lost on an error.
- **Already made:** a few large questions as a scene of their own: `ghost-answer-form`, with sending, sent, wrong and failed. A login, a checkout, a settings page: write them plainly and fast.
- **Verify:** the generic probes test disclosure, tabs and dialogs on every page; add the filter and form paths to the inventory.

## 9. Buttons, hover, cursors, text and loaders

Small components carry a large share of perceived quality and of defects.

- **Buttons and hover:** an answer within 100 ms, a pressed state, a focus state as designed as the hover. Effects that stretch, ripple or fill run on transform and opacity, can be interrupted, and leave the label readable at every moment. A hover-only effect on a touch device does nothing; that is fine only when it carries no meaning.
- **Custom cursors:** only where the pointer is a fine one; the system cursor stays for text and inputs; the follower runs on transform, stops when the pointer leaves the window, and is absent under reduced motion. A cursor that hides the real one or lags behind it is a defect.
- **Text animation:** split text keeps an accessible copy (the original string on the parent, the pieces hidden from assistive technology), reflows on resize, and ends as plain text. Typing, scrambling and character-by-character reveals are short and once.
- **Loaders:** only with a real wait (assets that must stream, a ritual that is the concept); honest progress or an honest indeterminate state; a skip; never on a return visit within the session ([motion.md](motion.md)).

## 10. Finish checklist

In addition to the quality checklist in [component-architecture.md](component-architecture.md) §10:

- [ ] Every state reachable and leavable by pointer, touch and keyboard; none needs hover.
- [ ] Every state change animates from the current value; reversal halfway is smooth; a fast double action lands in a valid state.
- [ ] State, ARIA and the visible result agree after every action.
- [ ] Nothing is set up twice; nothing grows after repeated use or a route change.
- [ ] Reduced motion keeps every function and every piece of content.
- [ ] At 390 the component is composed for the narrow screen and its targets are large enough.
- [ ] Loading, empty and error states exist and hold the layout.
- [ ] It costs no long task on interaction and no layout shift.
- [ ] Its look comes from this project's language, and the spec says how.
- [ ] `interaction_check.mjs` passes for it at every width, repeated, interrupted and reduced.

## 11. Traps

- **The library demo.** A component taken whole from a library or a resource site, restyled only in colour. It proves someone else's craft, and its licence usually forbids redistribution anyway.
- **Effect before job.** A magnetic button on a form's submit, a 3D carousel for three items, a cursor follower on a reading page.
- **Hover as the content.** Information or navigation that exists only under a pointer.
- **The silent second initialisation.** An inline script and a framework both set up the same component; every action then fires twice.
- **Animation as the only path to visible.** Content hidden by CSS until a script reveals it, and never revealed when the script fails, the observer misses, or reduced motion is on.
- **Unbounded motion.** Loops, marquees and followers that run off screen, in hidden tabs and under reduced motion.
