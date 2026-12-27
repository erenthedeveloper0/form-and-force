# SPDX-License-Identifier: MIT
"""What pushes the lines: the site's own drawing, worked out while it is built.

One idea runs through the site: everything on it is a straight line that
something has pressed on. Three things here follow from it, and none of them
needs a script or moves while a page loads.

  fit(title)            how far a title has to be pressed together, or let out,
                        to be exactly as wide as the page
  profile(sections)     a page seen from the side: one rise in the line for each
                        of its sections, as wide as the section is long
  curve(points)         a smooth path through points

Standard library only.
"""
import html
import json
import math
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


def fit_style(title, **limits):
    axis, size = fit(title, **limits)
    return f"--wdth:{axis:g}%;--size:{size:g}cqw;--inset:-{inset(axis):g}em"


def curve(points):
    """A smooth path through points: quadratic pieces that meet halfway between them."""
    d = f"M{points[0][0]:g} {points[0][1]:g}"
    for (x, y), (x2, y2) in zip(points[1:], points[2:]):
        d += f"Q{x:g} {y:g} {round((x + x2) / 2, 1):g} {round((y + y2) / 2, 1):g}"
    return d + f"L{points[-1][0]:g} {points[-1][1]:g}"


def spans(sections):
    """Where each section lies along the page: (start, width) in thousandths, never thinner than can be pointed at."""
    total = sum(n for _, _, n in sections) or 1
    least = min(24, 1000 / len(sections))
    raw = [max(least, 1000 * n / total) for _, _, n in sections]
    k = 1000 / sum(raw)
    out, x = [], 0.0
    for r in raw:
        out.append((x, r * k))
        x += r * k
    return out


def profile_path(sections, samples=180, height=100):
    """The page's contour in a box of 1000 by height, resting on its foot. sections: (anchor, text, words)."""
    if not sections:
        return f"M0 {height}H1000"
    longest = max(n for _, _, n in sections) or 1
    rises = [(x + w / 2, max(9.0, w * 0.27), height * (0.24 + 0.7 * math.sqrt(n / longest)))
             for (x, w), (_, _, n) in zip(spans(sections), sections)]
    points = []
    for i in range(samples + 1):
        x = 1000 * i / samples
        y = max((h * math.exp(-((x - c) / s) ** 2) for c, s, h in rises), default=0)
        points.append((round(x, 1), round(height - y, 1)))
    return curve(points)


def profile(sections):
    """The edge between a page's head and its sheet: the sheet is pushed up by the page's own sections, and four lines follow."""
    path = profile_path(sections)
    layers = "".join(f'<use href="#contour" transform="translate(0 {18 * k}) scale(1 {round(1 - k * 0.19, 2)})"/>' for k in range(1, 5))
    marks = "".join(f'<a href="#{html.escape(a, quote=True)}" style="left:{round(x / 10, 2):g}%;width:{round(w / 10, 2):g}%" tabindex="-1"></a>'
                    for (a, _, _), (x, w) in zip(sections, spans(sections)))
    return (f'<div class="contour" aria-hidden="true"><svg viewBox="0 0 1000 101" preserveAspectRatio="none">'
            f'<defs><clipPath id="read"><rect class="contour-read" x="0" y="-20" width="0" height="140"/></clipPath></defs>'
            f'<path class="contour-sheet" d="{path}V104H0Z"/><path id="contour" d="{path}"/>{layers}<use class="contour-force" href="#contour" clip-path="url(#read)"/></svg>{marks}</div>')
