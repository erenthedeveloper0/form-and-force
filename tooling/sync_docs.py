#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Regenerate the documentation tables and counts that are copies of a source of truth.

Some reference pages list what a data file or the skill already defines: the
kit's parts (scripts/catalog.json), the sites in the reference library
(library/index.json) and the component atlas's index
(references/component-atlas.md). Those tables sit between markers in the
Markdown, so the prose around them stays hand-written:

    <!-- generated:kit-moments -->  ...  <!-- /generated -->

A number in a sentence (how many tools, references or kit parts there are) is
counted from the files and sits in a span, which GitHub and the site both show
as the number alone (an HTML comment inside a line would be printed by the site):

    The skill ships with <span data-count="tools">22</span> command-line tools.

Pages: README.md and the other Markdown files beside it, and everything under
docs/. Neither form works inside a fenced code block, so write no counts there.

Usage:
  python3 tooling/sync_docs.py           rewrite every generated block and count
  python3 tooling/sync_docs.py --check   exit 1 if any differs from its source (CI)
Standard library only.
"""
import argparse
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKILL = os.path.join(ROOT, "skills", "form-and-force")
BLOCK = re.compile(r"(<!-- generated:([a-z-]+) -->\n)(.*?)(<!-- /generated -->)", re.S)
COUNT = re.compile(r'(<span data-count="([a-z-]+)">)([^<]*)(</span>)')


def cell(text):
    return str(text).replace("|", "\\|").replace("\n", " ")


def table(head, rows):
    out = ["| " + " | ".join(head) + " |", "|" + "---|" * len(head)]
    out += ["| " + " | ".join(cell(c) for c in r) + " |" for r in rows]
    return "\n".join(out) + "\n"


def data(*path):
    with open(os.path.join(SKILL, *path), encoding="utf-8") as fh:
        return json.load(fh)


def atlas():
    with open(os.path.join(SKILL, "references", "component-atlas.md"), encoding="utf-8") as fh:
        text = fh.read()
    parts = re.split(r"^## (\d+)\. (.+)$", text, flags=re.M)
    for k in range(1, len(parts), 3):
        for chunk in re.split(r"^(?=### )", parts[k + 2], flags=re.M)[1:]:
            name, _, body = chunk.partition("\n")
            sev = re.search(r"\*\*Severity:\*\*\s*([^.\n]+)", body)
            job = re.search(r"\*\*Job:\*\*\s*(.+)", body)
            yield int(parts[k]), parts[k + 1], name[4:].strip(), sev.group(1).strip() if sev else "", job.group(1).strip() if job else "See the entry"


def ported(kit):
    """What came from another kit, as the catalogue records it: a part or a helper, and what became of it."""
    catalog = data("scripts", "catalog.json")
    rows = [(e["source"], e["origin"]) for e in catalog["entries"] if e.get("origin", {}).get("kit") == kit]
    rows += [(x["file"], x) for x in catalog["origins"][kit].get("shared", [])]
    return rows


KINDS = {"moments": "moment", "surfaces": "surface", "sections": "section", "ideas": "idea"}


def counts():
    """Every number the pages may state about the skill, from the files themselves."""
    def files(folder, ext):
        return sorted(n for n in os.listdir(os.path.join(SKILL, folder)) if n.endswith(ext))

    def is_tool(name):
        with open(os.path.join(SKILL, "scripts", name), encoding="utf-8") as fh:
            return fh.read(2) == "#!"   # a tool is run; a shared module is only imported

    kinds = [e["kind"] for e in data("scripts", "catalog.json")["entries"]]
    scripts = files("scripts", ".mjs")
    tools = [n for n in scripts if is_tool(n)]
    sites = data("library", "index.json")["sites"]
    out = {
        "references": len(files("references", ".md")),
        "tools": len(tools),
        "shared-modules": len(scripts) - len(tools),
        "sites": len(sites),
        "screens": sum(len(s["screens"]) for s in sites),
        "moves": len(data("library", "moves.json")["moves"]),
        "patterns": len(list(atlas())),
        "kit": len(kinds),
    }
    out.update({name: kinds.count(kind) for name, kind in KINDS.items()})
    return {name: str(n) for name, n in out.items()}


def generate(name):
    if name.startswith("kit-") and name[4:] in KINDS:
        def lives(e):
            return ", ".join([f"WebGL {e['webgl']}" if isinstance(e.get("webgl"), int) else "WebGL"] * bool(e.get("webgl")) + (["Three.js"] if e["id"] == "studio" else ["GSAP"] * bool(e.get("gsap")))) or "none"
        rows = [e for e in data("scripts", "catalog.json")["entries"] if e["kind"] == KINDS[name[4:]]]
        if name == "kit-ideas":
            return table(["Id", "What it does", "The thought behind it", "Weak in it"], [[f"`{e['id']}`", e["does"], e["principle"], e["weak"]] for e in rows])
        if any("voice" in e for e in rows):
            return table(["Id", "Asks for", "What it does", "Not for", "Libraries"], [[f"`{e['id']}`", e.get("voice", ""), e["job"], e.get("not") or "", lives(e)] for e in rows])
        return table(["Id", "What it does", "Not for"], [[f"`{e['id']}`", e["job"], e.get("not") or ""] for e in rows])
    if name == "kit-retired":
        gone = data("scripts", "catalog.json")["retired"]
        return table(["Was", "Id", "Instead"], [[v["was"], f"`{i}`", v["now"]] for i, v in sorted(gone.items(), key=lambda x: x[1]["was"].lower())])
    if name == "library-sites":
        sites = data("library", "index.json")["sites"]
        return table(["Site", "Kind", "Screens", "What to look at"],
                     [[f"[{s['name']}]({s['url']})", ", ".join(s["kind"]), len(s["screens"]), s["idea"]] for s in sites])
    if name == "atlas-index":
        rows = [[f"{n}. {section}", name_, sev, job] for n, section, name_, sev, job in atlas()]
        return f"{len(rows)} components.\n\n" + table(["Section", "Component", "Severity", "Job"], rows)
    if name == "ports-taste-skill":
        up = data("scripts", "catalog.json")["origins"]["taste-skill"]

        def there(path):
            """The file as it was when it was read: a link to the commit, named by its last two folders."""
            kind = "blob" if "." in path.rsplit("/", 1)[-1] else "tree"
            return f"[{' / '.join(path.split('/')[-2:])}]({up['repo']}/{kind}/{up['commit']}/{path})"
        return table(["File in `skills/form-and-force/`", "Comes from", "How", "Changed"],
                     [[f"`{f}`", there(o["path"]), o["how"], o["changed"]] for f, o in sorted(ported("taste-skill"))])
    raise KeyError(name)


def pages():
    yield from (os.path.join(ROOT, n) for n in sorted(os.listdir(ROOT)) if n.endswith(".md"))
    for dirpath, _, names in os.walk(os.path.join(ROOT, "docs")):
        yield from (os.path.join(dirpath, n) for n in sorted(names) if n.endswith(".md"))


def sync(path, check, numbers):
    with open(path, encoding="utf-8") as fh:
        text = fh.read()
    stale = []

    def replace(source):
        def fresh(m):
            new = source(m.group(2))
            if m.group(3) != new:
                stale.append(m.group(2))
            return m.group(1) + new + m.group(4)
        return fresh

    new = COUNT.sub(replace(numbers.__getitem__), BLOCK.sub(replace(generate), text))
    if stale and not check:
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(new)
    return stale


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--check", action="store_true", help="report stale blocks and counts without writing")
    args = ap.parse_args(argv)
    problems, numbers = 0, counts()
    for path in pages():
        rel = os.path.relpath(path, ROOT).replace(os.sep, "/")
        try:
            stale = sync(path, args.check, numbers)
        except KeyError as e:
            print(f"  ERROR {rel}: unknown generated block or count {e}")
            problems += 1
            continue
        for name in stale:
            print(f"  {'STALE' if args.check else 'UPDATED'} {rel}: {name}")
        problems += len(stale) if args.check else 0
    print("sync_docs:", "FAIL (run python3 tooling/sync_docs.py)" if problems else "PASS")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
