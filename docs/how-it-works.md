# How it works

Form & Force is a method with tools attached. This page follows one job from request to report, defines the words the method uses, and shows which tool serves which stage. The agent's own instructions are in [SKILL.md](../skills/form-and-force/SKILL.md).

## The loop

```text
start → read → brief → benchmark → words and screens
      → the kit, section by section → first page → make it theirs
      → look and measure → jury (scored, cold) → ship | refine | rework | redirect
```

1. **Read** the repository and the subject: the stack and its conventions, the design-defining files, and eight or more concrete facts from at least four kinds of source about what the project is for. `start.mjs` also prints **the twin**: the page any competent agent would make from this brief.
2. **Brief.** One page of decisions in `.ff/brief.json`: what this is, its one idea and the fact under it, the obvious idea and one that was turned down, the one signature moment, what the site always and never does, its voice, type, colour, motion and pictures. A brief that a rival could sign is refused, and only an accepted one becomes a plan and tokens.
3. **Benchmark.** One Awwwards **Site of the Year** from the official list, chosen by relevance. The agent looks at the site and says what three to five of its principles become for this client, and where on the page. You can name another reference, or have none.
4. **Words and screens.** For every section, before there is a page: its one job, what stands there and how many, what the eye lands on, how loud it is, what moves, and its words, each from a fact. A figure or a claim that nobody has supported is refused.
5. **The kit, section by section.** F.O.R.C.E. is asked once for the page and once for every section. The candidates are drawn in this site's own colours, the agent looks at them, reads the ones worth using, and takes them or turns them down with a reason.
6. **The first page** is put together from what was taken, in the client's tokens and with the page's own headings. It is a foundation, and it looks like one.
7. **Make it theirs.** Real pictures and words first. Then the opening and the signature, then the loud sections, then the quiet ones: what leads, the scale, the line, the crop, what a visitor does. Where the kit has nothing good enough, the section is made here. The **ledger** compares each section with the piece it came from.
8. **Look, and measure**: ten hard gates for accessibility, function, responsiveness, performance and honesty; how every section really stands; and the page's structure against the stock pages, the kit and earlier projects.
9. **Sit the jury** on the rendered page: a cold read, a test against the twin, ten dimensions marked out of 100 with evidence, whether each principle of the benchmark is on the page, whether it could be taken for the kit's demo, and a verdict, computed by a script, that can send the work back to the idea.

Then the gate, and a report of what changed, what ran and what was not verified. [From the kit to your page](guides/kit-first.md) follows steps 3 to 7 closely.

### Four inputs, kept apart

| | Input | What it decides |
|---|---|---|
| **A** | The client: brief, brand, wishes | The direction. It has the last word |
| **B** | A Site of the Year | How good the page has to be, as principles. Never a layout, a colour or a line of code |
| **C** | The kit | Working pieces to build from |
| **D** | This design | What makes the page nobody else's |

When they disagree, the higher one wins.

### The long way to an idea

When the idea itself is the product (a campaign, a launch), or when you ask to see directions first, `start.mjs --explore` replaces steps 2 to 7 with the method of 0.5.1: twelve ideas from questions that change from run to run, three treatments marked by a fresh reader, sketches drawn from nothing and chosen on a board, a score, a signature proven alone, a storyboard, and taste reviewed in blind rounds. It takes sixteen stages instead of nine. [Visual exploration](guides/visual-exploration.md) and [taste and flow](guides/taste-and-flow.md) describe it. `start.mjs --deal` deals frames from a deck instead.

## Scaled to the job

| Scope | Examples | Path |
|---|---|---|
| **S: a fix** | A jittery animation, one state, an accessibility defect | Read, fix inside the existing language, floor checks for what changed, report. No stages |
| **M: a component or section** | A pricing table, a navigation, one hero | Seven stages: three facts, a short brief, one row of words, the kit, and the section in its place on the page. No benchmark and no jury |
| **L: a page or flow** | A landing page, a checkout, onboarding | Nine stages; one juror; two rounds |
| **XL: a site, product or launch** | A full site, a redesign, a design system | Nine stages; the juror sits in a fresh context; three rounds |
| **Review only** | "Audit this", "critique this" | Evidence, floor and jury on what exists. Nothing is redesigned uninvited |

The project's **mode** (brand site, SaaS application, dashboard, editorial, luxury, campaign and so on) sets the usual register, key frame and performance budget. The fifteen modes are in [project-modes.md](../skills/form-and-force/references/project-modes.md).

## The words the method uses

