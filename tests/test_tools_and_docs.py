# SPDX-License-Identifier: MIT
"""Tests for defects fixed in 0.5.1: eval graders that failed a page for using the
kit, `browser.mjs setup` reporting success without a browser, a test that found a
global Playwright, hand-written counts in the documentation, atlas entries that did
not name the kit part they describe, and palette.mjs options that crashed.

The browser-free tests run anywhere with Node. The rendered one needs Playwright:
set FF_PLAYWRIGHT_DIR (see docs/development/testing.md); without it it is reported
as skipped, never as passed. It loads GSAP from jsDelivr, as the kit does.
"""
import json
import os
import re
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

from support import NODE, ROOT, copy_repo, playwright_dir, read, require, run, write

import sync_docs

SKILL = Path(ROOT, "skills", "form-and-force")
SCRIPTS = SKILL / "scripts"
PW = playwright_dir()
needs_browser = unittest.skipUnless(PW, "set FF_PLAYWRIGHT_DIR to a Playwright install to run the rendered tests")


def catalog():
    return {e["id"]: e["kind"] for e in json.loads((SCRIPTS / "catalog.json").read_text(encoding="utf-8"))["entries"]}


class Temp(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp(prefix="ff-tools-")

    def tearDown(self):
        shutil.rmtree(self.dir, ignore_errors=True)


# ---------------------------------------------------------------- eval graders

PAGE_GRADERS = [(case, "reduced-motion") for case in (
    "ceramics-landing-from-vague-brief", "saas-page-from-facts", "luxury-house-not-a-palette",
    "menu-microinteraction-craft", "studio-site-radical-with-a-way-out")] + [
    ("longform-editorial-reading-first", "reduced-motion-or-no-motion")]
REACT = "gsap-react-scroll-section"

CSS = '<link rel="stylesheet" href="ff-kit/ff-kit.css">'
BUNDLE = '<script src="ff-kit/ff-kit.bundle.js" defer></script>'
MOVES = "<style>h1 { animation: rise 1s both } a { transition: color .2s } @keyframes rise { from { transform: translateY(40px) } }</style>"


def page(head, body="<h1 data-ff='written'>Kiln</h1>"):
    return f"<!doctype html><html lang='en'><head><title>x</title>{head}</head><body>{body}</body></html>"


PAGES = {   # source: accepted by a reduced-motion grader
    "kit bundle": (page(MOVES + CSS + BUNDLE), True),
    "kit, script before stylesheet": (page(MOVES + BUNDLE + CSS), True),
    "kit module": (page(MOVES + CSS + '<script type="module" src="/ff-kit/ff-kit.js"></script>'), True),
    "kit imported in a module script": (page(MOVES + CSS + "<script type=module>import { mountAll } from './ff-kit/ff-kit.js'; mountAll();</script>"), True),
    "hand-written with a reduced path": (page(MOVES + "<style>@media (prefers-reduced-motion: reduce) { h1 { animation: none } }</style>"), True),
    "moves with no reduced path": (page(MOVES), False),
    "mentions the kit": (page(MOVES, "<h1>Kiln</h1><p>Our tool kit: ff-kit.css and ff-kit.js, a kit of parts.</p>"), False),
    "kit stylesheet alone": (page(MOVES + CSS), False),
    "kit script alone": (page(MOVES + BUNDLE), False),
    "kit commented out": (page(MOVES + f"<!-- {CSS} {BUNDLE} -->"), False),
}


def component(imports="", effect="", body="<section ref={ref}><ol><li>Import</li></ol></section>"):
    return f"'use client';\nimport {{ useEffect, useRef }} from 'react';\n{imports}\nexport default function HowItWorks() {{\n  const ref = useRef(null);\n  {effect}\n  return (\n    {body}\n  );\n}}\n"


KIT_BODY = '<section ref={ref} data-ff="staged-subject"><div data-ff-scene><figure data-ff-seat /><div data-ff-words>Import</div></div></section>'
STATIC = "import { scope, mountAll, destroyAll } from '../ff-kit/ff-kit.js';"
COMPONENTS = {   # source: accepted by (lifecycle-safe, plugin-registered, reduced-motion-path)
    "kit.md's example": (component(effect="useEffect(() => { let off; import('../ff-kit/ff-kit.js').then((k) => k.mountAll(ref.current).then((d) => (off = d))); return () => off && off(); }, []);", body=KIT_BODY), (True, True, True)),
    "scope returned from the effect": (component(STATIC, "useEffect(() => scope(ref.current), []);", KIT_BODY), (True, True, True)),
    "scope kept and returned": (component(STATIC, "useEffect(() => {\n    const stop = scope(ref.current);\n    return stop;\n  }, []);", KIT_BODY), (True, True, True)),
    "public folder, cancelled while loading": (component(effect="useEffect(() => {\n    let stop, gone = false;\n    import(/* webpackIgnore: true */ '/ff-kit/ff-kit.js').then(({ scope }) => { if (!gone) stop = scope(ref.current); });\n    return () => { gone = true; stop?.(); };\n  }, []);", body=KIT_BODY), (True, True, True)),
    "destroyAll on unmount": (component(STATIC, "useEffect(() => { mountAll(ref.current); return () => destroyAll(ref.current); }, []);", KIT_BODY), (True, True, True)),
    "hand-written": (component("import gsap from 'gsap';\nimport { ScrollTrigger } from 'gsap/ScrollTrigger';\nimport { useGSAP } from '@gsap/react';\ngsap.registerPlugin(useGSAP, ScrollTrigger);",
                               "useGSAP(() => { const mm = gsap.matchMedia(); mm.add('(prefers-reduced-motion: no-preference)', () => { gsap.to('li', { opacity: 1 }); }); }, { scope: ref });"), (True, True, True)),
    "kit mounted and never stopped": (component(STATIC, "useEffect(() => { mountAll(ref.current); }, []);", KIT_BODY), (False, True, True)),
    "kit loaded, never stopped": (component(effect="useEffect(() => { import('../ff-kit/ff-kit.js').then((k) => k.scope(ref.current)); }, []);", body=KIT_BODY), (False, True, True)),
    "a flag is not a clean-up": (component(STATIC, "useEffect(() => { let gone = false; mountAll(ref.current); return () => { gone = true; }; }, []);", KIT_BODY), (False, True, True)),
    "plain GSAP in an effect": (component("import gsap from 'gsap';", "useEffect(() => { gsap.to('li', { x: 100, scrollTrigger: ref.current }); return () => clearTimeout(0); }, []);"), (False, False, False)),
    "mentions the kit": (component("import gsap from 'gsap';\n// The ff-kit has a part for this; scope() and mountAll() are in ff-kit.js.", "useEffect(() => { gsap.to('li', { x: 100 }); }, []);"), (False, False, False)),
}


def grader(case, name):
    """(front matter keys, pattern) of a regex grader, the pattern as YAML reads a single-quoted string."""
    head = read(ROOT, f"evals/{case}/graders/{name}.md").split("---\n")[1]
    keys = dict(re.findall(r"^(\w+):\s*(.*)$", head, re.M))
    m = re.fullmatch(r"'((?:[^']|'')*)'", keys["pattern"])
    assert m, f"{case}/{name}: the pattern must be one single-quoted YAML string"
    return keys, m.group(1).replace("''", "'")


def found(pairs):
    """Whether each (pattern, text) matches, in JavaScript: the dialect `claude plugin eval` runs."""
    out = run([NODE, "-e", "let s = ''; process.stdin.on('data', (d) => (s += d)).on('end', () => console.log(JSON.stringify(JSON.parse(s).map(([p, t]) => new RegExp(p).test(t)))));"],
              input=json.dumps(pairs))
    assert out.returncode == 0, out.stderr
    return json.loads(out.stdout)


@require(NODE, "node")
class Graders(unittest.TestCase):
    def test_the_grader_files_keep_the_format(self):
        for case, name in [*PAGE_GRADERS, *((REACT, n) for n in ("lifecycle-safe", "plugin-registered", "reduced-motion-path"))]:
            keys, _ = grader(case, name)
            self.assertEqual(set(keys), {"type", "pattern", "target"}, f"{case}/{name}")
            self.assertEqual(keys["type"], "regex")

    def test_a_page_built_with_the_kit_has_a_reduced_path(self):
        for case, name in PAGE_GRADERS:
            _, pattern = grader(case, name)
            got = dict(zip(PAGES, found([(pattern, source) for source, _ in PAGES.values()])))
            self.assertEqual(got, {k: want for k, (_, want) in PAGES.items()}, f"{case}/{name}")

    def test_the_reading_page_may_still_have_no_motion_at_all(self):
        _, pattern = grader(*PAGE_GRADERS[-1])
        self.assertEqual(found([(pattern, page("", "<h1>The last night train</h1>"))]), [True])

    def test_a_large_page_is_graded_quickly(self):
        # The patterns look ahead from the start of the file only, so a long page that fails costs one pass, not one per character.
        _, pattern = grader(*PAGE_GRADERS[0])
        self.assertEqual(found([(pattern, page(MOVES, "<p>clay</p>\n" * 40000))]), [False])

    def test_a_component_that_mounts_and_stops_the_kit_passes_the_lifecycle_graders(self):
        for i, name in enumerate(("lifecycle-safe", "plugin-registered", "reduced-motion-path")):
            _, pattern = grader(REACT, name)
            got = dict(zip(COMPONENTS, found([(pattern, source) for source, _ in COMPONENTS.values()])))
            self.assertEqual(got, {k: want[i] for k, (_, want) in COMPONENTS.items()}, name)

    def test_the_rubric_accepts_the_kit_part_too(self):
        rubric = read(ROOT, f"evals/{REACT}/graders/motion-engineering.md")
        for needed in ("staged-subject", "scope()", "mountAll()", "never stopped"):
            self.assertIn(needed, rubric)


# What moves on a page: every element whose transform, opacity or clip-path changes between two frames, from the first
# frame on, through a scroll to the end. The plugin-eval format has no grader that runs a script, so the rendered half
# of "this page has a reduced path" is checked here, on samples, and not in evals/.
WATCH = r"""
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [browserMjs, dir, ...names] = process.argv.slice(2);
const { launch, serve, sleep } = await import(pathToFileURL(path.resolve(browserMjs)).href);
const srv = await serve(dir, { root: dir }), browser = await launch('test'), out = {};
for (const name of names) for (const reducedMotion of ['no-preference', 'reduce']) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    const last = new WeakMap(); window.moved = [];
    const look = () => {
      for (const el of document.querySelectorAll('body, body *')) {
        const cs = getComputedStyle(el), now = [cs.transform, cs.translate, cs.opacity, cs.clipPath].join('|');
        if (last.has(el) && last.get(el) !== now && window.moved.length < 20) window.moved.push(el.tagName.toLowerCase());
        last.set(el, now);
      }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.goto(`${srv.origin}/${name}.html`, { waitUntil: 'load' });
  if (name === 'kit') await page.waitForFunction(() => document.documentElement.classList.contains('ff-ready'), null, { timeout: 20000 });
  await sleep(900);
  for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 400); await sleep(80); }
  out[`${name} ${reducedMotion}`] = await page.evaluate(() => ({ moved: [...new Set(window.moved)], failed: document.querySelectorAll('[data-ff-failed]').length, parts: document.querySelectorAll('[data-ff-mounted]').length }));
  await ctx.close();
}
await browser.close(); await srv.close();
console.log(JSON.stringify(out));
"""
DISH = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='400'%3E%3Crect width='600' height='400' fill='%23a43'/%3E%3C/svg%3E"
SEATS = ("left:5%;top:10%;width:40%;height:60%", "left:50%;top:20%;width:45%;height:50%", "left:0;top:0;width:100%;height:100%")
STEPS = ("<h1 data-ff='tall-lines' style='height:300px'><span data-ff-line>Every piece</span> <span data-ff-line>is fired once</span></h1><section data-ff='staged-subject'>"
         + "".join(f"""<div data-ff-scene><figure data-ff-seat style="position:absolute;margin:0;{seat}"><img src="{DISH}" alt="" style="width:100%;height:100%;object-fit:cover"></figure><div data-ff-words><h3>Step {i}</h3><p>What happens.</p></div></div>""" for i, seat in enumerate(SEATS))
         + "</section><p style='margin-top:120vh'>The end.</p>")


@needs_browser
class GradersAgainstTheBrowser(Temp):
    def test_what_the_reduced_motion_grader_accepts_holds_still(self):
        env = {**os.environ, "FF_PLAYWRIGHT_DIR": PW, "FF_HISTORY": os.path.join(self.dir, "history.json")}
        added = run([NODE, str(SCRIPTS / "kit.mjs"), "add", "tall-lines", "staged-subject", "--to", os.path.join(self.dir, "ff-kit")], cwd=self.dir, env=env)
        self.assertEqual(added.returncode, 0, added.stderr)
        guard = "<style>@media (prefers-reduced-motion: reduce) { h1, a { animation: none; transition: none } }</style>"
        pages = {"kit": page(CSS + BUNDLE, STEPS), "hand": page(MOVES + guard, "<h1>Kiln</h1>"), "loose": page(MOVES, "<h1>Kiln</h1>")}
        for name, source in pages.items():
            write(self.dir, f"{name}.html", source)
        script = write(self.dir, "watch.mjs", WATCH)
        out = run([NODE, script, str(SCRIPTS / "browser.mjs"), self.dir, *pages], env=env, cwd=self.dir, timeout=180)
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        seen = json.loads(out.stdout.strip().splitlines()[-1])
        _, pattern = grader(*PAGE_GRADERS[0])
        accepted = dict(zip(pages, found([(pattern, source) for source in pages.values()])))
        self.assertEqual(accepted, {"kit": True, "hand": True, "loose": False})
        for name, ok in accepted.items():
            self.assertTrue(seen[f"{name} no-preference"]["moved"], f"{name}: the sample has to move to prove anything")
            self.assertEqual(not seen[f"{name} reduce"]["moved"], ok, f"{name}: {seen[f'{name} reduce']}")
        self.assertEqual((seen["kit reduce"]["parts"], seen["kit reduce"]["failed"]), (2, 0))


# ---------------------------------------------------------------- browser.mjs

# A driver that starts a browser only once `works` exists beside it, and whose cli.js makes it when told to.
DRIVER = """const fs = require('node:fs'), path = require('node:path');
exports.chromium = { launch: async () => {
  if (fs.existsSync(path.join(__dirname, 'works'))) return { version: () => '1.2.3', close: async () => {} };
  throw new Error("browserType.launch: Executable doesn't exist at /nowhere\\nand more");
} };
"""
CLI = """const fs = require('node:fs'), path = require('node:path');
fs.writeFileSync(path.join(__dirname, 'cli-args'), process.argv.slice(2).join(' '));
if (process.env.FF_TEST_DOWNLOAD === 'works') fs.writeFileSync(path.join(__dirname, 'works'), '');
process.exit(process.env.FF_TEST_DOWNLOAD === 'fails' ? 1 : 0);
"""


@require(NODE, "node")
class BrowserSetup(Temp):
    def setUp(self):
        super().setUp()
        self.driver = Path(self.dir, "cache", "form-and-force", "playwright", "node_modules", "playwright-core")
        self.env = {**{k: v for k, v in os.environ.items() if k not in ("FF_PLAYWRIGHT_DIR", "FF_CHROMIUM_PATH", "NODE_PATH")},
                    "XDG_CACHE_HOME": os.path.join(self.dir, "cache"), "HOME": self.dir, "USERPROFILE": self.dir}

    def install_driver(self, at):
        write(at, "package.json", '{ "name": "playwright-core", "version": "0.0.0", "main": "index.js" }')
        write(at, "index.js", DRIVER)
        write(at, "cli.js", CLI)

    def setup_browser(self, **env):
        return run([NODE, str(SCRIPTS / "browser.mjs"), "setup"], cwd=self.dir, env={**self.env, **env})

    def refused(self, out, why):
        self.assertEqual(out.returncode, 2, out.stdout + out.stderr)
        self.assertNotIn("setup done", out.stdout)
        self.assertIn(why, out.stderr)
        self.assertNotIn("    at ", out.stderr, "a stack trace is not a reason")

    def test_setup_is_not_done_when_the_download_fails(self):
        self.install_driver(self.driver)
        self.refused(self.setup_browser(FF_TEST_DOWNLOAD="fails"), "the Chromium download failed")

    def test_setup_is_not_done_when_the_browser_does_not_start(self):
        self.install_driver(self.driver)
        out = self.setup_browser(FF_TEST_DOWNLOAD="useless")
        self.refused(out, "Executable doesn't exist")
        self.assertEqual((self.driver / "cli-args").read_text(), "install chromium")

    def test_setup_says_done_once_a_browser_has_started(self):
        self.install_driver(self.driver)
        out = self.setup_browser(FF_TEST_DOWNLOAD="works")
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertIn("setup done", out.stdout)
        self.assertIn("1.2.3", out.stdout)

    def test_a_named_browser_that_does_not_start_is_named_and_nothing_is_downloaded(self):
        self.install_driver(self.driver)
        self.refused(self.setup_browser(FF_CHROMIUM_PATH="/no/such/chrome", FF_TEST_DOWNLOAD="works"), "/no/such/chrome")
        self.assertFalse((self.driver / "cli-args").exists())

    @unittest.skipIf(os.name == "nt", "the stand-in for npm is a shell script")
    def test_the_driver_is_installed_at_one_exact_version(self):
        self.install_driver(Path(self.dir, "packed"))
        npm = write(self.dir, "bin/npm", f"#!/bin/sh\necho \"$@\" > '{self.dir}/npm-args'\nmkdir -p node_modules && cp -R '{self.dir}/packed' node_modules/playwright-core\n")
        os.chmod(npm, 0o755)
        out = self.setup_browser(PATH=os.path.join(self.dir, "bin") + os.pathsep + os.environ["PATH"], FF_TEST_DOWNLOAD="works")
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertRegex(Path(self.dir, "npm-args").read_text(), r"^install .*\bplaywright-core@\d+\.\d+\.\d+$")

    def paths(self, platform, env, home, only=None):
        """browserPaths() for a machine where every path exists, or only those in `only`."""
        src = ("const [url, platform, env, home, only] = process.argv.slice(1).map((a, i) => (i === 2 || i === 4 ? JSON.parse(a) : a));"
               "const { browserPaths } = await import(url);"
               "console.log(JSON.stringify(browserPaths({ platform, env, home, exists: (p) => !only || only.includes(p) })));")
        out = run([NODE, "--input-type=module", "-e", src, (SCRIPTS / "browser.mjs").as_uri(), platform, json.dumps(env), home, json.dumps(only)])
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)

    def test_browsers_are_looked_for_where_each_platform_puts_them(self):
        mac = self.paths("darwin", {"PATH": "/opt/homebrew/bin:relative"}, "/homes/me")
        for app in ("Google Chrome", "Chromium", "Microsoft Edge", "Brave Browser", "Google Chrome Beta", "Google Chrome Canary"):
            for base in ("/Applications", "/homes/me/Applications"):
                self.assertIn(f"{base}/{app}.app/Contents/MacOS/{app}", mac)
        self.assertIn("/opt/homebrew/bin/chromium", mac)
        self.assertFalse([p for p in mac if "relative" in p], "a relative PATH entry depends on the folder the tool runs in")
        linux = self.paths("linux", {"PATH": "/usr/bin:/nix/bin"}, "/homes/me")
        for p in ("/usr/bin/google-chrome-beta", "/opt/google/chrome/chrome", "/usr/bin/microsoft-edge-stable", "/usr/bin/brave", "/nix/bin/chromium",
                  "/var/lib/flatpak/exports/bin/com.google.Chrome", "/homes/me/.local/share/flatpak/exports/bin/org.chromium.Chromium",
                  "/homes/me/.local/share/flatpak/exports/bin/com.brave.Browser"):
            self.assertIn(p, linux)
        self.assertEqual(len(linux), len(set(linux)), "a browser in a usual place and on PATH is tried once")
        env = {"PROGRAMFILES": "C:\\Program Files", "LOCALAPPDATA": "C:\\Local", "PATH": "D:\\Tools;"}
        win = self.paths("win32", env, "C:\\me")
        for p in ("C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe", "C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe",
                  "C:\\Local\\Chromium\\Application\\chrome.exe", "C:\\Local\\Google\\Chrome\\Application\\chrome.exe", "D:\\Tools\\chrome.exe"):
            self.assertIn(p, win)
        self.assertFalse([p for p in win if "undefined" in p], "an unset variable is not a folder")

    def test_only_browsers_that_exist_are_returned(self):
        one = "/usr/bin/brave"
        self.assertEqual(self.paths("linux", {"PATH": "/usr/bin"}, "/homes/me", [one]), [one])


