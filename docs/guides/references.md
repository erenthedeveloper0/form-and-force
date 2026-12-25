# References

The skill can look at the best before it designs, and it can rebuild a screen you show it. The agent's text is [library.md](../../skills/form-and-force/references/library.md); the sites are listed [here](../reference/library.md).

## What the library is

An index of 125 screens from 54 award-level sites. Each entry was written by somebody who had the picture open, and says what is there, what to take from it, what role the screen has, and a few tags. The index is words only and ships with the skill. Pictures of other people's sites are never distributed: they are taken from the live page when you ask for one, and stay in `~/.form-and-force/library` on your machine.

The index says nothing about how a site moves, because it was written from still pictures. To know, open the live site.

## Searching

```bash
library.mjs find "quiet architecture, one photograph" --role hero
```

The answer is a handful of screens in words, best first. It is worth searching twice: by subject, which shows what a trade does well and what it always does, and by what the screen has to do ("many projects without cards"), which finds the solutions of other trades.

```bash
library.mjs look norm/1 olson-kundig/2
```

This prints where each picture is and how the screen is built: every large line of type with its size relative to the width, leading, tracking and position, and every picture with its share of the screen. The first time, it opens the live site, which takes 10 to 40 seconds; after that it is instant. A site that has changed or gone is said to be so.

## Adding your own

Your screenshots are welcome, one or a folder:

```bash
library.mjs add ~/Desktop/inspiration
library.mjs describe my-folder/3 --role gallery --see "Projects as vertical slits, one lit" --use "The unlit ones make the lit one large" --tags strip,dark
```

In a session, just say *"add these screenshots to your library"*: Claude opens each and describes it. Your references rank above the shipped ones from then on. They stay on your machine.

## Rebuilding a section

```text
Rebuild this hero for us: ./reference.png. Same composition, our product and our type.
```

Claude opens the picture, separates what is fixed (edges, proportions, overlaps) from what is content, builds it in relative units with a picture of the same weight, and lays both side by side:

```bash
library.mjs compare ./reference.png index.html --at "section.hero"
```

It corrects masses first, then edges, sizes, crop and space, then details. Movement cannot be read from a still, so it is watched on the live site or designed anew, and the report says which.

What should not be taken: another brand's name, pictures, texts, drawings and typefaces. A composition is free to learn from; its content is not.

## Inspiration, not a collage

The skill opens three to five references for a job, asks why each works, and closes them. If a finished page makes you think of the reference, that is a fault unless you asked for it.
