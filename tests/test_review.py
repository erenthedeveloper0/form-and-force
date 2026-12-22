# SPDX-License-Identifier: MIT
"""Tests for the taste review: jurors whose eye is checked, rounds that can only go up, blind choices, and a gate and a
jury that know whether any of it happened.
"""
import base64
import json
import shutil
import unittest
from pathlib import Path

from support import NODE, ROOT, require, run
from test_taste import Build, CLEAN, PW, SCRIPTS, SKILL, load, module, needs_browser, node

# The smallest JPEG a browser will draw: one grey pixel.
PIXEL = base64.b64decode(
    "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AR//Z")


# ---------------------------------------------------------------- the jurors

@require(NODE, "node")
class Jurors(unittest.TestCase):
    DEAL = "import * as J from '@/jurors.mjs'; const d = J.dealPairs('art', process.argv[1]); const right = d.pairs.map((p) => ({ n: p.n, pick: p.answer }));"

    def test_a_deal_has_six_pairs_and_one_without_a_difference(self):
        seen = module("import { dealPairs } from '@/jurors.mjs'; console.log(JSON.stringify(Array.from({ length: 40 }, (_, i) => dealPairs(['art', 'type', 'motion'][i % 3], 's' + i))))")
        for d in seen:
            self.assertEqual(len(d["pairs"]), 6)
            self.assertEqual(sum(p["X"] == p["Y"] for p in d["pairs"]), 1)
            self.assertEqual(len({p["id"] for p in d["pairs"]}), 6)
        first = {d["pairs"][0]["answer"] for d in seen}
        self.assertEqual(first, {"X", "Y", "same"}, "the right answer is not always on one side")

    def test_what_is_written_down_does_not_say_the_answers(self):
        got = module(self.DEAL + "console.log(JSON.stringify(d.sealed))", "a seed")
        self.assertNotRegex(json.dumps(got), r"finished|crude|same|\"X\"|\"Y\"|leader|crop")

    def test_five_of_six_or_the_marks_are_set_aside(self):
        said = module(self.DEAL + "const wrong = (k) => right.map((r, i) => (i < k ? { ...r, pick: r.pick === 'X' ? 'Y' : 'X' } : r));"
                      "console.log(JSON.stringify([0, 1, 2].map((k) => J.calibration(wrong(k), d.sealed)).concat(J.calibration([], d.sealed), J.calibration(right.map((r) => ({ ...r, pick: r.pick === 'same' ? 'X' : r.pick })), d.sealed))))", "seed")
        self.assertEqual([(c["right"], c["eye"]) for c in said], [(6, True), (5, True), (4, False), (0, False), (5, True)])

    ROUND = ("import * as J from '@/jurors.mjs'; const L = Object.keys(J.LENSES), marks = (lens, m, low) => Object.fromEntries(Object.keys(J.LENSES[lens].things).map((k, i) => [k, { mark: i === 0 && low ? low : m }]));"
             "const round = (m, better, o = {}) => J.decide({ jurors: L.map((lens, i) => ({ lens, marks: marks(lens, m, i === 0 && o.low), better: better[i], side: ['X', 'Y', 'X'][i] })), ...o });")

    def decide(self, call):
        return module(self.ROUND + f"console.log(JSON.stringify({call}))")

    def test_a_round_passes_when_every_lens_does_and_it_is_the_better_one(self):
        self.assertEqual(self.decide("round(4, [null, null, null], { first: true })")["verdict"], "PASS")
        self.assertEqual(self.decide("round(3, [null, null, null], { first: true })")["verdict"], "AGAIN", "15 of 25 is under 18")
        low = self.decide("round(5, [null, null, null], { first: true, low: 2 })")
        self.assertEqual((low["verdict"], low["low"]), ("AGAIN", ["art: idea 2"]))

    def test_a_round_is_kept_only_when_two_of_three_would_keep_it(self):
        won = self.decide("round(4, ['round', 'round', 'best'], { since: 2 })")
        self.assertEqual((won["better"], won["wins"], won["verdict"]), (True, 2, "PASS"))
        lost = self.decide("round(5, ['round', 'best', 'best'], { since: 2 })")
        self.assertEqual((lost["better"], lost["verdict"]), (False, "AGAIN"), "high marks do not beat the best round")

    def test_choosing_one_side_three_times_is_not_a_choice(self):
        got = self.decide("round(5, ['round', 'best', 'round'], { since: 2 })")   # X, X, X
        self.assertEqual((got["oneSided"], got["better"]), (True, False))

    def test_three_rounds_without_a_pass_stop(self):
        self.assertEqual(self.decide("round(3, ['round', 'round', 'round'], { since: 2 })")["verdict"], "AGAIN")
        self.assertEqual(self.decide("round(3, ['round', 'round', 'round'], { since: 3 })")["verdict"], "STOP")

    def test_a_ranking_of_several_becomes_one_order(self):
        got = module("import { tally } from '@/jurors.mjs'; console.log(JSON.stringify([tally([['a','b','c'],['b','a','c'],['b','c','a']], ['a','b','c']), tally([['a','b'],['b','a']], ['a','b'])]))")
        self.assertEqual((got[0]["order"], got[0]["tie"], got[1]["tie"]), (["b", "a", "c"], False, True))

    def test_a_feeling_is_not_evidence_and_the_builder_is_not_a_juror(self):
        code = ("import * as J from '@/jurors.mjs'; const s = J.answerSheet('type', { compare: true }), T = Object.keys(J.LENSES.type.things); s.juror = { who: 'fresh-context', built: false }; s.pairs.forEach((p) => (p.pick = 'X'));"
                "for (const k of [...T, 'better']) s.compare[k] = 'Y'; s.compare.why = 'the figures in this one stand under each other'; for (const side of ['X', 'Y']) { const p = s.pages[side]; for (const k of T) p.marks[k] = { mark: 3, seen: 'wide-1.jpg, screen 2: the caption is as large as the text' };"
                "p.biggest = { where: 'wide-1.jpg', seen: 'four sizes between 16 and 24 px', why: 'nothing leads, and this is a table of tides', change: 'keep two sizes and look again' }; p.remove = 'the second rule'; }"
                "const say = (f) => { const c = structuredClone(s); f(c); return J.checkSheet(c, 'type', { compare: true }); };"
                "console.log(JSON.stringify([say(() => {}), say((c) => (c.pages.X.marks.scale.seen = 'the type on wide-1.jpg feels premium')), say((c) => (c.juror.built = true)), say((c) => (c.compare.better = 'both')), say((c) => (c.pages.Y.marks.words.mark = 6)), say((c) => (delete c.pages.Y))]))")
        good, vague, builder, tie, over, half = module(code)
        self.assertEqual(good, [])
        self.assertRegex(vague[0], "is a feeling")
        self.assertRegex(builder[0], "whoever built the page does not judge it")
        self.assertRegex(tie[0], "There is no tie")
        self.assertRegex(over[0], r"pages\.Y\.marks\.words.+from 1 to 5")
        self.assertTrue(half and all(e.startswith("pages.Y.") for e in half), "one page alone is not enough: which one was marked would say which one is new")

    def test_every_lens_has_six_pairs_that_change_one_thing(self):
        lib = module("import { PAIRS, LENSES } from '@/jurors.mjs'; console.log(JSON.stringify({ PAIRS, things: Object.values(LENSES).map((l) => Object.keys(l.things).length) }))")
        self.assertEqual(lib["things"], [5, 5, 5])
        files = {p.stem for p in (SKILL / "assets" / "pairs").glob("*.html")}
        self.assertEqual(files, {i for ids in lib["PAIRS"].values() for i in ids})
        for ids in lib["PAIRS"].values():
            self.assertEqual(len(ids), 6)
        for f in (SKILL / "assets" / "pairs").glob("*.html"):
            text = f.read_text(encoding="utf-8")
            with self.subTest(f.name):
                self.assertIn('data-side="finished"', text)
                self.assertRegex(text, r'\[data-side="crude"\]|only-crude|\bcrude \?|if \(crude\)')
                self.assertNotRegex(text, r"https?://(?!www\.w3\.org)|<img|url\(")


