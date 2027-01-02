# SPDX-License-Identifier: MIT
"""The head of every documentation page: its title, and one part of the kit at work on it.

The eight sections of the documentation speak with the faces of the seven sites
on the landing page, and with the brand's own. Within a section every page is
headed by another part of the kit, running as it ships, and a label beside the
text says which one it is, what it does and where it stands in the kit's list.
The text under it stays as quiet as a manual should be.

HEADS says for each page: the part, how title and part stand to each other, and
the markup. In the markup
  {T} or {T attributes}        is the page's title, an h1 set to the width of the page
  <<file|alt|attributes>>      is a picture, found the way the landing page finds its own
  {back}, {rings}, {passage}   are made here out of the repository's own files

  over      the part fills the stage, and the title stands on it
  below     the part has the upper stage, and the title stands under it on plain ground
  seam      like below, and the part grows out of the lower edge of its picture
  top       like over, with the title at the top
  title     the part acts on the title itself
  sheet     the title first, and under it a sheet that opens as one scrolls
Every other word is a class of its own in site/theme/heads.css.

A title with a colon is set as two things: what stands before it as wide as the
page, what follows it smaller. How wide a title is in the face of its section is
known from site/theme/faces.json, so nothing is measured while a page loads.

Standard library only.
"""
import html
import json
import os
import re
import struct

import form

HERE = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(HERE, "theme", "faces.json"), encoding="utf-8") as _fh:
    FACES = json.load(_fh)
# The typeface each face needs first, by its file in assets/fonts.
FONT = {"ferry": "SofiaSansExtraCondensed", "bakery": "BagelFatOne", "potter": "CoveredByYourGrace", "museum": "RozhaOne",
        "swim": "ClimateCrisis", "architect": "Federo", "picture": "Shrikhand", "brand": "Anybody"}
LONG = 12.4        # em: a title wider than this is set on two lines
EXAMPLES = ("okay", "eggen", "firn", "foley", "hark", "skur", "amsel", "rook", "small-hours", "low-light", "stilt", "vakt", "foul-weather", "halden-row")
MARK = ('<svg data-ff-mark class="{0}" viewBox="-4 -4 169 140" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M31 55C37 33 50 16.5 76 11.4C100 6.2 136 6.2 161 0C155 14 141 32 120 36.2C94.8 41.2 64 41 45 48.6C38 51.6 33 54.2 31 55Z"/>'
        '<path d="M0 132C8 111 20 91 36 75C50 62 68 55 88 54.2C100 53.6 114 53 125 52.6C123 59 119 66 112 70.6C98 80 78 87 60 92.2C38 99 16 115 0 132Z"/></svg>')
SOLID = MARK.replace('fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"', 'fill="currentColor"')
AMPHORA = "[[0,0.5],[3.1,0.3],[3.4,0,1],[4.2,0.1,1],[4.1,1.2],[3.2,2.4],[4.6,5.2],[8.4,10.2],[10.6,15.6],[10.4,20.4],[7.6,24.6],[4.6,27.2],[3.7,30.6],[3.9,34.4],[5.8,36.6],[5.9,37.6],[5.2,37.8],[3.2,35.2],[2.9,30.8],[3.8,26.6],[7,23.8],[9.6,20],[9.8,15.8],[7.6,10.8],[3.8,6],[0,4.6]]"


def o(**opts):
    """A part's options as its attribute."""
    return "data-ff-opts='" + json.dumps(opts, separators=(",", ":"), ensure_ascii=False).replace("_", "-") + "'"


def prints(items):
    return "<ul>" + "".join(f"<li><a href=\"{href}\" data-ff-say=\"Open\"><<{file}|{alt}>><span>{alt}</span></a></li>" for file, alt, href in items) + "</ul>"


def rooms(names=EXAMPLES):
    return prints([(f"example-{n}.webp", n.replace("-", " ").capitalize(), "{repo}/tree/main/examples/" + n) for n in names])


