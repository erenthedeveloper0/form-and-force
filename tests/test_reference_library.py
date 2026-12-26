# SPDX-License-Identifier: MIT
"""The library of screens: what the index claims, how a brief finds a screen, and how somebody's own pictures join it.
No test photographs a site: the pictures are made on the user's machine, and the index has to be useful without them."""
import json
import re
import shutil
import struct
import tempfile
import unittest
import zlib
from pathlib import Path

from support import NODE, ROOT, SCRIPTS, SKILL, load, module, node, require, run

INDEX = load(SKILL / "library" / "index.json")
SCREENS = [(s, x) for s in INDEX["sites"] for x in s["screens"]]


def png(path, w=8, h=8):
    raw = b"".join(b"\x00" + b"\x80\x40\x20" * w for _ in range(h))
    chunk = lambda k, d: struct.pack(">I", len(d)) + k + d + struct.pack(">I", zlib.crc32(k + d))  # noqa: E731
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))


class Index(unittest.TestCase):
    def test_every_screen_says_what_is_seen_and_what_to_take(self):
        self.assertGreaterEqual(len(INDEX["sites"]), 50)
        self.assertGreaterEqual(len(SCREENS), 120)
        self.assertRegex(INDEX["seen"], r"^\d{4}-\d\d-\d\d$")
        ids = [s["id"] for s in INDEX["sites"]]
        self.assertEqual(len(ids), len(set(ids)))
        for site, x in SCREENS:
            with self.subTest(f"{site['id']}/{x['n']}"):
                self.assertTrue(site["url"].startswith("https://"))
                self.assertGreater(len(x["see"]), 25)
                self.assertGreater(len(x["use"]), 15)
                self.assertTrue(x["role"] and x["tags"])

    def test_a_still_picture_is_not_said_to_move(self):
        moving = re.compile(r"\b(?:animates?|animated|fades? in|slides? in|parallax|on hover|scrubs?|pins? while)\b", re.I)
        for site, x in SCREENS:
            self.assertIsNone(moving.search(x["see"]), f"{site['id']}/{x['n']}: {x['see']}")

    def test_no_picture_of_somebody_elses_site_is_in_the_repository(self):
        self.assertEqual(sorted(p.name for p in (SKILL / "library").iterdir()), ["index.json", "moves.json"])
        self.assertIn("research/captures/*/*.jpg", Path(ROOT, ".gitignore").read_text(encoding="utf-8"))


CARD = """<li class="col-3 js-collectable" data-controller="collectable" data-collectable-model-value="{model}">
<a class="figure-rollover__link" href="/sites/{slug}"></a><a
            class="figure-rollover__bt"
            href="{url}"
            target="_blank"></a></li>"""
ASK_AWWWARDS = """
import fs from 'node:fs';
const { search } = await import(process.argv[1]), { words, find } = await import(process.argv[2]), { said, home, pages, stop } = JSON.parse(fs.readFileSync(0, 'utf8')), asked = [];
const get = async (url) => { const at = new URL(url); asked.push(at.pathname + at.search); if (at.origin !== 'https://www.awwwards.com') throw new Error('another host'); if (stop) throw new Error('answered 403'); return pages[at.pathname] || (() => { throw new Error('answered 404'); })(); };
const go = () => search(said, { words, find, home, n: 3, get, pause: 0 }), first = await go(), times = asked.length; await go();
console.log(JSON.stringify({ ...first, asked: asked.slice(0, times), again: asked.length - times }));
"""


