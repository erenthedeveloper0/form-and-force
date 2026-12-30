#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Build the same one-line briefs with and without the plugin, and judge the pages blind.

  python3 tooling/side_by_side.py list
  python3 tooling/side_by_side.py build --arm vanilla --brief ai --confirm-paid --ceiling 15
  python3 tooling/side_by_side.py build --arm plugin  --brief ai --confirm-paid --ceiling 15
  python3 tooling/side_by_side.py shoot              # free: renders what was built, at three widths
  python3 tooling/side_by_side.py judge --brief ai --confirm-paid --ceiling 15
  python3 tooling/side_by_side.py report             # free: what was built, judged and spent

`build` and `judge` start real Claude sessions, which cost money. They refuse to run without
--confirm-paid and --ceiling, the most that may be spent in this results folder in total. A session's
limit is reserved in spend.jsonl before it starts, so one that is killed, or two at once, cannot spend
past the ceiling unseen.

Both arms get the same words, model, tools and budget, in an empty folder, without the user's
settings, MCP servers or installed plugins. The only difference is --plugin-dir. A judge sees two
pages as A and B, in an order drawn at random, and is never told that a plugin exists. It judges each
pair twice, the second time with the pages exchanged: a preference that turns with the order is a draw.
"""
import argparse
import json
import os
import random
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BRIEFS = json.loads((ROOT / "evals/side-by-side/briefs.json").read_text(encoding="utf-8"))
DEFAULT_OUT = ROOT / "evals/results/side-by-side"
CRITERIA = ["concept", "art_direction", "identity", "composition", "typography", "colour", "imagery",
            "architecture", "interaction", "finish", "coherence"]


def ledger(out):
    """Every session once. Its limit is reserved before it starts; what it really cost replaces that when it ends."""
    f = out / "spend.jsonl"
    rows = {}
    for x in f.read_text().splitlines() if f.exists() else []:
        r = json.loads(x)
        rows[r["id"]] = r
    return list(rows.values())


def spent(out):
    return sum(r["usd"] for r in ledger(out))


def book(out, row):
    out.mkdir(parents=True, exist_ok=True)
    with (out / "spend.jsonl").open("a") as f:
        f.write(json.dumps(row) + "\n")


def allowance(args, want):
    if not args.confirm_paid or not args.ceiling:
        sys.exit("This starts paid Claude sessions. Pass --confirm-paid and --ceiling <usd in total>.")
    left = args.ceiling - spent(args.out)
    if left < 0.05:
        sys.exit(f"The ceiling of ${args.ceiling:.2f} is reached: ${spent(args.out):.2f} spent.")
    return min(want, left)


def session(args, prompt, cwd, limit, what, extra=()):
    """One headless session. Its cost is written down even when it fails."""
    cwd.mkdir(parents=True, exist_ok=True)
    cmd = ["claude", "-p", prompt, "--model", args.model, "--output-format", "stream-json", "--verbose",
           "--setting-sources", "", "--strict-mcp-config", "--no-session-persistence",
           "--max-budget-usd", f"{limit:.2f}", *extra]
    t0 = time.time()
    sid = f"{int(t0 * 1000)}-{os.getpid()}"
    book(args.out, {"id": sid, "what": what, "usd": limit, "minutes": 0, "turns": None, "ended": "reserved: did not come back"})
    log = cwd.parent / f"{cwd.name}.session.jsonl"
    with log.open("w") as f:
        subprocess.run(cmd, cwd=cwd, stdout=f, stderr=subprocess.STDOUT, timeout=args.timeout * 60, check=False)
    events = []
    for line in log.read_text().splitlines():
        try:
            events.append(json.loads(line))
        except ValueError:
            pass
    end = next((e for e in reversed(events) if e.get("type") == "result"), {})
    tools = [b for e in events if e.get("type") == "assistant" for b in e["message"]["content"] if b.get("type") == "tool_use"]
    row = {"id": sid, "what": what, "usd": round(end.get("total_cost_usd") or limit, 4), "turns": end.get("num_turns"),
           "minutes": round((time.time() - t0) / 60, 1), "ended": end.get("subtype", "no result: the whole limit is booked"),
           "tool_calls": len(tools), "skills": [b["input"].get("skill") for b in tools if b["name"] == "Skill"],
           "tokens": {k: v for k, v in (end.get("usage") or {}).items() if isinstance(v, int)}}
    book(args.out, row)
    return end, row


def build(args):
    for b in [x for x in BRIEFS["briefs"] if x["id"] in args.brief]:
        site = args.out / b["id"] / args.tag
        if site.exists():
            sys.exit(f"{site} exists. Give this build another --tag.")
        limit = allowance(args, args.each)
        site.mkdir(parents=True)
        subprocess.run(["git", "init", "-q"], cwd=site, check=True)
        extra = ["--permission-mode", "auto"]
        if args.arm == "plugin":
            extra += ["--plugin-dir", str(args.plugin.resolve())]
        _, row = session(args, b["prompt"] + " " + BRIEFS["suffix"], site, limit, f"build {b['id']} {args.tag}", extra)
        print(json.dumps(row))


def shoot(args):
    jobs = []
    for d in sorted(args.out.glob("*/*/")):
        if d.name not in ("shots", "judge") and (args.brief is None or d.parent.name in args.brief):
            page = next((p for p in (d / "index.html", d / "dist/index.html", d / "site/index.html") if p.exists()), None)
            print(f"{d.parent.name}/{d.name}: {'rendering' if page else 'NO PAGE'}")
            if page:
                shots = d.parent / "shots" / d.name
                jobs.append((subprocess.Popen(["node", str(ROOT / "skills/form-and-force/scripts/look.mjs"), str(page),
                                               "--out", str(shots)], stdout=subprocess.DEVNULL), shots))
    for j, shots in jobs:
        j.wait()
        if len(list((shots / "desktop").glob("*.jpg"))) == 1:
            print(f"{shots.parent.parent.name}/{shots.name}: ONE SCREEN ONLY. It does not scroll, or is one screen long. If it has more to turn to, the judges "
                  "will not see it: photograph each of its pages into a folder of its own beside this one, judge that pair as well, and report both.")


JUDGE = """You sit on the jury of a web design award. Two finished websites were made for the same one-line client brief:

