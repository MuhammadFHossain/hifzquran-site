#!/usr/bin/env python3
"""The letters of the reader's translations that Book and the phone or computer may not have: try/type/told-<language>.woff2,
and, for the list they are chosen from, each language's own name alone: try/type/name-<language>.woff2.

    python3 tools/told_fonts.py <the folder with Noto Serif Bengali, Devanagari, Tamil and CJK> <Alegreya.ttf>

Every font here is under the SIL Open Font License (tools/fonts/*-OFL.txt), which allows this. Each holds the letters its texts
use and no more, so run it again after tools/told.py. Chinese is fetched only where the reader has no Chinese serif of its own.
"""
import glob, json, os, subprocess, sys, types
if "brotli" not in sys.modules:
    b = sys.modules["brotli"] = types.ModuleType("brotli"); b.MODE_GENERIC, b.MODE_TEXT, b.MODE_FONT, b.error = 0, 1, 2, Exception
    b.compress = lambda data, *a, **k: subprocess.run(["node", "-e", "const z=require('zlib');process.stdout.write(z.brotliCompressSync(require('fs').readFileSync(0),{params:{[z.constants.BROTLI_PARAM_MODE]:2}}))"], input=data, capture_output=True, check=True).stdout
from fontTools import subset
from fontTools.ttLib import TTCollection, TTFont
from fontTools.varLib import instancer

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from told import ALL, HERE, NATIVE
noto, alegreya = sys.argv[1:]
mine = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts")
FROM = {"bn": f"{noto}/NotoSerifBengali-VF.ttf", "hi": f"{noto}/NotoSerifDevanagari-VF.ttf", "ta": f"{noto}/NotoSerifTamil-VF.ttf", "zh-Hans": f"{noto}/NotoSerifCJK-Regular.ttc",
        "ru": alegreya, "ur": f"{mine}/NotoNastaliqUrdu-Regular.ttf", "ar": f"{mine}/Amiri-Regular.ttf"}
arabic = lambda c: "\u0600" <= c <= "\u06ff" or "\ufb50" <= c <= "\ufefc"
need = {}
for name, v in ALL.items():
    for path in glob.glob(f"{HERE}/book/told/{name}/*.json"):
        letters = set("".join(json.load(open(path, encoding="utf-8")).values()))
        need.setdefault(v[1], set()).update(letters)
        if v[1] != "ur": need.setdefault("ar", set()).update(letters if v[1] == "fa" else filter(arabic, letters))      # Persian, and the Arabic words inside the others
def cut(source, letters, out, chinese=False):
    font = TTCollection(source).fonts[2] if source.endswith("ttc") else TTFont(source)
    if "fvar" in font: font = instancer.instantiateVariableFont(font, {a.axisTag: a.defaultValue for a in font["fvar"].axes})
    sub = subset.Subsetter(subset.Options(layout_features=["kern", "palt"] if chinese else ["*"], name_IDs=[0, 1, 2, 13, 14], notdef_outline=True, hinting=False, drop_tables=["meta"]))
    sub.populate(text="".join(letters)); sub.subset(font)
    font.flavor = "woff2"; font.save(out)
    print(f"{os.path.basename(out):20} {len(letters):5} letters {os.path.getsize(out) / 1024:7.1f} KB, not in it:", " ".join(sorted(c for c in letters if ord(c) not in font.getBestCmap() and not c.isspace() and c not in "\u200c\u200d\u25cc"))[:120])
for lang, source in FROM.items():
    name = NATIVE["fa" if lang == "ar" else lang]
    cut(source, need[lang] | set("\u200c\u200d\u25cc"), f"{HERE}/type/told-{lang}.woff2", lang == "zh-Hans")
    cut(source, set(name), f"{HERE}/type/name-{lang}.woff2", lang == "zh-Hans")