# ---------------------------------------------------------------- the rounds

ANSWER = """
import fs from 'node:fs'; import { seal, LENSES } from '@/jurors.mjs';
const [dir, mark, want, wrong] = process.argv.slice(1), s = JSON.parse(fs.readFileSync(dir + '/.ff/review/state.json')), r = s.rounds.at(-1);
for (const lens of Object.keys(LENSES)) {
  const f = `${dir}/.ff/review/round-${r.n}/${lens}/answers.json`, d = JSON.parse(fs.readFileSync(f)), k = r.seals[lens];
  d.juror = { who: 'fresh-context', built: false };
  for (const p of d.pairs) p.pick = ['X', 'Y', 'same'].find((v) => (seal(k.salt, p.n, v) === k.answers[p.n]) !== (wrong === lens));
  if (d.compare) { const v = want === 'round' ? r.sides[lens] : r.sides[lens] === 'X' ? 'Y' : 'X'; for (const c of Object.keys(d.compare)) d.compare[c] = v; d.compare.why = 'the last line under the text is gone in this one'; }
  for (const [side, page] of d.pages ? Object.entries(d.pages) : [[null, d]]) {
    const fresh = !side || side === r.sides[lens];
    for (const m of Object.keys(page.marks)) page.marks[m] = { mark: fresh ? Number(mark) : 2, seen: 'flatplan.jpg, screen 3: the text stands beside the picture' };
    page.biggest = { where: 'first.jpg', seen: 'the headline lies on the horizon', why: 'the road is the subject and it is covered', change: 'move it above the horizon and look' }; page.remove = fresh ? 'the second caption' : 'the kicker';
  }
  fs.writeFileSync(f, JSON.stringify(d));
}
console.log('0');
"""


