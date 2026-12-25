# SPDX-License-Identifier: MIT
"""Tests for the execution engine added in 0.5.0: the activation hook, start.mjs,
the type and palette libraries, the kit, the evidence log, the finish gate and
the rendered detectors for the execution defaults (one fade-up for everything,
the default typefaces, the default palettes).

The browser-free tests run anywhere with Node. The rendered ones need
Playwright: set FF_PLAYWRIGHT_DIR (see docs/development/testing.md); without it
they are reported as skipped, never as passed.
"""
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
PAGES = Path(ROOT, "tests", "fixtures", "pages")
PW = playwright_dir()
needs_browser = unittest.skipUnless(PW, "set FF_PLAYWRIGHT_DIR to a Playwright install to run the rendered tests")


def load(p):
    return json.loads(Path(p).read_text(encoding="utf-8"))


def node(script, *args, cwd=None, env=None, stdin=None):
    full = {**os.environ, "FF_HISTORY": os.path.join(tempfile.gettempdir(), "ff-test-history-none.json"), **(env or {})}
    return run([NODE, str(SCRIPTS / script), *map(str, args)], cwd=cwd, env=full, input=stdin)


class Temp(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp(prefix="ff-engine-")
        self.history = os.path.join(self.dir, "history.json")
        self.env = {"FF_HISTORY": self.history}

    def tearDown(self):
        shutil.rmtree(self.dir, ignore_errors=True)


# ---------------------------------------------------------------- activation

ACTIVATES = [
    ("A pricing section for a scheduling tool", "section", "M"),
    ("Contact section for a blacksmith with opening hours", "section", "M"),
    ("Design a case study section for an architecture studio", "section", "M"),
    ("Make me a portfolio website.", "site", "L"),
    ("Make me a portfolio site", "site", "L"),
    ("build a website for my bakery", "site", "L"),
    ("I need a landing page for my app", "site", "L"),
    ("Can you design a homepage for our studio?", "site", "L"),
    ("Create a visually exceptional editorial website for an architecture publication.", "site", "L"),
    ("Build a full website with several pages for my architecture practice", "site", "XL"),
    ("Make this page look better", "redesign", "L"),
    ("This looks too generic and AI-made, fix it", "redesign", "L"),
    ("Redesign our pricing page", "section", "M"),
    ("Make the navigation menu nicer", "section", "M"),
    ("Add a GSAP scroll animation to the hero", "motion", "M"),
    ("Add page transitions", "motion", "M"),
    ("Build a WebGL hero with a shader background", "motion", "M"),
    ("Review the design of my landing page", "review", "review"),
    ("Critique this website's accessibility", "review", "review"),
    # The examples the 0.5.0 brief gave, word for word.
    ("Make me a portfolio site.", "site", "L"),
    ("Build a creative studio website.", "site", "L"),
    ("Create an interactive landing page.", "site", "L"),
    ("Design a premium website.", "site", "L"),
    ("Redesign this page.", "redesign", "L"),
    ("Improve the design.", "redesign", "L"),
    ("Make this website less generic.", "redesign", "L"),
    ("Build an experimental hero.", "section", "M"),
    ("Add an advanced scroll experience.", "motion", "M"),
    # A brief with no verb, and one that rules motion out, is still a site.
    ("Landing page for a SaaS analytics product", "site", "L"),
    ("Website for a neighbourhood restaurant", "site", "L"),
    ("A portfolio for a motion designer", "site", "L"),
    ("Portfolio site with no WebGL and no images, it has to be fast", "site", "L"),
    ("A website without animations for a law firm", "site", "L"),
    ("Homepage for an AI agency, bold and experimental, with WebGL and scroll storytelling", "site", "L"),
    ("Our homepage looks dated and is slow, redesign it", "redesign", "L"),
    # "An … experience" is a page when the word before it says so.
    ("Create an experimental editorial experience.", "site", "L"),
    ("Build an image-heavy editorial experience.", "site", "L"),
    ("Create an immersive experience for a museum, with WebGL", "site", "L"),
]
STAYS_SILENT = [
    "Fix the bug in the login API",
    "Write a Python script that parses CSV files",
    "How do I configure nginx?",
    "Add a unit test for the payment service",
    "What is a website?",
    "Update the README with installation steps",
    "Explain how React hooks work",
    "Refactor the database layer",
    "Make the build faster",
    "Make the form validation better",
    "Fix the type error on the pricing page",
    "/help",
    # The negative controls the 0.5.0 brief gave.
    "Fix this TypeScript error.",
    "Explain CSS Grid.",
    "Optimize this SQL query.",
    "Explain an existing function.",
    # Broken, slow or down is engineering; writing about design is writing.
    "The website is down, check the server logs",
    "Our homepage is slow to load",
    "Website for my bakery is broken after the deploy",
    "Write a blog post about motion design",
    "A website is a collection of pages",
    "Add a loading spinner to the submit button",
    "Improve the developer experience of our CLI",
    "An about section for the README",
    "Write a features section of the documentation",
    "The specs section of the config parser throws",
    "Create an interactive prompt for the setup script",
]


@require(NODE, "node")
class Activation(unittest.TestCase):
    """A one-line design request is recognised before the first file is written; other work is left alone."""

    def test_design_requests_are_recognised_with_their_scope(self):
        for prompt, kind, scope in ACTIVATES:
            out = node("activate.mjs", prompt, "--json")
            self.assertEqual(out.returncode, 0, out.stderr)
            got = json.loads(out.stdout)
            self.assertEqual((got["kind"], got["scope"]), (kind, scope), prompt)

    def test_other_work_is_not_claimed(self):
        for prompt in STAYS_SILENT:
            got = json.loads(node("activate.mjs", prompt, "--json").stdout)
            self.assertEqual(got["kind"], "none", prompt)

    def test_hook_adds_the_instruction_and_names_the_way_out(self):
        out = node("activate.mjs", "--hook", stdin=json.dumps({"prompt": "Make me a portfolio site.", "session_id": "s"}))
        self.assertEqual(out.returncode, 0)
        ctx = json.loads(out.stdout)["hookSpecificOutput"]
        self.assertEqual(ctx["hookEventName"], "UserPromptSubmit")
        text = ctx["additionalContext"]
        for needed in ("Skill tool", "start.mjs", "gate", "another design skill"):
            self.assertIn(needed, text)

    def test_hook_is_silent_for_other_work_bad_input_and_when_turned_off(self):
        for stdin, env in ((json.dumps({"prompt": "Fix the login API"}), {}), ("not json", {}),
                           (json.dumps({"prompt": "Make me a portfolio site."}), {"FF_ACTIVATE": "off"})):
            out = node("activate.mjs", "--hook", stdin=stdin, env=env)
            self.assertEqual(out.returncode, 0)
            self.assertEqual(out.stdout, "", stdin)

    def test_importing_the_classifier_runs_no_command_line(self):
        # start.mjs imports classify(); a --help meant for start.mjs must not print activate.mjs's help.
        out = node("start.mjs", "--help")
        self.assertIn("Start a design job", out.stdout)
        self.assertNotIn("Activation:", out.stdout)

    def test_the_plugin_hooks_point_at_real_scripts(self):
        hooks = load(Path(ROOT, "hooks", "hooks.json"))["hooks"]
        self.assertEqual(set(hooks), {"UserPromptSubmit", "Stop"})
        for event in hooks.values():
            for h in event[0]["hooks"]:
                m = re.search(r"\$\{CLAUDE_PLUGIN_ROOT\}/(\S+?\.mjs)\"? --hook", h["command"])
                self.assertTrue(m, h["command"])
                self.assertTrue(Path(ROOT, m.group(1)).is_file(), m.group(1))
                self.assertLessEqual(h["timeout"], 120)


# ---------------------------------------------------------------- libraries

@require(NODE, "node")
class Libraries(unittest.TestCase):
    def test_every_pairing_names_faces_the_library_has(self):
        t = load(SCRIPTS / "type.json")
        regs = {"quiet", "composed", "expressive", "radical"}
        sites = set(load(SCRIPTS / "catalog.json")["sites"])
        for p in t["pairs"]:
            for role in ("display", "text", "mono"):
                if p.get(role):
                    self.assertIn(p[role], t["faces"], f"{p['id']}.{role}")
            self.assertLessEqual(set(p["registers"]), regs, p["id"])
            self.assertLessEqual(set(p["sites"]), sites, p["id"])
            self.assertTrue(p["use"].strip(), p["id"])
        for name, f in t["faces"].items():
            self.assertIn(f["src"], ("google", "fontshare"), name)
            if f["src"] == "fontshare":
                self.assertTrue(f.get("slug"), name)
        # The generated-page defaults are in the library, marked, so they can be named and dealt last.
        for face in ("Inter", "Instrument Serif", "Space Grotesk"):
            self.assertTrue(t["faces"][face].get("common"), face)

    def test_every_dealt_palette_passes_contrast(self):
        # A button label on the accent is text too: 4.5:1, like every other pair.
        ids = re.findall(r"^\s*([a-z-]+)\s", node("palette.mjs", "strategies").stdout, re.M)
        self.assertGreaterEqual(len(ids), 5)
        for sid in ids:
            for seed in "abcdefgh":
                out = node("palette.mjs", "--strategy", sid, "--seed", seed, "--json")
                self.assertEqual(out.returncode, 0, out.stderr)
                p = json.loads(out.stdout)
                c = p["contrast"]
                self.assertGreaterEqual(c["ink/ground"], 7, (sid, seed))
                self.assertGreaterEqual(c["muted/ground"], 4.5, (sid, seed))
                self.assertGreaterEqual(c["accent-text/ground"], 4.5, (sid, seed))
                self.assertGreaterEqual(c["on-accent/accent"], 4.5, (sid, seed))
                for v in p["tokens"].values():
                    self.assertRegex(v, r"^#[0-9a-f]{6}$")
                self.assertEqual(p["fails"], [], (sid, seed))


# ---------------------------------------------------------------- the kit

@require(NODE, "node")
class Kit(Temp):
    def test_the_catalogue_matches_the_files(self):
        k = load(SCRIPTS / "catalog.json")
        parts = [e for e in k["entries"] if e["kind"] in ("moment", "surface")]
        ids = [p["id"] for p in parts]
        self.assertEqual(len(ids), len(set(ids)))
        surfaces = {p["id"] for p in parts if p["kind"] == "surface"}
        loader = (KIT / "ff-kit.js").read_text(encoding="utf-8")
        routed = set(re.findall(r"'([^']+)'", re.search(r"const SURFACES = new Set\(\[([^\]]+)\]\)", loader).group(1)))
        self.assertEqual(routed, surfaces, "ff-kit.js routes surfaces by a list that must match catalog.json")
        for p in parts:
            f = KIT / ("surfaces" if p["kind"] == "surface" else "moments") / f"{p['id']}.js"
            self.assertTrue(f.is_file(), f)
            src = f.read_text(encoding="utf-8")
            self.assertIn("export const meta", src, p["id"])
            self.assertRegex(src, r"export default (?:async )?function mount", p["id"])
            for helper, made in (("stage", "hold(el, lib"), ("ground", "return ground(el, o, lib")):      # the shared stage and grounds clean up for the parts on them
                if f"from './{helper}.js'" in src and made in src:
                    src = (f.parent / f"{helper}.js").read_text(encoding="utf-8")
            self.assertRegex(src, r"destroy(?:\(\)|\s*:)", f"{p['id']} must return a destroy")
            self.assertLessEqual(set(p["fits"]), set(k["sites"]), p["id"])
            self.assertLessEqual(set(p["registers"]), set(k["registers"]), p["id"])
            for other in p.get("avoidWith", []):
                self.assertIn(other, ids, f"{p['id']} avoids an unknown part {other}")
            for field in ("job", "needs", "reduced", "narrow", "markup"):
                self.assertTrue(p[field].strip(), f"{p['id']}.{field}")
            self.assertIn(f'data-ff="{p["id"]}"', p["markup"], p["id"])
        pages = "".join(g.read_text(encoding="utf-8") for g in sorted(KIT.glob("gallery*.html")) + sorted((KIT / "sections").glob("*.html")))
        self.assertEqual(set(re.findall(r'data-ff="([a-z-]+)"', pages)), set(ids), "a gallery or a section mounts every part, and kit.mjs check runs them")

    def test_add_copies_the_parts_and_a_bundle_that_parses(self):
        ids = [e["id"] for e in load(SCRIPTS / "catalog.json")["entries"] if e["kind"] in ("moment", "surface")]
        out = node("kit.mjs", "add", *ids, "--to", os.path.join(self.dir, "ff-kit"), cwd=self.dir)
        self.assertEqual(out.returncode, 0, out.stderr)
        bundle = Path(self.dir, "ff-kit", "ff-kit.bundle.js")
        self.assertTrue(bundle.is_file())
        check = run([NODE, "--check", str(bundle)])
        self.assertEqual(check.returncode, 0, check.stderr)
        text = bundle.read_text(encoding="utf-8")
        for i in ids:
            self.assertIn(f'__ffParts["{i}"]', text)
        self.assertNotRegex(text, r"^import ", "a classic script cannot import")
        self.assertIn("ff-kit.bundle.js", out.stdout, "add says how to load it from disk")

    def test_add_takes_a_list_however_the_shell_passes_it(self):
        out = node("kit.mjs", "add", "lines-mask clip-reveal,compare", "compare", "--to", os.path.join(self.dir, "ff-kit"), cwd=self.dir)
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertEqual({p.stem for p in Path(self.dir, "ff-kit", "moments").glob("*.js")}, {"lines-mask", "clip-reveal", "compare"})

    def test_show_recommends_the_script_that_works_from_disk(self):
        out = node("kit.mjs", "show", "menu-overlay")
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertIn("ff-kit.bundle.js", out.stdout)
        self.assertIn("data-ff-menu-toggle", out.stdout)


@require(NODE, "node")
class Assets(unittest.TestCase):
    def test_what_assets_writes_passes_what_the_audit_checks(self):
        # Both read the one limit in limits.mjs, so a job that changes it changes it for the two of them.
        writes, allows = ((SCRIPTS / f).read_text(encoding="utf-8") for f in ("assets.mjs", "audit_page.mjs"))
        self.assertRegex(writes, r"MAX_IMAGE_KB = \{ \.\.\.NORMAL, \.\.\.limitsFor\(\) \}\['image-kb'\] - \d+;")
        self.assertIn("imageKb: LIMIT['image-kb']", allows)
        self.assertIn("LIMIT = { ...NORMAL, ...SET }", allows)

    def test_a_source_that_refuses_is_not_blamed_on_the_words(self):
        with tempfile.TemporaryDirectory() as d:
            for status, says, not_says in ((429, "wait a minute", "plainer words"), (200, "plainer words", "wait a minute")):
                stub = Path(d, f"stub{status}.mjs")
                stub.write_text("globalThis.setTimeout = ((f) => (g, ms, ...a) => f(g, Math.min(ms, 1), ...a))(globalThis.setTimeout);\n"
                                f"globalThis.fetch = async () => new Response('{{}}', {{ status: {status} }});\n", encoding="utf-8")
                out = run([NODE, "--import", stub.as_uri(), str(SCRIPTS / "assets.mjs"), "search", "wood end grain"], cwd=d, env=dict(os.environ))
                self.assertEqual(out.returncode, 1, out.stdout + out.stderr)
                self.assertIn(says, out.stdout)
                self.assertNotIn(not_says, out.stdout)


    def test_a_limit_for_the_day_is_named_and_not_asked_again(self):
        fast = "globalThis.setTimeout = ((f) => (g, ms, ...a) => f(g, Math.min(ms, 1), ...a))(globalThis.setTimeout);\nconst asked = {}; process.on('exit', () => console.error(JSON.stringify(asked)));\n"
        page = "{ pageid: i, title: `File:Stair ${i}.jpg`, imageinfo: [{ mime: 'image/jpeg', width: 2000 + i, height: 1500, descriptionurl: 'https://commons.wikimedia.org/x', thumburl: 'https://commons.wikimedia.org/t', extmetadata: { LicenseShortName: { value: 'CC0' } } }] }"
        with tempfile.TemporaryDirectory() as d:
            def search(name, commons):
                stub = Path(d, f"{name}.mjs")
                stub.write_text(fast + "globalThis.fetch = async (u) => { const h = new URL(u).host; asked[h] = (asked[h] || 0) + 1;\n"
                                "  if (h === 'api.openverse.org') return new Response('{}', { status: 429, headers: { 'retry-after': '84437' } });\n"
                                f"  return new Response(JSON.stringify({{ query: {{ pages: {commons} }} }}), {{ status: 200 }}); }};\n", encoding="utf-8")
                out = run([NODE, "--import", stub.as_uri(), str(SCRIPTS / "assets.mjs"), "search", "stair", "--count", "4"], cwd=d, env={**os.environ, "FF_CHROMIUM_PATH": "/nowhere"})
                return out, json.loads(out.stderr.strip().splitlines()[-1])
            out, asked = search("none", "{}")
            self.assertEqual((out.returncode, asked["api.openverse.org"]), (1, 1), "one refusal that lasts for hours is enough")
            self.assertIn("free again in 23 hours", out.stdout)
            self.assertIn("The page does not have to wait", out.stdout)
            out, asked = search("some", f"Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => [i, {page}]))")
            self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
            self.assertNotIn("api.openverse.org", asked, "Commons had enough, so none of the day's searches is spent")


# ---------------------------------------------------------------- evidence written by several tools at once

@require(NODE, "node")
class Together(Temp):
    def test_tools_that_finish_together_all_leave_their_line(self):
        Path(self.dir, ".ff").mkdir(exist_ok=True)
        code = f"import {{ record }} from '{(SCRIPTS / 'evidence.mjs').as_uri()}'; record('film', {{ n: process.argv[1] }});"
        runs = [subprocess.Popen([NODE, "--input-type=module", "-e", code, str(i)], cwd=self.dir) for i in range(10)]
        for r in runs:
            r.wait()
        self.assertEqual(sorted(int(r["n"]) for r in load(Path(self.dir, ".ff", "evidence.json"))["runs"] if r["tool"] == "film"), list(range(10)))
        self.assertEqual([p.name for p in Path(self.dir, ".ff").glob("evidence.json.*")], [], "no lock and no half-written file is left")


# ---------------------------------------------------------------- start.mjs

@require(NODE, "node")
class Start(Temp):
    PROMPTS = [
        ("Make me a portfolio website.", "portfolio", "expressive"),
        ("Create a portfolio for a creative developer working with experimental web experiences, interactive typography, and WebGL.", "portfolio", "radical"),
        ("Build a website for a multidisciplinary digital design studio.", "studio", "expressive"),
        ("Build a distinctive website for a developer-focused SaaS product.", "saas", "expressive"),
        ("Create a visually exceptional editorial website for an architecture publication.", "editorial", "expressive"),
        ("A calm, simple site for a dental clinic", "service", "quiet"),
    ]

    def start(self, brief, *extra, cwd=None):
        """A dealt job: the path of a section, and the fallback of a site whose ideas did not hold (test_concept.py has the other)."""
        return node("start.mjs", brief, "--deal", "--seed", "test-seed", "--history", self.history, *extra, cwd=cwd or self.dir, env=self.env)

    def test_the_brief_sets_site_type_and_register(self):
        for brief, site, register in self.PROMPTS:
            d = tempfile.mkdtemp(dir=self.dir)
            out = self.start(brief, "--json", cwd=d)
            self.assertEqual(out.returncode, 0, out.stderr)
            plan = json.loads(out.stdout)
            self.assertEqual((plan["site"], plan["register"]), (site, register), brief)

    def test_a_place_that_treats_people_is_a_service_and_a_design_practice_is_a_studio(self):
        """"Practice", "surgery" and "studio" each name two trades. One process reads them all."""
        want = {
            "service": ["A website for our dental practice", "Design a website for our dental practice with a calm, modern design",
                        "Orthodontist in Leeds needs a new site", "A site for an orthodontic practice", "Elm Road Surgery, a GP surgery",
                        "Landing page for a veterinary surgery in Leith", "Website for a skin clinic", "We run two clinics for children",
                        "Smile Dental Studio needs a website", "Design a site for our practice", "Our practice has four doctors",
                        "A physiotherapist's website", "A website for our local vet", "An architect designed our dental practice"],
            "studio": ["Build a website for my architecture practice", "Website for a multidisciplinary design practice",
                       "Our practice makes furniture and interiors", "A design studio for dental brands", "An agency for private clinics",
                       "A two-person practice for graphic design", "A yoga studio"],
            "portfolio": ["Portfolio for a medical illustrator", "Make me a portfolio website"],
            "saas": ["A booking platform for dental clinics", "Software for orthodontists"],
            "commerce": ["An online store for dental supplies"],
            "editorial": ["A blog about heart surgery", "A magazine about good practice in teaching"],
        }
        not_service = ["A page about best practices for passwords", "An AI website builder", "A practice app for pianists",
                       "A watch brand whose clients book an appointment"]
        code = """
import { siteFor } from %s;
let s = ''; for await (const c of process.stdin) s += c;
console.log(JSON.stringify(JSON.parse(s).map((b) => siteFor(b).site)));""" % json.dumps((SCRIPTS / "force.mjs").as_uri())
        flat = [(b, site) for site, briefs in want.items() for b in briefs] + [(b, None) for b in not_service]
        out = run([NODE, "--input-type=module", "-e", code], input=json.dumps([b for b, _ in flat]))
        self.assertEqual(out.returncode, 0, out.stderr)
        for (brief, site), got in zip(flat, json.loads(out.stdout), strict=True):
            with self.subTest(brief=brief):
                self.assertEqual(got, site) if site else self.assertNotEqual(got, "service")

    def test_a_bar_on_a_screen_is_not_a_bar_with_stools(self):
        briefs = {"A site for a cocktail bar": True, "Website for our wine bar and kitchen": True, "The Salt Bar, Leith": True, "A bar in Porto": True,
                  "A search bar component": False, "A progress bar for our checkout": False, "An app page with a bar chart": False,
                  "A sticky navigation bar for a developer tool": False, "A page that explains bar-code scanning": False}
        code = """
import { siteFor } from %s;
let s = ''; for await (const c of process.stdin) s += c;
console.log(JSON.stringify(JSON.parse(s).map((b) => siteFor(b).site)));""" % json.dumps((SCRIPTS / "force.mjs").as_uri())
        out = run([NODE, "--input-type=module", "-e", code], input=json.dumps(list(briefs)))
        self.assertEqual(out.returncode, 0, out.stderr)
        for (brief, place), got in zip(briefs.items(), json.loads(out.stdout), strict=True):
            with self.subTest(brief=brief):
                self.assertEqual(got == "place", place, got)

    def test_a_small_service_that_asks_for_nothing_fancy_is_quiet(self):
        briefs = {
            "Harbour Road Physiotherapy is two treatment rooms above the chemist. People come to our site to book an appointment, check what it costs, and find us. Please keep it simple and clear, nothing fancy.": ("service", "quiet"),
            "A website for our dental practice": ("service", "composed"),
            "Landing page for a veterinary surgery in Leith": ("service", "composed"),
            "A site for a brand of hand cream": ("brand", "expressive"),
        }
        for brief, want in briefs.items():
            with self.subTest(brief=brief):
                out = self.start(brief, "--json", cwd=tempfile.mkdtemp(dir=self.dir))
                self.assertEqual(out.returncode, 0, out.stderr)
                plan = json.loads(out.stdout)
                self.assertEqual((plan["site"], plan["register"]), want)

    def test_a_casual_brief_gets_three_different_concrete_frames(self):
        out = self.start("Make me a portfolio website.")
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertIn("The twin to beat", out.stdout)
        plan = load(Path(self.dir, ".ff", "plan.json"))
        frames = plan["frames"]
        self.assertEqual(len(frames), 3)
        self.assertEqual(len({f["type"]["pair"] for f in frames}), 3, "each frame its own typefaces")
        self.assertEqual(len({f["palette"]["strategy"] for f in frames}), 3, "each frame its own colour strategy")
        self.assertEqual(len({f["structure"]["id"] for f in frames}), 3, "each frame its own structure")
        leads = [f["kit"]["moments"][0]["id"] for f in frames if f["kit"]["moments"]]
        self.assertEqual(len(leads), len(set(leads)), "each frame leads with a different moment")
        common = {n for n, f in load(SCRIPTS / "type.json")["faces"].items() if f.get("common")}
        for f in frames:
            self.assertNotIn(f["type"]["display"], common, "a default face is dealt only when nothing else fits")
            self.assertTrue(f["type"]["links"][0].startswith("https://"))
            if f["medium"]["id"] not in ("photo", "object", "footage"):
                image_surfaces = [s["id"] for s in f["kit"]["surfaces"] if s["id"] in ("image-dissolve", "image-displace", "dither")]
                self.assertEqual(image_surfaces, [], f"frame {f['label']} leads with {f['medium']['id']} and was dealt an image surface")
        self.assertTrue(plan["sample"], "nothing real supplied: the plan says the content is sample")

    def test_sketches_carry_their_own_kit_and_render_from_disk(self):
        self.start("Make me a portfolio website.")
        ff = Path(self.dir, ".ff")
        self.assertTrue((ff / "kit" / "ff-kit.bundle.js").is_file())
        for label in "ABC":
            html = (ff / "sketches" / f"frame-{label}.html").read_text(encoding="utf-8")
            self.assertIn('<script src="../kit/ff-kit.bundle.js" defer></script>', html)
            self.assertNotIn('type="module"', html, "Chrome refuses module scripts on file://")
            self.assertIn("--ff-ground:", html)
            self.assertRegex(html, r"https://(?:fonts\.googleapis\.com|api\.fontshare\.com)/")
        self.assertTrue(load(ff / "gate.json")["armed"])
        d = load(ff / "direction.json")
        self.assertEqual([f["label"] for f in d["frames"]], ["A", "B", "C"])
        self.assertTrue(d["twin"]["lines"])

    def test_every_direction_file_start_writes_is_one_the_check_can_read(self):
        """The twin of each site type is in the check's own words, and no field it asks for is missing from the file."""
        kinds = set(re.findall(r"(?:^  |, )'?([a-z-]+)'?: '", (SCRIPTS / "design_facts.mjs").read_text(encoding="utf-8")
                               .split("export const SECTION_KINDS = {")[1].split("};")[0], re.M))
        self.assertIn("card-row", kinds)
        for name, site in load(SCRIPTS / "sites.json")["sites"].items():
            self.assertLessEqual(set(site["twin"]["signature"]["sequence"]), kinds, f"{name}: an unreadable twin is never compared with the frames")
        template = json.loads(node("direction_check.mjs", "template").stdout)["frames"][0]
        self.start("Make me a portfolio website.")
        written = load(Path(self.dir, ".ff", "direction.json"))["frames"][0]
        self.assertEqual(set(template) - set(written), {"scroll", "sketch"}, "the optional fields only")
        self.assertEqual(set(written["extends"]), set(template["extends"]))

    def test_a_second_start_does_not_overwrite_the_plan(self):
        self.start("Make me a portfolio website.")
        again = self.start("Build a shop")
        self.assertEqual(again.returncode, 1)
        self.assertIn("--force", again.stderr)
        self.assertEqual(load(Path(self.dir, ".ff", "plan.json"))["site"], "portfolio")

    def test_choose_writes_tokens_and_remembers_the_choice(self):
        self.start("Make me a portfolio website.")
        out = node("start.mjs", "choose", "B", "--css", "css/ff-tokens.css", "--history", self.history, cwd=self.dir, env=self.env)
        self.assertEqual(out.returncode, 0, out.stderr)
        css = Path(self.dir, "css", "ff-tokens.css").read_text(encoding="utf-8")
        for token in ('<link rel="stylesheet" href="https://', "--ff-ground:", "--ff-accent:", "--font-display:", "--dur-move:", "prefers-reduced-motion"):
            self.assertIn(token, css)
        self.assertNotIn("@import", css, "an imported font is found late and delays the first text")
        plan = load(Path(self.dir, ".ff", "plan.json"))
        self.assertEqual(plan["chosen"]["label"], "B")
        self.assertTrue(plan["chosen"]["kit"])
        hist = load(self.history)
        self.assertTrue(hist["committed"], "the choice is recorded so the next project is dealt away from it")

    def test_history_moves_the_next_project_away_from_the_last(self):
        self.start("Make me a portfolio website.")
        node("start.mjs", "choose", "A", "--history", self.history, cwd=self.dir, env=self.env)
        first = load(Path(self.dir, ".ff", "plan.json"))["frames"][0]["type"]["display"]
        other = tempfile.mkdtemp(dir=self.dir)
        out = self.start("Make me a portfolio website.", "--json", cwd=other)
        faces = {f["type"]["display"] for f in json.loads(out.stdout)["frames"]}
        self.assertNotIn(first, faces, "the face committed last time is not dealt again straight away")


# ---------------------------------------------------------------- evidence and the gate

@require(NODE, "node")
class Gate(Temp):
    def hook(self, payload, env=None):
        out = node("gate.mjs", "--hook", stdin=json.dumps({"cwd": self.dir, "session_id": "s1", "stop_hook_active": False,
                                                           "last_assistant_message": "Built the page.", **payload}), env=env)
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout) if out.stdout.strip() else None

    def started(self):
        out = node("start.mjs", "Make me a portfolio website.", "--deal", "--seed", "g", "--history", self.history, cwd=self.dir, env=self.env)
        self.assertEqual(out.returncode, 0, out.stderr)

    def test_no_build_no_gate(self):
        self.assertIsNone(self.hook({}))
        self.assertEqual(node("gate.mjs", cwd=self.dir).returncode, 2)

    def test_an_unfinished_build_is_held_with_what_is_open(self):
        self.started()
        out = node("gate.mjs", "--json", cwd=self.dir)
        self.assertEqual(out.returncode, 1)
        r = json.loads(out.stdout)
        self.assertEqual(r["status"], "OPEN")
        for check in ("plan", "direction", "board", "audit", "jury"):
            self.assertIn(check, r["failing"])
        block = self.hook({})
        self.assertEqual(block["decision"], "block")
        self.assertIn("start.mjs choose", block["reason"])
        self.assertIn("--done", block["reason"], "the way out is always named")

    def test_the_gate_never_traps_a_session(self):
        self.started()
        self.assertEqual(self.hook({})["decision"], "block")
        # The same stop again, with nothing changed: let through, and the user is told it did not pass.
        released = self.hook({"stop_hook_active": True})
        self.assertNotIn("decision", released)
        self.assertIn("did not pass", released["systemMessage"])
        # A question to the user is a legitimate pause.
        self.assertIsNone(self.hook({"last_assistant_message": "Which of the three frames do you prefer?"}))
        # Another session in the same folder is not held by this one's gate.
        self.assertIsNone(self.hook({"session_id": "other"}))
        # Turned off.
        self.assertIsNone(self.hook({}, env={"FF_GATE": "off"}))

    def test_blocks_are_capped(self):
        self.started()
        decisions = []
        for i in range(12):
            Path(self.dir, f"page-{i}.html").write_text("<p>changed</p>")   # progress each time, so only the cap can release it
            r = self.hook({"stop_hook_active": i > 0})
            decisions.append((r or {}).get("decision"))
        self.assertEqual(decisions.count("block"), 8)
        self.assertIsNone(decisions[-1])

    def test_done_records_the_users_words_and_disarms(self):
        self.started()
        self.assertEqual(node("gate.mjs", "--done", cwd=self.dir).returncode, 2, "--done needs the user's words")
        out = node("gate.mjs", "--done", "the user said: leave it as it is", cwd=self.dir)
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertIn("Still open", out.stdout)
        self.assertFalse(load(Path(self.dir, ".ff", "gate.json"))["armed"])
        self.assertIsNone(self.hook({}))

    def test_an_idle_gate_disarms_itself(self):
        self.started()
        g = Path(self.dir, ".ff", "gate.json")
        state = load(g)
        state["since"] = "2020-01-01T00:00:00.000Z"
        g.write_text(json.dumps(state))
        self.assertIsNone(self.hook({}))
        self.assertFalse(load(g)["armed"])

    def test_evidence_older_than_the_page_does_not_count(self):
        self.started()
        ev = Path(self.dir, ".ff", "evidence.json")
        old = time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime(time.time() - 3600))
        ev.write_text(json.dumps({"version": 1, "runs": [{"tool": "audit page", "at": old, "pass": True, "blockers": [], "widths": ["1440x900"], "reduced": True}]}))
        Path(self.dir, "index.html").write_text("<!doctype html><title>x</title><p>now</p>")
        r = json.loads(node("gate.mjs", "--json", cwd=self.dir).stdout)
        audit = next(c for c in r["checks"] if c["id"] == "audit")
        self.assertFalse(audit["ok"])
        self.assertIn("earlier version", audit["text"])

    def test_evidence_is_written_only_inside_a_build(self):
        out = node("slop_scan.mjs", ".", cwd=self.dir)
        self.assertIn(out.returncode, (0, 1))
        self.assertFalse(Path(self.dir, ".ff").exists(), "a tool run outside a build leaves no trace")


