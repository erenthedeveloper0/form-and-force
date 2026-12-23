# SPDX-License-Identifier: MIT
"""Tests for how each section stands: the grammar, the offers, the plan of a job, a built page read in the same terms,
and the sections of the kit.

The recorded job in tests/fixtures/proposals/ceramics has a layout that holds. Each failing case is that file with one
thing changed.
"""
import json
import re
import unittest
from pathlib import Path

from support import NODE, require
from test_taste import FIXTURE, PAGES, Build, SCRIPTS, load, module, needs_browser, node

SECTIONS = SCRIPTS.parent / "assets" / "kit" / "sections"
CARDS = "".join(f"<div class='c'><h3>Point {i}</h3><p>We take care of every single thing you give us.</p></div>" for i in range(3))
STOCK = ("<!doctype html><html lang='en'><meta charset='utf-8'><title>t</title><style>body{margin:0;font:17px/1.5 sans-serif}section{padding:90px 40px}"
         ".g{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.c{border:1px solid #ccc;padding:20px}.m{text-align:center}</style><main>"
         "<section data-act='open' class='m'><h1>There are eleven pots</h1><p>A ceramics studio.</p></section>"
         f"<section data-act='J1'><h2>Why us</h2><div class='g'>{CARDS}</div></section><section data-act='J2'><h2>What we make</h2><div class='g'>{CARDS}</div></section>"
         "<section data-act='J3' class='m'><h2>One cup</h2><p>This cup holds 280 ml.</p></section></main></html>")


def offer(text, *args):
    out = node("compose.mjs", "offer", text, *args, "--json", "--no-history")
    return out, json.loads(out.stdout) if out.returncode in (0, 1) and out.stdout else None


@require(NODE, "node")
class Grammar(unittest.TestCase):
    def test_every_layout_is_described_drawn_and_pushes_two_forces(self):
        g = load(SCRIPTS / "grammar.json")
        got = module("""import { LAYOUTS, forcesOf, boxesOf, drawn, WIDE, NARROW } from '@/composition.mjs';
          console.log(JSON.stringify(LAYOUTS.map((l) => ({ id: l.id, forces: forcesOf(l.grammar).length, wide: (drawn({ take: l.id }).wide || []).length, narrow: (drawn({ take: l.id }).narrow || []).length }))));""")
        self.assertEqual(len({r["id"] for r in got}), len(got))
        for r in got:
            self.assertGreaterEqual(r["forces"], 2, r["id"])
            self.assertTrue(r["wide"] and r["narrow"], r["id"])
        for l in g["layouts"]:
            self.assertEqual(set(l["grammar"]), set(g["properties"]), l["id"])
            for p, v in l["grammar"].items():
                self.assertIn(v, g["properties"][p]["values"], f"{l['id']}: {p}")
            self.assertLessEqual(set(l["shapes"]), set(g["shapes"]), l["id"])
        for s in g["shapes"]:
            self.assertGreaterEqual(sum(s in l["shapes"] for l in g["layouts"]), 3, f"{s} has fewer than three layouts to offer")

    def test_the_reference_names_every_property_and_value(self):
        text = (SCRIPTS.parent / "references" / "composition.md").read_text(encoding="utf-8")
        text = text[text.index("## 14. "):]
        for p, d in load(SCRIPTS / "grammar.json")["properties"].items():
            row = re.search(rf"(?m)^\| `{p}` \|.*$", text)
            self.assertTrue(row, p)
            for v in d["values"]:
                self.assertIn(v, row.group(0), f"{p}: {v}")

    def test_the_content_decides_the_shape(self):
        for text, shape in [("Nine weeks from the first call to the keys", "sequence"), ("Twenty houses since 1998", "archive"),
                            ("What it costs a month for each seat", "price"), ("Roofs, stairs, boats and barn doors", "equals"),
                            ("The street before and after the works", "comparison"), ("We answer the phone from 8 to 6", "place")]:
            _, got = offer(text)
            self.assertEqual(got["is"], shape, f"{text}: {got['because']}")
            self.assertTrue(got["because"])

    def test_three_offers_differ_repeat_with_their_seed_and_hold_the_content(self):
        for shape in load(SCRIPTS / "grammar.json")["shapes"]:
            _, a = offer("the same words", "--is", shape, "--seed", "7")
            _, b = offer("the same words", "--is", shape, "--seed", "7")
            ids = [o["id"] for o in a["offers"]]
            self.assertEqual(ids, [o["id"] for o in b["offers"]], shape)
            self.assertEqual(len(set(ids)), 3, shape)
            _, bare = offer("the same words", "--is", shape, "--pictures", "0")
            self.assertEqual(len(bare["offers"]), 3, f"{shape} on a page without pictures")
        _, cards = offer("why us", "--is", "equals", "--items", "3", "--pictures", "0")
        self.assertEqual(len(cards["offers"]), 3, "three short points and no picture: where the row of cards comes from")
        self.assertNotIn("priced-like-a-menu", [o["id"] for o in cards["offers"]], "a price list for things without a price")
        self.assertIn("Only ", node("compose.mjs", "offer", "steps", "--is", "sequence", "--items", "9", "--pictures", "0").stdout, "fewer than three are said to be fewer")
        _, bare = offer("many works", "--is", "archive", "--pictures", "0")
        self.assertFalse([o["id"] for o in bare["offers"] if (o.get("needs") or {}).get("pictures")], "a layout of pictures for a page that has none")
        _, more = offer("many works", "--is", "archive", "--not", ids[0])
        self.assertNotIn(ids[0], [o["id"] for o in more["offers"]])

    def test_bad_input_is_refused_in_a_sentence(self):
        for args in (["offer"], ["offer", "x", "--is", "blob"], ["show", "nothing"], ["dance"], ["offer", "x", "--pictures", "many"], ["read"]):
            out = node("compose.mjs", *args)
            self.assertEqual(out.returncode, 2, args)
            self.assertTrue(out.stderr.startswith("compose: "), out.stderr)
            self.assertNotIn("    at ", out.stderr)