| Term | Meaning |
|---|---|
| **Register** | How far this project should go. Quiet (the task is the experience), Composed (clear, with a point of view), Expressive (authored), Radical (a world with its own rules). It decides what counts as bold, and lets the jury tell restraint from timidity |
| **Twin** | Five lines describing the page any competent agent would produce from the brief. It is not banned; it is the benchmark |
| **Truth inventory** | Which proof really exists: named customers, sourced numbers, permitted quotes, real screenshots. Missing proof becomes a labelled slot |
| **Material in hand** | What the project actually has: photography, interface, data, objects, film. It limits what a treatment may rely on |
| **Move** | With `--explore`. A way to turn a brand fact into an idea, asked as a question, such as "Read the name as if it were a plain description". 15 moves; five are dealt to each run, with three lenses |
| **Seed** | One sentence with a verb: what the visitor sees happen, and to what. Kept, killed, or pushed into something better |
| **Treatment** | With `--explore`. A seed worked out beat by beat (`O1`…, `SIG`, `J1`…), with its rule, its signature moment, what carries it down the page and what builds each beat |
| **Cold critic** | A fresh context, or the user, that reads only the brief, the subject and the treatments, and marks each on six criteria. The bar is 70 of 100 |
| **Benchmark** | One Awwwards Site of the Year from the official list, as the measure of quality. Three to five of its principles are turned into something of this client's; its layout, colours and code are never taken |
| **Kit** | The library a page is begun from: sections, openings, motion, WebGL surfaces |
| **Fit** | How well a piece suits one section, out of 100, by what the section is, what it holds, how loud it is and what stands beside it. From 60 a piece really fits, and leaving it needs a reason |
| **Ledger** | For every section: what was asked, what fitted, what was read, taken or turned down, and how far the finished section has come from the piece it began as |
| **Raw, dressed, adapted, recomposed, bespoke** | The ledger's words: as it came from the kit; only its words and colours are new; changed; stands in another way; made here |
| **Taste brief** | With `--explore`. One page of commitments, made before the first sketch: the idea, three always, three never, where the page spends, the sector's cliché and the one after it, a voice, and a ledger with one job and one leading thing for each section |
| **Score** | With `--explore`. The page composed as one piece: acts in an order, each with a job, a loudness and a length; one signature that comes back changed; one thread; a hand-off between every two acts |
| **Arc** | The shape of a page, such as a countdown or a held breath, each with a rule a score can be checked against. <span data-count="arcs">12</span> of them; three are dealt, away from recent projects |
| **Hand-off** | How one act becomes the next. <span data-count="handoffs">20</span> ways in six groups; a page made only of fades is refused |
| **Spike** | The signature built alone at full finish and judged on film, before a page is built around it |
| **Champion** | The best round of a review so far. The next round replaces it only when jurors choose it blind |
| **Hand** | With `--deal`, and when a step of an explored idea fails three times: key frames with four cards each, dealt by `deal.mjs`. No two frames share a lens, structure or narrative family |
| **Lens** | A question that forces a position out of the subject, such as "What is the true size of the thing, unrounded?" 26 lenses in 8 families |
| **Structure** | A compositional principle for the key frame, such as *spine* or *specimen*. 17 structures in 6 families |
| **Narrative** | How the whole page unfolds after its first screen, such as *procedure*, *claim and evidence* or *atlas*. 12 narratives in 6 families |
| **Subject model** | The facts about the subject, each marked fact, assumption or unknown with its source; the truth inventory; the material in hand. Written into `.ff/direction.json` |
| **Lead medium** | What carries the frame: type, drawing, generative, interface, data, photo, object or footage |
| **Device** | The formal idea of a direction, written as *a fact, therefore a rule you could see in a screenshot*. A mood is not a device |
| **Key frame** | The single screen that has to prove the device, usually the first screen |
| **Board** | The frames rendered side by side, wide and narrow, with blurred thumbnails and a measure of whether they really differ |
| **Floor** | Ten pass-or-fail gates (accessibility, function, overflow, focus, reduced motion, real controls, honesty, performance), plus failures fixed without exception |
| **Registry of defaults** | Patterns that are common because they are easy (first-order, the tasteful overcorrection, award-site imitation, and the skill's own habits). Checked on finished work, never used as a source of ideas |
| **Jury** | A judgement of the rendered page from evidence, kept separate from the floor: ten dimensions out of 100, each a band in words with points and evidence, and sixteen disqualifiers. The builder cannot sit it, and the verdict is computed |
| **Design facts** | Measurements of the rendered page (scale contrast, alignment, pacing, repetition, colour commitment) phrased as questions. Never verdicts |
| **Signature** | The page's structure as measured: the kind of opening, where the picture sits, the alignment, the lead medium, the order of section kinds. Compared with the category's stock pages and with earlier projects by the uniqueness gate |
| **Motion character** | One decision, in four effort factors (weight, time, space, flow), from which every duration, curve and stagger is generated |
| **Verdict** | Ship, refine (fix execution), rework (the device is right, the system does not carry it) or redirect (the idea is not strong enough: back to the hand) |

## Which tool serves which stage

```text
            ┌──────────── the skill: SKILL.md + the references + the templates + the kit ─────────────────────┐
 prompt     activate ────── design work? load the skill first (the plugin's prompt hook)
 start      start ───────── the brief read once, the twin, the files to answer      next ── the one step that comes next
 size       route ───────── the references this job reads, by stage; check validates the routes
 read       inspect_repo ── stack, tokens, routes, git state        slop_scan ── the baseline
            audit_page ──── the existing site as "before" evidence
 brief      start brief ─── the creative brief checked; the plan, the tokens, the benchmark
            benchmark ───── one Site of the Year: chosen, looked at, mapped to this client       (look: needs a browser)
            copy ────────── what every section holds, does and says; the page against it later
 kit        foundation ──── plan: the kit asked for every section     look: the candidates in this site's colours
                            open: read them     check: the choices     assemble: the first page
            force ───────── what fits a page, or one beat
 build      foundation ──── ledger: what became of every piece                                   (needs a browser)
            kit ─────────── add │ show │ check ── tested GSAP and WebGL parts, played at two widths
            assets ──────── licensed photographs with credits, scanned surfaces and light, or generated stills
            draw ────────── things at their true size, a mark, real streets
            compose ─────── the built page read section by section; other ways to stand
            component atlas ── jobs, states and tests for one component at a time (searched, not read)
 floor      slop_scan --strict ── failures; coverage stated     audit_page ── focus, overflow, LCP, CLS
            taste measure ─ what can be measured of taste       interaction_check ── every trigger, played
            uniqueness ──── the page's structure against stock pages, the kit, history
 jury       audit_page ──── first.jpg, flatplan.jpg, sheet.jpg, design facts      (needs a browser)
            motion_strip ── a moment in slow motion, interrupted and reversed      (needs a browser)
            jury_score ──── the jury's record checked and totalled; the verdict computed
            contact_sheet ─ any folder of screenshots as one sheet                 (needs a browser)
 finish     gate ────────── every check run since the last change (the stop hook)
 report     report template ── commands with their actual results

 --explore  concept_check │ start check-proposal, choose │ taste check │ sketch_board │ layout_signature │ flow │ storyboard
            assemble │ seams │ review
 --deal     deal │ direction_check
```

`brief.mjs`, `composition.mjs`, `concept.mjs`, `craft_rules.mjs`, `design_facts.mjs`, `evidence.mjs`, `history.mjs`, `icons.mjs`, `input.mjs`, `jurors.mjs`, `ledger.mjs`, `lexicon.mjs`, `limits.mjs`, `materials.mjs`, `page_probes.mjs`, `propose.mjs`, `score.mjs`, `sections.mjs` and `taste_facts.mjs` are modules shared by the tools, and `browser.mjs` finds the browser they use; `arcs.json`, `benchmarks.json`, `catalog.json`, `concept.json`, `deck.json`, `force.json`, `grammar.json`, `layouts.json`, `measures.json`, `moves.json`, `routes.json`, `sites.json`, `techniques.json` and `type.json` are their data. Every tool is described in the [tools reference](reference/tools.md).

What each stage of the kit's path does is told in [from the kit to your page](guides/kit-first.md); how the score, the storyboard and the rounds of an explored idea fit together, in [taste and flow](guides/taste-and-flow.md).

## How a build starts and ends

In 0.4.0 the skill was loaded for none of twelve ordinary requests, and when it was loaded the agent ran the dealer and then built the page it would have built anyway ([execution study](../research/EXECUTION_STUDY.md)). Three things now carry the method from the request to the finished page without relying on the agent to remember it:

1. **The prompt hook.** In the plugin, `activate.mjs` reads every prompt before Claude starts. A design request in ordinary words ("Make me a portfolio site.") gets one instruction: load the skill, with the scope. Anything else is left alone.
2. **One step at a time.** `next.mjs` reads the job's files and evidence and prints the first stage that is not done. The kit is a stage: a page cannot be called assembled when it holds no piece of what was chosen, and no section is finished while it still stands as it came. Up to 0.5.2 the kit was a shelf the method warned about, and no section of it ever reached a page ([kit-first decisions](development/kit-first-decisions.md)).
3. **The finish gate.** At every stop, `gate.mjs` reads the evidence the tools recorded and keeps the session working until every check has run after the last change and the jury ships the page. It never traps a session: a stop that changes nothing, a question to the user, and the user's own word end it.

## How the agent reads the skill

`SKILL.md` is an operating manual, kept under about 4,500 tokens by a test. Its first stage prints the job's reading route with `route.mjs`, which routes each stage and each kind of task to the references it needs, with sections, and names what to skip: a dashboard does not load creative coding; an animation fix does not load direction. References load only when a stage needs them, and the component atlas is searched for one component at a time. The [reference library](reference/library.md) lists what each reference covers and when it is loaded.

## Without a browser

`browser.mjs` uses any installed Chrome, Edge, Chromium or Brave, and `browser.mjs setup` installs the driver into the skill's own cache, so this is now rare. Without one, the method still runs: the candidates are read instead of looked at, the floor uses static checks, and the jury works from the code and whatever the user can show it. The report then says which judgements were made without rendered evidence ([direction.md §13](../skills/form-and-force/references/direction.md#13-without-a-browser)).

## Next

The [guides](README.md#guides) take each stage in turn, starting with [from the kit to your page](guides/kit-first.md).
