#!/usr/bin/env python3
"""Checks the site before it goes live.

1. No ranking claims in our own words: best, #1, top rated. A review quoted
   word for word (inside <figure class="review">) is the reviewer's, and
   stays as they wrote it. The site does say free and no ads: the owner wants
   it said (27 October 2026). The App Store text never does; that is checked
   in the app's store copy scripts, not here.
2. No em dashes, and not the word "illuminated" (say "painted in gold and
   blue": the owner found nobody knows the word).
3. The Quran shown on the site is the app's own text: the footer's Al-Qamar
   54:17 and the One ayah card's Al-Qadr 97:1 to 5, letter for letter against
   ayahs.json, and their English against Saheeh International
   (tr_en-saheeh.json), both in the app. No other Quran words are typed.
   Our own words do not make things act like people (SLOP below).
4. The five pages are what tools/build.py makes from src, today's pages name
   nothing of 5.1, and nothing in them breaks their own security rule.
   Privacy and Terms are the app's own words (legal.json), and may name what 5.1 uses.
5. The garden may move, but nothing enters on scroll: no reveal, no slide or
   fade in, no scroll-driven or smooth scrolling (DESIGN.md, Movement).
6. Every picture, film, font and page a page asks for is here.

    python3 tools/check_site.py

Exits 1 on any failure.
"""
import glob, html, json, os, re, sys

SITE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
# The app's text, read from its 4.0 branch in the app's repo (git show, so no
# checkout of it is needed; the 4.0 worktree may be gone after a merge).
APP_REPO = os.path.expanduser("~/Developer/HifzQuran")
APP_REFS = ("feature/illuminated", "main", "feature/ramadan-1448")

def app_json(name):
    import subprocess
    for ref in APP_REFS:
        r = subprocess.run(["git", "-C", APP_REPO, "show", f"{ref}:HifzQuran/Resources/{name}"], capture_output=True)
        if r.returncode == 0:
            return json.loads(r.stdout.decode("utf-8"))
    raise SystemExit(f"cannot read {name} from {APP_REPO} ({', '.join(APP_REFS)})")

WORDS = r"\b(best|top[- ]rated)\b|#1\b"
# Things that act like people or weather, and filler: DESIGN.md, Words.
SLOP = (r"\b(quietly|gently|simply|effortless\w*|seamless\w*|whisper\w*|elevat\w*|catch(es)? the light|(goes|stays?) quiet"
        r"|turns? dark|comes? down|wander\w*|breathes?|comes? alive|the app (knows|remembers|waits|understands))\b")


def visible(text):
    """Page text a visitor can read or a share card can show: everything but
    tags and comments, with attribute values kept (alt, content, aria-label)."""
    text = re.sub(r"<!--.*?-->", " ", text, flags=re.S)
    text = re.sub(r"<script\b(?![^>]*ld\+json)[^>]*>.*?</script>", " ", text, flags=re.S)
    text = re.sub(r"<style\b[^>]*>.*?</style>", " ", text, flags=re.S)
    attrs = " ".join(re.findall(r'(?:alt|content|aria-label|title)="([^"]*)"', text))
    body = re.sub(r"<[^>]+>", " ", text)
    return html.unescape(re.sub(r"\s+", " ", body + " " + attrs))

failed = False
def fail(msg):
    global failed
    failed = True
    print("FAIL", msg)

pages = sorted(glob.glob(f"{SITE}/*.html")) + [f"{SITE}/src/index.html", f"{SITE}/README.md"]
for path in pages:
    name = os.path.basename(path)
    raw = open(path, encoding="utf-8").read()
    if "—" in raw:
        fail(f"{name}: an em dash")
    if name.endswith(".html") and re.search(r"illuminat", visible(raw), flags=re.I):
        fail(f"{name}: the word illuminated (say painted in gold and blue)")
    if name in ("og-render.html",):
        continue
    if name.endswith(".html"):
        raw = re.sub(r'<figure class="review[^"]*"[^>]*>.*?</figure>', " ", raw, flags=re.S)
    text = visible(raw) if name.endswith(".html") else raw
    for m in re.finditer(WORDS, text, flags=re.I):
        ctx = text[max(0, m.start() - 50):m.end() + 50]
        fail(f"{name}: {m.group(0)!r} in ...{ctx}...")
    if name.endswith(".html"):
        own = visible(re.sub(r'<p class="en">.*?</p>', " ", raw, flags=re.S))
        for m in re.finditer(SLOP, own, flags=re.I):
            fail(f"{name}: {m.group(0)!r}, say plainly what happens: ...{own[max(0, m.start() - 50):m.end() + 50]}...")

