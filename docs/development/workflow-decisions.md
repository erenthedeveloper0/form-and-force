# Decisions: the way through a build (0.5.2)

What was compared with Taste Skill, what was taken, what was left, and why. Read at commit `bada7b70` (2.6.0), MIT, from its source. Nothing of it was run for this, and what this page describes contains none of its code, words, data or pictures. Parts of its kit were ported for the same release: [the Taste kit, ported](taste-kit.md).

## What was wrong here

| Finding | Evidence |
|---|---|
| F.O.R.C.E. did not run for the default path. From 0.5.1 a page or a site starts from ideas that are found, and only dealt frames were given references | `start.mjs` called the engine from the dealing branch alone; in the finished `examples/visionpilot`, `force.mjs packet` had nothing to print and `query --frame A` ended in a TypeError |
| Nobody decided the words. The taste brief had a voice and a number of words for each section; the text itself was first seen in the markup | No tool read a draft. `slop_scan` reads finished source and leaves invented figures as something to verify |
| The gate was the only map. It names every open check at once, in the order of its own list | A new job shows its last checks on its first minute |
| Whether the parts of a page are one system was not measured | `measures.json` had type, colour, light and motion, and nothing on buttons, corners or shared edges |

## What Taste does, and what was decided

| Taste Skill 2.6 | Better than here? | Decision |
|---|---|---|
| A 5.9 KB `SKILL.md`, with the rest loaded by the tool that needs it | Yes: ours is three times as long and the agent carries the order in its head | **Taken as a principle.** `next.mjs` prints one stage at a time. Our file stays longer, because the method is |
| Copy notes from the brief before any markup: a fact sheet, a voice card, an admission, a line for each section; a linter that counts the tells of machine-written copy | Yes | **Reimplemented** as `copy.mjs`, on the facts, voice and ledger that exist here. New: a section cites its facts, and a figure is checked against them |
| Twelve registers and fourteen forms of headline to choose from | They keep a weak page readable, and make pages alike | **Left.** The voice is written for each site in the taste brief |
| Layouts, palettes and faces dealt from tables, with a history of the last ten | It prevents repetition, and its own field notes name the house style that follows | **Left.** 0.5.0 did this and was measured: 3 palettes in 120 frames. Ideas are found; the history and the resting lists stay |
| At least eight sections on a full site | No | **Left.** The ledger and the score decide the length |
| `consistency.mjs`, 12,500 lines on the source | The question is right; the size is not | **Three measures** on the rendered page, tried on 34 pages |
| One starter stylesheet and shared primitives | It holds a page together | **Not needed.** The chosen frame's tokens, the shared stage and the hand-off do this. The measures above check that they did |
| `look.mjs`: one command that renders, joins and reports | Simpler than ours | **Left for later.** `audit_page` covers more; one command for the whole floor would be worth having |
| A Stop hook that holds the build | Equal | Kept as it is |

## How the pieces fit

- **References come after the ideas hold.** Shown earlier, a reference becomes the idea. At the sketch the packet names no file, for the same reason.
- **`next.mjs` keeps no state.** A second record of progress would disagree with the evidence sooner or later. It asks the gate, and before a plan exists it reads the files.
- **An invented figure has no excuse.** Every other rule can be answered with a reason from the subject, as in the rest of this project.
- **One new part in the kit.** `hung-prints` was added because no part treated a picture as a sheet of paper. A second candidate, a link to the next case that opens to the full screen, was dropped: `zoom-through` with a link does it. The travelling picture went into `page-transition`.

## What is not known

- No page has been built from a brief with 0.5.2 and judged. The tools were run on the recorded ceramics job and on the finished example sites.
- Whether agents follow `next.mjs` more closely than the list in `SKILL.md` has not been measured.
- The thresholds of the three measures are defaults. They were tried on pages, not on people.
- `hung-prints` was looked at in Brave 159 on macOS, at 1440 and at 390 with reduced motion. Safari, Firefox and a real phone were not tried.
