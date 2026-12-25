# SPDX-License-Identifier: MIT
"""Tests for 0.5.1: the concept engine, the propose stage, authored sketches, the
anti-clone check, imagery that belongs to the brand, and the gate and activation
defects that release fixed.

The recorded proposal in tests/fixtures/proposals/ceramics is a real answer to a
real request. Each failing case is that answer with one thing broken, so a test
shows what is refused and that the message says what to write instead.
"""
import copy
import json
import os
import re
import shutil
import subprocess
import tempfile
import time
import unittest
from pathlib import Path

from support import NODE, ROOT, playwright_dir, require, run

SKILL = Path(ROOT, "skills", "form-and-force")
SCRIPTS = SKILL / "scripts"
KIT = SKILL / "assets" / "kit"
FIXTURE = Path(ROOT, "tests", "fixtures", "proposals", "ceramics")
PW = playwright_dir()
needs_browser = unittest.skipUnless(PW, "set FF_PLAYWRIGHT_DIR to a Playwright install to run the rendered tests")
LAYOUTS = sorted((KIT / "compositions").glob("*.html")) + sorted((KIT / "experiences").glob("*.html"))


def load(p):
    return json.loads(Path(p).read_text(encoding="utf-8"))


def node(script, *args, cwd=None, env=None, stdin=None):
    full = {**os.environ, "FF_HISTORY": os.path.join(tempfile.gettempdir(), "ff-test-history-none.json"), **(env or {})}
    return run([NODE, str(SCRIPTS / script), *map(str, args)], cwd=cwd, env=full, input=stdin)


class Job(unittest.TestCase):
    """A project folder with the recorded proposal in it."""

    def setUp(self):
        self.dir = tempfile.mkdtemp(prefix="ff-concept-")
        self.ff = Path(self.dir, ".ff")
        self.history = os.path.join(self.dir, "history.json")
        self.env = {"FF_HISTORY": self.history}

    def tearDown(self):
        shutil.rmtree(self.dir, ignore_errors=True)

    def answered(self, **edit):
        """Lay the recorded answer out; edit maps a file's name to a function that breaks one thing in it."""
        shutil.rmtree(self.ff, ignore_errors=True)
        shutil.copytree(FIXTURE, self.ff)
        for name, change in edit.items():
            doc = load(self.ff / f"{name}.json")
            change(doc)
            (self.ff / f"{name}.json").write_text(json.dumps(doc), encoding="utf-8")

    def start(self, *args):
        return node("start.mjs", *args, "--history", self.history, cwd=self.dir, env=self.env)

    def concept(self, *args):
        out = node("concept_check.mjs", ".ff/concepts.json", "--json", *args, cwd=self.dir, env=self.env)
        self.assertIn(out.returncode, (0, 1), out.stderr)
        return json.loads(out.stdout)

    def check(self):
        out = self.start("check-proposal", "--json")
        self.assertIn(out.returncode, (0, 1), out.stderr)
        return out.returncode, json.loads(out.stdout) if out.stdout.strip().startswith("{") else out.stderr

    def refuses(self, pattern, step=None, **edit):
        """check-proposal refuses the broken answer with a message that says what is wrong."""
        self.answered(**edit)
        code, got = self.check()
        self.assertEqual(code, 1, "a broken answer was accepted")
        said = " | ".join(f"{i['step']}: {i['where']}: {i['text']}" for i in got["issues"])
        self.assertRegex(said, pattern)
        if step:
            self.assertIn(step, {i["step"] for i in got["issues"]})
        self.assertNotIn("    at ", said)


# ---------------------------------------------------------------- seeds, treatments, critic

