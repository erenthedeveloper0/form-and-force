# SPDX-License-Identifier: MIT
"""Tests for the kit's runtime: the loader (what importing it does, route changes, pausing, motion switched off, Lenis,
the pinned libraries), its motion tokens, the resolution rule, and the parts whose defects were fixed in 0.5.1.

The Node tests run the real loader and parts against the small page in fixtures/kit-runtime/dom.mjs. What only a page
shows (entrances, WebGL, layout, integrity hashes) is played in a browser: set FF_PLAYWRIGHT_DIR (see
docs/development/testing.md); without it those tests are reported as skipped, never as passed.
"""
import json
import os
import re
import shutil
import tempfile
import unittest
from pathlib import Path

from support import NODE, ROOT, playwright_dir, require, run

SKILL = Path(ROOT, "skills", "form-and-force")
SCRIPTS = SKILL / "scripts"
KIT = SKILL / "assets" / "kit"
FIXTURES = Path(ROOT, "tests", "fixtures", "kit-runtime")
PW = playwright_dir()
needs_browser = unittest.skipUnless(PW, "set FF_PLAYWRIGHT_DIR to a Playwright install to run the rendered tests")


def text(*rel):
    return Path(SKILL, *rel).read_text(encoding="utf-8")


def kit_mjs(*args):
    return run([NODE, str(SCRIPTS / "kit.mjs"), *map(str, args)])


