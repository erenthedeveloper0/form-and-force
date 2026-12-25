# SPDX-License-Identifier: MIT
"""The path that begins from the kit: the brief, the benchmark, the kit asked for every section, the first page and its ledger.

The fixture is one recorded job, a lighting designer's site: its facts, brief, words, choices and mapping; and one section
for a bakery's page that exists (section/). One class opens a browser. Standard library only."""
import json
import os
import re
import shutil
import tempfile
import unittest
from pathlib import Path

from support import NODE, ROOT, require, run

SCRIPTS = Path(ROOT, "skills", "form-and-force", "scripts")
KIT = Path(ROOT, "skills", "form-and-force", "assets", "kit")
FIXTURE = Path(ROOT, "tests", "fixtures", "kit-first")
PW = os.environ.get("FF_PLAYWRIGHT_DIR")
needs_browser = unittest.skipUnless(PW, "set FF_PLAYWRIGHT_DIR to a Playwright install to run the rendered tests")
BRIEF = "Make me a portfolio site for a theatre lighting designer."
PROMPTS = ("Make me a portfolio site.", "Create a modern creative studio website.", "Build an architecture portfolio.",
           "Design a premium SaaS website.", "Make a distinctive editorial website.")


def load(path):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


@require(NODE, "node")
class Job(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp(prefix="ff-kit-first-")
        self.ff = Path(self.dir, ".ff")
        self.env = {**os.environ, "FF_HISTORY": os.path.join(self.dir, "history.json"), "FF_LESSONS": os.path.join(self.dir, "lessons.json"), "FF_CHROMIUM_PATH": "/nowhere"}

    def tearDown(self):
        shutil.rmtree(self.dir, ignore_errors=True)

    def node(self, script, *args, cwd=None, code=None):
        out = run([NODE, str(SCRIPTS / script), *map(str, args)], cwd=cwd or self.dir, env=self.env)
        if code is not None:
            self.assertEqual(out.returncode, code, out.stdout[-3000:] + out.stderr[-1500:])
        return out

    def module(self, code):
        out = run([NODE, "--input-type=module", "-e", code.replace("@/", SCRIPTS.as_uri() + "/")], cwd=self.dir, env=self.env)
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)

    def edit(self, name, change):
        path = self.ff / f"{name}.json"
        doc = load(path)
        change(doc)
        path.write_text(json.dumps(doc), encoding="utf-8")

    def copy(self, *names):
        for name in names:
            shutil.copyfile(FIXTURE / f"{name}.json", self.ff / f"{name}.json")

    def started(self):
        self.node("start.mjs", BRIEF, "--seed", "a", code=0)
        self.copy("direction", "brief")

    def planned(self):
        self.started()
        self.node("start.mjs", "brief", "--css", "css/ff-tokens.css", code=0)
        self.copy("benchmark", "copy")

    def assembled(self):
        self.planned()
        self.copy("kit")
        return self.node("foundation.mjs", "assemble", "--out", "index.html", code=0)

    def rows(self, code=1):
        out = json.loads(self.node("foundation.mjs", "ledger", "--json", code=code).stdout)
        return {r["id"]: r for r in out["rows"]}, out


