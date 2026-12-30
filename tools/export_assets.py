#!/usr/bin/env python3
"""Cuts the site's pictures out of the store kit's real screens, and makes the films light enough for a page.

    python3 tools/export_assets.py [name ...]      # no name: every picture
    python3 tools/export_assets.py films           # the films (slow, one at a time)
    python3 tools/export_assets.py paint           # the opening pages before they are painted, and the order of the painting
    python3 tools/export_assets.py widgets         # the widgets of the version before 5.1
    python3 tools/export_assets.py home            # the widgets of 5.1
    python3 tools/export_assets.py langs           # the pictures with words in them, in every language of the site
    python3 tools/export_assets.py langfilms       # the films in every language
    python3 tools/export_assets.py icon            # the icon of 5.1, for src/img
    CAPTURES=/some/folder python3 tools/export_assets.py new    # everything of 5.1, from a folder of screens

Every picture is a screen of the app, whole or cut along the edge of a printed
page, never through a word. The store kit and the notes folder are only read.
The 51- pictures are the app's look from 5.1, and the ones on the site (see README, Two versions of the front page).

A picture whose gold should catch the light also gets a small map of where the gold
is (assets/mat/<name>.webp, white on black), found by its colour. The ink is never in it.
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw

KIT = os.path.expanduser("~/hifz-wt-store-41/AppStore")
MINE = os.path.expanduser("~/Library/Application Support/Claude/side-session-notes/local_2dcce44a-993b-44dd-8c09-1a56375c42a4/site-5.1-screens")     # taken for the site itself
OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "shots"))

PAGE = (22, 232, 1298, 2692)           # a page and its margins on a 1320 x 2868 iPhone
# name: (screen, cut or None, width in pixels)
PICTURES = {
    "book": (f"{KIT}/shots/ipad/pad_spread.png", (236, 70, 2515, 2064), 1640),
    "book-1": (f"{KIT}/shots/ipad/pad_spread.png", (1376, 70, 2515, 2064), 820),      # its right page, for a phone
    "book-m": (f"{KIT}/shots/ipad/pad_spread.png", (236, 70, 2515, 2064), 900),
    "madina": (f"{KIT}/store51/raw/yasin.png", PAGE, 900),
    "repeat": (f"{KIT}/shots/02_repeat.png", None, 720),
    "meaning": (f"{KIT}/shots/ipad/pad_meaning.png", None, 2000),
    "meaning-s": (f"{KIT}/shots/duo-inner/pad_meaning.png", (1560, 90, 2590, 1556), 800),
    "salah": (f"{KIT}/shots/06_salah.png", None, 680),
    "dua": (f"{KIT}/store51/raw/dua.png", None, 720),
    "dua-evening": (f"{KIT}/shots/android/08_dua.png", None, 720),
    "night": (f"{KIT}/shots/ipad/pad_night.png", (236, 74, 2592, 2044), 2100),
    "night-m": (f"{KIT}/shots/ipad/pad_night.png", (236, 74, 2592, 2044), 1200),
    "night-s": (f"{KIT}/shots/ipad/pad_night.png", (1420, 74, 2592, 2044), 800),
    "pen": (f"{KIT}/shots/ipad/pad_pen.png", None, 1100),
    # 5.1 in its new letter: the store and video sessions' own screens (iPhone 132). The pen, the evening duas and the
    # widgets (WIDGETS) were taken for the site from iPhone 139
    "51-mulk": (f"{MINE}/en/repeat/idle.png", None, 800), "51-ramadan": (f"{KIT}/store51/rawe/ram12.png", None, 800),
    "51-salah": (f"{KIT}/store51/rawe/salah.png", None, 640), "51-dua": (f"{KIT}/store51/rawe/dua.png", None, 640), "51-dua-evening": (f"{MINE}/dua-evening.png", None, 640),
    "51-meaning": (f"{KIT}/store51/rawe/ipad/wmean.png", None, 2000), "51-pen": (f"{MINE}/pen.png", None, 1100), "51-meaning-s": (f"{KIT}/store51/rawe/duoi/wmean.png", (274, 40, 1410, 1952), 800),
    "51-duo": (f"{KIT}/video51/raw/en/duo/mul0.png", None, 1900),
    "51-day-m": (f"{KIT}/video51/raw/plain/iphone/nurlight.png", None, 900), "51-night-m": (f"{KIT}/video51/raw/plain/iphone/nurnight.png", None, 900),
}
ISLAND = ("51-mulk", "51-ramadan", "51-salah", "51-dua", "51-dua-evening")      # a screenshot leaves the island out, a phone does not
# name: (film, width, the second its still picture is taken from)
FILMED = "/tmp/site-films"             # where tools/site_film.py leaves them
# "film" is the launch film of November, from the site before this one. It leaves the site when 5.1 is live.
FILMS = {"film": (f"{FILMED}/film.mkv", 864, 12.6), "51-film": (f"{FILMED}/iphone.mkv", 720, 1.95), "51-film-wide": (f"{FILMED}/ipad.mkv", 1200, 1.6)}

# ---- 5.1 as it looks on 23 December: screens of the joined build go in CAPTURES under these names ----
CAP = os.environ.get("CAPTURES", "")
ART = os.path.expanduser("~/hifz-wt-ramadan-1448/HifzQuran/Resources/Illumination")      # only read
OPEN = {"m": ("madani", 255), "c": ("classic", 255), "i": ("indopak", 231)}         # the opening pages, and where the painting stands in them
NEW = {f"51-{k}{n}": (f"new_{p}_light_{n}.png", (0, y, 1080, y + 2000), 800) for k, (p, y) in OPEN.items() for n in (1, 2)}
GLINT = ("book", "book-1", "51-m1", "51-m2", "51-c1", "51-c2", "51-i1", "51-i2", "51-mulk", "51-meaning", "51-pen", "51-salah", "51-dua", "51-dua-evening", "51-duo", "dua", "dua-evening", "duo-spread")
INK = {"51-pen": (731, 300, 995, 380)}     # the marker over an ayah is ink, not gold: no light moves over it


def gold(im, w):
    """Where the gold is, by its colour: yellow brown, clearly coloured, not dark."""
    a = np.asarray(im.convert("RGB")).astype(np.float32) / 255; hi, lo = a.max(2), a.min(2); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    sat = (hi - lo) / np.maximum(hi, 1e-3); warm = (g - b) / np.maximum(r - b, 1e-3)                # 1 is yellow, 0 is red
    m = np.clip((sat - .19) / .12, 0, 1) * np.clip((hi - .5) / .15, 0, 1) * np.clip((warm - .5) / .12, 0, 1) * np.clip((1.02 - warm) / .06, 0, 1) * (r >= g)
    return Image.fromarray((m * 255).astype(np.uint8)).resize((w, round(im.height * w / im.width)), Image.LANCZOS)


def new():
    mat = f"{OUT}/../mat"; os.makedirs(mat, exist_ok=True)
    for name, (src, cut, w) in NEW.items():
        im = Image.open(f"{CAP}/{src}").convert("RGB"); im = im.crop(cut) if cut else im
        im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f"{OUT}/{name}.webp", quality=74, method=6); print(kb(f"{OUT}/{name}.webp"))
        if name in ("51-c1", "51-c2"):                                                              # the same page before its marbling is poured
            tmp = f"{CAP}/pour.png"; subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{ART}/il_marble_pour_{name[-1]}.mp4", "-frames:v", "1", tmp], check=True)
            x0, y0, x1, y1 = POUR; bare = Image.open(tmp).convert("RGB").resize((x1 - x0, y1 - y0), Image.LANCZOS); keep = im.copy(); im.paste(bare, (x0, y0), round_mask(bare.size, 62))
            hole = Image.new("L", im.size, 0); [ImageDraw.Draw(hole).polygon(h, fill=255) for h in HOLES]; im.paste(keep, (0, 0), hole)
            im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f"{OUT}/{name}-bare.webp", quality=70, method=6); print(kb(f"{OUT}/{name}-bare.webp"))
            subprocess.run(["nice", "ffmpeg", "-v", "error", "-y", "-i", f"{ART}/il_marble_pour_{name[-1]}.mp4", "-vf", "scale=480:-2:flags=lanczos,format=yuv420p", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "30", "-movflags", "+faststart", f"{OUT}/{name}-pour.mp4"], check=True); print(kb(f"{OUT}/{name}-pour.mp4"))
    s = Image.new("RGB", (6 * 180, 5 * 180))                                                        # the picture of thirty pieces before it is painted: six across, five down
    for k in range(30): s.paste(Image.open(f"{ART}/il_rtile_{k + 1:02d}_sketch.jpg").convert("RGB").resize((180, 180), Image.LANCZOS), (k % 6 * 180, k // 6 * 180))
    s.save(f"{OUT}/51-thirty-sketch.webp", quality=72, method=6); print(kb(f"{OUT}/51-thirty-sketch.webp"))


# The widgets, cut out of a whole Home Screen (three times the phone's points): (screen, corner, {name: box})
WIDGETS = {"": (f"{KIT}/store51/raw/widgets.png", 103, {"widget-day": (114, 402, 1206, 1548), "widget-next": (114, 1620, 624, 2130), "widget-date": (696, 1620, 1206, 2130)}),
           "51-widget-day": (f"{MINE}/widget-medium.png", 102, {"51-widget-day": (48, 360, 1140, 870)}), "51-widget-next": (f"{MINE}/widget-small.png", 102, {"51-widget-next": (48, 360, 558, 870)}),
           "51-widget-quran": (f"{MINE}/widget-quran.png", 102, {"51-widget-quran": (57, 984, 567, 1494)})}


def widgets(which):
    """Each widget by itself, with the round corner iOS gives it (a superellipse with the exponent 2.6)."""
    src, R, boxes = WIDGETS[which]; screen = Image.open(src).convert("RGB")
    for name, box in boxes.items():
        im = screen.crop(box); w, h = im.size; y, x = (np.mgrid[0:h * 4, 0:w * 4] + .5) / 4
        out = (np.maximum(np.maximum(R - x, x - w + R), 0) / R) ** 2.6 + (np.maximum(np.maximum(R - y, y - h + R), 0) / R) ** 2.6
        im.putalpha(Image.fromarray(((out <= 1).reshape(h, 4, w, 4).mean((1, 3)) * 255).astype(np.uint8)))
        to = 1048 if w > 900 else 492; im.resize((to, round(h * to / w)), Image.LANCZOS).save(f"{OUT}/{name}.webp", quality=88, method=6); print(kb(f"{OUT}/{name}.webp"))


# The painted panel of the Classic page in its picture, and the two places in it that hold words: they come
# from the page itself and are never covered. The same shapes are AROUND in site.js.
POUR = (32, 108, 1048, 1893)
HOLES = (((196, 448), (884, 448), (914, 478), (914, 1382), (884, 1412), (196, 1412), (166, 1382), (166, 478)), ((305, 278), (375, 227), (715, 227), (785, 278), (715, 329), (375, 329)))


def round_mask(size, r):
    m = Image.new("L", size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), r, fill=255); return m


def mats():
    mat = f"{OUT}/../mat"; os.makedirs(mat, exist_ok=True)
    for name in GLINT:
        im = Image.open(f"{OUT}/{name}.webp").convert("RGB")
        if name in INK: ImageDraw.Draw(im).rectangle(INK[name], fill=(0, 0, 0))
        gold(im, min(im.width, 640 if im.width < 1300 else 1100)).convert("RGB").save(f"{mat}/{name}.webp", quality=50, method=6); print(kb(f"{mat}/{name}.webp"))


# Where the app's painting stands in the picture of an opening page: (painting, x, y, width) in the picture's pixels.
PAINT = {"book": (("il_opening_2", 76, 92, 707), ("il_opening_1", 857, 93, 708)),
         "51-m1": (("il_opening_1", 38, 95, 724),), "51-m2": (("il_opening_2", 38, 95, 724),),
         "51-i1": (("il_mughal_opening", 24, 80, 753),), "51-i2": (("il_mughal_opening", 24, 80, 753),)}


def paint():
    """The app paints its opening pages stem by stem, in the order its time maps give. For each picture here: the page
    with only its ground and its words (-bare), and that order (-time, black where nothing is painted). The words are
    the page's own in both pictures, and stand where the order is black, so nothing is ever drawn over them."""
    from scipy import ndimage as ndi
    for name, arts in PAINT.items():
        page = Image.open(f"{OUT}/{name}.webp").convert("RGB"); done = np.asarray(page).astype(np.float32); bare = done.copy(); when = np.zeros(done.shape[:2], np.float32)
        for art, x, y, w in arts:
            t = Image.open(f"{ART}/{art}_time.png").convert("L"); size = (w, round(w * t.height / t.width)); box = np.s_[y:y + size[1], x:x + w]
            a, b = (np.asarray(Image.open(f"{ART}/{art}{e}.jpg").convert("RGB").resize(size, Image.LANCZOS)).astype(np.float32) for e in ("", "_base"))
            t = ndi.grey_dilation(np.asarray(t).astype(np.float32), 5); t = np.asarray(Image.fromarray(t).resize(size, Image.BILINEAR))
            on = ndi.binary_dilation(np.abs(a - b).max(2) > 14, iterations=4) & (ndi.gaussian_filter(np.abs(done[box] - a).mean(2), 5) < 100); edge = ndi.gaussian_filter(on.astype(np.float32), .8)[..., None]
            bare[box] = done[box] * (1 - edge) + b * edge; when[box] = np.where(ndi.binary_dilation(on, iterations=2), 24 + t * 231 / 255, 0)
        for part, im, w, q in (("bare", bare, page.width, 66), ("time", np.repeat(when[..., None], 3, 2), page.width * 3 // 4, 60)):
            i = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)); i.resize((w, round(i.height * w / i.width)), Image.LANCZOS).save(f"{OUT}/{name}-{part}.webp", quality=q, method=6); print(kb(f"{OUT}/{name}-{part}.webp"))


