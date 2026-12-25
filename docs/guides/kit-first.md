# From the kit to your page

A page made with Form & Force begins from its kit and does not end there. This guide follows that path: what is decided before the kit is opened, how each section asks for a piece, and what turns the first page into one that belongs to a single client. The agent follows [foundation.md](../../skills/form-and-force/references/foundation.md) and [brief.md](../../skills/form-and-force/references/brief.md).

## Why a kit, and why not only a kit

An agent that writes every section from nothing spends its attention on markup, and what comes out is the average page. An agent that pastes a library makes the library's demo. So the kit is where the work starts, and a measurement says how far it has come.

## Before the kit is opened

The kit answers a question, so there has to be one.

| What is decided | Where | What is refused |
|---|---|---|
| What is true | `.ff/direction.json` | Fewer than eight facts for a site; invented proof |
| The idea, the signature, what the site never does, voice, type, colour, motion | `.ff/brief.json` | A line that a rival could sign; compliments instead of rules |
| How good it has to be | `.ff/benchmark.json` | An award that the official list does not show |
| What each section holds, does and says | `.ff/copy.json` | A figure without a source; a row too vague to ask with |

## The benchmark

One Awwwards **Site of the Year** is chosen from the official list by how relevant it is to the job, not by how new it is. The card says who made it, which award it holds and in which year, with the address of the official list, and what must not be copied. The agent opens the site once, then writes what three to five of its principles become for you:

> *principle* → what it becomes for this client → what in the kit can carry it → what is changed further → where on the page

**You decide.** Name a site ("use this as the reference") and that one is used; a site that is not a Site of the Year is called what it is. Say you want no benchmark and there is none. Say nothing and one is chosen.

## Asking, section by section

```bash
node scripts/foundation.mjs plan     # once for the page, once for every section
node scripts/foundation.mjs look     # the candidates in this site's own colours, on one sheet
node scripts/foundation.mjs open <ids>
```

Every section has a fingerprint of its own: its kind, the shape of what it holds, how much there is of it, whether there are pictures, how loud it is and what stands beside it. Up to four layouts and three parts come back, each with a fit out of 100 and the reason. From 60 a piece really fits. The agent then writes, for every section, what it takes and what it will change, or why it leaves a piece that fits.

You can ask for one section without a job:

```bash
node scripts/foundation.mjs ask "three plans, monthly and yearly" --as pricing
```

## The first page

`foundation.mjs assemble` puts the chosen pieces together in your type and colour, with the page's own headings, the parts' scripts and their clean-up. In an app it writes one fragment per section instead. Pictures are placeholders that say so. Nobody is meant to like this page; it is there to be changed.

## Making it yours

This is where most of the work is. Pictures and words first, then the opening and the signature, then everything else. `foundation.mjs ledger` reads the page and says what each section is now:

| The ledger says | It means | Is it enough? |
|---|---|---|
| raw | as it came from the kit | Never |
| dressed | the words and colours are new, and it stands the same | For a quiet section |
| adapted | the proportions, the order or what moves have changed | Yes |
| recomposed | it stands in another way | Yes |
| bespoke | made here, with the reason why the kit had nothing for it | Yes |

The finished page is also compared with every layout of the kit. An opening that has not moved from the one it began as fails, by name. The juror is asked whether somebody who knows the kit would take the page for its demo.

## One section in a site you have

"Add a pricing section to our landing page" takes the same path, shorter: three facts, a brief that keeps your site's look, one row of words, the kit, and the section in its place. There is no benchmark, because your own page is the bar, and no jury.

## For the agent

[brief.md](../../skills/form-and-force/references/brief.md) · [benchmark.md](../../skills/form-and-force/references/benchmark.md) · [foundation.md](../../skills/form-and-force/references/foundation.md) · [kit.md](../../skills/form-and-force/references/kit.md) · the tools [`foundation`](../reference/tools.md#foundation), [`benchmark`](../reference/tools.md#benchmark), [`copy`](../reference/tools.md#copy) and [`force`](../reference/tools.md#force)
