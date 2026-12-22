# SPDX-License-Identifier: MIT
"""Tests for flow: the score and its rules, three scores and one cold choice, the signature proven alone, the storyboard
and the hand-off.

The three recorded scores in tests/fixtures/proposals/ceramics/scores are for the recorded idea of that fixture. Each
failing case is one of them with one thing changed.
"""
import copy
import json
import os
import re
import shutil
import time
import unittest
from pathlib import Path

from support import NODE, require, run
from test_review import PIXEL
from test_taste import Build, FIXTURE, PW, SCRIPTS, SKILL, load, module, needs_browser

SCORES = FIXTURE / "scores"
VOCAB = load(SCRIPTS / "techniques.json")
ARCS = load(SCRIPTS / "arcs.json")["arcs"]
CONTEXT = """
import fs from 'node:fs'; import { checkFlow, checkSet, arcOf, arcFaults } from '@/score.mjs';
const J = (f) => JSON.parse(fs.readFileSync(process.argv[1] + '/' + f)), t = J('concepts.json').treatments.find((x) => x.id === 'T1');
const ctx = { register: 'radical', scope: 'L', subject: J('direction.json').subject, taste: J('taste.json'), treatment: t, recentArcs: [] };
const said = (r) => r.issues.map((i) => `${i.level} ${i.where}: ${i.text}`);
const input = JSON.parse(fs.readFileSync(0));
"""


def ask(code, value):
    """One Node process for a whole table of cases."""
    out = run([NODE, "--input-type=module", "-e", (CONTEXT + code).replace("@/", SCRIPTS.as_uri() + "/"), str(FIXTURE)], input=json.dumps(value))
    assert out.returncode == 0, out.stderr
    return json.loads(out.stdout)


def act(d, aid):
    return next(a for a in d["acts"] if a["id"] == aid)


# ---------------------------------------------------------------- the score

