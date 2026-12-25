# SPDX-License-Identifier: MIT
"""Tests for F.O.R.C.E. (scripts/force.mjs): the fingerprint, constraint filtering,
ranking, triangulation, the limits, the caches, the packet, catalogue validation,
feedback that never moves a weight, the gate's verdict check, the reviewed
retrieval benchmark, and the copy rules slop_scan gained with it.

The browser-free tests run anywhere with Node. The rendered ones (layouts and
experiences measured as declared, the new kit parts driven by hand) need
Playwright: set FF_PLAYWRIGHT_DIR; without it they are reported as skipped.
"""
import hashlib
import json
import os
import shutil
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from support import NODE, ROOT, playwright_dir, require, run

SKILL = Path(ROOT, "skills", "form-and-force")
SCRIPTS = SKILL / "scripts"
BENCH = Path(ROOT, "tests", "fixtures", "force", "bench.json")
PAGES = Path(ROOT, "tests", "fixtures", "pages")
PW = playwright_dir()
needs_browser = unittest.skipUnless(PW, "set FF_PLAYWRIGHT_DIR to a Playwright install to run the rendered tests")
WEBGL = {"noise-field", "contour", "dither", "image-displace", "image-dissolve", "ink-trail"}


def load(p):
    return json.loads(Path(p).read_text(encoding="utf-8"))


def digest(p):
    return hashlib.sha1(Path(p).read_bytes()).hexdigest()


class Temp(unittest.TestCase):
    """Each test gets its own folder, history and user cache, so nothing leaks between tests or into ~/.cache."""

    def setUp(self):
        self.dir = tempfile.mkdtemp(prefix="ff-force-")
        self.history = os.path.join(self.dir, "history.json")
        self.env = {"FF_HISTORY": self.history, "XDG_CACHE_HOME": os.path.join(self.dir, "cache")}

    def tearDown(self):
        shutil.rmtree(self.dir, ignore_errors=True)

    def force(self, *args, cwd=None, scripts=SCRIPTS):
        return run([NODE, str(Path(scripts, "force.mjs")), *map(str, args)], cwd=cwd or self.dir, env={**os.environ, **self.env})

    def query(self, brief, *args, cwd=None):
        out = self.force("query", brief, "--json", "--no-history", *args, cwd=cwd)
        self.assertIn(out.returncode, (0, 1), out.stderr)
        return json.loads(out.stdout)

    def module(self, code):
        """Run ES module code with F bound to force.mjs; the code prints JSON."""
        src = f"const F = await import({json.dumps((SCRIPTS / 'force.mjs').as_uri())});\n{code}"
        out = run([NODE, "--input-type=module", "-e", src], cwd=self.dir, env={**os.environ, **self.env})
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)


# ---------------------------------------------------------------- 1. fingerprint

@require(NODE, "node")
class Fingerprint(Temp):
    def fp(self, brief, *args):
        out = self.force("fingerprint", brief, "--json", *args)
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)

    def test_a_casual_brief_leaves_every_taste_unknown(self):
        fp = self.fp("Make me a portfolio site.")
        self.assertEqual(fp["site"]["value"], "portfolio")
        self.assertEqual(sorted(fp["unknown"]), ["composition", "direction", "motion", "tech", "triggers"])
        self.assertTrue(fp["wants"]["sections"], "the site type's sections are inferred")
        self.assertEqual(set(fp["wants"]["sections"].values()), {"inferred"}, "and marked as inferred, never as asked")

    def test_what_the_brief_says_is_explicit(self):
        fp = self.fp("Homepage for an AI agency, bold and experimental, with WebGL and scroll storytelling")
        self.assertEqual(fp["wants"]["tech"].get("webgl"), "explicit")
        self.assertEqual(fp["wants"]["triggers"].get("scroll"), "explicit")
        self.assertEqual(fp["wants"]["motion"].get("storytelling"), "explicit")
        self.assertEqual(fp["profile"], "shader")
        self.assertNotIn("tech", fp["unknown"])

    def test_narrative_and_medium_words_score_on_their_dimension(self):
        fp = self.fp("An editorial long read about the history of a river")
        self.assertEqual(fp["wants"]["motion"].get("chronicle"), "explicit", "'history' is the chronicle narrative")
        self.assertEqual(fp["wants"]["direction"].get("editorial"), "explicit")

    def test_a_negated_preference_is_a_constraint_not_a_want(self):
        fp = self.fp("A portfolio for a motion designer, no WebGL please")
        self.assertIn("no-webgl", fp["constraints"])
        self.assertNotIn("webgl", fp["wants"]["tech"])
        self.assertNotEqual(fp["profile"], "shader")
        fp = self.fp("Portfolio site with no WebGL and no images, it has to be fast")
        self.assertEqual(sorted(fp["constraints"]), ["no-images", "no-webgl"])
        self.assertEqual(fp["scope"], "L", "a brief that rules motion out is still a whole site")

    def test_the_subject_is_not_read_as_an_interaction(self):
        fp = self.fp("A product page for a new mechanical keyboard")
        self.assertNotIn("keyboard", fp["wants"]["triggers"], "a keyboard for sale is not keyboard navigation")
        self.assertIn("keyboard", self.fp("A slideshow you can drive with keyboard shortcuts")["wants"]["triggers"])

    def test_given_values_override_and_bad_ones_are_refused(self):
        fp = self.fp("Make me a portfolio site.", "--site", "saas", "--register", "quiet")
        self.assertEqual((fp["site"]["value"], fp["site"]["source"]), ("saas", "explicit"))
        self.assertEqual((fp["register"]["value"], fp["register"]["source"]), ("quiet", "explicit"))
        bad = self.force("fingerprint", "Make me a portfolio site.", "--site", "spaceship")
        self.assertEqual(bad.returncode, 2)
        self.assertEqual(self.force("fingerprint").returncode, 2, "no brief is bad input")


