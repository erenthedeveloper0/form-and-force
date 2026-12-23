# Known issues

What the bug pass for 0.5.1 found and left alone, with the place in the code. Line numbers are those of the commit that last changed this page. What it fixed is in the [changelog](../../CHANGELOG.md), and the limits that are there on purpose are in [limits](limits.md).

## Things a check cannot see

| Where | What happens | Why it stays |
|---|---|---|
| [`design_facts.mjs:476`](../../skills/form-and-force/scripts/design_facts.mjs#L476) | Words covered by another painted block, such as a coloured panel without a picture, are not found by `text-over-picture`. It looks at images, film, canvas and drawings. The clinic example had this at 768 px, and only the pictures showed it | A painted block behind words is normal and one in front of them is a defect. Telling them apart needs the stacking order, not only the colours. Look at every width |
| [`design_facts.mjs:516`](../../skills/form-and-force/scripts/design_facts.mjs#L516) | A thin line drawn through a word is not found. A line of text fails when a third of what lies behind it is too close to its colour, and a thin stroke covers less | A lower share would report photographs that people read without trouble |
| [`jury_score.mjs:165`](../../skills/form-and-force/scripts/jury_score.mjs#L165) | The score accepts `fresh` from anyone. It cannot tell that the juror was also the critic of the ideas, which makes a jury invalid | The record holds only what its author writes. [jury.md](../../skills/form-and-force/references/jury.md) and [concept.md](../../skills/form-and-force/references/concept.md) state the rule |
| [`start.mjs:382`](../../skills/form-and-force/scripts/start.mjs#L382) | Lists and objects of the wrong shape are named. A value of the wrong kind inside them (a number where a sentence belongs) is left to the rule that reads it, so its message can be about the rule and not the type | The eight answer files have schemas in `request.json` for the author. Checking every value twice would repeat them |

## Things that can give a wrong answer

| Where | What happens | What to do |
|---|---|---|
| [`motion_strip.mjs`](../../skills/form-and-force/scripts/motion_strip.mjs) | A strip of a page load starts when the server answers, not when the page is first drawn. With eight strips filmed at once, one in eight missed an entrance, most likely because the page was drawn after the strip had ended | Film one moment at a time, or give it a longer `--span` |
| [`audit_page.mjs:477`](../../skills/form-and-force/scripts/audit_page.mjs#L477), [`audit_page.mjs:484`](../../skills/form-and-force/scripts/audit_page.mjs#L484), [`audit_page.mjs:497`](../../skills/form-and-force/scripts/audit_page.mjs#L497) | If one of these three readings breaks on a page, it counts as "nothing found". The readings beside them now say "not measured on this page" | They run once for every screen, so the message has to be gathered per width first |
| [`kit.mjs`](../../skills/form-and-force/scripts/kit.mjs) `check` | On a machine that is busy with something else, a picture in a long gallery can still be on its way in when the page is read, and is then reported as content that stayed hidden. It happened once in four runs of `gallery-scenes.html`, while a second test suite ran beside it | Run it again with nothing beside it before you look for a fault |
| `test_rendered_tools.MotionStrip` | The test of a short movement between two pictures can miss it while other browser tests run beside it. It failed once in each of two runs of five suites at a time (2026-12-22) and passed every time alone, four out of four | Run it alone before you look for a fault |
| `test_force.Rendered` | The check of the scenes gallery reported one picture still hidden when other browsers ran beside it, once in three full or partial runs on 2026-12-22. It passed twice out of twice alone, and in the run after | Run it alone before you look for a fault |
| [`force.mjs:138`](../../skills/form-and-force/scripts/force.mjs#L138) | The site type is read from English keywords. A brief in another language, or a word with two meanings that no rule covers yet, gets the wrong playbook | The plan calls it a second opinion, and `proposal.json` can overrule it with a reason |

## Things that cost time or tidiness

| Where | What | Note |
|---|---|---|
| [`test_rendered_tools.py:72`](../../tests/test_rendered_tools.py) | The audit tests open eight fixture pages at every width before the first test, about 200 seconds | The tests share the eight reports, so splitting them would open more pages. Running the test files at the same time is faster |
| `scripts/*.mjs` | About 45 functions are exported and used only in their own file | None is dead code. The word `export` can go when the file is next changed |
