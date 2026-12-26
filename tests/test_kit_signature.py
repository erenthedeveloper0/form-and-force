# SPDX-License-Identifier: MIT
"""The parts added in 0.6.1: an opening that never holds the page, covers in every shape, strokes found in filled letters,
the distance field a liquid mark is made of. What only a page shows is played in a browser (FF_PLAYWRIGHT_DIR)."""
import json
import os
import shutil
import tempfile
import unittest
from pathlib import Path

from support import KIT, NODE, SCRIPTS, playwright_dir, require, run

PW = playwright_dir()
FIXTURES = Path(__file__).parent / "fixtures" / "kit-runtime"


def kit_module(code):
    out = run([NODE, "--input-type=module", "-e", code.replace("@/", KIT.as_uri() + "/")])
    assert out.returncode == 0, out.stderr
    return json.loads(out.stdout)


@require(NODE, "node")
class Drawn(unittest.TestCase):
    def test_a_cover_is_whole_then_gone_and_only_ever_shrinks(self):
        got = kit_module("""import { WAYS, cover } from '@/moments/shapes.js';
          const inside = (s, x, y) => { if (s === 'none') return true; const pts = s.replace(/polygon\\((evenodd, )?/, '').replace(')', '').split(', ').map((p) => p.split(' ').map(parseFloat)); let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
          const share = (s) => { let n = 0; for (let x = 1; x < 100; x += 6.7) for (let y = 1; y < 100; y += 6.7) n += inside(s, x, y); return n; };
          const out = {}; for (const w of WAYS) for (const from of ['bottom', 'top', 'left', 'right']) out[`${w} ${from}`] = [0, 0.2, 0.4, 0.6, 0.8, 0.97, 1].map((t) => { const s = cover(w, t, { from, w: 1440, h: 900 }); return /NaN|Infinity/.test(s) ? -1 : share(s); });
          console.log(JSON.stringify(out));""")
        self.assertEqual(len(got), 24)
        for way, left in got.items():
            with self.subTest(way):
                self.assertEqual((left[0], left[-1]), (225, 0))
                self.assertTrue(all(a >= b for a, b in zip(left, left[1:])), left)
                self.assertTrue(20 < left[2] < 215, "half way it is half gone")

    def test_a_pen_goes_straight_on_through_a_crossing_and_round_a_ring_once(self):
        got = kit_module("""import { strokes } from '@/surfaces/written.js';
          const draw = (W, H, f) => { const a = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) a[(y * W + x) * 4 + 3] = f(x, y) ? 255 : 0; return strokes(a, W, H).map((s) => ({ x0: s.x0, x1: s.x1, y0: Math.min(...s.pts.map((p) => p.y)), y1: Math.max(...s.pts.map((p) => p.y)), from: s.pts[0], r: s.pts[s.pts.length >> 1].r })); };
          console.log(JSON.stringify({ cross: draw(120, 120, (x, y) => (Math.abs(x - y) < 6 || Math.abs(x + y - 120) < 6) && x > 14 && x < 106), ring: draw(120, 120, (x, y) => { const d = Math.hypot(x - 60, y - 60); return d > 34 && d < 44; }), dots: draw(120, 60, (x, y) => Math.hypot(x - 30, y - 30) < 6 || Math.hypot(x - 90, y - 30) < 6) }));""")
        self.assertEqual(len(got["cross"]), 2, "two strokes, not four")
        for s in got["cross"]:
            self.assertGreater(s["x1"] - s["x0"], 70, "each from one side to the other")
            self.assertLess(s["from"]["x"], 40, "written left to right")
        self.assertEqual(len(got["ring"]), 1)
        self.assertGreater(got["ring"][0]["y1"] - got["ring"][0]["y0"], 65)
        self.assertAlmostEqual(got["ring"][0]["r"], 5, delta=1.6)
        self.assertEqual(len(got["dots"]), 2, "a dot is a stroke too")

    def test_the_distance_field_is_the_distance(self):
        got = kit_module("""import { distanceField } from '@/surfaces/gl.js';
          const W = 80, H = 60, a = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) a[(y * W + x) * 4 + 3] = 255 * Math.min(1, Math.max(0, 20.5 - Math.hypot(x - 40, y - 30)));
          const f = distanceField({ width: W, height: H, getContext: () => ({ getImageData: () => ({ data: a }) }) }); let worst = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) worst = Math.max(worst, Math.abs(f.data[y * W + x] - (Math.hypot(x - 40, y - 30) - 20)));
          console.log(JSON.stringify({ worst, middle: f.data[30 * W + 40] }));""")
        self.assertLess(got["worst"], 0.8)
        self.assertLess(got["middle"], -19)


