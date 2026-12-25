#!/usr/bin/env python3
"""Paints the site's flowers with the painter of the 5.1 App Store pictures
(`AppStore/store51/art/bloom.py` in the store worktree: engraved petals on gold
wire stems). It is only read from here, never changed.

The first screen and the end of the page have one pair of plants each, left and right. The two
sides stand in balance, the same flowers in the same places turned over, but
each side is painted on its own, so no flower is a copy.

    DYLD_FALLBACK_LIBRARY_PATH=/opt/homebrew/lib python3 tools/paint_garden.py [name ...]

Writes assets/art/<name>-l.webp and -r.webp, and a half-size -s copy of each
for phones. The two that grow (GROWS) also get -time.png: when each pixel
appears, a stem from its root, a leaf when the stem reaches it, a flower from
its middle. assets/garden.js grows them by it.
"""
import math, os, random, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

PAINTER = os.path.expanduser("~/hifz-wt-store-41/AppStore/store51/art")
sys.path.insert(0, PAINTER); sys.dont_write_bytecode = True
import bloom                                                    # noqa: E402
from bloom import KINDS, Layer, bez, leaf                       # noqa: E402
OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "art"))

# petals, heart, sepals: colours that stand clear of each ground
WARM = dict(lotus=("white", "red", "lapis"), rosette=("white", "red", "gold"), tulip=("red", "saffron", "green"), carnation=("red", "white", "turq"), bud=("pink", "red", "green"))

# name: (width, height, colours, where the root stands, flowers back to front). A root is outside the window, at its side: the
# stems come in there, so none of them ends in the open. With no root, each stands on its own stem.
# A flower is (x from the outer edge, y, kind, radius, lean towards the middle).
PLANTS = {
    "hero": (1100, 2440, WARM, (-70, 2350), [
        (160, 200, "tulip", 88, .05), (285, 430, "bud", 78, .30), (120, 560, "rosette", 104, -.06), (270, 760, "carnation", 108, .24), (120, 930, "lotus", 124, -.05),
        (300, 1130, "tulip", 92, .22), (150, 1300, "rosette", 112, -.04), (420, 1420, "bud", 82, .42), (320, 1560, "lotus", 126, .30),
        (110, 1690, "tulip", 98, -.10), (520, 1790, "carnation", 112, .62), (240, 1880, "carnation", 112, .05), (700, 2130, "bud", 84, 1.0), (440, 2010, "rosette", 124, .38),
        (590, 2190, "lotus", 122, .80), (150, 2090, "lotus", 122, -.10), (330, 2215, "rosette", 116, .3)]),
    # the end of the page: each half is tall at its side and low in the middle, and the two halves overlap there
    "end": (1900, 1120, WARM, None, [
        (95, 120, "tulip", 78, .05), (250, 235, "bud", 66, .14), (585, 430, "carnation", 78, .12), (800, 545, "bud", 58, .12), (1035, 660, "tulip", 62, .08), (1280, 745, "carnation", 64, .06), (1520, 795, "bud", 52, .04),
        (205, 415, "carnation", 92, .02), (400, 375, "lotus", 90, .12), (690, 590, "tulip", 70, .10), (920, 700, "rosette", 74, .06), (1165, 770, "lotus", 72, .05), (1410, 830, "tulip", 56, .03), (1630, 865, "rosette", 54, .0),
        (95, 590, "lotus", 100, -.06), (330, 610, "rosette", 92, .08), (520, 640, "bud", 62, .12), (790, 795, "lotus", 82, .06), (1050, 865, "carnation", 70, .05), (1295, 915, "rosette", 62, .02), (1530, 955, "lotus", 58, .0),
        (190, 790, "rosette", 96, -.02), (440, 810, "tulip", 76, .10), (640, 890, "rosette", 80, .05), (915, 955, "tulip", 62, .04), (1180, 995, "bud", 50, .03), (1415, 1015, "carnation", 54, .0), (1650, 1020, "bud", 44, .0),
        (85, 960, "carnation", 88, -.10), (310, 985, "lotus", 90, .05), (530, 1030, "carnation", 74, .06), (780, 1050, "rosette", 68, .03)]),
}
GROWS = {"hero": 4, "end": 4}             # how much smaller the time map is


