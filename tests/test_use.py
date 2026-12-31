# SPDX-License-Identifier: MIT
"""A page in use (skills/form-and-force/scripts/use.mjs, by `look.mjs --use`): a visitor's steps as one writes them, and with a
browser what the page answered. Four of five paid sessions wrote a script of their own for this, and three never opened look.mjs."""
import json
import tempfile
import unittest
from pathlib import Path

from support import NODE, SCRIPTS, needs_browser, require, run

READ = "const { readSteps } = await import(process.argv[1]); console.log(JSON.stringify(readSteps(process.argv[2])));"


def steps(text):
    out = run([NODE, "--input-type=module", "-e", READ, (SCRIPTS / "use.mjs").as_uri(), text])
    assert out.returncode == 0, out.stderr
    return json.loads(out.stdout)


@require(NODE, "node")
class Steps(unittest.TestCase):
    def test_steps_are_read_as_one_would_write_them(self):
        got = steps("drag 80%,45% 20%,45% 10%,80% in 900; click nav a:nth-child(2); type #name \"Ada; Lovelace\"; key ArrowRight x3\nscroll 50%; wheel -300; wait 400")["steps"]
        self.assertEqual([s["how"] for s in got], ["drag", "click", "type", "key", "scroll", "wheel", "wait"])
        self.assertEqual((got[0]["places"], got[0]["ms"]), (["80%,45%", "20%,45%", "10%,80%"], 900))
        self.assertNotIn("words", got[1], "a selector without quotes is a selector")
        self.assertEqual(steps("click \"And one for 3A\"")["steps"][0], {"said": "click \"And one for 3A\"", "how": "click", "where": "And one for 3A", "words": True})
        self.assertEqual(got[1]["where"], "nav a:nth-child(2)", "a selector may have spaces in it")
        self.assertEqual((got[2]["where"], got[2]["text"]), ("#name", "Ada; Lovelace"), "what stands in quotes is one thing")
        self.assertEqual((got[3]["key"], got[3]["times"]), ("ArrowRight", 3))
        self.assertEqual(steps("type 'hello there'")["steps"][0], {"said": "type 'hello there'", "how": "type", "where": None, "text": "hello there"})
        self.assertEqual(steps("drag \".card h2\" .bin")["steps"][0]["places"], [".card h2", ".bin"])

    def test_a_step_that_cannot_be_read_is_refused_in_a_sentence(self):
        for text, why in (("", "it is empty"), ("press Enter", "no step is called press"), ("drag 80%,45%", "from one place to another"), ("wait soon", "takes a number"), ("click", "needs something"), ("key Tab three", "pressed once")):
            self.assertIn(why, steps(text)["error"], text)
        out = run([NODE, str(SCRIPTS / "look.mjs"), str(SCRIPTS), "--use", "press Enter"])
        self.assertEqual(out.returncode, 2)
        self.assertIn("The steps are: drag", out.stderr, "and one learns what there is")


# A bar one drags, which takes a second to come in; a dot that never rests; a button that does nothing; a link outside the screen.
PAGE = """<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>In use</title><style>*{margin:0;box-sizing:border-box}body{font:20px/1.4 Helvetica,Arial,sans-serif;height:200vh;overflow-x:hidden}
#bar{position:absolute;left:10%;top:40vh;width:80%;height:30vh;background:#246;touch-action:none;animation:in 1.4s linear}@keyframes in{from{transform:translateY(-300px)}}#bar i{position:absolute;inset:0 auto 0 0;width:20%;background:#fb3}
#dot{position:absolute;right:20px;top:20px;width:60px;height:60px;background:#c22;animation:turn 1s linear infinite}@keyframes turn{to{transform:rotate(1turn)}}
#away{position:absolute;left:-900px;top:0}#lid{position:absolute;left:20px;top:80vh;width:200px;height:60px;background:#eee}#under{position:absolute;left:30px;top:81vh}h1{padding:20px}input{margin:20px;font:inherit}#pick{position:relative}#pick input{position:absolute;inset:0;margin:0;opacity:0}#pick input:checked+span{background:#246;color:#fff}</style>
<h1>Pull the bar</h1><a id="away" href="#x">Somewhere else</a><label id="pick"><input type="checkbox"><span>Restored</span></label><button id="dead">Nothing happens</button><input id="name" aria-label="Your name"><div id="dot"></div><div id="bar"><i></i></div><button id="under">Send</button><div id="lid"></div>
<script>const b = document.getElementById('bar'), i = b.firstChild; let on = false;
b.addEventListener('pointerdown', (e) => { on = true; b.setPointerCapture(e.pointerId); }); b.addEventListener('pointerup', () => { on = false; if (parseFloat(i.style.width) < 50) i.style.width = '20%'; });
b.addEventListener('pointermove', (e) => { if (on) i.style.width = `${((e.clientX - b.offsetLeft) / b.offsetWidth) * 100}%`; });</script></html>"""

