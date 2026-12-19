# SPDX-License-Identifier: MIT
"""
Variety between runs of one brief, from recorded proposals: no model and no browser.

tests/fixtures/variety/ceramics-0.5.0.json was dealt by 0.5.0 from ten seeds. ceramics-0.5.1.json
holds what ten separate sessions proposed for the same brief with evals/variety-across-runs.
Standard library only. Run from the repository root: python3 -m unittest discover -s tests
"""
import json
import shutil
import tempfile
import unittest
from pathlib import Path

from support import NODE, ROOT, require, run

TOOL = Path(ROOT, "tooling", "variety.mjs")
RUNS = Path(ROOT, "tests", "fixtures", "variety")


def count(name):
    out = run([NODE, str(TOOL), "count", str(RUNS / name), "--json"])
    assert out.returncode == 0, out.stderr
    return json.loads(out.stdout)


@require(NODE, "node")
class Variety(unittest.TestCase):
    maxDiff = None

    def test_ten_runs_of_one_brief_do_not_share_a_look(self):
        now, before = count("ceramics-0.5.1.json"), count("ceramics-0.5.0.json")
        self.assertEqual((now["runs"], now["accepted"]), (10, 10))
        # 0.5.0 over 40 seeds reached 4 type pairs, 3 strategies and 6 characters; ten seeds already reach them all.
        self.assertEqual([before[k]["distinct"] for k in ("type", "palette", "motion")], [4, 3, 6])
        for what in ("type", "palette", "motion", "lead", "opens"):
            self.assertGreater(now[what]["distinct"], before[what]["distinct"], what)
        self.assertEqual(before["commonestPart"], {"id": "to-drawing", "frames": 30, "share": 1})
        self.assertLess(now["commonestPart"]["share"], 0.5, "no part is in every proposal")
        self.assertGreaterEqual(now["idea"]["distinct"], 12, "ideas, as move and hero")

    def test_the_three_treatments_of_a_run_are_three_ideas(self):
        for i, r in enumerate(json.loads((RUNS / "ceramics-0.5.1.json").read_text())["runs"]):
            with self.subTest(run=i + 1):
                self.assertEqual(len(r["frames"]), 3)
                self.assertGreaterEqual(len({f["hero"] for f in r["frames"]}), 2)
                self.assertEqual(len({f["move"] for f in r["frames"]}), 3)

    def test_a_run_is_recorded_from_its_own_files(self):
        with tempfile.TemporaryDirectory() as d:
            shutil.copytree(Path(ROOT, "tests", "fixtures", "proposals", "ceramics"), Path(d, "one", ".ff"))
            out = run([NODE, str(TOOL), "collect", str(Path(d, "one")), "--brief", "b", "--model", "m", "--out", str(Path(d, "r.json"))])
            self.assertEqual(out.returncode, 0, out.stderr)
            r = json.loads(Path(d, "r.json").read_text())["runs"][0]
            self.assertFalse(r["accepted"], "no plan was written, so it does not count")
            self.assertEqual(r["frames"][0], {**r["frames"][0], "move": "the-way-in", "hero": "world", "type": "Gambetta + Golos Text", "palette": "colour-field", "motion": "press-bound", "parts": ["scrub-type", "draw-line"], "opens": "full-bleed-media / canvas / single-axis"})


if __name__ == "__main__":
    unittest.main()
