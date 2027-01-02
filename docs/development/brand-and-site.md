# Brand and site

How the brand assets and the documentation site are built, and how to change them. What the brand is, and how to use it, is in [brand/README.md](../../brand/README.md).

## The brand pipeline

```text
brand/source/storyboard.png ── traced and sampled by hand ──┐
                                                            ▼
brand/source/mark.json        the mark's geometry       ┐
brand/source/tokens.json      colours, finishes, type   ├──► brand/build.mjs ──► brand/identity/   SVG logos, icons (+ PNG)
brand/source/wordmark.json    the outlined wordmark ◄─┐ │                       brand/graphics/   folds, glint
brand/fonts/*.woff2           the typefaces ◄─────────┤ ┘                       brand/applications/github/
                                                      │                         brand/previews/   board, variations
brand/source/type.py ── fetches the fonts at a ───────┘                         .claude-plugin/icon.png
                        pinned commit (maintainer only)                         brand/manifest.json (hashes)
```

### Rebuild

```bash
node brand/build.mjs --check                          # are the committed SVGs current? No browser needed
node brand/build.mjs --svg                            # rewrite the SVGs and their hashes
FF_PLAYWRIGHT_DIR=~/.cache/ffpw node brand/build.mjs  # everything: SVGs, rasters, previews, manifest
```

Vector files are written directly from the sources, so they are reproducible on any machine. Rasters are rendered in Chromium through the skill's `browser.mjs`, so they need Playwright ([installation](../installation.md#optional-rendered-tools)). Their bytes depend on the Chromium version: a rebuild elsewhere may change a file's hash without changing how it looks. Commit the manifest with the files.

### Changing the brand

| To change | Edit | Then |
|---|---|---|
| A colour | `brand/source/tokens.json` (and `brand/guidelines/colour.md`, which a test checks against it) | Rebuild; check contrast with `python3 -m unittest discover -s tests -p test_brand.py` |
| The mark | `brand/source/mark.json`, only by re-tracing the storyboard | Rebuild; review the board at every size |
| A lockup's proportions | `LOCKUPS` in `brand/build.mjs`, and `brand/guidelines/logo.md` | Rebuild |
| A composition or background | `COMPOSITIONS` or `SCENES` in `brand/build.mjs` | Rebuild; check the variations sheet |
| The typefaces or the wordmark's weight or spacing | `brand/source/type.py` | Run it (below), then rebuild |

`type.py` needs fontTools, brotli and uharfbuzz. Keep them out of the repository's own tooling, which is standard-library only:

```bash
python3 -m venv .venv
.venv/bin/pip install fonttools brotli uharfbuzz
.venv/bin/python brand/source/type.py
```

It downloads the fonts from google/fonts at a pinned commit, refuses any file whose SHA-256 differs, writes Latin WOFF2 subsets and their licences to `brand/fonts/`, and outlines the wordmark into `brand/source/wordmark.json`.

### Provenance

The validator accepts an image, video or font only with recorded provenance. A rendered brand file is accepted when `brand/manifest.json` records its exact hash; editing a rendered file by hand makes the validator fail with an instruction to re-render. The storyboard and the two typefaces have explicit entries in `ALLOWED_MEDIA` in `tooling/validate_repository.py`. The storyboard is the only file allowed past the 1 MiB limit, because it is kept byte for byte.

## The documentation site

```text
docs/**/*.md ─────────────┐
skills/form-and-force/*.md ┤
brand/**/*.md, research/*.md, root documents ──► site/build.py ──► dist/site/
site/nav.json (order, faces) ┤     │                                ├── index.html (the landing page)
site/theme/ (templates, CSS, JS)   ├── markdown.py                  ├── docs/**/*.html, 404.html
site/worlds/ (seven small sites)   ├── landing.py, worlds.py        ├── assets/ (CSS with brand tokens, JS, fonts, icons, pictures)
site/pictures/ (with credits) ─────┤   heads.py, form.py, live.py   ├── assets/kit-<hash>/ (the whole kit, as it ships)
skills/…/assets/kit/ ──────────────┤                                ├── assets/gsap-3.15.1/ (the site's own copy)
brand/ (tokens, fonts, logo) ──────┘                                ├── assets/search-index.json, sitemap.xml
                                                                    └── redirects from the addresses used before docs/
```

The site's root is a landing page; the documentation lives under `docs/`. Every documentation page is a Markdown file that is also read on GitHub. `site/nav.json` decides the order and the URL of each. Links between Markdown files become links between pages, links to other repository files go to GitHub, and images are copied into the site. The text faces come from `brand/fonts/` and the neutral colours from `brand/source/tokens.json`. What the site adds to the brand is written down in `site/theme/palette.json`: one colour, *force*, and a ground and two inks for each section. The display faces are copied at build time from the examples that brought them, where their licences and origins are recorded (`FONTS` in `site/worlds.py`).

```bash
python3 site/build.py --check         # build in a temporary directory and report problems only (CI)
python3 site/build.py                 # build into dist/site/
python3 site/build.py --serve         # build, then serve at http://localhost:8000/
```

### How the site is designed

The site shows what the kit does by being made of it. Its idea is one sentence: **"Make me a website for …"**. Each time the last words change, the page is another finished website, and the sentence stays where it is. There are seven: a night ferry, a bakery, a potter, a museum of lost things, a cold swimming club, an architect and a picture house. All seven businesses are invented, and the page says so.

