# Critique

The page is judged from its pictures. Not from the code, not from the intention, not from this conversation.

## Looking

1. `look.mjs <page>`; open `desktop.jpg`, `phone.jpg` and `scroll.jpg`, the joins between the sections. For the opening and the great scene, `motion_strip.mjs`: motion that nobody has seen as frames has not been judged, and the report says so.
2. **First glance**, two seconds, before reading: what is it, and do I want it? Write down the answer you got, not the one you planned.
3. **The day after.** What would somebody remember of this page tomorrow, and how would they say it? "There is this site where you…" Finish the sentence from the pictures. If it ends in colours, a typeface, a mood or the name of an effect, there is no signature yet, however good the page looks. Correct, fast, responsive and polished is where judging begins, not what it finds.
4. **The stamps.** Look at `desktop.jpg` as small as it goes, a row of stamps. At which would somebody stop? A stamp that shows only grey lines has nothing in it that leads, or leads too quietly. Three stamps alike are one screen, told three times.
5. **The move.** Go down `desktop.jpg` and ask of every screen: could it stand on ten other companies' sites if the words were changed? Mark each *only here*, *with changes* or *anywhere*. `look.mjs` prints how each is built, with the subject taken away; that list reads like most sites, or it does not. A screen marked *anywhere* is drawn again, unless the visitor needs exactly that form; two of them one after the other never stay.
6. **Beside the best**: `library.mjs compare <id/n> <page>`. What does theirs have at this size that yours has not? Usually it is one of these: something real to look at, contrast in scale or tone, fewer things, better type details, a braver crop.
7. **Rank the screens.** The weakest one is the next piece of work.
8. **Say what is wrong as a picture would show it**: "the text floats between two edges", "three things of the same weight", "the photograph is grey and the page is warm". Then the change. "Could be more dynamic" is not a finding.
9. Change it, look again. Fix large things while they are large: idea, picture, composition; then type and colour; then the joins; then DETAILS, line by line ([craft](craft.md), Precision). Do not polish a screen that ought to go, and do not leave the last one out: it is the round in which a page stops looking generated.

Your own work looks better to you than it is: assume you are two points too kind. If the user has asked for a second opinion, or agrees to one, a fresh agent that gets only the pictures, the brief and the scale below sees more than you do. It should not be told what was intended.

## The moment, the parts, the movement

- **The signature.** Is it about the subject, or is it "the liquid thing", "the 3D gallery"? The second is decoration. Does something new come of it each time, another sentence, another picture, another joke, or is it the same event in another colour? Put two pages with equally good ideas side by side, and this is what decides. Is it as large as the screen takes, and does one get it before reading? Is it in one place, or do the way round, the scroll and the end belong to it? Take it out in your mind: if the rest is still a whole site, it was put on.
- **The signature in use.** A picture of an untouched page does not show whether it answers. `look.mjs <page> --use "<steps>"` takes the steps by mouse and by thumb and photographs each: drag it to both ends, let go half way, type what nobody expects, go through it with keys, scroll back. In the three sites of 0.8.0 the worst faults were found this way and stood in no picture: a word that could not be dragged to the top, a menu under a giant headline that could not be pressed, a stage pushed sideways by the focus.
- **The parts.** Does any screen look like the example it was taken from? Same path, same type, same order as the kit's gallery is a part that was placed and not used.
- **The composition.** Is a screen a picture, or components one under another? Cover the content and look at the masses.
- **The opening.** Does something of it stay? Does it wait for something real? Would a second visit be glad to be spared it?
- **The joins.** In `scroll.jpg`, read each row alone. Does something lead over, or do two pages lie on each other? Is the middle frame a picture? Do words cross what moves, does a held scene stand still while the hand scrolls, is there a blank stretch after it? A row of plain cuts is right for a calm page, if it was decided.
- **The movement.** What leads, what follows because of it, where is the rest? What would be lost if it stood still? Then: does it begin at once under a hand, and is it still pleasant the tenth time?

## The scale

Score from 1 to 10, for the page as rendered. **5** is a competent template, **6.5** what a good freelancer delivers, **8** would be shortlisted by a design jury, **9** is among the best of a year. Most first versions are a 5 or 6.

| | Ask |
|---|---|
| **Concept** | Is there an idea one can see, that belongs to this subject? |
| **Form** | Does the site *work* in a way of its own, or only look new? |
| **Art direction** | Do picture, type, colour and words come from one world? |
| **Identity** | Would I recognise a random screen of it tomorrow? |
| **Composition** | Does each screen have one leader, a weight and an emptiness? |
| **Typography** | Voice, few sizes, line breaks, spacing, no accidents? |
| **Colour and contrast** | Decided, lit, readable? |
| **Imagery** | Is there something worth looking at, of real quality, treated as a series? |
| **Sequence** | Does the middle hold? Is every section needed, and does the end close? |
| **Interaction** | Do controls and scenes answer well, by hand, thumb and keyboard? |
| **Motion** | Does it tell or join something? Has it weight, overlap and a rest? Is there a still place too? |
| **The signature** | Would it be told? Does it come from this subject, reach through the page, and stand beside the best you have looked at? |
| **Implementation** | No faults, quick to load, clean on leaving? |
| **Small screens** | Composed for the phone, not squeezed? |
| **Access** | Contrast, focus, names, structure, reduced motion? |
| **Coherence** | One hand from the first screen to the last? |

Do not average the weaknesses away. **It is not ready** while concept, form, art direction, composition, imagery or the signature is under 7, access or implementation has an open fault, or a screen is there that you would skip when showing it to somebody. If time or material does not allow better, say so plainly in the report instead of raising the mark. More effects do not raise it either: a page that has become more complicated and not more worth telling has got worse.

## Reviewing somebody else's page

Look first, then `audit_page.mjs`, then the code. Report the three changes that would move the page most, then the faults, each with its place, what it does to a visitor, and the change. Say what is good and must survive. Say what you could not see.

## Without a browser

Say that nothing was seen. Read the CSS for overflow, contrast and stacking, keep the composition simple enough to be sure of, and tell the user how to look: `browser.mjs setup`, then `look.mjs`.
