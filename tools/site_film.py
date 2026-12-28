#!/usr/bin/env python3
"""Films the store's 5.1 film again for the site, with its titles in one colour and clear of the flowers.

    python3 tools/site_film.py iphone        # then ipad; about 6 minutes each, into /tmp/site-films
    LANG_=ar python3 tools/site_film.py iphone      # the same in Arabic: ar, ur, fr, id, es
    python3 tools/export_assets.py films     # makes the light copies the page shows

The store's stage is copied, never changed. It needs the store's recordings of that device (video51/stage/f).
"""
import os, re, shutil, subprocess, sys

STAGE = os.path.expanduser("~/hifz-wt-store-41/AppStore/video51/stage")
OUT = "/tmp/site-films"
SMALLER = .78           # our titles beside the store's


def change(name, *pairs):
    text = open(f"{OUT}/stage/{name}", encoding="utf-8").read()
    for old, new in pairs:
        text, n = re.subn(old, new, text, flags=re.S)
        assert n, f"{name} has changed: {old}"
    open(f"{OUT}/stage/{name}", "w", encoding="utf-8").write(text)


def stage():
    shutil.copytree(STAGE, f"{OUT}/stage", ignore=lambda d, names: {"art", "f", "node_modules"} & set(names), dirs_exist_ok=True)
    for d in ("art", "f", "node_modules"):
        if not os.path.lexists(f"{OUT}/stage/{d}"): os.symlink(f"{STAGE}/{d}", f"{OUT}/stage/{d}")
    change("stage.html", (r"(\.cap i\{font-style:normal);color:#\w+", r"\1"), (r"\.saff i\{[^}]*\}", ""))
    change("films.js", (r"\bsize: (\d+)", lambda m: f"size: {round(int(m[1]) * SMALLER)}"))


if __name__ == "__main__":
    dev = sys.argv[1] if len(sys.argv) > 1 else sys.exit("which one: iphone or ipad")
    name = dev + ("-" + os.environ["LANG_"] if os.environ.get("LANG_", "en") != "en" else "")
    stage()
    node = ["nice", "node", "film.mjs"]; env = {**os.environ, "DEV": dev}
    if len(sys.argv) > 2: sys.exit(subprocess.run([*node, "still", f"{OUT}/{name}.png", *sys.argv[2:]], cwd=f"{OUT}/stage", env=env).returncode)      # stills at the given seconds
    subprocess.run([*node, "part", f"{OUT}/{name}.mkv", "0", "894"], cwd=f"{OUT}/stage", env=env, check=True)