@require(NODE, "node")
class GlobalPlaywright(Temp):
    def test_the_test_that_asserts_its_absence_does_not_find_a_global_one(self):
        for at in ("global", "home/.node_modules"):   # NODE_PATH, and a folder Node searches by itself
            write(self.dir, f"{at}/playwright-core/package.json", '{ "name": "playwright-core", "version": "0.0.0", "main": "index.js" }')
            write(self.dir, f"{at}/playwright-core/index.js", DRIVER)
        home = os.path.join(self.dir, "home")
        out = run([sys.executable, "-m", "unittest", "test_rendered_tools.WithoutABrowser"], cwd=os.path.join(ROOT, "tests"),
                  env={**os.environ, "NODE_PATH": os.path.join(self.dir, "global"), "HOME": home, "USERPROFILE": home})
        self.assertEqual(out.returncode, 0, out.stderr)


# ---------------------------------------------------------------- palette.mjs

@require(NODE, "node")
class PaletteOptions(unittest.TestCase):
    def palette(self, *args):
        return run([NODE, str(SCRIPTS / "palette.mjs"), *args])

    def test_bad_options_are_refused_with_a_reason(self):
        for args, why in ((["--strategy", "bogus"], 'unknown strategy "bogus"'), (["--strategy", "toString"], "unknown strategy"), (["--hue", "teal"], "--hue takes degrees"),
                          (["--hue", "361"], "--hue takes degrees"), (["--avoid", "30,x"], "--avoid takes degrees"), (["--hue"], "--hue needs a value"),
                          (["--strategy", "--json"], "--strategy needs a value"), (["--huge", "3"], "unknown option --huge"), (["deal"], "unknown command deal"),
                          (["strategies", "--json"], "strategies takes no --json")):
            out = self.palette(*args)
            self.assertEqual((out.returncode, out.stdout), (2, ""), args)
            self.assertIn(why, out.stderr)
            self.assertNotIn("    at ", out.stderr, f"{args} printed a stack trace")

    def test_an_unknown_strategy_is_answered_with_the_ones_there_are(self):
        ids = re.findall(r"^([a-z-]+)\s", self.palette("strategies").stdout, re.M)
        self.assertGreaterEqual(len(ids), 5)
        err = self.palette("--strategy", "bogus").stderr
        for sid in ids:
            self.assertIn(sid, err)

    def test_good_options_are_taken(self):
        out = self.palette("--strategy", "duotone", "--hue", "0", "--avoid", "30,140", "--seed", "a", "--json")
        self.assertEqual(out.returncode, 0, out.stderr)
        got = json.loads(out.stdout)
        self.assertEqual((got["strategy"], got["hue"]), ("duotone", 0))


