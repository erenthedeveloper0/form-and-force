# Quick start

[Install](installation.md) the plugin, then talk to Claude Code as you would without it.

## One sentence is enough

```text
Make me a portfolio website. I'm a creative developer.
```

You need not name the skill. When a prompt asks for design work, a hook tells Claude to load it first; outside the plugin, Claude loads it from its description, or you type `/form-and-force:form-and-force`.

Before a new site Claude asks one thing: whether to look for a reference on Awwwards, to find a direction of its own without looking at anybody else's site, or to go on as it sees fit. What you did not say, Claude decides: it chooses a specific, believable subject, says which content is a sample, and builds. A first page takes roughly six to ten minutes.

## Better prompts

The page can only be as specific as what is known. One true detail is worth more than ten adjectives.

```text
We're two people with one wood kiln, and we fire every six weeks. The glazes
come out different every time. Make our website. Photos are in ./photos.
```

| Say | Because |
|---|---|
| What is true only of you: a number, a habit, a place, a material | Ideas come from there |
| What a visitor should do | It decides the order of the page |
| Where your pictures, logo and texts are | Otherwise they are found or made, and labelled as samples |
| A site you admire, by address or screenshot | It is opened, measured and learned from |
| What must stay | The stack, the brand, the words |

## Things to ask for

```text
Show me three directions for this before you build anything.
```
```text
Rebuild this hero with our product: ./reference.png
```
```text
The middle of the page is weak. Look at it and fix the weakest screen.
```
```text
Add a scene where the lamp is taken apart as one scrolls. Keep the rest.
```
```text
The site has a big film to load. Make the waiting part of it.
```
```text
Review this page. Change nothing.
```

## Let it see

The largest single gain comes from the agent seeing its page. That needs a browser it can drive. If Chrome, Edge, Brave or Chromium is installed, one command is enough, and Claude runs it itself when it finds nothing:

```bash
node skills/form-and-force/scripts/browser.mjs setup
```

## The tools on their own

They are ordinary commands and work without an agent:

```bash
cd skills/form-and-force/scripts
node look.mjs https://example.com                         # every screen at three widths, faults, questions
node library.mjs find "one product on black" --role hero  # screens that do it, in words
node library.mjs look oryzo/1                             # and as a picture
node assets.mjs search "fog over concrete"                # licensed photographs, with a contact sheet
node library.mjs film oryzo                               # and moving
node kit.mjs for "a distillery: years of waiting"         # what already stands for such an idea
node kit.mjs find "a picture that turns into another"     # parts that already work
node kit.mjs look image-dissolve                          # and what one does, as pictures
```

Every tool prints its usage with `--help`; the [tools reference](reference/tools.md) has them all.

## When you do not like the result

Say what you see, not what to do about it: "it is quiet where it should be loud", "I stop reading at the third screen", "this could be a bank". Claude looks again at the pictures and changes the idea if the idea is the problem. If the first direction is wrong, ask for the other two.
