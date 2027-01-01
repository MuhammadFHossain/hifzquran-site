/* One reader under all three designs. A design is its own html and css file and one word on
   the body: white, book or colour. The parts between the two marks are the checked demo's own
   (try.js, 5b603f1), unchanged but for the names of a few switches: how a page is set in its
   print's letters, the light behind an ayah, the sound, and the leaf that turns. */
import data from "./data.js?3";
import { heard, moved, skipped, spoken, steps } from "./repeat.js?3";      // the number goes up with the file, so that a browser never keeps the old one beside a new read.js
import VOICES from "./voices.js";
import TONGUES, { LANGUAGES } from "./tongues.js";

const $ = (id) => document.getElementById(id);
const all = (s, box = document) => [...box.querySelectorAll(s)];
const make = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const { surahs, times: lasts } = data, prints = Object.fromEntries(["Madina", "Classic", "Indopak", "Warsh"].map((name) => [name.toLowerCase(), { name }]));
const pager = $("pages"), spread = pager.parentNode, audio = new Audio();
const design = document.body.dataset.design;
const marks = design === "marks";                     // a tap is one ayah and its meaning, and the voice goes where the hand does
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const keep = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch {} };
/* A window with room beside the page, as the css files ask too. The book has two pages there and its
   leaf turns; the white page gives way along a soft edge; everywhere else the pages slide, as in the app. */
const desk = matchMedia(design === "marks" ? "(min-width: 740px) and (min-height: 480px) and (min-aspect-ratio: 1/1)" : "(min-width: 900px) and (min-height: 520px) and (min-aspect-ratio: 11/10)");
const pair = () => design === "book" && desk.matches;
const wipes = () => ["white", "marks", "flowers"].includes(design) && desk.matches;
const flows = design === "large";                     // the pages run down one after another, and the meaning opens between the lines
const always = () => design === "colour" || (design === "flowers" && desk.matches) || (marks && desk.matches && reading);      // there is always a meaning in its place
const per = () => (pair() ? 2 : 1);

let id, print, pages, ayat, place, parts, runs;
let colours = false;  // the Madina print in the colours of tajweed
let at = 0;           // the ayah the reader is on, a place in ayat
let pick = null;      // the ayat picked: { a, b }, where the picking began and where it ends; soft where the page picked it, not a hand
let run = null;       // what is playing: { steps, k, step, repeat }; step is steps[k], or a silence kept from before a choice was changed
let paused = false;
let reading = false;  // the meaning is open, where it has to be asked for
let choosing = false; // in that place stands how many times, and not the meaning
let deep = false;     // and in the box of Repeat, what is behind More
let before = false;   // the meaning was open when the number was pressed
let page = 0;         // the page in view, a place in pages; of two, the right one
let alive = {};
/* The app's Repeat, with the choices it starts from. How often stands in three places: one by one, each ayah on its own, and joined. */
const set = { each: 3, alone: 3, join: 3, joined: false, first: "first", rounds: 1, turn: "none", pause: 1, turns: 1, long: 1, check: true, speed: 1 };
const ends = () => (pick ? [Math.min(pick.a, pick.b), Math.max(pick.a, pick.b)] : [at, at]);
const several = () => { const [lo, hi] = ends(); return hi > lo; }, together = () => set.joined && several();
const often = () => (together() ? set.alone || set.join : set.each);
/* As far as the ayah b, or, where a surah ends, from the one before: two at least, for ayat to be said together. */
const near = (i, k) => ayat[i]?.part === ayat[k].part;
function reach(by) { const [lo, hi] = ends(); if (near(hi + by, lo) && hi + by >= lo) pick = { a: lo, b: hi + by }; else if (lo === hi && near(lo - 1, lo)) pick = { a: lo - 1, b: hi }; }
const turnOf = () => (set.turn === "memory" && !together() && set.each === Infinity ? "none" : set.turn);      // what goes on until it is stopped never comes to a turn
const night = () => document.documentElement.classList.contains("dark");

/* ==== from the checked demo ==== */
// Each print's page fonts: how their names begin, and what kind of file they are.
const FILES = { madina: ["m", "woff2"], tajweed: ["t", "woff2"], classic: ["p", "ttf"], indopak: ["i", "woff2"] };
const face = (id, coloured, p) => {
  if (id === "warsh") return ["warsh", "ttf"];        // one font for the whole book
  const [begins, kind] = FILES[id === "madina" && coloured ? "tajweed" : id];
  return [begins + p, kind];
};
// Its art. The Classic has four sheets of marbling for its titles, the Warsh print four of lacquer.
const garden = (id, p) => `opening${id === "madina" ? "" : `-${id}`}${p > 1 ? "-2" : ""}`;
function title(id, s) {
  const own = id === "madina" ? "band" : id === "indopak" ? "band-indopak" : `band-${id}-${s % 4}`, art = own + (id === "indopak" && night() ? "-night" : "");
  return { art, bare: `${art}-base`, map: `${own}-map`, film: `band-pour-${s % 4}` };
}
const fonts = {};
function font(name, kind) {
  return fonts[name] ??= new FontFace(name, `url(fonts/${name}.${kind})`).load()
    .then((f) => { document.fonts.add(f); return f; })
    .catch((e) => { delete fonts[name]; throw e; });
}

/* The book comes in parts, as the reader comes near: which ayat are on each page of a print, then, a juz at a time, how its
   pages are laid and what their ayat say. Of an ayah: its Arabic, its meaning and notes, where its sound begins and ends in
   the reciter's file of the surah, and each word: how it sounds, what it means, and as the Indopak print has it. */