@require(NODE, "node")
class Concepts(Job):
    def seed(self, sid, **fields):
        def change(doc):
            s = next(x for x in doc["seeds"] if x["id"] == sid)
            for k, v in fields.items():
                s[k] = v
        return change

    def broken(self, pattern, change, *args):
        self.answered(concepts=change)
        got = self.concept(*args)
        self.assertEqual(got["status"], "FAIL")
        self.assertRegex(" | ".join(f"{i['where']}: {i['text']}" for i in got["issues"] if i["level"] == "fail"), pattern)

    def test_the_recorded_concepts_pass_and_are_ranked(self):
        self.answered()
        got = self.concept()
        self.assertEqual(got["status"], "PASS", got["issues"])
        self.assertEqual([r["id"] for r in got["ranking"]], ["T1", "T3", "T2"])
        self.assertTrue(all(r["passes"] for r in got["ranking"]))

    def test_an_idea_that_works_for_a_rival_is_not_kept(self):
        def swap(doc):
            doc["seeds"][0]["tests"]["swap"]["survives"] = False
        self.broken(r"seed S1: is kept although it fails the swap test", swap)
        self.broken(r"treatment T1: is a swappable concept: S1 still works with .+'s name on it", swap)

    FIRST = {"the-visitors-hand": ("The visitor throws a pot on a wheel by dragging the clay upwards", "F8"), "the-trades-instrument": ("A firing log of hours and degrees runs the page as you scroll", "F1"),
             "one-changed-law": ("Glaze runs uphill over the headline and dries there", "F9"), "raw-to-finished": ("One cup is followed from a lump of clay to a breakfast table", "F8"),
             "follow-its-journey": ("A parcel of cups is packed, posted and unpacked in somebody's kitchen", "F15"), "done-to-this-page": ("The page cracks like a glaze when it is touched", "F11"),
             "name-at-its-word": ("The wordmark is stamped into wet clay like a foot mark", "F9"), "the-way-in": ("A studio door opens on the finished shelf", "F3")}

    def today(self, first=None, look=("mechanism", "shape", "unsaid", "equity"), critic=None, treat=None, ideas=()):
        """The recorded answer, held to the rules of a request made now: first answers, dealt kinds of fact, a critic who commits first."""
        first = {**self.FIRST, **(first or {})}

        def concepts(d):
            d["first"] = [{"from": k, "idea": v[0], "fact": v[1]} for k, v in first.items() if v]
            for t in d["treatments"]:
                for x in t["execution"]:
                    if x["with"] == "bespoke" and x.get("moves"):
                        x["nearest"] = {"part": "pinned-steps", "lacks": "it changes pictures in steps and cannot follow one scale"}
            if treat:
                treat(d["treatments"])

        def marks(d):
            d["expected"] = ["A pot turns on a wheel behind the name", "The shelf of pots slides past sideways", "Glaze colours pour down the screen", "The potter's hands open a lump of clay", "A cup is held up to the light", "The kiln glows and goes dark"]
            if critic:
                critic(d)
        self.answered(request=lambda d: (d.update(look=list(look)), d["recent"].update(ideas=list(ideas))), concepts=concepts, critic=marks)
        return " | ".join(f"{i['where']}: {i['text']}" for i in self.concept()["issues"] if i["level"] == "fail")

    def test_first_answers_are_spent(self):
        """Ten runs of one brief came back with the same three ideas, each under another dealt question."""
        self.assertEqual(self.today(), "")
        self.assertRegex(self.today(first={"the-way-in": None, "name-at-its-word": None}), r"first: no first answer to name-at-its-word, the-way-in")
        self.assertRegex(self.today(first={"the-way-in": ("A full-bleed hero photo of a hand shaping clay on the wheel", "F3")}), r"first answer to the-way-in is page furniture")
        self.assertRegex(self.today(first={k: (v[0], "F1") for k, v in self.FIRST.items()}), r"stand on 1 fact\(s\)")
        self.assertRegex(self.today(first={"one-changed-law": ("A ruler along the edge measures every mug before and after", "F4")}), r"treatment T2: stands on F4, the fact behind your first answer to one-changed-law")
        idea = load(FIXTURE / "concepts.json")["treatments"][0]["idea"]
        self.assertRegex(self.today(first={"the-way-in": (idea, "F1")}), r"treatment T1: is your first answer to the-way-in in other words")
        self.assertRegex(self.today(look=("vernacular", "unsaid", "equity", "ritual")), r"0 of the three stand on a fact of the kinds this run looks at")

    def test_rewriting_a_first_answer_does_not_free_the_idea(self):
        """Seen in a run: refused for its own first answer, the model changed the answer and kept the favourite."""
        idea = load(FIXTURE / "concepts.json")["treatments"][0]["idea"]
        refused = r"treatment T1: is your first answer to the-way-in in other words"
        self.assertRegex(self.today(first={"the-way-in": (idea, "F1")}), refused)
        self.assertEqual(len(load(self.ff / "request.json")["spent"]), 8)
        doc = load(self.ff / "concepts.json")
        for o in doc["first"]:
            if o["from"] == "the-way-in":
                o.update(idea=self.FIRST["the-way-in"][0], fact="F3")
        (self.ff / "concepts.json").write_text(json.dumps(doc), encoding="utf-8")
        got = self.concept()["issues"]
        self.assertRegex(" | ".join(f"{i['where']}: {i['text']}" for i in got if i["level"] == "fail"), refused)
        self.assertTrue([i for i in got if i["level"] == "warn" and "the-way-in was changed after it was checked" in i["text"]], got)

    def test_an_idea_is_not_sold_twice(self):
        idea = load(FIXTURE / "concepts.json")["treatments"][2]["idea"]
        self.assertRegex(self.today(ideas=[idea]), r"treatment T3: is the idea of one of your recent projects")

    def test_a_critic_who_expected_it_is_not_surprised(self):
        idea = load(FIXTURE / "concepts.json")["treatments"][0]["idea"]

        def foresaw(d):
            d["expected"][0] = idea
            d["scores"]["T1"]["surprise"]["mark"] = 5
        self.assertRegex(self.today(critic=foresaw), r"T1 surprise: 5/5, but the critic expected it")
        self.assertRegex(self.today(critic=lambda d: d.update(expected=[])), r"expected holds 0 idea\(s\)")
        self.today()
        self.assertEqual(node("concept_check.mjs", "critic-brief", cwd=self.dir, env=self.env).returncode, 0)
        brief = (self.ff / "critic-brief.md").read_text(encoding="utf-8")
        self.assertIn("Write down the six ideas", brief)
        second = (self.ff / "critic-treatments.md").read_text(encoding="utf-8")
        for t in load(self.ff / "concepts.json")["treatments"]:
            self.assertNotIn(t["idea"], brief, "what you would expect is written before the ideas can be seen")
            self.assertIn(t["idea"], second)
        self.assertNotIn(self.FIRST["the-visitors-hand"][0], brief + second, "the critic does not read the author's own list")

    def test_bespoke_motion_has_looked_at_the_kit(self):
        def unread(ts):
            for x in ts[0]["execution"]:
                x.pop("nearest", None)
        self.assertRegex(self.today(treat=unread), r"treatment T1: execution 1: bespoke motion names the kit part that comes nearest")

    def test_the_same_idea_is_known_in_other_words(self):
        """Thirty recorded treatments of one brief, sorted by hand into the ideas they are."""
        script = """
(async () => {
  const { sameIdea } = await import(process.argv[1] + '/concept.mjs'), runs = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8')).runs;
  const kind = (t) => (/shrink|12 ?percent|twelve|contracts|wet size|12%/i.test(t) ? 'shrinks' : /\\blog\\b|temperature|cooling curve|kiln time|cools/i.test(t) ? 'firing' : /pull|drag|throws? /i.test(t) ? 'throwing' : null);
  const all = runs.flatMap((r, run) => r.frames.map((f) => ({ run, own: new Set(r.own), text: f.title + '. ' + f.idea }))).map((x) => ({ ...x, kind: kind(x.text) }));
  let same = 0, caught = 0, other = 0, wrong = 0;
  for (const a of all) for (const b of all) if (a.run !== b.run) { const hit = sameIdea(a.text, b.text, a.own); if (a.kind && a.kind === b.kind) { same++; caught += hit; } else { other++; wrong += hit; } }
  console.log(JSON.stringify({ caught: caught / same, wrong: wrong / other, other }));
})();"""
        out = run([NODE, "-e", script, str(SCRIPTS), str(Path(ROOT, "tests", "fixtures", "variety", "ceramics-0.5.1.json"))])
        self.assertEqual(out.returncode, 0, out.stderr)
        r = json.loads(out.stdout)
        self.assertGreater(r["caught"], 0.45)
        self.assertLess(r["wrong"], 0.01)
        self.assertGreater(r["other"], 400)

    def test_the_facts_to_look_at_change_from_run_to_run(self):
        looks = []
        for seed in "abcdefgh":
            self.assertEqual(self.start("Make me a website for a ceramics studio.", "--explore", "--seed", seed, "--force", "--json").returncode, 0)
            looks.append(tuple(sorted(load(self.ff / "request.json")["look"])))
        self.assertTrue(all(len(x) == 4 for x in looks))
        self.assertGreaterEqual(len(set(looks)), 6)

    def test_the_spread_is_held(self):
        def no_brand(doc):
            for s in doc["seeds"]:
                s["hero"] = "type" if s["hero"] == "brand" else s["hero"]
        self.broken(r"0 seed\(s\) make the brand itself the experience", no_brand, "--stage", "seeds")

        def no_entrance(doc):
            for s in doc["seeds"]:
                s["entrance"] = False
        self.broken(r"0 seed\(s\) are an entrance that becomes the hero", no_entrance, "--stage", "seeds")

        def all_3d(doc):
            for s in doc["seeds"]:
                s["uses3d"] = True
        self.broken(r"0 seed\(s\) need no 3D or WebGL", all_3d, "--stage", "seeds")
        self.broken(r"11 seed\(s\); write 12 or more", lambda d: d["seeds"].pop(), "--stage", "seeds")

    def test_nothing_killed_means_nothing_was_tested(self):
        def all_kept(doc):
            for s in doc["seeds"]:
                s["verdict"] = "keep"
                for t in s["tests"].values():
                    t["survives"] = True
        self.broken(r"no seed was killed or pushed", all_kept, "--stage", "seeds")

    def test_an_exhausted_move_needs_its_reason(self):
        idea = {"idea": "Thousands of particles drift and assemble into the studio's logo while the page loads"}
        self.broken(r"seed S2: uses an exhausted move", self.seed("S2", cliche=None, **idea), "--stage", "seeds")
        cliches = load(SCRIPTS / "concept.json")["cliches"]
        self.assertGreaterEqual(len(cliches), 15)
        for c in cliches:
            re.compile(c["rx"])
            self.assertTrue(c["earnedIf"], f"{c['id']} cannot be earned: it is a ban, not a test")

    def test_the_dealt_questions_are_answered_first(self):
        self.broken(r"prompts: no seed answers borrowed-method", self.seed("S6", **{"from": "one-image"}), "--stage", "seeds")

    def test_every_beat_is_built_by_something(self):
        def unmapped(doc):
            doc["treatments"][0]["execution"] = [x for x in doc["treatments"][0]["execution"] if "J1" not in x["beats"]]
        self.broken(r"treatment T1: no execution for J1", unmapped)

    def test_a_part_needs_a_job_and_a_layout_is_not_a_part(self):
        def jobless(doc):
            next(x for x in doc["treatments"][1]["execution"] if x["parts"])["job"] = ""
        self.broken(r"lines-mask has no job", jobless)

        def layout(doc):
            next(x for x in doc["treatments"][1]["execution"] if x["parts"])["parts"] = ["broadsheet"]
        self.broken(r"\"broadsheet\" is a composition: a reference to study, never markup to paste", layout)

    def test_no_kit_part_at_all_is_a_valid_answer(self):
        self.answered()
        t3 = load(self.ff / "concepts.json")["treatments"][2]
        self.assertFalse(any(x["parts"] for x in t3["execution"]), "the fixture's third idea uses none")
        self.assertEqual(self.concept()["status"], "PASS")

    def test_the_moment_is_designed_for_everyone(self):
        def static(doc):
            doc["treatments"][0]["signature"]["reduced"] = "None."
        self.broken(r"signature\.reduced", static)

    def test_three_treatments_are_three_thoughts(self):
        def one_hero(doc):
            for t in doc["treatments"]:
                t["hero"]["kind"] = "type"
        self.broken(r"all have the same hero", one_hero)

    def test_bespoke_motion_keeps_the_contract(self):
        def loose(doc):
            next(x for x in doc["treatments"][0]["execution"] if x["with"] == "bespoke")["contract"]["cleanup"] = ""
        self.broken(r"bespoke motion keeps the kit's contract; not answered: cleanup", loose)

    def test_the_critic_reads_cold_and_has_to_compare(self):
        def critic(change):
            self.answered(critic=change)
            return " | ".join(i["text"] for i in self.concept()["issues"] if i["level"] == "fail")
        self.assertIn("read the seeds or the rationale", critic(lambda d: d["judge"].update(saw=["brief", "seeds"])))

        def flat(doc):
            for marks in doc["scores"].values():
                for m in marks.values():
                    m["mark"] = 4
        self.assertIn("did not compare them", critic(flat))

        def low(doc):
            for i, marks in enumerate(doc["scores"].values()):
                for m in marks.values():
                    m["mark"] = 2
                marks["access"]["mark"] = 3 - i % 2
        self.assertIn("Write new seeds once", critic(low))
        doc = load(self.ff / "concepts.json")
        doc["round"] = 2
        (self.ff / "concepts.json").write_text(json.dumps(doc))
        second = self.concept()
        self.assertEqual(second["status"], "PASS", "a second round goes on with the best")
        self.assertTrue(any("say in the report that it fell short" in i["text"] for i in second["issues"]))

    def test_xl_work_needs_a_critic_who_did_not_write_it(self):
        self.answered(critic=lambda d: d["judge"].update(who="self-cold"))
        self.assertEqual(self.concept("--scope", "L")["status"], "PASS")
        self.assertEqual(self.concept("--scope", "XL")["status"], "FAIL")

    def test_the_critics_brief_holds_no_rationale(self):
        self.answered()
        out = node("concept_check.mjs", "critic-brief", cwd=self.dir, env=self.env)
        self.assertEqual(out.returncode, 0, out.stderr)
        brief = "".join((self.ff / f).read_text(encoding="utf-8") for f in ("critic-brief.md", "critic-treatments.md"))
        doc = load(self.ff / "concepts.json")
        self.assertIn(doc["treatments"][0]["idea"], brief)
        for s in doc["seeds"]:
            self.assertNotIn(s["tests"]["swap"]["why"], brief)