@require(NODE, "node")
class JuryAgainstEvidence(Temp):
    """A juror may be stricter than what the tools recorded, never more lenient."""

    def test_a_claim_better_than_the_recorded_evidence_is_invalid(self):
        jury = load(Path(ROOT, "tests", "fixtures", "jury", "ship.json"))
        Path(self.dir, ".ff").mkdir()
        Path(self.dir, "jury.json").write_text(json.dumps(jury))
        ok = node("jury_score.mjs", "jury.json", cwd=self.dir)
        self.assertIn("JURY: SHIP", ok.stdout, ok.stdout + ok.stderr)
        now = time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime())
        Path(self.dir, ".ff", "evidence.json").write_text(json.dumps({"version": 1, "runs": [
            {"tool": "uniqueness", "at": now, "status": "PARTIAL"},
            {"tool": "audit page", "at": now, "pass": False, "blockers": ["focus lands on hidden elements"]}]}))
        bad = node("jury_score.mjs", "jury.json", cwd=self.dir)
        self.assertIn("JURY: INVALID", bad.stdout)
        self.assertIn("uniqueness", bad.stdout)
        self.assertIn("audit_page", bad.stdout)


# ---------------------------------------------------------------- the documented commands exist

@require(NODE, "node")
class DocumentedFlags(unittest.TestCase):
    """Every --flag the skill tells the agent to pass to a script is one that script accepts.

    In a 0.4.0 run the agent copied a flag the audit did not have, and lost the audit. The
    instructions and the tools are checked against each other instead.
    """

    def test_every_flag_in_the_instructions_is_in_its_tools_usage(self):
        texts = {"SKILL.md": (SKILL / "SKILL.md").read_text(encoding="utf-8")}
        for f in list((SKILL / "references").glob("*.md")) + list((SKILL / "assets").glob("*.md")):
            texts[f.name] = f.read_text(encoding="utf-8")
        for f in ("gate.mjs", "start.mjs"):
            texts[f] = (SCRIPTS / f).read_text(encoding="utf-8")
        usage, missing = {}, []
        call = re.compile(r"(?<![\w./-])([a-z_]+)\.mjs((?:[ \t]+(?:\"[^\"]*\"|<[^>]*>|\[[^\]]*\]|[^\s`|)'\";]+))*)")
        for name, text in texts.items():
            for m in call.finditer(text):
                tool = m.group(1)
                if not (SCRIPTS / f"{tool}.mjs").is_file():
                    continue
                if tool not in usage:
                    out = node(f"{tool}.mjs", "--help")
                    usage[tool] = out.stdout + out.stderr
                for flag in re.findall(r"(?<![\w-])(--[a-z][\w-]*)", m.group(2)):
                    if not re.search(r"(?<![\w-])" + re.escape(flag) + r"(?![\w-])", usage[tool]):
                        missing.append(f"{name}: {tool}.mjs {flag}")
        # start.mjs mentions kit.mjs check --plan in prose beside gate.mjs; that pair is the one known false match.
        missing = [m for m in missing if m != "start.mjs: gate.mjs --plan"]
        self.assertEqual(missing, [], "instructions name flags their tools do not accept")


