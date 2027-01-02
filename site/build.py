#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Build the Form & Force documentation site from the repository's Markdown.

Every page is a Markdown file that is also read on GitHub: docs/, the skill's
own SKILL.md, references and templates, the brand guidelines, the research and
the project documents. site/nav.json orders them, and they are published under
docs/. Links between Markdown files become links between pages; links to other
repository files go to GitHub. The site's root is a landing page, built by
site/landing.py from the same sources. Every address the documentation had
before it moved under docs/ answers with a redirect. The interface colours, the
logo and two typefaces come from brand/; the display face is the one examples/pegs
ships. The seven sites inside the landing page are put together in site/worlds.py,
what heads a documentation page is in site/heads.py, and the live demonstrations,
the table of the kit and its projector are in site/live.py. Standard library only.

Usage:
  python3 site/build.py                 build into dist/site/
  python3 site/build.py --out DIR       build into DIR (it must be empty or a previous build)
  python3 site/build.py --check         build into a temporary directory and only report problems
  python3 site/build.py --serve [PORT]  build, then serve it at http://localhost:PORT/ (default 8000)

The build fails (exit 1) on a missing source, a Markdown file under docs/ that
no page lists, a link or anchor that does not resolve, a duplicate id, or a
reference to anything outside the site.

Every reference to a file under assets/ or files/ carries ?v= and the first ten
hex digits of that file's SHA-256, so a deploy never pairs new pages with a
stylesheet, script or image a browser kept from the deploy before.
"""
import argparse
import hashlib
import html
import json
import os
import posixpath
import re
import shutil
import sys
import tempfile
import urllib.parse
from html.parser import HTMLParser

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from markdown import Renderer  # noqa: E402
from landing import Landing  # noqa: E402
import live  # noqa: E402
from heads import FONT, Heads, fitted  # noqa: E402
from worlds import Worlds  # noqa: E402

MARKER = ".form-and-force-site"
IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp", ".svg", ".gif", ".ico"}
COMMENT_LANGS = {"bash": "#", "sh": "#", "shell": "#", "console": "#", "powershell": "#", "python": "#", "py": "#",
                 "yaml": "#", "yml": "#", "toml": "#", "ini": "#", "js": "//", "mjs": "//", "javascript": "//", "ts": "//",
                 "tsx": "//", "css": None, "glsl": "//"}
SHELL_LANGS = {"bash", "sh", "shell", "console", "powershell"}
ASSETS = {
    "brand/fonts/PlusJakartaSans.woff2": "assets/fonts/PlusJakartaSans.woff2",
    "brand/fonts/JetBrainsMono.woff2": "assets/fonts/JetBrainsMono.woff2",
    "brand/identity/icon/favicon.svg": "assets/favicon.svg",
    "brand/identity/icon/favicon.ico": "assets/favicon.ico",
    "brand/identity/icon/apple-touch-icon.png": "assets/apple-touch-icon.png",
    "brand/applications/github/form-and-force-social-preview.jpg": "assets/social-preview.jpg",
    "examples/pegs/site/fonts/Anybody-latin.woff2": "assets/fonts/Anybody.woff2",
}
# Where a live demonstration stands in a documentation page: after the first block that follows this heading, or, with
# no heading, before the page's first section. The Markdown on GitHub stays as it is.
DEMONSTRATIONS = {"docs/guides/motion.md": ("character", "characters"), "docs/reference/kit.md": (None, "bench")}
LONG_TABLE = 14        # rows from which a table is something one looks things up in
HERE = ' aria-current="page"'
THEME = ("site.css", "landing.css", "worlds.css", "heads.css")
SCRIPTS = ("site.js", "show.js", "worlds.js", "live.js", "heads.js")
GSAP = "assets/gsap-3.15.1/"         # the site's own copy, so that it asks no other host for anything; the kit finds it by a meta element
INSTALL = ("claude plugin marketplace add erenthedeveloper0/form-and-force\n"
           "claude plugin install form-and-force@form-and-force")


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as fh:
        return fh.read()


def front_matter(text):
    """Split a skill file's YAML front matter from its Markdown: (front matter or "", the rest)."""
    m = re.match(r"---\n(.*?)\n---\n+", text, re.S)
    return (m.group(1), text[m.end():]) if m else ("", text)


def rel_url(from_page, to):
    """A relative URL from one site path (a file) to another."""
    base = posixpath.dirname(from_page)
    return posixpath.relpath(to, base or ".") if to else ""


def esc(s):
    return html.escape(s, quote=True)