def card():
    """The One ayah card's border and the rosette on it, cut out of the real screen. card.webp is drawn as a border-image: a corner of
    SLICE pixels, then four flowers that repeat."""
    art, c, t = f"{OUT}/../art", 219, 449; im = Image.open(f"{KIT}/store51/rawd/one152.png").convert("RGB"); a = np.asarray(im.crop((48, 552, 1272, 1452))).astype(np.float32)
    low, side = a[::-1][:c], a[c:c + t]; b = np.zeros((2 * c + t, 2 * c + t, 3), np.float32); b[:] = a[450, 612]
    b[:c, :c], b[:c, -c:] = a[:c, :c], a[:c, -c:]; b[-c:, :c], b[-c:, -c:] = a[-c:, :c], a[-c:, -c:]
    b[-c:, c:-c] = a[-c:, c:c + t]; b[:c, c:-c] = low[:, c:c + t]; b[c:-c, :c] = side[:, :c]; b[c:-c, -c:] = side[:, -c:]
    blue, paper = np.array([31, 52, 121.]), a[2, 2]; far = ((paper - b) * (paper - blue)).sum(2) / ((paper - blue) ** 2).sum()       # 0 on the paper round the card, 1 on its blue
    from scipy import ndimage as ndi
    lab, _ = ndi.label(far < .9); out = np.isin(lab, [lab[0, 0], lab[0, -1], lab[-1, 0], lab[-1, -1]]); alpha = np.where(out, np.clip(far, 0, 1), 1); b[out] = blue
    mid, _ = ndi.label(np.abs(b - b[443, 443]).max(2) < 40); b[ndi.binary_fill_holes(mid == mid[443, 443])] = b[443, 443]               # no words of the screen
    Image.fromarray(np.dstack([b, alpha * 255]).clip(0, 255).astype(np.uint8), "RGBA").save(f"{art}/card.webp", quality=88, method=6); print(kb(f"{art}/card.webp"), b.shape)
    r = np.asarray(im.crop((609, 528, 711, 630))).astype(np.float32); y, x = np.mgrid[0:102, 0:102] - 50.5; d = np.hypot(x, y); dark = r.max(2) < 75; keep = ndi.binary_fill_holes(dark & (d < 51) & (d > 40) | (d <= 41)); keep = ndi.binary_opening(keep, iterations=1)
    r[d < 30] = (255, 253, 246); Image.fromarray(np.dstack([r, ndi.gaussian_filter(keep.astype(np.float32), .6) * 255]).clip(0, 255).astype(np.uint8), "RGBA").save(f"{art}/rosette.webp", quality=90, method=6); print(kb(f"{art}/rosette.webp"))


