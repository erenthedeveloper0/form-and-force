# SPDX-License-Identifier: MIT
"""The live demonstrations: real parts of the kit, running, and the motion tool's own figures, played.

The bench mounts the files the skill ships (skills/form-and-force/assets/kit),
copied as they are, with words from the kit's own catalogue. The table of the
kit (plane) shows every entry, and the projector plays the kit's own page for it
in a frame. Those pages ask Google Fonts for their typefaces, and a few ask
jsDelivr for a library, so nothing of them is loaded until somebody has pressed
the button that says so. Everything else on the site comes from the site. The
characters are what motion_tokens.mjs prints for its eight actions, kept in
site/theme/characters.json; a test compares them with the tool. Standard library only.
"""
import hashlib
import html
import json
import os
import re
import shutil

KIT = "skills/form-and-force/assets/kit"
CATALOG = "skills/form-and-force/scripts/catalog.json"
CHARACTERS = "site/theme/characters.json"
BENCH = ("liquid-mark", "hung-line", "woven-name", "slit-sheet", "marbled", "wood-type", "engraving")
SHORT = {"liquid-mark": "Liquid", "hung-line": "Rope", "woven-name": "Cloth", "slit-sheet": "Slits", "marbled": "Marbling",
         "wood-type": "Wood type", "engraving": "Engraving"}
TRY = {"liquid-mark": "Pull it.", "hung-line": "Take hold of the line, or scroll past it.", "woven-name": "Type a name. Every one has its own cloth.",
       "slit-sheet": "Here it runs by itself.", "marbled": "Type a name, and it is pressed again.", "wood-type": "Press again for another block.",
       "engraving": "Here without a picture: a sphere, and lines do the rest."}


def esc(s):
    return html.escape(s, quote=True)


def parts(read):
    entries = json.loads(read(CATALOG))
    entries = entries if isinstance(entries, list) else next(v for v in entries.values() if isinstance(v, list) and v and "does" in v[0])
    return {e["id"]: e for e in entries}


def bounce():
    """Six drawings of a ball that falls on a line, for the slit sheet: what a force does to a form, and what the form does back."""
    # (height of the ball over the line, its width and height, how far the line gives)
    steps = [(196, 47, 47, 0), (122, 43, 52, 0), (16, 45, 50, 14), (-14, 66, 33, 46), (22, 45, 50, 12), (126, 44, 51, -8)]
    out = []
    for up, rx, ry, give in steps:
        cy = 330 - up - ry + (give if up < 40 else 0)
        line = f"M10 330C150 330 170 {330 + give * 1.6:g} 250 {330 + give * 1.6:g}S350 330 490 330"
        out.append(f'<svg data-ff-frame viewBox="0 0 500 400" aria-hidden="true"><ellipse cx="250" cy="{cy:g}" rx="{rx * 1.5:g}" ry="{ry * 1.5:g}"/>'
                   f'<path d="{line}" fill="none" stroke="currentColor" stroke-width="20" stroke-linecap="round"/></svg>')
    return "".join(out)


def stage(part):
    """What a part is given to work with on the bench. Its own words, no picture, and the site's colours."""
    word = '<label class="bench-word"><span>{0}</span><input type="text" {1} value="{2}" maxlength="24" autocomplete="off" spellcheck="false"></label>'
    return {
        "liquid-mark": '<div class="on-lavender"><p class="bench-liquid" data-ff="liquid-mark" data-ff-opts=\'{"words":["force","form"],"interval":4,"seconds":1.8}\'>form</p></div>',
        "hung-line": '<div class="on-force"><p class="bench-rope" data-ff="hung-line" data-ff-opts=\'{"sag":0.34,"from":0.2,"to":0.3,"rope":3}\'>Everything here is under load</p></div>',
        "woven-name": '<div class="on-ink" data-ff="woven-name" data-ff-opts=\'{"word":"Form and Force","thread":8}\'>' + word.format("Weave a name", "data-ff-word", "Form and Force") + "</div>",
        "slit-sheet": f'<div class="on-paper"><figure class="bench-slits" data-ff="slit-sheet" data-ff-opts=\'{{"drive":"time","rate":9,"cover":false,"slits":"straight"}}\' role="img" aria-label="A ball falls on a line, flattens, and is thrown back">{bounce()}</figure></div>',
        "marbled": '<div class="on-paper" data-ff="marbled" data-ff-opts=\'{"play":"seen","seconds":3.4,"seed":"Form and Force","inks":["#bcbbe6","#ff3b14","#07060a","#f3f2f7"]}\'>' + word.format("Marble a name", "data-bench-seed", "Form and Force") + "</div>",
        "wood-type": '<div class="on-paper"><div class="bench-wood" data-ff="wood-type"><p data-ff-type class="is-force">Pressed</p><p data-ff-type>by hand</p></div></div>',
        "engraving": '<div class="on-lavender" data-ff="engraving" data-ff-opts=\'{"source":"sphere","pitch":8,"cross":0.4,"drift":0.03,"glass":0}\' style="--ff-c1:#bcbbe6;--ff-c2:#07060a"><div class="bench-plate" data-ff-calm><p>Nothing here but lines</p></div></div>',
    }[part]


