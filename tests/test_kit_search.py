# SPDX-License-Identifier: MIT
"""How well `kit.mjs find` understands people. tests/kit_needs.json holds some hundred and sixty wishes in plain words, what should
come up for each, and the ones that must be refused. Prints what was missed, so that the catalogue can be mended by its words."""
import json
import unittest
from pathlib import Path

from support import NODE, ROOT, SCRIPTS, load, require, run

NEEDS = load(Path(ROOT, "tests", "kit_needs.json"))
SETS = ("tuned", "held", "fresh", "sites", "whole")
ASK = """
import fs from 'node:fs';
const { answers } = await import(process.argv[1]);
const needs = JSON.parse(fs.readFileSync(0, 'utf8'));
console.log(JSON.stringify(needs.map((n) => { const r = answers(n, { n: 5 }); return { good: r.good.map((e) => e.id), near: r.near.map((e) => e.id), place: r.place, byHand: !!r.byHand }; })));
"""


@require(NODE, "node")
class Search(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.wishes = [(s, w) for s in SETS for w in NEEDS[s]]
        out = run([NODE, "--input-type=module", "-e", ASK, (SCRIPTS / "kit.mjs").as_uri()], input=json.dumps([w["need"] for _, w in cls.wishes]))
        assert out.returncode == 0, out.stderr
        cls.got = list(zip(cls.wishes, json.loads(out.stdout)))

    def test_the_sets_ask_for_things_that_exist_and_repeat_nothing(self):
        ids = {e["id"] for e in load(SCRIPTS / "catalog.json")["entries"]}
        for s in SETS:
            self.assertEqual(len(NEEDS[s]), len({w["need"] for w in NEEDS[s]}), s)
        for _, w in self.wishes:
            self.assertLessEqual(set(w.get("any", [])), ids, w["need"])
            self.assertTrue(w.get("any") or w.get("none") or w.get("place"), w["need"])

    def test_what_is_wanted_is_among_the_first_three(self):
        missed = [f'{w["need"]} -> {g["good"][:3] or "nothing"}' for (_, w), g in self.got if w.get("any") and not set(w["any"]) & set(g["good"][:3])]
        self.assertEqual(missed, [])

    def test_it_is_usually_the_first(self):
        asked = [(w, g) for (_, w), g in self.got if w.get("any")]
        first = sum(g["good"][:1] != [] and g["good"][0] in w["any"] for w, g in asked)
        self.assertGreaterEqual(first / len(asked), 0.85, f"{first} of {len(asked)}")

    def test_what_the_kit_has_no_business_with_is_refused(self):
        wrong = [f'{w["need"]} -> {g["good"]}' for (_, w), g in self.got if w.get("none") and g["good"]]
        self.assertEqual(wrong, [])

    def test_a_wide_wish_is_answered_with_a_place(self):
        wrong = [f'{w["need"]} -> {g["place"]}' for (_, w), g in self.got if w.get("place") and g["place"] != w["place"]]
        self.assertEqual(wrong, [])

    def test_no_entry_comes_up_for_everything(self):
        """An entry with too many words in it answers every question, and then the search says nothing."""
        for i in {i for _, g in self.got for i in g["good"][:1]}:
            self.assertLessEqual(sum(g["good"][:1] == [i] for _, g in self.got), 7, i)


DESCRIBED = """
import fs from 'node:fs';
const { candidates, needsOf } = await import(process.argv[1]);
const needs = JSON.parse(fs.readFileSync(0, 'utf8'));
console.log(JSON.stringify(needs.map((n) => { const r = candidates(n, {}); return { good: r.good.map((e) => e.id), all: [...r.good, ...r.more].map((e) => e.id) }; })));
"""


@require(NODE, "node")
class Plans(unittest.TestCase):
    """The reader ranks: `find` has to put a sentence about the right entry in front of them, not to guess which it is."""

    @classmethod
    def setUpClass(cls):
        cls.got = {}
        for name in ("scroll", "plans", "signature"):
            out = run([NODE, "--input-type=module", "-e", DESCRIBED, (SCRIPTS / "kit.mjs").as_uri()], input=json.dumps([w["need"] for w in NEEDS[name]]))
            assert out.returncode == 0, out.stderr
            cls.got[name] = list(zip(NEEDS[name], json.loads(out.stdout)))

    def test_what_a_plan_wants_is_described_in_the_answer(self):
        for name, got in self.got.items():
            missed = [f'{w["need"]} -> {g["all"]}' for w, g in got if w.get("any") and not set(w["any"]) & set(g["all"])]
            wanted = sum(bool(w.get("any")) for w, _ in got)
            self.assertLessEqual(len(missed), wanted * 0.15, f"{name}: {missed}")

    def test_most_of_what_the_kit_cannot_do_is_refused(self):
        for name, got in self.got.items():
            wrong = [f'{w["need"]} -> {g["good"]}' for w, g in got if w.get("none") and g["good"]]
            self.assertLessEqual(len(wrong), 1, f"{name}: {wrong}")

    def test_what_is_better_written_by_hand_is_said_beside_what_the_kit_has(self):
        """Something that left the kit answers part of the need: one line says how to write it, and the parts stay first."""
        out = run([NODE, str(SCRIPTS / "kit.mjs"), "find", "a wet road lit by a lamp that follows the pointer"]).stdout
        self.assertRegex(out.split("\n")[0], r"^  raking-light ")
        self.assertIn("Or in a few lines of your own (", out)

    def test_the_answer_stays_short_enough_to_read(self):
        for got in self.got.values():
            for w, g in got:
                self.assertLessEqual(len(g["all"]), 12, w["need"])


if __name__ == "__main__":
    unittest.main()
