/* The vine beside the mark: the app's own (VineArt.heading and braid in VineWeave.swift), number for number.
   Two thin gold stems weave over and under each other, with its small painted flowers where they open, out from
   both sides of the middle and thinning to nothing. The flowers' sheet and its table are packed by flora.py. */
const TABLE = "penc rose 4.2 0 0 25 23 12.4 10.4|penc rose 3 27 0 17 18 8.2 9.2|penc white 4.2 46 0 22 26 10.4 12.4|penc white 3 70 0 18 18 9.2 8.7|penc sky 4.2 90 0 26 24 12.4 11.9|penc sky 3 118 0 16 18 8.2 9.2|penc cream 4.2 136 0 26 24 12.9 11.4|penc cream 3 164 0 16 18 9.2 8.7|penc lapis 4.2 182 0 24 26 11.9 12.4|penc lapis 3 208 0 18 17 9.2 8.2|penc saff 4.2 228 0 24 25 11.9 12.4|penc saff 3 254 0 18 18 8.2 8.7|penc coral 4.2 274 0 24 25 11.9 12.4|penc coral 3 300 0 18 18 8.7 9.2|penc violet 4.2 320 0 24 25 12.4 12.4|penc violet 3 346 0 18 18 9.2 8.7|penc turq 4.2 366 0 24 25 12.4 11.9|penc turq 3 0 28 18 18 8.2 8.7|penc blush 4.2 20 28 25 24 12.4 11.9|penc blush 3 47 28 18 18 8.2 8.7|penc pale 4.2 67 28 24 26 11.9 12.4|penc pale 3 93 28 17 18 8.2 9.2|penc jade 4.2 112 28 26 25 12.9 12.4|penc jade 3 140 28 18 18 9.2 8.7|leaf green 5 160 28 6 16 3 15|leaf green 5.8 168 28 7 18 3.1 17.3|leaf green 6.6 177 28 8 20 4.25 20.15|leaf sage 5 187 28 6 16 3 15|leaf sage 6 195 28 7 18 3.4 17.9|leaf gold 3.6 204 28 4 12 2.05 10.95|leaf gold 4.4 210 28 5 14 2.65 13.25|leaf gold 5.2 217 28 6 16 3.3 15.6|leaf gold 6 225 28 7 18 2.9 17.9|penc rose 4.2 234 28 25 25 12.9 12.9|penc rose 3 261 28 17 18 8.2 9.2|penc white 4.2 280 28 25 24 12.9 11.9|penc white 3 307 28 18 18 9.2 9.2|penc sky 4.2 327 28 26 26 12.9 12.9|penc sky 3 355 28 17 19 8.2 9.2|penc cream 4.2 0 56 25 24 11.9 12.4|penc cream 3 27 56 18 18 8.2 9.2|penc lapis 4.2 47 56 26 25 12.4 12.4|penc lapis 3 75 56 19 16 9.2 8.2|penc saff 4.2 96 56 24 26 11.9 12.9|penc saff 3 122 56 18 18 8.7 9.2|penc coral 4.2 142 56 24 26 11.9 13.4|penc coral 3 168 56 18 17 9.2 8.7|penc violet 4.2 188 56 24 25 11.4 11.9|penc violet 3 214 56 18 17 8.7 8.2|penc turq 4.2 234 56 26 26 12.9 12.4|penc turq 3 262 56 19 18 9.2 9.2|penc blush 4.2 283 56 24 24 11.9 12.4|penc blush 3 309 56 18 18 9.2 8.7|penc pale 4.2 329 56 26 24 12.9 12.4|penc pale 3 357 56 18 16 8.7 8.2|penc jade 4.2 0 84 24 26 11.9 12.4|penc jade 3 26 84 17 17 8.7 8.7";
const SHEET = [400, 110];
const PIECES = TABLE.split("|").map((row) => { const [kind, colour, ...n] = row.split(" "), [r, x, y, w, h, hx, hy] = n.map(Number); return { kind, colour, r, x, y, w, h, hx, hy }; });
const PX = 3, EYE = 18, AMP = 3.2, SCALE = 0.92, HIGH = 24;      // pixels of the sheet to a point; Weave's own numbers; the view's height
const pick = (kind, least, most, only) => PIECES.filter((p) => p.kind === kind && p.r >= least && p.r <= most && (!only || only.includes(p.colour)));

