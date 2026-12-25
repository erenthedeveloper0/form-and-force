# SPDX-License-Identifier: MIT
"""The comparison with plain Claude may spend money only up to what was allowed, and its judge must not know who made what.
No session is started here: `claude` is a small script that answers as the real one does."""
import argparse
import json
import os
import shutil
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import support  # noqa: F401  (puts tooling/ on the path)
import side_by_side as sbs


class Money(unittest.TestCase):
    def setUp(self):
        self.out = Path(tempfile.mkdtemp(prefix="ff-sbs-"))
        self.addCleanup(shutil.rmtree, self.out, True)

    def args(self, **kw):
        return argparse.Namespace(**{"out": self.out, "confirm_paid": True, "ceiling": 5.0, "model": "opus", "timeout": 1, **kw})

    def fake(self, body):
        """A `claude` that only prints."""
        bin_ = self.out / "bin"
        bin_.mkdir(exist_ok=True)
        f = bin_ / "claude"
        f.write_text("#!/bin/sh\n" + body, encoding="utf-8")
        f.chmod(0o755)
        return mock.patch.dict(os.environ, {"PATH": f"{bin_}{os.pathsep}{os.environ['PATH']}"})

    def test_nothing_is_paid_without_a_yes_and_a_ceiling(self):
        for kw in ({"confirm_paid": False}, {"ceiling": None}):
            with self.assertRaises(SystemExit):
                sbs.allowance(self.args(**kw), 1)

    def test_a_session_gets_what_is_left_and_then_none(self):
        sbs.book(self.out, {"id": "a", "what": "x", "usd": 4.2})
        self.assertAlmostEqual(sbs.allowance(self.args(), 3), 0.8)
        sbs.book(self.out, {"id": "b", "what": "y", "usd": 0.78})
        with self.assertRaises(SystemExit):
            sbs.allowance(self.args(), 3)

    def test_the_limit_is_reserved_before_and_settled_after(self):
        seen = self.out / "seen"
        with self.fake(f"cp {self.out}/spend.jsonl {seen}\necho '" + json.dumps({"type": "result", "subtype": "success", "total_cost_usd": 0.4, "num_turns": 3}) + "'\n"):
            _, row = sbs.session(self.args(), "p", self.out / "site", 2.0, "build")
        self.assertEqual(json.loads(seen.read_text())["usd"], 2.0, "what is still running counts in full")
        self.assertEqual((row["usd"], round(sbs.spent(self.out), 2)), (0.4, 0.4))

    def test_a_session_that_dies_costs_its_whole_limit(self):
        with self.fake("exit 1\n"):
            _, row = sbs.session(self.args(), "p", self.out / "site", 2.0, "build")
        self.assertEqual(sbs.spent(self.out), 2.0)
        self.assertIn("no result", row["ended"])


class Briefs(unittest.TestCase):
    def test_the_briefs_are_one_plain_line_and_the_same_for_both(self):
        self.assertEqual({b["id"] for b in sbs.BRIEFS["briefs"]}, {"architecture", "developer", "ai", "agency", "publication", "shop", "personal", "product"})
        for b in sbs.BRIEFS["briefs"]:
            self.assertLess(len(b["prompt"]), 160)
            self.assertNotIn("Form & Force", b["prompt"] + sbs.BRIEFS["suffix"])


if __name__ == "__main__":
    unittest.main()