class Start(Job):
    def test_an_ordinary_request_begins_from_the_kit(self):
        for prompt in PROMPTS:
            with self.subTest(prompt=prompt), tempfile.TemporaryDirectory() as d:
                got = json.loads(self.node("activate.mjs", prompt, "--json", code=0).stdout)
                self.assertEqual((got["kind"], got["scope"]), ("site", "L"))
                self.node("start.mjs", prompt, "--no-history", cwd=d, code=0)
                self.assertTrue(load(Path(d, ".ff", "request.json"))["kitFirst"])
                self.assertEqual({p.name for p in Path(d, ".ff").iterdir()}, {"request.json", "direction.json", "brief.json", "gate.json"})
                step = json.loads(self.node("next.mjs", "--json", cwd=d, code=0).stdout)
                self.assertEqual((step["id"], step["stage"], step["of"]), ("read", 1, 9))

    def test_a_part_of_a_page_that_is_there_is_one_section(self):
        for prompt in ("Add a testimonials section to my homepage", "Put a FAQ on our website", "Redesign the pricing on our landing page",
                       "Add a pricing section to our scheduling tool's landing page: three plans, monthly and yearly"):
            got = json.loads(self.node("activate.mjs", prompt, "--json", code=0).stdout)
            self.assertEqual((got["kind"], got["scope"]), ("section", "M"), prompt)
        for prompt in ("Build a landing page with a pricing section and a testimonials section", "Make a landing page with a hero section for our new product site"):
            self.assertEqual(json.loads(self.node("activate.mjs", prompt, "--json", code=0).stdout)["scope"], "L", prompt)
        for prompt in ("Add an installation section to the docs page", "Add a section to the README about our website", "Add an index to the pricing table in our database",
                       "Write unit tests for the menu component on our site", "Fix the type error on the pricing page"):
            self.assertEqual(json.loads(self.node("activate.mjs", prompt, "--json", code=0).stdout)["kind"], "none", prompt)

    def test_a_section_has_no_benchmark_and_no_jury_and_the_long_way_is_still_there(self):
        self.node("start.mjs", "A pricing section for a scheduling tool", code=0)
        listed = self.node("next.mjs", "--all", code=0).stdout
        self.assertEqual(len(listed.strip().splitlines()), 7)
        self.assertNotIn("The bar", listed)
        self.assertNotIn("The judgement", listed)
        with tempfile.TemporaryDirectory() as d:
            self.node("start.mjs", BRIEF, "--explore", "--no-history", cwd=d, code=0)
            self.assertTrue(Path(d, ".ff", "concepts.json").exists())
            self.assertEqual(json.loads(self.node("next.mjs", "--json", cwd=d, code=0).stdout)["of"], 16)


class Brief(Job):
    def test_a_brief_that_holds_becomes_a_plan_tokens_and_a_benchmark(self):
        self.started()
        self.node("start.mjs", "brief", "--css", "css/ff-tokens.css", code=0)
        plan, card = load(self.ff / "plan.json"), load(self.ff / "benchmark.json")["card"]
        self.assertTrue(plan["kitFirst"])
        self.assertEqual(plan["source"], "kit-first")
        self.assertIn("Big Shoulders Display", Path(self.dir, "css", "ff-tokens.css").read_text(encoding="utf-8"))
        self.assertIn("Site of the Year", card["award"])
        self.assertTrue(card["official"].startswith("https://www.awwwards.com/"))

    def test_what_a_rival_could_sign_is_sent_back(self):
        faults = {
            "no fact under the idea": lambda b: b["idea"].update(fact="F99"),
            "a first idea nobody compared": lambda b: b["idea"].update(turnedDown=[]),
            "a line that could be anybody's": lambda b: b["idea"].update(line="A beautiful modern experience that tells our story"),
            "a moment without a trigger": lambda b: b["signature"].update(on=""),
            "no answer for reduced motion": lambda b: b["signature"].update(reduced=""),
        }
        for name, fault in faults.items():
            with self.subTest(name):
                shutil.rmtree(self.ff, ignore_errors=True)
                self.started()
                self.edit("brief", fault)
                self.node("start.mjs", "brief", code=1)
                self.assertFalse((self.ff / "plan.json").exists())

    def test_invented_or_thin_facts_are_sent_back(self):
        self.started()
        self.edit("direction", lambda d: d["subject"].update(facts=d["subject"]["facts"][:3]))
        self.assertIn("fact", self.node("start.mjs", "brief", code=1).stdout)