/* One half, `long` points from where it starts to where it has thinned to nothing. */
function braid(long, seed, only) {
  let s = seed * 991 + 7;
  const next = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647, any = (a) => a[Math.min(a.length - 1, Math.floor(next() * a.length))];
  const knots = [[0, 0.5]];
  for (const m of [long / 2, long]) knots.push([m, knots.at(-1)[1] + 2 * Math.max(1, Math.round((m - knots.at(-1)[0]) / EYE / 2))]);
  const between = (v, a, b) => { const k = v > knots[1][a] ? 2 : 1, p = knots[k - 1], q = knots[k]; return p[b] + ((v - p[a]) * (q[b] - p[b])) / Math.max(q[a] - p[a], 0.001); };
  const place = (f) => between(f, 1, 0), last = knots[2][1], strength = (d) => Math.max(0, Math.min(1, (long - d) / (long * 0.8))) ** 0.7, when = (d) => (0.48 * d) / long;
  const sway = [next() * 2 * Math.PI, next() * 2 * Math.PI], crossings = Array.from({ length: Math.ceil(last) - 1 }, (_, i) => i + 1);
  const stem = (g, odd) => {                                    // it stops short of each crossing where it goes under
    const gaps = crossings.filter((k) => (k % 2 === 1) === odd && strength(place(k)) > 0.3).map(place);
    const at = (d) => `${d.toFixed(2)} ${(g * AMP * strength(d) * Math.sin(Math.PI * between(d, 0, 1)) * (1 + 0.09 * Math.sin(d / 31 + sway[g > 0 ? 0 : 1]))).toFixed(2)}`;
    return [0, ...gaps.map((q) => q + 1.6)].map((a, i) => {
      const b = gaps[i] === undefined ? long : gaps[i] - 1.6, inside = [];
      for (let d = Math.floor(a) + 1; d < b; d++) inside.push(at(d));
      return `M${[at(a), ...inside, at(b)].join("L")}`;
    }).join("");
  };
  const stems = stem(1, false) + stem(-1, true), blooms = [], add = (p, x, y, turn, size, start) => blooms.push({ p, x, y, turn, size, start });
  const small = pick("penc", 2.9, 4.3, only), big = pick("penc", 4.1, 4.4, only), leaves = pick("leaf", 3, 6.6);
  for (const k of crossings) {
    const d = place(k), e = strength(d), u = k % 2 ? 1 : -1;
    if (e < 0.5) continue;
    const p = any(leaves), turn = Math.PI / 2 + u * (0.95 + next() * 0.35);
    add(p, d, u * 0.6, turn, (0.74 + next() * 0.25) * SCALE * e, when(d));
  }
  for (let c = 0.5, before = ""; c <= last; c++) {
    const d = place(c), e = strength(d);
    if (e < 0.42) continue;
    if (Math.round(c - 0.5) % 2 === 0) {
      const set = knots.some((q) => q[1] === c) ? big : small;
      let f = any(set);
      if (f.colour === before) f = set[(set.indexOf(f) + 1) % set.length];
      before = f.colour;
      const turn = next() * 6;
      add(f, d, 0, turn, (0.96 + next() * 0.1) * (0.55 + 0.45 * e) * SCALE, when(d) + 0.05);
    } else for (const g of [1, -1]) { const p = any(leaves); add(p, d - 2.4, 0, Math.PI / 2 + g * 0.4, (0.6 + next() * 0.14) * SCALE * e, when(d)); }
  }
  return { stems, blooms };
}

/* Both halves, `wide` points across with `gap` kept clear on each side of the middle. */
export default function vine(wide, gap, seed, only) {
  const long = wide / 2 - gap, mid = wide / 2;
  if (long < 22) return "";                                      // no room beside the mark
  const { stems, blooms } = braid(long, seed, only);
  const flowers = blooms.map(({ p, x, y, turn, size, start }) => { const k = size / PX; return `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)})"><g class="bloom" data-style="--t:${start.toFixed(3)}s"><g transform="rotate(${((turn * 180) / Math.PI).toFixed(1)})"><svg x="${(-p.hx * k).toFixed(2)}" y="${(-p.hy * k).toFixed(2)}" width="${(p.w * k).toFixed(2)}" height="${(p.h * k).toFixed(2)}" viewBox="${p.x} ${p.y} ${p.w} ${p.h}"><image href="art/flora.webp" width="${SHEET[0]}" height="${SHEET[1]}"/></svg></g></g></g>`; }).join("");
  const half = `<path class="edge" d="${stems}"/><path class="leaf" d="${stems}"/><path class="glow" d="${stems}"/>`;
  const both = (what) => `<g transform="translate(${mid + gap} ${HIGH / 2})">${what}</g><g transform="matrix(-1 0 0 1 ${mid - gap} ${HIGH / 2})">${what}</g>`;
  return `<svg viewBox="0 0 ${wide} ${HIGH}" data-style="--lit: url(#lit-foot)"><defs><radialGradient id="lit-foot" gradientUnits="userSpaceOnUse" cx="-900" cy="0" r="230"><stop class="near"/><stop class="mid" offset=".45"/><stop class="far" offset="1"/></radialGradient><pattern id="leaf-foot" patternUnits="userSpaceOnUse" width="90" height="90"><image href="art/leaf.webp" width="90" height="90" preserveAspectRatio="xMidYMid slice"/></pattern></defs><g class="stems">${both(half)}</g>${both(flowers)}</svg>`;
}
