#!/usr/bin/env python3
"""Makes the site's one face, Alegreya, from the app's own copy of it in tools/fonts.

The app's copy (HifzQuranWidgets/Fonts/QuranPagesBook-Regular.ttf) is Alegreya drawn a little larger. It is OFL
(tools/fonts/Alegreya-OFL.txt), which allows this. The site needs Latin only, so it is cut down to
that and saved as WOFF.

The KFGQPC Uthmanic Hafs font is never cut down or converted: its terms allow
using and sharing it, not changing it. The site loads it only when the footer's
ayah comes near (assets/site.js).

    python3 tools/subset_fonts.py
"""
import os
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
uni = set(range(0x20, 0x7F)) | set(range(0xA0, 0x180)) | {0x2018, 0x2019, 0x201C, 0x201D, 0x2013, 0x2026, 0x2022, 0x2122}
opts = subset.Options(layout_features=["*"], name_IDs=["*"], notdef_outline=True, hinting=False, flavor="woff")
font = TTFont(f"{ROOT}/tools/fonts/QuranPagesBook-Regular.ttf")
sub = subset.Subsetter(opts); sub.populate(unicodes=uni); sub.subset(font)
out = f"{ROOT}/assets/fonts/Alegreya.woff"
font.flavor = "woff"; font.save(out)
print(f"assets/fonts/Alegreya.woff {os.path.getsize(out) // 1024} KB")
