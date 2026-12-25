# Taste and flow

Two things separate a competent page from one that somebody made on purpose. **Taste** is the judgement that leaves things out: where a page spends, where it holds back, and when it is finished. **Flow** is how the page is composed as one piece: its order, its one moment, and how each section becomes the next. Form & Force treats both as work with steps, files and checks. Taste comes first, and what it decides sets what the flow may spend.

What good means for each part of a page, and the measures of it, apply to every page and section. The taste brief, the score, the storyboard and the blind rounds belong to the long way (`start.mjs --explore`); by default their questions are answered once, in the [creative brief](kit-first.md#before-the-kit-is-opened) and the page's rows. A fix gets neither.

## The taste brief

[taste.md](../../skills/form-and-force/references/taste.md) · [`taste`](../reference/tools.md#taste)

Before the first sketch, the agent writes `.ff/taste.json`, a page of commitments you can read in a minute (`taste.mjs show`):

- the one idea every section serves;
- three things this site always does, and three it never does;
- where it spends, and where it stays plain on purpose;
- the cliché of your sector, and the one after it, which is where a model goes when it is told to avoid the first;
- four decisions, each with the fact behind it and what was turned down;
- a voice, with words it uses and words it does not;
- a ledger: one job, one leading thing and a number of words for each section.

`taste.mjs check` crosses out the brand's name and reads the lines again. If a rival could sign what is left, the brief is refused, and the empty sketch files are not written until it holds. It also compares the decisions with those of your last six projects. More than half the same needs a reason with a fact, because that is how a house style begins.

A limit in the brief is a question and not a law. "This section plans 110 words where a loud one usually holds 35" is answered by a line that says what needs them.

## The words

Before the first sketch, the agent writes what the page says (`.ff/copy.json`): what this is in one plain sentence, the one action, one thing the page admits, and for each section of the ledger what the visitor sees, a heading that makes its point, and the facts it stands on. `copy.mjs check` refuses an opening that leaves a stranger guessing, a heading that only names its section, and any figure or claim without a source. The sketches are drawn with these words, each act of the score starts with its own, and `copy.mjs page` compares the finished page with them.

If you have your own copy, give it to the agent: it goes into the draft as it is, and the checks say what they would question. You decide.

## How each section stands

[composition.md §13](../../skills/form-and-force/references/composition.md#13-how-each-section-stands) · [`compose`](../reference/tools.md#compose)

The first screen of a page gets the attention, and what comes under it gets the template: three cards, a picture beside text, a line in the middle. So when a sketch is chosen, every other section is decided too, from what it holds. Nine weeks of work is a length of time. Four plans are lines that cross. `compose.mjs` names the shape it reads in the words, offers three layouts that are far from each other and from the neighbours, and draws them with the page's own headings. The agent chooses by looking, or draws its own, and has to say what a stranger could still tell with the heading covered.

After the build the same tool reads the page: which sections stand alike, where three in a row are led by words, what drifted from the plan, and three other ways for each. You can run it on any page, with no job around it: `compose.mjs read <url>`.

## Three scores, chosen cold

[flow.md](../../skills/form-and-force/references/flow.md) · [`flow`](../reference/tools.md#flow)

When a sketch is chosen, the page is written as a **score**: acts in an order, each with its job, how loud it is and how many screens it runs. One **signature** carries the idea and comes back changed near the end. One small **thread** opens the page, travels through it and closes it. Between every two acts there is a **hand-off**, picked from <span data-count="handoffs">20</span> ways to get from one to the next, of which a fade is only one.

The agent writes three scores. Each has another shape (<span data-count="arcs">12</span> are described, and three are dealt away from your recent projects), another verb and another fact. One fresh reader, who does not know which is the favourite, chooses.

## The signature, before the page

The moment a page is remembered by is the part most likely to fail, so it is made first and alone:

1. **Three rough films** in grey, each from another fact. Jurors whose eye was checked rank them blind.
2. **The spike.** The winner at full finish, on film, for one fresh juror. It passes with 18 of 25 and nothing marked 1.
3. **Material.** Anything loud says what it is made of, where that comes from and under which licence. [`assets`](../reference/tools.md#assets) fetches scanned surfaces, light and models from Poly Haven and ambientCG, which are CC0, and keeps the record. If material is marked 2 or less twice, the next try has to use another source. Another shader does not count.

## The storyboard

[`storyboard`](../reference/tools.md#storyboard)

One rough frame for each act and each hand-off, at the width of a desk and of a hand. A fresh juror reads them as one strip before anybody builds. This is the cheapest place to find a middle that sags.

## Several builders, one hand

[`assemble`](../reference/tools.md#assemble) · [`seams`](../reference/tools.md#seams)

`flow.mjs handoff` makes a folder for each builder: its acts, its words, the taste brief, the frames of its acts and of both hand-offs, one page of rules, and a contract written from the code of the shared stage, so that it cannot name something the stage does not do. Each act comes back as a folder and is tried alone on a bench. The first loud act after the signature comes in two versions, and the lead picks without knowing which is which.

`assemble.mjs` refuses an act that would break the page for the others, and joins the rest in the order of the score. From there on one hand finishes the page: one finishing layer, one motion, one type. `seams.mjs` measures how long every act really runs and lays every hand-off side by side. Something has to come out before `finish` passes, and it is looked for in the source.

An agent that works alone does the same with one builder, itself.

## Rounds that only go up

[`review`](../reference/tools.md#review)

The builder never marks its own taste. For every round:

1. It writes down the marks it expects, which are sealed.
2. Three fresh jurors get one folder each: art direction, type and colour, motion and interaction. Each first sorts six pairs whose answers are known, one of them the same picture twice. Under five right, their marks are not used.
3. Each compares this round with the best one so far without being told which is which, and only then marks both. The new round's marks count.
4. The round replaces the best one when two of three prefer it. Otherwise the best one stays, and its source can be put back.

It passes when each juror gives 18 of 25 or more and nothing under 3. After three rounds without a pass the agent stops and shows you what it has, with the marks. Only you can ask for more. Where your agent cannot start fresh contexts, you are the best juror. If it looks cold itself, high marks stop the rounds as well and are not a pass: you decide.

The gap between what the builder expected and what the jurors gave is kept. It is the honest measure of how far an agent's own opinion of its work can be trusted.

## What is measured

`taste.mjs measure` reads <span data-count="measures">28</span> things off the rendered page: how much larger the leading element is, whether what belongs together stands together, how often the accent is spent, the length of a line, the words on a screen, and small details such as quotes and dashes. Each value says whether it has a source or is a default of this skill. What fires is a question. Fix it, or answer it with a reason from the subject.

## What this cannot do

- **It does not guarantee a page that passes.** In [the one recorded trial](../development/taste-and-flow-plan.md#the-trial) every stage worked and the page stopped after three rounds without a pass: 16, 18 and 19 of 25, and 79 of 100 from the final juror, where 86 ships.
- It cannot promise a good idea or an award. It makes looking, choosing and leaving out hard to skip.
- Jurors are models too. The calibration pairs catch a bad eye. They do not prove a good one.
- The thresholds (18 of 25, five of six, three rounds) are reasoned, not measured on people.
- No blind study has compared pages made this way with pages made from a strong prompt alone, or with 0.5.1 without these stages. It is first on the [roadmap](../../ROADMAP.md).

## For the agent

[taste.md](../../skills/form-and-force/references/taste.md) · [flow.md](../../skills/form-and-force/references/flow.md) · [builder-rules.md](../../skills/form-and-force/assets/builder-rules.md) · the research: [taste](../../research/TASTE_RESEARCH.md), [flow](../../research/FLOW_RESEARCH.md)
