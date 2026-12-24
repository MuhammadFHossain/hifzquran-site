#!/usr/bin/env python3
"""Paints the site's flowers with the painter of the 5.1 App Store pictures
(`AppStore/store51/art/bloom.py` in the store worktree: engraved petals on gold
wire stems). It is only read from here, never changed.

Each coloured leaf of the site has one pair of plants, left and right. The two
sides stand in balance, the same flowers in the same places turned over, but
each side is painted on its own, so no flower is a copy.

    DYLD_FALLBACK_LIBRARY_PATH=/opt/homebrew/lib python3 tools/paint_garden.py [name ...]

Writes assets/art/<name>-l.webp and -r.webp, and a half-size -s copy of each
for phones. The two that grow (GROWS) also get -time.png (when each pixel
appears: a stem from its root, a leaf when the stem reaches it, a flower from
its middle) and -mat.png (red where there is gold), for assets/site.js.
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
COOL = dict(lotus=("white", "lapis", "deep"), rosette=("white", "lapis", "gold"), tulip=("white", "red", "green"), carnation=("white", "red", "lapis"), bud=("white", "pink", "green"))
FEAST = dict(lotus=("white", "red", "lapis"), rosette=("red", "white", "gold"), tulip=("red", "white", "deep"), carnation=("lapis", "white", "red"), bud=("red", "white", "deep"))

# name: (width, height, colours, where the root stands, flowers back to front).
# A flower is (x from the outer edge, y, kind, radius, lean towards the middle).
PLANTS = {
    "hero": (1100, 2440, WARM, 210, [
        (160, 200, "tulip", 88, .05), (285, 430, "bud", 78, .30), (120, 560, "rosette", 104, -.06), (270, 760, "carnation", 108, .24), (120, 930, "lotus", 124, -.05),
        (300, 1130, "tulip", 92, .22), (150, 1300, "rosette", 112, -.04), (420, 1420, "bud", 82, .42), (320, 1560, "lotus", 126, .30),
        (110, 1690, "tulip", 98, -.10), (520, 1790, "carnation", 112, .62), (240, 1880, "carnation", 112, .05), (700, 2130, "bud", 84, 1.0), (440, 2010, "rosette", 124, .38),
        (580, 2220, "lotus", 122, .70), (150, 2110, "lotus", 122, -.10), (330, 2300, "rosette", 116, .2)]),
    "repeat": (900, 1040, WARM, 200, [
        (130, 150, "lotus", 110, .05), (300, 390, "bud", 78, .5), (110, 520, "tulip", 92, -.12), (330, 640, "rosette", 116, .4),
        (150, 800, "carnation", 112, .0), (560, 850, "tulip", 92, .95), (400, 930, "lotus", 106, .5)]),
    "ayah": (900, 1000, COOL, 200, [
        (200, 130, "rosette", 104, .15), (100, 340, "tulip", 88, -.1), (340, 450, "carnation", 104, .5), (140, 620, "lotus", 118, -.05),
        (560, 760, "bud", 78, .95), (380, 800, "rosette", 110, .45), (130, 880, "carnation", 100, -.1)]),
    "ramadan": (900, 1040, FEAST, 210, [
        (140, 150, "tulip", 96, .05), (320, 330, "lotus", 104, .42), (110, 480, "bud", 80, -.2), (330, 660, "rosette", 116, .38),
        (130, 740, "carnation", 112, -.05), (580, 830, "bud", 80, 1.0), (420, 920, "tulip", 98, .5), (200, 930, "lotus", 106, .05)]),
    "dua": (900, 1000, COOL, 200, [
        (180, 140, "tulip", 92, .1), (330, 330, "rosette", 100, .45), (110, 420, "carnation", 100, -.15), (180, 640, "bud", 80, .05),
        (390, 690, "lotus", 116, .5), (620, 850, "rosette", 92, 1.0), (170, 860, "tulip", 100, .0)]),
    "get": (1000, 1180, WARM, 210, [
        (170, 170, "carnation", 108, .1), (340, 360, "bud", 80, .45), (110, 470, "lotus", 118, -.08), (370, 640, "tulip", 96, .45),
        (170, 740, "rosette", 124, .0), (560, 860, "carnation", 104, .8), (380, 960, "lotus", 118, .4), (730, 1070, "bud", 80, 1.1), (150, 1050, "tulip", 104, -.05)]),
}
GROWS = {"hero"}


class Grown(Layer):
    """A layer that also keeps when each pixel appears and where the gold is."""
    def __init__(self, w, h):
        super().__init__(w, h, 0); self.t, self.gold, self.clock = np.zeros((h, w), np.float32), np.zeros((h, w), np.float32), None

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
        self.gold[s] = np.where(on, float(kind == "stem"), self.gold[s])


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
        a, far = lean * .62, H + 40 - y
        rx = root0 + (x - root0) * .20 + rnd.uniform(-26, 26); sway = rnd.uniform(40, 90) * (1 if lean < 0 else -1) * min(1, far / 900)
        st = bez((m(rx), H + 40), (m(rx + sway), H + 40 - far * .42), (m(x - math.sin(a) * far * .38 + sway * .6), y + math.cos(a) * far * .40), (m(x), y), 120)
        t0 = .06 * n; run = .25 + far / 1500; t1 = t0 + run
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
        Image.fromarray((t * 255).astype(np.uint8), "L").resize((W // 2, H // 2), Image.BILINEAR).save(p + "-time.png", optimize=True)
        g = (L.gold * 255).astype(np.uint8); Image.fromarray(np.dstack([g, g * 0, g * 0]), "RGB").resize((W // 4, H // 4), Image.BILINEAR).save(p + "-mat.png", optimize=True)
    return f"{name}-{side}: {os.path.getsize(p + '.webp') // 1024} KB, {os.path.getsize(p + '-s.webp') // 1024} KB small"


def vine(job):
    """A gold scroll that climbs the edge of a leaf and turns in along its top, with small flowers."""
    name, side = job; from illum import GOLD, GREEN, LAPIS, RED, TURQ, WHITE, Page, SpiralField, box, paint_scroll, bez as curve
    from shapely import affinity
    W, H = 100, 34; rnd = random.Random(sum(map(ord, name)) + (71 if side == "r" else 0))
    F = SpiralField(box(1.5, 1.5, 20, H - 1.5).union(box(1.5, 1.5, 96, 17)), rnd, keep=.32, scale=1.5)
    k = rnd.uniform(0, 3); up = [(10 + 1.6 * math.sin(y / 8.5 + k), y) for y in np.arange(H - 4, 24, -.35)]; e = up[-1]
    F.add_stem(up + curve(e, (e[0], 18), (12, 9), (24, 8.5), 40)[1:] + curve((24, 8.5), (42, 7.5), (60, 11.5), (92, 7), 60)[1:], .6, 0.0)
    F.grow(n=60, min_r=1.7, max_r=6.0, cols={"hatayi": (WHITE, RED, TURQ), "penc": (WHITE, RED, GOLD), "rumi": GOLD, "leaf": GOLD if name == "reviews" else GREEN}, w=.5); F.halkar(n=90, min_r=.6)
    P = Page(W, H, 1000, seed=5, ss=1); P.screen = False; paint_scroll(P, F, "lapis", dict(amp=.10, wl=9.0, seed=3))
    a = np.clip(P.alpha, 0, 1); im = Image.fromarray(np.dstack([(np.clip(P.img, 0, 1) * (a[..., None] > .003) * 255).astype(np.uint8), (a * 255).astype(np.uint8)]), "RGBA")
    im = im.transpose(Image.FLIP_LEFT_RIGHT) if side == "r" else im; p = f"{OUT}/{name}-{side}"
    im.save(p + ".webp", quality=80, method=6, alpha_quality=85); im.resize((500, 170), Image.LANCZOS).save(p + "-s.webp", quality=82, method=6, alpha_quality=85)
    return f"{name}-{side}: {os.path.getsize(p + '.webp') // 1024} KB, {os.path.getsize(p + '-s.webp') // 1024} KB small"


def stuff():
    """gold.webp, the gold line round a leaf, and ground.webp, the unevenness of a painted sheet. Both repeat."""
    from scipy import ndimage as ndi
    from bloom import hx
    rng = np.random.default_rng(5); n = lambda h, w, s: (lambda q: q / q.std())(ndi.gaussian_filter(rng.standard_normal((h, w)), s, mode="wrap"))
    t = np.clip(.5 + .2 * n(12, 1200, (3, 26)) + .16 * n(12, 1200, 1.6) + .1 * n(12, 1200, .6), 0, 1)[..., None]
    g = np.where(t < .5, hx("#9A6F27") + (hx("#D3A64E") - hx("#9A6F27")) * t * 2, hx("#D3A64E") + (hx("#FBEDBB") - hx("#D3A64E")) * (t - .5) * 2)
    Image.fromarray((np.clip(g, 0, 1) * 255).astype(np.uint8)).save(f"{OUT}/gold.webp", quality=88)
    m = .6 * n(512, 512, 40) + .5 * n(512, 512, 8) + .35 * n(512, 512, 1.4)
    Image.fromarray(np.clip(128 + m * 8, 0, 255).astype(np.uint8), "L").convert("RGB").save(f"{OUT}/ground.webp", quality=38, method=6)      # laid on the colour with soft-light
    return f"gold.webp {os.path.getsize(OUT + '/gold.webp') // 1024} KB, ground.webp {os.path.getsize(OUT + '/ground.webp') // 1024} KB"


VINES = ("reviews", "salah")

if __name__ == "__main__":
    os.nice(10)
    names = sys.argv[1:] or [*PLANTS, *VINES, "stuff"]
    if "stuff" in names: print(stuff())
    with ProcessPoolExecutor(3) as ex:
        jobs = [ex.submit(vine if n in VINES else paint, (n, s)) for n in names if n != "stuff" for s in "lr"]
        for j in jobs: print(j.result(), flush=True)