# ---------------------------------------------------------------- 2-7. filter, rank, shortlist, triangulate

@require(NODE, "node")
class Retrieval(Temp):
    def test_an_explicit_constraint_removes_what_it_forbids_and_says_why(self):
        r = self.query("Portfolio site with no WebGL and no images, it has to be fast")
        excluded = {x["id"]: x["why"] for x in r["excluded"]}
        self.assertTrue(WEBGL <= set(excluded), "every WebGL surface is excluded")
        self.assertIn("clip-reveal", excluded, "a part that needs a photograph is excluded with no images")
        catalog = {e["id"]: e for e in load(SCRIPTS / "catalog.json")["entries"]}
        for x in r["selected"] + r["candidates"]:
            self.assertNotIn("webgl", catalog[x["id"]]["tech"], x["id"])
            self.assertFalse({"photo", "video"} & set(catalog[x["id"]].get("material", [])), x["id"])
        self.assertTrue(r["selected"], "something still fits")

    def test_an_unknown_preference_is_not_scored_as_a_mismatch(self):
        r = self.query("Make me a portfolio site.")
        for s in r["selected"]:
            self.assertFalse({"composition", "direction", "motion"} & set(s["why"]), f"{s['id']} was scored on a taste the brief never stated")

    def test_ranking_is_deterministic(self):
        a = self.query("Build a creative studio website.", "--no-cache")
        b = self.query("Build a creative studio website.", "--no-cache")
        self.assertEqual([(x["id"], x["fit"]) for x in a["candidates"]], [(x["id"], x["fit"]) for x in b["candidates"]])
        self.assertEqual(a["key"], b["key"])

    def test_the_limits_hold(self):
        cfg = load(SCRIPTS / "force.json")["limits"]
        self.assertEqual((cfg["candidates"], cfg["select"], cfg["lambda"], cfg["passes"]), (5, 3, 0.25, 2))
        for brief in ("Make me a portfolio site.", "Homepage for an AI agency, bold and experimental, with WebGL and scroll storytelling",
                      "A GSAP scroll sequence that tells the product story step by step"):
            r = self.query(brief)
            self.assertLessEqual(len(r["candidates"]), 5)
            self.assertLessEqual(len(r["selected"]), 3)
            self.assertLessEqual(r["passes"], 2)
        r = self.query("Homepage for an AI agency, bold and experimental, with WebGL and scroll storytelling", "--candidates", "2", "--select", "1")
        self.assertEqual((len(r["candidates"]), len(r["selected"])), (2, 1))

    def test_the_weights_are_the_specified_ones(self):
        w = load(SCRIPTS / "force.json")["profiles"]["default"]
        self.assertEqual(w, {"purpose": 23, "composition": 18, "direction": 18, "motion": 18, "triggers": 8, "tech": 8, "quality": 7})
        for name, p in load(SCRIPTS / "force.json")["profiles"].items():
            self.assertEqual(sum(p.values()), 100, name)

    def test_triangulation_gives_each_role_one_reference_that_does_not_clash(self):
        r = self.query("Homepage for an AI agency, bold and experimental, with WebGL and scroll storytelling")
        roles = [s["role"] for s in r["selected"]]
        self.assertEqual(len(roles), len(set(roles)), "one reference a role")
        self.assertEqual(roles[0], "visual", "the shader profile fills the visual role first")
        catalog = {e["id"]: e for e in load(SCRIPTS / "catalog.json")["entries"]}
        ids = [s["id"] for s in r["selected"]]
        for a in ids:
            self.assertFalse(set(catalog[a].get("avoidWith", [])) & set(ids), f"{a} is paired with a part it conflicts with")
        motion = next(s for s in r["selected"] if s["role"] == "motion")
        self.assertNotIn("webgl", catalog[motion["id"]]["tech"], "a WebGL want is a visual matter; the motion pick is not penalised for lacking it")

    def test_a_taste_the_brief_left_open_is_not_decided_by_site_fit(self):
        r = self.query("Make me a portfolio site.")
        self.assertNotIn("visual", [s["role"] for s in r["selected"]], "nothing in the brief says what it should look like")
        self.assertEqual([s["role"] for s in r["selected"]][:1], ["structure"], "but the playbook opens with a layout")

    def test_a_named_section_reaches_the_part_built_for_it(self):
        self.assertIn("menu-is-a-page", [s["id"] for s in self.query("Make the navigation menu nicer")["selected"]])
        self.assertIn("compare", [s["id"] for s in self.query("Site for a builder that shows renovations before and after")["selected"]])
        self.assertIn("page-transition", [s["id"] for s in self.query("Add page transitions")["selected"]])

    def test_a_dealt_frame_moves_the_structure(self):
        got = self.module(
            "const fp = F.fingerprint('Make me a portfolio site.');"
            "const ids = (f) => F.query(F.withFrame(fp, f), { noCache: true }).selected.find((s) => s.role === 'structure').id;"
            "console.log(JSON.stringify([ids({ label: 'A', structure: 'specimen', narrative: 'examination', medium: 'object' }),"
            " ids({ label: 'B', structure: 'counterweight', narrative: 'chronicle', medium: 'photo' }),"
            " ids({ label: 'C', structure: 'index', narrative: 'catalogue', medium: 'type' })]))")
        self.assertEqual(got, ["specimen-sheet", "split-case", "index-table"])

    def test_a_whole_page_stands_on_a_layout_and_a_section_may_stand_on_a_part(self):
        deck = load(SCRIPTS / "deck.json")
        got = self.module(
            f"const deck = {json.dumps({k: [x['id'] for x in deck[k]] for k in ('archetypes', 'narratives')})};"
            "const kinds = new Set();"
            "for (const brief of ['Build a creative development studio website.', 'Build a premium SaaS website.'])"
            " for (const structure of deck.archetypes) for (const narrative of deck.narratives) {"
            "  const r = F.query(F.withFrame(F.fingerprint(brief), { label: 'A', structure, narrative, medium: 'drawing' }), { noCache: true });"
            "  const s = r.selected.find((x) => x.role === 'structure'); if (s) kinds.add(s.kind); }"
            "console.log(JSON.stringify([...kinds].sort()))")
        self.assertLessEqual(set(got), {"composition", "experience"})
        # Asked for by name, a section stands on a layout made for it, and the part that plays it can come along.
        nav = {s["role"]: s["kind"] for s in self.query("Make the navigation menu nicer")["selected"]}
        self.assertEqual((nav["structure"], nav["motion"]), ("section", "moment"))

    def test_avoid_and_history_push_the_next_project_elsewhere(self):
        first = self.query("Make me a portfolio site.")
        lead = first["selected"][0]["id"]
        again = self.query("Make me a portfolio site.", "--avoid", lead)
        self.assertNotEqual(again["selected"][0]["id"], lead, "an avoided reference is penalised against")

    def test_nothing_fitting_is_reported_and_a_second_pass_relaxes_inferences(self):
        got = self.module(
            "const fp = F.fingerprint('Make me a portfolio site.');"
            "const none = F.query(fp, { noCache: true, limits: { roleFloor: 101 } });"
            "const weak = F.query(fp, { noCache: true, limits: { adequate: 101 } });"
            "console.log(JSON.stringify({ n: none.selected.length, adequate: none.adequate, passes: none.passes, packet: none.packet,"
            " weakPasses: weak.passes, relaxed: Object.values(weak.fingerprint.wants.sections).includes('inferred') }))")
        self.assertEqual((got["n"], got["adequate"], got["passes"]), (0, False, 2))
        self.assertIn("Nothing in the catalogue fits well enough", got["packet"])
        self.assertIn("--gap", got["packet"], "the packet says how to record the gap")
        self.assertEqual(got["weakPasses"], 2, "an inadequate first pass gets exactly one more")


