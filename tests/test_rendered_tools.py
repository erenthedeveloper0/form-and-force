# SPDX-License-Identifier: MIT
"""Regression tests for the tools that open a browser: the look at a page, the
audit, the motion strip and the interaction check, run on the fixture pages in
tests/fixtures/pages.

They need Playwright with Chromium, which this repository never installs. Set
FF_PLAYWRIGHT_DIR to a directory that has it (see docs/development/testing.md) and they
run; otherwise every test here is reported as skipped, never as passed.
"""
import http.server
import json
from concurrent.futures import ThreadPoolExecutor
import os
import re
import shutil
import subprocess
import tempfile
import threading
import unittest
from pathlib import Path

from support import NODE, ROOT, playwright_dir, run

SCRIPTS = Path(ROOT, "skills", "form-and-force", "scripts")
PAGES = Path(ROOT, "tests", "fixtures", "pages")
PW = playwright_dir()
needs_browser = unittest.skipUnless(PW, "set FF_PLAYWRIGHT_DIR to a Playwright install to run the rendered-tool tests")


def jpeg_size(path):
    """(width, height) from a JPEG's frame header, without an image library."""
    data = Path(path).read_bytes()
    i = 2
    while i + 9 < len(data):
        if data[i] != 0xFF:
            i += 1
            continue
        if data[i + 1] in (0xC0, 0xC1, 0xC2):
            return int.from_bytes(data[i + 7:i + 9], "big"), int.from_bytes(data[i + 5:i + 7], "big")
        i += 2 + int.from_bytes(data[i + 2:i + 4], "big")
    return None


def tool(script, *args):
    return run([NODE, str(SCRIPTS / script), *map(str, args)], env={**os.environ, "FF_PLAYWRIGHT_DIR": PW or ""}, cwd=tempfile.gettempdir())


