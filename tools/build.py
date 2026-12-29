#!/usr/bin/env python3
"""Writes the pages from src, for the version of the app that is live, in every language of the site.

    python3 tools/build.py now           # what is in the stores today (4.9 and Android 5.0)
    python3 tools/build.py 5.1           # the day 5.1 is live on both stores
    python3 tools/build.py 5.1 try       # the same, with the leaf that opens the demo in /try/

In src a part for one version stands between <!--[now]--> and
<!--[/now]-->, <!--[5.1]--> and <!--[/5.1]-->, <!--[try]--> and <!--[/try]-->
(<!--[no try]--> while the demo is not in). The parts not asked for are left
out of the page, so nothing there speaks of what is not live. A part for some
languages names them: <!--[en ar]--> and <!--[/en ar]-->.

English is src itself, at the root. The other languages are the same pages in a
folder each (/ar/, /ur/ ...): src/words/<language>.json gives every English
sentence its own, and the build stops at one that has none. The two passages of
the Quran come with a translation out of the app (src/words/quran.json). A
picture with words of the app in it is taken from assets/shots/<language>/.
Which language a visitor sees first is decided in PICK, on the visitor's own
phone: nothing is asked of any other address.

The words of Privacy and Terms are the app's own (HifzQuran/Resources/legal.json, copied to src/legal.json).
They are changed there, never here.

Every page also gets a Content-Security-Policy: the browser takes nothing from
another address and runs no script but the site's own files and the lines in
the head, which it knows by their hash.

The icon is new in 5.1 too, and all pages use it: its files and the share
picture are copied from src/img to assets/img.
"""
import base64, datetime, glob, hashlib, html, json, os, re, shutil, sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SITE = "https://quranpages.org/"
PARTS = ("now", "5.1", "try", "no try")
NAMES = {"en": "English", "ar": "العربية", "ur": "اردو", "fr": "Français", "id": "Bahasa Indonesia", "es": "Español"}
RTL = ("ar", "ur")
GLOBE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.4"/><ellipse cx="12" cy="12" rx="4.2" ry="9.4"/><path d="M2.6 12h18.8M4.1 7h15.8M4.1 17h15.8"/></svg>'      # a sign, not a word: whoever cannot read the page still finds the menu
LANGUAGE = {"en": "Language", "ar": "اللغة", "ur": "زبان", "fr": "Langue", "id": "Bahasa", "es": "Idioma"}
MONTHS = {"ar": "يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر", "ur": "جنوری فروری مارچ اپریل مئی جون جولائی اگست ستمبر اکتوبر نومبر دسمبر",
          "fr": "janvier février mars avril mai juin juillet août septembre octobre novembre décembre", "id": "Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember",
          "es": "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre"}

# Where a visitor who comes from outside goes first: to the language chosen here before; else to the phone's own, if the site has it; else to
# the language of the country, by the phone's clock (its time zone). A visitor who walks about in the site is left alone.
COUNTRY = {"ar": "Asia/ Riyadh Dubai Kuwait Qatar Bahrain Muscat Aden Baghdad Amman Damascus Beirut Hebron Gaza Africa/ Cairo Tripoli Tunis Algiers Casablanca El_Aaiun Khartoum Nouakchott",
           "ur": "Asia/ Karachi", "id": "Asia/ Jakarta Pontianak Makassar Jayapura",
           "fr": "Europe/ Paris Monaco Africa/ Dakar Abidjan Bamako Conakry Niamey Ouagadougou Lome Porto-Novo Douala Libreville Ndjamena Brazzaville Kinshasa Lubumbashi Djibouti Indian/ Comoro Antananarivo Reunion Mayotte America/ Martinique Guadeloupe Cayenne Pacific/ Noumea Tahiti",
           "es": "Europe/ Madrid Africa/ Ceuta Malabo Atlantic/ Canary America/ Mexico_City Monterrey Merida Cancun Tijuana Hermosillo Chihuahua Bogota Lima Caracas Santiago Buenos_Aires Argentina/Buenos_Aires Argentina/Cordoba Montevideo Asuncion La_Paz Guayaquil Guatemala El_Salvador Tegucigalpa Managua Costa_Rica Panama Havana Santo_Domingo Puerto_Rico"}