# ---------------------------------------------------------------- caches and the packet

@require(NODE, "node")
class CacheAndPacket(Temp):
    def test_a_query_in_a_build_is_cached_and_a_changed_query_is_not(self):
        Path(self.dir, ".ff").mkdir()
        a = self.query("Build a creative studio website.")
        b = self.query("Build a creative studio website.")
        self.assertFalse(a["cached"])
        self.assertTrue(b["cached"])
        self.assertEqual(a["key"], b["key"])
        c = self.query("Build a creative studio website.", "--avoid", a["selected"][0]["id"])
        self.assertFalse(c["cached"])
        self.assertNotEqual(c["key"], a["key"])
        self.assertTrue(list(Path(self.dir, ".ff", "force-cache").glob("*.json")))
        log = load(Path(self.dir, ".ff", "force.json"))
        self.assertTrue(log["retrievals"], "the build records which references it was handed")
        self.assertNotIn("brief", json.dumps(log["retrievals"]), "ids only, never the brief")

    def test_a_changed_catalogue_is_never_served_stale(self):
        copy = Path(self.dir, "skill")
        shutil.copytree(SKILL, copy, ignore=shutil.ignore_patterns("references", "*.md"))
        Path(self.dir, ".ff").mkdir()
        before = json.loads(self.force("query", "Build a creative studio website.", "--json", "--no-history", scripts=copy / "scripts").stdout)
        cat = load(copy / "scripts" / "catalog.json")
        for e in cat["entries"]:
            if e["id"] == before["selected"][0]["id"]:
                e["fits"] = [f for f in e["fits"] if f != "studio"]
        Path(copy, "scripts", "catalog.json").write_text(json.dumps(cat, indent=1), encoding="utf-8")
        after = json.loads(self.force("query", "Build a creative studio website.", "--json", "--no-history", scripts=copy / "scripts").stdout)
        self.assertNotEqual(before["catalog"], after["catalog"], "the index is keyed by the catalogue's content")
        self.assertFalse(after["cached"])
        self.assertNotEqual(before["key"], after["key"])

    def test_the_packet_is_short_and_names_real_sources(self):
        r = self.query("Homepage for an AI agency, bold and experimental, with WebGL and scroll storytelling")
        catalog_tokens = len((SCRIPTS / "catalog.json").read_text(encoding="utf-8")) // 4
        self.assertLess(r["tokens"], 1200)
        self.assertLess(r["tokens"] * 15, catalog_tokens, "a packet is a small fraction of the catalogue")
        for s in r["selected"]:
            self.assertIn(s["id"], r["packet"])
            self.assertTrue(Path(SKILL, s["source"]).is_file(), s["source"])
            self.assertIn(s["source"], r["packet"])
        for label in ("Demonstrates", "Extract", "Adapt", "Needs", "Don't copy", "Source"):
            self.assertIn(label, r["packet"])
        self.assertIn("Take the principle, never the look", r["packet"])


# ---------------------------------------------------------------- validation

