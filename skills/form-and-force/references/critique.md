# Critique

The page is judged from its pictures. Not from the code, not from the intention, not from this conversation.

## Looking

1. `look.mjs <page>`; open `desktop.jpg` and `phone.jpg`. For a scene, `motion_strip.mjs`.
2. **First glance**, two seconds, before reading: what is it, and do I want it? Write down the answer you got, not the one you planned.
3. **Beside the best**: `library.mjs compare <id/n> <page>`. What does theirs have at this size that yours has not? Usually it is one of these: something real to look at, contrast in scale or tone, fewer things, better type details, a braver crop.
4. **Rank the screens.** The weakest one is the next piece of work.
5. **Say what is wrong as a picture would show it**: "the text floats between two edges", "three things of the same weight", "the photograph is grey and the page is warm". Then the change. "Could be more dynamic" is not a finding.
6. Change it, look again. Fix large things while they are large: idea, picture, composition; then type and colour; then spacing and details. Do not polish a screen that ought to go.

Your own work looks better to you than it is: assume you are two points too kind. If the user has asked for a second opinion, or agrees to one, a fresh agent that gets only the pictures, the brief and the scale below sees more than you do. It should not be told what was intended.

## The scale

Score from 1 to 10, for the page as rendered. **5** is a competent template, **6.5** what a good freelancer delivers, **8** would be shortlisted by a design jury, **9** is among the best of a year. Most first versions are a 5 or 6.

| | Ask |
|---|---|
| **Concept** | Is there an idea one can see, that belongs to this subject? |
| **Art direction** | Do picture, type, colour and words come from one world? |
| **Identity** | Would I recognise a random screen of it tomorrow? |
| **Composition** | Does each screen have one leader, a weight and an emptiness? |
| **Typography** | Voice, few sizes, line breaks, spacing, no accidents? |
| **Colour and contrast** | Decided, lit, readable? |
| **Imagery** | Is there something worth looking at, of real quality, treated as a series? |
| **Sequence** | Does the middle hold? Is every section needed, and does the end close? |
| **Interaction** | Do controls and scenes answer well, by hand, thumb and keyboard? |
| **Motion** | Does it tell or join something? Is there a still place too? |
| **Implementation** | No faults, quick to load, clean on leaving? |
| **Small screens** | Composed for the phone, not squeezed? |
| **Access** | Contrast, focus, names, structure, reduced motion? |
| **Coherence** | One hand from the first screen to the last? |

Do not average the weaknesses away. **It is not ready** while concept, art direction, composition or imagery is under 7, access or implementation has an open fault, or a screen is there that you would skip when showing it to somebody. If time or material does not allow better, say so plainly in the report instead of raising the mark.

## Reviewing somebody else's page

Look first, then `audit_page.mjs`, then the code. Report the three changes that would move the page most, then the faults, each with its place, what it does to a visitor, and the change. Say what is good and must survive. Say what you could not see.

## Without a browser

Say that nothing was seen. Read the CSS for overflow, contrast and stacking, keep the composition simple enough to be sure of, and tell the user how to look: `browser.mjs setup`, then `look.mjs`.