@unittest.skipUnless(PW and NODE, "set FF_PLAYWRIGHT_DIR to a Playwright install to run the rendered tests")
class Played(unittest.TestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.dir = tempfile.mkdtemp(prefix="ff-signature-")
        cls.site = Path(cls.dir, "site")
        (cls.site / "pictures").mkdir(parents=True)
        (cls.site / "index.html").write_text("<!doctype html><title>t</title>")
        for name in ("glass-vase", "jagged", "crest", "ember", "spiral", "rock"):
            shutil.copy2(KIT / "photographs" / f"sample-{name}.webp", cls.site / "pictures" / f"{name}.webp")
        out = run([NODE, str(SCRIPTS / "kit.mjs"), "add", "tall-lines,opening,page-transition,procession,written,liquid-mark", "--to", str(cls.site / "ff-kit")])
        assert out.returncode == 0, out.stderr

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.dir, ignore_errors=True)

    def play(self, scenario):
        out = run([NODE, str(FIXTURES / "pages.mjs"), scenario, str(SCRIPTS / "browser.mjs"), str(self.site)], env={**os.environ, "FF_PLAYWRIGHT_DIR": PW}, cwd=self.dir, timeout=120)
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        return json.loads(out.stdout.strip().splitlines()[-1])

    def test_an_opening_tells_the_truth_and_never_holds_the_page(self):
        r = self.play("opening")
        self.assertEqual((r["during"]["cover"], r["during"]["name"], r["during"]["h1"], r["during"]["hidden"]), ("grid", "0", "", "true"), "the page waits under it, and is not read twice")
        self.assertEqual(r["during"]["ground"], "rgb(16, 32, 48)", "the page's plain rule for the cover is stronger than the kit's")
        self.assertLess(r["during"]["loaded"], 0.95, "something is still missing, and it says so")
        self.assertTrue(r["went"])
        self.assertGreater(r["after"]["at"], 1400, "it left when the last thing had come")
        self.assertEqual((r["after"]["shown"], r["after"]["name"], r["after"]["h1"], r["after"]["cls"], r["after"]["piece"]), (False, "1", "1", [], "Mareel"))
        self.assertEqual((r["again"]["shown"], r["again"]["cls"]), (False, []), "once in a session")
        self.assertTrue(r["stuck"], "what never comes, and what fails, does not keep the visitor out")
        self.assertLess(r["stuckAt"], 3500)
        self.assertTrue(r["key"], "a key ends it")
        self.assertEqual((r["reduced"]["shown"], r["reduced"]["name"]), (False, "1"))
        self.assertTrue(r["css"], "without the kit the stylesheet takes the cover away")
        self.assertFalse(r["early"], "taken away before it had loaded, it leaves no cover")
        self.assertEqual((r["destroyed"]["left"], r["destroyed"]["name"], r["destroyed"]["cls"]), (0, "1", []))

    def test_the_cover_between_two_pages_is_over_the_change_and_not_after_it(self):
        r = self.play("turn")
        self.assertEqual((r["before"], r["during"][0], r["after"], r["title"]), ("hidden", "visible", "hidden", "Two"))
        self.assertEqual(r["during"][1], "none", "the page changes under a whole cover")
        self.assertNotIn("twice", r)

    def test_things_walk_and_wait_for_whoever_is_reading(self):
        r = self.play("walk")
        self.assertTrue(r["walks"])
        self.assertTrue(r["held"], "Pause holds them")
        self.assertLess(r["focus"], 0.25, "the focus brings its thing to where it can be seen")
        self.assertEqual(r["left"], {"styles": 0, "buttons": 0})

    def test_drawn_type_gives_the_page_its_own_words_back(self):
        r = self.play("words")
        self.assertEqual(r["early"], [True, "Ada Brandt", "Tide"], "the words are in the page while they are drawn")
        self.assertTrue(r["written"])
        self.assertEqual(r["phone"], {"wide": 390, "sheets": [True, True]}, "a drawing sheet larger than its word does not make a phone zoom out")
        self.assertEqual(r["tint"], "function")
        self.assertTrue(r["stands"])
        self.assertNotIn("rgba(0, 0, 0, 0)", r["paint"])
        self.assertEqual(r["text"], ["Ada Brandt", "Tide"])


if __name__ == "__main__":
    unittest.main()