@require(NODE, "node")
class Plan(Build):
    def check_layout(self):
        out = self.run_in("compose.mjs", "check", "--json", "--no-history")
        self.assertIn(out.returncode, (0, 1), out.stderr)
        return json.loads(out.stdout)

    def test_the_recorded_layout_holds(self):
        self.assertEqual(self.check_layout()["status"], "PASS", self.check_layout()["issues"])

    def test_each_rule_is_broken_by_one_change(self):
        row = lambda i, **kw: lambda d: d["sections"][i].update(kw)
        for rule, change in [("row", lambda d: d["sections"].pop(2)), ("take", row(1, take="three-cards")), ("grammar", row(2, take="own")),
                             ("seen", row(1, seen="It explains how we work")), ("how", row(1, how="The words are set with great care for everybody")),
                             ("phone", row(2, phone="It stacks.")), ("twice", row(3, take="sideways-reel"))]:
            (self.ff / "layout.json").write_text((FIXTURE / "layout.json").read_text(encoding="utf-8"), encoding="utf-8")
            self.edit(change, "layout")
            got = self.check_layout()
            self.assertIn(rule, [i["rule"] for i in got["issues"] if i["level"] == "fail"], got["issues"])

    def test_a_reason_answers_a_habit_but_not_a_gap(self):
        def twice(d):
            d["sections"][3].update(take="sideways-reel")
            d["justified"] = {"twice": "two shelves of one kiln", "twins": "two shelves of one kiln", "take": "no time"}
        self.edit(twice, "layout")
        self.assertEqual(self.check_layout()["status"], "PASS", self.check_layout()["issues"])
        self.edit(lambda d: d["sections"][1].update(take="<not yet>"), "layout")
        self.assertEqual(self.check_layout()["status"], "FAIL")

    def test_a_project_without_pictures_is_not_asked_to_show_more(self):
        worded = {"wide": "D1,1,9,3 T1,6,6,2", "narrow": "D1,1,6,3 T1,6,6,4", "take": "own"}
        def words_only(d):
            for r, lead in zip(d["sections"][1:], ("words", "list", "words", "words", "list", "words")):
                r["grammar"] = {**(r.get("grammar") or {}), "lead": lead}
                if r["take"] == "own": r.update(worded)
        self.edit(words_only, "layout")
        told = lambda: [i for i in self.check_layout()["issues"] if i["rule"] == "told"]
        self.assertTrue(told(), "a page of words, where there may be pictures")
        self.assertEqual(self.run_in("compose.mjs", "init", "--pictures", "0", "--no-history").returncode, 0)
        self.assertEqual(json.loads((self.ff / "layout.json").read_text(encoding="utf-8"))["pictures"], 0)
        self.assertEqual(self.run_in("compose.mjs", "init", "--no-history").returncode, 0)
        self.assertEqual(told(), [], "said once, kept, and not asked for again")

    def test_init_keeps_answers_and_offers_from_the_content(self):
        self.edit(lambda d: d["sections"].pop(2), "layout")
        out = self.run_in("compose.mjs", "init", "--no-history")
        self.assertEqual(out.returncode, 0, out.stderr)
        got = {r["id"]: r for r in load(self.ff / "layout.json")["sections"]}
        self.assertEqual(got["J1"]["take"], "small-in-a-field")
        self.assertEqual(got["J2"]["is"], "archive", "the ledger calls it an index")
        self.assertEqual(len(got["J2"]["offered"]), 3)
        self.assertNotIn(got["J3"]["take"], got["J2"]["offered"], "what the page uses is not offered again")

    def test_a_file_that_cannot_be_read_is_refused_in_a_sentence(self):
        (self.ff / "layout.json").write_text('{"sections": "none"}', encoding="utf-8")
        out = self.run_in("compose.mjs", "check")
        self.assertEqual(out.returncode, 2)
        self.assertNotIn("    at ", out.stderr)

    def test_the_gate_asks_a_new_plan_and_leaves_an_older_one_alone(self):
        self.assertEqual(self.run_in("start.mjs", "check-proposal").returncode, 0)
        label = load(self.ff / "plan.json")["frames"][0]["label"]
        self.edit(lambda d: d.update(chosen={"label": label, "treatment": "T1"}), "plan")
        gate = lambda: {c["id"]: c for c in json.loads(self.run_in("gate.mjs", "--json").stdout)["checks"]}
        self.assertTrue(gate()["layout"]["ok"], gate()["layout"])
        self.edit(lambda d: d["sections"][2].update(phone="It stacks."), "layout")
        self.assertFalse(gate()["layout"]["ok"])
        self.edit(lambda d: d.pop("layout"), "plan")
        self.assertNotIn("layout", gate())