# ---------------------------------------------------------------- the propose stage

@require(NODE, "node")
class Propose(Job):
    BRIEF = "Make me a website for VisionPilot."

    def test_an_explored_site_starts_with_questions_and_remembers_nothing(self):
        out = self.start(self.BRIEF, "--explore", "--seed", "a")
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertEqual({p.name for p in self.ff.iterdir()}, {"request.json", "direction.json", "concepts.json", "proposal.json", "gate.json"})
        req = load(self.ff / "request.json")
        self.assertEqual(req["brief"], self.BRIEF)
        self.assertEqual(sum(1 for p in req["prompts"] if p["must"]), 8)
        self.assertTrue(load(self.ff / "gate.json")["armed"])
        self.assertFalse(os.path.exists(self.history), "only a choice is remembered")
        layouts = {p.stem for p in LAYOUTS}
        self.assertFalse([x for x in layouts if re.search(rf"\b{x}\b", out.stdout)], "no layout is offered before there is an idea")
        again = self.start("check-proposal")
        self.assertEqual(again.returncode, 1)
        self.assertIn("not ready to check", again.stderr)
        self.assertEqual(load(self.ff / "request.json")["tries"], {}, "an untouched template is not a try")

    def test_the_few_choices_rest_in_turn(self):
        script = "Promise.all([import(process.argv[1] + '/propose.mjs'), import(process.argv[1] + '/palette.mjs')]).then(([p, c]) => console.log(JSON.stringify({ fits: Object.fromEntries(p.REGISTERS.map((r) => [r, Object.values(c.STRATEGIES).filter((s) => s.registers.includes(r)).length])), runs: [...'abcdefghijkl'].map((s) => p.dealResting(s)) })))"
        r = json.loads(run([NODE, "-e", script, str(SCRIPTS)]).stdout)
        for register, n in r["fits"].items():
            self.assertGreaterEqual(n, 6, f"{register}: ten runs cannot spend colour five ways from fewer")
            for x in r["runs"]:
                self.assertEqual(n - len(x["strategies"][register]), 4, register)
                self.assertNotIn(x["dealt"][register], x["strategies"][register])
        self.assertGreaterEqual(len({tuple(sorted(x["strategies"]["radical"])) for x in r["runs"]}), 5)
        self.assertGreaterEqual(len({tuple(sorted(x["actions"])) for x in r["runs"]}), 6)

    def test_ten_runs_spend_colour_five_ways_even_with_a_stubborn_model(self):
        """The model here always wants the same three strategies, and takes the dealt one only because it must. Forty times ten runs, in every register."""
        script = """import(process.argv[1] + '/propose.mjs').then((p) => import(process.argv[1] + '/palette.mjs').then(({ STRATEGIES }) => {
          const ids = Object.keys(STRATEGIES), out = {};
          for (const r of p.REGISTERS) { const fit = ids.filter((id) => STRATEGIES[id].registers.includes(r)), counts = [];
            for (let set = 0; set < 40; set++) { const seen = new Set(), wants = [...fit.slice(set % fit.length), ...fit.slice(0, set % fit.length)];
              for (let run = 0; run < 10; run++) { const d = p.dealResting(`s${set}-${run}`), open = wants.filter((id) => !d.strategies[r].includes(id)); [d.dealt[r], ...open.filter((id) => id !== d.dealt[r]).slice(0, 2)].forEach((id) => seen.add(id)); }
              counts.push(seen.size); }
            out[r] = Math.min(...counts); }
          console.log(JSON.stringify(out)); }))"""
        out = run([NODE, "-e", script, str(SCRIPTS)])
        self.assertEqual(out.returncode, 0, out.stderr)
        for register, fewest in json.loads(out.stdout).items():
            self.assertGreaterEqual(fewest, 5, register)

    def test_the_strategy_dealt_to_a_run_is_used_or_answered(self):
        script = """import(process.argv[1] + '/propose.mjs').then((p) => { const resting = { dealt: { radical: 'duotone' } }, ctx = { register: 'radical', resting }, f = (...s) => s.map((strategy) => ({ palette: { from: 'subject', strategy } }));
          const n = (frames, c = ctx) => p.checkDealtStrategy(frames, c).length, why = f('tinted-paper'); why[0].palette.whyNotDealt = 'every idea here stands on the one colour of raw clay';
          const used = p.dealResting('x', { strategies: ['ink-alone'] });
          console.log(JSON.stringify([n(f('tinted-paper', 'ink-alone', 'duotone')), n(f('tinted-paper', 'ink-alone')), n(why), n(f('tinted-paper'), { ...ctx, brand: { colors: { ground: '#ffffff' } } }), n(f('tinted-paper'), { register: 'radical' }), p.REGISTERS.every((r) => used.strategies[r].includes('ink-alone'))])); })"""
        out = run([NODE, "-e", script, str(SCRIPTS)])
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertEqual(json.loads(out.stdout), [0, 1, 0, 0, 0, True])

    def test_every_strategy_reads_at_any_hue(self):
        script = """import(process.argv[1] + '/palette.mjs').then((m) => { const bad = []; for (const strategy of Object.keys(m.STRATEGIES)) for (let hue = 0; hue < 360; hue += 5) { const p = m.makePalette({ strategy, hue, seed: 's' + hue, keep: true }); if (p.fails.length || m.contrast(p.tokens.ink, p.tokens.ground) < 7) bad.push([strategy, hue, p.fails]); } console.log(JSON.stringify(bad)); })"""
        out = run([NODE, "-e", script, str(SCRIPTS)])
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertEqual(json.loads(out.stdout), [])

    def test_a_field_of_yellow_is_yellow_and_not_mud(self):
        script = "import(process.argv[1] + '/palette.mjs').then((m) => console.log(JSON.stringify([86, 92, 112, 30, 250].map((hue) => { const p = m.makePalette({ strategy: 'colour-field', hue, seed: 's' }), c = m.hexToOklch(p.tokens.ground); return [c.L, c.C, m.contrast(p.tokens.ink, p.tokens.ground)]; }))))"
        out = run([NODE, "-e", script, str(SCRIPTS)])
        self.assertEqual(out.returncode, 0, out.stderr)
        rows = json.loads(out.stdout)
        for L, C, read in rows[:3]:
            self.assertGreater(L, 0.82)
            self.assertGreater(C, 0.14)
            self.assertGreaterEqual(read, 7)
        for L, _, _ in rows[3:]:
            self.assertLess(L, 0.84, "the other hues keep their depth")

    def test_every_answer_has_a_schema_that_its_template_and_a_real_answer_fit(self):
        script = """
const [scripts, dir] = process.argv.slice(1), load = (f) => JSON.parse(require('fs').readFileSync(dir + '/' + f + '.json', 'utf8'));
(async () => {
  const { ANSWERS: A, PROPOSAL_TEMPLATE: P } = await import(scripts + '/propose.mjs'), { TEMPLATE: T } = await import(scripts + '/concept.mjs'), { validateAgainst: v } = await import(scripts + '/force.mjs');
  const c = load('concepts'), p = load('proposal'), k = load('critic'), parts = ['type', 'palette', 'motion', 'imagery'];
  const errors = [...c.seeds.flatMap((s) => v(s, A.seed, s.id)), ...c.treatments.flatMap((t) => v(t, A.treatment, t.id)), ...v(k, A.critic, 'critic'), ...Object.values(k.scores).flatMap((m) => Object.values(m).flatMap((x) => v(x, A.mark, 'mark'))), ...p.frames.flatMap((f) => parts.flatMap((x) => v(f[x], A[x], x)))];
  // Every field a schema asks for is in the blank file the model fills in.
  const gaps = (s, o, at) => s.type === 'array' ? (s.items && o[0] ? gaps(s.items, o[0], at + '[]') : []) : s.properties ? [...s.required.filter((r) => !(r in o)).map((r) => at + '.' + r), ...Object.keys(s.properties).filter((q) => q in o).flatMap((q) => gaps(s.properties[q], o[q], at + '.' + q))] : [];
  const missing = [...gaps(A.seed, T.seeds[0], 'seed'), ...gaps(A.treatment, T.treatments[0], 'treatment'), ...parts.flatMap((x) => gaps(A[x], P.frames[0][x], x))];
  console.log(JSON.stringify({ errors, missing, named: Object.keys(A), wrong: v({ ...c.seeds[0], hero: 'vibes' }, A.seed, 'S1').length }));
})();"""
        out = run([NODE, "-e", script, str(SCRIPTS), str(FIXTURE)])
        self.assertEqual(out.returncode, 0, out.stderr)
        r = json.loads(out.stdout)
        self.assertEqual((r["errors"], r["missing"], r["wrong"]), ([], [], 1))
        self.start(self.BRIEF, "--explore", "--seed", "a")
        self.assertEqual(set(load(self.ff / "request.json")["schemas"]), {"fingerprint", *r["named"]})

    def test_seeds_reproduce_a_run_and_differ_between_runs(self):
        asks, faces = {}, {}
        for seed in ("a", "a", "b", "c", "d"):
            out = self.start(self.BRIEF, "--explore", "--seed", seed, "--force", "--json")
            req = json.loads(out.stdout)
            key = tuple(p["id"] for p in req["prompts"] if p["must"])
            self.assertEqual(asks.setdefault(seed, key), key, "the same seed asks the same questions")
            faces[seed] = frozenset(req["faces"]["resting"])
        self.assertEqual(len(set(asks.values())), 4)
        self.assertEqual(len(set(faces.values())), 4, "a different part of the type library rests each run")

    def test_the_recorded_proposal_becomes_a_plan_and_empty_sketches(self):
        self.answered()
        code, plan = self.check()
        self.assertEqual(code, 0, plan)
        self.assertEqual((plan["source"], [f["treatment"]["id"] for f in plan["frames"]]), ("proposed", ["T1", "T2", "T3"]))
        for key in ("display",):
            self.assertEqual(len({f["type"][key] for f in plan["frames"]}), 3)
        self.assertEqual(len({f["palette"]["strategy"] for f in plan["frames"]}), 3)
        self.assertEqual(len({f["motion"]["character"] for f in plan["frames"]}), 3)
        marks = set()
        for p in LAYOUTS:
            marks |= set(re.findall(r'data-ff-composition="([\w-]+)"', p.read_text(encoding="utf-8")))
        for f in plan["frames"]:
            html = (self.ff / "sketches" / f"frame-{f['label']}.html").read_text(encoding="utf-8")
            self.assertNotRegex(html, r"(?m)[ \t]+$", "a sketch is committed with the project, so it starts without trailing spaces")
            body = re.sub(r"<!--[\s\S]*?-->|<script\b[\s\S]*?</script>", "", html.split("<body>", 1)[1]).replace("</body>", "").replace("</html>", "").strip()
            self.assertEqual(body, "", "a sketch shell holds no markup: the page is written from nothing")
            self.assertNotIn("data-ff-layout", html)
            self.assertNotIn("data-ff-composition", html)
            self.assertIn(f["treatment"]["idea"][:40], html)
            self.assertIn("--ff-ground:", html)
            self.assertEqual("ff-kit.bundle.js" in html, bool(f["kit"]["moments"] or f["kit"]["surfaces"]), "the kit is loaded only where the idea uses it")
        self.assertFalse(os.path.exists(self.history))

    def test_a_drawn_sketch_survives_a_second_check(self):
        self.answered()
        self.assertEqual(self.check()[0], 0)
        p = self.ff / "sketches" / "frame-A.html"
        p.write_text('<!doctype html><section data-keyframe="opening">mine</section>')
        self.assertEqual(self.check()[0], 0)
        self.assertIn("mine", p.read_text())

    def test_each_answer_is_refused_for_its_own_reason(self):
        def frame(change, i=0):
            return lambda d: change(d["frames"][i])
        for step, pattern, edit in (
            ("fingerprint", r"the brief rules something out|keyword reading says register", {"proposal": lambda d: d["fingerprint"].update(register="quiet", why={"site": "a studio that sells its own work", "register": ""})}),
            ("type", r"is not in the type library", {"proposal": frame(lambda f: f["type"]["options"][0].update(display="Comic Neue Pro"))}),
            ("type", r"is a face most generated pages use", {"proposal": frame(lambda f: f["type"]["options"][0].update(text="Inter"))}),
            ("type", r"was used by one of your last", {"request": lambda d: d["recent"].update(faces=["Gambetta"])}),
            ("palette", r"name the real thing the colour comes from", {"proposal": frame(lambda f: f["palette"].update(materials=[]))}),
            ("palette", r"already belongs to another treatment", {"proposal": lambda d: d["frames"][1]["palette"].update(strategy=d["frames"][0]["palette"]["strategy"])}),
            ("motion", r"character is one of", {"proposal": frame(lambda f: f["motion"].update(character="swoosh"))}),
            ("motion", r"no motion score", {"proposal": frame(lambda f: f["motion"].update(scores=[]))}),
            ("imagery", r"why this image for this brand\?", {"proposal": frame(lambda f: f["imagery"][0].update(why="nice"))}),
            ("imagery", r"the kit's placeholders are for the kit's own pages", {"proposal": frame(lambda f: f["imagery"][0].update(where="kit/photos/fan-wall.webp"))}),
            ("subject", r"say what the name literally means", {"direction": lambda d: d["subject"]["brand"]["name"].update(literal="")}),
        ):
            with self.subTest(pattern=pattern):
                self.refuses(pattern, step, **edit)

    def test_the_brief_rules_hold_in_the_execution_map(self):
        def no_webgl(doc):
            doc["fingerprint"]["constraints"] = ["no-webgl", "no-gsap"]
        self.refuses(r"concept: treatment T2: execution \d: \"lines-mask\" breaks the brief", "concept", proposal=no_webgl)

    def test_three_failed_tries_are_dealt_and_the_plan_says_so(self):
        self.answered(proposal=lambda d: d["frames"][0]["type"]["options"][0].update(display="Nonesuch"))
        for n in (1, 2):
            code, got = self.check()
            self.assertEqual((code, got["tries"]["type"]), (1, n))
        code, plan = self.check()
        self.assertEqual(code, 0)
        self.assertEqual([f["step"] for f in plan["fallbacks"]], ["type"])
        self.assertEqual(plan["source"], "proposed", "the ideas stay; only the type was dealt")
        self.assertIn("FELL BACK: type", self.start("show").stdout)

    def test_the_subject_is_never_dealt(self):
        self.answered(direction=lambda d: d["subject"].update(facts=d["subject"]["facts"][:5]))
        for _ in range(4):
            code, got = self.check()
            self.assertEqual(code, 1)
            self.assertTrue(any(i["step"] == "subject" and "facts" in i["text"] for i in got["issues"]))
        self.assertFalse((self.ff / "plan.json").exists(), "four tries at an idea do not deal around a subject nobody read")

    def test_a_critic_who_is_still_reading_is_not_a_failed_idea(self):
        self.answered()
        (self.ff / "critic.json").unlink()
        for n in range(4):
            if n == 2:
                (self.ff / "critic.json").write_text(json.dumps({"expected": ["one idea"] * 6}), encoding="utf-8")
            code, got = self.check()
            self.assertEqual((code, got["tries"].get("concept")), (1, None))
        self.assertFalse((self.ff / "plan.json").exists(), "four checks without a critic do not throw the ideas away")
        doc = load(self.ff / "concepts.json")
        doc["treatments"][0]["fact"] = "F99"
        (self.ff / "concepts.json").write_text(json.dumps(doc), encoding="utf-8")
        self.assertEqual(self.check()[1]["tries"]["concept"], 1, "a fault in the idea itself still counts")

    def test_choose_takes_a_folder_for_the_tokens_and_brings_the_typefaces_home(self):
        self.answered()
        plan = self.check()[1]
        Path(self.dir, "styles").mkdir()
        # A font service in a file: no test goes to the network.
        stub = Path(self.dir, "service.cjs")
        stub.write_text("""
globalThis.fetch = async (url) => {
  const u = new URL(url);
  if (process.env.FF_SERVICE_DOWN) return new Response('', { status: 503 });
  if (/woff2$/.test(u.pathname)) return new Response(Buffer.from('wOF2 ' + u.pathname));
  const names = [...u.searchParams].filter(([k]) => /^(family|f\\[\\])$/.test(k)).map(([, v]) => v.split(/[:@]/)[0]);
  const face = (n, set) => `/* ${set} */\\n@font-face { font-family: '${n}'; font-style: normal; font-weight: 400; src: url(https://fonts.test/${encodeURIComponent(n)}-${set}.woff2) format('woff2'); unicode-range: U+0000-00FF; }`;
  return new Response(names.map((n) => face(n, 'cyrillic') + face(n, 'latin')).join('\\n'));
};
""".replace("\\\\", "\\"), encoding="utf-8")
        env = {**self.env, "NODE_OPTIONS": f"--require {stub}"}
        out = node("start.mjs", "choose", "A", "--css", "styles", "--fonts", "styles/fonts", "--history", self.history, cwd=self.dir, env=env)
        self.assertEqual(out.returncode, 0, out.stderr)
        css = Path(self.dir, "styles", "ff-tokens.css").read_text(encoding="utf-8")
        got = sorted(p.name for p in Path(self.dir, "styles", "fonts").iterdir())
        self.assertTrue(got and all(n.endswith("-latin.woff2") for n in got), got)
        for name in got:
            self.assertIn(f'url("fonts/{name}")', css.replace("url('", 'url("').replace("')", '")').replace("./", ""))
        self.assertIn(plan["frames"][0]["type"]["display"], css)
        self.assertNotRegex(css, r"https://", "the typefaces are in the project, so nothing is linked")
        down = node("start.mjs", "choose", "A", "--css", "styles", "--fonts", "styles/none", "--history", self.history, cwd=self.dir, env={**env, "FF_SERVICE_DOWN": "1"})
        self.assertEqual(down.returncode, 0, down.stderr)
        self.assertRegex(down.stdout + down.stderr + Path(self.dir, "styles", "ff-tokens.css").read_text(encoding="utf-8"), r"fonts not downloaded|answered 503")

    def test_only_a_choice_is_remembered_and_the_next_run_stays_away_from_it(self):
        self.answered()
        plan = self.check()[1]
        out = self.start("choose", "A", "--css", "css/ff-tokens.css")
        self.assertEqual(out.returncode, 0, out.stderr)
        saved = load(self.history)["committed"]
        self.assertEqual(len(saved), 1)
        self.assertEqual(saved[0]["concept"], {"from": "the-way-in", "hero": "world"})
        self.assertEqual(saved[0]["character"], plan["frames"][0]["motion"]["character"])
        css = Path(self.dir, "css", "ff-tokens.css").read_text(encoding="utf-8")
        self.assertIn("--dur-move:", css)
        self.assertNotIn("@import", css)
        other = Path(self.dir, "other")
        other.mkdir()
        req = json.loads(node("start.mjs", self.BRIEF, "--json", "--history", self.history, cwd=other, env=self.env).stdout)
        self.assertIn(plan["frames"][0]["type"]["display"], req["recent"]["faces"])
        self.assertIn("the-way-in:world", req["recent"]["moves"])

    def test_a_brands_own_colours_and_type_are_binding(self):
        Path(self.dir, "brand.json").write_text(json.dumps({"name": "Visible", "colors": {"accent": "#1D4ED8"}, "type": {"display": "Gambetta"}}))
        out = self.start(self.BRIEF, "--brand", "brand.json", "--json")
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertEqual(json.loads(out.stdout)["brand"]["colors"]["accent"], "#1D4ED8")
        self.refuses(r"the brand owns its accent \(#1D4ED8\)", "palette",
                     request=lambda d: d.update(brand={"name": "V", "logo": None, "colors": {"accent": "#1D4ED8"}, "type": {}}),
                     proposal=lambda d: d["frames"][0]["palette"].update(accent="#ff0000"))
        Path(self.dir, "bad.json").write_text('{"colors": {"accent": "cornflower"}}')
        bad = self.start(self.BRIEF, "--brand", "bad.json", "--force")
        self.assertEqual(bad.returncode, 2)
        self.assertIn("is not a hex colour", bad.stderr)

    def test_frames_are_one_to_four(self):
        for n in ("5", "0", "two"):
            out = self.start(self.BRIEF, "--deal", "--frames", n)
            self.assertEqual(out.returncode, 2, n)
            self.assertIn("--frames takes 1 to 4", out.stderr)


