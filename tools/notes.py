"""A note of Saheeh International that only says where another stands ("See footnote to 10:1.") gives that note itself.

Nothing is written here: the sentence that points is replaced by the note it points to, word for word. Where that ayah
has several, those are taken whose marked word stands before the pointing note too ("wise" in 36:2 and in 10:1).
Only the notes in try/book/said change, never an ayah or its meaning.   python3 tools/notes.py [--list]"""
import json, re, sys, unicodedata
from pathlib import Path

SAID = Path(__file__).resolve().parent.parent / "try/book/said"
POINTS = re.compile(r"(?:See|Refer to)(?: also)? (?:the )?(?:previous )?footnotes?\b[^.:]*(?:\d+: ?\d+[^.]*)?\.?$")
SLIPS = {"3:5": "3:4"}          # 3:5 has no note; "Exalted in Might, the Owner of Retribution" and its note stand in 3:4
SAME = {"1469": ["653"], "1872": ["1563"], "1207": ["160"]}      # read by eye: "before them" is "before him", Gabriel on the horizon, "an Observer"
OWN = {"464", "495", "540", "709"}          # these speak from their own place ("the last two verses"): the reference stays in front of them
AYAH = re.compile(r"(?:See|Refer to)(?: verse)? ([\d:\- and]+)\.")      # a note that is nothing but the place of an ayah gives its meaning

files = {f: json.loads(f.read_text(encoding="utf-8")) for f in sorted(SAID.glob("*.json"))}
said = {k: v for d in files.values() for k, v in d.items()}
notes, home = {}, {}
for k, v in said.items():
    parts = re.split(r"(?:^|\n)\[(\d+)\] *", v[2] or "")
    for n, t in zip(parts[1::2], parts[2::2]): notes[n], home[n] = t.strip(), k

def plain(w): return re.sub(r"[^a-z]", "", unicodedata.normalize("NFD", w.lower()))
def before(n, many):            # the words a note stands after
    t = said[home[n]][1]; t = re.sub(r"\[\d+\]", "", t[:t.index(f"[{n}]")])
    return [p for p in map(plain, t.split()) if p][-many:]

def meant(n, sentence):
    if n in SAME: return SAME[n]
    if "previous" in sentence: return [str(int(n) - 1)]
    s = home[n].split(":")[0]
    refs = [r.replace(" ", "") for r in re.findall(r"\d+: ?\d+", sentence)] or [f"{s}:{a}" for a in re.findall(r"verse (\d+)", sentence)]
    out = []
    for r in refs:
        r = SLIPS.get(r, r); there = [m for m in notes if home[m] == r]; mine = before(n, 10)
        out += [m for m in there if before(m, 1)[0] in mine] or there
    assert out, (n, sentence)
    return out

def whole(n, seen=()):
    t = notes[n]; m = POINTS.search(t)
    if a := AYAH.fullmatch(t):
        return "\n".join(f"{r}: " + " ".join(re.sub(r"\[\d+\]", "", said[f"{r.split(':')[0]}:{v}"][1]) for v in span(r)) for r in a[1].split(" and "))
    if not m or "footnote" not in m[0]: return t
    assert n not in seen, n
    ids = meant(n, m[0])
    return (t[:m.start()] + (m[0] + " " if OWN & {*ids} else "") + "\n".join(whole(x, (*seen, n)) for x in ids)).strip()

def span(r):                    # 7:163-166
    a, _, z = r.split(":")[1].partition("-"); return range(int(a), int(z or a) + 1)

if __name__ == "__main__":
    new = {n: whole(n) for n in notes}; changed = [n for n in notes if new[n] != notes[n]]
    for n in changed if "--list" in sys.argv else []:
        m = POINTS.search(notes[n]); ids = meant(n, m[0]) if m else []
        print(f"{home[n]} [{n}] …{' '.join(before(n, 5))} | {notes[n]}\n" + "".join(f"      {home[i]} [{i}] {' '.join(before(i, 2))} ({sum(home[x] == home[i] for x in notes)}): {whole(i)}\n" for i in ids))
    left = [(n, t) for n, t in new.items() if re.search(r"\bfootnotes?\b", t)]
    print(len(changed), "notes now say it themselves; still naming a footnote:", left)
    if "--list" not in sys.argv:
        for f, d in files.items():
            for k, v in d.items():
                if v[2]: v[2] = "\n".join(f"[{n}] {new[n]}" for n in notes if home[n] == k)
            f.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