def pick(langs):
    where = {}
    for l in langs[1:]:
        for z in COUNTRY[l].split():
            if z.endswith("/"): region = z
            else: where[region + z] = l
    return ('(function(){try{if(document.referrer.indexOf(location.origin+"/")===0)return;var L=%s,Z=%s,mine=(navigator.languages||[navigator.language]).map(function(x){return x.slice(0,2).toLowerCase().replace("in","id")}),'
            'z=Intl.DateTimeFormat().resolvedOptions().timeZone,to=localStorage.getItem("lang")||(L.indexOf(mine[0])>0?mine[0]:Z[z]||(mine[0]!=="en"&&mine.filter(function(x){return L.indexOf(x)>-1})[0]));'
            'if(L.indexOf(to)>0)location.replace(new URL(to+"/"+location.pathname.split("/").pop(),location.href).href+location.search+location.hash)}catch(e){}})();'
            % (json.dumps(langs, separators=(",", ":")), json.dumps(where, separators=(",", ":"))))


def address(lang, name):
    return ("" if lang == "en" else lang + "/") + ("" if name == "index.html" else name)


def menu(lang, langs, name):
    up = "" if lang == "en" else "../"
    row = lambda l: f'<li><a href="{(up + address(l, name)) or "./"}" lang="{l}" hreflang="{l}"' + (' aria-current="true"' if l == lang else "") + f">{NAMES[l]}</a></li>"
    return f'<details class="lang"><summary aria-label="{LANGUAGE[lang]}: {NAMES[lang]}">{GLOBE}</summary><div class="menu"><ul>' + "".join(map(row, langs)) + "</ul></div></details>"


def words(part, lang):
    legal = json.load(open(f"{ROOT}/src/legal.json", encoding="utf-8")); day = datetime.date.fromisoformat(legal["updated"]); mail = "contact@bluetomatostudio.com"
    month = f"{day:%B}" if lang == "en" else MONTHS[lang].split()[day.month - 1]; of = " de " if lang == "es" else " "
    out = f'  <p class="updated"><time datetime="{day}">{day.day}{of}{month}{of}{day.year}</time></p>\n'
    for head, *paragraphs in legal[lang][part]:
        out += f"\n  <h2>{html.escape(head)}</h2>\n" + "".join(f"  <p>{html.escape(p, quote=False)}</p>\n" for p in paragraphs).replace(mail, f'<a href="mailto:{mail}">{mail}</a>')
    return out.rstrip("\n")


# What stays as it is in every language: names, addresses, signs, and words that are in another language already.
SAME = re.compile(r"[\W\d_]*|Quran Pages|© 2026 Blue Tomato Studio LLC|contact@bluetomatostudio\.com|https?:.*|#\w+|app-id=.*|website|summary_large_image|width=.*|[\d.]+")


class Untold(Exception): pass


def translate(src, lang, given):
    """Every sentence of the page in another language. A paragraph with a link or a button's name in it is one sentence, tags and all."""
    kept, missing = [], []

    def keep(s): kept.append(s); return f"\ue000{len(kept) - 1}\ue001"

    def say(s):
        k = re.sub(r"\s+", " ", s).strip()
        if k in given: return given[k]
        if not SAME.fullmatch(html.unescape(k)): missing.append(k)
        return s


    # comments, scripts (but not what the app is), names, and anything that is marked with its own language
    src = re.sub(r"<!--.*?-->|<script\b.*?</script>|<bdi\b.*?</bdi>|<(p|picture|blockquote)\b[^>]*\slang=.*?</\1>|<p class=\"en\">.*?</p>", lambda m: keep(re.sub(r'("description": )"(.*?)"', lambda d: f'{d[1]}"{say(d[2])}"', m[0])), src, flags=re.S)
    src = re.sub(r"(<(p|li|summary)\b[^>]*>)(.*?)(</\2>)", lambda m: m[1] + keep(say(m[3])) + m[4], src, flags=re.S)
    src = re.sub(r">([^<>]*[^\s<>][^<>]*)<", lambda m: ">" + (m[1] if re.fullmatch(r"\s*(\ue000\d+\ue001\s*)+", m[1]) else m[1].replace(m[1].strip(), say(m[1]).strip())) + "<", src)
    src = re.sub(r'\b(alt|content|aria-label|data-name|data-ref|data-again)="([^"]+)"', lambda m: f'{m[1]}="{say(m[2])}"', src)
    if missing: raise Untold(lang, *dict.fromkeys(missing))
    while "\ue000" in src: src = re.sub(r"\ue000(\d+)\ue001", lambda m: kept[int(m[1])], src)
    return src


