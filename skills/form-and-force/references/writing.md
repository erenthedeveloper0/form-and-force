# Writing the page

The words are written before the markup, because a box asks to be filled and a fact asks to be said. A page whose copy came with its HTML has a heading for every section somebody drew; a page whose copy came first has a section for everything worth saying. `copy.mjs` holds the draft (`.ff/copy.json`), checks it, and later checks the built page against it.

## Contents

1. When and from what
2. The four answers before any heading
3. A section: what is seen, then what is said
4. Headings
5. Leads, running text and labels
6. Figures, claims and samples
7. The voice
8. Reading it back
9. On the page

## 1. When and from what

After the taste brief holds and before the first sketch. The brief's ledger gives each section its job and its room; the facts of `.ff/direction.json` give it something to say; the voice pairs say how. Nothing else is a source: not what sites of this trade usually say, and not what the design would like to have there.

A section with nothing to say is the first result of writing first. Take it out of the ledger. Two sections that turn out to say one thing are one section.

## 2. The four answers before any heading

| | Write | Test |
|---|---|---|
| `is` | What this is, for somebody who has never heard of it: the trade, and the place or the buyer | No adjective. Someone could repeat it on the phone |
| `limit` | What it is not for, does not do, or when it is shut | It costs something to admit. "We are too passionate" does not |
| `action.label` | A verb, and what the visitor gets | Read alone, out of the page, it still says what will happen |
| `action.then` | What happens after they press it | The page behind the button really does that |

The opening has to carry `is` in some form. An opening line may be as strange as the idea asks, if the line under it is plain. A visitor who cannot tell what is being offered does not find the strangeness interesting.

## 3. A section: what is seen, then what is said

Write `sees` first: the picture, the drawing, the table, the piece of the product that stands there. Then write only what it cannot show. A caption that describes its picture, and a heading that names what is visible, are both words the page can lose.

For each section the heading and the lead together carry one point, tied to a fact it cites (`facts`). If a rival could print the section unchanged, it has not been written yet.

## 4. Headings

- **It makes the point; it does not name the drawer.** The section's name belongs in the navigation. Where a visitor is scanning for a plain word (prices, opening hours, a form, questions) the plain word may lead, with a fact beside it.
- **One idea, in one breath.** What does not fit goes to the lead.
- **Say what it is.** A heading that says what something is not makes the reader build the wrong picture first.
- **Neighbours differ.** Read the headings alone, down the page. If two in a row turn on the same word, one of them has not found its idea. If all of them have one length and one form, break it once, where the page turns.
- **A fact with a turn beats a promise.** Put the true detail where the sentence is heaviest, which is usually its end.

## 5. Leads, running text and labels

- The lead adds what the heading left out: the category, the place, the mechanism, the consequence. It never says the heading again.
- One sentence, one fact. The ledger's room is a budget to stay under, not a length to reach.
- Verbs and nouns of the trade carry the text (`voice.words`). An adjective earns its place when leaving it out would mislead.
- One action has one name everywhere: in the navigation, in the opening, on the form.
- A link says where it goes. "Learn more" is true of every link there is.
- An error says which field and what to write. A confirmation names what was sent.

## 6. Figures, claims and samples

Every figure on the page is in a fact or in the brief. So is every claim about others: prizes, press, clients, ratings, "leading", "trusted by". There is no reason that lifts this rule. When the page needs a number nobody has given:

1. Look for it in the project, on the owner's own pages, in the brief.
2. Say the thing without the number.
3. Mark the section `"sample": true`, label it as a sample where the visitor sees it, and list it in the report as something the owner has to supply.

A held-back fact is worse than a missing one. "Price on request" and "address with your confirmation" make the page look as if it hides something; leave the line out and ask the owner.

## 7. The voice

It was decided in the taste brief: who speaks, in which person, three pairs of what it would never print and what it says instead, its words, its banned words, its longest sentence. Hold a finished section against the three pairs. If it sounds like the left column, the fact is missing, not the style.

Humour and strangeness belong where nothing is at stake. Prices, dates, errors and forms are plain in every register.

In another language, write in that language and do not translate a draft: the checks for figures, claims from your facts, room and sentence length work in any; the lists of worn words are English, so read for the worn words of that language yourself.

## 8. Reading it back

`copy.mjs show` prints the draft as text. Read it aloud once, headings first and alone, then everything. Then three questions:

- After the opening, can a stranger say what this is and what to do next?
- Which sentence would the owner be embarrassed to say to a customer? Take it out.
- Which section would nobody miss? Take it out of the ledger too.

## 9. On the page

The sketches are drawn with these words, so a heading that does not fit is found while it is cheap. Change the draft and not only the page: `copy.mjs page` names headings that were lost or written while building, counts and prizes that came from nowhere, and links that do not say where they go. The gate runs both checks.
