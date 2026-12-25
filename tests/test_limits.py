# SPDX-License-Identifier: MIT
"""The limits a job can change (start.mjs --limits), and what is raised for everyone: docs/development/limits.md."""
import json
import os
import random
import shutil
import tempfile
import time
import unittest
from pathlib import Path

from support import NODE, ROOT, playwright_dir, require, run

SCRIPTS = Path(ROOT, "skills", "form-and-force", "scripts")
JURY = Path(ROOT, "examples", "harbour-road", ".ff", "jury.json")
CERAMICS = Path(ROOT, "tests", "fixtures", "proposals", "ceramics")
PW = playwright_dir()


@require(NODE, "node")
class Limits(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp(prefix="ff-limits-"))
        self.ff = self.dir / ".ff"
        self.addCleanup(shutil.rmtree, self.dir, True)

    def node(self, script, *args, stdin=None):
        env = {**os.environ, "FF_HISTORY": str(self.dir / "history.json"), "FF_PLAYWRIGHT_DIR": PW or ""}
        return run([NODE, str(SCRIPTS / script), *map(str, args)], cwd=self.dir, env=env, input=stdin)

    def load(self, name):
        return json.loads((self.ff / name).read_text(encoding="utf-8"))

    def test_a_limit_that_does_not_exist_or_goes_too_far_is_refused(self):
        for given, says in (("contrast=1", 'no limit "contrast"'), ("constructor=1", 'no limit "constructor"'), ("surfaces=9", "from 0 to 4"),
                            ("rounds=0", "from 1 to 6"), ("surfaces", "name=number"), ("surfaces=two", "name=number"), (",", "name=number")):
            with self.subTest(given):
                out = self.node("start.mjs", "A website for a pottery studio", "--limits", given)
                self.assertEqual(out.returncode, 2, out.stdout)
                self.assertIn(says, out.stderr)
        self.assertFalse(self.ff.exists())

    def test_the_request_carries_the_limits_and_says_so(self):
        out = self.node("start.mjs", "A calm website for a pottery studio", "--register", "quiet", "--limits", "surfaces=1, rounds=3")
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertIn("Limits set for this job: surfaces 1, rounds 3", out.stdout)
        req = self.load("request.json")
        self.assertEqual(req["limits"], {"surfaces": 1, "rounds": 3})
        self.assertEqual(req["budget"]["by"]["quiet"], {"moments": 1, "surfaces": 1}, "quiet work carries no surface otherwise")
        self.assertIn("Limits set for this job, so name them in the report: surfaces 1, rounds 3", self.node("gate.mjs").stdout)

    def test_dealt_frames_keep_to_the_limits_of_the_job(self):
        out = self.node("start.mjs", "A radical hero section for a light festival", "--deal", "--scope", "M", "--register", "radical", "--seed", "a", "--limits", "moments=1,surfaces=0")
        self.assertEqual(out.returncode, 0, out.stderr)
        plan = self.load("plan.json")
        self.assertEqual(plan["limits"], {"moments": 1, "surfaces": 0})
        for f in plan["frames"]:
            self.assertLessEqual(len(f["kit"]["moments"]), 1)

    def test_the_ideas_are_held_to_the_limits_of_the_job(self):
        shutil.copytree(CERAMICS, self.ff)
        before = self.node("concept_check.mjs", "--stage", "treatments")
        self.assertNotIn("this job carries", before.stdout)
        req = self.load("request.json")
        concepts = self.load("concepts.json")
        concepts["treatments"][0]["execution"][0]["parts"] = ["lines-mask"]
        (self.ff / "concepts.json").write_text(json.dumps(concepts), encoding="utf-8")
        (self.ff / "request.json").write_text(json.dumps({**req, "limits": {"moments": 0}}), encoding="utf-8")
        self.assertIn("this job carries 0", self.node("concept_check.mjs", "--stage", "treatments").stdout)

    def test_the_jury_sits_as_many_rounds_as_the_job_allows(self):
        self.ff.mkdir()
        (self.ff / "jury.json").write_text(json.dumps({**json.loads(JURY.read_text(encoding="utf-8")), "round": 3}), encoding="utf-8")
        self.assertIn("round 3 is past the limit of 2", self.node("jury_score.mjs").stdout + self.node("jury_score.mjs").stderr)
        (self.ff / "request.json").write_text(json.dumps({"limits": {"rounds": 3}}), encoding="utf-8")
        out = self.node("jury_score.mjs")
        self.assertNotIn("past the limit", out.stdout + out.stderr)
        self.assertIn("round 3 of 3", out.stdout)

    def test_a_limit_written_by_hand_is_checked_too(self):
        shutil.copytree(CERAMICS, self.ff)
        req = self.load("request.json")
        (self.ff / "request.json").write_text(json.dumps({**req, "limits": {"images-kb": "a lot"}}), encoding="utf-8")
        out = self.node("start.mjs", "check-proposal", "--force")
        self.assertEqual(out.returncode, 2)
        self.assertIn("images-kb (KB, all pictures of a page) goes from 500 to 20000", out.stderr)

    def test_a_build_left_over_a_weekend_is_still_held(self):
        self.ff.mkdir()
        (self.dir / "index.html").write_text("<!doctype html><title>x</title>", encoding="utf-8")
        for hours, armed in ((72, True), (120, False)):
            since = time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime(time.time() - hours * 3600))
            (self.ff / "gate.json").write_text(json.dumps({"armed": True, "since": since, "scope": "L", "kind": "site", "blocks": 0}), encoding="utf-8")
            self.node("gate.mjs", "--hook", stdin=json.dumps({"cwd": str(self.dir), "session_id": "s", "hook_event_name": "Stop"}))
            with self.subTest(hours=hours):
                self.assertEqual(self.load("gate.json")["armed"], armed)

    def test_an_inventory_can_wait_for_a_long_opening(self):
        (self.dir / "index.html").write_text("<!doctype html><title>x</title>", encoding="utf-8")
        for ms, refused in ((10000, False), (10001, True)):
            (self.dir / "plan.json").write_text(json.dumps({"interactions": [{"id": "a", "do": [f"wait:{ms}", "fly:away"], "expect": ["visible:h1"]}]}), encoding="utf-8")
            out = self.node("interaction_check.mjs", "index.html", "--plan", "plan.json")
            with self.subTest(ms=ms):   # the second action is wrong, so the check stops before it opens a browser
                self.assertEqual(out.returncode, 2)
                self.assertEqual("wait takes 0 to 10000 ms" in out.stderr, refused, out.stderr)

    @unittest.skipUnless(PW, "set FF_PLAYWRIGHT_DIR to a Playwright install to run the rendered tests")
    def test_the_audit_weighs_a_page_against_the_limits_of_the_job(self):
        self.ff.mkdir()
        noise = random.Random(1)
        (self.dir / "big.js").write_text("/*" + "".join(noise.choice("abcdefghijklmnopqrstuvwxyz0123456789") for _ in range(400_000)) + "*/", encoding="utf-8")
        (self.dir / "index.html").write_text('<!doctype html><html lang="en"><title>x</title><h1>Words</h1><script src="big.js"></script>', encoding="utf-8")
        heavy = []
        for limits in ({}, {"script-kb": 100}):
            (self.ff / "request.json").write_text(json.dumps({"limits": limits}), encoding="utf-8")
            out = self.node("audit_page.mjs", "index.html", "--viewports", "1440x900", "--wait", "100", "--no-reduced", "--focus-steps", "1", "--scroll-shots", "1", "--plan-tiles", "1")
            self.assertEqual(out.returncode, 0, out.stderr)
            heavy.append("(limit 100, set for this job)" in out.stdout or "(limit 100, set for this job)" in json.dumps(self.load("evidence.json")))
        self.assertEqual(heavy, [False, True])


if __name__ == "__main__":
    unittest.main()