def before_spanish(given):
    """4.9 is not in Spanish: until 5.1 the Spanish pages name each button in English, as the app shows it."""
    tag = r"<(strong|em)>(?!free forever)(.*?)</\1>"; plain = {"pestaña Salat": "pestaña Salah", "pestaña Corán": "pestaña Quran", "vista Aleyas": "vista Ayat", "junto a Repetir": "junto a Repeat", "3 veces cada una": "each 3 times", "Claro u Oscuro": "Light o Dark"}
    out = {}
    for en, es in given.items():
        names = iter([m[0] for m in re.finditer(tag, en)])
        es = re.sub(tag.replace("free forever", "gratis para siempre"), lambda m: next(names), es)
        for a, b in plain.items(): es = es.replace(a, b)
        assert next(names, None) is None, en
        out[en] = es
    return out


def quran(src, lang):
    """The two passages with the app's translation in this language. Arabic needs none."""
    q = json.load(open(f"{ROOT}/src/words/quran.json", encoding="utf-8")).get(lang)
    src = re.sub(r'(data-ayah="(\d+:\d+)">.*?)<p class="en">.*?</p>', lambda m: m[1] + (f'<p class="en">{html.escape(q[m[2]], quote=False)}</p>' if q else ""), src, flags=re.S)
    return re.sub(r'\n *<p class="en">And We have certainly.*?</p>', f'\n  <p class="en">{html.escape(q["54:17"], quote=False)}</p>' if q else "", src)


def pictures(src, lang):
    """The picture, the film or the map of its gold that is made for this language, where there is one."""
    own = lambda kind, name: f"{lang}/{name}" if os.path.exists(f"{ROOT}/assets/{kind}/{lang}/{name}") else name
    src = re.sub(r"\bassets/shots/([\w.-]+)", lambda m: "assets/shots/" + own("shots", m[1]), src)
    def size(m):
        from PIL import Image
        w, h = Image.open(f"{ROOT}/{m[2]}").size; return f'{m[1]}{m[2]}{m[3]}width="{w}" height="{h}"'
    src = re.sub(rf'(<(?:img|source)\b[^>]*?src(?:set)?=")(assets/shots/{lang}/[\w.-]+)("[^>]*?)width="\d+" height="\d+"', size, src)
    # the two store buttons are the stores' own, in this language, and each is as wide as its words
    def badge(m):
        if m[1].endswith(".svg"): w, h = map(float, re.search(r'<svg\b[^>]*?viewBox="0 0 ([\d.]+) ([\d.]+)"', open(f"{ROOT}/assets/img/{lang}/{m[1]}", encoding="utf-8").read()).groups()); w, h = round(w / h * 54), 54
        else:
            from PIL import Image
            w, h = Image.open(f"{ROOT}/assets/img/{lang}/{m[1]}").size
        return f'assets/img/{lang}/{m[1]}" width="{w}" height="{h}"'
    src = re.sub(r'assets/img/(app-store-black\.svg|google-play\.png)" width="\d+" height="\d+"', badge, src)
    return re.sub(r'\b(data-mat(?:-s)?)="([\w-]+)"', lambda m: f'{m[1]}="{own("mat", m[2] + ".webp")[:-5]}"', src)


