# Contributing to Form & Force

Thank you for helping. You do not need any paid service, API key or account to contribute. The required checks are free and run offline.

## Tools

- **Python 3.11 or newer.** The only requirement. The repository's tooling, tests and site builder use the standard library, so there is nothing to `pip install`.
- **Node 18 or newer.** Recommended. It enables the JavaScript checks, the tool tests and the brand's vector check.
- **git**
- **Playwright with Chromium.** Optional, for the browser tests and for re-rendering the brand's raster files. Never installed by the repository ([testing](docs/development/testing.md#2-browser-checks-free-optional)).
- **Claude Code.** Optional, for `claude plugin validate` and for trying the plugin.

## Set up

```bash
git clone https://github.com/erenthedeveloper0/form-and-force.git
cd form-and-force
python3 tooling/validate_repository.py
python3 -m unittest discover -s tests -v
```

On Windows, use `py` in place of `python3`.

## Where things live

[ARCHITECTURE.md](ARCHITECTURE.md) explains the layout and why. In short:

| You want to change | Edit | Notes |
|---|---|---|
| What Claude does | `skills/form-and-force/SKILL.md` | The core, read in every session: it has just under 2,000 words, and a test fails at 2,000: a sentence that comes in takes the place of another. Move detail into a reference. Its frontmatter may use only portable keys (`name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools`) |
| Guidance | `skills/form-and-force/references/*.md` | Every file has a question of its own and is linked. No example palettes, typeface pairings or token values: examples become a house style |
| The reference library | `skills/form-and-force/library/index.json` | Words only, written with the picture open. Never commit a picture of somebody's site |
| The kit | `skills/form-and-force/assets/kit/`, `scripts/catalog.json` | Hard things that have no look of their own. Play them with `kit.mjs check`. An idea that was tried once goes into `ideas/` and says so ([extending](docs/development/extending.md#an-experiment-in-the-kit)) |
| The component atlas | `skills/form-and-force/references/component-atlas.md` | Every entry has the same fields in the same order, and the index at the top lists it. `tests/test_references.py` checks both |
| The tools | `skills/form-and-force/scripts/*.mjs` | Node built-ins only (Playwright is resolved at run time, never imported statically). `--help` prints the header comment; usage errors exit 2. No network calls of their own; never read secret files. Keep the SPDX line |
| Documentation | `docs/`, listed in `site/nav.json` | Every page reads on GitHub and builds into the site. Generated tables sit between `<!-- generated:… -->` markers; run `python3 tooling/sync_docs.py` instead of editing them |
| The site's look and behaviour | `site/theme/`, `site/build.py`, `site/landing.py`, `site/form.py`, `site/live.py`, `site/markdown.py` | Text faces and neutral colours come from `brand/`; what the site adds is in `site/theme/palette.json`. One idea runs through it ([how the site is designed](docs/development/brand-and-site.md#how-the-site-is-designed)) |
| The brand | `brand/source/`, `brand/build.mjs`, `brand/guidelines/` | Never edit a generated file by hand; rebuild it ([brand and site](docs/development/brand-and-site.md)) |
| Research | `research/` | See below |
| Repository tooling | `tooling/*.py` | Standard library only, Python 3.11 syntax |

Everything under `skills/form-and-force/` ships to users. Keep development notes out of it. Step-by-step guides for adding guidance, a screen, a part, a tool, a check, an eval case or a page are in [extending](docs/development/extending.md).

## Adding or updating research

1. Record each source in [research/RESEARCH_LEDGER.md](research/RESEARCH_LEDGER.md): the question, a link, the source type, the date, the finding, its status (Verified, Inferred or Disputed), and the skill file it informs.
2. Describe only what you observed. If you inspected loading and scrolling but not hover or drag, say so, and mark the rest *(inferred)*.
3. When a source is dead or blocked, follow the procedure in [research/SOURCE_STATUS.md](research/SOURCE_STATUS.md): check the original, look for an official successor and for an archive, and record what you found and when. Never invent a URL or an archive.
4. Do not commit third-party screenshots, images, fonts or copied articles. The validator rejects media files that lack recorded licence provenance. Link to the source instead. The kit's own pages are shown with pictures drawn by `tooling/draw_kit_pictures.py`, and with a few photographs that anybody may use for anything, each named in `photographs/credits.json`.

## Checks before you push

```bash
python3 tooling/validate_repository.py
python3 -m unittest discover -s tests -v
python3 tooling/package_skill.py
python3 tooling/sync_docs.py --check
python3 site/build.py --check
```

If you have Claude Code, also run `claude plugin validate --strict .`. The skill's scanner can be tried on the fixture:

```bash
node skills/form-and-force/scripts/slop_scan.mjs evals/fixtures/generic-saas-landing
```

### Pre-push checklist

- [ ] The five commands above pass.
- [ ] No secrets, `.env` files, personal paths or generated files are staged (`git status`).
- [ ] New behaviour has a test that fails without the change.
- [ ] If a rendered tool or the brand's rasters changed: the browser tests were run with `FF_PLAYWRIGHT_DIR` set, or the pull request says they were not.
- [ ] Documentation and `CHANGELOG.md` (under `[Unreleased]`) describe user-visible changes.
- [ ] Claims in documentation and research match what was actually checked.

## Optional paid evaluations

To measure the skill's effect on Claude's output, use the eval suite. It is billed per model call. `python3 tooling/evals.py` lists what would run, for free, and [testing](docs/development/testing.md#3-model-evaluations-paid-opt-in) explains costs and credentials. Pull requests never require it.

## Pull requests

- Keep each pull request to one purpose, and explain why the change is needed.
- Expect the idea to be weighed, and weigh it yourself first: does Claude make a better page with it than without, what does it cost every session, is there a smaller way? The maintainer's own ideas are asked the same ([two roles](ARCHITECTURE.md#two-roles)).
- CI must pass. It runs the free checks only.
- When you change the skill's behaviour, describe the scenario you tested and how you tested it.

## Reporting incomplete or unverified work

Say plainly what you did not finish or could not verify. That is far more useful than an optimistic summary. In the pull-request template, mark each check as Passed, Failed, Partially completed, Blocked (and why) or Not run. Never mark a check as passed unless you ran it.

## Reporting bugs, outcomes and security issues

Report bugs and design outcomes in GitHub Issues using the templates ([support](SUPPORT.md)). Report security problems privately, as described in [SECURITY.md](SECURITY.md). Never paste API keys, tokens or private project files into an issue, a pull request or a log. Everyone taking part follows the [code of conduct](CODE_OF_CONDUCT.md).

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE), the same as the project.
