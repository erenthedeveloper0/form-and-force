# SPDX-License-Identifier: MIT
"""Regression tests for the design-intelligence layer: the reading routes, the
narrative cards, the direction check, the structural signature and the
uniqueness gate, the jury's scoring, and the contextual scan rules.

They run the real tools on fixtures (tests/fixtures/direction, jury, facts) and
on records derived from them in each test, so every check is exercised in both
directions: a case that must pass, and the smallest change that must fail. They
need Node and no browser, network or model: free and deterministic.
"""
import copy
import json
import os
import re
import shutil
import tempfile
import unittest
from pathlib import Path

from support import NODE, ROOT, require, run, write

SKILL = Path(ROOT, "skills", "form-and-force")
SCRIPTS = SKILL / "scripts"
FIXTURES = Path(ROOT, "tests", "fixtures")
FACTS = FIXTURES / "facts"


def tool(script, *args, cwd=None, **kw):
    return run([NODE, str(SCRIPTS / script), *map(str, args)], cwd=cwd or tempfile.gettempdir(), **kw)


def load(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


class Temp(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="ff-di-")
        self.history = os.path.join(self.tmp, "history.json")

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def dump(self, name, data):
        path = os.path.join(self.tmp, name)
        Path(path).write_text(json.dumps(data, indent=1), encoding="utf-8")
        return path


@require(NODE, "node")
class Routing(Temp):
    def test_the_routes_agree_with_the_references(self):
        out = tool("route.mjs", "check")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        self.assertIn("route check: PASS", out.stdout)

    def test_a_route_reads_what_the_scope_needs_and_skips_what_the_mode_skips(self):
        def refs(*args):
            out = tool("route.mjs", *args, "--json")
            self.assertEqual(out.returncode, 0, out.stderr)
            route = json.loads(out.stdout)
            return {r["ref"] for stage in route["stages"] for r in stage["read"]}, route
        big, _ = refs("--scope", "L", "--mode", "saas-marketing")
        for ref in ("references/brief.md", "references/benchmark.md", "references/foundation.md", "references/jury.md", "references/floor.md", "assets/jury-brief.md"):
            self.assertIn(ref, big)
        # The brief, the bar and the kit are read before the page is made one's own; the long way to an idea only when it is asked for.
        _, route = refs("--scope", "L", "--mode", "saas-marketing")
        read = {name: [s["id"] for s in route["stages"] if any(r["ref"] == f"references/{name}.md" for r in s["read"])] for name in ("brief", "benchmark", "foundation", "taste", "flow", "concept")}
        self.assertEqual(read, {"brief": ["brief"], "benchmark": ["brief"], "foundation": ["kit"], "taste": ["direct"], "flow": [], "concept": []})
        explored, _ = refs("--scope", "L", "--mode", "saas-marketing", "--needs", "explore")
        self.assertLessEqual({"references/concept.md", "references/flow.md"}, explored)
        section, _ = refs("--scope", "M", "--mode", "saas-marketing")
        self.assertIn("references/foundation.md", section, "a section asks the kit too")
        self.assertNotIn("references/benchmark.md", section, "a section is held to its own page, not to a Site of the Year")
        fix, _ = refs("--scope", "S", "--mode", "saas-app", "--needs", "motion")
        self.assertNotIn("references/direction.md", fix, "a fix is not directed")
        self.assertIn("references/motion-craft.md", fix)
        tool_refs, route = refs("--scope", "L", "--mode", "dashboard")
        self.assertIn("references/creative-coding.md", route["skipped"])
        self.assertNotIn("references/creative-coding.md", tool_refs)
        self.assertEqual(tool("route.mjs", "--scope", "L", "--mode", "no-such-mode").returncode, 2)

    def copy_skill(self):
        dst = Path(self.tmp, "form-and-force")
        shutil.copytree(SKILL, dst)
        return dst

    def test_an_unrouted_reference_fails_the_check(self):
        dst = self.copy_skill()
        (dst / "references" / "orphan.md").write_text("# Orphan\n\nRead by nobody.\n", encoding="utf-8")
        out = run([NODE, str(dst / "scripts" / "route.mjs"), "check"])
        self.assertEqual(out.returncode, 1, out.stdout)
        self.assertIn("orphan.md", out.stdout + out.stderr)

    def test_a_route_to_a_missing_section_fails_the_check(self):
        dst = self.copy_skill()
        routes = load(dst / "scripts" / "routes.json")
        routes["always"][0]["sections"] = "§99"
        (dst / "scripts" / "routes.json").write_text(json.dumps(routes, indent=1), encoding="utf-8")
        out = run([NODE, str(dst / "scripts" / "route.mjs"), "check"])
        self.assertEqual(out.returncode, 1, out.stdout)
        self.assertIn("§99", out.stdout + out.stderr)

    def test_every_markdown_file_has_a_class(self):
        arch = Path(ROOT, "ARCHITECTURE.md").read_text(encoding="utf-8")
        table = arch.split("## Knowledge map", 1)[1].split("\n## ", 1)[0]
        rules = []
        for line in table.splitlines():
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if len(cells) >= 3 and cells[0].startswith("`"):
                for pattern in re.findall(r"`([^`]+)`", cells[0]):
                    rules.append((pattern, cells[1]))
        self.assertGreater(len(rules), 10)
        classes = {c for _, c in rules}
        self.assertLessEqual(classes, {"Runtime", "Conditional", "Workflow", "Maintainer", "Research", "User docs",
                                       "Archival", "Evaluation"})
        skip = {".git", ".claude", "dist", "node_modules", "__pycache__"}
        always = {e["ref"] for e in load(SCRIPTS / "routes.json")["always"]}
        for path in Path(ROOT).rglob("*.md"):
            rel = path.relative_to(ROOT).as_posix()
            if skip & set(rel.split("/")):
                continue
            matched = [(pattern, c) for pattern, c in rules if Path(rel).match(pattern) and pattern.count("/") == rel.count("/")]
            self.assertTrue(matched, f"{rel} is in no class of ARCHITECTURE.md's knowledge map")
            exact = [c for pattern, c in matched if "*" not in pattern]
            cls = exact[0] if exact else matched[0][1]
            if rel.startswith("skills/form-and-force/") and rel != "skills/form-and-force/SKILL.md":
                ref = rel.split("skills/form-and-force/", 1)[1]
                self.assertEqual(cls == "Conditional", ref not in always,
                                 f"{ref} is classed {cls}, and routes.json {'routes it for every job' if ref in always else 'only for a need or a mode'}")


@require(NODE, "node")
class Narratives(Temp):
    MOOD = re.compile(r"\b(premium|modern|clean|sleek|elegant|cinematic|vibrant|playful|luxurious|stunning|beautiful|vibe|aesthetic)\b", re.I)

    def test_every_narrative_card_is_complete_and_dealable(self):
        deck = load(SCRIPTS / "deck.json")
        families = set(deck["narrativeFamilies"])
        ids = [n["id"] for n in deck["narratives"]]
        self.assertEqual(len(ids), len(set(ids)))
        for n in deck["narratives"]:
            for field in ("name", "principle", "decide", "risk", "scroll", "verb"):
                self.assertTrue(str(n.get(field, "")).strip(), f"{n['id']}.{field}")
            self.assertIn(n["family"], families)
            self.assertFalse(self.MOOD.search(n["principle"] + " " + n["decide"]), f"{n['id']} describes a look")
        for register in (1, 2, 3, 4):
            dealable = {n["family"] for n in deck["narratives"] if register in n["registers"]}
            self.assertGreaterEqual(len(dealable), 3, f"register {register} cannot deal three narrative families")

    def hand(self, *extra):
        out = tool("deal.mjs", "hand", "--register", "composed", "--has", "ui,data", "--history", self.history, "--json", *extra)
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)

    def test_a_hand_deals_narratives_from_distinct_families_and_replays_from_its_seed(self):
        first = self.hand("--seed", "narratives")
        families = [f["narrative"]["family"] for f in first["frames"]]
        self.assertEqual(len(families), len(set(families)))
        os.remove(self.history)
        again = self.hand("--seed", "narratives")
        self.assertEqual([f["narrative"]["id"] for f in first["frames"]], [f["narrative"]["id"] for f in again["frames"]])

    def test_a_narrative_can_be_swapped_and_a_direction_recorded(self):
        dealt = self.hand("--seed", "swap")
        before = dealt["frames"][0]["narrative"]["id"]
        out = tool("deal.mjs", "swap", "--frame", "1", "--part", "narrative", "--reason", "the content is one object, not a sequence",
                   "--history", self.history)
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        after = load(self.history)["hands"][-1]["frames"][0]["narrative"]
        self.assertNotEqual(after, before)
        direction = load(FIXTURES / "direction" / "good.json")
        direction["chosen"] = "A"
        out = tool("deal.mjs", "record", "--frame", "1", "--direction", self.dump("direction.json", direction),
                   "--device", "the week drawn to scale", "--history", self.history)
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        committed = load(self.history)["committed"][-1]
        self.assertEqual(committed["signature"]["hero"], "artefact")
        self.assertEqual(committed["narrative"], "before-after", "the direction file's cards are what was boarded")
        self.assertIn("differs from dealt frame 1", out.stdout)


