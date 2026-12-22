# How it works

Form & Force is a method with tools attached. This page follows one job from request to report, defines the words the method uses, and shows which tool serves which stage. The agent's own instructions are in [SKILL.md](../skills/form-and-force/SKILL.md).

## The loop

```text
read → register → twin → questions → twelve seeds → three treatments → cold critic
     → check → taste brief → words → sketches on a board → commit
     → derive the language → how each section stands → score → signature alone → storyboard → builders → one hand
     → floor (hard gates) → uniqueness → taste review → jury (scored, cold) → ship | refine | rework | redirect
```

1. **Read** the repository and the subject: the stack and its conventions, the design-defining files, and fifteen or more concrete facts about what the project is for.
2. **Set the register** (Quiet, Composed, Expressive or Radical), and write down **the twin**: the page any competent agent would make from this brief.
3. **Find the idea.** A script asks eight questions that change from run to run, such as "What does this business have many of?" The agent answers with twelve or more one-sentence seeds, tests each one (would it work with a rival's name on it? would any agent reach it?) and kills the obvious ones. The three strongest become treatments: beat by beat, with a signature moment, a phone version, a still version and a keyboard path. A fresh reader marks them cold, and a script checks everything before anything is drawn.
4. **Write the taste brief**: what this site will always do, what it will never do, where it spends and where it holds back. A brief that a rival could sign is refused, and nothing is drawn before it holds. Then **write the words**, each from a fact, before any markup. A figure or a claim that nobody has supported is refused, and the finished page is compared with the draft.
5. **Sketch** each treatment from nothing as a rough standalone page, put them on one **board**, and **choose by looking**. A sketch that stands like one of the kit's own layouts, or like an earlier project, is refused.
6. **Derive** composition, typography, colour, imagery and motion from the chosen frame.
7. **Decide how each section stands**, from the shape of its content, as boxes before any markup, then **compose the page as a score**: its shape, its one signature, the hand-off between every two sections. Three are written and a fresh reader chooses. The signature is proven alone, on film, and every act is drawn as a storyboard before any of it is built.
8. **Build** in the project's stack, by one agent or several, each with a contract and its own acts. A tool joins them and one hand finishes the page.
9. **Clear the floor**: ten hard gates for accessibility, function, responsiveness, performance and honesty.
10. **Review its taste** in rounds that can only go up: three fresh jurors, each checked first, compare the round with the best so far without knowing which is which. After three without a pass, you decide.
11. **Sit the jury** on the rendered page: a cold read, a test against the twin, the page's measured structure against the category's stock pages, ten dimensions marked out of 100 with evidence, and a verdict, computed by a script, that can send the work back to the idea.
12. **Report** what changed, what ran and what was not verified.

## Scaled to the job

| Scope | Examples | Path |
|---|---|---|
| **S: a fix** | A jittery animation, one state, an accessibility defect | Read, fix inside the existing language, floor checks for what changed, report. No hand |
| **M: a component or section** | A pricing table, a navigation, one hero | Two frames; the device stays the project's; one jury round |
| **L: a page or flow** | A landing page, a checkout, onboarding | Every stage; two or three frames; two jury rounds |
| **XL: a site, product or launch** | A full site, a redesign, a design system | Every stage; three frames; you see the board; the jury sits in a fresh context; three rounds |
| **Review only** | "Audit this", "critique this" | Evidence, floor and jury on what exists. Nothing is redesigned uninvited |

The project's **mode** (brand site, SaaS application, dashboard, editorial, luxury, campaign and so on) sets the usual register, key frame and performance budget. The fifteen modes are in [project-modes.md](../skills/form-and-force/references/project-modes.md).

## The words the method uses

| Term | Meaning |
|---|---|
| **Register** | How far this project should go. Quiet (the task is the experience), Composed (clear, with a point of view), Expressive (authored), Radical (a world with its own rules). It decides what counts as bold, and lets the jury tell restraint from timidity |
| **Twin** | Five lines describing the page any competent agent would produce from the brief. It is not banned; it is the benchmark |
| **Truth inventory** | Which proof really exists: named customers, sourced numbers, permitted quotes, real screenshots. Missing proof becomes a labelled slot |
| **Material in hand** | What the project actually has: photography, interface, data, objects, film. It limits what a treatment may rely on |
| **Move** | A way to turn a brand fact into an idea, asked as a question, such as "Read the name as if it were a plain description". 15 moves; five are dealt to each run, with three lenses |
| **Seed** | One sentence with a verb: what the visitor sees happen, and to what. Kept, killed, or pushed into something better |
| **Treatment** | A seed worked out beat by beat (`O1`…, `SIG`, `J1`…), with its rule, its signature moment, what carries it down the page and what builds each beat |
| **Cold critic** | A fresh context, or the user, that reads only the brief, the subject and the treatments, and marks each on six criteria. The bar is 70 of 100 |
| **Taste brief** | One page of commitments, made before the first sketch: the idea, three always, three never, where the page spends, the sector's cliché and the one after it, a voice, and a ledger with one job and one leading thing for each section |
| **Score** | The page composed as one piece: acts in an order, each with a job, a loudness and a length; one signature that comes back changed; one thread; a hand-off between every two acts |
| **Arc** | The shape of a page, such as a countdown or a held breath, each with a rule a score can be checked against. <span data-count="arcs">12</span> of them; three are dealt, away from recent projects |
| **Hand-off** | How one act becomes the next. <span data-count="handoffs">20</span> ways in six groups; a page made only of fades is refused |
| **Spike** | The signature built alone at full finish and judged on film, before a page is built around it |
| **Champion** | The best round of a review so far. The next round replaces it only when jurors choose it blind |
| **Hand** | For one section or component (M), and when a step fails three times: key frames with four cards each, dealt by `deal.mjs`. No two frames share a lens, structure or narrative family |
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
            ┌──────────── the skill: SKILL.md + 26 references + 7 templates + the kit ───────────────────────┐
 prompt     activate ────── design work? load the skill first (the plugin's prompt hook)
 start      start ───────── the brief, the twin, this run's questions, faces and rules; empty answers
 size       route ───────── the references this job reads, by stage; check validates the routes
 read       inspect_repo ── stack, tokens, routes, git state        slop_scan ── the baseline
            audit_page ──── the existing site as "before" evidence
 direct     concept_check ─ the seeds, the treatments, the critic's brief and marks
            start ───────── check-proposal: type, colour, motion, imagery; the plan and empty sketches
            taste ───────── the taste brief, before anything is drawn; measures it on the page later
            force ───────── the few references that fit one beat, when a part is needed
            layout_signature ─ a sketch against the kit's layouts and your earlier projects
            sketch_board ── the sketches side by side, measured                    (needs a browser)
            deal ────────── for one section (M): hand │ swap │ record │ recent
            direction_check ─ the subject model, and dealt frames before they are drawn
 derive     motion_tokens ─ durations, curves, spring, stagger from one character
 compose    compose ─────── each section from what it holds: three layouts, drawn; the built page read again
            flow ────────── three scores, a cold choice; the signature filmed, picked and proven alone
            storyboard ──── every act and every hand-off as a frame, judged before it is built (needs a browser)
            flow handoff ── a folder for each builder, with a contract written from the stage's code
 build      kit ─────────── add │ show │ check ── tested GSAP and WebGL parts, played at two widths
            assets ──────── licensed photographs with credits, scanned surfaces and light, or generated stills
            component atlas ── jobs, states and tests for one component at a time (searched, not read)
            assemble ────── what several builders made, checked and joined in the order of the score
            seams ───────── every hand-off side by side, every act's real length (needs a browser)
 floor      slop_scan --strict ── failures; coverage stated     audit_page ── focus, overflow, LCP, CLS
 taste      review ──────── three checked jurors, blind, against the best round so far
 jury       audit_page ──── first.jpg, flatplan.jpg, sheet.jpg, design facts      (needs a browser)
            motion_strip ── a moment in slow motion, interrupted and reversed      (needs a browser)
            uniqueness ──── the page's structure against stock pages, the frame, history
            jury_score ──── the jury's record checked and totalled; the verdict computed
            contact_sheet ─ any folder of screenshots as one sheet                 (needs a browser)
 finish     gate ────────── every check run since the last change, a verdict per reference (the stop hook)
 report     report template ── commands with their actual results
```

`composition.mjs`, `concept.mjs`, `design_facts.mjs`, `evidence.mjs`, `history.mjs`, `input.mjs`, `jurors.mjs`, `limits.mjs`, `materials.mjs`, `page_probes.mjs`, `propose.mjs`, `score.mjs` and `taste_facts.mjs` are modules shared by the tools, and `browser.mjs` finds the browser they use; `arcs.json`, `catalog.json`, `concept.json`, `deck.json`, `force.json`, `grammar.json`, `layouts.json`, `measures.json`, `moves.json`, `routes.json`, `sites.json`, `techniques.json` and `type.json` are their data. Every tool is described in the [tools reference](reference/tools.md).

Where the taste brief, the score, the storyboard and the rounds fit together is told in [taste and flow](guides/taste-and-flow.md).

## How a build starts and ends

In 0.4.0 the skill was loaded for none of twelve ordinary requests, and when it was loaded the agent ran the dealer and then built the page it would have built anyway ([execution study](../research/EXECUTION_STUDY.md)). Three things now carry the method from the request to the finished page without relying on the agent to remember it:

1. **The prompt hook.** In the plugin, `activate.mjs` reads every prompt before Claude starts. A design request in ordinary words ("Make me a portfolio site.") gets one instruction: load the skill, with the scope. Anything else is left alone.
2. **An idea before a layout.** In 0.5.0 one command dealt the layout, typeface, palette and motion of three frames from fixed tables, and different projects came out polished and alike. Now `start.mjs` asks and the agent answers: `.ff/request.json` holds the questions and a schema for each answer, and `start.mjs check-proposal` refuses answers that break the brief, repeat a recent project, lean on a worn-out move or leave a beat with nothing to build it. Only an accepted proposal becomes a plan, with three sketch files that hold fonts, tokens and curves and no layout. If one step fails three times it is dealt as before and the plan says so; the subject is never dealt.
3. **The finish gate.** At every stop, `gate.mjs` reads the evidence the tools recorded and keeps the session working until every check has run after the last change, each reference has a verdict and the jury ships the page. It never traps a session: a stop that changes nothing, a question to the user, and the user's own word end it.

## How the agent reads the skill

`SKILL.md` is an operating manual, kept under about 4,500 tokens by a test. Its first stage prints the job's reading route with `route.mjs`, which routes each stage and each kind of task to the references it needs, with sections, and names what to skip: a dashboard does not load creative coding; an animation fix does not load direction. References load only when a stage needs them, and the component atlas is searched for one component at a time. The [reference library](reference/library.md) lists what each reference covers and when it is loaded.

## Without a browser

`browser.mjs` uses any installed Chrome, Edge, Chromium or Brave, and `browser.mjs setup` installs the driver into the skill's own cache, so this is now rare. Without one, the method still runs: frames are compared as written descriptions, the floor uses static checks, and the jury works from the code and whatever the user can show it. The report then says which judgements were made without rendered evidence ([direction.md §13](../skills/form-and-force/references/direction.md#13-without-a-browser)).

## Next

The [guides](README.md#guides) take each stage in turn, starting with [creative direction](guides/creative-direction.md).