@require(NODE, "node")
class Awwwards(unittest.TestCase):
    """The way to a reference there, played with recorded answers: no test asks the site itself."""

    def card(self, slug, title, *tags, url="https://example.com/"):
        model = json.dumps({"slug": slug, "title": title, "tags": tags, "type": "submission", "createdAt": 1798281989, "images": {"thumbnail": f"submissions/2026/12/{slug}.png"}})
        return CARD.format(model=model.replace("&", "&amp;").replace('"', "&quot;"), slug=slug, url=url)

    def ask(self, said, pages, stop=False):
        home = tempfile.mkdtemp(prefix="ff-awwwards-")
        self.addCleanup(shutil.rmtree, home, True)
        out = run([NODE, "--input-type=module", "-e", ASK_AWWWARDS, (SCRIPTS / "awwwards.mjs").as_uri(), (SCRIPTS / "library.mjs").as_uri()], input=json.dumps({"said": said, "home": home, "pages": pages, "stop": stop}))
        self.assertEqual(out.returncode, 0, out.stderr[-600:])
        return json.loads(out.stdout)

    PAGE = '<title>{0}</title><meta property="og:description" content="Houses &amp; light" /><script>Site of the Year - Jan 1, 2020</script><nav>Nominees</nav><div>{1}</div>'

    def pages(self):
        house, shop, other = self.card("house", "Stone & Light", "Architecture", "Minimal"), self.card("shop", "Socks", "E-Commerce"), self.card("hut", "Hut", "Architecture", "Storytelling", url="https://hut.example/?a=1&amp;b=2")
        return {"/websites/sites_of_the_year/": shop, "/websites/sites_of_the_month/": house + shop, "/websites/sites_of_the_day/": house, "/websites/architecture/": house + other, "/websites/minimal/": house,
                "/sites/house": self.PAGE.format("Stone", "SOTD <b>Site of the Day - Nov 10, 2025</b>"), "/sites/hut": self.PAGE.format("Hut", "a place to vote")}

    def test_it_finds_by_trade_and_manner_and_says_only_what_a_page_says(self):
        got = self.ask("a quiet architecture studio", self.pages())
        self.assertEqual([g["id"] for g in got["got"]][:2], ["house", "hut"], "the sock shop has the higher honour and nothing to do with it")
        first, second = got["got"][:2]
        self.assertEqual((first["name"], first["honour"], first["about"]), ("Stone & Light", "Site of the Day, Nov 10, 2025", "Houses & light"))
        self.assertEqual(first["lists"], ["sites_of_the_month", "sites_of_the_day", "architecture", "minimal"])
        self.assertIsNone(second["honour"], "no honour on the page, none is claimed")
        self.assertEqual(second["url"], "https://hut.example/?a=1&b=2")

    def test_it_asks_only_for_pages_that_are_open_to_it_and_once(self):
        got = self.ask("a quiet architecture studio", self.pages())
        for path in got["asked"]:
            self.assertRegex(path, r"^/(websites/[a-z0-9_-]+/|sites/[\w.-]+)$", "robots.txt closes the search, tags, votes and galleries")
        self.assertLessEqual(len(got["asked"]), 6 + 3)
        self.assertLessEqual(got["again"], len(got["missed"]), "what was read today is not asked for again; only what failed is")

    def test_a_refusal_is_taken_as_one(self):
        got = self.ask("a bakery", {}, stop=True)
        self.assertEqual((got["got"], len(got["asked"])), ([], 1))
        self.assertIn("answered 403", got["missed"][0])

    def test_a_page_made_of_something_else_breaks_nothing(self):
        bad = self.card("x", "X", "Architecture").replace("&quot;", "'") + self.card("../../x", "Y", "Architecture") + self.card("z", "Z", "Architecture", url="javascript:alert(1)")
        self.assertEqual(self.ask("architecture", {"/websites/sites_of_the_day/": bad})["seen"], 0)

    def test_it_is_only_ever_asked_for_by_name(self):
        """Neither the library's own commands nor the kit reach for Awwwards by themselves."""
        for script in SCRIPTS.glob("*.mjs"):
            if script.name not in ("awwwards.mjs", "library.mjs"):
                self.assertNotIn("awwwards.com", script.read_text(encoding="utf-8").lower(), script.name)
        said = (SCRIPTS / "library.mjs").read_text(encoding="utf-8")
        self.assertEqual(len(re.findall(r"await awwwards\(", said)), 1)
        self.assertIn("cmd === 'awwwards'", said)


class Moves(unittest.TestCase):
    MOVES = load(SKILL / "library" / "moves.json")

    def test_a_movement_says_what_was_seen_apart_from_how_it_may_be_built(self):
        parts = {e["id"] for e in load(SKILL / "scripts" / "catalog.json")["entries"]}
        sites = {s["id"]: s["url"] for s in INDEX["sites"]}
        self.assertRegex(self.MOVES["seen"], r"^\d{4}-\d\d-\d\d$")
        self.assertIn("guess", self.MOVES["about"], "nobody read those sites' source, and the file says so")
        ids = [m["id"] for m in self.MOVES["moves"]]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertGreaterEqual(len(ids), 15)
        for m in self.MOVES["moves"]:
            with self.subTest(m["id"]):
                self.assertEqual(sites.get(m["site"]), m["url"], "a movement belongs to a site one can look at")
                self.assertTrue(m["moment"] and m["tags"])
                for field in ("does", "build", "use"):
                    self.assertGreater(len(m[field]), 15, field)
                self.assertLessEqual(set(m.get("kit", [])), parts, "what the kit has that is related, by its name")
                self.assertNotRegex(m["does"], r"\b(?:GSAP|WebGL|shader|Three\.js|SVG|CSS|canvas)\b", "what was seen is not how it was made")