THINGS = (("sample-helmet.webp", "A bronze helmet"), ("sample-chair-cane.webp", "A cane chair"), ("sample-glass-vase.webp", "A glass vase"), ("sample-bronze-horse.webp", "A bronze horse"),
          ("sample-instrument.webp", "An instrument"), ("sample-vase.webp", "A vase"), ("sample-chair-red.webp", "A red chair"), ("sample-glass-flower.webp", "A flower of glass"))


def walk(path, **opts):
    return (f"<div class=\"fill\" data-ff=\"procession\" {o(path=path, **opts)} aria-label=\"Things on their way\"><div class=\"head-words\">{{T}}</div><ul data-ff-things>"
            + "".join(f"<li><<{f}|{a}>></li>" for f, a in THINGS) + "</ul></div>")


def ground(part, opts="", picture="", style=""):
    return f"<div class=\"fill\" data-ff=\"{part}\" {opts} style=\"{style}\">{picture}<div class=\"head-words\" data-ff-calm>{{T}}</div></div>"


def figure(part, opts, pictures, style=""):
    return f"<figure class=\"fill\" data-ff=\"{part}\" {opts} style=\"{style}\">{pictures}</figure>"


HEADS = {
    # ------------------------------------------------ Start: the night ferry
    "index": ("coil", "below tall", "<div class=\"fill rooms\" data-ff=\"coil\" " + o(way="hollow", ratio=1.6, size=1.25) + ">" + rooms() + "</div><div class=\"head-words\">{T}</div>"),
    "introduction": ("hanging-threads", "over", "<div class=\"fill\" data-ff=\"hanging-threads\" " + o(every=8, fine=1.3) + "><<sample-dusk.webp|Evening light over hills|data-ff-picture>><div class=\"head-words\"><div data-ff-clear>{T}</div></div></div>"),
    "installation": ("cast-glass", "title", "<div class=\"fill\" data-ff=\"cast-glass\" " + o(thick=0.2, bend=1.2) + "><<wake.webp|The wake of a ship, from above|data-ff-behind>>{T data-ff-word}</div>"),
    "quick-start": ("split-flap", "title", "<div class=\"fill board\" data-ff=\"split-flap\">{T data-ff-flaps}</div>"),
    "how-it-works": ("lens", "below", figure("lens", o(zoom=1, size=0.62, rest=[0.62, 0.5]), "<<made-after.webp|The page of an invented swimming club, finished>><<made-first.webp|The same page after the first round|data-ff-under>>")),
    # ------------------------------------------------ Guides: the bakery
    "guides/direction": ("marbled", "below", "<div class=\"fill\" data-ff=\"marbled\" " + o(seed="Direction", inks=["#ffc93c", "#5b0f1b", "#fff3d6", "#ff7a2f"], play="seen", seconds=5, size=1.5) + "></div>"),
    "guides/references": ("hung-prints", "below prints", "<div data-ff=\"hung-prints\" " + o(curl=26, lift=80) + ">" + rooms(("okay", "foul-weather", "hark", "firn", "stilt")) + "</div>"),
    "guides/building": ("cut-paper", "top", figure("cut-paper", o(papers=["#ffe08a", "#ffc93c", "#ff9d2e", "#e2571e", "#a3261f", "#5b0f1b"], lay="seen", high=1.5), "<<sample-peak.webp|A mountain in cut paper>>") + "<div class=\"head-words\">{T}</div>"),
    "guides/motion": ("slit-sheet", "below", figure("slit-sheet", o(drive="scroll", size=1, cover=True) + " role=\"img\" aria-label=\"A horse and its rider at a gallop\"", "<<sample-gallop.webp|A horse and its rider at a gallop|data-ff-frames=\"6\" data-ff-across=\"3\">>")),
    "guides/quality": ("engraving", "over", ground("engraving", o(pitch=7, glass=150, cross=0.6, depth=1.5), "<<baguettes.webp|Loaves of bread|data-ff-behind>>", "--ff-c1:#ffc93c;--ff-c2:#5b0f1b")),
    "guides/reviewing": ("darkroom", "below", figure("darkroom", o(seconds=5, light=False, lamp="#d3121b"), "<<sample-figure.webp|A figure, coming up on photographic paper>>")),
    # ------------------------------------------------ Reference: the pottery
    "reference/tools": ("raking-light", "over", figure("raking-light", o(low=0.8, depth=2.4), "<<clay.webp|The surface of fired clay>>") + "<div class=\"head-words\">{T}</div>"),
    "reference/library": ("coil", "below high", "<div class=\"fill rooms\" data-ff=\"coil\" " + o(way="coil", ratio=1.6, size=1.1) + ">" + rooms() + "</div><div class=\"head-words\">{T}</div>"),
    "reference/kit": ("open-plane", "over tall", "{plane}<div class=\"head-words\">{T}</div>"),
    "reference/component-atlas": ("unfold", "sheet", "<div class=\"head-words\">{T}</div><figure data-ff=\"unfold\" " + o(cols=6, rows=2, shut=80, rest=7, paper="#ffe9d6", **{"from": 0.95, "to": 0.02}) + "><<atlas.webp|The names of the patterns in the atlas, printed on one sheet>></figure>"),
    "reference/configuration": ("page-hours", "over hours", "<div class=\"fill\"><div data-ff=\"page-hours\" " + o(hours=[["05:30", "#7a3a22", "#ffe9d6"], ["11:00", "#f6e3c9", "#35160b"], ["18:30", "#d9673a", "#2a1009"], ["22:30", "#1f0c06", "#ff9a63"]]) + " role=\"group\" aria-label=\"Time of day\"><div data-ff-dial aria-label=\"Time of day\"></div><p><output data-ff-time></output> <button type=\"button\" data-ff-now>Back to now</button></p></div><div class=\"head-words\">{T}</div></div>"),
    "reference/compatibility": ("material-seam", "seam", "<div data-ff=\"material-seam\" " + o(**{"as": "thread"}) + "><<dough.webp|Dough under a hand>></div><div class=\"head-words\">{T}</div>"),
    "troubleshooting": ("disperse", "title", "<div class=\"fill\" data-ff=\"disperse\" " + o(**{"as": "shard", "drive": "enter", "gather": True, "seconds": 1.9, "spread": 0.7}) + ">{T data-ff-word}</div>"),
    # ------------------------------------------------ The skill: the museum
    "skill/index": ("held-to-light", "paper", "<div class=\"fill\" data-ff=\"held-to-light\" " + o(reach=0.5, on="hand") + ">" + MARK.format("watermark") + "<p data-ff-back>{back}</p><div class=\"head-words\">{T}</div></div>"),
    "skill/direction": ("liquid-reveal", "over", figure("liquid-reveal", o(radius=0.24, hold=2.6), "<<sample-oculus.webp|The opening in a dome, seen from below>>", "--ff-c1:#0d3b2e;--ff-c2:#ff6b3d") + "<div class=\"head-words\">{T}</div>"),
    "skill/library": ("image-dissolve", "below", figure("image-dissolve", "", "".join(f"<<example-{n}.webp|{n.replace('-', ' ').capitalize()}, an example>>" for n in ("eggen", "small-hours", "low-light", "rook", "vakt")))),
    "skill/material": ("material-seam", "seam", "<div data-ff=\"material-seam\" " + o(**{"as": "earth", "reach": 130}) + "><<rust.webp|Rusted metal>></div><div class=\"head-words\">{T}</div>"),
    "skill/craft": ("carved-bar", "title", "{T data-ff=\"carved-bar\" data-ff-opts='{\"start\":\"seen\",\"bar\":0.2}'|<<sample-wood.webp||data-ff-slab>>}"),
    "skill/typography": ("wood-type", "title paper", "<div class=\"fill press\" data-ff=\"wood-type\" " + o(ink=0.8, worn=1.3) + ">{T data-ff-type}</div>"),
    "skill/motion": ("procession", "over", walk("M-18,62 C4,34 20,30 36,48 S64,76 80,50 S104,26 118,38", gap=0.19, step=1.8, rest=0.5, grow=1.1)),
    "skill/motion-craft": ("hung-line", "title rope", "{T data-ff=\"hung-line\" data-ff-opts='{\"from\":0.22,\"to\":0.34,\"sag\":0.36,\"rope\":4,\"wind\":0.25}'}"),
    "skill/creative-coding": ("reeded-glass", "over", ground("reeded-glass", o(rib=58, bend=0.9, frost=0.1, speed=0.12, calm=0.2), "", "--ff-c1:#0d3b2e;--ff-c2:#ff6b3d;--ff-c3:#f6e9d2;--ff-c4:#1d6b52")),
    "skill/kit": ("cut-and-whole", "over vessel", "<figure class=\"fill\" data-ff=\"cut-and-whole\" data-ff-opts='{\"is\":\"glazed\",\"glaze\":4,\"fill\":0.94,\"turn\":-30,\"tilt\":9,\"open\":100,\"profile\":" + AMPHORA + "}'><div data-ff-face></div><figcaption><span data-ff-measure=\"across\">21.2 cm</span> across, holds <span data-ff-measure=\"holds\">4 l</span>, worked out from its drawing</figcaption></figure><div class=\"head-words\">{T}</div>"),
    "skill/critique": ("halftone", "over", ground("halftone", o(cell=13, glass=150, contrast=1.5, calm=0), "<<elder.webp|An old face, looking back|data-ff-behind>>", "--ff-c1:#0d3b2e;--ff-c2:#f6e9d2;--ff-c4:#ff6b3d")),
    "skill/generic": ("disperse", "below", "<div class=\"fill\" data-ff=\"disperse\" " + o(**{"as": "block", "drive": "enter", "seconds": 4, "from": "left"}) + "><<made-first.webp|A page after the first round: text on the left, a picture on the right>><<made-after.webp|The same page when it was finished|data-ff-to>></div>"),
    "skill/floor": ("window-light", "over", ground("window-light", o(panes=[3, 2], leaves=0.9, sun=0.34, strength=1, calm=0.2), "", "--ff-c1:#0d3b2e;--ff-c2:#f6e9d2;--ff-c4:#ffb37e")),
    "skill/component-craft": ("raking-light", "below", figure("raking-light", o(low=0.7, depth=1.8), "<<marble.webp|Marble>>")),
    "skill/component-atlas": ("marbled", "below", "<div class=\"fill\" data-ff=\"marbled\" " + o(seed="component-atlas.md", inks=["#0d3b2e", "#f6e9d2", "#ff6b3d", "#1d6b52", "#04150f"], play="seen", seconds=5, combs=["down", "across", "wave"]) + "></div>"),
    "skill/experience-flow": ("liquid-mark", "title", "{T data-ff=\"liquid-mark\" data-ff-opts='{\"seconds\":2.6,\"reach\":0.5,\"breath\":0.4,\"wet\":0.6}'}"),
    "skill/component-architecture": ("unfold", "sheet", "<div class=\"head-words\">{T}</div><figure data-ff=\"unfold\" " + o(cols=6, rows=2, shut=80, rest=7, paper="#f6e9d2", **{"from": 0.95, "to": 0.02}) + "><<plan.svg|The plan of an invented house, folded as a sheet>></figure>"),
    "skill/repository-workflow": ("woven-name", "below", "<div class=\"fill\" data-ff=\"woven-name\" " + o(word="repository workflow", thread=9) + " style=\"--ff-c1:#f6e9d2;--ff-c2:#ff6b3d;--ff-c3:#04150f\"></div>"),
    "skill/accessibility": ("split-flap", "title", "<div class=\"fill board\" data-ff=\"split-flap\">{T data-ff-flaps}</div>"),
    "skill/responsive-engineering": ("tall-lines", "title lines", "{T data-ff=\"tall-lines\" data-ff-opts='{\"by\":\"both\",\"tall\":0.6}'|lines}"),
    "skill/performance-engineering": ("slit-sheet", "below", figure("slit-sheet", o(drive="time", rate=12, slits="straight", size=1) + " role=\"img\" aria-label=\"A horse and its rider at a gallop\"", "<<sample-gallop.webp|A horse and its rider at a gallop|data-ff-frames=\"6\" data-ff-across=\"3\">>")),
    "skill/security-and-integrity": ("engraving", "over", ground("engraving", o(pitch=6, glass=140, cross=0.7, depth=1.5), "<<woman.webp|A woman's face|data-ff-behind>>", "--ff-c1:#0d3b2e;--ff-c2:#f6e9d2")),
    # ------------------------------------------------ Development: the cold swimming club
    "development/contributing": ("hung-line", "title rope", "{T data-ff=\"hung-line\" data-ff-opts='{\"from\":0.16,\"to\":0.3,\"sag\":0.3,\"rope\":5,\"under\":true}'}"),
    "development/architecture": ("reeded-glass", "below", "<div class=\"fill\" data-ff=\"reeded-glass\" " + o(rib=46, bend=0.8, frost=0.1, calm=0) + "><<sample-offices.webp|Windows of an office building|data-ff-behind>></div>"),
    "development/decisions": ("liquid-mark", "title", "{T data-ff=\"liquid-mark\" data-ff-opts='{\"words\":[\"Decisions\",\"Yes\",\"No\"],\"interval\":3.4,\"seconds\":2,\"wet\":0.7}'}"),
    "development/evaluation": ("image-dissolve", "below", figure("image-dissolve", "", "<<ai-alone.webp|The page Claude made alone>><<ai-with.webp|The page Claude made with the skill>><<developer-alone.webp|Another page made alone>><<developer-with.webp|The same page made with the skill>>")),
    "development/known-issues": ("raking-light", "below", figure("raking-light", o(low=0.85, depth=2.6), "<<frozen.webp|Cracked ice>>")),
    "development/testing": ("pool-light", "over", ground("pool-light", o(calm=0.1), "", "--ff-c1:#0b22c9;--ff-c4:#c9eef2;--ff-c2:#c9eef2") .replace("class=\"head-words\"", "class=\"head-words\" style=\"color:#c9eef2\"")),
    "development/extending": ("cast-glass", "title", "<div class=\"fill\" data-ff=\"cast-glass\" " + o(thick=0.2, bend=1.1, tint="#1b3cff") + "><<sample-ice.webp|Ice, from above|data-ff-behind>>{T data-ff-word}</div>"),
    "development/brand-and-site": ("cut-paper", "below", figure("cut-paper", o(papers=["#c9eef2", "#8fd3ea", "#4a9be8", "#1f52e0", "#0b22c9", "#050f5c"], lay="seen", high=1.5), "<<sample-crest.webp|A ridge in cut paper>>")),
    "development/releasing": ("hanging-threads", "over", "<div class=\"fill\" data-ff=\"hanging-threads\" " + o(every=8, fine=1.4) + "><<sample-pinkshore.webp|A shore|data-ff-picture>><div class=\"head-words\"><div data-ff-clear>{T}</div></div></div>"),
    # ------------------------------------------------ Project: the architect
    "project/changelog": ("growth-rings", "over rings", "<figure class=\"fill\" data-ff=\"growth-rings\" " + o(seed=9, crop=2.3, heart=[0.62, 0.55], label="Version") + " style=\"--ff-c1:#e8e4da;--ff-c2:#17150f;--ff-c4:#d9482b\"><div data-ff-face></div><p data-ff-year aria-live=\"off\">Every release is a ring, as wide as what it changed.</p><table>{rings}</table></figure><div class=\"head-words\">{T}</div>"),
    "project/roadmap": ("window-light", "over", ground("window-light", o(slats=14, sun=0.3, strength=1, leaves=0.2, calm=0.1), "", "--ff-c1:#d8cdb8;--ff-c2:#17150f;--ff-c4:#fff6df")),
    "project/support": ("written", "title hand", "{T data-ff=\"written\" data-ff-opts='{\"pace\":0.8}'}"),
    "project/security": ("engraving", "over", ground("engraving", o(source="sphere", pitch=8, cross=0.6, drift=0.05, glass=0), "", "--ff-c1:#e8e4da;--ff-c2:#17150f")),
    "project/code-of-conduct": ("raking-light", "over", figure("raking-light", o(low=0.8, depth=1.1), "<<limestone.webp|Limestone>>") + "<div class=\"head-words\">{T}</div>"),
    "project/contributors": ("woven-name", "below", "<div class=\"fill weave\" data-ff=\"woven-name\" " + o(word="Form and Force", thread=9) + " style=\"--ff-c1:#e8e4da;--ff-c2:#17150f;--ff-c3:#8c8470\"><label><span>Weave your own name</span><input type=\"text\" data-ff-word value=\"Form and Force\" maxlength=\"24\" autocomplete=\"off\" spellcheck=\"false\"></label></div>"),
    "project/third-party-notices": ("procession", "over", walk("M-18,40 C6,66 22,62 38,44 S66,24 82,46 S106,70 118,58", gap=0.19, step=1.8, rest=0.5, grow=1.1)),
    # ------------------------------------------------ Research: the picture house
    "research/index": ("halftone", "over", ground("halftone", o(cell=14, contrast=1.5, drift=0.03, calm=0), "<<sample-smoke.webp|Smoke|data-ff-behind>>", "--ff-c1:#0b090a;--ff-c2:#97182f;--ff-c4:#ffd9a8")),
    "research/reference-study": ("coil", "below high", "<div class=\"fill rooms\" data-ff=\"coil\" " + o(way="ring", ratio=1.6, size=1.15) + ">" + rooms() + "</div><div class=\"head-words\">{T}</div>"),
    "research/creative-method": ("liquid-reveal", "below", figure("liquid-reveal", o(radius=0.26, hold=2.6), "<<sample-ember.webp|Embers>>", "--ff-c1:#0b090a;--ff-c2:#ff3a55")),
    "research/design-intelligence": ("set-in-words", "below words", "<figure data-ff=\"set-in-words\" " + o(drive="enter", size=10, paper="#0b090a") + "><<sample-jagged.webp|A jagged ridge, set in its own words>><figcaption data-ff-passage>{passage}</figcaption></figure>"),
    "research/instrument-calibration": ("plate-register", "over", figure("plate-register", o(on="light", spread=90, turn=5), "<<sample-bloom.webp|Flowers>>") + "<div class=\"head-words\">{T}</div>"),
    # ------------------------------------------------ Brand: our own
    "brand/index": ("blind-relief", "over wall", "<div class=\"fill\" data-ff=\"blind-relief\" " + o(**{"as": "wall", "depth": 1.6, "row": 0.17}) + ">" + SOLID.format("wall-mark") + "<div class=\"head-words\">{T}</div></div>"),
    "brand/logo": ("held-to-light", "paper", "<div class=\"fill\" data-ff=\"held-to-light\" " + o(reach=0.5, on="hand") + ">" + MARK.format("watermark") + "<p data-ff-back>Two strokes, one direction</p><div class=\"head-words\">{T}</div></div>"),
    "brand/colour": ("marbled", "below", "<div class=\"fill\" data-ff=\"marbled\" " + o(seed="Form and Force", inks=["#bcbbe6", "#ff3b14", "#07060a", "#f3f2f7"], play="seen", seconds=5, size=1.4) + "></div>"),
    "brand/typography": ("wood-type", "title paper", "<div class=\"fill press\" data-ff=\"wood-type\" " + o(ink=0.9, worn=1.2) + ">{T data-ff-type}</div>"),
    "brand/graphics": ("cut-paper", "below", figure("cut-paper", o(papers=["#e4e3f6", "#bcbbe6", "#8482b8", "#ff3b14", "#2d2b45", "#07060a"], lay="seen", high=1.6), "<<sample-curve.webp|A curve in cut paper>>")),
    "brand/applications": ("hung-prints", "below prints", "<div data-ff=\"hung-prints\" " + o(curl=26, lift=80) + ">" + prints([("brand-dark.webp", "The banner, dark", "{applications}"), ("brand-social.jpg", "The social preview", "{applications}"), ("brand-light.webp", "The banner, light", "{applications}")]) + "</div>"),
}