@require(NODE, "node")
class Validate(Temp):
    def test_the_catalogue_is_valid(self):
        out = self.force("validate", "--json")
        self.assertEqual(out.returncode, 0, out.stdout)
        v = json.loads(out.stdout)
        self.assertTrue(v["ok"], v["errors"])
        self.assertEqual(v["counts"], {"moment": 64, "surface": 24, "composition": 23, "section": 55, "treatment": 2, "experience": 5})
        self.assertFalse(v["warnings"], v["warnings"])

    def test_a_script_reached_through_a_symlink_still_runs(self):
        link = Path(self.dir, "linked-scripts")
        link.symlink_to(SCRIPTS, target_is_directory=True)
        for script, args in (("force.mjs", ["validate"]), ("activate.mjs", ["Make me a portfolio site.", "--json"]), ("gate.mjs", ["--json"])):
            out = run([NODE, str(link / script), *args], cwd=self.dir, env={**os.environ, **self.env})
            self.assertTrue(out.stdout.strip() or out.stderr.strip(), f"{script} run through a symlink did nothing")

    def test_every_part_the_loader_can_mount_is_in_the_catalogue_and_on_disk(self):
        cat = load(SCRIPTS / "catalog.json")["entries"]
        on_disk = {p.stem for d in ("moments", "surfaces") for p in (SKILL / "assets" / "kit" / d).glob("*.js")} - {"gl", "ground", "stage"}  # shared helpers of the surfaces and the held scenes
        listed = {e["id"] for e in cat if e["kind"] in ("moment", "surface")}
        self.assertEqual(on_disk, listed)
        for e in cat:
            self.assertTrue(e.get("checkedIn"), f"{e['id']} is in the catalogue without a page that runs it")

    def mutated(self, change, where="catalog.json"):
        copy = Path(self.dir, "skill")
        if not copy.exists():
            shutil.copytree(SKILL, copy, ignore=shutil.ignore_patterns("references", "*.md"))
        f = copy / "scripts" / where
        data = load(f)
        change(data)
        f.write_text(json.dumps(data, indent=1), encoding="utf-8")
        out = self.force("validate", "--json", scripts=copy / "scripts")
        shutil.rmtree(copy)
        return out

    def entry(self, data, id_):
        return next(e for e in data["entries"] if e["id"] == id_)

    def test_invented_metadata_is_refused(self):
        cases = {
            "source moments/missing.js does not exist": lambda d: self.entry(d, "lines-mask").update(source="assets/kit/moments/missing.js"),
            "is not one of": lambda d: self.entry(d, "lines-mask")["fits"].append("spaceships"),
            "does not use it": lambda d: self.entry(d, "compare").update(checkedIn=["assets/kit/compositions/index-table.html"]),
            "names unknown entry": lambda d: self.entry(d, "drag-strip").setdefault("pairs", []).append("sample-carousel-01"),
            "is not a kind design_facts.mjs measures": lambda d: self.entry(d, "index-table").update(signature={"hero": "bento"}),
            "uses unknown entry": lambda d: self.entry(d, "studio-index")["uses"].append("not-a-part"),
            "duplicate id": lambda d: d["entries"].append(dict(self.entry(d, "grain"))),
        }
        for needle, change in cases.items():
            out = self.mutated(change)
            self.assertEqual(out.returncode, 1, needle)
            self.assertIn(needle.split(" ", 1)[-1] if needle.startswith("source") else needle, out.stdout, needle)

    def test_site_and_alias_tables_are_checked_too(self):
        out = self.mutated(lambda d: d["sites"]["portfolio"]["layouts"].append("lines-mask"), where="sites.json")
        self.assertEqual(out.returncode, 1)
        self.assertIn("which is not a layout or experience", out.stdout)
        out = self.mutated(lambda d: d["aliases"]["narratives"].update({"vibes": "\\bvibes\\b"}), where="force.json")
        self.assertEqual(out.returncode, 1)
        self.assertIn("is not in the taxonomy", out.stdout)


# ---------------------------------------------------------------- feedback and the gate