@require(NODE, "node")
class Score(unittest.TestCase):
    """Each rule of a score: what is changed in the recorded score A, and what the check then says."""

    def test_the_three_recorded_scores_hold_and_differ(self):
        flows = {k: load(SCORES / f"{k}.json") for k in "ABC"}
        got = ask("console.log(JSON.stringify([Object.values(input).map((f) => checkFlow(f, ctx)), checkSet(input)]))", flows)
        for r in got[0]:
            self.assertEqual((r["status"], [i for i in r["issues"] if i["level"] == "fail"]), ("PASS", []), r["arc"])
        self.assertEqual(got[1], [])

    def cases(self):
        def change(text, fn):
            out.append((text, fn))
        out = []
        S = lambda **kw: (lambda d: d.update(**kw))
        A = lambda aid, **kw: (lambda d: act(d, aid).update(**kw))
        # the shape
        change(r"arc: the shape of the page", S(arc={"id": "journey", "why": "the kiln is a place to go through", "peak": "A3"}))
        change(r"arc\.why", lambda d: d["arc"].update(why="it fits"))
        change(r"arc\.peak: A2 is the peak and is quiet", lambda d: d["arc"].update(peak="A2"))
        change(r"arc countdown: .*(?:fall|does not|higher)", A("A3", step=900))
        # the verb
        change(r"verb: name the verb", lambda d: d["verb"].update(id="delight"))
        change(r"verb\.fact: F99 is not a fact", lambda d: d["verb"].update(fact="F99"))
        change(r"verb\.states: reveal moves between two", lambda d: d["verb"].update(states=["a glow with no edges", "a glow with no edges"]))
        # the acts
        change(r"acts\.A1: 5 screens; the signature runs 4 at most", A("A1", screens=5))
        change(r"acts\.A2: 3 screens; an act that explains runs 2 at most", A("A2", screens=3))
        change(r"acts\.A1: holds the scroll for 3\.5 screens; 3 at most", A("A1", screens=4, held=3.5))
        change(r"acts\.A4: \"swoosh\" is not in the vocabulary", A("A4", technique="swoosh"))
        change(r"acts\.A4: .* shares nothing with F4", A("A4", earned="Because it brings a sense of premium craft to the whole of the experience."))
        change(r"acts\.A4: shows: what is seen to happen", A("A4", shows="a grid entrance"))
        change(r"acts\.A4: a mid act names its technique", A("A4", technique=None))
        change(r"acts\.A5: the visitor acts here: this act is quiet or mid", A("A5", loud="loud"))
        change(r"acts\.A3: 1 small response", lambda d: act(d, "A3")["details"].pop())
        change(r"\"a delightful premium hover effect\" is an adjective", lambda d: act(d, "A3")["details"].append("a delightful premium hover effect"))
        change(r"acts\.A3: phone: what touch gets", A("A3", phone=""))
        change(r"acts\.A3: reduced: the designed version", A("A3", reduced=""))
        change(r"acts\.A6: owner", A("A6", owner=""))
        # what it is made of
        change(r"acts\.A3\.material: kind is one of", lambda d: act(d, "A3").pop("material"))
        change(r"acts\.A3\.material: a photo has an origin .* and a licence", lambda d: act(d, "A3")["material"].pop("licence"))
        change(r"acts\.A3\.material: what: the surface", lambda d: act(d, "A3")["material"].update(what="nice clay"))
        # one signature
        change(r"signature\.technique: grid-rule does", lambda d: d["signature"].update(technique="grid-rule"))
        change(r"signature: act A1 uses grid-rule", A("A1", technique="grid-rule"))
        change(r"signature\.returns: the act where the signature comes back", lambda d: d["signature"].pop("returns"))
        change(r"signature\.returns\.change", lambda d: d["signature"]["returns"].update(change="again"))
        for k in ("phone", "reduced", "keyboard"):
            change(rf"signature\.{k}: the signature's designed {k} version", lambda d, k=k: d["signature"].pop(k))
        change(r"signature: fluid-reveal is used again in A4", A("A4", technique="fluid-reveal", fact="F2", earned="At full heat the pots glow the same colour, so they are hidden once more."))
        # one thread
        change(r"thread: one small thing that travels", lambda d: d.pop("thread"))
        change(r"thread\.closes: it ends as it began", lambda d: d["thread"].update(closes=d["thread"]["opens"]))
        change(r"thread\.changes: it changes in 1 act", lambda d: d["thread"]["changes"].pop("A4"))
        change(r"thread\.changes: A9 is not an act", lambda d: d["thread"]["changes"].update(A9="It is somewhere that does not exist."))
        # the cast and what it costs
        change(r"cast: the cast repeats hover-carry", A("A4", technique="hover-carry"))
        change(r"acts\.A3: a loud act names its technique", A("A3", technique=None))
        # the seams
        change(r"acts\.A3: enter\.handoff: how it is reached from A2", lambda d: act(d, "A3").pop("enter"))
        change(r"acts\.A3: enter\.how", lambda d: act(d, "A3")["enter"].update(how="nicely"))
        change(r"acts\.A3: enter\.crosses", lambda d: act(d, "A3")["enter"].pop("crosses"))
        change(r"handoffs: A3 and A4 are both entered by match-cut", lambda d: act(d, "A3")["enter"].update(handoff="match-cut"))
        change(r"handoffs: every act fades in", lambda d: [a.update(enter={"handoff": "fade"}) for a in d["acts"][1:]])
        change(r"handoffs: 2 fades", lambda d: [act(d, x).update(enter={"handoff": "fade"}) for x in ("A2", "A5")])
        change(r"handoffs: more than two hard cuts", lambda d: [act(d, x).update(enter={"handoff": "cut", "how": "The picture is simply replaced by the next one."}) for x in ("A2", "A4", "A6")])
        change(r"handoffs: something crosses at 2 of 5 seams", lambda d: [act(d, x).update(enter={"handoff": h, "how": "The picture is simply replaced by the next one."}) for x, h in (("A2", "settle"), ("A3", "cut"))])
        # rhythm
        change(r"rhythm: 1 of 6 acts are quiet", lambda d: [act(d, x).update(loud="mid") for x in ("A2", "A5")])
        # the air, the hand and the machine
        change(r"atmosphere: 2 of", lambda d: [d["atmosphere"].update({k: ""}) for k in ("light", "depth")])
        change(r"details: \d+ small responses listed", lambda d: d.update(details=d["details"][:3]))
        change(r"performance\.phone", lambda d: d["performance"].pop("phone"))
        # the taste brief
        change(r"ledger J1: A2 is mid, and the taste brief says quiet", A("A2", loud="mid"))
        change(r"ledger: J3 of the taste brief has no act", A("A4", row="J2"))
        change(r"acts\.A2: row: which section", lambda d: act(d, "A2").pop("row"))
        change(r"beats: the chosen treatment's J3 has no act", A("A4", beat=""))
        return out

    def test_each_rule_is_broken_by_one_change(self):
        base, table = load(SCORES / "A.json"), self.cases()
        flows = []
        for _, fn in table:
            d = copy.deepcopy(base)
            fn(d)
            flows.append(d)
        got = ask("console.log(JSON.stringify(input.map((f) => said(checkFlow(f, ctx)))))", flows)
        for (want, _), said in zip(table, got, strict=True):
            with self.subTest(want):
                self.assertTrue(any(re.search(want, s) and s.startswith("fail") for s in said), said)

    def test_a_reason_lifts_a_length(self):
        d = load(SCORES / "A.json")
        act(d, "A2").update(screens=3, long="The wait of a day and a half is the content, and it is walked at one screen a day.")
        self.assertEqual(ask("console.log(JSON.stringify(checkFlow(input, ctx).status))", d), "PASS")

    def test_a_section_the_brief_keeps_quiet_owes_no_moment(self):
        """There is a most for supporting moments and no least: a least pushed effects into sections meant to stay plain."""
        d = load(SCORES / "A.json")
        act(d, "A2").update(technique=None)
        self.assertEqual(ask("console.log(JSON.stringify(checkFlow(input, ctx).status))", d), "PASS")
        crowd = "const b = (await import('@/score.mjs')).VOCAB.budgets.radical; b.cast = 1; console.log(JSON.stringify(said(checkFlow(input, ctx))))"
        self.assertTrue(any("supporting moments; the radical register carries at most 1" in s for s in ask(crowd, d)))

    def test_a_signature_that_comes_late_is_promised(self):
        d = load(SCORES / "A.json")
        d["signature"]["act"] = "A3"
        said = ask("console.log(JSON.stringify(said(checkFlow(input, ctx))))", d)
        self.assertTrue(any("signature.promise" in s for s in said), said)
        d["signature"]["promise"] = "The first screen already glows, and one rim is just visible in it."
        self.assertFalse(any("signature.promise" in s for s in ask("console.log(JSON.stringify(said(checkFlow(input, ctx))))", d)))

    def test_the_spending_of_the_brief_binds_the_signature(self):
        said = ask("ctx.taste.spend = [{ on: 'J2' }]; console.log(JSON.stringify(said(checkFlow(input, ctx))))", load(SCORES / "A.json"))
        self.assertTrue(any("the taste brief spends on J2, and the signature stands in open" in s for s in said), said)

    def test_a_recent_shape_needs_a_reason(self):
        d, code = load(SCORES / "A.json"), "ctx.recentArcs = ['countdown']; console.log(JSON.stringify(said(checkFlow(input, ctx))))"
        self.assertTrue(any("countdown shaped one of the last runs" in s for s in ask(code, d)))
        d["arc"]["again"] = "The number is the kiln's own, and no other shape has a zero in it."
        self.assertFalse(any("shaped one of the last runs" in s for s in ask(code, d)))

    def test_a_quiet_page_is_held_to_less(self):
        got = ask("console.log(JSON.stringify(['quiet', 'radical'].map((register) => said(checkFlow(input, { ...ctx, register })))))", load(SCORES / "A.json"))
        self.assertTrue(any("budget" in s for s in got[0]), "a WebGL reveal is more than a quiet page may spend")
        self.assertFalse(any("budget" in s and s.startswith("fail") for s in got[1]))

    def test_three_scores_differ_in_what_matters(self):
        flows = {k: load(SCORES / f"{k}.json") for k in "ABC"}
        flows["B"]["arc"]["id"] = "countdown"
        flows["C"]["verb"] = flows["A"]["verb"]
        got = ask("console.log(JSON.stringify([checkSet(input), checkSet({ A: input.A })]))", flows)
        self.assertEqual(sorted(got[0]), ["A and B have the same arc (countdown)", "A and C have the same fact under the signature (F2)", "A and C have the same verb (reveal)"])
        self.assertIn("1 score(s); three to choose from", got[1])