"{brief}"

Site A: {a}
Site B: {b}
Each folder has desktop.jpg (the page at 1440 px, screen by screen, in reading order), tablet.jpg and phone.jpg. Open all six with Read before you form an opinion. Judge only what you see. Sample text and sample names are expected and no fault.

Mark each site from 1 to 10 on: {criteria}. 5 is a competent template, 8 would be shortlisted, 10 is among the best of the year. Be exact and severe; do not split the difference.
Then say which one you would put forward, and the one thing that decided it.

Answer with JSON only: {{"A": {{<criterion>: n, ...}}, "B": {{...}}, "winner": "A" or "B" or "neither is better", "why": "...", "worst_of_A": "...", "worst_of_B": "...", "remember": {{"A": "what somebody would still tell a friend about it tomorrow, in one sentence, or nothing", "B": "..."}}, "generic": {{"A": 0-10 how much it could belong to a thousand other sites, "B": 0-10}}}}"""


def judge(args):
    for bid in args.brief:
        brief = next(b for b in BRIEFS["briefs"] if b["id"] == bid)
        base = args.out / bid
        pair = args.pair
        random.shuffle(pair)
        votes = []
        for turn, (a, b) in enumerate([pair, pair[::-1]]):
            limit = allowance(args, 0.6)
            room = base / "judge" / f"{int(time.time())}-{turn}"
            for letter, tag in (("A", a), ("B", b)):
                (room / letter).mkdir(parents=True)
                for n in ("desktop", "tablet", "phone"):
                    src = base / "shots" / tag / f"{n}.jpg"
                    (room / letter / f"{n}.jpg").write_bytes(src.read_bytes())
            text = JUDGE.format(brief=brief["prompt"], a="A/", b="B/", criteria=", ".join(CRITERIA))
            end, _ = session(args, text, room, limit, f"judge {bid} {a}|{b}", ["--allowedTools", "Read", "--disable-slash-commands"])
            raw = end.get("result", "")
            try:
                v = json.loads(raw[raw.index("{"):raw.rindex("}") + 1])
            except ValueError:
                print(f"{bid}: this judge gave no readable answer")
                continue
            names = {"A": a, "B": b}
            votes.append({"winner": names.get(v.get("winner"), "draw"), "why": v.get("why"),
                          "marks": {names[k]: v[k] for k in "AB"}, "generic": {names[k]: v["generic"][k] for k in "AB"},
                          "worst": {a: v.get("worst_of_A"), b: v.get("worst_of_B")}, "remember": {names[k]: (v.get("remember") or {}).get(k) for k in "AB"}})
        won = {v["winner"] for v in votes}
        verdict = {"brief": bid, "pair": sorted(pair), "winner": won.pop() if len(won) == 1 and len(votes) == 2 else "draw", "votes": votes}
        with (args.out / "verdicts.jsonl").open("a") as f:
            f.write(json.dumps(verdict) + "\n")
        print(json.dumps(verdict, indent=1))


def report(args):
    for r in ledger(args.out):
        print(f"${r['usd']:.2f}  {r['minutes']:>5} min  {r['turns'] or '-':>4} turns  {r['what']}  ({r['ended']})")
    print(f"Spent: ${spent(args.out):.2f}")
    v = args.out / "verdicts.jsonl"
    for x in v.read_text().splitlines() if v.exists() else []:
        r = json.loads(x)
        means = {t: round(sum(sum(j["marks"][t].values()) / len(j["marks"][t]) for j in r["votes"]) / len(r["votes"]), 1) for t in r["pair"]} if r["votes"] else {}
        print(f"{r['brief']}: {r['winner']}   mean marks {means}")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(dest="cmd", required=True)
    for name in ("list", "build", "shoot", "judge", "report"):
        q = s.add_parser(name)
        q.add_argument("--out", type=Path, default=DEFAULT_OUT)
        if name in ("build", "judge", "shoot"):
            q.add_argument("--brief", nargs="+", choices=[b["id"] for b in BRIEFS["briefs"]], required=name != "shoot")
        if name in ("build", "judge"):
            q.add_argument("--confirm-paid", action="store_true")
            q.add_argument("--ceiling", type=float)
            q.add_argument("--model", default="opus")
            q.add_argument("--timeout", type=int, default=60, help="minutes")
        if name == "build":
            q.add_argument("--arm", choices=["vanilla", "plugin"], required=True)
            q.add_argument("--tag", help="name of this build (default: the arm)")
            q.add_argument("--plugin", type=Path, default=ROOT, help="the plugin to test (default: this repository; a copy lets you go on working)")
            q.add_argument("--each", type=float, default=3.0, help="limit of one session in dollars")
        if name == "judge":
            q.add_argument("--pair", nargs=2, default=["vanilla", "plugin"], metavar="TAG")
    args = p.parse_args()
    args.out = args.out.resolve()
    if args.cmd == "build" and not args.tag:
        args.tag = args.arm
    if args.cmd == "list":
        for b in BRIEFS["briefs"]:
            print(f"{b['id']:<13} {b['kind']:<32} {b['prompt']}")
        return
    {"build": build, "shoot": shoot, "judge": judge, "report": report}[args.cmd](args)


if __name__ == "__main__":
    os.environ.pop("CLAUDECODE", None)
    main()