# ---------------------------------------------------------------- what the brief rules out

@require(NODE, "node")
class RuledOut(Job):
    """0.5.0 dealt GSAP and WebGL parts to briefs that ruled them out, and the gate then demanded them."""

    def dealt(self, brief, seed):
        out = self.start(brief, "--deal", "--json", "--force", "--seed", seed)
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)

    def test_the_deal_stays_inside_the_constraints(self):
        tech = {e["id"]: set(e.get("tech", [])) for e in load(SCRIPTS / "catalog.json")["entries"]}
        for brief, constraint, banned in (
            ("Make me a portfolio website, no WebGL please.", "no-webgl", {"webgl"}),
            ("Make me a studio website without GSAP.", "no-gsap", {"gsap"}),
            ("Make me a portfolio website. No libraries.", "no-libraries", {"gsap", "three"}),
            ("Make me a portfolio website with no animations.", "no-motion", {"gsap", "webgl"}),
        ):
            for seed in ("a", "b"):
                plan = self.dealt(brief, seed)
                with self.subTest(brief=brief, seed=seed):
                    self.assertIn(constraint, plan["constraints"])
                    for f in plan["frames"]:
                        for part in f["kit"]["moments"] + f["kit"]["surfaces"]:
                            self.assertFalse(tech[part["id"]] & banned, f"{part['id']} in spite of {constraint}")
                        if constraint in ("no-webgl", "no-motion"):
                            self.assertNotEqual(f["medium"]["id"], "generative")
                    self.assertTrue(plan["excluded"], "what was left out is recorded, with why")

    def test_a_surface_needs_a_reason(self):
        without = 0
        for i in range(6):
            plan = self.dealt("A website for an accounting firm", f"s{i}")
            for f in plan["frames"]:
                without += not f["kit"]["surfaces"]
                if f["medium"]["id"] in ("type", "data", "drawing", "interface"):
                    self.assertEqual(f["kit"]["surfaces"], [], f"a {f['medium']['id']} frame was given a surface for no reason")
        self.assertGreater(without, 0)

    def test_the_gate_holds_the_page_to_the_brief(self):
        self.dealt("Make me a portfolio website, no WebGL please.", "a")
        self.start("choose", "A")
        Path(self.dir, "index.html").write_text('<!doctype html><title>x</title><canvas id="c"></canvas><script>document.querySelector("#c").getContext("webgl")</script>')
        r = json.loads(node("gate.mjs", "--json", cwd=self.dir, env=self.env).stdout)
        brief = next(c for c in r["checks"] if c["id"] == "brief")
        self.assertFalse(brief["ok"])
        self.assertIn("no-webgl", brief["text"])