# ---------------------------------------------------------------- the shapes and the words for them

@require(NODE, "node")
class Shapes(unittest.TestCase):
    FITS = {  # act after act: (loud, step, handoff)
        "three-act-turn": dict(peak=4, acts=[("mid", None)] * 1 + [("quiet", None)] * 3 + [("loud", None), ("quiet", None)]),
        "crescendo": dict(peak=4, acts=[("quiet", None), ("quiet", None), ("mid", None), ("mid", None), ("loud", None), ("quiet", None)]),
        "countdown": dict(peak=3, acts=[("mid", "10"), ("mid", "7"), ("quiet", "3"), ("loud", "0"), ("quiet", None)]),
        "variations": dict(peak=3, acts=[("mid", "theme"), ("quiet", "colour"), ("mid", "size"), ("loud", "sound"), ("quiet", "speed")]),
        "rondo": dict(peak=3, acts=[("mid", "refrain"), ("quiet", None), ("mid", "refrain"), ("loud", None), ("quiet", "refrain")]),
        "call-and-response": dict(peak=3, acts=[("mid", "call"), ("quiet", "response"), ("mid", "call"), ("loud", "response"), ("quiet", None)]),
        "two-worlds": dict(peak=4, acts=[("mid", "A"), ("quiet", "B"), ("mid", "A"), ("quiet", "B"), ("loud", "both")]),
        "investigation": dict(peak=3, acts=[("mid", "question"), ("quiet", "lead"), ("mid", "false"), ("loud", "answer"), ("quiet", None)]),
        "zoom-in": dict(peak=3, acts=[("mid", "2 km"), ("quiet", "90 m"), ("mid", "1 m"), ("loud", "4 mm"), ("quiet", None)]),
        "travelling-shot": dict(peak=2, acts=[("mid", None, "camera-move"), ("quiet", None, "carry"), ("loud", None, "descend"), ("quiet", None, "camera-move")]),
        "one-day": dict(peak=2, acts=[("mid", "06:00"), ("quiet", "09:30"), ("loud", "13:00"), ("mid", "18:00"), ("quiet", "23:00")]),
        "assembly": dict(peak=3, acts=[("mid", "1"), ("quiet", "3"), ("mid", "8"), ("loud", "20"), ("quiet", None)]),
    }

    @staticmethod
    def build(spec):
        out = []
        for i, a in enumerate(spec["acts"]):
            loud, step, hand = (*a, None)[:3]
            out.append({"id": f"A{i}", "loud": loud, "screens": 1, **({"step": step} if step else {}), "enter": {"handoff": hand or "carry"}})
        return out

    CODE = "console.log(JSON.stringify(input.map(([id, acts, peak]) => arcFaults(arcOf(id), acts, peak))))"

    def test_at_least_ten_shapes_and_each_can_be_met(self):
        self.assertGreaterEqual(len(ARCS), 10)
        self.assertEqual({a["id"] for a in ARCS}, set(self.FITS), "every shape has a case here")
        got = ask(self.CODE, [[k, self.build(v), f"A{v['peak']}"] for k, v in self.FITS.items()])
        for k, faults in zip(self.FITS, got, strict=True):
            self.assertEqual(faults, [], k)

    def test_each_shape_refuses_a_page_that_only_borrows_its_name(self):
        plain = [{"id": f"A{i}", "loud": "loud" if i == 0 else "quiet", "screens": 1, "enter": {"handoff": "cut"}} for i in range(5)]
        got = ask(self.CODE, [[k, plain, "A0"] for k in self.FITS])
        for k, faults in zip(self.FITS, got, strict=True):
            self.assertTrue(faults, f"{k} accepts a list of sections that starts at full volume")

    def test_every_shape_says_what_it_is_and_how_it_goes_wrong(self):
        for a in ARCS:
            for k in ("name", "family", "does", "needs", "rule", "fault"):
                self.assertTrue(a.get(k), f"{a['id']}: {k}")
        self.assertGreaterEqual(len({a["family"] for a in ARCS}), 4)

    def test_a_deal_avoids_recent_shapes_and_mixes_families(self):
        family = {a["id"]: a["family"] for a in ARCS}
        got = module("import { dealArcs } from '@/score.mjs'; console.log(JSON.stringify(Array.from({ length: 60 }, (_, i) => dealArcs('s' + i, ['countdown', 'zoom-in', 'rondo'], 3).map((a) => a.id || a))))")
        for hand in got:
            self.assertEqual(len({family[i] for i in hand}), 3, hand)
            self.assertFalse({"countdown", "zoom-in", "rondo"} & set(hand), hand)
        self.assertGreater(len({i for h in got for i in h}), 6, "the deal is not always the same three")

    def test_the_hand_offs_are_many_and_each_is_a_way_across(self):
        ways = VOCAB["handoffs"]
        self.assertGreaterEqual(len(ways), 16)
        self.assertEqual(len({h["id"] for h in ways}), len(ways))
        self.assertNotIn("fade", {h["id"] for h in ways})
        for h in ways:
            self.assertIn(h["group"], VOCAB["groups"])
            for k in ("name", "does", "needs", "reduced"):
                self.assertTrue(h.get(k), f"{h['id']}: {k}")

    def test_the_vocabulary_names_kinds_of_moment_and_no_site(self):
        kit = {e["id"] for e in load(SCRIPTS / "catalog.json")["entries"]}
        text = json.dumps(VOCAB, ensure_ascii=False)
        self.assertNotRegex(text, r"https?://|\b(?:awwwards|lusion|igloo|apple\.com|stripe)\b")
        for t in VOCAB["techniques"]:
            self.assertIn(t["verb"], VOCAB["verbs"], t["id"])
            self.assertIn(t["cost"], ("low", "mid", "high"), t["id"])
            self.assertFalse(set(t.get("kit", [])) - kit, f"{t['id']} names a kit part that is not there")


