# SPDX-License-Identifier: MIT
"""The hook that loads the skill: a request for a website is recognised before the first file is written, in plain words and
in other languages, and everything else is left alone."""
import json
import re
import unittest
from pathlib import Path

from support import NODE, ROOT, load, node, require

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
    # The page is a file, or goes without saying.
    ("Add a testimonials section to src/pages/index.astro", "section", "M"),
    ("add a pricing section to src/app/page.tsx", "section", "M"),
    ("Add a testimonials section", "section", "M"),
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
    "Add a pricing section to the README",
    "Add a features section to docs/index.html",
    "Add a history section to the config parser",
    "Add a section to the test file",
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
        for needed in ("Skill tool", "form-and-force", "another design skill", "ignore this note"):
            self.assertIn(needed, text)
        self.assertLess(len(text), 700, "a note, not a manual")

    def test_hook_is_silent_for_other_work_bad_input_and_when_turned_off(self):
        for stdin, env in ((json.dumps({"prompt": "Fix the login API"}), {}), ("not json", {}),
                           (json.dumps({"prompt": "Make me a portfolio site."}), {"FF_ACTIVATE": "off"})):
            out = node("activate.mjs", "--hook", stdin=stdin, env=env)
            self.assertEqual(out.returncode, 0)
            self.assertEqual(out.stdout, "", stdin)

    def test_the_plugin_hooks_point_at_real_scripts(self):
        hooks = load(Path(ROOT, "hooks", "hooks.json"))["hooks"]
        self.assertEqual(set(hooks), {"UserPromptSubmit"}, "nothing holds a session open")
        for event in hooks.values():
            for h in event[0]["hooks"]:
                m = re.search(r"\$\{CLAUDE_PLUGIN_ROOT\}/(\S+?\.mjs)\"? --hook", h["command"])
                self.assertTrue(m, h["command"])
                self.assertTrue(Path(ROOT, m.group(1)).is_file(), m.group(1))
                self.assertLessEqual(h["timeout"], 120)


# ---------------------------------------------------------------- libraries


# ---------------------------------------------------------------- the kit


# ---------------------------------------------------------------- evidence written by several tools at once


# ---------------------------------------------------------------- start.mjs


# ---------------------------------------------------------------- evidence and the gate


# ---------------------------------------------------------------- the documented commands exist


# ---------------------------------------------------------------- the execution defaults, measured

    def test_a_part_of_a_page_that_is_there_is_one_section(self):
        for prompt in ("Add a testimonials section to my homepage", "Put a FAQ on our website", "Redesign the pricing on our landing page",
                       "Add a pricing section to our scheduling tool's landing page: three plans, monthly and yearly"):
            got = json.loads(node("activate.mjs", prompt, "--json").stdout)
            self.assertEqual((got["kind"], got["scope"]), ("section", "M"), prompt)
        for prompt in ("Build a landing page with a pricing section and a testimonials section", "Make a landing page with a hero section for our new product site"):
            self.assertEqual(json.loads(node("activate.mjs", prompt, "--json").stdout)["scope"], "L", prompt)
        for prompt in ("Add an installation section to the docs page", "Add a section to the README about our website", "Add an index to the pricing table in our database",
                       "Write unit tests for the menu component on our site", "Fix the type error on the pricing page"):
            self.assertEqual(json.loads(node("activate.mjs", prompt, "--json").stdout)["kind"], "none", prompt)


@require(NODE, "node")
class PlainRequests(unittest.TestCase):
    STARTS = ["Make me a website for VisionPilot.", "Make me a portfolio site.", "Build a creative studio website.", "Design an architecture portfolio.",
              "Bana seramik atölyem için bir web sitesi yap.", "Hazme una página web para mi estudio de cerámica.", "Make me a landing page. Put it in a single index.html in this folder."]
    SILENT = ["Fix the TypeScript errors in this folder", "Add pagination to the orders endpoint", "Make the pricing page load faster",
              "Rename this variable", "Update the README in this repository", "Why is this test failing?"]

    def test_they_reach_the_skill(self):
        for prompt in self.STARTS:
            got = json.loads(node("activate.mjs", prompt, "--json").stdout)
            self.assertNotEqual(got["kind"], "none", prompt)
        here = json.loads(node("activate.mjs", self.STARTS[-1], "--json").stdout)
        self.assertEqual(here["kind"], "site", '"this folder" is not a page to redesign')

    def test_website_is_a_word_in_other_languages_too(self):
        for prompt in ("Mach mir eine Website für mein Café", "Erstelle eine moderne Website", "Ich brauche ein Portfolio", "Maak een website voor mijn bakkerij", "Fais-moi un site pour mon café", "Faça um site para o meu café"):
            got = json.loads(node("activate.mjs", prompt, "--json").stdout)
            self.assertEqual((got["kind"], got["sure"]), ("site", False), prompt)
        for prompt in ("Schreibe eine SQL-Migration", "Was ist eine API?", "count requests per site", "un-minify the site bundle"):
            self.assertEqual(json.loads(node("activate.mjs", prompt, "--json").stdout)["kind"], "none", prompt)

    def test_engineering_does_not(self):
        for prompt in self.SILENT:
            self.assertEqual(json.loads(node("activate.mjs", prompt, "--json").stdout)["kind"], "none", prompt)

    def test_where_the_words_cannot_tell_the_model_decides(self):
        out = node("activate.mjs", "--hook", stdin=json.dumps({"prompt": self.STARTS[4], "session_id": "s"}))
        text = json.loads(out.stdout)["hookSpecificOutput"]["additionalContext"]
        self.assertTrue(text.startswith("Form & Force: if this request asks for a website"), text)


if __name__ == "__main__":
    unittest.main()