@require(NODE, "node")
class DirectionCheck(Temp):
    def setUp(self):
        super().setUp()
        self.good = load(FIXTURES / "direction" / "good.json")

    def check(self, doc, *extra):
        out = tool("direction_check.mjs", self.dump("direction.json", doc), "--history", self.history, "--json", *extra)
        self.assertIn(out.returncode, (0, 1), out.stderr)
        return out.returncode, json.loads(out.stdout)

    def fails_with(self, doc, pattern):
        code, report = self.check(doc)
        self.assertEqual(code, 1, json.dumps(report["issues"], indent=1))
        texts = " | ".join(f"{i['where']}: {i['text']}" for i in report["issues"] if i["level"] == "fail")
        self.assertRegex(texts, pattern)

    def test_the_fixture_passes_and_the_blank_template_does_not(self):
        code, report = self.check(self.good)
        self.assertEqual(code, 0, json.dumps(report["issues"], indent=1))
        self.assertEqual(report["status"], "PASS")
        template = json.loads(tool("direction_check.mjs", "template").stdout)
        code, report = self.check(template)
        self.assertEqual(code, 1)

    def test_a_mood_is_not_a_device(self):
        doc = copy.deepcopy(self.good)
        doc["frames"][0]["device"] = "A premium, modern, cinematic look, therefore a bold and elegant style"
        self.fails_with(doc, r"frame A: the device leans on mood words")

    def test_a_device_on_an_assumption_or_an_unknown_is_a_guess(self):
        doc = copy.deepcopy(self.good)
        doc["frames"][1]["facts"] = ["F16", "F17"]
        self.fails_with(doc, r"frame B: every fact it cites is an assumption or unknown")

    def test_thin_facts_fail(self):
        doc = copy.deepcopy(self.good)
        doc["subject"]["facts"] = doc["subject"]["facts"][:6]
        self.fails_with(doc, r"subject: \d+ facts and assumptions; L work needs 15")

    def test_frames_that_share_a_family_or_a_structure_fail(self):
        doc = copy.deepcopy(self.good)
        doc["frames"][1]["narrative"] = "procedure"
        doc["frames"][2]["narrative"] = "chronicle"
        self.fails_with(doc, r"share the narrative family \"order\"")
        doc = copy.deepcopy(self.good)
        doc["frames"][1]["signature"] = copy.deepcopy(doc["frames"][0]["signature"])
        doc["frames"][1]["signature"]["lead"] = "drawing"
        self.fails_with(doc, r"frames A and B: are one structural argument")

    def test_the_twin_with_a_new_skin_fails(self):
        doc = copy.deepcopy(self.good)
        doc["frames"][2]["signature"] = dict(doc["twin"]["signature"], lead="interface")
        self.fails_with(doc, r"frame C: this frame is the twin with a new skin")

    def test_a_medium_the_project_does_not_have_fails(self):
        doc = copy.deepcopy(self.good)
        doc["subject"]["material"] = ["data"]
        self.fails_with(doc, r"frame C: the medium \"interface\" needs ui")

    def test_style_only_thumbnails_and_short_justifications_fail(self):
        doc = copy.deepcopy(self.good)
        doc["frames"][0]["thumbnail"] = "a dark blue palette with a serif"
        doc["justified"] = {"stock-cta-pair": "converts"}
        self.fails_with(doc, r"thumbnail test: .* is a colour or a typeface")
        self.fails_with(doc, r"justified stock-cta-pair")

    def test_a_device_worn_over_every_section_is_a_costume(self):
        doc = copy.deepcopy(self.good)
        doc["frames"][0]["spend"] = ["hero", "index", "media", "form"]
        self.fails_with(doc, r"frame A: the device is at full strength in every section \(4/4\)")
        doc["register"] = "Radical"
        code, report = self.check(doc)
        self.assertEqual(code, 0, "Radical may spend its device everywhere")
        doc = copy.deepcopy(self.good)
        doc["frames"][0]["spend"] = ["hero", "index", "media"]
        code, report = self.check(doc)
        self.assertEqual(code, 0, "past the register's usual share is a warning, never a failure")
        self.assertTrue(any("more than a composed page usually spends" in i["text"] for i in report["issues"] if i["level"] == "warn"))
        self.assertEqual(report["frames"][0]["spent"], "3/4")

    def test_conventions_are_kept_or_bent_with_a_reason(self):
        doc = copy.deepcopy(self.good)
        del doc["subject"]["expectations"]
        self.fails_with(doc, r"subject: 0 visitor expectation\(s\) written; L work names 3")
        doc = copy.deepcopy(self.good)
        for e in doc["subject"]["expectations"]:
            e["keep"] = False
        self.fails_with(doc, r"every expectation is bent: the visitor has nothing to stand on")
        doc = copy.deepcopy(self.good)
        doc["subject"]["expectations"][0]["why"] = ""
        self.fails_with(doc, r"expectation \"The product itself.*no reason")
        doc = copy.deepcopy(self.good)
        doc["frames"][1]["restraint"] = []
        self.fails_with(doc, r"frame B: no restraint")
        doc["frames"][2]["spend"] = ["pricing"]
        self.fails_with(doc, r"frame C: spend names pricing, which the declared sequence")
        doc = copy.deepcopy(self.good)
        doc["register"] = "bold"
        self.fails_with(doc, r"register: \"bold\" is not quiet, composed, expressive or radical")

    def test_a_structure_recent_projects_used_is_a_warning_never_a_ban(self):
        history = {"version": 2, "hands": [], "committed": [{"at": "2026-11-01", "project": "elsewhere", "signature": self.good["frames"][0]["signature"]}]}
        Path(self.history).write_text(json.dumps(history), encoding="utf-8")
        code, report = self.check(self.good)
        self.assertEqual(code, 0, "history steers; it never fails a frame")
        self.assertTrue(report["history"]["echoes"])
        self.assertTrue(any("repeats the structure" in i["text"] for i in report["issues"] if i["level"] == "warn"))