@require(NODE, "node")
class Feedback(Temp):
    def test_a_verdict_is_recorded_and_no_weight_moves(self):
        Path(self.dir, ".ff").mkdir()
        watched = [SCRIPTS / "force.json", SCRIPTS / "catalog.json", SCRIPTS / "sites.json"]
        before = [digest(f) for f in watched]
        out = self.force("feedback", "lines-mask", "index-table", "--verdict", "adapted", "--note", "kept the mask, changed the easing")
        self.assertEqual(out.returncode, 0, out.stderr)
        self.force("feedback", "--gap", "no layout for a pricing page")
        log = load(Path(self.dir, ".ff", "force.json"))
        self.assertEqual({v["id"]: v["verdict"] for v in log["verdicts"]}, {"lines-mask": "adapted", "index-table": "adapted"})
        self.assertEqual(log["gaps"][-1]["gap"], "no layout for a pricing page")
        for _ in range(3):
            self.force("feedback", "contour", "--verdict", "generic")
        rv = json.loads(self.force("review", "--json").stdout)
        self.assertEqual([f for f in watched if digest(f) != before[watched.index(f)]], [], "feedback and review change no weight and no entry")
        self.assertIn("no layout for a pricing page", rv["gaps"])
        self.assertTrue(any(p["id"] == "contour" and "generic" in p["change"] for p in rv["proposals"]), "a proposal for a person to review")

    def test_bad_feedback_is_refused(self):
        self.assertEqual(self.force("feedback", "lines-mask", "--verdict", "great").returncode, 2)
        self.assertEqual(self.force("feedback", "no-such-part", "--verdict", "used").returncode, 2)
        self.assertEqual(self.force("feedback").returncode, 2)

    def test_review_proposes_only_on_repeated_evidence(self):
        got = self.module(
            "const ev = (kind, o) => ({ kind, at: '2026-01-01T00:00:00Z', ...o });"
            "const often = [1, 2, 3, 4].map(() => ev('retrieved', { ids: ['marquee'] }));"
            "const r = F.reviewEvents([...often, ev('verdict', { id: 'marquee', verdict: 'unused' }), ev('verdict', { id: 'marquee', verdict: 'unused' }),"
            " ev('verdict', { id: 'cursor', verdict: 'failed' })]);"
            "console.log(JSON.stringify(r.proposals.map((p) => p.id)))")
        self.assertEqual(got, ["marquee"], "one failure is not a pattern; four retrievals and two unused verdicts are")

    def test_the_gate_asks_for_a_verdict_on_each_reference_it_handed_over(self):
        env = {**os.environ, **self.env}
        out = run([NODE, str(SCRIPTS / "start.mjs"), "Make me a portfolio website.", "--deal", "--seed", "refs", "--history", self.history], cwd=self.dir, env=env)
        self.assertEqual(out.returncode, 0, out.stderr)
        run([NODE, str(SCRIPTS / "start.mjs"), "choose", "A", "--history", self.history], cwd=self.dir, env=env)
        refs = load(Path(self.dir, ".ff", "plan.json"))["chosen"]["refs"]
        self.assertTrue(refs, "the chosen frame carries its references")
        gate = lambda: json.loads(run([NODE, str(SCRIPTS / "gate.mjs"), "--json"], cwd=self.dir, env=env).stdout)
        held = next(c for c in gate()["checks"] if c["id"] == "refs")
        self.assertFalse(held["ok"])
        self.assertIn("force.mjs feedback", held["fix"])
        self.force("feedback", *refs, "--verdict", "used")
        self.assertTrue(next(c for c in gate()["checks"] if c["id"] == "refs")["ok"])
        self.assertNotIn("refs", gate()["failing"])


# ---------------------------------------------------------------- the reviewed benchmark

@require(NODE, "node")
class Benchmark(Temp):
    def test_every_reviewed_case_holds(self):
        out = self.force("bench", "--file", BENCH, "--json")
        r = json.loads(out.stdout)
        failing = {row["id"]: row["problems"] for row in r["rows"] if row["problems"]}
        self.assertEqual(failing, {})
        self.assertEqual(out.returncode, 0)
        s = r["summary"]
        self.assertGreaterEqual(s["cases"], 20)
        self.assertGreaterEqual(s["precision"], 0.75)
        self.assertGreaterEqual(s["diversity"], 0.8)
        self.assertLess(s["packetTokens"] * 10, s["catalogTokens"])

    def test_the_benchmark_covers_the_requested_kinds_of_brief(self):
        ids = {c["id"] for c in load(BENCH)["cases"]}
        for need in ("generic-portfolio", "creative-developer", "creative-agency", "saas", "architecture", "editorial",
                     "webgl-hero", "gsap-sequence", "typography", "navigation", "gallery", "constrained"):
            self.assertIn(need, ids)

    def test_the_benchmark_can_fail(self):
        wrong = Path(self.dir, "wrong.json")
        wrong.write_text(json.dumps({"cases": [
            {"id": "wrong-role", "brief": "Make the navigation menu nicer", "expect": {"roles": {"motion": ["marquee"]}}},
            {"id": "wrong-site", "brief": "Make me a portfolio site.", "expect": {"site": "saas"}},
            {"id": "ruled-out", "brief": "Make me a portfolio site.", "expect": {"never": ["index-table"]}},
        ]}), encoding="utf-8")
        out = self.force("bench", "--file", wrong, "--json")
        self.assertEqual(out.returncode, 1)
        self.assertTrue(all(row["problems"] for row in json.loads(out.stdout)["rows"]))
        self.assertEqual(self.force("bench").returncode, 2)


# ---------------------------------------------------------------- copy rules (slop_scan)

@require(NODE, "node")
class CopyRules(Temp):
    def scan(self, html, name="index.html"):
        Path(self.dir, name).parent.mkdir(parents=True, exist_ok=True)
        Path(self.dir, name).write_text(f"<!doctype html><html lang='en'><head><title>t</title></head><body>{html}</body></html>", encoding="utf-8")
        out = run([NODE, str(SCRIPTS / "slop_scan.mjs"), self.dir, "--json"], env={**os.environ, **self.env})
        return [(f["id"], f["cat"]) for f in json.loads(out.stdout)["findings"]]

    def test_residue_is_a_defect(self):
        for text in ("<h1>[Your headline]</h1>", "<p>Insert your tagline here</p>", "<figcaption>Sample project, 2024</figcaption>", "<p>As an AI, I cannot</p>"):
            self.assertIn(("copy-residue", "C"), self.scan(text), text)

    def test_the_generated_register_is_a_trigger_then_a_defect(self):
        self.assertIn(("slop-words", "A"), self.scan("<p>We elevate brands with seamless craft.</p>"))
        dense = "<p>We delve into a tapestry of bespoke, seamless, robust and holistic work that will elevate you.</p>"
        found = self.scan(dense)
        self.assertIn(("slop-words-over-budget", "C"), found)
        self.assertNotIn(("slop-words", "A"), found)

    def test_the_headline_forms_and_the_default_cast(self):
        self.assertIn(("contrast-frame", "A"), self.scan("<h1>Not a template. A system.</h1>"))
        self.assertIn(("triplet-headline", "A"), self.scan("<h1>Fast, simple and secure</h1>"))
        self.assertIn(("generic-headings", "A"), self.scan("<h2>How it works</h2><p>x</p><h2>Why choose us</h2>"))
        self.assertIn(("default-cast", "A"), self.scan("<blockquote>Great work. <cite>Sarah Chen, CEO</cite></blockquote>"))

    def test_plain_copy_and_code_are_left_alone(self):
        found = self.scan("<h1>Ferry timetables for the Bosphorus, 1951 to 1974</h1><p>Forty-two routes, drawn from the harbour archive.</p>"
                          "<script>const robust = 1; // elevate</script>")
        self.assertFalse([f for f in found if f[0] in ("copy-residue", "slop-words", "slop-words-over-budget", "contrast-frame", "triplet-headline")], found)

    def test_the_twin_fixture_keeps_no_defect_and_the_copied_kit_is_not_scanned(self):
        out = run([NODE, str(SCRIPTS / "slop_scan.mjs"), str(Path(ROOT, "evals", "fixtures", "twin-landing")), "--json"])
        self.assertEqual(json.loads(out.stdout)["summary"]["C"], 0, "the twin is judged by the rendered gates, not as a defect")
        found = self.scan("<p>Insert your headline here</p>", name="ff-kit/gallery.html")
        self.assertNotIn(("copy-residue", "C"), found, "the kit folder a project carries is not the project's copy")


