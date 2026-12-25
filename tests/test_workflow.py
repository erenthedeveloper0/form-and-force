# SPDX-License-Identifier: MIT
"""Tests for the way through a build: the words before the markup, the references by stage, and the one next step.

The recorded job in tests/fixtures/proposals/ceramics has a draft that holds. Each failing case is that draft, or a small
page made from it, with one thing changed.
"""
import json
import os
import re
import shutil
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from support import NODE, require, run
from test_taste import FIXTURE, PAGES, PW, Build, SCRIPTS, load, module, needs_browser, node


def page_of(copy, extra=""):
    rows = "\n".join(f"<section data-act=\"{s['id']}\"><h2>{s['heading']}</h2><p>{s['lead'] or ''} {' '.join(s['body'])}</p></section>" for s in copy["sections"])
    return f"<!doctype html><html lang=\"en\"><head><title>Spyhole</title></head><body><main>{rows}<a href=\"#ask\">{copy['action']['label']}</a>{extra}</main></body></html>"


@require(NODE, "node")
class Draft(Build):
    def draft(self):
        out = self.run_in("copy.mjs", "check", "--json")
        self.assertIn(out.returncode, (0, 1), out.stderr)
        return json.loads(out.stdout)

    def refuses_draft(self, rule, pattern, change):
        shutil.copy(FIXTURE / "copy.json", self.ff / "copy.json")
        self.edit(change, "copy")
        got = self.draft()
        said = [i for i in got["issues"] if i["level"] == "fail" and i["rule"] == rule]
        self.assertTrue(said, f"no {rule} among {got['issues']}")
        self.assertRegex(" | ".join(i["text"] for i in said), pattern)

    def test_the_recorded_draft_holds(self):
        got = self.draft()
        self.assertEqual(got["status"], "PASS", got["issues"])

    def test_each_rule_is_broken_by_one_change(self):
        row = lambda i, **kw: lambda d: d["sections"][i].update(kw)
        cases = [
            ("what-it-is", "a stranger cannot tell", row(0, heading="Look closer.", lead="It glows at 1,222 °C.")),
            ("figure", "4,000 is in no fact|4000 is in no fact", row(1, lead="We have fired 4,000 pots since the door first shut.")),
            ("claim", "award-winning", row(1, lead="Cold air cracks the pots in our award-winning kiln.")),
            ("label", "name of a drawer", row(1, heading="Our process")),
            ("contrast", "says what it is not", row(1, heading="Not a shop. A kiln.")),
            ("fact", "a rival could print it", row(3, heading="Made with love", lead="You will notice.", facts=["F8"])),
            ("fact", "stands on no fact", row(3, facts=[])),
            ("register", "seamless", row(1, lead="Cold air cracks the pots, so the wait is seamless.")),
            ("voice", "handcrafted", row(1, lead="Cold air cracks handcrafted pots.")),
            ("voice", "a sentence of", row(4, body=["Say what it is for and how to reach you and when you would like to have it and who will be drinking from it."])),
            ("room", "words, 14 in the ledger", row(0, body=["The pots are there, in the glow, on a shelf nobody can see until it cools."])),
            ("action", "does not say where it goes", row(2, action="Learn more")),
            ("action", "could be on any page", lambda d: d["action"].update(label="Get started")),
            ("sees", "what the visitor sees", row(2, sees="")),
            ("draft", "has no words for it", lambda d: d["sections"].pop()),
            ("residue", "left by whoever", row(4, lead="[Your text here] One firing holds about forty pieces.")),
        ]
        for rule, pattern, change in cases:
            with self.subTest(rule=rule, pattern=pattern):
                self.refuses_draft(rule, pattern, change)

    def test_a_reason_answers_a_rule_but_never_an_invented_figure(self):
        def change(d):
            d["sections"][1]["heading"] = "Our process"
            d["sections"][1]["lead"] = "Cold air cracks 900 pots a year."
            d["justified"] = {"label": "the studio calls the room The Process, and it is painted on the door", "figure": "it sounds right"}
        self.edit(change, "copy")
        fails = {i["rule"] for i in self.draft()["issues"] if i["level"] == "fail"}
        self.assertIn("figure", fails)
        self.assertNotIn("label", fails)

    def test_a_section_may_be_silent_and_a_sample_may_have_figures(self):
        def change(d):
            d["sections"][1].update(heading=None, lead=None, silent="the glow says it")
            d["sections"][3].update(sample=True, heading="This cup holds 310 ml.")
        self.edit(change, "copy")
        self.assertEqual(self.draft()["status"], "PASS", self.draft()["issues"])

    def test_init_keeps_what_was_written_and_adds_a_row(self):
        self.edit(lambda d: d["ledger"].append({**d["ledger"][1], "id": "J5"}))
        self.assertEqual(self.run_in("copy.mjs", "init").returncode, 0)
        doc = load(self.ff / "copy.json")
        self.assertEqual(doc["sections"][0]["heading"], "There are eleven pots in front of you.")
        self.assertEqual(doc["sections"][-1]["id"], "J5")

    def test_a_file_that_cannot_be_read_is_refused_in_a_sentence(self):
        (self.ff / "copy.json").write_text('{"sections": "none"}', encoding="utf-8")
        for cmd in ("check", "page", "show", "init"):
            out = self.run_in("copy.mjs", cmd)
            self.assertEqual(out.returncode, 2, cmd)
            self.assertNotIn("at file:", out.stderr)