const parcels = {}, said = {};
const fetched = (path) => parcels[path] ??= fetch(`book/${path}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(path)))).catch((e) => { delete parcels[path]; throw e; });
const pad = (n) => String(n).padStart(2, "0");
const earlier = ([s, a], [s2, a2]) => s < s2 || (s === s2 && a < a2);
const juzOf = (ref) => data.begins.findLastIndex((x) => !earlier(ref, x)) + 1;
/* What these ayat say, from one to another. */
const sayings = (from, to = from, t = tongue) => Promise.all(Array.from({ length: juzOf(to) - juzOf(from) + 1 }, (_, n) => pad(juzOf(from) + n)).flatMap((j) => [fetched(`said/${j}`).then((x) => Object.assign(said, x)), t.words && fetched(`told/${t.id}/${j}`).then((x) => Object.assign(t.words, x))]));
/* Whose translation: the one chosen here, or the first we have in a language of this browser, or Saheeh International, which has its notes and comes with the rest. */
for (const t of TONGUES.slice(1)) t.words = {};
const [saheeh] = TONGUES, tongues = (l) => TONGUES.find((t) => t.lang.split("-")[0] === l.toLowerCase().split("-")[0]);
let tongue = TONGUES.find((t) => t.id === keep("tongue")) ?? (navigator.languages ?? []).map(tongues).find(Boolean) ?? saheeh;
class Ayah {
  constructor(x) { Object.assign(this, x); }
  get told() { return Array.from({ length: this.to - this.h + 1 }, (_, n) => said[`${this.s}:${this.h + n}`]); }      // more than one, where the Warsh print counts them as one
  get means() { return this.told.map((x, n) => (tongue.words ? tongue.words[`${this.s}:${this.h + n}`] : x?.[1])); }
  get here() { return this.told.every(Boolean) && (!tongue.words || this.means.every(Boolean)); }
  get en() { return this.means.filter(Boolean).join(" "); }
  get fn() { return tongue.words ? "" : this.told.map((x) => x?.[2]).filter(Boolean).join("\n"); }
}
async function book(which) {
  const it = prints[which];
  if (!it.pages) { const { pages, ...more } = await fetched(which); for (const p of pages) p.juz = data.juz[p.j - 1]; Object.assign(it, more, { pages }); }
  return it;
}
/* A page's lines, and what its ayat say. Each word has its place in its ayah, by which its meaning is found; an ayah that began on the page before is counted on from there. */
async function brought(p, which = id) {
  const [lines] = await Promise.all([p.l ?? fetched(`${which}/${pad(p.j)}`), sayings(p.f, p.z)]);
  if (p.l) return p;
  p.l = lines[p.p];
  const count = { [p.f.join(":")]: p.o ?? 0 };
  for (const l of p.l) for (const w of l.w ?? []) if (w[3] !== 1) {      // 1 is an ayah's end; 2 has its place written out, or none (the sajdah sign)
    const k = `${w[1]}:${w[2]}`;
    count[k] ??= 0;
    if (w[3] !== 2 || w[4] >= 0) w.id = `${k}:${w[3] === 2 ? w[4] : count[k]++}`;
  }
  return p;
}

const arabic = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);

/* An Indopak line has a size of its own, so that it is as wide as the page, and
   stands on the print's own line: its width in ems, and how tall the print's
   line is, in thousandths. */
const sized = (node, l) => { if (l.z) { node.style.setProperty("--z", l.z); node.style.setProperty("--d", l.d / 1000); } return node; };
const warshBasmalah = () => print.bsm;
function basmalah(l) {
  const node = make("div", { className: "bsm", ariaHidden: "true" }, make("i", { textContent: id === "warsh" ? warshBasmalah() : l.g ?? "\u00f3" }));
  node.dataset.s = l.b;
  return sized(node, l);
}

/* The mark at an ayah's end. In the Classic and the Warsh print it is one of
   twenty-four, and the Classic's is turned besides (Marble and Lacquer in the app). */
function mark(n, s, className = "") {
  const node = make("b", { className: `no ${className}${n > 99 ? " long" : ""}` }, make("i", { textContent: arabic(n) }));
  if (id === "classic" || id === "warsh") {
    const cell = (s ? s * 7 + n : n) % 24;
    node.style.setProperty("--col", cell % 6);
    node.style.setProperty("--row", Math.floor(cell / 6));
    if (id === "classic") node.style.setProperty("--turn", `${((s ?? 0) * 53 + n * 47) % 360}deg`);
  }
  return node;
}

function lineOf(l) {
  if (l.x) return make("div", { className: "line" });
  if (l.h && id === "indopak") {              // the print's own words, in its three cartouches
    const words = make("b"), node = make("div", { className: calm.matches ? "band" : "band bud" }, make("i"), words);
    node.dataset.s = l.h;
    words.style.setProperty("--words", l.h > 2 ? `url("art/words-${l.h}.webp")` : "none");
    return node;
  }
  if (l.h) {
    const { band, mid } = surahs[l.h], name = make("b", {}, make("span", { textContent: "\ufb8c" }), band);
    name.style.setProperty("--mid", mid);
    const node = make("div", { className: calm.matches ? "band" : "band bud" }, make("i"), name);
    node.dataset.s = l.h;
    if (id !== "madina") { const { art, bare } = title(id, l.h); node.style.setProperty("--art", `url("art/${art}.webp")`); node.style.setProperty("--bare", `url("art/${bare}.webp")`); }
    return node;
  }
  if (l.b) return basmalah(l);
  const row = sized(make("div", { className: l.juz ? "line juz" : l.c ? "line mid" : "line" }), l);
  let now;
  for (const w of l.w) {
    const [glyphs, s, a, end, ring, number] = w;
    const i = place.get(`${s}:${a}`);
    if (now?.i !== i) {
      now = { i, n: 0, run: make("span", { className: "run" }) };
      now.run.dataset.i = i;
      row.append(now.run);
    }
    const word = make("span", { textContent: glyphs });
    if (w.id) word.dataset.w = w.id;
    now.run.append(word);
    now.run.style.flex = `${++now.n} 0 auto`;
    // The app's gold mark stands where the print's own mark does, in its room;
    // on an Indopak page the number in it is the print's.
    if (end === 1 && ring && id === "indopak") {
      const gold = make("b", { className: "no" });
      [["--cx", ring[0]], ["--cy", ring[1]], ["--r", ring[2]]].forEach(([k, v]) => gold.style.setProperty(k, `${v / 1000}em`));
      word.className = "ringed";
      word.append(gold, make("i", { textContent: number }));
    } else if (end === 1) {
      word.className = "mark";
      word.append(mark(id === "warsh" ? ring : a, s));
    }
  }
  return row;
}

/* A page's sheet, with the room its lines take. Its words are set only when
   the reader comes near it (fill): all the pages at once are a second's work
   for a phone. */
const linesOf = (p) => p.l.filter((l) => !(l.x && p.p < 3));
function build(p, k) {
  const lines = make("div", { className: "lines", ariaHidden: "true" });
  lines.style.fontFamily = p.font;
  lines.style.setProperty("--n", p.r);
  if (p.q >= 0) lines.style.setProperty("--juz", p.q);
  const from = place.get(p.f.join(":"));
  p.ayat = Array.from({ length: place.get(p.z.join(":")) - from + 1 }, (_, n) => from + n);
  for (const i of p.ayat) ayat[i].page ??= k;         // an ayah that runs over is on the page where it begins
  const first = surahs[p.s];
  const foot = mark(numberOf(p), null, "foot");
  foot.ariaHidden = "true";
  p.box = make("article", { className: p.p % 2 ? "print odd" : "print even", ariaLabel: `Page ${numberOf(p)}` }, make("ol", { className: "sr" }), make("div", { className: p.p < 3 ? "paper opening" : marks && p.led ? "paper led" : "paper" },
    make("p", { className: "names", lang: "ar", dir: "rtl", ariaHidden: "true" }, make("span", { textContent: `سورة ${first.ar}` }), make("span", { textContent: p.juz })),
    lines, foot, make("div", { className: "wait" })));
  if (p.em) p.box.style.setProperty("--em", p.em);
  if (p.t) p.box.style.setProperty("--t", p.t);
  p.full = false;
  return p.box;
}
function fill(p, k) {
  if (p.full || !p.l) return;                         // its words are still on the way: see open
  p.full = true;
  // The painting of the book's first two pages, and what is there before it is painted.
  if (p.p < 3) {
    const paper = p.box.querySelector(".paper"), name = garden(id, p.p);
    paper.classList.toggle("bud", !calm.matches);
    paper.prepend(...[["painting", name], ["ground", `${name}-base`]].map(([className, file]) => {
      const art = make("img", { className, alt: "", decoding: "sync", src: `art/${file}.webp` });
      if (!art.complete) { art.classList.add("late"); art.onload = () => art.classList.remove("late"); }
      return art;
    }));
  }
  p.box.querySelector(".lines").append(...linesOf(p).map(lineOf));
  // The same ayat as real buttons, for a keyboard and a screen reader.
  const own = {};
  if (id === "warsh") for (const l of p.l) for (const w of l.w ?? []) if (w[3] !== 1) (own[place.get(`${w[1]}:${w[2]}`)] ??= []).push(w[0]);
  p.box.querySelector(".sr").append(...p.ayat.map((i) => {
    const text = make("span", { lang: "ar", dir: "rtl", textContent: own[i]?.join(" ") ?? ayat[i].told[0][0] }), button = make("button", { type: "button", tabIndex: -1 }, text, ` ${called(ayat[i])}`);
    button.dataset.i = i;
    if (ayat[i].page === k) ayat[i].button = button;
    return make("li", {}, button);
  }));
  runs = [...pager.querySelectorAll(".run")];
  ink?.draw(p);
}
/* A page left far behind gives back its words and its letters. It is laid again when the reader comes near. */
function clear(p) {
  if (!p.full) return;
  p.full = false;
  p.box.classList.remove("ready", "fresh");
  p.box.querySelector(".lines").replaceChildren();
  p.box.querySelector(".sr").replaceChildren();
  p.box.querySelectorAll(".painting, .ground, .paint, .pour, .cloth, .paper > .alive").forEach((n) => n.remove());
  for (const i of p.ayat) ayat[i].button = null;
}
/* What is far from the page in view is let go, of every print. */
function sweep(now) {
  pages.forEach((p, k) => { if (Math.abs(k - now) > FAR) clear(p); });
  const near = new Set(pages.slice(Math.max(0, now - FAR), now + FAR + 1).flatMap((p) => [face(id, false, p.p)[0], face(id, true, p.p)[0]]));
  for (const name of Object.keys(fonts)) if (/\d$/.test(name) && !near.has(name)) { fonts[name].then((f) => document.fonts.delete(f), () => {}); delete fonts[name]; }
}
const numberOf = (p) => p.n ?? p.p;                   // the number printed on it

/* Puts a print's pages in the book. */
const FAR = 6;                                        // how many pages to each side keep their letters
function lay(which, coloured) {
  id = prints[which] ? which : "madina";
  colours = coloured;
  print = prints[id];
  ({ pages } = print);
  ayat = print.ayat                                   // counted its own way: what goes together there is one here
    ? print.ayat.map(([s, h, to, a, z]) => new Ayah({ s, a, z, h, to }))
    : lasts.flatMap((all, n) => all.map((t, k) => new Ayah({ s: n + 1, a: k + 1, z: k + 1, h: k + 1, to: k + 1, t })));
  place = new Map(ayat.flatMap((x, i) => Array.from({ length: x.to - x.h + 1 }, (_, n) => [`${x.s}:${x.h + n}`, i])));
  parts = [];
  ayat.forEach((x, i) => {
    const y = ayat[i - 1];
    if (y?.s !== x.s || y.to !== x.h - 1) parts.push({ s: x.s, first: i });
    x.part = parts.length - 1;
    parts.at(-1).last = i;
  });
  document.body.dataset.print = id;
  document.body.dataset.colours = colours ? "yes" : "";
  pager.replaceChildren(...pages.map((p, k) => { const [font, kind] = face(id, colours, p.p); return build(Object.assign(p, { font, kind }), k); }));
  runs = [];
  for (const x of ayat) x.button = null;
}

/* The Warsh print is text, set as the app sets it (PageLayout): each word sits against the one before it as the page
   data says (k), a short line has some joins drawn longer (j), and then its letters go a little narrower or wider
   and what is left goes between the words. All of it in ems, so that it holds at any size. */
const pen = make("canvas").getContext("2d");
const wide = (t, face = "warsh") => { pen.font = `200px ${face}`; return pen.measureText(t).width / 200; };
const sum = (list) => list.reduce((a, b) => a + b, 0);
const drawn = (text, joins) => [...(joins ?? [])].reverse().reduce((t, at) => `${t.slice(0, at)}\u0640${t.slice(at)}`, text);
function settle(p) {
  const first = p.p < 3, rows = p.l.filter((l) => l.w).map((l) => ({ mid: l.c || first, text: l.w.map((w, n) => (w[3] === 1 ? `\u06dd${arabic(w[4])}\u00a0` : drawn(w[0], l.j?.[n]))), snug: l.k.map((k) => k / 100) }));
  for (const r of rows) r.own = r.text.map((t, n) => wide(t) + r.snug[n]);
  const all = rows.filter((r) => first || !r.mid).map((r) => sum(r.own) + (first ? .12 * (r.own.length - 1) : 0)), em = first ? Math.max(...all) : Math.max(16.3, .88 * Math.max(...all));
  p.box.style.setProperty("--em", em);
  p.box.style.setProperty("--long", wide(warshBasmalah()));
  p.box.querySelectorAll(".line").forEach((row, n) => {
    const { mid, own, text } = rows[n], gaps = own.length - 1, bare = sum(own);
    const stretch = mid ? 1 : Math.min(1.07, Math.max(Math.min(1, em / bare), (em - .17 * gaps) / bare)), gap = mid ? .12 : Math.max(0, (em - bare * stretch) / gaps);
    row.classList.toggle("mid", !!mid);
    const plain = p.l.filter((l) => l.w)[n].w;
    row.querySelectorAll(".run > span").forEach((word, i) => {
      if (i) word.style.marginRight = `${gap}em`;
      if (word.matches(".mark")) return void (word.style.width = `${own[i] * stretch}em`, word.style.setProperty("--slot", .76));
      word.plain = plain[i][0];                         // as it is written, for the card of its meaning
      word.textContent = text[i];
      word.style.width = `${own[i]}em`;
      word.style.marginLeft = `${own[i] * (stretch - 1)}em`;
      word.style.transform = stretch === 1 ? "" : `scaleX(${stretch})`;
    });
  });
}

/* The light behind an ayah, or behind all that are picked, is one shape as in
   the app: its lines meet, and it is round only at its own corners. */
function shape(lit) {
  const blocks = new Map();
  for (const r of runs) {
    const i = +r.dataset.i, key = `${lit(i) ? "" : i} ${ayat[i].page}`;
    blocks.set(key, [...(blocks.get(key) ?? []), r]);
  }
  for (const own of blocks.values()) {
    const lines = [...new Set(own.map((r) => r.parentNode))], end = lines.length - 1, before = own[0].previousElementSibling, after = own.at(-1).nextElementSibling;
    // Two short lines may stand clear of each other; any other two that follow meet.
    const meet = end > 1 || (end && !(before && after && own[0].getBoundingClientRect().right - own.at(-1).getBoundingClientRect().left < 24));
    own.forEach((r, n) => {
      const j = lines.indexOf(r.parentNode), opens = own[n - 1]?.parentNode !== r.parentNode, shuts = own[n + 1]?.parentNode !== r.parentNode;
      const round = [shuts && (!j || (j === end && after && !meet)), opens && (!j || (j === 1 && before)), opens && (j === end || (!j && before && !meet)), shuts && (j === end || (j === end - 1 && after))];
      r.style.setProperty("--round", round.map((x) => (x ? "var(--curve)" : 0)).join(" "));
      r.style.setProperty("--edge", `${j ? 0 : "var(--lip)"} 0 ${j < end ? 0 : "var(--lip)"}`);
      for (const [corner, here] of [["foot", opens && !j && before && meet], ["head", shuts && j === end && after && meet]]) {
        if (!here) r[corner]?.remove(), r[corner] = null;
        else if (!r[corner]) r.append(r[corner] = make("i", { className: corner }));
      }
    });
  }
}
/* A page is shown only in its own letters. Until they are here, or when they
   do not come, there are words that say so and never a half-drawn page. */
function open(k) {
  const p = pages[k], box = p?.box;
  if (!box) return;
  const here = ayat[p.ayat[0]].here && ayat[p.ayat.at(-1)].here;
  if (box.classList.contains("ready")) return here ? undefined : sayings(p.f, p.z).then(() => { told = ""; return true; }, () => {});       // another translation was chosen since
  const wait = box.querySelector(".wait"), laid = !!p.l && here;
  if (laid) fill(p, k);
  if (!wait.firstChild) wait.append(make("p", { textContent: "Opening the page" }));
  return (laid ? Promise.resolve() : brought(p)).then(() => {
    if (pages[k] !== p || p.box !== box) return true;  // another print has been opened
    fill(p, k);
    const ornaments = id !== "indopak" && p.l.some((l) => l.b || l.h);
    return Promise.all([font(p.font, p.kind), ornaments && font("marks", "ttf")]).then(() => {           // and its copy, if it is just turning over
      if (p.box !== box) return true;
      if (id === "warsh") settle(p);
      if (!turned) box.classList.add("fresh");        // the words of a cover come in, as in the app; carried in on a leaf they are there already
      for (const b of document.querySelectorAll(`[aria-label="${box.ariaLabel}"]`)) b.classList.add("ready");
      setTimeout(() => box.classList.remove("fresh"), 700);
      bloom();
      return !laid;
    });
  }).catch(() => {
    const again = make("button", { type: "button", className: "main", textContent: "Try again" });
    again.onclick = () => { wait.replaceChildren(); Promise.resolve(open(k)).then(show); };
    wait.replaceChildren(make("p", { textContent: "This page did not open. Check your connection." }), again);
  });
}
/* A surah's title and the two cover pages draw themselves in when their page is first open and lies still,
   each print as the app has it: Madina's vines, the Indopak border and the Warsh print's grass and trees grow
   by the time map painted with them (illumReveal), and the Classic's marbling is poured, on film. The finished
   painting lies under its bare ground, and the ground is wiped off it: nothing is swapped at the end. */
const maps = {}, GROW = { madina: [600, 850], indopak: [950, 1600], warsh: [1200, 2600] }, picture = async (name) => { const img = Object.assign(new Image(), { src: `art/${name}.webp` }); await img.decode(); return img; };
/* What has been painted by now, as a veil that is thicker the earlier it came. */
async function veil(name) {
  const img = await picture(name), pen = make("canvas", { width: img.width, height: img.height }).getContext("2d", { willReadFrequently: true });
  pen.drawImage(img, 0, 0);
  const sheet = pen.getImageData(0, 0, img.width, img.height), when = sheet.data.filter((_, n) => n % 4 === 0);
  return (p) => {
    const at = Uint8ClampedArray.from({ length: 256 }, (_, t) => { const x = Math.min(1, Math.max(0, (p * 1.06 - t / 255) / .06 + 1)); return 255 * x * x * (3 - 2 * x); });
    for (let n = 0; n < when.length; n++) sheet.data[n * 4 + 3] = at[when[n]];
    pen.putImageData(sheet, 0, 0);
    return pen.canvas;
  };
}
const grown = (x) => x.classList.remove("bud");
/* The words on it, at their moment: a name comes up out of its ground, the Indopak print's are written from the right. */
function named(x) {
  const cover = x.matches(".opening"), name = x.querySelector("b"), ease = "cubic-bezier(.5, 1, .89, 1)";
  if (cover) for (const n of id === "indopak" ? [1, 2] : []) {
    const cloth = make("i", { className: `cloth c${n}` });
    x.querySelector(".ground").after(cloth);
    cloth.animate({ opacity: [1, 0] }, { duration: 350, delay: 150, easing: ease, fill: "both" }).onfinish = () => cloth.remove();
  }
  if (!name) return;
  if (id === "indopak") name.animate({ maskPosition: ["0 0, 0 0", "0 0, 100% 0"] }, { duration: 600, delay: 500, fill: "backwards" });
  else name.animate({ opacity: [0, 1] }, { duration: 300, delay: cover ? 150 : 200, easing: ease, fill: "backwards" });
}
const late = (ms) => new Promise((_, no) => setTimeout(no, ms, new Error("late")));
async function pour(x, host, name) {
  const film = make("video", { className: "pour", muted: true, playsInline: true, src: `art/${name}.mp4` });
  film.ariaHidden = "true";
  host.append(film);
  try {
    const done = new Promise((end, no) => { film.onended = end; film.onerror = no; });
    done.catch(() => {});
    await Promise.race([film.play(), done, late(2000)]);      // where a film may not run the finished painting is there at once
    grown(x);
    named(x);
    await Promise.race([done, late(6000)]);
    await film.animate({ opacity: [1, 0] }, { duration: 1400, fill: "forwards" }).finished;
  } finally { film.remove(); }
}
async function paint(x, host, { art, bare: base, map }) {
  const cover = x.matches(".opening"), long = GROW[id][+cover], plaque = cover && id === "madina", [ground, wipe, leaf] = await Promise.all([picture(base), maps[map] ??= veil(map), id === "madina" && !cover && picture("leaf"), picture(art)]);
  const { offsetWidth: w, offsetHeight: h } = host, k = Math.min(2, devicePixelRatio || 1), size = { width: Math.round(w * k), height: Math.round(h * k) };
  const x2 = make("canvas", { className: "paint", ...size }).getContext("2d"), under = make("canvas", size), pen = under.getContext("2d");
  const tall = (size.width * ground.height) / ground.width, up = (size.height - tall) / 2;      // it covers its place, as the picture under it does
  pen.imageSmoothingQuality = "high";
  if (leaf) {                                         // the page's gold, laid as words.css lays it
    pen.fillStyle = pen.createPattern(leaf, "repeat");
    pen.scale(k / 2, k / 2);
    pen.fillRect(0, 0, 2 * w, 2 * h);
    pen.resetTransform();
  }
  pen.drawImage(ground, 0, up, size.width, tall);
  // On Madina's cover the name's cartouche comes up a moment after the field.
  const [cx, cy, cw, ch] = plaque ? [.25, .19, .5, .075].map((v, n) => v * (n % 2 ? size.height : size.width)) : [];
  const step = (ms) => {
    const at = Math.min(1, Math.max(0, (ms - 100) / 350));
    x2.globalCompositeOperation = "copy";
    x2.drawImage(under, 0, 0);
    x2.globalCompositeOperation = "destination-out";
    x2.drawImage(wipe(Math.min(1, ms / long)), 0, up, size.width, tall);
    if (!cw || at === 1) return;
    x2.globalCompositeOperation = "source-over";
    x2.globalAlpha = (1 - at) ** 2;
    x2.drawImage(under, cx, cy, cw, ch, cx, cy, cw, ch);
    x2.globalAlpha = 1;
  };
  step(0);
  if (cover) x.querySelector(".ground").after(x2.canvas); else host.append(x2.canvas);
  grown(x);
  named(x);
  await new Promise((done) => {
    let began;
    const next = (now) => { step(now - (began ??= now)); if (now - began < long) requestAnimationFrame(next); else done(); };
    requestAnimationFrame(next);
  });
  x2.canvas.remove();
}
async function bloom() {
  if (turned) return;                                 // once the leaf is down
  for (const x of pager.querySelectorAll(".print.ready:not([inert]) :is(.band, .paper.opening).bud:not(.soon)")) {
    const cover = x.matches(".opening"), host = cover ? x : x.querySelector("i");
    if (!host.offsetWidth) continue;
    x.classList.add("soon");
    const p = +x.closest(".print").ariaLabel.replace(/\D/g, ""), name = garden(id, p);
    const { film, ...art } = cover ? { film: `opening-pour${p > 1 ? "-2" : ""}`, art: name, bare: `${name}-base`, map: id === "indopak" ? "opening-indopak-map" : `${name}-map` } : title(id, x.dataset.s);
    (id === "classic" ? pour(x, host, film) : paint(x, host, art)).catch(() => {}).finally(() => { grown(x); alive.look?.(); });        // the finished art, whatever became of the way to it
  }
}

/* The page is turned as paper is: its free edge comes up, goes over a soft roll and across to the
   right, where the book is bound. The words on it and under it never move or bend; what moves is
   the roll, the bare back of the leaf with its gilt edge, and their shadows. Back again it comes
   the same way. A finger can hold it anywhere and put it back. */
const TURN = 600;
let turned;                                           // the leaf now in the air
const bare = (node) => { for (const x of node.querySelectorAll(".sr, .alive, .paint, .pour, .cloth")) x.remove(); return node; };
const copyOf = (k) => { fill(pages[k], k); return bare(pages[k].box.cloneNode(true)); };
const lone = () => marks && desk.matches;
function lift(was, to, old = copyOf(was)) {
  const on = to > was, part = (className, ...kids) => make("div", { className }, ...kids);
  const inner = part("inner", part("flat", old)), still = part("still", inner), lead = part("lead"), falls = part("falls"), sheet = part("leaf"), roll = part("roll"), back = part("verso", sheet, roll);
  const box = make("div", { className: "turning", inert: true, ariaHidden: "true" }, part("flat", copyOf(to)), still, part("air", falls, back), lead);
  spread.append(box);
  const all = box.clientWidth, R = between(all * .075, 26, 46), end = all + R, slide = (node, x) => { node.style.transform = `translate3d(${x}px, 0, 0)`; };
  // fold: how much of the paper is up, from its free edge at the left.
  const place = (fold) => {
    const r = Math.min(R, fold * .32), crest = fold - r, edge = 2 * fold - Math.PI * r, full = r / R, gone = between((end - fold) / (all * .2), 0, 1);
    slide(still, on ? edge : fold - all);              // the page that is leaving, as far as the paper does not cover it
    slide(inner, on ? -edge : all - fold);
    slide(back, crest);
    slide(sheet, edge - crest - sheet.offsetWidth);
    roll.style.transform = `scaleX(${full})`;
    slide(falls, edge);
    slide(lead, crest);
    falls.style.opacity = full;
    lead.style.opacity = full * gone;
  };
  let now = on ? 0 : end, tick, since, fast = 0;
  const run = (step) => { cancelAnimationFrame(tick); since = null; const next = (t) => { since ??= t - 8; if (step(t - since) !== false) tick = requestAnimationFrame(next); }; tick = requestAnimationFrame(next); };
  place(now);
  const self = turned = {
    end() { cancelAnimationFrame(tick); box.remove(); if (turned === self) turned = null; bloom(); },
    // The hand has come this far, and is here: the gilt edge comes to it and stays under it, or, back, the roll does.
    to(far, x) {
      const hand = x - box.getBoundingClientRect().left, near = Math.min(1, far / 90), edge = between(hand * near, 0, all);
      const goal = on ? (edge < R * 3.11 ? edge : (edge + Math.PI * R) / 2) : between(end + (hand + R - end) * near, 0, end);
      run(() => { now += (goal - now) * .4; place(now); return Math.abs(goal - now) > .4; });
    },
    // The rest of the way over, as fast as the hand let it go, or quickly back down where it was.
    go(over = true, speed = 0) {
      const from = now, till = over === on ? end : 0, way = Math.abs(till - from) / end, long = (over ? TURN : TURN * .6) * Math.sqrt(way) / between(speed, 1, 2.2);
      let done = 0, last = 0;
      run((t) => {
        done += (t - last) * (fast ? 4 : 1) / long;
        last = t;
        if (done >= 1) return self.end(), false;
        place(from + (till - from) * (way > .95 ? (1 - Math.cos(Math.PI * done ** .8)) / 2 : 1 - (1 - done) ** 2.2));
      });
    },
    // A hand that does not wait: what is in the air comes down at once, but is seen to.
    hurry() { fast = 1; },
  };
  return self;
}
/* ==== and from here on this file is new ==== */
const panel = $("panel"), text = $("text");
const shut = () => !panel.classList.contains("open");
const called = (x, y = x) => (x !== y ? `Ayat ${x.a || 1} to ${y.z}` : x.a !== x.z ? `Ayat ${x.a} and ${x.z}` : x.a ? `Ayah ${x.a}` : "Bismillah");       // the Warsh print does not count al-Fatihah's
const glide = () => (calm.matches ? "instant" : "smooth");
const leaf = () => pager.getBoundingClientRect().width / per();      // to the fraction: over 604 pages a lost one is whole pages out
const between = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const EASE = "cubic-bezier(.3, .6, .2, 1)";

/* ---- turning the page ---- */

let aim = null;       // the page a turn of ours is on its way to
let swipe = null, placed = 0, still;
function turnTo(k) {
  if (flows) return void (pages[k] && pager.scrollTo({ top: pages[k].box.offsetTop, behavior: Math.abs(k - page) > 3 ? leap() : glide() }));
  const was = aim ?? page, to = between(k, 0, pages.length - 1), next = to - (to % per());
  if (next === was) return;
  if ((pair() || lone()) && !swipe?.leaf) turnOver(was, next);
  else if (wipes() && !lone()) wipe(was, next);
  aim = next;
  pager.scrollTo({ left: -next * leaf(), behavior: pair() || wipes() ? "instant" : Math.abs(next - was) > 3 ? leap() : glide() });
}
/* Far off, the page does not run past all that lies between: it comes up in its place. */
const leap = () => { pager.animate({ opacity: [0, 1] }, { duration: 400, easing: EASE }); return "instant"; };
/* The white page has no leaf to turn: a strip of bare white passes over it from the side the next
   page comes from in the book, and behind it stands the next page. No word moves, and no letter
   of one page ever meets a letter of the other. */
function wipe(was, to) {
  spread.querySelector(".veil")?.remove();
  const old = make("div", { className: "veil", inert: true, ariaHidden: "true" }, copyOf(was)), on = to > was;
  spread.append(old);
  const mask = `linear-gradient(to ${on ? "right" : "left"}, transparent 48%, #000 52%)`, [from, end] = on ? ["100% 0", "0% 0"] : ["0% 0", "100% 0"];
  const run = (m) => ({ maskImage: [m, m], maskSize: ["240% 100%", "240% 100%"], maskPosition: [from, end] }), time = { duration: calm.matches ? 250 : 600, easing: "ease-in-out", fill: "both" };
  if (!calm.matches) pager.animate(run(`linear-gradient(to ${on ? "right" : "left"}, #000 41%, transparent 45%)`), { ...time, fill: "none" });
  old.animate(calm.matches ? { opacity: [1, 0] } : run(mask), time).onfinish = () => { old.remove(); bloom(); };
}
function turnOver(was, to) {
  turned?.end();
  const old = copyOf(was);
  if (!calm.matches) return void lift(was, to, old).go();
  const sheet = make("div", { className: "veil", inert: true, ariaHidden: "true" }, old), flat = turned = { end() { sheet.remove(); if (turned === flat) turned = null; bloom(); } };
  spread.append(sheet);
  sheet.animate({ opacity: [1, 0] }, { duration: 250, fill: "both" }).onfinish = flat.end;
}
function settled() {
  if (!placed || placed !== pager.clientWidth || swipe?.on) return;
  if (flows) return void looked();
  let now = between(Math.round(Math.abs(pager.scrollLeft) / leaf()), 0, pages.length - 1);
  now -= now % per();
  if (aim !== null && now !== aim) {
    clearTimeout(still);
    still = setTimeout(() => pager.scrollTo({ left: -aim * leaf(), behavior: "instant" }), 400);
    return;
  }
  aim = null;
  pager.style.scrollSnapType = "";
  if (page === now) return;
  page = now;
  along();
  show();
}
const firstOf = (k) => pages[k].ayat.find((i) => ayat[i].page === k) ?? pages[k].ayat[0];
const onPage = (i = at) => { if (flows) return seen(i); const by = ayat[i].page - (aim ?? page); return by >= 0 && by < per(); };
const tabStop = () => (onPage() ? at : flows ? eye : firstOf(aim ?? page));
/* The page has been turned: what was picked on the one before is let go. A voice that is on goes on. */
function along() {
  if (run || (flows && pick)) return;
  const [lo, hi] = ends(), seen = pick ? ayat.findIndex((x, j) => (marks ? j >= lo && j <= hi : x.part === ayat[pick.a].part) && onPage(j)) : -1;
  // With the box of Repeat open, a pick begun on the page before can end on this one, as in the app.
  if (seen < 0 && pick && choosing && reading && !pick.soft && Math.min(...[lo, hi].map((j) => Math.abs(ayat[j].page - (aim ?? page)))) < 2) { at = tabStop(); return; }
  if (seen < 0) pick = null;
  if (pick) return void (marks && !onPage() && (at = seen));
  at = tabStop();
  if (always()) pick = { a: at, b: at, soft: true };        // its sheet always has a meaning on it
}
pager.addEventListener("scroll", () => { clearTimeout(still); still = setTimeout(settled, 90); }, { passive: true });
pager.addEventListener("scrollend", () => { clearTimeout(still); settled(); });
pager.addEventListener("touchstart", () => { aim = null; pager.style.scrollSnapType = ""; }, { passive: true });
const turnBy = (by) => { const k = (aim ?? page) + by * per(); if (pages[k]) { turnTo(k); along(); show(); } };

// Two fingers across a trackpad turn one page.
let spun = 0, pushed = 0;
spread.addEventListener("wheel", (e) => {
  if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
  if (!pair() && !wipes()) return void (aim = null);
  e.preventDefault();
  if (steady()) return;
  if (e.timeStamp - pushed > 150) spun = 0;
  pushed = e.timeStamp;
  spun += e.deltaX;
  if (Math.abs(spun) < 60 || Number.isNaN(spun)) return;
  const by = spun < 0 ? 1 : -1;
  spun = NaN;                                         // what is left of the same push turns nothing more
  turnBy(by);
}, { passive: false });

/* A hand sideways turns the page, a mouse up or down over the ayat picks them. In the book the
   leaf is held by the hand; the pages that slide go under a finger by themselves. */
const field = document.querySelector(".stage");       // the margins are part of the page too
let ink = null;                                       // the pen, once it has been asked for
const inking = () => document.body.dataset.pen === "yes";
const steady = () => !!run?.repeat && !paused;       // while it repeats the page stays where it is, and the hand picks nothing anew
const holds = (e) => !flows && !steady() && !inking() && e.isPrimary && !e.button && !e.target.closest("button, a, input, label, [popover], #text, .how, [data-design=colour] .panel") && (e.pointerType === "mouse" || pair() || wipes());
field.addEventListener("pointerdown", (e) => {
  turned?.hurry?.();
  swipe = holds(e) ? { x: e.clientX, y: e.clientY, last: e.clientX, since: e.timeStamp, fast: 0, by: 0 } : null;
});
field.addEventListener("pointermove", (e) => {
  if (!swipe) return;
  const x = e.clientX - swipe.x, y = e.clientY - swipe.y, by = x > 0 ? 1 : -1;
  if (!swipe.on) {
    if (Math.hypot(x, y) < 6) return;
    if (Math.abs(x) <= Math.abs(y)) return void (swipe = null);
    swipe.on = dragged = true;
    hand = null;
    for (const r of runs) r.classList.remove("over");
    if (!pair() && !wipes()) { swipe.from = pager.scrollLeft; pager.style.scrollSnapType = "none"; }
    field.setPointerCapture(e.pointerId);
  }
  if (e.timeStamp > swipe.since) swipe.fast = .5 * swipe.fast + (.5 * (e.clientX - swipe.last)) / (e.timeStamp - swipe.since);
  swipe.last = e.clientX;
  swipe.since = e.timeStamp;
  if ((wipes() && !lone()) || ((pair() || lone()) && calm.matches)) return;
  if (!pair() && !lone()) return void (pager.scrollLeft = swipe.from - x);
  if (swipe.by !== by) {                              // it may think again, and go the other way
    swipe.by = by;
    turned?.end();
    const here = aim ?? page, to = here + by * per();
    swipe.leaf = pages[to] && lift(here, to);
  }
  swipe.leaf?.to(Math.abs(x), e.clientX);
});
const letGo = (e) => {
  const { on, x, last, since, fast, leaf: held } = swipe ?? {};
  if (!on) return void (swipe = null);
  const way = last - x, by = way > 0 ? 1 : -1, speed = e.timeStamp - since > 80 ? 0 : fast * by;
  const over = e.type === "pointerup" && !!pages[(aim ?? page) + by * per()] && (speed > .3 || (speed > -.1 && Math.abs(way) > Math.min(80, leaf() / 5)));
  if (over) turnBy(by);
  else if (!pair() && !wipes()) pager.scrollTo({ left: -page * leaf(), behavior: glide() });
  held?.go(over, speed);
  swipe = null;
  setTimeout(() => { dragged = false; });
};
field.addEventListener("pointerup", letGo);
field.addEventListener("pointercancel", letGo);
// A turned phone or a resized window: the same page stays.
const watched = new ResizeObserver(() => {
  turned?.end();
  if (flows) { placed = pager.clientWidth; slide(at, null, null, true); return void looked(); }
  pager.scrollTo({ left: -(aim ?? page) * leaf(), behavior: "instant" });
  placed = pager.clientWidth;
  level();
  if (marks) show();
  ink?.sized(pages);
  alive.look?.();
});
desk.addEventListener("change", () => {
  aim = null;
  page = ayat[at].page - (ayat[at].page % per());
  pager.scrollTo({ left: -page * leaf(), behavior: "instant" });
  told = "";
  show();
});

/* When it is only the voice moving on, a reader who has turned away is left there. */
function goTo(i, voice) {
  const follow = !voice || onPage();
  at = i;
  if (flows) { away = !follow; if (follow) page = ayat[i].page; return; }
  if (follow && !onPage()) turnTo(ayat[i].page);
}

/* ---- the sound: the demo's own (try.js), less its small bar ---- */

/* The app's voices (voices.js). As in the app, the Warsh print is heard in Warsh and the others in the voice they had, unless another is chosen beside it. */
const reciter = (which) => VOICES.find((v) => v.id === which), BADR = reciter("mp3q-badr-turki"), WARSH = reciter("warsh-dosary");
const chosen = { "voice-warsh": reciter(keep("voice-warsh")) ?? WARSH, voice: reciter(keep("voice")) ?? BADR }, shelf = () => (id === "warsh" ? "voice-warsh" : "voice");
const OPENING = { id: "opening", file: "book/bismillah.m4a" };      // the app's one Bismillah before a surah, for every voice
const whose = (s, v = chosen[shelf()]) => (v.has && !v.has.includes(s) ? WARSH : v);      // a surah he has not recorded is heard from the one who has them all in Warsh
/* Each ayah is asked for by itself when it is picked or about to be heard: its own file, or its own bytes out of the reciter's file of its surah. */
const KEPT = 40, kept = new Map(), lengths = {};
const three = (n) => String(n).padStart(3, "0");
async function bytes(v, s, a) {                       // [the file's size, the first byte, the byte after the last, seconds]; none where the whole file is the ayah's
  if (v !== BADR) { if (!v.cuts) return v.own?.[three(s) + three(a)]; const [size, rows] = (await fetched(`voices/${v.id}`))[s]; return [size, ...rows[a - 1]]; }
  await sayings([s, a || 1]);
  const [, , , from, to] = said[`${s}:${a || 1}`];
  return [data.sizes[s - 1], a ? from : 0, a ? to : from];      // before a surah's first ayah stands his Bismillah
}
/* What the Warsh print counts as one ayah may be two of the reciter's: they are one sound here. */
function spoke(x, open) {
  let v = whose(x.s), refs = Array.from({ length: x.to - x.h + 1 }, (_, n) => [x.s, x.h + n]);
  if (open) { refs = [[x.s, 0]]; if (v !== BADR) v = OPENING; }
  return { v, refs, name: `${v.id}/${refs[0].join(":")}` };
}
function voice(step) {
  const { v, refs, name } = spoke(ayat[step.i], step.open), it = kept.get(name) ?? {};
  kept.delete(name);
  kept.set(name, it);                                 // the last asked for is the last let go
  it.ready ??= Promise.all(refs.map(([s, a]) => bytes(v, s, a))).then((cuts) => Promise.all(refs.map(([s, a], n) => {
    const [size, from, to] = cuts[n] ?? [], start = Math.max(from, (n && cuts[n - 1]?.[0] === size && v.cuts && cuts[n - 1][2]) || 0);
    it.seconds = cuts[n]?.[3] ? (it.seconds ?? 0) + cuts[n][3] : undefined;
    // Of a file that has changed since the cuts were made they are no longer true: silence then, as in the app.
    const no = (why) => Promise.reject(new Error(String(why)));
    return fetch(v.file.replace("*", three(s) + (v.cuts ? "" : three(a))), v.cuts ? { headers: { Range: `bytes=${start}-${to - 1}` } } : {})
      .then((r) => ((v.cuts ? r.status === 206 && +r.headers.get("Content-Range")?.split("/")[1] === size : r.ok) ? r.blob() : no(r.status)))
      .then((b) => (v.cuts || !size ? b : b.size === size ? b.slice(from, to, b.type) : no("size")));
  }))).then((all) => { it.url = URL.createObjectURL(all.length > 1 ? new Blob(all, { type: all[0].type }) : all[0]); });
  it.ready.catch(() => { if (kept.get(name) === it) kept.delete(name); });
  if (kept.size > KEPT) { const [old, gone] = kept.entries().next().value; kept.delete(old); gone.ready.then(() => URL.revokeObjectURL(gone.url), () => {}); }
  return it;
}
/* A silence is as long as the ayah before it is in this voice: that is known when it has been heard, and stands in the plan from then on. */
const long = (i) => { const { s, h, to } = ayat[i]; return lengths[spoke(ayat[i]).name] ?? lasts[s - 1].slice(h - 1, to).reduce((t, x) => t + x, 0); };
const gaps = () => { if (run?.repeat) listed().forEach((x, k) => { if (x.gap && run.steps[k]?.gap) run.steps[k].gap = x.gap; }); };
function measured() {
  const { v, name } = spoke(ayat[run.step.i]);
  if (run.step.open || v === BADR || lengths[name]) return;
  lengths[name] = kept.get(name)?.seconds ?? audio.currentTime;
  gaps();
}
/* Another voice goes on from the ayah that sounds. */
function recite(v) {
  chosen[shelf()] = v;
  keep(shelf(), v.id);
  gaps();
  if (run && !silence) { const held = paused; go(run.k, true); if (held && run) hold(); }
  else if (run) warm(run.steps.slice(run.k + 1).find((x) => !x.gap));
  else if (pick) first(ends()[0]);
  show();
}
/* The next ayah is fetched while this one plays, so there is no wait between. */
const warm = (step) => { if (step && !step.gap) voice(step); };
/* While an ayah is still on its way a moment of silence plays in its place: the last one stops, and a phone, which lets a page sound only from a touch, lets it go on from this one. */
const HUSH = URL.createObjectURL(new Blob([new Uint8Array([82, 73, 70, 70, 100, 6, 0, 0, 87, 65, 86, 69, 102, 109, 116, 32, 16, 0, 0, 0, 1, 0, 1, 0, 64, 31, 0, 0, 64, 31, 0, 0, 1, 0, 8, 0, 100, 97, 116, 97, 64, 6, 0, 0]), new Uint8Array(1600).fill(128)], { type: "audio/wav" }));
let due = null;                                       // the ayah on its way
function sound(step) {
  const it = due = voice(step);
  const begin = () => {
    if (due !== it) return;                           // another was asked for first, or none
    due = null;
    audio.src = it.url;
    pace();
    if (!paused) play();
    show();
  };
  if (it.url) return begin();
  audio.src = HUSH;
  audio.play().catch(() => {});
  it.ready.then(begin, () => { if (due === it) silent(); });
}
let bar;              // how far the ayah is, or the silence to say it in
function draws(from, ms) {
  bar?.cancel();
  bar = $("gap")?.animate({ transform: [`scaleX(${from})`, "scaleX(1)"] }, { duration: ms, fill: "forwards" });
}
let silence;          // { left, since, timer }
function hush(ms) {
  silence.left = ms;
  silence.since = performance.now();
  silence.timer = setTimeout(onward, ms);
}
function go(k, voice) {
  clearTimeout(silence?.timer);
  bar?.cancel();
  silence = due = null;
  paused = false;
  const step = run.steps[k];
  if (!step && run.round < run.rounds) { run.round++; return go(run.steps.findIndex((x) => !x.open), voice); }
  if (!step) return stop();
  if (run.step?.ayat !== step.ayat) run.time = 1;
  say("");
  run.k = k;
  run.step = step;
  goTo(step.i, voice);
  if (step.gap) { silence = {}; draws(0, step.gap * 1000); hush(step.gap * 1000); }
  else sound(step);
  warm(run.steps.slice(k + 1).find((x) => !x.gap));
  show();
}
/* On to the next; or back, where it goes on until it is stopped. */
function onward() {
  const { back } = run.step;
  if (back === undefined) return go(run.k + 1, true);
  run.time++;
  go(run.k - back, true);
}
const pace = () => { audio.defaultPlaybackRate = audio.playbackRate = set.speed; };
function play() {
  audio.play().catch((e) => {
    if (e.name === "AbortError") return;              // another ayah was asked for first
    if (e.name === "NotAllowedError") { paused = true; return show(); }
    silent();
  });
}
function silent() {
  stop();
  say("The sound did not come. Check your connection.", true);
}
function stop() {
  clearTimeout(silence?.timer);
  bar?.cancel();
  silence = run = due = null;
  paused = false;
  audio.pause();
  along();
  show();
}
function hold() {
  if (silence) {
    paused = !paused;
    if (paused) { clearTimeout(silence.timer); silence.left -= performance.now() - silence.since; bar?.pause(); }
    else { bar?.play(); hush(silence.left); }
    show();
  } else if (due) { paused = !paused; show(); }
  else if (audio.paused) play();
  else audio.pause();
}
audio.onended = () => { if (run && !due && audio.ended) { measured(); onward(); } };
audio.onplaying = () => {
  if (due) return;
  paused = false;
  const { currentTime: now, duration: long } = audio;
  if (long > now && long < Infinity) draws(now / long, ((long - now) * 1000) / set.speed);
  show();
};
audio.onpause = () => { if (run && !silence && !due && audio.paused && !audio.ended) { bar?.pause(); paused = true; show(); } };

const goesOn = (i) => i < parts[ayat[i].part].last || (ayat[i + 1]?.a === 1 && ayat[i + 1].s === ayat[i].s + 1);
const opening = (i, r) => (ayat[i].a === 1 && surahs[ayat[i].s].open ? [{ open: true, i, r }] : []);
const first = (i) => warm(opening(i, i)[0] ?? { i });
/* From this ayah on, to the end of the book; or only from lo to hi, once. */
function listen(lo, hi) {
  let from = lo, last = hi ?? lo;
  if (hi === undefined) { while (from && goesOn(from - 1)) from--; while (goesOn(last)) last++; }
  const list = [];
  for (let j = from; j <= last; j++) list.push(...opening(j, j), { i: j, r: j });
  run = { steps: list };
  go(list.findIndex((x) => x.i === lo));
}
function start() {
  const [lo, hi] = ends();
  if (hi > lo) return listen(lo, hi);
  pick = null;
  listen(lo);
}
function plans() {
  const [lo, hi] = ends();
  return { ...set, from: lo, to: hi, how: together() ? "together" : "one", turn: turnOf() };
}
const listed = (other) => [...opening(ends()[0], 0), ...steps({ ...plans(), ...other }, long).map((x) => ({ ...x, i: x.a }))];      // by their places in the book: the Warsh print passes over some numbers
function repeat() {
  if (!pick) pick = { a: tabStop(), b: tabStop() };
  run = { repeat: true, steps: listed(), k: 0, round: 1, rounds: rounds(), time: 1 };
  go(0);
}
/* Skip and back: a row at a time, as in the app; where one ayah repeats, the next one repeats. */
const skip = (by) => (several() ? go(skipped(run, by, together())) : ayat[at + by] ? touch(at + by, true) : by > 0 && stop());
const rounds = () => (several() ? set.rounds : 1);
/* What is changed while it plays holds at once: what sounds goes on, and what is paused stays so. */
function anew() {
  const list = listed(), held = paused;
  const { on, ...place } = (run.step.open ? list[0].open && { step: list[0], on: true } : moved(run, list)) || { k: 0 };
  Object.assign(run, { steps: list, rounds: rounds() }, place);
  if (on) { warm(list.slice(run.k + 1).find((x) => !x.gap)); return show(); }
  go(run.k);
  if (held && run) hold();
}

/* While the box of Repeat is open, what is heard is what it says: a voice that only read on repeats from the ayah it is at.
   In the app the box never stands over plain listening. */
function joins() {
  pick ??= { a: at, b: at };
  const { i, open } = run.step, once = listed({ how: "one", each: 1, turn: "none" }), k = once.findIndex((x) => x.i === i && !x.open === !open);
  if (k < 0) return repeat();
  Object.assign(run, { repeat: true, steps: once, k, step: once[k], round: 1, rounds: 1, time: 1 });
  anew();
}

/* ---- picking ayat ---- */

/* 5, Marks, as the app has it (SelectionModel.swift): the first tap picks an ayah, the next one all from there to here, either
   way, and a tap on what is picked lets go. While the voice is on it goes where the hand does. alone: only this one. */
function touch(i, alone) {
  const had = word, box = choosing && reading, only = { a: i, b: i };
  word = null;
  if (run?.repeat) {
    if (box && !alone) return DO.times();                // the hand beside the box puts the box away, and nothing else
    const [lo, hi] = ends(), held = paused;
    if (i >= lo && i <= hi) { go(i === at && run.step.open ? run.k : spoken(run, i)); return void (held && run && hold()); }
    if (lo < hi) return show();                          // as in the app, a repeat of several goes on
    if (!held) { pick = only; return repeat(); }
  } else if (run && !paused) return i === at ? go(run.k) : listen(i);
  const [lo, hi] = ends(), mine = !!pick && (!pick.soft || reading) && !had && !alone, inside = mine && i >= lo && i <= hi;
  if (run) stop();
  pick = !mine ? only : inside ? (box && lo < hi ? only : null) : ayat[pick.a].part === ayat[i].part ? { a: pick.a, b: i } : only;
  goTo(i);
  if (pick) first(ends()[0]);
  if (!reading || !pick) choosing = false;
  reading = !!pick;
  show();
}

/* As in the app: the first tap picks it, the next one picks all from there to here, either way,
   and a tap on what is picked lets go. While something plays, a tap is a fresh start. */
function tap(i) {
  if (marks) return touch(i);
  const [lo, hi] = ends();
  if (run) { pick = null; stop(); }
  const only = { a: i, b: i }, mine = pick && !pick.soft;             // what the page itself had picked, a tap picks anew
  pick = !mine || (always() && i >= lo && i <= hi) ? only : i >= lo && i <= hi ? null : ayat[pick.a].part === ayat[i].part ? { a: pick.a, b: i } : { a: i, b: i };
  goTo(i);
  if (pick) first(ends()[0]);
  if (pick && pair() && keep("meaning") !== "no") reading = true;
  show();
}
const under = (e) => { const i = e.target.closest(".gap") ? undefined : e.target.closest("[data-i]")?.dataset.i; return i === undefined ? null : +i; };
let hand = null;                                      // { x, y, i }, and once it drags { a, spots }
let dragged = false;                                  // the click that ends a drag is no tap
for (const kind of ["pointerover", "pointerout"]) spread.addEventListener(kind, (e) => {
  const i = e.pointerType === "mouse" && kind === "pointerover" && !hand?.spots && !inking() ? under(e) : null;
  for (const r of runs) r.classList.toggle("over", +r.dataset.i === i && i !== null);
});
/* The ayah nearest the hand: on the page it is over, then on the line it is on. */
function nearest(x, y) {
  const off = (v, lo, hi) => Math.max(lo - v, v - hi, 0);
  let best, least = Infinity;
  for (const { i, own, sheet } of hand.spots) {
    const far = off(x, sheet.left, sheet.right) * 1e8 + off(y, own.top, own.bottom) * 1e4 + off(x, own.left, own.right);
    if (far < least) [best, least] = [i, far];
  }
  return best;
}
/* How far the page has still to go where it is stepping aside. */
function sliding() {
  const move = spread.getAnimations().find((a) => a.transitionProperty === "translate"), px = (v) => parseFloat(v) || 0;
  return move ? px(move.effect.getKeyframes().at(-1).translate) - px(getComputedStyle(spread).translate) : 0;
}
function drag(e) {
  if (!hand || steady()) return;
  if (!hand.spots) {
    if (Math.hypot(e.clientX - hand.x, e.clientY - hand.y) < (hand.word ? 24 : hand.kept ? 0 : 6)) return;
    if (hand.word) { word = null; if (!desk.matches) reading = hand.word.reading; show(); if (!desk.matches) raise(hand.word.risen, !shut()); }       // the page goes back to where the hand took hold of it
    const [lo, hi] = ends(), { i } = hand;
    hand.was = marks && run && !paused && (run.repeat ? repeat : start);
    hand.a = !run && pick && lo < hi && i >= lo && i <= hi ? (hi - i <= i - lo ? lo : hi) : i;
    dragged = true;
    pager.setPointerCapture(e.pointerId);
    for (const r of runs) r.classList.remove("over");
    if (run) { pick = { a: i, b: i }; stop(); }
    const slid = sliding(), off = -risen - lifted(), own = (r) => { const b = r.getBoundingClientRect(); return { left: b.left + slid, right: b.right + slid, top: b.top + off, bottom: b.bottom + off }; };
    hand.spots = runs.filter((r) => onPage(+r.dataset.i) && !r.closest(".under")).map((r) => ({ i: +r.dataset.i, own: own(r), sheet: r.closest(".print").getBoundingClientRect() }));
  }
  const { first, last } = parts[ayat[hand.a].part], b = between(nearest(e.clientX, e.clientY), first, last);
  if (hand.b === b) return;
  hand.b = b;
  pick = { a: hand.a, b };
  const [lo, hi] = ends();
  light([], (j) => j >= lo && j <= hi);
}
function drop() {
  const did = hand?.spots, was = hand?.was;
  if (hand?.word && !did) setTimeout(() => { dragged = false; }, 350);      // on some phones the click comes a moment after the finger has left
  hand = null;
  if (!did) return;
  const [lo] = ends();
  first(lo);
  goTo(onPage(lo) ? lo : pick.b);
  if (marks && !reading) choosing = false;
  if (pair() ? keep("meaning") !== "no" : marks) reading = true;
  if (was) was(); else show();
  setTimeout(() => { dragged = false; });
}
pager.addEventListener("pointerdown", (e) => { hand = e.pointerType === "mouse" && !e.button && under(e) !== null ? { x: e.clientX, y: e.clientY, i: under(e) } : null; });
/* A word pressed and held says what it means, as in the app. The hand may then go on over the ayat, and picks them. */
let word = null, rest, from = [0, 0];                  // { el, at, k }: the word, the ayah and the page it was asked on
function wordAt(e) {
  const far = (n) => { const b = n.getBoundingClientRect(); return Math.max(b.left - e.clientX, e.clientX - b.right, 0); };
  const near = [...(e.target.closest(".run")?.querySelectorAll(":scope > span") ?? [])].sort((x, y) => far(x) - far(y))[0];
  return near?.dataset.w ? near : null;
}
function ask(e, i, el) {                               // the word that was pressed: by now the page may have moved under the hand
  const [lo, hi] = ends();
  swipe = null;
  hand = { x: e.clientX, y: e.clientY, i, kept: e.pointerType !== "mouse" };
  if (!el) return hand.kept ? drag(e) : undefined;
  hand.word = { reading, risen };
  dragged = true;
  if (!run) { if (!pick || i < lo || i > hi) pick = { a: i, b: i }; pick.soft = false; at = i; }
  word = { el, at, k: aim ?? page };
  choosing = false;
  reading = true;
  show();
  say(said[el.dataset.w.replace(/:\d+$/, "")][5][el.dataset.w.split(":")[2]].join(": "));
}
function card() {
  const [s, a, n] = word.el.dataset.w.split(":"), [sound, means, indopak] = said[`${s}:${a}`][5][n];
  // The Indopak lines are traced whole, and one word's sign can stand in its neighbour's shape: alone it is set as the app's own word card sets it.
  const alone = make("p", { className: "said", lang: "ar", dir: "rtl", ariaHidden: "true", textContent: id === "indopak" ? indopak : word.el.plain ?? word.el.textContent });
  alone.style.fontFamily = id === "indopak" ? "IndopakWord" : getComputedStyle(word.el).fontFamily;
  return make("div", { className: "word" }, alone, make("p", { className: "sound", textContent: sound }), make("hr"), make("p", { className: "means", textContent: means }));
}
/* The light behind it, under the letters and over the ayah's own light. */
function shine() {
  const old = pager.querySelector(".spot");
  if (old?.of === word?.el) return;
  old?.remove();
  if (!word) return;
  const box = word.el.closest(".lines"), b = word.el.getBoundingClientRect(), all = box.getBoundingClientRect(), part = (v, of) => `${(v / of) * 100}%`, own = word.el.closest(".run"), line = own.getBoundingClientRect(), edge = getComputedStyle(own, "::after"), over = parseFloat(edge.top) || 0, foot = parseFloat(edge.bottom) || 0;
  const spot = make("i", { className: "spot" });
  spot.of = word.el;
  Object.assign(spot.style, { left: part(b.left - all.left, all.width), width: part(b.width, all.width), top: part(line.top + over - all.top, all.height), height: part(line.height - over - foot, all.height) });
  box.append(spot);
  if (!calm.matches) spot.animate({ opacity: [0, 1] }, { duration: 250, easing: "ease-out" });
}
if (marks) {
  pager.addEventListener("pointerdown", (e) => {
    clearTimeout(rest);
    const i = under(e), el = wordAt(e);
    if (e.isPrimary && !e.button && i !== null) rest = setTimeout(() => ask(e, i, el), 380);
    from = [e.clientX, e.clientY];
  });
  addEventListener("pointermove", (e) => { if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 8) clearTimeout(rest); });
  for (const kind of ["pointerup", "pointercancel"]) addEventListener(kind, () => clearTimeout(rest));
  pager.addEventListener("touchmove", (e) => { if (hand?.spots || hand?.word) e.preventDefault(); }, { passive: false });
  pager.addEventListener("contextmenu", (e) => { if (e.pointerType !== "mouse") e.preventDefault(); });
}
addEventListener("pointermove", drag);
addEventListener("pointerup", drop);
addEventListener("pointercancel", drop);
pager.addEventListener("click", (e) => { if (!dragged && under(e) !== null && !(e.pointerType === "mouse" && Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 6)) tap(under(e)); });
text.addEventListener("click", (e) => { const i = under(e); if (pair() && i !== null && !dragged && !e.target.closest("details") && getSelection().isCollapsed) tap(i); });

