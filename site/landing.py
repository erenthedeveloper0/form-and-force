# SPDX-License-Identifier: MIT
"""The landing page at the site's root, built from the repository's own sources.

Nothing on it is written here that the repository does not already say. The
steps come from the skill's SKILL.md, the tools from docs/reference/tools.md, the three screens from its
library, the questions from references/critique.md, the comparison from
evals/side-by-side/results.json, the causes from docs/introduction.md, the
status from the README and docs/reference/compatibility.md. The documentation
itself lives under docs/. Standard library only.
"""
import html
import json
import re

SKILL = "skills/form-and-force/SKILL.md"
LIBRARY = "skills/form-and-force/library/index.json"
CRITIQUE = "skills/form-and-force/references/critique.md"
RESULTS = "evals/side-by-side/results.json"
TOOLS = "docs/reference/tools.md"
INTRO = "docs/introduction.md"
COMPAT = "docs/reference/compatibility.md"
README = "README.md"

ARROW = '<svg class="arrow" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13M11 5l5 5-5 5"/></svg>'


def esc(s):
    return html.escape(s, quote=True)


def table_rows(markdown, heading):
    """The body rows of the first pipe table under a heading (## or ###), as lists of raw cell text."""
    m = re.search(rf"^#+\s+{re.escape(heading)}\s*$", markdown, re.M)
    if not m:
        raise ValueError(f"no heading '{heading}'")
    rows, started = [], False
    for line in markdown[m.end():].split("\n"):
        if line.startswith("#"):
            break
        if line.startswith("|"):
            if re.match(r"^\|\s*:?-", line):
                started = True
                continue
            if started:
                rows.append([c.strip() for c in re.split(r"(?<!\\)\|", line.strip().strip("|"))])
        elif started and line.strip():
            break
    return rows


NUMBERS = {2: "two", 3: "three", 4: "four", 5: "five", 6: "six"}


def plain(cell):
    return re.sub(r"\*\*|`", "", cell).replace("\\|", "|").strip()


def section_text(markdown, heading):
    """The first paragraph under a heading."""
    m = re.search(rf"^#+\s+{re.escape(heading)}\s*\n+(.+?)\n\n", markdown, re.M | re.S)
    if not m:
        raise ValueError(f"no heading '{heading}'")
    return " ".join(m.group(1).split())


