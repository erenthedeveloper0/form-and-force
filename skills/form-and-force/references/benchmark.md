# The benchmark: a Site of the Year

One winner stands beside the build as a measure of how good it has to be. It is not a source of layouts, colours or code, and it never outranks the client.

## Contents

1. What it is for
2. Which one, and who decides
3. What may be called a Site of the Year
4. Looking at it
5. From a principle to this page
6. When nothing fits
7. Keeping the list true

## 1. What it is for

Four things feed a build. They stay apart, and in this order when they disagree:

| | Input | What it gives | Where it is kept |
|---|---|---|---|
| A | The client | The brief, the brand, what is wanted and not wanted. **Has the last word** | `direction.json`, `brief.json` |
| B | The Site of the Year | How good it has to be, and three to five principles | `benchmark.json` |
| C | The kit | Working pieces to build from | `kit.json` |
| D | This design | What makes it nobody else's | the page |

A quiet clinic is not made loud because its benchmark is. Take what the winner is careful about, not how much noise it makes.

## 2. Which one, and who decides

`start.mjs brief` picks one by itself: made for the same kind of site, as expressive as this has to be, about something near in words, from any year, and not the one your last projects had. The newest winner has no advantage. It says why, in the card.

```bash
benchmark.mjs show                      # the card
benchmark.mjs list                      # those it chooses from; --all adds the ones known by name only
benchmark.mjs select --not <slug>       # the next best
benchmark.mjs use <slug or address>     # the user named one
benchmark.mjs none --because "<their words>"
```

- **The user names a Site of the Year:** it is used, with its official card.
- **The user names another site:** it is used, and called what it is: their reference, with no award it does not have.
- **The user wants none:** only then `none`, with their words. "I could not open it" is no reason; see §6.
- Do not ask which one they would like. Choose, and say in the report that it can be changed.

## 3. What may be called a Site of the Year

Only what stands in the official Awwwards lists of Sites of the Year. Site of the Month, Site of the Day, Developer Award, Honourable Mention and a nomination are other things, and the card says which one it is. The year's awards for one category (E-commerce, Mobile, Developer, Users' Choice) stand in the same official list: they are named in full, and `limits` says who won the main award that year. The lists were read on the date in `benchmarks.json`; the award text is copied from there and the check refuses a card that says anything else.

Never write an award, a year or an agency from memory. If a source cannot be opened, the card says so.

## 4. Looking at it

```bash
benchmark.mjs look
```

It opens the winner's own site and puts its screens, wide and narrow, on one sheet, and says where it is. Look at the sheet as a craftsman: what leads each screen, how much is left empty, how sizes jump, how long it waits before the next loud thing, what moves and what never does. The sheet is for your eyes; it is not published, not traced and not committed.

Where the site no longer answers, or has changed since it won, the card says that. Then use the principles that were written down when it was looked at, and claim no more than that.

## 5. From a principle to this page

`map` in `.ff/benchmark.json`: three to five rows. Everything is finished when each one is built and somebody else can find it on the page.

| Field | Answer |
|---|---|
| `says` | The principle, true for other subjects too |
| `seen` | Where on the winner's site it is |
| `ask` | The question a juror puts to our page |
| `here` | What this page does because of it, in this client's own facts and material |
| `where` | The id of the section where it is built |
| `refine` | What in it is ours, so that nobody thinks of the winner |

> **says** The object of the trade is treated as an exhibit · **here** Each cue has a screen of its own with its number, its seconds and its gel · **where** work · **refine** The exhibit is a moment in time, and it goes dark again

`benchmark.mjs check` refuses a row that only repeats the principle, takes something from the card's `leave` list, or names no section. Not to be taken from any winner without permission: the layout as it is, the mark, the name, pictures, words, the combination of colours and faces, and the source.

`benchmark.mjs ask` prints the questions for the juror, who answers each with yes, partly or no and a place on the page ([jury.md](jury.md)). When half of them are a no, the page is not finished.

## 6. When nothing fits

Few winners were made for a clinic or a documentation site. The nearest one is used, and `limits` in the card says how far away it is: take the principles and leave the pacing. If a principle has nothing to do with this client, replace it with another you can see on the same site.

A Site of the Month or Day in the right trade may stand beside it in `supporting`, under its own name. It adds to the benchmark and does not replace it.

No network: the card and the written principles still work. Say in the report that the site itself was not looked at.

## 7. Keeping the list true

`benchmark.mjs verify` asks the official lists again about the chosen one. A maintainer adds a new winner to `scripts/benchmarks.json` from the official page: name, year, agency, both addresses, and principles written after looking at it, in their own words.