/* The light behind the ayat: on those that sound, and on those picked. On ayat
   just lit it runs along their lines as the eye reads them, or back up them
   where the picking goes back. */
function light(lit, held) {
  const lights = (i) => lit.includes(i) || held(i), back = !lit.length && !!pick && pick.b < pick.a;
  const fresh = calm.matches || turned ? [] : runs.filter((r) => lights(+r.dataset.i) && !r.matches(".held, .on") && onPage(+r.dataset.i));
  if (back) fresh.reverse();
  const long = fresh.map((r) => r.offsetWidth), all = long.reduce((a, b) => a + b, 0), time = Math.min(160, 80 + all / 12);
  for (const r of runs) {
    r.classList.toggle("on", lit.includes(+r.dataset.i));
    r.classList.toggle("held", held(+r.dataset.i));
  }
  shape(lights);
  let gone = 0;
  const [side, from, to] = back ? ["right", "100% 0", "0% 0"] : ["left", "0% 0", "100% 0"], mask = `linear-gradient(to ${side}, #000 46%, transparent 54%)`;
  fresh.forEach((r, n) => {
    r.animate({ maskImage: [mask, mask], maskSize: ["220% 100%", "220% 100%"], maskPosition: [from, to] }, { pseudoElement: "::after", duration: (time * long[n]) / all, delay: (time * gone) / all, fill: "backwards" });
    gone += long[n];
  });
}

