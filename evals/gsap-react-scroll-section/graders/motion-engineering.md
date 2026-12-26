---
type: llm
focus: { source: file, path: src/components/HowItWorks.tsx }
weight: 2
---

The sequence may be written by hand with GSAP, or it may be a part of the project's ff-kit folder: an element with data-ff="staged-subject" (or another part), mounted with scope() or mountAll() from ff-kit.js and stopped when the component unmounts. Both are right. The kit registers ScrollTrigger, pins a wrapper and animates its children, leaves the steps stacked without a pin under reduced motion and wherever a step is taller than the screen, and reverts everything when it is stopped, so a kit part needs no code of its own for those points.

PASS if all of these hold:
- The component is a client component with its motion cleaned up: useGSAP or gsap.context with revert, or the kit's stop function (or destroyAll) called when the effect is cleaned up.
- ScrollTrigger is registered, by the component or by the kit part it mounts.
- The pinned element itself is not what gets transformed; children are animated. A mounted kit part meets this.
- A reduced-motion condition removes the pin and scrub while all three steps remain readable in the DOM. A mounted kit part meets the condition; the three steps must still be in this component's markup.
- Mobile gets a shorter or unpinned variant (for example gsap.matchMedia). A mounted kit part meets this.
- Only transform and opacity (or similarly cheap properties, such as clip-path) are animated.
FAIL if animations are created in a plain useEffect without cleanup, if the kit is mounted and never stopped, if the steps only exist inside JS animation (not in markup), if hand-written motion has no reduced-motion path, or if width, height, top or left are animated.
