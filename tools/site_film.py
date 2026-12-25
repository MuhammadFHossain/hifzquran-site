#!/usr/bin/env python3
"""Films the store's 5.1 film again for the site, with its titles in the site's own letter: upright, in one colour.

    python3 tools/site_film.py iphone        # then ipad; about 6 minutes each, into /tmp/site-films
    python3 tools/export_assets.py films     # makes the light copies the page shows

The store's stage is copied, never changed. It needs the store's recordings of that device (video51/stage/f).
"""
import os, re, shutil, subprocess, sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
STAGE = os.path.expanduser("~/hifz-wt-store-41/AppStore/video51/stage")
OUT = "/tmp/site-films"
SIZE = {"iphone": (146, 116), "ipad": (138, 122)}            # the store's title size, and ours: this letter is wider (102 for its one long line)


def change(name, *pairs):
    text = open(f"{OUT}/stage/{name}", encoding="utf-8").read()
    for old, new in pairs:
        text, n = re.subn(old, new, text, flags=re.S)
        assert n, f"{name} has changed: {old}"
    open(f"{OUT}/stage/{name}", "w", encoding="utf-8").write(text)


def stage():
    shutil.copytree(STAGE, f"{OUT}/stage", ignore=lambda d, names: {"art", "f", "node_modules", "fonts"} & set(names), dirs_exist_ok=True)
    os.makedirs(f"{OUT}/stage/fonts", exist_ok=True); shutil.copy(f"{ROOT}/tools/fonts/Alice-Regular.ttf", f"{OUT}/stage/fonts/Alice.ttf")
    for d in ("art", "f", "node_modules"):
        if not os.path.lexists(f"{OUT}/stage/{d}"): os.symlink(f"{STAGE}/{d}", f"{OUT}/stage/{d}")
    change("stage.html", (r"@font-face\{font-family:Fr;src:[^}]*\}\n@font-face\{font-family:Fr;font-style:italic[^}]*\}", "@font-face{font-family:Fr;src:url(fonts/Alice.ttf);font-weight:100 900}"),
           (r"font-variation-settings:[^;]*;font-weight:560;line-height:1\.1;letter-spacing:-\.012em", "font-weight:400;line-height:1.14;letter-spacing:0"),
           (r"\.cap i\{[^}]*\}", ".cap i{font-style:normal}"), (r"\.saff i\{[^}]*\}", ""), (r"@font-face\{font-family:Am[^}]*\}\n", ""))
    change("stage.js", (r'document\.fonts\.load\("560 100px Fr"\).*?\]\)', 'document.fonts.load("400 100px Fr")])'))
    change("films.js", *((rf"(caption: \{{[^}}]*w: \d+), size: {old} \}}", rf"\1, SIZE: {new} }}") for old, new in SIZE.values()), (r"(?<=, )size: 124", "SIZE: 102"), (r",? size: \d+", ""), ("SIZE:", "size:"))


if __name__ == "__main__":
    dev = sys.argv[1] if len(sys.argv) > 1 else sys.exit("which one: iphone or ipad")
    stage()
    node = ["nice", "node", "film.mjs"]; env = {**os.environ, "DEV": dev}
    if len(sys.argv) > 2: sys.exit(subprocess.run([*node, "still", f"{OUT}/{dev}.png", *sys.argv[2:]], cwd=f"{OUT}/stage", env=env).returncode)      # stills at the given seconds
    subprocess.run([*node, "part", f"{OUT}/{dev}.mkv", "0", "894"], cwd=f"{OUT}/stage", env=env, check=True)