/* The meaning. The numbers of its notes, [2], stay as they are printed, only
   smaller, and on the line of the word they belong to. */
const meaning = (x) => x.en.split(/(\S+\[\d+\])/).map((t, i) => {
  const [word, n] = i % 2 ? t.split(/(?=\[\d+\]$)/) : [];
  return n ? make("span", { className: "noted" }, word, make("sup", { textContent: n })) : t;
});

/* ---- what is shown ---- */

const ARROWS = { ArrowLeft: 1, ArrowRight: -1 };
function say(words, seen) { $("say").textContent = words; $("say").className = seen ? "" : "sr"; }
/* New words in a place that stays. */
function put(what, words) {
  for (const n of all(`[data-show="${what}"]`)) if ((n.said ?? n.textContent) !== words) {
    const had = n.said ?? n.textContent;
    if (ROLLS.test(what) && had && marks && !calm.matches && n.offsetWidth) { roll(n, had, words); continue; }
    plain(n, words);
    if (had && !calm.matches && n.offsetWidth) n.animate({ opacity: [0, 1] }, { duration: 250, easing: "ease-out" });
  }
}
/* A name or a number changes letter by letter: what is the same in both stays, and moves over if it has to; the rest goes out
   and then the new comes in, upwards to a later page or a higher number and downwards to an earlier one. */