# ---------------------------------------------------------------- rendered

@needs_browser
@require(NODE, "node")
class Rendered(Temp):
    def env_pw(self):
        return {**os.environ, **self.env, "FF_PLAYWRIGHT_DIR": PW}

    def test_layouts_and_experiences_render_the_hero_they_declare(self):
        out = run([NODE, str(SCRIPTS / "force.mjs"), "check", "--json"], cwd=self.dir, env=self.env_pw())
        self.assertEqual(out.returncode, 0, out.stdout[-2000:] + out.stderr)
        r = json.loads(out.stdout)
        self.assertTrue(r["pass"])
        self.assertEqual(len(r["rows"]), 83, "23 openings, 55 sections and 5 experiences")
        self.assertEqual({row["id"]: row["problems"] for row in r["rows"] if row["problems"]}, {})

    def test_the_new_parts_respond_to_a_hand(self):
        script = Path(self.dir, "drive.mjs")
        script.write_text(DRIVE)
        out = run([NODE, str(script), str(SCRIPTS / "browser.mjs"), str(SKILL / "assets" / "kit" / "gallery.html")], env=self.env_pw())
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        r = json.loads(out.stdout.strip().splitlines()[-1])
        self.assertEqual(r["errors"], [])
        self.assertNotEqual(r["scrub"]["first"], r["scrub"]["last"], "scrub-type: read words are ink, unread ones muted")
        self.assertEqual(r["scramble"], r["scrambleText"], "scramble-text settles on its own words")
        self.assertEqual(r["slides"][:3], [0, 1, 2], "observer-slides: a wheel turn and an arrow key each move one slide")
        self.assertEqual(r["detailOpen"]["open"], True)
        self.assertIn("ff-detail-close", r["detailOpen"]["focus"], "shared-detail: focus moves into the dialog")
        self.assertEqual(r["detailClosed"]["open"], False)
        self.assertTrue(r["detailClosed"]["focus"].startswith("A "), "and returns to the item that opened it")
        self.assertNotEqual(r["compareKeys"], r["compareStart"], "compare: the arrow keys move the cut")
        self.assertGreater(float(r["compareDrag"].rstrip("%")), 70, "and a drag moves it to the pointer")
        self.assertIn(r["strip"]["left"], [min(r["strip"]["max"], s) for s in r["strip"]["stops"]], "drag-strip: a throw lands on an item")
        self.assertGreater(r["strip"]["left"], 0)
        self.assertEqual(r["strip"]["hash"], "", "and the drag did not follow the link under it")

    def play(self, gallery):
        """kit.mjs check: at 1440, at 390 and with reduced motion, every part mounts, draws, hides nothing and cleans up."""
        out = run([NODE, str(SCRIPTS / "kit.mjs"), "check", str(SKILL / "assets" / "kit" / gallery), "--out", os.path.join(self.dir, "check", Path(gallery).stem)],
                  cwd=self.dir, env=self.env_pw(), timeout=240)
        self.assertEqual(out.returncode, 0, out.stdout[-3000:] + out.stderr[-1000:])
        self.assertIn("KIT CHECK: PASS (1440, 390, 1440 reduced)", out.stdout)

    def test_the_parts_play_and_clean_up(self):
        self.play("gallery.html")

    def test_the_scenes_play_and_clean_up(self):
        self.play("gallery-scenes.html")

    def test_a_seam_that_is_closed_is_not_a_surface_that_failed(self):
        """A seam opens as its picture leaves the screen. On a page that does not scroll it stays closed, and draws nothing.
        Longer pages failed now and then for the same reason, when the check happened to find a seam closed."""
        kit = SKILL / "assets" / "kit"
        page = Path(self.dir, "seam.html")
        shutil.copytree(kit, Path(self.dir, "kit"))
        page.write_text(f'''<!doctype html><html lang="en"><head><title>x</title><link rel="stylesheet" href="kit/ff-kit.css"><script type="module" src="kit/ff-kit.js"></script>
<style>body{{margin:0}}main{{height:100vh;overflow:clip}}header{{height:100vh}}img{{width:100%;height:100%;object-fit:cover;display:block}}</style></head>
<body><main><h1 style="position:absolute">Words</h1><header data-ff="material-seam" data-ff-opts=\'{{"as":"thread"}}\'><img src="kit/placeholders/material.svg" alt="A placeholder" width="1400" height="1050"></header></main></body></html>''', encoding="utf-8")
        out = run([NODE, str(SCRIPTS / "kit.mjs"), "check", str(page), "--no-plan", "--widths", "1440"], cwd=self.dir, env=self.env_pw())
        self.assertIn("material-seam yes", out.stdout, out.stdout[-600:] + out.stderr[-600:])
        self.assertEqual(out.returncode, 0, out.stdout[-600:])

    def test_the_sections_that_mount_a_part_play_and_clean_up(self):
        pages = [p for p in sorted((SKILL / "assets" / "kit" / "sections").glob("*.html")) if "data-ff=" in p.read_text(encoding="utf-8")]
        with ThreadPoolExecutor(3) as pool:      # each in a browser of its own
            runs = {p.stem: pool.submit(self.play, f"sections/{p.name}") for p in pages}
        for name, done in runs.items():
            with self.subTest(name):
                done.result()

    def test_the_held_scenes_play_and_clean_up(self):
        self.play("gallery-held.html")

    def test_the_grounds_play_and_clean_up(self):
        self.play("gallery-grounds.html")

    def test_what_the_hand_moves_plays_and_cleans_up(self):
        self.play("gallery-hand.html")

    def test_a_machine_with_slow_frames_still_gets_its_photograph(self):
        """GSAP counts a frame of half a second as 33 ms, so the plates played for most of a minute over a photograph that was not there yet."""
        script = Path(self.dir, "slow.mjs")
        script.write_text(SLOW)
        out = run([NODE, str(script), str(SCRIPTS / "browser.mjs"), str(SKILL / "assets" / "kit")], env=self.env_pw(), timeout=90)
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        r = json.loads(out.stdout.strip().splitlines()[-1])
        self.assertTrue(r["printed"], "the photograph never stood")
        self.assertEqual([r["opacity"], r["plates"]], ["1", 0])

    def test_the_surfaces_play_and_clean_up(self):
        self.play("gallery-surfaces.html")

    def test_telegram_type_gives_the_gist_before_the_sentence(self):
        script = Path(self.dir, "telegram.mjs")
        script.write_text(TELEGRAM)
        out = run([NODE, str(script), str(SCRIPTS / "browser.mjs"), str(SKILL / "assets" / "kit" / "gallery-scenes.html")], env=self.env_pw(), timeout=90)
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        r = json.loads(out.stdout.strip().splitlines()[-1])
        self.assertEqual(r["before"], {"keys": 0, "rest": 0}, "nothing shows before its entrance, so nothing blinks out")
        self.assertEqual(r["gist"], {"keys": 1, "rest": 0}, "the key words stand alone: the rest would sit on top of them")
        self.assertEqual(r["text"], r["source"], "it settles on the page's own sentence")