# ---------------------------------------------------------------- the build, step by step

class Flow(Build):
    """The recorded project with its frame chosen and its three scores written."""

    def setUp(self):
        super().setUp()
        self.env["FF_PLAYWRIGHT_DIR"] = PW or ""
        for args in (("check-proposal",), ("choose", "A")):
            out = self.run_in("start.mjs", *args)
            self.assertEqual(out.returncode, 0, out.stdout + out.stderr)

    def flow(self, *args):
        return self.run_in("flow.mjs", *args)

    def record(self, tool, **facts):
        run([NODE, "--input-type=module", "-e", f"import {{ record }} from '{(SCRIPTS / 'evidence.mjs').as_uri()}'; record(process.argv[1], JSON.parse(process.argv[2]));", tool, json.dumps(facts)], cwd=self.dir)

    def answer_choice(self, letter="A", mark=4, **change):
        code = """
import fs from 'node:fs'; import { seal } from '@/jurors.mjs'; import { SCORE_MARKS } from '@/flow.mjs';
const [dir, want, mark, change] = process.argv.slice(1), f = dir + '/.ff/scores/choice.json', c = JSON.parse(fs.readFileSync(f)), d = JSON.parse(fs.readFileSync(dir + '/.ff/scores/deal.json'));
const l = ['X', 'Y', 'Z'].find((x) => seal(d.salt, x, want) === d.letters[x]);
c.critic = { who: 'fresh-context', wrote: false }; c.expected = 'a full screen photograph, a grid of pots, an about block and a form';
for (const x of ['X', 'Y', 'Z']) for (const k of Object.keys(SCORE_MARKS)) c.scores[x][k] = { mark: x === l ? Number(mark) : 2, seen: 'part 3 follows from part 2 by the shelf' };
Object.assign(c, { pick: l, why: 'the parts cannot change places without breaking the number', fix: 'make the second part half as long' }, JSON.parse(change)); fs.writeFileSync(f, JSON.stringify(c)); console.log(JSON.stringify(l));"""
        return module(code, self.dir, letter, mark, json.dumps(change))


@require(NODE, "node")
class Choosing(Flow):
    def test_init_deals_three_shapes_and_keeps_what_was_written(self):
        out = self.flow("init")
        self.assertNotEqual(out.returncode, 2, out.stderr)
        self.assertEqual(load(self.ff / "scores" / "A.json"), load(SCORES / "A.json"), "a score that somebody wrote is not written over")
        shutil.rmtree(self.ff / "scores")
        out = self.flow("init")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        fresh = [load(self.ff / "scores" / f"{k}.json") for k in "ABC"]
        self.assertEqual(len({f["arc"]["id"] for f in fresh}), 3)
        self.assertEqual([a["row"] for a in fresh[0]["acts"] if a.get("row")], ["open", "J1", "J2", "J3", "J4"])
        out = self.flow("check")
        self.assertEqual(out.returncode, 1, "an empty score does not hold")

    def test_no_score_before_a_frame_is_chosen(self):
        plan = load(self.ff / "plan.json")
        plan["chosen"] = None
        (self.ff / "plan.json").write_text(json.dumps(plan), encoding="utf-8")
        out = self.flow("init")
        self.assertEqual(out.returncode, 2)
        self.assertIn("no frame is chosen yet", out.stderr)

    def test_the_critic_reads_scores_without_names_and_the_choice_becomes_the_score(self):
        out = self.flow("score-brief")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        first, second = ((self.ff / "scores" / f).read_text(encoding="utf-8") for f in ("brief.md", "scores.md"))
        self.assertNotIn("### X", first, "what you would expect is written before the scores can be seen")
        self.assertIn("### X", second)
        brief = first + second
        for name in ("A.json", "B.json", "Score A", "countdown", "zoom-through"):
            self.assertNotIn(name, brief)
        self.assertIn("The page this category usually gets", brief)
        self.assertNotRegex((self.ff / "scores" / "deal.json").read_text(encoding="utf-8"), r'"[XYZ]": "[ABC]"', "the deal does not say which is which")
        self.answer_choice("B")
        out = self.flow("choose")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        self.assertEqual(load(self.ff / "flow.json")["arc"]["id"], "zoom-in")
        self.assertIn("make the second part half as long", out.stdout)
        # Work on the score since then is laid aside, not written over.
        d = load(self.ff / "flow.json")
        d["acts"][0]["copy"] = "The words somebody wrote by hand"
        (self.ff / "flow.json").write_text(json.dumps(d), encoding="utf-8")
        self.assertIn("set-aside-1.json", self.flow("choose").stdout)
        self.assertIn("wrote by hand", (self.ff / "scores" / "set-aside-1.json").read_text(encoding="utf-8"))

    def test_the_author_is_not_the_critic(self):
        self.flow("score-brief")
        self.answer_choice("A", critic={"who": "fresh-context", "wrote": True})
        out = self.flow("choose")
        self.assertNotEqual(out.returncode, 0)
        self.assertFalse((self.ff / "flow.json").exists())

    def test_none_is_chosen_when_none_is_good_enough(self):
        self.flow("score-brief")
        self.answer_choice("A", 3)   # 18 of 30
        out = self.flow("choose")
        self.assertEqual(out.returncode, 1, out.stdout + out.stderr)
        self.assertFalse((self.ff / "flow.json").exists())

    def test_the_critic_cannot_pick_one_it_marked_lower(self):
        self.flow("score-brief")
        letter = self.answer_choice("A")
        self.answer_choice("A", pick=next(x for x in "XYZ" if x != letter))
        out = self.flow("choose")
        self.assertNotEqual(out.returncode, 0, out.stdout)

    def test_a_score_that_does_not_hold_is_not_shown_to_the_critic(self):
        d = load(self.ff / "scores" / "C.json")
        d["signature"].pop("returns")
        (self.ff / "scores" / "C.json").write_text(json.dumps(d), encoding="utf-8")
        out = self.flow("score-brief")
        self.assertEqual(out.returncode, 1, out.stdout + out.stderr)

    def test_the_shape_and_the_verb_are_remembered(self):
        self.flow("score-brief")
        self.answer_choice("A")
        self.flow("choose")
        kept = json.dumps(load(self.env["FF_HISTORY"]))
        self.assertIn('"arc": "countdown"', kept)
        # From a folder inside it, a project is still itself, and not one that came before.
        inside = Path(self.dir, "src")
        inside.mkdir()
        out = run([NODE, str(SCRIPTS / "flow.mjs"), "check"], cwd=inside, env=self.env)
        self.assertNotIn("one of the last runs", out.stdout + out.stderr)
        self.assertIn("reveal", kept)


