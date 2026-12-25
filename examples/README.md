# Example: pegs

A page made with Form & Force 0.6.0 on 2026-12-25, published as the session left it: only trailing spaces were removed and the licences of its typefaces added. It is one of the pages of the [comparison with Claude alone](../docs/development/evaluation.md). Its files are in [`pegs/site`](pegs/site/).

![The opening of the page: a name standing out of a bed of coral pegs, lit from one side](../evals/side-by-side/pictures/developer-with.webp)

| | |
|---|---|
| The whole prompt | "Build me a portfolio. I'm a creative developer." The session was told that no material existed, and asked nothing |
| The idea it chose | One bed of about twenty-five thousand pegs, lit by one sun. It becomes the name, a wave tank, a headline machine, a music box, a mountain and a hand. The projects are not described, they run |
| Time and cost | 6.9 minutes, 19 turns, $1.61 |
| What it is made of | WebGL2, one draw call, no libraries. 308 KB with its typefaces |
| What is a sample | The person, the projects and the address. The page says so |

## What is weak in it

Two blind judgements preferred it to the page Claude made alone, and both named the same faults, which are left in:

- The words stand on soft-edged patches cut into the pegs. They look like blurred boxes laid over the work.
- The small text is too small on a desktop, beside letters that size.
- On a tablet the flat areas show a moiré pattern.

The first two are now in the skill, as advice in [craft.md](../skills/form-and-force/references/craft.md) and a question of `look.mjs`. The page was not touched up afterwards.

## Open it

The page uses JavaScript modules, which a browser does not load from disk:

```bash
python3 -m http.server --directory examples/pegs/site 8000   # then http://localhost:8000
```

## Do not start from it

It shows what one sentence can lead to. It is not a template: a second portfolio on a bed of pegs would be the opposite of the point.