@needs_browser
class Read(Build):
    def read_page(self, target):
        out = self.run_in("compose.mjs", "read", target, "--json", "--no-history")
        self.assertIn(out.returncode, (0, 1), out.stderr)
        return json.loads(out.stdout)

    def test_a_stock_page_is_named_and_gets_other_forms(self):
        Path(self.dir, "page.html").write_text(STOCK, encoding="utf-8")
        got = self.read_page("page.html")
        rules = {i["rule"] for i in got["issues"] if i["level"] == "fail"}
        self.assertLessEqual({"cards", "twins", "stock-order"}, rules)
        self.assertIn("drift", {i["rule"] for i in got["issues"]}, "it is not the page that was planned")
        advice = {a["id"]: a for a in got["advice"]}
        self.assertEqual(len(advice["J1"]["offers"]), 3)
        run = [r for r in load(self.ff / "evidence.json")["runs"] if r["tool"] == "compose"][-1]
        self.assertFalse(run["pass"])

    def test_directed_pages_hold(self):
        for name in ("directed", "editorial", "dashboard"):
            got = self.read_page(str(PAGES / f"{name}.html"))
            self.assertFalse([i for i in got["issues"] if i["level"] == "fail"], name)


@require(NODE, "node")
class Sections(unittest.TestCase):
    def test_each_section_says_it_is_a_sample_and_works_without_its_script(self):
        entries = {e["id"]: e for e in load(SCRIPTS / "catalog.json")["entries"] if e["kind"] == "section"}
        self.assertEqual({p.stem for p in SECTIONS.glob("*.html")}, set(entries))
        for i, e in entries.items():
            text = (SECTIONS / f"{i}.html").read_text(encoding="utf-8")
            self.assertRegex(text, r"(?i)sample|invented", i)
            self.assertRegex(text, r"@(?:media|container)[^{]*(?:max-width|width\s*<)", f"{i} has no narrow composition")
            self.assertNotRegex(text, r"(?i)lorem|TODO|FIXME", i)
            self.assertNotRegex(text, r"""(?:src|href)=["']https?://(?!fonts\.googleapis\.com[/"])""", f"{i} loads more than its type from another host")

    def test_a_section_pasted_into_a_page_is_named_even_without_its_attribute(self):
        text = (SECTIONS / "parting-lines.html").read_text(encoding="utf-8").replace('data-ff-section="parting-lines"', 'data-own="names"')
        self.assertNotIn("data-ff-section", text)
        worn = (PAGES / "directed.html").read_text(encoding="utf-8").replace("</main>", "\n".join(re.findall(r"<style[\s\S]*?</style>", text)) + re.search(r"<main[^>]*>([\s\S]*)</main>", text).group(1) + "</main>")
        got = module(f"""import {{ nearestStatic, staticSignature, CLONE }} from '@/layout_signature.mjs';
          const near = (t) => nearestStatic(staticSignature(t))[0];
          console.log(JSON.stringify({{ worn: near({json.dumps(worn)}), own: near({json.dumps((PAGES / "directed.html").read_text(encoding="utf-8"))}), limit: CLONE.static }}));""")
        self.assertEqual([got["worn"]["id"], got["worn"]["kind"]], ["parting-lines", "section"])
        self.assertGreaterEqual(got["worn"]["score"], got["limit"])
        self.assertLess(got["own"]["score"], got["limit"], "the page itself is nobody's")

    def test_a_named_section_is_one_part_and_gets_the_layout_made_for_it(self):
        got = json.loads(node("force.mjs", "query", "A pricing section for a scheduling tool", "--json", "--no-history").stdout)
        self.assertEqual(got["fingerprint"]["scope"], "M")
        self.assertEqual({s["role"]: s["id"] for s in got["selected"]}["structure"], "price-as-a-line")
        self.assertNotIn("cost-lines", [s["id"] for s in got["selected"]], "a section brings its own part with it")
        page = json.loads(node("force.mjs", "query", "A landing page for a scheduling tool with a pricing section", "--json", "--no-history").stdout)
        self.assertNotEqual({s["role"]: s["id"] for s in page["selected"]}["structure"], "price-as-a-line", "a page still opens with an opening")
        got = json.loads(node("force.mjs", "query", "Contact section for a blacksmith with opening hours", "--json", "--no-history").stdout)
        self.assertNotIn("opening", got["fingerprint"]["wants"]["sections"])


