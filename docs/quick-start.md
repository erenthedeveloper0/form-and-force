# Quick start

This page assumes Form & Force is [installed](installation.md) as a Claude Code plugin. It takes you from a first request to reading the report.

## 1. Describe the work

Open Claude Code in your project and describe what you want, in your own words: "Make me a portfolio site." is enough. In the plugin, a hook recognises design work before Claude starts and has it load the skill; other requests are left alone. To load it explicitly, start with `/form-and-force:form-and-force` (as a personal skill: `/form-and-force`).

Say what matters and what must not change. Examples, from small to large:

```text
The menu on our docs site jumps when it opens and does not close with Escape. Fix it.
```

```text
Our pricing page looks like every SaaS template. Redesign it around how
accountants actually compare plans. Keep the existing Next.js stack.
```

```text
Design and build the launch site for our ceramics studio. We have product
photography of twelve pieces and our kiln logs. Nothing else is decided.
```

```text
Audit the marketing site at https://example.com. Do not change anything yet.
```

The skill scales the method to the job. A fix gets a short pass. A full site gets every stage. To see directions before anything is built, ask for them: "Show me three directions first."

## 2. What you will see

| Stage | What Claude does | What you might be asked |
|---|---|---|
| **Start** | Runs `start.mjs` on your words: a first reading of the kind of site, the register and the scope, and the page any agent would make | Nothing: your words and the repository decide, and what is assumed is marked as an assumption |
| **Read and brief** | Inventories the repository, collects facts about the subject, and writes one creative brief: the idea, the one moment, the voice, type, colour, motion and pictures | Only for facts it cannot discover: real proof assets, legal constraints, brand rules |
| **Benchmark** | Takes one Awwwards Site of the Year that fits, looks at it, and says what three to five of its principles become for you | Nothing. Name another site as your reference, or say you want none, and that is what happens |
| **Words and screens** | Writes what every section holds, does and says, before there is a page | Nothing |
| **The kit** | Asks the kit for every section, looks at the candidates in your colours, and assembles a first page from what fits | Nothing, usually |
| **Make it yours** | Real words and pictures, then the opening, the signature and every other section, until nobody would name the kit | Nothing, usually |
| **Floor** | Runs your build, typecheck, lint and tests, the static scan and the rendered audit, and checks the ten gates | Nothing |
| **Jury** | Judges the rendered page from screenshots and filmstrips: a cold read, a test against the twin, ten dimensions out of 100 with evidence, and a verdict computed from them | Nothing; a "rework" or "redirect" verdict sends it back to work |
| **Gate** | Keeps working until every check has run since the last change and the jury ships the page. If you are happy with the work as it is, say so: the gate records your words and lets the session end | Nothing |
| **Report** | Hands over the idea, the benchmark, what came from the kit and what was made for you, what changed, every command with its actual result, the jury's marks, open findings and anything unverified | Decisions only you can make |

The brief, the plan and the evidence go in `.ff/` in your project. Add `.ff/` to your ignore file.

## 3. Optional: the rendered tools

The drawn candidates, the page audit, the motion strip, the interaction check and the kit check need Playwright and a browser. They use the Chrome, Edge, Chromium or Brave you have, and one command installs the driver into the skill's own cache, without adding anything to your project:

```bash
node skills/form-and-force/scripts/browser.mjs setup
```

Without a browser Claude runs static checks, and says so in the report.

Details are in [installation](installation.md#optional-rendered-tools).

## 4. Use the tools yourself

The tools also run without Claude. They are free, offline and print their usage with `--help`. In a clone of this repository:

```bash
node skills/form-and-force/scripts/inspect_repo.mjs path/to/project            # what the project is made of
node skills/form-and-force/scripts/slop_scan.mjs path/to/project --strict      # failures and default patterns
node skills/form-and-force/scripts/foundation.mjs ask "three plans, monthly and yearly" --as pricing   # what the kit has for one section
node skills/form-and-force/scripts/benchmark.mjs list                          # the Sites of the Year it knows
node skills/form-and-force/scripts/motion_tokens.mjs --action glide --flow bound
```

With Playwright available:

```bash
node skills/form-and-force/scripts/audit_page.mjs https://example.com      # first screen, flatplan, facts, focus walk, LCP and CLS
node skills/form-and-force/scripts/sketch_board.mjs a.html b.html c.html   # compare sketches side by side
node skills/form-and-force/scripts/motion_strip.mjs https://example.com --trigger "click:#menu" --interrupt 120 --exit undo
```

Every tool is described in the [tools reference](reference/tools.md).

## 5. Read the report

The report follows [a fixed template](reference/templates.md#handoff-report). Read it in this order:

1. **The idea and the twin.** Is the idea specific to your project, and does the page do something the twin would not?
2. **The kit.** What each section began as, and what was changed.
3. **The floor.** Every gate with its evidence. A gate that did not pass is named, with the reason.
4. **The jury.** Marks with one line of evidence each, the verdict, and the findings still open.
5. **Not verified.** Anything that was not run or could not be checked. Nothing is reported as passing unless it ran.

## Next

- [How it works](how-it-works.md): the method end to end.
- [Creative direction](guides/creative-direction.md): how the idea is found, and how to steer it.