class Benchmark(Job):
    def offered(self):
        if not hasattr(Benchmark, "_offered"):
            Benchmark._offered = self.module("import { rank } from '@/benchmark.mjs'; console.log(JSON.stringify(rank({ site: 'portfolio', register: 'expressive', text: '' }).map((r) => r.winner.slug)))")
        return Benchmark._offered

    def test_only_the_official_list_makes_a_site_of_the_year(self):
        reg = load(SCRIPTS / "benchmarks.json")
        self.assertGreaterEqual(len({w["year"] for w in reg["winners"]}), 4, "winners come from several years")
        for w in reg["winners"]:
            with self.subTest(w["slug"]):
                self.assertEqual(w["official"], f"https://www.awwwards.com/sites/{w['slug']}")
                self.assertTrue(w["award"] and w["by"] and w["site"].startswith("http"))
                self.assertFalse([a for a in w["award"] if re.search(r"Month|Day|Honou?rable", a)], "another award is not this one")
                self.assertIn(w["state"], reg["states"], "what its address showed when it was read")
                if w.get("principles"):
                    self.assertTrue(w["leave"], "what must not be copied is said")
                else:
                    self.assertNotIn(w["slug"], self.offered(), "nobody could look at it, so there is nothing to learn from it")

    def test_a_category_award_is_not_passed_off_as_the_main_one(self):
        out = self.module("""import fs from 'node:fs'; import { limitsOf } from '@/benchmark.mjs'; import { fileURLToPath } from 'node:url';
const w = JSON.parse(fs.readFileSync(fileURLToPath(new URL('@/benchmarks.json')), 'utf8')).winners;
console.log(JSON.stringify(Object.fromEntries(w.map((x) => [x.slug, limitsOf(x, {}).join(' ')]))))""")
        self.assertIn("one category (Mobile Site of the Year); the main award of 2020 went to Pioneer", out["synchronized-studio"])
        self.assertNotIn("one category", out["igloo-inc"], "it won the main award too")
        self.assertNotIn("one category", out["orano"], "nobody knows which award it was, and the card says that instead")

    def test_the_card_may_not_claim_what_the_list_does_not_have(self):
        self.planned()
        self.node("benchmark.mjs", "check", code=0)
        self.edit("benchmark", lambda d: d["card"].update(award="Site of the Year 2019"))
        self.assertIn("the award of Lando Norris is", self.node("benchmark.mjs", "check", code=1).stdout)

    def test_the_user_decides_which_one_or_none(self):
        self.planned()
        self.node("benchmark.mjs", "use", "https://example.com/studio")
        card = load(self.ff / "benchmark.json")
        self.assertEqual(card["source"], "user-reference")
        self.assertIsNone(card["card"]["award"], "a reference the user named is not called a winner")
        self.edit("benchmark", lambda d: d["card"].update(award="Site of the Year 2024"))
        self.assertIn("official lists do not have it", self.node("benchmark.mjs", "check", code=1).stdout)
        self.assertNotEqual(self.node("benchmark.mjs", "none").returncode, 0, "no benchmark needs the user's words")
        self.node("benchmark.mjs", "none", "--because", "no reference please", code=0)
        self.node("benchmark.mjs", "check", code=0)

    def test_a_principle_becomes_something_of_this_client(self):
        self.planned()
        self.edit("benchmark", lambda d: [m.update(here="<the same principle, made of this client's own facts and material>") for m in d["map"][:2]])
        self.node("benchmark.mjs", "check", code=1)
        self.copy("benchmark")
        self.edit("benchmark", lambda d: d.update(map=d["map"][:1]))
        self.node("benchmark.mjs", "check", code=1)
        self.copy("benchmark")
        asked = self.node("benchmark.mjs", "ask", code=0).stdout
        self.assertIn("The page is not compared with it", asked)

    def test_the_choice_is_relevance_and_not_the_newest(self):
        got = {}
        for brief, site in (("A portfolio for a photographer", "portfolio"), ("A website for a software product", "saas"), ("A campaign site for a watch", "campaign"), ("An editorial magazine", "editorial")):
            got[site] = json.loads(self.node("benchmark.mjs", "select", brief, "--site", site, "--no-history", "--json", code=0).stdout)["card"]
        self.assertGreaterEqual(len({c["slug"] for c in got.values()}), 2, got)
        for c in got.values():
            self.assertTrue(c["why"])


