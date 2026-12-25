#!/usr/bin/env python3
"""Writes index.html from src/index.html, for the version of the app that is live.

    python3 tools/build.py now           # what is in the stores today (4.9 and Android 5.0)
    python3 tools/build.py 5.1           # the day 5.1 is live on both stores
    python3 tools/build.py 5.1 try       # the same, with the leaf that opens the demo in /try/

In src/index.html a part for one version stands between <!--[now]--> and
<!--[/now]-->, <!--[5.1]--> and <!--[/5.1]-->, <!--[try]--> and <!--[/try]-->
(<!--[no try]--> while the demo is not in). The parts not asked for are left
out of index.html, so nothing there speaks of what is not live.

The icon is new in 5.1 too, and all five pages use it: its files and the share
picture are copied from src/img/<version>/ to assets/img.
"""
import os, re, shutil, sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
PARTS = ("now", "5.1", "try", "no try")


def build(want, src):
    parts = [*want, *([] if "try" in want else ["no try"])]
    for p in PARTS:
        src = re.sub(rf"\n?<!--\[{re.escape(p)}\]-->(.*?)<!--\[/{re.escape(p)}\]-->", (lambda m: m.group(1).rstrip("\n") if m.group(1).startswith("\n") else m.group(1)) if p in parts else "", src, flags=re.S)
    assert "<!--[" not in src, "a part is not closed"
    return src.replace("<!DOCTYPE html>", f"<!DOCTYPE html>\n<!-- Made by tools/build.py {' '.join(want)} from src/index.html. Edit that, not this. -->", 1)


if __name__ == "__main__":
    want = sys.argv[1:]
    if not want or set(want) - {"now", "5.1", "try"} or ("now" in want) == ("5.1" in want):
        sys.exit("say which version: now or 5.1, and try if the demo is in")
    out = build(want, open(f"{ROOT}/src/index.html", encoding="utf-8").read())
    open(f"{ROOT}/index.html", "w", encoding="utf-8").write(out)
    shutil.copytree(f"{ROOT}/src/img/{'5.1' if '5.1' in want else 'now'}", f"{ROOT}/assets/img", dirs_exist_ok=True)
    print("index.html is", " ".join(want), len(out) // 1024, "KB")
