#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Draw the pictures the kit's own pages are shown with: one island, printed in a few inks.

The kit ships no photographs (they ended up on sites they had nothing to do with), but a part can only be judged with a
picture that is worth looking at. So every picture here is of one invented place, in one hand, with enough in it to be
enlarged, cut, lit and dissolved. Three are the same view (by day, by night, as a survey) and two the
same house (asleep, with the lamps on), for the parts and layouts that show one thing in two states.
No command copies them into a project.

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


def ridge(seed, x0, x1, base, amp, step=14, freq=0.004, octaves=5, gain=0.5):
    k = Noise(seed)
    return [(x, base - amp * (0.5 + 0.5 * k.sum(x * freq, octaves, gain))) for x in range(x0, x1 + step, step)]


def dashes(r, y0, y1, w, rows, density, power=1.9, lo=6, hi=90, inside=None):
    """Water as a printer cuts it: short level strokes, close at the horizon and long near the eye."""
    d = []
    for i in range(rows):
        t = (i + 0.5) / rows
        y, scale = y0 + (y1 - y0) * t ** power, lo + (hi - lo) * t ** power
        x = r.uniform(-scale, scale)
        while x < w:
            long = scale * r.uniform(0.4, 1.5)
            if (inside is None and r.random() < density) or (inside and r.random() < inside(x + long / 2, y)):
                d.append(f"M{n(round(x))} {n(y)}h{n(round(long))}")
            x += long + scale * r.uniform(0.5, 1.8)
    return "".join(d)


# ---- one view, three times ---------------------------------------------------------------------------------------------
DAY = dict(sky=[(0, "#2f7f93"), (0.55, "#9fc9bf"), (0.82, "#f4d9a4"), (1, "#f0b27c")], sun="#fff3d6", glow="#ffe3ae", cloud="#fbeed6", shade="#d99a76", far=["#8fb3b1", "#6b9a9f", "#4c8089"], sea=[(0, "#f0bf8c"), (0.12, "#8fbcb2"), (0.5, "#2c7480"), (1, "#123c4d")], spark="#fff0cf", dark="#0f3646",
           lit="#e8a06a", rock="#a4553f", deep="#5b2c33", grass=["#93994c", "#6d7f3f", "#40592f"], hatch="#2b3f27", wall="#fdf3de", band="#c9402c", roof="#7d2f2b", window="#28434c", path="#e9d3a0", beam=None)
NIGHT = dict(sky=[(0, "#070d22"), (0.6, "#132a4e"), (1, "#2f5077")], sun="#f6efd8", glow="#8fb0d6", cloud="#24416a", shade="#132648", far=["#1f3b61", "#182f52", "#122544"], sea=[(0, "#35557b"), (0.14, "#17305a"), (1, "#050b1e")], spark="#c9d8ea", dark="#040919",
             lit="#33466b", rock="#1c2a4b", deep="#0b142e", grass=["#1c3350", "#14283f", "#0b1a2d"], hatch="#060f1f", wall="#8fa3bd", band="#5a2b3f", roof="#0d1730", window="#ffcf6b", path="#2b4664", beam="#ffe6a3")