@require(NODE, "node")
class Search(unittest.TestCase):
    def setUp(self):
        self.home = Path(tempfile.mkdtemp(prefix="ff-library-"))
        self.addCleanup(shutil.rmtree, self.home, True)
        self.env = {"FF_LIBRARY": str(self.home)}

    def find(self, need, *args):
        out = node("library.mjs", "find", need, "--json", *args, env=self.env)
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)

    def test_a_brief_finds_its_trade_and_a_job_finds_its_screen(self):
        kinds = {s["id"]: s["kind"] for s in INDEX["sites"]}
        trade = self.find("a website for an architecture studio", "--n", "4")
        self.assertGreaterEqual(sum("architecture" in kinds[x["id"].split("/")[0]] for x in trade), 2, trade)
        self.assertTrue(all(x["role"] == "hero" for x in self.find("one object in light", "--role", "hero")))

    def test_the_answers_differ_from_each_other(self):
        got = [x["id"].split("/")[0] for x in self.find("agency portfolio", "--n", "5")]
        self.assertGreaterEqual(len(set(got)), 4, got)

    def test_a_movement_is_found_by_what_should_happen(self):
        out = node("library.mjs", "moves", "a preloader that becomes the logo", "--json", env=self.env)
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertTrue(all(m["moment"] in ("opening", "type") for m in json.loads(out.stdout)[:2]))
        said = node("library.mjs", "moves", "a gallery of cut-out things", "--n", "1", env=self.env).stdout
        for line in ("seen:", "take:", "perhaps:", "library.mjs film"):
            self.assertIn(line, said)
        self.assertIn("opening", node("library.mjs", "moves", "zzzz", env=self.env).stdout, "what there is, when nothing answers")
        self.assertEqual(node("library.mjs", "film", "no-such-site", env=self.env).returncode, 1)

    def test_an_unknown_role_is_answered_with_the_ones_there_are(self):
        out = node("library.mjs", "find", "x", "--role", "sofa", env=self.env)
        self.assertNotEqual(out.returncode, 0)
        self.assertIn("hero", out.stderr)

    def test_own_pictures_join_once_they_are_described_and_come_first(self):
        pic = self.home / "in" / "Quiet Bakery.png"
        pic.parent.mkdir()
        png(pic)
        out = node("library.mjs", "add", pic, env=self.env)
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertIn("mine-quiet-bakery", out.stdout)
        node("library.mjs", "describe", "mine-quiet-bakery", "--role", "hero", "--see", "One loaf on black cloth", "--use", "One thing, one light", "--tags", "bread,photo", env=self.env)
        self.assertEqual(self.find("bread")[0]["id"], "mine-quiet-bakery")
        shown = node("library.mjs", "look", "mine-quiet-bakery", env=self.env).stdout
        self.assertIn("OPEN WITH READ", shown)
        self.assertIn("One loaf on black cloth", shown)

    def test_what_a_screen_is_made_of_is_read_out_in_numbers(self):
        said = module("""import { construction } from '@/library.mjs'; console.log(JSON.stringify(construction({ ground: 'rgb(0, 0, 0)',
          type: [{ size: 72, vw: 5, font: 'Lausanne', weight: 400, leading: 0.9, tracking: -0.03, x: 3, y: 80, w: 40, text: 'A house' }, { size: 9, vw: 0.6, font: 'x', weight: 400, leading: 1, tracking: 0, x: 0, y: 0, w: 1, text: 'tiny' }],
          media: [{ what: 'img', w: 100, h: 100, x: 0, y: 0, ratio: 1.6 }] })));""")
        for part in ("72px (5vw) Lausanne 400", "leading 0.9", "img    100% x 100%"):
            self.assertIn(part, said)
        self.assertNotIn("tiny", said)


if __name__ == "__main__":
    unittest.main()