class Rendered(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp(prefix="ff-test-")

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def json(self, out):
        self.assertEqual(out.returncode, 0, out.stderr[-600:])
        return json.loads(out.stdout)

    def seen_apart(self, one, two):
        """How many pixels of two pictures an eye could tell apart. The bytes can differ alone: a browser writes a colour profile into one file and not into the next."""
        code = ("const { launch, dataUri } = await import(process.argv[1]); const b = await launch('test'), p = await b.newPage();"
                "const n = await p.evaluate(async (uris) => { const [a, z] = await Promise.all(uris.map(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }), g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height); }));"
                "if (a.width !== z.width || a.height !== z.height) return Infinity; let n = 0; for (let k = 0; k < a.data.length; k += 4) if (Math.abs(a.data[k] - z.data[k]) + Math.abs(a.data[k + 1] - z.data[k + 1]) + Math.abs(a.data[k + 2] - z.data[k + 2]) > 90) n++; return n; }, process.argv.slice(2).map(dataUri));"
                "await b.close(); console.log(n === Infinity ? 1e9 : n)")
        return self.json(run([NODE, "--input-type=module", "-e", code, (SCRIPTS / "browser.mjs").as_uri(), str(one), str(two)], env={**os.environ, "FF_PLAYWRIGHT_DIR": PW or ""}))


@needs_browser
class LookAtAPage(Rendered):
    """look.mjs: the pictures the agent works from, the faults a script can be sure of, and questions for the rest."""

    def look(self, page, *args):
        out = run([NODE, str(SCRIPTS / "look.mjs"), str(PAGES / page), "--out", str(Path(self.tmp, Path(page).name)), *args], env={**os.environ, "FF_PLAYWRIGHT_DIR": PW or ""}, cwd=self.tmp)
        self.assertEqual(out.returncode, 0, out.stderr[-600:])
        return out.stdout

    def test_three_widths_are_pictures_to_open_and_a_good_page_has_no_faults(self):
        said = self.look("directed.html")
        for name in ("desktop", "tablet", "phone"):
            self.assertIn(f"{name}.jpg", said)
            self.assertGreater(jpeg_size(Path(self.tmp, "directed.html", f"{name}.jpg"))[0], 380)
        self.assertNotIn("\nFAULTS\n", said)

    def test_what_is_broken_is_a_fault_and_what_is_common_is_a_question(self):
        said = self.look("defects.html", "--only", "desktop,phone")
        faults = re.split(r"\n(?:DETAILS|ASKS)\n", said.split("\nFAULTS\n", 1)[1])[0]
        self.assertIn("scrolls sideways", faults)
        self.assertRegex(faults, r"did not load|broken")
        habits = self.look("generic.html", "--only", "desktop")
        self.assertIn("\nASKS\n", habits)
        self.assertNotIn("score", habits.lower(), "a script does not judge beauty")

    def test_what_only_the_pictures_show_is_found_in_the_pictures(self):
        said = self.look("seen-in-pixels.html", "--only", "phone")
        faults = re.split(r"\n(?:DETAILS|ASKS)\n", said.split("\nFAULTS\n", 1)[1])[0]
        self.assertRegex(faults, r'cannot be read where they stand: "Lost on the light half" 1(\.\d)?:1')
        self.assertNotIn("Read on the dark half", faults)
        self.assertNotIn("Cut away just now", faults, "what a wipe hides at this moment is not judged")
        self.assertRegex(faults, r"becomes \d+ px wide on the way down .*: i#rod", "and by which element")
        self.assertNotIn("without a name", faults, "a drawing with a label names its link")

    def joins(self, said):
        return dict(re.findall(r"^  (\S+ → \S+): (.+)$", said.split("\nJOINS\n", 1)[1].split("\n\n")[0], re.M))

    def test_what_happens_between_two_sections_is_filmed_and_named(self):
        said = self.look("joins.html", "--only", "scroll")
        got = self.joins(said)
        self.assertIn("belongs to both", got["first → second"], "a drawing that stays while the sections change")
        self.assertEqual((got["below → above"], got["above → cut"]), ("one lies over the other", "a cut"))
        self.assertRegex(said, r'the held scene "held" stands still for 2\.\d screens')
        self.assertEqual(got["lifts → last"], "one lies over the other", "a section that sticks to the foot is measured where it lives")
        self.assertRegex(said, r'the held scene "stage" stands still for 6\.\d screens', "a stage and the empty stretch it is held over are one scene")
        self.assertNotIn("way", " ".join(got), "an empty stretch is no section")
        self.assertGreater(jpeg_size(Path(self.tmp, "joins.html", "scroll-1.jpg"))[0], 1500, "five moments of each, side by side")

    def test_a_drawing_that_is_a_section_by_itself_does_not_stop_the_film(self):
        page = Path(tempfile.mkdtemp(dir=self.tmp), "drawn.html")
        page.write_text('<!doctype html><title>Drawn</title><style>*{margin:0}section,main>svg{display:block;width:100%;height:100vh}</style><main><section id="one"><h1>One</h1></section>'
                        '<svg viewBox="0 0 90 60" role="img" aria-label="A tower"><rect x="40" y="5" width="10" height="55"/></svg><section id="two"><h2>Two</h2></section></main>')
        self.assertIn("\nJOINS\n", self.look(str(page), "--only", "scroll"))

    def test_what_is_nearly_right_is_measured(self):
        said = self.look("details.html", "--only", "desktop").split("\nDETAILS\n", 1)[1].split("\nASKS\n")[0]
        self.assertRegex(said, r'"Bread is slow work and we " begins at 100 px, "This paragraph starts six " at 106')
        self.assertNotIn("This one stands clearly", said, "what is plainly apart is no question")
        self.assertRegex(said, r"more than 80 letters to a line: \"This line runs on")
        self.assertIn("large lines far apart", said)
        self.assertRegex(said, r"\.bar stays on the screen and lies over words on screens 1, 2")

    def test_a_large_letter_is_held_against_the_letter_below_it(self):
        """Small letters carry white at their left too: under larger text the headline has less to be pulled out."""
        pulled = {}
        for size in (20, 90):
            page = Path(tempfile.mkdtemp(dir=self.tmp), f"letters-{size}.html")
            page.write_text(f"<!doctype html><title>Letters</title><style>*{{margin:0}}body{{padding:80px;font-family:Helvetica,Arial,sans-serif}}h1{{font-size:200px}}p{{font-size:{size}px}}</style><section><h1>Hold</h1><p>Hold still</p></section>", encoding="utf-8")
            pulled[size] = float(re.search(r'"Hold" \(200 px\) stands \d+ px in from "Hold still": pull it out by -(0\.\d+)em', self.look(str(page), "--only", "desktop"))[1])
        self.assertAlmostEqual(pulled[90] / pulled[20], (200 - 90) / (200 - 20), delta=0.03)

    def test_the_joins_in_the_reference_work_as_they_are_printed(self):
        """The three recipes of motion-craft section 10, taken out of the file and put into a page."""
        text = (SCRIPTS.parent / "references" / "motion-craft.md").read_text(encoding="utf-8")
        css = [re.search(rf"\*{name}\*.*?```css\n(.*?)```", text, re.S)[1] for name in ("The picture goes on\\.", "The next one is laid over\\.", "The next one opens inside this one\\.")]
        drawn = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 90'%3E%3Crect width='160' height='90' fill='%23223'/%3E%3Ccircle cx='80' cy='45' r='20' fill='%23e63'/%3E%3C/svg%3E"
        folder = Path(self.tmp, "recipes")
        folder.mkdir()
        page = folder / "recipes.html"
        page.write_text(f"""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Recipes</title><style>
* {{ box-sizing: border-box; margin: 0 }} body {{ font: 20px/1.5 serif; background: #efece4; color: #111 }} h1, h2 {{ font-size: 8vw; line-height: 1 }}
section {{ min-height: 100svh; position: relative }} .under {{ background: #234; color: #fff }} .over {{ background: #db3 }} .inner {{ background: #a43; color: #fff; padding: 8vw }} .opens img {{ width: 100%; height: 100% }}
.hero > img, .seat {{ position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover }}
@supports (animation-timeline: view()) {{ @media (prefers-reduced-motion: no-preference) {{ {" ".join(css)} }} }}</style><main>
<div class="goes-on"><div class="carried" aria-hidden="true"><img src="{drawn}" alt=""></div><section class="hero" id="hero"><img src="{drawn}" alt="A disc"><h1>One</h1></section><section class="next" id="next"><h2>Two</h2><img class="seat" src="{drawn}" alt=""></section></div>
<div class="pair"><section class="under" id="under"><h2>Three</h2></section><section class="over" id="over"><h2>Four</h2></section></div>
<section class="opens" id="opens"><div><img src="{drawn}" alt=""><div class="inner"><h2>Five</h2></div></div></section></main></html>""", encoding="utf-8")
        said = self.look(page, "--only", "scroll,scroll-phone")
        got = self.joins(said)
        self.assertIn("img belongs to both", got["hero → next"])
        self.assertEqual(got["next → under"], "a cut", "the picture is let go with its section")
        self.assertEqual(got["under → over"], "one lies over the other")
        self.assertNotIn("stands still", said, "the held scene opens while one scrolls")

    def test_one_section_can_be_seen_alone(self):
        self.look("directed.html", "--only", "desktop", "--at", "footer")
        self.assertEqual([p.name for p in Path(self.tmp, "directed.html").glob("desktop*.jpg")][:1], ["desktop.jpg"])


@needs_browser
class AuditPage(Rendered):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.reports = {}
        names = ("directed", "collision", "habits")
        audit = lambda name: tool("audit_page.mjs", PAGES / f"{name}.html", "--out", Path(cls.tmp, name), "--wait", "300", "--viewports", "quick",
                                  "--scroll-shots", "1", "--focus-steps", "5", "--plan-tiles", "8", "--json")
        with ThreadPoolExecutor(3) as pool:
            for name, out in zip(names, pool.map(audit, names)):
                assert out.returncode == 0, out.stderr[-600:]
                cls.reports[name] = json.loads(out.stdout)[0]

    @classmethod
    def view(cls, name, viewport):
        return next(v for v in cls.reports[name]["viewports"] if v["viewport"] == viewport)

    def test_evidence_files_are_written(self):
        for image in ("first.jpg", "flatplan.jpg", "sheet.jpg", "report.json"):
            path = Path(self.tmp, "directed", image)
            self.assertTrue(path.is_file() and path.stat().st_size > 2000, image)

    def test_a_sound_page_clears_the_floor(self):
        for viewport in ("1440x900", "390x844"):
            v = self.view("directed", viewport)
            self.assertLessEqual(v["horizontalOverflowPx"], 1, "the oversized numerals must not cause overflow")
            self.assertEqual((v["h1Count"], v["deadLinks"], v["unnamedControls"], v["textCollisions"]), (1, 0, [], []))
        self.assertGreaterEqual(self.reports["directed"]["viewports"][-1]["motion"]["reducedMotionCssRules"], 1)

    def test_the_report_judges_no_design(self):
        text = json.dumps(self.reports["habits"])
        for word in ('"design"', '"taste"', '"layout"', '"questions"'):
            self.assertNotIn(word, text)

    def test_words_under_a_drawing_are_read(self):
        out = tool("audit_page.mjs", PAGES / "drawn-over.html", "--out", Path(self.tmp, "drawn-over"), "--wait", "200",
                   "--viewports", "1440x900", "--scroll-shots", "1", "--focus-steps", "1", "--json")
        self.assertEqual(out.returncode, 0, out.stderr[-600:])
        over = json.loads(out.stdout)[0]["viewports"][0]["unreadableOverPicture"]
        self.assertEqual(len(over), 1, over)
        self.assertIn("These words stand under", over[0])

    def test_a_check_that_breaks_on_a_page_is_named_and_not_counted_as_clean(self):
        page = Path(self.tmp, "no-canvas.html")
        page.write_text("<!doctype html><html lang=en><title>No canvas</title><h1>Words</h1><script>HTMLCanvasElement.prototype.getContext = () => null</script>", encoding="utf-8")
        out = tool("audit_page.mjs", page, "--out", Path(self.tmp, "no-canvas"), "--wait", "100", "--viewports", "1440x900",
                   "--scroll-shots", "1", "--focus-steps", "1", "--no-reduced")
        self.assertEqual(out.returncode, 0, out.stderr[-600:])
        self.assertIn("not measured on this page, so check by hand: letters cut off", out.stdout)

    def test_only_the_words_that_cannot_be_read_are_named(self):
        over = self.view("habits", "1440x900")["unreadableOverPicture"]
        self.assertEqual(len(over), 1, over)
        self.assertIn("Pale words", over[0])
        self.assertNotIn("over", self.view("habits", "1440x900")["plan"], "the working pictures stay out of the report")

    def test_text_collision_is_seen_only_where_it_happens(self):
        self.assertTrue(self.view("collision", "390x844")["textCollisions"])
        self.assertEqual(self.view("collision", "1440x900")["textCollisions"], [])

    def test_what_a_page_may_weigh_can_be_set_for_the_job(self):
        folder = Path(self.tmp, "heavy")
        folder.mkdir()
        folder.joinpath("app.js").write_text("".join(f"const n{i} = '{i * 7919 % 104729:x}';\n" for i in range(2000)), encoding="utf-8")
        folder.joinpath("index.html").write_text('<!doctype html><html lang="en"><meta charset="utf-8"><title>Heavy</title><h1>One</h1><script src="app.js"></script></html>', encoding="utf-8")
        out = tool("audit_page.mjs", folder / "index.html", "--out", Path(self.tmp, "weight"), "--wait", "100", "--viewports", "1440x900", "--scroll-shots", "1",
                   "--focus-steps", "1", "--no-reduced", "--script-kb", "1")
        self.assertRegex(out.stdout, r"FLOOR \(hard blockers\): FAIL.*scripts weigh \d+ KB compressed \(limit 1\)")


@needs_browser
class RenderedDefects(Rendered):
    """Defects only a renderer sees, each planted in tests/fixtures/pages/defects.html."""
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        out = tool("audit_page.mjs", PAGES / "defects.html", "--out", Path(cls.tmp, "defects"), "--wait", "300", "--viewports", "quick",
                   "--scroll-shots", "1", "--focus-steps", "3", "--plan-tiles", "2", "--json")
        assert out.returncode == 0, out.stderr[-600:]
        cls.report = json.loads(out.stdout)[0]
        cls.narrow = next(v for v in cls.report["viewports"] if v["viewport"] == "390x844")

    def test_a_missing_image_is_broken(self):
        self.assertEqual(len(self.narrow["images"]["broken"]), 1)
        self.assertIn("no-such-photo.jpg", self.narrow["images"]["broken"][0])

    def test_a_face_that_never_loads_is_named_with_the_role_it_leaves_on_a_fallback(self):
        self.assertEqual(self.narrow["fonts"]["failed"], ["Missing Display"])
        self.assertEqual(self.narrow["fonts"]["fallback"], ["h1 asks for Missing Display"])

    def test_overflow_names_the_outermost_element_and_its_excess(self):
        detail = self.narrow["overflowDetail"]
        self.assertEqual(len(detail), 1, "the clipped shelf widens nothing and is not named")
        self.assertTrue(detail[0]["el"].startswith("div.too-wide"))
        self.assertEqual(detail[0]["excess"], detail[0]["right"] - 390)
        self.assertGreaterEqual(detail[0]["nested"], 1)


@needs_browser
class MotionStrip(Rendered):
    FAULTS = {"from-nothing", "keyframes-on-trigger", "late-response", "slow-exit", "layout-shift", "linear",
              "transition-all", "layout-props", "ease-in", "uniform-stagger", "default-curves", "reduced-still-moves"}

    def strip(self, page, *args):
        out = tool("motion_strip.mjs", PAGES / page, *args, "--rate", "0.25", "--frames", "6", "--wait", "500",
                   "--out", Path(self.tmp, f"{page}-{len(os.listdir(self.tmp))}"), "--json")
        report = self.json(out)
        self.assertTrue(Path(report["strip"]).is_file())
        return report

    @staticmethod
    def ids(run_report):
        return {q["id"] for q in run_report["questions"]}

    def test_habitual_motion_is_questioned(self):
        click = self.strip("motion-default.html", "--trigger", "click:#open", "--exit", "undo", "--span", "800", "--clip", "viewport")["runs"][0]
        for expected in ("from-nothing", "keyframes-on-trigger", "late-response", "slow-exit", "layout-shift", "linear"):
            self.assertIn(expected, self.ids(click))
        self.assertGreater(click["layoutShift"]["score"], 0.01)
        hover = self.strip("motion-default.html", "--trigger", "hover:#go", "--span", "600")["runs"][0]
        for expected in ("ease-in", "layout-props", "transition-all", "slow-response"):
            self.assertIn(expected, self.ids(hover))

    def test_entrance_stagger_and_reduced_motion(self):
        runs = self.strip("motion-default.html", "--trigger", "load", "--reduced", "--span", "1200")["runs"]
        self.assertEqual([r["mode"] for r in runs], ["full", "reduced"])
        self.assertIn("uniform-stagger", self.ids(runs[0]))
        self.assertIn("reduced-still-moves", self.ids(runs[1]))
        crafted = self.strip("motion-crafted.html", "--trigger", "load", "--reduced", "--span", "700")["runs"]
        self.assertFalse(self.ids(crafted[0]) & self.FAULTS)
        starts = sorted(a["start"] + a["delay"] for a in crafted[0]["animations"] if "translate" in a["props"])
        gaps = [b - a for a, b in zip(starts, starts[1:])]
        self.assertEqual(len(gaps), 2)
        self.assertGreater(gaps[0], gaps[1], "the stagger's gaps shrink")
        self.assertEqual(crafted[1]["animations"], [], "nothing travels under reduced motion")
        self.assertNotIn("reduced-still-moves", self.ids(crafted[1]))

    def test_a_movement_between_two_pictures_is_still_listed(self):
        page = Path(self.tmp, "brief.html")
        page.write_text('<!doctype html><html lang="en"><title>x</title><style>@keyframes hop{from{transform:translateY(40px)}}h1{animation:hop 80ms 600ms ease-out}</style><h1>Words</h1>', encoding="utf-8")
        out = tool("motion_strip.mjs", page, "--trigger", "load", "--frames", "2", "--span", "2000", "--rate", "0.5", "--out", Path(self.tmp, "brief"), "--json")
        self.assertEqual([a["name"] for a in self.json(out)["runs"][0]["animations"]], ["hop"])

    def test_engineered_interaction_raises_nothing_and_exits_faster(self):
        run_report = self.strip("motion-crafted.html", "--trigger", "click:#open", "--exit", "key:Escape", "--span", "400")["runs"][0]
        self.assertFalse(self.ids(run_report) & self.FAULTS, self.ids(run_report))
        way_in = max(a["duration"] for a in run_report["animations"])
        way_out = max(a["duration"] for a in run_report["exitAnimations"])
        self.assertLess(way_out, way_in)
        self.assertEqual(run_report["layoutShift"]["score"], 0)
        self.assertTrue(all(a["kind"] == "transition" for a in run_report["animations"]), "transitions retarget; keyframes restart")

    def test_touch_viewport_does_not_apply_hover(self):
        report = self.strip("motion-crafted.html", "--trigger", "hover:#go", "--viewport", "390x844", "--span", "300")
        self.assertTrue(report["touch"])
        self.assertEqual(report["runs"][0]["animations"], [])

    def test_a_moment_that_comes_after_a_while_is_waited_for(self):
        page = Path(self.tmp, "late.html")
        page.write_text("""<!doctype html><html lang="en"><title>x</title><style>body{margin:0;height:3000px}#go{position:absolute;top:1300px;left:40px;transition:transform 300ms ease-out}#go.gone{transform:translateX(200px)}</style><button id="go">Brake</button><script>
let at=0;addEventListener('scroll',()=>{if(!at&&scrollY>800)at=setTimeout(()=>go.classList.add('here'),4000)});go.onclick=()=>go.classList.contains('here')&&go.classList.add('gone')</script>""", encoding="utf-8")
        film = lambda *more: self.strip(page, "--trigger", "click:#go", "--before", "scroll:1000", "--span", "400", *more)["runs"][0]["animations"]
        self.assertEqual([a["props"] for a in film("--until", "#go.here")], [["transform"]])
        self.assertEqual(film(), [], "without the wait the press comes before there is anything to press")
        early = tool("motion_strip.mjs", page, "--trigger", "load", "--until", "#go.here")
        self.assertEqual((early.returncode, "nothing before it" in early.stderr), (2, True), early.stderr)

    def test_a_strip_does_not_say_whose_page_it_shows(self):
        pictures = []
        for name in ("version-a", "the-one-i-would-pick"):
            page = Path(self.tmp, f"{name}.html")
            page.write_text('<!doctype html><html lang="en"><title>x</title><body style="margin:0;height:2000px;background:linear-gradient(#fff,#345)">', encoding="utf-8")
            pictures.append(self.strip(page, "--trigger", "scroll:0-400")["strip"])
        self.assertEqual(self.seen_apart(*pictures), 0, "one page at two addresses gives two different strips: a juror could tell the versions apart")

    def test_clip_frames_one_element_for_load_and_scroll(self):
        report = self.strip("motion-crafted.html", "--trigger", "load", "--clip", "h1", "--span", "300")
        width, height = jpeg_size(Path(report["dir"], "full-00.jpg"))
        self.assertLess((width, height), (1440, 900), "--clip <selector> was ignored for load")
        self.assertLess(height, 900)

    def test_failures_are_reported_plainly(self):
        for bad in (("--frames", "1"), ("--frames", "3.5"), ("--span", "0"), ("--wait", "-5")):
            out = tool("motion_strip.mjs", PAGES / "motion-crafted.html", "--trigger", "load", *bad)
            self.assertEqual(out.returncode, 2, bad)
            self.assertNotIn("    at ", out.stderr, bad)
        self.assertEqual(tool("motion_strip.mjs", "no-such-page.html", "--trigger", "load").returncode, 2)
        self.assertEqual(tool("motion_strip.mjs", PAGES / "motion-crafted.html", "--trigger", "wiggle").returncode, 2)
        self.assertEqual(tool("motion_strip.mjs", PAGES / "motion-crafted.html", "--trigger", "load", "--exit", "undo").returncode, 2)
        self.assertEqual(tool("motion_strip.mjs", PAGES / "motion-crafted.html", "--trigger", "load", "--bogus").returncode, 2)


@needs_browser
class PagePresentation(Rendered):
    """The audit's facts about images and about content that never becomes visible."""

    def audit(self, page, *extra):
        out = tool("audit_page.mjs", PAGES / page, "--out", Path(self.tmp, Path(page).stem + "-out"), "--wait", "300", "--scroll-shots", "1",
                   "--focus-steps", "3", "--plan-tiles", "6", "--json", *extra)
        return self.json(out)[0]

    def test_distorted_and_soft_images_are_named_and_a_sound_one_is_not(self):
        report = self.audit("media-presentation.html", "--viewports", "1440x900", "--no-reduced")
        facts = report["viewports"][0]["imagePresentation"]
        distorted, soft = " ".join(facts["distorted"]), " ".join(facts["soft"])
        self.assertIn("stretched", distorted)
        self.assertIn("soft", soft)
        self.assertNotIn("sound", distorted + soft)

    def test_a_turned_picture_is_measured_by_itself_and_not_by_the_box_around_it(self):
        src = re.search(r'id="sound" src="([^"]+)"', (PAGES / "media-presentation.html").read_text()).group(1)
        page = Path(self.tmp, "turned.html")
        page.write_text(f'''<!doctype html><html lang="en"><meta charset="utf-8"><title>Turned</title>
<style>body {{ margin: 0; }} main {{ display: grid; gap: 200px; padding: 300px; }} img {{ display: block; width: 640px; height: 400px; }}
#leaning {{ transform: rotate(24deg); }} .tilt {{ rotate: 40deg; }} #card {{ transform: perspective(900px) rotateY(35deg); }}
#squashed {{ height: 250px; transform: rotate(24deg); }}</style>
<main><h1>Turned</h1><img id="leaning" alt="" src="{src}"><div class="tilt"><img id="inside" alt="" src="{src}"></div>
<img id="card" alt="" src="{src}"><img id="squashed" alt="" src="{src}"></main></html>''')
        facts = self.audit(page, "--viewports", "1440x900", "--no-reduced")["viewports"][0]["imagePresentation"]
        self.assertEqual([x.split()[0] for x in facts["distorted"]], ["img#squashed"], "only the picture that is out of proportion itself")
        self.assertEqual(facts["soft"], [], "a file wide enough for the picture is wide enough when the picture is turned")

    def test_content_left_hidden_is_found_with_and_without_reduced_motion(self):
        broken = self.audit("interactions-broken.html", "--viewports", "1440x900")
        self.assertTrue(broken["viewports"][0]["unrevealed"]["count"], "the .late reveal is never observed")
        self.assertIn("late", " ".join(broken["viewports"][0]["unrevealed"]["samples"]))
        self.assertTrue(broken["reduced"]["unrevealed"]["count"], "reduced motion leaves the reveals hidden")
        sound = self.audit("interactions-sound.html", "--viewports", "1440x900")
        self.assertEqual(sound["viewports"][0]["unrevealed"]["count"], 0)
        self.assertEqual(sound["reduced"]["unrevealed"]["count"], 0)


@needs_browser
class AuditKeyboard(Rendered):
    def test_focus_is_read_where_a_smooth_scroll_arrives(self):
        page = Path(self.tmp, "smooth.html")
        page.write_text("<!doctype html><html lang=en><title>Smooth</title><style>html{scroll-behavior:smooth}p{height:1000px}"
                        ".c{position:relative}.c input{position:absolute;opacity:0;width:20px;height:20px}.c b{display:inline-block;width:20px;height:20px;border:2px solid}.c input:focus-visible + b{outline:3px solid red}</style><main><h1>Links far apart</h1>"
                        "<label class=c><input type=checkbox><b></b> Drawn, with a focus ring</label><label class='c d'><input type=checkbox><i>Drawn, without one</i></label>"
                        "<a href='#1'>First</a><p>One</p><a href='#2'>Second</a><p>Two</p><a href='#3'>Third</a>"
                        "<p>Three</p><a href='#4' style='position:absolute;left:-9999px'>Never shown</a></main>", encoding="utf-8")
        out = tool("audit_page.mjs", page, "--viewports", "1440x900", "--out", Path(self.tmp, "smooth"), "--wait", "200", "--scroll-shots", "0", "--focus-steps", "6", "--plan-tiles", "2", "--json")
        self.assertEqual(out.returncode, 0, out.stderr[-600:])
        focus = json.loads(Path(self.tmp, "smooth", "report.json").read_text(encoding="utf-8"))["focus"]
        self.assertEqual(focus["stops"], 6)
        self.assertEqual(focus["focusOnInvisible"], ['input ""', 'a "Never shown"'],
                         "a control the page scrolls to is visible once it arrives, and a clear input whose drawing shows the focus is not a fault")

    def test_a_scene_that_follows_late_covers_nothing_and_the_fold_is_where_one_arrives(self):
        page = Path(self.tmp, "late.html")
        pixel = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
        page.write_text("<!doctype html><html lang=en><title>Late</title><style>body{margin:0}.w{position:relative;height:60px}.w i{position:absolute;inset:0;background:#fff}"
                        "img{display:block;width:80px;height:80px}p{height:2600px}</style><main><h1>Late</h1>"
                        f"<img id=top loading=lazy alt='' src={pixel}><div class=w><a href='#1'>Uncovered late</a><i id=late></i></div><div class=w><a href='#2'>Stays covered</a><i></i></div>"
                        f"<p>One</p><img loading=lazy alt='' src={pixel}><p>Two</p></main>"
                        "<script>document.querySelector('a').addEventListener('focus', () => setTimeout(() => late.remove(), 200))</script>", encoding="utf-8")
        out = tool("audit_page.mjs", page, "--viewports", "1440x900", "--no-reduced", "--out", Path(self.tmp, "late"), "--wait", "200", "--scroll-shots", "1", "--focus-steps", "2", "--plan-tiles", "2", "--json")
        self.assertEqual(out.returncode, 0, out.stderr[-600:])
        report = json.loads(Path(self.tmp, "late", "report.json").read_text(encoding="utf-8"))
        self.assertEqual(report["focus"]["obscured"], ['a "Stays covered"'])
        self.assertGreater(report["viewports"][0]["scrollYAfter"], 500, "the facts are read from a scrolled page, or this proves nothing")
        self.assertEqual(report["viewports"][0]["images"]["lazyAboveFold"], 1, "the one at the top, not the one the audit has scrolled to")


@needs_browser
class WideSheet(Rendered):
    def test_a_row_wider_than_the_window_wraps_instead_of_repeating(self):
        folder = Path(self.tmp, "wide")
        folder.mkdir(exist_ok=True)
        page = Path(self.tmp, "white.html")
        page.write_text("<!doctype html><title>w</title><body style='margin:0;background:#fff'>")
        code = f"""
import {{ launch }} from '{(Path(ROOT) / "skills/form-and-force/scripts/browser.mjs").as_uri()}';
const b = await launch('t'), p = await b.newPage({{ viewport: {{ width: 1440, height: 900 }} }});
await p.goto('{page.as_uri()}'); for (let i = 0; i < 14; i++) await p.screenshot({{ path: '{folder}/w-' + String(i).padStart(2, '0') + '.png' }}); await b.close();"""
        made = subprocess.run([NODE, "--input-type=module", "-e", code], capture_output=True, text=True)
        self.assertEqual(made.returncode, 0, made.stderr)
        sheet = Path(self.tmp, "wide.jpg")
        self.assertEqual(tool("contact_sheet.mjs", folder, "--out", sheet).returncode, 0)
        self.assertLessEqual(jpeg_size(sheet)[0], 4000)


HELD = """<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Held</title><meta name="viewport" content="width=device-width"><style>
body{margin:0;font:18px/1.5 Georgia,serif}.scene{height:340vh}.stage{position:sticky;top:0;height:100vh;overflow:clip;display:grid;place-content:center}.stage p{grid-area:1/1;visibility:hidden}.stage p.on{visibility:visible}
.mask{overflow:%s;margin:60px 20px;height:52px}.mask h2{margin:0;font-size:40px;line-height:52px;transform:translateY(110%%)}.mask h2.in{transform:none;transition:transform 1s cubic-bezier(.8,0,.2,1)}section{min-height:90vh}
</style></head><body><main><h1>One scene, three captions</h1><div class="scene"><div class="stage"><p>The first caption</p><p>The second caption</p><p>The third caption</p></div></div>
<section><div class="mask"><h2>A line that rises</h2></div></section></main><script>
const s=document.querySelector('.scene'),ps=[...document.querySelectorAll('.stage p')],h=document.querySelector('h2');
const f=()=>{const p=Math.min(1,Math.max(0,-s.getBoundingClientRect().top/(s.offsetHeight-innerHeight))),k=p<.58?0:p<.67?1:2;ps.forEach((n,i)=>n.classList.toggle('on',i===k&&!(%s)))};addEventListener('scroll',f);f();
new IntersectionObserver((e)=>{const seen=e.at(-1).isIntersecting;%s}).observe(h.parentElement);
</script></body></html>"""


@needs_browser
class HeldScenes(Rendered):
    """A caption with a short turn in a scene held by position: sticky, and a line still rising, are not defects. What stays hidden or cut is."""

    def seen(self, name, mask, never, rise):
        page = Path(self.tmp, f"{name}.html")
        page.write_text(HELD % (mask, never, rise))
        out = tool("audit_page.mjs", page, "--out", Path(self.tmp, name), "--wait", "200", "--viewports", "390x844", "--scroll-shots", "1", "--focus-steps", "1", "--plan-tiles", "2", "--no-reduced", "--json")
        return self.json(out)[0]["viewports"][0]

    def test_captions_that_take_turns_and_a_line_that_rises_are_whole(self):
        view = self.seen("held", "clip", "false", "h.classList.toggle('in',seen)")
        self.assertEqual((view["unrevealed"]["count"], view["unrevealed"]["samples"]), (0, []))
        self.assertEqual(view["clippedText"], [])

    def test_a_screen_is_photographed_when_it_has_come_to_rest(self):
        late = """<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Late</title><meta name="viewport" content="width=device-width"><style>
body{margin:0}h1{position:absolute;margin:0}section{height:100vh}#late{transition:background-color .4s .5s linear}#late.in{background:#101010}</style></head><body><main><h1>One</h1><section></section><section></section><section id="late"></section></main><script>
new IntersectionObserver((e)=>late.classList.toggle('in',e.at(-1).intersectionRatio>.8),{threshold:[0,.8,.95]}).observe(late)</script></body></html>"""
        plans = []
        for name, source in (("late", late), ("always-dark", late.replace('id="late"', 'style="background:#101010"').split("<script>")[0] + "</body></html>")):
            page = Path(self.tmp, f"{name}.html")
            page.write_text(source, encoding="utf-8")
            self.json(tool("audit_page.mjs", page, "--out", Path(self.tmp, name), "--wait", "200", "--viewports", "390x844", "--scroll-shots", "0", "--focus-steps", "0", "--no-reduced", "--json"))
            plans.append(Path(self.tmp, name, "flatplan.jpg"))
        self.assertEqual(self.seen_apart(*plans), 0, "the last screen goes dark half a second after one arrives, and is photographed dark")
        page = Path(self.tmp, "late.html")
        film = tool("motion_strip.mjs", page, "--trigger", "scroll:0-2500", "--frames", "3", "--wait", "200", "--viewport", "390x844", "--out", Path(self.tmp, "late-film"), "--json")
        self.assertEqual(self.json(film)["runs"][0]["frames"][-1][-9:], ", at rest")

    def test_the_first_screen_is_the_top_of_a_page_that_still_glides(self):
        glide = """<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Glide</title><meta name="viewport" content="width=device-width"><style>
body{margin:0;background:#fff}section{height:100vh}#top{background:#101010}h1{margin:0;color:#fff}</style></head><body><main><section id="top"><h1>One</h1></section><section></section><section></section><section></section><section></section></main><script>
let to=0,at=0,on=false;const step=()=>{at+=(to-at)*.04;scrollTo(0,at);if(Math.abs(to-at)>1)requestAnimationFrame(step);else on=false};
addEventListener('wheel',(e)=>{e.preventDefault();if(!on)at=to=scrollY;to=Math.min(document.body.scrollHeight-innerHeight,to+e.deltaY);if(!on){on=true;requestAnimationFrame(step)}},{passive:false})</script></body></html>"""
        plans = []
        for name, source in (("glide", glide), ("plain", glide.split("<script>")[0] + "</body></html>")):
            page = Path(self.tmp, f"{name}.html")
            page.write_text(source, encoding="utf-8")
            view = self.json(tool("audit_page.mjs", page, "--out", Path(self.tmp, name), "--wait", "200", "--viewports", "1024x768", "--scroll-shots", "2", "--plan-tiles", "3", "--focus-steps", "0", "--no-reduced", "--json"))[0]["viewports"][0]
            self.assertGreater(view["scrollYAfter"], 300, "the wheel moved it")
            plans.append(Path(self.tmp, name, "flatplan.jpg"))
        self.assertEqual(self.seen_apart(*plans), 0, "dark first, light from there on: the first picture is the top, not where the glide had got to")

    def test_the_sheets_a_juror_gets_do_not_say_where_the_page_is(self):
        sheets = []
        for name in ("one", "the-second-round"):
            page = Path(self.tmp, name, "index.html")
            page.parent.mkdir()
            page.write_text('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Same</title><style>body{margin:0}section{height:100vh;background:#ddd}</style></head><body><main><h1>One</h1><section></section><section></section></main></body></html>', encoding="utf-8")
            out = tool("audit_page.mjs", page, "--out", Path(self.tmp, name, "look"), "--wait", "100", "--viewports", "390x844", "--scroll-shots", "0", "--plan-tiles", "2", "--focus-steps", "0", "--no-reduced", "--json")
            self.json(out)
            sheets.append([Path(self.tmp, name, "look", f) for f in ("first.jpg", "flatplan.jpg")])
        for one, two in zip(*sheets):
            self.assertEqual(self.seen_apart(one, two), 0, f"one page at two addresses gives two different pictures: {one.name}")

    def test_a_caption_whose_turn_never_comes_and_a_line_that_stays_cut_are_named(self):
        view = self.seen("stuck", "hidden", "i===1", "h.style.transform='translateY(40%)'")
        self.assertEqual(view["unrevealed"]["count"], 1)
        self.assertIn("The second caption", view["unrevealed"]["samples"][0])
        self.assertEqual([c["text"] for c in view["clippedText"]], ["A line that rises"])

    def test_a_letter_drawn_out_of_slices_is_not_cut_off(self):
        page = Path(self.tmp, "slices.html")
        page.write_text("""<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Slices</title><meta name="viewport" content="width=device-width"><style>body{margin:0}
header{height:420px;overflow:hidden;position:relative}h1{margin:0;font:80px/1 sans-serif}h1 i{position:absolute;left:20px;top:40px;clip-path:inset(0 0 60% 0);font-style:normal}h1 i+i{transform:scaleY(40);transform-origin:0 50%;clip-path:inset(50% 0 48% 0)}</style></head>
<body><header><h1><span style="position:absolute;width:1px;height:1px;overflow:hidden">T</span><span aria-hidden="true"><i>T</i><i>T</i></span></h1></header></body></html>""")
        out = tool("audit_page.mjs", page, "--out", Path(self.tmp, "slices"), "--wait", "100", "--viewports", "390x844", "--scroll-shots", "0", "--focus-steps", "0", "--plan-tiles", "2", "--no-reduced", "--json")
        self.assertEqual(self.json(out)[0]["viewports"][0]["clippedText"], [])


@needs_browser
class InteractionCheck(Rendered):
    """The inventory played on a sound page and on one with planted defects."""

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        plan = Path(ROOT, "tests", "fixtures", "interactions", "harbour.json")
        cls.reports = {}
        for name in ("interactions-sound", "interactions-broken"):
            out = tool("interaction_check.mjs", PAGES / f"{name}.html", "--plan", plan, "--out", Path(cls.tmp, name), "--json")
            cls.reports[name] = (out.returncode, json.loads(out.stdout) if out.stdout.lstrip().startswith("{") else None, out.stderr)

    def failures(self, name):
        _, report, _ = self.reports[name]
        runs = {(r["id"], r["viewport"], r["motion"]): " | ".join(r["failures"]) for r in report["interactions"] if r["status"] == "FAIL"}
        probes = [f"{p['id']}: {p['text']}" for p in report["probes"] if p["status"] == "FAIL"]
        return runs, probes

    def test_the_sound_page_passes_everything(self):
        code, report, err = self.reports["interactions-sound"]
        self.assertEqual(code, 0, err[-600:] or json.dumps(report, indent=1)[:2000])
        self.assertEqual(report["status"], "PASS")
        self.assertEqual(report["summary"]["passed"], report["summary"]["interactions"])
        self.assertTrue(any(r["motion"] == "reduced" for r in report["interactions"]), "reduced motion was not run")
        self.assertTrue(any(p["status"] == "PASS" and p["id"].startswith("disclosure") for p in report["probes"]))
        self.assertTrue(Path(report["dir"], "interactions.json").is_file())

    def test_every_planted_defect_is_found(self):
        code, report, _ = self.reports["interactions-broken"]
        self.assertEqual((code, report["status"]), (1, "FAIL"))
        runs, probes = self.failures("interactions-broken")
        text = " || ".join([*runs.values(), *probes])
        self.assertIn(("work-route", "1280x800", "full"), runs)
        self.assertRegex(text, r"grew|→", "the route's listeners and observers grow every cycle")
        self.assertTrue(any(p.startswith("handlers") for p in probes), "the menu is initialised twice")
        self.assertTrue(any(p.startswith("reveal") and "reduced" not in p for p in probes), "the .late reveal is never observed")
        self.assertTrue(any(p.startswith("reveal") and "reduced motion" in p for p in probes), "reduced motion leaves content hidden")
        self.assertTrue(any(p.startswith("disclosure") for p in probes), "the accordion's state and its panel disagree")
        self.assertTrue(any(p.startswith("tabs") for p in probes), "the tabs ignore the arrow keys")
        self.assertTrue(any(p.startswith("dialog") for p in probes), "the dialog keeps no focus and ignores Escape")

    def test_a_failure_leaves_a_picture(self):
        _, report, _ = self.reports["interactions-broken"]
        shots = [r["shot"] for r in report["interactions"] if r.get("shot")]
        self.assertTrue(shots and all(Path(s).is_file() for s in shots))

    def test_an_opening_is_not_called_a_loop_at_rest_and_a_still_version_can_be_stated(self):
        page = Path(self.tmp, "opening.html")
        loop = "<!doctype html><html lang=en><title>t</title><main><button id=b onclick=\"this.dataset.on=1\">Go</button></main><script>const a=performance.now();(function f(t){if(%s)requestAnimationFrame(f)})(a)</script>"
        plan = Path(self.tmp, "opening.json")
        step = {"id": "go", "do": ["click:#b"], "expect": ["attr:#b[data-on=1]"], "repeat": 1, "interrupt": False}
        plan.write_text(json.dumps({"interactions": [{**step, "reduced": "Both states are shown as two still pictures."}]}))
        for until, noted in (("t-a<4200", False), ("true", True)):
            page.write_text(loop % until)
            out = tool("interaction_check.mjs", page, "--plan", plan, "--viewports", "1280x800", "--out", Path(self.tmp, f"opening-{noted}"), "--json")
            report = json.loads(out.stdout)
            self.assertEqual(any(p["id"] == "idle" for p in report["probes"]), noted, until)
            still = [r for r in report["interactions"] if r["motion"] == "reduced"]
            self.assertEqual([r["status"] for r in still], ["NOT RUN"])
            self.assertIn("two still pictures", still[0]["notes"][0])
        plan.write_text(json.dumps({"interactions": [{**step, "reduced": False}]}))
        self.assertEqual(tool("interaction_check.mjs", page, "--plan", plan).returncode, 2, "the exception has to say why")

    def test_an_interaction_for_one_width_is_run_there_or_reported_as_not_run(self):
        plan = json.loads(Path(ROOT, "tests", "fixtures", "interactions", "harbour.json").read_text())
        plan["interactions"][0]["viewports"] = ["390x844"]
        plan["interactions"][1]["viewports"] = ["375x812"]
        plan["interactions"][1]["repeat"] = 1
        path = Path(self.tmp, "narrow.json")
        path.write_text(json.dumps(plan))
        out = tool("interaction_check.mjs", PAGES / "interactions-sound.html", "--plan", path, "--viewports", "1280x800,390x844",
                   "--no-probes", "--out", Path(self.tmp, "narrow"), "--json")
        report = json.loads(out.stdout)
        runs = {(r["id"], r["viewport"], r["motion"]): r["status"] for r in report["interactions"]}
        self.assertEqual(runs.get(("menu", "390x844", "reduced")), "PASS", "the reduced run goes to the widths the interaction is for")
        self.assertEqual(runs.get(("work-route", "375x812", "full")), "NOT RUN", "an interaction no width reached is not passed in silence")
        self.assertEqual(report["summary"]["notRun"], 1)

    def test_refusals_need_no_browser_time(self):
        self.assertEqual(tool("interaction_check.mjs", PAGES / "interactions-sound.html", "--repeat", "0").returncode, 2)
        self.assertEqual(tool("interaction_check.mjs", PAGES / "interactions-sound.html", "--plan", Path(self.tmp, "missing.json")).returncode, 2)
        self.assertEqual(tool("interaction_check.mjs", PAGES / "interactions-sound.html", "--bogus").returncode, 2)
        template = json.loads(tool("interaction_check.mjs", "template").stdout)
        self.assertTrue(template["interactions"])


@needs_browser
class PagesThatAreNotThere(Rendered):
    """The browser draws an error page for a missing one. That picture is evidence of nothing."""

    def test_an_error_page_is_neither_audited_nor_filmed(self):
        class Nothing(http.server.BaseHTTPRequestHandler):
            def do_GET(self):
                self.send_error(404)

            def log_message(self, *a):
                pass
        with http.server.ThreadingHTTPServer(("127.0.0.1", 0), Nothing) as server:
            threading.Thread(target=server.serve_forever, daemon=True).start()
            url = f"http://127.0.0.1:{server.server_address[1]}/gone"
            audit = tool("audit_page.mjs", url, "--viewports", "1440x900", "--wait", "100", "--no-reduced", "--out", Path(self.tmp, "gone"))
            film = tool("motion_strip.mjs", url, "--trigger", "load", "--wait", "100", "--out", Path(self.tmp, "film"))
            server.shutdown()
        self.assertEqual(audit.returncode, 1, audit.stdout[-400:] + audit.stderr[-400:])
        self.assertNotEqual(film.returncode, 0, film.stdout[-400:])
        self.assertIn("answered 404", film.stdout + film.stderr)
        self.assertNotIn("    at ", film.stderr)


class WithoutABrowser(unittest.TestCase):
    def test_a_film_may_be_drawn_on_the_graphics_chip_and_only_when_asked(self):
        code = f"import {{ glArgs }} from {json.dumps((Path(ROOT) / 'skills/form-and-force/scripts/browser.mjs').as_uri())}; console.log(JSON.stringify([['gpu', 'darwin'], ['gpu', 'linux'], ['gpu', 'win32'], ['', 'darwin'], ['gpu', 'sunos']].map((a) => glArgs(...a)[0])));"
        out = subprocess.run([NODE, "--input-type=module", "-e", code], capture_output=True, text=True, timeout=60)
        self.assertEqual(out.returncode, 0, out.stderr)
        soft = "--use-angle=swiftshader"
        self.assertEqual(json.loads(out.stdout), ["--use-angle=metal", "--use-angle=gl-egl", "--use-angle=d3d11", soft, soft], "without a word, and where no chip is known, every machine draws the same")

    """What the rendered tools do when Playwright is absent: say so, install nothing, exit 2."""

    @unittest.skipUnless(NODE, "node not installed")
    def test_missing_playwright_is_an_instruction_not_a_crash(self):
        with tempfile.TemporaryDirectory() as empty, tempfile.TemporaryDirectory() as cache:
            # A machine that ran `browser.mjs setup` has Playwright in the user cache: point the cache elsewhere.
            # One with a global install has it on NODE_PATH, or in the ~/.node_modules Node also searches.
            env = {**{k: v for k, v in os.environ.items() if k not in ("FF_PLAYWRIGHT_DIR", "NODE_PATH")},
                   "XDG_CACHE_HOME": cache, "HOME": cache, "USERPROFILE": cache}
            for script, args in (("audit_page.mjs", [PAGES / "directed.html"]), ("look.mjs", [PAGES / "directed.html"]),
                                 ("motion_strip.mjs", [PAGES / "directed.html", "--trigger", "load"]), ("contact_sheet.mjs", [empty]),
                                 ("interaction_check.mjs", [PAGES / "directed.html"])):
                out = run([NODE, str(SCRIPTS / script), *map(str, args)], env=env, cwd=empty)
                self.assertEqual(out.returncode, 2, script)
                self.assertIn("Playwright not found", out.stderr, script)
                self.assertIn("not globally", out.stderr, script)
                self.assertNotIn("    at ", out.stderr, f"{script} printed a stack trace")
            self.assertEqual(os.listdir(empty), [], "nothing may be written or installed")


if __name__ == "__main__":
    unittest.main()
