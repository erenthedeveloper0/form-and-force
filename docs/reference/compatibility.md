# Compatibility

What Form & Force runs on, and exactly what has been verified in each environment. "Not tested" means not tested; nothing on this page is inferred.

## Distribution surfaces

| Surface | Status |
|---|---|
| **Claude Code plugin, from GitHub** | Installing was verified with Claude Code 2.1.322 at 0.2.1 (2026-11-12). Not repeated since |
| **Claude Code plugin, from a local clone** | Verified at 0.6.0 with Claude Code 2.1.357 (2026-12-25): the skill was loaded from a folder with `--plugin-dir` in live sessions, by its hook, and built the pages of the [comparison](../development/evaluation.md). At 0.6.1 the same version loads the plugin with `--plugin-dir` and accepts its manifest; no session was run with it |
| **Personal or project skill** (a copy of `skills/form-and-force`) | Structure validated by this repository's checks. Loading in a session not tested |
| **claude.ai upload or the Skills API** (the ZIP) | The ZIP is built and verified by this repository's tooling, and is byte-for-byte reproducible. The reference validator `agentskills validate` (skills-ref 0.1.1) was run on 0.1.0 and not repeated. Upload not tested |
| **Other agents that read Agent Skills** | Not tested. The frontmatter uses only portable fields, and the instructions assume a filesystem and a shell |

## Runtimes

| Need | Version | For |
|---|---|---|
| Node | 18 or newer | Every tool. CI runs the tests on Node 24, set by `actions/setup-node` |
| Playwright with a Chromium-family browser | Any recent version | The tools that open a page: `look`, `library look`, `compare`, `audit_page`, `motion_strip`, `interaction_check`, `contact_sheet`, `kit check`, and page-size pictures in `assets`. An installed Chrome, Edge, Chromium or Brave is used when Playwright's own is not there. On 2026-12-25 the browser tests ran with playwright-core driving the browser of the maintainer's machine |
| Python | 3.11 or newer | This repository's checks, packaging and documentation site. Not needed to use the skill |
| Claude Code | Recent versions | The plugin. `claude plugin install --marketplace` needs 2.1.292 or later |

## Operating systems

The tools use only Node's built-ins and resolve paths with Node's `path` module. They are developed on macOS, and CI runs the full free test suite on Ubuntu. Windows is not tested; the installation guide gives PowerShell commands, and Python commands use `py` on Windows.

## Known limits

- **Heavy WebGL in headless Chromium** can stall at its loader. Check such builds in a headed browser or on a device.
- **The motion strip** slows CSS, the Web Animations API and JavaScript clocks, but not video or network time.
- **LCP and CLS** come from one lab run, unthrottled. They are not field data.
- **Contrast** is computed for text on a plain ground. Over pictures, film and canvas `look` leaves it to the eye, and `audit_page` samples the pixels, which can be wrong on a picture that changes.
- **Native mobile apps** are out of scope.
