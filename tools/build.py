#!/usr/bin/env python3
"""Writes the five pages from src, for the version of the app that is live.

    python3 tools/build.py now           # what is in the stores today (4.9 and Android 5.0)
    python3 tools/build.py 5.1           # the day 5.1 is live on both stores
    python3 tools/build.py 5.1 try       # the same, with the leaf that opens the demo in /try/

In src a part for one version stands between <!--[now]--> and
<!--[/now]-->, <!--[5.1]--> and <!--[/5.1]-->, <!--[try]--> and <!--[/try]-->
(<!--[no try]--> while the demo is not in). The parts not asked for are left
out of the page, so nothing there speaks of what is not live.

The words of Privacy and Terms are the app's own (HifzQuran/Resources/legal.json, copied to src/legal.json).
They are changed there, never here.

Every page also gets a Content-Security-Policy: the browser takes nothing from
another address and runs no script but the site's own files and the one line in
the head, which it knows by its hash.

The icon is new in 5.1 too, and all five pages use it: its files and the share
picture are copied from src/img/<version>/ to assets/img.
"""
import base64, datetime, glob, hashlib, html, json, os, re, shutil, sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
PARTS = ("now", "5.1", "try", "no try")


def words(part):
    legal = json.load(open(f"{ROOT}/src/legal.json", encoding="utf-8")); day = datetime.date.fromisoformat(legal["updated"]); mail = "contact@bluetomatostudio.com"
    out = f'  <p class="updated"><time datetime="{day}">{day.day} {day:%B %Y}</time></p>\n'
    for head, *paragraphs in legal["en"][part]:
        out += f"\n  <h2>{html.escape(head)}</h2>\n" + "".join(f"  <p>{html.escape(p, quote=False)}</p>\n" for p in paragraphs).replace(mail, f'<a href="mailto:{mail}">{mail}</a>')
    return out.rstrip("\n")


def build(want, src, name="index.html"):
    parts = [*want, *([] if "try" in want else ["no try"])]
    for p in PARTS:
        src = re.sub(rf"\n?<!--\[{re.escape(p)}\]-->(.*?)<!--\[/{re.escape(p)}\]-->", (lambda m: m.group(1).rstrip("\n") if m.group(1).startswith("\n") else m.group(1)) if p in parts else "", src, flags=re.S)
    src = re.sub(r"<!--words (\w+)-->", lambda m: words(m[1]), src)
    assert "<!--[" not in src, "a part is not closed"
    own = " ".join(f"'sha256-{base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()}'" for s in re.findall(r"<script>(.*?)</script>", src, flags=re.S))
    src = src.replace('<meta charset="utf-8">', f"""<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' {own}; object-src 'none'; base-uri 'none'; form-action 'none'">""", 1)
    return src.replace("<!DOCTYPE html>", f"<!DOCTYPE html>\n<!-- Made by tools/build.py {' '.join(want)} from src/{name}. Edit that, not this. -->", 1)


if __name__ == "__main__":
    want = sys.argv[1:]
    if not want or set(want) - {"now", "5.1", "try"} or ("now" in want) == ("5.1" in want):
        sys.exit("say which version: now or 5.1, and try if the demo is in")
    for path in sorted(glob.glob(f"{ROOT}/src/*.html")):
        name = os.path.basename(path)
        out = build(want, open(path, encoding="utf-8").read(), name)
        open(f"{ROOT}/{name}", "w", encoding="utf-8").write(out)
    shutil.copytree(f"{ROOT}/src/img/{'5.1' if '5.1' in want else 'now'}", f"{ROOT}/assets/img", dirs_exist_ok=True)
    print("the pages are", " ".join(want))
