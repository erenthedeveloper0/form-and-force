# SPDX-License-Identifier: MIT
"""Tests for the page as one piece: what an act may hold, joining the acts, and the page held to its score."""
import json
import re
import shutil
import unittest
from pathlib import Path

from support import NODE, require
from test_flow import SCORES, Chosen, act
from test_taste import load, module, needs_browser


# ---------------------------------------------------------------- joining the acts

GOOD = {
    "act.html": '<section data-act="A4" data-beat="J3"><h2 id="A4-t">One cup</h2><img src="cup.webp" alt="A cup" width="800" height="600"></section>',
    "act.css": '@keyframes A4-rule { to { transform: none } }\n[data-act="A4"] { color: var(--ff-ink); background: color-mix(in oklab, var(--ff-ground), var(--ff-ink) 8%); }\n@media (max-width: 700px) { [data-act="A4"] h2, [data-act="A4"] img { width: 100%; } }\nhtml.ff-live.ff-gl [data-act="A4"]:not(.ff-act-failed) { height: 200vh; }',
    "act.js": "import { FFStage } from '../ff-stage.js';\nFFStage.act('A4', { mount(el, stage) { stage.progress((p) => { el.style.setProperty('--p', p); }); return () => {}; } });",
    "note.md": "# A4\nThe cup between two rules, with both of its small responses. Nothing was left undone.",
}


@require(NODE, "node")
class Contract(unittest.TestCase):
    """What an act may hold. One good act, and one line changed."""

    CASES = [
        ("act.html", "</section>", "</section><p>and one more thing</p>", r"holds one <section data-act=\"A4\">"),
        ("act.html", 'data-act="A4"', 'data-act="A5"', r"holds one <section data-act=\"A4\">"),
        ("act.html", "<h2", "<script>1</script><h2", r"scripts and styles go into act\.js and act\.css"),
        ("act.html", 'id="A4-t"', 'id="title"', r"id title: ids begin with A4-"),
        ("act.html", ' alt="A cup"', "", r"a picture without alt"),
        ("act.html", ' width="800"', "", r"without width and height"),
        ("act.css", '[data-act="A4"] {', "h2 {", r"\"h2\" reaches outside the act"),
        ("act.css", "[data-act=\"A4\"] img", "img", r"\"img\" reaches outside the act"),
        ("act.css", "html.ff-live.ff-gl [data-act=\"A4\"]:not(.ff-act-failed)", "html.ff-live main", r"\"html\.ff-live main\" reaches outside the act"),
        ("act.css", "color: var(--ff-ink)", "color: #c4502c", r"#c4502c .*colours come from the tokens"),
        ("act.css", "color: var(--ff-ink)", "font-family: Georgia, serif", r"faces come from var\(--font-"),
        ("act.css", "width: 100%", "width: 100% !important", r"!important"),
        ("act.css", "A4-rule", "rule", r"@keyframes rule: its name begins with A4-"),
        ("act.js", "FFStage.act('A4'", "FFStage.act('A5'", r"registers once, as FFStage\.act\('A4'"),
        ("act.js", "stage.progress((p)", "requestAnimationFrame((p)", r"an animation loop of its own"),
        ("act.js", "return () => {}", "new THREE.WebGLRenderer(); return () => {}", r"a WebGL context of its own"),
        ("act.js", "return () => {}", "el.addEventListener('wheel', f); return () => {}", r"a scroll listener of its own"),
        ("act.js", "return () => {}", "const l = new Lenis(); return () => {}", r"a smooth scroller of its own"),
        ("act.js", "stage.progress", "stage.gl", r"stage\.gl does not exist"),
        ("act.js", "mount(el, stage) { stage.progress(", "mount(el, { progress, canvas }) { progress(", r"stage\.canvas does not exist"),
        ("act.js", "el.style", "document.querySelector('.x').style", r"looks through the whole document"),
        ("note.md", GOOD["note.md"], "# A4\ndone", r"what was built"),
    ]

    def lint(self, acts):
        return module("import { lintAct } from '@/assemble.mjs'; console.log(JSON.stringify(JSON.parse(process.argv[1]).map((a) => lintAct('A4', { html: a['act.html'], css: a['act.css'], js: a['act.js'], note: a['note.md'] }).map((x) => `${x.where}: ${x.text}`))))", json.dumps(acts))

    def test_a_good_act_passes_and_each_change_is_named(self):
        acts = [GOOD]
        for f, old, new, _ in self.CASES:
            self.assertIn(old, GOOD[f])
            acts.append({**GOOD, f: GOOD[f].replace(old, new, 1)})
        good, *bad = self.lint(acts)
        self.assertEqual(good, [])
        for (f, _, new, want), said in zip(self.CASES, bad, strict=True):
            with self.subTest(new):
                self.assertTrue(any(s.startswith(f) and re.search(want, s) for s in said), said)

    def test_words_in_comments_and_strings_break_nothing(self):
        act_ = {**GOOD, "act.css": "/* h2 { color: #fff } */\n" + GOOD["act.css"], "act.js": "// no requestAnimationFrame( here\n" + GOOD["act.js"]}
        self.assertEqual(self.lint([act_]), [[]])


