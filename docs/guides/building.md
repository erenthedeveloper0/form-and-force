# Building

What the skill does between the idea and a page that works. The agent's texts are [material.md](../../skills/form-and-force/references/material.md), [craft.md](../../skills/form-and-force/references/craft.md) and [kit.md](../../skills/form-and-force/references/kit.md).

## Material before layout

The layout is made for what there is to look at, so that comes first. Depending on the subject:

| Kind | How |
|---|---|
| Photographs | Yours if you have them. Otherwise `assets.mjs search` looks in open collections, under CC0, public domain, CC BY and CC BY-SA, and writes the credits |
| Surfaces, light, 3D models | `assets.mjs material`: scanned and free of rights, from Poly Haven and ambientCG |
| An object | Modelled in code and lit well, on the kit's `studio` or in a scene of its own |
| Drawings | `draw.mjs`: an object at its true size, a mark from letters, the real streets round an address |
| Something computed | When the rule belongs to the subject: a tide table, a weave, a voice |
| The interface | Built in HTML with believable content, for software |

If you have connected an image generator and agree to its use, it can be one of these; what it makes is labelled.

Pictures that are found are credited and never presented as your own work. Sample content says that it is a sample, once.

## Your stack

In an existing project Claude reads before it writes: framework, components, tokens, routes, the state of the working tree. It uses what is there, adds no dependency without a reason, and leaves your uncommitted work alone. For a new page without wishes it writes plain HTML, CSS and JavaScript that opens from any static server.

## The kit

111 entries: 81 parts that are installed (57 moments in GSAP and the DOM, 24 surfaces in WebGL and canvas) and 30 pages to read (19 sections, 11 openings). It assists and does not decide. Use it when a part does what the idea needs better than one would write it now.

```bash
kit.mjs find "one product, seen closer as it is explained"
kit.mjs show studio
kit.mjs add studio image-dissolve --to public/ff-kit
kit.mjs check index.html
```

`add` copies the files into your project, where they are yours to change. Each part shows everything it hides after 2.5 seconds whatever fails, stands still under reduced motion, stops off screen, and cleans up after itself. The complete list is in [the kit](../reference/kit.md).

Examples of what is worth taking: `studio` for a lit object, `compare` and `lightbox` for pictures a visitor handles, `page-transition` and `menu-overlay` for a site with several pages, `pinned-steps` for a sequence that is explained as one scrolls.

## Craft

[craft.md](../../skills/form-and-force/references/craft.md) holds what helps with composition, type, colour, words, interface and the phone. Its numbers were measured on 54 sites, its judgements are marked as such, and a direction may break any of it. It names no colour and no typeface, because those belong to your project.

## Components

For a control and its states the agent reads [component-craft.md](../../skills/form-and-force/references/component-craft.md), and searches the [component atlas](../reference/component-atlas.md) for one of its 180 patterns when it needs the keyboard behaviour of a combobox or the states of an upload.
