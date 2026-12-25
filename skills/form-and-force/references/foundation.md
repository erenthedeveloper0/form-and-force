# From the kit to a page of its own

The kit is where a page begins. Each section asks it, the pieces that fit are looked at and read, the first page is put together from them in the client's tokens, and then it is designed until nobody would name the kit. Building without having asked is the one thing that is not allowed. Making something new, after the kit had nothing or something worse, always is.

## Contents

1. Ask, for every section
2. Choose
3. Put the first page together
4. Make it theirs
5. What the ledger measures
6. One section in an existing project
7. When the kit has nothing

## 1. Ask, for every section

```bash
foundation.mjs plan      # one question for the page, one for each section of copy.json
foundation.mjs look      # every candidate in this site's colours and faces: .ff/kit-look.jpg
foundation.mjs open strips-that-open two-clocks      # how a piece is made, what to take, what not to copy
```

Retrieval is F.O.R.C.E. ([kit.md](kit.md) §9), once per section, with that section's own fingerprint: its kind, what it holds and how much of it, how loud it is, what moves, what stands beside it, and what your last projects used. Fit is out of 100. **From 60 a piece really fits**, and leaving it needs a reason. The question for the whole page also brings parts for the signature, and shared ones: a menu, a pass between pages, a grain.

If the candidates look wrong, the row is vague. Say in `sees` what stands there and how many, and ask again; choices already made are kept.

**Look before you read, and read before you choose.** The sheet shows what a list of names cannot. Open two or three, not all.

## 2. Choose

In `.ff/kit.json`, for each section:

| Field | Answer |
|---|---|
| `take` | A kit id. Or `bespoke`, `in:<row>` when another section carries it, `project` when a component is already here |
| `because` | What in this content asks for this layout |
| `change` | What will be different when it is finished: what leads, the scale, where it stands, what moves |
| `with` | Parts to add: a moment, a surface |
| `not` | `[{ "id", "why" }]` for pieces that fit and were left |

`foundation.mjs check` holds it: the pieces were opened, no layout is used twice, neighbours stand differently, at least three fifths of the sections the kit can hold begin from it, two scenes at most hold the screen while it scrolls, and the moving parts stay inside the register's budget.

Good reasons to leave a piece: it needs pictures you do not have; it stands like its neighbour; its device says something untrue about this client; the signature is itself this section. "I prefer my own" is not one.

The section that carries the signature is often the one worth making yourself, and one such section is not counted. The sections around it are where the kit saves the time to do that.

## 3. Put the first page together

```bash
foundation.mjs assemble --out index.html                          # a page
foundation.mjs assemble --as fragments --out src/sections         # an app: one .html and one .css for each section
```

It writes the markup, the styles, the parts and their licences, with this site's tokens and your headings. Each section carries `data-act` (its row) and `data-from` (the piece). A comment above each one holds the words written for it and what you said you would change.

In an app, turn each fragment into a component in the project's own way (its CSS convention, its image component, its router) and keep the two attributes on the root. What the kit's parts load goes to `public/ff-kit`, or `assets/ff-kit` where there is no `public`; the folder of fragments can be deleted afterwards. React, Vue, Svelte, Astro and clean-up on route changes: [kit.md](kit.md) §10.

Open it once and look. It should be the right page, badly dressed. If a section is wrong now, change the choice and assemble again; after §4 has begun, that is expensive.

## 4. Make it theirs

What comes out of §3 is a demo with your headings. **Change it where it stands.** `foundation.mjs section` hands you the next section to work on: what you said you would change, its words, and its markup and styles with the lines they are on. Edit those lines, look, and ask for the next. Writing the page again beside it, in one new file, throws the kit away together with everything that was tested in it, and the ledger sees that.

Work in this order:

1. **Words and pictures.** Replace every sample sentence and every placeholder. Search pictures for this subject and this crop; look at the contact sheet. A layout made for nine things and given five is changed, not padded.
2. **The opening and the signature.** Mark the moment `data-beat="SIG"`. This is where the page is remembered or not: spend half of the time here.
3. **The loud sections.** Do what `change` says. Move at least two of these: **what leads** (the figure instead of the picture), **the scale** (three times larger, or one size), **the line** it stands on, **the crop**, **the order**, **what a visitor does** to it.
4. **The quiet ones.** One of them may stay close to its piece. Give it the page's own line, spacing and rule weights.
5. **The seams.** Every section now comes from a different hand. Bring them to one: the same margins, two or three text sizes, one way of drawing a line, one kind of corner, one way links behave. Let something cross at least one seam.
6. **Take something out.** A label, a rule, an effect. Then look again.

**Ask of each section:** what in it could only be this client's? Could somebody who knows the kit name the piece? Does the idea show here, or is this only a well-made section? Is it as good as the benchmark's quietest screen?

New colours, borders and radii are not a redesign. Nor is moving everything a little: decide what the section is about, and make that much larger than the rest.

Then build the parts that need behaviour with [component-craft.md](component-craft.md) and [motion-craft.md](motion-craft.md), one motion character for all of them.

## 5. What the ledger measures

`foundation.mjs ledger` reads the built page and writes `.ff/kit-use.json`. Opening a piece is not using it, and pasting one is not adapting it:

| Level | Means | Enough? |
|---|---|---|
| `raw` | Sample sentences of the kit are still there | No |
| `dressed` | The words are yours; more than 85% of the layout's own rules are as they came | For a quiet section. Not for the opening or a loud one, and not for more than half |
| `adapted` | Between 50 and 85% are | Yes |
| `recomposed` | Less than half: the idea of the piece is left | Yes |
| `trace` | It was written again: next to nothing of the piece is on the page, and `kit.json` says it stands on it | Bring the piece back and change that; or say `bespoke`, with the reason |
| `bespoke` | Made here. If it began as a piece and was written again, the ledger says which one | Yes, with a reason if the kit had something |
| `missing` | No element carries this row's `data-act` | No |

It also reports what was asked, what fitted, what was read, turned down and used, and tells F.O.R.C.E., so that the next answer is better. Put its first line in the report.

The number is a question. Do not rewrite rules to move it: change what the section does, and the number follows.

## 6. One section in an existing project

Scope M runs the same steps, shorter: three facts, a brief without `always` and `never`, one row, no benchmark. With `look: "project"` it takes the project's typefaces and colours: name the project's own variables under `tokens` (`"ground": "var(--paper)"`), and the pieces of the kit are drawn with them. The tokens go into a file of their own beside the project's styles, and leave out every name the project has already.

Assemble as a fragment and move it into the component the project would have written. It brings no rule for the rest of the page. The twin to beat is a section too: what any agent makes for prices, voices or questions.

For a question without a build:

```bash
foundation.mjs ask "six questions with answers" --as faq --site saas
```

## 7. When the kit has nothing

`plan` says so, or every candidate is below 60. Take `bespoke` and say what it will be. Start from how the content stands ([composition.md](composition.md) §13: `compose.mjs offer "<what it holds>"`), use the kit's parts for what moves, and hold it to the same finish as its neighbours. Do not force a piece to hold what it was not made for.