def ayah():
    """Al-Qamar 54:17 as it stands on page 529 of the Madina print, in the letters of that page: the app's own page font, every layer in one
    ink and the words side by side as cut, as the app's plain page has them (MushafGlyph.swift). After them the page's own ayah mark, its
    lines and its number in gold. On one line, and on two for a phone."""
    from fontTools.ttLib import TTFont
    from fontTools.pens.svgPathPen import SVGPathPen
    from fontTools.pens.transformPen import TransformPen
    from fontTools.pens.boundsPen import BoundsPen
    app = os.path.expanduser("~/hifz-wt-ramadan-1448/HifzQuran"); f = TTFont(f"{app}/Fonts/PagesV4/v4p529.ttf"); cmap, glyphs, layers = f.getBestCmap(), f.getGlyphSet(), f["COLR"].ColorLayers
    words = [w["g"] for l in json.load(open(f"{app}/Resources/mushaf_v4.json"))[528]["l"] for w in l.get("w", []) if (w["s"], w["a"]) == (54, 17)]
    for name, lines in (("ayah", [words]), ("ayah-2", [words[:3], words[3:]])):
        pen, gold, box = SVGPathPen(glyphs, lambda v: f"{v:.0f}"), SVGPathPen(glyphs, lambda v: f"{v:.0f}"), BoundsPen(glyphs); wide = [sum(f["hmtx"][cmap[ord(g)]][0] for g in l) for l in lines]
        for k, l in enumerate(lines):
            x = (max(wide) + wide[k]) / 2                                                            # from the right, each line in the middle
            for g in l:
                x -= f["hmtx"][cmap[ord(g)]][0]
                mark = g == words[-1]                                                                # of the mark only its last layer: the lines and the number
                for layer in layers[cmap[ord(g)]][-1 if mark else 0:]: [glyphs[layer.name].draw(TransformPen(p, (1, 0, 0, -1, x, k * 3900))) for p in (gold if mark else pen, box)]
        x0, y0, x1, y1 = (round(v) for v in box.bounds); codes = " ".join(f"{ord(g):x}" for g in words)
        open(f"{OUT}/../art/{name}.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} {y0} {x1 - x0} {y1 - y0}" width="{(x1 - x0) // 25}" height="{(y1 - y0) // 25}"><!-- 54:17, page 529: {codes} --><path fill="#FBF5E6" d="{pen.getCommands()}"/><path fill="#E9C979" d="{gold.getCommands()}"/></svg>\n')
        print(kb(f"{OUT}/../art/{name}.svg"), (x1 - x0) // 25, (y1 - y0) // 25)
        pen_order(name, lines, wide, (x0, y0, x1, y1), glyphs, cmap, f["hmtx"], layers, words[-1])


def pen_order(name, lines, wide, box, glyphs, cmap, hmtx, layers, last):
    """When a pen comes to each point of the ayah, for assets/site.js to write it out: black first, white last. Word after word from the
    right, the next begun before the one before it is done. In a word the joined letters first, each from its top right along the stroke
    (the way through the ink from there), then the dots and vowels. Last the gold mark, from its top down both sides."""
    from fontTools.pens.recordingPen import DecomposingRecordingPen
    from scipy import ndimage as ndi
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import dijkstra
    x0, y0, x1, y1 = box; S = (x1 - x0) / (1360 if len(lines) == 1 else 1040); W, H = round((x1 - x0) / S), round((y1 - y0) / S); when = np.full((H, W), np.nan); clock = 0.

    def ink(g, x, y, only=None):
        """The filled shape of a glyph: every outline once, turned one way or the other, so that a hole is a hole."""
        turns = np.zeros((H, W), np.int16)
        for layer in layers[cmap[ord(g)]][only or 0:]:
            pen = DecomposingRecordingPen(glyphs); glyphs[layer.name].draw(pen); at, rings = None, []
            for op, pts in pen.value:
                if op == "moveTo": rings.append([pts[0]]); at = pts[0]
                elif op == "lineTo": rings[-1].append(pts[0]); at = pts[0]
                elif op == "qCurveTo":
                    ons = [p for k, p in enumerate(pts[:-1]) for p in ((p,) if k == len(pts) - 2 else (p, ((p[0] + pts[k + 1][0]) / 2, (p[1] + pts[k + 1][1]) / 2)))] + [pts[-1]]
                    for c, e in zip(ons[::2], ons[1::2]):
                        rings[-1] += [((1 - t) ** 2 * at[0] + 2 * t * (1 - t) * c[0] + t * t * e[0], (1 - t) ** 2 * at[1] + 2 * t * (1 - t) * c[1] + t * t * e[1]) for t in np.linspace(.125, 1, 8)]; at = e
                elif op == "curveTo":
                    a, b, e = pts; rings[-1] += [tuple((1 - t) ** 3 * at[i] + 3 * t * (1 - t) ** 2 * a[i] + 3 * t * t * (1 - t) * b[i] + t ** 3 * e[i] for i in (0, 1)) for t in np.linspace(.125, 1, 8)]; at = e
            for r in rings:
                q = [((px + x - x0) / S, (y - py - y0) / S) for px, py in r]
                if len(q) < 3: continue
                area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q, q[1:] + q[:1])); m = Image.new("L", (W, H)); ImageDraw.Draw(m).polygon(q, fill=1); turns += np.asarray(m).astype(np.int16) * (1 if area > 0 else -1)
        return turns != 0

    def along(part):
        """How far each point of one piece is from where the pen is set down, the way through the ink."""
        ys, xs = np.nonzero(part); num = np.full(part.shape, -1); num[ys, xs] = np.arange(len(ys)); right = xs > xs.max() - max(3, (xs.max() - xs.min()) * .3); first = np.flatnonzero(right)[np.argmin(ys[right] - xs[right] * .2)]; I, J, D = [], [], []
        for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1), (1, 2), (2, 1), (1, -2), (2, -1)):
            a = num[:part.shape[0] - dy, max(0, -dx):part.shape[1] - max(0, dx)]; b = num[dy:, max(0, dx):part.shape[1] - max(0, -dx)]; ok = (a >= 0) & (b >= 0); I.append(a[ok]); J.append(b[ok]); D.append(np.full(ok.sum(), np.hypot(dy, dx)))
        d = dijkstra(coo_matrix((np.concatenate(D), (np.concatenate(I), np.concatenate(J))), shape=(len(ys),) * 2).tocsr(), directed=False, indices=first); d[~np.isfinite(d)] = d[np.isfinite(d)].max(); return ys, xs, d

    em = 2048 / S
    for k, l in enumerate(lines):
        x = (max(wide) + wide[k]) / 2
        for g in l:
            x -= hmtx[cmap[ord(g)]][0]
            if g == last:
                m = ink(g, x, k * 3900, -1); ys, xs = np.nonzero(m); cy, cx = (ys.min() + ys.max()) / 2, (xs.min() + xs.max()) / 2; when[ys, xs] = clock + np.abs(np.arctan2(xs - cx, cy - ys)) / np.pi * em * 2.2; continue
            parts, n = ndi.label(ink(g, x, k * 3900), np.ones((3, 3))); of = [along(parts == i + 1) for i in range(n)]; of = [p for p in of if len(p[0]) > 6]
            letter = lambda p: p[2].max() > em * .62 or np.ptp(p[0]) > em * .6; big, small = [p for p in of if letter(p)], [p for p in of if not letter(p)]; t = clock      # an alif is short but tall
            for p in sorted(big, key=lambda p: -p[1].max()): when[p[0], p[1]] = t + p[2]; t += p[2].max() * .8
            body = t
            for p in sorted(small, key=lambda p: -p[1].mean()): when[p[0], p[1]] = t + p[2] * 1.2; t += p[2].max() * .75 + em * .06
            clock += (body - clock) * .7 + (t - body) * .25; print(f"{ord(g):x}: {len(big)} strokes, {len(small)} marks")
    near = ndi.distance_transform_edt(np.isnan(when), return_distances=False, return_indices=True); when = when[tuple(near)]
    Image.fromarray((when / when.max() * 255).round().astype(np.uint8)).convert("RGB").save(f"{OUT}/../art/{name}-time.webp", quality=88, method=6); print(kb(f"{OUT}/../art/{name}-time.webp"), (W, H))


