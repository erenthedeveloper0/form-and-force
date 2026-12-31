# SPDX-License-Identifier: MIT
"""The landing page at the site's root, built from the repository's own sources.

Nothing on it is written here that the repository does not already say. The
steps come from the skill's SKILL.md, the causes and their answers from
docs/introduction.md, the comparison from evals/side-by-side/results.json, the
tools from docs/reference/tools.md, the parts on the bench from the kit's
catalogue, the status from the README. There is no picture on it: its images
are drawn in the browser by site/theme/field.js and by the kit's own parts.
Standard library only.
"""
import html
import json
import re

import form
import live

SKILL = "skills/form-and-force/SKILL.md"
RESULTS = "evals/side-by-side/results.json"
TOOLS = "docs/reference/tools.md"
INTRO = "docs/introduction.md"
README = "README.md"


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
        self.results = json.loads(read(RESULTS))

    def phases(self):
        """SKILL.md's numbered steps in three groups: deciding, building, judging."""
        steps = [t.rstrip(".") for t in re.findall(r"^\*\*\d+\. (.+?)\*\*", self.skill, re.M)]
        if len(steps) != 8:
            raise ValueError(f"SKILL.md has {len(steps)} numbered steps, the landing page shows 8")
        return steps[:3], steps[3:6], steps[6:]

    def render(self, install):
        return "\n".join([self.hero(), self.why(), self.method(), self.workshop(), self.proof(), self.install(install)])

    # ------------------------------------------------------------ the screens, in order

    def hero(self):
        """Straight lines; a force crosses them, and the name is what it leaves. Scrolled, one line becomes the next ground."""
        return '''<section class="hero" aria-labelledby="hero-title">
  <div class="hero-hold ground-lavender">
    <canvas class="hero-field" aria-hidden="true"></canvas>
    <h1 id="hero-title" class="hero-name"><span>Form &amp;</span> <span>Force</span></h1>
    <div class="hero-foot">
      <p class="hero-lead">Websites people remember, from one sentence. Eyes, materials and a few hard parts for Claude, and the design left to it.</p>
      <p class="hero-actions"><a class="act" href="#install">Install</a> <a class="act is-quiet" href="docs/index.html">Read the documentation</a></p>
    </div>
  </div>
</section>'''

    def why(self):
        """Five complaints as one paragraph. Pressing one parts the lines, and what answers it stands in the gap."""
        intro = self.read(INTRO)
        lead = re.match(r"(Ask a capable agent for a website and you often get) (good ideas drawn in flat colour\.)", section_text(intro, "The problem"))
        what = {plain(r[0]): r[1] for r in table_rows(intro, "The problem")}
        items = []
        for i, (cause, answer) in enumerate(table_rows(intro, "What Form & Force does about it")):
            name = plain(cause)
            items.append(f'<li><h3><button type="button" aria-expanded="false" aria-controls="cause-{i}">{esc(name)}.</button></h3>'
                         f'<div class="cause" id="cause-{i}"><p class="cause-what">{self.inline(what.get(name, ""), INTRO)}.</p>'
                         f'<p class="cause-answer">{self.inline(answer, INTRO)}.</p></div></li>')
        return f'''<section class="why ground-ink" id="why" aria-labelledby="why-title">
  <h2 id="why-title" class="why-title">{esc(lead.group(1))} <em>{esc(lead.group(2))}</em></h2>
  <div class="causes"><ul>{"".join(items)}</ul></div>
  <p class="why-more"><a href="docs/introduction.html">What it is, and what it is not</a></p>
</section>'''

    def method(self):
        """Three words share the height of the screen, and the scroll passes it on: the one being said stands tall."""
        said = (
            ("Decide", "Three sites are imagined that differ in what one would see, and one is chosen: the one no competitor could use and that can be "
                       "made to look right. Then the best are looked at, a few screens and not a hundred.", (("Direction", "direction"), ("References", "references"))),
            ("Build", "There is something to look at before there is a layout. The first screen and the hardest moment are built first. A small kit holds "
                      "what takes an afternoon to get right, for when it is better than what one would write.", (("Building", "building"), ("Motion", "motion"))),
            ("Judge", "The page is photographed at three widths and judged from the pictures. The weakest screen gets better or goes, twice at least. "
                      "Scripts name what is broken and ask about habits. They give no marks.", (("Quality", "quality"), ("Reviewing", "reviewing"))))
        words = "".join(f'<h3 class="tall-word" id="{w.lower()}" style="{form.fit_style(w.upper(), nominal=30, largest=60)}"><span>{w}</span></h3>' for w, _, _ in said)
        texts = "".join(f'<div class="tall-text" aria-labelledby="{w.lower()}" role="group"><ol>{"".join(f"<li>{esc(s)}</li>" for s in steps)}</ol><p>{esc(text)}</p>'
                        f'<p class="tall-more">{" ".join(f"""<a href="docs/guides/{u}.html">{t}</a>""" for t, u in links)}</p></div>'
                        for (w, text, links), steps in zip(said, self.phases()))
        return f'''<section class="method ground-force" id="method" data-ff="waterline" data-ff-opts='{{"reach":70,"slack":0.55}}' aria-labelledby="method-title">
  <h2 id="method-title" class="visually-hidden">How it works</h2>
  <div class="tall"><div class="tall-words">{words}</div><div class="tall-texts">{texts}</div></div>
</section>'''

    def workshop(self):
        """The bench: parts of the kit, running, one at a time."""
        kit = [e for e in json.loads(self.read(live.CATALOG))["entries"] if e["kind"] != "idea"]   # an experiment is not a part that is ready
        tools = []
        for name, *_ in table_rows(self.read(TOOLS), "Tools"):
            tool = plain(re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", name))
            if tool != "activate":   # the hook's own script: nobody runs it
                tools.append(f"<li><code>{esc(tool)}.mjs</code></li>")
        heading = (f'<h2 id="workshop-title" class="workshop-title">Real parts, running</h2><p class="workshop-lead">Seven of the {len(kit)} things in the kit that are ready, '
                   'as they ship. Nothing here is a picture of an effect.</p>')
        return f'''<section class="workshop" id="workshop" aria-labelledby="workshop-title">
  {live.bench(self.read, "", self.site.kit, self.site.kit_source, heading)}
  <div class="tools"><p>The kit is one of {len(tools)} tools, and all of them are optional.</p><ul>{"".join(tools)}</ul><p><a href="docs/reference/tools.html">What each one is for</a></p></div>
</section>'''

    def proof(self):
        """The same sentence twice, as evals/side-by-side recorded it. The pictures are evidence and stay with the method, on the evaluation page."""
        rows = "".join(f'<li><p class="proof-prompt">“{esc(b["prompt"])}”</p><p class="proof-verdict">{esc(b["verdict"])}</p></li>' for b in self.results["briefs"])
        return f'''<section class="proof ground-lavender" id="proof" data-ff="waterline" data-ff-opts='{{"reach":70,"slack":0.55}}' aria-labelledby="proof-title">
  <h2 id="proof-title" class="proof-title">{esc(self.results["headline"])}</h2>
  <p class="proof-how">{esc(self.results["how"])}</p>
  <ol class="proof-list">{rows}</ol>
  <p class="proof-more"><a href="docs/development/evaluation.html">See both pages of each pair, what it cost, and what it does not show</a></p>
</section>'''

    def install(self, install):
        lines = "".join(f'<span class="line"><span class="p">$ </span>{esc(c)}</span>' for c in install.split("\n"))
        status = re.search(r"\*\*Pre-1\.0\.\*\*\s*(.+?)\s*Read \[Status\]", self.read(README), re.S)
        note = " ".join(status.group(1).replace(">", " ").split())
        return f'''<section class="install" id="install" aria-labelledby="install-title">
  <h2 id="install-title" class="install-title">Two commands in Claude Code</h2>
  <div class="command"><pre data-lang="commands" aria-label="Install commands"><code>{lines}</code></pre></div>
  <div class="install-foot">
    <p>Then ask for a website in one sentence. <a href="docs/quick-start.html">Quick start</a></p>
    <p>For claude.ai, the Skills API or a single project there are <a href="docs/installation.html">other ways to install</a>.</p>
    <p>It is version {esc(self.site.version)}, before 1.0. {esc(note)} <a href="docs/reference/compatibility.html">What has been verified</a></p>
  </div>
</section>'''