class Landing:
    def __init__(self, site, read, inline):
        self.site = site
        self.read = read
        self.inline = inline        # inline(markdown_text, source_path) -> html, links resolved for the landing page
        self.skill = read(SKILL)
        self.library = {x["id"]: x for x in json.loads(read(LIBRARY))["sites"]}
        self.results = json.loads(read(RESULTS))

    # ------------------------------------------------------------ the steps, as SKILL.md numbers them

    def phases(self):
        """SKILL.md's numbered steps in three groups: deciding, building, judging."""
        steps = [t.rstrip(".") for t in re.findall(r"^\*\*\d+\. (.+?)\*\*", self.skill, re.M)]
        if len(steps) != 8:
            raise ValueError(f"SKILL.md has {len(steps)} numbered steps, the landing page shows 8")
        return steps[:3], steps[3:6], steps[6:]

    def render(self, install):
        decide, build, judge = self.phases()
        return "\n".join([
            self.hero(),
            self.why(),
            self.compare(),
            self.decide(decide),
            self.build(build),
            self.judge(judge),
            self.install(install),
        ])

    # ------------------------------------------------------------ scenes

    def hero(self):
        # The fold is the brand's only illustration (brand/guidelines/graphics.md). Here it is cut into slabs, each
        # moved along its length by a different amount: the form, displaced by a force you cannot see.
        # Each slab, measured in tenths of the fold image's height so it stays on the fold at any shape of screen: its right
        # edge from the image's right edge, its width, how far the fold inside it is moved (px), its top and bottom insets
        # (% of the frame), how strongly it answers the pointer, and its tone. One crosses the lit edge at the glint, one the
        # body of the fold, one the low fold's crest.
        slabs = [(39, 9, -56, 0, 26, 0.7, 1.2), (27, 12, 44, 12, 0, -1, 0.78), (19, 4.5, 40, 50, 6, 0.5, 1.16)]
        art = "".join(f'<div class="slab" style="--r:{r};--w:{w};--to:{to}px;--t:{t};--b:{b};--k:{k};--f:{f};--i:{i}"><i></i></div>'
                      for i, (r, w, to, t, b, k, f) in enumerate(slabs))
        return f'''<section class="hero" aria-labelledby="hero-title">
  <div class="hero-art" aria-hidden="true"><div class="fold"></div>{art}
    <svg class="crest" viewBox="0 0 1000 1000" preserveAspectRatio="none"><defs><linearGradient id="crest-light" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" style="stop-color:var(--periwinkle);stop-opacity:0"/><stop offset="0.45" style="stop-color:var(--periwinkle);stop-opacity:0.45"/>
      <stop offset="0.85" style="stop-color:var(--lavender);stop-opacity:0.8"/><stop offset="1" style="stop-color:var(--glint);stop-opacity:0.9"/></linearGradient></defs>
      <path pathLength="1" d="M-40 1040 C 260 860, 560 700, 760 470 S 980 120, 1040 -40" fill="none" stroke="url(#crest-light)" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>
  </div>
  <div class="hero-copy">
    <p class="kicker"><span>Agent Skill · Claude Code plugin</span></p>
    <h1 id="hero-title" class="display"><span class="line">Form <span class="amp">&amp;</span></span> <span class="line">Force</span></h1>
    <p class="hero-lead">Websites people remember, from one sentence. Eyes, materials and a few hard parts for Claude, and the design left to it.</p>
    <div class="hero-actions">
      <a class="cta" href="docs/index.html"><span>Read the documentation</span>{ARROW}</a>
      <a class="cta-quiet" href="#install">Install</a>
    </div>
  </div>
  <nav class="hero-index" aria-label="The method">
    <ol><li><a href="#decide"><span class="n">01</span>Decide</a></li><li><a href="#build"><span class="n">02</span>Build</a></li><li><a href="#judge"><span class="n">03</span>Judge</a></li></ol>
  </nav>
  <p class="hero-foot"><span>Open source</span><span>MIT License</span><span>Version {esc(self.site.version)}</span></p>
  <a class="hero-scroll" href="#why"><span>Why it exists</span></a>
</section>'''

    def why(self):
        intro = self.read(INTRO)
        problem = section_text(intro, "The problem")
        lead = re.match(r"(Ask a capable agent for a website and you often get) (good ideas drawn in flat colour\.)", problem)
        what = {plain(r[0]): r[1] for r in table_rows(intro, "The problem")}
        rows = []
        for cause, mech in table_rows(intro, "What Form & Force does about it"):
            name = plain(cause)
            verb = re.search(r"\*\*(.+?)\*\*", mech).group(1)
            rows.append(
                f'<li class="cause"><p class="cause-name">{esc(name)}</p>'
                f'<p class="cause-what">{self.inline(what.get(name, ""), INTRO)}</p>'
                f'<p class="cause-verb" aria-hidden="true">{esc(verb[:1].upper() + verb[1:])}</p>'
                f'<p class="cause-how">{self.inline(mech, INTRO)}</p></li>')
        return f'''<section class="why" id="why" aria-labelledby="why-title">
  <div class="wrap">
    <p class="eyebrow">Why it exists</p>
    <h2 id="why-title" class="statement"><span class="muted">{esc(lead.group(1))}</span> {esc(lead.group(2))}</h2>
    <p class="why-note">Instructions do not fix this. Each of the {NUMBERS[len(rows)]} causes gets something to work with.</p>
    <p class="why-more"><a class="lit" href="docs/introduction.html">Introduction</a></p>
    <ol class="causes">{"".join(rows)}</ol>
  </div>
</section>'''

    def phase_head(self, key, n, title, steps, lead, more):
        chain = "".join(f"<li>{esc(s)}</li>" for s in steps)
        return f'''<header class="phase-head">
      <div class="phase-name"><p class="phase-n" aria-hidden="true">{n}</p><h2 id="{key}-title" class="phase-title">{title}</h2></div>
      <div class="phase-text">
        <ol class="chain" aria-label="Steps">{chain}</ol>
        <p class="phase-lead">{lead}</p>
        <p class="phase-more">{more}</p>
      </div>
    </header>'''

    # Three screens of the library that answer one question, in the index's own words.
    SHOWN = ("how do I show a thing so that somebody wants it", (("oryzo", 1), ("bang-olufsen", 1), ("teenage-engineering", 2)))

    def decide(self, steps):
        question, picks = self.SHOWN
        screens = [(self.library[i], next(x for x in self.library[i]["screens"] if x["n"] == n)) for i, n in picks]
        head = "".join(f'<th scope="col">{esc(site["name"])}</th>' for site, _ in screens)

        def row(part, label, cell):
            cells = "".join(f"<td>{cell(site, screen)}</td>" for site, screen in screens)
            return f'<tr data-part="{part}"><th scope="row">{label}</th>{cells}</tr>'
        rows = (row("lens", "The site", lambda site, _: f'<span class="card-name">{esc(site["idea"])}</span>')
                + row("structure", "What is there", lambda _, screen: f'<span class="card-text">{esc(screen["see"])}</span>')
                + row("narrative", "What to take", lambda _, screen: f'<span class="card-text">{esc(screen["use"])}</span>'))
        total = sum(len(x["screens"]) for x in self.library.values())
        lead = ("Three sites are imagined that differ in what one would see, and one is chosen: the one no competitor could use and that can be "
                "made to look right. Then the best are looked at, a few screens and not a hundred.")
        return f'''<section class="phase decide" id="decide" data-n="01" aria-labelledby="decide-title">
  <div class="wrap">
    {self.phase_head("decide", "01", "Decide", steps, lead, '<a class="lit" href="docs/guides/direction.html">Direction</a> <a class="lit" href="docs/guides/references.html">References</a>')}
    <p class="deal-note" id="library-note">{total} screens from {len(self.library)} sites, searched in words and opened as pictures. Three of them, on the question <em>{esc(question)}</em>:</p>
    <div class="hand">
      <table aria-describedby="library-note">
        <caption class="visually-hidden">Three screens of the reference library: the site, what is there, and what to take from it</caption>
        <thead><tr><td></td>{head}</tr></thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  </div>
</section>'''

    def build(self, steps):
        rows = []
        for name, purpose, *_ in table_rows(self.read(TOOLS), "Tools"):
            tool = plain(re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", name))
            if tool != "activate":   # the hook's own script: nobody runs it
                rows.append(f'<li class="tool"><p class="tool-name"><code>{esc(tool)}.mjs</code></p><p class="tool-what">{esc(plain(purpose))}</p></li>')
        lead = ("There is something to look at before there is a layout: a photograph, a lit object, a surface, a drawing. The first screen and "
                "the hardest moment are built first. A small kit holds what takes an afternoon to get right, for when it is better than what "
                "one would write.")
        return f'''<section class="phase build" id="build" data-n="02" aria-labelledby="build-title">
  <div class="wrap">
    {self.phase_head("build", "02", "Build", steps, lead, '<a class="lit" href="docs/guides/building.html">Building</a> <a class="lit" href="docs/guides/motion.html">Motion</a> <a class="lit" href="docs/reference/kit.html">The kit</a>')}
    <div class="tools">
      <p class="label">What there is · All of it optional</p>
      <ol class="tool-list">{"".join(rows)}</ol>
      <p class="tools-more"><a class="lit" href="docs/reference/tools.html">Every tool, its options and its output</a></p>
    </div>
  </div>
</section>'''

    def judge(self, steps):
        dims = [(plain(r[0]), plain(r[1])) for r in table_rows(self.read(CRITIQUE), "The scale")]
        dim_items = "".join(f'<li><span class="k">{i + 1:02d}</span><span class="v">{esc(name)} <span class="ask">{esc(q)}</span></span></li>'
                            for i, (name, q) in enumerate(dims))
        lead = ("The page is photographed at three widths and judged from the pictures. The weakest screen gets better or goes, twice at least. "
                "Scripts name what is broken and ask about habits. They give no marks.")
        return f'''<section class="phase judge" id="judge" data-n="03" aria-labelledby="judge-title">
  <div class="wrap">
    {self.phase_head("judge", "03", "Judge", steps, lead, '<a class="lit" href="docs/guides/quality.html">Quality</a>')}
    <h3 class="label">What is asked of the page as it is rendered</h3>
    <ol class="pairs dims">{dim_items}</ol>
  </div>
</section>'''

    def compare(self):
        """The same sentence twice: Claude alone, and Claude with the skill, as evals/side-by-side recorded it."""
        rows = []
        for b in self.results["briefs"]:
            figures = "".join(
                f'<figure><img src="assets/compare/{b["id"]}-{arm}.webp" width="1200" height="750" loading="lazy" decoding="async" alt="{esc(b["alt"][arm])}">'
                f"<figcaption>{label}</figcaption></figure>" for arm, label in (("alone", "Claude"), ("with", "Claude with Form &amp; Force")))
            rows.append(f'<li class="pair"><h3 class="pair-prompt">“{esc(b["prompt"])}”</h3><div class="pair-pictures">{figures}</div>'
                        f'<p class="pair-verdict">{esc(b["verdict"])}</p></li>')
        return f'''<section class="compare" id="compare" aria-labelledby="compare-title">
  <div class="wrap">
    <p class="eyebrow">Does it help</p>
    <h2 id="compare-title" class="statement">{esc(self.results["headline"])}</h2>
    <p class="why-note">{esc(self.results["how"])}</p>
    <p class="why-more"><a class="lit" href="docs/development/evaluation.html">How it was done, what it cost, and what it does not show</a></p>
    <ol class="pairs-shown">{"".join(rows)}</ol>
  </div>
</section>'''

    def install(self, install):
        lines = "".join(f'<span class="line"><span class="p">$ </span>{esc(c)}</span>' for c in install.split("\n"))
        rows = []
        for surface, state in table_rows(self.read(COMPAT), "Distribution surfaces"):
            first = re.split(r"(?<=[.:])\s", state, maxsplit=1)[0].rstrip(":")
            rows.append(f'<tr><th scope="row">{self.inline(surface, COMPAT)}</th><td>{self.inline(first, COMPAT)}</td></tr>')
        status = re.search(r"\*\*Pre-1\.0\.\*\*\s*(.+?)\s*Read \[Status\]", self.read(README), re.S)
        note = " ".join(status.group(1).replace(">", " ").split())
        return f'''<section class="install" id="install" aria-labelledby="install-title">
  <div class="wrap">
    <div class="install-main">
      <p class="eyebrow">Install</p>
      <h2 id="install-title" class="install-title">Two commands in Claude Code.</h2>
      <div class="command"><pre data-lang="shell" aria-label="Install commands"><code>{lines}</code></pre></div>
      <p class="install-more"><a class="lit" href="docs/installation.html">Other ways to install: claude.ai, the Skills API, a project skill</a></p>
      <p class="install-more"><a class="lit" href="docs/quick-start.html">Quick start</a> <a class="lit" href="docs/how-it-works.html">How it works</a></p>
    </div>
    <div class="status">
      <p class="eyebrow">Status · Version {esc(self.site.version)}</p>
      <p class="status-claim">Pre-1.0.</p>
      <p class="status-text">{esc(note)}</p>
      <div class="table"><table><caption class="visually-hidden">What has been verified, by distribution surface</caption><thead><tr><th scope="col">Surface</th><th scope="col">Verified</th></tr></thead><tbody>{"".join(rows)}</tbody></table></div>
      <p class="install-more"><a class="lit" href="docs/reference/compatibility.html">Compatibility</a></p>
    </div>
  </div>
</section>'''