@require(NODE, "node")
class Page(Build):
    def check_page(self, extra="", change=None):
        copy = load(self.ff / "copy.json")
        html = page_of(copy, extra)
        Path(self.dir, "index.html").write_text(change(html) if change else html, encoding="utf-8")
        return json.loads(self.run_in("copy.mjs", "page", "--json").stdout)

    def fails(self, got):
        return {i["rule"] for i in got["issues"] if i["level"] == "fail"}

    def test_a_page_with_its_words_passes(self):
        got = self.check_page()
        self.assertEqual(got["status"], "PASS", got["issues"])

    def test_what_nobody_could_have_known_is_named(self):
        self.assertEqual(self.fails(self.check_page("<p>Trusted by potters everywhere</p>")), {"claim"})
        self.assertEqual(self.fails(self.check_page("<p>Over 1,200 happy customers</p>")), {"figure"})
        self.assertEqual(self.fails(self.check_page("<p>A firing holds about 40 pieces, and a cup 280 ml.</p>")), set())
        self.assertEqual(self.fails(self.check_page("<style>.a{width:98%}</style><script>const more = '300 clients';</script>")), set(), "code is not copy")

    def test_a_lost_heading_and_a_vague_link_fail_and_a_late_heading_is_only_said(self):
        self.assertEqual(self.fails(self.check_page(change=lambda h: h.replace("Come back when it is cold.", "The pots"))), {"missing"})
        self.assertEqual(self.fails(self.check_page('<a href="/x">Learn more →</a>')), {"action"})
        self.assertEqual(self.fails(self.check_page('<a href="/x" aria-label="The firing log">More</a>')), set())
        got = self.check_page("<h2>Something added on the way</h2>")
        self.assertEqual(got["status"], "PASS")
        self.assertTrue(any(i["rule"] == "late" for i in got["issues"]))


