# SPDX-License-Identifier: MIT
"""How a screen is built when its subject is taken away (skills/form-and-force/scripts/skeleton.mjs), from frames as capture.mjs
writes them, and in a browser the two things that depend on a real page: the way round, and a canvas with nothing on it."""
import json
import tempfile
import unittest
from pathlib import Path

from support import NODE, SCRIPTS, needs_browser, require, run

READ = """
import fs from 'node:fs';
const { readSkeleton } = await import(process.argv[1]);
const { frames, way } = JSON.parse(fs.readFileSync(0, 'utf8'));
console.log(JSON.stringify(readSkeleton(frames, way)));
"""


def read(frames, way=0):
    out = run([NODE, "--input-type=module", "-e", READ, (SCRIPTS / "skeleton.mjs").as_uri()], input=json.dumps({"frames": frames, "way": way}))
    assert out.returncode == 0, out.stderr
    return json.loads(out.stdout)


def words(vw, x=3, w=40, align="left"):
    return {"text": "Halden", "vw": vw, "x": x, "w": w, "align": align}


def shown(x, y, w, h, what="img"):
    return {"what": what, "x": x, "y": y, "w": w, "h": h}


@require(NODE, "node")
class Skeleton(unittest.TestCase):
    def test_a_screen_is_said_without_its_subject(self):
        cases = [
            ([shown(0, 0, 100, 100)], [words(14)], "a picture to the edges, giant words at the left"),
            ([shown(-5, -10, 110, 130, "canvas")], [words(5, 30, 40, "center")], "a drawing to the edges, large words in the middle"),
            ([shown(4, 20, 28, 50), shown(36, 20, 28, 50), shown(68, 20, 28, 50)], [words(4)], "3 equal pictures in a row, large words at the left"),
            ([shown(20, 20, 40, 50), shown(21, 20, 40, 50), shown(20, 21, 40, 50)], [words(4)], "a picture beside, large words at the left"),
            ([shown(50, 0, 50, 100)], [words(4)], "a picture beside, large words at the left"),
            ([], [words(1.4)], "no picture, small words"),
            ([shown(0, 120, 100, 100)], [words(12, 55)], "no picture, giant words at the right"),
            ([shown(0, 86, 100, 90)], [words(4)], "no picture, large words at the left"),   # only just coming in: it belongs to the next one
        ]
        for media, kind, said in cases:
            self.assertEqual(read([{"media": media, "type": kind}])["list"], [said])

    def test_the_commonest_first_screen_is_asked_about_and_no_other(self):
        full, plain = {"media": [shown(0, 0, 100, 100)], "type": [words(14)]}, {"media": [], "type": [words(14)]}
        asks = read([full, plain], way=5)["asks"]
        self.assertEqual(len(asks), 1)
        self.assertIn("5 plain links", asks[0])
        self.assertTrue(asks[0].endswith("?"), "it asks, and does not forbid")
        self.assertEqual(read([full], way=0)["asks"], [])
        self.assertEqual(read([plain], way=5)["asks"], [])
        self.assertEqual(read([], way=5), {"list": [], "asks": []})


    def test_the_plain_facts_are_asked_about_where_the_rest_shows_something(self):
        """What judges named among the weakest in five of eight comments on two shops: orders, questions, prices, in columns."""
        full, facts = {"media": [shown(0, 0, 100, 100)], "type": [words(14)]}, {"media": [], "type": [words(3)] + [{"text": "We answer within two working days.", "vw": 1.1, "x": 40, "w": 30, "align": "left"}] * 3}
        asks = read([full, full, facts, full])["asks"]
        self.assertEqual(len(asks), 1)
        self.assertTrue(asks[0].startswith("screen 3: ") and asks[0].endswith("?"), asks)
        self.assertEqual(read([full, facts, facts, facts])["asks"], [], "a page made of text is a decision, and no weak spot")
        self.assertEqual(read([facts, full, full])["asks"], [], "nor is a first screen that speaks")
        self.assertEqual(read([full, full, {**facts, "type": [words(14)] + facts["type"][1:]}])["asks"], [], "giant words are something to see")


ALIKE = """
import fs from 'node:fs';
const { sameAgain } = await import(process.argv[1]);
console.log(JSON.stringify(JSON.parse(fs.readFileSync(0, 'utf8')).map((s) => sameAgain(s))));
"""


