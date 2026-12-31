# Testing and evaluation

Four kinds of check, never confused with one another. A valid result is not a beautiful one, and a passing test is no evidence that the skill helps anybody.

| | What it shows | Cost | Where it runs |
|---|---|---|---|
| **1. Deterministic checks** | The repository, the skill, the package, the documentation and the brand are well-formed, and the tools do what they say | Free, offline | Locally, and in CI on every pull request |
| **2. Browser checks** | The tools that open a page notice what they claim to notice | Free, needs Playwright | Locally, on purpose |
| **3. Model evaluations** | Whether pages made with the skill are better than pages made without it | Billed | Locally, only when a person asks |
| **4. Human judgement** | Whether the work is good | A person's time | Never automated |

A pull request needs only the first.

## 1. Deterministic checks (free)

Python 3.11 or newer; Node 18 or newer is strongly recommended. No packages, keys or accounts. On Windows, use `py` in place of `python3`.

| Command | What it checks |
|---|---|
| `python3 tooling/validate_repository.py` | Required files, licence, manifests, versions that agree, internal links and paths, whitespace, syntax, workflow security, the eval suite, media without provenance |
| `python3 -m unittest discover -s tests -v` | The suites below |
| `python3 tooling/package_skill.py` | Builds `dist/form-and-force-<version>.zip`, reopens it, and verifies structure, links, imports and contents |
| `python3 tooling/sync_docs.py --check` | Generated tables and numbers match their sources |
| `python3 site/build.py --check` | The site builds, every page is listed, every link and anchor resolves |
| `node brand/build.mjs --check` | Every committed brand SVG matches its source |
| `git diff --check "$(git hash-object -t tree /dev/null)" HEAD` | Whitespace in every committed file |
| `claude plugin validate --strict .` | Claude Code's own manifest validator (free, no sign-in) |
| `python3 tooling/release_check.py [--online]` | All of the above as a release checklist |

### The suites

| File | Covers |
|---|---|
| `test_activation.py` | The prompt hook, on prompts that are design work and prompts that are not, and that it never blocks |
| `test_references.py` | Every tool named in the skill's text exists, and every section and kit part it sends one to; the core stays under 2,000 words and keeps its eight steps; what a signature owes the page is read first, and nothing in the text talks a large idea down; the atlas's format |
| `test_reference_library.py` | The lists of Awwwards from recorded pages: what is asked for, what is never asked for, and that no honour is printed which a page does not name; the shape of the index and of the movements, roles, search results for known questions, a user's own references, and that no picture is shipped |
| `test_kit.py` | The catalogue against the files, search (also that it says "nothing"), `show`, `add`, updates that keep a project's older parts, licences of ported parts, that retired parts stay out and stand-in pictures stay in the kit |
| `test_kit_search.py` | Some two hundred wishes in everyday words (`kit_needs.json`) and what `kit.mjs find` has to answer: the right entry among the first three, a place for a wide wish, nothing where the kit has nothing; wishes for an experience, which a part may answer that calls itself something else; whole plans with several needs in one call, where the right entry has to be described in the answer; and a hundred directions (a subject, its verb, a feeling) for `kit.mjs for`, that nothing is sold as an answer which hardly is one, and that no entry comes first for everybody |
| `test_kit_ideas.py` | The experiments: each says what one needs to think it further, and which subject it is not for; none is installed, and none stands among the parts in an answer; the places of a page that had no answer have one; the pieces that were left out stay out; the example sites are unknown to the skill; and (with Playwright) that each plays wide, on a phone and still, and that a page that still is one fails `check` |
| `test_kit_runtime.py` | The loader, clean-up, pause and libraries, with fakes and (with Playwright) on real pages, among them bare sections, lost drawing contexts and hosts without a box |
| `test_kit_signature.py` | The parts of 0.6.1: the geometry of the liquid and written type in Node, and (with Playwright) that an opening always ends, a cover turns the page under it, a row can be paused, and drawn words give the page its own words back |
| `test_skeleton.py` | How `look.mjs` says a screen is built with its subject taken away, on small pages (with Playwright); that an empty canvas and a tiled ground are no picture; that it asks when four or more screens are nearly one picture, and not when each has its own; that it asks about plain facts only where the rest of a page shows something |
| `test_use.py` | `look.mjs --use`: the steps as one writes them, and with Playwright a drag by mouse and by thumb, a thing named by the words on it, steps that are not answered or cannot be done, a focus nobody can see, and that what moves by itself is no answer |
| `test_kit_site.py` | What a part says about its reach, its neighbours and what it is joined with; the parts of 0.7.3: that ink can be read on the ground at every quarter of an hour, that letters on tracks meet exactly, that the shape of the links stays one shape; in the catalogue, that neighbours exist and film steps are valid; and (with Playwright) the menu made of the pages, the form with a refusal and its thanks, the hour kept from page to page |
| `test_material.py`, `test_materials_and_checks.py` | Collections from recorded answers: licences, checksums, credits, refusals; drawings, icons, interaction plans. No network |
| `test_scan.py` | `slop_scan`: a positive and a negative case for each rule |
| `test_motion_tokens.py` | Every character inside its bands, and different from the others |
| `test_inputs.py`, `test_skill_scripts.py` | The command line every tool keeps: `--help`, bad options, missing files, templates, the repository inventory |
| `test_tools_and_docs.py` | The eval graders on samples, `browser.mjs setup`, `palette`, generated counts, parts named in the documentation |
| `test_rendered_tools.py` | The browser checks (section 2) |
| `test_side_by_side.py`, `test_evals_and_release.py` | That nothing is ever spent without an explicit opt-in and a ceiling; what a listing says |
| `test_validate_repository.py`, `test_validate_skill.py`, `test_package_skill.py` | The validators against deliberately broken copies; the package's contents and reproducibility |
| `test_site.py`, `test_brand.py`, `test_check_external_links.py` | The site and its links; contrast, hashes and SVGs of the brand; the link audit against a fake network |

