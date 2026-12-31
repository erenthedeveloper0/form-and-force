# SPDX-License-Identifier: MIT
"""Tests for the parts of 0.7.3 that work through a whole site or answer the visitor: the hour of the page, the mark drawn
on tracks, the row of links in one shape, the menu made of the pages, and the form somebody has already answered.

What they reckon is asked in Node. What only a page shows is played in a browser: set FF_PLAYWRIGHT_DIR (see
docs/development/testing.md); without it those tests are reported as skipped, never as passed.
"""
import json
import os
import shutil
import tempfile
import unittest
from pathlib import Path

from support import NODE, ROOT, SCRIPTS, load, playwright_dir, require, run

KIT = Path(ROOT, "skills", "form-and-force", "assets", "kit")
PAGES = Path(ROOT, "tests", "fixtures", "kit-runtime", "pages.mjs")
PW = playwright_dir()
needs_browser = unittest.skipUnless(PW, "set FF_PLAYWRIGHT_DIR to a Playwright install to run the rendered tests")


@require(NODE, "node")
class Reckoned(unittest.TestCase):
    def ask(self, part, code):
        out = run([NODE, "--input-type=module", "-e", f"const m = await import(process.argv[1]); {code}", (KIT / "moments" / f"{part}.js").as_uri()])
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)

    def test_the_words_can_be_read_at_every_quarter_of_an_hour(self):
        """Between a light and a dark mood the ground crosses a grey on which nothing can be read, so it has to step over it."""
        days = [["#f4efe6", "#1d1a16", "#b4502f"], ["#ffffff", "#000000", "#0057ff"], ["#101418", "#e9e4da", "#d8b13a"], ["#e8f0ea", "#12352b", "#e2572b"], ["#f2f2f2", "#1a1a1a", "#1a1a1a"]]
        worst = self.ask("page-hours", f"""console.log(JSON.stringify({json.dumps(days)}.map((d) => {{ const r = m.ring(m.dayOf(...d)); let low = 99, both = new Set();
            for (let t = 0; t < 1440; t += 15) {{ const h = m.hour(r, t); low = Math.min(low, m.contrast(h.ground, h.ink)); both.add(h.dark); }} return [low, both.size]; }})))""")
        for (low, kinds), day in zip(worst, days):
            self.assertGreaterEqual(low, 4.5, day)
            self.assertEqual(kinds, 2, "a day has a light part and a dark one")

    def test_the_day_is_a_ring(self):
        r = self.ask("page-hours", """const r = m.ring([['20:00', '#201820', '#f0e0d0'], ['06:00', '#f0e0d0', '#201820']]);
            console.log(JSON.stringify([m.hour(r, 1200), m.hour(r, 1200 + 1440), m.hour(r, 0).dark, m.hour(r, 360), m.hour(r, -240)]))""")
        self.assertEqual(r[0], r[1])
        self.assertEqual(r[0]["ground"], "#201820")
        self.assertEqual(r[3]["ground"], "#f0e0d0")
        self.assertTrue(r[2], "midnight belongs to the evening before it")
        self.assertEqual(r[4], r[0])

    def test_two_letters_that_share_an_edge_share_it_exactly(self):
        r = self.ask("track-mark", """const { cols, cells } = m.tracks('Å 8&ne', {}); const all = [97, 640, 1441].map((w) => m.edges(cols, w));
            let no = ''; try { m.tracks('A€', {}); } catch (e) { no = e.message; }
            const own = m.tracks('€', { letters: { '€': Array(7).fill('######') } });
            console.log(JSON.stringify({ cols: cols.length, last: all.map((e) => e.at(-1)), whole: all.flat().every(Number.isInteger), up: all.every((e) => e.every((v, i) => !i || v >= e[i - 1])), inside: cells.every(([a, b, y]) => a < b && b <= cols.length && y >= 0 && y < 7), no, own: own.cells.length }))""")
        self.assertEqual(r["last"], [97, 640, 1441], "the word is as wide as its box, to the pixel")
        self.assertTrue(r["whole"] and r["up"] and r["inside"])
        self.assertIn("€", r["no"], "a letter it does not have is named")
        self.assertEqual(r["own"], 7, "and can be handed in")

    def test_the_shape_of_the_links_is_one_shape_open_or_shut(self):
        r = self.ask("necked-tabs", """const at = (gap) => { let x = 0; const b = [80, 120, 60].map((w, i) => { const c = [x, x + w]; x += w + (i === 0 ? gap : 0); return c; }); return m.outline(b, 44); };
            console.log(JSON.stringify([0, 4, 24, 40].map((g) => at(g))))""")
        for path in r:
            self.assertNotRegex(path, r"NaN|Infinity|undefined")
            self.assertEqual((path.count("M"), path.count("z")), (1, 1))
        self.assertEqual(len({len(p.split("A")) for p in r}), 1, "the same corners at every gap, so that it can move from one to the other")


