# SPDX-License-Identifier: MIT
"""Tests for taste: the brief written before the first sketch, the library of moves, and the measures.

The recorded brief in tests/fixtures/proposals/ceramics is a real one. Each failing case is that brief with one thing
changed, so a test shows the smallest step from what holds to what is refused, and that the refusal says why.
"""
import json
import os
import shutil
import tempfile
import unittest
from pathlib import Path

from support import NODE, ROOT, playwright_dir, require, run

SKILL = Path(ROOT, "skills", "form-and-force")
SCRIPTS = SKILL / "scripts"
FIXTURE = Path(ROOT, "tests", "fixtures", "proposals", "ceramics")
PAGES = Path(ROOT, "tests", "fixtures", "pages")
PW = playwright_dir()
needs_browser = unittest.skipUnless(PW, "set FF_PLAYWRIGHT_DIR to a Playwright install to run the rendered tests")


def load(p):
    return json.loads(Path(p).read_text(encoding="utf-8"))


def node(script, *args, cwd=None, env=None):
    full = {**os.environ, "FF_HISTORY": os.path.join(tempfile.gettempdir(), "ff-test-history-none.json"), **(env or {})}
    return run([NODE, str(SCRIPTS / script), *map(str, args)], cwd=cwd, env=full)


def module(code, *args, env=None, cwd=None):
    """Run a few lines against the modules themselves; the last expression printed is JSON."""
    out = run([NODE, "--input-type=module", "-e", code.replace("@/", SCRIPTS.as_uri() + "/"), *map(str, args)], env={**os.environ, **(env or {})}, cwd=cwd)
    assert out.returncode == 0, out.stderr
    return json.loads(out.stdout)


class Build(unittest.TestCase):
    """A project folder with the recorded proposal, and its taste brief, in it."""

    def setUp(self):
        self.dir = tempfile.mkdtemp(prefix="ff-taste-")
        self.addCleanup(shutil.rmtree, self.dir, ignore_errors=True)
        self.ff = Path(self.dir, ".ff")
        shutil.copytree(FIXTURE, self.ff)
        self.env = {"FF_HISTORY": os.path.join(self.dir, "history.json")}

    def edit(self, change, name="taste"):
        doc = load(self.ff / f"{name}.json")
        change(doc)
        (self.ff / f"{name}.json").write_text(json.dumps(doc), encoding="utf-8")

    def run_in(self, script, *args, cwd=None):
        return node(script, *args, cwd=cwd or self.dir, env=self.env)

    def check(self):
        out = self.run_in("taste.mjs", "check", "--json")
        self.assertIn(out.returncode, (0, 1), out.stderr)
        return json.loads(out.stdout)

    def refuses(self, pattern, change):
        shutil.copy(FIXTURE / "taste.json", self.ff / "taste.json")
        self.edit(change)
        got = self.check()
        said = " | ".join(f"{i['where']}: {i['text']}" for i in got["issues"] if i["level"] == "fail")
        self.assertEqual(got["status"], "FAIL", f"accepted, though it should say {pattern!r}")
        self.assertRegex(said, pattern)


# ---------------------------------------------------------------- the brief

