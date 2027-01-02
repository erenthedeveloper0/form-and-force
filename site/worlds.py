# SPDX-License-Identifier: MIT
"""The seven sites inside the landing page, put together from site/worlds/.

One sentence stands at the foot of the page, "Make me a website for ...". Every
time its last words change, another finished website stands above it: each has
its own file here (site/worlds/<name>.html, with its own styles in it) and is
built from the kit's parts and sections. This module puts them together:

  {{kit-layout:<id>}}     in a style element: the styles of that section of the kit,
                          as it ships, scoped to it. Its h1 becomes h3, because the
                          page has one h1 and every site begins with an h2
  assets/pictures/<file>  a photograph: from site/pictures, from the kit's own, or from
                          an example in this repository. It has to be credited there
  the docket              under each site, which parts of the kit it is made of. It is
                          read from the markup, so it cannot say anything else

Every business in it is invented, and the page says so. Standard library only.
"""
import html
import json
import os
import re

KIT = "skills/form-and-force/assets/kit"
CATALOG = "skills/form-and-force/scripts/catalog.json"
# slug, the words that end the sentence, the invented name, and what the docket says it is
WORLDS = (
    ("ferry", "a night ferry", "The Midwatch", "An invented ferry"),
    ("bakery", "a bakery", "Up at Four", "An invented bakery"),
    ("potter", "a potter", "Thumbprint", "An invented pottery"),
    ("museum", "a museum of lost things", "The Museum of Lost Things", "An invented museum, with real things from two real ones"),
    ("swim", "a cold swimming club", "BRRR", "An invented swimming club"),
    ("architect", "an architect", "Plumb", "An invented office"),
    ("picture", "a picture house", "The Last Row", "An invented picture house"),
)
# Where a picture that is not the site's own comes from. The kit's own photographs are found by their name.
BORROWED = {
    "crossing.webp": "examples/small-hours/site/img/ferry.webp", "stars.webp": "examples/small-hours/site/img/stars.webp",
    "storm.webp": "examples/foley/site/img/storm.webp", "pane.webp": "examples/foley/site/img/rain.webp",
    "elder.webp": "examples/0.9.0/02-editorial/img/elder.webp", "woman.webp": "examples/0.9.0/02-editorial/img/woman.webp",
    "wound.webp": "examples/0.9.0/02-editorial/img/wound.webp", "clay.webp": "examples/hark/site/img/clay.webp",
    "rust.webp": "examples/hark/site/img/rust.webp", "marble.webp": "examples/rook/site/img/marble.webp",
    "limestone.webp": "examples/rook/site/img/limestone.webp",
}
EXAMPLES = ("okay", "eggen", "firn", "foley", "hark", "skur", "amsel", "rook", "small-hours", "low-light", "stilt", "vakt", "foul-weather", "halden-row")
OURS = {**{f"example-{n}.webp": f"examples/{n}/first-screen.webp" for n in EXAMPLES},      # what the skill made, photographed: nobody else's picture
        "brand-dark.webp": "brand/applications/github/form-and-force-banner-dark.webp", "brand-light.webp": "brand/applications/github/form-and-force-banner-light.webp",
        "brand-social.jpg": "brand/applications/github/form-and-force-social-preview.jpg"}
PROOF = "evals/side-by-side/pictures"       # the pages of the comparison, photographed
# The typefaces the seven sites are set in. Each ships with an example in this repository, with its licence beside it.
FONTS = {
    "SofiaSansExtraCondensed": ("examples/0.9.0/05-architecture/fonts/SofiaSansExtraCondensed-var.woff2", "Sofia Sans Extra Condensed", "1 1000"),
    "SofiaSans": ("examples/0.9.0/05-architecture/fonts/SofiaSans-var.woff2", "Sofia Sans", "1 1000"),
    "BagelFatOne": ("examples/okay/site/fonts/BagelFatOne-400.woff2", "Bagel Fat One", "400"),
    "Gabarito": ("examples/okay/site/fonts/Gabarito-400-900.woff2", "Gabarito", "400 900"),
    "Shrikhand": ("examples/skur/site/fonts/shrikhand-400.woff2", "Shrikhand", "400"),
    "RozhaOne": ("examples/low-light/site/fonts/RozhaOne-400.woff2", "Rozha One", "400"),
    "RethinkSans": ("examples/low-light/site/fonts/RethinkSans-400-800.woff2", "Rethink Sans", "400 800"),
    "Piazzolla": ("examples/0.9.0/02-editorial/fonts/Piazzolla-var.woff2", "Piazzolla", "100 900"),
    "ClimateCrisis": ("examples/foul-weather/site/fonts/ClimateCrisis-YEAR.woff2", "Climate Crisis", "400"),
    "SchibstedGrotesk": ("examples/foul-weather/site/fonts/SchibstedGrotesk-400-900.woff2", "Schibsted Grotesk", "400 900"),
    "Federo": ("examples/0.9.0/01-spatial/fonts/Federo-400.woff2", "Federo", "400"),
    "BigShoulders": ("examples/eggen/site/fonts/BigShouldersDisplay-100-900.woff2", "Big Shoulders Display", "100 900"),
    "PaytoneOne": ("examples/0.9.0/06-ai-agency/fonts/PaytoneOne-400.woff2", "Paytone One", "400"),
    "CoveredByYourGrace": ("examples/0.9.0/07-speaker/fonts/CoveredByYourGrace-400.woff2", "Covered By Your Grace", "400"),
    "CourierPrime": ("examples/amsel/site/fonts/CourierPrime-400.woff2", "Courier Prime", "400"),
    "HeptaSlab": ("examples/0.9.0/04-ai-company/fonts/HeptaSlab-var.woff2", "Hepta Slab", "1 900"),
    "HedvigLettersSerif": ("examples/small-hours/site/fonts/HedvigLettersSerif-400.woff2", "Hedvig Letters Serif", "400"),
}