def bench(read, root, folder, source, heading=""):
    """The bench: a row of choices in one shape (the kit's own necked-tabs) and a stage where the chosen part runs."""
    catalog = parts(read)
    tabs, notes, templates = [], [], []
    for i, p in enumerate(BENCH):
        e = catalog[p]
        tabs.append(f'<li><button type="button" aria-pressed="{str(i == 0).lower()}" data-part="{p}">{esc(SHORT[p])}</button></li>')
        notes.append(f'<div class="bench-note" data-part="{p}"{"" if i == 0 else " hidden"}><p class="bench-name"><code>{p}</code></p>'
                     f'<p class="bench-does">{esc(e["does"])}. <em>{esc(TRY[p])}</em></p>'
                     f'<div class="command"><pre data-lang="command"><code>node kit.mjs add {p}</code></pre></div>'
                     f'<p class="bench-more"><a href="{esc(source(e["file"] if e.get("file") else ("moments" if e["kind"] == "moment" else "surfaces") + f"/{p}.js"))}" rel="noopener">Its source</a></p></div>')
        templates.append(f'<template data-part="{p}">{stage(p)}</template>')
    return (f'<div class="bench" data-kit="{esc(root + folder)}">{heading}'
            f'<div class="bench-tabs" data-ff="necked-tabs" data-ff-opts=\'{{"corner":0.2,"hold":"start"}}\' role="group" aria-label="Parts on the bench"><ul>{"".join(tabs)}</ul></div>'
            f'<div class="bench-stage"><p class="bench-wait">These parts run in the browser and need JavaScript.</p></div>'
            f'<div class="bench-foot">{"".join(notes)}<button type="button" class="bench-again" hidden>Again</button></div>{"".join(templates)}</div>')


def characters(read):
    """The eight characters of motion_tokens.mjs, each played by one weight on one line."""
    data = json.loads(read(CHARACTERS))
    buttons = "".join(f'<li><label><input type="radio" name="character" value="{a}"{" checked" if a == "press" else ""}><span>{a.capitalize()}</span></label></li>' for a in data)
    say = re.search(r"\((.+?)\)", data["press"]["character"]).group(1)
    return (f'<div class="character" data-characters="{esc(json.dumps(data, separators=(",", ":")))}"><fieldset><legend>One weight, one line, eight characters</legend><ul>{buttons}</ul></fieldset>'
            '<div class="character-stage"><svg viewBox="0 0 800 300" role="img" aria-label="A weight comes down on a line, which gives and comes back"><path class="character-line" d="M0 210H800"/>'
            '<rect class="character-weight" x="368" y="20" width="64" height="64"/></svg><button type="button" class="character-again">Again</button></div>'
            f'<p class="character-say" aria-live="polite">{esc(say[0].upper() + say[1:])}.</p>'
            f'<dl class="character-values">{values(data["press"])}</dl></div>')


def values(c):
    d, e = c["durations"], c["easings"]
    rows = (("Scene", f'{d["scene"]} ms'), ("Move", f'{d["move"]} ms'), ("Quick", f'{d["quick"]} ms'), ("Arrives on", e["enter"]), ("Travels", f'{c["distance"]["travel"]} px'))
    return "".join(f'<div><dt>{k}</dt><dd>{esc(v)}</dd></div>' for k, v in rows)


STRIPS = "site/pictures/strips.json"
AT = "projector"