# ---------------------------------------------------------------- the execution defaults, measured

@require(NODE, "node")
class Defaults(unittest.TestCase):
    def test_the_default_palettes_are_named_and_others_are_not(self):
        probe = ("import('./design_facts.mjs').then((m) => console.log(JSON.stringify(["
                 "m.defaultPalette({ text: ['rgb(28, 25, 23) ×20', 'rgb(194, 81, 46) ×3'], backgrounds: ['rgb(245, 240, 230) ×5'] }, null),"
                 "m.defaultPalette({ text: ['rgb(240, 240, 255) ×9', 'rgb(139, 92, 246) ×2'], backgrounds: ['rgb(10, 10, 15) ×4'] }, null),"
                 "m.defaultPalette({ text: ['rgb(11, 16, 8) ×9'], backgrounds: ['rgb(155, 200, 118) ×2'] }, null),"
                 "m.defaultPalette({ text: ['rgb(20, 20, 20) ×9', 'rgb(0, 120, 130) ×2'], backgrounds: ['rgb(245, 240, 230) ×5'] }, null),"
                 "m.defaultPalette({ text: ['rgb(240, 240, 240) ×9', 'rgb(190, 242, 100) ×2'], backgrounds: ['rgb(10, 10, 10) ×4'] }, null),"
                 "m.defaultPalette({ text: ['rgb(17, 17, 17) ×9', 'rgb(37, 99, 235) ×2'], backgrounds: ['rgb(255, 255, 255) ×4'] }, null),"
                 "m.defaultPalette({ text: ['rgb(17, 17, 17) ×9'], backgrounds: ['rgb(255, 255, 255) ×4'] }, null)])))")
        out = run([NODE, "--input-type=module", "-e", probe], cwd=str(SCRIPTS))
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertEqual(json.loads(out.stdout), ["cream ground with a terracotta accent", "near-black ground with a violet accent", None, None,
                                                  "near-black ground with a lime accent", "white ground with a saturated blue accent",
                                                  None])  # black on white alone is a choice, not the blue default

    def test_slop_scan_names_a_default_typeface(self):
        d = tempfile.mkdtemp(prefix="ff-type-")
        try:
            Path(d, "index.html").write_text('<!doctype html><html lang="en"><head><title>x</title>'
                                             '<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif&display=swap" rel="stylesheet">'
                                             '<style>h1{font-family:"Instrument Serif",serif}</style></head><body><main><h1>Hello</h1></main></body></html>')
            out = node("slop_scan.mjs", d, "--json")
            ids = [f["id"] for f in json.loads(out.stdout)["findings"]]
            self.assertIn("default-typefaces", ids)
        finally:
            shutil.rmtree(d, ignore_errors=True)


