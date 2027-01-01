/* The pen, as in the app (InkLayer.swift): its tools in its order, in its ten colours. What is written lies under the
   letters, so it never covers a word, and it is kept for this visit alone: nothing is saved, and nothing is sent. */
const KINDS = ["pen", "mark"], NAMES = { pen: ["Black", "Red", "Blue", "Green", "Purple"], mark: ["Yellow", "Red", "Blue", "Green", "Purple"] };
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONS = {
  done: icon('<path d="M5.5 12.5l4.5 4.5 8.5-9.5"/>'),
  pen: icon('<path d="M12 3.5l5.2 9.3-2.6 6.7H9.4l-2.6-6.7zM12 3.5v8"/><circle cx="12" cy="13" r="1.5"/>'),
  mark: icon('<path d="M15.8 4l4.2 4.2-8 8-4.2-4.2zM7.8 12l-1.3 4.1 1.4 1.4 4.1-1.3M6.5 17.5l-2 2h4"/>'),
  rub: icon('<path d="M9 19.5l-4.4-4.4a1.5 1.5 0 0 1 0-2.1l8.2-8.2a1.5 1.5 0 0 1 2.1 0l4.5 4.5a1.5 1.5 0 0 1 0 2.1l-8.1 8.1zM8.9 8.7l6.6 6.6M9 19.5h10.5"/>'),
  clear: icon('<path d="M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7M10.3 10.5v5.5M13.7 10.5v5.5"/>'),
  undo: icon('<path d="M8.5 5.5l-4 4 4 4M4.5 9.5H14a5 5 0 0 1 0 10H9"/>'),
};
const TOOLS = [["done", "Done"], ["pen", "Pen"], ["mark", "Highlight"], ["rub", "Erase"]];
const SVG = "http://www.w3.org/2000/svg";

