/* The app's Repeat as plain functions, with no page and no sound in them (RepeatEngine.swift), so that
   tests/plan.mjs can walk a whole plan without playing it. A setting is
   { from, to, how: "one" | "together", each, alone, join, first: "first" | "last", turn: "none" | "each" | "memory", pause, turns, long, check }. */
const upTo = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/* Each ayah on its own and, where they join up, all the ayat so far after each new one: from the first ayah
   on, or from the last one back. They are always said in the order of the book. */
export function rows({ from, to, how, each, alone, join, first }) {
  const all = upTo(from, to);
  if (how !== "together" || all.length < 2) return all.map((a) => ({ ayat: [a], n: each, own: true }));
  return all.flatMap((_, k) => {
    const ayat = first === "last" ? all.slice(-k - 1) : all.slice(0, k + 1), fresh = first === "last" ? ayat[0] : ayat.at(-1);
    return [...(alone ? [{ ayat: [fresh], n: alone, own: true }] : []), ...(k || !alone ? [{ ayat, n: join }] : [])];
  });
}

/* What is heard, row by row, in the app's words (PlanWords.swift). Never more than five rows, so that the box stays as high as it is while ayat are added. */
export function heard(set, numbers = (a) => [a]) {        // the Warsh print counts some ayat as one, and al-Fatihah's Bismillah as none
  const named = (ayat) => {
    const all = ayat.flatMap(numbers), n = all.filter(Boolean), said = n.length < 2 ? `Ayah ${n[0]}` : n.length > 4 ? `Ayat ${n[0]} to ${n.at(-1)}` : `Ayat ${n.slice(0, -1).join(", ")} and ${n.at(-1)}`;
    return n.length === all.length ? said : n.length ? `Bismillah and a${said.slice(1)}` : "Bismillah";
  }, times = (n) => (n === 1 ? "once" : `${n} times`);
  const all = rows(set).map(({ ayat, n }) => [named(ayat), ayat.length > 1 ? `together, ${times(n)}` : times(n), ayat.length > 1]);
  return all.length > 5 ? [...all.slice(0, 3), [set.first === "last" ? `And so on, back to ${numbers(set.from)[0] || "Bismillah"}` : `And so on, up to ${numbers(set.to).at(-1)}`, "", false], all.at(-1)] : all;
}

/* Every play and every silence, in order. A silence is as long as what the reader has to say in it. A row that
   goes on until it is stopped is here once, and its last step says how far back it goes. */
export function steps(set, seconds) {
  const { turn, pause = 1, turns = 1, long = 1, check = true } = set;
  return rows(set).flatMap(({ ayat, n, own }) => {
    const play = (more) => ayat.map((a) => ({ a, ayat, own, ...more })), quiet = (by) => ({ gap: ayat.reduce((t, a) => t + seconds(a), 0) * by, a: ayat[0], ayat, own, turn });
    const plays = upTo(1, n === Infinity ? 1 : n).flatMap((p) => [...play({ p, of: n }), ...(turn === "each" ? [quiet(pause)] : [])]);
    if (n === Infinity) { plays.at(-1).back = plays.length - 1; return plays; }
    if (turn !== "memory") return plays;
    return [...plays, ...upTo(1, turns).flatMap((k) => [quiet(long), ...(k < turns || check ? play({ check: k === turns ? "last" : own ? "again" : "more" }) : [])])];
  });
}

/* A choice changed while it plays, as in the app (follow and resettled). What sounds goes on, and stands in the new order
   where it stood: in the same row, at the same play or the last there is of it now; or, where that row is gone, at the same
   ayah. The silence after a play goes on too, and the play that was to come has its new place. on is false where a silence is
   not wanted any more: k is then what follows it. Nothing comes back where the ayah that sounds is not among them any more. */
export function moved({ steps: was, step, k, time, round, rounds }, now) {
  const kind = (x) => (x.gap ? x.turn : x.check ?? "play"), beside = (x) => (y) => y.own === x.own && y.ayat?.length === x.ayat.length && y.ayat[0] === x.ayat[0];
  const place = (x, p = x.of === Infinity ? time : x.p) => {
    const row = now.some(beside(x)) && beside(x), here = (y) => y.a === x.a && (!row || row(y));
    if (row && x.p) return now.findLastIndex((y) => here(y) && y.p <= p);
    const same = now.findIndex((y) => here(y) && kind(y) === kind(x)), first = now.findIndex(here), more = x.check === "more" && !row;
    if (same >= 0 && !more) return same;
    return more || !(row || now[first]?.own) ? first : now.findLastIndex((y) => y.p && beside(now[first])(y));      // a turn that is gone stands at the end of its plays
  };
  /* What is heard after the play at i, without the silence between them. */
  const after = (i) => { const j = now[i].back === undefined && now[i + 1]?.turn === "each" ? i + 1 : i; return now[j].back === undefined ? j + 1 : j - now[j].back; };
  const at = (i, more) => ({ steps: now, step: now[i], k: i, time: 1, round, on: true, ...more });
  if (step.turn !== "each" || !step.gap) {
    const i = place(step);
    if (i < 0) return null;
    return step.gap && !now[i].gap ? at(after(i), { on: false }) : at(i, { time: now[i].of === Infinity ? step.p ?? 1 : 1 });
  }
  const again = step.back !== undefined, over = !again && !was[k + 1] && round < rounds, next = again ? was[k - step.back] : over ? was.find((x) => x.ayat) : was[k + 1];
  const p = next?.of === Infinity ? time + 1 : next?.p, to = next ? place(next, p) : -1, said = was.slice(0, k + 1).findLast((x) => x.p), last = to < 0 && said ? place(said) : -1;
  if (to < 0 && last < 0) return null;
  const i = to < 0 ? after(last) : to, more = { time: now[i]?.of === Infinity ? p : 1, round: round + (over && to >= 0) };
  if (!now.some((x) => x.turn === "each")) return at(i, { ...more, on: false });
  return at(i, { ...more, k: i - 1, step: { ...step, back: undefined, ayat: now[i]?.ayat && beside(step)(now[i]) ? now[i].ayat : step.ayat } });
}

/* Next is the next row, and Back this row again; one by one, the ayah before (skipForward and skipBack). */
export function skipped({ steps, k }, by, joined) {
  const starts = [...steps.keys()].filter((i) => steps[i].ayat && steps[i].ayat !== steps[i - 1]?.ayat);
  return by > 0 ? starts.find((i) => i > k) ?? steps.length : starts[Math.max(0, starts.findLastIndex((i) => i <= k) - (joined ? 0 : 1))];
}

/* Where the ayah a is said, for the voice to go there: in the ayat being said together, or else in what is still to come.
   The chain is never thrown back to its beginning by it. */
export function spoken({ steps, k }, a) {
  const now = steps.findLastIndex((x, i) => i <= k && x.ayat && !x.gap), { ayat = [], a: at } = steps[now] ?? {}, says = (x) => x.a === a && !x.gap;
  if (ayat.includes(a)) return now - ayat.indexOf(at) + ayat.indexOf(a);
  const next = steps.findIndex((x, i) => i > now && says(x));
  return next < 0 ? steps.findIndex(says) : next;
}