@require(NODE, "node")
class Stages(Build):
    """The recorded job, taken up to its plan, and what each stage is told."""

    def plan(self):
        out = self.run_in("start.mjs", "check-proposal")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        return load(self.ff / "plan.json")

    def next(self, cwd=None):
        out = self.run_in("next.mjs", "--json", cwd=cwd)
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)

    def test_an_idea_that_was_found_gets_references_that_differ_by_frame(self):
        plan = self.plan()
        self.assertEqual(plan["source"], "proposed")
        seen = []
        for f in plan["frames"]:
            self.assertTrue(f["refs"]["selected"], f"frame {f['label']} has nothing to study")
            seen += [r["id"] for r in f["refs"]["selected"]]
        self.assertEqual(len(seen), len(set(seen)), "two frames study the same reference")

    def test_a_query_for_a_found_frame_does_not_crash(self):
        self.plan()
        out = self.run_in("force.mjs", "query", "--frame", "A", "--json", "--no-history")
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertIn("scroll", json.loads(out.stdout)["fingerprint"]["wants"]["triggers"])

    def test_each_stage_is_told_what_it_decides(self):
        plan = self.plan()
        packet = lambda stage: self.run_in("force.mjs", "packet", "--frame", "A", "--stage", stage).stdout
        sketch, build = packet("sketch"), packet("build")
        self.assertNotIn("assets/kit", sketch, "a sketch is told no file")
        self.assertNotIn("kit.mjs show", sketch)
        self.assertIn("assets/kit", build)
        moving = [f for f in plan["frames"] if any(r["role"] == "motion" for r in f["refs"]["selected"])]
        self.assertTrue(moving, "no frame has a motion reference")
        for f in moving:
            told = self.run_in("force.mjs", "packet", "--frame", f["label"], "--stage", "motion").stdout
            self.assertIn(f["treatment"]["signature"]["moment"][:60], told, "the motion reference stands beside the moment it serves")
            self.assertNotIn("STRUCTURE", told)
        self.assertLess(len(sketch), len(plan["frames"][0]["refs"]["packet"]))
        self.assertEqual(self.run_in("force.mjs", "packet", "--frame", "A", "--stage", "later").returncode, 2)

    def test_constraints_hold_for_a_found_idea(self):
        got = module("""
          import { fingerprint, filterPool, loadIndex, query, withTreatment } from '@/force.mjs';
          import fs from 'node:fs';
          const t = JSON.parse(fs.readFileSync(process.argv[1], 'utf8')).treatments[0];
          const r = query(withTreatment(fingerprint('A site for a ceramics studio, no WebGL'), { label: 'A', treatment: t }), { noCache: true });
          const by = loadIndex().byId; console.log(JSON.stringify(r.selected.map((x) => by[x.id].tech)));""", FIXTURE / "concepts.json")
        self.assertTrue(got)
        self.assertFalse([t for t in got if "webgl" in t])

    def test_the_next_step_follows_the_files(self):
        self.assertEqual(self.next()["id"], "taste")
        shutil.move(self.ff / "taste.json", self.ff / "kept.json")
        self.assertEqual(self.next()["id"], "taste")
        shutil.move(self.ff / "critic.json", self.ff / "critic-kept.json")
        self.assertEqual(self.next()["id"], "critic")
        shutil.move(self.ff / "critic-kept.json", self.ff / "critic.json")
        self.edit(lambda d: d["subject"].update(facts=d["subject"]["facts"][:3]), "direction")
        self.assertEqual(self.next()["id"], "read")
        shutil.copy(FIXTURE / "direction.json", self.ff / "direction.json")
        shutil.move(self.ff / "kept.json", self.ff / "taste.json")
        self.plan()
        shutil.move(self.ff / "copy.json", self.ff / "copy-kept.json")
        self.assertEqual(self.next()["id"], "copy")
        shutil.move(self.ff / "copy-kept.json", self.ff / "copy.json")
        got = self.next()
        self.assertEqual((got["id"], got["force"]), ("sketch", "sketch"))
        self.edit(lambda d: d["sections"][1].update(heading="Our process"), "copy")
        self.assertEqual(self.next()["id"], "copy", "a stage that was undone comes back")

    def test_asking_never_uses_up_a_try(self):
        before = (self.ff / "request.json").read_text(encoding="utf-8")
        self.next(); self.next()
        self.assertEqual((self.ff / "request.json").read_text(encoding="utf-8"), before)

    def test_it_finds_the_build_from_a_folder_inside_and_says_when_there_is_none(self):
        self.plan()
        inside = Path(self.dir, "src", "styles")
        inside.mkdir(parents=True)
        self.assertEqual(self.next(cwd=str(inside))["id"], "sketch")
        with tempfile.TemporaryDirectory() as empty:
            out = node("next.mjs", cwd=empty)
            self.assertEqual(out.returncode, 1)
            self.assertIn("start.mjs", out.stderr)

    def test_a_section_is_not_sent_through_the_stages_of_a_site(self):
        with tempfile.TemporaryDirectory() as d:
            out = node("start.mjs", "Redesign the pricing section of this page", "--deal", "--scope", "M", "--no-history", cwd=d)
            self.assertEqual(out.returncode, 0, out.stderr)
            got = self.next(cwd=d)
            self.assertEqual(got["id"], "dealt")
            listed = node("next.mjs", "--all", cwd=d).stdout
            self.assertLess(got["of"], 7, listed)
            for stage in ("taste brief", "The words", "The score", "The signature"):
                self.assertNotIn(stage, listed)

    def test_every_check_of_the_gate_has_a_stage_and_every_script_named_exists(self):
        got = module("import { KIT_FIRST, STAGES } from '@/next.mjs'; console.log(JSON.stringify([...KIT_FIRST, ...STAGES]))")
        source = (SCRIPTS / "gate.mjs").read_text(encoding="utf-8")
        ids = set(re.findall(r"(?:add|rendered)\('([\w ]+)'", source))
        self.assertEqual(ids, {g for s in got for g in s.get("gate", [])})
        for s in got:
            for name in re.findall(r"\b([a-z_]+\.mjs)\b", " ".join(s["run"])):
                self.assertTrue((SCRIPTS / name).exists(), f"{s['id']}: {name}")
            for ref, sections in re.findall(r"(references/[\w-]+\.md)((?:,? §\d+)*)", s["read"]):
                self.assertTrue((SCRIPTS.parent / ref).exists(), f"{s['id']}: {ref}")
                for n in re.findall(r"\d+", sections):
                    self.assertRegex((SCRIPTS.parent / ref).read_text(encoding="utf-8"), rf"(?m)^## {n}\. ", f"{s['id']}: {ref} §{n}")

    def test_the_score_and_so_each_builder_starts_with_the_words(self):
        self.plan()
        with open(self.ff / "plan.json", encoding="utf-8") as f:
            label = json.load(f)["frames"][0]["label"]
        self.edit(lambda d: d.update(chosen={"label": label, "treatment": "T1"}), "plan")
        shutil.rmtree(self.ff / "scores", ignore_errors=True)   # the recorded ones were written before there was a draft
        out = self.run_in("flow.mjs", "init")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        first = load(next((self.ff / "scores").glob("*.json")))["acts"][0]["copy"]
        self.assertIn("There are eleven pots in front of you. / A ceramics studio", first)

    def test_the_gate_holds_the_words_and_leaves_an_older_plan_alone(self):
        self.plan()
        self.edit(lambda d: d["sections"][1].update(lead="Trusted by 300 restaurants."), "copy")
        gate = lambda: {c["id"]: c for c in json.loads(self.run_in("gate.mjs", "--json").stdout)["checks"]}
        self.assertFalse(gate()["copy"]["ok"])
        self.edit(lambda d: d.pop("copy"), "plan")
        self.assertNotIn("copy", gate())