def highlight(code, lang):
    """Escape code and set apart what a reader scans for: comments, prompts, flags and strings.

    Deliberately small. Every class maps to a colour already in brand/source/tokens.json.
    """
    marker = COMMENT_LANGS.get(lang)
    if lang not in COMMENT_LANGS:
        return html.escape(code)
    lines = []
    for line in code.split("\n"):
        quote, cut = None, None
        for k, ch in enumerate(line):
            if quote:
                quote = None if ch == quote else quote
            elif ch in "\"'`":
                quote = ch
            elif marker and line.startswith(marker, k) and (k == 0 or line[k - 1].isspace()):
                cut = k
                break
            elif lang == "css" and line.startswith("/*", k):
                cut = k
                break
        head, tail = (line, "") if cut is None else (line[:cut], line[cut:])
        prompt = ""
        if lang == "console" and head.startswith("$ "):
            prompt, head = '<span class="p">$ </span>', head[2:]
        out = []
        for m in re.finditer(r"(\"(?:\\.|[^\"\\])*\"|'(?:\\.|[^'\\])*')|((?<![\w/.-])--?[a-zA-Z][\w-]*)|([^\"'-]+|.)", head):
            string, flag, rest = m.groups()
            if string:
                out.append(f'<span class="s">{html.escape(string)}</span>')
            elif flag and lang in SHELL_LANGS:
                out.append(f'<span class="f">{html.escape(flag)}</span>')
            else:
                out.append(html.escape(m.group(0)))
        lines.append(prompt + "".join(out) + (f'<span class="c">{html.escape(tail)}</span>' if tail else ""))
    return "\n".join(lines)


def tokens_css():
    """Custom properties for both themes, from brand/source/tokens.json and the site's own site/theme/palette.json."""
    tokens = json.loads(read("brand/source/tokens.json"))
    own = json.loads(read("site/theme/palette.json"))
    palette = "".join(f"--{k}:{v['value']};" for k, v in tokens["palette"].items())

    def block(theme):
        return "".join(f"--{k}:{v};" for k, v in {**tokens["theme"][theme], **own["theme"][theme]}.items())
    grounds = "".join(f".ground-{name}{{" + "".join(f"--{k}:{v};" for k, v in g.items()) + "}\n" for name, g in own["grounds"].items())
    system = ':root:not([data-theme="light"])'
    return (f":root{{{palette}--force:{own['force']};}}\n"
            f":root{{color-scheme:light;{block('light')}}}\n{grounds}"
            f"@media (prefers-color-scheme: dark){{\n{system}{{color-scheme:dark;{block('dark')}}}}}\n"
            f":root[data-theme=\"dark\"]{{color-scheme:dark;{block('dark')}}}\n"
            f":root[data-theme=\"light\"]{{color-scheme:light;{block('light')}}}\n")


