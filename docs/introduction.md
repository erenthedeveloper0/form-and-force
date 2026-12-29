# Introduction

Form & Force is a skill for coding agents that make websites. It is a folder of short guidance and small tools that Claude loads when somebody asks for a site, a page, a section, a piece of motion or a design review.

## The problem

Ask a capable agent for a website and you often get good ideas drawn in flat colour. We compared pages that Claude makes from one sentence with 54 award-level sites, and the difference was not where most advice looks for it.

| Cause | What it looks like |
|---|---|
| **There is nothing to look at** | Text and boxes on coloured bands. On the award-level sites one picture, film or scene covers the whole first screen at the median |
| **The best was never seen** | The model designs from memory, and memory is an average |
| **Hard things are avoided** | A lit object, a dissolve, a scene that follows the scroll take an afternoon to get right, so a card takes their place |
| **Nobody looked** | The page is judged from its code, or from one screenshot. The weak screen in the middle stays, because no one saw it |
| **It stops early** | The first good idea is taken, and the first version that works is delivered |

Instructions do not fix this. This skill tried: its [execution study](../research/EXECUTION_STUDY.md) measured that 0.4.0 built much the same page as Claude without it, and by 0.5.3 the answer had grown to nine mandatory stages, fifty-five scripts and a gate at the end. [Decisions](development/decisions.md) has the account.

## What Form & Force does about it

| Cause | Answer |
|---|---|
| **There is nothing to look at** | **Material**: tools that find or make it. Licensed photographs, scanned surfaces, 3D models, a lit stage for an object, drawings at true size |
| **The best was never seen** | A **library** of <span data-count="screens">125</span> screens from <span data-count="sites">54</span> sites, found in words in a second, opened as pictures, measured so that one can be rebuilt; and <span data-count="moves">19</span> movements, with a command that films a live site |
| **Hard things are avoided** | A small **kit** of parts that already work: liquid and handwritten type, galleries with weight, openings that become the page, a lit stage. One looks at a part moving, then takes it, changes it, joins two, keeps only its idea, or makes something else. Beside them lie <span data-count="ideas">24</span> **experiments**, tried once, to widen what one thinks possible |
| **Nobody looked** | **Eyes**: one command photographs every screen at three widths, for the agent to open and judge |
| **It stops early** | A way to go past the first good idea: three sites that *work* differently before one is chosen. And a **second look**: a short text says what a jury would say, asks what one would remember tomorrow, and asks for another round |

Everything is optional. The core instructions are just under 2,000 words; the rest is read when its question comes up.

## What it is not

- **Not a style.** It ships no palette, no typeface and no template. Two projects made with it should have nothing in common.
- **Not a process.** There are no stages to complete, no files to fill in and no gate that keeps a session open.
- **Not a guarantee.** It makes good work more likely. In our own blind comparison pages made with it were preferred on three briefs of three ([evaluation](development/evaluation.md)); that is a small sample, judged by models.
- **Not for native apps.** Web only.

## Who it is for

People who ask Claude Code for websites and want more than a competent page: studios, developers with a design eye and without one, founders who need one page that is remembered. It also works on an existing codebase, on one section, or as a reviewer that changes nothing.

Next: [install it](installation.md), or read [what happens after you send a prompt](how-it-works.md).
