# SPDX-License-Identifier: MIT
"""How far a title in Anybody has to be pressed together, or let out, to be exactly as wide as the page.

Anybody is the brand's own face and a variable one, so a short title can be let
out and a long one pressed together before its size changes. It is worked out
while the site is built: no script measures anything while a page loads.

Standard library only.
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(HERE, "theme", "anybody.json"), encoding="utf-8") as _fh:
    WIDTHS = json.load(_fh)["widths"]

NARROW, WIDE = 50, 150      # the face's own limits, in per cent
NOMINAL = 14.2              # the size a title would like to be, in hundredths of the measure
LARGEST = 19.0              # and the size a very short one stops at
SAFETY = 0.994              # kerning and rounding, so that no title ever breaks


def inset(axis):
    """The empty room beside a letter's stem, in em: next to nothing pressed together, visible let out."""
    return round(0.004 + 0.066 * (axis - NARROW) / (WIDE - NARROW), 3)


def fit(title, nominal=NOMINAL, largest=LARGEST):
    """(width axis in per cent, font size in cqw) that make the ink of a one-line title as wide as its container."""
    narrow = sum(WIDTHS.get(c, WIDTHS["n"])[0] for c in title) / 1000
    wide = sum(WIDTHS.get(c, WIDTHS["n"])[1] for c in title) / 1000
    wanted = 100 / nominal
    axis = NARROW + (WIDE - NARROW) * (wanted - narrow) / max(0.001, wide - narrow)
    axis = min(WIDE, max(NARROW, axis))
    em = narrow + (wide - narrow) * (axis - NARROW) / (WIDE - NARROW) - 2 * inset(axis)
    return round(axis, 1), round(min(largest, 100 / em * SAFETY), 2)