def icon():
    """The icon of 5.1 in the site's sizes, by the app's own painter (Icon/cream_icon.py). In the header and in a browser's tab it is the
    ring and the word alone: on the site's blue only the red dots of the blue vine would show. Needs cairo: run it with
    DYLD_FALLBACK_LIBRARY_PATH=/opt/homebrew/lib. After it, take the share picture again (og-render.html)."""
    app = os.path.expanduser("~/hifz-wt-ramadan-1448/Icon"); sys.path.insert(0, app); sys.dont_write_bytecode = True
    import cream_icon as c
    to = f"{OUT}/../../src/img"; full = Image.open(f"{app}/out-illum/cream/icon-1024.png").convert("RGB")
    full.resize((512, 512), Image.LANCZOS).save(f"{to}/app-icon.png", optimize=True); full.resize((180, 180), Image.LANCZOS).save(f"{to}/apple-touch-icon.png", optimize=True)
    c.ring(86, .22); ring = c.paint_ring("#26409A", "#FFF9EB", "#26409A", c.hand()); x0, y0, x1, y1 = ring.getbbox(); s, x, y = (y1 - y0) // 2, (x0 + x1) // 2, (y0 + y1) // 2
    ring = ring.crop((x - s, y - s, x + s, y + s)); ring.resize((128, 128), Image.LANCZOS).save(f"{to}/mark.webp", quality=92, method=6)
    for n in (32, 64): ring.resize((n, n), Image.LANCZOS).save(f"{to}/favicon-{n}.png", optimize=True)