@require(NODE, "node")
class Brief(Build):
    def test_the_recorded_brief_holds(self):
        got = self.check()
        self.assertEqual([i for i in got["issues"] if i["level"] == "fail"], [])
        self.assertEqual(got["status"], "PASS")

    def test_a_brief_a_rival_could_sign_is_refused(self):
        def rival(d):
            d["idea"]["line"] = "Every piece on this site is shown with the care that it was made with."
        self.refuses(r"idea: a rival could sign this", rival)

        def two_of_three(d):
            d["always"][0]["do"] = "Gives every section room to breathe."
            d["always"][1]["do"] = "Keeps the same margins on every screen."
        self.refuses(r"always: a rival could sign 2 of 3", two_of_three)

        def one_of_three(d):
            d["always"][0]["do"] = "Gives every section room to breathe."
        shutil.copy(FIXTURE / "taste.json", self.ff / "taste.json")
        self.edit(one_of_three)
        self.assertEqual(self.check()["status"], "PASS", "one plain rule of three is allowed")

    def test_the_brands_name_ties_a_line_to_nothing(self):
        said = module("import { tiedTo } from '@/concept.mjs';"
                      "const f = 'The studio is called Spyhole, after the hole in the door';"
                      "console.log(JSON.stringify([tiedTo('Spyhole is on every screen', f, new Set(), 'Spyhole'), tiedTo('The hole in the door is on every screen', f, new Set(), 'Spyhole')]))")
        self.assertEqual(said, [False, True])

    def test_praise_is_not_a_decision(self):
        self.refuses(r'idea: "premium" is praise', lambda d: d["idea"].update(line=d["idea"]["line"] + " It is premium."))
        self.refuses(r"never: .+ is a compliment", lambda d: d["never"][2].update(do="Say how many pots cracked in a way that is not elegant."))
        self.refuses(r"decisions\.colour: the reason is praise", lambda d: d["decisions"]["colour"].update(because="the glow below 500 °C looks beautiful on a screen"))

    def test_a_decision_turned_something_down(self):
        self.refuses(r"decisions\.type: names nothing it turned down", lambda d: d["decisions"]["type"].update(rejected=""))
        self.refuses(r"decisions\.material: kind is one of", lambda d: d["decisions"]["material"].update(kind="premium"))

        def untie(d):
            for k in ("type", "motion"):
                d["decisions"][k].update(choice="the one that works", because="it was the best of those we tried here")
        self.refuses(r"decisions: type, motion have no reason of their own", untie)

    def test_the_second_cliche_is_named(self):
        self.refuses(r"cliche: name three things", lambda d: d["cliche"].update(looks=d["cliche"]["looks"][:2]))
        self.refuses(r"cliche: say what this site shows instead", lambda d: d["cliche"].update(next=""))
        self.refuses(r"cliche: what this site shows instead is the second cliché", lambda d: d["cliche"].update(instead="a black page with one spotlit vessel that is turning very slowly"))

    def test_the_voice_card_carries_the_subject(self):
        self.refuses(r"voice: 2 of three pairs", lambda d: d["voice"].update(pairs=d["voice"]["pairs"][:2]))

        def anyone(d):
            for p in d["voice"]["pairs"]:
                p["say"] = "Made with love, for you and yours"
        self.refuses(r"voice: the lines it says could be said by anyone", anyone)
        self.refuses(r"voice: longest", lambda d: d["voice"].update(longest=60))

    def test_a_section_has_one_job_and_one_leader(self):
        self.refuses(r"ledger open: .+ is more than one thing", lambda d: d["ledger"][0].update(dominant="the glow and the headline"))
        self.refuses(r"ledger J1: has more than one job", lambda d: d["ledger"][1].update(job="Say why the door stays shut. Introduce the maker."))
        self.refuses(r"ledger J3: what was left out", lambda d: d["ledger"][3].update(cut=""))
        self.refuses(r"ledger: no row for J4", lambda d: (d["ledger"].pop(), d["hold"].pop(), d["hold"].append({"on": "J3", "what": "one cup in daylight", "because": "the buyer has to see its true size"})))

    def test_words_are_budgeted_and_a_reason_buys_more(self):
        self.refuses(r"ledger J2: plans 90 words; a loud section holds 35", lambda d: d["ledger"][2].update(words=90))
        self.edit(lambda d: d["ledger"][2].update(why="eleven pots, each with its name, its size and its glaze"))
        self.assertEqual(self.check()["status"], "PASS")

    def test_the_page_rests_and_is_loud_somewhere(self):
        def all_quiet(d):
            for r in d["ledger"]:
                r["loud"] = "mid" if r["id"] in ("open", "J2") else "quiet"
            d["spend"] = []
        self.refuses(r"ledger: nothing on this page is loud", all_quiet)

        def no_rest(d):
            for r in d["ledger"]:
                if r["loud"] == "quiet":
                    r["loud"] = "mid"
        self.refuses(r"ledger: 0% of the sections are quiet", no_rest)

        def flat(d):
            d["ledger"][1]["loud"] = "loud"
        self.refuses(r"open, J1, J2 are loud three times in a row", flat)

    def test_the_register_sets_how_many_sections_may_be_loud(self):
        self.edit(lambda d: d["fingerprint"].update(register="quiet"), "proposal")
        said = " ".join(i["text"] for i in self.check()["issues"])
        self.assertIn("2 loud sections (open, J2); a quiet page carries 1", said)

    def test_spending_follows_the_ledger(self):
        self.refuses(r"spend: J2 is loud and nothing is spent there", lambda d: d["spend"].pop())
        self.refuses(r"spend: J3 is not a loud section", lambda d: d["spend"].append({"on": "J3", "what": "a slow turn of the cup", "because": "the buyer wants to see it from behind"}))
        self.refuses(r"hold: name two sections", lambda d: d["hold"].pop())
        self.refuses(r"hold: J2 cannot be both", lambda d: d["hold"][0].update(on="J2"))

    def test_a_trigger_is_answered_with_a_fact(self):
        self.edit(lambda d: d.update(justified={"long-lines": {"because": "the firing log is read across, from cone 6 down, as on paper", "fact": "F1"}}))
        self.assertEqual(self.check()["status"], "PASS")
        self.refuses(r"justified: the reason for long-lines says nothing that F1 says", lambda d: d.update(justified={"long-lines": {"because": "it looks better to us this way, honestly", "fact": "F1"}}))
        self.refuses(r'justified: there is no measure "vibes"', lambda d: d.update(justified={"vibes": {"because": "x", "fact": "F1"}}))

    def test_a_file_that_is_not_a_brief_is_refused_in_a_sentence(self):
        for text in ("{", "[]", '{"ledger": {"a": 1}}'):
            (self.ff / "taste.json").write_text(text, encoding="utf-8")
            out = self.run_in("taste.mjs", "check")
            self.assertEqual(out.returncode, 2, out.stdout)
            self.assertNotIn("    at ", out.stderr)
        self.assertEqual(self.run_in("taste.mjs", "check", "--jsn").returncode, 2)


