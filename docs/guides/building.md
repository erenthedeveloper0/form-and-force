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

<span data-count="kit">112</span> entries: <span data-count="moments">39</span> moments in GSAP and the DOM and <span data-count="surfaces">31</span> surfaces in WebGL and canvas, which are installed, <span data-count="sections">18</span> sections, whole screens, which are read, and <span data-count="ideas">24</span> experiments, which are thought further. It is small on purpose: an entry stays when a page would be better for having it, and what Claude writes as well by itself is not in it. Claude walks through it once, with three directions in hand and none chosen, and asks for each of them in its own words, while that can still change the choice. Later it asks for the whole plan at once, screens and joins alike. The kit never says what a page should be. It gets a fair hearing all the same: some seven parts in ten of the thinking are Claude's and three come from here, which is a weight and not a number of parts.

```bash
kit.mjs look                              # the whole kit: five pictures of all of it, and a line each
kit.mjs for "a distillery: years of waiting in the dark"                                 # what already stands for such an idea
kit.mjs find "a gallery one can turn" "the hero picture goes on into the next section"   # what answers each need, as a picture and in words
kit.mjs look coil procession              # the parts moving, as pictures
kit.mjs show coil                         # markup, options, what it is not for, the file to read
kit.mjs add coil --to public/ff-kit
kit.mjs check index.html
```

There are two ways to ask. **`for`** takes a direction: who it is, what it does, how it should feel. Every entry says what it stands for (a drawer *keeps, files, investigates*; a photograph coming up in the tray *waits, ripens, remembers*), and that is what is compared. Under the answer stand short lists of what the things here are about, because words find only words, and then the choice: the same direction **made** (all Claude's own), **turned** (the best thing here, changed until only this subject could have it) and **set in** (that thing as it is, in a composition that is Claude's). **`find`** takes what should happen on a screen.

`find` names few, with a line on what each does. Its order is a guess from words, so Claude judges by the lines. It says so when the kit has nothing for a need, and when something is better written by hand. Behind each part it prints how much of a page it asks for: `loud` parts are what a page is remembered by, so one of them is enough; a `scene` fills a section; `quiet` ones can stand anywhere. Some say more: that they run through the whole site, or that a site can be built on them (a drawer that is the archive, a wall one walks along). `kit.mjs look` begins with those. `show` names what a part has been joined with, and its neighbours with the case in which each is better.

**Experiments** are another thing. Each tried one idea for one place in a page, once: a clock whose hands sweep the guests about, a footer that is a shutter one pulls up, a cat that lives on the menu bar. `find` lists them under the parts, with what is left of the idea when its objects are taken away. They have no clean-up and no variants, `add` refuses them, and `check` fails on a page that still is one. Claude says the idea without the cat, asks what *your* subject has that could do it, and builds that. Two sites that show the same experiment would be a failure.

`add` copies the files into your project, where they are yours to change. Each part shows everything it hides after 2.5 seconds whatever fails, stands still under reduced motion, stops off screen, and cleans up after itself. The complete list is in [the kit](../reference/kit.md).

What to do with a part is a decision of its own:

| | When |
|---|---|
| **Take it** | It does what the idea needs. It gets the page's type, colour, timing and words |
| **Change it** | It nearly does. The file is yours |
| **Put two together** | A `liquid-mark` in an `opening` grows as the page loads. A `waterline` lets one section run into the next |
| **Think an experiment further** | It tried what your subject does. Its idea is taken to your subject, and built for this page |
| **Take the idea** | The reason is right and the form is not |
| **Make your own** | The moment comes from this subject. Often the best answer for the one thing a page is remembered by |
| **Leave it out** | The still screen is stronger, or another part is already loud |

The [examples](../../examples/README.md) say for each site what it took, what it turned down and what was made for it.

Examples of what is worth a look: `liquid-mark`, `written` and `tall-lines` for a name or a headline that lives, `coil` and `procession` for work and products, `opening` for a page that has to load something, `studio` for a lit object, `pass-through` and `long-take` for a place one goes into or along, `raking-light` and `window-light` for a surface or a room, `live-sentence` for a price that depends on the visitor, `page-transition` for a site with several pages. The [examples](../../examples/README.md) show one page that joins five parts and several that use none.

## Craft

[craft.md](../../skills/form-and-force/references/craft.md) holds what helps with composition, type, colour, words, interface and the phone. Its numbers were measured on 54 sites, its judgements are marked as such, and a direction may break any of it. It names no colour and no typeface, because those belong to your project.

## Components

For a control and its states the agent reads [component-craft.md](../../skills/form-and-force/references/component-craft.md), and searches the [component atlas](../reference/component-atlas.md) for one of its 180 patterns when it needs the keyboard behaviour of a combobox or the states of an upload.