HOURS = """
  import { readFileSync } from 'node:fs';
  const part = await import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('@/../assets/kit/moments/open-hours.js'), 'utf8')));
  const Real = Date, el = () => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, removeAttribute() {}, append() {}, after() {}, remove() {}, children: [], replaceChildren(...k) { this.children = k; this.lastChild = k.at(-1); }, querySelectorAll: () => [] });
  const told = (iso, rows, opts = {}) => {
    const line = el(), days = rows.map(([d, open]) => ({ ...el(), dataset: { ffDay: String(d), open } })), root = { ...el(), querySelector: () => line, querySelectorAll: () => days };
    globalThis.document = { createElement: el, documentElement: { lang: 'en-GB' }, addEventListener() {}, removeEventListener() {}, hidden: false };
    globalThis.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [iso])); } static now() { return new Real(iso).getTime(); } };
    const p = part.default(root, { zone: 'Europe/Lisbon', say: { yours: '' }, ...opts }, { gsap: { killTweensOf() {} }, tokens: {}, still: true }); p.destroy(); globalThis.Date = Real; return line.textContent; };
  const bar = [[4, '18:00-02:00'], [5, '18:00-02:00']], shop = [1, 2, 3, 4, 5].map((d) => [d, '9:00-13:00 14:00-18:00']);
  console.log(JSON.stringify([told('2026-12-24T23:00:00Z', bar), told('2026-12-25T01:00:00Z', bar), told('2026-12-25T02:30:00Z', bar), told('2026-12-25T23:00:00Z', bar, { shut: ['2026-12-25'] }), told('2026-12-22T13:30:00Z', shop), told('2027-03-27T19:00:00Z', shop)])); process.exit(0);
"""