# As much of GSAP as the stage calls, so that no test needs the network.
GSAP = "{ gsap: { registerPlugin() {}, context: () => ({ revert() {}, add() {} }), ticker: { add(f) { const go = (t) => { f(t / 1000); requestAnimationFrame(go); }; requestAnimationFrame(go); }, lagSmoothing() {} } } }"


class Joined(Chosen):
    """Six plain acts that keep the contract."""

    def acts(self, **change):
        flow = load(self.ff / "flow.json")
        for i, a in enumerate(flow["acts"]):
            s, d = a["id"], self.ff / "acts" / a["id"]
            d.mkdir(parents=True, exist_ok=True)
            tall = change.get(s, a["screens"])
            words = "".join(f'<p class="k" style="top:{100 * k / (tall * 2):.0f}%;left:{(k * 37 + i * 11) % 60}%">{a["title"]} {k}</p>' for k in range(int(tall * 2))) if s not in change.get("still", ()) else ""
            h = "h1" if i == 0 else "h2"
            (d / "act.html").write_text(f'<section data-act="{s}"><{h} id="{s}-t">{a["title"]}</{h}>{words}</section>', encoding="utf-8")
            (d / "act.css").write_text(f'[data-act="{s}"] {{ position: relative; height: {tall * 100}vh; background: color-mix(in oklab, var(--ff-ground), var(--ff-ink) {i * 9}%); }}\n[data-act="{s}"] .k {{ position: absolute; margin: 0; font-size: 9vw; }}\n[data-act="{s}"] .{s}-extra {{ opacity: .5; }}', encoding="utf-8")
            (d / "act.js").write_text(f"import {{ FFStage }} from '../ff-stage.js';\nFFStage.act('{s}', {{ mount(el, stage) {{ stage.enter(() => {{}}); return () => {{}}; }} }});", encoding="utf-8")
            (d / "note.md").write_text("Built as the brief says, with every small response, and nothing left undone.", encoding="utf-8")
        self.record("taste pick", name="act-A3", of=2, jurors=1)
        Path(self.dir, "shell.html").write_text('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>t</title><link rel="stylesheet" href=".ff/tokens.css"><style>body{margin:0}</style></head>'
                                                 '<body><div data-finish></div><main><!-- ff:acts --></main><script type="module">import { play } from "./acts.js"; play(' + GSAP + ');</script></body></html>', encoding="utf-8")

    def join(self, *args):
        return self.run_in("assemble.mjs", "build", "--shell", "shell.html", "--out", "index.html", *args)


