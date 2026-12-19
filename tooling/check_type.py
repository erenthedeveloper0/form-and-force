#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""On-demand check that every typeface in the skill's type.json is still served.

start.mjs deals typefaces from skills/form-and-force/scripts/type.json and links
them from Google Fonts or Fontshare. A face that a service has dropped or
renamed would give a dealt frame a fallback face without anyone noticing. This
requests each face's stylesheet, with the exact axes start.mjs links, and
reports the ones that do not return a stylesheet with an @font-face rule.

Not part of default CI: it needs the network, and a service can rate-limit or
block an automated client for a while, so a failure is a prompt to look, not
proof that a face is gone. Requests run one at a time with a pause between them.

Usage:
  python3 tooling/check_type.py [--timeout 15] [--delay 0.4] [--only NAME[,NAME]]
Exit 0 when every face is served, 1 when one is not, 2 on bad input.
"""
import argparse
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TYPE = ROOT / "skills" / "form-and-force" / "scripts" / "type.json"
USER_AGENT = "Mozilla/5.0 (form-and-force type check)"  # Google Fonts serves woff2 rules only to a browser-like agent


def url_for(name, face):
    """The stylesheet start.mjs links for this face (the same query, one face at a time)."""
    if face.get("src") == "google":
        family = name.replace(" ", "+") + (":" + face["axes"] if face.get("axes") else "")
        return f"https://fonts.googleapis.com/css2?family={family}&display=swap"
    if face.get("src") == "fontshare":
        return f"https://api.fontshare.com/v2/css?f[]={face['slug']}@{face['axes']}&display=swap"
    return None


def check(url, timeout):
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as res:
            body = res.read(200_000).decode("utf-8", "replace")
            return ("OK", "") if "@font-face" in body else ("EMPTY", "no @font-face rule in the stylesheet")
    except urllib.error.HTTPError as e:
        return ("HTTP", f"{e.code} {e.reason}")
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        return ("ERROR", str(getattr(e, "reason", e)))


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--timeout", type=float, default=15)
    ap.add_argument("--delay", type=float, default=0.4)
    ap.add_argument("--only", default="", help="comma-separated face names")
    a = ap.parse_args(argv)
    faces = json.loads(TYPE.read_text(encoding="utf-8"))["faces"]
    names = [n.strip() for n in a.only.split(",") if n.strip()] or list(faces)
    unknown = [n for n in names if n not in faces]
    if unknown:
        print(f"check_type: not in type.json: {', '.join(unknown)}", file=sys.stderr)
        return 2
    bad = []
    for i, name in enumerate(names):
        url = url_for(name, faces[name])
        if not url:
            bad.append((name, "SOURCE", f"unknown src {faces[name].get('src')!r}"))
            continue
        status, why = check(url, a.timeout)
        print(f"{status:6} {name}" + (f"  ({why})" if why else ""))
        if status != "OK":
            bad.append((name, status, why))
        if i < len(names) - 1:
            time.sleep(a.delay)
    print(f"\n{len(names) - len(bad)}/{len(names)} faces served.")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
