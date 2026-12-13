# SPDX-License-Identifier: MIT
"""Tests for feedback.mjs: checkpoints between stages, and the lessons store.

No browser and no network. Every test works in a temporary project folder with
its own lessons file, so nothing touches ~/.form-and-force.
"""
import json
import os
import shutil
import tempfile
import unittest
from pathlib import Path

from support import NODE, ROOT, require, run

SCRIPTS = Path(ROOT, "skills", "form-and-force", "scripts")
FIXTURES = Path(ROOT, "tests", "fixtures")


@require(NODE, "node")
class Feedback(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="ff-feedback-")
        self.lessons = os.path.join(self.tmp, "store", "lessons.json")
        self.projects = [os.path.join(self.tmp, name) for name in ("one", "two")]
        for p in self.projects:
            os.makedirs(p)

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def fb(self, *args, project=0, code=0):
        env = {**os.environ, "FF_LESSONS": self.lessons}
        out = run([NODE, str(SCRIPTS / "feedback.mjs"), *map(str, args)], cwd=self.projects[project], env=env)
        self.assertEqual(out.returncode, code, out.stdout + out.stderr)
        self.assertNotIn("    at ", out.stderr, "a stack trace instead of a message")
        return out

    def data(self, *args, project=0):
        return json.loads(self.fb(*args, "--json", project=project).stdout)

    def test_a_checkpoint_is_printed_in_the_handover_format(self):
        out = self.fb("add", "--stage", "hero", "--source", "browser", "--keep", "the plan reads at thumbnail size at 1440 and 390",
                      "--fix", "the headline wraps to four lines at 390", "--suggest", "try the tide column in the accent",
                      "--next", "carry the plan grid into the day sections").stdout
        lines = out.splitlines()
        self.assertEqual(lines[0], "FEEDBACK hero · browser")
        self.assertTrue(any(l.startswith("KEEP  the plan") for l in lines))
        self.assertTrue(any(l.startswith("FIX   f1 the headline") for l in lines))
        self.assertTrue(any(l.startswith("FIX   f2 (suggestion)") for l in lines), "a suggestion is labelled as one")
        self.assertTrue(any(l.startswith("NEXT  carry") for l in lines))
        self.assertTrue(Path(self.projects[0], ".ff", "feedback.json").is_file())

    def test_a_checkpoint_is_short_evidenced_and_specific(self):
        many = [a for i in range(6) for a in ("--keep", f"observation number {i} about the opening")]
        self.assertIn("at most 5", self.fb("add", "--stage", "hero", "--source", "browser", *many, code=1).stderr)
        self.assertIn("feeling", self.fb("add", "--stage", "hero", "--source", "browser", "--fix", "make it pop", code=1).stderr)
        self.assertIn("one line of 160", self.fb("add", "--stage", "hero", "--source", "browser", "--fix", "x" * 200, code=1).stderr)
        self.fb("add", "--stage", "hero", "--source", "vibes", "--fix", "the headline wraps", code=2)
        self.fb("add", "--stage", "everything", "--source", "browser", "--fix", "the headline wraps", code=2)
        self.fb("add", "--stage", "hero", "--source", "browser", code=1)
        self.assertFalse(Path(self.projects[0], ".ff", "feedback.json").exists(), "a refused checkpoint writes nothing")

    def test_what_was_recorded_is_not_recorded_again_and_a_returning_fix_is_named(self):
        self.fb("add", "--stage", "hero", "--source", "browser", "--keep", "the plan reads at thumbnail size at 1440 and 390",
                "--fix", "the headline wraps to four lines at 390; set it at 9vw")
        result = self.data("add", "--stage", "section", "--source", "audit", "--keep", "plan reads at thumbnail size at 1440 and 390",
                           "--fix", "headline wraps to four lines at 390, set at 9vw")
        self.assertIsNone(result["recorded"])
        notes = " ".join(result["notes"])
        self.assertIn("already kept at hero", notes)
        self.assertIn("f1 is still open (seen 2 times", notes)

    def test_next_hands_on_open_fixes_and_done_closes_them(self):
        self.fb("add", "--stage", "component", "--source", "interactions", "--fix", "the menu keeps focus behind it at 390",
                "--fix", "the gallery drag ignores the arrow keys", "--next", "fix the menu first")
        handover = self.data("next", "--stage", "motion")
        self.assertEqual([f["id"] for f in handover["open"]], ["f1", "f2"])
        self.assertEqual(handover["next"], "fix the menu first")
        self.fb("done", "f1")
        self.assertEqual([f["id"] for f in self.data("next")["open"]], ["f2"])
        self.fb("done", "f9", code=2)

    def test_records_become_checkpoints_without_retyping(self):
        jury = self.data("add", "--from", FIXTURES / "jury" / "ship.json")["recorded"]
        self.assertEqual((jury["stage"], jury["source"]), ("final", "jury"))
        self.assertTrue(jury["keep"] and all("distinguished" in k for k in jury["keep"]))
        report = {"status": "FAIL", "viewports": ["1440x900", "390x844"],
                  "interactions": [{"id": "menu", "viewport": "390x844", "motion": "full", "status": "FAIL", "failures": ["after the way back, focus is on body"]},
                                   {"id": "menu", "viewport": "1440x900", "motion": "full", "status": "PASS", "failures": []}],
                  "probes": [{"id": "reveal", "viewport": "1440x900", "motion": "reduced", "status": "FAIL", "text": "2 element(s) stay invisible"}]}
        path = Path(self.tmp, "interactions.json")
        path.write_text(json.dumps(report), encoding="utf-8")
        checkpoint = self.data("add", "--from", path, project=1)["recorded"]
        self.assertEqual(checkpoint["source"], "interactions")
        self.assertEqual(len(checkpoint["fix"]), 2)
        self.assertIn("reduced", checkpoint["fix"][1]["text"])

    def test_a_lesson_becomes_a_principle_only_when_a_second_project_confirms_it(self):
        first = self.data("learn", "Stagger reveals in reading order, never in DOM order, when the layout reorders at narrow widths",
                          "--class", "motion", "--evidence", "jury finding at 390", "--tags", "reveal")
        self.assertEqual(first["lesson"]["status"], "candidate")
        self.assertEqual(self.data("recall", "--stage", "motion"), [], "a candidate is not handed on as a principle")
        again = self.data("learn", "Stagger reveals by reading order rather than DOM order when narrow layouts reorder",
                          "--class", "motion", "--evidence", "strip at 390", project=1)
        self.assertEqual(again["lesson"]["id"], first["lesson"]["id"], "the same lesson in other words merges")
        self.assertEqual(again["lesson"]["status"], "principle")
        recalled = self.data("recall", "--stage", "motion", project=1)
        self.assertEqual([l["id"] for l in recalled], [first["lesson"]["id"]])
        self.assertEqual(self.data("recall", "--stage", "direction", project=1), [], "a motion lesson is not handed to the direction")

    def test_a_person_can_confirm_a_lesson_and_retire_one(self):
        lesson = self.data("learn", "Keep the cart in its usual corner on story pages of a shop", "--class", "general",
                           "--evidence", "the user, after the first round", "--confirmed")["lesson"]
        self.assertEqual(lesson["status"], "principle")
        self.fb("retire", lesson["id"], "--reason", "the client changed the checkout")
        self.assertEqual(self.data("recall"), [])
        self.fb("retire", "Lnothing", "--reason", "x", code=2)

    def test_project_lessons_stay_in_the_project_and_general_ones_hold_no_names(self):
        self.fb("add", "--stage", "direction", "--source", "user", "--learn", "the client prefers plain words over trade jargon in headings")
        self.assertTrue(Path(self.projects[0], ".ff", "lessons.json").is_file())
        self.assertFalse(Path(self.lessons).exists(), "a project lesson never reaches the shared store")
        self.assertEqual(len(self.data("recall", "--stage", "direction")), 1)
        self.assertEqual(self.data("recall", "--stage", "direction", project=1), [], "another project does not see it")
        self.assertIn("no addresses", self.fb("learn", "Read the guidelines at https://example.com before choosing a face",
                                               "--class", "general", "--evidence", "x", code=1).stderr)
        self.assertIn("no addresses", self.fb("learn", "Read the tokens in ./src/styles/ before adding another colour",
                                               "--class", "general", "--evidence", "x", code=1).stderr)
        self.fb("learn", "Write hover/focus/active states as one attribute the CSS reads", "--class", "component", "--evidence", "interaction check")
        self.assertIn("--evidence", self.fb("learn", "Hold one ratio set across every gallery on the page", "--class", "general", code=1).stderr)
        self.fb("learn", "Hold one ratio set across every gallery on the page", "--class", "nonsense", "--evidence", "x", code=2)

    def test_the_store_keeps_its_budget_and_forgets_what_was_never_confirmed(self):
        old = "2020-01-01"
        store = {"version": 1, "lessons": [
            {"id": f"L{i}", "text": f"lesson number {i} about grids and margins", "class": "general", "tags": [], "evidence": ["x"],
             "projects": ["p"], "seen": 1, "first": old, "last": old, "status": "candidate"} for i in range(5)] + [
            {"id": "Lold", "text": "an old principle about measures and leading", "class": "general", "tags": [], "evidence": ["x"],
             "projects": ["p", "q"], "seen": 2, "first": old, "last": old, "status": "principle"}]}
        Path(self.lessons).parent.mkdir(parents=True)
        Path(self.lessons).write_text(json.dumps(store), encoding="utf-8")
        self.fb("learn", "Set captions at the label size with tabular figures", "--class", "general", "--evidence", "type facts at 1440")
        kept = json.loads(Path(self.lessons).read_text(encoding="utf-8"))["lessons"]
        self.assertNotIn("L0", {l["id"] for l in kept}, "a candidate unconfirmed for six months expires")
        self.assertEqual(next(l for l in kept if l["id"] == "Lold")["status"], "retired")

    def test_history_off_stores_nothing_shared(self):
        out = self.fb("learn", "Set captions at the label size with tabular figures", "--class", "general",
                      "--evidence", "type facts", "--no-history")
        self.assertIn("history is off", out.stdout)
        self.assertFalse(Path(self.lessons).exists())


if __name__ == "__main__":
    unittest.main()
