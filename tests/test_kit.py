# SPDX-License-Identifier: MIT
"""The kit: the catalogue says what is on disk, a need finds its part, what is not a part says so, and `add` leaves a
project with files that run."""
import json
import re
import shutil
import tempfile
import unittest
from pathlib import Path

from support import KIT, NODE, SCRIPTS, SKILL, load, needs_browser, node, require, run

BOOK = load(SCRIPTS / "catalog.json")
CATALOG, RETIRED = BOOK["entries"], BOOK["retired"]
PLACES = set("opening first about services work story product words data proof way between action end ground".split())
PARTS = [e for e in CATALOG if e["kind"] in ("moment", "surface")]
PAGES = [e for e in CATALOG if e["kind"] == "section"]


class Catalogue(unittest.TestCase):
    def test_every_entry_says_in_one_plain_sentence_what_one_sees(self):
        """The reader ranks what `find` lists by this sentence, so it says what happens and does not praise."""
        for e in CATALOG:
            with self.subTest(e["id"]):
                self.assertTrue(30 <= len(e["does"]) <= 230, len(e["does"]))
                self.assertNotIn(e["name"].lower(), e["does"].lower(), "the sentence explains the name")
                self.assertNotRegex(e["does"].lower(), r"\b(stunning|beautiful|elegant|premium|amazing|unique|immersive|seamless)\b")

    def test_every_entry_says_what_somebody_choosing_needs(self):
        ids = [e["id"] for e in CATALOG]
        self.assertEqual(len(ids), len(set(ids)))
        for e in CATALOG:
            with self.subTest(e["id"]):
                for field in ("name", "job", "principle", "needs", "not", "reduced", "narrow"):
                    self.assertTrue(e[field].strip(), field)
                for field, least in (("also", 5), ("asks", 2)):      # the words of somebody who does not know its name, and what they want it for
                    self.assertGreaterEqual(len(re.split("[,;]", e[field])), least, field)
                self.assertTrue(e["place"] and set(e["place"]) <= PLACES, "where in a page it does its work")
                self.assertTrue((SKILL / e["source"]).is_file(), e["source"])
                self.assertLessEqual(set(e.get("uses", []) + e.get("avoidWith", [])), set(ids))
        on_disk = {f.stem for d in ("moments", "surfaces", "sections", "ideas") for f in (KIT / d).iterdir()} - {"gl", "ground", "stage", "shapes", "outline", "loading"}
        self.assertEqual(on_disk, set(ids), "nothing lies in the kit that cannot be found, and nothing is promised that is not there")

    def test_every_entry_says_what_it_stands_for(self):
        """`kit.mjs for` finds by this: what a subject does, how it feels, who it is. An entry without it is overlooked."""
        kit = (SCRIPTS / "kit.mjs").read_text(encoding="utf-8")
        about = set(re.findall(r"^  (\w+): \['", kit[kit.index("export const ABOUT"):kit.index("const CARRY")], re.M))
        self.assertEqual(len(about), 17)
        for e in CATALOG:
            with self.subTest(e["id"]):
                verbs, *rest = [x.strip() for x in e["means"].split(";")]
                self.assertGreaterEqual(len(rest), 1, "verbs; what it is about and how it feels; for whom")
                self.assertGreaterEqual(len(e["means"].split()), 6)
                self.assertLessEqual(len(e["means"].split()), 40, "an entry that means everything means nothing")
                self.assertLessEqual(set(e.get("about", [])), about)
                if e.get("voice") == "loud" or e["kind"] == "idea":
                    self.assertTrue(e.get("about"), "it can carry a page, so it is about something")
        for k in about:
            self.assertTrue(8 <= sum(k in e.get("about", []) for e in CATALOG) <= 15, k)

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
                for helper, made in (("stage", "hold(el, lib"), ("ground", "ground(el, ")):      # the shared stage and grounds clean up for the parts on them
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
        for part in ("liquid-mark", "written"):
            self.assertIn(f'[data-ff="{part}"]', held, "hidden until its entrance")
            self.assertRegex(held, rf'\[data-ff="{part}"\][^,]*\[data-ff-held\]|:is\([^)]*\[data-ff="{part}"\][^)]*\)\[data-ff-held\]', "and in a view that is mounted later")

    def test_what_left_the_kit_is_gone_and_says_where_to_go(self):
        """A part that was taken out must not come back by a file, a style, a pairing or a sentence in the skill."""
        ids, atlas = {e["id"] for e in CATALOG}, "\n".join(p.read_text(encoding="utf-8") for p in (SKILL / "references").glob("*.md"))
        self.assertGreater(len(RETIRED), 50)
        self.assertFalse(ids & set(RETIRED))
        files = {f.stem for f in KIT.rglob("*") if f.is_file()}
        source = "\n".join(f.read_text(encoding="utf-8") for f in KIT.rglob("*") if f.suffix in (".html", ".css", ".js"))
        for gone, why in RETIRED.items():
            with self.subTest(gone):
                self.assertNotIn(gone, files)
                self.assertNotRegex(source, rf'data-ff="{gone}"')
                self.assertNotIn(f"`{gone}`", atlas)
                self.assertTrue(why["was"] and why["words"] and why["now"])
                for section in re.findall(r"references/([a-z-]+)\.md section (\d+)", why["now"]):
                    self.assertRegex((SKILL / "references" / f"{section[0]}.md").read_text(encoding="utf-8"), rf"(?m)^## {section[1]}\. ")
        for page in (KIT / "sections").glob("*.html"):
            for names in re.findall(r"Pairs with ([^.]*)\.", page.read_text(encoding="utf-8")):
                self.assertLessEqual(set(re.split(r",\s*", names)), ids, page.name)

    def test_every_stand_in_picture_is_used_and_can_be_told_from_a_real_one(self):
        pages = "".join(p.read_text(encoding="utf-8") for p in KIT.rglob("*.html"))
        for f in (KIT / "placeholders").glob("*.svg"):
            with self.subTest(f.name):
                self.assertIn(f"placeholders/{f.name}", pages, "a picture nobody shows is left over")
                self.assertIn("<title>Placeholder: ", f.read_text(encoding="utf-8")[:600], "kit.mjs check knows it by its title")

    def test_every_photograph_is_used_credited_and_free(self):
        """The examples are played with real photographs. Each may be used by anybody, and none is there for nothing."""
        pages = "".join(p.read_text(encoding="utf-8") for p in KIT.rglob("*.html"))
        credits = {p["file"]: p for p in load(KIT / "photographs" / "credits.json")["photographs"]}
        self.assertEqual({f.name for f in (KIT / "photographs").glob("*.webp")}, set(credits))
        for name, c in credits.items():
            with self.subTest(name):
                self.assertRegex(name, r"^sample-", "kit.mjs check knows it by its name")
                self.assertIn(name, pages, "a picture nobody shows is left over")
                self.assertIn(c["licence"], ("CC0 1.0", "Public domain"))
                self.assertTrue(c["by"].strip() and c["page"].startswith("https://") and c["shows"].strip())
                self.assertEqual(webp_size((KIT / "photographs" / name).read_bytes()), (c["width"], c["height"]))

    def test_the_overview_shows_the_whole_kit(self):
        """What is looked at first has to be complete: node tooling/kit_overview.mjs makes it again."""
        index = load(KIT / "overview" / "index.json")
        self.assertEqual(sorted(i for ids in index.values() for i in ids), sorted(e["id"] for e in CATALOG))
        self.assertEqual(set(index), {f.name for f in (KIT / "overview").glob("*.jpg")})

    def test_every_part_says_how_much_of_a_page_it_asks_for(self):
        self.assertEqual({p["voice"] for p in PARTS}, {"loud", "scene", "quiet"})
        self.assertFalse([e["id"] for e in PAGES if "voice" in e], "a page to read is not mounted")

    def test_the_kit_has_no_look_to_hand_on(self):
        self.assertFalse(list(SKILL.glob("assets/kit/experiences/*")), "whole pages are not shipped: they get copied")
        for e in CATALOG:
            self.assertNotIn("registers", e, "nothing here ranks a part by the taste of a page")


