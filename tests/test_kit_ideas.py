# SPDX-License-Identifier: MIT
"""The experiments of the kit: each says what one needs to think it further, none can pass for a finished part, they are found
by what somebody wants, and they stay out of the answers about parts. What only a page shows is played in a browser
(FF_PLAYWRIGHT_DIR)."""
import json
import os
import re
import shutil
import tempfile
import unittest
from collections import Counter
from pathlib import Path

from support import KIT, NODE, ROOT, SCRIPTS, SKILL, load, node, playwright_dir, require, run

BOOK = load(SCRIPTS / "catalog.json")
IDEAS = [e for e in BOOK["entries"] if e["kind"] == "idea"]
PARTS = [e for e in BOOK["entries"] if e["kind"] != "idea"]
NEEDS = load(Path(ROOT, "tests", "kit_needs.json"))
WHERE = "opening way first about services work proof action end".split()
# Decided against by the owner of the collection: they do not come back by a file, an entry or a sentence.
LEFT_OUT = ("vane-in-the-bar", "stitch-dial", "tuned-list", "margin-log", "read-off-the-scale", "taken-by-the-wind")
PW = playwright_dir()


def html(e):
    return (SKILL / e["source"]).read_text(encoding="utf-8")


class Catalogue(unittest.TestCase):
    def test_every_kind_says_how_far_it_has_come(self):
        self.assertEqual(set(BOOK["kinds"]), {e["kind"] for e in BOOK["entries"]})
        self.assertEqual({k: v["state"] for k, v in BOOK["kinds"].items()}, {"moment": "checked part", "surface": "checked part", "section": "complete section", "idea": "experiment"})

    def test_every_place_of_a_page_has_some_and_none_has_all(self):
        first = Counter(e["place"][0] for e in IDEAS)
        self.assertEqual(set(first), set(WHERE))
        self.assertTrue(all(2 <= n <= 4 for n in first.values()), first)

    def test_an_experiment_says_what_one_needs_to_think_it_further(self):
        ids = {e["id"] for e in BOOK["entries"]}
        for e in IDEAS:
            with self.subTest(e["id"]):
                for field in ("build", "weak", "leave", "after", "access", "cost"):
                    self.assertGreater(len(e[field]), 2, field)
                self.assertGreaterEqual(len(e["build"]), 80, "how its engine works, so that it can be built with another picture")
                self.assertGreaterEqual(len(e["elsewhere"]), 3, "what it could be for others")
                self.assertGreaterEqual(min(len(e["flat"]), len(e["prove"])), 2)
                self.assertGreaterEqual(len(e["rather"]), 2)
                self.assertLessEqual(set(e["rather"]) | set(e.get("joins", {})), ids - {e["id"]})
                self.assertFalse({"voice", "markup", "gsap", "webgl"} & set(e), "it is not a part and does not say that it is one")

    def test_what_was_left_out_stays_out(self):
        said = json.dumps(BOOK, ensure_ascii=False) + "".join(p.read_text(encoding="utf-8") for p in (SKILL / "references").glob("*.md"))
        for i in LEFT_OUT:
            self.assertNotIn(i, said)
            self.assertFalse(list(KIT.rglob(f"{i}.*")), i)


class Pages(unittest.TestCase):
    def test_each_page_says_what_it_is_before_it_says_anything_else(self):
        for e in IDEAS:
            with self.subTest(e["id"]):
                page = html(e)
                head = re.search(r"<!-- (.*?) -->", page, re.S)[1]
                self.assertLess(page.index("<!-- "), 400)
                self.assertIn(f'Kit idea "{e["id"]}", an experiment to think from and not a part to install. {e["does"]}.', head)
                self.assertIn(e["build"], head)
                self.assertIn(e["after"], head)
                self.assertIn(f"<title>Idea: {e['id']}</title>", page)
                self.assertIn(f'data-ff-idea="{e["id"]}"', page, "kit.mjs check knows it on somebody's site")
                self.assertNotIn('data-ff="', page, "it does not mount a part")

    def test_a_page_stands_alone(self):
        for e in IDEAS:
            with self.subTest(e["id"]):
                page = html(e)
                self.assertEqual(re.findall(r"<script[^>]+src=", page), [], "no library, no build step")
                for url in re.findall(r"""(?:src|href)=["'](https?://[^"']+)""", page):
                    self.assertRegex(url, r"^https://fonts\.(googleapis|gstatic)\.com")
                for picture in set(re.findall(r"\.\./photographs/([\w.-]+\.webp)", page)):
                    self.assertTrue((KIT / "photographs" / picture).is_file(), picture)
                self.assertIn("prefers-reduced-motion", page)
                self.assertIn('name="viewport"', page)