class Retrieval(Job):
    def test_every_section_asks_and_gets_an_answer_of_its_own(self):
        self.planned()
        self.node("foundation.mjs", "plan", code=0)
        kit, words = load(self.ff / "kit.json"), load(self.ff / "copy.json")
        self.assertEqual([r["id"] for r in kit["sections"]], [s["id"] for s in words["sections"]])
        first = [r["candidates"][0]["id"] for r in kit["sections"] if r["candidates"]]
        self.assertGreaterEqual(len(first), 6)
        self.assertGreaterEqual(len(set(first)), len(first) - 1, "sections get different pieces")
        for r in kit["sections"]:
            for c in r["candidates"]:
                self.assertTrue(0 <= c["fit"] <= 100 and c["why"], c)
        self.assertEqual(load(self.ff / "force.json")["retrievals"][-1]["frame"], "page", "and the page asks once as a whole")

    def test_a_word_of_the_whole_brief_does_not_count_against_a_section(self):
        got = self.module("""
import { retrieve } from '@/sections.mjs'; import { fingerprint } from '@/force.mjs';
const row = { id: 'faq', section: 'faq', sees: 'six questions with their answers', job: 'answer what everybody asks', heading: 'Before you write', body: [] };
const ask = (brief) => retrieve(row, { base: fingerprint(brief, { site: 'portfolio', register: 'expressive', scope: 'L' }), used: [], parts: [], beside: [], recent: [], pictures: 0, webgl: false }).candidates[0];
console.log(JSON.stringify([ask('Make me a portfolio site.'), ask('Build an architecture portfolio.')].map(({ id, fit }) => ({ id, fit }))));""")
        self.assertEqual(got[0]["id"], got[1]["id"])
        self.assertLess(abs(got[0]["fit"] - got[1]["fit"]), 8, got)

    def test_one_section_can_be_asked_for_outside_a_build(self):
        for holds, kind, want in (("three plans, monthly and yearly", "pricing", "price-as-a-line"), ("six questions with their answers", "faq", "signed-answer"),
                                  ("four people with their names and years", "team", "as-wide-as-their-years"), ("the name and four places to go", "navigation", None)):
            out = json.loads(self.node("foundation.mjs", "ask", holds, "--as", kind, "--json", code=0).stdout)
            ids = [c["id"] for c in out["candidates"]]
            self.assertTrue(out["relevant"], f"{kind}: nothing fits")
            if want:
                self.assertEqual(ids[0], want)
        self.node("foundation.mjs", "ask", "a thing", "--as", "nonsense", code=2)

    def test_work_is_an_index_of_works(self):
        out = json.loads(self.node("foundation.mjs", "ask", "nine designs for the stage, each with a photograph and a year", "--as", "work", "--json", code=0).stdout)
        self.assertEqual(out["holds"][0], "archive")


class Choices(Job):
    def check(self, code):
        return self.node("foundation.mjs", "check", code=code).stdout

    def test_the_recorded_choices_hold(self):
        self.planned()
        self.copy("kit")
        self.check(0)

    def test_a_piece_that_fits_is_not_left_in_silence(self):
        self.planned()
        self.copy("kit")
        self.edit("kit", lambda d: next(r for r in d["sections"] if r["id"] == "open").update({"not": []}))
        self.assertIn("nothing says why not", self.check(1))

    def test_a_section_s_action_may_be_written_as_the_page_s_is(self):
        """Seen in a run: { label, then } in a row was "not written yet", and the agent went to read the source for why."""
        self.planned()
        self.edit("copy", lambda d: next(r for r in d["sections"] if r["id"] == "contact").update(action={"label": "Tell me the dates", "then": "An email opens"}))
        self.node("copy.mjs", "check", code=0)
        self.copy("kit")
        self.node("foundation.mjs", "assemble", "--out", "index.html", code=0)
        self.assertNotIn("[object Object]", Path(self.dir, "index.html").read_text(encoding="utf-8"))
        self.edit("copy", lambda d: next(r for r in d["sections"] if r["id"] == "contact").update(lead="<one sentence it adds>"))
        self.assertIn('"<one sentence it adds>" is still a slot', self.node("copy.mjs", "check", code=1).stdout)

    def test_opening_a_file_is_asked_for_and_is_not_a_choice(self):
        self.planned()
        self.copy("kit")
        self.edit("kit", lambda d: d.update(inspected={}))
        self.assertIn("never read", self.check(1))
        self.copy("kit")
        self.edit("kit", lambda d: next(r for r in d["sections"] if r["id"] == "work").update(take=""))
        self.assertIn("nothing chosen", self.check(1))

    def test_reading_one_fitting_piece_is_enough_to_turn_the_others_down(self):
        self.planned()
        self.copy("kit")
        row = next(r for r in load(self.ff / "kit.json")["sections"] if r["id"] == "open")
        read = lambda ids: self.edit("kit", lambda d: d["inspected"].clear() or d["inspected"].update({i: "2026-12-24" for i in [r["take"] for r in d["sections"]] + ids}))
        read([])
        self.assertIn("none of it was read", self.check(1))
        read([row["candidates"][1]["id"]])
        self.check(0)

    def test_a_page_that_leaves_the_kit_and_a_layout_used_twice(self):
        self.planned()
        self.copy("kit")
        def all_made_here(d):
            for r in d["sections"]:
                r.update(take="bespoke", because="made here for the sake of making it here", **{"not": [{"id": i, "why": "it is not what I had in mind"} for i in r["relevant"]]})
        self.edit("kit", all_made_here)
        self.assertIn("Start from it", self.check(1))
        self.copy("kit")
        self.edit("kit", lambda d: [r.update(take="two-clocks") for r in d["sections"] if r["id"] in ("how", "contact")])
        self.assertIn("one layout, once", self.check(1))


