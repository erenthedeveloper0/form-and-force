# References

The skill can look at the best before it designs, it can look for a reference on Awwwards if you want one, and it can rebuild a screen you show it. The agent's text is [library.md](../../skills/form-and-force/references/library.md); the sites are listed [here](../reference/library.md).

## What the library is

An index of <span data-count="screens">125</span> screens from <span data-count="sites">54</span> award-level sites, and of <span data-count="moves">19</span> movements watched on them. Each entry was written by somebody who had the picture open, and says what is there, what to take from it, what role the screen has, and a few tags. The index is words only and ships with the skill. Pictures of other people's sites are never distributed: they are taken from the live page when you ask for one, and stay in `~/.form-and-force/library` on your machine.

The screens were written from still pictures and say nothing about how a site moves. The movements are a list of their own.

## Searching

```bash
library.mjs find "quiet architecture, one photograph" --role hero
```

The answer is a handful of screens in words, best first. It is worth searching twice: by subject, which shows what a trade does well and what it always does, and by what the screen has to do ("many projects without cards"), which finds the solutions of other trades.

```bash
library.mjs look norm/1 olson-kundig/2
```

This prints where each picture is and how the screen is built: every large line of type with its size relative to the width, leading, tracking and position, and every picture with its share of the screen. The first time, it opens the live site, which takes 10 to 40 seconds; after that it is instant. A site that has changed or gone is said to be so.

## How the best move

```bash
library.mjs moves "a loader that becomes the name"
library.mjs film norm                   # or any address: library.mjs film https://example.com
```

`moves` answers in words: what one sees, why it works, when it does not, and which kit part comes near it. What was *seen* is kept apart from how it was *perhaps* built, because nobody read the sites' code. `film` opens the live site and lays its first seconds and its way down the page out as one sheet. It takes about half a minute.

The reason is worth taking, not the form: what would do the same work for your subject? A movement copied with its form is somebody else's signature.

## A reference from Awwwards

Before a new site Claude asks one question, with three answers to pick from:

| Answer | What happens |
|---|---|
| **Find an Awwwards reference** | Claude searches there with your trade and the manner you want, films the two or three sites that could teach your project something, chooses one, and tells you which and why. It writes down what it takes (how the screen is filled, how one thing leads to the next, what was left out) and what it will not take, and then designs from its own idea |
| **Original direction** | No other site is looked at, on the web or in this library, for the whole job. The brief, your own material, the kit and Claude's judgement are what there is |
| **Skip** | Claude goes on as it sees fit |

It is asked once, and not for a section, a fix or a review, nor when your prompt has answered it already: *"take an Awwwards site as inspiration"*, or *"I want something of its own, no references"*. You can change your mind at any time. How to answer it for good is in [Configuration](../reference/configuration.md#the-question-before-a-new-site).

```bash
library.mjs awwwards "architecture, quiet, one long scroll"
```

The command reads the lists that Awwwards leaves open to programs, by honour, by trade and by technique, and puts what fits on one sheet with the address of each site. Beside a site stands the honour that its own page there names, word for word. If there is none, none may be claimed. The site's search is closed to programs, so the command finds what the lists hold: if the answer is poor, ask with other words.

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

It corrects masses first, then edges, sizes, crop and space, then details. Movement cannot be read from a still, so the live site is filmed or the motion is designed anew, and the report says which.

What should not be taken: another brand's name, pictures, texts, drawings and typefaces. A composition is free to learn from; its content is not.

## Inspiration, not a collage

The skill opens three to five references for a job, asks why each works, and closes them. If a finished page makes you think of the reference, that is a fault unless you asked for it.
