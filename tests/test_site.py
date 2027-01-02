# SPDX-License-Identifier: MIT
"""The documentation site: its Markdown renderer, and a full build with link checks.

Free and offline. The build runs into a temporary directory; nothing under the
repository is written.
"""
import hashlib
import json
import os
import re
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

from support import ROOT, copy_repo, run

sys.path.insert(0, os.path.join(ROOT, "site"))
from markdown import Renderer, slugify  # noqa: E402


def render(md, resolve=lambda url, image: url):
    r = Renderer(resolve)
    return r.render(md), r.headings


class Markdown(unittest.TestCase):
    def test_headings_get_github_anchors(self):
        html, heads = render("# Title\n\n## 2. Read the subject\n\n## Run `scripts/evals.py`\n\n## Repeat\n\n## Repeat\n")
        self.assertIn('id="2-read-the-subject"', html)
        self.assertIn('id="run-scriptsevalspy"', html)
        self.assertEqual([h[1] for h in heads][-2:], ["repeat", "repeat-1"])

    def test_slugs_match_the_validator(self):
        sys.path.insert(0, os.path.join(ROOT, "tooling"))
        import validate_repository as vr
        for heading in ("1. Conformance target", "Tier B: optional paid model evaluations", "The dealer's history",
                        "Kinetic typography", "Colour, material & imagery"):
            self.assertEqual(slugify(heading, {}), vr.github_slug(heading), heading)

    def test_inline_formatting(self):
        html, _ = render("A **b**, *c*, `d|e`, ~~f~~, snake_case_word, 2 * 3, [g](h.md \"t\") and <https://x.org>.\n")
        for part in ("<strong>b</strong>", "<em>c</em>", "<code>d|e</code>", "<del>f</del>", "snake_case_word",
                     "2 * 3", '<a href="h.md" title="t">g</a>', '<a href="https://x.org" rel="noopener">'):
            self.assertIn(part, html)

    def test_code_is_escaped_and_never_formatted(self):
        html, _ = render("```html\n<a href=\"#\">**x**</a>\n```\n")
        self.assertIn("&lt;a href=&quot;#&quot;&gt;**x**&lt;/a&gt;", html)
        self.assertNotIn("<strong>", html)

    def test_tables_with_alignment_and_escaped_pipes(self):
        html, _ = render("| A | B |\n|---|:-:|\n| `x \\| y` | b |\n")
        self.assertIn("<table>", html)
        self.assertIn('<th style="text-align:center">B</th>', html)
        self.assertIn("<code>x | y</code>", html)

    def test_nested_and_task_lists(self):
        html, _ = render("- one\n  - two\n- [x] done\n- [ ] open\n\n3. c\n4. d\n")
        self.assertIn("<ul><li>one<ul><li>two</li></ul></li>", html)
        self.assertIn('<input type="checkbox" disabled checked> done', html)
        self.assertIn('<ol start="3">', html)

    def test_alerts_and_quotes(self):
        html, _ = render("> [!NOTE]\n> Read this.\n\n> A quote.\n")
        self.assertIn('<aside class="alert alert-note">', html)
        self.assertIn("<blockquote><p>A quote.</p></blockquote>", html)

    def test_every_link_goes_through_the_resolver(self):
        seen = []
        render("[a](x.md#y) ![b](c.png)\n<picture><source srcset=\"d.webp\"><img src=\"e.webp\" alt=\"\"></picture>\n",
               lambda url, image: seen.append((url, image)) or url)
        self.assertEqual(seen, [("x.md#y", False), ("c.png", True), ("d.webp", True), ("e.webp", True)])