class Assembly(Job):
    def test_the_first_page_is_the_chosen_pieces_in_the_clients_tokens(self):
        out = self.assembled().stdout
        self.assertIn("foundation.mjs section", out, "the next step is to change it where it stands")
        page = Path(self.dir, "index.html").read_text(encoding="utf-8")
        css = Path(self.dir, "assets", "site.css").read_text(encoding="utf-8")
        for r in load(FIXTURE / "kit.json")["sections"]:
            self.assertIn(f'data-act="{r["id"]}"', page)
            if r["take"] != "bespoke":
                self.assertIn(f'data-from="{r["take"]}"', page)
                self.assertIn(f'[data-act="{r["id"]}"]', css)
        self.assertIn("I light plays", page)
        self.assertNotIn("data-ff-demo", page)
        self.assertEqual(len(re.findall(r"<h1\b", page)), 1)
        self.assertEqual(len(re.findall(r"<main\b", page)), 1)
        self.node("foundation.mjs", "assemble", "--out", "index.html", code=1)   # never over a page that is there

    def test_an_app_gets_one_fragment_for_each_section(self):
        self.planned()
        self.copy("kit")
        self.node("foundation.mjs", "assemble", "--as", "fragments", "--out", "src/sections", code=0)
        names = {p.name for p in Path(self.dir, "src", "sections").iterdir()}
        self.assertLessEqual({"work.html", "work.css", "contact.html", "base.css"}, names)
        rows, _ = self.rows()
        self.assertEqual(rows["work"]["level"], "raw", "the ledger reads fragments too")