# ---------------------------------------------------------------- borrowed relationships

@require(NODE, "node")
class Moves(Build):
    LIB = load(SCRIPTS / "moves.json")

    def test_a_move_is_earned_by_a_kind_of_fact(self):
        self.refuses(r"borrows true-hour: F1 is about \"measures\"", lambda d: d["borrows"][0].update(fact="F1", relationship="Each section stands at its own heat, from 1,222 °C down"))
        self.refuses(r"borrows glass-cards: is not in the library", lambda d: d["borrows"][0].update(move="glass-cards"))
        self.refuses(r"borrows true-hour: names a site", lambda d: d["borrows"][0].update(changed="like example.com, but it shows degrees and only goes down"))
        self.refuses(r"4 borrowed moves; three at most", lambda d: d.update(borrows=d["borrows"] * 4))

    def test_the_library_holds_relationships_and_no_site(self):
        kinds = set(module("import { FACT_KINDS } from '@/concept.mjs'; console.log(JSON.stringify(Object.keys(FACT_KINDS)))"))
        self.assertGreaterEqual(len(self.LIB["moves"]), 20)
        self.assertEqual(len({m["id"] for m in self.LIB["moves"]}), len(self.LIB["moves"]))
        for m in self.LIB["moves"]:
            with self.subTest(m["id"]):
                self.assertTrue(set(m["earnedBy"]) and set(m["earnedBy"]) <= kinds)
                for k in ("name", "part", "relation", "cost", "trap"):
                    self.assertGreater(len(m[k]), 3, k)
                self.assertNotRegex(json.dumps(m), r"https?:|www\.|\.(?:com|io|inc|co)\b|#[0-9a-f]{6}\b")

    def test_every_move_says_where_it_was_studied(self):
        research = Path(ROOT, "research", "TASTE_RESEARCH.md").read_text(encoding="utf-8")
        self.assertEqual([m["id"] for m in self.LIB["moves"] if f"`{m['id']}`" not in research], [])

    def test_moves_are_filtered_by_the_fact_that_earns_them(self):
        got = json.loads(self.run_in("taste.mjs", "moves", "--fact", "F8", "--json").stdout)
        self.assertTrue(got and all("measures" in m["earnedBy"] for m in got))
        self.assertLess(len(got), len(self.LIB["moves"]))
        self.assertEqual(self.run_in("taste.mjs", "moves", "--fact", "F99").returncode, 2)