@require(NODE, "node")
class Assemble(Joined):
    def test_the_acts_stand_in_the_order_of_the_score(self):
        self.acts()
        out = self.join()
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        page = Path(self.dir, "index.html").read_text(encoding="utf-8")
        self.assertEqual(re.findall(r'<section data-act="(\w+)"', page), ["A1", "A2", "A3", "A4", "A5", "A6"])
        self.assertIn('href="./acts.css"', page)
        self.assertIn("import './acts/A6.js'", Path(self.dir, "acts.js").read_text(encoding="utf-8"))
        shutil.rmtree(self.ff / "assembled")
        out = self.run_in("assemble.mjs", "build", "--out", "part/acts.html")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        self.assertNotIn("<html", Path(self.dir, "part", "acts.html").read_text(encoding="utf-8"), "without a shell it is the sections alone")

    def test_what_the_acts_share_goes_with_the_page_and_nothing_flashes_still(self):
        self.acts()
        (self.ff / "acts" / "shared").mkdir()
        (self.ff / "acts" / "shared" / "wall.js").write_text("export const wall = 1;\n", encoding="utf-8")
        out = self.join()
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        page = Path(self.dir, "index.html").read_text(encoding="utf-8")
        self.assertTrue(Path(self.dir, "shared", "wall.js").is_file())
        self.assertEqual(page.count("classList.add('ff-live')"), 1)
        self.assertLess(page.index("ff-live"), page.index("<link"), "before the first paint")

    def test_an_act_that_is_missing_or_shares_an_id_stops_it(self):
        self.acts()
        shutil.rmtree(self.ff / "acts" / "A5")
        out = self.run_in("assemble.mjs", "check")
        self.assertEqual(out.returncode, 1)
        self.assertIn("A5 acts: nothing handed back yet", out.stdout)
        self.acts()
        f = self.ff / "acts" / "A6" / "act.html"
        f.write_text(f.read_text(encoding="utf-8").replace("<h2", "<h1").replace("</h2", "</h1"), encoding="utf-8")
        self.assertIn("A6 act.html: an <h1>", self.run_in("assemble.mjs", "check").stdout)

    def test_the_key_moment_of_a_loud_act_was_chosen_from_two(self):
        self.acts()
        ev = load(self.ff / "evidence.json")
        ev["runs"] = [r for r in ev["runs"] if r.get("name") != "act-A3"]
        (self.ff / "evidence.json").write_text(json.dumps(ev), encoding="utf-8")
        out = self.run_in("assemble.mjs", "check")
        self.assertEqual(out.returncode, 1)
        self.assertIn("A3 versions: its key moment was not chosen from two versions", out.stdout)
        self.assertNotIn("A1 versions", out.stdout, "the signature was chosen from films already")

    def test_the_finishing_hand_is_not_written_over(self):
        self.acts()
        self.join()
        css = Path(self.dir, "acts.css")
        css.write_text(css.read_text(encoding="utf-8") + "\n/* the lead was here */", encoding="utf-8")
        out = self.join()
        self.assertEqual(out.returncode, 1, out.stdout)
        self.assertIn("acts.css was changed by hand", out.stderr)
        self.assertIn("the lead was here", css.read_text(encoding="utf-8"))
        self.assertEqual(self.join("--force").returncode, 0)

    def test_a_page_that_is_its_own_shell_is_joined_again_and_not_twice(self):
        self.acts()
        page = Path(self.dir, "index.html")
        page.write_text(Path(self.dir, "shell.html").read_text(encoding="utf-8"), encoding="utf-8")
        again = lambda *a: self.run_in("assemble.mjs", "build", "--shell", "index.html", "--out", "index.html", *a)
        self.assertEqual(again().returncode, 0)
        page.write_text(page.read_text(encoding="utf-8").replace("<title>t</title>", "<title>Mine</title>"), encoding="utf-8")
        act_ = self.ff / "acts" / "A2" / "act.html"
        act_.write_text(act_.read_text(encoding="utf-8").replace("</section>", "<p>A new line</p></section>"), encoding="utf-8")
        out = again()
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        text = page.read_text(encoding="utf-8")
        self.assertEqual(re.findall(r'<section data-act="(\w+)"', text), ["A1", "A2", "A3", "A4", "A5", "A6"], "each act stands there once")
        self.assertIn("A new line", text)
        self.assertIn("<title>Mine</title>", text, "what stands round the acts belongs to the page")
        # What a hand changed inside the acts is not written over, and an end nobody can find is not guessed at.
        page.write_text(text.replace("A new line", "A better line"), encoding="utf-8")
        out = again()
        self.assertEqual(out.returncode, 1)
        self.assertIn("index.html was changed by hand", out.stderr)
        self.assertIn("A better line", page.read_text(encoding="utf-8"))
        page.write_text(text.replace("<!-- the last joined act ends here -->", ""), encoding="utf-8")
        self.assertIn("nobody can say where they end", again("--force").stderr)

    def test_a_file_of_the_project_is_not_taken_for_one_of_the_acts(self):
        self.acts()
        (self.ff / "acts" / "shared").mkdir()
        (self.ff / "acts" / "shared" / "wall.js").write_text("export const wall = 1;\n", encoding="utf-8")
        mine = Path(self.dir, "shared", "wall.js")
        mine.parent.mkdir()
        mine.write_text("export const wall = 'mine';\n", encoding="utf-8")
        out = self.join()
        self.assertEqual(out.returncode, 1, out.stdout)
        self.assertIn("shared/wall.js is there already and did not come from the acts", out.stderr)
        self.assertIn("mine", mine.read_text(encoding="utf-8"))
        self.assertEqual(self.join("--force").returncode, 0)
        mine.write_text("export const wall = 2;\n", encoding="utf-8")
        self.assertIn("shared/wall.js was changed by hand", self.join().stderr)

    def test_a_folder_and_an_empty_score_get_a_plain_answer(self):
        self.acts()
        for args in (["build", "--shell", ".", "--out", "index.html"], ["build", "--shell", "shell.html", "--out", "."]):
            out = self.run_in("assemble.mjs", *args)
            self.assertEqual(out.returncode, 2, out.stderr)
            self.assertIn("is a folder", out.stderr)
        for args in (["--json"], ["--out", "look"]):
            out = self.run_in("seams.mjs", *args)
            self.assertEqual(out.returncode, 2)
            self.assertIn("which page?", out.stderr)
        flow = load(self.ff / "flow.json")
        (self.ff / "flow.json").write_text(json.dumps({**flow, "acts": []}), encoding="utf-8")
        out = self.run_in("assemble.mjs", "check")
        self.assertEqual(out.returncode, 1)
        self.assertIn("no acts to join", out.stdout)