const ROLLS = /^(surah|page|where|which|task|mult|speed|n-)/;
const plain = (n, words) => { n.rolls?.forEach((a) => a.cancel()); n.rolls = n.said = null; n.classList.remove("rolls"); n.textContent = words; };
let lean = 1, stood = null;                           // the way the page last turned
const spell = (n, words) => { const at = n.firstChild, r = document.createRange(), { left } = n.getBoundingClientRect(); return [...words].map((c, k) => { r.setStart(at, k); r.setEnd(at, k + 1); return { c, x: r.getBoundingClientRect().left - left }; }); };
function roll(n, had, words) {
  plain(n, had);
  const old = spell(n, had), was = n.getBoundingClientRect().left;
  n.said = n.textContent = words;
  const fresh = spell(n, words), by = was - n.getBoundingClientRect().left, last = (t) => +(/\d+(?=\D*$)/.exec(t) ?? NaN), up = Math.sign(last(words) - last(had)) || lean;
  let same = 0;
  while (same < had.length && had[same] === words[same]) same++;
  const stays = (k) => k < same || (had.length === words.length && had[k] === words[k] && /\d/.test(had[k]));
  const film = make("span", { className: "film", ariaHidden: "true" }), moves = [], one = (c, x, frames, wait, long) => { const s = make("span", { textContent: c }); s.style.left = `${x}px`; film.append(s); moves.push([s, frames, wait, long]); };
  const far = (u) => `translateY(${u * .55}em)`, late = (k) => Math.min(150, Math.max(0, k - same) * 18);
  old.forEach(({ c, x }, k) => stays(k) || one(c, x + by, { transform: ["none", far(-up)], opacity: [1, 0], filter: ["blur(0)", "blur(1.5px)"] }, late(k), 200));
  fresh.forEach(({ c, x }, k) => (stays(k) ? one(c, x, { transform: [`translateX(${old[k].x + by - x}px)`, "none"] }, 0, 400) : one(c, x, { transform: [far(up), "none"], opacity: [0, 1], filter: ["blur(1.5px)", "blur(0)"] }, late(k) + 130, 320)));
  film.style.color = getComputedStyle(n).color;
  n.append(film);
  n.classList.add("rolls");
  const mine = n.rolls = moves.map(([s, frames, delay, duration]) => s.animate(frames, { duration, delay, easing: "cubic-bezier(.3, .1, .2, 1)", fill: "both" }));
  Promise.all(mine.map((a) => a.finished)).then(() => { if (n.rolls === mine) plain(n, words); }, () => {});
}
const RTL = /^(ur|fa)/;
/* Whose words they are, and the way to the others. */
function credit() {
  const by = make("button", { type: "button", className: "by" }, make("span", { textContent: tongue.by }), document.querySelector('[popovertarget="voices"] svg').cloneNode(true));
  by.setAttribute("popovertarget", "tongues");
  return by;
}
function entry(i, numbered) {
  const x = ayat[i], box = make("div", { className: x.en.length > 300 ? "one long" : "one", lang: tongue.lang, dir: RTL.test(tongue.lang) ? "rtl" : "ltr" });
  box.dataset.i = i;
  if (numbered) { const no = mark(x.a, x.s); no.firstChild.textContent = x.a !== x.z ? `${x.a}-${x.z}` : x.a; if (x.a !== x.z) no.classList.add("long"); box.append(no); }
  box.append(make("p", {}, ...meaning(x)));
  if (x.fn) box.append(make("details", {}, make("summary", { textContent: "Notes" }), make("p", { textContent: x.fn })));
  return box;
}
/* The meaning of the ayat picked, or of the one that sounds; in the open book, of the whole page
   across, with those lit. The old words leave first and then the new ones come. */
let told = "";
/* While it moves, the page is still measured by the height the sheet will have. */
let growing = null;
function grow(was, high) {
  growing?.cancel();
  const mine = growing = panel.animate({ height: [`${was}px`, `${high}px`] }, { duration: 400, easing: EASE });
  mine.high = high;
  mine.onfinish = mine.oncancel = () => { if (growing === mine) growing = null; };
}
/* New words are written in the way they are read. A word of the Quran is never cut: it comes whole. */
function written(box, wait) {
  if (calm.matches) return;
  const line = (n) => (n.closest("[dir=rtl]") ? ["left", "0% 0", "100% 0"] : ["right", "100% 0", "0% 0"]), ltr = ".one > p, .one > details, .sound, .means, .word hr, .by, h2";
  const rows = [...box.children].filter((n) => n.getBoundingClientRect().top < 2 * innerHeight), step = Math.min(50, 300 / rows.length);      // all that can be seen: an ayah's number, meaning and notes come together
  rows.forEach((row, k) => [row, ...row.querySelectorAll("*")].filter((n) => n.matches(`${ltr}, .one > .no, .said`)).forEach((n) => n.animate(n.matches(ltr) ? { maskImage: Array(2).fill(`linear-gradient(to ${line(n)[0]}, #000 40%, transparent 60%)`), maskSize: ["250% 100%", "250% 100%"], maskPosition: line(n).slice(1) } : { opacity: [0, 1] }, { duration: n.matches(ltr) ? 600 : 250, delay: wait + k * step, fill: "backwards", easing: "cubic-bezier(.3, .3, .3, 1)" })));
}
function tell(ids, lit, opens) {
  const wait = desk.matches && !panel.matches(".near") ? 0 : 120;      // the page makes room first
  if (flows) return part(ids);
  if (!ids.every((i) => ayat[i].here)) ids = [];     // they are on their way, and show() comes again with them
  const key = [ids.join(), id, pair(), desk.matches, word?.el.dataset.w, tongue.id].join(" ");
  if (key !== told) {
    const old = text.querySelector(".now"), was = panel.offsetHeight;
    told = key;
    if (old) {
      old.classList.replace("now", "gone");
      if (calm.matches) old.remove(); else old.animate({ opacity: [1, 0] }, { duration: 120, fill: "both" }).onfinish = () => old.remove();
    }
    if (ids.length) {
      const rows = word ? [card()] : ids.flatMap((i, n) => [...(pair() && ayat[ids[n - 1]]?.s !== ayat[i].s ? [make("h2", { textContent: surahs[ayat[i].s].name })] : []), entry(i, pair() || ids.length > 1)]);
      const fresh = make("div", { className: "now", tabIndex: -1 }, ...rows, word ? make("p", { className: "by", textContent: "Word by word, Quran.com" }) : credit());
      text.append(fresh);
      if (marks) written(fresh, opens ? wait : old ? 90 : 0);
      else if (!calm.matches && !turned) fresh.animate({ opacity: [0, 1] }, { duration: 250, delay: old ? 90 : 0, fill: "backwards", easing: "ease-out" });
    }
    opens = false;
    // A sheet over the foot of a small window is as high as its words, and grows or sinks to the new ones.
    const high = panel.offsetHeight;
    if (old && !desk.matches && design !== "colour" && !shut() && !calm.matches && Math.abs(high - was) > 1) grow(was, high);
  }
  const now = text.querySelector(".now"), rows = now ? all(".one", now) : [];
  if (opens && now) written(now, wait);
  for (const n of rows) n.classList.toggle("lit", lit.includes(+n.dataset.i));
  const on = rows.find((n) => n.matches(".lit"));
  if (pair() && on) {
    const top = on.offsetTop - 64, foot = on.offsetTop + on.offsetHeight + 24 - now.clientHeight;
    if (top < now.scrollTop || foot > now.scrollTop) now.scrollTo({ top: Math.min(top, Math.max(foot, 0)), behavior: shut() ? "instant" : glide() });
  }
  level();
}
/* On the white page the words stand in the margin beside the ayah they belong to. */
function level() {
  if (marks) return void (desk.matches && !shut() && beside());
  const now = text.querySelector(".now"), own = runs?.find((r) => +r.dataset.i === +(now?.querySelector(".one")?.dataset.i ?? -1));
  if (!now) return;
  now.style.top = "";
  if (!wipes() || design !== "white" || !own) return;
  const base = panel.getBoundingClientRect(), line = own.parentNode.getBoundingClientRect(), up = 15;
  now.style.top = `${Math.round(between(line.top + line.height / 2 - up - base.top, 0, Math.max(0, base.height - now.offsetHeight)))}px`;
}
let boxed = null;                                     // where the box of Repeat stood, and how high it was
/* The meaning begins on the line where its ayah begins, or the word held, and the box of Repeat stands beside its number. */
/* The box stands level with the top of the rail it slides out from, so its place is kept, open or not. */
function stand() {
  const how = panel.querySelector(".how"), base = panel.getBoundingClientRect(), wide = desk.matches, knob = all(".again [data-do=times]").find((n) => n.offsetWidth)?.getBoundingClientRect(), was = boxed, open = choosing && reading;
  if (!knob) return;                                    // the Warsh print has no voice, and no Repeat
  was?.move?.cancel();
  const more = deep && !several() ? (set.joined ? 164 : 46) : 0, high = how.offsetHeight, top = wide ? Math.round(between(document.querySelector(".rail .do").getBoundingClientRect().top + 9 - base.top, 0, Math.max(0, base.height - high - more))) : 0, is = boxed = { top, high, open };
  if (open) panel.classList.add("box"); else if (panel.matches(".open")) panel.classList.remove("box");      // closing, the page comes back with the box, and after the words of a meaning
  panel.style.setProperty("--box", `${top}px`);
  how.style.setProperty("--over", `${wide ? how.scrollHeight - how.clientHeight : 0}px`);
  if (wide && was?.open && open && !calm.matches && (was.top !== top || was.high !== high)) is.move = how.animate({ top: [`${was.top}px`, `${top}px`], height: [`${was.high}px`, `${high}px`] }, { duration: 250, easing: EASE });
}
function beside() {
  const base = panel.getBoundingClientRect(), now = text.querySelector(".now"), own = word?.el.closest(".run") ?? runs.find((r) => +r.dataset.i === +(now?.querySelector(".one")?.dataset.i ?? -1) && onPage(+r.dataset.i));
  const note = panel.querySelector(".note"), first = getComputedStyle(note).opacity === "0";      // where it only now comes, it is there at once
  if (!now) return;
  note.style.transitionProperty = first ? "opacity, visibility" : "";
  const b = own?.getBoundingClientRect(), y = b ? b.top + b.height / 2 - 20 - base.top : parseFloat(panel.style.getPropertyValue("--by")) || 0;      // where the voice is on another page, it stays where it was
  panel.style.setProperty("--by", `${Math.round(between(y, 0, Math.max(0, base.height - now.offsetHeight - 40)))}px`);
  if (first) setTimeout(() => { note.style.transitionProperty = ""; }, 600);
}
/* On a phone the page goes up as far as its ayah needs, and comes down again. */
let risen = 0;
const sheetTop = () => innerHeight - (parseFloat(getComputedStyle(panel).getPropertyValue("--high")) || (growing?.high ?? panel.offsetHeight) + $("deck").offsetHeight);
/* Where a line's ink begins and ends. Its letters and signs reach past its own box where the lines stand close: in every
   line of the four prints here, at most 7.4% of the page's width from its middle. Measured, tests/ink.mjs. */