# ---------------------------------------------------------------- before the first sketch, and after the choice

@require(NODE, "node")
class Start(Build):
    def start(self, *args, cwd=None):
        return self.run_in("start.mjs", *args, cwd=cwd)

    def test_no_sketch_before_the_brief(self):
        (self.ff / "taste.json").unlink()
        out = self.start("check-proposal")
        self.assertEqual(out.returncode, 1, out.stderr)
        self.assertIn("write the taste brief for T1", out.stdout)
        self.assertFalse((self.ff / "plan.json").exists())
        self.assertFalse((self.ff / "sketches").exists())
        doc = load(self.ff / "taste.json")
        self.assertEqual([r["id"] for r in doc["ledger"]], ["open", "J1", "J2", "J3", "J4"])
        again = self.start("check-proposal")
        self.assertEqual(again.returncode, 1, "an empty brief is not a brief")
        self.assertEqual(load(self.ff / "request.json").get("tries", {}).get("taste"), None, "a taste brief is never dealt")

    def test_the_sketches_come_with_the_brief_and_the_choice_is_remembered(self):
        out = self.start("check-proposal")
        self.assertEqual(out.returncode, 0, out.stdout)
        self.assertTrue(load(self.ff / "plan.json")["taste"])
        self.assertTrue((self.ff / "sketches" / "frame-A.html").exists())
        self.assertEqual(self.start("choose", "A").returncode, 0)
        kept = load(Path(self.dir, "history.json"))["committed"][0]["taste"]
        self.assertEqual(kept["letters"], "serif")
        self.assertEqual((kept["face"], kept["colour"], kept["material"], kept["pacing"]), ("Gambetta", "colour-field", "code", "lqlmq"))
        self.assertNotIn("glow", json.dumps(kept), "the history keeps names of kinds, not the brief's own words")

    def test_a_run_that_repeats_a_recent_one_is_sent_back_once(self):
        self.start("check-proposal")
        self.start("choose", "A")
        second = Path(self.dir, "second")
        shutil.copytree(FIXTURE, second / ".ff")
        out = self.start("check-proposal", cwd=second)
        self.assertEqual(out.returncode, 1)
        self.assertRegex(out.stdout, r"repeats: this run decides 9 of 9 things as the project of \d{4}-\d\d-\d\d did: display face \(Gambetta\)")
        doc = load(second / ".ff" / "taste.json")
        doc["justified"] = {"repeats": {"because": "it is the same kiln, and the glow is the same colour below 500 °C", "fact": "F7"}}
        (second / ".ff" / "taste.json").write_text(json.dumps(doc), encoding="utf-8")
        self.assertEqual(self.start("check-proposal", cwd=second).returncode, 0)

    def test_half_the_same_is_not_a_repeat(self):
        got = module("import { repeats } from '@/taste.mjs';"
                     "const a = { face: 'A', hue: 'red', ground: 'dark', colour: 'x', motion: 'm', material: 'code' };"
                     "const at = (n) => repeats(a, [{ at: 'd', taste: Object.fromEntries(Object.entries(a).map(([k, v], i) => [k, i < n ? v : 'other'])) }]);"
                     "console.log(JSON.stringify([at(3), !!at(4), repeats(a, [{ at: 'd', taste: { face: 'A', hue: 'red' } }])]))")
        self.assertEqual(got, [None, True, None])

    def test_another_frame_needs_its_own_brief(self):
        self.start("check-proposal")
        out = self.start("choose", "B")
        self.assertIn("taste.mjs init --treatment T2", out.stdout)
        got = self.check()
        self.assertEqual(got["status"], "FAIL")
        self.assertIn("written for T1 and the site is built from T2", " ".join(i["text"] for i in got["issues"]))
        self.assertEqual(self.run_in("taste.mjs", "init", "--treatment", "T2").returncode, 0)
        doc = load(self.ff / "taste.json")
        self.assertEqual(doc["treatment"], "T2")
        self.assertEqual(doc["voice"]["person"], "we", "what still holds is kept")
        self.assertEqual([r["section"] for r in doc["ledger"]], ["hero", "media", "index", "text", "form"])
        self.assertTrue(doc["ledger"][1]["job"].startswith("<"), "a section that is new is asked again")