def esc(s):
    return html.escape(s, quote=True)


def shift(css):
    """The kit's sections are pages of their own, with an h1. Here they stand under an h2."""
    return re.sub(r"(?<![\w-])h([123])(?![\w-])", lambda m: f"h{min(6, int(m.group(1)) + 2)}", css)


class Worlds:
    def __init__(self, root, read):
        self.root, self.read = root, read
        self.catalog = {e["id"]: e for e in json.loads(read(CATALOG))["entries"]}
        self.css, self.pictures, self.errors = [], {}, []
        self.used = {}                       # slug -> the ids of the parts it is made of, in order
        self.sheets = set()

    # ------------------------------------------------------------ what a file refers to

    def picture(self, name):
        """The repository path of a picture, and a note that the page shows it."""
        for path in (f"site/pictures/{name}", f"{KIT}/photographs/{name}", BORROWED.get(name, ""), OURS.get(name, ""), f"{PROOF}/{name}"):
            if path and os.path.isfile(os.path.join(self.root, path)):
                self.pictures[name] = path
                return path
        self.errors.append(f"site/worlds: no picture {name}")
        return None

    def layout(self, section):
        """A section's styles out of the kit, once for the page."""
        if section in self.sheets:
            return ""
        self.sheets.add(section)
        text = self.read(f"{KIT}/sections/{section}.html")
        found = re.search(r"<style data-ff-layout>(.*?)</style>", text, re.S)
        if not found:
            self.errors.append(f"site/worlds: {section} has no layout in the kit")
            return ""
        css = shift(found.group(1))
        # Every section of the kit is a page of its own, and two of them call a movement by the same name. Here they share
        # a page, so each brings its own movements along, under its own name.
        for frames, name in re.findall(r"(@keyframes ([\w-]+) \{(?:[^{}]*\{[^{}]*\})+[^{}]*\})", text):
            if re.search(rf"(?<![\w-]){re.escape(name)}(?![\w-])", css):
                css = re.sub(rf"(?<![\w-]){re.escape(name)}(?![\w-])", f"{section}-{name}", css.replace(frames, ""))
                css += frames.replace(f"@keyframes {name} ", f"@keyframes {section}-{name} ") + "\n"
        return css

    def fragment(self, name, scope=None):
        """A file of site/worlds: its markup; its styles go to the page's stylesheet, scoped."""
        text = self.read(f"site/worlds/{name}.html")
        text = re.sub(r"<!--.*?-->\n?", "", text, flags=re.S)
        for css in re.findall(r"<style>(.*?)</style>", text, re.S):
            ids = re.findall(r"\{\{kit-layout:([a-z-]+)\}\}", css)
            css = re.sub(r"\{\{kit-layout:[a-z-]+\}\}\n?", "", css)
            outside = re.findall(r"@keyframes [\w-]+ \{(?:[^{}]*\{[^{}]*\})+[^{}]*\}|@property [\w-]+ \{[^{}]*\}", css)
            for rule in outside:
                css = css.replace(rule, "")
            self.css.append("".join(self.layout(i) for i in ids) + "\n".join(outside) + (f"\n{scope} {{{css}}}\n" if scope else css))
        text = re.sub(r"<style>.*?</style>\n?", "", text, flags=re.S)
        return text.strip()

    # ------------------------------------------------------------ the page

    def made_of(self, markup):
        """The kit's ids in a piece of markup: its parts, its sections, and the experiments it was thought on from."""
        found = re.findall(r'\bdata-(?:ff|ff-section|from)="([^"]+)"', markup)
        out = []
        for one in (i for f in found for i in f.split()):
            if one not in self.catalog:
                self.errors.append(f"site/worlds: {one} is not in the kit")
            elif one not in out:
                out.append(one)
        return out

    def docket(self, slug, what, parts, kit_page):
        links = ", ".join(f'<a href="{kit_page}#row-{i}">{i}</a>' for i in parts)
        return (f'<footer class="docket"><p><b>{esc(what)}</b>, made for this page with {len(parts)} things from the kit: {links}.</p></footer>')

    def ask(self, slug, ending, was):
        """The sentence between two sites: its last words go, and the next ones come in the type of the site they bring."""
        return (f'<section class="ask" data-ask="{slug}" aria-labelledby="ask-{slug}"><div class="ask-hold">'
                f'<h2 class="ask-line" id="ask-{slug}"><span class="ask-keep">Make me a website for</span> <b class="ask-new">{esc(ending)}</b></h2>'
                f'<p class="ask-line ask-under" aria-hidden="true" data-was="{was[0]}"><span class="ask-keep">Make me a website for</span> <b class="ask-old">{esc(was[1])}</b></p></div></section>')

    def render(self, kit_page):
        out, was = [], ("brand", "the skill itself")
        for slug, ending, _, what in WORLDS:
            if not os.path.isfile(os.path.join(self.root, f"site/worlds/{slug}.html")):
                continue
            markup = self.fragment(slug, f'[data-world="{slug}"]')
            self.used[slug] = self.made_of(markup)
            out.append(self.ask(slug, ending, was))
            out.append(f'<article class="world" id="{slug}" data-world="{slug}" aria-labelledby="ask-{slug}">\n{markup}\n{self.docket(slug, what, self.used[slug], kit_page)}</article>')
            was = (slug, ending)
        return "\n".join(out)

    @staticmethod
    def faces():
        """The typefaces of the seven sites, which the documentation's sections speak in as well."""
        return "".join(f'@font-face {{ font-family: "{family}"; src: url("fonts/{file}.woff2") format("woff2"); font-weight: {weight}; font-display: swap; }}\n'
                       for file, (_, family, weight) in FONTS.items())

    def stylesheet(self):
        css = "".join(self.css)
        for name in sorted(set(re.findall(r"pictures/([\w-]+\.webp)", css))):
            self.picture(name)
        return ("/* SPDX-License-Identifier: MIT\n   The seven sites, put together by site/worlds.py from site/worlds/ and the kit's own sections. */\n" + css)

    def scripts(self):
        """Every site's own script, in the page's order, each in its own scope."""
        folder = os.path.join(self.root, "site/worlds")
        names = [n for n in ("hero", *(w[0] for w in WORLDS), "end") if os.path.isfile(os.path.join(folder, f"{n}.js"))]
        return "\n".join(self.read(f"site/worlds/{n}.js") for n in names)

    def assets(self, markup):
        """What has to be copied: repository path -> site path."""
        for name in sorted(set(re.findall(r"assets/pictures/([\w-]+\.(?:webp|svg))", markup))):
            self.picture(name)
        out = {path: f"assets/pictures/{name}" for name, path in self.pictures.items()}
        out.update({path: f"assets/fonts/{file}.woff2" for file, (path, _, _) in FONTS.items()})
        return out

    def credits(self):
        """The credit of every picture the page shows, from the record that lies beside it. A picture without one fails the build."""
        seen, out = set(), []
        for name, path in sorted(self.pictures.items()):
            if path.startswith(PROOF) or name in OURS:
                continue
            folder, file = os.path.split(path)
            data = json.loads(self.read(f"{folder}/credits.json"))
            if isinstance(data, dict) and any(r["file"] == file for r in data.get("made_here", [])):
                continue        # drawn, computed or photographed for this site: nobody else's
            rows = data.get("photographs", []) if isinstance(data, dict) else data
            hit = next((r for r in rows if r.get("file") == file or file in [f if isinstance(f, str) else f["file"] for f in r.get("files", [])]), None)
            if not hit:
                self.errors.append(f"site/worlds: {path} has no credit in {folder}/credits.json")
                continue
            by, page = hit.get("by") or hit.get("creator"), hit.get("page") or hit.get("source") or hit.get("landing")
            title, licence = hit.get("what") or hit["title"], hit["licence"]
            if page not in seen:
                seen.add(page)
                title = re.sub(r"\s*\((?:\d{4}-\d\d-\d\d )?\(?Unsplash[^)]*\)?\)?", "", title).strip()
                out.append(f'<li><a href="{esc(page)}" rel="noopener">{esc(title if len(title) < 64 else title[:60].rsplit(" ", 1)[0] + "…")}</a>, {esc(by)}, {esc(licence)}</li>')
        return "".join(out)