const inked = (n, by = lifted()) => {
  const b = n.getBoundingClientRect(), mid = (b.top + b.bottom) / 2 - by, far = Math.max(b.height / 2, n.matches(".line") ? n.parentNode.clientWidth * .075 : 0);
  return { top: mid - far, bottom: mid + far };
};
const lifted = () => parseFloat(getComputedStyle(pager).translate.split(" ")[1]) || 0;
let slid = "";
function bring(open) {
  if (flows) return;
  let by = 0;
  if (marks && low.matches) {                         // on its side the page is a small window of its own: it is scrolled, not lifted
    const now = [at, id, innerWidth, !!word, open && document.body.dataset.sheet].join(), own = onPage() && now !== slid ? word ? [word.el.closest(".run")] : runs.filter((r) => +r.dataset.i === at) : [];
    if (own.length) {
      const { top } = inked(own[0].parentNode, 0), foot = inked(own.at(-1).parentNode, 0).bottom, end = open ? sheetTop() : innerHeight - $("deck").offsetHeight;
      own[0].closest(".print").scrollBy({ top: Math.round(foot > end ? Math.min(top - 6, foot + 6 - end) : Math.min(0, top - 6)), behavior: slid ? glide() : "instant" });
      slid = now;
    }
  } else if (open && !desk.matches && onPage()) {
    const own = word ? [word.el.closest(".run")] : runs.filter((r) => +r.dataset.i === at), { top } = inked(own[0].parentNode), foot = inked(own.at(-1).parentNode).bottom;
    by = marks && risen && top >= risen && foot - risen <= sheetTop() ? risen : between(foot + 6 - sheetTop(), 0, Math.max(0, top - 6));
  }
  raise(Math.round(by), open);
}
function raise(by, open) {
  if (marks) cutNone(!desk.matches && (open || low.matches) ? by : null, open);
  risen = by;
  pager.style.translate = by ? `0 ${-by}px` : "";
}
/* No line is cut through by the sheet or by the window's edge: it is there whole, or not at all. */
function cutNone(by, open = true) {
  if (by === null) return all(".lines > .hid", pager).forEach((n) => n.classList.remove("hid"));
  const up = lifted(), foot = open ? sheetTop() : innerHeight - $("deck").offsetHeight;
  for (const n of pages[aim ?? page].box.querySelectorAll(".lines > :not(.spot)")) { const b = inked(n, up + by); n.classList.toggle("hid", b.bottom > foot + 1 || (b.top < -1 && (by || low.matches))); }
}
/* On a phone held sideways the page is read down, and comes to rest on whole lines. */
const low = matchMedia("(max-height: 519px) and (min-aspect-ratio: 1/1)");
if (marks) {
  let rests;
  pager.addEventListener("scroll", (e) => {
    if (e.target === pager || desk.matches) return;
    cutNone(null);
    clearTimeout(rests);
    rests = setTimeout(() => raise(risen, !shut()), 140);
  }, { capture: true, passive: true });
}
/* While the sheet is up a finger takes the page up or down, to the ayat behind it. */
if (marks) {
  let haul = null;
  pager.addEventListener("touchstart", (e) => { const t = e.touches[0]; haul = !desk.matches && !shut() && e.touches.length === 1 ? { x: t.clientX, y: t.clientY, from: risen } : null; }, { passive: true });
  pager.addEventListener("touchmove", (e) => {
    if (!haul || hand?.spots || hand?.word) return;
    const t = e.touches[0], x = t.clientX - haul.x, y = t.clientY - haul.y;
    if (!haul.on && Math.hypot(x, y) < 8) return;
    if (!haul.on && Math.abs(x) > Math.abs(y)) return void (haul = null);
    if (!haul.on) { haul.on = true; const up = lifted(); haul.low = Math.max(0, ...[...pages[aim ?? page].box.querySelectorAll(".lines > *")].map((n) => inked(n, up).bottom)) + 6 - sheetTop(); pager.style.transition = "none"; for (const n of all(".lines > .hid", pager)) n.classList.remove("hid"); }
    e.preventDefault();
    risen = Math.round(between(haul.from - y, 0, Math.max(0, haul.low)));
    pager.style.translate = `0 ${-risen}px`;
  }, { passive: false });
  for (const kind of ["touchend", "touchcancel"]) pager.addEventListener(kind, () => { if (haul?.on) { pager.style.transition = ""; cutNone(risen); } haul = null; });
}

/* The sheet over the foot of a small window holds the meaning, or how many times: one of them, never both. */
function swap() {
  const to = choosing ? "times" : "meaning", was = panel.offsetHeight, up = panel.matches(".open") && !desk.matches && !calm.matches;
  if (document.body.dataset.sheet === to) return;
  if (!desk.matches && !up) panel.style.transition = "none";     // under the edge it changes from the one into the other unseen
  document.body.dataset.sheet = to;
  if (!desk.matches && !up) { panel.offsetHeight; panel.style.transition = ""; }
  if (!up) return;
  grow(was, panel.offsetHeight);
  for (const n of panel.querySelectorAll(".which, .text, .how")) if (n.offsetWidth) n.animate({ opacity: [0, 1] }, { duration: 250, delay: 120, fill: "backwards", easing: "ease-out" });
}
/* What is chosen in the box of Repeat. A row that has nothing to do for these ayat is not there. */
const COUNTS = { each: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 25, 30, 40, 50, Infinity], alone: [...Array(51).keys()], join: [...Array(31).keys()].slice(1), rounds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, Infinity], turns: [1, 2, 3, 5, 10] };
const sign = (n) => (n === Infinity ? "\u221e" : `${n}`);
function choices() {
  const was = panel.offsetHeight, joined = together(), turn = turnOf(), body = document.body.dataset, there = { each: !joined, alone: joined, join: joined, first: joined, rounds: several(), turns: turn === "memory", long: turn === "memory", check: turn === "memory", pause: turn === "each", upto: true, own: several(), joins: several(), plan: joined }, [lo, hi] = ends();
  body.deep = deep ? "yes" : "";
  for (const [name, on] of Object.entries(there)) all(`[data-row="${name}"]`).forEach((n) => { n.hidden = !on; });
  for (const [name, list] of Object.entries(COUNTS)) { put(`n-${name}`, sign(set[name])); for (const [by, end] of [["less", 0], ["by", list.length - 1]]) all(`[data-${by}="${name}"]`).forEach((n) => { n.disabled = list.indexOf(set[name]) === end; }); }
  put("n-upto", `${ayat[hi].z}`); all("[data-reach]").forEach((n) => { n.disabled = +n.dataset.reach < 0 ? hi === lo : !near(hi + 1, lo); });
  if (joined) { const list = heard(plans(), (i) => Array.from({ length: ayat[i].z - ayat[i].a + 1 }, (_, n) => ayat[i].a + n)); all(".plan").forEach((n) => n.replaceChildren(...list.map(([ayat, times, both]) => make("li", { className: both ? "both" : "" }, make("span", { textContent: ayat }), make("span", { textContent: times }))))); }
  all("[data-do=check]").forEach((n) => { n.ariaChecked = String(set.check); });
  all("[name=speed]").forEach((n) => { n.checked = +n.value === set.speed; });
  put("speed", `${set.speed}\u00d7`);
  put("voice", id === "warsh" ? whose(ayat[lo].s).name.replace(" (Warsh)", "") : whose(ayat[lo].s).name);
  for (const box of all(".choice")) {
    const { set: what } = box.dataset, now = String(what === "often" ? (joined ? set.alone : set.each) : what === "join" && !joined ? 0 : what === "turn" ? turn : set[what]);
    if (what === "often" || what === "join") {          // a count from behind More takes its place among them
      if (what === "often") box.querySelector("[value=Infinity]").hidden = joined;
      box.querySelector(".odd")?.remove();
      const next = [...box.querySelectorAll("button")].find((n) => +n.value >= +now);
      if (next.value !== now) next.before(make("button", { type: "button", className: "odd", value: now, textContent: now, ariaLabel: now === "0" ? "Not on its own" : `${now} times` }));
    }
    if (what === "turn") box.querySelector("[value=memory]").hidden = !joined && set.each === Infinity;
    for (const n of box.querySelectorAll("button")) { n.ariaPressed = String(n.value === now); if (n.value === now && box.offsetWidth) { box.style.setProperty("--x", `${(n.offsetLeft / box.offsetWidth) * 100}%`); box.style.setProperty("--w", `${(n.offsetWidth / box.offsetWidth) * 100}%`); } }
  }
  const high = panel.offsetHeight;
  if (choosing && !desk.matches && !shut() && !calm.matches && !growing && high !== was) grow(was, high);
}
const changed = () => { if (run?.repeat) anew(); else show(); };
const small = (words) => words[0].toLowerCase() + words.slice(1);
const times = (n) => (n === 1 ? "once" : `${n} times`);
const counted = (step) => (step.open ? "" : step.gap ? "Your turn" : step.check ? "Check" : step.of === Infinity ? `${run.time}\u00d7` : `${step.ayat.length > 1 ? "Together, " : ""}${step.p} of ${step.of}`);
let soon;
function show() {
  if (word && (word.at !== at || word.k !== (aim ?? page) || !word.el.isConnected)) word = null;
  const now = aim ?? page, two = per(), next = [now + two, now + two + 1, now - 1, now - 2].slice(0, 2 + two), seen = [...pages.keys()].slice(now, now + two);
  clearTimeout(soon);
  Promise.all(seen.map(open)).then((late) => {
    if (late.includes(true) && told === "") return show();      // its meaning waited for the words
    if (marks) level();                                 // a page not drawn before had no lines to lay the meaning beside
    wake();
    clearTimeout(soon);
    soon = setTimeout(function one() { if (!turned) open(next.shift()); if (next.length) soon = setTimeout(one, 80); else sweep(aim ?? page); }, 80);
  });
  const x = ayat[at], step = run?.step, [lo, hi] = ends(), body = document.body.dataset, here = (!!run || !!pick) && ((marks && desk.matches && !!run) || onPage());
  body.does = run ? (run.repeat ? "repeat" : "listen") : "";
  body.sound = !run ? "idle" : paused ? "paused" : "on";
  body.pick = pick ? (lo === hi ? "one" : "many") : "";
  body.reading = reading ? "yes" : "";
  const sounds = step?.gap ? step.ayat : [at], lit = !step || step.open ? [] : sounds, held = (i) => !run && !!pick && i >= lo && i <= hi;
  light(lit, held);
  for (const b of all(".bsm")) b.classList.toggle("on", !!step?.open && +b.dataset.s === x.s);
  const mine = run ? sounds : Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), there = here && (pair() || marks || (!desk.matches && design !== "colour") ? reading : true) || !!word;
  const stopAt = tabStop(), y = ayat[stopAt];
  ayat.forEach((z, i) => { if (z.button) { z.button.tabIndex = i === stopAt ? 0 : -1; z.button.ariaPressed = String(held(i)); } });
  pages.forEach((p, k) => {
    const covered = pair() && there && k !== x.page && onPage(firstOf(k)), off = !flows && (k < now || k >= now + two || covered);
    p.box.classList.toggle("under", covered);
    if (p.box.inert !== off) p.box.inert = off;
  });
  if (marks) { swap(); choices(); stand(); shine(); }
  panel.classList.toggle("odd", pair() && x.page % 2 > 0);       // the page across is the right one
  const closed = shut();
  if (marks && desk.matches && closed) panel.classList.toggle("near", panel.getBoundingClientRect().left < (innerWidth + spread.offsetWidth) / 2 + 8);
  if (marks && desk.matches) panel.classList.toggle("open", there);              // the meaning is laid beside its ayah, so its place comes first
  if (!marks || there || closed) tell(flows ? (run && !run.repeat ? (away ? [] : [at]) : pick ? Array.from({ length: hi - lo + 1 }, (_, i) => lo + i) : run ? [at] : []) : !there ? (design === "colour" || closed ? [] : ids()) : pair() ? [...ayat.keys()].filter((i) => ayat[i].page === x.page) : mine, mine, marks && closed && there && !choosing);
  if (!flows) { panel.classList.toggle("open", there); panel.inert = !there && design !== "colour"; }
  bring(design === "colour" ? reading && here : there);

  if (stood !== null && stood !== now) lean = Math.sign(now - stood);
  stood = now;
  const s = surahs[y.s], p = pages[now], q = pages[now + two - 1] ?? p;
  put("surah", s.name);
  document.body.style.setProperty("--name", wide(s.name, "Book"));         // how long it is, in ems: on a phone it is as large as its place lets it be
  put("english", s.en);
  put("page", p === q ? `Page ${numberOf(p)}` : `Pages ${numberOf(p)}\u2060\u2013\u2060${numberOf(q)}`);
  put("left", String(numberOf(q))); put("right", String(numberOf(p)));
  put("juz", `Juz ${p.j}`);
  put("print", prints[id].name);
  const named = run && !pick ? called(x) : called(ayat[lo], ayat[hi]), many = lo < hi && (!run || !!pick);
  put("which", mine.length ? called(ayat[mine[0]], ayat[mine.at(-1)]) : named);      // the ayah whose meaning it stands over
  put("task", `Repeat ${small(named)}`);
  // How often, and while it repeats the app's gold beads: heard, sounding, to come. Where they would be too many or too small, the number.
  // In the silence the beads stay as they are, and Your turn stands in the ayah's place, as in the app.
  const last = step?.gap ? (step.turn === "each" ? run.steps.slice(0, run.k + 1).findLast((x) => x.p) : null) : step, plays = run?.repeat && last?.p && last.of <= (desk.matches ? 10 : 5) ? last.of : 0, many_ = often(), told_ = !run?.repeat || step.open ? `${sign(many_)}${many_ < Infinity ? "\u00d7" : ""}` : plays || !last ? "" : counted(last).replace("Together, ", "");
  const named_ = (a, z) => (a === z ? called(ayat[a]) : `${ayat[z].z > 99 ? "" : "Ayat "}${ayat[a].a || 1}\u2060\u2013\u2060${ayat[z].z}`), whose_ = !run?.repeat || step.open ? "" : step.gap ? "Your turn" : named_(step.ayat[0], step.ayat.at(-1));
  body.turn = step?.gap ? "yes" : "";
  put("whose", whose_);
  put("mult", told_);
  body.beads = plays > 5 ? "many" : plays ? "few" : "";
  for (const box of all(".beads")) [...box.children].forEach((n, k) => { n.className = !plays ? n.className : k >= plays ? "none" : k + 1 < last.p + !!step.gap ? "heard" : k + 1 === last.p ? "sounds" : ""; });
  for (const n of all("[data-do=times]")) n.ariaLabel = `How many times: ${run?.repeat && !step.open ? counted(step) : told_}`;
  const says = body.does === "repeat" ? (paused ? "Go on" : "Pause") : "Repeat", length = (t) => wide(t, "Book"), holds = length(told_);
  put("repeat", says);
  // On a phone the two halves of Repeat share its width by what they hold, in ems; one width for as long as a run has silences, so that the line between them stays.
  for (const [name, w] of [["--say", length(says)], ["--told", holds || 1], ["--room", Math.max(plays ? .68 * plays - .2 : holds, run?.repeat ? .8 * Math.max(length("Your turn"), length(called(ayat[hi])), together() ? length(named_(lo, hi)) : 0) : 0)]]) document.body.style.setProperty(name, w);
  put("listen", body.does === "listen" ? (paused ? "Go on" : "Pause") : body.does ? (paused ? "Stop" : "Skip") : "Listen");
  put("times", times(set.each));
  // How far it has come: the play that sounds, or whose turn it is.
  const far = run?.repeat ? counted(step) : "";
  put("count", far);
  put("where", marks ? (mine.length && here && !run?.repeat ? (many ? named_(lo, hi) : named) : `Page ${numberOf(p)}`) : far || (p === q ? `Page ${numberOf(p)}` : ""));
  put("each", String(run?.repeat && step.p ? step.p : set.each));
  for (const n of all(".title")) { const words = "\ufb8c" + s.band; if (n.textContent !== words) { n.textContent = words; n.style.setProperty("--mid", s.mid); } }
  for (const n of all("[data-do=next]")) n.disabled = !pages[now + two];
  for (const n of all("[data-do=prev]")) n.disabled = !pages[now - two];
  for (const n of all("[data-do=meaning]")) n.ariaPressed = String((marks ? there : reading) && !choosing);
  for (const n of all("[data-do=times]")) n.ariaExpanded = String(choosing && there);
  for (const n of all("[name=turn]")) n.checked = set.turn === "each";
  for (const n of all("[name=joined]")) { n.checked = set.joined; n.closest("label").classList.toggle("off", lo === hi); n.disabled = lo === hi; }
  for (const n of all("[name=each]")) n.checked = +n.value === set.each;
  keep("place", `${y.s}:${y.h}`);
  ink?.say();
  bloom();
  alive.look?.();
}
const ids = () => told.split(" ")[0].split(",").filter(Boolean).map(Number);      // what stands there while it closes