# ---------------------------------------------------------------- what is measured

CLEAN = {
    "viewport": "1440x900",
    "acts": [{"id": "open", "what": "section", "words": 14, "screens": 1, "dominance": 3, "lead": {"what": "img"}, "next": {"what": "h1"}}, {"id": "J1", "what": "section", "words": 24, "screens": 1, "dominance": 2, "lead": {"what": "h2"}, "next": {"what": "p"}}],
    "words": {"page": 38, "screens": 2, "perScreen": 19},
    "type": {"bodyPx": 17, "bodyLeading": 1.5, "measure": 64, "measureMax": 70, "displayLeading": 1.0, "largest": 90, "scale": 5.3, "capsTight": 0, "capsSamples": [], "widows": 0, "widowSamples": [], "quotes": 0, "dots": 0, "hyphens": 0, "looseFigures": 0},
    "grouping": {"headings": 4, "floating": 0, "share": 0, "samples": []}, "accent": {"places": 4, "perScreen": 2, "areaShare": 0.01, "uses": {}},
    "light": {"shadows": 2, "directions": 1, "black": 0, "corners": 0, "cornerSamples": []}, "motion": {"curves": 2, "samples": []}, "finish": {"missing": []},
}
READ = ("import { readMeasures } from '@/taste_facts.mjs'; const [t, d, o] = JSON.parse(process.argv[1]);"
        "if (o.ledger) o.ledger = new Map(Object.entries(o.ledger)); console.log(JSON.stringify(readMeasures(t, d, o)))")


