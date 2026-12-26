# The library: looking, and rebuilding

125 screens from 54 award-level sites, described by somebody who looked at them. The words ship with the skill; the pictures are taken from the live site when you ask, and stay on this machine. A description tells you which picture to open. It is never a substitute for opening it.

## Before searching

What the user gave comes first: attached screenshots, addresses, an existing project's own pages. Take them in ([below](#the-users-own-references)) and open them before anything else. If they answer the question, there is no need for the library, and still less for the web. The library is for what they leave open; `find` marks the screens that are on this machine already, which cost nothing to open. No site has to be visited, and no one site is the measure.

## Finding

`library.mjs find "<words>" [--role …] [--n 5]` costs a few hundred tokens. Search twice, for different things:

- by **subject**: `"architecture studio, calm"`. Shows what the trade does well, and what it always does.
- by **the job of the screen**: `"many projects without cards" --role index`, `"one object in the dark"`, `"headline and object in one space"`. The useful answer usually comes from another trade.

Roles: hero, navigation, index, gallery, grid, statement, type, story, case, product, data, proof, transition, footer and a few more (`library.mjs list`).

Then `look <id> <id>` and open the files it names with Read. Look at most at five in a job; a page made from ten references has none of its own.

What to take: the relation of sizes, where the weight lies, how picture and type share the space, what was left out. What to leave: their colour, their typeface, their object, their words.

`look <url>` does the same for any site the user names. If it cannot be photographed, say so and work from the description.

## How they move

A still says nothing about the second that made somebody remember the site. Two commands do:

- `library.mjs moves "<what should happen>"`: nineteen movements watched on these sites and written down: how a loader turns into the page, what joins two sections, how a list answers the hand. What was *seen* is kept apart from how it was *perhaps* built, because nobody read their source.
- `library.mjs film <id | url>`: the live site from its first moment and then down the page, as one sheet to open with Read. It takes about half a minute and works for any site the user names. Look for what stays from one picture to the next, what is late, and where it rests.

Take the reason and find another form for it: what would do the same work for *this* subject? A movement copied with its form is somebody else's signature.

## An Awwwards reference

Only for a user who has asked for one ([the question](../SKILL.md)), never by yourself, and not for a section or a fix.

```bash
library.mjs awwwards "architecture, quiet, one long scroll"      # the trade, then the manner; again in other words if it is poor
```

It reads the lists Awwwards leaves open to programs, and makes one sheet of what fits. Its own search is closed to programs; for free words, search the web for `site:awwwards.com/sites <words>`, and give the site's address to `look`.

1. **Look at several, live.** Open the sheet, then `look <address>` and `film <address>` for the two or three that could teach this project something: by how near they are to its question, by composition, type, interaction, the way they tell, what they do nobody else does. An honour is no reason, and a list of new entries holds many ordinary pages. If none is good, ask again; if there is still none, say so and go on without.
2. **Choose one, two at most, and tell the user** which, why, and its address, in two lines. Keep apart what a page *says* (the honour, word for word, as the command prints it), what you *saw* in the pictures, and what you *think*. No honour printed means none is claimed.
3. **Write down what you take**: three relations (what fills the screen, how one thing leads to the next, what was left out) and what you will not take: its composition as a whole, its pictures, words, faces, colours, code.
4. **Close it** and design from your own idea of step 2. The reference sharpens that idea; it does not replace it. At the end put both side by side: if one knows where yours comes from, change yours.

After **Original direction** nothing in this file is used, and no web search for design: every command here shows somebody else's site. Pictures the user gave, the project's own pages and the kit are still there.

## The user's own references

`library.mjs add <picture or folder>` takes screenshots in. Open each once with Read, then `library.mjs describe <id> --role … --see "…" --use "…" --tags …`, so that later jobs can find it by content. Their pictures rank above the library's.

## Rebuilding a screen

When the user asks for *this* hero, *that* gallery, be close to its mechanics and composition, with this project's content, brand and pictures.

1. **Open the picture.** Say to yourself what is fixed (edges, proportions, overlaps, the crop) and what is content.
2. **Take the measures.** `look <id/n>` prints each large line of type with its size in vw, leading, tracking and position, and each picture with its share of the screen. For a plain screenshot, estimate from the picture: divide by its width. Build in `vw`, `svh`, `%` and `clamp()`, not in the pixels of 1440.
3. **Find the mechanism.** What is stacked on what (a cut-out in front of type needs three planes), what is clipped, what shares a ground colour, what is type and what is drawn.
4. **Build it with a picture of the same weight.** Most rebuilds fail here: a hero made for a dark portrait does not work with a pale landscape. Same tonal range, same empty area, same crop.
5. **Compare.** `library.mjs compare <id/n or picture> <page> [--at "<selector>"]` puts both in one image. Correct in this order: masses, edges, the largest against the smallest type, crop, empty space, then tracking and leading, then details. Twice is usual.
6. **Movement is not in a still.** If the site is live, `library.mjs film` it; otherwise design the motion for this project and say that it is yours.

For inspiration rather than a rebuild, stop after step 1, close the picture, and design from the principle. A finished page should not make anybody think of the reference.