class Grown(Layer):
    """A layer that also keeps when each pixel appears."""
    def __init__(self, w, h):
        super().__init__(w, h, 0); self.t, self.clock = np.zeros((h, w), np.float32), None

    def _over(self, rgb, a, x, y, sh=0.42):
        super()._over(rgb, a, x, y, sh)
        h, w = a.shape; x, y = int(round(x)), int(round(y))
        X0, Y0, X1, Y1 = max(0, x), max(0, y), min(self.w, x + w), min(self.h, y + h)
        if X1 <= X0 or Y1 <= Y0: return
        yy, xx = np.mgrid[Y0:Y1, X0:X1]; al = a[Y0 - y:Y1 - y, X0 - x:X1 - x]
        kind, *k = self.clock
        if kind == "stem":
            pts, t0, t1 = k; _, i = cKDTree(pts).query(np.c_[xx.ravel(), yy.ravel()]); t = (t0 + (t1 - t0) * i / (len(pts) - 1)).reshape(xx.shape)
        else:
            cx, cy, r, t0, d = k; t = t0 + d * np.clip(np.hypot(xx - cx, yy - cy) / r, 0, 1.3)
        s = np.s_[Y0:Y1, X0:X1]; on = al > .25
        self.t[s] = np.where(on | (self.t[s] == 0) & (al > .003), t, self.t[s])


