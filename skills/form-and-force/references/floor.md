# The floor

What has to be true of any page before anybody talks about whether it is beautiful. None of it makes a page good.

## 1. Must be true

| | Check with |
|---|---|
| No console errors; build, types and lint pass, or fail as they did before you came | `look.mjs`, the project's own commands |
| No sideways scrolling at 360 to 430 px; zoom not blocked; no letters cut off | `look.mjs` |
| Everything can be reached and used by keyboard; focus is seen, never covered, never on something invisible | `audit_page.mjs`, then press Tab yourself |
| One `h1`; landmarks; every control has a name; pictures have alt text, or an empty one when they add nothing | `audit_page.mjs` |
| Text 4.5:1 against what is really behind it, large text 3:1, also on photographs; targets 24 px or more, 44 on touch | `look.mjs`, `audit_page.mjs` |
| With reduced motion everything is there and usable, and nothing large moves | `look.mjs` checks that nothing stays hidden |
| What moves by itself for more than five seconds can be paused | |
| Every control does something real, or says that it is a sample | `interaction_check.mjs` |
| Nothing false: no invented clients, people, awards, quotes, figures or screenshots passed off as real | read the page once for this alone |
| Pictures, fonts and code are used under a licence that allows it, with the credit where it asks for one | `assets.mjs credits` |
| One picture under 700 KB, all of them under 3.5 MB, scripts under 900 KB, layout shift under 0.1. More only for a reason you can say | `audit_page.mjs` |

Depth: [accessibility](accessibility.md), [responsive](responsive-engineering.md), [performance](performance-engineering.md), [security](security-and-integrity.md).

## 2. Never

- `href="#"`, buttons that do nothing, a search, filter, sign-in or progress bar that pretends.
- Consent ticked in advance, invented scarcity, an advertisement dressed as content.
- An essential action that only a mouse can reach.
- Sample words or pictures left in something delivered as finished, without saying so.
- Secrets in the browser's code.
- A page that behaves differently when it is being tested.
- "Done" or "passes" for something that was not run.

## 3. The scan

`slop_scan.mjs .` reads source files, not the picture. **C** findings are the failures above: fix them. **A** findings are habits of generated pages: each is a question whether you chose it. **B** says several came together. It exits 1 with `--strict` on any C finding, and says which files it could not read. A clean scan is no compliment; [generic](generic.md) and your own eyes are for the rest.
