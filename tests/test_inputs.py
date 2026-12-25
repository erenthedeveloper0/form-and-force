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
TRACE = re.compile(r"^\s+at .+:\d+", re.M)


def node(script, *args, cwd):
    return run([NODE, str(SCRIPTS / script), *map(str, args)], cwd=cwd, env={**os.environ, "FF_LIBRARY": str(Path(cwd, "library"))})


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
        for script, args in (("kit.mjs", ["list"]), ("assets.mjs", ["credits"]), ("motion_tokens.mjs", ["--action", "dab"]), ("slop_scan.mjs", ["."]),
                             ("inspect_repo.mjs", ["."]), ("contact_sheet.mjs", ["."]), ("audit_page.mjs", ["x.html"]), ("browser.mjs", ["doctor"]), ("palette.mjs", []),
                             ("motion_strip.mjs", ["x.html"]), ("interaction_check.mjs", ["x.html"]), ("look.mjs", ["x.html"]), ("library.mjs", ["find", "a bakery"]), ("draw.mjs", ["list"])):
            with self.subTest(script):
                self.refused("unknown option --bogus", script, *args, "--bogus")
        self.assertFalse((self.dir / ".ff").exists(), "nothing was started on the way")

    def test_an_option_without_its_value_is_refused(self):
        for script, *args in (("motion_tokens.mjs", "--action"), ("audit_page.mjs", "x.html", "--out"), ("look.mjs", "x.html", "--at"), ("library.mjs", "find", "a bakery", "--role"),
                              ("kit.mjs", "find", "a bakery", "--kind"), ("slop_scan.mjs", ".", "--allow"), ("assets.mjs", "search", "stair", "--count")):
            with self.subTest(args):
                self.refused("needs a value", script, *args)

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
        out = run([NODE, "--input-type=module", "-e", f"import {{ outDir }} from {json.dumps((SCRIPTS / 'output.mjs').as_uri())};"
                   "console.log(JSON.stringify([1, 2, 3].map(() => outDir('motion', 'page-2026-01-01T00-00-00'))))"], cwd=self.dir)
        self.assertEqual(out.returncode, 0, out.stderr[-400:])
        folders = json.loads(out.stdout)
        self.assertEqual(len(set(folders)), 3, folders)
        self.assertTrue(all(Path(f).is_dir() for f in folders))


if __name__ == "__main__":
    unittest.main()