# ---------------------------------------------------------------- the page held to its score

@require(NODE, "node")
class Lengths(unittest.TestCase):
    def test_a_length_past_its_cap_or_its_plan_is_named(self):
        flow = load(SCORES / "A.json")
        plan = [{"id": a["id"], "screens": a["screens"]} for a in flow["acts"]]
        def but(**kw):
            return [{**b, "screens": kw.get(b["id"], b["screens"])} for b in plan]
        cases = [plan, but(A2=6.8), but(A5=1.7), but(A6=1.8), plan[:3], [plan[1], plan[0], *plan[2:]]]
        got = module("import { lengths } from '@/seams.mjs'; const [f, c] = JSON.parse(process.argv[1]); console.log(JSON.stringify(c.map((b) => lengths(f, b))))", json.dumps([flow, cases]))
        self.assertEqual(got[0], [])
        self.assertIn("A2 runs 6.8 screens; 2 at most", got[1][0])
        self.assertEqual(got[2], [], "a little over is not a fault")
        self.assertIn("A6 runs 1.8 screens and was planned at 1", got[3][0])
        self.assertIn("A4 is not on the page", got[4][0])
        self.assertIn("the acts stand in the order A2, A1", got[5][0])

    def test_a_stretch_in_which_nothing_changes_is_found(self):
        def steps(s):
            return [{"at": i / 2, "ink": 0 if c == "e" else 40, "change": 0 if c == "s" else 9} for i, c in enumerate(s)]
        got = module("import { holes } from '@/seams.mjs'; console.log(JSON.stringify(JSON.parse(process.argv[1]).map((s) => holes(s))))", json.dumps([steps("xxxxxxx"), steps("xssx"), steps("xsssx"), steps("xeeex"), steps("xexex")]))
        self.assertEqual([[(h["kind"], h["from"], h["to"]) for h in g] for g in got], [[], [], [("still", 0, 1.5)], [("empty", 0.5, 2)], []])


