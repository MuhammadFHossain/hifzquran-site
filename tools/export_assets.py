#!/usr/bin/env python3
"""Cuts the site's pictures out of the store kit's real screens, and makes the films light enough for a page.

    python3 tools/export_assets.py [name ...]      # no name: every picture
    python3 tools/export_assets.py films           # the two films (slow, one at a time)

Every picture is a screen of the app, whole or cut along the edge of a printed
page, never through a word. The store kit and the notes folder are only read.
Pictures under 5.1 show what comes with 5.1: src/index.html uses them only in
its 5.1 parts (see README, Two versions of the front page).
"""
import os, subprocess, sys
from PIL import Image

KIT = os.path.expanduser("~/hifz-wt-store-41/AppStore")
WATCH = os.path.expanduser("~/hifz-wt-classic-heritage/AppStore/watch/en")
NOTES = os.path.expanduser("~/Library/Application Support/Claude/side-session-notes/local_2dcce44a-993b-44dd-8c09-1a56375c42a4/classic-heritage")
POSTS = os.path.expanduser("~/Desktop/Blue Tomato Studio/Hifz/Launch posts")
OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "shots"))

PAGE = (22, 232, 1298, 2692)           # a page and its margins on a 1320 x 2868 iPhone
WIDE = (0, 190, 1320, 2736)            # the Indopak page, whose small notes reach the screen's edge
PAGE17, WIDE17 = (20, 212, 1186, 2460), (0, 176, 1206, 2502)      # the same two on a 1206 x 2622 iPhone
# name: (screen, cut or None, width in pixels)
PICTURES = {
    "book": (f"{KIT}/shots/ipad/pad_spread.png", (236, 70, 2515, 2064), 1640),
    "book-m": (f"{KIT}/shots/ipad/pad_spread.png", (236, 70, 2515, 2064), 900),
    "book-1": (f"{KIT}/shots/ipad/pad_spread.png", (1376, 70, 2515, 2064), 800),
    "madina": (f"{KIT}/store51/raw/yasin.png", PAGE, 900),
    "indopak": (f"{KIT}/shots/04_indopak.png", WIDE, 900),
    "repeat": (f"{KIT}/shots/02_repeat.png", None, 720),
    "meaning": (f"{KIT}/shots/ipad/pad_meaning.png", None, 2000),
    "meaning-s": (f"{KIT}/shots/duo-inner/pad_meaning.png", (1560, 90, 2590, 1556), 800),
    "one-ayah": (f"{KIT}/store51/rawc/one152.png", (6, 474, 1314, 1376), 1240),
    "salah": (f"{KIT}/shots/06_salah.png", None, 680),
    "widgets": (f"{KIT}/store51/raw/widgets.png", None, 680),
    "watch": (f"{WATCH}/1-app.png", None, None),
    "dua": (f"{KIT}/store51/raw/dua.png", None, 720),
    "dua-evening": (f"{KIT}/shots/android/08_dua.png", None, 720),
    "night": (f"{KIT}/shots/ipad/pad_night.png", (236, 74, 2592, 2044), 2100),
    "night-m": (f"{KIT}/shots/ipad/pad_night.png", (236, 74, 2592, 2044), 1200),
    "night-s": (f"{KIT}/shots/ipad/pad_night.png", (1420, 74, 2592, 2044), 800),
    "pen": (f"{KIT}/shots/ipad/pad_pen.png", None, 1100),
    # 5.1
    "51-madina": (f"{KIT}/store51/raw/yasin.png", PAGE, 760),
    "51-classic": (f"{NOTES}/classic-page-1-day.png", PAGE17, 760),
    "51-indopak": (f"{NOTES}/indopak-page-1-day.png", WIDE17, 760),
    "51-ramadan": (f"{KIT}/store51/rawc/ram12.png", None, 720),
    "51-welcome": (f"{KIT}/store51/raw/ramwel.png", None, 720),
}
# name: (film, width, the second its still picture is taken from)
FILMS = {"film": (f"{POSTS}/launch-film-4x5.mp4", 864, 12.6), "51-film": (f"{KIT}/video51/out/iphone.mp4", 720, 1.95)}

def kb(p): return f"{os.path.relpath(p, OUT)} {os.path.getsize(p) // 1024} KB"

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    want = sys.argv[1:] or list(PICTURES)
    for name in want:
        if name not in PICTURES: continue
        src, cut, w = PICTURES[name]; im = Image.open(src).convert("RGB"); im = im.crop(cut) if cut else im
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS) if w else im
        im.save(f"{OUT}/{name}.webp", quality=72, method=6); print(kb(f"{OUT}/{name}.webp"), im.size)
    if "films" in want:
        for name, (src, w, at) in FILMS.items():
            size, light = f"scale={w}:-2:flags=lanczos,format=yuv420p", "-an -c:v libx264 -preset slow -crf 27 -maxrate 1600k -bufsize 3200k -movflags +faststart"
            subprocess.run(["nice", "ffmpeg", "-v", "error", "-y", "-i", src, "-vf", size, *light.split(), f"{OUT}/{name}.mp4"], check=True)
            subprocess.run(["nice", "ffmpeg", "-v", "error", "-y", "-ss", str(at), "-i", src, "-frames:v", "1", "-vf", size, f"{OUT}/{name}.png"], check=True)
            Image.open(f"{OUT}/{name}.png").save(f"{OUT}/{name}.webp", quality=80, method=6); os.remove(f"{OUT}/{name}.png")
            print(kb(f"{OUT}/{name}.mp4"), kb(f"{OUT}/{name}.webp"))
