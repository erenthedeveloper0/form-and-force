# Component spec: <Name>

Answer the eight questions before the contract ([component-craft.md](../references/component-craft.md) §4), then build the interaction foundation before the visual layer (§1).

| Field | Spec |
|---|---|
| Purpose (user need) | |
| The visual problem it solves, and its place in the composition | |
| Media it carries, and their crops | |
| How it carries the project's device, or which convention it keeps and why | |
| Anatomy (parts, slots) | |
| Content schema (fields, types, limits, required/optional) | |
| Props / input contract (TypeScript) | |
| Internal states and transitions | |
| Interaction model (pointer / touch / keyboard / AT) | |
| Motion per state (+ reduced-motion version) | |
| Responsive variants (container breakpoints, input modes) | |
| Accessibility semantics (native element or APG pattern; name, role, value; live regions) | |
| Error and empty states | |
| Integration points (data, routing, forms, analytics) | |
| Testing strategy (unit state, a11y, interaction, visual; its entry in `.ff/interactions.json`) | |
| Clean-up (listeners, observers, timelines, loops undone on unmount or route change) | |

## State inventory
| State | Designed | Built | Tested | Notes |
|---|---|---|---|---|
| default | | | | |
| hover | | | | |
| focus-visible | | | | |
| active / pressed | | | | |
| loading / pending | | | | |
| success | | | | |
| error | | | | |
| empty | | | | |
| disabled (with reason) | | | | |
| long content / RTL | | | | |
| reduced motion | | | | |

## Contract
```ts
type <Name>Props = {
  // domain-typed fields; discriminated unions for status; no `any`
};
```

## Finish
The finish checklist in [component-craft.md](../references/component-craft.md) §10: reachable by pointer, touch and keyboard; reversible halfway; state, ARIA and screen agree; nothing doubled after repeated use or a route change; complete under reduced motion; composed at 390; loading, empty and error states; no long task; its look from this project.