The validator checks what `git add -A` would publish: tracked files, and untracked files that `.gitignore` does not exclude. A check that cannot run is reported as **not run**, never as passed.

## 2. Browser checks (free, optional)

```bash
node skills/form-and-force/scripts/browser.mjs setup     # once
FF_PLAYWRIGHT_DIR=~/.cache/form-and-force/playwright python3 -m unittest discover -s tests -v
```

They open real pages from `tests/fixtures/pages/`, among them one with every defect planted, and play the kit's galleries. Without `FF_PLAYWRIGHT_DIR` they are reported as skipped. CI does not set it, so a pull request that changes a rendered tool says whether they were run. The classes are independent, so they can run beside each other, two or three at a time:

```bash
cd tests && FF_PLAYWRIGHT_DIR=… python3 -m unittest test_kit_signature.Played
```

For the galleries: `node skills/form-and-force/scripts/kit.mjs check skills/form-and-force/assets/kit/gallery.html`, and the same for each `gallery-*.html`.

## 3. Model evaluations (paid, opt-in)

Two suites answer two questions, and both refuse to start without `--confirm-paid` and a ceiling in dollars.

**Is the page better?** `tooling/side_by_side.py` builds one-line briefs with and without the plugin and has the pictures judged blind. Its method and results are in [Evaluation](evaluation.md).

```bash
python3 tooling/side_by_side.py list                                   # free
python3 tooling/side_by_side.py build --arm plugin --brief ai --confirm-paid --ceiling 10
```

**Does the agent behave?** `evals/` holds 13 cases for `claude plugin eval`: that it does not load for backend work, invents no proof, fixes what it is asked to and nothing else, cleans up its motion, says what it did not check.

```bash
python3 tooling/evals.py                                               # free: every case and its cost in sessions
python3 tooling/evals.py run --case 'review-*' --runs 1 --confirm-paid --max-cost-usd 5
```

One of them, `does-not-trigger-on-backend`, was run once on 0.9.0 and passed. The others have **not been run** on 0.6.0 or any version since. Where no terminal can answer the question whether the folder is trusted, add `--trust-plugin`. Anthropic's API is the only service contacted, with your Claude Code login or `ANTHROPIC_API_KEY`. The HTML report stays local unless you add `--publish`.

## External link audit (on demand)

```bash
python3 tooling/check_external_links.py
```

Fetches the links in the documentation and the research and reports the ones that fail. It needs the network, is not part of CI, and a failure is a reason to look, not a verdict: many sites refuse automated visits.

## 4. Human judgement

Open the page. Try it on a telephone. Show it to somebody who does not know the brief and ask what it is and whether they want it.

## Status labels

| Label | Means |
|---|---|
| **Passed** | It ran, and every assertion held |
| **Failed** | It ran, and something did not hold |
| **Partially completed** | Some of it ran; say which part |
| **Blocked** | It could not run; say why |
| **Not run** | Nobody ran it |

Skipped tests are **not run**. Never write "passed" for something you did not see pass.