class Ledger(Job):
    def change(self, section, how):
        css = Path(self.dir, "assets", "site.css")
        text = css.read_text(encoding="utf-8")
        got = json.loads(self.node("foundation.mjs", "section", section, "--json", code=0).stdout)
        old = got["styles"][0]["text"]
        self.assertIn(old, text)
        css.write_text(text.replace(old, how(old)), encoding="utf-8")

    def words(self, section):
        """The section's own words in place of every sample text."""
        page = Path(self.dir, "index.html")
        text = page.read_text(encoding="utf-8")
        old = json.loads(self.node("foundation.mjs", "section", section, "--json", code=0).stdout)["markup"]["text"]
        new = re.sub(r'alt="[^"]*"', 'alt="A lit stage"', re.sub(r">[^<>]*[A-Za-z][^<>]*<", ">Cue<", old))
        page.write_text(text.replace(old, new), encoding="utf-8")

    def test_what_was_assembled_is_raw_and_the_gate_says_so(self):
        self.assembled()
        rows, out = self.rows()
        self.assertEqual({rows[i]["level"] for i in ("work", "how", "me", "contact", "foot")}, {"raw"})
        self.assertEqual(out["totals"]["modified"], 0)
        gate = {c["id"]: c for c in json.loads(self.node("gate.mjs", "--json").stdout)["checks"]}
        self.assertTrue(gate["foundation"]["ok"], gate["foundation"])
        self.assertTrue(gate["assembled"]["ok"], gate["assembled"])
        self.assertFalse(gate["kit use"]["ok"])
        self.assertEqual(json.loads(self.node("next.mjs", "--json", code=0).stdout)["id"], "direct")

    def test_new_colours_are_not_a_redesign_and_moving_things_is(self):
        self.assembled()
        self.words("work")
        rows, out = self.rows()
        self.assertEqual(rows["work"]["level"], "dressed")
        self.assertTrue([i for i in out["issues"] if i["where"] == "work" and i["level"] == "fail"], "a loud section may not stay as it came")
        self.change("work", lambda css: re.sub(r"(\d+(?:\.\d+)?)(vw|px|%|fr|em)\b", lambda m: f"{float(m.group(1)) * 1.7:.2f}{m.group(2)}", css, count=14))
        rows, _ = self.rows()
        self.assertIn(rows["work"]["level"], ("adapted", "recomposed"))
        self.assertLess(rows["work"]["kept"], 0.85)

    def test_a_section_written_again_is_not_built_on_the_kit(self):
        self.assembled()
        got = json.loads(self.node("foundation.mjs", "section", "work", "--json", code=0).stdout)
        page, css = Path(self.dir, "index.html"), Path(self.dir, "assets", "site.css")
        page.write_text(page.read_text(encoding="utf-8").replace(got["markup"]["text"], '<section data-act="work" data-from="strips-that-open"><h2>Six shows, one cue from each</h2><p>Cue</p></section>'), encoding="utf-8")
        css.write_text(css.read_text(encoding="utf-8").replace(got["styles"][0]["text"], '[data-act="work"] { & h2 { font-size: 3.33rem; } }'), encoding="utf-8")
        rows, out = self.rows()
        self.assertEqual(rows["work"]["level"], "trace")
        self.assertIn("written again", next(i["text"] for i in out["issues"] if i["where"] == "work"))
        self.assertEqual(out["totals"]["integrated"], 4, "read and chosen is not used")

    def test_a_section_given_up_later_is_reported_as_what_it_was(self):
        self.assembled()
        self.edit("kit", lambda d: next(r for r in d["sections"] if r["id"] == "contact").update(take="bespoke", because="There is no server to send a form to, so the address stands alone, very large"))
        rows, out = self.rows()
        self.assertEqual((rows["contact"]["level"], rows["contact"]["began"]), ("bespoke", "form-and-what-follows"))
        self.assertEqual(out["totals"]["writtenAgain"], 1)
        self.assertNotIn("began", rows["open"], "this one was made here from the start")
        self.assertIn("began as form-and-what-follows", self.node("foundation.mjs", "ledger").stdout)

    def test_a_page_that_left_the_kit_is_told_once_and_told_what_to_do(self):
        self.assembled()
        def leave(d):
            for r in d["sections"]:
                if r["id"] != "work":
                    r.update(take="bespoke", because="Written again for this page from its own idea and its own drawing", **{"not": [{"id": i, "why": "it was where this began and is not any more"} for i in r["relevant"]]})
        self.edit("kit", leave)
        gate = {c["id"]: c for c in json.loads(self.node("gate.mjs", "--json").stdout)["checks"]}
        self.assertTrue(gate["foundation"]["ok"], "what was chosen was judged before there was a page")
        self.assertIn("contact (began as form-and-what-follows)", self.node("foundation.mjs", "ledger").stdout)
        self.assertFalse(gate["kit use"]["ok"])

    def test_the_gate_asks_for_the_parts_of_the_pieces_the_page_stands_on_now(self):
        self.assembled()
        def wanted():
            return self.module("import fs from 'node:fs'; import { wantedParts } from '@/foundation.mjs'; console.log(JSON.stringify(wantedParts(JSON.parse(fs.readFileSync('.ff/kit.json', 'utf8')))))")
        self.assertIn("form-states", wanted())
        self.assertIn("form-states", load(self.ff / "plan.json")["chosen"]["kit"])
        self.edit("kit", lambda d: next(r for r in d["sections"] if r["id"] == "contact").update(**{"not": [{"id": "form-states", "why": "There is no server to send to, so nothing is sent"}]}))
        self.assertNotIn("form-states", wanted(), "turned down with a reason")
        self.copy("kit")
        self.edit("kit", lambda d: next(r for r in d["sections"] if r["id"] == "contact").update(take="bespoke", because="There is no server to send a form to, so the address stands alone, very large"))
        self.assertNotIn("form-states", wanted(), "gone with its section")
        self.assertNotIn("form-states", next(c for c in json.loads(self.node("gate.mjs", "--json").stdout)["checks"] if c["id"] == "kit")["text"])

    def test_a_page_that_is_there_is_not_called_missing_when_a_choice_is_open(self):
        self.assembled()
        self.edit("kit", lambda d: next(r for r in d["sections"] if r["id"] == "work").update(because=""))
        gate = {c["id"]: c for c in json.loads(self.node("gate.mjs", "--json").stdout)["checks"]}
        self.assertFalse(gate["foundation"]["ok"])
        self.assertTrue(gate["assembled"]["ok"], gate["assembled"])

    def test_a_section_is_handed_over_with_the_lines_it_stands_on(self):
        self.assembled()
        first = json.loads(self.node("foundation.mjs", "section", "--json", code=0).stdout)
        self.assertEqual(first["row"]["id"], "work", "the loud one first; the opening is made here in this job")
        lines = Path(self.dir, first["styles"][0]["file"]).read_text(encoding="utf-8").splitlines()
        self.assertIn('[data-act="work"]', lines[first["styles"][0]["from"] - 1])
        told = self.node("foundation.mjs", "section", "contact", code=0).stdout
        self.assertIn(next(r["change"] for r in load(FIXTURE / "kit.json")["sections"] if r["id"] == "contact"), told)
        self.assertIn("Tell me the dates", told)
        self.assertRegex(told, r"markup: index\.html:\d+-\d+")


