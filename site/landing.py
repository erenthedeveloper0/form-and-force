# SPDX-License-Identifier: MIT
"""The landing page at the site's root, built from the repository's own sources.

Nothing on it is written here that the repository does not already say. The
loop and the tools come from the skill's SKILL.md, the hand from deck.json, the
gates from references/floor.md, the dimensions and verdicts from
references/jury.md, the causes from docs/introduction.md, the status from the
README and docs/reference/compatibility.md. The documentation itself lives
under docs/. Standard library only.
"""
import html
import json
import random
import re

DECK = "skills/form-and-force/scripts/deck.json"
SKILL = "skills/form-and-force/SKILL.md"
JURY = "skills/form-and-force/references/jury.md"
FLOOR = "skills/form-and-force/references/floor.md"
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
        self.deck = json.loads(read(DECK))
        self.skill = read(SKILL)

    # ------------------------------------------------------------ the loop, as SKILL.md draws it

    def phases(self):
        """The three lines of SKILL.md's loop: deciding, building, judging. Each a list of steps."""
        m = re.search(r"```\n((?:start|read) → .+?)\n```", self.skill, re.S)
        lines = [ln.strip().lstrip("→").strip() for ln in m.group(1).split("\n")]
        return [[s.strip() for s in ln.split("→")] for ln in lines]

    def render(self, install):
        decide, build, judge = self.phases()
        return "\n".join([
            self.hero(),
            self.why(),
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
    <p class="hero-lead">Creative direction, interface design and motion engineering for coding agents.</p>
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
        lead = re.match(r"(Ask a capable agent for a website and you get competent, predictable work)[^.]*\.\s*(Ask it to be original and you get the most typical original thing\.)", problem)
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
    <h2 id="why-title" class="statement"><span class="muted">{esc(lead.group(1))}.</span> {esc(lead.group(2))}</h2>
    <p class="why-note">Instructions alone do not fix this. Each of the {NUMBERS[len(rows)]} causes gets a mechanism.</p>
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

    def decide(self, steps):
        d = self.deck
        rand = random.Random(f"form-and-force {self.site.version}")
        frames = self.deal("expressive", rand)
        regs = "".join(
            f'<li><button type="button" class="register" data-register="{r["id"]}" aria-pressed="{str(r["id"] == "expressive").lower()}">'
            f'{esc(r["name"])}</button></li>' for r in d["registers"])
        head = "".join(f'<th scope="col">Frame {"ABC"[i]}</th>' for i in range(3))

        def cell(name, family, text):
            return (f'<td><span class="card-family">{esc(family)}</span><span class="card-name">{esc(name)}</span>'
                    f'<span class="card-text">{esc(text)}</span></td>')
        lens = "".join(cell(l["name"], l["family"], l["ask"].replace("{variant}", v or "")) for l, v, _, _, _ in frames)
        struct = "".join(cell(s["name"], s["family"], s["principle"]) for _, _, s, _, _ in frames)
        narr = "".join(cell(n["name"], n["family"], n["principle"]) for _, _, _, n, _ in frames)
        media = "".join(cell(m["name"], "made in code", m["note"]) for _, _, _, _, m in frames)
        lead = ("One creative brief comes before any layout: an idea with the fact under it, one signature moment, and what the site never "
                "does. One Site of the Year says how good it has to be. To see directions first, have a hand dealt: each frame gets a lens, a "
                "structure, a narrative and a lead medium limited to material the project really has.")
        return f'''<section class="phase decide" id="decide" data-n="01" aria-labelledby="decide-title">
  <div class="wrap">
    {self.phase_head("decide", "01", "Decide", steps, lead, '<a class="lit" href="docs/guides/creative-direction.html">Creative direction</a> <a class="lit" href="docs/reference/deck.html">The deck</a>')}
    <div class="dealer">
      <div class="dealer-controls">
        <p class="label" id="register-label">Register</p>
        <ul class="registers" aria-labelledby="register-label">{regs}</ul>
        <button type="button" class="deal-button"><span class="deal-label">Deal a hand</span>{ARROW}</button>
      </div>
      <p class="deal-note" id="deal-note"><span class="deal-note-lead">This hand was dealt from <code>deck.json</code> when the site was built.</span> Dealing again uses the same deck and rules as <code class="deal-command">deal.mjs hand --register expressive --has none --no-history</code>, in your browser.</p>
      <p class="visually-hidden" id="deal-status" role="status"></p>
      <div class="hand" data-deck="assets/deck.json">
        <table aria-describedby="deal-note">
          <caption class="visually-hidden">A dealt hand: three frames, each with a lens, a structure, a narrative and a lead medium</caption>
          <thead><tr><td></td>{head}</tr></thead>
          <tbody>
            <tr data-part="lens"><th scope="row">Lens</th>{lens}</tr>
            <tr data-part="structure"><th scope="row">Structure</th>{struct}</tr>
            <tr data-part="narrative"><th scope="row">Narrative</th>{narr}</tr>
            <tr data-part="medium"><th scope="row">Lead medium</th>{media}</tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</section>'''

    def deal(self, register, rand):
        """One hand as deal.mjs deals it, without history and with --has none."""
        d = self.deck
        level = next(r for r in d["registers"] if r["id"] == register)["level"]

        def distinct(items, n):
            families = list(dict.fromkeys(x["family"] for x in items))
            rand.shuffle(families)
            return [rand.choice([x for x in items if x["family"] == f]) for f in families[:n]]

        lenses = distinct(d["lenses"], 3)
        structures = distinct([a for a in d["archetypes"] if level in a["registers"]], 3)
        made = [m for m in d["media"] if not m["needs"] and m["minRegister"] <= level]
        rand.shuffle(made)
        narratives = distinct([n for n in d["narratives"] if level in n["registers"]], 3)
        out = []
        for i in range(3):
            lens = lenses[i]
            variant = rand.choice(lens["variants"]) if lens.get("variants") else None
            out.append((lens, variant, structures[i % len(structures)], narratives[i % len(narratives)], made[i % len(made)]))
        return out

    def build(self, steps):
        rows = []
        for usage, purpose in table_rows(self.skill, "Scripts"):
            usage = plain(usage)
            names = re.findall(r"scripts/([a-z_]+\.mjs)", usage)
            # A row may hold several tools; one that begins with when they are used keeps that as its name.
            if len(names) == 1:
                name, args = names[0], usage.split(names[0], 1)[1].strip()
            elif usage.startswith("scripts/"):
                name, args = " · ".join(names), ""
            else:
                name, args = usage.split(":")[0], " ".join(names)
            rows.append(f'<li class="tool"><p class="tool-name"><code>{esc(name)}</code></p><p class="tool-args"><code>{esc(args)}</code></p>'
                        f'<p class="tool-what">{esc(plain(purpose))}</p></li>')
        lead = ("The kit is asked for every section, and a first page is put together from what fits, in the client's own type and colour. "
                "Then it is redesigned until nobody would name the kit, in the project's own stack, with real content, real routes and "
                "every state.")
        return f'''<section class="phase build" id="build" data-n="02" aria-labelledby="build-title">
  <div class="wrap">
    {self.phase_head("build", "02", "Build", steps, lead, '<a class="lit" href="docs/guides/design-language.html">Design language</a> <a class="lit" href="docs/guides/building.html">Building</a>')}
    <div class="tools">
      <p class="label">The tools · Run them. You do not need to read them. Each prints its usage with <code>--help</code>.</p>
      <ol class="tool-list">{"".join(rows)}</ol>
      <p class="tools-more"><a class="lit" href="docs/reference/tools.html">Every tool, its options and its output</a></p>
    </div>
  </div>
</section>'''

    def judge(self, steps):
        # G1 points at floor.md's own §3, so it links there.
        gates = [(plain(r[0]), self.inline(r[1].replace("§3", "[§3](floor.md#3-failures-fix-without-exception)"), FLOOR))
                 for r in table_rows(self.read(FLOOR), "2. Hard gates")]
        jury = self.read(JURY)
        dims = [f"{plain(r[0])} · {plain(r[1])}" for r in table_rows(jury, "6. Ten dimensions, out of 100")]
        verdicts = [(plain(r[0]), plain(r[1])) for r in table_rows(jury, "10. Verdicts and the loop")]
        gate_items = "".join(f'<li><span class="k">{esc(g)}</span><span class="v">{text}</span></li>' for g, text in gates)
        dim_items = "".join(f'<li><span class="k">{i + 1:02d}</span><span class="v">{esc(d)}</span></li>' for i, d in enumerate(dims))
        verdict_items = "".join(f'<li class="verdict"><p class="verdict-name">{esc(v)}</p><p class="verdict-when">{esc(w)}</p></li>'
                                for v, w in verdicts)
        lead = "Clearing the floor says nothing about whether the work is good. That is the next question."
        return f'''<section class="phase judge" id="judge" data-n="03" aria-labelledby="judge-title">
  <div class="wrap">
    {self.phase_head("judge", "03", "Judge", steps, lead, '<a class="lit" href="docs/guides/quality.html">Quality: the floor and the jury</a>')}
    <div class="verdicts-wrap">
      <p class="label">Four verdicts</p>
      <ol class="verdicts">{verdict_items}</ol>
    </div>
    <div class="ledger">
      <div><h3 class="label">The floor: ten hard gates, never traded</h3><ol class="pairs gates">{gate_items}</ol></div>
      <div><h3 class="label">The jury: ten dimensions, out of 100, marked from rendered evidence</h3><ol class="pairs dims">{dim_items}</ol></div>
    </div>
  </div>
</section>'''

    def install(self, install):
        lines = "".join(f'<span class="line"><span class="p">$ </span>{esc(c)}</span>' for c in install.split("\n"))
        rows = []
        for surface, state in table_rows(self.read(COMPAT), "Distribution surfaces"):
            first = re.split(r"(?<=[.:])\s", state, maxsplit=1)[0].rstrip(":")
            rows.append(f'<tr><th scope="row">{self.inline(surface, COMPAT)}</th><td>{self.inline(first, COMPAT)}</td></tr>')
        status = re.search(r"\*\*Pre-1\.0, and not yet measured\.\*\*\s*(.+?)\s*Read \[Status\]", self.read(README), re.S)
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
      <p class="status-claim">Pre-1.0, and not yet measured.</p>
      <p class="status-text">{esc(note)}</p>
      <div class="table"><table><caption class="visually-hidden">What has been verified, by distribution surface</caption><thead><tr><th scope="col">Surface</th><th scope="col">Verified</th></tr></thead><tbody>{"".join(rows)}</tbody></table></div>
      <p class="install-more"><a class="lit" href="docs/reference/compatibility.html">Compatibility</a></p>
    </div>
  </div>
</section>'''