def esc(s):
    return html.escape(s, quote=True)


def em(text, face):
    """How wide a line is, in em, in a section's own face. Capitals where the face is set in capitals."""
    w = FACES[face]["widths"]
    text = text.upper() if face == "ferry" else text
    return sum(w.get(c, w["n"]) for c in text) / 1000


def narrow(title, face, most=3):
    """The widest line of the best way to set a title on so many lines at most, broken where it may be."""
    words = [w for w in re.split(r"(?<=[ -])", title) if w]
    best = em(title, face)
    for limit in sorted({em(" ".join(words[i:k]).strip(), face) for i in range(len(words)) for k in range(i + 1, len(words) + 1)}):
        lines, line = 1, ""
        for w in words:
            if line and em((line + w).strip(), face) > limit + 1e-6:
                lines, line = lines + 1, w
            else:
                line += w
        if max(em(w.strip(), face) for w in words) <= limit + 1e-6 and lines <= most:
            return min(best, limit)
    return best


def fitted(title, face, lines=2):
    """The style that makes a title exactly as wide as the page, on a wide screen and on a phone, and whether it takes two lines."""
    if face == "brand":
        axis, size = form.fit(title)
        wide = 100 / size + 2 * form.inset(axis)        # the box of the line, with the air beside its first and last letter
        return f"--em:{wide:.3f};--em2:{wide:.3f};font-stretch:{axis:g}%", False
    wide = em(title, face)
    two = lines > 1 and wide > LONG
    wide = narrow(title, face, 2) if two else wide
    return f"--em:{wide + 0.04:.3f};--em2:{narrow(title, face) + 0.04:.3f}", two