class Site:
    def __init__(self):
        self.nav = json.loads(read("site/nav.json"))
        self.repo = self.nav["repository"].rstrip("/")
        self.branch = self.nav["branch"]
        self.origin = self.nav["site"].rstrip("/") + "/"
        self.version = json.loads(read(".claude-plugin/plugin.json"))["version"]
        self.sections = [(s, [dict(p, section=s["title"], layout=p.get("layout", s.get("layout", "doc"))) for p in s["pages"]])
                         for s in self.nav["sections"]]
        self.pages = [p for _, pages in self.sections for p in pages]
        self.by_source = {p["source"]: p for p in self.pages}
        self.errors = []
        self.files = {}         # site path -> repository path, for images a page uses
        self.search = []
        self.headings = {}      # url -> [(level, anchor, text)]
        self.kit = live.copy_kit(ROOT, None)
        self.worlds = Worlds(ROOT, read)
        self.heads = Heads(ROOT, read, self.worlds, self.repo, self.errors)

    # ------------------------------------------------------------ checks before building

    def check_sources(self):
        urls = [p["url"] for p in self.pages]
        for dup in sorted({u for u in urls if urls.count(u) > 1}):
            self.errors.append(f"site/nav.json: url {dup} is used twice")
        for p in self.pages:
            if not os.path.isfile(os.path.join(ROOT, p["source"])):
                self.errors.append(f"site/nav.json: {p['source']} does not exist")
        for dirpath, _, names in os.walk(os.path.join(ROOT, "docs")):
            for n in names:
                rel = os.path.relpath(os.path.join(dirpath, n), ROOT).replace(os.sep, "/")
                if n.endswith(".md") and rel not in self.by_source:
                    self.errors.append(f"{rel}: not listed in site/nav.json, so the site would leave it out")

    # ------------------------------------------------------------ links

    def resolver(self, page, source=None):
        source = source or page["source"]

        def resolve(url, image):
            if re.match(r"[a-zA-Z][a-zA-Z0-9+.-]*:", url) or url.startswith("//"):
                return url
            if url.startswith("#") or not url:
                return url
            path, _, frag = url.partition("#")
            path = urllib.parse.unquote(path)
            target = posixpath.normpath(posixpath.join(posixpath.dirname(source), path))
            if target.startswith("../") or target == "..":
                self.errors.append(f"{source}: link {url} leaves the repository")
                return url
            if target in self.by_source:
                to = self.by_source[target]["url"]
                return rel_url(page["url"], to) + (f"#{frag}" if frag else "")
            abs_target = os.path.join(ROOT, target)
            if os.path.isfile(abs_target):
                if image or os.path.splitext(target)[1].lower() in IMAGE_EXT:
                    site_path = f"files/{target}"
                    self.files[site_path] = target
                    return rel_url(page["url"], site_path)
                return f"{self.repo}/blob/{self.branch}/{urllib.parse.quote(target)}" + (f"#{frag}" if frag else "")
            if os.path.isdir(abs_target):
                return f"{self.repo}/tree/{self.branch}/{urllib.parse.quote(target)}"
            if target.startswith(("dist/", "evals/results/")):
                return f"{self.repo}/tree/{self.branch}/{posixpath.dirname(target)}"
            self.errors.append(f"{source}: link {url} does not resolve ({target} does not exist)")
            return url
        return resolve

    # ------------------------------------------------------------ the way round: every page, the section's pages, this page's parts

    def index(self, current):
        """Every page of the documentation, by section. The menu on every page, and without a script the end of it."""
        out = []
        for n, (s, pages) in enumerate(self.sections):
            here = any(p["url"] == current["url"] for p in pages)
            items = "".join(f'<li><a href="{rel_url(current["url"], p["url"])}"{HERE if p["url"] == current["url"] else ""}>{esc(p["title"])}</a></li>' for p in pages)
            few = " is-few" if len(pages) <= 8 else ""
            out.append(f'<li class="chapter ground-{s["ground"]}{" is-here" if here else ""}" data-face="{s["ground"]}"><h2 class="chapter-name"><button type="button" aria-expanded="false" aria-controls="chapter-{n}">'
                       f'<span>{esc(s["title"])}</span> <small>{esc(s["say"])}</small></button></h2><ul class="chapter-pages{few}" id="chapter-{n}">{items}</ul></li>')
        return "".join(out)

    def beside(self, current):
        """The pages of the section one is in, beside the text."""
        section, pages = next((s, pages) for s, pages in self.sections if any(p["url"] == current["url"] for p in pages))
        items = "".join(f'<li><a href="{rel_url(current["url"], p["url"])}"{HERE if p["url"] == current["url"] else ""}>{esc(p["title"])}</a></li>' for p in pages)
        return f'<nav class="beside" aria-label="{esc(section["title"])}"><p class="beside-name">{esc(section["title"])}</p><ul>{items}</ul></nav>'

    def parts(self, page, body):
        """The page's own sections and how long each is: (anchor, text, words)."""
        heads = self.headings.get(page["url"], [])
        level = 2 if sum(h[0] == 2 for h in heads) > 1 else 3
        chosen = [h for h in heads if h[0] == level]
        if len(chosen) < 2:
            return []
        out = []
        for k, (_, anchor, text) in enumerate(chosen):
            start = body.index(f'id="{anchor}"')
            end = body.index(f'id="{chosen[k + 1][1]}"') if k + 1 < len(chosen) else len(body)
            words = len(re.sub(r"<[^>]+>", " ", body[start:end]).split())
            out.append((anchor, html.unescape(re.sub(r"<[^>]+>", "", text)), words))
        return out

    @staticmethod
    def toc(parts):
        # Heading text arrives as rendered HTML, already stripped of tags and entities: escape it once.
        return "".join(f'<li><a href="#{a}">{esc(t)}</a></li>' for a, t, _ in parts)

    def face(self, page):
        """The face of the section a page stands in."""
        return next(s["ground"] for s, pages in self.sections if page in pages)

    def rooms(self, page, body):
        """The documentation's first page: every row of its tables in the face of the section it leads to."""
        def row(m):
            to = re.search(r'href="([^"#]+)', m.group(0))
            target = posixpath.normpath(posixpath.join(posixpath.dirname(page["url"]), to.group(1))) if to else ""
            found = next((p for p in self.pages if p["url"] == target), None)
            return f'<tr class="ground-{self.face(found)}" data-face="{self.face(found)}">{m.group(1)}</tr>' if found else m.group(0)
        return re.sub(r"<tr>(.*?)</tr>", row, body, flags=re.S)

    def pager(self, i):
        """The way on: the next page's title, as wide as the page and in the face it will have there. The last page leads back to the first."""
        url = self.pages[i]["url"]
        to = self.pages[(i + 1) % len(self.pages)]
        face = self.face(to)
        style, two = fitted(to["title"], face)
        back = ""
        if i:
            p = self.pages[i - 1]
            back = f'<a class="prev" href="{rel_url(url, p["url"])}" rel="prev">Back to {esc(p["title"])}</a>'
        says, rel = ("Next", ' rel="next"') if i + 1 < len(self.pages) else ("Back to the beginning", "")
        two = " is-two" if two else ""
        return (f'<nav class="pager ground-{face}" data-face="{face}" data-ff="waterline" aria-label="Previous and next page">{back}'
                f'<a class="next{two}" href="{rel_url(url, to["url"])}"{rel}><span class="pager-label">{says}</span> '
                f'<span class="pager-title" style="{style}">{esc(to["title"])}</span></a></nav>')

    # ------------------------------------------------------------ pages

    def canonical(self, page):
        url = page["url"]
        return self.origin + (url[:-len("index.html")] if url == "index.html" or url.endswith("/index.html") else url)

    def render_markdown(self, page, text=None, source=None):
        r = Renderer(self.resolver(page, source), highlight)
        return r.render(text if text is not None else front_matter(read(page["source"]))[1]), r.headings

    def demonstrate(self, page, body):
        """Put the page's live demonstration in its place."""
        after, kind = DEMONSTRATIONS.get(page["source"], (None, None))
        if not kind:
            return body
        root = "../" * page["url"].count("/")
        demo = live.characters(read) if kind == "characters" else live.bench(read, root, self.kit, self.kit_source)
        demo = f'<div class="wide">{demo}</div>'
        if after is None:
            at = body.index("<h2 ")
        else:
            head = re.search(rf'<h2 id="{after}">', body)
            if not head:
                self.errors.append(f"{page['source']}: no section '{after}' for its demonstration (site/build.py)")
                return body
            at = body.index("</pre>", head.end()) + len("</pre>")
        return body[:at] + demo + body[at:]

    def kit_source(self, file):
        return f"{self.repo}/blob/{self.branch}/{live.KIT}/{file}"

    def doc_main(self, i, body):
        page = self.pages[i]
        section, section_pages = next((s, pages) for s, pages in self.sections if any(p["url"] == page["url"] for p in pages))
        h1 = re.match(r'\s*<h1 id="[^"]*">(?:<a class="anchor"[^>]*>#</a>)?(.*?)</h1>\s*', body, re.S)
        title = h1.group(1) if h1 else esc(page["title"])
        rest = body[h1.end():] if h1 else body
        lead = ""
        m = re.match(r"<p>(.*?)</p>\s*", rest, re.S)
        if m and not re.fullmatch(r"\s*(<a [^>]*>)?\s*<img[^>]*>\s*(</a>)?\s*", m.group(1)):        # a picture is no introduction
            lead, rest = f'<p class="lead">{m.group(1)}</p>', rest[m.end():]
        source = f'{self.repo}/blob/{self.branch}/{page["source"]}'
        origin = ""
        if page["layout"] == "source":
            front = front_matter(read(page["source"]))[0]
            if front:
                rest = (f'<pre data-lang="front matter"><code class="language-yaml">{highlight(front, "yaml")}</code></pre>' + rest)
            lines = read(page["source"]).count("\n")
            origin = f'<p class="origin"><a href="{source}" rel="noopener">{esc(page["source"])}</a>, {lines:,} lines, as it ships</p>'
        parts = self.parts(page, rest)
        contents = (f'<nav class="contents" aria-label="On this page"><ol class="toc{" is-long" if len(parts) > 12 else ""}">{self.toc(parts)}</ol></nav>') if parts else ""
        # The page's own edge, cut like the thumb index of a dictionary: for three to twelve chapters, which is what the part is made for.
        edge = (f'<nav class="edge" data-ff="thumb-index" data-ff-opts=\'{{"from":1100}}\' aria-label="The page\'s edge">' + "".join(f'<a href="#{a}">{esc(t)}</a>' for a, t, _ in parts) + "</nav>") if 3 <= len(parts) <= 12 else ""
        root, face = "../" * page["url"].count("/"), section["ground"]
        plane = live.plane(read, ROOT) if page["source"] == "docs/reference/kit.md" else ""
        stage, part, classes = self.heads.render(page, title, face, root, plane)
        label = self.label(page, part) if part else ""
        foot = (f'<footer class="doc-foot"><p class="meta"><a href="{self.repo}/edit/{self.branch}/{page["source"]}" rel="noopener">Edit this page on GitHub</a> <a href="{root}index.html#credits">Whose pictures these are</a></p></footer>{self.pager(i)}')
        beside, body = ("", self.rooms(page, rest)) if page["source"] == "docs/README.md" else (self.beside(page), self.demonstrate(page, rest))
        return (f'<article class="doc" data-face="{face}"><header class="head ground-{face} {classes}" data-face="{face}">{stage}<div class="head-under"><div class="head-say">{lead}{origin}</div>{contents}{label}</div></header>'
                f'<div class="sheet">{beside}<div class="prose">{body}</div></div></article>{edge}{foot}')

    def label(self, page, part):
        """Which part of the kit stands over this page. A page is allowed to say what it is made of."""
        e = self.worlds.catalog[part]
        row = rel_url(page["url"], "docs/reference/kit.html") + f"#row-{part}"
        return (f'<aside class="head-label" aria-label="What heads this page"><p><b><a href="{row}">{part}</a></b>, a {e["kind"]} from the kit, heads this page. {esc(e["does"])}.</p>'
                f'<p><code>node kit.mjs add {part}</code></p></aside>')

    def render_page(self, i, page_template, chrome):
        page = self.pages[i]
        body, heads = self.render_markdown(page)
        body = self.name_rows(page, body)
        main = self.doc_main(i, body)
        title = f'{page["title"]} · Form & Force'
        first = re.search(r"<p>(.*?)</p>", body, re.S)
        desc = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", first.group(1)))).strip() if first else ""
        desc = desc if len(desc) <= 160 else desc[:157].rsplit(" ", 1)[0] + "…"
        root = "../" * page["url"].count("/")
        values = {
            "title": esc(title), "description": esc(desc or "Form & Force documentation"), "canonical": esc(self.canonical(page)),
            "og_image": esc(self.origin + "assets/social-preview.jpg"), "jsonld": "",
            "root": root, "layout": "home" if page["source"] == "docs/README.md" else page["layout"], "version": self.version, "repository": self.repo,
            "index": self.index(page), "main": main, "section": esc(page["section"]), "home": rel_url(page["url"], "index.html"),
            "docs": rel_url(page["url"], "docs/index.html"), "changelog": rel_url(page["url"], "docs/project/changelog.html"),
            "kit": root + self.kit, "gsap": root + GSAP, "face": FONT[self.face(page)], **chrome,
        }
        out = page_template
        for k, v in values.items():
            out = out.replace("{{" + k + "}}", v)
        self.index_page(page, body)
        return out

    def name_rows(self, page, body):
        """A row of a long table that is headed by a name in code can be linked to, and is found by the search under its name."""
        taken = set(re.findall(r'id="([^"]+)"', body))

        def name(m):
            anchor = "row-" + re.sub(r"[^a-z0-9]+", "-", html.unescape(m.group(1)).lower()).strip("-")
            if anchor in taken:
                return m.group(0)
            taken.add(anchor)
            cells = re.findall(r"<td[^>]*>(.*?)</td>", m.group(2), re.S)
            text = ". ".join(html.unescape(re.sub(r"<[^>]+>", "", c)).strip().rstrip(".") for c in cells)
            self.search.append({"p": page["title"], "g": page["section"], "s": html.unescape(m.group(1)), "u": f'{page["url"]}#{anchor}', "t": text[:320]})
            return f'<tr id="{anchor}"><td><code>{m.group(1)}</code></td>{m.group(2)}</tr>'

        def table(m):
            return re.sub(r"<tr><td><code>([^<]+)</code></td>(.*?)</tr>", name, m.group(0), flags=re.S) if m.group(0).count("<tr>") > LONG_TABLE else m.group(0)
        return re.sub(r"<table>.*?</table>", table, body, flags=re.S)

    def index_page(self, page, body):
        parts = re.split(r'<h([1-3]) id="([^"]+)">(.*?)</h\1>', body, flags=re.S)

        def clean(s):
            s = re.sub(r'<a class="anchor"[^>]*>#</a>', "", s)
            return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()
        intro = clean(parts[0])
        if intro:
            self.search.append({"p": page["title"], "g": page["section"], "s": page["title"], "u": page["url"], "t": intro[:600]})
        for k in range(1, len(parts), 4):
            level, anchor, heading, text = parts[k], parts[k + 1], parts[k + 2], parts[k + 3]
            heading = clean(heading)
            url = page["url"] if level == "1" else f'{page["url"]}#{anchor}'
            self.search.append({"p": page["title"], "g": page["section"], "s": heading, "u": url, "t": clean(text)[:600]})

    def landing(self, chrome):
        """The site's root: the landing page, from site/theme/landing.html and site/landing.py."""
        page = {"url": "index.html", "source": "README.md"}

        def inline(text, source):
            return Renderer(self.resolver(page, source), highlight).inline(text)
        page_ = Landing(self, read, inline)
        main = page_.render(INSTALL)
        self.worlds.assets(main)        # every picture is known from here on, so that each can be credited
        main = main.replace("{{credits}}", self.worlds.credits())
        desc = ("Form & Force is an open-source Agent Skill and Claude Code plugin for websites people remember: the best screens to look at, "
                "real pictures and 3D, a small kit, and sight of the page while it is built.")
        jsonld = json.dumps({
            "@context": "https://schema.org", "@type": "SoftwareSourceCode", "name": "Form & Force",
            "description": desc, "url": self.origin, "codeRepository": self.repo, "version": self.version,
            "license": "https://opensource.org/license/mit", "isAccessibleForFree": True,
        }, ensure_ascii=False)
        values = {
            "opening": page_.opening(), "main": main, "end": page_.end(),      # first: the slots in them are filled by what follows
            "title": "Form &amp; Force: art direction and frontend craft for coding agents",
            "description": esc(desc), "canonical": esc(self.origin), "og_image": esc(self.origin + "assets/social-preview.jpg"),
            "jsonld": f'<script type="application/ld+json">{jsonld}</script>', "repository": self.repo,
            "version": esc(self.version), "section": "", "home": "./", "root": "", "docs": "docs/index.html",
            "changelog": "docs/project/changelog.html", "kit": self.kit, "gsap": GSAP, **chrome,
        }
        out = template("landing.html")
        for k, v in values.items():
            out = out.replace("{{" + k + "}}", v)
        return out

    def redirects(self):
        """Every address the documentation used before it moved under docs/: a page that sends the reader on."""
        out = {}
        for p in self.pages:
            old = p["url"][len("docs/"):]
            if old == "index.html":
                continue        # the old documentation home is the landing page, which links to the new one
            to = rel_url(old, p["url"])
            out[old] = (f'<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
                        f'<title>{esc(p["title"])} has moved · Form &amp; Force</title>\n<meta name="robots" content="noindex">\n'
                        f'<link rel="canonical" href="{esc(self.canonical(p))}">\n<meta http-equiv="refresh" content="0; url={esc(to)}">\n'
                        f'<script>location.replace({json.dumps(to)} + location.hash)</script>\n</head>\n<body>\n'
                        f'<h1>{esc(p["title"])} has moved</h1>\n<p>The documentation now lives under docs/. '
                        f'<a href="{esc(to)}">Continue to {esc(p["title"])}</a>.</p>\n</body>\n</html>\n')
        return out

    # ------------------------------------------------------------ build

    def chrome(self):
        logo = read("brand/identity/lockup/form-and-force-compact-currentcolor.svg").strip()
        logo = re.sub(r"<title>.*?</title>", "", logo).replace('role="img" aria-label="Form &amp; Force"', 'aria-hidden="true"')
        _, _, vw, vh = (float(v) for v in re.search(r'viewBox="([^"]+)"', logo).group(1).split())
        logo = logo.replace("<svg ", f'<svg width="{round(22 * vw / vh, 1)}" height="22" ', 1)
        mark = read("brand/identity/mark/form-and-force-mark-currentcolor.svg").strip()
        mark = re.sub(r"<title>.*?</title>", "", mark).replace('role="img" aria-label="Form &amp; Force"', 'aria-hidden="true"')
        mark = mark.replace("<svg ", '<svg width="24" height="20" ', 1)
        return {"logo": logo, "mark": mark}

    def build(self, out):
        self.check_sources()
        if self.errors:
            return
        page_template = template("page.html")
        chrome = self.chrome()
        # First pass: every title and every page's headings, so the rail can list sections and later pages.
        for p in self.pages:
            if "title" not in p:
                m = re.search(r"^#\s+(.+?)\s*$", read(p["source"]), re.M)
                p["title"] = re.sub(r"[`*_]", "", m.group(1)) if m else p["url"]
        for p in self.pages:
            r = Renderer(lambda url, image: url)
            r.render(front_matter(read(p["source"]))[1])
            self.headings[p["url"]] = r.headings
        for i, page in enumerate(self.pages):
            write(out, page["url"], self.render_page(i, page_template, chrome))
        landing = self.landing(chrome)
        write(out, "index.html", landing)
        for old, text in self.redirects().items():
            write(out, old, text)
        css = read("site/theme/site.css").replace("/* TOKENS */", tokens_css()).replace("/* FACES */", self.worlds.faces())
        write(out, "assets/site.css", css)
        write(out, "assets/landing.css", read("site/theme/landing.css"))
        write(out, "assets/heads.css", read("site/theme/heads.css"))
        write(out, "assets/worlds.css", self.worlds.stylesheet())
        write(out, "assets/worlds.js", self.worlds.scripts())
        for name in SCRIPTS:
            if name != "worlds.js":
                write(out, f"assets/{name}", read(f"site/theme/{name}"))
        live.copy_kit(ROOT, out, GSAP)
        for name in os.listdir(os.path.join(ROOT, "site/vendor/gsap")):
            self.files[GSAP + name] = f"site/vendor/gsap/{name}"
        for name in re.findall(r"url\(pictures/([\w-]+\.webp)\)", read("site/theme/heads.css")):
            self.worlds.picture(name)
        borrowed = self.worlds.assets(landing)
        self.errors += self.worlds.errors
        write(out, "assets/search-index.json", json.dumps(self.search, ensure_ascii=False, separators=(",", ":")))
        for src, dst in [*ASSETS.items(), *borrowed.items(), *((s, d) for d, s in self.files.items())]:
            target = os.path.join(out, dst)
            os.makedirs(os.path.dirname(target), exist_ok=True)
            shutil.copyfile(os.path.join(ROOT, src), target)
        write(out, "404.html", self.not_found(page_template, chrome))
        write(out, "sitemap.xml", self.sitemap())
        write(out, ".nojekyll", "")
        write(out, MARKER, "built by site/build.py\n")
        self.fingerprint(out)
        self.check_output(out)

    def fingerprint(self, out):
        """Version every local reference to a file under assets/ or files/ by that file's hash.

        GitHub Pages lets a browser keep each file for ten minutes under the same
        name, so after a deploy new pages could otherwise run on the stylesheet or
        script cached from the deploy before. The files are hashed leaves first:
        images, fonts and data, then the stylesheets and script that refer to
        them, then the pages. A file that does not change keeps its address and
        its place in the cache.
        """
        hashes = {}
        for folder in ("assets", "files"):
            for dirpath, _, names in os.walk(os.path.join(out, folder)):
                for n in names:
                    rel = os.path.relpath(os.path.join(dirpath, n), out).replace(os.sep, "/")
                    if not rel.endswith((".css", ".js")) or rel.startswith("assets/kit-"):        # the kit's own are never rewritten
                        hashes[rel] = digest(os.path.join(out, rel))
        for css in (f"assets/{name}" for name in THEME):
            def versioned(m, css=css):
                target = posixpath.normpath(posixpath.join(posixpath.dirname(css), m.group(2)))
                return f"url({m.group(1)}{m.group(2)}?v={hashes[target]}{m.group(1)})" if target in hashes else m.group(0)
            text = re.sub(r"url\(([\"']?)([^\"')?#]+)\1\)", versioned, read_out(out, css))
            write(out, css, text)
            hashes[css] = digest(os.path.join(out, css))
        script = read_out(out, "assets/site.js")
        index = "assets/search-index.json`"
        if script.count(index) != 1:
            self.errors.append(f"site/theme/site.js: expected one fetch of {index[:-1]}, found {script.count(index)}")
        write(out, "assets/site.js", script.replace(index, f"assets/search-index.json?v={hashes['assets/search-index.json']}`"))
        for name in SCRIPTS:
            hashes[f"assets/{name}"] = digest(os.path.join(out, f"assets/{name}"))
        base = re.escape(self.nav.get("base", "/"))
        ref = re.compile(r'((?:href|src|srcset)=")((?:\.\./)*|' + base + r')((?:assets|files)/[^"?#\s]+)"')
        for dirpath, _, names in os.walk(out):
            for n in names:
                if n.endswith(".html") and not os.path.relpath(dirpath, out).startswith("assets"):
                    rel = os.path.relpath(os.path.join(dirpath, n), out)
                    text = read_out(out, rel)
                    new = ref.sub(lambda m: f'{m.group(1)}{m.group(2)}{m.group(3)}?v={hashes[m.group(3)]}"'
                                  if m.group(3) in hashes else m.group(0), text)
                    if new != text:
                        write(out, rel, new)

    def not_found(self, page_template, chrome):
        base = self.nav.get("base", "/")
        page = {"url": "404.html", "section": "", "layout": "doc", "title": "Not found"}
        title = "Nothing here"
        main = (f'<article class="doc missing"><header class="head ground-picture" data-face="picture"><div class="head-stage"><div class="head-words"><h1 class="head-title" style="{fitted(title, "picture")[0]}">{title}</h1></div></div><div class="head-under"><div class="head-say"><p class="lead">There is no page at this address (404). It may have moved when the documentation was reorganised. '
                f'<button type="button" class="search-open as-link">Search every page</button>, or start from the <a href="{base}docs/index.html">documentation home</a>.</p>'
                f'</div></div></header></article>')
        index = self.index({"url": "404.html"}).replace('href="', f'href="{base}')
        values = {"title": "Not found · Form &amp; Force", "description": "This page does not exist.", "canonical": "",
                  "og_image": esc(self.origin + "assets/social-preview.jpg"), "jsonld": "", "root": base, "layout": "doc",
                  "version": self.version, "repository": self.repo, "index": index, "main": main, "section": "Not found",
                  "home": f"{base}index.html", "docs": f"{base}docs/index.html", "changelog": f"{base}docs/project/changelog.html", "kit": base + self.kit, "gsap": base + GSAP, "face": FONT["picture"], **chrome}
        out = page_template.replace('<link rel="canonical" href="{{canonical}}">\n', "")
        out = out.replace('<meta property="og:url" content="{{canonical}}">\n', "")
        for k, v in values.items():
            out = out.replace("{{" + k + "}}", v)
        return out

    def sitemap(self):
        urls = "".join(f"<url><loc>{esc(u)}</loc></url>" for u in [self.origin] + [self.canonical(p) for p in self.pages])
        return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n'

    # ------------------------------------------------------------ checks after building

    def check_output(self, out):
        ids, refs = {}, []
        for dirpath, _, names in os.walk(out):
            for n in names:
                if not n.endswith(".html") or n == "404.html":
                    continue
                path = os.path.relpath(os.path.join(dirpath, n), out).replace(os.sep, "/")
                if path.startswith("assets/"):
                    continue        # the kit's own pages, as they ship: played in a frame, not part of the documentation
                parser = Collector()
                with open(os.path.join(dirpath, n), encoding="utf-8") as fh:
                    parser.feed(fh.read())
                dupes = sorted({i for i in parser.ids if parser.ids.count(i) > 1})
                if dupes:
                    self.errors.append(f"{path}: duplicate id {', '.join(dupes[:5])}")
                if parser.h1 != 1:
                    self.errors.append(f"{path}: {parser.h1} h1 elements; a page has exactly one")
                ids[path] = set(parser.ids)
                refs += [(path, r) for r in parser.refs]
        for page, ref in refs:
            if re.match(r"[a-zA-Z][a-zA-Z0-9+.-]*:", ref) or ref.startswith("//"):
                continue    # external: checked on demand by tooling/check_external_links.py, never in a build
            path, _, frag = ref.partition("#")
            path = path.partition("?")[0]    # ?v= versions a file; the file itself must exist
            target = posixpath.normpath(posixpath.join(posixpath.dirname(page), urllib.parse.unquote(path))) if path else page
            if path.endswith("/") or target == ".":
                target = posixpath.normpath(posixpath.join(target, "index.html"))    # a folder serves its index.html
            if target.startswith(".."):
                self.errors.append(f"{page}: {ref} points outside the site")
                continue
            if not os.path.isfile(os.path.join(out, target)):
                self.errors.append(f"{page}: {ref} does not exist in the site")
            elif frag and target.endswith(".html") and urllib.parse.unquote(frag) not in ids.get(target, set()):
                self.errors.append(f"{page}: {ref}: no element with id '{frag}' in {target}")


