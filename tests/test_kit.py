# SPDX-License-Identifier: MIT
"""The kit: the catalogue says what is on disk, a need finds its part, what is not a part says so, and `add` leaves a
project with files that run."""
import json
import re
import shutil
import tempfile
import unittest
from pathlib import Path

from support import KIT, NODE, SCRIPTS, SKILL, load, node, require, run

CATALOG = load(SCRIPTS / "catalog.json")["entries"]
PARTS = [e for e in CATALOG if e["kind"] in ("moment", "surface")]
PAGES = [e for e in CATALOG if e["kind"] in ("section", "composition")]


class Catalogue(unittest.TestCase):
    def test_every_entry_says_what_somebody_choosing_needs(self):
        ids = [e["id"] for e in CATALOG]
        self.assertEqual(len(ids), len(set(ids)))
        for e in CATALOG:
            with self.subTest(e["id"]):
                for field in ("name", "job", "principle", "needs", "not", "reduced", "narrow"):
                    self.assertTrue(e[field].strip(), field)
                self.assertTrue((SKILL / e["source"]).is_file(), e["source"])
                self.assertLessEqual(set(e.get("uses", []) + e.get("avoidWith", [])), set(ids))
        on_disk = {f.stem for d in ("moments", "surfaces", "sections", "compositions") for f in (KIT / d).iterdir()} - {"gl", "ground", "stage", "shapes"}
        self.assertEqual(on_disk, set(ids), "nothing lies in the kit that cannot be found, and nothing is promised that is not there")

    def test_the_loader_knows_the_surfaces_and_a_page_plays_every_part(self):
        loader = (KIT / "ff-kit.js").read_text(encoding="utf-8")
        routed = set(re.findall(r"'([^']+)'", re.search(r"const SURFACES = new Set\(\[([^\]]+)\]\)", loader).group(1)))
        self.assertEqual(routed, {p["id"] for p in PARTS if p["kind"] == "surface"})
        pages = "".join(g.read_text(encoding="utf-8") for g in [*KIT.glob("gallery*.html"), *(KIT / "sections").glob("*.html")])
        self.assertEqual(set(re.findall(r'data-ff="([a-z-]+)"', pages)), {p["id"] for p in PARTS})

    def test_every_part_can_be_mounted_and_taken_down(self):
        for p in PARTS:
            src = (SKILL / p["source"]).read_text(encoding="utf-8")
            with self.subTest(p["id"]):
                self.assertIn("export const meta", src)
                self.assertRegex(src, r"export default (?:async )?function mount")
                for helper, made in (("stage", "hold(el, lib"), ("ground", "return ground(el, o, lib")):      # the shared stage and grounds clean up for the parts on them
                    if f"from './{helper}.js'" in src and made in src:
                        src = ((SKILL / p["source"]).parent / f"{helper}.js").read_text(encoding="utf-8")
                self.assertRegex(src, r"destroy(?:\(\)|\s*:)")
                self.assertIn(f'data-ff="{p["id"]}"', p["markup"])

    def test_no_stylesheet_holds_a_rule_cut_in_half(self):
        """A browser drops a broken rule without a word. One lost line let headings show before their entrance."""
        for path in sorted(p for p in KIT.rglob("*") if p.suffix in (".css", ".html")):
            text = path.read_text(encoding="utf-8")
            sheets = [text] if path.suffix == ".css" else re.findall(r"<style[^>]*>(.*?)</style>", text, re.S)
            for css in (re.sub(r"/\*.*?\*/", " ", s, flags=re.S) for s in sheets):
                with self.subTest(path.name):
                    self.assertEqual(css.count("{"), css.count("}"), "every rule is closed")
                    self.assertEqual(re.findall(r".{0,60},\s*[@{}]", css), [], "no list of selectors ends in a comma")
        held = re.search(r"([^{}]*)\{ visibility: hidden; \}", (KIT / "ff-kit.css").read_text(encoding="utf-8")).group(1)
        for part in ("lines-mask", "clip-reveal", "assemble", "grid-entrance", "liquid-mark", "written"):
            self.assertIn(f'[data-ff="{part}"]', held, "hidden until its entrance")
            self.assertRegex(held, rf'\[data-ff="{part}"\][^,]*\[data-ff-held\]|:is\([^)]*\[data-ff="{part}"\][^)]*\)\[data-ff-held\]', "and in a view that is mounted later")

    def test_the_kit_has_no_look_to_hand_on(self):
        self.assertFalse(list(SKILL.glob("assets/kit/experiences/*")), "whole pages are not shipped: they get copied")
        for e in CATALOG:
            self.assertNotIn("registers", e, "nothing here ranks a part by the taste of a page")