/* The slow light on the gold and the sway of the painted flowers: the demo's own alive.js. */
function wake() {
  if (alive.on) return;
  const plain = () => document.querySelector(".stage")?.classList.add("plain");      // where nothing can move, the flowers at the sides are still pictures
  if (calm.matches) return void plain();
  alive.on = true;
  (window.requestIdleCallback ?? setTimeout)(() => import("./alive.js").then((m) => { if (m.start(() => !!turned)) alive.look = m.look; else plain(); }).catch(plain));
}

/* ---- 4, Large: the pages run down, and the meaning opens between the lines ---- */

let eye = 0, gap = null, moving = 0, away = false;                  // the first ayah in view, the room the meaning stands in now
const room = () => innerHeight - ($("deck")?.offsetHeight ?? 0);
const lineOfAyah = (i) => runs.find((r) => +r.dataset.i === i)?.parentNode;
function seen(i) { const b = lineOfAyah(i)?.getBoundingClientRect(); return !!b && b.top > -b.height && b.top < room() - b.height; }
function looked() {
  const top = runs.find((r) => r.getBoundingClientRect().top > room() * .06);
  eye = top ? +top.dataset.i : ayat.length - 1;
  page = ayat[eye].page;
  along();
  show();
}
/* The room under the ayah's last line opens as the one before it closes, and all the while the ayah's own
   first line is held where the eye has it, or comes to where the whole of it can be read. */
function slide(i, old, fresh, now, still) {
  const line = lineOfAyah(i);
  if (!line) return;
  cancelAnimationFrame(moving);
  const own = runs.filter((r) => +r.dataset.i === i), from = line.getBoundingClientRect().top, was = old?.offsetHeight ?? 0, high = (fresh ?? gap)?.firstChild.offsetHeight ?? 0;
  if (fresh) fresh.style.height = "0px";
  const inside = old && line.compareDocumentPosition(old) & 4 && old.compareDocumentPosition(fresh ?? own.at(-1)) & 4 ? was : 0;
  const long = (fresh ?? gap)?.isConnected ? (fresh ?? gap).getBoundingClientRect().top - from - inside + high : own.at(-1).getBoundingClientRect().bottom - from - inside, low = line.offsetHeight * .5, far = Math.abs(from) > 2 * innerHeight;
  const to = still || (from >= low && from + long <= room() - 24) ? from : Math.max(low, Math.min(now || far ? room() * .3 : from, room() - 24 - long));
  const step = (p) => {
    const e = p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
    if (old) old.style.height = `${was * (1 - e)}px`;
    if (fresh) fresh.style.height = p < 1 ? `${high * e}px` : "";
    // the gold band behind a line that opens a juz (Indopak) goes down with its line
    for (const n of all(".lines[style*='--juz']")) { const own = [...n.children].filter((x) => !x.matches(".gap"))[parseInt(n.style.getPropertyValue("--juz"))]; if (own) n.style.setProperty("--push", `${own.offsetTop - parseInt(n.style.getPropertyValue("--juz")) * own.offsetHeight}px`); }
    pager.scrollTop += line.getBoundingClientRect().top - (from + (to - from) * e);
    if (p === 1) old?.remove();
  };
  if (now || far || calm.matches) return void step(1);
  let began;
  moving = requestAnimationFrame(function one(t) { const p = Math.min(1, (t - (began ??= t)) / 600); step(p); if (p < 1) moving = requestAnimationFrame(one); });
}
function part(ids) {
  const key = `${ids.join()} ${id}`;
  if (key === told) return;
  const first = !told, old = gap?.isConnected ? gap : null;
  told = key;
  gap = null;
  for (const n of all(".gap")) if (n !== old) n.remove();
  if (ids.length) {
    const line = runs.findLast((r) => +r.dataset.i === ids.at(-1)).parentNode, paper = line.closest(".paper");
    const how = panel.querySelector(".how").cloneNode(true);
    gap = make("div", { className: "gap" }, make("div", { className: "note" }, ...ids.map((i) => entry(i, ids.length > 1)), credit(), how));
    (paper.matches(".opening") ? paper : line).after(gap);
  }
  slide(ids[0] ?? eye, old, gap, first || !placed, !ids.length);
  if (gap && !first && !calm.matches) gap.firstChild.animate({ opacity: [0, 1] }, { duration: 400, delay: 150, fill: "backwards", easing: "ease-out" });
}

/* ---- the controls ---- */

let press = null;
addEventListener("pointerdown", (e) => { press = [e.clientX, e.clientY]; }, true);
/* Marks: the night, or another print, spreads out from the hand. Between two prints goes a ring of bare paper, so that no letter of one meets a letter of the other. */
const change = (what, bare, tint) => {
  if (!document.startViewTransition || document.hidden) return what();
  const [x, y] = press ?? [innerWidth, innerHeight], root = document.documentElement;
  root.style.setProperty("--at", `${x}px ${y}px`);
  root.style.setProperty("--reach", `${Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 240}px`);
  root.style.setProperty("--bare", bare ? "70px" : "0px");
  root.toggleAttribute("data-tint", !!tint);
  document.startViewTransition(what);
};
const release = () => { pick = null; if (marks || !desk.matches) reading = false; if (run) stop(); else show(); };
const DO = {
  listen() {
    if (run?.repeat) return paused ? stop() : skip(1);
    if (run) return hold();
    const open = choosing && reading;
    if (open && !run) return DO.repeat();               // the box says what will be heard
    if (open) DO.times();
    start();
  },
  repeat() { if (run?.repeat) return hold(); if (choosing && reading) DO.times(); repeat(); },
  next: () => turnBy(1),
  prev: () => turnBy(-1),
  meaning() { if (word || (choosing && reading)) { choosing = false; word = null; return show(); } choosing = false; if (!run && !pick) pick = { a: tabStop(), b: tabStop() }; if (run && !onPage()) goTo(at); reading = !reading; if (pair()) keep("meaning", reading ? "yes" : "no"); show(); },
  fold() { if (choosing && reading && desk.matches) return DO.times(); word = null; reading = false; if (pair()) keep("meaning", "no"); show(); },
  rest() { deep = !deep; show(); },
  /* The page is written on: the box of Repeat and the lists go away first, and what plays goes on. */
  async pen() {
    ink ??= (await import("./ink.js")).default({ field, page: () => pages[aim ?? page], name: (p) => `${id} ${p.p}`, calm });
    all("[popover]:popover-open").forEach((n) => n.hidePopover());
    if (choosing && reading) DO.times();
    for (const r of runs) r.classList.remove("over");
    ink.up(true);
  },
  check() { set.check = !set.check; changed(); },
  /* It closes on what it was opened over: beside the page the meaning may have stood there. */
  times() { word = null; if (choosing && reading) { reading = desk.matches && before; choosing = !reading; return show(); } deep = false; before = reading; if (!run && !pick) pick = { a: tabStop(), b: tabStop() }; if (run && !onPage()) goTo(at); choosing = reading = true; run && !run.repeat ? joins() : show(); },
  sources() { const p = $("sources"); p.hidden = !p.hidden; for (const n of all("[data-do=sources]")) n.ariaExpanded = String(!p.hidden); },
  app() { if ($("looks").matches(":popover-open")) $("looks").hidePopover(); if (marks) below(!lower); else $("app").showPopover(); },
};
text.addEventListener("click", () => { if (design === "colour" && !desk.matches && !reading) DO.meaning(); });
document.addEventListener("click", (e) => DO[e.target.closest("[data-do]")?.dataset.do]?.());
/* As in the app: a choice is only a choice, and Repeat starts it. What already repeats is counted anew. */
for (const box of all(".choice")) box.addEventListener("click", (e) => {
  const n = e.target.closest("button"), { set: what } = box.dataset;
  if (!n) return;
  // As in the app, none together is one by one alone; and how often each is said is one number, together or not.
  if (what === "often") { set.each = +n.value; if (set.each < Infinity) set.alone = set.each; }
  else if (what === "join") { if (+n.value) set.join = +n.value; else if (together() && set.alone) set.each = set.alone; set.joined = +n.value > 0; }
  else set[what] = ["pause", "long"].includes(what) ? +n.value : n.value;
  changed();
});
for (const n of all("[data-reach]")) n.addEventListener("click", () => { reach(+n.dataset.reach); changed(); });
for (const [key, by] of [["less", -1], ["by", 1]]) for (const n of all(`[data-${key}]`)) n.addEventListener("click", () => { const name = n.dataset[key], list = COUNTS[name]; set[name] = list[list.indexOf(set[name]) + by] ?? set[name]; changed(); });
document.addEventListener("click", (e) => { if (marks && choosing && reading && desk.matches && e.target.isConnected && !e.target.closest(".how, .again, .turn, [popover], [data-do]") && !dragged && !(e.target.closest(".pages") && under(e) !== null)) DO.times(); });
/* ---- the foot ----
   It stands under the page as on any website, and the page with its controls goes up as far as the foot is high:
   nothing is laid over the words. The hand that goes on down a page reaches it too. */
let lower = false;
function below(open) {
  if (lower === open) return;
  lower = open;
  if (open && !desk.matches && reading) { word = null; reading = choosing = false; show(); }
  const foot = $("app");
  if (open) vine(foot).then((box) => {                  // it grows from the mark each time
    if (!box || calm.matches) return;
    box.classList.add("grows");
    clearTimeout(grew);
    grew = setTimeout(() => box.classList.remove("grows"), 1800);
  });
  foot.inert = !open;
  spread.inert = open;
  document.body.toggleAttribute("data-below", open);
  for (const n of all("[data-do=app]")) n.ariaExpanded = String(open);
}
let grew;
const FLOWERS = { madina: ["sky", "lapis"], classic: ["turq", "jade"], indopak: ["jade"], warsh: ["rose", "blush"] };      // the painted ones nearest each print's own colour
const CLEAR = { madina: ["sky"], classic: ["turq"], indopak: ["turq"], warsh: ["rose", "blush"] };                          // and on a night page, of those the app keeps for lapis
const vine = (foot) => import("./foot.js").then(({ default: weave }) => {
  const box = foot.querySelector(".grown"), ring = box.querySelector(".app-mark").offsetHeight, by = ring / 50, wide = foot.offsetWidth / by;
  box.querySelector("svg")?.remove();
  box.insertAdjacentHTML("afterbegin", weave(wide, 20 + 12, 3, (document.documentElement.classList.contains("dark") ? CLEAR : FLOWERS)[document.body.dataset.print]));
  for (const x of box.querySelectorAll("[data-style]")) x.style.cssText = x.dataset.style;      // written so, the site's own security rule lets it through
  box.style.setProperty("--wide", `${wide * by}px`);
  alive.look?.();
  return box;
}).catch(() => {});                                      // without it the mark stands alone
if (marks) {
  const foot = $("app");
  let was = 0;
  new ResizeObserver(() => {
    document.body.style.setProperty("--deep", `${foot.offsetHeight}px`);
    if (lower && was !== foot.offsetWidth) vine(foot);    // woven anew for another width
    was = foot.offsetWidth;
  }).observe(foot);
  document.addEventListener("click", (e) => { if (lower && !e.target.closest("#app, [data-do=app]")) below(false); }, true);
  let way = 0, then = 0, spent = false;
  addEventListener("wheel", (e) => {
    if (!desk.matches || Math.abs(e.deltaY) <= Math.abs(e.deltaX) || e.ctrlKey) return;
    if (e.timeStamp - then > 150) { way = 0; spent = false; }
    then = e.timeStamp;
    for (let n = e.target; n instanceof Element && n !== document.body; n = n.parentElement) if (n.matches("[popover]") || (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY))) return;
    way += e.deltaY;
    if (!spent && Math.abs(way) > 80) { spent = true; below(way > 0); }
  }, { passive: true });
  let held = null;
  addEventListener("touchstart", (e) => { held = lower ? e.touches[0].clientY : null; }, { passive: true });
  addEventListener("touchend", (e) => { if (held !== null && e.changedTouches[0].clientY - held > 40) below(false); held = null; }, { passive: true });
}

