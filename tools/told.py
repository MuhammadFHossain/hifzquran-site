#!/usr/bin/env python3
"""The reader's other translations: try/book/told/<name>/<juz>.json, a juz at a time as the rest of the book is, and try/tongues.js.

    python3 tools/told.py <the app's Resources folder>

The words are the app's own files (tr_<name>.json), letter for letter. Nothing is ever written or mended here: the app takes each
from its publisher, QuranEnc.com or Tanzil.net, and puts its slips right from the printed book or another copy of the same
translation, each written down with where it was read (Scripts/fetch_translations.py and translation_mends.json in the app's repo).
At the end every file is read back and held against the app's, Saheeh International's words in try/book/said too, and the
Sources in try/index.html have to name every translation under its publisher, with its edition.
"""
import json, os, re, sys

HERE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "try"))
# name: (whose, language)
ALL = {
    "en-yusufali": ("Abdullah Yusuf Ali", "en"), "en-pickthall": ("Marmaduke Pickthall", "en"),
    "en-hilali": ("Al-Hilali and Muhsin Khan", "en"),
    "bn-zakaria": ("Dr. Abu Bakr Muhammad Zakaria", "bn"),
    "ur-junagarhi": ("Muhammad Junagarhi", "ur"), "ur-kanzuliman": ("Ahmed Raza Khan (Kanz ul Iman)", "ur"),
    "ur-jalandhari": ("Fateh Muhammad Jalandhari", "ur"),
    "fr-hamidullah": ("Muhammad Hamidullah", "fr"), "fr-rashid": ("Rachid Maach", "fr"),
    "es-garcia": ("Sheikh Isa García", "es"), "id-kemenag": ("Kementerian Agama RI", "id"),
    "tr-diyanet": ("Diyanet İşleri", "tr"), "ru-kuliev": ("Elmir Kuliev", "ru"),
    "fa-islamhouse": ("IslamHouse.com", "fa"), "hi-umari": ("Maulana Azizul Haque al-Umari", "hi"),
    "ta-omarsharif": ("Sheikh Omar Sharif bin Abdul Salam", "ta"), "ms-basmeih": ("Abdullah Muhammad Basmeih", "ms"),
    "de-bubenheim": ("Frank Bubenheim and Nadeem Elyas", "de"), "it-sharif": ("Othman al-Sharif", "it"),
    "pt-nasr": ("Helmi Nasr", "pt"), "zh-majian": ("Ma Jian", "zh-Hans"),
    "sw-abubakr": ("Dr. Abdullah Muhammad Abu Bakr and Sheikh Nasir Khamis", "sw"),
}
# Mufti Taqi Usmani's is published by Quran.com alone, whose terms do not let its texts be kept on a public site.
NATIVE = {"en": "English", "bn": "বাংলা", "ur": "اردو", "fr": "Français", "es": "Español", "id": "Bahasa Indonesia", "tr": "Türkçe", "ru": "Русский", "fa": "فارسی",
          "hi": "हिन्दी", "ta": "தமிழ்", "ms": "Bahasa Melayu", "de": "Deutsch", "it": "Italiano", "pt": "Português", "zh-Hans": "中文", "sw": "Kiswahili"}


def main(app):
    of = {name: json.load(open(f"{app}/tr_{name}.json", encoding="utf-8")) for name in ["en-saheeh", *ALL]}
    keys = [f"{a['s']}:{a['a']}" for a in json.load(open(f"{app}/ayahs.json", encoding="utf-8"))]
    said = [json.load(open(f"{HERE}/book/said/{n:02}.json", encoding="utf-8")) for n in range(1, 31)]
    words = {k: x[1] for juz in said for k, x in juz.items()}
    assert len(keys) == 6236 and set(keys) == set(words)
    bare = lambda t: re.sub(r"\s*\[\d+\]", "", t)      # without the numbers of its notes, which the app does not show
    wrong = [k for k, t in zip(keys, of["en-saheeh"]["verses"]) if bare(words[k]) != bare(t)]
    assert not wrong, f"en-saheeh: {wrong}"
    for name in ALL:
        text = dict(zip(keys, of[name]["verses"], strict=True))
        assert all(text.values()), name
        os.makedirs(f"{HERE}/book/told/{name}", exist_ok=True)
        for n, juz in enumerate(said, 1):
            with open(f"{HERE}/book/told/{name}/{n:02}.json", "w", encoding="utf-8") as f: json.dump({k: text[k] for k in juz}, f, ensure_ascii=False, separators=(",", ":"))
        back = {k: t for n in range(1, 31) for k, t in json.load(open(f"{HERE}/book/told/{name}/{n:02}.json", encoding="utf-8")).items()}
        assert back == text, name
    rows = [{"id": k, "by": v[0], "lang": v[1]} for k, v in [("en-saheeh", ("Saheeh International", "en")), *ALL.items()]]
    with open(f"{HERE}/tongues.js", "w", encoding="utf-8") as f:
        f.write("/* The translations, made by tools/told.py, in the app's order. */\nexport const LANGUAGES = " + json.dumps(NATIVE, ensure_ascii=False) + ";\nexport default [\n"
                + "".join(f"  {json.dumps(r, ensure_ascii=False)},\n" for r in rows) + "];\n")
    _, quranenc, tanzil = re.search(r'<p id="sources".*', open(f"{HERE}/index.html", encoding="utf-8").read())[0].split("Translations from ")
    for r in rows:
        source, version = of[r["id"]]["source"], of[r["id"]]["version"]
        named = {"QuranEnc.com": rf"{re.escape(r['by'])}(, by Noor International Center, version)? {re.escape(version)}[;.]", "Tanzil.net": rf"{re.escape(r['by'])}[,.]"}[source]
        assert re.search(named, {"QuranEnc.com": quranenc, "Tanzil.net": tanzil}[source]), f"Sources in try/index.html: {r['by']}, {source} {version}"
    print(len(rows), "translations, 6236 ayat each, as the app has them")


if __name__ == "__main__": main(*sys.argv[1:])
