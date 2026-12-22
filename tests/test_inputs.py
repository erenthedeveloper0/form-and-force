# SPDX-License-Identifier: MIT
"""What the scripts do with bad input: an option they do not know, a value that is not there, a file of the wrong shape.
Each says so in one sentence and stops. None ends in a stack trace, and none goes on as if it had understood."""
import json
import os
import re
import shutil
import tempfile
import unittest
from pathlib import Path

from support import NODE, ROOT, require, run

SCRIPTS = Path(ROOT, "skills", "form-and-force", "scripts")
BUILD = Path(ROOT, "examples") / "harbour-road" / ".ff"
TRACE = re.compile(r"^\s+at .+:\d+", re.M)


def node(script, *args, cwd):
    env = {**os.environ, "FF_HISTORY": str(Path(cwd, "history.json")), "FF_LESSONS": str(Path(cwd, "lessons.json"))}
    return run([NODE, str(SCRIPTS / script), *map(str, args)], cwd=cwd, env=env)


@require(NODE, "node")
class BadInput(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp(prefix="ff-input-"))
        self.addCleanup(shutil.rmtree, self.dir, True)

    def refused(self, says, script, *args, code=2):
        out = node(script, *args, cwd=self.dir)
        said = out.stdout + out.stderr
        self.assertEqual(out.returncode, code, (script, args, said[-400:]))
        self.assertIn(says, said, (script, args))
        self.assertIsNone(TRACE.search(said), (script, args, said[-600:]))

    def test_an_unknown_option_is_refused_and_named(self):
        for script, args in (("start.mjs", ["a site for a bakery"]), ("deal.mjs", ["recent"]), ("kit.mjs", ["list"]), ("assets.mjs", ["credits"]),
                             ("motion_tokens.mjs", ["--action", "dab"]), ("slop_scan.mjs", ["."]), ("inspect_repo.mjs", ["."]), ("contact_sheet.mjs", ["."]),
                             ("gate.mjs", []), ("jury_score.mjs", ["rubric"]), ("uniqueness.mjs", ["x.json"]), ("audit_page.mjs", ["x.html"]), ("force.mjs", ["query", "a bakery"]), ("feedback.mjs", ["next"]), ("browser.mjs", ["doctor"]), ("activate.mjs", ["a site"]),
                             ("concept_check.mjs", []), ("direction_check.mjs", []), ("route.mjs", ["--scope", "L"]), ("palette.mjs", []), ("sketch_board.mjs", ["x.html"]), ("motion_strip.mjs", ["x.html"]), ("interaction_check.mjs", ["x.html"])):
            with self.subTest(script):
                self.refused("unknown option --bogus", script, *args, "--bogus")
        self.assertFalse((self.dir / ".ff").exists(), "nothing was started on the way")

    def test_an_option_without_its_value_is_refused(self):
        for script, *args in (("start.mjs", "a site for a bakery", "--scope"), ("start.mjs", "a site for a bakery", "--seed", "--json"), ("motion_tokens.mjs", "--action"),
                              ("uniqueness.mjs", "--direction"), ("direction_check.mjs", "--scope"), ("audit_page.mjs", "x.html", "--out"), ("force.mjs", "query", "a bakery", "--site"), ("feedback.mjs", "lessons", "--stage"), ("sketch_board.mjs", "x.html", "--wait")):
            with self.subTest(args):
                self.refused("needs a value", script, *args)

    def test_a_brief_without_words_does_not_open_a_job(self):
        for brief in ("?!...", "\U0001F642", "42"):
            with self.subTest(brief):
                self.refused("no words in the brief", "start.mjs", brief)
        self.assertFalse((self.dir / ".ff").exists())

    def test_an_answer_of_the_wrong_shape_is_named_where_it_is_wrong(self):
        def edit(**at):
            shutil.rmtree(self.dir / ".ff", True)
            (self.dir / ".ff").mkdir()
            for name in ("request", "direction", "concepts", "critic", "proposal", "plan"):
                doc = json.loads((BUILD / f"{name}.json").read_text(encoding="utf-8"))
                if name in at:
                    at[name](doc)
                (self.dir / ".ff" / f"{name}.json").write_text(json.dumps(doc), encoding="utf-8")

        def put(*path):
            *way, last, value = path
            def change(doc):
                for k in way:
                    doc = doc[k]
                doc[last] = value
            return change
        for name, change, says, script, args in (
                ("concepts", put("seeds", [None, "x"]), "seeds[0] is not an object", "concept_check.mjs", []),
                ("concepts", put("seeds", {"a": 1}), "seeds is not a list", "concept_check.mjs", []),
                ("concepts", put("treatments", 1, "execution", ["a"]), "treatments[1].execution[0] is not an object", "concept_check.mjs", []),
                ("direction", put("subject", "facts", "F1"), "subject.facts is not a list", "concept_check.mjs", []),
                ("direction", put("frames", [None]), "frames[0] is not an object", "direction_check.mjs", []),
                ("proposal", put("frames", 0, "imagery", "none"), "frames[0].imagery is not a list", "start.mjs", ["check-proposal", "--force"]),
                ("request", put("reading", None), "reading is missing", "start.mjs", ["check-proposal", "--force"]),
                ("request", put("recent", []), "recent is not an object", "start.mjs", ["check-proposal", "--force"]),
                ("request", put("spent", "x"), "spent is not a list", "start.mjs", ["check-proposal", "--force"]),
                ("plan", put("frames", None), "frames is missing", "start.mjs", ["choose", "A"]),
                ("plan", put("frames", [None]), "frames[0] is not an object", "start.mjs", ["show"]),
                ("plan", put("frames", {}), "it holds no plan", "force.mjs", ["packet", "--frame", "A"])):
            with self.subTest(says=says, script=script):
                edit(**{name: change})
                self.refused(says, script, *args)

    def test_a_job_opened_with_0_5_0_can_still_choose_its_frame(self):
        self.assertEqual(node("start.mjs", "A website for a pottery studio", "--deal", "--seed", "x", cwd=self.dir).returncode, 0)
        plan = self.dir / ".ff" / "plan.json"
        doc = json.loads(plan.read_text(encoding="utf-8"))
        doc.pop("limits")
        for f in doc["frames"]:
            f["type"].pop("files"), f["type"].pop("why", None), f["motion"].pop("character")
        plan.write_text(json.dumps(doc), encoding="utf-8")
        out = node("start.mjs", "choose", "A", "--css", "site", cwd=self.dir)
        self.assertEqual(out.returncode, 0, out.stderr[-400:])
        self.assertNotIn("undefined", out.stdout)
        self.assertIn("--ff-ground", (self.dir / "site" / "ff-tokens.css").read_text(encoding="utf-8"))

    def test_the_gate_stays_open_on_files_it_cannot_read(self):
        (self.dir / ".ff").mkdir()
        for text in ("[]", "null", '{ "broken": ', '{"frames": {}}', '{"frames": [null]}'):
            for name in ("plan", "request", "evidence", "gate", "direction"):
                (self.dir / ".ff" / f"{name}.json").write_text(text, encoding="utf-8")
            with self.subTest(text):
                self.refused("GATE: not yet", "gate.mjs", code=1)

    def test_a_page_that_is_not_there_is_not_audited(self):
        self.refused("no such file: nope.html", "audit_page.mjs", "nope.html")

    def test_a_build_s_own_inventory_is_played_without_being_asked_for(self):
        # "INTERACTIONS: PASS, 0 of 0" was what a build with an inventory got when --plan was forgotten.
        (self.dir / ".ff").mkdir()
        (self.dir / "page.html").write_text("<p>A page</p>", encoding="utf-8")
        (self.dir / ".ff" / "interactions.json").write_text("{}", encoding="utf-8")
        self.refused(".ff/interactions.json is not an inventory", "interaction_check.mjs", "page.html")

    def test_two_runs_in_one_second_do_not_share_a_folder(self):
        (self.dir / ".ff").mkdir()
        out = run([NODE, "--input-type=module", "-e", f"import {{ outDir }} from {json.dumps((SCRIPTS / 'evidence.mjs').as_uri())};"
                   "console.log(JSON.stringify([1, 2, 3].map(() => outDir('motion', 'page-2026-01-01T00-00-00'))))"], cwd=self.dir)
        self.assertEqual(out.returncode, 0, out.stderr[-400:])
        folders = json.loads(out.stdout)
        self.assertEqual(len(set(folders)), 3, folders)
        self.assertTrue(all(Path(f).is_dir() for f in folders))


if __name__ == "__main__":
    unittest.main()
