<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/applications/github/form-and-force-banner-dark.webp">
  <img alt="Form &amp; Force. Decide. Build. Judge." src="brand/applications/github/form-and-force-banner-light.webp" width="100%">
</picture>

<h3>For websites people remember</h3>

An Agent Skill and Claude Code plugin that gives Claude eyes on what it builds, a library of<br>
the best screens to learn from, real material to work with, and code for the hard parts.

[![CI](https://github.com/erenthedeveloper0/form-and-force/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/erenthedeveloper0/form-and-force/actions/workflows/ci.yml)
[![Version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Ferenthedeveloper0%2Fform-and-force%2Fmain%2F.claude-plugin%2Fplugin.json&query=%24.version&label=version&color=6f69dc)](CHANGELOG.md)
[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-a9a6f0)](docs/installation.md)
[![Agent Skill](https://img.shields.io/badge/Agent%20Skill-portable-bcbbe6)](docs/reference/compatibility.md)
[![Node](https://img.shields.io/badge/node-%E2%89%A5%2018-3c873a)](docs/reference/tools.md)
[![Telemetry](https://img.shields.io/badge/telemetry-none-979aaa)](docs/reference/configuration.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[Documentation](docs/README.md) · [Quick start](docs/quick-start.md) · [How it works](docs/how-it-works.md) · [Changelog](CHANGELOG.md) · [Roadmap](ROADMAP.md) · [Contributing](CONTRIBUTING.md)

</div>

<img alt="" src="brand/graphics/form-and-force-divider.svg" width="100%" height="4">

> [!IMPORTANT]
> **Pre-1.0.** In a small blind comparison, pages made with it were preferred to the ones Claude made alone
> on three briefs of three. The sample is tiny and the judges were models.
> Read [Status](#status) before relying on it.

```bash
claude plugin marketplace add erenthedeveloper0/form-and-force
claude plugin install form-and-force@form-and-force
```

Then ask Claude Code in your own words. One sentence is enough:

```text
Build a website for my coffee brand.
```

The same sentence, the same model, once without the skill and once with it. These are the first
screens, as they came out:

| | Claude | Claude with Form & Force |
| --- | --- | --- |
| "Build me a portfolio. I'm a creative developer." | ![A pink portfolio page with a striped moving picture](evals/side-by-side/pictures/developer-alone.webp) | ![A name standing out of a bed of coral pegs](evals/side-by-side/pictures/developer-with.webp) |
| "Create a website for my AI company." | ![A yellow page with an email and an order form as flat panels](evals/side-by-side/pictures/ai-alone.webp) | ![A sunlit heap of handwritten slips on a green table](evals/side-by-side/pictures/ai-with.webp) |
| "Build me a website for a creative architecture studio." | ![A green page with a model building and a slider for the sun](evals/side-by-side/pictures/architecture-alone.webp) | ![A solid yellow building cut open to show its rooms](evals/side-by-side/pictures/architecture-with.webp) |

Judges who saw only pictures and did not know about the skill put the page on the right forward each
time. [How it was done, what it cost and what it does not show](docs/development/evaluation.md).

And this is what it aims at: one idea, taken from what the subject *does*, as large as the screen, with
something new on every screen. A loudspeaker shakes things, so its page has a volume, and the scroll is the knob:

![One page in eight pictures: WUMM over a yellow loudspeaker, TEA rippling in a cup, salt in the figure of a sound, china letters falling off a shelf, a cracked wall, a ten in rings of paper, 14 H glowing in the dark, and the morning after](examples/0.9.0/07-speaker/every-screen.webp)

[Wumm](examples/0.9.0/README.md#wumm) was made by hand while 0.9.0 was developed, over several rounds, and not from one
sentence. So were [Okay and Eggen](examples/README.md#okay). Every example says how it was made and what is weak in it.

**Contents**: [The idea](#the-idea) · [What it gives](#what-it-gives) · [Install](#install) ·
[Quick start](#quick-start) · [Status](#status) · [Validate](#validate) · [Documentation](#documentation) ·
[Contributing](#contributing) · [License](#license)

## The idea

Claude can already design: it finds ideas, orders a page, writes well and codes well. Give it a method
to obey, and the session goes into the method instead of the page. Up to 0.5 this project was such a
method, and [it was taken apart for that reason](docs/development/decisions.md).

What Claude often lacks when it makes a website is not advice:

| Missing | What Form & Force adds |
| --- | --- |
| **Something to look at.** Many of its pages are text and boxes on coloured bands | Tools that find or make the material: licensed photographs, scanned surfaces, 3D models, a lit stage, drawings at true size |
| **Having seen the best.** It designs from memory, which is an average | A library of <span data-count="screens">125</span> screens from <span data-count="sites">54</span> award-level sites, searched in words, opened as pictures, measured so that a section can be rebuilt; and <span data-count="moves">19</span> movements, with a command that films a live site |
| **The hard parts.** Living type, a lit object or a scene that follows the scroll takes an afternoon, so a card takes its place | A small kit of parts that already work, seen moving before one is chosen: to take, to change, to join, or to learn from and make something of one's own |
| **Eyes.** It judges its page from the code, or from one screenshot | One command that photographs every screen at three widths, films the ways between them, names what is broken and what is nearly right, and asks about habits |
| **The second idea.** It takes the first good one, on the skeleton every site has | It names the site everybody would get, does what the subject does to the page itself, thinks of three sites that *work* differently, and chooses the one somebody would tell a friend about. <span data-count="ideas">24</span> experiments show how far an ordinary piece of a page can go: they are there to be thought further, not to be used |
| **A second round.** It stops soon after the first version that works | A short text that says what a jury would say, asks what one would remember tomorrow, and asks to look again |

Nothing is mandatory. There are no stages to complete, no files to fill in, no gate, and no look of its
own: no palette, no typeface, no template.

## What it gives

`SKILL.md` is just under 2,000 words and always read. Everything else is opened when its question comes up.

| Part | What is in it | Read more |
| --- | --- | --- |
| Direction | The site everybody would get, and three that work in other ways: how to find an idea only this subject could have, and the signature people will describe to a friend | [Guide](docs/guides/direction.md) |
| The library | Each screen by what stands there and what it teaches. `find` costs a few hundred tokens; `look` photographs the live site on your machine, `film` shows it moving; `compare` lays it beside your page. Before a new site you are asked once: a reference from Awwwards, or a direction of its own | [Guide](docs/guides/references.md) |
| Material | Photographs, surfaces, light, models and icons from open collections with their credits; drawings from real measures and real maps | [Guide](docs/guides/building.md) |
| The kit | <span data-count="kit">112</span> pieces: <span data-count="moments">39</span> GSAP moments, <span data-count="surfaces">31</span> WebGL and canvas surfaces that give a picture, a word or a page a body (cast glass, wood type, marbled paper, a photograph in cut paper), <span data-count="sections">18</span> unusual whole screens to take apart, and <span data-count="ideas">24</span> experiments to build anew | [Reference](docs/reference/kit.md) |
| Motion | What moves, why, how heavy it is and in what order; openings that become the page; timings from one decision, GSAP without leaks, a filmstrip of a movement | [Guide](docs/guides/motion.md) |
| Looking | Every screen as a picture and every join as film, then faults, details and questions; a scale that says what good looks like | [Guide](docs/guides/quality.md) |
| Depth | <span data-count="references">22</span> references in all, among them typography, creative coding, accessibility, performance and an atlas of <span data-count="patterns">180</span> interface patterns | [Library](docs/reference/library.md) |
| Tools | <span data-count="tools">15</span> commands in Node without packages, each usable without an agent | [Reference](docs/reference/tools.md) |

## Install

**Claude Code plugin, from GitHub** (recommended): the two commands at the top. From a clone, add the
path instead: `claude plugin marketplace add ./form-and-force`. For one session without installing:
`claude --plugin-dir ./form-and-force`.

**Skill alone.** Download `form-and-force-<version>.zip` from the
[latest release](https://github.com/erenthedeveloper0/form-and-force/releases/latest), or copy
`skills/form-and-force` into `~/.claude/skills/`. Without the plugin there is no hook: name the skill in
your prompt, because from its description alone it was
[loaded in none of twelve ordinary requests](research/EXECUTION_STUDY.md).

**A browser it can drive.** Seeing the page is the largest gain, and it needs Playwright. One command
installs the driver into a user cache and uses the Chrome, Edge or Brave you have; Claude runs it itself
when it finds nothing:

```bash
node skills/form-and-force/scripts/browser.mjs setup
```

Updating, removing and Windows commands are in [Installation](docs/installation.md).

## Quick start

```text
We're two people with one wood kiln, and we fire every six weeks. The glazes
come out different every time. Make our website. Photos are in ./photos.
```
```text
Show me three directions for this before you build anything.
```
```text
Rebuild this hero with our product: ./reference.png
```
```text
The site has a big film to load. Make the waiting part of it.
```
```text
Review this page. Change nothing.
```

The tools also run on their own:

```bash
cd skills/form-and-force/scripts
node look.mjs https://example.com                         # every screen, the ways between them, faults, details
node look.mjs index.html --use "drag 80%,50% 20%,50%"     # one step of a visitor, by mouse and by thumb, photographed
node library.mjs find "one product on black" --role hero  # screens that do it
node assets.mjs search "fog over concrete"                # licensed photographs on a contact sheet
node library.mjs awwwards "architecture, quiet"           # sites shown on Awwwards, with the honours their pages name
node kit.mjs for "a distillery: years of waiting"         # what already stands for such an idea
node kit.mjs find "a picture that turns into another"     # parts that already work
node kit.mjs look image-dissolve                          # and one of them moving
```

More in the [Quick start](docs/quick-start.md).

<img alt="" src="brand/graphics/form-and-force-divider.svg" width="100%" height="4">

## Status

**0.9.0, pre-1.0.** The skill was rebuilt in 0.6.0; 0.6.1 added movement, 0.7.0 took away nearly half of the
old kit, 0.7.1 gave screens a body, 0.7.2 made the kit easier to find and films what happens between the sections,
0.7.3 added what runs through a whole site, 0.8.0 asks how a site *works* before what it looks like, because the pages had become well made and
expected, and 0.9.0 adds experiments to think further from, asks before the plan whether there is a signature at all, and weighs
what Claude would invent against the best thing the kit already holds. Its tools and texts are covered by tests. The comparison with Claude alone was made with **0.6.0**:
three of eight briefs, one run each, judged blind twice. The page made with the skill was preferred in six votes of six (mean marks 8.5, 8.3 and 8.2
of 10, against 7.9, 6.6 and 7.6). The [evaluation](docs/development/evaluation.md) has everything the judges
said, also about what was worse. **No version since has been compared with Claude alone.** 0.9.0 was compared with 0.8.0, on two briefs: as first
proposed it lost both, and after a correction it won the one that was built again, by little. That does not show that it is better, and the
[numbers](docs/development/evaluation.md#090-against-080) are there in full.

### Verified

| Surface | Status |
| --- | --- |
| Claude Code plugin, from a local clone | Loaded by its hook in live sessions with `--plugin-dir`, at 0.6.0 with Claude Code 2.1.357 (2026-12-25). No session was run with a later version |
| Claude Code plugin, from GitHub | Install verified at 0.2.1 (2026-11-12); not repeated since |
| Personal or project skill | Structure validated |
| claude.ai upload or Skills API | The ZIP builds, verifies and reproduces; upload not tested |

Details are in [Compatibility](docs/reference/compatibility.md).

### Limitations

- **The evidence is small.** Three briefs, one run each, judged by models from still pictures. No person has judged the pairs, and
  none of them was about an existing site.
- **It costs more.** A page took longer and cost more with the skill than without it, for the pictures it
  opens and the second round.
- **The library is one reading.** <span data-count="sites">54</span> sites described by one reviewer from
  still pictures, and a few movements from films of them. Shops, public services and long texts are thin.
- **The pictures are not in the package**, because they show other people's work. The first look at a site
  needs the network, and some sites refuse an automated browser.
- **Checks are heuristics.** They raise faults and questions; they do not certify accessibility or field
  performance.
- **Not tested:** the claude.ai upload, the Skills API, Windows. **Web only.**

What the tools cannot see is listed in the [known issues](docs/development/known-issues.md).

## Validate

Every required check is free and offline and needs only Python 3.11; with Node 18 the tool tests run too.

```bash
python3 tooling/validate_repository.py     # structure, manifests, links, provenance
python3 -m unittest discover -s tests -v   # every suite
python3 tooling/sync_docs.py --check       # generated tables and counts
python3 tooling/package_skill.py           # builds and verifies the skill ZIP
python3 site/build.py --check              # builds the docs site, checks every link
```

CI runs them on every pull request. Set `FF_PLAYWRIGHT_DIR` and the browser tests run as well.

## Optional model evaluations

Two kinds, both billed, and neither ever runs by itself: `tooling/side_by_side.py` builds the same briefs
with and without the skill and has them judged blind, and `tooling/evals.py` runs the cases in `evals/`.
What each proves is in [Testing](docs/development/testing.md).

## Layout

```text
skills/form-and-force/   the skill: everything that ships to users
  SKILL.md               the work in eight steps, and where everything is
  references/            read one at a time, when the question comes up
  library/               the index of reference screens
  scripts/               the tools
  assets/kit/            the parts, with a page that shows each of them running
.claude-plugin/ hooks/   plugin manifest, marketplace, and the one hook that loads the skill
docs/ site/              the documentation, readable here and built into the site
examples/                twenty-three pages, each with how it was made and what is weak in it
tests/ evals/            free tests; paid evaluations and the published comparison
research/                the sources and measurements behind the skill
brand/ tooling/          the identity; validation, packaging, release
```

Why it is organised this way: [ARCHITECTURE.md](ARCHITECTURE.md). Why it is built this way:
[Decisions](docs/development/decisions.md). To change something: [CONTRIBUTING.md](CONTRIBUTING.md).

## Documentation

- **Start:** [Introduction](docs/introduction.md) · [Installation](docs/installation.md) ·
  [Quick start](docs/quick-start.md) · [How it works](docs/how-it-works.md)
- **Guides:** [Direction](docs/guides/direction.md) · [References](docs/guides/references.md) ·
  [Building](docs/guides/building.md) · [Motion](docs/guides/motion.md) ·
  [Quality](docs/guides/quality.md) · [Reviewing](docs/guides/reviewing.md)
- **Reference:** [Tools](docs/reference/tools.md) · [Library](docs/reference/library.md) ·
  [Kit](docs/reference/kit.md) · [Component atlas](docs/reference/component-atlas.md) ·
  [Configuration](docs/reference/configuration.md) · [Compatibility](docs/reference/compatibility.md) ·
  [Troubleshooting](docs/troubleshooting.md)
- **Development:** [Evaluation](docs/development/evaluation.md) · [Testing](docs/development/testing.md) ·
  [Extending](docs/development/extending.md) · [Releasing](docs/development/releasing.md)
- **Project:** [Changelog](CHANGELOG.md) · [Roadmap](ROADMAP.md) · [Security](SECURITY.md) ·
  [Support](SUPPORT.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

## Contributing

Contributions are welcome, and none of them needs a paid service. [CONTRIBUTING.md](CONTRIBUTING.md)
has the setup, the checks and the conventions; [SECURITY.md](SECURITY.md) explains how to report a
vulnerability privately, and [SUPPORT.md](SUPPORT.md) where to ask. Reports of pages that came out
badly are the most useful thing you can send. Three rules worth knowing up front:

1. **A claim needs evidence.** Documents say only what was checked, and a check that did not run is
   reported as not run, never as passed.
2. **The skill has no look of its own.** No example palettes, typefaces or token values, and the
   project's own brand never enters it.
3. **Nothing is added because it might help.** The question is whether Claude makes a better page with
   it than without.

## License

[MIT](LICENSE) © [Eren Sümer](https://github.com/erenthedeveloper0). The licence covers this
repository's code, documentation and artwork, not the third-party works the research cites. The
typefaces are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md); contributors in
[CONTRIBUTORS.md](CONTRIBUTORS.md).

<br>

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/identity/lockup/form-and-force-horizontal-on-dark.svg">
    <img alt="Form &amp; Force" src="brand/identity/lockup/form-and-force-horizontal-on-light.svg" height="34">
  </picture>
  <br>
  <sub>Built by <a href="https://github.com/erenthedeveloper0">Eren Sümer</a> · decide, build, judge</sub>
</div>
