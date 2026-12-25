# SPDX-License-Identifier: MIT
"""The source scan: it names the habits of generated pages and the failures, leaves plain work alone, and says what it read."""
import json
import os
import shutil
import tempfile
import unittest
from pathlib import Path

from support import NODE, ROOT, node, require, write


class Temp(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="ff-scan-")
        self.addCleanup(shutil.rmtree, self.tmp, True)


@require(NODE, "node")
class ScanContext(Temp):
    def scan(self, *flags):
        out = node("slop_scan.mjs", self.tmp, "--json", *flags)
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)

    def ids(self, report):
        return {f["id"] for f in report["findings"]}

    def test_the_category_structure_is_found(self):
        write(self.tmp, "src/Hero.jsx", '<h1>Build faster. Ship smarter.</h1>\n<a href="/start">Get started</a> <a href="/tour">Watch demo</a>\n')
        write(self.tmp, "src/Features.jsx", "\n".join(f'<div><svg viewBox="0 0 1 1"></svg><h3>Feature {i}</h3><p>Words.</p></div>' for i in range(3)))
        write(self.tmp, "src/Preview.jsx", '<div className="mockup"></div>\n')
        write(self.tmp, "src/probe.js", "if (navigator.webdriver) document.body.dataset.calm = '1';\n")
        ids = self.ids(self.scan())
        for rule in ("fragment-headline", "stock-cta-pair", "icon-card-grid", "empty-demo", "checker-gaming"):
            self.assertIn(rule, ids)

    def test_specific_pages_raise_none_of_them(self):
        write(self.tmp, "src/Page.jsx", "\n".join([
            "<h1>Firing 14 reached cone 10 after 31 hours.</h1>",
            "<h2>Dr. Mbeki's notes.</h2>",
            '<a href="/order">Order the cone-10 set</a> <a href="/log">Read the firing log</a>',
            '<figure className="screenshot"><img src="/log.png" alt="The firing log at hour 31" /></figure>',
            "<p>The WebDriver specification is a W3C standard.</p>",
            "<ul><li><h3>Cone 6</h3><p>Midrange.</p></li><li><h3>Cone 10</h3><p>High fire.</p></li></ul>",
        ]))
        ids = self.ids(self.scan())
        for rule in ("fragment-headline", "stock-cta-pair", "icon-card-grid", "empty-demo", "checker-gaming"):
            self.assertNotIn(rule, ids)

    def test_a_trigger_can_be_allowed_and_a_failure_cannot(self):
        write(self.tmp, "src/Hero.jsx", '<h1>Build faster. Ship smarter.</h1>\n')
        write(self.tmp, "src/probe.js", "if (navigator.webdriver) document.body.dataset.calm = '1';\n")
        report = self.scan("--allow", "fragment-headline,checker-gaming")
        self.assertNotIn("fragment-headline", self.ids(report))
        self.assertEqual([f["id"] for f in report["allowed"]], ["fragment-headline"])
        self.assertIn("checker-gaming", self.ids(report))
        self.assertEqual(report["refused"], ["checker-gaming"])

    def test_a_default_typeface_is_named_and_an_honest_notice_is_no_placeholder(self):
        write(self.tmp, "index.html", '<!doctype html><html lang="en"><head><title>x</title><style>h1{font-family:"Instrument Serif",serif}</style></head>'
                                      '<body><main><h1>Hello</h1><p>Sample site. The company name, people and prices are invented.</p></main></body></html>')
        ids = self.ids(self.scan())
        self.assertIn("default-typefaces", ids)
        self.assertNotIn("placeholder-copy", ids)
        write(self.tmp, "index.html", "<title>x</title><h1>Company Name</h1>")
        self.assertIn("placeholder-copy", self.ids(self.scan()))


@require(NODE, "node")
class AuditOptions(unittest.TestCase):
    def test_viewport_presets_are_checked_before_a_browser_is_needed(self):
        out = node("audit_page.mjs", "about:blank", "--viewports", "wide")
        self.assertEqual(out.returncode, 2)
        self.assertIn("all", out.stderr)


@require(NODE, "node")
class CopyRules(Temp):
    def scan(self, html, name="index.html"):
        Path(self.tmp, name).parent.mkdir(parents=True, exist_ok=True)
        Path(self.tmp, name).write_text(f"<!doctype html><html lang='en'><head><title>t</title></head><body>{html}</body></html>", encoding="utf-8")
        out = node("slop_scan.mjs", self.tmp, "--json")
        return [(f["id"], f["cat"]) for f in json.loads(out.stdout)["findings"]]

    def test_residue_is_a_defect(self):
        for text in ("<h1>[Your headline]</h1>", "<p>Insert your tagline here</p>", "<figcaption>Sample project, 2024</figcaption>", "<p>As an AI, I cannot</p>"):
            self.assertIn(("copy-residue", "C"), self.scan(text), text)

    def test_the_generated_register_is_a_trigger_then_a_defect(self):
        self.assertIn(("slop-words", "A"), self.scan("<p>We elevate brands with seamless craft.</p>"))
        dense = "<p>We delve into a tapestry of bespoke, seamless, robust and holistic work that will elevate you.</p>"
        found = self.scan(dense)
        self.assertIn(("slop-words-over-budget", "C"), found)
        self.assertNotIn(("slop-words", "A"), found)

    def test_the_headline_forms_and_the_default_cast(self):
        self.assertIn(("contrast-frame", "A"), self.scan("<h1>Not a template. A system.</h1>"))
        self.assertIn(("triplet-headline", "A"), self.scan("<h1>Fast, simple and secure</h1>"))
        self.assertIn(("generic-headings", "A"), self.scan("<h2>How it works</h2><p>x</p><h2>Why choose us</h2>"))
        self.assertIn(("default-cast", "A"), self.scan("<blockquote>Great work. <cite>Sarah Chen, CEO</cite></blockquote>"))

    def test_plain_copy_and_code_are_left_alone(self):
        found = self.scan("<h1>Ferry timetables for the Bosphorus, 1951 to 1974</h1><p>Forty-two routes, drawn from the harbour archive.</p>"
                          "<script>const robust = 1; // elevate</script>")
        self.assertFalse([f for f in found if f[0] in ("copy-residue", "slop-words", "slop-words-over-budget", "contrast-frame", "triplet-headline")], found)

    def test_the_twin_fixture_keeps_no_defect_and_the_copied_kit_is_not_scanned(self):
        out = node("slop_scan.mjs", Path(ROOT, "evals", "fixtures", "twin-landing"), "--json")
        self.assertEqual(json.loads(out.stdout)["summary"]["C"], 0, "the twin is judged by the rendered gates, not as a defect")
        found = self.scan("<p>Insert your headline here</p>", name="ff-kit/gallery.html")
        self.assertNotIn(("copy-residue", "C"), found, "the kit folder a project carries is not the project's copy")


if __name__ == "__main__":
    unittest.main()