def report_from(facts_name, mutate=None):
    design = load(FACTS / f"{facts_name}.json")
    if mutate:
        mutate(design)
    return [{"url": f"fixture:{facts_name}", "viewports": [{"viewport": design["viewport"], "design": design}]}]


@require(NODE, "node")
class Signature(Temp):
    """The signature replayed from recorded facts (tests/fixtures/facts, written by FF_UPDATE_FACTS=1)."""
    EXPECTED = {
        "generic": ("centred-stack", "centred-landing"),
        "split-saas": ("split", "split-landing"),
        "directed": ("type-mass", None),
        "editorial": (None, None),
        "dashboard": ("tool", None),
        "portfolio-type": ("type-mass", None),
        "product-artefact": ("artefact", None),
    }

    def gate(self, report, *extra):
        out = tool("uniqueness.mjs", self.dump("report.json", report), "--history", self.history, "--json", *extra)
        self.assertIn(out.returncode, (0, 1, 3), out.stderr)
        return out.returncode, json.loads(out.stdout)

    def status(self, result, check):
        return next((c["status"] for c in result["checks"] if c["id"] == check), None)

    def test_recorded_pages_measure_as_what_they_are(self):
        for name, (hero, template) in self.EXPECTED.items():
            with self.subTest(page=name):
                mode = "dashboard" if name == "dashboard" else "saas-marketing"
                code, result = self.gate(report_from(name), "--mode", mode, "--register", "composed")
                if hero:
                    self.assertEqual(result["signature"]["hero"], hero)
                if template:
                    self.assertEqual(self.status(result, "template"), "FAIL")
                    self.assertEqual(result["templates"][0]["id"] if "templates" in result else template, template)
                    self.assertEqual(code, 1)
                else:
                    self.assertNotEqual(self.status(result, "template"), "FAIL", json.dumps(result["checks"], indent=1))

    def test_a_change_of_direction_passes_only_when_it_is_recorded_with_its_reason(self):
        frame = {"label": "A", "signature": {"hero": "artefact"}}
        for built, status in ((None, "FAIL"), ({"hero": "type-mass"}, "FAIL"), ({"hero": "type-mass", "why": "better"}, "FAIL"),
                              ({"hero": "type-mass", "why": "The object became the name itself once the sketch was drawn at full size."}, "PASS"),
                              ({"hero": "split", "why": "The object became the name itself once the sketch was drawn at full size."}, "FAIL")):
            with self.subTest(built=built):
                direction = self.dump("direction.json", {"chosen": "A", "frames": [{**frame, **({"built": built} if built else {})}]})
                _, result = self.gate(report_from("directed"), "--direction", direction, "--mode", "saas-marketing", "--register", "expressive")
                self.assertEqual(self.status(result, "direction"), status)
                if status == "PASS":   # a juror reads this report, and the builder's reason would argue for the page
                    self.assertNotIn("the name itself", json.dumps(result))

    def test_the_twin_with_a_picture_is_no_longer_invisible(self):
        _, result = self.gate(report_from("split-saas"), "--mode", "saas-marketing", "--register", "composed")
        self.assertGreaterEqual(result["signature"]["stockShare"], 0.75)
        self.assertIn(self.status(result, "reach"), ("WARN", "FAIL"))

    def test_a_quiet_register_warns_where_a_composed_one_fails(self):
        code, result = self.gate(report_from("generic"), "--mode", "saas-marketing", "--register", "quiet")
        self.assertEqual(self.status(result, "template"), "WARN")
        self.assertEqual(code, 0)

    def test_a_justified_structure_is_reported_as_justified(self):
        direction = {"register": "composed", "mode": "saas-marketing",
                     "justified": {"centred-landing": "The client's printed price list has been a centred single column since 1962."}}
        _, result = self.gate(report_from("generic"), "--direction", self.dump("direction.json", direction))
        self.assertEqual(self.status(result, "template"), "JUSTIFIED")

    def test_a_build_unlike_its_chosen_frame_is_a_mismatch(self):
        direction = load(FIXTURES / "direction" / "good.json")
        direction["chosen"] = "A"
        code, result = self.gate(report_from("directed"), "--direction", self.dump("direction.json", direction))
        self.assertEqual(self.status(result, "direction"), "FAIL")
        self.assertEqual(code, 1)

    def test_a_hand_edited_signature_is_ignored(self):
        def kinder(design):
            design["signature"] = {"hero": "type-mass", "stockShare": 0, "sequence": ["hero", "index"]}
        _, result = self.gate(report_from("generic", kinder), "--mode", "saas-marketing", "--register", "composed")
        self.assertEqual(result["signature"]["hero"], "centred-stack")

    def test_remembered_pages_are_compared_with_the_next_project(self):
        report = self.dump("report.json", report_from("generic"))
        first = tool("uniqueness.mjs", report, "--history", self.history, "--remember", "--json", cwd=self.tmp)
        self.assertIn(first.returncode, (0, 1), first.stderr)
        other = os.path.join(self.tmp, "another-project")
        os.mkdir(other)
        second = json.loads(tool("uniqueness.mjs", report, "--history", self.history, "--json", cwd=other).stdout)
        self.assertEqual(self.status(second, "history"), "WARN")
        stored = json.dumps(load(self.history))
        self.assertNotIn("Unlock", stored, "the history keeps structure, never page content")

    def test_without_design_facts_the_gate_is_blocked(self):
        code, result = self.gate([{"url": "x", "viewports": [{"viewport": "1440x900"}]}])
        self.assertEqual((code, result["status"]), (3, "BLOCKED"))