class Chosen(Flow):
    def setUp(self):
        super().setUp()
        shutil.copy(SCORES / "A.json", self.ff / "flow.json")

    def digests(self):
        return module("import { shapeDigest, signatureDigest } from '@/score.mjs'; import fs from 'node:fs'; const f = JSON.parse(fs.readFileSync(process.argv[1])); console.log(JSON.stringify([shapeDigest(f), signatureDigest(f)]))", self.ff / "flow.json")

    def proven(self, spike=None, board=None):
        shape, sig = self.digests()
        self.record("score choice", **{"pass": True, "pick": "A", "total": 24})
        self.record("taste pick", name="signature", of=3, jurors=3)
        s = load(self.ff / "flow.json")["signature"]
        self.record("signature", **{"pass": True, "picked": s.get("picked"), "technique": s["technique"], "jurors": 3, "signature": sig})
        self.record("spike review", **{"pass": True, "total": 20, "round": 1, "signature": sig, "shape": shape, **(spike or {})})
        self.record("storyboard review", **{"pass": True, "total": 20, "round": 1, "shape": shape, **(board or {})})
        shots = self.ff / "storyboard" / "shots"
        shots.mkdir(parents=True, exist_ok=True)
        ids = [a["id"] for a in load(self.ff / "flow.json")["acts"]]
        for f in [*ids, *(f"{a}--{b}" for a, b in zip(ids, ids[1:]))]:
            for w in (1440, 390):
                (shots / f"{f}-{w}.jpg").write_bytes(PIXEL)


@require(NODE, "node")
class Signature(Chosen):
    def test_three_candidates_from_three_facts_get_a_page_each(self):
        out = self.flow("signature")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        for s in ("S1", "S2", "S3"):
            self.assertTrue((self.ff / "signature" / s / "index.html").is_file())
        d = load(self.ff / "flow.json")
        d["signature"]["candidates"][1]["fact"] = "F2"
        (self.ff / "flow.json").write_text(json.dumps(d), encoding="utf-8")
        out = self.flow("signature")
        self.assertEqual(out.returncode, 1, out.stdout)
        self.assertIn("two candidates stand on F2", out.stdout + out.stderr)

    def test_nothing_is_taken_before_the_blind_pick(self):
        self.flow("signature")
        out = self.flow("signature", "--take")
        self.assertNotEqual(out.returncode, 0)

    def test_every_film_is_in_the_choice_and_three_choose(self):
        films = [f".ff/signature/{s}/strip.jpg" for s in ("S1", "S2", "S3")]
        def take(**pick):
            self.record("taste pick", **{"name": "signature", "winner": films[1], "of": 3, "jurors": 3, "order": films, "who": ["fresh-context"] * 3, **pick})
            return self.flow("signature", "--take")
        self.assertIn("the choice was made without S3", take(order=films[:2], of=2).stderr)
        self.assertIn("1 juror(s) chose. Three do", take(jurors=1, who=["fresh-context"]).stderr)
        for who in (["user"], ["self-cold"]):
            self.assertIn("SIGNATURE: S2", take(jurors=1, who=who).stdout)
        self.assertTrue(load(self.ff / "evidence.json")["runs"][-1]["cold"], "a choice by the builder says so")
        self.assertIn("SIGNATURE: S2", take().stdout)

    def test_two_low_marks_for_material_change_its_source(self):
        """Four rounds of better shaders left the first scored build at 2. The next round waits for another source."""
        got = module("import { sourceSpent, madeOf } from '@/flow.mjs'; import fs from 'node:fs'; const f = JSON.parse(fs.readFileSync(process.argv[1])), m = madeOf(f), r = (material, madeOf) => ({ marks: { material }, madeOf });"
                     "console.log(JSON.stringify([sourceSpent([r(2, m)], m), sourceSpent([r(2, m), r(2, m)], m), sourceSpent([r(2, m), r(3, m)], m), sourceSpent([r(2, m), r(2, m)], m + ' other')].map(Boolean)))", self.ff / "flow.json")
        self.assertEqual(got, [False, True, False, False])
        made = module("import { madeOfAct } from '@/score.mjs'; console.log(JSON.stringify(JSON.parse(process.argv[1]).map((lit) => madeOfAct({ material: { kind: 'code', origin: 'made here', lit } }))))",
                      json.dumps(["a soft light", "a light that is softer", "a light map, polyhaven:snowy_field", "wall/slate_normal.jpg, raked"]))
        self.assertEqual(made[0], made[1], "the same thing in other words is the same thing")
        self.assertEqual(len(set(made)), 3)

    def test_a_still_cannot_show_weight(self):
        spike = self.ff / "spike"
        spike.mkdir(exist_ok=True)
        (spike / "index.html").write_text("<!doctype html><title>s</title>", encoding="utf-8")
        out = self.flow("spike-brief")
        self.assertNotEqual(out.returncode, 0)
        self.assertRegex(out.stdout + out.stderr, "no film of the spike as it is now")