@needs_browser
class Rendered(Temp):
    def env_pw(self):
        return {**self.env, "FF_PLAYWRIGHT_DIR": PW}

    def test_one_fade_up_for_everything_is_measured_and_fails_uniqueness_when_loud(self):
        out = node("audit_page.mjs", PAGES / "fade-everywhere.html", "--out", self.dir, "--viewports", "1440x900", "--scroll-shots", "1", env=self.env_pw())
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertIn("[uniform-reveal]", out.stdout)
        report = load(Path(self.dir, "report.json"))
        rv = report["reveals"]
        self.assertGreaterEqual(rv["revealed"], 6)
        self.assertEqual(rv["dominant"], "fade-up")
        u = node("uniqueness.mjs", Path(self.dir, "report.json"), "--register", "expressive", "--no-history", "--json")
        motion = next(c for c in json.loads(u.stdout)["checks"] if c["id"] == "motion")
        self.assertEqual(motion["status"], "FAIL")
        quiet = node("uniqueness.mjs", Path(self.dir, "report.json"), "--register", "quiet", "--no-history", "--json")
        self.assertEqual(next(c for c in json.loads(quiet.stdout)["checks"] if c["id"] == "motion")["status"], "WARN")

    def test_the_new_navigation_parts_work_and_clean_up(self):
        ids = ["menu-overlay", "cursor", "page-transition"]
        site = Path(self.dir, "site")
        site.mkdir()
        self.assertEqual(node("kit.mjs", "add", *ids, "--to", site / "ff-kit", cwd=self.dir).returncode, 0)
        head = ("<meta charset='utf-8'><meta name='viewport' content='width=device-width, initial-scale=1'>"
                "<script>try{sessionStorage.getItem('ff-veil')&&document.documentElement.classList.add('ff-arrive')}catch(e){}</script>"
                "<link rel='stylesheet' href='ff-kit/ff-kit.css'><script src='ff-kit/ff-kit.bundle.js' defer></script>")
        nav = ("<nav data-ff='menu-overlay' aria-label='Main'><button type='button' data-ff-menu-toggle>Menu</button>"
               "<div data-ff-menu-panel><ul><li><a href='two.html' id='go'>Two</a></li><li><a href='#x'>Here</a></li></ul></div></nav>")
        Path(site, "index.html").write_text(f"<!doctype html><html lang='en'><head><title>One</title>{head}</head>"
                                            f"<body data-ff='page-transition'>{nav}<main data-ff='cursor'><h1 id='x'>One</h1><a href='two.html' id='plain'>Two</a></main></body></html>")
        Path(site, "two.html").write_text(f"<!doctype html><html lang='en'><head><title>Two</title>{head}</head>"
                                          "<body data-ff='page-transition'><main><h1>Two</h1></main></body></html>")
        check = node("kit.mjs", "check", site / "index.html", "--no-plan", cwd=self.dir, env=self.env_pw())
        self.assertIn("KIT CHECK: PASS", check.stdout, check.stdout + check.stderr)
        script = Path(self.dir, "drive.mjs")
        script.write_text(DRIVE)
        out = run([NODE, str(script), str(SCRIPTS / "browser.mjs"), str(site)], env={**os.environ, **self.env_pw()})
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        r = json.loads(out.stdout.strip().splitlines()[-1])
        self.assertEqual(r["opened"], {"expanded": "true", "panelShown": True, "focusInside": True, "behindInert": True})
        self.assertTrue(r["tabStaysInside"])
        self.assertEqual(r["escaped"], {"expanded": "false", "panelShown": False, "focusOnToggle": True})
        self.assertTrue(r["navigated"], "a same-origin link still navigates")
        self.assertEqual(r["arrivedCovered"], {"handover": True, "firstFrame": True}, "the next page opened under the cover, before the first paint")
        self.assertTrue(r["uncovered"], "and the cover lifted")
        self.assertEqual(r["reducedOpened"], "true", "under reduced motion the menu still opens")
        self.assertFalse(r["reducedVeil"], "and no page opens covered")


