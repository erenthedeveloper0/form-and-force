# The brief, and the words

What is decided before the kit is opened: what is true, what the site is about, how it looks, and what every section says. The kit is asked with these answers. A vague brief gets a generic page out of a good kit.

## Contents

1. What is true
2. One idea, one moment
3. How it looks
4. What the user decides
5. Every section, before there is a page

## 1. What is true

`.ff/direction.json`, under `subject`: the name, and facts. Eight from four kinds of source for a site, three from two for a section, ten for a launch.

```json
{ "id": "F1", "kind": "mechanism", "text": "A cue has an up time and a down time, written 5/8", "source": "how the trade writes a cue", "status": "fact" }
```

- **Kinds:** mechanism (how it works), measures (its real numbers), artefacts (what people here handle), vernacular (the words of the trade), material, ritual, shape (how the content hangs together), equity (what is known of the brand), tension, unsaid.
- **Look before you assume.** The brief, the repository, files the user supplied, the existing site. Then the trade itself: how the work is done, its units, its rules.
- **A brief that gives nothing still has a subject.** "Make me a portfolio site" is a portfolio of somebody: choose a trade that is not web design, give a sample name, and mark both `assumption`. The trade's own facts are facts. The page says that the name and the work are samples.
- **Never invent proof.** No clients, quotes, prizes, counts or dates that nobody gave. An unknown stays `unknown` and appears on no page.
- Useful facts are concrete enough to draw. "They care about quality" builds nothing; "every chair is numbered under the seat" builds an index.

## 2. One idea, one moment

`.ff/brief.json`. Each answer is used later by a script, the kit query or the juror, so there is nothing to fill in for its own sake.

| Field | What it decides | It is refused when |
|---|---|---|
| `is`, `for` | The plain sentence, the visitor and what they leave with | it praises, or names no thing, place or buyer |
| `feel`, `not` | How somebody describes it a day later; what it must never be taken for | empty |
| `idea.line` | The one thing every section serves, as something seen or done | it has nothing from its fact, so a rival could sign it |
| `idea.instead` | What every site of this trade shows | empty |
| `idea.turnedDown` | One other good idea, and why not | there is none: a first idea nobody compared is a habit |
| `signature` | The one moment: what happens, what sets it off, on a phone, with reduced motion | it has no trigger, or no answer for one of the two |
| `always`, `never` | Rules somebody could check on a screenshot | they are compliments |
| `voice` | Who speaks, a line they would say, a line they never would, the longest sentence | empty |

**Finding the idea.** Read the facts and ask four things. What does this trade do that could be how the site behaves? What do people here write, stamp, count, fold, sort or wait for? What does every rival show first, and what do they leave out? What would be true of nobody else? Write four or five, then put a competitor's name on each. What survives is the idea.

A device is a fact with a consequence: *a cue has two times, therefore every section carries its two times and changes at that speed.* A style word is not a device.

When the idea itself is the product (a campaign, a brand launch, a user who asks to see directions), start with `--explore`: twelve seeds, three treatments, a cold critic and drawn sketches ([concept.md](concept.md), [flow.md](flow.md)).

## 3. How it looks

- **Type.** Two pairs, one picked, from the faces listed in `.ff/request.json`. Say why the pair belongs to this idea, and how it is set: sizes, weight, spacing. The display face does one job at one confident size. More: [typography.md](typography.md).
- **Colour.** A `strategy` that says how colour is spent, a `hue` or real hex values, and the `materials` it comes from. The script makes the tokens and checks their contrast. A colour everybody uses this year needs a reason from the subject. More: [colour-and-imagery.md](colour-and-imagery.md).
- **Motion.** One `character` for the whole site (glide, press, slash, …, each `-bound` or `-free`): it sets every duration and curve. Say why the idea moves like that. More: [motion-direction.md](motion-direction.md).
- **Pictures.** What is in each one, where it comes from, why this one. A site about work, a place or an object plans pictures now, not after the layout. `licensed` with search words is the usual answer when there are none; `drawn` when no photograph of the idea exists. A stand-in for the client's own work is labelled as a sample.
- **What the brand owns is binding.** Its logo, typefaces and colours go in with `--brand`.

`start.mjs brief --css <styles folder>/ff-tokens.css` checks all of it and says what to answer again. Then it writes the plan, the tokens and the benchmark. What fails three times in type, colour or motion is dealt from tables, and the plan says so; the idea never is.

## 4. What the user decides

Do not ask what a script or the project can answer. Ask only for a fact that blocks the work. These are the user's, and one sentence from them settles each:

| They say | You run |
|---|---|
| a site they admire | `start.mjs … --benchmark <address>` ([benchmark.md](benchmark.md) §2) |
| no reference, please | `--benchmark none` |
| show me some directions first | `--explore` |
| quieter, bolder, more playful | `--register quiet\|composed\|expressive\|radical` |
| only one drawing, fewer effects | `--limits "surfaces=1,moments=2"` |

Everything else you decide, and list as an assumption in the report.

## 5. Every section, before there is a page

`copy.mjs init` writes a row for each section this kind of site needs. They are a start: cut the ones this subject does not need, add the one only it has, and rename them. Six to nine is a site. For each row in `.ff/copy.json`:

| Field | Write |
|---|---|
| `section` | What kind it is (opening, work-index, pricing, faq …): the kit is asked with it |
| `job` | One purpose. Two purposes are two sections, or one of them is not needed |
| `sees` | What stands there, and how many: "nine photographs with a name and a year", "one price that depends on the number of seats". **This is the most important field of all:** it finds the piece of the kit |
| `leads` | What the eye lands on first, and where on the screen it is |
| `loud` | quiet, mid or loud. One or two loud ones: they are what the site is remembered for |
| `moves` | What moves and what sets it off. "Nothing" is a good answer for most |
| `heading`, `lead`, `body`, `action` | The words themselves, each from a fact ([writing.md](writing.md)) |

`copy.mjs check` refuses a figure without a source, a heading that only names its section, a row without a purpose or a lead, and a page where nothing is loud, or more than half of it is. Read `copy.mjs show` aloud once. If the sections could be put in any order, they are a list and not yet a page.
