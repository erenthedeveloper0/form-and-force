# Extending Form & Force

How to add to each part without breaking what depends on it. Read [Architecture](../../ARCHITECTURE.md) first. Everything under `skills/form-and-force/` ships to users.

One question comes before all others: **does Claude make a better page with this than without it?** The skill was once 4.2 MB with fifty-five scripts, each addition reasonable, and the sum was never shown to make a better page. Ask it of every proposal, whoever makes it, and say so when the answer is no: the maintainer's ideas are weighed like anybody's ([two roles](../../ARCHITECTURE.md#two-roles)). Prefer replacing to adding. A sentence in `SKILL.md` is paid for in every session; a sentence in a reference only when it is read; a screen in the library almost never.

## A screen in the library

1. Open the site in a browser and take the picture with `library.mjs look <url>`. Open it.
2. Add the entry to `skills/form-and-force/library/index.json`: what is there, what to take, the role, tags ([the fields](../reference/library.md#an-entry)). Describe what you see. Claim movement only if you saw it move.
3. Do not commit the picture. `research/captures/` is ignored, and the validator refuses media without provenance.
4. Run `python3 -m unittest tests.test_reference_library` and `python3 tooling/sync_docs.py`.

A screen earns its place when it shows a solution the index does not have yet. Another fine hero with one photograph does not.

## A movement in the library

1. Film the site: `library.mjs film <url>`. Open the sheet, and the live site if something is unclear.
2. Add an entry to `library/moves.json`: `moment` (what kind of second it is), `does` (what one sees, in one sentence), `use` (why it works, or when it would not), `tags`, `kit` (parts that come near it).
3. `build` is a supposition about how it was made, and is printed as one. Never state it as a fact.
4. Do not commit the film. Run `python3 -m unittest tests.test_reference_library`.

## A part in the kit

Worth it when the thing is hard to get right, when more than one kind of site could use it, and when it has no look of its own. The question is not whether it works, but whether a page would be better for having it than for what Claude writes without it. One in, and look whether one can go out.

1. Write `assets/kit/moments/<id>.js` or `surfaces/<id>.js` by the contract in [kit.md §7](../../skills/form-and-force/references/kit.md#7-adding-to-the-kit).
2. Add its entry to `scripts/catalog.json`: `job` (what a visitor sees), `principle` (why it works), `needs`, `not`, `reduced`, `narrow`, `markup`, `tags`, `voice` (`loud`, `scene` or `quiet`: how much of a page it asks for), `known` when visitors have met it on other sites, `reach` when it is more than a section (`site`: every page has to agree with it; `page`: a whole site can be built on it, and few can), `joins` (what it has been put together with, each with what comes out), `rather` (its neighbours, each with the case in which it is the better choice), `access` when there is something to say about who can use it, `play` when it only shows itself in use (steps such as `["type", "#name", "Ada"]` for the film), and `also`: the words somebody would use who has never seen the part. Try them with `kit.mjs find`, and try needs it should *not* answer. Then `means`, by which `kit.mjs for` finds it: what a subject does that this already does, in verbs; what it is about and how it feels; for whom. Six to forty words, because an entry that means everything means nothing. And `about`, one to four of the seventeen things listed in `kit.mjs` (`ABOUT`), the strongest first.
3. Put it on the gallery page it fits, as a piece of that page and not as a sample, and run `node kit.mjs check` there, in a browser. A drawing it needs is made in `tooling/draw_kit_pictures.py`; a photograph has to be one of the free samples below.
4. Look at it, at both widths, and moving: `kit.mjs look <id>`. A part that works and is ugly does not go in.
   Put it in a real page as well: several faults of the parts made for 0.6.1 showed only there.
5. Code from elsewhere keeps its `origin` in the catalogue, its header, and its licence in `assets/kit/licenses/`. Run `sync_docs.py`, which writes the [notices](../../THIRD_PARTY_NOTICES.md).

A page to read (`sections/`) shows one construction one would not think of. A well-made ordinary section is not worth an entry. After any change to the entries run `node tooling/kit_overview.mjs`: it plays them all again and draws the five pictures that `kit.mjs look` names.

A sample photograph goes into `photographs/` only when anybody may use it for anything, with nobody recognisable in it. Its name begins with `sample-`, and `credits.json` says who made it and where it is.

### An experiment in the kit

An idea that was tried once, and shows how far an ordinary piece of a page can go. It is no half-finished part: it is there to be thought further. It earns its place when its thought is still good with its objects taken away, and when no other entry has that thought.

1. Write `assets/kit/ideas/<id>.html`: one file that plays by itself, with `data-ff-idea="<id>"` on its root and a first comment that says what it is. It is complete without JavaScript or says what is missing, shows its finished picture with reduced motion, and draws nothing out of sight.
2. Add its entry with `kind: idea`. Beside the fields above it has `build` (how the engine works, so that it can carry something else), `elsewhere` (what the idea could be for three other subjects), `weak`, `flat` (what makes it dull), `prove` (how to see that it works), `leave` (what in it is only an example), `after` (whose work the idea started from, and what was made here) and `cost`. It has no `voice` and no `markup`: nobody installs it.
3. Say in `elsewhere` nothing that is the same picture with another object. If three subjects do not come to mind, the idea is a drawing and not a thought.
4. `python3 -m unittest test_kit_ideas`, with a browser. When a page has made a real part of one, take the part in and the experiment out.

To take a part out, move it from `entries` to `retired` in the catalogue: what it `was`, the `words` people ask for it with, and what to do `now`. Delete its files, its styles and its place on the gallery page. `test_kit.py` finds what is left of it.

## Guidance

1. Look for the sentence it could replace.
2. Say what to do and why in as few words as an experienced colleague would. No bans, no lists of allowed fonts, no palettes: a test refuses them in places where they would become a house style.
3. State where a claim comes from: measured, or judged.
4. A new file needs a question of its own, a link from `SKILL.md` or from a reference that `SKILL.md` links, an entry in `site/nav.json`, and fewer than about 1,500 words. `tests/test_references.py` checks that every link and every tool and part named in the text exists.

## A tool

1. `skills/form-and-force/scripts/<name>.mjs` with `#!/usr/bin/env node`, the SPDX line, and a header that is the usage, which `--help` prints.
2. Node's own modules only. If it needs a browser, use `browser.mjs`. No network requests that the user did not ask for. Never read secret files.
3. `--help` exits 0; a wrong option or missing input exits 2 with the reason (`optionError` in `input.mjs`).
4. A row in the table in `SKILL.md`, a section in [tools](../reference/tools.md), tests.
5. A tool gives eyes, material or facts. A tool that scores a design or decides what comes next does not belong here.

## A check

`look.mjs` reports a **fault** only when it is broken for somebody on every kind of page, and a **question** when it is a habit that can be right. A scan rule in `slop_scan.mjs` needs a positive and a negative case in `tests/test_scan.py`; if a design could justify it, it is an A. Test new rules on pages you admire: `library.mjs look` and `look.mjs <url>` make that easy. A rule that fires on them is wrong.

## Evidence that it helped

Changes to the method are measured by building the same briefs with and without them ([evaluation](evaluation.md)). It costs money, so it is run by the maintainer.

## An eval case

1. `evals/<name>/prompt.md` with `description` and optionally `runs`, `max_turns`, `allowed_tools`; graders in `graders/*.md` of type `regex`, `tool_used`, `tool_order`, `file_exists`, `llm` or `baseline`. The last two are billed per run.
2. Files for the case: a `case.yaml` with a `scaffold_script`, and a fixture under `evals/fixtures/`. A test checks that the script reproduces the fixture.
3. `python3 tooling/evals.py` lists what a run would cost, free. A case is **not run** until it has been.

## A documentation page

Write it in `docs/`, list it in `site/nav.json`, link it from [docs/README.md](../README.md). The site build fails on a page that is not listed and on a link that does not resolve. Repeat data from elsewhere only through a generated block in `tooling/sync_docs.py`.

## A brand asset

Add the composition to `brand/build.mjs`, using tokens from `brand/source/tokens.json`, and rebuild. See [brand and site](brand-and-site.md).