@require(NODE, "node")
class JuryScore(Temp):
    def setUp(self):
        super().setUp()
        self.ship = load(FIXTURES / "jury" / "ship.json")

    def score(self, record, *extra):
        out = tool("jury_score.mjs", self.dump("jury.json", record), "--json", *extra)
        self.assertIn(out.returncode, (0, 1, 2, 3), out.stderr)
        return out.returncode, json.loads(out.stdout)

    def computed(self, record):
        _, result = self.score(record)
        return result["computed"]

    def invalid(self, record, pattern):
        code, result = self.score(record)
        self.assertEqual((code, result["status"]), (2, "INVALID"), json.dumps(result, indent=1)[:600])
        self.assertRegex(" | ".join(result["errors"]), pattern)

    def mark(self, record, dim, points, band):
        record["scores"][dim]["points"] = points
        record["scores"][dim]["band"] = band
        return record

    def test_the_fixture_ships(self):
        code, result = self.score(self.ship)
        self.assertEqual((code, result["status"], result["total"]), (0, "SHIP", 86.5))

    def test_the_builder_cannot_judge_itself(self):
        r = copy.deepcopy(self.ship)
        r["juror"]["context"] = "builder"
        self.invalid(r, r"the builder cannot sit its own jury")
        r = copy.deepcopy(self.ship)
        r["juror"]["sawRationaleBeforeColdRead"] = True
        self.invalid(r, r"not a cold read")

    def test_cold_self_on_new_large_work_is_accepted_with_a_warning(self):
        r = copy.deepcopy(self.ship)
        r["juror"]["context"] = "cold-self"
        code, result = self.score(r)
        self.assertEqual(code, 0)
        self.assertTrue(any("independence reduced" in w for w in result["warnings"]))

    def test_thresholds_decide_the_verdict(self):
        r = self.mark(copy.deepcopy(self.ship), "specificity", 5.5, "competent")
        self.assertEqual(self.computed(dict(r, verdict="REDIRECT")), "REDIRECT")
        r = self.mark(copy.deepcopy(self.ship), "concept", 9.5, "competent")
        self.assertEqual(self.computed(dict(r, verdict="REDIRECT")), "REDIRECT", "a page without an idea goes back to the idea")
        r = self.mark(copy.deepcopy(self.ship), "originality", 1.5, "weak")
        self.assertEqual(self.computed(dict(r, verdict="REDIRECT")), "REDIRECT", "weak originality is a concept failure")
        for dim, points in (("composition", 8.5), ("art-direction", 8.5), ("motion", 9.5)):
            band = "competent" if points / {"composition": 12, "art-direction": 12, "motion": 14}[dim] < 0.7 else "strong"
            r = self.mark(copy.deepcopy(self.ship), dim, points, band)
            with self.subTest(dimension=dim):
                self.assertEqual(self.computed(dict(r, verdict="REWORK")), "REWORK")
        r = self.mark(copy.deepcopy(self.ship), "components", 7.5, "competent")
        r = self.mark(r, "finish", 8, "exceptional")
        r = self.mark(r, "imagery", 10.5, "exceptional")
        r["scores"]["imagery"]["evidence"].append("first.jpg at 390: the plan crops to one berth, its focal bar kept")
        _, result = self.score(dict(r, verdict="REFINE"))
        self.assertEqual((result["computed"], result["total"]), ("REFINE", 87), "a component floor holds whatever the total")
        r = self.mark(copy.deepcopy(self.ship), "typography", 4.5, "strong")   # 85.5 in all
        self.assertEqual(self.computed(dict(r, verdict="REFINE")), "REFINE")
        r = self.mark(copy.deepcopy(self.ship), "finish", 3.5, "weak")
        r = self.mark(r, "art-direction", 12, "exceptional")
        r = self.mark(r, "composition", 12, "exceptional")
        _, result = self.score(dict(r, verdict="REFINE"))
        self.assertEqual(result["computed"], "REFINE", "nothing may be weak, whatever the total")
        self.assertIn("finish", result["weak"])

    def test_a_record_on_the_old_rubric_is_refused_with_a_pointer(self):
        r = copy.deepcopy(self.ship)
        r["scores"]["craft"] = r["scores"].pop("finish")
        r["scores"].pop("imagery")
        self.invalid(r, r"eight-dimension rubric \(version 1\)")
        self.assertEqual(len(self.score(r)[1]["errors"]), 1, "the pointer stands alone, not under errors that only follow from it")
        r = copy.deepcopy(self.ship)
        r["version"] = 2
        r["scores"].pop("concept")
        self.invalid(r, r"nine-dimension rubric \(version 2\)")

    def test_the_interaction_check_binds_the_component_mark(self):
        report = {"status": "FAIL", "interactions": [{"id": "menu", "status": "FAIL"}], "probes": [{"id": "reveal", "status": "FAIL"}]}
        r = copy.deepcopy(self.ship)
        r["evidence"]["interactions"] = {"file": self.dump("interactions.json", report)}
        self.invalid(r, r"the interaction check failed \(menu, reveal\): record critical.dead-interactions")
        r["critical"]["broken-animation-states"] = {"where": "flatplan screen 4", "seen": "the second section stays at opacity 0"}
        self.invalid(r, r"components is marked strong or above while the interaction check failed")
        r = self.mark(r, "components", 7.5, "competent")
        r["verdict"] = "REFINE"
        code, result = self.score(r)
        self.assertEqual((code, result["computed"], result["interactions"]), (1, "REFINE", "FAIL"))
        r = copy.deepcopy(self.ship)
        r["scores"]["components"]["evidence"] = ["first.jpg at 1440: the controls are drawn with the plan's line weight"]
        self.invalid(r, r"components: a strong mark or better cites what was operated")
        r = copy.deepcopy(self.ship)
        del r["evidence"]["interactions"]
        code, result = self.score(r)
        self.assertEqual(code, 0)
        self.assertTrue(any("interaction check did not run" in w for w in result["warnings"]))

    def test_disqualifiers_send_the_work_back_to_their_level(self):
        for key, level in (("dead-interactions", "REFINE"), ("broken-animation-states", "REFINE"), ("unfinished-sections", "REWORK"),
                           ("generic-template", "REDIRECT"), ("direction-mismatch", "REWORK"),
                           ("unrelated-imagery", "REWORK"), ("swappable-concept", "REDIRECT")):
            r = copy.deepcopy(self.ship)
            r["critical"][key] = {"where": "flatplan screen 4", "seen": "described plainly"}
            r["verdict"] = level
            with self.subTest(disqualifier=key):
                self.assertEqual(self.computed(r), level)

    def test_a_twin_of_finish_only_cannot_carry_a_strong_originality(self):
        r = copy.deepcopy(self.ship)
        r["twinTest"]["outcome"] = "finish"
        self.invalid(r, r"originality is marked strong or above. Both cannot be true")
        r = self.mark(r, "originality", 2.5, "competent")
        self.invalid(r, r"concept is marked strong or above while the page would fit a competitor, or differs")
        r = self.mark(r, "concept", 9.5, "competent")
        r["verdict"] = "REDIRECT"
        self.assertEqual(self.score(r)[1]["computed"], "REDIRECT")

    def test_a_page_that_would_fit_a_competitor_has_no_concept(self):
        r = copy.deepcopy(self.ship)
        r["twinTest"]["fitsCompetitor"] = True
        self.invalid(r, r"still works with a competitor's name on it \(twinTest.fitsCompetitor\): record critical.swappable-concept")
        r = copy.deepcopy(self.ship)
        del r["twinTest"]["fitsCompetitor"]
        self.invalid(r, r"fitsCompetitor must be true or false")
        r = copy.deepcopy(self.ship)
        r["conceptRead"]["carried"] = []
        self.invalid(r, r"conceptRead.carried names no place past")

    def test_a_picture_that_does_not_belong_is_a_defect(self):
        r = copy.deepcopy(self.ship)
        r["images"].append({"where": "first.jpg, behind the title", "shows": "a wind tunnel", "belongs": False})
        self.invalid(r, r"do not belong to this brand \(first.jpg, behind the title\)")
        r["critical"]["unrelated-imagery"] = {"where": "first.jpg, behind the title", "seen": "a wind tunnel on a harbour's site"}
        self.invalid(r, r"imagery is marked strong or above while an image does not belong")

    def test_a_verdict_more_lenient_than_the_marks_is_refused(self):
        r = self.mark(copy.deepcopy(self.ship), "composition", 8, "competent")
        self.invalid(r, r"more lenient than the marks allow \(REWORK: composition 8/12 below 9")
        r["verdict"] = "REDIRECT"
        self.invalid(r, r"stricter than the marks")
        r["reason"] = "The device fails at 390, which the marks undercount."
        self.assertEqual(self.score(r)[1]["verdict"], "REDIRECT")

    def test_marks_must_sit_in_their_band_and_point_at_evidence(self):
        r = copy.deepcopy(self.ship)
        r["scores"]["composition"]["band"] = "distinguished"
        self.invalid(r, r"composition: 10/12 is strong, not distinguished")
        r = copy.deepcopy(self.ship)
        r["scores"]["typography"]["evidence"] = ["looks clean and feels premium", "nice"]
        self.invalid(r, r"is a feeling, not evidence")
        r = copy.deepcopy(self.ship)
        r["scores"]["motion"]["evidence"] = ["the timing is good everywhere"]
        self.invalid(r, r"motion: a strong mark or better cites a motion strip")

    def test_vague_findings_are_refused(self):
        r = copy.deepcopy(self.ship)
        r["findings"][0]["change"] = "make it more premium"
        self.invalid(r, r"names no place, cause or change")

    def test_the_evidence_must_cover_the_widths_and_the_whole_page(self):
        r = copy.deepcopy(self.ship)
        r["evidence"]["viewports"] = ["1440x900", "390x844"]
        self.invalid(r, r"misses the 1280, 1024, 768 px")
        r = copy.deepcopy(self.ship)
        r["evidence"]["fullPage"] = False
        self.invalid(r, r"a hero screenshot is not enough")
        r = copy.deepcopy(self.ship)
        r["coldRead"]["task"] = ""
        self.invalid(r, r"the flatplan read is incomplete \(peak, swappable, phone, task\)")

    def test_no_browser_is_blocked_never_a_pass(self):
        r = copy.deepcopy(self.ship)
        r["evidence"]["browser"] = False
        code, result = self.score(r)
        self.assertEqual((code, result["status"]), (3, "BLOCKED"))

    def test_the_uniqueness_report_binds_the_marks(self):
        gate = {"status": "FAIL", "checks": [{"id": "template", "status": "FAIL"}]}
        r = copy.deepcopy(self.ship)
        r["evidence"]["uniqueness"] = {"file": self.dump("uniqueness.json", gate)}
        self.invalid(r, r"record critical.generic-template")
        gate = {"status": "FAIL", "checks": [{"id": "reach", "status": "FAIL"}]}
        r = copy.deepcopy(self.ship)
        r["evidence"]["uniqueness"] = {"file": self.dump("uniqueness.json", gate)}
        self.invalid(r, r"record a system finding")

    def test_a_second_round_names_what_persisted(self):
        before = self.dump("jury-1.json", self.ship)
        code, result = self.score(dict(copy.deepcopy(self.ship), round=2), "--previous", before)
        self.assertEqual(code, 0)
        self.assertEqual(len(result["persisting"]), 1)
        r = dict(copy.deepcopy(self.ship), round=3)
        self.invalid(r, r"past the limit of 2")


