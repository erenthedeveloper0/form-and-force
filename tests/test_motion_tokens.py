# SPDX-License-Identifier: MIT
"""The motion token generator: sixteen characters that differ, inside the bands the text prints, and recipes that use only
the tokens it writes."""
import json
import re
import unittest

from support import NODE, SKILL, node, require


def skill_markdown():
    files = [SKILL / "SKILL.md", *sorted((SKILL / "references").glob("*.md"))]
    return {f.relative_to(SKILL).as_posix(): f.read_text(encoding="utf-8") for f in files}


@require(NODE, "node")
class MotionTokens(unittest.TestCase):
    ACTIONS = ["dab", "flick", "glide", "float", "punch", "slash", "press", "wring"]
    # The bands printed in references/motion-craft.md §1.
    BANDS = {"press": (80, 160), "quick": (120, 240), "move": (150, 350), "scene": (300, 1100)}

    def tokens(self, *args):
        out = node("motion_tokens.mjs", *args, "--json")
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)

    def test_every_character_stays_inside_the_documented_bands(self):
        seen = set()
        for action in self.ACTIONS:
            for flow in ("bound", "free"):
                t = self.tokens("--action", action, "--flow", flow)
                d = t["durations"]
                for job, (lo, hi) in self.BANDS.items():
                    self.assertTrue(lo <= d[job] <= hi, f"{action} {flow}: {job} = {d[job]} ms")
                self.assertTrue(d["press"] < d["quick"] < d["move"] < d["scene"])
                self.assertLess(d["moveOut"], d["move"], "exits are shorter than entrances")
                if flow == "bound":
                    self.assertLessEqual(t["spring"]["overshoot"], 0.001, f"{action}: a bound character never passes its mark")
                else:
                    self.assertGreater(t["spring"]["overshoot"], 0.005, f"{action}: a free character has follow-through")
                seen.add(json.dumps({k: t[k] for k in ("durations", "easings", "spring", "distance", "stagger")}, sort_keys=True))
        self.assertEqual(len(seen), 16, "two characters produced identical tokens: there would be a house curve")

    def test_extremes_of_custom_factors_stay_in_band(self):
        for w in ("0", "1"):
            for t in ("0", "1"):
                for f in ("0", "1"):
                    d = self.tokens("--weight", w, "--time", t, "--space", "0.5", "--flow", f)["durations"]
                    for job, (lo, hi) in self.BANDS.items():
                        self.assertTrue(lo <= d[job] <= hi, f"w{w} t{t} f{f}: {job} = {d[job]}")

    def test_css_output_carries_a_reduced_motion_block(self):
        out = node("motion_tokens.mjs", "--action", "slash", "--flow", "free")
        self.assertEqual(out.returncode, 0, out.stderr)
        reduced = out.stdout.split("prefers-reduced-motion: reduce", 1)[1]
        for zeroed in ("--travel: 0px", "--travel-lg: 0px", "--turn: 0deg", "--blur: 0px", "--stagger-step: 0ms"):
            self.assertIn(zeroed, reduced)
        self.assertIn("Out of character:", out.stdout)

    def test_recipes_only_use_tokens_the_generator_emits(self):
        emitted = set(re.findall(r"(--[a-z-]+):", node("motion_tokens.mjs", "--action", "dab").stdout))
        motion = re.compile(r"var\((--(?:dur|ease|spring|travel|scale-from|press-scale|stagger|turn|blur|drift)[a-z-]*)")
        for name, text in skill_markdown().items():
            for token in set(motion.findall(text)):
                self.assertIn(token, emitted, f"{name} uses {token}, which motion_tokens.mjs does not generate")

    def test_refusals(self):
        self.assertEqual(node("motion_tokens.mjs").returncode, 2)
        self.assertEqual(node("motion_tokens.mjs", "--action", "jump").returncode, 2)
        self.assertEqual(node("motion_tokens.mjs", "--weight", "2", "--time", "0", "--space", "0", "--flow", "0").returncode, 2)
        self.assertEqual(node("motion_tokens.mjs", "--action", "dab", "--flow", "wobbly").returncode, 2)
        self.assertEqual(len(node("motion_tokens.mjs", "list").stdout.strip().split("\n")[:8]), 8)


if __name__ == "__main__":
    unittest.main()