# ---------------------------------------------------------------- documentation

COUNTED = ("README.md", "docs/reference/tools.md")   # the pages that state how much the skill holds
NUMBER = r"\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\w+teen|(?:twenty|thirty|forty|fifty|sixty)(?:-\w+)?"
NOUN = r"(?:command-line |shared |complete |GSAP |WebGL )?(?:references|tools|modules|screens|patterns|parts|moments|surfaces|openings|sections)"


class Counts(Temp):
    def sync(self, root, *args):
        return run([sys.executable, os.path.join(root, "tooling", "sync_docs.py"), *args])

    def test_the_numbers_come_from_the_files_and_drift_fails_the_check(self):
        root = copy_repo(self.dir)
        skill = "skills/form-and-force"
        before = {k: int(v) for k, v in sync_docs.counts().items()}
        self.assertEqual(self.sync(root, "--check").returncode, 0)
        write(root, f"{skill}/references/new-reference.md", "# New\n")
        write(root, f"{skill}/scripts/new_tool.mjs", "#!/usr/bin/env node\n")
        write(root, f"{skill}/scripts/new_shared.mjs", "export const x = 1;\n")
        data = json.loads(read(root, f"{skill}/scripts/catalog.json"))
        data["entries"] += [{"id": f"new-{kind}", "kind": kind, "job": "New."} for kind in ("moment", "surface", "section")] + [{"id": "new-idea", "kind": "idea", "does": "New.", "principle": "New.", "weak": "New."}]
        write(root, f"{skill}/scripts/catalog.json", json.dumps(data))
        data = json.loads(read(root, f"{skill}/library/index.json"))
        data["sites"].append({**data["sites"][0], "id": "new", "screens": data["sites"][0]["screens"][:1]})
        write(root, f"{skill}/library/index.json", json.dumps(data))
        data = json.loads(read(root, f"{skill}/library/moves.json"))
        data["moves"].append({**data["moves"][0], "id": "new"})
        write(root, f"{skill}/library/moves.json", json.dumps(data))
        stale = self.sync(root, "--check")
        self.assertEqual(stale.returncode, 1)
        for name in ("references", "tools", "sites", "screens", "moves", "kit", "ideas"):
            self.assertIn(f"STALE README.md: {name}\n", stale.stdout)
        self.assertIn("STALE docs/reference/tools.md: shared-modules\n", stale.stdout)
        self.assertEqual(self.sync(root).returncode, 0)
        self.assertEqual(self.sync(root, "--check").returncode, 0)
        shown = dict(re.findall(r'<span data-count="([a-z-]+)">(\d+)</span>', read(root, "README.md") + read(root, "docs/reference/tools.md")))
        after = {**{k: n + 1 for k, n in before.items()}, "kit": before["kit"] + 4, "patterns": before["patterns"]}
        self.assertEqual({k: int(v) for k, v in shown.items()}, {k: after[k] for k in shown})

    def test_a_number_changed_by_hand_or_an_unknown_count_fails_the_check(self):
        root = copy_repo(self.dir)
        good = read(root, "README.md")
        write(root, "README.md", re.sub(r'(<span data-count="tools">)\d+', r"\g<1>14", good, count=1))
        self.assertIn("STALE README.md: tools", self.sync(root, "--check").stdout)
        write(root, "README.md", good + '\n<span data-count="unicorns">3</span>\n')
        out = self.sync(root, "--check")
        self.assertEqual(out.returncode, 1)
        self.assertIn("ERROR README.md: unknown generated block or count 'unicorns'", out.stdout)

    def test_no_count_is_written_by_hand(self):
        for rel in COUNTED:
            text = re.sub(r"<span data-count=[^>]*>[^<]*</span>", "#", read(ROOT, rel))
            by_hand = re.findall(rf"(?i)\b(?:{NUMBER})\s+{NOUN}\b", text)
            self.assertEqual(by_hand, [], f"{rel}: use <span data-count=\"…\"> (tooling/sync_docs.py)")

    def test_the_site_shows_the_number_and_not_the_marker(self):
        out = os.path.join(self.dir, "site")
        built = run([sys.executable, os.path.join(ROOT, "site", "build.py"), "--out", out])
        self.assertEqual(built.returncode, 0, built.stdout + built.stderr)
        html = Path(out, "docs", "reference", "tools.html").read_text(encoding="utf-8")
        shown = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html))
        n = sync_docs.counts()
        self.assertIn(f"The skill ships {n['tools']} command-line tools and {n['shared-modules']} shared modules", shown)
        self.assertNotIn("data-count", shown)