@require(NODE, "node")
class Measures(unittest.TestCase):
    DOC = load(SCRIPTS / "measures.json")
    # The smallest change to a clean page that fires each measure.
    FIRES = {
        "nothing-leads": lambda t, d: [a.update(dominance=1.2) for a in t["acts"]], "floating-headings": lambda t, d: t["grouping"].update(share=0.5, floating=2), "flat-scale": lambda t, d: t["type"].update(scale=2),
        "long-lines": lambda t, d: t["type"].update(measure=92), "tight-body": lambda t, d: t["type"].update(bodyLeading=1.2), "loose-body": lambda t, d: t["type"].update(bodyLeading=1.95), "loose-display": lambda t, d: t["type"].update(displayLeading=1.4),
        "tight-capitals": lambda t, d: t["type"].update(capsTight=2), "last-word-alone": lambda t, d: t["type"].update(widows=1), "typewriter-marks": lambda t, d: t["type"].update(quotes=1), "typed-dots": lambda t, d: t["type"].update(dots=1),
        "loose-figures": lambda t, d: t["type"].update(looseFigures=9), "accent-everywhere": lambda t, d: t["accent"].update(perScreen=9), "accent-floods": lambda t, d: t["accent"].update(areaShare=0.4), "two-suns": lambda t, d: t["light"].update(directions=2),
        "black-shadows": lambda t, d: t["light"].update(black=1), "corners-do-not-nest": lambda t, d: t["light"].update(corners=1), "too-many-words": lambda t, d: t["acts"][1].update(words=400), "slow-controls": lambda t, d: d["motion"].update(controlsOver300ms=3),
        "animates-everything": lambda t, d: d["motion"].update(transitionAll=3), "many-accents-of-motion": lambda t, d: t["motion"].update(curves=8), "unfinished": lambda t, d: t["finish"].update(missing=["icon", "description"]),
        "many-sizes": lambda t, d: t["type"].update(sizesInView=6), "browser-curve": lambda t, d: t["motion"].update(plain=4),
    }

    def read(self, change=None, **options):
        t, d = json.loads(json.dumps(CLEAN)), {"motion": {}}
        if change:
            change(t, d)
        return [m["id"] for m in module(READ, json.dumps([t, d, options]))]

    def test_a_clean_page_fires_nothing(self):
        self.assertEqual(self.read(), [])

    def test_every_number_says_what_it_rests_on(self):
        guide = (SKILL / "references" / "taste.md").read_text(encoding="utf-8")
        self.assertIn("*default*", guide)
        for m in self.DOC["measures"]:
            with self.subTest(m["id"]):
                self.assertIn(m["basis"], ("sourced", "default"))
                self.assertEqual(bool(m.get("source")), m["basis"] == "sourced")
                self.assertGreater(len(m["fix"].split()), 5, "a trigger names the positive move")

    def test_the_ledger_sets_the_words(self):
        def wordy(t, d):
            t["acts"][1]["words"] = 90
        self.assertEqual(self.read(wordy, ledger={"J1": 80}), [], "within a quarter of what was planned")
        self.assertEqual(self.read(wordy, ledger={"J1": 40}), ["too-many-words"])

    def test_a_strategy_and_a_register_can_ask_for_the_same_thing(self):
        self.assertEqual(self.read(self.FIRES["accent-floods"], strategy="colour-field"), [])
        self.assertEqual(self.read(self.FIRES["flat-scale"], register="quiet"), [])


def _fires(mid):
    def test(self):
        entry = next(m for m in self.DOC["measures"] if m["id"] == mid)
        self.assertEqual(self.read(self.FIRES[mid], narrow=entry.get("width") == "narrow"), [mid])
    return test


for _id in Measures.FIRES:
    setattr(Measures, f"test_fires_{_id.replace('-', '_')}", _fires(_id))


@require(NODE, "node")
class MeasuresAnswered(Build):
    def test_an_answered_trigger_is_closed_and_a_new_one_is_open(self):
        t = json.loads(json.dumps(CLEAN))
        t["type"]["measure"] = 92
        report = Path(self.dir, "report.json")
        report.write_text(json.dumps({"viewports": [{"viewport": "1440x900", "taste": t, "design": {}}]}), encoding="utf-8")
        out = self.run_in("taste.mjs", "measure", str(report), "--json")
        self.assertEqual((out.returncode, json.loads(out.stdout)["open"]), (1, ["long-lines"]))
        self.edit(lambda d: d.update(justified={"long-lines": {"because": "the firing log is read across, from cone 6 down, as on paper", "fact": "F1"}}))
        out = self.run_in("taste.mjs", "measure", str(report), "--json")
        self.assertEqual((out.returncode, json.loads(out.stdout)["open"]), (0, []))
        self.assertEqual(self.run_in("taste.mjs", "measure").returncode, 2, "no audit to read")