def webp_size(b):
    if b[12:16] == b"VP8 ":
        return (int.from_bytes(b[26:28], "little") & 0x3FFF, int.from_bytes(b[28:30], "little") & 0x3FFF)
    if b[12:16] == b"VP8L":
        n = int.from_bytes(b[21:25], "little")
        return ((n & 0x3FFF) + 1, ((n >> 14) & 0x3FFF) + 1)
    return (int.from_bytes(b[24:27], "little") + 1, int.from_bytes(b[27:30], "little") + 1)


@require(NODE, "node")
class Command(unittest.TestCase):
    def test_a_whole_plan_can_be_asked_for_at_once(self):
        needs = ["the wait becomes the name", "a customer portal with invoices and tickets", "the hero picture goes on into the next section"]
        out = node("kit.mjs", "find", *needs)
        self.assertEqual(out.returncode, 0, out.stderr)
        parts = [out.stdout.index(f'"{n}"') for n in needs]
        self.assertEqual(parts, sorted(parts), "each need is answered under its own words")
        self.assertIn("staged-subject", out.stdout[parts[2]:])
        got = json.loads(node("kit.mjs", "find", *needs, "--json").stdout)
        self.assertEqual([g["need"] for g in got], needs)
        self.assertEqual(node("kit.mjs", "find", "hanging", "threads", "--json").stdout, node("kit.mjs", "find", "hanging threads", "--json").stdout, "loose words are one need")

    def test_show_says_what_a_part_does_and_where_its_source_is(self):
        out = node("kit.mjs", "show", "staged-subject").stdout
        self.assertIn(next(e["does"] for e in CATALOG if e["id"] == "staged-subject"), out)
        path = re.search(r"Read it:\s+(\S+\.js)", out)
        self.assertTrue(path and Path(path[1]).is_file(), out)

    def setUp(self):
        self.dir = Path(tempfile.mkdtemp(prefix="ff-kit-"))
        self.addCleanup(shutil.rmtree, self.dir, True)

    def found(self, need, *args):
        out = node("kit.mjs", "find", need, "--json", *args)
        self.assertEqual(out.returncode, 0, out.stderr)
        return [e["id"] for e in json.loads(out.stdout or "[]")] if out.stdout.startswith("[") else []

    def test_a_need_in_plain_words_finds_its_part(self):
        """A few by the command itself; tests/test_kit_search.py measures the search with many more."""
        for need, wanted in (("dissolve between pictures", "image-dissolve"), ("horizontal project gallery", "long-take"), ("3d object", "studio"),
                             ("text that runs round an object", "flow-round"), ("walk through the wall into the room", "pass-through"), ("page transitions", "page-transition"), ("map", "folded-plan"), ("archive of works, one opens a file", "drawer"),
                             ("a preloader that turns into the hero", "opening"), ("liquid logo", "liquid-mark"), ("handwritten signature", "written"), ("carousel of cut-out objects", "procession"),
                             ("3d carousel of photographs", "coil"), ("custom cursor with a label", "hand-label"), ("wave between two sections", "waterline"), ("kinetic poster type", "tall-lines"),
                             ("a loader where water gathers into the brand name", "liquid-mark"), ("autograph of the founder", "written"), ("cylinder gallery", "coil"), ("cutlery moving on a conveyor belt", "procession"),
                             ("water seen from above", "pool-light"), ("the shadow of a tree on a wall", "window-light"), ("a stone carving under a lamp", "raking-light"), ("price depends on people and nights", "live-sentence")):
            self.assertIn(wanted, self.found(need, "--n", "5"), need)
        self.assertTrue(all(i in {e["id"] for e in PAGES if e["kind"] == "section"} for i in self.found("price", "--kind", "section")))

    def test_every_part_is_known_by_the_words_people_use(self):
        for e in PARTS:
            self.assertGreaterEqual(len(e.get("also", "").split(",")), 3, e["id"])
        said = node("kit.mjs", "find", "show how our app organises groceries", "--n", "2").stdout
        self.assertIn("Further off, by its words:", said, "a word search misses meanings; what the next ones do lets the reader find them")

    def test_a_place_in_the_page_brings_what_does_its_work_there(self):
        said = node("kit.mjs", "find", "what could the last screen of the site be").stdout
        self.assertIn("The end of the page", said)
        for i in ("bar-to-end", "lit-windows"):
            self.assertIn(i, said)

    def test_the_whole_kit_can_be_seen_at_once(self):
        out = node("kit.mjs", "look")
        self.assertEqual(out.returncode, 0, out.stderr)
        for e in CATALOG:
            asks = {"section": "a whole screen to take apart", "idea": f"experiment, {e['place'][0]}"}.get(e["kind"]) or e["voice"]
            self.assertIn(f"  {e['id']} ({asks}): {e['does']}", out.stdout)
        self.assertEqual(out.stdout.count("OPEN WITH READ: "), len(list((KIT / "overview").glob("*.jpg"))))

    def test_a_session_that_cuts_an_answer_short_still_learns_that_there_are_pictures(self):
        """Three paid sessions read `look` through head, and the pictures stood below what they kept: none of them ever saw the kit."""
        env = {"FF_LIBRARY": str(self.dir / "library")}
        self.assertLess(node("kit.mjs", "look").stdout.rindex("OPEN WITH READ: "), 1500)
        for command in (("find", "a wet road under a lamp"), ("for", "a distillery: years of waiting in the dark", "a night train")):
            blind = node("kit.mjs", *command, env={**env, "FF_CHROMIUM_PATH": "/nowhere/chrome", "FF_PLAYWRIGHT_DIR": "/nowhere"}).stdout
            first = re.match(r"OPEN WITH READ: (\S+\.jpg)  \(([\w-]+(?:, [\w-]+)*)\)\n", blind)
            self.assertTrue(first and Path(first[1]).is_file(), blind[:300])
            for name in first[2].split(", "):
                self.assertIn(f"{name} (", blind[first.end():], "what is shown is spoken of below")
            words = node("kit.mjs", *command, "--words", env=env).stdout
            self.assertNotIn("OPEN WITH READ", words)
            self.assertTrue(blind.endswith(words), "the words are the same with and without the pictures")
        self.assertNotIn("OPEN WITH READ", node("kit.mjs", "find", "zzzz qqqq", env=env).stdout, "nothing found, nothing to look at")

    @needs_browser
    def test_the_answers_come_in_one_picture_made_once(self):
        env = {"FF_LIBRARY": str(self.dir / "library")}
        said = node("kit.mjs", "for", "a distillery: years of waiting in the dark", "a night train", env=env).stdout
        got = re.match(r"OPEN WITH READ: (\S+\.jpg)\n", said)
        self.assertTrue(got, said[:300])
        file = Path(got[1])
        self.assertTrue(file.is_relative_to(self.dir), "beside the library the person has chosen")
        made = file.stat().st_mtime_ns
        self.assertGreater(file.stat().st_size, 30000)
        self.assertEqual(node("kit.mjs", "for", "a distillery: years of waiting in the dark", "a night train", env=env).stdout, said)
        self.assertEqual(file.stat().st_mtime_ns, made)

    def test_what_the_kit_cannot_do_is_said(self):
        out = node("kit.mjs", "find", "zzzz qqqq")
        self.assertEqual(out.returncode, 0)
        self.assertIn("It is yours to make", out.stdout)
        out = node("kit.mjs", "show", "nothing-like-it")
        self.assertEqual(out.returncode, 2)
        self.assertIn("kit.mjs find", out.stderr)

    def test_a_need_the_kit_does_not_meet_is_not_padded_with_neighbours(self):
        for need in ("a pricing table with three plans", "testimonials", "newsletter signup form", "software for hospital rotas", "words swimming in lanes at their real speed", "a gap in a night shift"):
            out = node("kit.mjs", "find", need).stdout
            self.assertNotIn("(moment", out, need)
            self.assertNotIn("(surface", out, need)

    def test_an_idea_that_was_taken_out_is_answered_with_what_to_do_instead(self):
        for need in ("headline arrives by line", "before and after", "image trail"):
            self.assertIn("ot kept here on purpose", node("kit.mjs", "find", need).stdout, need)
        for command in ("show", "add"):
            out = node("kit.mjs", command, "pinned-steps", cwd=self.dir)
            self.assertEqual(out.returncode, 2)
            self.assertIn("motion-craft.md section 10", out.stderr)
        self.assertFalse((self.dir / "ff-kit").exists())

    def test_two_loud_parts_on_one_page_are_questioned(self):
        self.assertIn("On one page that is one of them", node("kit.mjs", "add", "coil", "pass-through", cwd=self.dir).stdout)
        self.assertNotIn("On one page that is one of them", node("kit.mjs", "add", "coil", "waterline", "hand-label", "--to", self.dir / "other", cwd=self.dir).stdout)

    def test_a_page_to_read_is_shown_with_its_file_and_a_way_to_look(self):
        out = node("kit.mjs", "show", "sky-from-elsewhere").stdout
        self.assertIn("sky-from-elsewhere.html", out)
        self.assertIn("kit.mjs look sky-from-elsewhere", out)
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

    def test_an_update_keeps_the_parts_a_project_already_has(self):
        """`add` brings a newer loader and stylesheet. What the kit no longer ships must go on working in a site that has it."""
        to = self.dir / "older"
        (to / "moments").mkdir(parents=True); (to / "surfaces").mkdir()
        old = "export const meta = {};\nexport default function mount(el) { el.dataset.old = '1'; return { destroy() {} }; }\n"
        (to / "moments/compare.js").write_text(old); (to / "surfaces/dither.js").write_text(old)
        (to / "ff-kit.css").write_text('/* a { b } */\n[data-ff="compare"] { position: relative; }\n.ff-compare-grip { width: 44px; }\n@media (width > 1px) { [data-ff="dither"] { margin: 0; } }\n[data-ff="coil"] { color: red; }\n')
        for _ in range(2):                                 # and again: nothing is written twice
            out = node("kit.mjs", "add", "tall-lines", "--to", str(to))
            self.assertEqual(out.returncode, 0, out.stderr)
        self.assertIn("kept from before: compare, dither", out.stdout)
        css, bundle = (to / "ff-kit.css").read_text(), (to / "ff-kit.bundle.js").read_text()
        for rule in ('[data-ff="compare"] { position: relative; }', ".ff-compare-grip { width: 44px; }", '@media (width > 1px) { [data-ff="dither"] { margin: 0; } }'):
            self.assertEqual(css.count(rule), 1, rule)
        self.assertNotIn("color: red", css, "a part the kit still has takes the kit's newer rules")
        self.assertTrue(css.endswith((KIT / "ff-kit.css").read_text()), "and they come last")
        for id_ in ("compare", "dither", "tall-lines"):
            self.assertEqual(bundle.count(f'__ffParts["{id_}"] = '), 1, id_)
        self.assertIn("new Set(['dither', ", (to / "ff-kit.js").read_text(), "as a module it is still looked for among the surfaces")
        self.assertEqual((to / "moments/compare.js").read_text(), old)

    def test_add_takes_a_list_however_the_shell_passes_it(self):
        out = node("kit.mjs", "add", "hand-label waterline,procession", "procession", cwd=self.dir)
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertEqual({p.stem for p in (self.dir / "ff-kit" / "moments").glob("*.js")}, {"hand-label", "waterline", "procession"})
        for folder in ("placeholders", "photographs", "overview", "sections"):
            self.assertFalse((self.dir / "ff-kit" / folder).exists(), "no picture of an example goes into a project")

    def test_show_gives_markup_that_works_from_disk_and_in_an_app(self):
        out = node("kit.mjs", "show", "menu-bands").stdout
        for needed in ("ff-kit.bundle.js", "data-ff-menu-toggle", "scope(ref.current)"):
            self.assertIn(needed, out)


if __name__ == "__main__":
    unittest.main()