# ---- the other languages: the same places in their own screens. A picture that is not here has no words of the app in it,
# or was only taken in English; tools/build.py then leaves the page the English one ----
LANGS = ("ar", "ur", "fr", "id", "es")


def of_language(l):
    kit = f"{KIT}/store51/raw52" if l == "es" else f"{KIT}/store51/rawe"        # Spanish was taken a day later
    all_ = {"51-mulk": (f"{MINE}/{l}/repeat/idle.png", None, 800), "51-ramadan": (f"{kit}/{l}/ram12.png", None, 800), "51-salah": (f"{kit}/{l}/salah.png", None, 640),
            "51-dua": (f"{kit}/{l}/dua.png", None, 640), "51-duo": (f"{KIT}/video51/raw/{l}/duo/mul0.png", None, 1900), "51-meaning": (f"{kit}/ipad/{l}/wmean.png", None, 2000),
            "51-meaning-s": (f"{kit}/duoi/{l}/wmean.png", (274, 40, 1410, 1952), 800), "51-pen": (f"{MINE}/{l}/pen.png", None, 1100)}
    if l == "es": all_ |= {"51-meaning": (f"{MINE}/es/meaning.png", None, 2000)}
    if l == "ur": all_ |= {"51-meaning-s": (f"{kit}/ur/one152.png", (0, 300, 1320, 1290), 800), "51-meaning": (f"{kit}/ipad/ur/one255.png", None, 2000), "51-day-m": (f"{KIT}/video51/raw/ur/iphone/nurlight.png", None, 900), "51-night-m": (f"{KIT}/video51/raw/ur/iphone/nurnight.png", None, 900)}
    return all_