@require(NODE, "node")
@needs_browser
class MeasuresInABrowser(Build):
    """On the pages themselves: the fault fires, and its repair does not."""

    def test_the_measures_fire_on_the_fault_and_not_on_its_repair(self):
        code = ("import fs from 'node:fs'; import { launch } from '@/browser.mjs'; import { TASTE_FACTS, readMeasures } from '@/taste_facts.mjs'; const dir = process.argv[1], b = await launch('test'), css = fs.readFileSync(dir + '/pair.css', 'utf8'), out = {};"
                "await Promise.all(process.argv[2].split(',').flatMap((id) => ['crude', 'finished'].map(async (side) => { const p = await b.newPage({ viewport: { width: 960, height: 640 } });"
                "await p.setContent(fs.readFileSync(`${dir}/${id}.html`, 'utf8').replace(/data-side=\"\\w+\"/, `data-side=\"${side}\"`).replace('<link rel=\"stylesheet\" href=\"pair.css\">', `<style>${css}</style>`)); out[id + ' ' + side] = readMeasures(await p.evaluate(TASTE_FACTS)).map((m) => m.id); await p.close(); })));"
                "await b.close(); console.log(JSON.stringify(out))")
        want = {"leader": "last-word-alone", "grouping": "floating-headings", "one-light": "two-suns", "scale": "flat-scale", "measure": "long-lines", "accent": "accent-everywhere", "neutrals": "black-shadows", "figures": "loose-figures"}
        got = module(code, SKILL / "assets" / "pairs", ",".join(want), env=self.env)
        for pair, measure in want.items():
            with self.subTest(pair):
                self.assertIn(measure, got[f"{pair} crude"])
                self.assertNotIn(measure, got[f"{pair} finished"])

    def test_three_equal_cards_have_no_leader_and_a_led_page_does(self):
        code = ("import { launch } from '@/browser.mjs'; import { TASTE_FACTS, readMeasures } from '@/taste_facts.mjs'; const b = await launch('test');"
                "const out = await Promise.all(process.argv.slice(1).map(async (u) => { const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); await p.goto(u); const t = await p.evaluate(TASTE_FACTS); await p.close(); return { ids: readMeasures(t).map((m) => m.id), lead: t.acts[0].lead }; }));"
                "await b.close(); console.log(JSON.stringify(out))")
        cards, led = module(code, (PAGES / "generic.html").as_uri(), (PAGES / "editorial.html").as_uri(), env=self.env)
        self.assertIn("nothing-leads", cards["ids"])
        self.assertNotIn("nothing-leads", led["ids"])
        self.assertEqual(led["lead"]["kind"], "picture")
        # Six sizes on one screen and the browser's own curve everywhere belong to the page nobody decided.
        self.assertLessEqual({"many-sizes", "browser-curve"}, set(cards["ids"]))
        self.assertFalse({"many-sizes", "browser-curve"} & set(led["ids"]))

    def test_words_that_are_cut_away_stand_on_no_picture(self):
        """One name in two colours, each cut along an edge: the copy that is cut away is not a name nobody can read."""
        page = ("<!doctype html><style>body{margin:0}img{position:absolute;inset:0;width:1440px;height:300px}b{position:absolute;top:40px;left:40px;font:700 90px serif;color:#777}</style>"
                "<img src=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E\">")
        cuts = {"whole": "", "gone": "clip-path:inset(0 0 100% 0)", "round it": "clip-path:inset(-4px)", "a corner": "clip-path:polygon(0 0,100% 0,100% 2px,0 2px)", "its parent": ""}
        pages = [page + (f'<div style="position:absolute;inset:0;clip-path:inset(0 0 90% 0)"><b>{k}</b></div>' if k == "its parent" else f'<b style="{v}">{k}</b>') for k, v in cuts.items()]
        code = ("import { launch } from '@/browser.mjs'; import { TEXT_OVER_PICTURE } from '@/design_facts.mjs'; const b = await launch('test');"
                "const out = await Promise.all(JSON.parse(process.argv[1]).map(async (h) => { const p = await b.newPage({ viewport: { width: 1440, height: 300 } }); await p.setContent(h); const t = await p.evaluate(TEXT_OVER_PICTURE); await p.close(); return t.length; }));"
                "await b.close(); console.log(JSON.stringify(out))")
        self.assertEqual(dict(zip(cuts, module(code, json.dumps(pages), env=self.env))), {"whole": 1, "gone": 0, "round it": 1, "a corner": 0, "its parent": 0})


if __name__ == "__main__":
    unittest.main()