class Rounds(Build):
    PAGE = "<!doctype html><title>x</title><h1>One</h1><p class=\"kicker\">A line that will go</p>"

    def setUp(self):
        super().setUp()
        Path(self.dir, "index.html").write_text(self.PAGE, encoding="utf-8")
        self.env["FF_PLAYWRIGHT_DIR"] = PW or ""

    def seen(self, **audit):
        """What an audit and a film strip of the page as it is now would have left."""
        shots = Path(self.dir, ".ff", "evidence", f"audit-{len(list(self.ff.glob('evidence/*')))}")
        shots.mkdir(parents=True)
        for f in ("first.jpg", "flatplan.jpg", "1440-plan-01.jpg", "390-00-top.jpg", "strip.jpg"):
            (shots / f).write_bytes(PIXEL)
        taste = json.loads(json.dumps(CLEAN))
        (shots / "report.json").write_text(json.dumps({"viewports": [{"viewport": "1440x900", "taste": taste, "design": {}}]}), encoding="utf-8")
        facts = {"pass": True, "widths": ["390x844", "1440x900"], "report": str(shots / "report.json"), **audit}
        run([NODE, "--input-type=module", "-e", f"import {{ record }} from '{(SCRIPTS / 'evidence.mjs').as_uri()}'; const [a, s] = JSON.parse(process.argv[1]); record('audit page', a); record('motion strip', {{ strip: s }});",
             json.dumps([facts, str(shots / "strip.jpg")])], cwd=self.dir)

    def review(self, *args):
        return self.run_in("review.mjs", *args)

    def predict(self, *more, marks="art=15,type=16,motion=9"):
        return self.review("predict", "--marks", marks, "--why", "the second picture still sits too close to the text", *more)

    def answer(self, mark, want="round", wrong=""):
        module(ANSWER, self.dir, mark, want, wrong)


@require(NODE, "node")
class RoundsWithoutABrowser(Rounds):
    def test_the_builder_guesses_before_anyone_looks(self):
        out = self.review("open")
        self.assertEqual(out.returncode, 1)
        self.assertIn("write down what you expect", out.stderr)
        self.assertEqual(self.review("predict", "--marks", "art=30", "--why", "x").returncode, 2)
        self.assertEqual(self.review("predict", "--marks", "art=15,type=16,motion=9", "--why", "it feels off somehow in most places").returncode, 2, "a feeling is not a reason")
        self.assertEqual(self.predict().returncode, 0)

    def test_a_page_with_open_defects_or_no_evidence_is_not_shown_to_jurors(self):
        self.predict()
        out = self.review("open")
        self.assertRegex(out.stderr, r"no audit of the page as it is now[\s\S]+no film strip")
        self.seen(**{"pass": False, "blockers": ["contrast"]})
        self.assertIn("the floor is not clear (contrast)", self.review("open").stderr)
        self.seen()
        Path(self.dir, "index.html").write_text(self.PAGE + "<p>changed</p>", encoding="utf-8")
        self.assertIn("no audit of the page as it is now", self.review("open").stderr)

    def test_only_the_user_asks_for_more_after_a_stop(self):
        (self.ff / "review").mkdir()
        done = {"version": 1, "limit": 3, "best": 2, "rounds": [{"n": n, "verdict": v} for n, v in ((1, "AGAIN"), (2, "AGAIN"), (3, "STOP"))]}
        (self.ff / "review" / "state.json").write_text(json.dumps(done), encoding="utf-8")
        self.assertIn("another round is their decision", self.predict("--removed", "the kicker", "--gone", ".kicker").stderr)
        self.assertEqual(self.review("more").returncode, 2)
        self.assertEqual(self.review("more", "one more try please").returncode, 0)
        self.assertEqual(load(self.ff / "review" / "state.json")["limit"], 4)

    def test_wrong_options_are_refused(self):
        for args in (["predct"], ["open", "--jason"], ["pick", "open"], ["pick", "open", "x", "--files", "a.jpg"]):
            out = self.review(*args)
            self.assertEqual(out.returncode, 2, args)
            self.assertNotIn("    at ", out.stderr)