def langs(which=LANGS):
    for l in which:
        for d in ("shots", "mat"): os.makedirs(f"{OUT}/../{d}/{l}", exist_ok=True)
        for name, (src, cut, w) in of_language(l).items():
            if not os.path.exists(src): print("not taken yet:", src); continue
            im = Image.open(src).convert("RGB"); im = im.crop(cut) if cut else im
            if name == "51-pen":        # what was written on the English page: the same page of the app, in the same place, letter for letter
                for box in ((1375, 590, 1860, 700), (1240, 1290, 1860, 1330), (415, 1465, 515, 1565)): im.paste(Image.open(f"{MINE}/pen.png").convert("RGB").crop(box), box)
            if name in ISLAND: ImageDraw.Draw(im).rounded_rectangle((471, 42, 849, 153), 56, fill=(0, 0, 0))
            im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); im.save(f"{OUT}/{l}/{name}.webp", quality=72, method=6); print(kb(f"{OUT}/{l}/{name}.webp"), im.size)
            if name in INK: ImageDraw.Draw(im).rectangle(INK[name], fill=(0, 0, 0))
            if name in GLINT: gold(im, min(im.width, 640 if im.width < 1300 else 1100)).convert("RGB").save(f"{OUT}/../mat/{l}/{name}.webp", quality=50, method=6)
        for k, box in (("day", (48, 360, 1140, 870)), ("next", (48, 360, 558, 870)), ("quran", (114, 984, 624, 1494))):
            if l in ("ar", "ur"): box = (1320 - box[2], box[1], 1320 - box[0], box[3])       # their screens are read from the right
            src = f"{MINE}/{l}/widget-{dict(day='medium', next='small').get(k, k)}.png"
            if os.path.exists(src): WIDGETS[l + k] = (src, 102, {f"{l}/51-widget-{k}": box}); widgets(l + k)