DRIVE = r"""
import path from 'node:path';
const [browserMjs, site] = process.argv.slice(2);
const { launch, serve, sleep } = await import(browserMjs);
const srv = await serve(path.join(site, 'index.html'));
const browser = await launch('test');
const out = {};
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();
await page.goto(srv.url, { waitUntil: 'load' });
await page.waitForFunction(() => document.documentElement.classList.contains('ff-ready'), null, { timeout: 15000 });
await page.click('[data-ff-menu-toggle]');
await sleep(900);
out.opened = await page.evaluate(() => ({ expanded: document.querySelector('[data-ff-menu-toggle]').getAttribute('aria-expanded'),
  panelShown: !document.querySelector('[data-ff-menu-panel]').hidden, focusInside: !!document.activeElement.closest('[data-ff-menu-panel]'),
  behindInert: document.querySelector('main').inert === true }));
for (let i = 0; i < 5; i++) await page.keyboard.press('Tab');
out.tabStaysInside = await page.evaluate(() => !!document.activeElement.closest('nav'));
await page.keyboard.press('Escape');
await sleep(700);
out.escaped = await page.evaluate(() => ({ expanded: document.querySelector('[data-ff-menu-toggle]').getAttribute('aria-expanded'),
  panelShown: !document.querySelector('[data-ff-menu-panel]').hidden, focusOnToggle: document.activeElement === document.querySelector('[data-ff-menu-toggle]') }));
// The head's line covers the page until the part mounts, then the part's own panel does. Covered at the first
// animation frame (just before the first paint), and still covered at the moment one cover hands over to the other.
await page.addInitScript(() => {
  const panel = () => { const v = document.querySelector('.ff-veil'), cs = v && getComputedStyle(v); return !!(cs && cs.visibility === 'visible' && /^inset\(0(px|%)?( 0(px|%)?)*\)$/.test(cs.clipPath)); };
  const line = () => document.documentElement.classList.contains('ff-arrive');
  let had = false;
  window.__arrive = {};
  new MutationObserver(() => { if (line()) had = true; else if (had && !('handover' in window.__arrive)) window.__arrive.handover = panel(); }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
  requestAnimationFrame(() => { window.__arrive.firstFrame = line() || panel(); });
});
await Promise.all([page.waitForURL(/two\.html$/, { timeout: 5000 }), page.click('#plain')]);
out.navigated = page.url().endsWith('two.html');
await page.waitForFunction(() => document.documentElement.classList.contains('ff-ready'), null, { timeout: 15000 });
out.arrivedCovered = await page.evaluate(() => window.__arrive);
out.uncovered = await page.waitForFunction(() => { const v = document.querySelector('.ff-veil'); return !document.documentElement.classList.contains('ff-arrive') && !!v && getComputedStyle(v).clipPath.startsWith('inset(0% 0% 100%'); }, null, { timeout: 8000 }).then(() => true, () => false);
await ctx.close();
const rctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
const rp = await rctx.newPage();
await rp.goto(srv.url, { waitUntil: 'load' });
await rp.waitForFunction(() => document.documentElement.classList.contains('ff-ready'), null, { timeout: 15000 });
await rp.click('[data-ff-menu-toggle]');
out.reducedOpened = await rp.evaluate(() => document.querySelector('[data-ff-menu-toggle]').getAttribute('aria-expanded'));
await rp.keyboard.press('Escape');
await Promise.all([rp.waitForURL(/two\.html$/, { timeout: 5000 }), rp.click('#plain')]);
out.reducedVeil = await rp.evaluate(() => { try { return !!sessionStorage.getItem('ff-veil'); } catch { return false; } });
await rctx.close();
await browser.close();
await srv.close();
console.log(JSON.stringify(out));
"""


if __name__ == "__main__":
    unittest.main()