@require(NODE, "node")
class Command(unittest.TestCase):
    def ask(self, code, data):
        out = run([NODE, "--input-type=module", "-e", f"import fs from 'node:fs'; const kit = await import(process.argv[1]); const data = JSON.parse(fs.readFileSync(0, 'utf8')); console.log(JSON.stringify({code}));", (SCRIPTS / "kit.mjs").as_uri()], input=json.dumps(data))
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)

    def test_an_experiment_is_found_by_what_somebody_wants(self):
        got = self.ask("data.map((n) => kit.experiments(n, 3).map((e) => e.id))", [w["need"] for w in NEEDS["ideas"]])
        missed = [f'{w["need"]} -> {g}' for w, g in zip(NEEDS["ideas"], got) if not set(w["any"]) & set(g)]
        self.assertEqual(missed, [])
        self.assertEqual({i for w in NEEDS["ideas"] for i in w["any"]}, {e["id"] for e in IDEAS}, "each is asked for")

    def test_it_never_stands_among_the_parts(self):
        """What was only tried must not push what has been checked out of an answer."""
        needs = [w["need"] for name in ("fresh", "signature", "ideas") for w in NEEDS[name]]
        ideas = {e["id"] for e in IDEAS}
        for need, got in zip(needs, self.ask("data.map((n) => { const r = kit.candidates(n, {}); return [...r.good, ...r.more].map((e) => e.id); })", needs)):
            self.assertFalse(ideas & set(got), need)
        for need, got in zip(needs, self.ask("data.map((n) => kit.experiments(n, 2).map((e) => e.kind))", needs)):
            self.assertLessEqual(len(got), 2, need)
            self.assertLessEqual(set(got), {"idea"}, need)

    def test_software_nobody_wants_to_play_with_gets_no_toy(self):
        needs = [w["need"] for name in SETS_WITH_REFUSALS for w in NEEDS[name] if w.get("none")]
        got = self.ask("data.map((n) => kit.experiments(n, 2).map((e) => e.id))", needs)
        offered = [f"{n} -> {g}" for n, g in zip(needs, got) if g]
        self.assertLessEqual(len(offered), len(needs) * 0.25, offered)

    def test_a_place_that_had_nothing_now_has_an_answer(self):
        for need, place, ids in (("why should anybody believe us", None, ()), ("client logos", "Tried once", ("labels-on-the-trunk",)), ("what we offer", "What is offered", ("stem-fan", "shared-ground")), ("an unusual call to action", "Tried once", ("two-wheels", "hands-that-sweep"))):
            out = node("kit.mjs", "find", need)
            self.assertEqual(out.returncode, 0, out.stderr)
            if place:
                self.assertIn(place, out.stdout, need)
            for i in ids:
                self.assertIn(f"{i} (experiment", out.stdout, need)

    def test_show_gives_the_engine_the_weak_point_and_three_other_things_it_could_be(self):
        for e in (IDEAS[0], IDEAS[-1]):
            out = node("kit.mjs", "show", e["id"])
            self.assertEqual(out.returncode, 0, out.stderr)
            for said in (e["build"], e["weak"], e["leave"], e["after"], *e["elsewhere"].values(), *e["flat"], *e["prove"], str((SKILL / e["source"]).resolve())):
                self.assertIn(said, out.stdout)
            self.assertTrue(out.stdout.startswith(f"{e['id']} (experiment): {e['does']}"))
            self.assertIn("Build your own from it", out.stdout)

    def test_it_cannot_be_installed(self):
        with tempfile.TemporaryDirectory(prefix="ff-idea-") as d:
            out = node("kit.mjs", "add", "stem-fan", cwd=d)
            self.assertEqual(out.returncode, 2)
            self.assertIn("an experiment: something to think further and build anew, not a part to install", out.stderr)
            self.assertEqual(os.listdir(d), [])

    def test_the_list_keeps_them_apart_and_together(self):
        out = node("kit.mjs", "look").stdout
        group = out[out.index("Tried once"):].split("\n\n")[0]
        for e in IDEAS:
            self.assertIn(f"  {e['id']} (experiment, {e['place'][0]}): {e['does']}", group)
        for e in PARTS:
            self.assertNotIn(f"  {e['id']} (", group)

    def test_neither_the_kit_nor_the_library_knows_the_example_sites(self):
        """examples/ is for people to look at. A site that was made with the skill is no source for the next one."""
        self.assertNotRegex((SCRIPTS / "catalog.json").read_text(encoding="utf-8"), r"examples/\d")
        for folder in ("references", "library"):
            for f in (SKILL / folder).rglob("*.*"):
                if f.suffix in (".md", ".json"):
                    self.assertNotRegex(f.read_text(encoding="utf-8"), r"examples/\d", f.name)


SETS_WITH_REFUSALS = ("tuned", "held", "fresh", "sites", "whole", "signature")


@unittest.skipUnless(PW and NODE, "set FF_PLAYWRIGHT_DIR to a Playwright install to run the rendered tests")
class Played(unittest.TestCase):
    def test_every_experiment_plays_wide_on_a_phone_and_still(self):
        out = run([NODE, str(Path(__file__).parent / "fixtures" / "kit-ideas" / "play.mjs"), str(SCRIPTS), *[e["id"] for e in IDEAS]], env={**os.environ, "FF_PLAYWRIGHT_DIR": PW}, timeout=240)
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        got = json.loads(out.stdout.strip().splitlines()[-1])
        self.assertEqual(set(got), {e["id"] for e in IDEAS})
        for i, ways in got.items():
            for way, r in ways.items():
                with self.subTest(idea=i, way=way):
                    self.assertEqual(r["errors"], [])
                    self.assertGreaterEqual(r["seen"], 12, "there is something to read")
                    self.assertLessEqual(r["wide"], 1, "nothing runs out at the side")
                    self.assertEqual(r["controls"], 0, "every control has a name")

    def test_a_page_that_is_still_the_experiment_is_not_finished(self):
        with tempfile.TemporaryDirectory(prefix="ff-idea-") as d:
            shutil.copy2(KIT / "ideas" / "footnote-bar.html", Path(d, "index.html"))
            out = run([NODE, str(SCRIPTS / "kit.mjs"), "check", str(Path(d, "index.html")), "--widths", "1280", "--out", str(Path(d, "out"))], env={**os.environ, "FF_PLAYWRIGHT_DIR": PW}, timeout=120)
            self.assertEqual(out.returncode, 1, out.stdout + out.stderr)
            self.assertIn("still the kit's experiment footnote-bar", out.stdout)


if __name__ == "__main__":
    unittest.main()