class KitNames(unittest.TestCase):
    """The atlas and the guides say which kit part does what they describe, by its real id."""

    SAID = re.compile(r"Kit (part|layout)s?(?:, [^:`]+)?: (`[^`]+`(?:, `[^`]+`)*)\.")

    def test_the_atlas_names_only_parts_and_layouts_the_kit_has(self):
        kinds, named = catalog(), set()
        atlas = read(ROOT, "skills/form-and-force/references/component-atlas.md").split("\n## 1. ", 1)[1]
        for what, ids in self.SAID.findall(atlas):
            for part in re.findall(r"`([^`]+)`", ids):
                self.assertIn(kinds.get(part), ("section",) if what == "layout" else ("moment", "surface", "section"), part)
                named.add(part)
        self.assertEqual(len(self.SAID.findall(atlas)), len(re.findall(r"\bKit (?:part|layout)", atlas)), "a clause the pattern cannot read")
        self.assertLessEqual({"page-transition", "menu-bands", "open-plane", "hand-label", "staged-subject"}, named)
        for part in re.findall(r"To read: ((?:`[^`]+`(?:, )?)+)\.", atlas):
            for i in re.findall(r"`([^`]+)`", part):
                self.assertEqual(kinds.get(i), "section", i)

    def test_the_guides_name_only_parts_the_kit_has(self):
        """Every `kit.mjs show` and `kit.mjs add` in the documentation names a part that exists."""
        kinds, named = catalog(), set()
        for rel in ("README.md", "docs/quick-start.md", "docs/guides/building.md", "docs/reference/kit.md", "docs/reference/tools.md"):
            for ids in re.findall(r"kit\.mjs (?:show|add) ([a-z][a-z -]*)", read(ROOT, rel)):
                said = set(re.findall(r"(?<!-)\b[a-z]+(?:-[a-z]+)*", ids.split(" --")[0]))
                self.assertEqual(said - set(kinds), set(), rel)
                named |= said
        self.assertTrue(named, "the documentation shows no example")


if __name__ == "__main__":
    unittest.main()