SLOW = r"""
const [browserFile, kit] = process.argv.slice(2), { launch, serve } = await import('file://' + browserFile), site = await serve(kit), b = await launch('slow'), p = await b.newPage({ viewport: { width: 1000, height: 800 } });
await p.goto(site.origin + '/sections/three-distances.html', { waitUntil: 'load' });
await p.evaluate(() => { const tick = () => { const t = performance.now(); while (performance.now() - t < 520); requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
const r = await p.evaluate(async () => { const { scope } = await import('/ff-kit.js'), f = document.createElement('figure'); f.dataset.ff = 'plate-register'; f.style.cssText = 'width:600px;margin:0'; f.innerHTML = '<img src="/placeholders/above.svg" alt="" width="600" height="400" style="width:100%">'; document.querySelector('main').prepend(f); scrollTo(0, 0);
  const t0 = performance.now(); await scope(f.parentNode); while (!f.dataset.ffPrinted && performance.now() - t0 < 20000) await new Promise((r) => setTimeout(r, 200));
  return { printed: f.dataset.ffPrinted || null, opacity: getComputedStyle(f.querySelector('img')).opacity, plates: f.querySelectorAll('.ff-plates').length }; });
console.log(JSON.stringify(r)); await b.close(); await site.close(); process.exit(0);
"""