# The footer's ayah is drawn with the letters of its page: the words the page has for it, all of them and in order.
want = " ".join(f"{ord(w['g']):x}" for l in app_json("mushaf_v4.json")[528]["l"] for w in l.get("w", []) if (w["s"], w["a"]) == (54, 17))
for name in ("ayah.svg", "ayah-2.svg"):
    if f"<!-- 54:17, page 529: {want} -->" not in open(f"{SITE}/assets/art/{name}", encoding="utf-8").read():
        fail(f"{name}: not the words of 54:17 on page 529")

# The Quran words: the footer's ayah, and the card of Al-Qadr, which is typed.
ayahs = app_json("ayahs.json")
saheeh = app_json("tr_en-saheeh.json")["verses"]
place = {(d["s"], d["a"]): k for k, d in enumerate(ayahs)}
for path in sorted(glob.glob(f"{SITE}/*.html")) + [f"{SITE}/src/index.html"]:
    name = os.path.relpath(path, SITE)
    raw = open(path, encoding="utf-8").read()
    typed = [((54, 17), m) for m in re.findall(r'<figure class="foot-ayah">.*?</figure>', raw, flags=re.S)]
    card = re.findall(r'<div class="ayah[^"]*" data-ayah="(\d+):(\d+)">(.*?)</div>', raw, flags=re.S)
    typed += [((int(a), int(b)), m) for a, b, m in card]
    for (surah, ayah), m in typed:
        ar = re.search(r'<p class="ar"[^>]*>([^<]*)</p>|<picture lang="ar".*? alt="([^"]*)"', m); ar = ar.group(1) or ar.group(2)
        en = re.search(r'<p class="en">([^<]*)</p>', m).group(1)
        if ar != ayahs[place[surah, ayah]]["u"].strip():
            fail(f"{name}: the Arabic of {surah}:{ayah} is not the app's")
        if html.unescape(en) != saheeh[place[surah, ayah]]:
            fail(f"{name}: the English of {surah}:{ayah} is not Saheeh's")
        raw = raw.replace(m, "")
    if card and [(int(a), int(b)) for a, b, _ in card] != [(97, k) for k in range(1, 6)]:
        fail(f"{name}: the One ayah card is not Al-Qadr, 1 to 5, in order")
    if re.search(r'lang="ar"[^>]*>[^<]*[\u064b-\u0652\u06d6-\u06ed][^<]*<', raw):
        fail(f"{name}: vowelled Arabic outside the checked ayat")

# The pages are the ones their sources make, and says nothing before its day.
import build
want = re.search(r"Made by tools/build\.py (.*?) from", open(f"{SITE}/index.html", encoding="utf-8").read()).group(1).split()
for path in sorted(glob.glob(f"{SITE}/src/*.html")):
    name = os.path.basename(path)
    page = open(f"{SITE}/{name}", encoding="utf-8").read()
    if page != build.build(want, open(path, encoding="utf-8").read(), name):
        fail(f"{name} is not what src/{name} makes: run tools/build.py " + " ".join(want))
    if "now" in want and name != "privacy.html" and re.search(r"shots/51-|\b5\.1\b|\b101 duas|\b34\b|mp3quran|suhoor alarm for", page):
        fail(f"{name} speaks of 5.1 before it is live")
    if re.search(r"""\sstyle=["']|\son[a-z]+=["']""", page):
        fail(f"{name}: a style or a script inside a tag, which the page's own security rule stops")

# Privacy and Terms say what the app's own page says.
if json.load(open(f"{SITE}/src/legal.json", encoding="utf-8")) != app_json("legal.json"):
    fail("src/legal.json is not the app's: copy HifzQuran/Resources/legal.json again")

for name in ("styles.css", "site.js", "garden.js"):
    code = open(f"{SITE}/assets/{name}", encoding="utf-8").read()
    for word in ("scroll-behavior", "animation-timeline", "@starting-style", "translateY", "reveal", "fadeIn", "slideIn"):
        if word in code:
            fail(f"{name}: {word}, something that enters on scroll")
    if name == "styles.css" and "prefers-reduced-motion" not in code:
        fail("styles.css: nothing rests with Reduce Motion")

for path in sorted(glob.glob(f"{SITE}/*.html")) + [f"{SITE}/src/index.html"]:
    raw = re.sub(r"<!--(?!\[).*?-->", " ", open(path, encoding="utf-8").read(), flags=re.S)
    urls = re.findall(r'(?:src|href|poster|content)="([^"]+)"', raw)
    urls += [u.split()[0] for s in re.findall(r'(?:srcset|imagesrcset)="([^"]+)"', raw) for u in s.split(",")]
    for u in urls:
        u = u.replace("https://quranpages.org/", "/").split("?")[0].split("#")[0]
        if re.match(r"/?(assets/|\w+\.html$)", u) and not os.path.exists(f"{SITE}/{u.lstrip('/')}"):
            fail(f"{os.path.basename(path)}: {u} is not here")

print("site check:", "FAILED" if failed else "all clear")
sys.exit(1 if failed else 0)
