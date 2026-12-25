# Decisions: the kit first (0.5.3)

What was wrong with how the kit was used up to 0.5.2, what was changed, what was taken out of the way, and what the first builds showed.

## What was wrong here

The complaint was simple: a large kit, and pages that looked as if there were none. "Make me a portfolio site." was followed from the request to the finished page, in the code and in the records of the two published example builds.

| Where it broke | Finding | Evidence |
|---|---|---|
| Activation | Nothing was wrong for a whole site. A part of an existing page was missed | The hook classifies "Make me a portfolio site." as a site. "Add a testimonials section to my homepage" was "not web design work" |
| Invocation | The kit was forbidden to begin from | `SKILL.md`, `kit.md` and the output of `start.mjs` said to study the kit, to open it only after the ideas held, and never to start from it |
| Retrieval | At most three references for a whole page, chosen before anybody had said what its sections were | `force.mjs query` ran once per frame. The 48 sections were in the catalogue and no query of a build could return one for a section of the page |
| Integration | None was asked for | Both example builds have an empty list of kit parts and no `data-ff` attribute. Nothing in the gate noticed |
| Adaptation | It was punished | The uniqueness check refused a page that stood like the kit, and had no word for a page that began there and moved |
| Feedback | "Unused" was a complete answer | A verdict on each reference closed the gate, whatever the verdict was |
| Quality | No outside measure of how good is good | The jury compared with the page any agent makes, which is a floor |

So the failure was not in discovery and not in the size of the kit. The method told the agent not to use it, the engine could not offer it where it was needed, and the gate could not tell.

## What was decided

- **The kit is a stage, not advice.** Every section asks before there is a page. The page is assembled from the answers, and the gate reads the page for them.
- **Retrieval by section.** The query is the row of the page: its kind, the shape of its content, how much there is, how loud it is, what stands beside it. The engine, its catalogue and its weights are the ones that were there.
- **Using is measured, not reported.** The ledger compares the layout rules of a section with those of the piece it came from. "Opened" and "used" are different words in it, and "only dressed" is a third.
- **Turning a piece down is allowed and costs a sentence.** From a fit of 60 a piece really fits, and leaving it needs a reason. Under that, making the section oneself is the normal case.
- **The opening has to move.** It is the screen everybody sees, so it may not end as the layout it began as. A quiet section may stay close to its piece.
- **Four inputs, in order:** the client, the benchmark, the kit, this design. A Site of the Year says how good; it is never a source of parts.
- **The list of winners is a file.** Which site won which award is read from the official lists, with the date it was read and what the address showed then. A model's memory of awards is not a source.

## What was taken out of the way

The default path had sixteen stages with seven separate acts of judging. Two example builds went through all of them and were marked 78.5 and 77 of 100, so the length did not buy the quality. By default these are gone:

| Gone from the default path | What does its job now |
|---|---|
| Twelve seeds, treatments worked out beat by beat, the cold critic, the proposal, the taste brief: five files | One creative brief, checked by the same rules: a fact under the idea, the obvious one named, one turned down, one signature |
| Sketches on a board | The candidates for every section, drawn in the site's own colours; and a first page that exists |
| The layout file, the score, the storyboard, three critics for them | The rows of the page say what leads, how loud each section is and what moves |
| The signature as a film of its own, judged | The signature is a section of the page with a mark, looked at with the rest |
| Blind rounds with three jurors, then a jury | One fresh juror, who also answers for the benchmark and the kit |

None of it was deleted. `--explore` runs the whole old way, `--deal` deals frames, and a build that was started with an earlier version keeps its own stages.
