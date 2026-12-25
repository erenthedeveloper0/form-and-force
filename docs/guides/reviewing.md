# Reviewing existing work

Ask for a review and nothing is changed.

```text
Review https://example.com/pricing. Change nothing.
```
```text
Is this landing page ready to be our flagship? Tell me honestly. The brief is in docs/brief.md.
```

## What happens

1. Claude opens the page at three widths with `look.mjs` and looks at it, before reading any code.
2. It runs `audit_page.mjs` for what the eye does not see: keyboard, names, focus, reduced motion, weight.
3. In a repository it also reads the stack with `inspect_repo.mjs` and the source with `slop_scan.mjs`.
4. It reports the three changes that would move the page most, then the faults. Each finding has its place, what it does to a visitor, and a change. It says what is good and has to survive, and what could not be seen.

A review can conclude that a clean, well-built page has no idea of its own. It then says so, because polishing will not help.

## Then

Say how far to go: *"Fix the faults only"*, *"Do the three changes"*, or *"Redesign the first two screens"*. A redesign is a separate decision and is never started from a review.

## Without a browser

The review reads the source only and says that nothing was seen. Give it screenshots, or run `browser.mjs setup` once.
