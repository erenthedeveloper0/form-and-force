# Building

Form & Force builds in your project's stack, with your conventions, and leaves your work intact. This guide covers how the agent treats an existing repository, how it builds components, and the engineering references behind the floor.

## Respect the project

[repository-workflow.md](../../skills/form-and-force/references/repository-workflow.md)

- **Inspect before acting.** `inspect_repo.mjs` reads the stack, package manager, styling, component and motion libraries, routes, tokens, fonts, assets, scripts, test tooling and git state, read-only. It never opens `.env` or credential files; it only lists that they exist.
- **Read the design-defining files** (tokens and global styles, the layout, two or three components, existing motion code) and note what must be preserved.
- **Protect existing work.** Uncommitted changes are preserved; files are not reformatted wholesale.
- **Keep working architecture.** Use the lowest tool that carries the idea. A dependency is added only for a stated need, never installed globally.
- **Run what the project has**: its build, typecheck, lint and tests.

## Build rules

From [SKILL.md §4](../../skills/form-and-force/SKILL.md#4-make-it-theirs):

- Real content, real routes, every state: loading, empty, error, success, disabled, long text.
- Native elements first (`button`, `a`, `dialog`, `details`, form controls). ARIA patterns only where native elements cannot do the job.
- Carry the device past the first screen, where the direction said to spend it, and keep the conventions it said to keep.
- Compose each section from its content: the visitor's question it answers decides its layout, and no two neighbours share a composition by habit. For L and XL work [`compose`](../reference/tools.md#compose) offers three layouts for each section from what it holds, and the page is drawn as boxes before code is written; the page plan holds one row per image.
- Images are directed, sourced lawfully and presented at their ratio and focal point; a missing photograph becomes a labelled slot, never a stock substitute or a fabricated screenshot.
- Compose the narrow screen again. Hover is never the only way to learn or do anything.
- Motion uses the generated tokens, one owner per animated property, the settled state as the base style, and cleanup for every listener, observer, loop, timeline and GPU resource.
- No fabricated proof: missing testimonials, logos, metrics or screenshots become labelled slots.

## When several agents build one page

A page or a site is built act by act from its score. Each builder gets a folder with its acts, a contract, the taste brief and one page of rules; `assemble.mjs` checks and joins what comes back, and one hand finishes it. See [taste and flow](taste-and-flow.md#several-builders-one-hand).

## Components and the atlas

[component-atlas.md](../../skills/form-and-force/references/component-atlas.md) · [atlas reference](../reference/component-atlas.md)

The component atlas holds 180 components in 12 sections, from page templates and navigation to data grids, checkout and bottom sheets. Each entry says what the component is really for, the common default and why it fails, ways out (to re-derive, never to copy), when to keep the convention, how to decide, its content, motion, responsive and accessibility requirements, the states and edge cases to build, implementation notes, how to test it, and whether a failure is a review trigger (A) or a hard failure (C).

Where the kit has a tested implementation, the entry names it: `drag-strip` for a carousel, `compare` for a before-and-after slider, `menu-overlay` for a full-screen menu, `hover-preview` for pictures shown from a list, `cursor` for a pointer follower, `marquee` for a running line, `page-transition` for the move between pages. `kit.mjs show <id>` prints a part's markup ([kit.md §3](../../skills/form-and-force/references/kit.md#3-the-parts-by-job)).

The agent searches it for the one component it is building, and never reads it whole or takes designs from it:

```bash
grep -n "^### " references/component-atlas.md | grep -i "pricing"
grep -n -A 16 "^### Pricing tables" references/component-atlas.md
```

For custom components it writes a spec first, with a state inventory and a typed contract ([template](../reference/templates.md#component-spec)).

## Components in two layers

[component-craft.md](../../skills/form-and-force/references/component-craft.md)

Every interactive component is built as two layers. The **interaction foundation** is the same quality bar on every project: one state written once and read by both the CSS and the ARIA, pointer events, focus that moves only when asked and returns, native elements first, hover never the only way, animations that start from the current value and never queue, clean-up when the view goes away, gestures with keyboard equivalents, and loading, empty and error states. The **visual construction** belongs to this project alone: its shape, material, type and motion come from the device and the design language, never from a library demo.

The foundation is built and tested first, with the visuals stripped away, then dressed. Before choosing a pattern the agent answers what the content is, what the visitor does with it, and what visual problem the component solves. Each component ends with a finish checklist, and the interaction check proves its states at every width ([quality](quality.md#the-interaction-check)).

## Engineering references

| Reference | Covers |
|---|---|
| [accessibility.md](../../skills/form-and-force/references/accessibility.md) | WCAG 2.2 AA (plus 2.3.3 for large motion): semantics, names, keyboard and focus, overlays, forms, contrast, motion, touch, media, WebGL experiences, the testing protocol, honest reporting |
| [responsive-engineering.md](../../skills/form-and-force/references/responsive-engineering.md) | Ranges to design and test, transforming instead of shrinking, layout techniques, input modes, mobile patterns, motion across devices, art direction |
| [performance-engineering.md](../../skills/form-and-force/references/performance-engineering.md) | Budgets by mode, LCP, INP, CLS, bundles, fonts and images, motion and rendering cost, WebGL, memory, third-party scripts, measuring honestly |
| [security-and-integrity.md](../../skills/form-and-force/references/security-and-integrity.md) | Secrets, client-side exposure, untrusted HTML, forms, third-party embeds, redirects, dependencies, content integrity, no dark patterns, honest reporting |

These are the detail behind the floor's gates ([quality](quality.md)). Automated checks find candidates; the manual passes (keyboard only, 200 % zoom, reduced motion, touch) are done too.

## Greenfield projects

With no project to inspect, the agent chooses the lightest stack that fits the mode and says why: a static page may be plain HTML, CSS and JavaScript or Astro; an application with routing and state may be React with Vite or Next.js. It sets up typecheck, lint, a build and Playwright from the start, creates tokens before components, and writes an `.env.example`, never secrets ([repository-workflow.md §8](../../skills/form-and-force/references/repository-workflow.md#8-greenfield-projects)).