@require(NODE, "node")
class Loader(unittest.TestCase):
    """The loader in Node, with a page that only writes down what happens to it."""
    maxDiff = None

    def play(self, scenario, **env):
        out = run([NODE, str(FIXTURES / "loader.mjs"), scenario, str(KIT)], env={**os.environ, **env}, timeout=60)
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        return json.loads(out.stdout.strip().splitlines()[-1])

    def test_a_server_can_import_the_loader_and_every_part(self):
        files = [KIT / "ff-kit.js", *sorted(KIT.glob("moments/*.js")), *sorted(KIT.glob("surfaces/*.js"))]
        probe = ("const out = []; for (const f of process.argv.slice(1)) { const m = await import(f); out.push(Object.keys(m)); }"
                 "await new Promise((r) => setTimeout(r, 50));"
                 "console.log(JSON.stringify({ loader: out[0], parts: out.slice(1).filter((k) => k.includes('default') && k.includes('meta')).length, page: ['window', 'document', 'ffKit'].filter((k) => k in globalThis) }));")
        out = run([NODE, "--input-type=module", "-e", probe, *(f.as_uri() for f in files)])
        self.assertEqual(out.returncode, 0, out.stderr)
        r = json.loads(out.stdout)
        self.assertEqual(r["page"], [])
        self.assertEqual(r["parts"], len(files) - 4, "every part; the loader, gl.js, ground.js and stage.js beside them")
        for name in ("autoStart", "configure", "scope", "mountAll", "destroyAll", "pause", "resume", "smooth", "tokens", "linear"):
            self.assertIn(name, r["loader"])
        with tempfile.TemporaryDirectory() as tmp:       # a CommonJS server bundle has no import.meta.url
            copy = Path(tmp, "ff-kit.mjs")
            copy.write_text(text("assets", "kit", "ff-kit.js").replace("import.meta.url", "undefined"), encoding="utf-8")
            out = run([NODE, "--input-type=module", "-e", f"await import({json.dumps(copy.as_uri())})"])
            self.assertEqual(out.returncode, 0, out.stderr)

    def test_imported_by_an_app_it_waits_and_takes_the_apps_own_gsap_and_parts(self):
        r = self.play("imported")
        self.assertEqual(r["before"], {"classes": [], "global": False, "scripts": 0}, "importing it changes nothing")
        self.assertEqual(r["during"], {"made": 1, "ownGsap": True, "global": "function", "scripts": 0, "classes": ["ff-js", "ff-ready", "ff-safe"]},
                         "configure() before the first mount is in time, and nothing is fetched")
        self.assertEqual((r["live"], r["left"]), (0, 1), "stop() leaves the host with its own attribute only")

    def test_the_script_tag_starts_it_and_a_bundlers_own_script_does_not(self):
        self.assertEqual(self.play("tagged"), {"global": "object", "classes": ["ff-js", "ff-ready", "ff-safe"]})
        self.assertEqual(self.play("tagged", MANUAL="1"), {"global": "object", "classes": []}, "ffKitManual: there, and waiting")
        self.assertEqual(self.play("folded"), {"classes": [], "global": False}, "a bundle that contains the loader is an app")

    def test_after_a_route_change_parts_are_held_at_once_and_are_not_late(self):
        r = self.play("route")
        self.assertEqual(r["first"], {"late": False, "classes": ["ff-js", "ff-ready", "ff-safe"]})
        self.assertTrue(r["held"], "hidden from the moment mountAll(root) is called, so nothing flashes before its entrance")
        self.assertFalse(r["late"], "the second view's entrances play")
        self.assertEqual((r["released"], r["mounted"], r["live"]), (True, "1", 1))
        self.assertIn("ff-ready", r["classes"])

    def test_a_part_that_never_arrives_hides_nothing_for_longer_than_the_limit(self):
        r = self.play("stuck")
        self.assertEqual(r["held"], [True, True])
        self.assertEqual(r["after"], [False, False], "after 2.5 s its content is shown, in a root mounted late as well")
        self.assertFalse(r["other"], "another root begun meanwhile has its own clock")
        self.assertTrue(r["late"], "and what arrives after the content was shown is late")

    def test_leaving_before_the_parts_have_loaded_leaves_nothing_behind(self):
        """The sequence a component goes through: in, out, in (Strict Mode), out, and a last in and out with no time between."""
        r = self.play("strict")
        self.assertEqual(r["empty"], [1, 1], "stop() cleans the hosts at once")
        self.assertEqual(r["mounted"], {"made": 2, "live": 2}, "the second mount makes each part once, and the first does not undo it")
        self.assertEqual((r["after"], r["made"]), (0, 2))
        self.assertEqual(r["left"], [1, 1])

    def test_libraries_carry_their_hash_from_jsdelivr_and_none_from_elsewhere(self):
        r = self.play("libraries")
        self.assertEqual(len(r["cdn"]), 13, "GSAP, eleven plugins and Lenis")
        for s in r["cdn"]:
            self.assertRegex(s["src"], r"^https://cdn\.jsdelivr\.net/npm/(gsap@3\.15\.1|lenis@1\.3\.31)/dist/\w+\.min\.js$")
            self.assertRegex(s["integrity"], r"^sha384-[A-Za-z0-9+/]{64}$", s["src"])
            self.assertEqual(s["crossOrigin"], "anonymous")
        self.assertEqual(len({s["integrity"] for s in r["cdn"]}), 13)
        for where, base in (("meta", "http://site.test/vendor/"), ("base", "https://cdn.example/")):
            self.assertEqual(len(r[where]), 13)
            self.assertEqual({(s["src"].startswith(base), s["integrity"], s["crossOrigin"]) for s in r[where]}, {(True, "", "")}, where)

    def test_lenis_follows_the_page_and_the_motion_setting(self):
        r = self.play("lenis")
        on = {"alive": 1, "ticking": 1, "global": True}
        off = {"alive": 0, "ticking": 0, "global": False}
        self.assertEqual(r["scripts"], 0, "configure({ Lenis }) is used, nothing is fetched")
        self.assertEqual(r["started"], {"made": 1, **on}, "with ffKitManual as well, once the app mounts")
        self.assertEqual(r["again"], {"made": 1, **on}, "a second mount makes no second one")
        self.assertEqual(r["reduced"], {"made": 1, **off})
        self.assertEqual(r["back"], {"made": 2, **on})
        self.assertEqual(r["destroyed"], {"made": 2, **off}, "destroyAll() ends it")
        self.assertEqual(r["cancelled"], {"made": 2, **off}, "also while it is still loading")
        self.assertEqual(r["restarted"], {"made": 3, **on})
        self.assertEqual(r["ended"], {"made": 3, **off})
        self.assertEqual(r["lag"], [500, 33], "GSAP gets its own lag smoothing back")

    def test_the_pages_own_motion_switch_is_reduced_motion(self):
        r = self.play("motionOff")
        self.assertEqual(r["on"], {"live": 1, "still": ""})
        self.assertEqual(r["off"], {"reduced": True, "live": 0, "still": "reduced", "mounted": "1"})
        self.assertEqual(r["back"], {"reduced": False, "live": 1, "still": ""})

    def test_pause_holds_what_runs_by_itself_and_resume_gives_back_only_that(self):
        r = self.play("pause")
        self.assertEqual(r["held"], {"cls": True, "loop": True, "once": False, "foreign": False},
                         "an endless tween in a part is held; an entrance under way finishes; the page's own tweens are its own")
        self.assertEqual(r["after"], {"cls": False, "loop": False, "done": True}, "what was paused before stays paused")
        self.assertEqual(r["seen"], [False, True, False, True], "a part is told once per change, and not again after it is destroyed")

    def test_the_motion_tokens_reach_the_parts(self):
        r = self.play("tokens")
        self.assertEqual(r["set"], {"moveOut": 0.22, "leave": 0.053, "decay": 0.75, "springDur": 0.44, "spring": [0, 0.25, 1.1, 1], "delays": [0, 0.08, 0.14, 0.185]})
        self.assertEqual(r["bare"], {"moveOut": 0.315, "leave": "power2.in", "decay": 1, "spring": "expo.out", "springDur": 0.6, "delays": [0, 0.06, 0.12]},
                         "a page without the tokens keeps even steps and the enter curve")
        self.assertEqual(r["fallback"], 0.5, "--spring: ease, as under reduced motion, falls back to enter")

    def test_css_linear_is_read_as_the_browser_reads_it(self):
        r = self.play("tokens")
        self.assertEqual(r["even"], [0, 0.2, 0.5, 0.8, 1])
        self.assertEqual(r["mixed"], [0.25, 0.5, 0.75, 0.875])
        self.assertEqual(r["flat"], [0.5, 0.5, 0.5, 0.75])
        self.assertEqual(r["order"], [0.6, 0.8])
        self.assertEqual(r["first"], [0.5])
        self.assertEqual(r["bad"], [None] * 6)

    def test_the_spring_motion_tokens_writes_is_one_the_loader_reads(self):
        probe = ("const [k, t] = await Promise.all(process.argv.slice(1).map((f) => import(f))); const out = [];"
                 "for (const [r, d] of [[0.3, 1], [0.35, 0.77], [0.6, 0.5]]) { const s = t.spring(r, d), f = k.linear(s.css); out.push([f(0), f(1), Math.max(...Array.from({ length: 400 }, (_, i) => f(i / 399))) - 1 - s.overshoot]); }"
                 "console.log(JSON.stringify(out));")
        out = run([NODE, "--input-type=module", "-e", probe, (KIT / "ff-kit.js").as_uri(), (SCRIPTS / "motion_tokens.mjs").as_uri()])
        self.assertEqual(out.returncode, 0, out.stderr)
        for start, end, off in json.loads(out.stdout):
            self.assertEqual((start, end), (0, 1))
            self.assertLess(abs(off), 0.006, "the same overshoot")

    def test_parts_use_the_spring_the_shrinking_stagger_and_clean_up(self):
        r = self.play("parts")
        self.assertEqual(r["magnetic"], {"follow": 4, "followEase": "power3.out", "settle": [["spring", 0.44, 0]] * 2, "followKilled": True, "clean": True},
                         "it follows the pointer and settles on the spring, once")
        self.assertEqual(r["clip"]["tweens"], 2)
        self.assertEqual(r["clip"]["gaps"], [0.12, 0.09, 0.0675], "each gap is the one before it times the decay")
        self.assertTrue(r["clip"]["killed"], "destroy() ends the batch tweens")
        self.assertEqual(r["clip"]["after"], 2, "and a batch handed over after it starts none")

    def test_disperse_refuses_a_missing_button_before_it_builds_anything(self):
        r = self.play("parts")["disperse"]
        self.assertIn("[data-ff-play]", r["said"])
        self.assertEqual((r["classes"], r["attrs"]), ([], []))

    def test_one_rule_for_resolution_in_the_code_and_the_documents(self):
        self.assertEqual(self.play("dpr"), {"at3": [1.5, 2, 0.5], "at1": 1})
        fine = [f.stem for f in sorted(KIT.glob("*/*.js")) if f.stem != "gl" and re.search(r"\bFINE\b", f.read_text(encoding="utf-8"))]
        self.assertEqual(fine, ["set-in-words"], "small type is the one reason for 2")
        for f in sorted(KIT.glob("*/*.js")):
            if f.stem != "gl":
                self.assertNotRegex(f.read_text(encoding="utf-8"), r"devicePixelRatio|dpr: 2", f"{f.name} asks gl.js")
        catalog = {e["id"]: e for e in json.loads(text("scripts", "catalog.json"))["entries"]}
        self.assertEqual([i for i, e in catalog.items() if "dpr" in e], fine, "the exception gives its reason in the catalogue")
        section = re.search(r"## 7\. WebGL surfaces.*?\n## 8", text("references", "kit.md"), re.S).group(0)
        self.assertRegex(section, r"capped at 1\.5.*`set-in-words`.*\b2\b")
        coding = text("references", "creative-coding.md")
        self.assertNotRegex(coding, r"devicePixelRatio( \|\| 1)?, 2\)|ratio of 2\b|Cap at 2\b")
        self.assertRegex(coding, r"\*\*Pixel ratio\*\* \| Cap at 1\.5")

    def test_the_bundle_starts_itself_and_the_component_example_cleans_up(self):
        bundle = run([NODE, "--input-type=module", "-e", "const k = await import(process.argv[1]); process.stdout.write(k.bundle(['lines-mask', 'contour']))", (SCRIPTS / "kit.mjs").as_uri()])
        self.assertEqual(bundle.returncode, 0, bundle.stderr)
        self.assertNotIn("import.meta", bundle.stdout)
        self.assertRegex(bundle.stdout, r"window\.ffKit = kit;\nif \(!window\.ffKitManual\) autoStart\(\);\n\}\)\(\);\s*$")
        shown = kit_mjs("show", "lines-mask").stdout
        self.assertIn("useLayoutEffect(() => scope(ref.current), [])", shown)
        self.assertIn("parts: { 'lines-mask': linesMask }", shown)
        self.assertNotIn(".then((", shown, "an effect that waits for a promise leaks when it is left early")
        section = re.search(r"## 10\. Frameworks.*?\n## 11", text("references", "kit.md"), re.S).group(0)
        self.assertIn("useLayoutEffect(() => scope(", section)
        self.assertNotIn(".then((", section)

    def test_motion_off_reaches_the_stylesheet(self):
        css = text("assets", "kit", "ff-kit.css")
        self.assertRegex(css, r'html\[data-motion="reduce"\] :is\(\[data-ff\][^{]*\{ visibility: visible !important; \}')
        self.assertRegex(css, r'html\[data-motion="reduce"\] \[data-ff="curtain-loader"\] \{ display: none !important; \}')
        self.assertRegex(css, r"@media \(prefers-reduced-motion: reduce\) \{ ::view-transition-group\(\*\)")