@require(NODE, "node")
class HandingOut(Chosen):
    def test_nothing_is_handed_out_before_the_signature_and_the_storyboard_pass(self):
        out = self.flow("handoff")
        self.assertNotEqual(out.returncode, 0)
        self.proven()
        out = self.flow("handoff")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        for why, over in (("spike", dict(spike={"pass": False, "total": 14})), ("another signature", dict(spike={"signature": "0" * 16})),
                          ("board", dict(board={"pass": False, "total": 12})), ("another shape", dict(board={"shape": "0" * 16}))):
            with self.subTest(why):
                self.proven(**over)
                self.assertNotEqual(self.flow("handoff").returncode, 0)

    def test_each_builder_gets_its_own_acts_and_both_seams(self):
        self.proven()
        self.flow("handoff")
        out = self.ff / "handoff"
        four = out / "builder-4"
        self.assertEqual({p.name for p in (four / "frames").iterdir()}, {f"{f}-{w}.jpg" for f in ("A4", "A3--A4", "A4--A5") for w in (1440, 390)})
        for f in ("brief.md", "contract.md", "taste.md", "rules.md", "tokens.css", "ff-stage.js"):
            self.assertTrue((four / f).is_file(), f)
        brief = (four / "brief.md").read_text(encoding="utf-8")
        self.assertIn("Show one cup in daylight at its true size", brief)      # its row of the ledger
        self.assertIn("30 at most", brief)                                     # its words
        self.assertIn("a drag on the rule shows", brief)
        self.assertNotIn("Ask for a piece before the kiln is packed", brief, "the work of another builder")
        self.assertEqual((four / "rules.md").read_text(encoding="utf-8"), (SKILL / "assets" / "builder-rules.md").read_text(encoding="utf-8"))
        self.assertIn("signature", (out / "lead.md").read_text(encoding="utf-8"))

    def test_what_several_acts_use_goes_to_everybody_with_a_bench(self):
        self.proven()
        shared = self.ff / "shared"
        (shared / "lib").mkdir(parents=True)
        (shared / "wall.js").write_text("// SPDX-License-Identifier: MIT\n// The wall of cups, drawn in the shared canvas.\n// draw(rect) paints it.\nexport const wall = 1;\n", encoding="utf-8")
        (shared / "page.css").write_text("/* The faces, the header\n   and the fields. */\nbody { margin: 0 }\n", encoding="utf-8")
        (shared / "lib" / "three.js").write_text("export {};\n", encoding="utf-8")
        flow = json.loads((self.ff / "flow.json").read_text(encoding="utf-8"))
        flow["lead"] = ["The header belongs to the lead: no act draws one."]
        (self.ff / "flow.json").write_text(json.dumps(flow), encoding="utf-8")
        out = self.flow("handoff")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        contract = (self.ff / "handoff" / "builder-4" / "contract.md").read_text(encoding="utf-8")
        self.assertIn("- `wall.js` The wall of cups, drawn in the shared canvas. draw(rect) paints it.", contract)
        self.assertIn("- `page.css` The faces, the header and the fields.", contract)
        self.assertNotIn("lib/three.js", contract, "a library is not explained")
        self.assertIn("The header belongs to the lead", contract)
        for f in ("bench.html", "ff-stage.js", "tokens.css", "shared/wall.js", "shared/lib/three.js"):
            self.assertTrue((self.ff / "acts" / f).is_file(), f)

    def test_an_act_without_its_words_is_named(self):
        self.proven()
        flow = json.loads((self.ff / "flow.json").read_text(encoding="utf-8"))
        for a in flow["acts"]:
            a["copy"] = f"The words of {a['id']}."
        (self.ff / "flow.json").write_text(json.dumps(flow), encoding="utf-8")
        self.assertNotIn("no words yet", self.flow("handoff").stdout)
        self.assertIn("The words of A4.", (self.ff / "handoff" / "builder-4" / "brief.md").read_text(encoding="utf-8"))
        flow["acts"][3]["copy"] = ""
        (self.ff / "flow.json").write_text(json.dumps(flow), encoding="utf-8")
        self.assertIn("no words yet for A4:", self.flow("handoff").stdout)
        self.assertIn("words are not a builder's to invent", (self.ff / "handoff" / "builder-4" / "brief.md").read_text(encoding="utf-8"))

    def test_the_contract_is_what_the_stage_can_do(self):
        """The first run promised builders a stage.gl that nobody had written. What is promised is now read from the code."""
        self.proven()
        self.flow("handoff")
        contract = (self.ff / "handoff" / "signature" / "contract.md").read_text(encoding="utf-8")
        named = set(re.findall(r"`stage\.(\w+)", contract))
        code = """
globalThis.addEventListener = () => {}; globalThis.innerWidth = 1200; globalThis.innerHeight = 800; globalThis.devicePixelRatio = 1; globalThis.requestAnimationFrame = () => 0; globalThis.cancelAnimationFrame = () => {};
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} }); globalThis.IntersectionObserver = class { observe() {} disconnect() {} unobserve() {} }; globalThis.ResizeObserver = globalThis.IntersectionObserver;
const el = { dataset: { act: 'A1' }, classList: { add() {}, remove() {} }, getBoundingClientRect: () => ({ top: 0, height: 10, bottom: 10, left: 0, width: 10 }) };
globalThis.document = { querySelector: () => el, querySelectorAll: () => [el], documentElement: { classList: { add() {}, remove() {}, toggle() {} }, dataset: {} }, body: { append() {}, prepend() {} }, addEventListener() {}, createElement: () => { throw new Error('no canvas here'); }, visibilityState: 'visible' };
globalThis.window = globalThis;
const { FFStage } = await import('@/../assets/stage/ff-stage.js'); let keys = [];
FFStage.act('A1', { mount(e, stage) { keys = Object.keys(stage); } }); FFStage.init({ gsap: { registerPlugin() {}, context: () => ({ revert() {} }), ticker: { add() {}, lagSmoothing() {} } } }); FFStage.start(); await new Promise((r) => setTimeout(r, 20)); console.log(JSON.stringify(keys)); process.exit(0);"""
        self.assertEqual(named, set(module(code)))

    def test_a_view_that_says_nothing_changed_is_not_drawn_again(self):
        code = """
globalThis.addEventListener = () => {}; globalThis.innerWidth = 1200; globalThis.innerHeight = 800; globalThis.devicePixelRatio = 1; globalThis.window = globalThis;
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
let top = 0, still = false, drawn = 0; const cls = { add() {}, remove() {}, contains: () => false }, el = { dataset: { act: 'A1' }, classList: cls, getBoundingClientRect: () => ({ top, height: 800, bottom: top + 800, left: 0, width: 1200 }) };
globalThis.document = { querySelector: () => el, querySelectorAll: () => [el], documentElement: { classList: cls }, body: { prepend() {} }, addEventListener() {}, createElement: () => ({ style: {}, setAttribute() {}, addEventListener() {} }), hidden: false };
class WebGLRenderer { setScissorTest() {} setClearColor() {} setPixelRatio() {} getPixelRatio() { return 1; } setSize() {} setScissor() {} setViewport() {} clear() {} }
const ticks = [], tick = () => { drawn = 0; for (const f of ticks) f(1); return drawn; };
const { FFStage } = await import('@/../assets/stage/ff-stage.js');
FFStage.act('A1', { mount(e, stage) { stage.view(el, { still: () => still, render() { drawn++; } }); } });
FFStage.init({ THREE: { WebGLRenderer }, gsap: { registerPlugin() {}, context: () => ({ revert() {} }), ticker: { add: (f) => ticks.push(f), lagSmoothing() {} } } }); FFStage.start();
const seen = [tick(), tick()]; still = true; seen.push(tick(), tick()); top = -40; seen.push(tick(), tick()); still = false; seen.push(tick()); console.log(JSON.stringify(seen)); process.exit(0);"""
        # Moving, moving; still, still; scrolled, and still at the new place; moving again.
        self.assertEqual(module(code), [1, 1, 0, 0, 1, 0, 1])


