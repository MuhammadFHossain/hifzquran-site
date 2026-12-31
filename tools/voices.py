#!/usr/bin/env python3
"""The reciters of the reader at /try/, made from the app's own list (Reciters.swift), so that no name, folder or cut is typed twice.

    python3 tools/voices.py            writes try/voices.js, try/book/voices/ and try/book/bismillah.m4a
    python3 tools/voices.py --check    exits 1 where they are not the app's

A voice of EveryAyah has a file for each ayah. The others have a file for each surah, and an ayah is asked for as its own
bytes of it: [size of the file, [[first byte, byte after the last, seconds], ...]]. Badr Al-Turki's cuts are in book/said.
"""
import json, os, re, subprocess, sys

SITE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
APP, REF = os.path.expanduser("~/Developer/HifzQuran"), "23309919"      # the app's release/5.3
whole = lambda path: subprocess.run(["git", "-C", APP, "show", f"{REF}:HifzQuran/{path}"], capture_output=True, check=True).stdout
show = lambda path: whole(path).decode()
dump = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))

swift, voices, made = show("Audio/Reciters.swift"), [], {}
for id, latin, arabic, style, base, more in re.findall(r'Reciter\(id: "([^"]+)", nameLatin: "([^"]+)", nameArabic: "([^"]+)",\s*style: \.(\w+), base: "([^"]*)"(.*?)\)(?=,\n)', swift, re.S):
    it = {"id": id, "name": latin, "ar": arabic, "style": style}
    if base:
        it["file"] = base.replace("\\(host)", "https://everyayah.com/data") + "/*.mp3"
    else:
        file, timings, source, page = re.search(r'file: "([^"]+)",\s*timings: "([^"]+)", source: "([^"]+)",\s*page: URL\(string: "([^"]+)"', more).groups()
        surahs = json.loads(show(f"Resources/{timings}.json"))["surahs"]
        it.update(file=file.replace("%03d", "*"), cuts=True, source=source, page=page)
        if len(surahs) < 114:
            it["has"] = sorted(map(int, surahs))
        if id != "mp3q-badr-turki":
            made[f"book/voices/{id}.json"] = dump({s: [x["size"], [[f, t, round(b - a, 2)] for a, b, f, t in x["ayat"]]] for s, x in surahs.items()})
    voices.append(it)
# Where a file opens with the end of the ayah before: the part of it that is the ayah's own.
for id, name, first, last, size in re.findall(r'"([\w-]+)/(\d{6})": "(\d+)-(\d+)/(\d+)"', swift):
    next(v for v in voices if v["id"] == id).setdefault("own", {})[name] = [int(size), int(first), int(last) + 1]
assert len(voices) == swift.count("Reciter(id: ") and len({v["id"] for v in voices}) == len(voices)
made["voices.js"] = "/* Made by tools/voices.py from the app's Reciters.swift. Do not edit by hand. */\nexport default [\n" + ",\n".join(map(dump, voices)) + "\n];\n"

made = {name: words.encode() for name, words in made.items()} | {"book/bismillah.m4a": whole("Sounds/opening_basmalah.m4a")}

wrong = 0
for name, words in made.items():
    path = f"{SITE}/try/{name}"
    if "--check" not in sys.argv:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        open(path, "wb").write(words)
    elif not os.path.exists(path) or open(path, "rb").read() != words:
        wrong += 1
        print("FAIL", name, "is not the app's")
# Their Arabic names are set in the page's own Amiri, which holds only the letters it needs.
from fontTools import subset
from fontTools.ttLib import TTFont
AMIRI, letters = f"{SITE}/try/fonts/Amiri.woff", {ord(c) for v in voices for c in v["ar"]}
has = set(TTFont(AMIRI).getBestCmap())
if "--check" in sys.argv and letters - has:
    wrong += 1
    print("FAIL fonts/Amiri.woff lacks", *map(chr, sorted(letters - has)))
elif letters - has:
    how = subset.Options(flavor="woff", layout_features=["*"])
    font, cut = subset.load_font(f"{SITE}/tools/fonts/Amiri-Regular.ttf", how), subset.Subsetter(how)
    cut.populate(unicodes=has | letters)
    cut.subset(font)
    subset.save_font(font, AMIRI, how)
print(len(voices), "voices,", "not the app's" if wrong else "as in the app")
sys.exit(bool(wrong))