/* page() is the page in view; name(p) what it is called, for as long as the visit lasts. */
export default function pen({ field, page, name, calm }) {
  const kept = new Map(), body = document.body.dataset;        // of each page: what is on it, and what was before each change
  const of = (p) => kept.get(name(p)) ?? kept.set(name(p), { on: [], was: [] }).get(name(p));
  let tool = "pen", last = "pen", colour = 0, now = null;       // now: the line being drawn, or the hand that rubs out

  /* ---- on the page ---- */
  const size = (p) => { const lines = p.box.querySelector(".lines"); return { lines, w: lines.offsetWidth, h: lines.offsetHeight, row: lines.querySelector(".line")?.offsetHeight ?? lines.offsetHeight / 15 }; };
  const thick = (kind, { w, row }) => (kind === "pen" ? Math.max(1.5, w * .0042) : row * .62);
  const trace = (at, { w, h }) => {
    const xy = at.map(([x, y]) => [x * w, y * h]), f = (n) => n.toFixed(1), [x, y] = xy[0];
    let d = `M${f(x)} ${f(y)}`;
    for (let i = 1; i < xy.length - 1; i++) { const [a, b] = xy[i], [c, e] = xy[i + 1]; d += `Q${f(a)} ${f(b)} ${f((a + c) / 2)} ${f((b + e) / 2)}`; }
    return d + (xy.length > 1 ? `L${f(xy.at(-1)[0])} ${f(xy.at(-1)[1])}` : "h.1");
  };
  const fade = (el, on) => { const a = !calm.matches && el.animate({ opacity: on ? [0, getComputedStyle(el).opacity] : [getComputedStyle(el).opacity, 0] }, { duration: 250, easing: "ease-out", fill: on ? "none" : "forwards" }); if (!on) a ? (a.onfinish = () => el.remove()) : el.remove(); };
  /* Everything written is kept as parts of the block of lines, so it stays on its words at any size. */
  function draw(p, gently) {
    const { on } = of(p), old = p.box.querySelector(".ink");
    if (!p.full || (!on.length && !old)) return;
    const s = size(p), svg = old ?? document.createElementNS(SVG, "svg");
    if (!old) { svg.classList.add("ink"); svg.setAttribute("aria-hidden", "true"); s.lines.before(svg); }
    Object.assign(svg.style, { left: `${s.lines.offsetLeft}px`, top: `${s.lines.offsetTop}px`, width: `${s.w}px`, height: `${s.h}px` });
    for (const el of [...svg.children]) if (!on.some((x) => x.el === el)) gently ? fade(el) : el.remove();
    on.forEach((x, i) => {
      const fresh = x.el?.parentNode !== svg;
      if (fresh) { x.el = document.createElementNS(SVG, "path"); x.el.setAttribute("class", `${x.kind} k${x.colour}`); const next = on.slice(i + 1).find((y) => y.el?.parentNode === svg); svg.insertBefore(x.el, next?.el ?? null); }
      x.el.setAttribute("stroke-width", thick(x.kind, s).toFixed(2));
      x.el.setAttribute("d", trace(x.at, s));
      if (fresh && gently) fade(x.el, true);
    });
  }

  /* ---- the hand ---- */
  const place = (e) => { const b = now.size.lines.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
  const changing = (p) => { const x = of(p); x.was.push(x.on); x.on = [...x.on]; return x; };
  function rub(to) {
    const { p, size: s } = now, [x, y] = now.at ?? to, far = Math.hypot((to[0] - x) * s.w, (to[1] - y) * s.h), many = Math.max(1, Math.ceil(far / 4)), svg = p.box.querySelector(".ink");
    now.at = to;
    if (!svg) return;
    const dot = svg.createSVGPoint(), gone = new Set();
    for (let k = 1; k <= many; k++) for (const [dx, dy] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6], [4, 4], [-4, 4], [4, -4], [-4, -4]]) {
      dot.x = (x + (to[0] - x) * k / many) * s.w + dx;
      dot.y = (y + (to[1] - y) * k / many) * s.h + dy;
      for (const line of of(p).on) if (line.el?.isPointInStroke(dot)) gone.add(line);
    }
    if (!gone.size) return;
    if (!now.did) { changing(p); now.did = true; }       // all that one stroke of it takes away comes back together
    of(p).on = of(p).on.filter((line) => !gone.has(line));
    draw(p, true);
    say();
  }
  const mine = (e) => body.pen === "yes" && e.target.closest?.(".pages");
  field.addEventListener("pointerdown", (e) => {
    if (!mine(e)) return;
    e.stopPropagation();
    if (!e.isPrimary || e.button || !page().full) return;
    const p = page();
    now = { p, id: e.pointerId, size: size(p) };
    field.setPointerCapture(e.pointerId);
    if (tool === "rub") return rub(place(e));
    now.line = { kind: tool, colour, at: [place(e)] };
    changing(p).on.push(now.line);
    draw(p);
    say();
  }, true);
  field.addEventListener("pointermove", (e) => {
    if (body.pen !== "yes") return;
    if (!now || e.pointerId !== now.id) return;
    e.stopPropagation();
    if (page() !== now.p) return void (now = null);       // the voice has turned the page under the hand: what was drawn stays on its own
    const all = e.getCoalescedEvents?.() ?? [];
    for (const x of all.length ? all : [e]) {
      const to = place(x);
      if (tool === "rub") { rub(to); continue; }
      const { at } = now.line, [a, b] = at.at(-1);
      if (Math.hypot((to[0] - a) * now.size.w, (to[1] - b) * now.size.h) > 1.2) at.push(to);
    }
    if (now.line) now.line.el.setAttribute("d", trace(now.line.at, now.size));
  }, true);
  for (const kind of ["pointerup", "pointercancel"]) field.addEventListener(kind, (e) => {
    if (!now || e.pointerId !== now.id) return;
    e.stopPropagation();
    if (kind === "pointercancel" && now.line) { const x = of(now.p); x.on = x.was.pop(); draw(now.p); }      // two fingers look closer, and write nothing
    now = null;
    say();
  }, true);
  field.addEventListener("click", (e) => { if (mine(e)) e.stopPropagation(); }, true);

  /* ---- the tools ---- */
  const html = `<div class="tools" role="group" aria-label="Pen">${TOOLS.map(([id, word]) => `<button type="button" class="item cart up ${id}" data-ink="${id}">${ICONS[id]}<span>${word}</span></button>`).join("")}<div class="inks">${[0, 1, 2, 3, 4].map((n) => `<button type="button" class="dot k${n}" data-ink="${n}"><i></i></button>`).join("")}<button type="button" class="item clear" data-ink="clear">${ICONS.clear}<span>Clear</span></button></div><button type="button" class="item undo" data-ink="undo">${ICONS.undo}<span>Undo</span></button></div>`;
  const homes = [document.querySelector(".rail .do"), document.getElementById("deck")], all = (s) => document.querySelectorAll(s);
  for (const box of homes) box.insertAdjacentHTML("beforeend", html);
  function say() {
    const { on, was } = of(page());
    body.tool = tool;
    body.wet = last;
    for (const n of all(".tools [data-ink]")) {
      const id = n.dataset.ink, dot = /\d/.test(id);
      if (dot) n.ariaLabel = NAMES[last][id];
      if (dot || KINDS.includes(id) || id === "rub") n.ariaPressed = String(dot ? +id === colour : id === tool);
      if (id === "undo") n.disabled = !was.length;
      if (id === "clear") n.disabled = !on.length;
      if (dot || id === "clear") n.inert = (id === "clear") !== (tool === "rub");
    }
  }
  const DO = {
    done: () => up(false),
    undo() { const p = page(), x = of(p); if (!x.was.length) return; x.on = x.was.pop(); draw(p, true); },
    clear() { const p = page(); changing(p).on = []; draw(p, true); },
  };
  document.addEventListener("click", (e) => {
    const n = e.target.closest(".tools [data-ink]"), id = n?.dataset.ink;
    if (!n) return;
    if (DO[id]) DO[id]();
    else if (/\d/.test(id)) { colour = +id; if (tool === "rub") tool = last; }       // as in the app, a colour is something to write with
    else { tool = id; if (id !== "rub") last = id; }
    say();
    if (e.detail) n.blur();                              // the space bar goes on being for the voice
  });
  /* The controls give their place to the tools, and take it back. */
  function up(on) {
    if ((body.pen === "yes") === on) return;
    const was = homes.map((n) => n.offsetHeight);
    now = null;
    body.pen = on ? "yes" : "";
    say();
    homes.forEach((n, k) => {
      if (!n.offsetWidth || calm.matches) return;
      if (was[k] !== n.offsetHeight) n.animate({ height: [`${was[k]}px`, `${n.offsetHeight}px`] }, { duration: 250, easing: "cubic-bezier(.35, .1, .2, 1)" });
      for (const x of n.children) if (x.offsetWidth) x.animate({ opacity: [0, 1] }, { duration: 250, easing: "ease-out" });
    });
  }
  return { up, draw, say, sized: (list) => list.forEach((p) => kept.has(name(p)) && draw(p)) };
}
