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


if __name__ == "__main__":
    unittest.main()