def size_of(path):
    """Width and height of a WebP, JPEG or PNG, so that no picture moves the page when it arrives."""
    with open(path, "rb") as fh:
        b = fh.read(262144)
    if b[:4] == b"RIFF":
        kind = b[12:16]
        if kind == b"VP8X":
            return 1 + int.from_bytes(b[24:27], "little"), 1 + int.from_bytes(b[27:30], "little")
        if kind == b"VP8L":
            n = int.from_bytes(b[21:25], "little")
            return 1 + (n & 0x3FFF), 1 + ((n >> 14) & 0x3FFF)
        return struct.unpack("<H", b[26:28])[0] & 0x3FFF, struct.unpack("<H", b[28:30])[0] & 0x3FFF
    if b[:2] == b"\xff\xd8":
        i = 2
        while i < len(b) - 9:
            if b[i] == 0xFF and b[i + 1] in (0xC0, 0xC1, 0xC2):
                return struct.unpack(">H", b[i + 7:i + 9])[0], struct.unpack(">H", b[i + 5:i + 7])[0]
            i += 2 + struct.unpack(">H", b[i + 2:i + 4])[0]
    return struct.unpack(">II", b[16:24])


class Heads:
    def __init__(self, root, read, worlds, repo, errors):
        self.root, self.read, self.worlds, self.repo, self.errors = root, read, worlds, repo, errors

    def rings(self):
        """Every release of the changelog with the number of things it says: a ring each, the oldest in the middle."""
        out = []
        for m in re.finditer(r"^## \[([\d.]+)\] - (\S+)\n(.*?)(?=^## |\Z)", self.read("CHANGELOG.md"), re.M | re.S):
            n = len(re.findall(r"^- ", m.group(3), re.M))
            out.append(f'<tr data-ff-ring="{max(1, n)}"><th scope="row">{m.group(1)}</th><td>{n} {"entry" if n == 1 else "entries"}, {m.group(2)}</td></tr>')
        return "".join(reversed(out))

    def picture(self, m, root):
        file, alt, attrs = (m.group(1).split("|") + ["", ""])[:3]
        path = self.worlds.picture(file)
        if not path:
            return ""
        w, h = re.search(r'viewBox="0 0 (\S+) (\S+)"', self.read(path)).groups() if path.endswith(".svg") else size_of(os.path.join(self.root, path))
        size = f' width="{w}" height="{h}"'
        return f'<img src="{root}assets/pictures/{file}" alt="{esc(alt)}"{size} {attrs}>'.replace(" >", ">")

    def title(self, m, title, face, style):
        attrs, _, inner = m.group(1).strip().partition("|")
        text = title
        if inner == "lines":            # every word of it is a line of its own
            words = re.split(r"(?<=-)|\s", html.unescape(title))
            text, inner = "".join(f"<span data-ff-line>{esc(w)}</span>" for w in words), ""
        if ": " in title:               # what stands before the colon is the title, what follows explains it
            main, _, after = title.partition(": ")
            return (f'<h1 class="head-title has-rest" style="{style}"><span class="head-main" {attrs}>{main}</span><span class="visually-hidden">: </span>'
                    f'<span class="head-rest">{after}</span></h1>')
        if "data-ff-flaps" in attrs:
            style += f";--tiles:{len(html.unescape(title))}"
        return f'<h1 class="head-title" {attrs} style="{style}">{text}{inner}</h1>'.replace('" style', '" style')

    def render(self, page, title, face, root, plane=""):
        """(the stage with the title on it, the id of the part, the classes of the head)."""
        key = page["url"][len("docs/"):-len(".html")]
        if key not in HEADS:
            self.errors.append(f"site/heads.py: {page['url']} has no head")
            return f'<div class="head-stage"><div class="head-words"><h1 class="head-title">{title}</h1></div></div>', None, ""
        part, kind, markup = HEADS[key]
        if part not in self.worlds.catalog:
            self.errors.append(f"site/heads.py: {page['url']}: {part} is not in the kit")
        shown = html.unescape(re.sub(r"<[^>]+>", "", title))
        # A line that hangs is one line; a word that is written is written in the potter's hand, whoever's page it is.
        style, two = fitted(shown.partition(": ")[0], "potter" if "hand" in kind else face, 1 if "rope" in kind else 2)
        kind += " two" if two else ""
        if kind.split()[0] in ("below", "seam"):
            markup = markup if "{T}" in markup else markup + '<div class="head-words">{T}</div>'
        version = json.loads(self.read(".claude-plugin/plugin.json"))["version"]
        for slot, value in (("{back}", f"Version {version}. MIT. Read by the agent, as it ships."), ("{rings}", self.rings() if "{rings}" in markup else ""), ("{plane}", plane),
                            ("{repo}", self.repo), ("{applications}", f"{self.repo}/tree/main/brand/applications"), ("{passage}", self.passage(page) if "{passage}" in markup else "")):
            markup = markup.replace(slot, value)
        markup = re.sub(r"<<([^<>]*(?:\"[^<>]*\")*[^<>]*)>>", lambda m: self.picture(m, root), markup)
        markup = re.sub(r"\{T([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}", lambda m: self.title(m, title, face, style), markup)
        say = ' data-ff="hand-label"' if "data-ff-say" in markup else ""        # the pointer carries the word for what a press does
        return f'<div class="head-stage"{say}>{markup}</div>', part, " ".join(f"is-{k}" for k in kind.split())

    def passage(self, page):
        """The page's own first paragraphs, as plain text: what its picture is set in."""
        text = re.sub(r"^#.*$|^[|>-].*$|`|\*|<[^>]+>", "", self.read(page["source"]), flags=re.M)
        text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
        return esc(re.sub(r"\s+", " ", text).strip()[:1400].rsplit(". ", 1)[0] + ".")
