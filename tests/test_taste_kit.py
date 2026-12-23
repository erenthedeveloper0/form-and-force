# SPDX-License-Identifier: MIT
"""Tests for the ported kit and what was made beside it: where each part comes from, the openings, the question about
habits, the drawings, the icons, the rules of craft, and the thing that is cut open.

Nothing here asks the network: the map is a recorded shape of an answer, and the icons are written in the test.
"""
import json
import os
import re
import shutil
import tempfile
import unittest
from pathlib import Path

from support import NODE, require
from test_taste import SCRIPTS, load, module, needs_browser, node

SKILL = SCRIPTS.parent
ROOT = SKILL.parent.parent
CATALOG = load(SCRIPTS / "catalog.json")
UPSTREAM = CATALOG["origins"]["taste-skill"]
PORTED = [e for e in CATALOG["entries"] if e.get("origin")]


class Temp(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.dir = Path(self._tmp.name)
        self.addCleanup(self._tmp.cleanup)


class Provenance(Temp):
    def test_every_ported_file_says_where_it_comes_from_and_what_changed(self):
        self.assertGreater(len(PORTED), 30)
        records = [(e["source"], e["origin"]) for e in PORTED] + [(x["file"], x) for x in UPSTREAM["shared"]]
        for file, origin in records:
            with self.subTest(file=file):
                head = (SKILL / file).read_text(encoding="utf-8")[:5000]
                self.assertIn(UPSTREAM["copyright"], head)
                self.assertIn(UPSTREAM["commit"][:12], head)
                self.assertIn(origin["how"], ("ported", "adapted", "reimplemented"))
                self.assertGreater(len(origin["changed"]), 20, "what changed, in words")

    def test_a_file_that_credits_the_other_kit_is_in_the_record(self):
        listed = {e["source"] for e in PORTED} | {x["file"] for x in UPSTREAM["shared"]}
        for f in [*SKILL.glob("assets/kit/**/*.*"), *SKILL.glob("scripts/*.mjs")]:
            if f.suffix in (".js", ".mjs", ".html", ".css") and UPSTREAM["copyright"] in f.read_text(encoding="utf-8"):
                self.assertIn(f.relative_to(SKILL).as_posix(), listed)

    def test_the_licence_is_whole_and_the_notices_name_every_file(self):
        licence = (SKILL / UPSTREAM["text"]).read_text(encoding="utf-8")
        for part in (UPSTREAM["copyright"], "Permission is hereby granted, free of charge", "shall be included in all", "WITHOUT WARRANTY OF ANY KIND"):
            self.assertIn(part, licence)
        notices = (ROOT / "THIRD_PARTY_NOTICES.md").read_text(encoding="utf-8")
        self.assertIn(UPSTREAM["commit"], notices)
        for file in [e["source"] for e in PORTED] + [x["file"] for x in UPSTREAM["shared"]]:
            self.assertIn(f"`{file}`", notices)

    @require(NODE, "node")
    def test_a_ported_file_without_its_notice_is_refused(self):
        copy = self.dir / "skill"
        shutil.copytree(SKILL, copy, ignore=shutil.ignore_patterns("references", "*.md"))
        f = copy / "assets" / "kit" / "surfaces" / "engraving.js"
        f.write_text(f.read_text(encoding="utf-8").replace(UPSTREAM["copyright"], ""), encoding="utf-8")
        out = node(copy / "scripts" / "force.mjs", "validate")
        self.assertEqual(out.returncode, 1)
        self.assertIn("engraving", out.stdout)

    @require(NODE, "node")
    def test_the_licence_and_the_helpers_travel_with_a_part(self):
        out = node("kit.mjs", "add", "drum", "engraving", cwd=self.dir)
        self.assertEqual(out.returncode, 0, out.stderr)
        kit = self.dir / "ff-kit"
        for f in ("moments/drum.js", "moments/stage.js", "surfaces/engraving.js", "surfaces/ground.js", "surfaces/gl.js", "licenses/taste-skill.txt"):
            self.assertTrue((kit / f).exists(), f)
        self.assertIn(UPSTREAM["copyright"], (kit / "ff-kit.bundle.js").read_text(encoding="utf-8"))
        shutil.rmtree(kit)
        node("kit.mjs", "add", "draw-line", cwd=self.dir)
        self.assertFalse((kit / "licenses").exists(), "a part of our own brings nobody else's licence")

    @require(NODE, "node")
    def test_a_section_is_not_installed_and_the_message_says_what_it_is_for(self):
        out = node("kit.mjs", "add", "signed-answer", cwd=self.dir)
        self.assertEqual(out.returncode, 2)
        self.assertIn("a section", out.stderr)
        self.assertIn("force.mjs show signed-answer", out.stderr)


@require(NODE, "node")
class Openings(unittest.TestCase):
    def test_each_says_when_it_is_true_and_stands_for_itself(self):
        g = load(SCRIPTS / "grammar.json")
        kit = {e["id"]: e for e in CATALOG["entries"]}
        boxes = module("import { OPENINGS, drawn } from '@/composition.mjs'; console.log(JSON.stringify(Object.fromEntries(OPENINGS.map((o) => { const d = drawn({ take: o.id }); return [o.id, !!((d.wide || []).length && (d.narrow || []).length)]; }))));")
        self.assertEqual(len({o["id"] for o in g["openings"]}), len(g["openings"]))
        for o in g["openings"]:
            with self.subTest(opening=o["id"]):
                self.assertEqual(set(o["grammar"]), set(g["properties"]))
                for p, v in o["grammar"].items():
                    self.assertIn(v, g["properties"][p]["values"])
                for field in ("when", "how", "trap", "phone"):
                    self.assertGreater(len(o[field].split()), 3, field)
                self.assertTrue(o["has"] and o["sites"])
                self.assertTrue(boxes[o["id"]], "its boxes can be drawn at both widths")
                if o.get("kit"):
                    self.assertIn(kit[o["kit"]]["kind"], ("composition", "experience"))
        self.assertEqual(sum(bool(o.get("stock")) for o in g["openings"]), 2, "the two that every page opens with")
        composed = {e["id"] for e in CATALOG["entries"] if e["kind"] == "composition"}
        self.assertLessEqual(composed, {o.get("kit") for o in g["openings"]}, "every first screen of the kit can be reached by its reason")

    def test_what_there_is_to_show_decides_and_the_usual_ones_come_last(self):
        got = module("""import { OPENINGS, openingsFor } from '@/composition.mjs'; const by = Object.fromEntries(OPENINGS.map((o) => [o.id, o]));
          const ask = (c, n) => openingsFor({ seed: 'a', ...c }, n).map((o) => o.id), sites = ['studio', 'saas', 'commerce', 'place', 'editorial', 'portfolio'];
          console.log(JSON.stringify({ three: sites.map((site) => ask({ site })), again: ask({ site: 'studio' }), words: ask({ site: 'studio', has: [] }, 50).filter((id) => !by[id].has.includes('words')),
            stock: sites.map((site) => ask({ site }).filter((id) => by[id].stock).length), used: ask({ site: 'studio', used: [ask({ site: 'studio' })[0]] }), not: ask({ site: 'studio', not: [ask({ site: 'studio' })[0]] }) }));""")
        for three in got["three"]:
            self.assertEqual(len(set(three)), 3)
        self.assertEqual(got["again"], got["three"][0], "the same question gets the same answer")
        self.assertEqual(got["words"], [], "nothing that needs a picture on a page that has none")
        self.assertEqual(sum(got["stock"]), 0)
        self.assertNotIn(got["three"][0][0], got["used"][:1], "not what the last project opened with")
        self.assertNotIn(got["three"][0][0], got["not"])

    def test_the_command_reads_a_brief_and_refuses_what_it_does_not_know(self):
        out = node("compose.mjs", "openings", "A landing page for a boat builder with drawings of every hull", "--has", "drawing", "--no-history")
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertNotIn("[object", out.stdout)
        self.assertGreaterEqual(out.stdout.count("At 390:"), 3)
        bad = node("compose.mjs", "openings", "--has", "vibes", "--no-history")
        self.assertEqual(bad.returncode, 2)
        self.assertIn("vibes", bad.stderr)


@require(NODE, "node")
class Habit(unittest.TestCase):
    def ask(self, now, past):
        return module("import { habitsOf } from '@/composition.mjs'; console.log(JSON.stringify(habitsOf(...JSON.parse(process.argv[1]))));", json.dumps([now, past]))

    def test_the_same_form_twice_for_one_kind_of_site_is_refused_and_for_another_asked(self):
        now = {"site": "studio", "sections": [{"id": "work", "take": "handed-on", "is": "sequence"}]}
        was = lambda site: {"at": "2026-11-02", "site": site, "sections": ["handed-on"]}
        self.assertEqual(self.ask(now, [was("studio")]), [], "once is a choice")
        got = self.ask(now, [was("studio"), was("studio")])
        self.assertEqual([(x["level"], x["rule"], x["where"]) for x in got], [("fail", "habit", ["work"])])
        self.assertIn("other layouts can hold", got[0]["text"])
        self.assertEqual([x["level"] for x in self.ask(now, [was("commerce"), was("place")])], ["warn"])

    def test_half_of_one_earlier_page_is_that_page_again(self):
        now = {"site": "studio", "sections": [{"id": i, "take": i} for i in ("handed-on", "one-scale", "hinge", "printed-index")]}
        got = self.ask(now, [{"at": "2026-10-01", "site": "place", "sections": ["handed-on", "one-scale", "hinge"]}])
        self.assertEqual([x["level"] for x in got], ["fail"])
        self.assertEqual(len(got[0]["where"]), 3)

    def test_an_opening_that_every_page_has_is_asked_for_its_reason(self):
        stock = next(o["id"] for o in load(SCRIPTS / "grammar.json")["openings"] if o.get("stock"))
        got = self.ask({"site": "saas", "opening": stock, "sections": []}, [])
        self.assertEqual([(x["level"], x["where"]) for x in got], [("warn", ["open"])])


@require(NODE, "node")
class Drawings(Temp):
    def draw(self, *args, code=0):
        f = self.dir / "a.svg"
        out = node("draw.mjs", *args, *([] if "list" in args else ["--to", f]), cwd=self.dir)
        self.assertEqual(out.returncode, code, out.stdout + out.stderr)
        return f.read_text(encoding="utf-8") if code == 0 else out.stderr

    def test_an_object_keeps_its_measures_and_the_colours_of_the_page(self):
        svg = self.draw("object", "table", "--size", "180x85x74", "--colours", "#f1efe6,#1d2b26,#c2410c")
        for text in ("180", "85", "74", "<title", 'role="img"', "#1d2b26"):
            self.assertIn(text, svg)
        self.assertNotIn("180 cm", self.draw("object", "table", "--size", "180x85x74", "--dims", "off", "--colours", "#fff,#000,#c00").split("</title>")[1])

    def test_a_ground_from_initials_draws_letters_and_not_a_logo(self):
        svg = self.draw("mark", "field", "--initials", "RK", "--colours", "#f1efe6,#1d2b26,#c2410c")
        self.assertIn("<svg", svg)
        self.assertNotIn("<script", svg)

    def test_what_it_cannot_draw_is_said(self):
        self.assertIn("spaceship", self.draw("object", "spaceship", "--colours", "#fff,#000,#c00", code=2))
        self.assertIn("lat", self.draw("place", "--at", "somewhere", "--colours", "#fff,#000,#c00", code=2))

    def test_a_map_is_the_answer_of_the_map_and_carries_its_credit(self):
        got = module("""import { place, placeQuery } from '@/draw.mjs';
          const line = (id, tags, pts) => ({ type: 'way', id, tags, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
          const data = { elements: [line(1, { highway: 'residential', name: 'Kirchgasse' }, [[48.2, 16.36], [48.2, 16.38]]), line(2, { building: 'yes' }, [[48.2005, 16.3695], [48.2005, 16.3705], [48.2010, 16.3705], [48.2010, 16.3695], [48.2005, 16.3695]])] };
          const svg = place(data, { at: [48.2003, 16.37], across: 900, marks: [{ p: [48.2003, 16.37], name: 'The <shop>' }], colours: { ground: '#f1efe6', ink: '#1d2b26', accent: '#c2410c' } });
          console.log(JSON.stringify({ svg: String(svg.svg || svg), q: placeQuery([48.2003, 16.37], 900, 560) }));""")
        self.assertIn("OpenStreetMap", got["svg"])
        self.assertIn("The &lt;shop&gt;", got["svg"], "a name is text, never markup")
        self.assertRegex(got["q"], r"48\.\d+")


@require(NODE, "node")
class Icons(unittest.TestCase):
    def test_a_symbol_keeps_shapes_and_nothing_else(self):
        got = module("""import { toSymbol } from '@/icons.mjs'; const wrap = (x) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="a">${x}</svg>`, run = (x) => { try { return toSymbol(wrap(x), { set: 'lucide', name: 'x', stroke: 1.5 }); } catch (e) { return 'refused: ' + e.message; } };
          console.log(JSON.stringify([run('<path d="M18 6 6 18" onload="alert(1)" style="fill:url(//evil)"/><path d="m6 6 12 12"/>'), run('<script>alert(1)</script><path d="M0 0"/>'), run('<image href="//evil"/>'), run('<path d="M0 0&quot; onload=&quot;x"/>'), run('')]));""")
        self.assertEqual(got[0], '<symbol id="x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></symbol>')
        for refused in got[1:]:
            self.assertTrue(refused.startswith("refused: "), refused)

    def test_a_word_finds_the_icon_whatever_the_family_calls_it(self):
        got = module("""import { matchIcons } from '@/icons.mjs'; const first = (n, w) => matchIcons(n, w, 1)[0];
          console.log(JSON.stringify([first(['shield-x', 'x', 'box'], 'close'), first(['gear', 'geography', 'cloud'], 'settings'), first(['magnifying-glass', 'glass', 'pin'], 'search')]));""")
        self.assertEqual(got, ["x", "gear", "magnifying-glass"])

    def test_the_file_remembers_its_family(self):
        got = module("""import { readSheet, writeSheet } from '@/icons.mjs'; const s = writeSheet({ set: 'tabler', stroke: 1.5, symbols: { b: '<symbol id="b"><path d="M0 0"/></symbol>', a: '<symbol id="a"><path d="M1 1"/></symbol>' } }); console.log(JSON.stringify(readSheet(s)));""")
        self.assertEqual([got["set"], got["stroke"], list(got["symbols"])], ["tabler", 1.5, ["a", "b"]])

    def test_a_file_that_is_not_the_listed_one_is_refused(self):
        got = module("""import { takeIcon } from '@/icons.mjs'; const get = async (u, o) => (o && o.json === false ? Buffer.from('<svg viewBox="0 0 24 24"><path d="M0 0"/></svg>') : { files: [{ name: '/icons/x.svg', hash: 'another' }] });
          console.log(JSON.stringify(await takeIcon('lucide', 'x', { get, cache: {}, stroke: 2 }).then(() => 'taken', (e) => e.message)));""")
        self.assertIn("SHA-256", got)


@require(NODE, "node")
class Craft(unittest.TestCase):
    def found(self, text):
        return set(module("import { craftFindings } from '@/craft_rules.mjs'; console.log(JSON.stringify(craftFindings(process.argv[1], { style: process.argv[2] === 'css' }).found.map((f) => f[0].id)));", text, "html" if text.lstrip().startswith("<") else "css"))

    def test_each_habit_is_named(self):
        for css, rule in [(".card:hover{transform:translateY(-4px)}", "hover-lift"), (".btn:hover{transition:background 900ms}", "slow-answer"), (".hero{animation:rise .8s ease-in}", "late-curve"),
                          ("@keyframes pop{from{transform:scale(0)}to{transform:none}}", "from-nothing"), (".x{transition:transform .3s cubic-bezier(.3,1.6,.5,1)}", "overshoot"), (".y{animation:float 6s infinite}", "never-rests")]:
            self.assertIn(rule, self.found(css), css)
        self.assertIn("drawing-unnamed", self.found('<svg viewBox="0 0 400 300"><rect width="9" height="9"/><path d="M0 0L9 9"/></svg>'))

    def test_considered_work_is_left_alone(self):
        for css in (".btn:hover{background:#000;transition:background 160ms}", ".menu.is-closing{animation:out 200ms ease-in}", ".x{transition:transform .4s cubic-bezier(.2,.8,.2,1)}"):
            self.assertEqual(self.found(css), set(), css)
        self.assertEqual(self.found('<svg viewBox="0 0 400 300" role="img" aria-label="A plan"><rect width="9" height="9"/><path d="M0 0L9 9"/></svg>'), set())


@require(NODE, "node")
class Picture(unittest.TestCase):
    def test_a_design_that_arrives_as_a_picture_is_read_at_the_start(self):
        out = node("route.mjs", "--scope", "L", "--mode", "saas-marketing", "--needs", "picture", "--json")
        self.assertEqual(out.returncode, 0, out.stderr)
        lines = [x for s in json.loads(out.stdout)["stages"] for x in s["read"] if x["ref"] == "references/project-modes.md"]
        self.assertTrue(any("§18" in (x["sections"] or "") for x in lines), lines)


CUT = """
  import { launch, serve } from '@/browser.mjs'; import { fileURLToPath } from 'node:url';
  const site = await serve(fileURLToPath(new URL('@/../assets/kit'))), b = await launch('taste-kit'), out = {};
  const open = async (opts = {}) => { const c = await b.newContext({ viewport: { width: 1280, height: 860 }, ...opts }), p = await c.newPage(); p.setDefaultTimeout(20000); return p; };
  const p = await open(); await p.goto(site.origin + '/sections/stands-on-its-choices.html'); await p.waitForSelector('.is-live'); await p.waitForFunction(() => document.querySelector('[data-ff-cut]').getAttribute('aria-pressed') === 'true');
  const at = () => p.evaluate(() => ({ turn: document.querySelector('.ff-dial').value, says: document.querySelector('.ff-dial').getAttribute('aria-valuetext'), cut: document.querySelector('[data-ff-cut]').getAttribute('aria-pressed') }));
  out.words = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-ff-measure]')].map((n) => [n.dataset.ffMeasure, n.textContent]))); out.rest = await at();
  await p.focus('.ff-dial'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); out.turned = await at();
  // the middle of the bowl, before and after a glaze is chosen with the keyboard; read from the canvas itself
  const tone = () => p.evaluate(() => { const h = document.querySelector('[data-ff="cut-and-whole"]').ffPart; h.surface.render(); const c = document.querySelector('.ff-canvas'), k = document.createElement('canvas'); k.width = k.height = 1; const g = k.getContext('2d'); g.drawImage(c, c.width * 0.42, c.height * 0.44, 40, 20, 0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data]; });
  out.ash = await tone(); await p.focus('input[value=ash]'); await p.keyboard.press('ArrowRight');
  // the glaze climbs; a busy machine draws it later, so wait for the colour and not for a time
  for (let i = 0; i < 60; i++) { out.ox = await tone(); if (out.ox[0] > out.ox[1] * 1.8) break; await p.waitForTimeout(250); } out.chosen = await p.evaluate(() => document.querySelector('input:checked').value);
  await p.click('[data-ff-cut]'); out.shut = await at();
  out.left = await p.evaluate(() => { window.ffKit.destroyAll(); return document.querySelectorAll('.ff-canvas, .ff-dial, .ff-section').length; });
  const bad = await open(); await bad.goto(site.origin + '/sections/stands-on-its-choices.html'); await bad.waitForSelector('.is-live');
  out.crossed = await bad.evaluate(async () => { const f = document.createElement('figure'); f.style.cssText = 'height:300px'; f.dataset.ff = 'cut-and-whole'; f.dataset.ffOpts = JSON.stringify({ profile: [[0, 0], [4, 0, 1], [9, 6], [9.2, 8, 1], [8, 8, 1], [9.4, 4], [3, 1], [0, 1]] }); document.querySelector('main').prepend(f); scrollTo(0, 0); await window.ffKit.mountAll(); for (let i = 0; i < 75 && !f.dataset.ffFailed; i++) await new Promise((r) => setTimeout(r, 200)); return f.dataset.ffFailed || 'mounted'; });
  const none = await open(); await none.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
  await none.goto(site.origin + '/sections/stands-on-its-choices.html'); await none.waitForSelector('.ff-section'); out.drawn = await none.evaluate(() => ({ paths: document.querySelectorAll('.ff-section path').length, failed: document.querySelector('[data-ff]').dataset.ffFailed || null }));
  console.log(JSON.stringify(out)); await b.close(); await site.close(); process.exit(0);
"""


@needs_browser
class CutAndWhole(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.got = module(CUT)

    def test_its_words_come_from_its_drawing(self):
        self.assertEqual(self.got["words"], {"across": "20.8 cm", "height": "8.6 cm", "holds": "1.5 l"})

    def test_the_keyboard_turns_it_chooses_and_closes_it(self):
        g = self.got
        self.assertEqual((int(g["turned"]["turn"]) - int(g["rest"]["turn"])) % 360, 10)
        self.assertEqual(g["turned"]["says"], f"{g['turned']['turn']}°")
        self.assertEqual(g["chosen"], "ox")
        self.assertGreater(g["ash"][1], g["ash"][0] - 20, "a pale green")
        self.assertGreater(g["ox"][0], g["ox"][1] * 1.8, "and then a red")
        self.assertEqual([g["rest"]["cut"], g["shut"]["cut"]], ["true", "false"])

    def test_it_leaves_nothing_behind_and_a_drawing_where_it_cannot_run(self):
        self.assertEqual(self.got["left"], 0)
        self.assertEqual(self.got["drawn"]["failed"], None)
        self.assertGreaterEqual(self.got["drawn"]["paths"], 3)

    def test_a_wall_that_crosses_itself_is_named_with_its_place(self):
        self.assertRegex(self.got["crossed"], r"crosses itself about [\d.]+ cm out and [\d.]+ cm up")


PACES = """
  import { launch } from '@/browser.mjs'; import { PACE, revealPass } from '@/page_probes.mjs';
  const b = await launch('pace'), p = await b.newPage({ viewport: { width: 1000, height: 700 } });
  const page = (n, script = '') => `<!doctype html><title>x</title><style>body{margin:0}section{height:1000px;background:#eee}</style>${Array.from({ length: n }, (_, i) => `<section id="s${i}"><p>Row ${i}</p></section>`).join('')}<script>${script}</script>`;
  // the third section keeps the machine busy for 70 ms in every other frame while it fills the screen
  await p.setContent(page(5, `let n = 0; const tick = () => { const r = document.querySelector('#s2').getBoundingClientRect(); if (r.top < 350 && r.bottom > 350 && ++n % 2) { const t = performance.now(); while (performance.now() - t < 70); } requestAnimationFrame(tick); }; tick();`));
  const out = { stumbles: await p.evaluate(PACE), top: await p.evaluate(() => scrollY) };
  await p.setContent(page(1)); out.short = await p.evaluate(PACE);
  // one picture that a busy machine shows late, after the first look and before the last, and one that never comes
  const q = await b.newPage({ viewport: { width: 1000, height: 700 } });
  await q.setContent(`<!doctype html><title>x</title><style>body{margin:0}section{height:900px}img{width:300px;height:200px;opacity:0}</style><main><section></section><section><img id="late" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></section><section></section><section><img id="never" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></section></main><script>const n = document.querySelector('#late'); new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); setTimeout(() => { n.style.opacity = 1; }, 2200); } }).observe(n);</script>`);
  out.hidden = (await revealPass(q, 700)).samples;
  console.log(JSON.stringify(out)); await b.close(); process.exit(0);
"""


@needs_browser
class Pace(unittest.TestCase):
    def test_the_section_that_stumbles_is_named(self):
        got = module(PACES)
        self.assertEqual(got["stumbles"]["worst"]["at"], "#s2")
        self.assertGreater(got["stumbles"]["worst"]["late"], 0.25)
        self.assertGreater(got["stumbles"]["frames"], 60)
        self.assertEqual(got["top"], 0, "the page is left where it was")
        self.assertIsNone(got["short"], "a page of one screen has no scroll to measure")
        self.assertEqual(got["hidden"], ["img#never: opacity 0.00"], "late is not hidden, and hidden is still found")


SAID = """
  import { launch, serve } from '@/browser.mjs'; import { fileURLToPath } from 'node:url';
  const site = await serve(fileURLToPath(new URL('@/../assets/kit'))), b = await launch('sentence'), p = await b.newPage({ viewport: { width: 1280, height: 860 } });
  await p.goto(site.origin + '/sections/the-sentence-is-the-control.html'); await p.waitForSelector('[data-ff="live-sentence"].is-live');
  await p.evaluate(() => { const o = document.querySelector('output'); window.seen = []; new MutationObserver(() => seen.push([o.textContent, o.getAttribute('aria-busy')])).observe(o, { childList: true, characterData: true, subtree: true, attributes: true }); });
  const now = () => p.evaluate(() => document.querySelector('output').textContent), out = { rest: await now() };
  await p.focus('input[name=m]'); await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowUp'); await p.waitForFunction(() => seen.length && !document.querySelector('output').hasAttribute('aria-busy')); out.after = await now(); out.seen = await p.evaluate(() => seen);
  await p.keyboard.press('Tab'); out.next = await p.evaluate(() => document.activeElement.name);
  console.log(JSON.stringify(out)); await b.close(); await site.close(); process.exit(0);
"""


@needs_browser
class Sentence(unittest.TestCase):
    def test_the_keyboard_changes_the_sentence_and_the_sum_is_said_once(self):
        got = module(SAID)
        self.assertEqual([got["rest"], got["after"], got["next"]], ["€960", "€1,085", "kind"], "180 and 2.5 plants at 18 and 0.11 for each metre and centimetre")
        self.assertTrue(all(busy == "true" for text, busy in got["seen"] if text != "€1,085"), got["seen"])
        self.assertEqual(got["seen"][-1], ["€1,085", None])


if __name__ == "__main__":
    unittest.main()