@require(NODE, "node")
class OneHand(Joined):
    def note(self, **change):
        flow = load(self.ff / "flow.json")
        ids = [a["id"] for a in flow["acts"]]
        doc = {"finish": {"what": "fine grain in the glow, and none once it is day", "where": "[data-finish]"}, "motion": {"what": "a slow curve for what cools, a quick one for what answers"}, "type": {"what": "three sizes of one serif, and figures of one width"},
               "seams": [{"seam": f"{a}--{b}", "holds": True, "seen": "the shelf stays where it is while the light turns"} for a, b in zip(ids, ids[1:])],
               "removed": [{"what": "a rule that fades beside the cup", "gone": ".A4-extra", "because": "the cup already shows how large it is"}]}
        for k, v in change.items():
            doc[k] = v
        (self.ff / "integration.json").write_text(json.dumps(doc), encoding="utf-8")

    def finish(self):
        return self.run_in("seams.mjs", "finish")

    def drop(self):
        css = Path(self.dir, "acts.css")
        css.write_text(re.sub(r'\[data-act="A4"\] \.A4-extra[^}]*\}', "", css.read_text(encoding="utf-8")), encoding="utf-8")

    def test_every_seam_is_looked_at_and_something_is_really_gone(self):
        self.acts()
        self.join()
        self.note()
        self.record("seams", **{"pass": True, "faults": []})
        self.assertIn(".A4-extra is still in the source", self.finish().stdout)
        self.drop()
        self.assertIn("the page changed since its seams were laid out", self.finish().stdout)
        self.record("seams", **{"pass": True, "faults": []})
        out = self.finish()
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        flow = load(self.ff / "integration.json")
        for want, change in ((r"A1--A2: what the pictures of this seam show", {"seams": flow["seams"][1:]}),
                             (r"A1--A2: does not hold yet", {"seams": [{**flow["seams"][0], "holds": False}, *flow["seams"][1:]]}),
                             (r"finish\.what", {"finish": {"what": "it feels premium and polished now"}}),
                             (r"removed: the pass takes something out", {"removed": []}),
                             (r"\.never-there was never on the page", {"removed": [{**flow["removed"][0], "gone": ".never-there"}]})):
            with self.subTest(want):
                self.note(**change)
                out = self.finish()
                self.assertEqual(out.returncode, 1, out.stdout)
                self.assertRegex(out.stdout, want)

    def test_what_was_taken_out_in_an_act_still_counts_when_the_page_is_joined_again(self):
        self.acts()
        self.join()
        first = self.ff / "acts" / "A4" / "act.css"
        first.write_text(re.sub(r'\[data-act="A4"\] \.A4-extra[^}]*\}', "", first.read_text(encoding="utf-8")), encoding="utf-8")
        for _ in range(2):   # joined again more than once: it is the first page that counts
            self.assertEqual(self.join("--force").returncode, 0)
        self.note()
        self.record("seams", **{"pass": True, "faults": []})
        out = self.finish()
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        # Another score is another page, and what the old one had is not what was taken out of it.
        flow = load(self.ff / "flow.json")
        flow["acts"][1]["technique"] = "another way of making it"
        (self.ff / "flow.json").write_text(json.dumps(flow), encoding="utf-8")
        self.join("--force")
        self.assertNotIn("A4-extra", (self.ff / "assembled" / "acts.css").read_text(encoding="utf-8"))

    @needs_browser
    def test_the_built_page_is_measured_and_every_seam_laid_out(self):
        self.acts()
        self.join()
        out = self.run_in("seams.mjs", "index.html", "--out", "look")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        for f in ("seams.jpg", "seams-phone.jpg", "shots/A3--A4-1440-2.jpg", "shots/A3--A4-390-2.jpg"):
            self.assertTrue(Path(self.dir, "look", f).is_file(), f)
        self.assertEqual([a["screens"] for a in load(Path(self.dir, "look", "seams.json"))["widths"]["1440"]["acts"]], [3, 1.5, 2, 1.5, 1, 1])
        self.assertTrue((self.ff / "integration.json").is_file())

    @needs_browser
    def test_an_act_that_grew_and_stands_still_is_named(self):
        self.acts(A2=6, still=("A2",))
        self.join()
        page = Path(self.dir, "index.html")
        page.write_text(page.read_text(encoding="utf-8").replace("<div data-finish></div>", ""), encoding="utf-8")
        out = self.run_in("seams.mjs", "index.html")
        self.assertEqual(out.returncode, 1, out.stdout + out.stderr)
        self.assertRegex(out.stdout, r"at 1440: A2 runs 6 screens; 2 at most")
        self.assertRegex(out.stdout, r"at 390: from screen \d+(?:\.\d)? to \d+(?:\.\d)? \(A2\)")
        self.assertIn("0 elements carry data-finish", out.stdout)

    @needs_browser
    def test_an_act_that_fails_takes_no_other_act_with_it(self):
        self.acts()
        js = "import {{ FFStage }} from '../ff-stage.js';\nFFStage.act('{0}', {{ mount(el, stage) {{ {1} }} }});"
        for s, body in (("A1", "stage.share('wall', 1);"), ("A2", "stage.shared('wall', () => { throw new Error('no wall here'); }); stage.shared('road', () => {});"),
                        ("A3", "stage.frame(() => { throw new Error('no clock here'); });")):
            (self.ff / "acts" / s / "act.js").write_text(js.format(s, body), encoding="utf-8")
        self.join()
        # A1 hands the wall over a moment later, as an act does that has to load it first.
        first = Path(self.dir, "acts", "A1.js")
        first.write_text(first.read_text(encoding="utf-8").replace("stage.share('wall', 1);", "Promise.resolve().then(() => stage.share('wall', 1)).catch(() => el.classList.add('ff-act-failed'));"), encoding="utf-8")
        out = self.run_in("seams.mjs", "index.html")
        self.assertEqual(out.returncode, 1, out.stdout + out.stderr)
        self.assertEqual(set(re.findall(r"\bA\d(?= failed)", out.stdout)), {"A2", "A3"}, out.stdout)

    @needs_browser
    def test_a_page_whose_script_failed_is_not_a_finished_page(self):
        self.acts()
        self.join()
        page = Path(self.dir, "index.html")
        page.write_text(page.read_text(encoding="utf-8").replace(GSAP, "{}"), encoding="utf-8")
        out = self.run_in("seams.mjs", "index.html")
        self.assertEqual(out.returncode, 1, out.stdout + out.stderr)
        self.assertIn("a script failed: ff-stage: init needs gsap", out.stdout)