def paint(job):
    name, side = job
    W, H, pal, root0, flowers = PLANTS[name]
    drop = max(0, max(int(f[3] * 1.8 + 30 - f[1]) for f in flowers)); H += drop      # room over the highest flower
    flowers = [(max(x, r * 1.14 + 14), y + drop, k, r, a) for x, y, k, r, a in flowers]
    L = Grown(W, H); R = side == "r"; m = lambda x: W - x if R else x
    seed = sum(map(ord, name)) * 7 + (4001 if R else 0)
    for n, (x, y, kind, r, lean) in enumerate(flowers):
        rnd = random.Random(seed + n * 37)
        x, y, r = x + rnd.uniform(-10, 10), y + rnd.uniform(-14, 14), r * rnd.uniform(.95, 1.05)
        a, foot = lean * .62, root0[1] + drop + rnd.uniform(-34, 34) if root0 else H + 40; far = foot - y
        rx = (root0[0] if root0 else x * .97) + rnd.uniform(-26, 26); sway = rnd.uniform(40, 90) * (1 if lean < 0 else -1) * min(1, far / 900)
        st = bez((m(rx), foot), (m(300 + x * .1), foot - far * .16) if root0 else (m(rx + sway), foot - far * .42), (m(x - math.sin(a) * far * .38 + sway * .6), y + math.cos(a) * far * .40), (m(x), y), 120)
        t0 = .06 * n if root0 else .5 * x / W + rnd.uniform(0, .25); run = .25 + far / 1500; t1 = t0 + run
        w = 9 + r * .05; L.clock = ("stem", st, t0, t1); L.stem(st, w, w * .6)
        k = max(1, int(far / 215))
        for q in range(k):
            f = (q + rnd.uniform(.25, .75)) / k * .84 + .05; i = min(115, int(f * 119)); px, py = st[i]
            h = math.atan2(st[i + 3][0] - px, -(st[i + 3][1] - py)); sg = 1 if (q + n) % 2 else -1; ln = rnd.uniform(165, 235) * (1.05 - .45 * f)
            L.clock = ("open", px, py, ln, t0 + run * f, .34); leaf(L, px, py, ln, h + sg * rnd.uniform(.7, 1.0), rnd, rnd.choice(["green", "deep"]), curl=sg * rnd.uniform(.18, .34))
        L.clock = ("open", m(x), y, r, t1 - .06, .42); KINDS[kind](L, m(x), y, r, -a if R else a, rnd, pal[kind])
    a = np.clip(L.a, 0, 1); rgb = np.where(a[..., None] > 1e-4, L.rgb / np.maximum(a, 1e-4)[..., None], 0)
    im = Image.fromarray((np.clip(np.dstack([rgb, a]), 0, 1) * 255).astype(np.uint8), "RGBA"); p = f"{OUT}/{name}-{side}"
    im.save(p + ".webp", quality=84, method=6, alpha_quality=90); im.resize((W // 2, H // 2), Image.LANCZOS).save(p + "-s.webp", quality=74, method=6, alpha_quality=90)
    if name in GROWS:
        t = np.where(L.t > 0, .02 + .98 * L.t / L.t.max(), 0)
        Image.fromarray((t * 255).astype(np.uint8), "L").resize((W // GROWS[name], H // GROWS[name]), Image.BILINEAR).save(p + "-time.png", optimize=True)
    return f"{name}-{side}: {os.path.getsize(p + '.webp') // 1024} KB, {os.path.getsize(p + '-s.webp') // 1024} KB small"


def stuff():
    """ground.webp, the unevenness of dyed cloth. It repeats, and is laid on the colour with soft-light."""
    from scipy import ndimage as ndi
    rng = np.random.default_rng(5); n = lambda h, w, s: (lambda q: q / q.std())(ndi.gaussian_filter(rng.standard_normal((h, w)), s, mode="wrap"))
    m = .6 * n(512, 512, 40) + .5 * n(512, 512, 8) + .35 * n(512, 512, 1.4)
    Image.fromarray(np.clip(128 + m * 8, 0, 255).astype(np.uint8), "L").convert("RGB").save(f"{OUT}/ground.webp", quality=38, method=6)
    return f"ground.webp {os.path.getsize(OUT + '/ground.webp') // 1024} KB"


def scroll():
    """scroll.webp, the scrolling stems that lie in the ground of the garden, seen where the light falls. White on
    black. The page lays it turned over at every edge, so the stems run on from sheet to sheet."""
    from illum import WHITE, Page, SpiralField, box, paint_scroll, bez as curve
    N, rnd = 64, random.Random(11); F = SpiralField(box(-1, -1, N + 1, N + 1), rnd, keep=.42, scale=1.35)
    F.add_stem(curve((0, N), (20, 46), (6, 24), (32, 32), 60) + curve((32, 32), (58, 40), (44, 18), (N, 0), 60)[1:], .5, 0.0)
    F.grow(n=190, min_r=1.5, max_r=7.2, cols={k: WHITE if k in ("rumi", "leaf") else (WHITE,) * 3 for k in ("hatayi", "penc", "rumi", "leaf")}, w=.42); F.halkar(n=200, min_r=.6)
    P = Page(N, N, 1536, seed=5, ss=1); P.screen = False; paint_scroll(P, F, "lapis", dict(amp=.0, wl=9.0, seed=3))
    a = np.clip(P.alpha, 0, 1) * np.clip(P.img, 0, 1).mean(2)
    Image.fromarray((a * 255).astype(np.uint8)).resize((768, 768), Image.LANCZOS).convert("RGB").save(f"{OUT}/scroll.webp", quality=70, method=6)
    return f"scroll.webp {os.path.getsize(OUT + '/scroll.webp') // 1024} KB"


if __name__ == "__main__":
    os.nice(10)
    names = sys.argv[1:] or [*PLANTS, "stuff", "scroll"]
    if "stuff" in names: print(stuff())
    if "scroll" in names: print(scroll())
    with ProcessPoolExecutor(3) as ex:
        jobs = [ex.submit(paint, (n, s)) for n in names if n not in ("stuff", "scroll") for s in "lr"]
        for j in jobs: print(j.result(), flush=True)