class Entries(unittest.TestCase):
    """What the catalogue says besides words: neighbours, reach, access, and how a part is used while it is filmed."""

    def setUp(self):
        self.entries = load(SCRIPTS / "catalog.json")["entries"]

    def test_a_neighbour_exists_is_another_one_and_comes_with_its_case(self):
        ids = {e["id"] for e in self.entries}
        for e in self.entries:
            for other, when in e.get("rather", {}).items():
                self.assertIn(other, ids - {e["id"]}, e["id"])
                self.assertGreater(len(when), 12, f'{e["id"]} -> {other}')

    def test_reach_access_and_play_have_their_form(self):
        ids = {e["id"] for e in self.entries}
        for reach, most in (("site", 12), ("page", 22)):   # through the whole site, or able to be how the site works
            named = [e["id"] for e in self.entries if e.get("reach") == reach and e["kind"] != "idea"]
            self.assertTrue(named)
            self.assertLess(len(named), most, f"{reach}: a mark that everything has says nothing")
        for e in self.entries:
            self.assertIn(e.get("reach", "site"), ("site", "page"), e["id"])
            for other, how in e.get("joins", {}).items():
                self.assertIn(other, ids - {e["id"]}, e["id"])
                self.assertGreater(len(how), 12, f'{e["id"]} + {other}')
            self.assertTrue(e.get("access", "x").strip(), e["id"])
            for step in e.get("play", []):
                self.assertIn(step[0], ("top", "end", "set", "type", "click", "hover", "drag", "wait"), e["id"])
                self.assertEqual(len(step), {"top": 1, "end": 1, "set": 3, "type": 3, "drag": 3, "wait": 1}.get(step[0], 2), (e["id"], step))


@needs_browser
class Played(unittest.TestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.dir = tempfile.mkdtemp(prefix="ff-site-")
        cls.site = Path(cls.dir, "site")
        cls.site.mkdir()
        (cls.site / "index.html").write_text("<!doctype html><title>t</title>")
        out = run([NODE, str(SCRIPTS / "kit.mjs"), "add", "live-covers", "ghost-answer-form", "page-hours", "--to", str(cls.site / "ff-kit")])
        assert out.returncode == 0, out.stderr

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.dir, ignore_errors=True)

    def play(self, scenario):
        out = run([NODE, str(PAGES), scenario, str(SCRIPTS / "browser.mjs"), str(self.site)], env={**os.environ, "FF_PLAYWRIGHT_DIR": PW}, cwd=self.dir, timeout=120)
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        r = json.loads(out.stdout.strip().splitlines()[-1])
        self.assertEqual(r.pop("errors"), [])
        return r

    def test_the_covers_are_the_pages_in_this_light_and_nothing_in_them_runs(self):
        for how, r in self.play("covers").items():
            with self.subTest(how):
                self.assertTrue(r["came"])
                self.assertEqual((r["expanded"], r["inert"], r["ran"]), ("true", True, 0))
                self.assertEqual([p["says"] for p in r["inside"]], ["Page two", "Page three"])
                for p in r["inside"]:
                    self.assertEqual((p["ground"], p["ink"], p["scripts"]), ("rgb(16, 32, 48)", "rgb(255, 200, 90)", 0), "the night of this page, by its property and by its attribute")
                self.assertEqual(r["after"], {"expanded": "false", "inert": False, "focus": True}, "Escape: the page is where it was, and so is the hand")

    def test_the_form_speaks_late_keeps_every_word_and_thanks_with_them(self):
        for how, r in self.play("letter").items():
            with self.subTest(how):
                self.assertEqual(r["ghosts"][0], ["Ines Aurell", "true"], "an example is no value and is not read out")
                self.assertEqual((r["writing"], r["left"]), ([False] * 3, [False, True, False]), "wrong is said on leaving a field and not while one writes")
                self.assertEqual(r["refused"], {"thanks": False, "kept": ["Ada", "ada@example.com", "A short one"], "said": True})
                self.assertEqual(r["sent"], {"text": "Thank you, Ada. We write to ada@example.com.", "role": "status", "form": "none", "focus": True})
                self.assertEqual((r["posts"], r["body"]), (2, True))

    def test_the_hour_is_turned_kept_and_given_back(self):
        r = self.play("hours")
        self.assertEqual((r["night"]["time"], r["night"]["light"], r["night"]["now"]), ("23:00", "night", False))
        self.assertEqual((r["later"]["time"], r["later"]["spoken"]), ("23:15", "23:15"))
        self.assertEqual(r["next"], r["later"], "the next page is at the same hour")
        self.assertTrue(r["back"]["now"], "back to the clock, and nothing left to give back")
        self.assertEqual(r["gone"], {"light": "", "ground": "rgb(244, 239, 230)", "dial": 0})


if __name__ == "__main__":
    unittest.main()