| Where | What it is | Made in |
|---|---|---|
| The opening | The name is ten doors, and each stands open on another site | `site/theme/show.js`, `landing.css` |
| The seven sites | Each has its own ground, typeface, pictures and movement, and is built from the kit's parts and complete sections. A line under each says which ones. It is read from the markup, so it cannot name anything that is not there | `site/worlds/`, `site/worlds.py` |
| Behind the stage | What the skill is, how it works, the comparison, the kit and how to install it | `site/landing.py` |
| The faces | The eight sections of the documentation speak in the typefaces and colours of the seven sites, and with the brand's own | `site/nav.json`, `site/theme/palette.json` |
| The head of a page | The title, as wide as the page, and one part of the kit at work on it. A label beside the text names the part and the command that fetches it | `site/heads.py`, `site/theme/heads.css`, `heads.js` |
| The edge of a page | The kit's `thumb-index`, on pages of three to twelve sections | `site/build.py` |
| The way on | The title of the next page, in the face it will have there. Its upper edge is the kit's `waterline` | `site/build.py`, `site/theme/site.css` |
| The menu | Every page, in bands that take height from one another, after the kit's `menu-bands` | `site/theme/shell.html`, `site.js` |
| The table of the kit | Everything in the kit, on the kit's `open-plane`. Pressed, it plays in the projector: the kit's own page, in a frame | `site/live.py`, `site/theme/heads.js` |
| The bench | Seven parts that can be tried in place | `site/live.py`, `site/theme/live.js` |
| One weight, one line | The eight characters of `motion_tokens.mjs`, played, on the motion guide | `site/theme/characters.json`, checked against the tool by a test |

**Rules that hold.**

- **The loud part of a documentation page is its head.** What stands under it is a manual: one text face, one column, no movement. Only its headings keep the face of their section.
- **The skill advises one loud thing to a page, and the landing page breaks that on purpose.** It is a showroom. A site made with the skill is not.
- **The kit is used as it ships.** Its files are copied byte for byte. Its own pages get two lines in their head: where the site keeps GSAP, and that search engines should pass them by. Where the site needs a part to look different, it says so in its own stylesheet.
- **Every picture has a source.** Photographs are named on the landing page with their authors. Pictures made for the site are listed in `site/pictures/README.md`. The build fails on a picture without a record.
- **The site asks no other host for anything**, with one exception that the reader has to press for: the projector. The kit's own pages take their typefaces from Google Fonts, and a few take a library from jsDelivr. The button that starts it says so.
- ***Force* marks only what is being acted on**: the place one is at, what can be pressed, what the pointer is on.

To head a new page, add a line to `HEADS` in `site/heads.py`: the part, how the title stands to it, and the markup. The build fails on a page without one. The pictures of the table (`strip-1.webp` to `strip-4.webp`) are photographed with `node tooling/site_pictures.mjs strips`, after the kit has changed.

The landing page writes little of its own: the steps come from `SKILL.md`, the tools from the tools reference, the parts from the kit's catalogue, the comparison from `evals/side-by-side/results.json`, the causes from `docs/introduction.md`, and the status from the README, so it cannot drift from them. It has one theme; the documentation has a light and a dark one.

Every address the documentation had before it moved under `docs/` (`guides/motion.html`, for example) is written as a small page that sends the reader to the new one, keeping any `#section`, and names it as canonical. The sitemap lists only the real pages.

Every reference to a file under `assets/` or `files/` (the stylesheets, the script, fonts, icons, images and the search index) carries `?v=` and the first ten hex digits of that file's SHA-256. GitHub Pages lets a browser keep a file for ten minutes under one address, so without it a deploy could pair new pages with the stylesheet from the deploy before: no colours and no type. A file that does not change keeps its address and stays cached.

The build fails on a missing source, a `docs/` page not in the navigation, a link or anchor that does not resolve, a duplicate id, or a page without exactly one `h1`. A comment in a Markdown file (`<!-- … -->`) is for whoever edits it and is not shown. External links are not fetched; the [external link audit](testing.md#external-link-audit-on-demand) checks them on demand.

The site needs no JavaScript to read: without it the menu is the list of every page at the end of each, the head of a page is its title and its picture, and the landing page's sites stand one under another. Script adds the menu, the theme switch in it (system, light, dark) for the documentation, copy buttons, the section in view, a filter over tables of twenty rows and more, and search over every page and section, including all 180 atlas entries and every row of a long table that is headed by a name in code, such as the kit's parts (`/`, or Cmd or Ctrl and K). The kit's files are fetched only when the reader comes near something that uses them. Search loads its index on first use, so the pages work offline from `file://` except for search; `--serve` gives the full site. Under reduced motion nothing travels: every part shows its finished state, no scene is held while one scrolls, the page transitions are off, and states change in place.

### Publishing

The **Documentation site** workflow (`.github/workflows/pages.yml`) publishes the site on every push to `main`, which includes every merged pull request. It runs the site's tests, builds the site with every link checked, and deploys it to GitHub Pages only if both pass. A failure leaves the published site as it was. One deployment runs at a time; when pushes arrive together, the latest one is deployed.

Once, in the repository's **Settings → Pages**, set **Source** to **GitHub Actions**. To deploy without a push (after changing that setting, for example), choose **Run workflow** on `main` in **Actions → Documentation site**. Started from any other branch, it builds but does not deploy.

The landing page is at `https://erenthedeveloper0.github.io/form-and-force/` and the documentation at `https://erenthedeveloper0.github.io/form-and-force/docs/`. CI builds and checks the site on every pull request; pull requests never deploy.