@require(NODE, "node")
class MalformedInput(Temp):
    """Valid JSON that is not a record (null, a number, an array) once crashed four tools with a stack trace."""

    def test_records_that_are_not_objects_are_refused_plainly(self):
        for value in ("null", "3", '"text"', "[]"):
            path = os.path.join(self.tmp, "record.json")
            Path(path).write_text(value, encoding="utf-8")
            for script, args, code in (("jury_score.mjs", [path], 2), ("direction_check.mjs", [path, "--history", self.history], 2),
                                       ("deal.mjs", ["record", "--frame", "1", "--device", "berths drawn to scale", "--direction", path, "--history", self.history], 2)):
                with self.subTest(script=script, value=value):
                    out = tool(script, *args)
                    self.assertEqual(out.returncode, code, out.stdout + out.stderr)
                    self.assertNotIn("    at ", out.stderr, "a stack trace instead of a message")
                    self.assertRegex(out.stderr, r"is not a (jury record|direction file)")
            with self.subTest(script="uniqueness.mjs", value=value):
                out = tool("uniqueness.mjs", path, "--history", self.history)
                self.assertIn(out.returncode, (2, 3), out.stdout + out.stderr)
                self.assertNotIn("    at ", out.stderr)

    def test_the_register_is_read_in_any_case_and_a_wrong_one_is_named(self):
        out = tool("deal.mjs", "hand", "--register", "Composed", "--has", "ui", "--history", self.history, "--json")
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertEqual(json.loads(out.stdout)["register"]["id"], "composed")
        out = tool("deal.mjs", "hand", "--register", "loud", "--has", "ui", "--history", self.history)
        self.assertEqual(out.returncode, 2)
        self.assertIn('(got "loud")', out.stderr)