@require(NODE, "node")
class Hours(unittest.TestCase):
    def test_the_sentence_is_right_past_midnight_on_a_shut_day_and_when_the_clocks_change(self):
        got = module(HOURS)
        for said, want in zip(got, ["Somebody answers until 2:00.", "Somebody answers until 2:00.", "Back today at 18:00.", "Back Thursday at 18:00.", "Back today at 14:00.", "Back Monday at 9:00."]):
            self.assertIn(want, said)


@needs_browser
class SectionsRendered(unittest.TestCase):
    def test_every_section_renders_as_the_grammar_says(self):
        out = node("force.mjs", "check", "--kind", "section", "--json")
        self.assertEqual(out.returncode, 0, out.stdout[-1500:] + out.stderr)

    def test_the_keyboard_moves_the_view_and_escape_brings_the_whole_back(self):
        got = module(CAMERA)
        self.assertEqual([got["rest"]["z"], got["rest"]["pressed"]], ["1.000", None])
        self.assertGreater(float(got["tab"]["z"]), 1.5, "the focus looks")
        self.assertIsNone(got["tab"]["pressed"], "without choosing")
        self.assertEqual(got["enter"]["pressed"], got["enter"]["on"], "Enter chooses")
        self.assertEqual(got["enter"]["row"], got["rest"]["row"], "and the list stays where it was")
        self.assertEqual([got["escape"]["z"], got["escape"]["pressed"], got["escape"]["on"]], ["1.000", None, got["tab"]["on"]], "Escape shows the whole and keeps the place")


CAMERA = """
  import { launch, serve, sleep } from '@/browser.mjs';
  import { fileURLToPath } from 'node:url';
  const site = await serve(fileURLToPath(new URL('@/../assets/kit'))), b = await launch('compose'), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${site.origin}/sections/camera-on-the-thing.html`); await p.waitForSelector('.is-live [data-ff-to]'); await p.locator('[data-ff-places]').scrollIntoViewIfNeeded();
  const now = () => p.evaluate(() => { const cut = (e) => (e ? e.textContent.trim().slice(0, 24) : null); return { z: document.querySelector('.ff-plate').style.getPropertyValue('--ff-z'), on: cut(document.activeElement), pressed: cut(document.querySelector('[data-ff-to][aria-pressed="true"]')), row: Math.round(document.querySelector('[data-ff-places]').getBoundingClientRect().top + scrollY) }; });
  // Waits for what should happen, not for quiet: the first page of a cold browser may get no frame for two seconds. What never happens is asserted below.
  const when = async (test) => { await p.waitForFunction(test, null, { timeout: 20000 }).catch(() => {}); return now(); };
  const got = { rest: await now() };
  await p.keyboard.press('Tab'); for (let i = 0; i < 20 && !(await p.evaluate(() => document.activeElement.matches('[data-ff-to]'))); i++) await p.keyboard.press('Tab');
  got.tab = await when(() => +document.querySelector('.ff-plate').style.getPropertyValue('--ff-z') > 4.9);
  await p.keyboard.press('Enter'); got.enter = await when(() => document.querySelector('[data-ff-to][aria-pressed="true"]'));
  await p.keyboard.press('Escape'); got.escape = await when(() => document.querySelector('.ff-plate').style.getPropertyValue('--ff-z') === '1.000');
  console.log(JSON.stringify(got)); await b.close(); await site.close(); process.exit(0);
"""


if __name__ == "__main__":
    unittest.main()