# Two frames that nobody can scroll: in the first a link waits out of view, the second is a row that its button moves.
ROWS = """<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Rows</title><style>*{margin:0}body{font:20px/1.4 Helvetica,Arial,sans-serif}.frame{position:relative;width:300px;height:200px;overflow:hidden;background:#ddd}.frame a{position:absolute;left:700px;top:80px}.frame p{width:900px;height:200px;background:linear-gradient(90deg,#246,#fb3)}</style>
<button onclick="document.getElementById('row').scrollLeft += 200">Next</button><div class="frame" id="row"><p></p></div><div class="frame" id="stage"><a href="#x">Behind the edge</a></div></html>"""


@needs_browser
class InUse(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        Path(cls.tmp.name, "index.html").write_text(PAGE, encoding="utf-8")
        Path(cls.tmp.name, "rows.html").write_text(ROWS, encoding="utf-8")

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def use(self, text, *args, page="index.html"):
        out = run([NODE, str(SCRIPTS / "look.mjs"), str(Path(self.tmp.name, page)), "--use", text, "--out", str(Path(self.tmp.name, "look")), *args])
        self.assertEqual(out.returncode, 0, out.stderr[-600:])
        return out.stdout

    def test_what_a_mouse_and_a_thumb_do_is_seen_and_said(self):
        said = self.use("drag 20%,55% 85%,55%; type #name \"Ada\"")
        for name in ("use.jpg", "use-phone.jpg"):
            self.assertGreater(Path(self.tmp.name, "look", name).stat().st_size, 5000)
        mouse, thumb = said.split("IN USE, with a mouse")[1].split("IN USE, with a thumb")
        for by in (mouse, thumb):
            self.assertRegex(by, r"1  drag 20%,55% 85%,55%: \d+ % of the screen changed", "a finger that only scrolled the page would have moved nothing here")
            self.assertRegex(by, r"focus on input#name \"Your name\"")
        self.assertNotIn("\nFAULTS\n", said)
        self.assertEqual(said.splitlines()[0], "OPEN THESE WITH READ, then judge:", "what is to be looked at comes first")

    def test_what_the_page_does_not_answer_is_a_fault(self):
        said = self.use("click #dead; drag 20%,55% 40%,55%; click #under; key Shift+Tab x9; click .nowhere", "--only", "desktop")
        self.assertRegex(said, r"2  drag 20%,55% 40%,55%: .* changed, and went back when it was let go")
        faults = said.split("\nFAULTS\n")[1]
        self.assertIn("step 3 (click #under) could not be done: <div id=\"lid\"> lies over it", faults)
        self.assertIn("step 5 (click .nowhere) could not be done: nothing of that name can be seen there", faults)

    def test_what_moves_by_itself_is_no_answer(self):
        said = self.use("wait 300; click h1", "--only", "desktop")
        self.assertIn("step 2 (click h1): nothing on the screen changed", said, "the dot turns all the time")

    def test_words_under_their_own_field_are_no_obstacle(self):
        said = self.use("click text=Restored", "--only", "desktop")
        self.assertIn("Every step was answered.", said)

    def test_a_thing_can_be_named_by_the_words_on_it(self):
        said = self.use("click \"Restored\"; click \"Pull the lever 3 times\"", "--only", "desktop")
        self.assertRegex(said, r"1  click \"Restored\": .* of the screen changed")
        self.assertNotIn("step 1 ", said)
        self.assertIn("step 2 (click \"Pull the lever 3 times\") could not be done: nothing of that name can be seen there", said)

    def test_a_thumb_neither_hovers_nor_has_keys(self):
        said = self.use("hover #bar; key ArrowRight", "--only", "phone")
        self.assertIn("hover #bar: a thumb does not hover", said)
        self.assertIn("key ArrowRight: a thumb has no keys", said)
        said = self.use("click text=Restored; key Tab; click #name; key A", "--only", "phone")
        self.assertIn("key Tab: a thumb has no keys", said, "no keyboard comes up for a box one ticks")
        self.assertRegex(said, r"key A: .*focus on input#name", "and one does for a line one writes in")

    def test_a_focus_nobody_can_see_is_a_fault(self):
        self.assertRegex(self.use("key Tab", "--only", "desktop"), r"after step 1 the focus is on a#away \"Somewhere else\", which is off the screen")

    def test_a_frame_pushed_aside_by_the_focus_is_a_fault_and_a_row_that_a_script_moves_is_none(self):
        said = self.use("click button; key Tab", "--only", "desktop", page="rows.html")
        self.assertIn("div#stage has been pushed aside inside its own frame after step 2", said)
        self.assertNotIn("div#row has been pushed aside", said)


if __name__ == "__main__":
    unittest.main()