@require(NODE, "node")
class Command(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp(prefix="ff-kit-"))
        self.addCleanup(shutil.rmtree, self.dir, True)

    def found(self, need, *args):
        out = node("kit.mjs", "find", need, "--json", *args)
        self.assertEqual(out.returncode, 0, out.stderr)
        return [e["id"] for e in json.loads(out.stdout or "[]")] if out.stdout.startswith("[") else []

    def test_a_need_in_plain_words_finds_its_part(self):
        for need, wanted in (("dissolve between pictures", "image-dissolve"), ("horizontal project gallery", "horizontal-track"), ("3d object", "studio"),
                             ("headline arrives by line", "lines-mask"), ("map", "folded-plan"), ("archive of works sorted by year", "sorted-by-the-question"),
                             ("a preloader that turns into the hero", "opening"), ("liquid logo", "liquid-mark"), ("handwritten signature", "written"), ("carousel of cut-out objects", "procession"),
                             ("3d carousel of photographs", "coil"), ("custom cursor with a label", "hand-label"), ("wave between two sections", "waterline"), ("kinetic poster type", "tall-lines"),
                             ("a loader where water gathers into the brand name", "liquid-mark"), ("autograph of the founder", "written"), ("cylinder gallery", "coil"), ("cutlery moving on a conveyor belt", "procession")):
            self.assertIn(wanted, self.found(need, "--n", "5"), need)
        self.assertTrue(all(i in {e["id"] for e in PAGES if e["kind"] == "section"} for i in self.found("price", "--kind", "section")))

    def test_every_part_is_known_by_the_words_people_use(self):
        for e in PARTS:
            self.assertGreaterEqual(len(e.get("also", "").split(",")), 3, e["id"])
        said = node("kit.mjs", "find", "let people look closely at a painting", "--n", "2").stdout
        self.assertIn("Further off, by name:", said, "a word search misses meanings; the names let the reader find them")

    def test_what_the_kit_cannot_do_is_said(self):
        out = node("kit.mjs", "find", "zzzz qqqq")
        self.assertEqual(out.returncode, 0)
        self.assertIn("Write it yourself", out.stdout)
        out = node("kit.mjs", "show", "nothing-like-it")
        self.assertEqual(out.returncode, 2)
        self.assertIn("kit.mjs find", out.stderr)

    def test_a_page_to_read_is_shown_with_its_file_and_a_way_to_look(self):
        out = node("kit.mjs", "show", "cut-through-the-wall").stdout
        self.assertIn("cut-through-the-wall.html", out)
        self.assertIn("look.mjs", out)
        self.assertIn("belong to an example", out)

    def test_add_copies_the_parts_and_a_bundle_that_parses(self):
        ids = [p["id"] for p in PARTS]
        out = node("kit.mjs", "add", *ids, "--to", self.dir / "ff-kit", cwd=self.dir)
        self.assertEqual(out.returncode, 0, out.stderr)
        bundle = self.dir / "ff-kit" / "ff-kit.bundle.js"
        check = run([NODE, "--check", str(bundle)])
        self.assertEqual(check.returncode, 0, check.stderr)
        text = bundle.read_text(encoding="utf-8")
        for i in ids:
            self.assertIn(f'__ffParts["{i}"]', text)
        self.assertNotRegex(text, r"(?m)^import ", "a classic script cannot import")

    def test_add_takes_a_list_however_the_shell_passes_it(self):
        out = node("kit.mjs", "add", "lines-mask clip-reveal,compare", "compare", cwd=self.dir)
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertEqual({p.stem for p in (self.dir / "ff-kit" / "moments").glob("*.js")}, {"lines-mask", "clip-reveal", "compare"})
        self.assertFalse((self.dir / "ff-kit" / "placeholders").exists(), "no stand-in picture goes into a project")

    def test_show_gives_markup_that_works_from_disk_and_in_an_app(self):
        out = node("kit.mjs", "show", "menu-overlay").stdout
        for needed in ("ff-kit.bundle.js", "data-ff-menu-toggle", "scope(ref.current)"):
            self.assertIn(needed, out)


if __name__ == "__main__":
    unittest.main()
