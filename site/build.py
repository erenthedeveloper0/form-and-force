#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Build the Form & Force documentation site from the repository's Markdown.

Every page is a Markdown file that is also read on GitHub: docs/, the skill's
own SKILL.md, references and templates, the brand guidelines, the research and
the project documents. site/nav.json orders them, and they are published under
docs/. Links between Markdown files become links between pages; links to other
repository files go to GitHub. The site's root is a landing page, built by
site/landing.py from the same sources. Every address the documentation had
before it moved under docs/ answers with a redirect. The theme's colours and
fonts come from brand/. Standard library only.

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
    "brand/graphics/form-and-force-fold-dark.webp": "assets/fold-dark.webp",
    "brand/graphics/form-and-force-fold-drift.webp": "assets/fold-drift.webp",
}
COMPARISON = "evals/side-by-side/results.json"   # each pair it lists is shown on the landing page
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
    """Custom properties for both themes, from brand/source/tokens.json."""
    tokens = json.loads(read("brand/source/tokens.json"))
    pal = {k: v["value"] for k, v in tokens["palette"].items()}

    def block(theme):
        return "".join(f"--{k}:{v};" for k, v in tokens["theme"][theme].items())
    # A crest runs from its colour in shadow to its brightest point: violet, lavender, glint on dark; silver,
    # violet, ultramarine on light. --string colours strings in code.
    dark = f"--crest-a:{pal['violet']};--crest-b:{pal['lavender']};--crest-c:{pal['glint']};--string:{pal['lavender']};"
    light = f"--crest-a:{pal['silver']};--crest-b:{pal['violet']};--crest-c:{pal['ultramarine']};--string:{pal['slate']};"
    palette = "".join(f"--{k}:{v};" for k, v in pal.items())
    return (f":root{{{palette}}}\n"
            f":root{{color-scheme:light;{block('light')}{light}}}\n"
            f"@media (prefers-color-scheme: dark){{:root:not([data-theme=\"light\"]){{color-scheme:dark;{block('dark')}{dark}}}}}\n"
            f":root[data-theme=\"dark\"]{{color-scheme:dark;{block('dark')}{dark}}}\n"
            f":root[data-theme=\"light\"]{{color-scheme:light;{block('light')}{light}}}\n")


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

    # ------------------------------------------------------------ the rail: navigation, with the current page's sections

    def rail(self, current):
        out = []
        for s, pages in self.sections:
            here = any(p["url"] == current["url"] for p in pages)
            is_open = "" if s.get("collapsed") and not here else " open"
            items = []
            for p in pages:
                href = rel_url(current["url"], p["url"])
                cls = ' class="file"' if p["layout"] == "source" else ""
                if p["url"] == current["url"]:
                    items.append(f'<li class="current"><a href="{href}" aria-current="page"{cls}>{esc(p["title"])}</a>{self.toc(current)}</li>')
                else:
                    items.append(f'<li><a href="{href}"{cls}>{esc(p["title"])}</a></li>')
            note = f'<p class="section-note">{esc(s["description"])}</p>' if s.get("description") else ""
            out.append(f'<details{is_open}><summary>{esc(s["title"])}</summary>{note}<ul>{"".join(items)}</ul></details>')
        return "".join(out)

    def toc(self, page):
        heads = self.headings.get(page["url"], [])
        rows = [h for h in heads if h[0] == 2]
        if len(rows) < 2:
            rows = [h for h in heads if h[0] in (2, 3)]
        if len(rows) < 2:
            return ""
        # Heading text arrives as rendered HTML: strip the tags and entities before escaping it once.
        items = "".join(f'<li><a href="#{a}">{esc(html.unescape(re.sub(r"<[^>]+>", "", t)))}</a></li>' for _, a, t in rows)
        return f'<ol class="toc" aria-label="On this page">{items}</ol>'

    def pager(self, i):
        out = []
        if i > 0:
            p = self.pages[i - 1]
            out.append(f'<a class="prev" href="{rel_url(self.pages[i]["url"], p["url"])}" rel="prev"><span class="pager-label">Previous</span>'
                       f'<span class="pager-title">{esc(p["title"])}</span></a>')
        if i + 1 < len(self.pages):
            p = self.pages[i + 1]
            out.append(f'<a class="next" href="{rel_url(self.pages[i]["url"], p["url"])}" rel="next"><span class="pager-label">Next</span>'
                       f'<span class="pager-title">{esc(p["title"])}</span></a>')
        return f'<nav class="pager" aria-label="Previous and next page">{"".join(out)}</nav>'

    # ------------------------------------------------------------ pages

    def canonical(self, page):
        url = page["url"]
        return self.origin + (url[:-len("index.html")] if url == "index.html" or url.endswith("/index.html") else url)

    def render_markdown(self, page, text=None, source=None):
        r = Renderer(self.resolver(page, source), highlight)
        return r.render(text if text is not None else front_matter(read(page["source"]))[1]), r.headings

    def doc_main(self, i, body):
        page = self.pages[i]
        section_pages = next(pages for _, pages in self.sections if any(p["url"] == page["url"] for p in pages))
        pos = next(k for k, p in enumerate(section_pages) if p["url"] == page["url"]) + 1
        h1 = re.match(r'\s*<h1 id="[^"]*">(?:<a class="anchor"[^>]*>#</a>)?(.*?)</h1>\s*', body, re.S)
        title = h1.group(1) if h1 else esc(page["title"])
        rest = body[h1.end():] if h1 else body
        lead = ""
        m = re.match(r"<p>(.*?)</p>\s*", rest, re.S)
        if m:
            lead, rest = f'<p class="lead">{m.group(1)}</p>', rest[m.end():]
        if page["layout"] == "source":
            front = front_matter(read(page["source"]))[0]
            if front:
                rest = (f'<pre data-lang="front matter"><code class="language-yaml">{highlight(front, "yaml")}</code></pre>' + rest)
            lines = read(page["source"]).count("\n")
            kicker = (f'<p class="kicker"><span class="kicker-section">{esc(page["section"])}</span>'
                      f'<span>What the agent reads, rendered as it ships</span></p>'
                      f'<p class="source-path"><a href="{self.repo}/blob/{self.branch}/{page["source"]}" rel="noopener">{esc(page["source"])}</a>'
                      f'<span>{lines:,} lines</span></p>')
        else:
            kicker = (f'<p class="kicker"><span class="kicker-section">{esc(page["section"])}</span>'
                      f'<span>{pos} of {len(section_pages)}</span></p>')
        foot = (f'<footer class="doc-foot">{self.pager(i)}<div class="meta">'
                f'<a href="{self.repo}/edit/{self.branch}/{page["source"]}" rel="noopener">Edit this page on GitHub</a>'
                f'<span class="meta-source">{esc(page["source"])}</span>'
                f'<span>Form &amp; Force {esc(self.version)} · MIT License</span></div></footer>')
        return (f'<article class="doc"><header class="doc-head">{kicker}<h1>{title}</h1>{lead}</header>'
                f'<div class="prose">{rest}</div></article>{foot}')

    def render_page(self, i, template, chrome):
        page = self.pages[i]
        body, heads = self.render_markdown(page)
        main = self.doc_main(i, body)
        title = f'{page["title"]} · Form & Force'
        first = re.search(r"<p>(.*?)</p>", body, re.S)
        desc = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", first.group(1)))).strip() if first else ""
        desc = desc if len(desc) <= 160 else desc[:157].rsplit(" ", 1)[0] + "…"
        root = "../" * page["url"].count("/")
        values = {
            "title": esc(title), "description": esc(desc or "Form & Force documentation"), "canonical": esc(self.canonical(page)),
            "og_image": esc(self.origin + "assets/social-preview.jpg"), "jsonld": "",
            "root": root, "layout": page["layout"], "version": self.version, "repository": self.repo,
            "rail": self.rail(page), "main": main, "section": esc(page["section"]), "home": rel_url(page["url"], "index.html"),
            "changelog": rel_url(page["url"], "docs/project/changelog.html"), **chrome,
        }
        out = template
        for k, v in values.items():
            out = out.replace("{{" + k + "}}", v)
        self.index_page(page, body)
        return out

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
        main = Landing(self, read, inline).render(INSTALL)
        desc = ("Form & Force is an open-source Agent Skill and Claude Code plugin for websites people remember: the best screens to look at, "
                "real pictures and 3D, a small kit, and sight of the page while it is built.")
        jsonld = json.dumps({
            "@context": "https://schema.org", "@type": "SoftwareSourceCode", "name": "Form & Force",
            "description": desc, "url": self.origin, "codeRepository": self.repo, "version": self.version,
            "license": "https://opensource.org/license/mit", "isAccessibleForFree": True,
        }, ensure_ascii=False)
        lockup = re.sub(r"<title>.*?</title>", "", read("brand/identity/lockup/form-and-force-horizontal-currentcolor.svg").strip())
        values = {
            "title": "Form &amp; Force: art direction and frontend craft for coding agents",
            "description": esc(desc), "canonical": esc(self.origin), "og_image": esc(self.origin + "assets/social-preview.jpg"),
            "jsonld": f'<script type="application/ld+json">{jsonld}</script>', "repository": self.repo,
            "version": esc(self.version), "main": main, "logo": chrome["logo"], "lockup": lockup,
        }
        out = read("site/theme/landing.html")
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
        template = read("site/theme/page.html")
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
            write(out, page["url"], self.render_page(i, template, chrome))
        write(out, "index.html", self.landing(chrome))
        for old, text in self.redirects().items():
            write(out, old, text)
        css = read("site/theme/site.css").replace("/* TOKENS */", tokens_css())
        write(out, "assets/site.css", css)
        write(out, "assets/landing.css", read("site/theme/landing.css"))
        write(out, "assets/site.js", read("site/theme/site.js"))
        write(out, "assets/search-index.json", json.dumps(self.search, ensure_ascii=False, separators=(",", ":")))
        # A picture may be needed twice: by the landing page, and by the documentation page that shows it.
        pairs = [(f"evals/side-by-side/pictures/{b['id']}-{arm}.webp", f"assets/compare/{b['id']}-{arm}.webp")
                 for b in json.loads(read(COMPARISON))["briefs"] for arm in ("alone", "with")]
        for src, dst in [*ASSETS.items(), *pairs, *((s, d) for d, s in self.files.items())]:
            target = os.path.join(out, dst)
            os.makedirs(os.path.dirname(target), exist_ok=True)
            shutil.copyfile(os.path.join(ROOT, src), target)
        write(out, "404.html", self.not_found(template, chrome))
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
                    if not rel.endswith((".css", ".js")):
                        hashes[rel] = digest(os.path.join(out, rel))
        for css in ("assets/site.css", "assets/landing.css"):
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
        hashes["assets/site.js"] = digest(os.path.join(out, "assets/site.js"))
        base = re.escape(self.nav.get("base", "/"))
        ref = re.compile(r'((?:href|src|srcset)=")((?:\.\./)*|' + base + r')((?:assets|files)/[^"?#\s]+)"')
        for dirpath, _, names in os.walk(out):
            for n in names:
                if n.endswith(".html"):
                    rel = os.path.relpath(os.path.join(dirpath, n), out)
                    text = read_out(out, rel)
                    new = ref.sub(lambda m: f'{m.group(1)}{m.group(2)}{m.group(3)}?v={hashes[m.group(3)]}"'
                                  if m.group(3) in hashes else m.group(0), text)
                    if new != text:
                        write(out, rel, new)

    def not_found(self, template, chrome):
        base = self.nav.get("base", "/")
        page = {"url": "404.html", "section": "", "layout": "doc", "title": "Not found"}
        main = (f'<article class="doc missing"><header class="doc-head"><p class="kicker"><span class="kicker-section">404</span></p>'
                f'<h1>There is no page at this address.</h1><p class="lead">It may have moved when the documentation was reorganised. '
                f'Search every page, or start from the <a href="{base}docs/index.html">documentation home</a>.</p></header>'
                f'<p><button type="button" class="search-open lit-link">Search the documentation</button></p></article>')
        rail = self.rail({"url": "404.html"}).replace('href="', f'href="{base}')
        values = {"title": "Not found · Form &amp; Force", "description": "This page does not exist.", "canonical": "",
                  "og_image": esc(self.origin + "assets/social-preview.jpg"), "jsonld": "", "root": base, "layout": "doc missing",
                  "version": self.version, "repository": self.repo, "rail": rail, "main": main, "section": "Not found",
                  "home": f"{base}index.html", "changelog": f"{base}docs/project/changelog.html", **chrome}
        out = template.replace('<link rel="canonical" href="{{canonical}}">\n', "")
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