def coast(mode):
    drawn = mode == "drawn"
    c = NIGHT if mode == "night" else DAY
    s, r = Sheet(1600, 1000, {"day": "A headland with a lighthouse, by day", "night": "The same headland by night", "drawn": "The same headland, as a survey drawing"}[mode]), random.Random(4)
    ink, paper = "#17405a", "#efe9da"
    hor = 470

    def shape(d, fill, w=1.6):
        s.path(d, *((paper, ink, w) if drawn else (fill,)))

    if drawn:
        s.rect(0, 0, 1600, 1000, paper)
        s.path("".join(f"M{x} 0V1000" for x in range(80, 1600, 80)) + "".join(f"M0 {y}H1600" for y in range(60, 1000, 80)), stroke="#c9d3cf", width=1)
    else:
        s.rect(0, 0, 1600, hor + 2, s.grad(c["sky"]))
        if mode == "night":
            s.path("".join(f"M{r.randrange(1600)} {round(r.random() ** 1.3 * 400)}h.1" for _ in range(230)), stroke="#dfe8f5", width=2.4, more='stroke-linecap="round" opacity=".8"')
        s.glow(1130, 330, 620, c["glow"], 0.75 if mode == "day" else 0.4)
        s.add(f'<circle cx="1130" cy="330" r="{62 if mode == "day" else 44}" fill="{c["sun"]}"/>')
        # clouds lie in shelves: a flat foot, a heaped back
        for k, (x, y, w, h) in enumerate([(820, 120, 620, 62), (1180, 205, 520, 40), (250, 180, 520, 52), (640, 262, 420, 26), (-60, 300, 420, 30), (1330, 288, 380, 22)]):
            q = Noise(60 + k)
            top = [(x + w * i / 26, y - h * max(0, math.sin(math.pi * i / 26)) ** 0.7 * (0.72 + 0.4 * q.sum(i * 0.42, 3))) for i in range(27)]
            d = curve(top) + f"L{n(x + w)} {n(y)}Z"
            s.path(d, s.grad([(0, c["cloud"], 0.96), (0.7, c["cloud"], 0.7), (1, c["shade"], 0.8)]))
            s.path("".join(f"M{n(x + w * a)} {n(y + 6 + 7 * j)}h{n(w * b)}" for j, (a, b) in enumerate([(0.08, 0.7), (0.22, 0.6), (0.4, 0.3)])), stroke=c["shade"], width=2, more='opacity=".6"')
    # the other islands
    for k, (x0, x1, amp) in enumerate([(560, 1600, 120), (780, 1600, 84), (980, 1600, 58)]):
        p = ridge(11 + k, x0, x1, hor, amp, 12, 0.006)
        p = [(x, hor - (hor - y) * min(1, (x - x0) / 260)) for x, y in p]
        shape(pts([(x0, hor)] + p + [(1600, hor)], True), c["far"][k] if not drawn else None, 1.2)
        if not drawn:
            s.path("".join(f"M{n(x)} {n(y + 3)}l{n(-5 - k * 2)} {n((hor - y) * 0.55)}" for x, y in p[2::2] if hor - y > 14), stroke=mix(c["far"][k], c["dark"], 0.28), width=1.6, more='opacity=".7"')
    # the sea
    if drawn:
        s.path(dashes(r, hor + 6, 1000, 1600, 24, 0.13), stroke="#7fa3ad", width=1.4)
        s.path(f"M0 {hor}H1600", stroke=ink, width=1.6)
    else:
        s.rect(0, hor, 1600, 530, s.grad(c["sea"]))
        s.path(dashes(r, hor + 4, 1000, 1600, 40, 0.42), stroke=c["dark"], width=3, more='opacity=".42"')
        s.path(dashes(r, hor + 3, 1000, 1600, 52, 0, lo=8, hi=70, inside=lambda x, y: max(0, 0.95 - abs(x - 1130) / (60 + (y - hor) * 0.62))), stroke=c["spark"], width=3.4, more='stroke-linecap="round" opacity=".9"')
        s.path(dashes(r, hor + 30, 1000, 1600, 22, 0.16, hi=130), stroke=c["spark"], width=2, more='opacity=".45"')
    # the headland: a lit face, a face in shadow, and the strata across both
    top = [(0, 286), (90, 262), (190, 270), (300, 292), (400, 300), (500, 322), (590, 330), (668, 352), (716, 392)]
    foot = [(748, 520), (700, 560), (640, 548), (560, 590), (470, 584), (380, 640), (260, 652), (120, 720), (0, 736)]
    shape(pts(top + foot, True), s.grad([(0, c["lit"]), (0.55, c["rock"]), (1, c["deep"])], 1, 0, 0.35, 1), 2.4)
    hold = s.clip(pts(top + foot, True))
    q = Noise(8)
    strata = "".join(curve([(x, 330 + 40 * j + x * 0.075 + 15 * q.sum(x * 0.012 + j * 9, 3)) for x in range(0, 780, 60)]) for j in range(11))
    s.path(strata, stroke=ink if drawn else c["deep"], width=1.2 if drawn else 3, more=f'opacity=".6" {hold}')
    cracks = ""
    for _ in range(46 if drawn else 90):
        x = r.uniform(10, 740)
        y = 320 + x * 0.09 + r.uniform(0, 230)
        cracks += f"M{n(x)} {n(y)}l{n(r.uniform(-14, 4))} {n(r.uniform(18, 56))}l{n(r.uniform(-8, 10))} {n(r.uniform(10, 40))}"
    s.path(cracks, stroke=ink if drawn else c["deep"], width=1 if drawn else 3.2, more=f'opacity=".7" {hold}')
    if not drawn:
        for a, b in [((560, 330), (470, 584)), ((330, 296), (260, 652)), ((690, 370), (640, 548))]:
            s.path(pts([a, (a[0] + 46, a[1] + 14), (b[0] + 70, b[1] - 24), b], True), c["deep"], more=f'opacity=".5" {hold}')
        s.path(pts([(0, 740), (120, 724), (262, 656), (380, 645), (472, 590), (562, 596), (642, 553), (704, 565), (760, 522)]), stroke=c["spark"], width=5, more='stroke-linejoin="round" opacity=".85"')
    turf = [(x, y + 26 + 10 * q.sum(x * 0.03, 3)) for x, y in reversed(top)]
    shape(pts(top + turf, True), s.grad([(0, c["grass"][0]), (1, c["grass"][1])]), 1.6)
    s.path("".join(f"M{n(x)} {n(270 + x * 0.09 + r.uniform(0, 24))}l{n(r.uniform(3, 8))} -9" for x in [r.uniform(0, 700) for _ in range(120)]), stroke=ink if drawn else c["hatch"], width=1.4, more='opacity=".55"')
    # the light
    lx, ly = 610, 334
    if c["beam"] and not drawn:
        for a, b, o in [((1600, 60), (1600, 250), 0.34), ((0, 90), (0, 170), 0.2)]:
            s.path(pts([(lx, ly - 214), a, b], True), s.grad([(0, c["beam"], o * 2), (1, c["beam"], 0)], lx, 0, a[0], 0, True))
        s.glow(lx, ly - 214, 150, c["beam"], 0.9)
    tower = [(lx - 30, ly + 6), (lx - 19, ly - 190), (lx + 19, ly - 190), (lx + 30, ly + 6)]
    shape(pts(tower, True), s.grad([(0, mix(c["wall"], c["deep"], 0.55)), (0.45, c["wall"]), (1, c["wall"])], 0, 0, 1, 0), 2)
    for y0, y1 in [(ly - 150, ly - 112), (ly - 72, ly - 34)]:
        a, b = (19 + 11 * (y - ly + 190) / 196 for y in (y0, y1))
        shape(pts([(lx - a, y0), (lx + a, y0), (lx + b, y1), (lx - b, y1)], True), s.grad([(0, mix(c["band"], c["deep"], 0.6)), (0.5, c["band"])], 0, 0, 1, 0), 1.4)
    shape(f"M{lx - 27} {ly - 190}h54v-7h-54zM{lx - 13} {ly - 197}h26v-32h-26zM{lx - 18} {ly - 229}h36l-18 -22z", c["band"], 1.6)
    if not drawn:
        s.rect(lx - 10, ly - 226, 20, 27, c["beam"] or "#ffe9b0")
        s.path(f"M{lx - 4} {ly - 224}v24M{lx + 4} {ly - 224}v24M{lx - 25} {ly - 197}v-9h50v9", stroke=c["roof"], width=2)
    s.rect(lx - 4, ly - 96, 8, 13, c["window"] if not drawn else ink).rect(lx - 6, ly - 14, 12, 20, c["roof"] if not drawn else ink)
    for hx, hy, hw, hh in [(500, 318, 74, 30), (430, 306, 46, 22)]:
        shape(f"M{hx} {hy}h{hw}v{-hh}h{-hw}z", c["wall"], 1.6)
        shape(f"M{hx - 5} {hy - hh}l12 -19h{hw - 14}l12 19z", c["roof"], 1.6)
        s.path("".join(f"M{n(hx + 9 + i * 16)} {hy - hh + 8}h8v9h-8z" for i in range(int(hw // 16) - (hw > 60))), c["window"] if not drawn else ink)
    # the near slope, with the path that comes from where one stands
    near = ridge(23, 0, 1600, 1000, 60, 20, 0.003, 4)
    near = [(x, 1000 - (max(0, (x - 520) / 1080) ** 1.5) * 330 + (y - 1000) * 0.5 + (40 if x < 520 else 0)) for x, y in near]
    shape(pts([(0, 1000)] + near + [(1600, 1000)], True), s.grad([(0, c["grass"][0]), (0.35, c["grass"][1]), (1, c["grass"][2])]), 2.4)
    line = [y for _, y in near]
    blades = {0: "", 1: "", 2: ""}
    for i in range(300 if drawn else 1150):
        x = 540 + 1060 * r.random() ** 0.7
        y0 = line[min(len(line) - 1, int(x / 20))]
        t = r.random()
        y, h = y0 + (1010 - y0) * t, 8 + 30 * t
        if y < 1000:
            blades[i % 3] += f"M{n(x)} {n(y)}q{n(h * 0.1)} {n(-h * 0.6)} {n(h * r.uniform(0.2, 0.55))} {n(-h)}"
    for i, tone in enumerate([c["hatch"], c["grass"][0], c["path"]]):
        s.path(blades[i], stroke=ink if drawn else tone, width=1.2 if drawn else 2.2, more=f'stroke-linecap="round" opacity="{(0.8, 0.8, 0.5)[i]}"')
    way = [(1240, 1010), (1290, 930), (1390, 880), (1420, 830), (1370, 790), (1400, 752), (1480, 728)]
    shape(curve(way) + "L" + curve([(x + 14 + (y - 728) * 0.38, y + 3) for x, y in reversed(way)])[1:] + "Z", c["path"], 1.6)
    for x in range(1180, 1600, 74):
        y = line[min(len(line) - 1, x // 20)]
        s.path(f"M{x} {n(y + 14)}v-46", stroke=ink if drawn else c["deep"], width=2 if drawn else 6)
    s.path(curve([(x, line[min(len(line) - 1, x // 20)] - 26 + (6 if (x // 37) % 2 else 0)) for x in range(1180, 1600, 37)]), stroke=ink if drawn else c["deep"], width=1.2 if drawn else 2.4)
    if drawn:
        s.path(f"M{lx + 70} {ly + 6}V{ly - 251}M{lx + 62} {ly + 6}h16M{lx + 62} {ly - 251}h16M0 {hor + 330}H748M748 {hor + 320}v20M4 {hor + 320}v20M748 540V{hor + 316}", stroke="#c1442e", width=1.8)
        s.add(f'<g fill="#c1442e" font-family="ui-monospace,Menlo,monospace" font-size="19"><text x="{lx + 84}" y="{ly - 116}">25.7 m</text><text x="330" y="{hor + 322}">74.8 m</text><text x="1180" y="{hor - 12}">sea level</text></g>')
    return s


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


# ---- things and places on it -------------------------------------------------------------------------------------------
def room():
    s = Sheet(1600, 1200, "A room with a table, the sun coming through its window")
    s.rect(0, 0, 1600, 1200, s.grad([(0, "#5d3b41"), (0.35, "#a8624e"), (1, "#d98d5f")], 0, 0, 1, 0.3))
    s.rect(0, 0, 1600, 900, s.grad([(0, "#3c2a38", 0.75), (0.6, "#3c2a38", 0.05)], 1, 0, 0, 0.8))
    # the sun lies on the wall as the window, leaning
    s.glow(980, 470, 560, "#ffd08a", 0.55)
    for i in range(2):
        for j in range(3):
            x, y = 850 + i * 176 + j * 34, 190 + j * 172 + i * 50
            s.path(pts([(x, y), (x + 158, y + 45), (x + 190, y + 202), (x + 32, y + 157)], True), s.grad([(0, "#ffe9b4"), (1, "#fbbf74")], 0, 0, 1, 1))
    s.path("M0 900H1600V1200H0z", s.grad([(0, "#6d3a37"), (1, "#3a1f2c")]))
    s.path("".join(f"M{n(800 + (x - 800) * 0.62)} 900L{x} 1200" for x in range(-900, 2600, 190)), stroke="#2b1624", width=3, more='opacity=".6"')
    s.path("M0 878H1600V902H0z", "#4b2932").path("M0 878H1600", stroke="#e39a6a", width=2, more='opacity=".6"')
    s.path(pts([(1010, 902), (1330, 902), (1560, 1200), (1090, 1200)], True), "#ffb766", more='opacity=".5"')
    # the window itself, with the sea in it
    s.rect(96, 120, 430, 620, "#f8ecd2").rect(120, 144, 382, 572, s.grad([(0, "#7fc0c4"), (0.55, "#f7dfae"), (0.56, "#4e96a0"), (1, "#1f5a6b")]))
    s.path(dashes(random.Random(2), 466, 714, 382, 14, 0.5, lo=8, hi=60), stroke="#e8f3e6", width=2.4, more='transform="translate(120 0)" opacity=".7" ' + s.clip("M0 460H382V716H0z"))
    s.path(pts(ridge(5, 120, 502, 464, 74, 14, 0.012), False) + "L502 464L120 464Z", "#3b7480")
    s.path("M298 144h26v572h-26zM120 318h382v22H120zM120 520h382v22H120z", "#f8ecd2").path("M72 740h478v30H72z", "#fdf4de").path("M72 770h478v10H72z", "#7b4640")
    s.path("M524 120v620h26V96H72v24z", "#c98a63", more='opacity=".7"')
    s.path("M0 60C70 70 96 330 84 520C76 660 60 790 30 880H0z", s.grad([(0, "#f3d9b5"), (1, "#a85a48")], 0, 0, 1, 0)).path("M24 70C52 300 44 640 12 878M52 90C84 330 70 640 34 850", stroke="#8c4a40", width=5, more='opacity=".6"')
    # the table and what was left on it
    s.path(pts([(640, 1010), (1440, 1010), (1500, 1070), (560, 1070)], True), s.grad([(0, "#7e4636"), (0.6, "#e9a566"), (1, "#c9784a")], 0, 0, 1, 0)).path("M560 1070H1500V1100H560z", "#45232b")
    s.path("M620 1100l-26 100h34l22 -100zM1400 1100l30 100h36l-26 -100z", "#371b26")
    s.path(pts([(842, 1034), (1010, 1046), (1190, 1040), (1030, 1026)], True), "#4b2430", more='opacity=".55"')
    s.path("M706 1040C690 960 700 930 726 900C736 886 736 850 732 812H782C778 850 778 886 790 900C816 930 826 960 808 1040z", s.grad([(0, "#e8f0dc"), (0.18, "#4f8d84"), (0.7, "#1f5559"), (1, "#123a42")], 0, 0, 1, 0)).path("M728 812h58v-13h-58z", "#a9d0bd")
    s.path("M880 962H1100C1096 1010 1052 1042 990 1042C928 1042 884 1010 880 962z", s.grad([(0, "#fff3da"), (0.4, "#f1cf9b"), (1, "#8d4f3f")], 0, 0, 1, 0)).add('<ellipse cx="990" cy="962" rx="110" ry="20" fill="#7a4136"/>')
    for x, y, c in [(936, 946, "#e4572e"), (990, 936, "#f08a3c"), (1046, 948, "#d8432c")]:
        s.add(f'<circle cx="{x}" cy="{y}" r="35" fill="{c}"/><circle cx="{x - 12}" cy="{y - 13}" r="10" fill="#ffd9a0" opacity=".7"/>')
    s.path("M880 962C930 986 1050 986 1100 962C1094 1010 1052 1042 990 1042C928 1042 886 1010 880 962z", s.grad([(0, "#fff3da"), (0.4, "#f1cf9b"), (1, "#8d4f3f")], 0, 0, 1, 0))
    s.path(pts([(1180, 1036), (1330, 1026), (1396, 1052), (1240, 1062)], True), "#fbeccb").path("M1210 1040l130 -8M1222 1046l134 -8M1236 1052l110 -7", stroke="#a8624e", width=3)
    return s


def vessels():
    s = Sheet(1200, 1500, "Five vessels on a table, lit from the left")
    s.rect(0, 0, 1200, 1500, s.grad([(0, "#e7ddc9"), (0.5, "#cdbfa9"), (1, "#8f8577")], 0, 0, 1, 0.5)).glow(150, 420, 900, "#fff6e2", 0.8)
    s.rect(0, 1090, 1200, 410, s.grad([(0, "#a99a86"), (0.25, "#c8b79d"), (1, "#7c6d60")]))
    s.path("M0 1090H1200", stroke="#f6ead3", width=3, more='opacity=".7"')

    def lathe(cx, foot, prof, tones, inside, spin=0):
        """A turned thing from its section: half-widths from foot to rim, lit from the left."""
        left, right = [(cx - w, foot - y) for w, y in prof], [(cx + w, foot - y) for w, y in reversed(prof)]
        rx, ry, ty = prof[-1][0], prof[-1][0] * 0.17, foot - prof[-1][1]
        wide = max(w for w, _ in prof)
        length = prof[-1][1] * 0.95
        s.path(f"M{n(cx - prof[0][0])} {foot}L{n(cx + length)} {n(foot + 50)}L{n(cx + length + wide * 1.1)} {n(foot + 12)}L{n(cx + prof[0][0])} {n(foot - 10)}Z", s.grad([(0, "#3c2f33", 0.62), (1, "#3c2f33", 0)], cx, 0, cx + length + wide, 0, True))
        body = curve(left) + f"A{n(rx)} {n(ry)} 0 0 0 {n(cx + rx)} {n(ty)}" + curve(right).replace("M", "L", 1) + f"A{n(prof[0][0])} {n(prof[0][0] * 0.16)} 0 0 1 {n(cx - prof[0][0])} {foot}Z"
        s.path(body, s.grad([(0, tones[1]), (0.16, tones[0]), (0.42, tones[1]), (0.8, tones[2]), (0.94, tones[3]), (1, tones[2])], 0, 0, 1, 0))
        hold = s.clip(body)
        s.path("".join(f"M{n(cx - wide)} {n(foot - y)}q{n(wide)} {n(wide * 0.3)} {n(wide * 2)} 0" for y in range(8, int(prof[-1][1]), 9)), stroke=tones[2], width=1, more=f'opacity=".28" {hold}')
        s.add(f'<ellipse cx="{cx}" cy="{n(ty)}" rx="{n(rx)}" ry="{n(ry)}" fill="{tones[0]}"/><ellipse cx="{cx}" cy="{n(ty + 1)}" rx="{n(rx * 0.86)}" ry="{n(ry * 0.8)}" fill="{inside}"/>')
        return hold
    lathe(880, 1150, [(92, 0), (118, 120), (132, 300), (120, 480), (72, 590), (40, 650), (38, 760), (50, 800)], ["#4d6f86", "#2f4d66", "#172c40", "#33495a"], "#0c1826")
    lathe(330, 1175, [(100, 0), (170, 90), (208, 220), (190, 350), (120, 440), (84, 480), (92, 520)], ["#f7f0e0", "#dfd3bd", "#94877a", "#b3a798"], "#5c5048")
    hold = lathe(600, 1235, [(72, 0), (86, 60), (88, 260), (84, 330), (46, 390), (28, 420), (27, 560), (34, 580)], ["#e98a5c", "#c4512f", "#6d2420", "#96402f"], "#3a1414")
    s.path("M500 1010h200v64H500z", "#f4e6cd", more=f'opacity=".85" {hold}')
    lathe(1010, 1290, [(70, 0), (84, 30), (130, 100), (152, 170), (158, 210)], ["#dfe6d2", "#a9b795", "#5d6b52", "#7d8a6d"], "#46523f")
    lathe(250, 1330, [(48, 0), (58, 26), (92, 64), (108, 104), (112, 128)], ["#3b3a40", "#25242a", "#101014", "#2d2c33"], "#c9402c")
    return s


def swell():
    s, q = Sheet(1200, 1200, "Waves, close"), Noise(12)
    tones = ["#0b2a3c", "#11445a", "#1b6377", "#3a8b93", "#7fbab0", "#d9e6cf"]
    s.rect(0, 0, 1200, 1200, tones[1])
    rows = 58
    for i in range(rows):
        t = i / rows
        y, amp = -40 + 1320 * t ** 1.25, 10 + 66 * t
        line = [(x, y + amp * (0.62 * math.sin(x * (0.0105 - 0.005 * t) + i * 0.37 + q.at(i * 0.21) * 2) + 0.5 * q.sum(x * 0.0042 + i * 0.13, 3))) for x in range(-40, 1290, 52)]
        lift = 0.5 + 0.5 * math.sin(i * 0.62 + q.at(i * 0.3) * 2.4)
        s.path(curve(line) + "L1240 1240L-40 1240Z", mix(tones[1], tones[3], lift * (0.35 + 0.65 * (1 - t))) if i % 7 else tones[0])
        s.path(curve(line), stroke=mix(tones[3], tones[5], lift), width=1.4 + 3.4 * t * lift, more=f'opacity="{n(0.35 + 0.6 * lift)}"')
    return s


def pines():
    s, r = Sheet(1200, 1500, "Pines in mist, the sun behind them"), random.Random(21)
    s.rect(0, 0, 1200, 1500, s.grad([(0, "#e98f5a"), (0.4, "#f6cf93"), (0.75, "#e9dcbb"), (1, "#a9b49a")])).glow(760, 470, 560, "#fff4d2", 0.95)
    s.add('<circle cx="760" cy="470" r="92" fill="#fffaf0"/>')
    for k, (base, tall, count, tone) in enumerate([(840, 300, 26, "#d9b68b"), (960, 420, 20, "#b08f78"), (1120, 600, 14, "#6f6a66"), (1300, 860, 9, "#36474d"), (1560, 1240, 5, "#14262f")]):
        s.path(pts(ridge(70 + k, 0, 1200, base, 60, 30, 0.004) + [(1200, 1500), (0, 1500)], True), tone)
        d = ""
        for i in range(count):
            x = (i + r.uniform(0.1, 0.9)) * 1200 / count if k < 4 else [40, 210, 890, 1080, 1190][i]
            h, w = tall * r.uniform(0.7, 1.08), tall * r.uniform(0.13, 0.17)
            tiers, y0 = int(7 + h / 60), base + 10
            left, right = [], []
            for j in range(tiers):
                t = j / tiers
                reach, y = w * (1 - t) ** 0.85 + 4, y0 - h * 0.14 - h * 0.86 * t
                a, b = reach * r.uniform(0.72, 1.1), reach * r.uniform(0.72, 1.1)
                left += [(x - a, y + h * 0.012), (x - a * 0.36, y - h * 0.035)]
                right += [(x + b, y + h * 0.012), (x + b * 0.36, y - h * 0.035)]
            d += pts([(x - h * 0.011, y0)] + left + [(x, y0 - h)] + right[::-1] + [(x + h * 0.011, y0)], True)
        s.path(d, tone)
        if k < 4:
            s.rect(0, base - 190, 1200, 230, s.grad([(0, "#f6e2bd", 0), (1, "#f6e2bd", (0.75, 0.62, 0.5, 0.34)[k])]))
    s.path("".join(f"M{n(x)} {n(y)}q9 -9 18 0q9 -9 18 0" for x, y in [(300, 330), (356, 300), (402, 344), (250, 372), (468, 318)]), stroke="#6b4a42", width=4)
    return s


def fields():
    s, r = Sheet(1500, 1000, "Ploughed fields and a barn under a large cloud"), random.Random(33)
    s.rect(0, 0, 1500, 520, s.grad([(0, "#2f6f9b"), (0.7, "#a9cfd2"), (1, "#f2e4bd")]))
    # a heap of round heads on a flat foot, the light on their left shoulders
    heads = [(430, 296, 56), (505, 262, 80), (600, 214, 108), (700, 150, 118), (812, 128, 112), (905, 178, 122), (1010, 226, 104), (1110, 262, 82), (1188, 300, 52), (640, 270, 90), (780, 250, 110), (930, 280, 80)]
    inks = s.grad([(0, "#fffdf6"), (0.55, "#fbe6c8"), (1, "#c99a8c")], 0, 30, 0, 350, True), s.grad([(0, "#eebf9f", 0), (1, "#b98584", 0.75)], 0, 120, 0, 350, True)
    s.path("".join(f"M{x - k} {y}a{k} {k} 0 1 0 {2 * k} 0a{k} {k} 0 1 0 {-2 * k} 0" for x, y, k in heads) + "M380 290V346H1236V290z", inks[0], more=s.clip("M0 0H1500V346H0z"))
    s.path("".join(f"M{x - k * 0.5:.0f} {y + k * 0.62:.0f}a{k} {k} 0 0 0 {k * 1.36:.0f} {-k * 0.9:.0f}a{k * 1.2:.0f} {k * 1.2:.0f} 0 0 1 {-k * 1.36:.0f} {k * 0.9:.0f}" for x, y, k in heads[1:8]), inks[1], more=s.clip("M0 0H1500V346H0z"))
    s.path("".join(f"M{x} {y}h{w}" for x, y, w in [(300, 350, 900), (430, 366, 560), (180, 384, 380), (900, 386, 430), (40, 300, 190), (1290, 262, 170)]), stroke="#f3dcbf", width=7, more='stroke-linecap="round" opacity=".8"')
    s.path(pts(ridge(3, 0, 1500, 520, 64, 20, 0.004) + [(1500, 540), (0, 540)], True), "#5f8391")
    s.path(pts(ridge(6, 0, 1500, 532, 34, 20, 0.007) + [(1500, 560), (0, 560)], True), "#4b6b4a")
    s.rect(0, 522, 1500, 480, "#c98b3c")
    vx, vy = 980, 500
    # the furrows run to one point; every second ridge takes the light
    edges = [vx + (i - 24) * 150 for i in range(50)]
    for i, (a, b) in enumerate(zip(edges, edges[1:])):
        s.path(pts([(vx + (a - vx) * 0.045, 524), (vx + (b - vx) * 0.045, 524), (b, 1000), (a, 1000)], True), ["#e2a94c", "#9a5a2c", "#d3943f", "#7a4125"][i % 4])
    s.path("".join(f"M{n(vx + (x - vx) * t)} {n(vy + 500 * t)}l{n(r.uniform(-7, 7) * t)} {n(-26 * t)}" for x, t in [(vx + (r.randrange(50) - 24) * 150 + 75, r.uniform(0.06, 1) ** 0.8) for _ in range(620)]), stroke="#f7d98c", width=2.6, more='opacity=".75"')
    s.path(pts([(0, 524), (560, 524), (0, 760)], True), "#5d7a3e").path("".join(f"M0 {n(760 - i * 26)}L{n(560 - i * 9)} 524" for i in range(9)), stroke="#3f5a30", width=3, more='opacity=".6"')
    s.path("M330 440h190v90H330z", s.grad([(0, "#c2402b"), (1, "#7c2524")], 0, 0, 1, 0)).path("M520 440l58 -10v92l-58 8z", "#54191f").path("M318 444l34 -66h178l60 52l-62 12z", "#2f2a33").path("M352 378h178l-10 62H332z", "#4a4350").path("M396 470h52v60h-52z", "#2a1418").path("M396 470l52 60M448 470l-52 60", stroke="#e6a07c", width=3)
    s.path("M640 528V430M700 526V452M1180 524V440M1236 524V460", stroke="#33312b", width=5)
    s.path("".join(f"M{x} {y}m-{w} 0a{w} {h} 0 1 0 {2 * w} 0a{w} {h} 0 1 0 -{2 * w} 0" for x, y, w, h in [(640, 420, 26, 44), (700, 444, 22, 34), (1180, 430, 28, 46), (1236, 452, 21, 32)]), "#31492f")
    return s


def boats():
    s, r = Sheet(1600, 900, "Boats in the harbour, and their reflections"), random.Random(14)
    s.rect(0, 0, 1600, 430, s.grad([(0, "#f3c9a0"), (1, "#f9ead0")])).rect(0, 430, 1600, 470, s.grad([(0, "#d9a98a"), (0.3, "#77858d"), (1, "#1f3a4c")]))
    s.path(pts(ridge(41, 0, 1600, 372, 150, 20, 0.003) + [(1600, 430), (0, 430)], True), "#d79f86").path(pts(ridge(44, 0, 1600, 392, 80, 20, 0.006) + [(1600, 430), (0, 430)], True), "#a87873")
    walls = ["#c9402c", "#f4e3c2", "#e2a33c", "#2f5f73", "#f4e3c2", "#8f2f2c", "#5d7a6a"]
    up, down, x, i = "", "", -30, 0
    while x < 1600:
        w, h, c = r.randrange(84, 150), r.randrange(84, 168), walls[(i * 3 + r.randrange(2)) % 7]
        dark = mix(c, "#2b1e2a", 0.45)
        gable = f"M{x} 430V{430 - h}L{n(x + w / 2)} {n(430 - h - w * 0.42)}L{x + w} {430 - h}V430Z"
        up += f'<path d="{gable}" fill="{c}"/><path d="M{x - 7} {430 - h + 5}L{n(x + w / 2)} {n(430 - h - w * 0.42 - 5)}L{x + w + 7} {430 - h + 5}" fill="none" stroke="#33242c" stroke-width="9"/>'
        panes = "".join(f"M{n(x + 16 + a * (w - 32) / 3)} {n(430 - h + 18 + b * 42)}h{n((w - 32) / 3 - 9)}v24h{n(-(w - 32) / 3 + 9)}z" for a in range(3) for b in range(max(1, (h - 30) // 42)))
        up += f'<path d="{panes}" fill="{"#33424c" if i % 3 else "#ffdf9a"}"/>'
        down += f'<path d="M{x} 430V{430 + h}L{n(x + w / 2)} {n(430 + h + w * 0.42)}L{x + w} {430 + h}V430Z" fill="{dark}"/>'
        x, i = x + w + r.choice([0, 0, 0, 16]), i + 1
    s.add(f'<g opacity=".62">{down}</g>', up)
    s.rect(0, 420, 1600, 18, "#4a3a3c").path("".join(f"M{x} 438v26" for x in range(20, 1600, 46)), stroke="#33242c", width=8)
    for bx, by, k, hull, stripe in [(1180, 540, 0.72, "#f4e9d2", "#c9402c"), (240, 590, 0.95, "#2f5f73", "#f4e3c2"), (760, 690, 1.45, "#c9402c", "#f4e3c2"), (1370, 760, 1.2, "#f1c95c", "#33242c")]:
        def p(x, y, bx=bx, by=by, k=k):
            return f"{n(bx + x * k)} {n(by + y * k)}"
        s.path(f"M{p(-168, 6)}C{p(-120, 96)} {p(110, 96)} {p(170, 0)}Z", mix(hull, "#13222e", 0.62), more='opacity=".8"')
        s.path(f"M{p(-20, 40)}L{p(-14, 300)}L{p(6, 300)}L{p(-4, 40)}Z", "#13222e", more='opacity=".4"')
        s.path(f"M{p(-14, -30)}V{n(by - 250 * k)}M{p(-14, -238)}L{p(-168, -50)}M{p(-14, -238)}L{p(172, -58)}", stroke="#33242c", width=3.4 * k)
        s.path(f"M{p(-14, -52)}L{p(-14, -206)}Q{p(66, -110)} {p(118, -56)}Z", s.grad([(0, "#fff6e0"), (1, "#d9b48c")], 0, 0, 1, 0))
        s.path(f"M{p(-86, -36)}h{n(64 * k)}v{n(-34 * k)}h{n(-52 * k)}Z", "#f7ecd6").path(f"M{p(-72, -60)}h{n(18 * k)}v{n(14 * k)}h{n(-18 * k)}z", "#33424c")
        s.path(f"M{p(-180, -52)}C{p(-90, -26)} {p(80, -26)} {p(188, -64)}C{p(170, -14)} {p(140, 14)} {p(110, 22)}H{n(bx - 128 * k)}C{p(-156, 6)} {p(-172, -24)} {p(-180, -52)}Z", s.grad([(0, mix(hull, "#ffffff", 0.18)), (1, mix(hull, "#1b1220", 0.42))]))
        s.path(f"M{p(-180, -52)}C{p(-90, -26)} {p(80, -26)} {p(188, -64)}", stroke=stripe, width=8 * k)
    s.path(dashes(r, 470, 900, 1600, 30, 0.42, 1.5, 16, 150), stroke="#f6dcb6", width=4, more='opacity=".5"').path(dashes(r, 480, 900, 1600, 26, 0.4, 1.5, 16, 170), stroke="#14293a", width=5, more='opacity=".42"')
    return s


def stair():
    s = Sheet(1200, 1500, "Looking down the stair of the lighthouse")
    s.rect(0, 0, 1200, 1500, "#e9dcc3")
    cx, cy, turns = 610, 790, 92
    for i in range(turns):
        t = i / turns
        a0, a1 = i * 0.262 - 0.4, (i + 1) * 0.262 - 0.4
        r0 = 2300 * 0.957 ** i
        r1 = r0 * 0.36
        lit = 0.5 + 0.5 * math.cos(a0 + 0.7)
        depth = min(1, max(0, t - 0.12) * 1.25)
        top = mix(mix("#7b4a3d", "#fbe7c4", lit), "#1c1c2c", depth * 0.82)
        p = lambda rad, a: (cx + math.cos(a) * rad, cy + math.sin(a) * rad * 1.06)
        s.path(pts([p(r1, a0), p(r0, a0), p(r0, (a0 + a1) / 2), p(r0, a1), p(r1, a1)], True), top)
        s.path(pts([p(r1, a1), p(r0, a1), p(r0 * 0.985, a1 + 0.05), p(r1 * 0.96, a1 + 0.05)], True), mix("#2c1a24", "#c4512f", lit * (1 - depth) * 0.9))
        s.path(pts([p(r1, a0), p(r1, a1), p(r1 * 0.93, a1), p(r1 * 0.93, a0)], True), mix("#c9402c", "#12121f", 0.25 + depth * 0.7))
        s.path(pts([p(r1 * 0.98, (a0 + a1) / 2), p(r1 * 0.72, (a0 + a1) / 2 + 0.1)]), stroke=mix("#33242c", "#0c0c16", depth), width=max(1, 9 * (1 - t)))
    s.glow(cx, cy, 90, "#ffd98f", 0.9)
    return s


def dunes():
    s = Sheet(1600, 1000, "Dunes in low light")
    s.rect(0, 0, 1600, 1000, s.grad([(0, "#f2b98a"), (0.45, "#f9e0b9")])).glow(360, 300, 620, "#fff5da", 0.9)
    s.add('<circle cx="360" cy="296" r="50" fill="#fffaf0"/>')
    for k, (base, amp, f, lit, dark) in enumerate([(430, 70, 0.0032, "#eec092", "#c98d72"), (500, 110, 0.0026, "#efb47c", "#a9675a"), (610, 170, 0.002, "#f0a765", "#83424a"), (780, 250, 0.0015, "#ee9a52", "#5d2b41"), (1010, 330, 0.0012, "#e98744", "#3a1c36")]):
        q = Noise(90 + k)
        crest = [(x, base - amp * (0.5 + 0.5 * q.sum(x * f, 2, 0.35))) for x in range(-40, 1680, 20)]
        s.path(curve(crest) + "L1660 1000L-40 1000Z", s.grad([(0, lit), (1, mix(lit, dark, 0.35))]))
        # each crest throws its lee side into shadow: a crescent between the ridge and the hollow
        tops = [i for i in range(2, len(crest) - 2) if crest[i][1] < crest[i - 1][1] and crest[i][1] <= crest[i + 1][1]]
        for i in tops:
            x, y = crest[i]
            j = next((j for j in range(i + 1, len(crest) - 1) if crest[j][1] > crest[j - 1][1] and crest[j][1] >= crest[j + 1][1]), len(crest) - 1)
            (u, v), fall = crest[j], 90 + 80 * k
            s.path(curve(crest[i:j + 1]) + f"C{n(u - (u - x) * 0.2)} {n(v + fall * 0.9)} {n(x + (u - x) * 0.62)} {n(v + fall)} {n(x + (u - x) * 0.4)} {n((y + v) / 2 + fall * 0.55)}S{n(x - 16 - 8 * k)} {n(y + fall * 0.34)} {n(x)} {n(y)}Z", s.grad([(0, dark), (1, mix(dark, lit, 0.35))]))
        rip = "".join(curve([(x, y + 26 + m * (15 + 5 * k) + 5 * math.sin(x * 0.02 + m)) for x, y in crest[::4]]) for m in range(3 + k * 2))
        s.path(rip, stroke=mix(lit, "#fff3d6", 0.5), width=1.6 + 0.4 * k, more='opacity=".45"')
    s.path("".join(f"M{n(700 + i * 23 + 14 * math.sin(i * 0.5))} {n(880 - i * 11.5)}l9 -5" for i in range(26)), stroke="#3a1c36", width=6, more='stroke-linecap="round" opacity=".7"')
    s.path("M1306 566c0 -14 16 -14 16 0l4 32h-24z", "#1d1026").add('<circle cx="1314" cy="546" r="8" fill="#1d1026"/>')
    return s


# ---- a house cut open, dark and with every lamp on; and a mountain under the line of its own heights ------------------
def house(lit):
    s, r = Sheet(1600, 1200, "A house cut open at night, " + ("every lamp on" if lit else "asleep")), random.Random(6)
    def c(tone):
        return tone if lit else mix(mix(tone, "#22336b", 0.62), "#0a1130", 0.52)
    def box(x, y, w, h, tone, more=""):
        s.rect(x, y, w, h, c(tone), more)
    def shape(points, tone, more=""):
        s.path(pts(points, True), c(tone), more=more)
    def soft(points, tone, more=""):
        s.path(curve(points, True), c(tone), more=more)
    def lines(d, tone, width=3, more=""):
        s.path(d, stroke=c(tone), width=width, more='stroke-linecap="round" ' + more)
    def lamp(x, y, reach, tone="#ffd98a"):
        if lit:
            s.glow(x, y, reach, tone, 0.85)
    def room_of(x, y, w, h, wall, low, floor):
        s.rect(x, y, w, h, s.grad([(0, c(wall)), (1, c(low))]))
        box(x, y + h - 14, w, 14, floor)
    # the night, the neighbours, the ground
    s.rect(0, 0, 1600, 1200, s.grad([(0, "#0b1233"), (0.55, "#1d2f63"), (0.8, "#3a4f86")]))
    s.path("".join(f"M{n(r.uniform(0, 1600))} {n(r.uniform(0, 520))}h0" for _ in range(120)), stroke="#e8ecff", width=2.6, more='stroke-linecap="round" opacity=".7"')
    s.glow(1390, 170, 210, "#b9c8f2", 0.5).add('<circle cx="1390" cy="170" r="46" fill="#f3efe0"/><circle cx="1374" cy="160" r="9" fill="#d9d5c4"/><circle cx="1402" cy="186" r="6" fill="#d9d5c4"/>')
    s.path("M0 700L60 640L130 700V760L190 690L262 760V930H0zM1600 660L1540 600L1470 670V930H1600z", "#141f47")
    s.path("M24 790h22v30H24zM204 800h20v28h-20zM1540 720h24v34h-24z", "#f2c469")
    s.rect(0, 930, 1600, 270, "#1a1626").path("".join(f"M{n(r.uniform(0, 1600))} {n(r.uniform(960, 1190))}h{n(r.uniform(8, 34))}" for _ in range(120)), stroke="#3a3044", width=4, more='stroke-linecap="round"')
    s.rect(0, 922, 1600, 12, "#2c3d2f")
    # the shell: walls, floors, roof, two chimneys
    s.path("M1130 96h74v150h-74zM330 150h62v110h-62z", c("#8a4a3b")).path("M1120 84h94v20h-94zM320 138h82v18h-82z", c("#5f3029"))
    s.path("M800 34L1546 372H1500V1170H100V372H54z", c("#e9dcc3")).path("M800 34L1546 372H1476L800 68L124 372H54z", c("#7c3b32"))
    # attic: what was never built stands there as paper
    s.path("M800 92L1404 364H196z", s.grad([(0, c("#6a4532")), (1, c("#c98d58"))]))
    s.path("".join(f"M{x} 364L{n(800 + (x - 800) * 0.12)} 92" for x in range(260, 1400, 95)), stroke=c("#57372a"), width=5)
    box(196, 352, 1208, 14, "#54331f")
    lamp(800, 214, 230)
    lines("M800 92V200", "#2c1c18", 3)
    shape([(772, 226), (828, 226), (814, 200), (786, 200)], "#f3b43f")
    shape([(560, 300), (1040, 300), (1040, 312), (560, 312)], "#8a5a38"); lines("M600 312L580 352M640 312L660 352M960 312L940 352M1000 312L1020 352", "#6b432b", 7)
    for x, w, h in [(590, 70, 44), (690, 54, 78), (770, 96, 34), (900, 44, 62), (960, 60, 40)]:
        shape([(x, 300), (x, 300 - h), (x + w / 2, 300 - h - w * 0.34), (x + w, 300 - h), (x + w, 300)], "#fff8e8"); shape([(x + w / 2, 300 - h - w * 0.34), (x + w, 300 - h), (x + w, 300), (x + w / 2, 300)], "#e2d5bb")
        s.path("".join(f"M{n(x + 10 + i * 16)} {n(300 - h + 10)}h7v9h-7z" for i in range(int((w - 14) / 16))), c("#8f8168"))
    for x, y, w, h, t in [(320, 306, 74, 46, "#b98a56"), (400, 322, 58, 30, "#9a6e42"), (346, 282, 50, 24, "#cfa56e"), (1130, 300, 90, 52, "#b98a56"), (1226, 324, 60, 28, "#9a6e42")]:
        box(x, y, w, h, t); box(x, y + h / 2 - 3, w, 6, "#7c5733")
    # study: one desk, two sisters
    room_of(140, 376, 320, 236, "#2f6d62", "#1f4f49", "#7d5233")
    lamp(230, 486, 130); lamp(370, 486, 130)
    box(176, 396, 248, 8, "#d9a066")
    x = 182
    while x < 410:
        w, h = r.choice([9, 12, 15, 18]), r.uniform(26, 40)
        box(x, 446 - h, w - 2, h, r.choice(["#e4572e", "#f3b43f", "#f5e6c8", "#7fb4ba", "#c9402c", "#efb7a0"])); x += w
    box(176, 446, 248, 8, "#d9a066")
    for m in (0, 1):
        q = 230 + m * 140
        lines(f"M{q - 26 + m * 52} 530L{q - 34 + m * 68} 500L{q} 482", "#20201f", 5); shape([(q - 18, 492), (q + 18, 492), (q + 9, 474), (q - 9, 474)], "#f3b43f")
        box(q - 40, 520, 44, 6, "#fff3da"); shape([(q - 22, 612 - 14), (q - 16, 560), (q + 26, 560), (q + 30, 598)], "#c9402c"); box(q + 18, 520, 9, 44, "#c9402c")
    box(164, 528, 272, 12, "#e9b172"); box(174, 540, 10, 58, "#b9824c"); box(416, 540, 10, 58, "#b9824c")
    # bedroom: the bed is in the wall
    room_of(476, 376, 584, 236, "#8a3b4e", "#5d2338", "#7d5233")
    lamp(596, 470, 190, "#ffc98a"); lamp(940, 462, 150)
    s.path("".join(f"M{x} 376V598" for x in range(500, 1060, 30)), stroke=c("#7a3044"), width=3)
    box(690, 396, 330, 202, "#e8c9a0"); box(704, 410, 302, 188, "#2b4a78")
    s.path("".join(f"M{n(718 + (i * 53) % 280)} {n(424 + (i * 37) % 76)}h0" for i in range(18)), stroke=c("#ffe9b4"), width=5, more='stroke-linecap="round"')
    box(704, 546, 302, 52, "#f6ead2"); soft([(704, 540), (800, 518), (900, 530), (1006, 520), (1006, 580), (704, 584)], "#e4572e"); soft([(916, 520), (960, 500), (1004, 516), (1000, 542), (930, 546)], "#fff8e8")
    s.path("".join(f"M{x} 538l-14 42" for x in range(740, 910, 34)), stroke=c("#f3b43f"), width=5)
    s.path("M690 396C720 430 716 520 692 598H672V396z", c("#f3b43f")).path("M1020 396C990 430 994 520 1018 598H1038V396z", c("#f3b43f"))
    lines("M940 410V444", "#20201f", 3); s.add(f'<circle cx="940" cy="458" r="15" fill="{c("#fff1c4")}"/>')
    box(560, 540, 72, 58, "#d9a066"); box(566, 550, 60, 18, "#b9824c"); shape([(574, 516), (618, 516), (608, 482), (584, 482)], "#fff1c4"); box(593, 516, 6, 24, "#20201f")
    for x, y, w, h, t in [(506, 412, 52, 66, "#7fb4ba"), (572, 420, 40, 40, "#f5e6c8"), (626, 408, 30, 44, "#f3b43f")]:
        box(x, y, w, h, "#2c1c18"); box(x + 5, y + 5, w - 10, h - 10, t)
    # bath: one room of tile
    room_of(1076, 376, 384, 236, "#4aa3a8", "#2f8088", "#e9dcc3")
    s.path("".join(f"M{x} 376V598" for x in range(1100, 1460, 24)) + "".join(f"M1076 {y}H1460" for y in range(400, 598, 24)), stroke=c("#7cc6c6"), width=2)
    lamp(1190, 424, 150, "#fff0c4")
    s.path("".join(f"M{n(1100 + 24 * r.randrange(15))} {n(400 + 24 * r.randrange(4))}h24v24h-24z" for _ in range(17)), c("#f5e6c8"))
    s.add(f'<circle cx="1190" cy="462" r="44" fill="{c("#20484c")}"/><circle cx="1190" cy="462" r="37" fill="{c("#d6efe9")}"/>')
    lines("M1164 474L1204 440M1180 486L1214 456", "#ffffff", 4)
    box(1140, 528, 100, 14, "#fff8e8"); soft([(1148, 542), (1232, 542), (1216, 570), (1164, 570)], "#fff8e8"); box(1184, 566, 12, 32, "#fff8e8"); lines("M1190 528V512H1206", "#d9a066", 5)
    s.path("M1272 520H1446C1446 566 1430 586 1400 586H1318C1288 586 1272 566 1272 520z", c("#fff8e8")).path("M1264 512H1454V526H1264z", c("#ffffff")).path("M1300 586l-10 12h14l8 -12zM1410 586l12 12h-14l-10 -12z", c("#d9a066"))
    for x, y, q in [(1300, 506, 16), (1324, 498, 21), (1352, 504, 18), (1378, 496, 23), (1404, 506, 16)]:
        s.add(f'<circle cx="{x}" cy="{y}" r="{q}" fill="{c("#ffffff")}"/>')
    lines("M1436 512V432H1416", "#d9a066", 6); shape([(1402, 438), (1430, 438), (1424, 428), (1408, 428)], "#d9a066")
    # hall: the way in
    room_of(140, 628, 240, 294, "#d9a441", "#b97a2c", "#54331f")
    lamp(300, 690, 150)
    lines("M300 628V668", "#20201f", 3); shape([(278, 694), (322, 694), (312, 668), (288, 668)], "#c9402c")
    box(158, 700, 112, 208, "#6d2520"); box(166, 708, 96, 200, "#c9402c"); box(178, 722, 72, 56, "#ffe3a0" if lit else "#7fa0d6"); box(210, 722, 6, 56, "#c9402c"); box(178, 796, 72, 88, "#a93426"); s.add(f'<circle cx="250" cy="820" r="6" fill="{c("#ffe3a0")}"/>')
    box(290, 734, 78, 8, "#54331f")
    soft([(298, 744), (322, 744), (330, 830), (292, 832)], "#2b4a78"); soft([(334, 744), (356, 744), (364, 806), (330, 808)], "#2f6d62"); s.path("M298 896h22v12h-30c0 -8 4 -10 8 -12zM330 896h22v12h-30c0 -8 4 -10 8 -12z", c("#20201f"))
    # living room: the tram goes past
    room_of(396, 628, 614, 294, "#e98a5b", "#c4573f", "#7d5233")
    lamp(916, 716, 250); lamp(520, 700, 90, "#ffd0a0")
    box(440, 660, 268, 160, "#fff3da"); s.rect(452, 672, 244, 136, s.grad([(0, "#182a5c"), (1, "#40568f")]))
    s.path("M452 790h244v18H452z", "#141f47").path("M486 734h150c10 0 14 8 14 16v34H472v-34c0 -8 4 -16 14 -16z", "#f3b43f" if lit else c("#f3b43f")).path("M484 744h26v18h-26zM518 744h26v18h-26zM552 744h26v18h-26zM586 744h26v18h-26z", "#fff3c9").path("M560 734L578 708L596 716M452 706H696", stroke="#0b1233", width=3)
    s.path("M570 660h10v160h-10zM440 734h0z", c("#fff3da"))
    soft([(556, 830), (590, 810), (770, 808), (846, 812), (866, 840), (862, 900), (546, 900)], "#2f6d62"); soft([(536, 850), (568, 838), (580, 868), (578, 902), (536, 902)], "#3f8a7b"); soft([(842, 838), (876, 850), (878, 902), (836, 902), (832, 868)], "#3f8a7b")
    box(580, 864, 256, 28, "#3f8a7b"); shape([(610, 866), (600, 822), (648, 814), (660, 862)], "#f3b43f"); shape([(790, 866), (782, 818), (828, 824), (826, 866)], "#f5e6c8"); lines("M560 902v8M850 902v8", "#20201f", 7)
    lines("M916 740V904", "#20201f", 5); box(890, 902, 52, 7, "#20201f"); shape([(882, 742), (950, 742), (934, 688), (898, 688)], "#fff1c4")
    for a in range(9):
        t = -1.35 + a * 0.33; u, v = 974 + math.sin(t) * 44, 800 - math.cos(t) * 92
        s.path(f"M972 858Q{n(972 + math.sin(t) * 6)} {n(800 - math.cos(t) * 40)} {n(u)} {n(v)}Q{n(980 + math.sin(t) * 30)} {n(822 - math.cos(t) * 30)} 978 858z", c("#3f7a4a" if a % 2 else "#5b9a55"))
    shape([(950, 856), (1000, 856), (992, 908), (958, 908)], "#fff3da")
    box(752, 654, 96, 116, "#2c1c18"); box(760, 662, 80, 100, "#f5e6c8"); s.add(f'<circle cx="800" cy="702" r="22" fill="{c("#c9402c")}"/>'); box(772, 730, 56, 12, "#2b4a78")
    # kitchen: eleven at the table
    room_of(1026, 628, 434, 294, "#f0c65a", "#d99a3c", "#7d5233")
    for x in (1130, 1244, 1358):
        lamp(x, 728, 110); lines(f"M{x} 628V702", "#20201f", 3); s.path(f"M{x - 26} 726C{x - 24} 704 {x + 24} 704 {x + 26} 726z", c("#2f6d62"))
    box(1044, 676, 186, 7, "#7d5233")
    for x, h, w, t in [(1054, 26, 22, "#c9402c"), (1084, 18, 28, "#fff3da"), (1120, 32, 18, "#2b4a78"), (1146, 20, 26, "#7fb4ba"), (1182, 28, 20, "#fff3da"), (1208, 16, 16, "#e4572e")]:
        box(x, 676 - h, w, h, t)
    lines("M1290 668H1440", "#54331f", 5)
    for x, q in [(1310, 15), (1350, 20), (1398, 17), (1430, 12)]:
        lines(f"M{x} 668V{682}", "#54331f", 3); s.add(f'<circle cx="{x}" cy="{682 + q}" r="{q}" fill="{c("#b86a3c")}"/><circle cx="{x - q * 0.3:.1f}" cy="{682 + q * 0.7:.1f}" r="{q * 0.34:.1f}" fill="{c("#e8b080")}"/>')
    for i in range(6):
        x = 1066 + i * 62; box(x, 792, 34, 70, "#7a3a2c"); box(x + 5, 802, 24, 8, "#f0c65a"); box(x + 5, 818, 24, 8, "#f0c65a")
    box(1044, 838, 398, 14, "#fff3da"); shape([(1044, 852), (1442, 852), (1430, 866), (1056, 866)], "#e2d0a8")
    for i in range(5):
        x = 1092 + i * 64; box(x, 852, 40, 56, "#8f4634"); lines(f"M{x + 4} 868V912M{x + 36} 868V912", "#6d2f24", 5)
    for i in range(9):
        x = 1064 + i * 43; s.path(f"M{x - 11} 837h22l-4 -5h-14z", c("#7fb4ba" if i % 3 else "#ffffff"))
    soft([(1218, 836), (1222, 808), (1240, 796), (1258, 808), (1262, 836)], "#c9402c"); lines("M1226 812C1212 800 1210 790 1216 786M1254 812C1268 800 1270 790 1264 786", "#c9402c", 5)
    # cellar: everything from before
    room_of(140, 938, 1320, 216, "#5b5470", "#3a3550", "#2a2538")
    s.path("".join(f"M{n(140 + (i % 24) * 56 + (28 if (i // 24) % 2 else 0))} {n(938 + (i // 24) * 34)}h52v30h-52z" for i in range(144) if r.random() < 0.34), c("#6c6484"), more=s.clip("M140 938H1460V1140H140z"))
    for x in (420, 1010):
        lamp(x, 992, 230); lines(f"M{x} 938V972", "#20201f", 3); s.add(f'<circle cx="{x}" cy="984" r="12" fill="{c("#fff1c4")}"/>')
    for y in (1006, 1072):
        box(176, y, 330, 8, "#b9824c")
        for i in range(12):
            t = r.choice(["#c9402c", "#f3b43f", "#7a9a4a", "#e98a5b", "#8a3b4e"]); x = 184 + i * 27
            box(x, y - 32, 20, 32, t); box(x, y - 38, 20, 6, "#f5e6c8"); box(x + 3, y - 28, 4, 20, "#fff3da", 'opacity=".5"')
    box(176, 990, 9, 150, "#7d5233"); box(498, 990, 9, 150, "#7d5233")
    for x, y in [(570, 1098), (658, 1098), (614, 1022)]:
        s.add(f'<ellipse cx="{x}" cy="{y}" rx="42" ry="41" fill="{c("#a0683c")}"/><ellipse cx="{x}" cy="{y}" rx="31" ry="30" fill="{c("#c98d58")}"/>'); lines(f"M{x - 28} {y - 10}H{x + 28}M{x - 28} {y + 10}H{x + 28}", "#8a5a38", 3); s.add(f'<circle cx="{x}" cy="{y}" r="5" fill="{c("#2c1c18")}"/>')
    for x in (800, 916):
        s.add(f'<circle cx="{x}" cy="1096" r="42" fill="none" stroke="{c("#e8ecff")}" stroke-width="5"/>'); lines("".join(f"M{x} 1096L{n(x + 40 * math.cos(a * math.pi / 5))} {n(1096 + 40 * math.sin(a * math.pi / 5))}" for a in range(10)), "#9aa3c4", 1.4)
    lines("M800 1096L834 1040H894L856 1096ZM834 1040L824 1022H806M894 1040L916 1096M894 1040L888 1018H908", "#c9402c", 7)
    lines("M1090 968C1180 996 1330 996 1440 964", "#e8ecff", 3)
    for x, w, h, t in [(1112, 44, 62, "#f5e6c8"), (1172, 34, 50, "#e4572e"), (1222, 66, 74, "#7fb4ba"), (1304, 30, 46, "#f3b43f"), (1346, 48, 60, "#fff8e8")]:
        box(x, 984, w, h, t)
    for x, y, w, h in [(1130, 1086, 84, 54), (1224, 1100, 66, 40), (1148, 1052, 60, 34), (1310, 1076, 110, 64)]:
        box(x, y, w, h, "#b98a56"); box(x, y + h / 2 - 4, w, 7, "#8a5f38")
    return s


HEIGHTS = [(0, 640), (60, 632), (130, 596), (200, 604), (270, 548), (330, 470), (385, 488), (440, 402), (505, 330), (560, 352), (620, 268), (690, 196), (742, 214), (800, 300), (850, 286), (905, 372), (960, 350), (1030, 442), (1100, 424), (1160, 502), (1230, 486), (1300, 562), (1370, 590), (1440, 612)]


def slope():
    """The ground under a height profile: compositions/profile-horizon.html draws its line from the same numbers."""
    s, r, q = Sheet(1440, 900, "A mountain in summer, cut off at its own height profile"), random.Random(23), Noise(12)
    def top(x):
        a, b = next((u, v) for u, v in zip(HEIGHTS, HEIGHTS[1:]) if u[0] <= x <= v[0])
        return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])
    s.path(pts(ridge(3, 0, 1440, 640, 190, 20, 0.006)) + "L1440 900L0 900Z", "#a9c8d8").path(pts(ridge(8, 0, 1440, 690, 170, 20, 0.008)) + "L1440 900L0 900Z", "#8db4c6")
    body = pts(HEIGHTS + [(1440, 900), (0, 900)], True)
    s.path(body, s.grad([(0, "#c9b8a6"), (0.3, "#a9968c"), (0.55, "#7f8a6a"), (1, "#3f6045")], 0, 190, 0, 900, True))
    hold = s.clip(body)
    s.add(f"<g {hold}>")
    # every fall to the right of a crest lies in shade, and sends a buttress down the face
    for i, ((x0, y0), (x1, y1)) in enumerate(zip(HEIGHTS, HEIGHTS[1:])):
        if y1 > y0:
            deep = 150 + 260 * (640 - y0) / 440
            s.path(pts([(x0, y0), (x1, y1), (x1 - 12, y1 + deep * 0.45), (x0 + 34, y0 + deep), (x0 + 8, y0 + deep * 0.6), (x0 - 16, y0 + deep * 0.34)], True), "#5d5f6b", more='opacity=".55"')
        else:
            s.path(pts([(x0, y0), (x1, y1), (x1 - 16, y1 + 120), (x1 - 40, y1 + 240), (x0 + 6, y0 + 110)], True), "#efd9bd", more='opacity=".45"')
    d = ""
    for _ in range(420):
        x = r.uniform(0, 1440); y = top(x) + abs(r.gauss(0, 150)) + 8; long = r.uniform(12, 44); lean = r.choice([-1, 1]) * r.uniform(0.2, 0.7)
        d += f"M{n(x)} {n(y)}l{n(long * lean)} {n(long)}"
    s.path(d, stroke="#4a4650", width=1.6, more='opacity=".5"')
    # snow holds where the profile stands above a line, and runs down the gullies
    snow = [(x, top(x)) for x in range(420, 961, 12)]
    under = [(x, max(top(x) + 6, 372 + 46 * q.sum(x * 0.02, 3) + (44 if (x // 36) % 3 == 0 else 0))) for x in range(960, 419, -12)]
    s.path(pts(snow + under, True), "#fffaf0")
    s.path("".join(pts([(x0, y0), (x1, y1), (x1 - 6, y1 + 60), (x0 + 22, y0 + 120)], True) for (x0, y0), (x1, y1) in zip(HEIGHTS, HEIGHTS[1:]) if y1 > y0 and y0 < 360), "#b7c9de", more='opacity=".85" ' + s.clip(pts(snow + under, True)))
    # woods below, denser as it goes down, then meadows and the lake
    for tone, low, size, many in (("#3c6149", 560, 15, 330), ("#2b4d3c", 640, 21, 330), ("#1c382f", 730, 30, 230)):
        d = ""
        for _ in range(many):
            x = r.uniform(-10, 1450); y = low + 60 * q.sum(x * 0.007 + low, 3) + r.uniform(0, 110); h = size * r.uniform(0.7, 1.4)
            if 0 <= x <= 1440 and y - h > top(x) + 12:
                d += f"M{n(x)} {n(y - h)}l{n(h * 0.3)} {n(h)}h{n(-h * 0.6)}z"
        s.path(d, tone)
    s.path(curve([(-20, 850), (180, 806), (400, 838), (640, 812), (860, 850), (1040, 836), (1120, 910), (-20, 910)], True), "#7fa054").path(curve([(-20, 884), (260, 852), (560, 880), (900, 868), (1060, 910), (-20, 910)], True), "#a3bb62")
    s.path(curve([(1010, 910), (1070, 822), (1190, 782), (1330, 770), (1460, 764), (1460, 910)], True), s.grad([(0, "#bfe0e6"), (1, "#3f8fa8")]))
    s.path("".join(f"M{n(r.uniform(1090, 1420))} {n(r.uniform(800, 895))}h{n(r.uniform(14, 60))}" for _ in range(34)), stroke="#eaf7f4", width=2.4, more='opacity=".8"')
    for x, y, k in [(120, 838, 1.2), (176, 830, 0.9), (228, 846, 1.05), (330, 858, 0.8), (980, 846, 1), (1030, 858, 0.8)]:
        s.path(f"M{x} {y}h{n(30 * k)}v{n(-18 * k)}h{n(-30 * k)}z", "#fdf3de").path(f"M{n(x - 4 * k)} {n(y - 18 * k)}l{n(19 * k)} {n(-15 * k)}l{n(19 * k)} {n(15 * k)}z", "#c9402c").path(f"M{n(x + 5 * k)} {n(y - 12 * k)}h{n(6 * k)}v{n(6 * k)}h{n(-6 * k)}zM{n(x + 18 * k)} {n(y - 12 * k)}h{n(6 * k)}v{n(6 * k)}h{n(-6 * k)}z", "#28434c")
    s.path("M0 872C120 858 260 872 420 862S760 880 980 872", stroke="#fff3da", width=5, more='opacity=".9"').path("M-10 872h118v-20h-104c-8 0 -14 8 -14 20zM112 872h70v-20h-70z", "#c9402c").path("M10 857h14v8h-14zM32 857h14v8h-14zM54 857h14v8h-14zM76 857h14v8h-14zM120 857h14v8h-14zM142 857h14v8h-14z", "#fff3c9")
    s.add("</g>")
    return s


def carving():
    """A panel of chip carving in limewood, evenly lit, whose tones are its depths: made to be lit from the side."""
    w, h = 1800, 1200
    s, r = Sheet(w, h, "a chip-carved limewood panel, evenly lit"), random.Random(71)
    top, pit, steps = "#dcc29a", "#4a321f", 18
    tone = lambda d: mix(top, pit, d)
    s.rect(0, 0, w, h, top)
    grain = Noise(12)
    for i in range(110):                                   # the wood itself: long, faint, never quite straight
        y = i * 11
        s.path(curve([(x, y + 13 * grain.sum(x * 0.0016 + i * 0.05, 3)) for x in range(-20, w + 201, 200)]), stroke=mix(top, "#a98258", r.uniform(0.05, 0.3)), width=r.uniform(0.6, 2.4))
    # One petal and one chip, cut in steps of depth as the knife would leave them; everything else is these two, moved, turned and stretched.
    petal, chip = "", ""
    half, rad = 100, 100 / math.sin(math.radians(60))      # a petal is what two circles share, 200 long
    for k in range(steps):
        cut = k / steps * (rad - math.sqrt(rad * rad - half * half) - 0.6)
        q = rad - cut; reach = math.sqrt(max(1, q * q - (rad * math.cos(math.radians(60))) ** 2))
        petal += f'<path d="M{n(-reach)} 0A{n(q)} {n(q)} 0 0 1 {n(reach)} 0A{n(q)} {n(q)} 0 0 1 {n(-reach)} 0z" fill="{tone(0.16 + 0.84 * k / steps)}"/>'
        f = 1 - k / steps
        chip += f'<path d="{pts([(50 + (x - 50) * f, 34 + (y - 34) * f) for x, y in ((0, 0), (100, 0), (50, 100))], True)}" fill="{tone(0.14 + 0.86 * k / steps)}"/>'
    s.defs.append(f'<g id="p">{petal}</g><g id="c">{chip}</g>')
    use = lambda what, a, b, c, d, e, f: s.add(f'<use href="#{what}" transform="matrix({a:.3f} {b:.3f} {c:.3f} {d:.3f} {n(e)} {n(f)})"/>')

    def leaf(x, y, x2, y2, fat=1.0):
        dx, dy = (x2 - x) / 200, (y2 - y) / 200
        use("p", dx, dy, -dy * fat, dx * fat, (x + x2) / 2, (y + y2) / 2)

    def tri(a, b, c):
        use("c", (b[0] - a[0]) / 100, (b[1] - a[1]) / 100, (c[0] - (a[0] + b[0]) / 2) / 100, (c[1] - (a[1] + b[1]) / 2) / 100, *a)

    at = lambda cx, cy, q, deg: (cx + q * math.cos(math.radians(deg)), cy + q * math.sin(math.radians(deg)))

    def ring(cx, cy, q0, q1, many, turn=0.0):              # two rows of teeth that bite into each other
        for i in range(many):
            a, g = turn + i * 360 / many, 360 / many
            tri(at(cx, cy, q1, a + g * 0.04), at(cx, cy, q1, a + g * 0.96), at(cx, cy, q0 + (q1 - q0) * 0.06, a + g * 0.5))
            tri(at(cx, cy, q0, a - g * 0.46), at(cx, cy, q0, a + g * 0.46), at(cx, cy, q1 - (q1 - q0) * 0.06, a))

    cx, cy, q = 1050, 600, 330
    for i in range(6):                                     # the compass flower, and the six leaves that close it
        a = 30 + i * 60
        leaf(*at(cx, cy, 14, a), *at(cx, cy, q - 4, a), 0.94)
        leaf(*at(cx, cy, q - 6, a + 3), *at(cx, cy, q - 6, a + 57), 0.86)
        tri(at(cx, cy, 246, a + 22), at(cx, cy, 246, a + 38), at(cx, cy, 128, a + 30))
    ring(cx, cy, 352, 424, 36)
    for i in range(48):
        leaf(*at(cx, cy, 442, i * 7.5 + 1), *at(cx, cy, 506, i * 7.5 + 7.5), 0.8)
    ring(cx, cy, 524, 566, 60)
    for x, y, q in ((150, 150, 118), (150, 1050, 118), (150, 600, 118), (420, 330, 104), (420, 870, 104), (1680, 150, 104), (1680, 1050, 104)):   # small wheels beside the great one
        for i in range(8):
            leaf(*at(x, y, 8, i * 45), *at(x, y, q * 0.74, i * 45), 0.72)
        ring(x, y, q * 0.8, q, 24)
    return s


PICTURES = {"coast": lambda: coast("day"), "coast-night": lambda: coast("night"), "coast-drawn": lambda: coast("drawn"), "chart": chart, "room": room, "vessels": vessels,
            "swell": swell, "pines": pines, "fields": fields, "boats": boats, "stair": stair, "dunes": dunes, "house": lambda: house(False), "house-lit": lambda: house(True), "slope": slope, "carving": carving}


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