JUDGE = """
import fs from 'node:fs'; import { seal } from '@/jurors.mjs'; import { SPIKE_MARKS } from '@/flow.mjs'; import { BOARD_MARKS } from '@/storyboard.mjs';
const [dir, what, marks, blind] = process.argv.slice(1), base = `${dir}/.ff/${what}`, st = JSON.parse(fs.readFileSync(base + '/rounds.json')), f = `${base}/review-${st.open.n}/answers.json`, a = JSON.parse(fs.readFileSync(f)), k = st.open.sealed, want = JSON.parse(marks);
a.juror = { who: 'fresh-context', built: false }; a.read = 'a studio that fires pots and lets them cool'; a.first = 'the third frame, where the shelf is too even';
for (const p of a.pairs) { p.pick = ['X', 'Y', 'same'].find((v) => (seal(k.salt, p.n, v) === k.answers[p.n]) !== (blind === 'blind')); p.why = 'the edge of the second one'; }
for (const m of Object.keys(what === 'spike' ? SPIKE_MARKS : BOARD_MARKS)) a.marks[m] = { mark: want[m] ?? want.all, seen: 'in frame four the rim is lit from the left' };
fs.writeFileSync(f, JSON.stringify(a)); console.log('0');
"""


@require(NODE, "node")
@needs_browser
class SpikeRounds(Chosen):
    def film(self, n):
        """The spike as it is in round n, and a film of it."""
        spike = self.ff / "spike"
        spike.mkdir(exist_ok=True)
        (spike / "index.html").write_text(f"<!doctype html><title>{n}</title><p>{n}</p>", encoding="utf-8")
        (spike / "strip.jpg").write_bytes(PIXEL)
        self.record("motion strip", target=".ff/spike/index.html", width=1440, strip=".ff/spike/strip.jpg", spike=n)

    def round(self, n, blind="", **marks):
        self.film(n)
        out = self.flow("spike-brief")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        module(JUDGE, self.dir, "spike", json.dumps({"all": 4, **marks}), blind)
        return self.flow("spike")

    def test_it_passes_at_eighteen_and_not_with_a_one(self):
        out = self.round(1, all=3)
        self.assertEqual(out.returncode, 1, "15 of 25")
        self.assertIn("not yet", out.stdout)
        out = self.round(2, all=5, replay=1)
        self.assertEqual(out.returncode, 1, "21 of 25 with a mark of 1")
        out = self.round(3, all=4, material=3, replay=3)
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        self.assertIn("18 of 25", out.stdout)
        pack = "".join(p.read_text(encoding="utf-8") for p in (self.ff / "spike" / "review-3").glob("*.md"))
        self.assertNotRegex(pack, r"fluid|countdown|Nothing to see yet|F2\b", "the juror is not told what it is meant to be")

    def test_a_juror_who_fails_the_eye_check_does_not_count(self):
        out = self.round(1, "blind", all=5)
        self.assertEqual(out.returncode, 1, out.stdout + out.stderr)
        self.assertRegex(out.stdout + out.stderr, r"(?i)eye|pairs")

    def test_a_new_round_needs_a_new_film_and_material_needs_a_new_source(self):
        self.round(1, all=4, material=2, physicality=3)
        out = self.flow("spike-brief")
        self.assertNotEqual(out.returncode, 0)
        self.assertIn("nothing has changed since round 1", out.stderr)
        # Another film of the same page is the same page.
        (self.ff / "spike" / "full-00.jpg").write_bytes(PIXEL)
        self.record("motion strip", target=".ff/spike/index.html", width=1440, strip=".ff/spike/strip.jpg", spike=1, frames=9)
        self.assertIn("nothing has changed since round 1", self.flow("spike-brief").stderr)
        self.round(2, all=4, material=2, physicality=3)
        self.film(3)
        out = self.flow("spike-brief")
        self.assertNotEqual(out.returncode, 0, out.stdout)
        self.assertIn("Change what it is made of, not the shader", out.stderr)
        d = load(self.ff / "flow.json")
        act(d, "A1")["material"].update(kind="scan", origin="polyhaven:brick_kiln", licence="CC0")
        (self.ff / "flow.json").write_text(json.dumps(d), encoding="utf-8")
        self.assertEqual(self.flow("spike-brief").returncode, 0)

    def test_a_film_older_than_a_script_in_a_folder_does_not_count_and_one_of_a_server_does(self):
        self.film(1)
        part = self.ff / "spike" / "js" / "app.js"
        part.parent.mkdir()
        part.write_text("// changed after it was filmed", encoding="utf-8")
        later = time.time() + 30
        os.utime(part, (later, later))
        self.assertIn("no film of the spike as it is now", self.flow("spike-brief").stderr)
        os.utime(part, (later - 60, later - 60))
        (self.ff / "evidence.json").unlink()
        self.record("motion strip", target="http://localhost:4173/", width=1440, strip=".ff/spike/strip.jpg")
        self.assertEqual(self.flow("spike-brief").returncode, 0, "a spike that runs on its own server is filmed there")

    def test_three_rounds_and_then_the_user_decides(self):
        for n in (1, 2, 3):
            out = self.round(n, all=3)
        self.assertIn("STOP", out.stdout)
        self.film(4)
        out = self.flow("spike-brief")
        self.assertNotEqual(out.returncode, 0, "a fourth round is the user's to give")
        self.assertNotEqual(self.flow("spike", "--accept", "").returncode, 0, "in the user's words")
        out = self.flow("spike", "--accept", "Good enough for the first version, go on")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        last = [r for r in load(self.ff / "evidence.json")["runs"] if r["tool"] == "spike review"][-1]
        self.assertEqual((last["pass"], last["accepted"]), (False, True), "accepted is not passed")