@require(NODE, "node")
@needs_browser
class RoundsInABrowser(Rounds):
    def test_rounds_only_go_up(self):
        self.seen()
        self.predict()
        out = self.review("open")
        self.assertEqual(out.returncode, 0, out.stderr)
        one = self.ff / "review" / "round-1"
        for lens, files in {"art": ["first.jpg", "flatplan.jpg"], "type": ["wide-1.jpg", "phone.jpg"], "motion": ["strip-1.jpg"]}.items():
            names = {p.name for p in (one / lens).iterdir()}
            self.assertLessEqual({"brief.md", "answers.json", "pairs-1.jpg", "pairs-2.jpg", *files}, names)
            brief = (one / lens / "brief.md").read_text(encoding="utf-8")
            self.assertIn("THE IDEA", brief)
            self.assertNotIn("compare", brief, "there is nothing to compare the first round with")
        blank = self.review("close")
        self.assertEqual(blank.returncode, 1)
        self.assertRegex(blank.stderr, r"cannot be counted yet[\s\S]+pair 1: pick X, Y or same")
        # A juror whose eye is not in, and a new one.
        self.answer(3, wrong="type")
        self.assertRegex(self.review("close").stderr, r"type: this juror saw \d of 6 pairs, and 5 are needed")
        self.assertEqual(self.review("recall", "type").returncode, 0)
        self.assertTrue((one / "type" / "set-aside-1.json").exists())
        # A guess cannot be changed afterwards.
        guess = (one / "prediction.json").read_text(encoding="utf-8")
        self.answer(3)
        (one / "prediction.json").write_text(guess.replace("16", "15"), encoding="utf-8")
        self.assertIn("changed after it was sealed", self.review("close").stderr)
        (one / "prediction.json").write_text(guess, encoding="utf-8")
        got = json.loads(self.review("close", "--json").stdout)
        self.assertEqual((got["verdict"], got["best"], got["gap"]), ("AGAIN", 1, {"art": 0, "type": 1, "motion": -6}))

        # The second round took something away, really.
        self.assertIn("takes something away", self.predict().stderr)
        self.assertIn("is still in the source", self.predict("--removed", "the kicker", "--gone", ".kicker").stderr)
        self.assertIn("was not in round 1", self.predict("--removed", "the banner", "--gone", ".banner").stderr)
        Path(self.dir, "index.html").write_text(self.PAGE.replace('<p class="kicker">A line that will go</p>', ""), encoding="utf-8")
        self.assertEqual(self.predict("--removed", "the kicker", "--gone", ".kicker; A line that will go").returncode, 0)
        self.seen()
        self.assertEqual(self.review("open").returncode, 0)
        state = load(self.ff / "review" / "state.json")
        self.assertEqual(set(state["rounds"][1]["sides"].values()), {"X", "Y"}, "the new round is not on one side for everybody")
        self.assertNotIn("side", (self.ff / "review" / "round-2" / "art" / "brief.md").read_text(encoding="utf-8").split("## 2.")[1].split("## 3.")[0])

        # Nothing a juror is handed says which of the two is new: both have the same pictures, under names that do not tell.
        for lens in ("art", "type", "motion"):
            folder = self.ff / "review" / "round-2" / lens
            names = {p.name for p in folder.glob("*.jpg")}
            self.assertEqual({n for n in names if not n.startswith(("x-", "y-", "compare-", "pairs-"))}, set(), lens)
            self.assertEqual({n[2:] for n in names if n.startswith("x-")}, {n[2:] for n in names if n.startswith("y-")}, lens)
            self.assertTrue(all(f"`{n}`" in (folder / "brief.md").read_text(encoding="utf-8") for n in names if n[:2] in ("x-", "y-")), lens)
        # High marks, and the jurors would keep the round before: it stays, and comes back.
        self.answer(5, want="best")
        got = json.loads(self.review("close", "--json").stdout)
        self.assertEqual((got["verdict"], got["better"], got["best"]), ("AGAIN", False, 1))
        self.assertEqual((got["marks"]["art"], got["again"]["art"], got["jurors"][0]["remove"]), (25, 10, "the second caption"), "the marks of the new round count, and the same eyes marked the other one too")
        self.assertEqual(self.review("restore").returncode, 0)
        self.assertIn("A line that will go", Path(self.dir, "index.html").read_text(encoding="utf-8"))
        aside = next((self.ff / "review").glob("set-aside-*"))
        self.assertNotIn("kicker", (aside / "index.html").read_text(encoding="utf-8"), "what was there is kept")

    def test_a_blind_choice(self):
        for i, name in enumerate(("a", "b", "c")):
            Path(self.dir, f"{name}.svg.jpg").write_bytes(PIXEL + bytes([i]))
        files = ",".join(f"{n}.svg.jpg" for n in "abc")
        out = self.review("pick", "open", "signature", "--files", files)
        self.assertEqual(out.returncode, 0, out.stderr)
        base = self.ff / "review" / "pick-signature"
        pick = load(base / "pick.json")
        self.assertNotRegex((base / "juror-1" / "brief.md").read_text(encoding="utf-8"), r"svg\.jpg")
        self.assertIn("cannot be counted yet", self.review("pick", "close", "signature").stderr)
        module("import fs from 'node:fs'; import { seal } from '@/jurors.mjs'; const base = process.argv[1], p = JSON.parse(fs.readFileSync(base + '/pick.json'));"
               "p.jurors.forEach((j, i) => { const f = `${base}/juror-${i + 1}/answers.json`, d = JSON.parse(fs.readFileSync(f)); d.juror = { who: 'fresh-context', built: false };"
               "for (const x of d.pairs) x.pick = ['X', 'Y', 'same'].find((v) => seal(j.sealed.salt, x.n, v) === j.sealed.answers[x.n]);"
               "const of = Object.fromEntries(Object.entries(j.letters).map(([l, id]) => [id, l])); d.rank = (i ? ['1', '0', '2'] : ['0', '1', '2']).map((id) => of[id]); d.why = 'the weight comes to rest on the line, and stays there'; fs.writeFileSync(f, JSON.stringify(d)); }); console.log('0')", base)
        got = json.loads(self.review("pick", "close", "signature", "--json").stdout)
        self.assertEqual((got["winner"], len(pick["jurors"])), ("b.svg.jpg", 3))