DRIVE = r"""
import path from 'node:path';
const [browserMjs, page0] = process.argv.slice(2);
const { serve, tryLaunch, sleep } = await import(path.resolve(browserMjs));
const srv = await serve(page0);
const { browser } = await tryLaunch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(srv.url, { waitUntil: 'load' });
await page.waitForFunction(() => document.documentElement.classList.contains('ff-ready'), null, { timeout: 30000 });
const top = (sel) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().top + scrollY, sel);
const r = { errors };
let y = await top('[data-ff="scrub-type"]');
await page.evaluate((y) => scrollTo(0, y - 900 * 0.55), y); await sleep(900);
r.scrub = await page.evaluate(() => { const w = [...document.querySelectorAll('[data-ff="scrub-type"] div, [data-ff="scrub-type"] span')]; return { first: getComputedStyle(w[0]).color, last: getComputedStyle(w.at(-1)).color }; });
y = await top('[data-ff="scramble-text"]');
await page.evaluate((y) => scrollTo(0, y - 300), y); await sleep(2500);
r.scramble = await page.evaluate(() => document.querySelector('[data-ff="scramble-text"] .ff-scramble')?.textContent);
r.scrambleText = await page.evaluate(() => document.querySelector('[data-ff="scramble-text"] .ff-sr')?.textContent);
y = await top('[data-ff="observer-slides"]');
await page.evaluate((y) => scrollTo(0, y + 5), y); await sleep(700);
const cur = () => page.evaluate(() => [...document.querySelectorAll('[data-ff="observer-slides"] [data-ff-slide]')].findIndex((s) => s.getAttribute('aria-current') === 'true'));
// Wait for that much played animation, not for the clock: without a GPU the first paint of a new drawing can hold the frames for over a second, and GSAP counts such a gap as one frame.
const played = (ms) => page.evaluate((ms) => new Promise((done) => { let left = ms, last = 0; const step = (t) => { if (last) left -= Math.min(t - last, 34); last = t; left > 0 ? requestAnimationFrame(step) : done(); }; requestAnimationFrame(step); }), ms);
r.slides = [await cur()];
await page.mouse.move(700, 450);
await page.mouse.wheel(0, 120); await played(1600); r.slides.push(await cur());
await page.keyboard.press('ArrowDown'); await played(1600); r.slides.push(await cur());
y = await top('[data-ff="shared-detail"]');
await page.evaluate((y) => scrollTo(0, y - 100), y); await sleep(600);
await page.click('[data-ff="shared-detail"] [data-ff-detail-item]'); await played(1200);
r.detailOpen = await page.evaluate(() => ({ open: document.querySelector('.ff-detail').open, focus: document.activeElement.className }));
await page.keyboard.press('Escape'); await played(1200);
r.detailClosed = await page.evaluate(() => ({ open: document.querySelector('.ff-detail').open, focus: document.activeElement.tagName + ' ' + (document.activeElement.getAttribute('href') || '') }));
y = await top('[data-ff="compare"]');
await page.evaluate((y) => scrollTo(0, y - 150), y); await sleep(2200);
r.compareStart = await page.evaluate(() => document.querySelector('[data-ff="compare"]').style.getPropertyValue('--ff-cut'));
await page.focus('.ff-compare-range'); for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowLeft');
r.compareKeys = await page.evaluate(() => document.querySelector('[data-ff="compare"]').style.getPropertyValue('--ff-cut'));
const box = await page.evaluate(() => { const b = document.querySelector('.ff-compare-stage').getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
await page.mouse.move(box.x + box.w * 0.5, box.y + box.h / 2); await page.mouse.down(); await page.mouse.move(box.x + box.w * 0.8, box.y + box.h / 2, { steps: 6 }); await page.mouse.up();
r.compareDrag = await page.evaluate(() => document.querySelector('[data-ff="compare"]').style.getPropertyValue('--ff-cut'));
y = await top('[data-ff="drag-strip"]');
await page.evaluate((y) => scrollTo(0, y - 100), y); await sleep(500);
const tb = await page.evaluate(() => { const b = document.querySelector('[data-ff="drag-strip"] [data-ff-track]').getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
await page.mouse.move(tb.x + tb.w * 0.7, tb.y + tb.h / 2); await page.mouse.down();
for (let i = 1; i <= 8; i++) { await page.mouse.move(tb.x + tb.w * 0.7 - i * 60, tb.y + tb.h / 2); await sleep(12); }
await page.mouse.up(); await sleep(1800);
r.strip = await page.evaluate(() => { const t = document.querySelector('[data-ff="drag-strip"] [data-ff-track]'); const p = parseFloat(getComputedStyle(t).paddingLeft) || 0; return { left: Math.round(t.scrollLeft), stops: [...t.children].map((c) => c.offsetLeft - p), max: t.scrollWidth - t.clientWidth, hash: location.hash }; });
console.log(JSON.stringify(r));
await browser.close(); if (srv.close) srv.close();
process.exit(0);
"""

# The timeline is driven by hand (GSAP's own clock), so a busy machine cannot move the moment that is read.
TELEGRAM = r"""
import path from 'node:path';
const [browserMjs, page0] = process.argv.slice(2);
const { serve, tryLaunch, sleep } = await import(path.resolve(browserMjs));
const srv = await serve(page0);
const { browser } = await tryLaunch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(srv.url, { waitUntil: 'load' });
const r = { source: await page.evaluate(() => fetch(location.href).then((x) => x.text()).then((t) => new DOMParser().parseFromString(t, 'text/html').querySelector('[data-ff="telegram-type"]').textContent)) };
await page.waitForFunction(() => document.documentElement.classList.contains('ff-ready'), null, { timeout: 30000 });
const shown = () => page.evaluate(() => {
  const e = document.querySelector('[data-ff="telegram-type"]'), most = (s) => Math.max(...[...e.querySelectorAll(s)].map((n) => Number(getComputedStyle(n).opacity)));
  return { keys: most('[data-ff-key]'), rest: most('.ff-rest') };
});
r.before = await shown();
await page.evaluate(() => { const e = document.querySelector('[data-ff="telegram-type"]'); scrollTo(0, scrollY + e.getBoundingClientRect().top - 400); });
// The first moment every key word is fully there.
await page.waitForFunction(() => {
  const ks = [...document.querySelectorAll('[data-ff="telegram-type"] [data-ff-key]')];
  if (!ks.every((k) => Number(getComputedStyle(k).opacity) === 1)) return false;
  gsap.globalTimeline.pause(); return true;
}, null, { timeout: 30000, polling: 'raf' });
r.gist = await shown();
// GSAP counts a frame of more than half a second as 33 ms, so on a busy machine the rest would take minutes. From here on it keeps real time.
await page.evaluate(() => { gsap.ticker.lagSmoothing(0); gsap.globalTimeline.resume(); });   // braces: a returned timeline would be serialised whole
await page.waitForFunction(() => !document.querySelector('[data-ff="telegram-type"] .ff-rest'), null, { timeout: 8000 });
r.text = await page.evaluate(() => document.querySelector('[data-ff="telegram-type"]').textContent);
console.log(JSON.stringify(r));
await browser.close(); if (srv.close) srv.close();
process.exit(0);
"""


if __name__ == "__main__":
    unittest.main()
