#!/usr/bin/env python3
"""The reader's other translations: try/book/told/<name>/<juz>.json, a juz at a time as the rest of the book is, and try/tongues.js.

    python3 tools/told.py <the app's Resources folder> <a folder of the publishers' own copies>

The words are the app's own files (tr_<name>.json), ayah by ayah. Where the app's copy is an older edition or has the ayat
run together (WHOLE), and in the single ayat where it is cut short, doubled or has a note's number left in it (MENDS), the
publisher's own copy is taken, from QuranEnc.com or Tanzil.net. Nothing is ever written by hand. At the end every file is read
back and held against its source. The copies are <source>/<key>.json, {"2:255": "..."}, notes' marks as the publisher has them.
"""
import json, os, re, sys, unicodedata

HERE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "try"))
# name: (whose, language, its own name, right to left, where it is published, its key there, its version)
Q, T = "QuranEnc.com", "Tanzil.net"
ALL = {
    "en-yusufali": ("Abdullah Yusuf Ali", "en", T, "en.yusufali", ""), "en-pickthall": ("Marmaduke Pickthall", "en", T, "en.pickthall", ""),
    "en-hilali": ("Al-Hilali and Muhsin Khan", "en", Q, "english_hilali_khan", "1.1.3"),
    "bn-zakaria": ("Dr. Abu Bakr Muhammad Zakaria", "bn", Q, "bengali_zakaria", "1.1.1"),
    "ur-junagarhi": ("Muhammad Junagarhi", "ur", Q, "urdu_junagarhi", "1.1.3"), "ur-kanzuliman": ("Ahmed Raza Khan (Kanz ul Iman)", "ur", T, "ur.kanzuliman", ""),
    "ur-jalandhari": ("Fateh Muhammad Jalandhari", "ur", T, "ur.jalandhry", ""),
    "fr-hamidullah": ("Muhammad Hamidullah", "fr", Q, "french_hameedullah", "1.0.5"), "fr-rashid": ("Rachid Maach", "fr", Q, "french_rashid", "1.0.6"),
    "es-garcia": ("Sheikh Isa García", "es", Q, "spanish_garcia", "1.0.3"), "id-kemenag": ("Kementerian Agama RI", "id", Q, "indonesian_affairs", "1.0.1"),
    "tr-diyanet": ("Diyanet İşleri", "tr", T, "tr.diyanet", ""), "ru-kuliev": ("Elmir Kuliev", "ru", T, "ru.kuliev", ""),
    "fa-islamhouse": ("IslamHouse.com", "fa", Q, "persian_ih", "1.1.3"), "hi-umari": ("Maulana Azizul Haque al-Umari", "hi", Q, "hindi_omari", "1.1.5"),
    "ta-omarsharif": ("Sheikh Omar Sharif bin Abdul Salam", "ta", Q, "tamil_omar_brief", "1.0.2"), "ms-basmeih": ("Abdullah Muhammad Basmeih", "ms", T, "ms.basmeih", ""),
    "de-bubenheim": ("Frank Bubenheim and Nadeem Elyas", "de", Q, "german_bubenheim", "1.1.6"), "it-sharif": ("Othman al-Sharif", "it", Q, "italian_rwwad", "1.0.2"),
    "pt-nasr": ("Helmi Nasr", "pt", Q, "portuguese_nasr", "1.4.1"), "zh-majian": ("Ma Jian", "zh-Hans", T, "zh.jian", ""),
    "sw-abubakr": ("Dr. Abdullah Muhammad Abu Bakr and Sheikh Nasir Khamis", "sw", Q, "swahili_abubakr", "1.0.1"),
}
# Mufti Taqi Usmani's is published by Quran.com alone, whose terms do not let its texts be kept on a public site.
NATIVE = {"en": "English", "bn": "বাংলা", "ur": "اردو", "fr": "Français", "es": "Español", "id": "Bahasa Indonesia", "tr": "Türkçe", "ru": "Русский", "fa": "فارسی",
          "hi": "हिन्दी", "ta": "தமிழ்", "ms": "Bahasa Melayu", "de": "Deutsch", "it": "Italiano", "pt": "Português", "zh-Hans": "中文", "sw": "Kiswahili"}