# ---------------------------------------------------------------- the storyboard

@require(NODE, "node")
class Storyboard(Chosen):
    def test_a_frame_for_every_act_and_every_seam(self):
        out = self.run_in("storyboard.mjs", "init")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        self.assertEqual({p.stem for p in (self.ff / "storyboard").glob("*.html")}, {"A1", "A1--A2", "A2", "A2--A3", "A3", "A3--A4", "A4", "A4--A5", "A5", "A5--A6", "A6"})
        self.assertIn("tokens.css", (self.ff / "storyboard" / "A1.html").read_text(encoding="utf-8"))

    def draw(self, blank=(), twin=(), wide=()):
        self.run_in("storyboard.mjs", "init")
        for i, f in enumerate(sorted((self.ff / "storyboard").glob("*.html"))):
            n = 0 if f.stem in twin else i
            body = "" if f.stem in blank else f'<main style="position:relative;height:100%;background:hsl({n * 31} 45% {30 + n * 4}%)"><h1 style="position:absolute;left:{n * 9 % 60}%;top:{n * 17 % 60}%;margin:0;font-size:9vw">Pot {n}</h1><div style="position:absolute;right:{n * 7 % 40}%;bottom:{n * 13 % 50}%;width:{18 + n * 2}%;height:34%;background:#0007"></div></main>'
            if f.stem in wide:
                body = body.replace("</main>", '<div style="width:700px;height:20px;background:#fff"></div></main>')
            f.write_text(f.read_text(encoding="utf-8").replace("<main></main>", body), encoding="utf-8")
        return self.run_in("storyboard.mjs", "render")

    @needs_browser
    def test_the_boards_are_drawn_at_two_widths(self):
        out = self.draw()
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        for f in ("board.jpg", "board-phone.jpg", "shots/A3--A4-390.jpg"):
            self.assertTrue((self.ff / "storyboard" / f).is_file(), f)
        out = self.run_in("storyboard.mjs", "brief")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)

    @needs_browser
    def test_its_rounds_follow_a_change_and_an_answer_is_counted(self):
        self.draw()
        self.run_in("storyboard.mjs", "brief")
        module(JUDGE, self.dir, "storyboard", json.dumps({"all": 3}), "")
        out = self.run_in("storyboard.mjs", "brief")
        self.assertIn("round 1 has been answered and not counted yet", out.stderr)
        self.assertEqual(self.run_in("storyboard.mjs", "check").returncode, 1, "15 of 25")
        out = self.run_in("storyboard.mjs", "brief")
        self.assertIn("nothing has changed since round 1", out.stderr)
        self.assertNotEqual(self.flow("handoff").returncode, 0)
        # The tokens are part of every frame: a colour changed there is a change, and the boards are drawn again first.
        tokens = self.ff / "tokens.css"
        tokens.write_text(tokens.read_text(encoding="utf-8") + "\n:root { --ff-extra: 1; }\n", encoding="utf-8")
        later = time.time() + 30
        os.utime(tokens, (later, later))
        self.assertIn("tokens.css changed since the boards were drawn", self.run_in("storyboard.mjs", "brief").stderr)
        os.utime(tokens, (1, 1))
        self.assertEqual(self.run_in("storyboard.mjs", "brief").returncode, 0)

    @needs_browser
    def test_empty_alike_and_wide_frames_are_named(self):
        out = self.draw(blank=("A2",), twin=("A4", "A5"), wide=("A6",))
        self.assertEqual(out.returncode, 1, out.stdout + out.stderr)
        self.assertRegex(out.stdout, r"A2\b.*(?:empty|nothing)")
        self.assertRegex(out.stdout, r"A4\b.*A5\b|A5\b.*A4\b")
        self.assertRegex(out.stdout, r"A6\b.*(?:wide|sideways)")


if __name__ == "__main__":
    unittest.main()