# ---------------------------------------------------------------- nothing is a copy of the kit

def redress(html):
    """The same layout with other words, colours, fonts and class names: what a pasted page looks like."""
    html = re.sub(r">([^<>{}]*[A-Za-z][^<>{}]*)<", lambda m: ">" + re.sub(r"[A-Za-z]+", lambda w: ("Harbour" if w.group(0)[0].isupper() else "lantern")[:max(2, len(w.group(0)))], m.group(1)) + "<", html)
    html = re.sub(r"#[0-9a-fA-F]{6}\b", "#334455", html)
    return re.sub(r"font-family:[^;}]+", "font-family: Georgia, serif", html)


@require(NODE, "node")
class Clones(Job):
    def static(self, html):
        p = Path(self.dir, "page.html")
        p.write_text(html, encoding="utf-8")
        out = node("layout_signature.mjs", p, "--json", cwd=self.dir)
        self.assertIn(out.returncode, (0, 1), out.stderr)
        return out.returncode, json.loads(out.stdout)

    def test_every_kit_layout_is_recognised_in_other_clothes(self):
        self.assertEqual(len(LAYOUTS), 28, "23 compositions and 5 experiences")
        for p in LAYOUTS:
            code, got = self.static(redress(p.read_text(encoding="utf-8")))
            with self.subTest(layout=p.stem):
                self.assertEqual((code, got["status"]), (1, "CLONE"))
                # Two experiences open with a composition of the kit's, so either name is right for them.
                self.assertTrue(p.stem in got["text"] or p.parent.name == "experiences", got["text"])

    def test_pages_of_their_own_are_not_called_copies(self):
        for p in sorted(Path(ROOT, "tests", "fixtures", "pages").glob("*.html")):
            code, got = self.static(p.read_text(encoding="utf-8"))
            with self.subTest(page=p.name):
                self.assertEqual(code, 0, got)

    def test_the_signatures_are_current(self):
        out = node("layout_signature.mjs", "check")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)

    def test_the_gate_names_the_layout_without_a_browser(self):
        self.start("Make me a portfolio website.", "--deal", "--seed", "g")
        self.start("choose", "A")
        Path(self.dir, "index.html").write_text(redress((KIT / "compositions" / "split-case.html").read_text(encoding="utf-8")))
        r = json.loads(node("gate.mjs", "--json", cwd=self.dir, env=self.env).stdout)
        clone = next(c for c in r["checks"] if c["id"] == "clone")
        self.assertFalse(clone["ok"])
        self.assertIn("split-case", clone["text"])