class Section(Job):
    """One part, for a page that is there: it takes that page's look, and leaves the page alone."""
    ASK = "Add a testimonials section to my homepage"

    def setUp(self):
        super().setUp()
        Path(self.dir, "src").mkdir()
        Path(self.dir, "src", "styles.css").write_text(":root { --ink: #1d2a24; --paper: #f4f1e8; --accent: #b4461f; --font-display: Bricolage, sans-serif; --font-body: Inter, sans-serif; --dur-quick: 90ms; }\nbody { margin: 0; }\n", encoding="utf-8")
        self.said = self.node("start.mjs", self.ASK, "--seed", "a", code=0).stdout
        for name in ("direction", "brief"):
            shutil.copyfile(FIXTURE / "section" / f"{name}.json", self.ff / f"{name}.json")

    def test_it_is_compared_with_a_section_and_not_with_a_page(self):
        self.assertIn("three cards with a round portrait", self.said)
        self.assertNotIn("video hero", self.said)
        out = self.node("start.mjs", "Build a section that explains our recycling programme", "--force", code=0).stdout
        self.assertRegex(out, r"Keywords read: .* · M\.")

    def test_the_brief_of_a_section_becomes_a_plan_in_the_look_of_the_page(self):
        self.node("start.mjs", "brief", "--css", "src/ff-tokens.css", code=0)
        plan, css = load(self.ff / "plan.json"), Path(self.dir, "src", "ff-tokens.css").read_text(encoding="utf-8")
        self.assertEqual((plan["scope"], plan["kitFirst"]), ("M", True))
        self.assertIn("--ff-ground: var(--paper);", css)
        self.assertNotIn("--font-display:", css, "the page has a name for it: written again it would point at itself")
        self.assertNotIn("--dur-quick:", css)
        self.assertIn("--dur-press:", css)

    def test_the_styles_that_are_there_are_never_written_over(self):
        before = Path(self.dir, "src", "styles.css").read_text(encoding="utf-8")
        out = self.node("start.mjs", "brief", "--css", "src/styles.css", code=1)
        self.assertIn("give --css another name", out.stderr)
        self.assertEqual(Path(self.dir, "src", "styles.css").read_text(encoding="utf-8"), before)
        self.assertFalse((self.ff / "plan.json").exists(), "nothing is half done")

    def test_as_fragments_it_brings_no_rules_for_the_page(self):
        self.node("start.mjs", "brief", "--css", "src/ff-tokens.css", code=0)
        shutil.copyfile(FIXTURE / "section" / "copy.json", self.ff / "copy.json")
        self.node("copy.mjs", "check", code=0)
        self.node("foundation.mjs", "plan", code=0)
        self.node("foundation.mjs", "open", "letter-on-its-paper", code=0)
        self.edit("kit", lambda d: d["sections"][0].update(take="letter-on-its-paper", because="Each regular speaks in a voice of their own, one at a time", change="The hour leads at the left edge, the paper goes and the ground is the page",
                                                          **{"not": [{"id": "said-by-each", "why": "Four mastheads would be invented for four neighbours"}]}))
        self.node("foundation.mjs", "assemble", "--as", "fragments", "--out", "src/sections", code=0)
        self.assertEqual(sorted(os.listdir(Path(self.dir, "src", "sections"))), ["testimonial.css", "testimonial.html"])
        self.assertTrue(Path(self.dir, "assets", "ff-kit", "ff-kit.css").exists(), "the folder of fragments is deleted at the end, and what the page loads is not in it")
        css = Path(self.dir, "src", "sections", "testimonial.css").read_text(encoding="utf-8")
        self.assertNotRegex(css, r"(?m)^(?:html|body)\b")
        self.assertIn("font-family: var(--font-text)", css.splitlines()[0])
        self.assertIn("heading: Six o", Path(self.dir, "src", "sections", "testimonial.html").read_text(encoding="utf-8"), "the piece has no heading, so the words say where it is to go")