def build(want, src, name="index.html", lang="en"):
    langs = list(NAMES); parts = [*want, *([] if "try" in want else ["no try"])]
    marks = sorted(set(re.findall(r"<!--\[([^/\]][^\]]*)\]-->", src)), key=lambda p: p not in PARTS)
    for p in marks:
        on = p in parts if p in PARTS else lang in p.split(); assert p in PARTS or set(p.split()) <= set(NAMES), p
        src = re.sub(rf"\n?<!--\[{re.escape(p)}\]-->(.*?)<!--\[/{re.escape(p)}\]-->", (lambda m: m.group(1).rstrip("\n") if m.group(1).startswith("\n") else m.group(1)) if on else "", src, flags=re.S)
    assert "<!--[" not in src, "a part is not closed"
    if lang != "en" and name != "404.html":
        given = json.load(open(f"{ROOT}/src/words/{lang}.json", encoding="utf-8"))
        src = pictures(quran(translate(src, lang, before_spanish(given) if lang == "es" and "now" in want else given), lang), lang)
        src = src.replace("https://apps.apple.com/us/", "https://apps.apple.com/").replace("id=com.hifzquran.app", f"id=com.hifzquran.app&amp;hl={lang}")
        src = src.replace('<html lang="en">', f'<html lang="{lang}"' + (' dir="rtl"' if lang in RTL else "") + ">", 1).replace('href="/"', 'href="./"')
        src = re.sub(rf'({re.escape(SITE)})({re.escape("" if name == "index.html" else name)}")', rf"\1{lang}/\2", src)
        if os.path.exists(f"{ROOT}/src/img/{lang}/og.jpg"): src = src.replace("assets/img/og.jpg", f"assets/img/{lang}/og.jpg")
        src = re.sub(r'(["\s])(assets/|try/)', r"\1../\2", src)
        face = {"ar": "Amiri", "ur": "Nastaliq"}.get(lang)
        if face: src = src.replace('<link rel="preload" href="../assets/fonts/Alegreya.woff"', f'<link rel="preload" href="../assets/fonts/{face}.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="preload" href="../assets/fonts/Alegreya.woff"', 1)
    src = re.sub(r"<!--words (\w+)-->", lambda m: words(m[1], lang), src).replace("<!--languages-->", menu(lang, langs, name))
    keep = r"(?<=\bA[a-z])-(?=[A-Z])|(?<=\bA[a-z][a-z])-(?=[A-Z])|(?<=\bEl)-(?=[A-Z])|(?<=15)-(?=line)" + (r"|(?<=\w)-(?=(?:t-)?(?:il|elle|nous|vous|ci|là)s?\b|t-)" if lang == "fr" else "")
    head, end, body = src.partition("</head>")      # 15-line, Al-Qur’an, the names of the surahs and a French question stay on one line
    src = head + end + re.sub(r">[^<]+<", lambda m: re.sub(keep, "-&#8288;", m[0]).replace("Y a-", "Y\u00a0a-"), body)
    src = re.sub(r"(\S) (97:(?:1|\{n\})|54:17)", "\\1\u00a0\\2", src)      # a surah and its number stay on one line
    if "<!--others-->" in src:
        others = [f'<link rel="alternate" hreflang="{l}" href="{SITE}{address(l, name)}">' for l in langs] + [f'<link rel="alternate" hreflang="x-default" href="{SITE}{address("en", name)}">']
        src = src.replace("<!--others-->", "\n".join(others + ([f"<script>{pick(langs)}</script>"] if lang == "en" else [])))
    own = " ".join(f"'sha256-{base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()}'" for s in re.findall(r"<script>(.*?)</script>", src, flags=re.S))
    src = src.replace('<meta charset="utf-8">', f"""<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' {own}; object-src 'none'; base-uri 'none'; form-action 'none'">""", 1)
    return src.replace("<!DOCTYPE html>", f"<!DOCTYPE html>\n<!-- Made by tools/build.py {' '.join(want)} from src/{name}" + ("" if lang == "en" else f" and src/words/{lang}.json") + ". Edit that, not this. -->", 1)


def pages(want):
    """Every page of the site: its path and what it says."""
    out = {}
    for path in sorted(glob.glob(f"{ROOT}/src/*.html")):
        name = os.path.basename(path); src = open(path, encoding="utf-8").read()
        for lang in ["en"] if name == "404.html" else NAMES:
            out[("" if lang == "en" else lang + "/") + name] = build(want, src, name, lang)
    return out


def sitemap(out):
    day = re.search(r"<lastmod>(.*?)<", open(f"{ROOT}/sitemap.xml", encoding="utf-8").read())[1]
    rows = "".join(f"  <url><loc>{SITE}{p.removesuffix('index.html')}</loc><lastmod>{day}</lastmod></url>\n" for p in sorted(out, key=lambda p: (p.count("/"), p)) if p != "404.html")
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{rows}</urlset>\n'


if __name__ == "__main__":
    want = sys.argv[1:]
    if not want or set(want) - {"now", "5.1", "try"} or ("now" in want) == ("5.1" in want):
        sys.exit("say which version: now or 5.1, then try if the demo is in")
    try: out = pages(want)
    except Untold as e: sys.exit("no words yet in src/words for\n  " + "\n  ".join(e.args))
    out["sitemap.xml"] = sitemap(out)
    for path, text in out.items():
        os.makedirs(os.path.dirname(f"{ROOT}/{path}"), exist_ok=True)
        open(f"{ROOT}/{path}", "w", encoding="utf-8").write(text)
    shutil.copytree(f"{ROOT}/src/img", f"{ROOT}/assets/img", dirs_exist_ok=True)
    print("the pages are", " ".join(want))