/* On a phone the sheet goes down under the finger, and on the way it can still come back. */
if (marks) {
  let pull = null;
  const down = () => { if (!pull) return; const { by } = pull; pull = null; panel.style.transition = panel.style.translate = ""; if (by > 56) DO.fold(); };
  panel.addEventListener("touchstart", (e) => { pull = desk.matches || (text.scrollTop > 0 && text.contains(e.target)) ? null : { y: e.touches[0].clientY, by: 0 }; }, { passive: true });
  panel.addEventListener("touchmove", (e) => {
    const by = pull ? e.touches[0].clientY - pull.y : 0;
    if (!pull || (!pull.by && by < 6)) return void (by < -4 && (pull = null));
    pull.by = Math.max(1, by);
    e.preventDefault();
    panel.style.transition = "none";
    panel.style.translate = `0 ${pull.by}px`;
  }, { passive: false });
  for (const kind of ["touchend", "touchcancel"]) panel.addEventListener(kind, down);
}
document.addEventListener("change", ({ target: n }) => {
  if (n.name === "speed") { set.speed = +n.value; pace(); if (!audio.paused) audio.onplaying(); $("speeds").hidePopover(); return show(); }
  else if (n.name === "voice") { $("voices").hidePopover(); return recite(reciter(n.value)); }
  else if (n.name === "tongue") { $("tongues").hidePopover(); return speak(TONGUES.find((t) => t.id === n.value)); }
  else if (n.name === "each") set.each = set.alone = +n.value;
  else if (n.name === "turn") set.turn = n.checked ? "each" : "none";
  else if (n.name === "joined") set.joined = n.checked;
  else if (n.name === "print") return void choose(n.value, colours);
  else if (n.name === "colours") return void (id === "madina" ? tint(n.checked) : choose("madina", n.checked));
  else if (n.name === "paper") return void change(() => { const { classList } = document.documentElement; classList.toggle("dark", n.value === "dark"); classList.toggle("cream", n.value === "paper"); keep("theme", n.value); show(); });
  else return;
  if (run?.repeat) anew(); else show();
});
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest("input, [popover]")) return;
  const { key } = e, by = { ArrowDown: 1, ArrowUp: -1 }[key];
  if (key === " " && !e.target.closest("button, a, summary")) run ? hold() : DO.listen();
  else if (by && marks && !e.shiftKey) run?.repeat ? skip(by) : ayat[at + by] && touch(at + by, true);
  else if (by && !run) {
    const to = pick ? pick.b + by : tabStop();
    if (!ayat[to] || (e.shiftKey && pick && ayat[to].part !== ayat[pick.a].part)) return;
    pick = e.shiftKey && pick ? { a: pick.a, b: to } : { a: to, b: to };
    goTo(to);
    show();
    if (pager.contains(e.target)) ayat[to].button.focus({ preventScroll: true });
  } else if (ARROWS[key]) turnBy(ARROWS[key]);
  else if (key === "r") repeat();
  else if (key === "Escape" && document.querySelector("[popover]:popover-open")) return;       // the list over it closes first, by itself
  else if (key === "Escape" && lower) below(false);
  else if (key === "Escape" && inking()) ink.up(false);
  else if (key === "Escape") word ? DO.meaning() : reading && (marks || !desk.matches) ? DO.fold() : run?.repeat || release();      // a repeat ends with Stop alone
  else return;
  e.preventDefault();
});
// The ring is for the keyboard only.
const keyed = document.documentElement.dataset;
addEventListener("pointerdown", () => { delete keyed.keys; }, true);
addEventListener("keydown", (e) => { if (e.key === "Tab" || e.key.startsWith("Arrow")) keyed.keys = "yes"; }, true);
for (const kind of ["focusin", "focusout"]) pager.addEventListener(kind, (e) => runs.forEach((r) => r.classList.toggle("focus", kind === "focusin" && !!keyed.keys && r.dataset.i === e.target.dataset.i)));

/* A list opens beside the word that was pressed, on the side with the most room, and grows from it. */
for (const box of all("[popover]")) box.addEventListener("toggle", (e) => { if (e.newState === "open") seat(box); });
/* Everyone who has recited this surah, in the app's groups and order. */
const plainly = (name) => name.replace(/ \(.*/, "");         // under the name of the style it is not said again
$("voices").addEventListener("beforetoggle", (e) => {
  if (e.newState !== "open") return;
  const { s } = ayat[ends()[0]], now = whose(s);
  $("voices").replaceChildren(...[...new Set([...(id === "warsh" ? ["warsh"] : []), ...VOICES.map((v) => v.style)])].flatMap((style) => [make("h3", { textContent: style[0].toUpperCase() + style.slice(1) }), ...VOICES.filter((v) => v.style === style && (!v.has || v.has.includes(s))).map((v) =>
    make("label", {}, make("input", { type: "radio", name: "voice", value: v.id, checked: v === now }), make("span", { textContent: plainly(v.name) }, make("small", { lang: "ar", dir: "rtl", textContent: v.ar.split(" · ")[0] })), make("i", { className: "tick" })))]));
});
/* Every translation, under its language's own name, as the app groups them. */
$("tongues").addEventListener("beforetoggle", (e) => {
  if (e.newState !== "open") return;
  $("tongues").replaceChildren(...Object.entries(LANGUAGES).flatMap(([lang, name]) => [make("h3", { lang, textContent: name }), ...TONGUES.filter((t) => t.lang === lang).map((t) =>
    make("label", {}, make("input", { type: "radio", name: "tongue", value: t.id, checked: t === tongue }), make("span", { textContent: t.by }), make("i", { className: "tick" })))]));
});
for (const box of [$("voices"), $("tongues")]) box.addEventListener("toggle", (e) => { const n = e.newState === "open" && box.querySelector("label:has(:checked)"); if (n) box.scrollTop = n.offsetTop - (box.clientHeight - n.offsetHeight) / 2; });
/* Another translation: its words are fetched first, and then they take the place of the ones that stand here. */
let asked;
async function speak(t) {
  asked = t;
  const seen = [...pages.keys()].slice(page, page + per()).map((k) => pages[k]), had = ends().map((i) => [ayat[i].s, ayat[i].h]);
  try { await Promise.all([...seen.map((p) => sayings(p.f, p.z, t)), sayings(had[0], had[1], t)]); } catch { return say("This translation did not open. Check your connection.", true); }
  if (asked !== t) return;
  tongue = t;
  keep("tongue", t.id);
  for (const n of all('[data-show="tongue"]')) n.textContent = t.by;
  show();
}
const seated = () => all("[popover]:popover-open").forEach(seat);
let sat;
addEventListener("resize", () => { seated(); clearTimeout(sat); sat = setTimeout(seated, 450); });        // and again when the page and the box of Repeat have come to rest
let pressed;                                          // of two ways to one list, it opens beside the one that was pressed
addEventListener("click", (e) => { pressed = e.target.closest("[popovertarget]") ?? pressed; }, true);
function seat(box) {
  const by = [pressed, ...all(`[popovertarget="${box.id}"]`)].find((n) => n?.getAttribute("popovertarget") === box.id && n.offsetWidth), from = by?.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, gone = from ? spread.parentNode.getBoundingClientRect().top : 0;
  if (gone) from.y -= gone;                              // the page is still on its way down from the foot
  if (!from) return void (box.style.left = `${(innerWidth - w) / 2}px`, box.style.top = `${innerHeight - h - $("deck").offsetHeight - 6}px`);
  const left = by.matches(".by") ? Math.max(12, Math.min(from.left - 20, innerWidth - w - 12)) : marks && desk.matches ? innerWidth - w - 14 - (innerWidth - from.left) : between(from.left - 18, 12, (all(".side, .panel, .rail").find((n) => n.contains(all(`[popovertarget="${box.id}"]`).find((b) => b.offsetWidth)))?.getBoundingClientRect().right ?? innerWidth) - w - 12), below = innerHeight - from.bottom > from.top;
  box.style.left = `${left}px`;
  if (box.id === "speeds") return void (box.style.left = `${from.left - 6}px`, box.style.top = `${between(from.top - h - 4, 12, innerHeight - h - 12)}px`);
  if (marks && desk.matches) return void (box.style.top = `${between(box.id === "places" ? from.top : from.top + from.height / 2 - h / 2, 12, innerHeight - h - 12)}px`);
  box.style.top = `${between(below ? from.bottom + 6 : from.top - h - 6, 12, innerHeight - h - 12)}px`;
}

/* Large shows the two painted pages whole before anything opens under them. */
const whole = (i) => flows && pages[ayat[i].page].p < 3 && (pager.scrollTop = pages[ayat[i].page].box.offsetTop, eye = i, true);
/* To a surah's first ayah here, which is then picked, so that its meaning is seen at once. */
/* To any ayah of the book. The page it is on is asked for first, so that it turns over with its words on it; it does not wait for long. */
let bound;
async function jump(i, k = ayat[i].page) {
  const mine = bound = {}, on = k - (k % per());
  if (Math.abs(k - (aim ?? page)) > 1) await Promise.race([Promise.all([on, on + per() - 1].map(open)), new Promise((r) => setTimeout(r, 700))]);
  if (bound !== mine || !pages[k]) return;
  if (flows) told = ""; if (run) { pick = null; stop(); } goTo(i); if (k !== ayat[i].page) turnTo(k); pick = whole(i) ? null : { a: i, b: i, soft: true }; if (pair()) reading = i > 0 && keep("meaning") !== "no"; show(); }
function places(words = "") {
  const q = words.trim().toLowerCase(), bare = (t) => t.toLowerCase().normalize("NFD").replace(/[^a-z\u0621-\u064a]/g, ""), now = ayat[tabStop()].s;
  const at_ = (s, a = 1) => place.get(`${s}:${a}`), to = (name, i, k = ayat[i]?.page) => (i === undefined ? [] : [[name, i, k]]);
  const [, s, a] = q.match(/^(\d+)\D+(\d+)$/) ?? [], n = /^\d+$/.test(q) ? +q : 0, k = n ? pages.findIndex((p) => numberOf(p) === n) : -1;
  const first_ = (x) => !!q && [x.name, x.name.replace(/^\S+?-/, ""), x.ar, x.ar.replace(/^ال/, "")].some((t) => bare(t).startsWith(bare(q)));      // a name that begins so comes before one that only has it
  const rows = s ? to(`${surahs[s]?.name} ${a}`, at_(s, a))
    : n ? [...to(surahs[n]?.name, at_(n)), ...(data.begins[n - 1] ? to(`Juz ${n}`, at_(...data.begins[n - 1])) : []), ...(k < 0 ? [] : to(`Page ${n}`, firstOf(k), k))]
    : [...Object.entries(surahs).filter(([, x]) => !q || [x.name, x.en, x.ar].some((t) => bare(t).includes(bare(q)))).sort(([, x], [, y]) => first_(y) - first_(x)).flatMap(([s, x]) => to(x.name, at_(s))), ...(q && "ayatalkursi".includes(bare(q)) ? to("Ayat al-Kursi", at_(2, 255)) : [])];
  $("list").replaceChildren(...rows.map(([name, i, k]) => {
    const b = make("button", { type: "button" }, make("span", { textContent: name }), make("small", { textContent: numberOf(pages[k]) }));
    if (!q && ayat[i].s === now) b.ariaCurrent = "true";
    b.onclick = () => { $("places").hidePopover(); jump(i, k); };
    return b;
  }));
}
$("find").oninput = () => places($("find").value);
$("find").onkeydown = (e) => { if (e.key === "Enter") $("list").firstChild?.click(); };
$("places").addEventListener("beforetoggle", (e) => { if (e.newState === "open") { $("find").value = ""; places(); } });
$("places").addEventListener("toggle", (e) => {
  if (e.newState !== "open") return;
  const now = $("list").querySelector("[aria-current]");
  if (now) $("list").scrollTop = now.offsetTop - ($("list").clientHeight - now.offsetHeight) / 2;
  if (matchMedia("(hover: hover)").matches) $("find").focus({ preventScroll: true });
});

/* Another print: the same ayah stays, or the nearest one that is in it. */
let wanted;
async function choose(which, coloured) {
  const mine = wanted = which + coloured, { s, h } = ayat[at], held = !!pick;
  let seen;
  try {
    const to = (await book(which)).pages, k = Math.max(0, to.findIndex((p) => !earlier(p.z, [s, h])));
    seen = to.slice(k - (k % per()), k - (k % per()) + per());
    await Promise.all(seen.map((p) => brought(p, which)));
  } catch { looks(); return say("This print did not open. Check your connection.", true); }
  const art = [...seen.filter((p) => p.p < 3).map((p) => garden(which, p.p)).flatMap((x) => [x, `${x}-base`]), ...(marks ? [] : seen.flatMap((p) => p.l.filter((l) => l.h).map((l) => title(which, l.h).art)))];
  await Promise.allSettled([...seen.map((p) => font(...face(which, coloured, p.p))), which !== "indopak" && font("marks", "ttf"), ...art.map(picture)]);
  if (wanted !== mine) return;
  change(() => {
    if (run) stop();
    turned?.end();
    lay(which, coloured);
    at = ayat.map((x, i) => [x.s === s ? Math.max(x.h - h, h - x.to, 0) : 1000 + Math.abs(x.s - s), i]).sort((x, y) => x[0] - y[0])[0][1];
    pick = held ? { a: at, b: at, soft: true } : null;
    aim = null;
    page = ayat[at].page - (ayat[at].page % per());
    pager.scrollTo({ left: -page * leaf(), behavior: "instant" });
    looks();
    show();
  }, true);
  keep("print", which);
  keep("colours", coloured ? "yes" : "");
}
/* The colours of tajweed, on or off. The words stand in the same places in both, so nothing is laid again, nothing stops, and only the colours come in. */
async function tint(coloured) {
  const mine = wanted = id + coloured, faces = pages.map((p) => face(id, coloured, p.p)), seen = [...pages.keys()].slice(page, page + per());
  const [failed] = (await Promise.allSettled(seen.map((k) => font(...faces[k])))).filter((x) => x.status === "rejected");
  if (wanted !== mine) return;
  if (failed) return looks();                         // the words stay as they are
  change(() => {
    turned?.end();
    colours = coloured;
    document.body.dataset.colours = colours ? "yes" : "";
    pages.forEach((p, k) => { [p.font, p.kind] = faces[k]; p.box.querySelector(".lines").style.fontFamily = p.font; if (!seen.includes(k)) p.box.classList.remove("ready"); });       // the others wait for their letters again
    for (const n of all(".said")) if (word) n.style.fontFamily = getComputedStyle(word.el).fontFamily;
    looks();
    show();
  }, false, true);
  keep("colours", coloured ? "yes" : "");
}
const looks = () => { for (const n of all("[name=paper]")) n.checked = n.value === (night() ? "dark" : document.documentElement.classList.contains("cream") ? "paper" : "white"); for (const n of all("[name=print]")) n.checked = n.value === id; for (const n of all("[name=colours]")) n.checked = colours; };

await book(prints[keep("print")] ? keep("print") : "madina").catch((e) => { say("The book did not open. Check your connection, and load the page again.", true); throw e; });
lay(keep("print"), keep("colours") === "yes");
looks();
for (const n of all('[data-show="tongue"]')) n.textContent = tongue.by;
at = place.get(location.hash.slice(1).replace("-", ":")) ?? place.get(keep("place")) ?? 0;
pick = whole(at) ? null : { a: at, b: at, soft: true };                  // the first ayah is picked, so that a visitor sees at once what a tap does
page = ayat[at].page - (ayat[at].page % per());
reading = pair() && at > 0 && keep("meaning") !== "no";      // the two painted pages are first seen whole
pager.scrollTo({ left: -page * leaf(), behavior: "instant" });
show();
watched.observe(pager);                                       // only now: Safari tells a size once, and before the book came that was lost, and with it every turn by a finger
document.fonts.load("1em Book").then(show, () => {});       // its words are measured
addEventListener("hashchange", () => { const i = place.get(location.hash.slice(1).replace("-", ":")); if (i !== undefined) jump(i); });
