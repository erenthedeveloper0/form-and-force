# SPDX-License-Identifier: MIT
"""The live demonstrations: real parts of the kit, running, and the motion tool's own figures, played.

The bench mounts the files the skill ships (skills/form-and-force/assets/kit),
copied as they are, with words from the kit's own catalogue. Only parts that
load no library and need no photograph are on it, so the site still asks no
other host for anything. The characters are what motion_tokens.mjs prints for
its eight actions, kept in site/theme/characters.json; a test compares them
with the tool. Standard library only.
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
SEAMS = ("waterline", "necked-tabs")        # parts the site itself is built with
SHARED = ("surfaces/gl.js", "surfaces/ground.js")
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


def copy_kit(root, out):
    """Copy the parts the site runs, as they ship. Their folder is named after what is in them, so a new kit has a new address."""
    files = ["ff-kit.js", "ff-kit.css", *SHARED]
    for p in (*BENCH, *SEAMS):
        files.append(next(f"{d}/{p}.js" for d in ("moments", "surfaces") if os.path.isfile(os.path.join(root, KIT, d, f"{p}.js"))))
    # What a part imports comes with it.
    queue, seen = list(files), set(files)
    while queue:
        f = queue.pop()
        if not f.endswith(".js") or f == "ff-kit.js":
            continue
        with open(os.path.join(root, KIT, f), encoding="utf-8") as fh:
            for ref in re.findall(r"(?:from|import)\s+'(\.{1,2}/[^']+)'", fh.read()):
                target = os.path.normpath(os.path.join(os.path.dirname(f), ref)).replace(os.sep, "/")
                if target not in seen:
                    seen.add(target)
                    queue.append(target)
    digest = hashlib.sha256()
    for f in sorted(seen):
        with open(os.path.join(root, KIT, f), "rb") as fh:
            digest.update(f.encode() + fh.read())
    folder = f"assets/kit-{digest.hexdigest()[:10]}/"
    if out:
        for f in sorted(seen):
            target = os.path.join(out, folder, f)
            os.makedirs(os.path.dirname(target), exist_ok=True)
            shutil.copyfile(os.path.join(root, KIT, f), target)
    return folder