@needs_browser
@require(NODE, "node")
class Rendered(unittest.TestCase):
    """The same runtime on real pages, with the site's own copy of the kit and GSAP from jsDelivr."""
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.dir = tempfile.mkdtemp(prefix="ff-runtime-")
        cls.site = Path(cls.dir, "site")
        (cls.site / "placeholders").mkdir(parents=True)
        (cls.site / "index.html").write_text("<!doctype html><title>t</title>")
        for name in ("object", "detail", "process", "material", "wide", "portrait"):
            shutil.copy2(KIT / "placeholders" / f"{name}.svg", cls.site / "placeholders")
        ids = ["lines-mask", "grid-entrance", "marquee", "image-dissolve", "noise-field", "ink-trail", "staged-subject", "title-river"]
        out = kit_mjs("add", ",".join(ids), "--to", cls.site / "ff-kit")
        assert out.returncode == 0, out.stderr

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.dir, ignore_errors=True)

    def play(self, scenario):
        out = run([NODE, str(FIXTURES / "pages.mjs"), scenario, str(SCRIPTS / "browser.mjs"), str(self.site)],
                  env={**os.environ, "FF_PLAYWRIGHT_DIR": PW}, cwd=self.dir, timeout=120)
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        r = json.loads(out.stdout.strip().splitlines()[-1])
        self.assertEqual(r["errors"], [])
        return r

    def test_the_script_tag_starts_the_page_and_an_import_waits(self):
        r = self.play("start")
        self.assertEqual(r["tag"], {"classes": ["ff-js", "ff-ready", "ff-safe"], "mounted": "1", "global": "object"})
        self.assertEqual(r["app"], {"classes": [], "global": "undefined", "mounted": ""})
        self.assertEqual(r["called"], {"mounted": True, "global": "object"})
        self.assertEqual(r["stopped"]["triggers"], 0)
        self.assertNotIn("data-ff-mounted", r["stopped"]["attrs"])
        self.assertEqual(r["manual"], {"classes": [], "global": "function"}, "the bundle under ffKitManual is there and does nothing")

    def test_entrances_play_after_a_route_change(self):
        r = self.play("route")
        self.assertEqual(r["heldAtOnce"], "hidden", "the new heading does not flash before its entrance")
        self.assertTrue(r["entered"], "its lines rise")
        self.assertTrue(r["settled"], "and settle")
        self.assertEqual(r["heldWaiting"], "hidden")
        self.assertEqual(r["shownAnyway"], "visible", "a part that never arrives does not keep its words")

    def test_loops_stop_off_screen_and_while_the_page_is_paused(self):
        r = self.play("idle")
        still, going = ({"marquee": v, "dissolve": v, "field": v} for v in (False, True))
        self.assertEqual(r["away"], still)
        self.assertEqual(r["here"], going)
        self.assertEqual(r["paused"], still)
        self.assertEqual(r["resumed"], going)
        self.assertTrue(r["goesOn"], "a surface goes on from the frame it stopped at")
        self.assertTrue(r["samePlaces"], "ScrollTrigger's positions are untouched")
        self.assertFalse(r["ownButton"], "the reader's own Pause survives scrolling away and back")

    def test_ink_trail_survives_a_lost_context_and_leaves_no_canvas(self):
        r = self.play("ink")
        self.assertEqual(r["layer"], {"inBody": True, "hidden": "true", "clicks": "none"})
        self.assertEqual(r["before"], 0, "transparent until the pointer moves")
        self.assertGreater(r["drawn"], 60)
        self.assertEqual(r["lost"], {"lost": True, "shown": "none"})
        self.assertGreater(r["back"], 60, "it draws again once the browser gives the context back")
        self.assertTrue(r["sleeps"], "the ink fades and the loop ends")
        self.assertTrue(r["gone"], "its section off screen, its layer is not displayed")
        self.assertEqual(r["left"], 0)
        self.assertEqual(r["noWebgl"], {"failed": "no WebGL", "left": 0}, "no WebGL: nothing is left over the page")

    def test_travelling_pictures_lay_nothing_out_and_are_not_stretched(self):
        r = self.play("travel")
        self.assertGreater(r["frames"], 60, "it moved")
        self.assertEqual(r["sizes"], 0, "no width or height was written while it did")
        self.assertEqual([s["i"] for s in r["rest"]], [0, 1, 2])
        for s in r["rest"]:
            self.assertLess(s["offSeat"], 1.5, "at rest the window is the scene's own seat")
            self.assertLess(s["offCover"], 1.5, "and the picture lies in it as the page's object-fit and object-position put it")
        for s in [*r["rest"], r["between"]]:
            self.assertLess(s["stretched"], 0.005)
            self.assertTrue(s["covers"], "the picture fills its window at every point of the way")
        self.assertGreater(r["river"]["wide"], r["river"]["small"] * 4, "the stream widens")
        self.assertLess(r["river"]["stretched"], 0.01)
        self.assertEqual((r["left"], r["widths"]), (0, 0), "destroy leaves no frame, no pin and no width")

    def test_the_browser_accepts_every_pinned_library_by_its_hash(self):
        r = self.play("libraries")
        self.assertEqual(r["failed"], "")
        self.assertEqual(len([g for g in r["got"] if g[0].isupper() or g == "gsap"]), 12)
        self.assertEqual(r["bare"], 0, "none came without a hash")
        self.assertTrue(r["lenis"])
        self.assertEqual(r["css"], ["clip", "contain"], "Lenis's own rules ship with the kit")
        self.assertEqual(r["after"], {"lenis": False, "cls": False})

    def test_a_change_of_page_is_a_cut_under_reduced_motion(self):
        r = self.play("transitions")
        self.assertGreater(r["moves"], 0)
        self.assertEqual((r["own"], r["system"]), (0, 0))


if __name__ == "__main__":
    unittest.main()
