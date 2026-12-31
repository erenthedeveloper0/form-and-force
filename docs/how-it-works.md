# How it works

What happens between your sentence and the finished page, and which part of Form & Force does what.

```text
your prompt
   │  hook: "this is design work, load the skill"
   ▼
SKILL.md ── just under 2,000 words, always read
   │
   ├─ one question   a new site only: a reference from Awwwards, a direction of its own, or skip
   ├─ direction      the site everybody would get, then three that work in other ways; a walk through the kit;
   │                 one is chosen, and it has to have a signature
   ├─ references     search the library, open a few screens, watch a movement
   ├─ material       photographs, surfaces, models, drawings, a lit stage
   ├─ plan           what the scroll is, screens, what goes on from each into the next; the kit is asked
   ├─ build          the signature first, alone, until it holds; then the first screen; then the rest
   ├─ look           every screen at three widths and every join, as pictures; the signature is used
   └─ change         the weakest screen goes up or goes out; what would one remember tomorrow? again
```

The order is a habit, not a gate. Nothing has to be written down, no step has to be proved, and a small fix uses none of it.

## Loading

The plugin has one hook. When you send a prompt, `activate.mjs` looks for design work in it and, if it finds some, adds a sentence to the context asking Claude to load the skill. It matters more than it sounds: from its description alone the skill was loaded in none of twelve ordinary requests, and with the hook in all twelve ([execution study](../research/EXECUTION_STUDY.md)). The hook never blocks a prompt, and `FF_ACTIVATE=off` silences it.

The core text is read then. The other files under `references/` are read one at a time, when their question comes up: how to find an idea when the brief is thin, how to light an object, how to clean up a pinned scene. Pictures cost more than words, so the library is searched in words and only the three to five chosen screens are opened.

## Direction

Claude first says to itself which site everybody would get from this brief, and does not make that one. Then it takes the subject's verb and does it to the page, as literally as it can: knives cut it, a loudspeaker shakes it. In that way it thinks of three sites that *work* differently: how one gets round, what the scroll does, what type and pictures do, what answers the first touch. One of the three goes as far as the subject can bear. With all three in hand and none chosen it looks through the kit, whose answers begin with pictures, and asks it for each direction by subject, verb and feeling, because a part can make a direction stronger or show that something is possible. It chooses the one somebody would tell a friend about, and that may be the idea that came first. What happens there and nowhere else is the **signature**. It says in a sentence what happens and what the visitor does, and then writes down what comes of it on each screen: another word, another picture, another joke. Before the plan it is asked whether there is one: something distinctive, about this subject, that a visitor meets early. If all there is would be a usual hero, a menu, a gallery and a reveal, the plan waits and the directions are thought again. This happens in its head; ask for it if you want to choose yourself. What you have already decided is the direction: a doubt about it is said once, and then it is built as well as it can be. → [Direction](guides/direction.md)

## References

Before a new site you are asked once whether you want a reference from Awwwards, an original direction without a look at anybody else's site, or neither. A section, a fix and a review are never asked about.

What is already here comes first: the pictures and addresses you gave, the project's own references, the screens on your machine. For the questions they leave open there is a library. No site has to be consulted, and none at all is a right number too.

The library holds <span data-count="screens">125</span> screens from <span data-count="sites">54</span> sites, each described by what is there, why it works and what one could take from it. A search costs a few hundred tokens. Opening a result photographs the live site on your machine, or reuses the picture taken before, and prints its measures: the size of each line of type relative to the screen, the share of it each picture covers. That is enough to rebuild a section closely, and `compare` lays the reference beside your version. How strong sites move is there too: `moves` finds it in words, `film` shows a live site from its first moment down the page. → [References](guides/references.md)

## Material

Before there is a layout there is something to look at. `assets.mjs` searches open collections for photographs, scanned surfaces, light and 3D models under licences that allow the use, and shows them on a contact sheet. `draw.mjs` draws objects at their true size, marks and real streets. The kit's `studio` lights a 3D object the way a photographer would. → [Building](guides/building.md)

## Building

Claude writes the page in your stack, and the signature before anything else, alone, with real material, as large as the screen takes. If it does not hold after two honest tries, fewer things are made, and not a safer one. The kit has been walked through for the direction; while the page is planned it is asked again, for all screens and joins at once: living type, a gallery with weight, an opening, a wall one goes through. It says in a line each what the likely parts do. It is small, and `kit.mjs find` says so when it has nothing. Under the parts it names experiments that have tried something near: what one takes from those is the thought, and the page gets its own building. `kit.mjs look` shows the parts moving, as pictures. Then it does whichever makes the better page: take the part, change it, put two together, keep only its idea, or write its own. A part is never used because it is there, and never left out because it was not made today. → [The kit](reference/kit.md), [Motion](guides/motion.md)

## Looking

`look.mjs` opens the page at 1440, 834 and 390 px, scrolls it as a visitor would, and writes one picture per width with every screen on it, and one that shows each way from a section into the next in five moments. Under the pictures it says how each screen is built once its subject is taken away ("a picture to the edges, large words at the left"), which shows at once when a page is a new picture on an old skeleton. Then it lists **faults**, which are broken for somebody (a picture that did not load, words that cannot be read on the picture behind them, a page that a phone has to zoom out for), **details**, which are nearly right (two edges six pixels apart, a word alone on its line), and **questions**, which are habits of generated pages that may be right (a row of equal boxes, ten sizes of type). Claude opens the pictures and first sees the page as a row of stamps: at which would somebody stop? Then it improves the weakest screen or takes it out. It uses the signature with `look.mjs --use`, which drags, clicks, types and scrolls as a visitor would, by mouse and by thumb, and photographs what the page answers. And it asks what somebody would remember of the page tomorrow: if that is only a colour or a mood, the signature is the next piece of work. Two rounds at least. → [Quality](guides/quality.md)

Before a launch or in a review, `audit_page.mjs` and `interaction_check.mjs` go deeper: keyboard, names, focus, reduced motion, weight, layout shift, triggers that leak.

## Reporting

The last message says what was made, the idea in a sentence, what is sample content, and what was not checked. If no browser was available it says that nothing was seen.

## What it costs

In our comparison a page made with the skill took longer and cost more than one made without it, mostly for opening pictures and for the extra round. The figures are in [Evaluation](development/evaluation.md).

## Reading on

What the agent reads is published as it ships, under **The skill** in the site's navigation, beginning with [SKILL.md](../skills/form-and-force/SKILL.md). How the repository is organised is in [Architecture](../ARCHITECTURE.md).