@needs_browser
class System(unittest.TestCase):
    """Whether the controls, the corners and the left edges of a rendered page agree."""

    def triggers(self, page):
        out_dir = tempfile.mkdtemp(prefix="ff-system-")
        self.addCleanup(shutil.rmtree, out_dir, ignore_errors=True)
        out = node("audit_page.mjs", PAGES / page, "--viewports", "1440x900", "--out", out_dir, cwd=tempfile.gettempdir(), env={"FF_PLAYWRIGHT_DIR": PW or ""})
        self.assertIn(out.returncode, (0, 1), out.stderr)
        got = json.loads(node("taste.mjs", "measure", Path(out_dir, "report.json"), "--json", cwd=out_dir).stdout)
        return {t["id"] for t in got["triggers"]}

    def test_a_page_of_several_systems_is_named_and_a_coherent_one_is_not(self):
        ours = {"buttons-disagree", "many-corners", "edges-almost-align"}
        with ThreadPoolExecutor(2) as both:
            drift, sound = both.map(self.triggers, ("system-drift.html", "motion-crafted.html"))
        self.assertEqual(drift & ours, ours)
        self.assertEqual(sound & ours, set())


@needs_browser
@require(NODE, "node")
class Prints(unittest.TestCase):
    """The sheets of paper, the picture that travels to the next page, and the surfaces' own clock."""

    def test_sheets_bend_settle_and_stop_and_a_picture_travels(self):
        with tempfile.TemporaryDirectory(prefix="ff-prints-") as d:
            site = Path(d, "site")
            site.mkdir()
            self.assertEqual(node("kit.mjs", "add", "hung-prints", "page-transition", "--to", site / "ff-kit", cwd=d).returncode, 0)
            for name in ("portrait", "wide"):
                shutil.copy2(SCRIPTS.parent / "assets" / "kit" / "placeholders" / f"{name}.svg", site)
            head = ("<meta charset='utf-8'><meta name='viewport' content='width=device-width, initial-scale=1'><link rel='stylesheet' href='ff-kit/ff-kit.css'>"
                    "<style>@view-transition { navigation: auto; } main { padding: 80px; min-height: 2400px; } ul { display: flex; gap: 60px; list-style: none; padding: 0; } img { display: block; width: 300px; height: auto; }</style>"
                    "<script type='module' src='ff-kit/ff-kit.js'></script>")
            (site / "index.html").write_text(f"<!doctype html><html lang='en'><head><title>One</title>{head}</head><body data-ff='page-transition'><main><h1>One</h1>"
                                             "<div data-ff='hung-prints'><ul><li><a href='two.html' id='go'><img src='portrait.svg' alt='A sample plate' data-ff-carry></a></li><li><a href='#x'><img src='wide.svg' alt='Another'></a></li></ul></div></main></body></html>")
            (site / "two.html").write_text(f"<!doctype html><html lang='en'><head><title>Two</title>{head}</head><body data-ff='page-transition'><main><h1>Two</h1><img src='portrait.svg' alt='A sample plate' data-ff-carried style='width:700px'></main></body></html>")
            script = Path(d, "drive.mjs")
            script.write_text(DRIVE, encoding="utf-8")
            out = run([NODE, str(script), str(SCRIPTS / "browser.mjs"), str(site)], env={**os.environ, "FF_PLAYWRIGHT_DIR": PW}, timeout=110)
            self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
            r = json.loads(out.stdout.strip().splitlines()[-1])
        self.assertEqual(r["errors"], [])
        self.assertGreater(r["stirred"], 0, "scrolling past draws")
        self.assertEqual(r["idle"], 0, "a sheet that hangs still costs nothing")
        self.assertGreater(r["focused"], 0, "the keyboard lifts an edge too")
        self.assertEqual((r["links"], r["inList"]), (2, "LI LI"), "the list is the page's own")
        self.assertTrue(r["carried"], "the pressed picture has its own transition into the next page")
        self.assertEqual(r["leftBehind"], "", "and no name is left on it")
        self.assertGreater(r["perFrame"], 0.5, "the surface ran")
        self.assertLessEqual(r["perFrame"], 1.5, "a surface that wakes itself while it draws gets one frame, not two")
        self.assertEqual(r["reducedIdle"], 0)