WHOLE = {"id-kemenag", "fa-islamhouse", "ta-omarsharif", "sw-abubakr"}
MENDS = {
    "en-pickthall": "4:1", "bn-zakaria": "2:1 2:2", "fr-hamidullah": "3:135 5:97 20:114 25:32 42:3 42:4 95:2", "fr-rashid": "2:257 2:276 3:38 7:155",
    "ur-junagarhi": "2:186 2:282 3:84 6:28 18:95 26:76 26:77 72:4 80:34", "hi-umari": "2:210 16:57 52:2", "ms-basmeih": "3:179 4:140 9:80",
    "pt-nasr": "3:52 3:64 3:67 3:80 3:84 38:1 44:3 45:2 50:1", "de-bubenheim": "2:40 2:133 2:136 2:140 6:86 7:138 12:6 15:32 21:72 26:1 26:22 26:59 26:63 38:14 44:30",
}
# Five ayat of the publisher's Tamil have letters of an old font where quotation marks belong; the app's copy of them has the marks.
OURS = {"ta-omarsharif": "3:19 3:47 4:24 4:46 15:52"}
# A note's mark, in whichever numerals, the star some put for it, and the number of the ayah at the head of García's. The notes are not shown, as in the app.
NOTE = re.compile(r"\s*\[\s*[\u200b-\u200f]*[\d০-৯]+[।\s]*\]|\s*\*+")
same = lambda t: re.sub("[\ufe70-\ufefc]", lambda m: unicodedata.normalize("NFKC", m[0]), t)      # the same letters, where a copy has them as shapes
def plain(text, key=""):
    text = same(text)
    return re.sub(r"\s+", " ", NOTE.sub("", re.sub(rf"^\s*{key.split(':')[-1]}\.\s+", "", text) if key else text)).strip()


def main(app, copies):
    said = [json.load(open(f"{HERE}/book/said/{n:02}.json", encoding="utf-8")) for n in range(1, 31)]
    keys = sorted((k for j in said for k in j), key=lambda k: [int(x) for x in k.split(":")])
    assert len(keys) == 6236
    for name, (by, lang, source, key, version) in ALL.items():
        ours = json.load(open(f"{app}/tr_{name}.json", encoding="utf-8"))["verses"]
        theirs = json.load(open(f"{copies}/{source}/{key}.json", encoding="utf-8"))
        assert len(ours) == len(theirs) == 6236, name
        mends = set(keys if name in WHOLE else MENDS.get(name, "").split()) - set(OURS.get(name, "").split())
        text = {k: plain(theirs[k], k) if k in mends else plain(t) for k, t in zip(keys, ours)}
        assert all(text.values()), name
        os.makedirs(f"{HERE}/book/told/{name}", exist_ok=True)
        for n, juz in enumerate(said, 1):
            with open(f"{HERE}/book/told/{name}/{n:02}.json", "w", encoding="utf-8") as f: json.dump({k: text[k] for k in juz}, f, ensure_ascii=False, separators=(",", ":"))
        # Read back, each ayah against the source's own letters, with nothing but spaces and the notes' marks let go.
        back = {k: t for n in range(1, 31) for k, t in json.load(open(f"{HERE}/book/told/{name}/{n:02}.json", encoding="utf-8")).items()}
        bare = lambda t: re.sub(r"\s", "", NOTE.sub("", same(t)))
        wrong = [k for k, t in zip(keys, ours) if bare(back[k]) not in ((bare(theirs[k]), bare(re.sub(r"^\s*\d+\.\s", "", theirs[k]))) if k in mends else (bare(t),))]
        left = [k for k, t in back.items() if re.search(r"\[[^\]\w]*\d+[^\w\]:]{0,3}[\]\[]|\{\d|[<>\ufffd\n]", t)]
        print(f"{name:14} 6236 ayat, {len(mends):4} of them the publisher's copy, {len(wrong)} wrong, marks left {left}")
        assert not wrong
    rows = [{"id": k, "by": v[0], "lang": v[1]} for k, v in ALL.items()]
    with open(f"{HERE}/tongues.js", "w", encoding="utf-8") as f:
        f.write("/* The translations, made by tools/told.py, in the app's order. */\nexport const LANGUAGES = " + json.dumps(NATIVE, ensure_ascii=False) + ";\nexport default [\n"
                + "".join(f"  {json.dumps(r, ensure_ascii=False)},\n" for r in [{"id": "en-saheeh", "by": "Saheeh International", "lang": "en"}] + rows) + "];\n")


if __name__ == "__main__": main(*sys.argv[1:])