# ---- repeating, step by step (the site's #repeat): the app's own bar under each other, and its Repeat panel. In MINE/<language>/repeat:
# idle.png (nothing picked), bars.png (32 bars of 1320 by 160, from y 2640: ayah 1 and ayat 1 to 2 picked for 3 times, then each of
# ayat 1 to 5 picked for 5 times and its five plays), panel3.png and panel5.png (the panel with 3 chosen and with 5) ----
PANEL = 1721        # the panel's picture begins here, 60% down the screen, above the panel in every language


def steps():
    for l in ("en", *LANGS):
        to = f"{OUT}/{l}" if l != "en" else OUT; mat = to.replace("/shots", "/mat"); src = f"{MINE}/{l}/repeat"; small = lambda im: im.resize((800, round(im.height * 800 / 1320)), Image.LANCZOS)
        if not os.path.exists(f"{src}/panel3.png"): print("not taken yet:", src); continue
        page, bars, three, five = (Image.open(f"{src}/{n}.png").convert("RGB") for n in ("idle", "bars", "panel3", "panel5"))
        ImageDraw.Draw(page).rounded_rectangle((471, 42, 849, 153), 56, fill=(0, 0, 0)); page = small(page); page.save(f"{to}/51-mulk.webp", quality=72, method=6)
        gold(page, 640).convert("RGB").save(f"{mat}/51-mulk.webp", quality=50, method=6)
        assert bars.size == (1320, 160 * 32), bars.size; rows = [bars.crop((0, 160 * k, 1320, 160 * k + 160)).resize((800, 97), Image.LANCZOS) for k in range(32)]; w = Image.new("RGB", (800, 97 * 19)); x = 432 if l in ("ar", "ur") else 0
        for k, im in enumerate([rows[1], rows[2], rows[4]]): w.paste(im, (0, 97 * k))          # a whole bar, picked for 3, for 5, and playing; then only the names, two by two
        for k, im in enumerate(rows): w.paste(im.crop((x, 0, x + 368, 97)), (k % 2 * 432, 97 * (3 + k // 2)))
        w.save(f"{to}/51-bars.webp", quality=60, method=6)
        h = 2868 - PANEL; both = Image.new("RGB", (1320, h * 2)); [both.paste(im.crop((0, PANEL, 1320, 2868)), (0, h * k)) for k, im in enumerate((three, five))]
        small(both).save(f"{to}/51-panel.webp", quality=70, method=6); print(*(kb(f"{to}/51-{n}.webp") for n in ("mulk", "bars", "panel")))


def kb(p): return f"{os.path.relpath(p, OUT)} {os.path.getsize(p) // 1024} KB"

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    want = sys.argv[1:] or list(PICTURES)
    if "new" in want: new()
    if "steps" in want: steps()
    for k in WIDGETS:
        if (k or "widgets") in want: widgets(k)
    if "paint" in want or "new" in want: paint()
    for name in want:
        if name not in PICTURES: continue
        src, cut, w = PICTURES[name]; im = Image.open(src).convert("RGB"); im = im.crop(cut) if cut else im
        if name in ISLAND: ImageDraw.Draw(im).rounded_rectangle((471, 42, 849, 153), 56, fill=(0, 0, 0))
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS) if w else im
        im.save(f"{OUT}/{name}.webp", quality=72, method=6); print(kb(f"{OUT}/{name}.webp"), im.size)
        if name == "book-1": t = Image.open(f"{OUT}/book-time.webp"); t.crop((t.width // 2, 0, t.width, t.height)).save(f"{OUT}/book-1-time.webp", quality=60, method=6)
    if "mats" in want or "new" in want: mats()
    if "card" in want: card()
    if "icon" in want: icon()
    if "ayah" in want: ayah()
    if "langs" in want: langs([l for l in want if l in LANGS] or LANGS)
    films = dict(FILMS) if "films" in want else {}
    if "langfilms" in want:
        films |= {f"{l}/51-film{e}": (f"{FILMED}/{d}-{l}.mkv", w, at) for l in [l for l in want if l in LANGS] or LANGS for e, d, w, at in (("", "iphone", 720, 1.95), ("-wide", "ipad", 1200, 1.6))}
    if films:
        for name, (src, w, at) in films.items():
            if "tall" in want and "tall" not in name: continue
            if not os.path.exists(src): print("not filmed:", src); continue
            size, light = f"scale={w}:-2:flags=lanczos,format=yuv420p", f"-an -c:v libx264 -preset slow -crf {28 if '/' in name else 25} -maxrate 3200k -bufsize 6400k -movflags +faststart"
            subprocess.run(["nice", "ffmpeg", "-v", "error", "-y", "-i", src, "-vf", size, *light.split(), f"{OUT}/{name}.mp4"], check=True)
            subprocess.run(["nice", "ffmpeg", "-v", "error", "-y", "-ss", str(at), "-i", src, "-frames:v", "1", "-vf", size, f"{OUT}/{name}.png"], check=True)
            Image.open(f"{OUT}/{name}.png").save(f"{OUT}/{name}.webp", quality=80, method=6); os.remove(f"{OUT}/{name}.png")
            print(kb(f"{OUT}/{name}.mp4"), kb(f"{OUT}/{name}.webp"))
