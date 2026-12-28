#!/usr/bin/env python3
"""Makes the site's faces from the copies in tools/fonts. All three are OFL, which allows this (the licences are beside them).

Alegreya (QuranPagesBook-Regular.ttf, the app's own copy, drawn a little larger) for Latin letters, in every language.
Amiri for Arabic and Noto Nastaliq for Urdu, the app's faces for them: each page fetches its own only. The two small ones hold
the names العربية and اردو alone, for the menu of languages on every page.

The KFGQPC Uthmanic Hafs font is never cut down or converted: its terms allow
using and sharing it, not changing it. The site loads it only when the ayah
comes near (assets/site.js).

    python3 tools/subset_fonts.py        # needs node, whose zlib packs the WOFF2 files
"""
import os, subprocess, sys, types
if "brotli" not in sys.modules:
    b = sys.modules["brotli"] = types.ModuleType("brotli"); b.MODE_GENERIC, b.MODE_TEXT, b.MODE_FONT, b.error = 0, 1, 2, Exception
    b.compress = lambda data, *a, **k: subprocess.run(["node", "-e", "const z=require('zlib');process.stdout.write(z.brotliCompressSync(require('fs').readFileSync(0),{params:{[z.constants.BROTLI_PARAM_MODE]:2}}))"], input=data, capture_output=True, check=True).stdout
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
LATIN = set(range(0x20, 0x7F)) | set(range(0xA0, 0x180)) | {0x2018, 0x2019, 0x201C, 0x201D, 0x2013, 0x2026, 0x2022, 0x2122}
ARABIC = set(range(0x621, 0x653)) | set(range(0x660, 0x66A)) | {0x20, 0xAB, 0xBB, 0x60C, 0x61B, 0x61F, 0x670, 0x671}
URDU = ARABIC | {0x201C, 0x201D, 0x679, 0x67E, 0x686, 0x688, 0x691, 0x698, 0x6A9, 0x6AF, 0x6BA, 0x6BE, 0x6C1, 0x6C2, 0x6C3, 0x6CC, 0x6D2, 0x6D3, 0x6D4, 0x654}
for name, source, letters, flavor in (("Alegreya.woff", "QuranPagesBook-Regular", LATIN, "woff"), ("Amiri.woff2", "Amiri-Regular", ARABIC, "woff2"), ("Nastaliq.woff2", "NotoNastaliqUrdu-Regular", URDU, "woff2"),
                                      ("AmiriName.woff2", "Amiri-Regular", set(map(ord, "العربية")), "woff2"), ("NastaliqName.woff2", "NotoNastaliqUrdu-Regular", set(map(ord, "اردو")), "woff2")):
    opts = subset.Options(layout_features=["*"], name_IDs=["*"], notdef_outline=True, hinting=False, drop_tables=["meta"])
    font = TTFont(f"{ROOT}/tools/fonts/{source}.ttf"); sub = subset.Subsetter(opts); sub.populate(unicodes=letters); sub.subset(font)
    font.flavor = flavor; font.save(f"{ROOT}/assets/fonts/{name}"); print(f"assets/fonts/{name} {os.path.getsize(f'{ROOT}/assets/fonts/{name}') / 1024:.1f} KB")
