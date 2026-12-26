#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Draw the one drawn picture of the kit: the map of an island that never was, for the parts that fold and unfold a plan.

Everything else in the kit is played with photographs (assets/kit/photographs). A map of a real place would say something about
that place, so this one is invented, and seeded: the same bytes each time. No command copies it into a project.

Usage: python3 tooling/draw_kit_pictures.py [--check] [name …]
--check exits 1 when a committed picture is not what this script draws. The drawing is seeded: the same bytes each time.
"""
import math
import random
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "skills/form-and-force/assets/kit/placeholders"
LIMIT = 120_000   # bytes: a picture that needs more is a texture, and belongs in a photograph


def n(v):
    """A coordinate as short as it can be."""
    return f"{v:.1f}".rstrip("0").rstrip(".") if v % 1 else str(int(v))


def pts(points, close=False):
    return "M" + "L".join(f"{n(x)} {n(y)}" for x, y in points) + ("Z" if close else "")


def curve(points, close=False):
    """A smooth line through the points (Catmull-Rom as cubic Béziers)."""
    p = points[-1:] + points + points[:2] if close else points[:1] + points + points[-1:]
    d = f"M{n(p[1][0])} {n(p[1][1])}"
    for a, b, c, e in zip(p, p[1:], p[2:], p[3:]):
        d += f"C{n(b[0] + (c[0] - a[0]) / 6)} {n(b[1] + (c[1] - a[1]) / 6)} {n(c[0] - (e[0] - b[0]) / 6)} {n(c[1] - (e[1] - b[1]) / 6)} {n(c[0])} {n(c[1])}"
    return d + ("Z" if close else "")


def mix(a, b, t):
    x, y = (tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in (a, b))
    return "#" + "".join(f"{round(u + (v - u) * t):02x}" for u, v in zip(x, y))


class Noise:
    """Smooth value noise on a line, summed over octaves."""

    def __init__(self, seed):
        r = random.Random(seed)
        self.v = [r.uniform(-1, 1) for _ in range(512)]

    def at(self, x):
        i = math.floor(x)
        t = x - i
        t = t * t * (3 - 2 * t)
        return self.v[i % 512] * (1 - t) + self.v[(i + 1) % 512] * t

    def sum(self, x, octaves=5, gain=0.5):
        return sum(self.at(x * 2 ** k + 37 * k) * gain ** k for k in range(octaves))


class Sheet:
    def __init__(self, w, h, title):
        self.w, self.h, self.title, self.body, self.defs, self.ids = w, h, title, [], [], 0

    def add(self, *s):
        self.body.extend(s)
        return self

    def grad(self, stops, x1=0, y1=0, x2=0, y2=1, units=False):
        self.ids += 1
        u = ' gradientUnits="userSpaceOnUse"' if units else ""
        self.defs.append(f'<linearGradient id="g{self.ids}" x1="{n(x1)}" y1="{n(y1)}" x2="{n(x2)}" y2="{n(y2)}"{u}>' + "".join(f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a[0]}"' if a else "") + "/>" for o, c, *a in stops) + "</linearGradient>")
        return f"url(#g{self.ids})"

    def glow(self, cx, cy, r, colour, a=1.0):
        self.ids += 1
        self.defs.append(f'<radialGradient id="g{self.ids}" gradientUnits="userSpaceOnUse" cx="{n(cx)}" cy="{n(cy)}" r="{n(r)}"><stop offset="0" stop-color="{colour}" stop-opacity="{a}"/><stop offset="1" stop-color="{colour}" stop-opacity="0"/></radialGradient>')
        return self.add(f'<circle cx="{n(cx)}" cy="{n(cy)}" r="{n(r)}" fill="url(#g{self.ids})"/>')

    def clip(self, d):
        self.ids += 1
        self.defs.append(f'<clipPath id="g{self.ids}"><path d="{d}"/></clipPath>')
        return f'clip-path="url(#g{self.ids})"'

    def rect(self, x, y, w, h, fill, more=""):
        return self.add(f'<path d="M{n(x)} {n(y)}h{n(w)}v{n(h)}h{n(-w)}z" fill="{fill}"{" " + more if more else ""}/>')

    def path(self, d, fill="none", stroke=None, width=1.0, more=""):
        return self.add(f'<path d="{d}" fill="{fill}"' + (f' stroke="{stroke}" stroke-width="{n(width)}"' if stroke else "") + (" " + more if more else "") + "/>")

    def svg(self):
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" width="{self.w}" height="{self.h}" role="img" aria-label="{self.title}">\n'
                f'<title>Placeholder: {self.title}</title>\n'
                "<!-- Drawn by tooling/draw_kit_pictures.py for the kit's own pages. A page brings its own pictures. SPDX-License-Identifier: MIT -->\n"
                f"<defs>{''.join(self.defs)}</defs>\n" + "\n".join(self.body) + "\n</svg>\n")


# ---- the island from above ---------------------------------------------------------------------------------------------
def chart():
    s, r, q = Sheet(1600, 1200, "A chart of the island, with depths, fields, roads and houses"), random.Random(9), Noise(31)
    cx, cy = 790, 590
    sea = ["#dfe9e2", "#cfe2dd", "#b9d6d4", "#9cc6c8", "#7fb4ba"]

    def ring(k, soft=0.0, steps=96):
        out = []
        for i in range(steps):
            a = 2 * math.pi * i / steps
            m = 1 + (1 - soft) * (0.34 * q.sum(3 + 1.5 * math.cos(a), 4) + 0.3 * q.sum(40 + 1.5 * math.sin(a), 4) + 0.1 * math.sin(3 * a + 1))
            out.append((cx + math.cos(a) * 470 * k * m, cy + math.sin(a) * 330 * k * m))
        return out
    s.rect(0, 0, 1600, 1200, sea[0])
    for i, k in enumerate([1.72, 1.5, 1.32, 1.16]):
        s.path(curve(ring(k, 0.3 * (k - 1)), True), sea[i + 1], "#5f97a1", 1.3)
    s.path("".join(curve(ring(k, 0.3 * (k - 1), 80), True) for k in (1.61, 1.41, 1.24, 1.08)), stroke="#5f97a1", width=0.9, more='stroke-dasharray="7 6"')
    shore = curve(ring(1), True)
    s.path(shore, "#f1e2bb", "#3a3428", 3)
    s.path(curve(ring(0.965), True), "#dfc98d")
    land = curve(ring(0.93), True)
    hold = s.clip(land)
    s.path(land, "#c8c583")
    # the fields: long strips between dykes, each ploughed its own way
    tones = ["#b9bd72", "#d8c67c", "#a5b066", "#e3cf8e", "#94a45c", "#c9a968"]
    s.add(f"<g {hold}>")
    for u in range(-6, 7):
        for v in range(-5, 5):
            a, j = 0.32, r.uniform(-8, 8)
            def at(p, w, a=a):
                x, y = p * 96, w * 82
                return cx + x * math.cos(a) - y * math.sin(a), cy + x * math.sin(a) + y * math.cos(a)
            c = [at(u, v), at(u + 1, v + j / 82), at(u + 1, v + 1), at(u, v + 1 + j / 90)]
            s.path(pts(c, True), tones[r.randrange(6)], "#6f7440", 2.2)
            m, flip = r.randrange(5, 11), r.random() < 0.5
            d = ""
            for i in range(1, m):
                t = i / m
                p, w = (c[0], c[1], c[3], c[2]) if flip else (c[0], c[3], c[1], c[2]), t
                (x0, y0), (x1, y1), (x2, y2), (x3, y3) = p
                d += f"M{n(x0 + (x1 - x0) * w)} {n(y0 + (y1 - y0) * w)}L{n(x2 + (x3 - x2) * w)} {n(y2 + (y3 - y2) * w)}"
            s.path(d, stroke="#6f7440", width=1, more='opacity=".45"')
    s.add("</g>")
    # the hill, where nobody ploughs
    for i in range(7):
        k = 1 - i * 0.135
        p = [(620 + math.cos(a) * 205 * k * (1 + 0.16 * q.sum(9 + 1.2 * math.cos(a), 3)) + i * 9, 520 + math.sin(a) * 150 * k * (1 + 0.2 * q.sum(77 + 1.2 * math.sin(a), 3)) - i * 7) for a in [2 * math.pi * j / 26 for j in range(26)]]
        s.path(curve(p, True), mix("#8f9c5a", "#efe3bd", i / 6), "#575c33", 1.5)
    s.path("".join(f"M{n(x)} {n(y)}m-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0" for x, y in [(905 + r.gauss(0, 62), 420 + r.gauss(0, 34)) for _ in range(90)]), "#55683a", "#3d4c2b", 1.2)
    # roads and houses, thickest at the harbour
    main = [(1186, 706), (1100, 690), (1010, 640), (930, 622), (840, 648), (740, 690), (640, 706), (520, 672), (430, 620)]
    side = [[(1010, 640), (1000, 560), (950, 490), (900, 440)], [(840, 648), (830, 740), (800, 820)], [(640, 706), (600, 640), (612, 540)]]
    for w, tone in ((11, "#4a4030"), (7, "#fbf3dc")):
        s.path(curve(main) + "".join(curve(x) for x in side), stroke=tone, width=w, more='stroke-linecap="round"')
    houses, roofs = "", ""
    for i in range(74):
        t = r.random() ** 2.1
        x, y = main[min(len(main) - 1, int(t * 8))]
        x, y = x + r.uniform(-64, 40), y + r.choice([-1, 1]) * r.uniform(16, 62)
        w, h, a = r.uniform(11, 21), r.uniform(9, 14), r.uniform(0, 180)
        box = f'<g transform="translate({n(x)} {n(y)}) rotate({n(a)})"><path d="M0 0h{n(w)}v{n(h)}h{n(-w)}z" fill="#b8402b"/><path d="M0 0h{n(w)}v{n(h / 2)}h{n(-w)}z" fill="#e06a45"/></g>'
        houses, roofs = houses + box, roofs
    s.add(houses)
    # the harbour: two arms, and what lies between them
    s.path("M1166 742C1230 772 1292 768 1318 724L1306 716C1284 750 1232 752 1178 726zM1196 664C1252 634 1300 646 1322 682L1310 690C1290 662 1252 652 1202 678z", "#8d8674", "#3a3428", 2)
    s.path("".join(f"M{n(x)} {n(y)}l13 -4l9 5l-9 5z" for x, y in [(1212, 702), (1240, 714), (1246, 694), (1270, 706), (1226, 722), (1400, 640), (1452, 800)]), "#fdf6e4", "#3a3428", 1.4)
    s.path("M1300 704C1420 720 1500 640 1600 600", stroke="#b8402b", width=2.6, more='stroke-dasharray="14 9"')
    s.add('<g transform="translate(396 604)"><circle r="17" fill="#fdf6e4" stroke="#3a3428" stroke-width="2.4"/><circle r="7" fill="#b8402b"/><path d="M-60 -150L0 0L-150 -70z" fill="#e8b23f" opacity=".5"/></g>')
    # soundings, a net of degrees, the rose
    marks = ""
    for _ in range(150):
        a, k = r.uniform(0, 2 * math.pi), r.uniform(1.16, 2.0)
        x, y = cx + math.cos(a) * 520 * k, cy + math.sin(a) * 370 * k
        if 40 < x < 1560 and 40 < y < 1170:
            marks += f'<text x="{n(x)}" y="{n(y)}">{round((k - 1) * 46 + r.uniform(0, 5))}</text>'
    s.add(f'<g fill="#2f6672" font-family="Georgia,serif" font-size="17" font-style="italic">{marks}</g>')
    s.path("M0 300H1600M0 900H1600M400 0V1200M1200 0V1200", stroke="#3a3428", width=0.9, more='opacity=".5"')
    s.add('<g transform="translate(210 960)" fill="none" stroke="#3a3428"><circle r="106" stroke-width="1.4"/><circle r="92" stroke-width="7" stroke-dasharray="1.6 6.43"/>' + "".join(f'<path d="M0 0L{n(math.sin(i * math.pi / 4) * (84 if i % 2 == 0 else 54))} {n(-math.cos(i * math.pi / 4) * (84 if i % 2 == 0 else 54))}L{n(math.sin((i + 0.5) * math.pi / 4) * 17)} {n(-math.cos((i + 0.5) * math.pi / 4) * 17)}z" fill="{"#b8402b" if i == 0 else "#3a3428"}" stroke="none"/>' for i in range(8)) + "</g>")
    s.path("M26 26H1574V1174H26z", stroke="#3a3428", width=3).path("M40 40H1560V1160H40z", stroke="#3a3428", width=1)
    return s


PICTURES = {"chart": chart}


def main(argv):
    check, names = "--check" in argv, [a for a in argv if not a.startswith("-")] or list(PICTURES)
    wrong = [a for a in names if a not in PICTURES]
    if wrong or any(a.startswith("-") and a != "--check" for a in argv):
        print(__doc__ + f"\nPictures: {', '.join(PICTURES)}")
        return 0 if {"-h", "--help"} & set(argv) else 2
    bad = 0
    for name in names:
        text, path = PICTURES[name]().svg(), OUT / f"{name}.svg"
        if len(text) > LIMIT:
            print(f"{name}: {len(text)} bytes, more than {LIMIT}")
            bad += 1
        if check:
            if not path.is_file() or path.read_text(encoding="utf-8") != text:
                print(f"{path.name} is not what tooling/draw_kit_pictures.py draws; run it")
                bad += 1
        else:
            path.write_text(text, encoding="utf-8")
            print(f"{path.name}: {len(text) // 1024} KiB")
    if check and not bad:
        print(f"{len(names)} pictures are as drawn")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