@needs_browser
class RenderedClones(Job):
    def test_the_board_refuses_a_sketch_that_wears_a_layout(self):
        sketches = Path(self.dir, ".ff", "sketches")
        sketches.mkdir(parents=True)
        (sketches / "frame-A.html").write_text(redress((KIT / "compositions" / "index-table.html").read_text(encoding="utf-8")))
        (sketches / "frame-B.html").write_text(
            "<!doctype html><html lang='en'><title>B</title><style>body{margin:0;background:#123;color:#eee}section{height:100vh;position:relative}"
            "h1{position:absolute;right:4vw;bottom:8vh;font:700 22vw/0.8 Georgia;margin:0;transform:rotate(-90deg);transform-origin:100% 100%}p{position:absolute;left:4vw;top:6vh;width:18ch}</style>"
            "<section data-keyframe='opening'><h1>Low</h1><p>The water leaves at six.</p></section><section data-keyframe='signature'><p>Walk out on the floor of the harbour.</p></section></html>")
        out = node("sketch_board.mjs", sketches / "frame-A.html", sketches / "frame-B.html", "--out", Path(self.dir, ".ff", "board"), cwd=self.dir, env={**self.env, "FF_PLAYWRIGHT_DIR": PW})
        text = out.stdout + out.stderr
        self.assertRegex(text, r"A CLONE: .*index-table")
        board = load(Path(self.dir, ".ff", "board", "board.json"))
        self.assertEqual([f["clone"]["status"] == "CLONE" for f in board["frames"]], [True, False])


    def test_a_picture_that_fills_both_screens_does_not_make_two_layouts_the_same(self):
        code = """
import { rasterSimilarity, CLONE } from '%s';
const n = 480, full = '9'.repeat(160) + '0'.repeat(320), none = '0'.repeat(n);
const at = (r0, r1, c0, c1) => [...Array(n)].map((_, i) => { const r = Math.floor(i / 16), c = i %% 16; return r >= r0 && r < r1 && c >= c0 && c < c1 ? '9' : '0'; }).join('');
const page = (d, t) => ({ d, t, m: full, b: '' });
const a = page(at(7, 9, 1, 9), at(1, 2, 1, 4)), same = page(at(7, 9, 1, 9), at(1, 2, 1, 4)), other = page(at(1, 4, 8, 15), at(8, 9, 11, 15));
console.log(JSON.stringify([rasterSimilarity(a, same).score, rasterSimilarity(a, other).score, CLONE.renderedWarn, CLONE.rendered]));
""" % (SCRIPTS / "layout_signature.mjs").as_uri()
        out = subprocess.run([NODE, "--input-type=module", "-e", code], capture_output=True, text=True)
        self.assertEqual(out.returncode, 0, out.stderr)
        same, other, warn, clone = json.loads(out.stdout)
        self.assertGreaterEqual(same, clone)
        self.assertLess(other, warn)


