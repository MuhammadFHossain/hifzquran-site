#!/usr/bin/env python3
"""Makes the site's one face, Alice, from the full font in tools/fonts.

Alice is OFL, which allows this. The site needs Latin only, so it is cut down to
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
font = TTFont(f"{ROOT}/tools/fonts/Alice-Regular.ttf")
sub = subset.Subsetter(opts); sub.populate(unicodes=uni); sub.subset(font)
out = f"{ROOT}/assets/fonts/Alice.woff"
font.flavor = "woff"; font.save(out)
print(f"assets/fonts/Alice.woff {os.path.getsize(out) // 1024} KB")