def pages(read, root):
    """On which of the kit's own pages every entry is played: its gallery for a part, its own file for a section or an experiment."""
    catalog, folder = parts(read), os.path.join(root, KIT)
    own = [e["source"].split("assets/kit/", 1)[1] for e in catalog.values() if e["kind"] not in ("moment", "surface")]
    galleries = sorted((n for n in os.listdir(folder) if re.fullmatch(r"gallery.*\.html", n)), key=lambda n: (-len(n), n)) + own
    text = {n: read(f"{KIT}/{n}") for n in galleries}
    out = {i: next((n for n in galleries if f'data-ff="{i}"' in text[n]), None) if e["kind"] in ("moment", "surface") else e["source"].split("assets/kit/", 1)[1]
           for i, e in catalog.items()}
    missing = [i for i, page in out.items() if not page]
    if missing:
        raise ValueError(f"no page of the kit plays {', '.join(missing)}")
    return out


def plane(read, root):
    """Everything in the kit on a table larger than the screen (the kit's own open-plane), and the projector that plays it."""
    catalog, where, strips, cells = parts(read), pages(read, root), json.loads(read(STRIPS)), []
    for row, ids in enumerate(strips):
        for k, i in enumerate(ids):
            x, y = (k % 14) * 17.4 + (row % 2) * 4 + (k * 7 % 5) * 0.5, (row * 2 + k // 14) * 13.4 + (k * 5 % 7) * 0.45
            cells.append(f'<li style="--x:{x:g};--y:{y:g};--w:15.6"><a href="#row-{i}" data-play="{i}" data-page="{where[i]}" data-kind="{catalog[i]["kind"]}" data-does="{esc(catalog[i]["does"])}" data-ff-say="Play">'
                         f'<i role="img" aria-label="{esc(catalog[i]["name"])}" style="--k:{k};--of:{len(ids)};--strip:var(--strip-{row + 1})"></i><span>{i}</span></a></li>')
    if len(cells) != len(catalog):
        raise ValueError(f"{STRIPS} shows {len(cells)} things, the kit has {len(catalog)}")
    return (f'<section class="fill plane" data-ff="open-plane" data-ff-opts=\'{{"depth":0}}\' aria-label="Everything in the kit"><button type="button" data-ff-list>Show as a list</button><ul data-ff-plane>{"".join(cells)}</ul></section>'
            f'<dialog class="{AT}" aria-labelledby="{AT}-name"><header><h2 id="{AT}-name"></h2><p class="{AT}-does"></p><p class="{AT}-get"><code></code></p>'
            f'<div><button type="button" data-step="-1">Previous</button><button type="button" data-step="1">Next</button><button type="button" data-close>Close</button></div></header>'
            f'<div class="{AT}-stage"><p class="{AT}-ask"><button type="button">Play it here</button> <span>The kit’s own page opens in this frame, as it ships. It fetches its typefaces from Google Fonts, and a few pages a library from jsDelivr. Nothing else on this site asks another host for anything.</span></p></div></dialog>')


def copy_kit(root, out, gsap=""):
    """Copy the kit as it ships, licences included: its parts for the site, and its own pages for the projector.

    The folder is named after what is in it, so a new kit has a new address. The parts are copied byte for byte. The
    pages get two lines in their head: where this site keeps GSAP, and that a search engine should pass them by.
    """
    base, seen = os.path.join(root, KIT), []
    for folder, _, names in os.walk(base):
        rel = os.path.relpath(folder, base).replace(os.sep, "/")
        if rel.split("/")[0] == "overview":
            continue        # pictures of the kit for those who cannot see it run
        seen += [n if rel == "." else f"{rel}/{n}" for n in names if not n.startswith(".") and n.endswith((".js", ".css", ".html", ".txt", ".webp", ".svg", ".json"))]
    digest = hashlib.sha256()
    for f in sorted(seen):
        with open(os.path.join(base, f), "rb") as fh:
            digest.update(f.encode() + fh.read())
    folder = f"assets/kit-{digest.hexdigest()[:10]}/"
    if out:
        for f in sorted(seen):
            target = os.path.join(out, folder, f)
            os.makedirs(os.path.dirname(target), exist_ok=True)
            if f.endswith(".html"):
                with open(os.path.join(base, f), encoding="utf-8") as fh:
                    text = fh.read()
                up = "../" * (f.count("/") + 2)
                with open(target, "w", encoding="utf-8") as fh:
                    fh.write(re.sub(r"(<meta charset=[^>]*>)", rf'\1<meta name="robots" content="noindex"><meta name="ff-gsap" content="{up}{gsap}">', text, count=1, flags=re.I))
            else:
                shutil.copyfile(os.path.join(base, f), target)
    return folder