# ---------------------------------------------------------------- no picture travels from the kit

@require(NODE, "node")
class KitPictures(Job):
    def test_the_kit_holds_no_photograph(self):
        found = [p.relative_to(SKILL).as_posix() for p in SKILL.rglob("*") if p.suffix.lower() in {".webp", ".jpg", ".jpeg", ".png", ".avif", ".gif", ".mp4", ".webm"}]
        self.assertEqual(found, [])
        for p in SKILL.rglob("*"):
            if p.suffix in {".html", ".json", ".mjs", ".js", ".css"}:
                self.assertNotRegex(p.read_text(encoding="utf-8"), r"(?<!\()photos/[\w-]+\.(?:webp|jpg)", p.name)

    def test_placeholders_say_what_belongs_there(self):
        marks = sorted((KIT / "placeholders").glob("*.svg"))
        self.assertGreaterEqual(len(marks), 10)
        for p in marks:
            self.assertRegex(p.read_text(encoding="utf-8"), r"<text\b|<title>", p.name)

    def test_no_command_copies_a_placeholder_into_a_project(self):
        parts = [e["id"] for e in load(SCRIPTS / "catalog.json")["entries"] if e["kind"] in ("moment", "surface")]
        out = node("kit.mjs", "add", *parts, "--to", Path(self.dir, "public", "ff-kit"), cwd=self.dir, env=self.env)
        self.assertEqual(out.returncode, 0, out.stderr)
        self.answered()
        self.assertEqual(self.check()[0], 0)
        for p in Path(self.dir).rglob("*"):
            self.assertNotIn("placeholders", p.as_posix())
            self.assertNotIn(p.suffix.lower(), {".webp", ".jpg", ".png", ".svg"}, p)

    def test_the_gate_refuses_a_page_that_shows_one(self):
        self.start("Make me a portfolio website.", "--deal", "--seed", "g")
        Path(self.dir, "index.html").write_text('<!doctype html><title>x</title><img src="kit/placeholders/wide.svg" alt="">')
        r = json.loads(node("gate.mjs", "--json", cwd=self.dir, env=self.env).stdout)
        self.assertIn("placeholder picture from the kit", next(c for c in r["checks"] if c["id"] == "brief")["text"])


