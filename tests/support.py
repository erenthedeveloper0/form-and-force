# SPDX-License-Identifier: MIT
"""Shared helpers for the test suite. Standard library only; no network."""
import json
import os
import shutil
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOLING = os.path.join(ROOT, "tooling")
sys.path.insert(0, TOOLING)

import validate_repository  # noqa: E402

NODE = shutil.which("node")
BASH = shutil.which("bash")
GIT = shutil.which("git")


def require(tool, name):
    """Skip when a tool is missing, unless CI demands it with FF_REQUIRE_NODE=1."""
    if tool:
        return lambda f: f
    if name == "node" and os.environ.get("FF_REQUIRE_NODE") == "1":
        raise RuntimeError("FF_REQUIRE_NODE=1 but node is not installed")
    return unittest.skip(f"{name} not installed")


def playwright_dir():
    """The directory in FF_PLAYWRIGHT_DIR if Playwright resolves from it, else None.

    The rendered tools never install anything, and neither do the tests: without
    a usable install the browser tests are skipped and say so.
    """
    base = os.environ.get("FF_PLAYWRIGHT_DIR")
    if not (NODE and base and os.path.isdir(base)):
        return None
    probe = ("const r = require('node:module').createRequire(require('node:path').join(process.argv[1], 'noop.js'));"
             "for (const n of ['playwright', '@playwright/test', 'playwright-core']) { try { r.resolve(n); process.exit(0); } catch {} }"
             "process.exit(1);")
    return os.path.abspath(base) if subprocess.run([NODE, "-e", probe, base], capture_output=True).returncode == 0 else None


def copy_repo(dst):
    """Copy the publication set into dst so tests can break it safely."""
    files, _ = validate_repository.publication_files(ROOT)
    for rel in files:
        target = os.path.join(dst, rel)
        os.makedirs(os.path.dirname(target), exist_ok=True)
        shutil.copy2(os.path.join(ROOT, rel), target)
    return dst


def write(root, rel, text, mode="w"):
    path = os.path.join(root, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, mode, encoding="utf-8", newline="") as fh:
        fh.write(text)
    return path


def read(root, rel):
    with open(os.path.join(root, rel), encoding="utf-8") as fh:
        return fh.read()


def errors(root, check_name=None):
    """ERROR findings as strings, optionally from one named check."""
    _, _, results = validate_repository.run_checks(root, only=check_name)
    assert results, f"no check is named {check_name!r}"
    return [str(f) for _, findings in results for f in findings if f.level == "ERROR"]


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


SKILL = Path(ROOT, "skills", "form-and-force")
SCRIPTS = SKILL / "scripts"
KIT = SKILL / "assets" / "kit"
PAGES = Path(ROOT, "tests", "fixtures", "pages")
PW = playwright_dir()
needs_browser = unittest.skipUnless(PW, "set FF_PLAYWRIGHT_DIR to a Playwright install to run the rendered tests")


def load(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def node(script, *args, cwd=None, env=None, stdin=None):
    """Run one of the skill's scripts."""
    return run([NODE, str(SCRIPTS / script), *map(str, args)], cwd=cwd, env={**os.environ, **(env or {})}, input=stdin)


def module(code, *args, env=None, cwd=None):
    """Run a few lines against the modules themselves; the last expression printed is JSON."""
    out = run([NODE, "--input-type=module", "-e", code.replace("@/", SCRIPTS.as_uri() + "/"), *map(str, args)], env={**os.environ, **(env or {})}, cwd=cwd)
    assert out.returncode == 0, out.stderr
    return json.loads(out.stdout)
