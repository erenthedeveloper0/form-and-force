# SPDX-License-Identifier: MIT
"""The landing page at the site's root: one sentence, and the seven sites it turns the page into.

The name is ten doors. Behind it stand seven finished sites for invented
businesses (site/worlds.py builds them from site/worlds/), and after the last
curtain comes what is behind the stage. That part says nothing the repository
does not say: the causes and their answers come from docs/introduction.md, the
steps from the skill's SKILL.md, the kit from its catalogue, the comparison from
evals/side-by-side/results.json, the tools from docs/reference/tools.md, the
folders from site/nav.json, the status from the README.
Standard library only.
"""
import html
import json
import re

import live
from worlds import WORLDS

SKILL = "skills/form-and-force/SKILL.md"
RESULTS = "evals/side-by-side/results.json"
TOOLS = "docs/reference/tools.md"
INTRO = "docs/introduction.md"
README = "README.md"
STRIPS = "site/pictures/strips.json"
# The letters of the name: what each one opens, whose it is, what stands under it, its picture and where in the picture it looks.
DOORS = ((("F", "#ferry", "ferry", "A night ferry", "deck.webp", "72% 34%"), ("O", "#bakery", "bakery", "A bakery", "baguettes.webp", "60% 50%"), ("R", "#potter", "potter", "A potter", "rust.webp", "50% 40%"),
          ("M", "#museum", "museum", "A museum of lost things", "wound.webp", "50% 50%"), ("&", "docs/index.html", "", "The manual", "sample-leaf.webp", "40% 50%")),
         (("F", "#swim", "swim", "A cold swim", "frozen.webp", "60% 60%"), ("O", "#architect", "architect", "An architect", "sample-oculus.webp", "50% 30%"), ("R", "#picture", "picture", "A picture house", "sample-smoke.webp", "50% 50%"),
          ("C", "docs/reference/kit.html", "", "All 112 parts", "sample-metal.webp", "50% 50%"), ("E", "#install", "", "Install", "sample-ember.webp", "60% 60%")))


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

    def steps(self):
        """SKILL.md's eight numbered steps, as it names them."""
        steps = [t.rstrip(".") for t in re.findall(r"^\*\*\d+\. (.+?)\*\*", self.skill, re.M)]
        if len(steps) != 8:
            raise ValueError(f"SKILL.md has {len(steps)} numbered steps, the landing page names them from 8")
        return steps

    def render(self, install):
        kit_page = "docs/reference/kit.html"
        return "\n".join([self.hero(), self.site.worlds.render(kit_page), self.what(), self.why(), self.made(), self.box(), self.proof(), self.folders(), self.install(install), self.credits()])

    # ------------------------------------------------------------ the screens, in order

    def opening(self):
        """What is there while the page gets ready: the sentence, trying its seven endings as their typefaces arrive."""
        tries = "".join(f'<span data-face="{slug}">{esc(ending)}</span>' for slug, ending, *_ in WORLDS)
        return ('<div data-ff="opening" data-ff-opts=\'{"leave":"blades","count":5,"least":2.2,"most":5}\' hidden><p class="open-say"><span>Make me a website for</span> '
                f'<b data-ff="site-endings">{tries}</b></p></div>')

    def hero(self):
        """Ten letters, ten doors: seven finished sites, the documentation, the kit and the way in."""
        rows = []
        for row in DOORS:
            doors = []
            for letter, href, face, say, picture, at in row:
                whose = f' data-face="{face}"' if face else ""
                doors.append(f'<a class="door" href="{href}"{whose} style="--at:{at}"><b aria-hidden="true" style="background-image:url(assets/pictures/{picture})">{esc(letter)}</b>'
                             f'<span>{esc(say)}</span><img src="assets/pictures/{picture}" alt="" loading="lazy"></a>')
            rows.append(f'<div class="door-row">{"".join(doors)}</div>')
        return f'''<section class="hero" id="top" data-from="name-as-doors" aria-labelledby="hero-title">
  <h1 id="hero-title" class="visually-hidden">Form &amp; Force</h1>
  <div class="hero-say"><p>Websites people remember, from one sentence. A plugin for Claude Code, and seven sites built with it inside these letters.</p>
    <p class="hero-actions"><a class="act" href="#install">Install</a> <a class="act is-quiet" href="docs/index.html">Read the documentation</a></p></div>
  <nav class="doors" aria-label="Seven sites, and three ways in">{"".join(rows)}</nav>
</section>'''

    def end(self):
        """The bar at the foot is this screen, seen through a small window. Opened, it is the menu; at the end, it is the end."""
        bands = "".join(f'<li class="band"><a href="#{slug}" data-face="{slug}"><b>{esc(ending)}</b><span class="visually-hidden">, {esc(name)}</span></a></li>' for slug, ending, name, _ in WORLDS)
        sections = "".join(f'<li><a href="{pages[0]["url"]}">{esc(s["title"])}</a></li>' for s, pages in self.site.sections)
        return f'''<footer class="end" id="end" data-ff="bar-to-end" data-ff-opts=\'{{"wide":0.62,"high":62,"low":16,"round":0,"shade":0.55}}\'>
  <div class="end-panel">
    <ul class="end-bands" data-ff-end aria-label="Seven sites from one sentence">{bands}</ul>
    <form class="end-say">
      <a class="end-mark" data-ff-bar="start" href="#top" aria-label="Form &amp; Force, back to the top">{{{{mark}}}}</a>
      <label data-ff-bar="start" for="your-word">Make me a website for</label>
      <input data-ff-bar="start" id="your-word" type="text" value="whoever you are" maxlength="42" autocomplete="off" spellcheck="false">
      <button type="submit" class="end-copy" data-ff-end>Copy the sentence</button>
      <button type="button" class="end-open" data-ff-bar="end" data-ff-open="Close">Menu</button>
    </form>
    <div class="end-foot" data-ff-end>
      <ul aria-label="Documentation"><li><a href="docs/index.html">Documentation</a></li>{sections}</ul>
      <ul aria-label="The project"><li><a href="#install">Install</a></li><li><button type="button" class="search-open">Search</button></li><li><a href="{{{{repository}}}}" rel="noopener">GitHub</a></li><li><a href="{{{{changelog}}}}">Version {{{{version}}}}</a></li><li><a href="#credits">Photographs</a></li></ul>
      <p>MIT License. No telemetry: what you type stays in this window.</p>
    </div>
  </div>
</footer>'''

    # ------------------------------------------------------------ behind the stage

    def what(self):
        """What all of it is, in two lines: the camera goes at the l, and the l is the ground of the next one."""
        return '''<section class="what" id="what" data-ff="letter-flood" data-ff-opts=\'{"width":0.92,"length":1.3}\'>
  <h2 class="what-line" data-ff-line>One p<span data-ff-letter>l</span>ugin</h2>
  <div class="what-flood" data-ff-flood><p>It sits in Claude Code and waits for a sentence</p></div>
</section>'''

    def why(self):
        """Five complaints as one paragraph. Pressing one parts the lines, and what answers it stands in the gap."""
        intro = self.read(INTRO)
        lead = re.match(r"(Ask a capable agent for a website and you often get) (good ideas drawn in flat colour)\.", section_text(intro, "The problem"))
        what = {plain(r[0]): r[1] for r in table_rows(intro, "The problem")}
        items = []
        for i, (cause, answer) in enumerate(table_rows(intro, "What Form & Force does about it")):
            name = plain(cause)
            items.append(f'<li><h3><button type="button" aria-expanded="false" aria-controls="cause-{i}">{esc(name)}.</button></h3>'
                         f'<div class="cause" id="cause-{i}"><p class="cause-what">{self.inline(what.get(name, ""), INTRO)}.</p>'
                         f'<p class="cause-answer">{self.inline(answer, INTRO)}.</p></div></li>')
        return f'''<section class="why" id="why" aria-labelledby="why-title">
  <h2 id="why-title" class="why-title">{esc(lead.group(1))} {esc(lead.group(2))}. Five reasons, and what it does about each. Press one.</h2>
  <div class="causes" data-ff="part-lines" data-ff-opts=\'{{"open":0,"join":""}}\'><ul>{"".join(items)}</ul></div>
</section>'''

    def made(self):
        """How one of the seven came about: the page as it stood in the first round, its faults, and the page as it stands."""
        steps = self.steps()
        scenes = (
            ("is-full", "sample-rock.webp", "Dark water round a rock", 1, "A cold swimming club. What is the verb?", "One goes in. Slowly, and from the bottom up. So that is what the page does."),
            ("is-right", "frozen.webp", "Ice on a swimming pool", 3, "Something to look at, before any layout", "A frozen pool, photographed from above and free to use. The name will lie on it."),
            ("is-left", "made-first.webp", "The name BRRR in glass on the ice, cut off at both sides", 5, "The loudest part first", "Letters of ice. And the first photograph of them: it does not fit."),
            ("is-right", "made-fault.webp", "Under water the words have vanished, blue on blue", 6, "It opens its own pictures", "Here the water has eaten the words. Nobody finds that by reading code."),
            ("is-full", "made-after.webp", "The name BRRR in glass, in two rows, filling the screen", 6, "And goes round again", "Two rows, as large as the screen. That was the third round."))
        out = "".join(f'<div class="scene {seat}" data-ff-scene><figure data-ff-seat><img src="assets/pictures/{picture}" alt="{esc(alt)}" width="1200" height="750" loading="lazy"></figure>'
                      f'<div class="scene-say" data-ff-words><p class="scene-step">{esc(steps[step])}</p><h3>{esc(title)}</h3><p>{esc(text)}</p></div></div>' for seat, picture, alt, step, title, text in scenes)
        return f'''<section class="made" id="made" aria-labelledby="made-title"><h2 id="made-title" class="visually-hidden">How BRRR was made</h2>
  <div data-ff="staged-subject" data-ff-opts=\'{{"hold":0.55,"cut":0.7}}\' aria-label="Five moments from the making of one site">{out}</div>
</section>'''

    def box(self):
        """Everything in the kit as strips of film on a light table, with a loupe; and the tools beside it."""
        kit = {e["id"]: e for e in json.loads(self.read(live.CATALOG))["entries"]}
        strips, shown = [], 0
        for n, ids in enumerate(json.loads(self.read(STRIPS))):
            cells = "".join(f'<li data-n="{i}" data-say="{esc(kit[i]["does"])}"><i role="img" aria-label="{esc(kit[i]["name"])}" style="--k:{k};background-image:url(assets/pictures/strip-{n + 1}.webp)"></i></li>' for k, i in enumerate(ids))
            strips.append(f'<ul class="lt-strip" style="--of:{len(ids)};--way:{n % 2};--r:{(-0.5, 0.35, -0.2, 0.5, -0.35)[n % 5]}deg">{cells}</ul>')
            shown += len(ids)
        if shown != len(kit):
            raise ValueError(f"{STRIPS} shows {shown} things, the kit has {len(kit)}: site/pictures/README.md says how the strips are made")
        tools = []
        for name, *_ in table_rows(self.read(TOOLS), "Tools"):
            tool = plain(re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", name))
            if tool != "activate":   # the hook's own script: nobody runs it
                tools.append(f"<li><code>{esc(tool)}.mjs</code></li>")
        ideas = sum(e["kind"] == "idea" for e in kit.values())
        self.site.worlds.css.append(self.site.worlds.layout("light-table"))        # the kit's own table, under this page's
        return f'''<section class="box" id="box" aria-labelledby="box-title"><div data-ff-section="light-table">
  <div class="lt-table">{"".join(strips)}</div>
  <div class="lt-foot"><h2 id="box-title">{len(kit)} things in the box</h2><p class="lt-say"><b>One kit.</b> <span>{len(kit) - ideas} are ready to take, {ideas} are experiments to think from. Move the loupe.</span> <a href="docs/reference/kit.html">All of them, running</a></p></div>
</div></section>
<section class="tools" aria-labelledby="tools-title"><h2 id="tools-title">And {len(tools)} tools, all optional</h2><ul>{"".join(tools)}</ul><p><a href="docs/reference/tools.html">What each one is for</a></p></section>'''

    def proof(self):
        """The same sentence twice, as evals/side-by-side recorded it: first without the plugin, then, in front of the reader, with it."""
        rows, ways = [], ("melt", "blades", "ripple")
        for b, way in zip(self.results["briefs"], ways):
            one = b["id"]
            pictures = "".join(f'<img src="assets/pictures/{one}-{k}.webp" alt="{esc(b["alt"][k])}" width="1200" height="750" loading="lazy">' for k in ("alone", "with"))
            rows.append(f'<li class="pair"><figure id="pair-{one}" data-ff="image-dissolve" data-ff-opts=\'{{"way":"{way}"}}\'>{pictures}</figure>'
                        f'<div class="pair-say"><h3>“{esc(b["prompt"])}”</h3><p>{esc(b["verdict"])}</p>'
                        f'<p class="pair-show"><button type="button" data-ff-show="0" data-ff-for="pair-{one}">Without it</button> <button type="button" data-ff-show="1" data-ff-for="pair-{one}">With it</button></p></div></li>')
        return f'''<section class="proof" id="proof" aria-labelledby="proof-title">
  <h2 id="proof-title" class="proof-title">{esc(self.results["headline"])}</h2>
  <p class="proof-how">{esc(self.results["how"])} Measured with version {esc(self.results["version"])}.</p>
  <ol class="pairs">{"".join(rows)}</ol>
  <p class="proof-more"><a href="docs/development/evaluation.html">What it cost, and what it does not show</a></p>
</section>'''

    def folders(self):
        """The documentation as a drawer of folders: one is taken out, turns, and is the list of its pages."""
        colours = (("#ffb14a", "#081029"), ("#ffc93c", "#5b0f1b"), ("#b04a2b", "#ffe9d6"), ("#0d3b2e", "#f6e9d2"), ("#c9eef2", "#0b22c9"), ("#e8e4da", "#17150f"), ("#ff3a55", "#0b090a"), ("#b7a9e6", "#07060a"))
        tabs, files = [], []
        for (section, pages), (ground, ink) in zip(self.site.sections, colours):
            one = "folder-" + re.sub(r"[^a-z]+", "-", section["title"].lower()).strip("-")
            links = "".join(f'<li><a href="{p["url"]}">{esc(p["title"])}</a></li>' for p in pages)
            tabs.append(f'<li data-ff-folder style="--c:{ground};--k:{ink}"><a href="#{one}">{esc(section["title"])}</a><p>{esc(section["say"])}</p><span>{len(pages)} pages</span></li>')
            files.append(f'<article id="{one}"><h3 data-ff-name>{esc(section["title"])}</h3><div data-ff-paper><ul class="folder-pages{" is-many" if len(pages) > 9 else ""}">{links}</ul></div></article>')
        return f'''<section class="folders" id="folders" data-ff="drawer" aria-labelledby="folders-title"><header data-ff-head><h2 id="folders-title">Read the rest</h2></header>
  <ol>{"".join(tabs)}</ol>{"".join(files)}</section>'''

    def install(self, install):
        lines = "".join(f'<span class="line"><span class="p">$ </span>{esc(c)}</span>' for c in install.split("\n"))
        status = re.search(r"\*\*Pre-1\.0\.\*\*\s*(.+?)\s*Read \[Status\]", self.read(README), re.S)
        note = " ".join(status.group(1).replace(">", " ").split())
        return f'''<section class="install" id="install" aria-labelledby="install-title">
  <h2 id="install-title" class="install-title">Two lines in Claude Code</h2>
  <div class="command"><pre data-lang="commands" aria-label="Install commands"><code>{lines}</code></pre></div>
  <div class="install-foot">
    <p>Then ask for a website in one sentence. <a href="docs/quick-start.html">Quick start</a></p>
    <p>For claude.ai, the Skills API or a single project there are <a href="docs/installation.html">other ways to install</a>.</p>
    <p>It is version {esc(self.site.version)}, before 1.0. {esc(note)} <a href="docs/reference/compatibility.html">What has been verified</a></p>
  </div>
</section>'''

    def credits(self):
        """Whose pictures the page shows. render() has listed them by then."""
        return f'''<section class="credits" id="credits" aria-labelledby="credits-title"><h2 id="credits-title">The pictures</h2>
  <p>The seven businesses, their people and their prices are invented. The photographs are real, free to use, and by these people.</p>
  <ul>{{{{credits}}}}</ul></section>'''