DRIVE = r"""
import path from 'node:path';
const [browserMjs, site] = process.argv.slice(2);
const { launch, serve, sleep } = await import(browserMjs);
const srv = await serve(path.join(site, 'index.html'));
const browser = await launch('test');
const out = { errors: [] };
const count = () => {
  window.__draws = 0; const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...a) { const c = get.apply(this, a); if (c && c.drawElements && !c.__ff) { c.__ff = 1; for (const k of ['drawElements', 'drawArrays']) { const f = c[k].bind(c); c[k] = (...x) => { window.__draws++; return f(...x); }; } } return c; };
};
const during = async (page, act, ms) => { const a = await page.evaluate(() => window.__draws); await act(); await sleep(ms); return (await page.evaluate(() => window.__draws)) - a; };
const url = srv.url;
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
await ctx.addInitScript(count);
const page = await ctx.newPage();
page.on('pageerror', (e) => out.errors.push(String(e)));
await page.goto(url, { waitUntil: 'load' });
await page.waitForSelector('[data-ff="hung-prints"] canvas', { state: 'attached', timeout: 20000 });
await sleep(1500);
out.stirred = await during(page, () => page.mouse.wheel(0, 160), 500);
await page.mouse.move(1270, 790);
await sleep(7000);
out.idle = await during(page, async () => {}, 1000);
out.focused = await during(page, () => page.focus('#go'), 400);
out.links = await page.locator('[data-ff="hung-prints"] a').count();
out.inList = await page.evaluate(() => [...document.querySelector('[data-ff="hung-prints"] ul').children].map((e) => e.tagName).join(' '));
await ctx.addInitScript(() => addEventListener('pagereveal', (e) => { window.__carried = false; if (e.viewTransition) e.viewTransition.ready.then(() => { window.__carried = document.getAnimations().some((a) => /ff-carried/.test(a.effect && a.effect.pseudoElement || '')); }, () => {}); }));
await page.click('#go');
await page.waitForURL(/two\.html/, { timeout: 15000 });
await sleep(1500);
out.carried = await page.evaluate(() => window.__carried);
await page.goBack(); await sleep(1200);
out.leftBehind = await page.evaluate(() => document.querySelector('[data-ff-carry]').style.viewTransitionName || '');

// A surface that calls wake() inside its own step.
const lab = await ctx.newPage();
await lab.goto(new URL('two.html', url).href, { waitUntil: 'load' });
out.perFrame = await lab.evaluate(async () => {
  const { createSurface } = await import('./ff-kit/surfaces/gl.js');
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;width:200px;height:200px'; document.body.append(box);
  let steps = 0, frames = 0, s;
  s = createSurface(box, { frag: 'precision mediump float; void main(){ gl_FragColor = vec4(1.0); }', animate: false, onFrame: () => { if (++steps < 400 && s) s.wake(0.5); } });
  s.wake(0.5);
  await new Promise((done) => { const tick = () => { if (++frames < 40) requestAnimationFrame(tick); else done(); }; requestAnimationFrame(tick); });
  const got = steps / frames; s.destroy(); return got;
});
await ctx.close();

const calm = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
await calm.addInitScript(count);
const still = await calm.newPage();
await still.goto(url, { waitUntil: 'load' });
await sleep(2500);
out.reducedIdle = await during(still, () => still.mouse.wheel(0, 0), 600);
await browser.close();
if (srv.close) await srv.close();
console.log(JSON.stringify(out));
process.exit(0);
"""


if __name__ == "__main__":
    unittest.main()