class Grounds(unittest.TestCase):
    # Closed days are meant to be faint; a name stands above its own bar; white words stand over a photograph.
    MEANT = {"days-and-hours", "programme-score", "strata-bands"}

    @needs_browser
    def test_every_layout_can_be_read_on_a_light_and_on_a_dark_site(self):
        out = run([NODE, str(FIXTURE / "ink.mjs"), str(SCRIPTS)])
        self.assertEqual(out.returncode, 0, out.stderr[-1500:])
        got = json.loads(out.stdout)
        self.assertGreater(got["measured"], 1500, "a page with nothing on it has nothing faint")
        self.assertEqual([(f["id"], f["on"], f["texts"]) for f in got["faint"] if f["id"] not in self.MEANT], [])


class Judging(Job):
    def test_the_jury_answers_for_the_bar_and_for_the_kit(self):
        self.planned()
        blank = json.loads(self.node("jury_score.mjs", "template", "--scope", "L", code=0).stdout)
        self.assertEqual(len(blank["bar"]), len(load(FIXTURE / "benchmark.json")["map"]))
        self.assertIn("taken", blank["kitTest"])

    def test_without_a_second_agent_the_last_stage_can_still_be_done(self):
        for name in ("SKILL.md", "scripts/next.mjs", "scripts/gate.mjs", "references/jury.md"):
            self.assertIn("cold-self", Path(ROOT, "skills", "form-and-force", name).read_text(encoding="utf-8"), name)
        self.assertIn("juror: juror.context", (SCRIPTS / "jury_score.mjs").read_text(encoding="utf-8"), "and the gate says who judged")

    def test_the_kit_and_an_earlier_project_are_two_limits(self):
        source = (SCRIPTS / "uniqueness.mjs").read_text(encoding="utf-8")
        self.assertRegex(source, r"UNMOVED = 0\.92")
        self.assertIn("kitFirst", source)


class NewSections(unittest.TestCase):
    IDS = ("said-in-one-line", "sign-on-the-door", "menu-is-a-page", "bar-with-its-drawers", "as-wide-as-their-years", "the-question-stays", "notes-beside-the-line")

    def test_each_is_in_the_catalogue_in_the_grammar_and_original(self):
        entries = {e["id"]: e for e in load(SCRIPTS / "catalog.json")["entries"]}
        layouts = {l.get("kit") for l in load(SCRIPTS / "grammar.json")["layouts"]}
        for name in self.IDS:
            with self.subTest(name):
                self.assertNotIn("origin", entries[name])
                self.assertIn(name, layouts)
                html = Path(KIT, "sections", f"{name}.html").read_text(encoding="utf-8")
                self.assertIn("prefers-reduced-motion", html) if "transition" in html else None
                self.assertRegex(html, r"@media \(max-width")


if __name__ == "__main__":
    unittest.main()