class Collector(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids, self.refs, self.h1 = [], [], 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "h1":
            self.h1 += 1
        if a.get("id"):
            self.ids.append(a["id"])
        for key in ("href", "src"):
            if a.get(key) is not None:
                self.refs.append(a[key])
        if a.get("srcset"):
            self.refs.append(a["srcset"].split()[0])


def template(name):
    """A page's template with the pieces every page shares (site/theme/shell.html) put in their places."""
    pieces = re.split(r"<!-- (@\w+) -->\n", read("site/theme/shell.html"))
    out = read(f"site/theme/{name}")
    for key, piece in zip(pieces[1::2], pieces[2::2]):
        out = out.replace("{{" + key + "}}\n", piece)
    return out


def digest(path):
    with open(path, "rb") as fh:
        return hashlib.sha256(fh.read()).hexdigest()[:10]


def read_out(out, rel):
    with open(os.path.join(out, rel), encoding="utf-8") as fh:
        return fh.read()


def write(out, rel, text):
    path = os.path.join(out, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(text)


def prepare(out):
    """Empty the output directory, but only one this script made or an empty one."""
    if os.path.isdir(out) and os.listdir(out):
        if not os.path.isfile(os.path.join(out, MARKER)):
            raise SystemExit(f"error: {out} is not empty and was not made by site/build.py; choose another --out")
        shutil.rmtree(out)
    os.makedirs(out, exist_ok=True)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--out", default=os.path.join(ROOT, "dist", "site"))
    ap.add_argument("--check", action="store_true", help="build into a temporary directory and report problems only")
    ap.add_argument("--serve", nargs="?", const=8000, type=int, metavar="PORT", help="serve the built site")
    args = ap.parse_args(argv)
    site = Site()
    with tempfile.TemporaryDirectory() as tmp:
        out = tmp if args.check else os.path.abspath(args.out)
        if not args.check:
            prepare(out)
        site.build(out)
        pages = len(site.pages)
        print(f"site/build: {pages} pages, {len(site.search)} search entries, {len(site.files)} images"
              + ("" if args.check else f" -> {os.path.relpath(out, ROOT) if out.startswith(ROOT) else out}"))
    for e in site.errors:
        print(f"  ERROR {e}")
    print("  RESULT:", "FAIL" if site.errors else "PASS")
    if site.errors:
        return 1
    if args.serve:
        import functools
        import http.server
        handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=out)
        print(f"Serving {out} at http://localhost:{args.serve}/ (Ctrl+C to stop)")
        with http.server.ThreadingHTTPServer(("127.0.0.1", args.serve), handler) as server:
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass
    return 0


if __name__ == "__main__":
    sys.exit(main())