@require(NODE, "node")
class OnePictureForSeveralScreens(unittest.TestCase):
    def test_only_a_stretch_of_four_screens_or_more_is_asked_about(self):
        # A stamp of one grey point is enough: what counts is how far each screen is from the first of its stretch.
        pages = {
            "every screen another ground": ([10, 90, 200, 40, 160], None),
            "three alike, as while a page is cut open": ([100, 108, 114, 220, 30], None),
            "four alike": ([200, 60, 70, 75, 66, 180], "screens 2 to 5 "),
            "slowly away from where it began": ([10, 28, 46, 64, 82, 100], None),
            "two stretches, one to the very end": ([5, 5, 5, 5, 90, 200, 201, 202, 203], "screens 1 to 4 and 6 to 9 "),
            "one screen": ([50], None),
            "nothing was photographed": ([], None),
        }
        out = run([NODE, "--input-type=module", "-e", ALIKE, (SCRIPTS / "skeleton.mjs").as_uri()], input=json.dumps([[[g] for g in greys] for greys, _ in pages.values()]))
        self.assertEqual(out.returncode, 0, out.stderr)
        for (page, (_, said)), asks in zip(pages.items(), json.loads(out.stdout)):
            with self.subTest(page=page):
                self.assertEqual(len(asks), 1 if said else 0)
                if said:
                    self.assertTrue(asks[0].startswith(said), asks[0])


PAGE = """<!doctype html><meta charset="utf-8"><title>Three</title><style>body{margin:0}header{display:flex;justify-content:space-between;padding:16px}nav{display:flex;gap:16px}
h1{font-size:220px;margin:0}canvas{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}</style>
<header><a href="#">Name</a><nav><a href="#a">One</a><a href="#b">Two</a><a href="#c">Three</a></nav></header><h1>Paper</h1><canvas id="c" width="300" height="200"></canvas>
<script>const x = document.getElementById('c').getContext('2d'); if (DRAWN) { x.fillStyle = '#246'; x.fillRect(0, 0, 300, 200); }</script>"""


@needs_browser
class OnAPage(unittest.TestCase):
    def test_a_canvas_with_nothing_on_it_is_no_picture(self):
        for drawn, said in (("true", "a drawing to the edges, giant words at the left"), ("false", "no picture, giant words at the left")):
            with tempfile.TemporaryDirectory() as tmp:
                Path(tmp, "index.html").write_text(PAGE.replace("DRAWN", drawn), encoding="utf-8")
                out = run([NODE, str(SCRIPTS / "look.mjs"), tmp, "--only", "desktop", "--out", str(Path(tmp, "look"))]).stdout
                self.assertIn("  1  " + said, out)
                self.assertEqual("the commonest form there is: the name at the left, 3 plain links" in out, drawn == "true", out)


GROUND = """<!doctype html><meta charset="utf-8"><title>Ground</title><style>body{margin:0}main{height:100vh;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Cpath d='M0 0h9v9H0z'/%3E%3C/svg%3E")HOW}h1{font-size:90px;margin:0;padding:40px}</style><main><h1>Paper</h1></main>"""


@needs_browser
class Ground(unittest.TestCase):
    def test_a_tile_is_the_ground_and_no_picture(self):
        for how, said in ((" 0 0/40px 40px", "no picture"), (" center/cover no-repeat", "a picture to the edges")):
            with tempfile.TemporaryDirectory() as tmp:
                Path(tmp, "index.html").write_text(GROUND.replace("HOW", how), encoding="utf-8")
                self.assertIn("  1  " + said, run([NODE, str(SCRIPTS / "look.mjs"), tmp, "--only", "desktop", "--out", str(Path(tmp, "look"))]).stdout)


ROW = """<!doctype html><html lang="en"><meta charset="utf-8"><title>Row</title><style>body{margin:0}section{height:100vh}h2{font-size:200px;margin:0}</style>SECTIONS"""


@needs_browser
class Stamps(unittest.TestCase):
    def test_look_says_when_the_ground_never_changes_and_only_then(self):
        for grounds, said in ((["#fff"] * 4, True), (["#fff", "#c02", "#046", "#fd0"], False)):
            with tempfile.TemporaryDirectory() as tmp:
                page = ROW.replace("SECTIONS", "".join(f'<section style="background:{g}"><h2>{w}</h2></section>' for g, w in zip(grounds, ("Tea", "Rye", "Ash", "Oak"))))
                Path(tmp, "index.html").write_text(page, encoding="utf-8")
                out = run([NODE, str(SCRIPTS / "look.mjs"), tmp, "--only", "desktop", "--out", str(Path(tmp, "look"))]).stdout
                self.assertEqual("are one picture to somebody who scrolls past" in out, said, out)


if __name__ == "__main__":
    unittest.main()