class Build(unittest.TestCase):
    def test_the_site_builds_and_every_link_resolves(self):
        with tempfile.TemporaryDirectory() as out:
            result = run([sys.executable, os.path.join(ROOT, "site", "build.py"), "--out", out])
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
            self.assertIn("RESULT: PASS", result.stdout)
            nav = json.loads(Path(ROOT, "site", "nav.json").read_text(encoding="utf-8"))
            for section in nav["sections"]:
                for page in section["pages"]:
                    self.assertTrue(Path(out, page["url"]).is_file(), page["url"])
            index = json.loads(Path(out, "assets", "search-index.json").read_text(encoding="utf-8"))
            self.assertTrue(any(r["s"] == "Pricing tables" for r in index), "atlas entries must be searchable")
            # Everything in the kit is found under its name, and the address leads to its own row.
            kit_page = Path(out, "docs", "reference", "kit.html").read_text(encoding="utf-8")
            catalogue = json.loads(Path(ROOT, "skills", "form-and-force", "scripts", "catalog.json").read_text(encoding="utf-8"))["entries"]
            found = {r["s"]: r["u"] for r in index if r["u"].startswith("docs/reference/kit.html#row-")}
            for entry in catalogue:
                self.assertIn(entry["id"], found)
                self.assertIn(f'id="{found[entry["id"]].split("#")[1]}"', kit_page)
            for page in Path(out).rglob("*.html"):
                self.assertNotIn("<p>&lt;!--", page.read_text(encoding="utf-8"), f"{page.name} prints a comment meant for editors")
            css = Path(out, "assets", "site.css").read_text(encoding="utf-8")
            self.assertNotIn("/* TOKENS */", css)
            self.assertIn("--accent:", css)
            for page in [Path(out, "index.html"), Path(out, "docs", "index.html"), Path(out, "404.html")]:
                text = page.read_text(encoding="utf-8")
                self.assertNotIn("{{", text, f"an unfilled template slot in {page.name}")
                self.assertNotRegex(text, r'(href|src)="https?://(?!github\.com)[^"]*\.(css|js|woff2?)"', "the site loads nothing from other hosts")

    def test_the_landing_page_and_the_documentation_under_docs(self):
        with tempfile.TemporaryDirectory() as out:
            result = run([sys.executable, os.path.join(ROOT, "site", "build.py"), "--out", out])
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
            nav = json.loads(Path(ROOT, "site", "nav.json").read_text(encoding="utf-8"))
            origin = nav["site"]
            landing = Path(out, "index.html").read_text(encoding="utf-8")
            self.assertIn('href="docs/index.html"', landing, "the landing page leads to the documentation")
            self.assertIn(f'<link rel="canonical" href="{origin}">', landing)
            self.assertIn(f'<meta property="og:image" content="{origin}assets/social-preview.jpg">', landing)
            # The landing page says only what the repository says: every tool SKILL.md offers is listed, and every pair of the comparison shown.
            skill = Path(ROOT, "skills", "form-and-force", "SKILL.md").read_text(encoding="utf-8")
            scripts = set(re.findall(r"`([a-z_]+\.mjs)", skill.split("\n## What there is\n", 1)[1].split("| When the question is", 1)[0]))
            tools = {p.name for p in Path(ROOT, "skills", "form-and-force", "scripts").glob("*.mjs") if p.read_text(encoding="utf-8").startswith("#!")}
            self.assertEqual(scripts, tools - {"activate.mjs", "contact_sheet.mjs"}, "the hook's script and the sheet the others draw with are not offered")
            for brief in json.loads(Path(ROOT, "evals", "side-by-side", "results.json").read_text(encoding="utf-8"))["briefs"]:
                self.assertIn(brief["verdict"].split(".")[0], landing.replace("&#x27;", "'").replace("&quot;", '"'))
            for name in scripts:
                self.assertRegex(landing, rf"<code>[^<]*\b{re.escape(name)}\b")
            docs_home = Path(out, "docs", "index.html").read_text(encoding="utf-8")
            self.assertIn(f'<link rel="canonical" href="{origin}docs/">', docs_home)
            sitemap = Path(out, "sitemap.xml").read_text(encoding="utf-8")
            self.assertIn(f"<loc>{origin}</loc>", sitemap)
            self.assertIn(f"<loc>{origin}docs/guides/motion.html</loc>", sitemap)
            self.assertNotIn(f"<loc>{origin}guides/motion.html</loc>", sitemap, "a redirect is not a page")
            # Every address the documentation had before it moved under docs/ still answers, with a redirect.
            for section in nav["sections"]:
                for page in section["pages"]:
                    old = page["url"][len("docs/"):]
                    if old == "index.html":
                        continue
                    text = Path(out, old).read_text(encoding="utf-8")
                    target = os.path.relpath(page["url"], os.path.dirname(old) or ".").replace(os.sep, "/")
                    self.assertIn(f'content="0; url={target}"', text, old)
                    canonical = origin + re.sub(r"(^|/)index\.html$", r"\1", page["url"])
                    self.assertIn(f'<link rel="canonical" href="{canonical}">', text, old)

    def test_every_asset_reference_carries_its_files_hash(self):
        # GitHub Pages lets browsers keep a file for ten minutes under one name. Without a version in
        # each address, a deploy can pair new pages with the old stylesheet: no colours and no type.
        # Each reference must name the hash of the file it gets.
        with tempfile.TemporaryDirectory() as out:
            result = run([sys.executable, os.path.join(ROOT, "site", "build.py"), "--out", out])
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
            base = json.loads(Path(ROOT, "site", "nav.json").read_text(encoding="utf-8"))["base"]

            def check(origin, ref):
                path, _, version = ref.partition("?v=")
                target = (path[len(base):] if path.startswith(base)
                          else os.path.normpath(os.path.join(os.path.dirname(origin), path)).replace(os.sep, "/"))
                if not target.startswith(("assets/", "files/")):
                    return 0
                digest = hashlib.sha256(Path(out, target).read_bytes()).hexdigest()[:10]
                self.assertEqual(version, digest, f"{origin}: {ref} must carry ?v={digest}")
                return 1

            checked = 0
            for page in Path(out).rglob("*.html"):
                rel = page.relative_to(out).as_posix()
                if rel.startswith("assets/kit-"):
                    continue        # the kit's own pages, as they ship: their folder is named after what is in it
                for ref in re.findall(r'(?:href|src|srcset)="([^"#]+)', page.read_text(encoding="utf-8")):
                    if not re.match(r"[a-z][a-z0-9+.-]*:", ref):
                        checked += check(rel, ref)
            for css in ("assets/site.css", "assets/landing.css", "assets/worlds.css", "assets/heads.css"):
                for ref in re.findall(r"url\([\"']?([^\"')]+)", Path(out, css).read_text(encoding="utf-8")):
                    if not ref.startswith("data:"):
                        checked += check(css, ref)
            script = Path(out, "assets", "site.js").read_text(encoding="utf-8")
            index = re.search(r"\$\{root\}(assets/search-index\.json\?v=[0-9a-f]+)`", script)
            self.assertIsNotNone(index, "the search index is fetched by its versioned address")
            checked += check("index.html", index.group(1))
            self.assertGreater(checked, 400, "every page's stylesheet, script, icons and fonts were checked")

    def test_a_broken_link_or_an_unlisted_page_fails_the_build(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = copy_repo(tmp)
            page = Path(root, "docs", "quick-start.md")
            page.write_text(page.read_text(encoding="utf-8") + "\nSee [nowhere](no-such-page.md) and [x](how-it-works.md#no-such-anchor).\n", encoding="utf-8")
            Path(root, "docs", "orphan.md").write_text("# Orphan\n", encoding="utf-8")
            result = run([sys.executable, os.path.join(root, "site", "build.py"), "--check"])
            self.assertEqual(result.returncode, 1)
            self.assertIn("docs/orphan.md: not listed in site/nav.json", result.stdout)
            Path(root, "docs", "orphan.md").unlink()
            result = run([sys.executable, os.path.join(root, "site", "build.py"), "--check"])
            self.assertIn("no-such-page.md does not resolve", result.stdout)
            self.assertIn("no element with id 'no-such-anchor'", result.stdout)

    def test_the_builder_will_not_empty_a_directory_it_did_not_make(self):
        with tempfile.TemporaryDirectory() as out:
            Path(out, "keep.txt").write_text("someone's file", encoding="utf-8")
            result = run([sys.executable, os.path.join(ROOT, "site", "build.py"), "--out", out])
            self.assertNotEqual(result.returncode, 0)
            self.assertTrue(Path(out, "keep.txt").is_file())


def contrast(a, b):
    def luminance(c):
        parts = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
        r, g, b = (v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in parts)
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
    hi, lo = sorted((luminance(a), luminance(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


class Look(unittest.TestCase):
    """What the site's design promises: legible colours, and titles that fit in every face."""

    @classmethod
    def setUpClass(cls):
        cls.palette = json.loads(Path(ROOT, "site", "theme", "palette.json").read_text(encoding="utf-8"))
        cls.tokens = json.loads(Path(ROOT, "brand", "source", "tokens.json").read_text(encoding="utf-8"))

    def test_text_can_be_read_on_every_ground(self):
        nav = json.loads(Path(ROOT, "site", "nav.json").read_text(encoding="utf-8"))
        self.assertEqual([s["ground"] for s in nav["sections"]], list(self.palette["grounds"]), "every section has a face of its own")
        for name, c in self.palette["grounds"].items():
            for text in ("on", "soft"):
                self.assertGreaterEqual(contrast(c[text], c["ground"]), 4.5, f"{text} on {name}")
        for theme in ("light", "dark"):
            t = {**self.tokens["theme"][theme], **self.palette["theme"][theme]}
            for text in ("text", "muted", "accent"):
                self.assertGreaterEqual(contrast(t[text], t["canvas"]), 4.5, f"{text}, {theme}")
            self.assertGreaterEqual(contrast(t["key-on"], t["key"]), 4.5, f"buttons, {theme}")
        self.assertGreaterEqual(contrast(self.palette["grounds"]["brand"]["on"], self.palette["force"]), 4.5, "what is pressed")

    def test_titles_are_as_wide_as_the_page_and_never_wider(self):
        import form
        import heads
        nav = json.loads(Path(ROOT, "site", "nav.json").read_text(encoding="utf-8"))
        titles = []
        for section in nav["sections"]:
            for page in section["pages"]:
                m = re.search(r"^# (.+)$", Path(ROOT, page["source"]).read_text(encoding="utf-8"), re.M)
                if m:
                    titles.append((re.sub(r"[`*]", "", m.group(1)).partition(": ")[0], section["ground"]))
        self.assertGreater(len(titles), 60)
        for title, face in titles + [("Nothing here", "picture")]:
            style, _ = heads.fitted(title, face)
            wide, phone = (float(re.search(rf"--{name}:([\d.]+)", style).group(1)) for name in ("em", "em2"))
            if face == "brand":         # the variable face: pressed together or let out first, and then set in the size that fits
                axis, size = form.fit(title)
                em = sum(a + (b - a) * (axis - form.NARROW) / (form.WIDE - form.NARROW)
                         for a, b in (form.WIDTHS.get(c, form.WIDTHS["n"]) for c in title)) / 1000
                self.assertTrue(form.NARROW <= axis <= form.WIDE and size <= form.LARGEST, title)
                self.assertLessEqual(em, wide + 0.01, title)
                continue
            words = title.split()
            self.assertLessEqual(max(heads.em(w, face) for w in re.split(r"(?<=-)|\s", title)), phone, f"a word of {title} would break on a phone")
            self.assertLessEqual(phone, wide + 0.001, title)
            lines = [heads.em(" ".join(words[:k]), face) <= wide and heads.em(" ".join(words[k:]), face) <= wide for k in range(1, len(words) + 1)]
            self.assertTrue(any(lines), f"{title} needs more than two lines on a wide screen")

    @unittest.skipUnless(shutil.which("node"), "needs node")
    def test_the_eight_characters_are_what_the_tool_prints(self):
        shown = json.loads(Path(ROOT, "site", "theme", "characters.json").read_text(encoding="utf-8"))
        tool = os.path.join(ROOT, "skills", "form-and-force", "scripts", "motion_tokens.mjs")
        for action, values in shown.items():
            printed = json.loads(run(["node", tool, "--action", action, "--json"]).stdout)
            for key, value in values.items():
                got = {k: printed[key][k] for k in value} if isinstance(value, dict) else printed[key]
                self.assertEqual(got, value, f"{action}: {key}")


class Show(unittest.TestCase):
    """What stands on the site: every page headed by a part of the kit, the kit as it ships, and no picture without its source."""

    @classmethod
    def setUpClass(cls):
        cls.folder = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.folder.cleanup)
        cls.out = Path(cls.folder.name)
        result = run([sys.executable, os.path.join(ROOT, "site", "build.py"), "--out", str(cls.out)])
        assert result.returncode == 0, result.stdout + result.stderr
        cls.nav = json.loads(Path(ROOT, "site", "nav.json").read_text(encoding="utf-8"))
        cls.catalog = {e["id"]: e for e in json.loads(Path(ROOT, "skills", "form-and-force", "scripts", "catalog.json").read_text(encoding="utf-8"))["entries"]}
        cls.pages = {p["url"]: (cls.out / p["url"]).read_text(encoding="utf-8") for s in cls.nav["sections"] for p in s["pages"]}
        cls.landing = (cls.out / "index.html").read_text(encoding="utf-8")

    def test_every_page_is_headed_by_a_part_of_the_kit(self):
        import heads
        self.assertEqual(set(heads.HEADS), {url[len("docs/"):-len(".html")] for url in self.pages}, "one head for every page, and none left over")
        self.assertGreaterEqual(len({part for part, _, _ in heads.HEADS.values()}), 35, "different parts")
        for url, text in self.pages.items():
            part = heads.HEADS[url[len("docs/"):-len(".html")]][0]
            head = text.split('<div class="head-under">', 1)[0]
            self.assertIn(f'data-ff="{part}"', head, url)
            self.assertIn(f"node kit.mjs add {part}", text, f"{url} says what heads it")
            self.assertNotRegex(head.split("<header class=\"head", 1)[1], r"<<|\{[a-z]+\}", f"{url}: a slot of its head is not filled")

    def test_the_table_shows_everything_in_the_kit_and_plays_it_on_its_own_page(self):
        shown = dict(re.findall(r'data-play="([^"]+)" data-page="([^"]+)"', self.pages["docs/reference/kit.html"]))
        self.assertEqual(set(shown), set(self.catalog))
        kit = next(self.out.glob("assets/kit-*"))
        for part, page in shown.items():
            self.assertTrue((kit / page.partition("?")[0].partition("#")[0]).is_file(), f"{part}: {page}")

    def test_the_kit_is_the_one_people_install(self):
        kit = next(self.out.glob("assets/kit-*"))
        parts = [p for p in kit.rglob("*") if p.is_file()]
        self.assertGreater(len(parts), 100)
        for part in parts:
            source = Path(ROOT, "skills", "form-and-force", "assets", "kit", part.relative_to(kit))
            if part.suffix == ".html":      # a page gets two lines: where the site keeps GSAP, and that it is not to be indexed
                text = re.sub(r'<meta name="robots" content="noindex"><meta name="ff-gsap" content="[^"]*">', "", part.read_text(encoding="utf-8"), count=1)
                self.assertEqual(text, source.read_text(encoding="utf-8"), part.name)
            else:
                self.assertEqual(part.read_bytes(), source.read_bytes(), part.name)

    def test_nothing_is_loaded_from_another_host(self):
        # The kit's own pages do ask others for typefaces. They are played only after somebody has pressed the button that says so.
        for name, text in {**self.pages, "index.html": self.landing}.items():
            self.assertNotRegex(text, r'<(?:img|script|iframe|source|video)[^>]*\s(?:src|srcset)="(?:https?:)?//', name)
            self.assertNotRegex(text, r'<link rel="(?:stylesheet|preload|preconnect)"[^>]*href="(?:https?:)?//', name)
        for css in ("site.css", "landing.css", "worlds.css", "heads.css"):
            self.assertNotRegex((self.out / "assets" / css).read_text(encoding="utf-8"), r"url\([\"']?(?:https?:)?//", css)
        self.assertIn("Google Fonts", self.pages["docs/reference/kit.html"])
        self.assertNotIn("<iframe", self.pages["docs/reference/kit.html"])

    def test_every_picture_has_a_source_a_size_and_words(self):
        from worlds import BORROWED, OURS, PROOF
        kit = "skills/form-and-force/assets/kit/photographs"
        named = self.landing.split('id="credits"', 1)[1]
        for picture in sorted((self.out / "assets" / "pictures").iterdir()):
            name = picture.name
            place = next((p for p in (f"site/pictures/{name}", f"{kit}/{name}", BORROWED.get(name, ""), OURS.get(name, ""), f"{PROOF}/{name}") if p and Path(ROOT, p).is_file()), None)
            self.assertIsNotNone(place, name)
            if name in OURS or place.startswith(PROOF):
                continue
            record = json.loads(Path(ROOT, place).with_name("credits.json").read_text(encoding="utf-8"))
            if isinstance(record, dict) and any(r["file"] == Path(place).name for r in record.get("made_here", [])):
                continue
            rows = record["photographs"] if isinstance(record, dict) else record
            row = next(r for r in rows if r.get("file") == Path(place).name or any(Path(place).name == (f if isinstance(f, str) else f["file"]) for f in r.get("files", [])))
            page = row.get("page") or row.get("source") or row.get("landing")
            self.assertIn(page.replace("&", "&amp;"), named, f"{name} is not named on the landing page")
        for name, text in {**self.pages, "index.html": self.landing}.items():
            for img in re.findall(r"<img [^>]*assets/pictures/[^>]*>", text):
                self.assertRegex(img, r'\salt="', f"{name}: {img[:90]}")
                if name != "index.html":        # on the landing page every picture stands in a box of a given size
                    self.assertRegex(img, r'\swidth="\d+[\d.]*"', f"{name}: {img[:90]}")


class DocsSync(unittest.TestCase):
    def test_generated_tables_are_current(self):
        result = run([sys.executable, os.path.join(ROOT, "tooling", "sync_docs.py"), "--check"])
        self.assertEqual(result.returncode, 0, result.stdout)


if __name__ == "__main__":
    unittest.main()