# ---------------------------------------------------------------- the gate and the jury know

@require(NODE, "node")
class Finish(Build):
    """A build that skipped the brief, the measures or the review does not finish as if it had passed."""

    def built(self):
        self.assertEqual(self.run_in("start.mjs", "check-proposal").returncode, 0)
        self.assertEqual(self.run_in("start.mjs", "choose", "A").returncode, 0)
        Path(self.dir, "index.html").write_text("<!doctype html><title>x</title><h1>Fired at 1260</h1>", encoding="utf-8")

    def record(self, tool, **facts):
        module("import { record } from '@/evidence.mjs'; record(process.argv[1], JSON.parse(process.argv[2])); console.log('1')", tool, json.dumps(facts), cwd=self.dir)

    def source(self):
        return module("import { sourceState } from '@/evidence.mjs'; console.log(JSON.stringify(sourceState(process.cwd()).digest))", cwd=self.dir)

    def gate(self, name):
        found = [c for c in json.loads(self.run_in("gate.mjs", "--json").stdout)["checks"] if c["id"] == name]
        return found[0] if found else None

    def review(self, verdict="PASS", n=1, mark=20, **more):
        report = self.ff / "review" / "result.json"
        report.parent.mkdir(exist_ok=True)
        report.write_text("{}", encoding="utf-8")
        marks = {"art": mark, "type": mark, "motion": mark}
        self.record("taste review", **{"round": n, "verdict": verdict, "pass": verdict == "PASS", "marks": marks, "best": n, "bestSource": self.source(), "bestMarks": marks, "cold": 0, "report": str(report), **more})

    def test_the_brief_is_held_to_the_end(self):
        self.built()
        self.assertTrue(self.gate("taste")["ok"], self.gate("taste")["text"])
        self.edit(lambda t: t["idea"].update(line="A bold new way to see quality"))
        got = self.gate("taste")
        self.assertFalse(got["ok"])
        self.assertIn("idea", got["text"])

    def test_a_page_nobody_else_judged_is_not_finished(self):
        self.built()
        self.assertIn("nobody but the builder has judged", self.gate("review")["text"])
        self.review("AGAIN", mark=15)
        got = self.gate("review")
        self.assertFalse(got["ok"])
        self.assertIn("round 1 did not pass (art 15/25", got["text"])
        self.review()
        self.assertTrue(self.gate("review")["ok"], self.gate("review")["text"])

    def test_the_page_that_passed_is_the_page_that_ships(self):
        self.built()
        self.review()
        Path(self.dir, "index.html").write_text("<!doctype html><title>x</title><h1>Something else</h1>", encoding="utf-8")
        got = self.gate("review")
        self.assertFalse(got["ok"])
        self.assertIn("not the round that was judged best", got["text"])

    def test_three_rounds_without_a_pass_end_and_say_so(self):
        self.built()
        self.review("STOP", n=3, mark=16)
        got = self.gate("review")
        self.assertTrue(got["ok"], "after the last round the work is shown, not sent round again")
        self.assertIn("WITHOUT A PASS", got["text"])

    def test_what_was_measured_is_fixed_or_answered(self):
        self.built()
        report = Path(self.dir, "report.json")
        crowded = json.loads(json.dumps(CLEAN))
        crowded["type"].update(measure=104, measureMax=110)
        for taste, ok in ((CLEAN, True), (crowded, False)):
            report.write_text(json.dumps({"viewports": [{"viewport": "1440x900", "taste": taste, "design": {}}]}), encoding="utf-8")
            self.record("audit page", **{"pass": True, "blockers": [], "widths": ["1440x900"], "reduced": True, "report": str(report)})
            got = self.gate("measures")
            self.assertEqual(got["ok"], ok, got["text"])
        self.assertIn("long-lines", got["text"])
        self.edit(lambda t: t.setdefault("justified", {}).update({"long-lines": {"because": "the firing log is set as the kiln prints it, one reading to a line", "fact": "F3"}}))
        self.assertTrue(self.gate("measures")["ok"], self.gate("measures")["text"])

    def test_an_older_plan_is_not_held_to_it(self):
        self.built()
        self.edit(lambda p: p.pop("taste"), "plan")
        self.assertEqual([self.gate(n) for n in ("taste", "measures", "review")], [None, None, None])

    def test_the_jury_shows_taste_and_cannot_ship_without_it(self):
        self.built()
        jury = Path(self.dir, "jury.json")
        shutil.copy(Path(ROOT, "tests", "fixtures", "jury", "ship.json"), jury)
        say = lambda: self.run_in("jury_score.mjs", jury).stdout
        self.assertRegex(say(), r"JURY: REFINE[\s\S]*no taste review has judged this page")
        self.review("STOP", n=3, mark=16)
        self.assertRegex(say(), r"JURY: REFINE[\s\S]*stopped without a pass")
        self.review()
        lenses = module("import { LENSES } from '@/jurors.mjs'; console.log(JSON.stringify(Object.entries(LENSES).map(([id, l]) => [id, Object.keys(l.things)])))")
        folder = self.ff / "review" / "round-1"
        folder.mkdir()
        (folder / "result.json").write_text(json.dumps({"jurors": [{"lens": i, "marks": {k: {"mark": 4} for k in ks}} for i, ks in lenses]}), encoding="utf-8")
        out = say()
        self.assertIn("JURY: SHIP", out)
        self.assertIn("Taste 60/75 (art 20 · type 20 · motion 20), passed in round 1 · production 20/25 (material 4 · response 4 · handoffs 4 · signature 4 · finish 4)", out)


if __name__ == "__main__":
    unittest.main()