@require(NODE, "node")
class ScanContext(Temp):
    def scan(self, *flags):
        out = tool("slop_scan.mjs", self.tmp, "--json", *flags)
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)

    def ids(self, report):
        return {f["id"] for f in report["findings"]}

    def test_the_category_structure_is_found(self):
        write(self.tmp, "src/Hero.jsx", '<h1>Build faster. Ship smarter.</h1>\n<a href="/start">Get started</a> <a href="/tour">Watch demo</a>\n')
        write(self.tmp, "src/Features.jsx", "\n".join(f'<div><svg viewBox="0 0 1 1"></svg><h3>Feature {i}</h3><p>Words.</p></div>' for i in range(3)))
        write(self.tmp, "src/Preview.jsx", '<div className="mockup"></div>\n')
        write(self.tmp, "src/probe.js", "if (navigator.webdriver) document.body.dataset.calm = '1';\n")
        ids = self.ids(self.scan())
        for rule in ("fragment-headline", "stock-cta-pair", "icon-card-grid", "empty-demo", "checker-gaming"):
            self.assertIn(rule, ids)

    def test_specific_pages_raise_none_of_them(self):
        write(self.tmp, "src/Page.jsx", "\n".join([
            "<h1>Firing 14 reached cone 10 after 31 hours.</h1>",
            "<h2>Dr. Mbeki's notes.</h2>",
            '<a href="/order">Order the cone-10 set</a> <a href="/log">Read the firing log</a>',
            '<figure className="screenshot"><img src="/log.png" alt="The firing log at hour 31" /></figure>',
            "<p>The WebDriver specification is a W3C standard.</p>",
            "<ul><li><h3>Cone 6</h3><p>Midrange.</p></li><li><h3>Cone 10</h3><p>High fire.</p></li></ul>",
        ]))
        ids = self.ids(self.scan())
        for rule in ("fragment-headline", "stock-cta-pair", "icon-card-grid", "empty-demo", "checker-gaming"):
            self.assertNotIn(rule, ids)

    def test_a_justified_trigger_leaves_the_counts_and_a_failure_cannot_be_justified(self):
        write(self.tmp, "src/Hero.jsx", '<h1>Build faster. Ship smarter.</h1>\n')
        write(self.tmp, "src/probe.js", "if (navigator.webdriver) document.body.dataset.calm = '1';\n")
        direction = self.dump("direction.json", {"justified": {"fragment-headline": "The client's own motto, painted on its vans since 1987.",
                                                              "checker-gaming": "it is fine"}})
        report = self.scan("--direction", direction)
        self.assertNotIn("fragment-headline", self.ids(report))
        self.assertEqual([f["id"] for f in report["justified"]], ["fragment-headline"])
        self.assertIn("checker-gaming", self.ids(report))
        self.assertEqual(report["refusedJustifications"], ["checker-gaming"])
        self.assertEqual(tool("slop_scan.mjs", self.tmp, "--direction", os.path.join(self.tmp, "missing.json")).returncode, 2)


@require(NODE, "node")
class AuditOptions(unittest.TestCase):
    def test_viewport_presets_are_checked_before_a_browser_is_needed(self):
        out = tool("audit_page.mjs", "about:blank", "--viewports", "wide")
        self.assertEqual(out.returncode, 2)
        self.assertIn("jury", out.stderr)


if __name__ == "__main__":
    unittest.main()