# ---------------------------------------------------------------- the gate holds the right turns

@require(NODE, "node")
class GateTurns(Job):
    def hook(self, **payload):
        out = node("gate.mjs", "--hook", cwd=self.dir, env=self.env, stdin=json.dumps({"cwd": self.dir, "session_id": "s", "stop_hook_active": False, "last_assistant_message": "Done.", **payload}))
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout) if out.stdout.strip() else {}

    def turn(self, prompt="Thanks. What is a spring curve?", cwd=None):
        node("activate.mjs", "--hook", cwd=self.dir, env=self.env, stdin=json.dumps({"prompt": prompt, "cwd": cwd or self.dir, "session_id": "s"}))

    def opened(self):
        self.start("Make me a portfolio website.", "--deal", "--seed", "g")
        Path(self.dir, "index.html").write_text("<!doctype html><title>x</title><p>one</p>")
        self.assertEqual(self.hook().get("decision"), "block")
        old = time.time() - 600
        for p in [*Path(self.dir).glob("*.html"), *self.ff.rglob("*")]:
            os.utime(p, (old, old))
        g = load(self.ff / "gate.json")
        g["since"] = time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime(old))
        (self.ff / "gate.json").write_text(json.dumps(g))

    def test_an_answer_that_changed_nothing_is_not_held(self):
        self.opened()
        self.turn()
        self.assertEqual(self.hook(), {}, "0.5.0 blocked the first stop of every turn, even for a plain answer")
        Path(self.dir, "index.html").write_text("<!doctype html><title>x</title><p>two</p>")
        self.assertEqual(self.hook().get("decision"), "block", "the site changed in this turn")

    def test_work_outside_the_site_does_not_hold_or_stale_it(self):
        self.opened()
        before = json.loads(node("gate.mjs", "--json", cwd=self.dir, env=self.env).stdout)["source"]
        self.turn("Fix the failing unit test")
        Path(self.dir, "tests").mkdir()
        for name in ("server.ts", "vite.config.ts", "types.d.ts", "tests/app.test.ts"):
            Path(self.dir, name).write_text("export const x = 1;\n")
        self.assertEqual(self.hook(), {})
        after = json.loads(node("gate.mjs", "--json", cwd=self.dir, env=self.env).stdout)["source"]
        self.assertEqual(before, after, "a server, a config or a test is not the page")

    def test_the_build_is_found_from_a_folder_inside_it(self):
        self.opened()
        Path(self.dir, "index.html").write_text("<!doctype html><title>x</title><p>three</p>")
        inner = Path(self.dir, "src", "components")
        inner.mkdir(parents=True)
        self.assertEqual(self.hook(cwd=str(inner)).get("decision"), "block")

    def test_without_a_browser_the_rendered_checks_are_not_run_and_say_so(self):
        self.start("Make me a portfolio website.", "--deal", "--seed", "g")
        (self.ff / "evidence.json").write_text(json.dumps({"version": 1, "runs": [{"tool": "browser setup", "at": "2026-12-19T00:00:00.000Z", "pass": False}]}))
        empty = tempfile.mkdtemp(dir=self.dir)
        env = {k: v for k, v in {**os.environ, **self.env, "HOME": empty, "XDG_CACHE_HOME": empty}.items() if k not in ("FF_PLAYWRIGHT_DIR", "NODE_PATH")}
        out = run([NODE, str(SCRIPTS / "gate.mjs"), "--json"], cwd=self.dir, env=env)
        r = json.loads(out.stdout)
        self.assertIn("audit", r["notRun"])
        self.assertFalse(r["seen"])
        self.assertNotIn("audit", r["failing"])
        self.assertIn("plan", r["failing"], "what can be checked without a browser still is")

    def test_an_edited_report_is_not_evidence(self):
        self.start("Make me a portfolio website.", "--deal", "--seed", "g")
        report = Path(self.dir, "report.json")
        report.write_text('{"pass": false}')
        now = time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime(time.time() + 5))
        run_ = {"tool": "audit page", "at": now, "pass": True, "blockers": [], "widths": ["1440x900", "1280x800", "1024x768", "768x1024", "390x844"], "reduced": True, "report": str(report), "sha": "0" * 64}
        (self.ff / "evidence.json").write_text(json.dumps({"version": 1, "runs": [run_]}))
        audit = next(c for c in json.loads(node("gate.mjs", "--json", cwd=self.dir, env=self.env).stdout)["checks"] if c["id"] == "audit")
        self.assertFalse(audit["ok"])
        self.assertIn("was changed after it was written", audit["text"])


# ---------------------------------------------------------------- requests in plain words, in any language

@require(NODE, "node")
class PlainRequests(unittest.TestCase):
    STARTS = ["Make me a website for VisionPilot.", "Make me a portfolio site.", "Build a creative studio website.", "Design an architecture portfolio.",
              "Bana seramik atölyem için bir web sitesi yap.", "Hazme una página web para mi estudio de cerámica.", "Make me a landing page. Put it in a single index.html in this folder."]
    SILENT = ["Fix the TypeScript errors in this folder", "Add pagination to the orders endpoint", "Make the pricing page load faster",
              "Rename this variable", "Update the README in this repository", "Why is this test failing?"]

    def test_they_reach_the_skill(self):
        for prompt in self.STARTS:
            got = json.loads(node("activate.mjs", prompt, "--json").stdout)
            self.assertNotEqual(got["kind"], "none", prompt)
        here = json.loads(node("activate.mjs", self.STARTS[-1], "--json").stdout)
        self.assertEqual(here["kind"], "site", '"this folder" is not a page to redesign')

    def test_engineering_does_not(self):
        for prompt in self.SILENT:
            self.assertEqual(json.loads(node("activate.mjs", prompt, "--json").stdout)["kind"], "none", prompt)

    def test_where_the_words_cannot_tell_the_model_decides(self):
        out = node("activate.mjs", "--hook", stdin=json.dumps({"prompt": self.STARTS[4], "session_id": "s"}))
        text = json.loads(out.stdout)["hookSpecificOutput"]["additionalContext"]
        self.assertTrue(text.startswith("Form & Force: if this request asks for a website"), text)


if __name__ == "__main__":
    unittest.main()
