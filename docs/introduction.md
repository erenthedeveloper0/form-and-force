# Introduction

Form & Force gives a coding agent a method for web work: marketing sites, portfolios, e-commerce, SaaS products, dashboards, editorial pieces, immersive WebGL and design systems. It covers creative direction, interface design and motion engineering, and it ends with the agent judging what it actually built.

It is an [Agent Skill](https://agentskills.io/specification): a folder of instructions, references and tools that an agent loads when a request matches. It is packaged as a Claude Code plugin, and as a standalone skill for claude.ai and the Skills API. It is free and open source under the MIT License.

## The problem

Ask a capable agent for a website and you get competent, predictable work: a centred hero, three feature cards, a violet gradient, a tasteful serif, a fade-up on every section. Ask it to be original and you get the most typical original thing. The research behind this project ([creative method](../research/CREATIVE_METHOD.md)) traces this to three causes. A fourth showed in the pages of 0.5 ([flow](../research/FLOW_RESEARCH.md)), a fifth shows across projects ([design intelligence](../research/DESIGN_INTELLIGENCE.md)), and a sixth in this skill's own builds ([kit-first decisions](development/kit-first-decisions.md)):

| Cause | What happens |
|---|---|
| **The mode** | Asked to choose, a model chooses the most typical option, including the most typical "unusual" one |
| **Words** | Directions described in prose sound different and render as the same page |
| **Self-defence** | Whoever wrote the rationale finds the result convincing |
| **Nothing left out** | Every section is made as well as it can be, and none is held back, so the page has no shape and no moment |
| **Repetition** | One agent, project after project, converges on the same few page structures, whatever their surface |
| **The unused shelf** | Given a library of good parts, an agent lists it, admires it, and writes everything from scratch |

Instructions alone do not fix these. "Be bold" and lists of things to avoid move the output to the nearest thing not on the list.

## What Form & Force does about it

Each cause gets a mechanism, not an instruction.

| Cause | Mechanism |
|---|---|
| The mode | One **creative brief** comes before any layout: an idea with the fact under it, the obvious one named, another turned down with a reason. A script refuses a line that a rival could sign |
| Words | Decisions are made on **real pages**: the candidates for every section are drawn in this site's own colours, and the first page exists before anybody argues for it |
| Self-defence | The built page is **judged cold**, from screenshots, against the page any competent agent would have made; a script checks the jury's marks against the evidence and computes the verdict |
| Nothing left out | The brief also says what this site **never does** and names its one signature. Every section gets a loudness before it gets a layout, and most of them are quiet |
| Repetition | Every page's structure is **measured** (its opening, where the picture sits, the order of its sections) and compared with the category's stock pages, with the kit and with earlier projects |
| The unused shelf | The kit is asked **for every section**. What fits is used, or turned down with a reason; the first page is put together from it, and the finished page is read for what really became of each piece |

Around those mechanisms sits a full method: reading the repository and the subject, setting how ambitious the project should be, taking one Awwwards Site of the Year as the measure of how good it has to be, writing the words before the page, redesigning the first page until it belongs to one client, building in the project's own stack, and clearing ten hard gates for accessibility, function, responsiveness, performance and honesty. [How it works](how-it-works.md) walks through it.

## What makes it different

- **It has no look of its own.** A public-service form, a trading dashboard and an immersive launch each get their own answer. Three projects made with it should not resemble one another, and the skill's own habits are on its list of defaults to check for.
- **Ambition is set per project.** A register (Quiet, Composed, Expressive or Radical) decides what bold means. A restrained service site is not marked down for having no WebGL.
- **Decisions are made by looking.** Drawn candidates before prose, the rendered page before the rationale.
- **Nothing is invented.** No made-up testimonials, logos, metrics or screenshots. Missing proof becomes a labelled slot.
- **Your stack, your code.** It inspects first, keeps working architecture and uncommitted work, and adds dependencies only for a stated need.
- **The floor is not traded for beauty.** WCAG 2.2 AA, a designed reduced-motion version, real controls and performance budgets are gates, separate from the judgement of whether the work is good.
- **It reports honestly.** The report says what ran, what passed and what was not verified.

## What it is not

- **Not a template.** It has a kit, and a page may not end as the kit: each piece is measured against what it became, and an opening that has not moved is refused. The [component atlas](reference/component-atlas.md) describes jobs, states and tests, never designs.
- **Not a website generator.** It works inside a coding agent, on your repository, in your stack.
- **Not a guarantee of taste or awards.** It makes using good parts, looking, leaving out and rejection hard to skip. It cannot promise a good idea.
- **Not for native apps.** iOS and Android guidance is out of scope.

## Who it is for

- People who use Claude Code (or another agent that reads Agent Skills) to design and build for the web, and want work that belongs to the project rather than to the model.
- Designers and engineers who want an agent to use good parts well, and to judge its own output against evidence.
- Teams who need accessibility, performance and honesty treated as gates, not as polish.

## Limits

- **Efficacy is unmeasured.** The model evaluations have not been run on any release. There is no measured evidence yet that the skill improves outcomes over no skill. The case for it is argued in the [research](../research/CREATIVE_METHOD.md).
- **The rendered tools need a browser.** The kit look, the page audit and the motion strip need Playwright with Chromium. Without them the method runs on static checks, and the report says so.
- **Checks are heuristics.** The scanners and the audit raise candidates and questions. They do not certify accessibility or field performance.

The full list is in the [README](../README.md#limitations) and [compatibility](reference/compatibility.md).

## Next

[Install it](installation.md), then follow the [quick start](quick-start.md).