# ---------------------------------------------------------------- the gate

@require(NODE, "node")
class Gate(Joined):
    def gate(self, change=None):
        out = self.run_in("gate.mjs", "--json")
        return {c["id"]: c for c in json.loads(out.stdout)["checks"]}

    def test_a_build_without_its_score_cannot_finish(self):
        (self.ff / "flow.json").unlink()
        got = self.gate()
        self.assertFalse(got["score"]["ok"])
        self.assertIn("the build began without a shape", got["score"]["text"])

    def test_every_stage_is_asked_for_and_a_failure_is_not_a_pass(self):
        got = self.gate()
        for k in ("score", "signature", "spike", "storyboard", "seams", "integration"):
            self.assertFalse(got[k]["ok"], k)
        self.proven()
        self.acts()
        self.join()
        self.record("seams", **{"pass": True, "faults": []})
        self.record("integration", **{"pass": True, "removed": 1})
        got = self.gate()
        for k in ("score", "signature", "spike", "storyboard", "seams", "integration"):
            self.assertTrue(got[k]["ok"], (k, got[k]["text"]))
        # The films chose one, and the score names another now.
        flow = load(self.ff / "flow.json")
        self.record("signature", **{"pass": True, "picked": "S9", "technique": flow["signature"]["technique"], "jurors": 3})
        self.assertIn("is not the one that was chosen", self.gate()["signature"]["text"])
        self.assertFalse(self.gate()["signature"]["ok"])
        _, sig = self.digests()
        self.record("spike review", **{"pass": False, "total": 14, "round": 3, "signature": sig})
        self.assertFalse(self.gate()["spike"]["ok"])
        self.record("spike review", **{"pass": False, "accepted": True, "total": 14, "round": 3, "signature": sig})
        spike = self.gate()["spike"]
        self.assertTrue(spike["ok"])
        self.assertIn("DID NOT PASS", spike["text"])

    def test_changing_the_acts_reopens_the_storyboard(self):
        self.proven()
        d = load(self.ff / "flow.json")
        act(d, "A3")["enter"]["handoff"] = "unfold"
        (self.ff / "flow.json").write_text(json.dumps(d), encoding="utf-8")
        got = self.gate()
        self.assertFalse(got["storyboard"]["ok"])
        self.assertIn("changed after the storyboard", got["storyboard"]["text"])
        self.assertTrue(got["spike"]["ok"], "the signature is still the same one")

    def test_a_plan_from_before_is_not_held_to_it(self):
        plan = load(self.ff / "plan.json")
        self.assertTrue(plan["flow"])
        plan["flow"] = False
        (self.ff / "plan.json").write_text(json.dumps(plan), encoding="utf-8")
        got = self.gate()
        self.assertFalse({"score", "signature", "spike", "storyboard", "seams", "integration"} & set(got))


if __name__ == "__main__":
    unittest.main()
